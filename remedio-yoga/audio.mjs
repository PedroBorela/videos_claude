// node audio.mjs → out/mix.wav (voz + trilha + SFX, -14 LUFS) e beats.json (grade de tempo da trilha)
// Tudo sintetizado aqui (CLAUDE.md): a trilha muda de clima a cada cena, os SFX caem nos cortes e nos carimbos.
// Ruído só com mulberry32. A grade de tempo vem de cenas.mjs (batidas fortes = cortes e carimbos).
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
import { roteiro, grade } from './cenas.mjs';

const ROOT = import.meta.dirname, OUT = path.join(ROOT, 'out'); fs.mkdirSync(OUT, { recursive: true });
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const SR = 48000;
const T = JSON.parse(fs.readFileSync(path.join(ROOT, 'timing.json')));
const CTRL = (() => { try { return Object.fromEntries(Object.entries(JSON.parse(fs.readFileSync(path.join(ROOT, 'estudio.json'))).controles).map(([k, v]) => [k, v.valor])); } catch { return {}; } })();
const R = roteiro(T, CTRL);
const DUR = R.dur, N = Math.ceil((DUR + 0.5) * SR);
const BEATS = grade(R.fortes, DUR);
const g = (id) => R.cenas.find((s) => s.id === id);

// ---------- básicos ----------
const mulberry32 = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const rnd = mulberry32(2026);
const noise = (n, r = rnd) => { const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = r() * 2 - 1; return a; };
const mtof = (m) => 440 * 2 ** ((m - 69) / 12);
const NOTE = (s) => { const m = s.match(/^([A-G])(#|b)?(-?\d)$/); return 12 * (+m[3] + 1) + { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); };
const F = (s) => mtof(NOTE(s));
const bus = { mus: [new Float32Array(N), new Float32Array(N)], sfx: [new Float32Array(N), new Float32Array(N)], rev: new Float32Array(N) };
const put = (dst, t, a, gain = 1, pan = 0, rev = 0) => {
  const i0 = Math.round(t * SR), gl = gain * Math.cos((pan + 1) * Math.PI / 4) * Math.SQRT2, gr = gain * Math.sin((pan + 1) * Math.PI / 4) * Math.SQRT2;
  for (let i = 0; i < a.length; i++) { const k = i0 + i; if (k < 0 || k >= N) continue; dst[0][k] += a[i] * gl; dst[1][k] += a[i] * gr; if (rev) bus.rev[k] += a[i] * gain * rev; }
};
const env = (a, att, rel) => { const n = a.length, A = Math.max(1, att * SR), Rl = Math.max(1, rel * SR); for (let i = 0; i < n; i++) a[i] *= Math.min(1, i / A) * Math.min(1, (n - i) / Rl); return a; };
// biquad RBJ, frequência pode ser função do tempo (s)
function biquad(x, type, freq, Q = 0.707) {
  const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0, b0, b1, b2, a1, a2;
  const coef = (f) => {
    const w = 2 * Math.PI * Math.min(f, SR * 0.45) / SR, c = Math.cos(w), s = Math.sin(w), al = s / (2 * Q);
    let B0, B1, B2; const A0 = 1 + al;
    if (type === 'lp') { B0 = (1 - c) / 2; B1 = 1 - c; B2 = (1 - c) / 2; } else if (type === 'hp') { B0 = (1 + c) / 2; B1 = -(1 + c); B2 = (1 + c) / 2; } else { B0 = al; B1 = 0; B2 = -al; }
    b0 = B0 / A0; b1 = B1 / A0; b2 = B2 / A0; a1 = (-2 * c) / A0; a2 = (1 - al) / A0;
  };
  const fn = typeof freq === 'function'; if (!fn) coef(freq);
  for (let i = 0; i < x.length; i++) {
    if (fn && i % 32 === 0) coef(freq(i / SR));
    const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v;
  }
  return y;
}
const sine = (n, f, ph = 0) => { const a = new Float32Array(n); let p = ph; for (let i = 0; i < n; i++) { const fr = typeof f === 'function' ? f(i / SR) : f; p += (2 * Math.PI * fr) / SR; a[i] = Math.sin(p); } return a; };
const mul = (a, k) => { for (let i = 0; i < a.length; i++) a[i] *= typeof k === 'function' ? k(i / SR) : k; return a; };
const mix = (...arrs) => { const n = Math.max(...arrs.map((a) => a.length)), o = new Float32Array(n); for (const a of arrs) for (let i = 0; i < a.length; i++) o[i] += a[i]; return o; };

// ---------- instrumentos ----------
const piano = (f, dur = 2.2, vel = 1) => {
  const n = Math.round(dur * SR), o = new Float32Array(n);
  for (let h = 1; h <= 9; h++) {
    const fh = f * h * Math.sqrt(1 + 0.00035 * h * h); if (fh > 16000) break;
    const amp = vel / h ** 1.25, dec = 0.9 + h * 0.55 + f / 900;
    let p = 0; for (let i = 0; i < n; i++) { p += (2 * Math.PI * fh) / SR; o[i] += Math.sin(p) * amp * Math.exp((-dec * i) / SR); }
  }
  return env(o, 0.004, 0.25);
};
const pluck = (f, dur = 0.9, bright = 0.5, r = rnd) => {
  const n = Math.round(dur * SR), L = Math.max(2, Math.round(SR / f)), buf = new Float32Array(L), o = new Float32Array(n);
  for (let i = 0; i < L; i++) buf[i] = r() * 2 - 1;
  let k = 0, prev = 0; const d = 0.5 + bright * 0.49;
  for (let i = 0; i < n; i++) { const v = buf[k]; const nv = d * v + (1 - d) * prev; prev = v; buf[k] = nv * 0.996; o[i] = v; k = (k + 1) % L; }
  return env(biquad(o, 'lp', 2500 + bright * 4000), 0.002, 0.1);
};
const pad = (freqs, dur, cut = 1400, att = 0.8, rel = 1.0, r = rnd) => {
  const n = Math.round(dur * SR), o = new Float32Array(n);
  for (const f of freqs) for (const det of [-0.11, 0, 0.13]) {
    const fr = f * 2 ** (det / 12); let p = r() * 6.28;
    for (let i = 0; i < n; i++) { p += (2 * Math.PI * fr) / SR; let s = 0; for (let h = 1; h <= 7; h++) s += Math.sin(p * h) / h; o[i] += s * 0.12; }
  }
  return env(biquad(o, 'lp', cut, 0.8), att, rel);
};
const kick = (g0 = 1, low = 44) => mul(sine(Math.round(0.5 * SR), (t) => low + 110 * Math.exp(-t * 32)), (t) => g0 * Math.exp(-t * 7.5) * Math.min(1, t * 600));
const hat = (dur = 0.06, g0 = 0.3) => mul(biquad(noise(Math.round(dur * SR)), 'hp', 7500), (t) => g0 * Math.exp(-t * (4 / dur)));
const clap = () => mul(biquad(noise(Math.round(0.22 * SR)), 'bp', 1500, 1.2), (t) => 0.9 * (Math.exp(-t * 26) + 0.5 * Math.exp(-Math.max(0, t - 0.012) * 40) * (t > 0.012) + 0.4 * Math.exp(-Math.max(0, t - 0.024) * 30) * (t > 0.024)));
const shaker = () => mul(biquad(noise(Math.round(0.09 * SR)), 'bp', 6000, 1.5), (t) => 0.35 * Math.sin(Math.PI * Math.min(1, t / 0.09)));
const heart = () => { const o = new Float32Array(Math.round(0.8 * SR)), a = kick(0.9, 40), b = kick(0.6, 38), off = Math.round(0.19 * SR); o.set(a.subarray(0, Math.min(a.length, o.length))); for (let i = 0; i < b.length && off + i < o.length; i++) o[off + i] += b[i]; return o; };
const bowl = (f, dur = 7) => { const n = Math.round(dur * SR), o = new Float32Array(n); [[1, 1, 0.35], [2.76, 0.5, 0.55], [5.4, 0.22, 0.9], [8.9, 0.1, 1.4]].forEach(([r, a, d]) => { for (const dt of [0, 0.9]) { let p = 0; for (let i = 0; i < n; i++) { p += (2 * Math.PI * (f * r + dt)) / SR; o[i] += Math.sin(p) * a * 0.5 * Math.exp((-d * i) / SR); } } }); return env(o, 0.01, 1.5); };
const bird = (r) => { const n = Math.round(0.5 * SR), o = new Float32Array(n); let t0 = 0; const c = 3 + Math.floor(r() * 3); for (let k = 0; k < c; k++) { const f0 = 3000 + r() * 2200, len = 0.05 + r() * 0.05, s = Math.round(t0 * SR); let p = 0; for (let i = 0; i < len * SR && s + i < n; i++) { const tt = i / SR / len; p += (2 * Math.PI * (f0 + 1600 * Math.sin(tt * Math.PI) * (k % 2 ? -1 : 1))) / SR; o[s + i] += Math.sin(p) * Math.sin(Math.PI * tt) * 0.3; } t0 += len + 0.03 + r() * 0.05; } return o; };

// ---------- SFX ----------
const whoosh = (dur = 0.5, lo = 250, hi = 3200, g0 = 0.7) => mul(biquad(noise(Math.round(dur * SR)), 'bp', (t) => lo + (hi - lo) * Math.sin(Math.PI * Math.min(1, t / dur)) ** 2, 1.1), (t) => g0 * Math.sin(Math.PI * Math.min(1, t / dur)) ** 1.6);
const impact = (g0 = 1) => mix(kick(1.2 * g0, 38), mul(biquad(noise(Math.round(0.6 * SR)), 'lp', 1800), (t) => 0.55 * g0 * Math.exp(-t * 9)), mul(sine(Math.round(1.6 * SR), 46), (t) => 0.5 * g0 * Math.exp(-t * 2.4) * Math.min(1, t * 200)));
const thud = (g0 = 0.8) => mix(mul(sine(Math.round(0.35 * SR), (t) => 70 + 90 * Math.exp(-t * 40)), (t) => g0 * Math.exp(-t * 14)), mul(biquad(noise(Math.round(0.05 * SR)), 'bp', 2200, 1), (t) => 0.35 * g0 * Math.exp(-t * 80)));
const popS = (f = 900, g0 = 0.35) => mul(sine(Math.round(0.09 * SR), (t) => f * (1 + 0.6 * Math.exp(-t * 60))), (t) => g0 * Math.exp(-t * 45) * Math.min(1, t * 2000));
const tick = (g0 = 0.25) => mul(biquad(noise(Math.round(0.02 * SR)), 'bp', 3500, 2), (t) => g0 * Math.exp(-t * 300));
const scratch = () => { const d = 0.42; return mul(biquad(noise(Math.round(d * SR)), 'bp', (t) => 700 + 1800 * Math.abs(Math.sin(t * 2 * Math.PI * 7)) * (1 - t / d), 6), (t) => 1.6 * Math.sin(Math.PI * Math.min(1, t / d)) * (0.6 + 0.4 * Math.sin(t * 90))); };
const rewind = (d) => mix(mul(sine(Math.round(d * SR), (t) => 1200 + 2600 * ((t * 9) % 1)), (t) => 0.18 * Math.sin(Math.PI * t / d)), mul(biquad(noise(Math.round(d * SR)), 'hp', 2500), (t) => 0.22 * Math.sin(Math.PI * t / d) * (0.5 + 0.5 * Math.sin(t * 160))));
const riser = (d) => mix(mul(biquad(noise(Math.round(d * SR)), 'bp', (t) => 300 + 5000 * (t / d) ** 2, 1.4), (t) => 0.5 * (t / d) ** 2), mul(sine(Math.round(d * SR), (t) => 220 + 660 * (t / d) ** 2), (t) => 0.08 * (t / d) ** 2));
const lockClick = () => mix(mul(sine(Math.round(0.12 * SR), 2400), (t) => 0.3 * Math.exp(-t * 60)), mul(sine(Math.round(0.12 * SR), 3700), (t) => 0.2 * Math.exp(-t * 70)), tick(0.5));
const swell = (d) => mul(biquad(noise(Math.round(d * SR)), 'hp', (t) => 400 + 6000 * (t / d)), (t) => 0.4 * (t / d) ** 3);

// ---------- trilha: cada clima sobre a grade de batidas ----------
const beatsIn = (a, b) => BEATS.filter((x) => x >= a - 1e-6 && x < b - 1e-6);
const sub8 = (a, b) => { const out = []; for (let i = 0; i + 1 < BEATS.length; i++) { const x = BEATS[i], y = BEATS[i + 1]; if (x >= a - 1e-6 && x < b - 1e-6) out.push(x, (x + y) / 2); } return out; };
const M = (a, t, arr, gain, pan = 0, rev = 0.25) => { if (t >= a.a - 0.001 && t < a.b) put(bus.mus, t, arr, gain, pan, rev); };
const chordsF = [['F3', 'A3', 'C4', 'E4'], ['C3', 'G3', 'C4', 'E4'], ['D3', 'F3', 'A3', 'C4'], ['Bb2', 'F3', 'Bb3', 'D4']].map((c) => c.map(F));
const chordsDm = [['D3', 'F3', 'A3', 'E4'], ['Bb2', 'F3', 'A3', 'D4'], ['G2', 'D3', 'F3', 'Bb3'], ['A2', 'E3', 'G3', 'C#4']].map((c) => c.map(F));
const CLIMA = {
  tenso(a) {
    put(bus.mus, a.a, pad([F('D2'), F('A2'), F('Eb4')], a.b - a.a + 0.6, 600, 0.6, 0.6), 0.5, 0, 0.3);
    beatsIn(a.a, a.b).forEach((t, i) => { if (i % 2 === 0) M(a, t, heart(), 0.55); });
    sub8(a.a, a.b).forEach((t, i) => M(a, t, hat(0.04, 0.12), 1, i % 2 ? 0.3 : -0.3, 0));
  },
  curioso(a) {
    const arp = [F('D4'), F('F4'), F('A4'), F('C5'), F('E5'), F('C5'), F('A4'), F('F4')];
    const bass = [F('D2'), F('Bb1'), F('F2'), F('C2')];
    sub8(a.a, a.b).forEach((t, i) => M(a, t, pluck(arp[i % 8] * (Math.floor(i / 16) % 2 ? 0.891 : 1), 0.8, 0.55), 0.45, (i % 2 ? 0.35 : -0.35), 0.3));
    beatsIn(a.a, a.b).forEach((t, i) => { if (i % 4 === 0) { M(a, t, kick(0.7), 1, 0, 0); M(a, t, pluck(bass[(i / 4) % 4], 1.6, 0.2), 0.85, 0, 0.1); } if (i % 2 === 1) M(a, t, shaker(), 0.7, 0.4, 0.1); });
  },
  impacto(a) { put(bus.mus, a.a, pad([F('D2'), F('A2'), F('D3')], a.b - a.a + 0.4, 450, 0.2, 0.5), 0.45, 0, 0.2); },
  ironia(a) {
    const mel = ['D4', 'F4', 'A4', 'G#4', 'A4', 'F4', 'E4', 'D4', 'A3', 'D4', 'F4', 'E4', 'D4', 'C#4', 'D4', 'A3'].map(F);
    beatsIn(a.a, a.b).forEach((t, i) => { M(a, t, pluck(mel[i % 16], 0.35, 0.8), 0.6, i % 2 ? 0.25 : -0.25, 0.2); if (i % 2 === 0) M(a, t, pluck([F('D2'), F('A1')][(i / 2) % 2], 0.4, 0.3), 0.85, 0, 0); M(a, t, tick(0.18), 1, 0.5, 0); });
  },
  virada(a) { put(bus.mus, a.a, riser(a.b - a.a), 0.9, 0, 0.3); put(bus.mus, a.a, pad([F('A2'), F('E3'), F('A3')], a.b - a.a, 900, 1.2, 0.2), 0.35, 0, 0.3); },
  esperanca(a) {
    const bs = beatsIn(a.a, a.b);
    bs.forEach((t, i) => {
      const bar = Math.floor(i / 4), ch = chordsF[bar % 4];
      if (i % 4 === 0) { put(bus.mus, t, pad(ch, (BEATS[BEATS.indexOf(t) + 4] ?? a.b) - t + 0.3, 1600, 0.3, 0.4), 0.28, 0, 0.35); M(a, t, piano(ch[0] / 2, 2.5, 0.9), 0.4, -0.1, 0.3); }
      M(a, t, piano(ch[1 + (i % 3)] * 2, 1.6, 0.6), 0.22, i % 2 ? 0.3 : -0.3, 0.4);
      if (bar >= 2) { if (i % 2 === 0) M(a, t, kick(0.5), 1, 0, 0); M(a, t, shaker(), 0.6, 0.35, 0.1); }
    });
  },
  triste(a) {
    const bs = beatsIn(a.a, a.b);
    bs.forEach((t, i) => {
      const ch = chordsDm[Math.floor(i / 8) % 4];
      if (i % 8 === 0) { put(bus.mus, t, pad(ch, (BEATS[BEATS.indexOf(t) + 8] ?? a.b) - t + 0.5, 900, 0.8, 0.8), 0.3, 0, 0.5); M(a, t, piano(ch[0] / 2, 3.5, 0.8), 0.4, 0, 0.5); }
      if (i % 2 === 0) M(a, t, piano(ch[1 + ((i / 2) % 3)] * 2, 2.5, 0.5), 0.2, (i % 4 ? 0.3 : -0.3), 0.6);
      if (i % 4 === 0) M(a, t, heart(), 0.4);
    });
  },
  libertacao(a) {
    const bs = beatsIn(a.a, a.b);
    bs.forEach((t, i) => {
      const bar = Math.floor(i / 4), ch = chordsF[bar % 4];
      if (i % 4 === 0) { put(bus.mus, t, pad([...ch, ch[0] * 4], (BEATS[BEATS.indexOf(t) + 4] ?? a.b) - t + 0.3, 3000, 0.08, 0.3), 0.42, 0, 0.35); M(a, t, pluck(ch[0] / 2, 1.4, 0.3), 0.6, 0, 0.1); }
      M(a, t, kick(i % 2 === 0 ? 0.85 : 0), 1, 0, 0); if (i % 2 === 1) M(a, t, clap(), 0.35, 0, 0.2);
      const nx = BEATS[BEATS.indexOf(t) + 1] ?? t + 0.6;
      [0, 0.25, 0.5, 0.75].forEach((q, k) => { const tt = t + (nx - t) * q; M(a, tt, pluck(ch[(k + i) % 4] * 2, 0.5, 0.7), 0.25, k % 2 ? 0.4 : -0.4, 0.25); if (k % 2) M(a, tt, hat(0.05, 0.22), 1, 0.3, 0); });
    });
  },
  reflexao(a) {
    const ch4 = [['F3', 'A3', 'C4'], ['A2', 'E3', 'C4'], ['Bb2', 'F3', 'D4'], ['C3', 'G3', 'E4']].map((c) => c.map(F));
    beatsIn(a.a, a.b).forEach((t, i) => {
      const ch = ch4[Math.floor(i / 4) % 4];
      if (i % 4 === 0) { put(bus.mus, t, pad(ch, (BEATS[BEATS.indexOf(t) + 4] ?? a.b) - t + 0.4, 1100, 0.5, 0.5), 0.3, 0, 0.4); M(a, t, piano(ch[0] / 2, 3, 0.8), 0.35, 0, 0.45); }
      M(a, t, piano(ch[i % 3] * 2, 2, 0.5), 0.2, i % 2 ? 0.25 : -0.25, 0.5);
      if (i % 2 === 1) M(a, t, shaker(), 0.4, 0.4, 0.1);
    });
  },
  final(a) {
    const ch = [F('F2'), F('C3'), F('A3'), F('E4'), F('G4')];
    put(bus.mus, a.a, pad(ch, a.b - a.a + 0.2, 2200, 1.0, 2.0), 0.4, 0, 0.5);
    const mel = ['C5', 'A4', 'G4', 'F4', 'E4', 'F4', 'A4', 'C5'].map(F);
    beatsIn(a.a, a.b - 1.5).forEach((t, i) => { if (i % 2 === 0) M(a, t, piano(mel[(i / 2) % 8], 3, 0.6), 0.25, i % 4 ? 0.3 : -0.3, 0.6); if (i % 4 === 0) M(a, t, piano(ch[0], 4, 0.7), 0.35, 0, 0.5); });
  },
  rew() {}, parada() {},
};

// segmentos de clima (a trilha da libertação entra no "extravasar")
const segs = [];
for (const s of R.cenas) { const h = s.id === 'opa' ? 'tenso' : s.humor; if (segs.length && segs.at(-1).h === h) segs.at(-1).b = s.t1; else segs.push({ h, a: s.t0, b: s.t1 }); }
{ const u = g('urgente'), i = segs.findIndex((x) => x.a === u.t0 || (x.a <= u.t0 && x.b > u.t0)); const s = segs[i]; segs.splice(i, 1, { ...s, b: u.m.ext }, { h: 'libertacao', a: u.m.ext, b: s.b }); }
// junta a libertação com a cena da carga
for (let i = 0; i + 1 < segs.length; i++) if (segs[i].h === segs[i + 1].h) { segs[i].b = segs[i + 1].b; segs.splice(i + 1, 1); i--; }
// o "volta a fita" corta a trilha seco
const fita = g('opa').m.fita;
for (const s of segs) if (s.a < fita && s.b > fita && s.h === 'tenso') s.b = fita;
for (const s of segs) CLIMA[s.h]?.(s);
// cortes secos de trilha: zera o barramento de música depois do fim de cada clima tenso (cauda de pad)
const silence = (a, b, fade = 0.03) => { for (let k = Math.round(a * SR); k < Math.min(N, Math.round(b * SR)); k++) { const w = Math.min(1, (k / SR - a) / fade); for (const ch of bus.mus) ch[k] *= 1 - w; bus.rev[k] *= 1 - w; } };
silence(fita, g('grafico').t0);

// ---------- SFX nos cortes e nos gráficos ----------
const S = (t, a, gain = 1, pan = 0, rev = 0.15) => put(bus.sfx, t, a, gain, pan, rev);
for (const s of R.cenas.slice(1)) if (!['rew1', 'rew2', 'como', 'intro'].includes(s.id)) S(s.t0 - 0.22, whoosh(0.5), 0.6, (hash01(s.t0) - 0.5) * 0.6);
function hash01(x) { return mulberry32(Math.floor(x * 1000))(); }
for (const c of T.cuts) {
  if (c.tipo === 'rew') { S(c.t, rewind(c.fim - c.t), 1.1, 0, 0.1); S(c.fim - 0.02, tick(0.6), 1); }
  else if (!R.cenas.some((s) => Math.abs(s.t0 - c.t) < 0.4)) S(c.t - 0.12, whoosh(0.24, 600, 4200, 0.35), 0.5, hash01(c.t) - 0.5, 0.05);
}
const m = (id) => g(id).m;
// gancho
S(0, impact(0.7), 0.8); S(m('gancho').c, thud(), 0.9); S(m('gancho').e, impact(), 1);
// aula
S(m('aula').local, thud(0.7), 0.8); S(m('aula').local + 0.05, popS(700), 1);
for (let i = 0; i < 20; i++) S(m('aula').n + i * 0.035, popS(800 + i * 25, 0.12), 1, (i % 10) / 10 - 0.45, 0.05);
S(m('aluna').aluna, thud(0.5), 0.7); S(m('aluna').seg, whoosh(0.35, 400, 2500, 0.5), 0.8);
['vir', 'ans', 'dor', 'trav', 'rem'].forEach((k, i) => S(m('fala')[k], popS(600 + i * 90), 1, -0.3));
['o1', 'o2', 'o3'].forEach((k, i) => S(m('opa')[k], thud(0.7 + i * 0.15), 1, (i - 1) * 0.4));
S(m('opa').fita - 0.05, scratch(), 0.9);
S(m('como').como, thud(0.7), 0.8);
['vindo', 'beleza', 'dor', 'trav', 'ans'].forEach((k, i) => S(m('grafico')[k], popS(1000 - i * 90), 0.9, 0.2));
S(m('grafico').rem, impact(0.6), 0.8); S(m('grafico').vir, impact(0.75), 0.9);
S(m('errado').c1, thud(), 0.9); S(m('errado').e1, impact(), 1); S(m('errado').c2, thud(), 1); S(m('errado').e2, impact(1.15), 1.1);
S(m('errado').jeito, thud(), 0.9); S(m('errado').nenhum, impact(), 1);
S(m('dado').muita - 0.3, whoosh(0.4, 300, 2600, 0.6), 0.8); for (let i = 0; i < 12; i++) S(m('dado').muita + 0.1 + i * 0.07, tick(0.3), 1, 0.2);
['ans', 'dep', 'psi'].forEach((k, i) => S(m('dado')[k], popS(500 + i * 120), 1, 0.3));
S(m('veneno').veneno, thud(0.6), 0.8); ['b1', 'b2', 'b3'].forEach((k, i) => S(m('veneno')[k], popS(1100 + i * 100, 0.3), 1, 0.3));
S(m('veneno').ofen, popS(1400, 0.25), 1); S(m('veneno').mito, impact(1.1), 1);
S(m('questao').q, whoosh(0.7, 200, 1500, 0.5), 0.7); S(m('questao').fazer, thud(0.6), 0.8);
['p1', 'p2', 'p3'].forEach((k, i) => S(m('plano')[k], popS(660 + i * 110, 0.4), 1, (i - 1) * 0.4));
['p1ok', 'p2ok', 'proc'].forEach((k, i) => { S(m('plano')[k], popS(1320 + i * 80, 0.3), 1); S(m('plano')[k] + 0.06, popS(1760 + i * 80, 0.2), 1); });
S(m('plano').p1sub, popS(900, 0.25), 1); S(m('plano').nao, popS(500, 0.3), 1);
['c', 'trav', 'dor', 'chor'].forEach((k, i) => S(m('crise')[k] + 0.3, thud(0.5 + i * 0.1), 0.8));
S(m('crise').sem, thud(0.5), 0.6);
S(m('urgente').urg, impact(0.8), 0.9); S(m('urgente').ext - 0.5, swell(0.5), 0.9); S(m('urgente').ext, impact(1.1), 1); S(m('urgente').ext, whoosh(0.9, 200, 5000, 0.8), 0.8);
['emo', 'men', 'cor'].forEach((k, i) => S(m('carga')[k], thud(0.9 + i * 0.1), 1));
S(m('carga').tirar, whoosh(0.9, 300, 6000, 0.8), 0.9);
S(m('presa').trav, thud(0.5), 0.6); S(m('presa').presa - 0.15, lockClick(), 1);
S(m('sessao').psi, popS(700, 0.3), 1); S(m('sessao').conv, popS(1000, 0.3), 1); S(m('sessao').prov, thud(0.6), 0.8);
const tr = g('resumo').t0, mc = g('marca').t0;
S(tr + 0.2, impact(0.5), 0.7); [0, 1, 2].forEach((i) => S(tr + 0.9 + i * 0.12, popS(1200 + i * 150, 0.3), 1));
S(mc - 0.1, whoosh(0.5), 0.6); S(mc + 0.3, bowl(F('F4') / 2, 6.5), 0.9, 0, 0.4);
{ const r = mulberry32(5); for (let i = 0; i < 7; i++) S(mc + 0.8 + i * 0.8 + r() * 0.4, bird(r), 0.35, r() * 1.6 - 0.8, 0.3); }

// ---------- reverb (freeverb simples) ----------
function reverb(x, seed) {
  const combs = [1557, 1617, 1491, 1422].map((d) => Math.round((d + seed) * SR / 44100)), aps = [556, 341].map((d) => Math.round((d + seed / 2) * SR / 44100));
  const y = new Float32Array(x.length);
  for (const d of combs) { const b = new Float32Array(d); let k = 0, lp = 0; for (let i = 0; i < x.length; i++) { const o = b[k]; lp = o * 0.7 + lp * 0.3; b[k] = x[i] + lp * 0.84; y[i] += o * 0.25; k = (k + 1) % d; } }
  for (const d of aps) { const b = new Float32Array(d); let k = 0; for (let i = 0; i < y.length; i++) { const bo = b[k], o = -y[i] + bo; b[k] = y[i] + bo * 0.5; y[i] = o; k = (k + 1) % d; } }
  return y;
}
const revL = reverb(bus.rev, 0), revR = reverb(bus.rev, 23);

// ---------- voz e ducking ----------
function readWav(p) {
  const b = fs.readFileSync(p); let o = 12, fmt, data;
  while (o < b.length) { const id = b.toString('ascii', o, o + 4), sz = b.readUInt32LE(o + 4); if (id === 'fmt ') fmt = { ch: b.readUInt16LE(o + 10), sr: b.readUInt32LE(o + 12), bits: b.readUInt16LE(o + 22) }; if (id === 'data') data = b.subarray(o + 8, o + 8 + sz); o += 8 + sz + (sz % 2); }
  if (fmt.bits !== 16 || fmt.sr !== SR) throw Error('voice.wav precisa ser 48 kHz 16 bits');
  const n = data.length / 2 / fmt.ch, a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = data.readInt16LE(i * 2 * fmt.ch) / 32768; return a;
}
const voz = readWav(path.join(ROOT, 'assets', 'voice.wav'));
let vpk = 0; for (const v of voz) vpk = Math.max(vpk, Math.abs(v));
const duck = new Float32Array(N); { let e = 0; const att = Math.exp(-1 / (0.02 * SR)), rel = Math.exp(-1 / (0.35 * SR)); for (let i = 0; i < N; i++) { const v = i < voz.length ? Math.abs(voz[i]) / vpk : 0; e = v > e ? att * e + (1 - att) * v : rel * e + (1 - rel) * v; duck[i] = e; } }

const L = new Float32Array(N), Rr = new Float32Array(N);
const VG = 0.9 / vpk;
for (let i = 0; i < N; i++) {
  const v = i < voz.length ? voz[i] * VG : 0;
  const d = Math.min(1, duck[i] * 3.2);
  const mg = 0.5 * (1 - 0.62 * d);
  const fade = Math.min(1, (DUR - i / SR) / 1.6);
  const tail = Math.max(0, fade);
  L[i] = (v * 0.95 + (bus.mus[0][i] + revL[i] * 0.55) * mg + bus.sfx[0][i] * 0.55) * (i / SR > DUR - 1.6 ? tail : 1);
  Rr[i] = (v * 0.95 + (bus.mus[1][i] + revR[i] * 0.55) * mg + bus.sfx[1][i] * 0.55) * (i / SR > DUR - 1.6 ? tail : 1);
}
let pk = 0; for (let i = 0; i < N; i++) pk = Math.max(pk, Math.abs(L[i]), Math.abs(Rr[i]));
const raw = path.join(OUT, 'mix_raw.wav');
{
  const n = Math.round(DUR * SR), b = Buffer.alloc(44 + n * 4), k = 0.95 / pk;
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) { b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i] * k)) * 32767), 44 + i * 4); b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, Rr[i] * k)) * 32767), 46 + i * 4); }
  fs.writeFileSync(raw, b);
}
// -14 LUFS em duas passadas, pico verdadeiro -1 dBTP
const p1 = spawnSync(FFMPEG, ['-hide_banner', '-i', raw, '-af', 'loudnorm=I=-14:TP=-1:LRA=11:print_format=json', '-f', 'null', '-'], { encoding: 'utf8' });
const mj = JSON.parse(p1.stderr.slice(p1.stderr.lastIndexOf('{'), p1.stderr.lastIndexOf('}') + 1));
const af = `loudnorm=I=-14:TP=-1:LRA=11:measured_I=${mj.input_i}:measured_TP=${mj.input_tp}:measured_LRA=${mj.input_lra}:measured_thresh=${mj.input_thresh}:offset=${mj.target_offset}:linear=true`;
spawnSync(FFMPEG, ['-hide_banner', '-y', '-i', raw, '-af', af, '-ar', '48000', '-c:a', 'pcm_s24le', path.join(OUT, 'mix.wav')]);
const v = spawnSync(FFMPEG, ['-hide_banner', '-i', path.join(OUT, 'mix.wav'), '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
console.log(`mix: ${DUR.toFixed(2)} s, ${v.match(/I:\s+(-?[\d.]+) LUFS/g)?.pop()}, pico ${v.match(/Peak:\s+(-?[\d.]+) dBFS/g)?.pop()}`);
console.log('climas: ' + segs.map((s) => `${s.h} ${s.a.toFixed(1)}-${s.b.toFixed(1)}`).join(' | '));
fs.writeFileSync(path.join(ROOT, 'beats.json'), JSON.stringify({ bpm: +(60 / ((BEATS.at(-1) - BEATS[0]) / (BEATS.length - 1))).toFixed(2), fortes: R.fortes, beats: BEATS }, null, 0));
// checagem: quanto a trilha fica abaixo da voz em cada clima (dB, RMS)
if (process.argv.includes('--check')) {
  const db = (x) => (10 * Math.log10(x + 1e-12)).toFixed(1);
  for (const s of segs) {
    let ev = 0, em = 0, es = 0; const a = Math.round(s.a * SR), b = Math.min(N, Math.round(s.b * SR));
    for (let i = a; i < b; i++) { const v = i < voz.length ? voz[i] * VG : 0; const d = Math.min(1, duck[i] * 3.2), mg = 0.5 * (1 - 0.62 * d); const mu = (bus.mus[0][i] + revL[i] * 0.55) * mg; ev += v * v; em += mu * mu; es += (bus.sfx[0][i] * 0.55) ** 2; }
    console.log(s.h.padEnd(11), 'voz', db(ev / (b - a)), 'trilha', db(em / (b - a)), 'sfx', db(es / (b - a)));
  }
}
