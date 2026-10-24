// Score + SFX for the Borela promo, synthesized in code. Deterministic (seeded noise).
// 128 BPM, A minor lo-fi: quiet paper-and-pen intro, bell, pluck arpeggio, groove from the drop (beat 14),
// staccato stabs on C·O·D·E, drop-out to air and paper, rising whoosh into the knot. Every cue comes from cues.mjs.
import fs from 'node:fs';
import { BPM, DUR, TYPES, HITS, STABS, BLIPS, WHOOSH, SCRATCH, sh } from './cues.mjs';

export const SR = 48000;
const BEAT = 60 / BPM, TAU = Math.PI * 2;
const B = (i) => sh(i) * BEAT;   // cue beats → time, through the insert map
const N = Math.ceil(SR * DUR);

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function svf() {
  let low = 0, band = 0;
  return (x, fc, q = 0.7) => {
    const f = 2 * Math.sin((Math.PI * Math.min(fc, SR / 6.5)) / SR);
    low += f * band; const high = x - low - q * band; band += f * high;
    return [low, band, high];
  };
}
const note = (m) => 440 * Math.pow(2, (m - 69) / 12);
// Fmaj7 · G6 · Am9 · Em7, one chord per bar
const CH = [[53, 57, 60, 64], [55, 59, 62, 64], [57, 60, 64, 71], [52, 55, 59, 62]];
const ROOTS = [41, 43, 45, 40];
const chordAt = (beat) => Math.floor(beat / 4) % 4;

export function synth() {
  const drums = [new Float32Array(N), new Float32Array(N)];
  const music = [new Float32Array(N), new Float32Array(N)];
  const send = new Float32Array(N);
  const kicks = [];
  let seed = 1;
  function add(bus, t0, len, fn, { g = 1, pan = 0, rev = 0 } = {}) {
    const rng = mulberry32(seed++ * 7919);
    const i0 = Math.round(t0 * SR), n = Math.round(len * SR);
    const gl = g * Math.cos(((pan + 1) * Math.PI) / 4), gr = g * Math.sin(((pan + 1) * Math.PI) / 4);
    const rel = 0.006 * SR;
    for (let k = 0; k < n; k++) {
      const i = i0 + k;
      if (i >= N) break;
      const v = fn(k / SR, k, rng() * 2 - 1) * Math.min(1, (n - k) / rel);
      if (i < 0) continue;
      bus[0][i] += v * gl; bus[1][i] += v * gr; send[i] += v * g * rev;
    }
  }

  // ---------- instruments ----------
  const kick = (t0, g = 1) => {
    kicks.push(t0); let ph = 0;
    add(drums, t0, 0.5, (tt, k, n) => {
      ph += (TAU * (46 + 110 * Math.exp(-tt * 32))) / SR;
      return Math.sin(ph) * Math.exp(-tt * 8) * Math.min(1, k / 20) + n * Math.exp(-tt * 500) * 0.15;
    }, { g });
  };
  const snare = (t0, g = 0.35, pan = 0) => {
    const f = svf();
    add(drums, t0, 0.3, (tt, k, n) => f(n, 1900, 0.8)[1] * Math.exp(-tt * 24) * 2 + Math.sin(TAU * 185 * tt) * Math.exp(-tt * 40) * 0.3, { g, pan, rev: 0.3 });
  };
  const hat = (t0, g = 0.08, pan = 0.2) => {
    const f = svf();
    add(drums, t0, 0.05, (tt, k, n) => f(n, 8200, 0.6)[2] * Math.exp(-tt * 80), { g, pan });
  };
  const sub = (t0, g = 0.75, len = 1.2) => {
    let ph = 0;
    add(drums, t0, len, (tt, k, n) => { ph += (TAU * (38 + 40 * Math.exp(-tt * 9))) / SR; return Math.sin(ph) * Math.exp(-tt * 3) + n * Math.exp(-tt * 300) * 0.25; }, { g });
  };
  const bass = (t0, m, len, g = 0.26) => {
    const f = svf(), fr = note(m); let ph = 0;
    add(music, t0, len, (tt) => { ph = (ph + fr / SR) % 1; return (f(2 * ph - 1, 260 + 500 * Math.exp(-tt * 10), 0.8)[0] * 0.7 + Math.sin(TAU * ph) * 0.8) * Math.min(1, tt * 300); }, { g });
  };
  // lo-fi electric-piano pluck (FM), slightly detuned and wobbly
  const keys = (t0, m, g = 0.08, pan = 0, dec = 5, bright = 1) => {
    const fr = note(m) * (1 + 0.0025 * Math.sin(t0 * 3.1));
    add(music, t0, 1.1, (tt) => Math.sin(TAU * fr * tt + bright * 1.6 * Math.exp(-tt * 9) * Math.sin(TAU * fr * tt)) * Math.exp(-tt * dec) * Math.min(1, tt * 400), { g, pan, rev: 0.45 });
  };
  const pad = (t0, chord, len, g = 0.035, cut = 1100) => {
    CH[chord].forEach((m, vi) => [-1, 1].forEach((d) => {
      const f = svf(), fr = note(m) * Math.pow(2, (d * 7) / 1200); let ph = vi * 0.21 + d * 0.1;
      add(music, t0, len, (tt) => { ph = (ph + fr / SR) % 1; return f(2 * ph - 1, cut, 0.7)[0] * Math.min(1, tt / 0.4, (len - tt) / 0.3); }, { g, pan: d * 0.6, rev: 0.7 });
    }));
  };
  const bell = (t0, m, g = 0.12, len = 3.5) => {
    const fr = note(m);
    add(music, t0, len, (tt) => [[1, 1], [2.76, 0.45], [5.4, 0.22], [8.93, 0.1]].reduce((s, [r, a]) => s + Math.sin(TAU * fr * r * tt) * a * Math.exp(-tt * (0.9 + r * 0.5)), 0) * Math.min(1, tt * 200), { g, rev: 0.7 });
  };
  const stab = (t0, chord, g = 0.12) => {
    CH[chord].forEach((m) => keys(t0, m + 12, g, 0, 14, 1.6));
    const f = svf();
    add(drums, t0, 0.12, (tt, k, n) => f(n, 3000, 0.7)[1] * Math.exp(-tt * 60) * 2, { g: 0.35, rev: 0.3 });
    kick(t0, 0.7);
  };
  const whoosh = (t0, len, rise, g = 0.2) => {
    const f = svf();
    add(drums, t0, len + 0.15, (tt, k, n) => {
      const u = Math.min(1, tt / len), fc = rise ? 400 * Math.pow(14, u) : 5000 * Math.pow(0.1, u);
      const env = tt < len ? (rise ? Math.pow(u, 2) : Math.sin(Math.PI * Math.min(1, u * 1.4)) ** 2) : Math.exp(-(tt - len) * 30);
      return f(n, fc, 1.2)[1] * env * 2.4;
    }, { g, rev: 0.35, pan: rise ? -0.2 : 0.2 });
  };
  const click = (t0, j) => {
    const f = svf(), fr = 2400 + (j % 4) * 260;
    add(drums, t0, 0.04, (tt, k, n) => (f(n, 4200, 0.6)[1] * 1.6 + Math.sin(TAU * fr * tt) * 0.35) * Math.exp(-tt * 140), { g: 0.06, pan: 0.15 * ((j % 3) - 1) });
  };
  const scratch = (t0, len, g = 0.06) => {
    const f = svf();
    add(drums, t0, len, (tt, k, n) => f(n, 2900 + 1100 * Math.sin(tt * 41), 1.7)[1] * (0.55 + 0.45 * Math.sin(tt * 27)) * Math.min(1, tt * 10, (len - tt) * 10), { g, pan: 0.1 });
  };
  const blip = (t0, m, g = 0.05) => {
    const fr = note(m);
    add(music, t0, 0.14, (tt) => (((tt * fr * (tt < 0.05 ? 1 : 1.5)) % 1) < 0.5 ? 1 : -1) * Math.exp(-tt * 18), { g, pan: 0.25 });
  };
  const glitch = (t0, len, g = 0.08) => {
    const r = mulberry32(77);
    add(drums, t0, len, (tt, k, n) => { const step = Math.floor(tt * 48); const hold = Math.floor(k / 40) * 40; return (r() < 0.002 ? 1 : 0) + Math.sin(hold * 0.37 + step) * ((step % 3) ? 0.6 : 0) * Math.exp(-((tt * 48) % 1) * 6); }, { g });
  };
  const rustle = (t0, len, g = 0.03) => {
    const f = svf();
    add(drums, t0, len, (tt, k, n) => f(n, 5000, 0.5)[2] * (0.4 + 0.6 * Math.abs(Math.sin(tt * 2.1) * Math.sin(tt * 5.3))) * Math.min(1, tt * 3, (len - tt) * 3), { g, rev: 0.4 });
  };
  const impact = (t0, g = 0.5) => {
    kick(t0, 1.2); sub(t0, 0.9, 2.2);
    const f = svf();
    add(drums, t0, 1.8, (tt, k, n) => f(n, 4000, 0.5)[2] * Math.exp(-tt * 3) * 0.7, { g: g * 0.5, rev: 0.6 });
  };

  // ---------- arrangement ----------
  // intro · paper, pen and keys (beats 0–8.5)
  pad(0, 2, B(5), 0.022, 700);
  SCRATCH.forEach(([b, l]) => scratch(B(b), l * BEAT));
  for (const [b, s, cps] of TYPES) [...s].forEach((ch, j) => { if (ch !== ' ') click(B(b) + j / cps + 0.01, j); });
  WHOOSH.forEach(([b, l, r]) => whoosh(B(b), l * BEAT, r));
  HITS.forEach((b) => { if (b >= 14 && b < 40) return; sub(B(b), b < 8 ? 0.55 : 0.7, 0.9); });
  // flash: hit + noise splash, then near-silence with a low swell into the bell
  keys(B(4.5), 76, 0.08, 0, 6, 2); keys(B(4.5), 83, 0.05, 0.3, 6, 2);
  pad(B(5.2), 0, B(8.5) - B(5.2), 0.02, 500);
  bell(B(8), 69, 0.13, 4); bell(B(8), 76, 0.06, 4);
  // arpeggio enters soft, opens up at the drop
  const ARP = [0, 2, 1, 3, 2, 1];
  for (let s = 9, drop = sh(14); s < sh(40); s += 0.5) {
    const c = CH[chordAt(s)], m = c[ARP[Math.round(s * 2) % ARP.length]] + 12;
    const soft = s < drop ? 0.035 + (s - 9) / (drop - 9) * 0.03 : 0.06;
    keys(s * BEAT, m, soft, (Math.round(s * 2) % 2 ? 0.35 : -0.35), s < drop ? 6 : 7, s < drop ? 0.7 : 1);
  }
  glitch(B(13), B(14) - B(13), 0.07);
  // groove · beat 14 → 35
  for (let i = 14; i < 40; i++) {
    kick(B(i), i % 4 === 0 ? 1 : 0.85);
    if (i % 2 === 1) snare(B(i), 0.3);
    if (i >= 18) { hat(B(i + 0.5), 0.09); if (i >= 24) { hat(B(i + 0.25), 0.04); hat(B(i + 0.75), 0.04); } }
    bass(B(i), ROOTS[chordAt(sh(i))], BEAT * 0.8);
    if (i % 2 === 0) bass(B(i + 0.75), ROOTS[chordAt(sh(i))] + 12, BEAT * 0.2, 0.18);
  }
  for (let b = 14; b < 40; b += 4) pad(B(b), chordAt(sh(b)), BEAT * 4, 0.025, 1300);
  HITS.filter((b) => b >= 14 && b < 40).forEach((b) => sub(B(b), 0.6, 0.7));
  BLIPS.forEach((b, k) => { blip(B(b), 84 + [0, 3, 5, 7, 10, 7, 12][k]); });
  // C · O · D · E — staccato stabs, drums out
  STABS.forEach((b, k) => stab(B(b), [2, 0, 1, 2][k], 0.1 + k * 0.01));
  // drop-out: air, paper, a rising whoosh into the knot
  pad(B(44), 0, B(47) - B(44) + 0.2, 0.03, 900);
  rustle(B(44), B(47) - B(44), 0.035);
  impact(B(47));
  bell(B(47), 81, 0.09, 3); bell(B(47), 76, 0.06, 3);
  pad(B(47), 2, DUR - B(47), 0.03, 900);
  keys(B(48.6), 72, 0.05, -0.3, 3); keys(B(49.2), 76, 0.045, 0.3, 3); keys(B(49.8), 79, 0.045, 0, 2.5);

  // ---------- mix ----------
  const duck = new Float32Array(N).fill(1);
  for (const kt of kicks) {
    const i0 = Math.round(kt * SR);
    for (let k = 0; k < 0.3 * SR && i0 + k < N; k++) duck[i0 + k] = Math.min(duck[i0 + k], 1 - 0.55 * Math.exp(-k / SR / 0.1));
  }
  const rev = reverb(send);
  const L = new Float32Array(N), R = new Float32Array(N);
  // lo-fi: gentle tape wobble on the music bus is already in keys; soft clip the sum
  for (let i = 0; i < N; i++) {
    const l = drums[0][i] + music[0][i] * duck[i] + rev[0][i] * 0.3;
    const r = drums[1][i] + music[1][i] * duck[i] + rev[1][i] * 0.3;
    L[i] = Math.tanh(l * 1.6) / 1.6; R[i] = Math.tanh(r * 1.6) / 1.6;
  }
  return [L, R];
}

function reverb(x) {
  const chan = (spread) => {
    const combs = [1557, 1617, 1491, 1422, 1277, 1356].map((d) => ({ buf: new Float32Array(Math.round((d + spread) * 1.088)), i: 0, lp: 0 }));
    const aps = [556, 441, 341].map((d) => ({ buf: new Float32Array(Math.round((d + spread) * 1.088)), i: 0 }));
    const y = new Float32Array(x.length);
    for (let n = 0; n < x.length; n++) {
      let s = 0;
      for (const c of combs) { const o = c.buf[c.i]; c.lp = o * 0.7 + c.lp * 0.3; c.buf[c.i] = x[n] * 0.5 + c.lp * 0.84; c.i = (c.i + 1) % c.buf.length; s += o; }
      for (const a of aps) { const o = a.buf[a.i]; const v = -s + o; a.buf[a.i] = s + o * 0.5; a.i = (a.i + 1) % a.buf.length; s = v; }
      y[n] = s * 0.18;
    }
    return y;
  };
  return [chan(0), chan(23)];
}

export function writeWav(path, [L, R]) {
  const n = L.length, buf = Buffer.alloc(44 + n * 8);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 8, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(3, 20); buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 8, 28); buf.writeUInt16LE(8, 32); buf.writeUInt16LE(32, 34);
  buf.write('data', 36); buf.writeUInt32LE(n * 8, 40);
  for (let i = 0; i < n; i++) { buf.writeFloatLE(L[i], 44 + i * 8); buf.writeFloatLE(R[i], 48 + i * 8); }
  fs.writeFileSync(path, buf);
}
export function readWavMono(path) {
  const b = fs.readFileSync(path);
  const n = b.readUInt32LE(40) / 8, out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = (b.readFloatLE(44 + i * 8) + b.readFloatLE(48 + i * 8)) / 2;
  return out;
}
