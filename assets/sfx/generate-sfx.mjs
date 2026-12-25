import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..', '..');
const OVERRIDE_DIR = __dirname;
const OUT_DIR = path.join(ROOT, 'public', 'sfx');
const SR = 24000;

function writeWav(filePath, samples) {
  const pcm = Buffer.alloc(samples.length * 2);
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    pcm.writeInt16LE(Math.round(clamped * 32767), i * 2);
  }
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(SR, 24);
  header.writeUInt32LE(SR * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcm.length, 40);

  fs.writeFileSync(filePath, Buffer.concat([header, pcm]));
}

// Deterministic PRNG so CI outputs are reproducible
function createRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

function generateCryptAmbience() {
  const dur = 8.0;
  const n = Math.floor(SR * dur);
  const out = new Float32Array(n);
  const rand = createRng(1001);

  let lp1 = 0;
  let lp2 = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    // Smooth periodic LFO so looping has zero seam click
    const lfo = 0.65 + 0.35 * Math.sin((2 * Math.PI * t) / dur);
    const lfo2 = 0.7 + 0.3 * Math.cos((2 * Math.PI * 2 * t) / dur);
    const white = rand() * 2 - 1;
    lp1 += (white - lp1) * 0.015;
    lp2 += (lp1 - lp2) * 0.02;

    const drone =
      Math.sin(2 * Math.PI * 55 * t) * 0.16 +
      Math.sin(2 * Math.PI * 82.5 * t) * 0.07 * lfo2 +
      Math.sin(2 * Math.PI * 110 * t) * 0.025 * lfo;

    const wind = lp2 * 1.6 * lfo;
    out[i] = (drone + wind) * 0.45;
  }
  // Gentle 80ms crossfade between end and start for click-free looping
  const fade = Math.floor(SR * 0.08);
  for (let i = 0; i < fade; i++) {
    const a = i / fade;
    out[i] = out[i] * a + out[n - fade + i] * (1 - a);
  }
  return out;
}

function generateCoffinScrape() {
  const dur = 1.35;
  const n = Math.floor(SR * dur);
  const out = new Float32Array(n);
  const rand = createRng(2002);

  let lp = 0;
  let bp = 0;
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const white = rand() * 2 - 1;
    // Stone/wood drag scrape (0.0s .. 0.85s)
    const scrapeEnv =
      t < 0.06
        ? t / 0.06
        : t < 0.72
          ? 0.85 + 0.15 * Math.sin(2 * Math.PI * 19 * t)
          : t < 0.92
            ? Math.max(0, 1 - (t - 0.72) / 0.2)
            : 0;
    const grit = 0.5 + 0.5 * Math.sin(2 * Math.PI * (75 + 40 * Math.sin(7 * t)) * t);
    lp += (white - lp) * 0.16;
    bp += (lp - bp) * 0.05;
    const scrape = (lp - bp) * scrapeEnv * (0.6 + 0.4 * grit) * 1.25;

    // Low wooden/stone thump at 0.78s (coffin settles/bumps wall)
    let thud = 0;
    if (t >= 0.74) {
      const dt = t - 0.74;
      const freq = 42 + 95 * Math.exp(-dt * 24);
      phase += (2 * Math.PI * freq) / SR;
      const thudEnv = Math.exp(-dt * 9.5) * Math.min(1, dt / 0.008);
      thud = Math.sin(phase) * thudEnv * 0.75 + (lp - bp) * Math.exp(-dt * 28) * 0.65;
    }

    // Subtle secondary scrape at start
    const knock =
      t < 0.14 ? Math.sin(2 * Math.PI * 92 * t) * Math.exp(-t * 32) * 0.3 : 0;

    out[i] = Math.tanh((scrape + thud + knock) * 1.1) * 0.78;
  }
  return out;
}

function generateWhoosh() {
  const dur = 0.55;
  const n = Math.floor(SR * dur);
  const out = new Float32Array(n);
  const rand = createRng(3003);

  let lp = 0;
  let hp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const p = t / dur;
    const env = Math.sin(Math.PI * Math.pow(p, 0.75)) ** 1.6;
    const cutoff = 0.03 + 0.24 * Math.sin(Math.PI * p);
    const white = rand() * 2 - 1;
    lp += (white - lp) * cutoff;
    hp += (lp - hp) * 0.015;
    out[i] = (lp - hp) * env * 1.5;
  }
  return out;
}

function generateTitleChime() {
  const dur = 2.4;
  const n = Math.floor(SR * dur);
  const out = new Float32Array(n);

  // Resonant gothic-bronze bell chord (D3, A3, D4, F#4) + subtle overtones
  const partials = [
    { freq: 146.83, amp: 0.36, decay: 1.55 },
    { freq: 220.0, amp: 0.22, decay: 1.9 },
    { freq: 293.66, amp: 0.18, decay: 2.2 },
    { freq: 369.99, amp: 0.1, decay: 2.6 },
    { freq: 587.33, amp: 0.07, decay: 3.4 },
    { freq: 740.0, amp: 0.04, decay: 4.5 },
    { freq: 295.4, amp: 0.06, decay: 2.0 }, // slight beating like cast bronze
  ];

  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const attack = Math.min(1, t / 0.018);
    let sample = 0;
    for (const part of partials) {
      sample += Math.sin(2 * Math.PI * part.freq * t) * part.amp * Math.exp(-t * part.decay);
    }
    const tailFade = t > dur - 0.15 ? Math.max(0, (dur - t) / 0.15) : 1;
    out[i] = sample * attack * tailFade * 0.85;
  }
  return out;
}

function generateRavenAccent() {
  const dur = 0.42;
  const n = Math.floor(SR * dur);
  const out = new Float32Array(n);
  const rand = createRng(4004);

  let lp = 0;
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const p = t / dur;
    const env = Math.sin(Math.PI * Math.pow(p, 0.55)) * Math.exp(-p * 1.4);
    const f = 620 - 190 * p + 25 * Math.sin(2 * Math.PI * 38 * t);
    phase += (2 * Math.PI * f) / SR;
    const rasp = (rand() * 2 - 1) * 0.35;
    lp += (rasp - lp) * 0.25;
    const raw =
      (Math.sin(phase) * 0.45 +
        Math.sin(phase * 2.01) * 0.28 +
        Math.sin(phase * 3.03) * 0.14 +
        lp) *
      env;
    out[i] = Math.tanh(raw * 1.4) * 0.26;
  }
  return out;
}

const GENERATORS = {
  'crypt-ambience.wav': generateCryptAmbience,
  'coffin-scrape.wav': generateCoffinScrape,
  'whoosh.wav': generateWhoosh,
  'title-chime.wav': generateTitleChime,
  'raven-accent.wav': generateRavenAccent,
};

fs.mkdirSync(OUT_DIR, { recursive: true });

for (const [filename, gen] of Object.entries(GENERATORS)) {
  const overridePath = path.join(OVERRIDE_DIR, filename);
  const destPath = path.join(OUT_DIR, filename);
  if (fs.existsSync(overridePath)) {
    fs.copyFileSync(overridePath, destPath);
    console.log(`[SFX] Copied custom CC0 override: ${filename}`);
  } else {
    writeWav(destPath, gen());
    console.log(`[SFX] Generated CC0 SFX: ${filename}`);
  }
}
