/**
 * Pure-Node WAV energy analysis, lip-sync envelope extraction,
 * silence-guided DP turn alignment, and word-level caption timing.
 */

function computeRmsPerFrame(pcmData, sampleRate, numChannels, fps) {
  const bytesPerFrame = numChannels * 2;
  const totalSamples = Math.floor(pcmData.length / bytesPerFrame);
  const samplesPerVideoFrame = sampleRate / fps;
  const numFrames = Math.max(1, Math.ceil(totalSamples / samplesPerVideoFrame));
  const rms = new Array(numFrames).fill(0);

  for (let f = 0; f < numFrames; f++) {
    const start = Math.floor(f * samplesPerVideoFrame);
    const end = Math.min(totalSamples, Math.floor((f + 1) * samplesPerVideoFrame));
    if (end <= start) continue;

    let sumSq = 0;
    for (let s = start; s < end; s++) {
      let sampleVal = 0;
      for (let ch = 0; ch < numChannels; ch++) {
        sampleVal += pcmData.readInt16LE((s * numChannels + ch) * 2) / 32768;
      }
      sampleVal /= numChannels;
      sumSq += sampleVal * sampleVal;
    }
    rms[f] = Math.sqrt(sumSq / (end - start));
  }
  return rms;
}

function normalizeAndSmoothLipSync(rawRms) {
  const nonZero = rawRms.filter((v) => v > 0.004).sort((a, b) => a - b);
  const p95 = nonZero.length > 0 ? nonZero[Math.floor(nonZero.length * 0.95)] : 0.1;
  const floor = Math.max(0.006, p95 * 0.08);
  const ceiling = Math.max(floor + 0.02, p95 * 1.05);

  const scaled = rawRms.map((v) => {
    if (v <= floor) return 0;
    return Math.min(1, (v - floor) / (ceiling - floor));
  });

  // Quick attack, slightly gentler release for natural beak/mouth motion
  const smoothed = new Array(scaled.length).fill(0);
  let prev = 0;
  for (let i = 0; i < scaled.length; i++) {
    const target = scaled[i];
    prev = target > prev ? prev * 0.25 + target * 0.75 : prev * 0.55 + target * 0.45;
    smoothed[i] = prev < 0.03 ? 0 : Number(prev.toFixed(3));
  }
  return smoothed;
}

function detectSilences(rawRms, fps, thresholdRatio = 0.12, minDurationSec = 0.09) {
  const sorted = [...rawRms].sort((a, b) => a - b);
  const p90 = sorted[Math.floor(sorted.length * 0.9)] || 0.1;
  const threshold = Math.max(0.007, p90 * thresholdRatio);
  const minFrames = Math.max(2, Math.round(minDurationSec * fps));

  const silences = [];
  let inSilence = false;
  let startFrame = 0;

  for (let f = 0; f < rawRms.length; f++) {
    const quiet = rawRms[f] < threshold;
    if (quiet && !inSilence) {
      inSilence = true;
      startFrame = f;
    } else if (!quiet && inSilence) {
      inSilence = false;
      const len = f - startFrame;
      if (len >= minFrames) {
        silences.push({
          startSec: startFrame / fps,
          endSec: f / fps,
          midSec: (startFrame + f) / 2 / fps,
          durationSec: len / fps,
        });
      }
    }
  }
  if (inSilence && rawRms.length - startFrame >= minFrames) {
    silences.push({
      startSec: startFrame / fps,
      endSec: rawRms.length / fps,
      midSec: (startFrame + rawRms.length) / 2 / fps,
      durationSec: (rawRms.length - startFrame) / fps,
    });
  }
  return silences;
}

function estimateLineWeight(text) {
  const cleaned = text.replace(/[^a-zA-Z0-9\s,.!?;:'"-]/g, '');
  const words = cleaned.trim().split(/\s+/).filter(Boolean);
  let weight = 0;
  for (const w of words) {
    // Approximate spoken duration: base word cost + vowel/character factor
    const alphaLen = w.replace(/[^a-zA-Z]/g, '').length;
    weight += 0.9 + alphaLen * 0.24;
    if (/[.!?]$/.test(w)) weight += 1.1;
    else if (/[,;:]$/.test(w)) weight += 0.55;
  }
  // Slightly account for short single-word sentences or exclamation punch
  return Math.max(1.8, weight);
}

/**
 * Aligns N lines within one audio chunk [0..chunkDur] using silence candidates + DP.
 * Falls back smoothly to weight-proportional splits if fewer silences are detected.
 */
function alignLinesInChunk(lines, rawRms, fps, chunkStartOffsetSec, chunkDurSec) {
  const n = lines.length;
  if (n === 1) {
    return [{ startSec: chunkStartOffsetSec, endSec: chunkStartOffsetSec + chunkDurSec }];
  }

  // Trim leading/trailing pure silence inside chunk so speech bounds stay tight
  const peak = Math.max(...rawRms, 0.01);
  const voiceThresh = Math.max(0.006, peak * 0.06);
  let firstVoiceFrame = 0;
  while (firstVoiceFrame < rawRms.length - 1 && rawRms[firstVoiceFrame] < voiceThresh) {
    firstVoiceFrame++;
  }
  let lastVoiceFrame = rawRms.length - 1;
  while (lastVoiceFrame > firstVoiceFrame && rawRms[lastVoiceFrame] < voiceThresh) {
    lastVoiceFrame--;
  }

  const speechStart = Math.max(0, firstVoiceFrame / fps - 0.04);
  const speechEnd = Math.min(chunkDurSec, (lastVoiceFrame + 1) / fps + 0.06);
  const speechSpan = Math.max(0.2 * n, speechEnd - speechStart);

  const weights = lines.map((l) => estimateLineWeight(l.text));
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  const targetFractions = [];
  let acc = 0;
  for (let i = 0; i < n - 1; i++) {
    acc += weights[i] / totalWeight;
    targetFractions.push(acc);
  }

  // Candidate interior silences strictly inside the speech region
  const allSilences = detectSilences(rawRms, fps, 0.14, 0.08);
  const candidates = allSilences.filter(
    (s) => s.midSec > speechStart + 0.18 && s.midSec < speechEnd - 0.18,
  );

  let splitTimes = null;

  if (candidates.length >= n - 1) {
    // DP: pick (n - 1) strictly increasing silence midpoints matching target fractions
    // Prefer longer silences and positions close to expected cumulative speaking weights.
    const kCount = n - 1;
    const mCount = candidates.length;
    const dp = Array.from({ length: kCount }, () => new Array(mCount).fill(Infinity));
    const parent = Array.from({ length: kCount }, () => new Array(mCount).fill(-1));

    const boundaryCost = (k, m) => {
      const cand = candidates[m];
      const frac = (cand.midSec - speechStart) / speechSpan;
      const distPenalty = Math.pow(frac - targetFractions[k], 2) * 18;
      // Reward real pause gaps (capped so one massive pause doesn't override everything)
      const pauseBonus = -Math.min(cand.durationSec, 0.65) * 1.4;
      return distPenalty + pauseBonus;
    };

    for (let m = 0; m < mCount; m++) {
      dp[0][m] = boundaryCost(0, m);
    }

    for (let k = 1; k < kCount; k++) {
      for (let m = k; m < mCount; m++) {
        const cCost = boundaryCost(k, m);
        for (let prev = k - 1; prev < m; prev++) {
          const prevFrac = (candidates[prev].midSec - speechStart) / speechSpan;
          const curFrac = (candidates[m].midSec - speechStart) / speechSpan;
          const segDur = candidates[m].midSec - candidates[prev].midSec;
          if (segDur < 0.2) continue;

          const expectedSegFrac = targetFractions[k] - targetFractions[k - 1];
          const actualSegFrac = curFrac - prevFrac;
          const segPenalty = Math.pow(actualSegFrac - expectedSegFrac, 2) * 10;

          const total = dp[k - 1][prev] + cCost + segPenalty;
          if (total < dp[k][m]) {
            dp[k][m] = total;
            parent[k][m] = prev;
          }
        }
      }
    }

    let bestLast = -1;
    let bestScore = Infinity;
    for (let m = kCount - 1; m < mCount; m++) {
      if (dp[kCount - 1][m] < bestScore) {
        bestScore = dp[kCount - 1][m];
        bestLast = m;
      }
    }

    if (bestLast !== -1 && Number.isFinite(bestScore)) {
      const picked = [];
      let cur = bestLast;
      for (let k = kCount - 1; k >= 0; k--) {
        picked.unshift(candidates[cur].midSec);
        cur = parent[k][cur];
      }
      splitTimes = picked;
    }
  }

  if (!splitTimes) {
    // Fallback: proportional to estimated speaking weights
    splitTimes = targetFractions.map((frac) => speechStart + frac * speechSpan);
  }

  const intervals = [];
  let prevTime = chunkStartOffsetSec + speechStart;
  for (let i = 0; i < n; i++) {
    const endTime =
      i === n - 1 ? chunkStartOffsetSec + speechEnd : chunkStartOffsetSec + splitTimes[i];
    intervals.push({
      startSec: Number(prevTime.toFixed(3)),
      endSec: Number(Math.max(prevTime + 0.2, endTime).toFixed(3)),
    });
    prevTime = endTime;
  }
  return intervals;
}

function buildWordTimings(text, startSec, endSec, fullLipSync, fps) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const startFrame = Math.max(0, Math.floor(startSec * fps));
  const endFrame = Math.min(fullLipSync.length, Math.ceil(endSec * fps));

  // Find voiced sub-range inside this turn so captions don't highlight during silence
  let firstVoiced = startFrame;
  while (firstVoiced < endFrame - 1 && fullLipSync[firstVoiced] <= 0.04) firstVoiced++;
  let lastVoiced = endFrame - 1;
  while (lastVoiced > firstVoiced && fullLipSync[lastVoiced] <= 0.04) lastVoiced--;

  const wStart = Math.max(startSec, firstVoiced / fps);
  const wEnd = Math.min(endSec, Math.max(wStart + 0.15, (lastVoiced + 1) / fps));
  const span = wEnd - wStart;

  const weights = words.map((w) => {
    const alpha = w.replace(/[^a-zA-Z0-9]/g, '').length;
    let wt = 0.8 + alpha * 0.25;
    if (/[.!?]$/.test(w)) wt += 0.65;
    else if (/[,;:]$/.test(w)) wt += 0.35;
    return wt;
  });
  const total = weights.reduce((a, b) => a + b, 0);

  let cursor = wStart;
  return words.map((word, idx) => {
    const dur = (weights[idx] / total) * span;
    const item = {
      word,
      startSec: Number(cursor.toFixed(3)),
      endSec: Number((idx === words.length - 1 ? wEnd : cursor + dur).toFixed(3)),
    };
    cursor += dur;
    return item;
  });
}

/**
 * Aligns all synthesized TTS chunks to timed script lines, computes 30fps lip sync,
 * active speaker tracks, and word-level captions.
 */
export function alignAudioToScript(chunkInfos, totalAudioSec, fps = 30) {
  const fullPcm = [];
  const allTimedLines = [];
  const chunkGapSec =
    chunkInfos.length > 1
      ? Math.max(0, chunkInfos[1].startSec - chunkInfos[0].endSec)
      : 0;

  for (let c = 0; c < chunkInfos.length; c++) {
    const info = chunkInfos[c];
    const chunkRms = computeRmsPerFrame(info.pcmData, info.sampleRate, info.numChannels, fps);
    const chunkDur = info.endSec - info.startSec;

    if (c > 0 && chunkGapSec > 0) {
      const gapBytes = Math.round(chunkGapSec * info.sampleRate) * info.numChannels * 2;
      fullPcm.push(Buffer.alloc(gapBytes));
    }
    fullPcm.push(info.pcmData);

    const intervals = alignLinesInChunk(info.lines, chunkRms, fps, info.startSec, chunkDur);
    for (let i = 0; i < info.lines.length; i++) {
      allTimedLines.push({
        ...info.lines[i],
        startSec: intervals[i].startSec,
        endSec: intervals[i].endSec,
        words: [],
      });
    }
  }

  const combinedPcm = Buffer.concat(fullPcm);
  const fullRawRms = computeRmsPerFrame(
    combinedPcm,
    chunkInfos[0].sampleRate,
    chunkInfos[0].numChannels,
    fps,
  );
  const lipSyncBase = normalizeAndSmoothLipSync(fullRawRms);

  // Add subtle tail hold after the final line (extra room if ending on title card)
  const lastLine = allTimedLines[allTimedLines.length - 1];
  const tailHoldSec = lastLine?.action === 'title card' ? 1.45 : 0.6;
  const durationSec = Number((Math.max(totalAudioSec, lastLine?.endSec || 0) + tailHoldSec).toFixed(3));
  const durationInFrames = Math.ceil(durationSec * fps);

  // Pad lipSync array with zeros through tail hold
  const lipSync = new Array(durationInFrames).fill(0);
  for (let i = 0; i < Math.min(lipSyncBase.length, durationInFrames); i++) {
    lipSync[i] = lipSyncBase[i];
  }

  // Fill word-level captions
  for (const line of allTimedLines) {
    line.words = buildWordTimings(line.text, line.startSec, line.endSec, lipSync, fps);
  }

  // Build active speaker frame map so only the speaking character's mouth moves
  const activeSpeaker = new Array(durationInFrames).fill(null);
  for (const line of allTimedLines) {
    const sf = Math.max(0, Math.floor(line.startSec * fps));
    const ef = Math.min(durationInFrames, Math.ceil(line.endSec * fps));
    for (let f = sf; f < ef; f++) {
      activeSpeaker[f] = line.speakerId;
    }
  }

  // Log clear alignment summary for verification in GitHub Actions logs
  console.log('[Align] Timeline:');
  for (const line of allTimedLines) {
    console.log(
      `  #${line.index + 1} [${line.startSec.toFixed(2)}s - ${line.endSec.toFixed(2)}s] ${line.speaker} (${line.action}): ${line.text}`,
    );
  }

  return {
    durationSec,
    durationInFrames,
    lines: allTimedLines,
    lipSync,
    activeSpeaker,
  };
}
