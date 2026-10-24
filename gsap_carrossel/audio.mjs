// Score + SFX for the animated carousel, one loopable WAV per slide (-14 LUFS each, since Instagram plays them one by one).
// The bed is synthesized here; SFX come from videos_claude/sfx_lib. Every slide is whole bars and every tail is wrapped
// into the start, so each MP4 loops without a seam. node audio.mjs writes them all on its own.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import ffmpeg from 'ffmpeg-static';
import { T, BEAT, BPM, CUES } from './tempo.js';
import { measureBeats } from '../showreel/beats.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ROOT, 'out', 'anim', 'audio');
const SFX = path.join(ROOT, '..', 'sfx_lib', 'sounds');
const SR = 48000;

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- wav io ----------
function readWav(file) {
  const b = fs.readFileSync(file);
  let o = 12, fmt, data;
  while (o < b.length - 8) {
    const id = b.toString('ascii', o, o + 4), n = b.readUInt32LE(o + 4);
    if (id === 'fmt ') fmt = { ch: b.readUInt16LE(o + 10), sr: b.readUInt32LE(o + 12), bits: b.readUInt16LE(o + 22) };
    if (id === 'data') data = b.subarray(o + 8, o + 8 + n);
    o += 8 + n + (n & 1);
  }
  if (fmt.bits !== 16 || fmt.sr !== SR) throw new Error(`${file}: expected 16-bit ${SR} Hz`);
  const n = data.length / 2 / fmt.ch, L = new Float32Array(n), R = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    L[i] = data.readInt16LE(i * 2 * fmt.ch) / 32768;
    R[i] = data.readInt16LE(i * 2 * fmt.ch + (fmt.ch > 1 ? 2 : 0)) / 32768;
  }
  return [L, R];
}
function writeWav(file, [L, R]) {
  const n = L.length, b = Buffer.alloc(44 + n * 4);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34);
  b.write('data', 36); b.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) {
    b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i])) * 32767), 44 + i * 4);
    b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i])) * 32767), 46 + i * 4);
  }
  fs.writeFileSync(file, b);
}

const cache = {};
const snd = (name) => (cache[name] ||= readWav(path.join(SFX, `${name}.wav`)));
function slice([L, R], from, dur) { const a = Math.round(from * SR), n = Math.round(dur * SR); return [L.slice(a, a + n), R.slice(a, a + n)]; }
function fadeOut([L, R], ms = 12) { const k = Math.round((ms / 1000) * SR); for (let i = 0; i < k; i++) { const g = i / k; L[L.length - 1 - i] *= g; R[R.length - 1 - i] *= g; } return [L, R]; }

// ---------- synth voices (mono Float32 at SR) ----------
const voice = (dur, f) => { const n = Math.round(dur * SR), x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = f(i / SR, i); return x; };
const kick = () => voice(0.42, (t) => { const ph = 2 * Math.PI * (45 * t + (65 / 18) * (1 - Math.exp(-18 * t))); return Math.sin(ph) * Math.exp(-7.5 * t) * 0.95 + (t < 0.004 ? 0.25 * (1 - t / 0.004) : 0); });
function noiseHit(dur, decay, seed, hp = 0.92, lp = 1) {
  const R = mulberry32(seed); let l = 0, y = 0, prev = 0;
  return voice(dur, (t) => { const w = R() * 2 - 1; l += (w - l) * (1 - hp); const h = w - l; y += (h - y) * lp; prev = y; return prev * Math.exp(-t / decay); });
}
const tick = () => voice(0.03, (t) => Math.sin(2 * Math.PI * 2400 * t) * Math.exp(-t / 0.006) * 0.6);
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
function epiano(m, dur, vel) {
  const f = hz(m);
  return voice(dur, (t) => {
    const I = 1.6 * Math.exp(-t * 3) + 0.25, a = Math.min(1, t / 0.004) * Math.exp(-t * 1.6);
    return vel * a * Math.sin(2 * Math.PI * f * t + I * Math.sin(2 * Math.PI * f * t)) * (1 + 0.08 * Math.sin(2 * Math.PI * 5 * t));
  });
}
const bassNote = (m, dur) => { const f = hz(m); return voice(dur, (t) => { const a = Math.min(1, t / 0.006) * Math.exp(-t * 4.2); return a * (Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(4 * Math.PI * f * t)); }); };

// Am9 – Fmaj7 – Cmaj7 – G6, one chord per bar
const CHORDS = [[57, [57, 60, 64, 67, 71]], [53, [53, 57, 60, 64]], [48, [55, 59, 60, 64]], [55, [55, 59, 62, 64]]];

function addMono(buf, x, at, g, pan = 0) {
  const [L, R] = buf, a = Math.round(at * SR), gl = g * Math.cos((pan + 1) * Math.PI / 4) * Math.SQRT2, gr = g * Math.sin((pan + 1) * Math.PI / 4) * Math.SQRT2;
  for (let i = 0; i < x.length; i++) { const j = a + i; if (j >= 0 && j < L.length) { L[j] += x[i] * gl; R[j] += x[i] * gr; } }
}
function addStereo(buf, [sl, sr], at, g) {
  const [L, R] = buf, a = Math.round(at * SR);
  for (let i = 0; i < sl.length; i++) { const j = a + i; if (j >= 0 && j < L.length) { L[j] += sl[i] * g; R[j] += sr[i] * g; } }
}
function reverb(x) {
  const out = [new Float32Array(x.length), new Float32Array(x.length)];
  [[1557, 1617, 1491, 1422], [1277, 1356, 1188, 1116]].forEach((ds, ch) => ds.forEach((d) => {
    const y = new Float32Array(x.length);
    for (let i = 0; i < x.length; i++) { y[i] = x[i] + (i >= d ? y[i - d] * 0.8 : 0); out[ch][i] += y[i] * 0.06; }
  }));
  return out;
}

// the bed for one slide, rendered over two cycles; the second cycle carries the first one's tails (seamless loop)
function bed(i, len) {
  const n = Math.round(2 * len * SR), drums = [new Float32Array(n), new Float32Array(n)], keysDry = new Float32Array(n);
  const code = i === 2 || i === 4 || i === 6, beats = T[i].beats, K = kick();
  for (let cyc = 0; cyc < 2; cyc++) for (let k = 0; k < beats; k++) {
    const t0 = cyc * len + k * BEAT, bar = Math.floor(k / 4) % 4, inBar = k % 4;
    if (!code || inBar === 0 || inBar === 2) addMono(drums, K, t0, code ? 0.5 : 0.75);
    addMono(drums, noiseHit(0.08, 0.018, 100 + k + cyc * 97, 0.9), t0 + BEAT / 2, (code ? 0.12 : 0.16) * (k % 2 ? 1 : 0.8), 0.3);
    if (!code) addMono(drums, noiseHit(0.05, 0.01, 300 + k, 0.95), t0 + BEAT * 0.75, 0.06, -0.3);
    if (!code && (inBar === 1 || inBar === 3)) addMono(drums, noiseHit(0.25, 0.06, 500 + k, 0.82, 0.35), t0, 0.24, 0.05);
    if (inBar === 0) {
      const [root, notes] = CHORDS[bar];
      notes.forEach((m, j) => { addMonoTo(keysDry, epiano(m, 1.8, 0.1), t0 + j * 0.012); });
      notes.slice(1).forEach((m) => addMonoTo(keysDry, epiano(m + 12, 0.6, 0.035), t0 + BEAT * 2.5));
      [[0, 0.7], [1.5, 0.45], [2, 0.55], [3.5, 0.4]].forEach(([o, d]) => addMono(drums, bassNote(root - 12, d * BEAT * 2), t0 + o * BEAT, code ? 0.28 : 0.34));
    }
  }
  const wet = reverb(keysDry), out = [new Float32Array(n / 2), new Float32Array(n / 2)];
  const half = n / 2;
  for (let s = 0; s < half; s++) for (let c = 0; c < 2; c++) out[c][s] = drums[c][s + half] + keysDry[s + half] * 0.85 + wet[c][s + half];
  return out;
}
function addMonoTo(x, y, at) { const a = Math.round(at * SR); for (let i = 0; i < y.length && a + i < x.length; i++) x[a + i] += y[i]; }

// keystrokes sliced from a real laptop recording (onsets measured), rotated so they don't repeat
const KEYS = [0.02, 0.165, 0.27, 0.415, 0.54, 0.725];
const key = (j) => fadeOut(slice(snd('macbook_keyboard'), KEYS[j % KEYS.length], 0.09));
const NAMES = { deep: 'deep_whoosh', woosh: 'woosh', pop: 'ui_pop', slap: 'snap_click', select: 'select', gleam: 'gleam', click: 'click', switch: 'switch', zap: 'zap', shutter: 'modern_shutter', confirm: 'confirm', barato: 'button_3', brilho: 'synth_sparkle', suga: 'reverse_suck_hit', riser: 'ui_riser' };

function sfx(i, len) {
  const n = Math.round(2 * len * SR), buf = [new Float32Array(n), new Float32Array(n)], c = CUES[i], R = mulberry32(40 + i);
  const at = [];
  const put = (t, fn) => { for (const cyc of [0, 1]) fn(t + cyc * len); };
  for (const [b, name, g] of c.hits) {
    const t = b * BEAT;
    if (name === 'destaque') put(t, (x) => { addStereo(buf, key(Math.floor(R() * 6)), x, 0.9 * g); addStereo(buf, snd('crispy_click'), x, 0.8 * g); addMono(buf, tick(), x, 0.5 * g); });
    else if (name === 'scroll') put(t, (x) => { for (let k = 0; k < 7; k++) addStereo(buf, snd('crispy_click'), x + k * 0.085, g * 0.5 * (1 - k / 9)); addStereo(buf, snd('woosh'), x, g * 0.35); });
    else put(t, (x) => addStereo(buf, snd(NAMES[name]), x, g * 0.9));
    at.push(t);
  }
  for (const [a, b] of c.teclas || []) {
    let t = a * BEAT; const end = b * BEAT; let j = 0;
    while (t < end) { const tt = t; put(tt, (x) => addStereo(buf, key(j), x, 0.55 + R() * 0.25)); j++; t += 0.075 + R() * 0.05; }
  }
  if (c.linhas) { const [a, b, nL] = c.linhas; for (let k = 0; k < nL; k++) put((a + ((b - a) * k) / nL) * BEAT, (x) => { addStereo(buf, snd('crispy_click'), x, 0.6); addMono(buf, tick(), x, 0.25); }); }
  if (c.letras) { const [a, , nl] = c.letras; for (let k = 0; k < nl; k++) put(a * BEAT + k * 0.07, (x) => addStereo(buf, key(k), x, 0.45)); }
  const half = n / 2;
  return [buf[0].slice(half), buf[1].slice(half)];
}

function loudnorm(raw, out) {
  const p1 = spawnSync(ffmpeg, ['-hide_banner', '-i', raw, '-af', 'loudnorm=I=-14:TP=-1:LRA=11:print_format=json', '-f', 'null', '-'], { encoding: 'utf8' });
  const m = JSON.parse(p1.stderr.slice(p1.stderr.lastIndexOf('{'), p1.stderr.lastIndexOf('}') + 1));
  const af = `loudnorm=I=-14:TP=-1:LRA=11:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`;
  spawnSync(ffmpeg, ['-hide_banner', '-y', '-i', raw, '-af', af, '-ar', String(SR), '-c:a', 'pcm_s16le', out]);
  const v = spawnSync(ffmpeg, ['-hide_banner', '-i', out, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
  return `${v.match(/I:\s+(-?[\d.]+) LUFS/g)?.pop()}, peak ${v.match(/Peak:\s+(-?[\d.]+) dBFS/g)?.pop()?.replace('Peak:', '').trim()}`;
}

export function buildAudio(slides = T.map((_, i) => i + 1)) {
  fs.mkdirSync(OUT, { recursive: true });
  console.time('audio');
  // measure the beat grid on the full-kit bed (slide 1) and check it against the tempo the visuals use
  const probe = bed(0, T[0].beats * BEAT)[0];
  const g = measureBeats(probe, { count: 16, minBpm: 110, maxBpm: 150 });
  fs.writeFileSync(path.join(ROOT, 'beats.json'), JSON.stringify(g, null, 2));
  console.log(`beats: ${g.bpm} BPM (tempo.js ${BPM}), offset ${g.offset}s, residual ${g.residualRmsMs}ms`);
  if (Math.abs(g.bpm - BPM) > 0.5) throw new Error('measured tempo drifts from tempo.js');
  const files = slides.map((s) => {
    const i = s - 1, len = T[i].beats * BEAT;
    const a = bed(i, len), b = sfx(i, len);
    const mix = [0, 1].map((c) => a[c].map((v, k) => (v * 0.55 + b[c][k]) * 0.5));
    const raw = path.join(OUT, `slide-${s}_raw.wav`), out = path.join(OUT, `slide-${s}.wav`);
    writeWav(raw, mix);
    console.log(`slide ${s} audio: ${loudnorm(raw, out)}`);
    fs.rmSync(raw);
    return out;
  });
  // full run for the Estúdio's Ensaio (all slides back to back)
  if (slides.length === T.length) {
    const list = path.join(OUT, 'lista.txt');
    fs.writeFileSync(list, files.map((f) => `file '${path.basename(f)}'`).join('\n'));
    spawnSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', path.join(ROOT, 'out', 'anim', 'trilha.wav')]);
  }
  console.timeEnd('audio');
  return files;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) buildAudio();
