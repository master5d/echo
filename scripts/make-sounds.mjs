// Makes the start and stop sounds of the app from formulas. It uses no recordings or samples.
//
// Run: node scripts/make-sounds.mjs [output folder]   (default: src-tauri/resources)
//
// Format: WAV, 16-bit PCM, mono, 44100 Hz. The same script always gives the same files.

import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const RATE = 44100;
const PEAK = 0.85;
const FADE = 0.01; // seconds; the last samples go to zero, so there is no click at the end

// A struck bar: the base tone and a short overtone two octaves above it.
const bar = (start, hz, decay) => (t) => {
  const s = t - start;
  if (s < 0) return 0;
  const attack = 1 - Math.exp(-s / 0.002);
  const base = Math.sin(2 * Math.PI * hz * s) * Math.exp(-s / decay);
  const over =
    0.25 * Math.sin(2 * Math.PI * hz * 4 * s) * Math.exp(-s / (decay / 5));
  return attack * (base + over);
};

// A soft pop: a sine whose pitch slides from one frequency to another.
const pop = (start, from, to, decay) => (t) => {
  const s = t - start;
  if (s < 0) return 0;
  const slide = 0.03;
  const phase = to * s + (from - to) * slide * (1 - Math.exp(-s / slide));
  const attack = 1 - Math.exp(-s / 0.003);
  return attack * Math.sin(2 * Math.PI * phase) * Math.exp(-s / decay);
};

const SOUNDS = {
  marimba_start: [0.4, [bar(0, 392, 0.12), bar(0.09, 587.33, 0.11)]],
  marimba_stop: [0.75, [bar(0, 587.33, 0.2), bar(0.14, 392, 0.22)]],
  pop_start: [0.4, [pop(0, 260, 620, 0.09), pop(0.11, 340, 820, 0.09)]],
  pop_stop: [0.75, [pop(0, 820, 340, 0.18), pop(0.16, 620, 260, 0.2)]],
};

function render(seconds, voices) {
  const n = Math.round(seconds * RATE);
  const x = Array.from({ length: n }, (_, i) => {
    const fade = Math.min(1, (n - 1 - i) / (FADE * RATE));
    return fade * voices.reduce((sum, v) => sum + v(i / RATE), 0);
  });
  const gain = PEAK / Math.max(...x.map(Math.abs));
  return x.map((v) => Math.round(v * gain * 32767));
}

function wav(samples) {
  const b = Buffer.alloc(44 + samples.length * 2);
  b.write("RIFF", 0);
  b.writeUInt32LE(b.length - 8, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); // PCM
  b.writeUInt16LE(1, 22); // mono
  b.writeUInt32LE(RATE, 24);
  b.writeUInt32LE(RATE * 2, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((v, i) => b.writeInt16LE(v, 44 + i * 2));
  return b;
}

const here = dirname(fileURLToPath(import.meta.url));
const out = process.argv[2] ?? join(here, "../src-tauri/resources");
for (const [name, [seconds, voices]] of Object.entries(SOUNDS)) {
  writeFileSync(join(out, `${name}.wav`), wav(render(seconds, voices)));
}
