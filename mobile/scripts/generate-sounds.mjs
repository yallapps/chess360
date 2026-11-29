// Synthesizes the game sound effects as 16-bit mono WAV files in assets/sounds/.
// Procedurally generated, so there is no third-party licence to track.
// Usage: node scripts/generate-sounds.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RATE = 44100;
const outDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'sounds');

/** Deterministic noise so the files are reproducible byte for byte. */
let seed = 0x2545f491;
function noise() {
  seed ^= seed << 13;
  seed ^= seed >>> 17;
  seed ^= seed << 5;
  return ((seed >>> 0) / 0xffffffff) * 2 - 1;
}

function buffer(seconds) {
  return new Float64Array(Math.round(seconds * RATE));
}

/** Wooden "knock": a pitched body that drops quickly plus a short filtered noise click. */
function knock(out, start, { freq, gain, decay }) {
  const s0 = Math.round(start * RATE);
  let lp = 0;
  for (let i = 0; s0 + i < out.length; i++) {
    const t = i / RATE;
    const env = Math.exp(-t / decay);
    if (env < 1e-4) break;
    const f = freq * (1 + 0.6 * Math.exp(-t / 0.004));
    const body = Math.sin(2 * Math.PI * f * t) + 0.35 * Math.sin(2 * Math.PI * f * 2.7 * t);
    lp += 0.25 * (noise() - lp);
    const click = lp * Math.exp(-t / 0.003) * 1.5;
    out[s0 + i] += gain * (body * env + click);
  }
}

/** Soft bell-like tone (fundamental + inharmonic partial) with a short attack. */
function tone(out, start, { freq, gain, decay, length }) {
  const s0 = Math.round(start * RATE);
  const n = Math.round(length * RATE);
  for (let i = 0; i < n && s0 + i < out.length; i++) {
    const t = i / RATE;
    const env = Math.min(1, t / 0.005) * Math.exp(-t / decay);
    const v = Math.sin(2 * Math.PI * freq * t) + 0.25 * Math.sin(2 * Math.PI * freq * 2.01 * t);
    out[s0 + i] += gain * v * env;
  }
}

function normalize(out, peak) {
  let max = 0;
  for (const v of out) max = Math.max(max, Math.abs(v));
  const k = max > 0 ? peak / max : 0;
  // 3 ms fade-out to avoid a click at the end.
  const fade = Math.round(0.003 * RATE);
  for (let i = 0; i < out.length; i++) {
    const f = i > out.length - fade ? (out.length - i) / fade : 1;
    out[i] *= k * f;
  }
  return out;
}

function wav(samples) {
  const data = Buffer.alloc(samples.length * 2);
  samples.forEach((v, i) => data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), i * 2));
  const h = Buffer.alloc(44);
  h.write('RIFF', 0);
  h.writeUInt32LE(36 + data.length, 4);
  h.write('WAVE', 8);
  h.write('fmt ', 12);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20); // PCM
  h.writeUInt16LE(1, 22); // mono
  h.writeUInt32LE(RATE, 24);
  h.writeUInt32LE(RATE * 2, 28);
  h.writeUInt16LE(2, 32);
  h.writeUInt16LE(16, 34);
  h.write('data', 36);
  h.writeUInt32LE(data.length, 40);
  return Buffer.concat([h, data]);
}

const sounds = {
  move() {
    const b = buffer(0.12);
    knock(b, 0, { freq: 420, gain: 1, decay: 0.018 });
    return normalize(b, 0.6);
  },
  capture() {
    const b = buffer(0.18);
    knock(b, 0, { freq: 330, gain: 1, decay: 0.022 });
    knock(b, 0.045, { freq: 480, gain: 0.8, decay: 0.02 });
    return normalize(b, 0.75);
  },
  check() {
    const b = buffer(0.35);
    knock(b, 0, { freq: 420, gain: 0.6, decay: 0.018 });
    tone(b, 0.02, { freq: 880, gain: 0.5, decay: 0.09, length: 0.3 });
    tone(b, 0.1, { freq: 1175, gain: 0.45, decay: 0.08, length: 0.25 });
    return normalize(b, 0.6);
  },
  gameEnd() {
    const b = buffer(0.9);
    [523.25, 659.25, 783.99].forEach((freq, i) => tone(b, i * 0.12, { freq, gain: 0.5, decay: 0.25, length: 0.75 - i * 0.1 }));
    return normalize(b, 0.55);
  },
  error() {
    const b = buffer(0.2);
    tone(b, 0, { freq: 196, gain: 0.6, decay: 0.05, length: 0.08 });
    tone(b, 0.09, { freq: 165, gain: 0.6, decay: 0.05, length: 0.1 });
    return normalize(b, 0.45);
  },
};

mkdirSync(outDir, { recursive: true });
for (const [name, make] of Object.entries(sounds)) {
  const file = join(outDir, `${name}.wav`);
  const bytes = wav(make());
  writeFileSync(file, bytes);
  console.log(`${file} (${bytes.length} bytes)`);
}
