import fs from 'node:fs';
import { CHARACTERS } from '../lib/library.mjs';

const DEFAULT_MODEL = process.env.GEMINI_TTS_MODEL || 'gemini-3.8-flash-tts';
const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/interactions';
const SAMPLE_RATE = 24000;
const CHUNK_GAP_SEC = 0.35;
const MIN_REQUEST_INTERVAL_MS = Number(process.env.TTS_MIN_INTERVAL_MS || 22000);
const MAX_WORDS_PER_CHUNK = Number(process.env.TTS_MAX_WORDS_PER_CHUNK || 260);
const MAX_TURNS_PER_CHUNK = Number(process.env.TTS_MAX_TURNS_PER_CHUNK || 28);

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function countWords(text) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

/**
 * Splits lines into multi-speaker chunks small enough to avoid voice drift
 * or early truncation while minimizing total API requests.
 */
function chunkLines(lines) {
  const chunks = [];
  let current = [];
  let currentWords = 0;

  for (const line of lines) {
    const wc = countWords(line.text);
    const wouldExceedWords = current.length > 0 && currentWords + wc > MAX_WORDS_PER_CHUNK;
    const wouldExceedTurns = current.length >= MAX_TURNS_PER_CHUNK;
    if (wouldExceedWords || wouldExceedTurns) {
      chunks.push(current);
      current = [];
      currentWords = 0;
    }
    current.push(line);
    currentWords += wc;
  }
  if (current.length > 0) chunks.push(current);
  return chunks;
}

/**
 * Extracts raw PCM bytes and audio format info from a RIFF/WAVE Buffer.
 */
export function parseWav(buffer) {
  if (buffer.length < 44 || buffer.toString('ascii', 0, 4) !== 'RIFF' || buffer.toString('ascii', 8, 12) !== 'WAVE') {
    throw new Error('Invalid WAV buffer: missing RIFF/WAVE header.');
  }

  let offset = 12;
  let audioFormat = 1;
  let numChannels = 1;
  let sampleRate = SAMPLE_RATE;
  let bitsPerSample = 16;
  let pcmData = null;

  while (offset + 8 <= buffer.length) {
    const chunkId = buffer.toString('ascii', offset, offset + 4);
    const chunkSize = buffer.readUInt32LE(offset + 4);
    const dataStart = offset + 8;
    const dataEnd = Math.min(buffer.length, dataStart + chunkSize);

    if (chunkId === 'fmt ') {
      audioFormat = buffer.readUInt16LE(dataStart);
      numChannels = buffer.readUInt16LE(dataStart + 2);
      sampleRate = buffer.readUInt32LE(dataStart + 4);
      bitsPerSample = buffer.readUInt16LE(dataStart + 14);
    } else if (chunkId === 'data') {
      pcmData = buffer.subarray(dataStart, dataEnd);
    }

    offset = dataStart + chunkSize + (chunkSize % 2);
  }

  if (!pcmData) {
    throw new Error('Invalid WAV buffer: missing data chunk.');
  }

  if (audioFormat !== 1 || bitsPerSample !== 16) {
    throw new Error(`Unsupported WAV format (format=${audioFormat}, bits=${bitsPerSample}). Expected 16-bit PCM.`);
  }

  const bytesPerFrame = numChannels * (bitsPerSample / 8);
  const frameCount = Math.floor(pcmData.length / bytesPerFrame);
  return {
    numChannels,
    sampleRate,
    bitsPerSample,
    pcmData,
    durationSec: frameCount / sampleRate,
  };
}

/**
 * Encodes raw 16-bit PCM into a standard RIFF/WAVE Buffer.
 */
export function encodeWav(pcmData, sampleRate = SAMPLE_RATE, numChannels = 1, bitsPerSample = 16) {
  const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
  const blockAlign = numChannels * (bitsPerSample / 8);
  const header = Buffer.alloc(44);

  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcmData.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcmData.length, 40);

  return Buffer.concat([header, pcmData]);
}

function buildStyleForLine(line) {
  const base = CHARACTERS[line.speakerId]?.defaultStyle || '';
  if (line.action === 'push coffin') {
    return `${base}, straining and breathless while pushing something heavy`;
  }
  if (line.action === 'lean in') {
    return `${base}, leaning in knowingly, crisp and wry`;
  }
  if (line.action === 'title card') {
    return `${base}, dry deadpan theatrical delivery, clear finish`;
  }
  return base;
}

function buildRequestBody(lines, model) {
  const uniqueSpeakers = [...new Set(lines.map((l) => l.speakerId))];

  const content = lines.map((line) => ({
    type: 'text',
    text: line.text,
    annotations: [
      {
        type: 'speech_metadata',
        ...(uniqueSpeakers.length > 1 ? { speaker: line.speaker } : {}),
        style: buildStyleForLine(line),
      },
    ],
  }));

  const speechConfig =
    uniqueSpeakers.length === 1
      ? [{ voice: CHARACTERS[uniqueSpeakers[0]].voice }]
      : {
          speakers: uniqueSpeakers.map((id) => ({
            speaker: CHARACTERS[id].speaker,
            voice: CHARACTERS[id].voice,
          })),
        };

  return {
    model,
    input: [
      {
        type: 'user_input',
        content,
      },
    ],
    response_format: {
      type: 'audio',
      mime_type: 'audio/wav',
      sample_rate: SAMPLE_RATE,
    },
    generation_config: {
      speech_config: speechConfig,
    },
  };
}

function extractAudioBase64(json) {
  const steps = Array.isArray(json?.steps) ? json.steps : [];
  for (let i = steps.length - 1; i >= 0; i--) {
    const step = steps[i];
    if (step?.type !== 'model_output' || !Array.isArray(step.content)) continue;
    for (let j = step.content.length - 1; j >= 0; j--) {
      const part = step.content[j];
      if (part?.type === 'audio' && typeof part.data === 'string' && part.data.length > 0) {
        return part.data;
      }
    }
  }
  // Fallback for alternate wrapper shapes
  if (typeof json?.output_audio?.data === 'string') {
    return json.output_audio.data;
  }
  throw new Error(`Gemini TTS response did not contain audio data. Keys: ${Object.keys(json || {}).join(', ')}`);
}

async function callGeminiWithRetry(body, apiKey, label) {
  const maxAttempts = 6;
  const backoffMs = [15000, 30000, 60000, 90000, 120000];

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    let response;
    try {
      response = await fetch(ENDPOINT, {
        method: 'POST',
        headers: {
          'x-goog-api-key': apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });
    } catch (err) {
      if (attempt === maxAttempts) throw err;
      const waitMs = backoffMs[Math.min(attempt - 1, backoffMs.length - 1)];
      console.warn(`[TTS ${label}] Network error on attempt ${attempt}/${maxAttempts}: ${err.message}. Retrying in ${waitMs / 1000}s...`);
      await sleep(waitMs);
      continue;
    }

    if (response.ok) {
      return await response.json();
    }

    const errText = await response.text().catch(() => '');
    const retryable = [429, 500, 502, 503, 504].includes(response.status);
    if (!retryable || attempt === maxAttempts) {
      throw new Error(
        `[TTS ${label}] Gemini API error ${response.status} on attempt ${attempt}/${maxAttempts}: ${errText.slice(0, 600)}`,
      );
    }

    const retryAfterHeader = response.headers.get('retry-after');
    let waitMs = backoffMs[Math.min(attempt - 1, backoffMs.length - 1)];
    if (retryAfterHeader) {
      const parsed = Number(retryAfterHeader);
      if (!Number.isNaN(parsed) && parsed > 0) {
        waitMs = Math.max(parsed * 1000, 2000);
      }
    }

    console.warn(
      `[TTS ${label}] HTTP ${response.status} (rate limit/transient) on attempt ${attempt}/${maxAttempts}. Waiting ${Math.ceil(waitMs / 1000)}s...`,
    );
    await sleep(waitMs);
  }
}

/**
 * Generates voice audio for all script lines using Gemini 3.8 Flash TTS.
 * Returns metadata including chunk durations so alignment stays rock-solid.
 */
export async function synthesizeScript(lines, outWavPath) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not set. Add it as a GitHub repo secret named GEMINI_API_KEY.');
  }

  const chunks = chunkLines(lines);
  console.log(`[TTS] Model: ${DEFAULT_MODEL} | Total lines: ${lines.length} | Requests planned: ${chunks.length}`);

  const pcmSegments = [];
  const chunkInfos = [];
  let cursorSec = 0;
  let lastRequestAt = 0;

  for (let c = 0; c < chunks.length; c++) {
    const chunk = chunks[c];
    const wordTotal = chunk.reduce((sum, l) => sum + countWords(l.text), 0);
    const minExpectedSec = Math.max(0.8, wordTotal / 5.2);
    const body = buildRequestBody(chunk, DEFAULT_MODEL);
    const label = `chunk ${c + 1}/${chunks.length}`;

    // Respect free-tier RPM limit between multiple chunks
    if (lastRequestAt > 0) {
      const elapsed = Date.now() - lastRequestAt;
      if (elapsed < MIN_REQUEST_INTERVAL_MS) {
        const waitMs = MIN_REQUEST_INTERVAL_MS - elapsed;
        console.log(`[TTS ${label}] Spacing request by ${Math.ceil(waitMs / 1000)}s to stay within RPM limits...`);
        await sleep(waitMs);
      }
    }

    let wavInfo = null;
    for (let qualityTry = 1; qualityTry <= 2; qualityTry++) {
      lastRequestAt = Date.now();
      const json = await callGeminiWithRetry(body, apiKey, label);
      const b64 = extractAudioBase64(json);
      const rawWav = Buffer.from(b64, 'base64');
      wavInfo = parseWav(rawWav);

      if (wavInfo.durationSec >= minExpectedSec || qualityTry === 2) {
        break;
      }
      console.warn(
        `[TTS ${label}] Returned audio (${wavInfo.durationSec.toFixed(2)}s) seems too short for ${wordTotal} words (min ${minExpectedSec.toFixed(2)}s). Retrying once...`,
      );
      await sleep(MIN_REQUEST_INTERVAL_MS);
    }

    console.log(
      `[TTS ${label}] Got ${wavInfo.durationSec.toFixed(2)}s WAV (${wavInfo.sampleRate}Hz, ${wavInfo.numChannels}ch) for ${chunk.length} lines (${wordTotal} words).`,
    );

    if (c > 0) {
      const gapBytes = Math.round(CHUNK_GAP_SEC * wavInfo.sampleRate) * wavInfo.numChannels * 2;
      pcmSegments.push(Buffer.alloc(gapBytes));
      cursorSec += CHUNK_GAP_SEC;
    }

    const startSec = cursorSec;
    pcmSegments.push(wavInfo.pcmData);
    cursorSec += wavInfo.durationSec;

    chunkInfos.push({
      lines: chunk,
      startSec,
      endSec: cursorSec,
      pcmData: wavInfo.pcmData,
      sampleRate: wavInfo.sampleRate,
      numChannels: wavInfo.numChannels,
    });
  }

  const sampleRate = chunkInfos[0].sampleRate;
  const numChannels = chunkInfos[0].numChannels;
  const finalWav = encodeWav(Buffer.concat(pcmSegments), sampleRate, numChannels, 16);
  fs.writeFileSync(outWavPath, finalWav);
  console.log(`[TTS] Wrote ${outWavPath} (${cursorSec.toFixed(2)}s total, ${chunks.length} API request(s)).`);

  return {
    outWavPath,
    durationSec: cursorSec,
    sampleRate,
    numChannels,
    requestCount: chunks.length,
    chunkInfos,
  };
}
