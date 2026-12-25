import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import { parseScriptFile } from '../lib/parse-script.mjs';
import { ACTIONS, FORMAT_SPECS, PLACES } from '../lib/library.mjs';
import { encodeWav, synthesizeScript } from './tts-gemini.mjs';
import { alignAudioToScript } from './align-audio.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..', '..');

function parseArgs(argv) {
  const args = { script: 'scripts/stage1-test.txt', dryRun: false, outDir: 'out' };
  for (let i = 2; i < argv.length; i++) {
    if (argv[i] === '--script' && argv[i + 1]) {
      args.script = argv[++i];
    } else if (argv[i] === '--out-dir' && argv[i + 1]) {
      args.outDir = argv[++i];
    } else if (argv[i] === '--dry-run') {
      args.dryRun = true;
    }
  }
  return args;
}

function slugify(name) {
  return name
    .toLowerCase()
    .replace(/\.[^.]+$/, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Generates deterministic synthetic voice-cadence audio for --dry-run testing
 * so rendering and lip sync can be verified offline without spending API quota.
 */
function synthesizeDryRun(lines, outWavPath) {
  const sr = 24000;
  const pcmParts = [];
  const chunkLines = [];
  let cursorSec = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const words = line.text.trim().split(/\s+/).length;
    const dur = Math.max(1.1, words * 0.42);
    const n = Math.floor(sr * dur);
    const pcm = Buffer.alloc(n * 2);
    const baseFreq = line.speakerId === 'sage' ? 145 : 235;
    for (let s = 0; s < n; s++) {
      const t = s / sr;
      const syl = Math.max(0, Math.sin(2 * Math.PI * 3.8 * t));
      const env = Math.min(1, t / 0.05) * Math.min(1, (dur - t) / 0.06) * (0.25 + 0.75 * syl);
      const val = Math.sin(2 * Math.PI * baseFreq * t) * 0.35 * env;
      pcm.writeInt16LE(Math.round(val * 32767), s * 2);
    }
    pcmParts.push(pcm);
    chunkLines.push(line);
    cursorSec += dur;
    if (i < lines.length - 1) {
      const gap = Math.floor(sr * 0.3);
      pcmParts.push(Buffer.alloc(gap * 2));
      cursorSec += 0.3;
    }
  }

  const fullPcm = Buffer.concat(pcmParts);
  fs.writeFileSync(outWavPath, encodeWav(fullPcm, sr, 1, 16));
  console.log(`[DRY-RUN] Wrote synthetic voice WAV (${cursorSec.toFixed(2)}s) to ${outWavPath}`);

  return {
    outWavPath,
    durationSec: cursorSec,
    sampleRate: sr,
    numChannels: 1,
    requestCount: 0,
    chunkInfos: [
      {
        lines: chunkLines,
        startSec: 0,
        endSec: cursorSec,
        pcmData: fullPcm,
        sampleRate: sr,
        numChannels: 1,
      },
    ],
  };
}

function buildSfxTimeline(timedLines) {
  const sfx = [];
  const firstPlace = timedLines[0]?.place;
  if (firstPlace && PLACES[firstPlace]?.ambientSfx) {
    sfx.push({
      file: PLACES[firstPlace].ambientSfx,
      startSec: 0,
      volume: PLACES[firstPlace].ambientVolume,
      loop: true,
    });
  }

  for (const line of timedLines) {
    const def = ACTIONS[line.action];
    if (def?.sfx) {
      sfx.push({
        file: def.sfx,
        startSec: Math.max(0, line.startSec + (def.sfxOffsetSec || 0)),
        volume: def.sfxVolume ?? 0.4,
      });
    }
    // Subtle raven texture on Sage's title card reveal
    if (line.speakerId === 'sage' && line.action === 'title card') {
      sfx.push({
        file: 'raven-accent.wav',
        startSec: Math.max(0, line.startSec - 0.04),
        volume: 0.22,
      });
    }
  }

  return sfx;
}

function normalizeAudioWithFfmpeg(inputMp4, outputMp4) {
  try {
    execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' });
  } catch {
    console.warn('[ffmpeg] ffmpeg not found in PATH — skipping loudness normalization pass.');
    fs.copyFileSync(inputMp4, outputMp4);
    return;
  }

  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-i',
      inputMp4,
      '-c:v',
      'copy',
      '-af',
      'loudnorm=I=-16:TP=-1.5:LRA=11',
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      '-movflags',
      '+faststart',
      outputMp4,
    ],
    { stdio: 'inherit' },
  );
}

async function main() {
  const totalStart = Date.now();
  const args = parseArgs(process.argv);
  const scriptPath = path.resolve(ROOT, args.script);
  const slug = slugify(path.basename(scriptPath));

  console.log(`=== History-Videos Build Pipeline ===`);
  console.log(`Script: ${args.script}`);

  // 1. Parse & validate script (read-only; never modifies script)
  const parsed = parseScriptFile(scriptPath);
  const spec = FORMAT_SPECS[parsed.format];
  console.log(
    `Title: "${parsed.title}" | Format: ${parsed.format} (${spec.width}x${spec.height} @ ${spec.fps}fps) | Lines: ${parsed.lines.length}`,
  );

  // 2. Generate/copy CC0 sound effects into public/sfx/
  execFileSync('node', [path.join(ROOT, 'assets', 'sfx', 'generate-sfx.mjs')], {
    stdio: 'inherit',
  });

  // 3. Synthesize voice with Gemini 3.8 Flash TTS
  const genDir = path.join(ROOT, 'public', 'generated');
  fs.mkdirSync(genDir, { recursive: true });
  const voiceWavPath = path.join(genDir, `${slug}-voice.wav`);

  const ttsResult = args.dryRun
    ? synthesizeDryRun(parsed.lines, voiceWavPath)
    : await synthesizeScript(parsed.lines, voiceWavPath);

  // 4. Align turn timestamps, lip-sync RMS envelope, and word-level captions
  const aligned = alignAudioToScript(ttsResult.chunkInfos, ttsResult.durationSec, spec.fps);
  const sfx = buildSfxTimeline(aligned.lines);

  const payload = {
    title: parsed.title,
    format: parsed.format,
    fps: spec.fps,
    width: spec.width,
    height: spec.height,
    durationSec: aligned.durationSec,
    durationInFrames: aligned.durationInFrames,
    audioFile: `generated/${slug}-voice.wav`,
    lines: aligned.lines,
    lipSync: aligned.lipSync,
    activeSpeaker: aligned.activeSpeaker,
    sfx,
  };

  const outDir = path.resolve(ROOT, args.outDir);
  fs.mkdirSync(outDir, { recursive: true });
  const rawMp4 = path.join(outDir, `${slug}-raw.mp4`);
  const finalMp4 = path.join(outDir, `${slug}.mp4`);

  // Save timing metadata for inspection/debugging
  fs.writeFileSync(
    path.join(outDir, `${slug}-meta.json`),
    JSON.stringify(
      {
        title: payload.title,
        format: payload.format,
        durationSec: payload.durationSec,
        durationInFrames: payload.durationInFrames,
        ttsRequests: ttsResult.requestCount,
        lines: payload.lines,
        sfx: payload.sfx,
      },
      null,
      2,
    ),
  );

  // 5. Bundle & render Remotion composition
  const renderStart = Date.now();
  const entryPoint = path.join(ROOT, 'src', 'video', 'index.ts');
  console.log('[Remotion] Bundling composition...');
  const serveUrl = await bundle({
    entryPoint,
    publicDir: path.join(ROOT, 'public'),
  });

  const compositionId = parsed.format === 'short' ? 'ShortVideo' : 'LongVideo';
  const composition = await selectComposition({
    serveUrl,
    id: compositionId,
    inputProps: { payload },
  });

  console.log(
    `[Remotion] Rendering ${compositionId} (${composition.width}x${composition.height}, ${composition.durationInFrames} frames)...`,
  );

  await renderMedia({
    composition,
    serveUrl,
    codec: 'h264',
    audioCodec: 'aac',
    outputLocation: rawMp4,
    inputProps: { payload },
    crf: 23,
    concurrency: Number(process.env.REMOTION_CONCURRENCY || 2),
    onProgress: ({ progress }) => {
      const pct = Math.round(progress * 100);
      if (pct % 20 === 0) {
        process.stdout.write(`[Remotion] Progress: ${pct}%\n`);
      }
    },
  });

  const renderElapsedSec = ((Date.now() - renderStart) / 1000).toFixed(1);

  // 6. Loudness normalization via ffmpeg
  normalizeAudioWithFfmpeg(rawMp4, finalMp4);
  if (fs.existsSync(rawMp4) && rawMp4 !== finalMp4) {
    fs.unlinkSync(rawMp4);
  }

  const sizeMb = (fs.statSync(finalMp4).size / (1024 * 1024)).toFixed(2);
  const totalElapsedSec = ((Date.now() - totalStart) / 1000).toFixed(1);

  console.log('=== Build Complete ===');
  console.log(`Output: ${finalMp4} (${sizeMb} MB)`);
  console.log(`Duration: ${payload.durationSec.toFixed(2)}s (${payload.durationInFrames} frames)`);
  console.log(`TTS requests: ${ttsResult.requestCount}`);
  console.log(`Remotion render time: ${renderElapsedSec}s`);
  console.log(`Total pipeline time: ${totalElapsedSec}s`);

  if (process.env.GITHUB_STEP_SUMMARY) {
    const summary = [
      `## Rendered: ${payload.title}`,
      `- **Script:** \`${args.script}\``,
      `- **Format:** \`${payload.format}\` (${spec.width}×${spec.height} @ ${spec.fps}fps)`,
      `- **Duration:** ${payload.durationSec.toFixed(2)}s (${payload.durationInFrames} frames)`,
      `- **File size:** ${sizeMb} MB`,
      `- **Gemini TTS requests:** ${ttsResult.requestCount}`,
      `- **Remotion render time:** ${renderElapsedSec}s`,
      `- **Total pipeline time:** ${totalElapsedSec}s`,
    ].join('\n');
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary + '\n');
  }
}

main().catch((err) => {
  console.error('Pipeline failed:', err);
  process.exit(1);
});
