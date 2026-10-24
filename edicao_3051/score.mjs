// Emotional "inspiring" score for the Natureza em Flores history film, synthesized in code. Deterministic (seeded noise).
// Modelled on the reference mix the client supplied (soft piano/pad intro → sustained strings → rhythmic build with
// claps, hats and bright plucks → full climax → soft outro and a drum fill into the logo). Original composition.
// 96 BPM, E major. The bar grid is anchored so a downbeat lands on "Hoje somos maiores" (39.76 s).
import fs from 'node:fs';

export const SR = 48000, BPM = 96, DUR = 59;
export const BEAT = 60 / BPM, BAR = 4 * BEAT, OFFSET = 39.76 - 16 * BAR;   // = -0.24 s (bar 0 starts just before t=0)
const TAU = Math.PI * 2;
const N = Math.ceil(SR * DUR);
export const bar = (k, b = 0) => OFFSET + k * BAR + b * BEAT;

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
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
const CH = {
  E: { r: 40, v: [64, 68, 71, 76] }, B: { r: 35, v: [63, 66, 71, 75] }, 'C#m': { r: 37, v: [64, 68, 73, 76] },
  A: { r: 33, v: [64, 69, 73, 76] }, Aadd9: { r: 33, v: [64, 69, 71, 73] }, Bsus: { r: 35, v: [64, 66, 71, 76] },
};
// one chord per bar (k = 0..23); bar 16 = 39.76 s
export const PROG = ['E', 'B', 'C#m', 'A', 'E', 'Aadd9', 'C#m', 'A', 'E', 'B', 'C#m', 'Bsus',
  'E', 'B', 'C#m', 'A', 'E', 'B', 'C#m', 'A', 'E', 'Bsus', 'E', 'E'];
const MEL = {
  E: [[0, 80, 1.5], [1.5, 78, 0.5], [2, 76, 2]], B: [[0, 78, 1.5], [1.5, 75, 0.5], [2, 78, 1], [3, 80, 1]],
  'C#m': [[0, 80, 1.5], [1.5, 81, 0.5], [2, 83, 2]], A: [[0, 81, 1], [1, 80, 1], [2, 78, 1], [3, 76, 1]],
  Aadd9: [[0, 83, 4]], Bsus: [[0, 78, 2], [2, 75, 2]],
};
// energy plan per bar: 0 intro · 1 pulse · 2 breath · 3 strings · 4 build · 5 drive · 6 climax · 7 outro · 8 end
const PLAN = [1, 1, 1, 1, 1, 2, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 6, 6, 6, 7, 7, 7, 8, 8];

export function synth() {
  const L = new Float32Array(N), R = new Float32Array(N), send = new Float32Array(N);
  let seed = 1;
  function add(t0, len, fn, { g = 1, pan = 0, rev = 0.3 } = {}) {
    const rng = mulberry32(seed++ * 7919);
    const i0 = Math.round(t0 * SR), n = Math.round(len * SR);
    const gl = g * Math.cos(((pan + 1) * Math.PI) / 4), gr = g * Math.sin(((pan + 1) * Math.PI) / 4);
    const rel = 0.01 * SR;
    for (let k = 0; k < n; k++) {
      const i = i0 + k;
      if (i >= N) break;
      if (i < 0) continue;
      const v = fn(k / SR, k, rng() * 2 - 1) * Math.min(1, (n - k) / rel);
      L[i] += v * gl; R[i] += v * gr; send[i] += v * g * rev;
    }
  }

  // ---------- instruments ----------
  const piano = (t0, m, vel = 0.5, len = 3, pan = 0) => {
    const f0 = hz(m), Bi = 0.0004, bright = 0.45 + vel * 0.8, parts = [];
    for (let p = 1; p <= 10; p++) { const f = f0 * p * Math.sqrt(1 + Bi * p * p); if (f > 9000) break; parts.push([f, Math.pow(bright, p - 1) / p, 1.2 + p * 0.9 + f0 / 600]); }
    const hf = svf();
    add(t0, len, (tt, k, n) => {
      let s = 0; for (const [f, a, d] of parts) s += a * Math.sin(TAU * f * tt) * Math.exp(-tt * d);
      return (s * 0.55 + hf(n, 2500, 1)[1] * Math.exp(-tt * 60) * 0.15) * Math.min(1, tt / 0.004) * vel;
    }, { g: 0.3, pan: pan + (m - 64) / 90, rev: 0.4 });
  };
  // glockenspiel / celesta pluck — the bright "ting" over the build
  const glock = (t0, m, vel = 0.5, pan = 0) => {
    const f = hz(m);
    add(t0, 1.6, (tt) => (Math.sin(TAU * f * tt) + 0.4 * Math.sin(TAU * f * 2.756 * tt) * Math.exp(-tt * 6) + 0.2 * Math.sin(TAU * f * 5.404 * tt) * Math.exp(-tt * 12))
      * Math.exp(-tt * 3.2) * Math.min(1, tt * 2000) * vel, { g: 0.11, pan, rev: 0.5 });
  };
  // soft plucked ostinato (muted guitar / harp-like)
  const pluck = (t0, m, vel = 0.5, pan = 0) => {
    const f = svf(), fr = hz(m); let ph = 0;
    add(t0, 0.5, (tt) => { ph = (ph + fr / SR) % 1; return f(2 * ph - 1, 900 + 3000 * Math.exp(-tt * 18), 0.7)[0] * Math.exp(-tt * 7) * Math.min(1, tt * 800) * vel; }, { g: 0.12, pan, rev: 0.3 });
  };
  const strings = (t0, notes, len, g = 0.05, cut = 2600, atk = 0.8) => {
    notes.forEach((m, vi) => {
      [-1, -0.35, 0.35, 1].forEach((d, j) => {
        const f = svf(), fr = hz(m) * Math.pow(2, (d * 9) / 1200); let ph = (vi * 0.37 + j * 0.21) % 1;
        add(t0, len, (tt) => {
          const vib = 1 + 0.0035 * Math.sin(TAU * (5 + j * 0.3) * tt + vi) * Math.min(1, tt / 1.2);
          ph = (ph + (fr * vib) / SR) % 1;
          return f(2 * ph - 1, cut, 0.8)[0] * Math.min(1, tt / atk) * Math.min(1, (len - tt) / 0.6);
        }, { g: g / 2, pan: d * 0.55, rev: 0.7 });
      });
    });
  };
  const pad = (t0, notes, len, g = 0.04) => {
    notes.forEach((m, vi) => {
      const f = svf(), fr = hz(m); let ph = vi * 0.3, ph2 = vi * 0.17;
      add(t0, len, (tt) => {
        ph = (ph + (fr * 1.003) / SR) % 1; ph2 = (ph2 + (fr * 0.997) / SR) % 1;
        return f((2 * ph - 1) + (2 * ph2 - 1), 900 + 300 * Math.sin(tt * 0.7), 0.6)[0] * Math.min(1, tt / 1.2) * Math.min(1, (len - tt) / 1.0);
      }, { g, pan: (vi % 2 ? 0.4 : -0.4), rev: 0.8 });
    });
  };
  const bass = (t0, m, len, g = 0.2) => {
    const f = svf(), fr = hz(m); let ph = 0;
    add(t0, len, (tt) => { ph = (ph + fr / SR) % 1; return (f(2 * ph - 1, 500 + 600 * Math.exp(-tt * 10), 0.8)[0] * 0.6 + Math.sin(TAU * ph) * 0.8) * Math.min(1, tt * 300) * Math.min(1, (len - tt) / 0.05); }, { g, rev: 0.05 });
  };
  const kick = (t0, g = 0.6) => {
    let ph = 0;
    add(t0, 0.5, (tt, k, n) => { ph += (TAU * (50 + 90 * Math.exp(-tt * 28))) / SR; return Math.sin(ph) * Math.exp(-tt * 8) * Math.min(1, k / 24) + n * Math.exp(-tt * 300) * 0.12; }, { g, rev: 0.05 });
  };
  const clap = (t0, g = 0.25, pan = 0) => {
    const f = svf();
    add(t0, 0.4, (tt, k, n) => {
      let e = 0; for (let j = 0; j < 3; j++) if (tt >= j * 0.012) e = Math.max(e, Math.exp(-(tt - j * 0.012) * 150));
      e = Math.max(e, 0.6 * Math.exp(-tt * 16) * (tt > 0.024));
      return f(n, 1400, 0.8)[1] * e * 2;
    }, { g, pan, rev: 0.45 });
  };
  const snare = (t0, g = 0.25) => {
    const f = svf(); let ph = 0;
    add(t0, 0.35, (tt, k, n) => { ph += (TAU * (190 + 40 * Math.exp(-tt * 40))) / SR; return f(n, 3500, 0.6)[1] * Math.exp(-tt * 18) * 1.4 + Math.sin(ph) * Math.exp(-tt * 25) * 0.5; }, { g, rev: 0.35 });
  };
  const hat = (t0, g = 0.06, open = false, pan = 0.25) => {
    const f = svf();
    add(t0, open ? 0.25 : 0.05, (tt, k, n) => f(n, 8500, 0.6)[2] * Math.exp(-tt * (open ? 14 : 85)), { g, pan, rev: 0.1 });
  };
  const shaker = (t0, g = 0.035, pan = -0.3) => {
    const f = svf();
    add(t0, 0.09, (tt, k, n) => f(n, 6500, 1.2)[1] * Math.sin(Math.PI * Math.min(1, tt / 0.09)), { g, pan, rev: 0.15 });
  };
  const tom = (t0, m, g = 0.3, pan = 0) => {
    let ph = 0; const fr = hz(m);
    add(t0, 0.45, (tt, k, n) => { ph += (TAU * fr * (1 + 0.5 * Math.exp(-tt * 20))) / SR; return Math.sin(ph) * Math.exp(-tt * 9) + n * Math.exp(-tt * 80) * 0.15; }, { g, pan, rev: 0.35 });
  };
  const crash = (t0, g = 0.09, len = 3) => {
    const f = svf();
    add(t0, len, (tt, k, n) => f(n, 6000, 0.5)[2] * Math.exp(-tt * 1.3) * Math.min(1, tt * 80), { g, rev: 0.6 });
  };
  const swell = (t0, t1, g = 0.12) => {
    const f = svf(), len = t1 - t0;
    add(t0, len, (tt, k, n) => f(n, 1500 * Math.pow(5, tt / len), 0.6)[1] * Math.pow(tt / len, 2.5), { g, rev: 0.5 });
  };
  const sub = (t0, g = 0.4, len = 2) => {
    let ph = 0;
    add(t0, len, (tt) => { ph += (TAU * (41 + 20 * Math.exp(-tt * 6))) / SR; return Math.sin(ph) * Math.exp(-tt * 1.8); }, { g, rev: 0.05 });
  };

  // ---------- arrangement ----------
  const arp = (k, ch, vel, oct = 0, rate = 0.5) => {
    const v = CH[ch].v, seq = [v[0], v[1], v[2], v[3], v[2], v[1], v[2], v[3]];
    for (let s = 0; s < 4 / rate; s++) piano(bar(k, s * rate), seq[s % seq.length] + oct, vel * (s % 2 ? 0.78 : 1), 2.2, s % 2 ? 0.15 : -0.15);
  };
  const melody = (k, ch, vel, oct = 0, inst = piano) => MEL[ch].forEach(([b, m, d]) => inst === piano ? piano(bar(k, b), m + oct, vel, Math.max(1.4, d * BEAT + 1)) : inst(bar(k, b), m + oct, vel));
  const glockLine = (k, ch, vel) => {
    const v = CH[ch].v, seq = [v[1] + 12, v[2] + 12, v[3] + 12, v[2] + 12];
    for (let s = 0; s < 8; s++) glock(bar(k, s * 0.5), seq[s % 4], vel * (s % 2 ? 0.6 : 1), s % 2 ? 0.35 : -0.35);
  };
  const groove = (k, lvl) => {
    // lvl: 1 soft (kick 1&3), 2 drive (kick + claps 2&4 + 8th hats), 3 full (plus snare, 16th shaker, kick pickup)
    for (let b = 0; b < 4; b++) {
      if (b % 2 === 0 || lvl >= 3) kick(bar(k, b), lvl >= 3 ? 0.62 : 0.5);
      if (lvl >= 3 && b === 3) kick(bar(k, 3.5), 0.42);
      if (lvl >= 2 && b % 2 === 1) { clap(bar(k, b), lvl >= 3 ? 0.26 : 0.2, 0.1); if (lvl >= 3) snare(bar(k, b), 0.16); }
      if (lvl >= 2) { hat(bar(k, b + 0.5), 0.065); hat(bar(k, b), 0.035, false, -0.2); }
      if (lvl >= 3) [0.25, 0.75].forEach((o) => shaker(bar(k, b + o)));
      else if (lvl >= 1) shaker(bar(k, b + 0.5), 0.03);
    }
  };

  // soft pad bed under the opening, before the first downbeat
  pad(0, [52, 59, 64], bar(3) + 0.5, 0.035);
  PROG.forEach((ch, k) => {
    const c = CH[ch], p = PLAN[k], t = bar(k);
    if (p === 0) {                                     // the old shop: felt piano + pad
      piano(Math.max(0, t), c.r + 12, 0.42, 3); c.v.forEach((m, j) => piano(Math.max(0.02, t + j * 0.035), m, 0.26, 3));
      piano(bar(k, 2), c.v[3] + 12, 0.24, 2.5); piano(bar(k, 3), c.v[2] + 12, 0.2, 2.5);
    } else if (p === 1) {                              // family grew: plucked ostinato + soft pulse
      piano(t, c.r + 12, 0.42, 3); arp(k, ch, 0.24);
      for (let s = 0; s < 8; s++) pluck(bar(k, s * 0.5), c.v[s % 2 ? 2 : 1], 0.5, s % 2 ? 0.3 : -0.3);
      pad(t, [c.r + 24, c.v[1], c.v[2]], BAR + 0.6, 0.03); if (k >= 2) groove(k, 1); else for (let b = 0; b < 4; b++) shaker(bar(k, b + 0.5), 0.028);
      strings(t, [c.v[2] + 12, c.v[3] + 12], BAR + 0.5, 0.02, 6000, 1.2);
    } else if (p === 2) {                              // "Só uma coisa não mudou" — everything holds its breath
      piano(t, c.r + 12, 0.4, 4); c.v.forEach((m, j) => piano(t + j * 0.05, m, 0.25, 4)); piano(bar(k, 2), c.v[3] + 12, 0.22, 3);
      strings(t, [c.r + 12, c.v[1], c.v[3]], BAR + 0.5, 0.04, 1800, 1.4);
    } else if (p === 3) {                              // purpose: bright sustained strings, piano line
      piano(t, c.r + 12, 0.44, 3); arp(k, ch, 0.26); melody(k, ch, 0.4);
      strings(t, [c.r + 12, ...c.v.slice(1), c.v[1] + 12], BAR + 0.5, 0.05, 3600);
      strings(t, [c.v[2] + 12, c.v[3] + 12], BAR + 0.5, 0.025, 7000, 0.6);
      bass(t, c.r, BAR * 0.95, 0.14); for (let b = 0; b < 4; b++) { hat(bar(k, b + 0.5), 0.04); shaker(bar(k, b + 0.25), 0.025); }
    } else if (p === 4) {                              // build: pulse + claps arrive, plucks in 8ths
      piano(t, c.r + 12, 0.46, 3); arp(k, ch, 0.28); melody(k, ch, 0.42);
      for (let s = 0; s < 8; s++) pluck(bar(k, s * 0.5), c.v[[1, 2, 3, 2][s % 4]], 0.45, s % 2 ? 0.3 : -0.3);
      strings(t, [c.r + 12, ...c.v.slice(1), c.v[1] + 12], BAR + 0.5, 0.055, 3800); strings(t, [c.v[2] + 12, c.v[3] + 12], BAR + 0.5, 0.028, 7000, 0.6);
      for (let s = 0; s < 4; s++) bass(bar(k, s), c.r, BEAT * 0.9, 0.16);
      groove(k, k >= 10 ? 2 : 1);
    } else if (p === 5) {                              // three decades: drive, glockenspiel on top
      piano(t, c.r + 12, 0.48, 3); arp(k, ch, 0.3); melody(k, ch, 0.44); glockLine(k, ch, 0.42);
      strings(t, [c.r + 12, ...c.v, c.v[2] + 12], BAR + 0.5, 0.06, 4200); strings(t, [c.v[2] + 12, c.v[3] + 12], BAR + 0.5, 0.03, 7500, 0.5);
      for (let s = 0; s < 8; s++) bass(bar(k, s * 0.5), c.r + (s === 7 ? 7 : 0), BEAT * 0.45, 0.17);
      groove(k, 2);
    } else if (p === 6) {                              // "Hoje somos maiores" — everything in
      piano(t, c.r, 0.6, 3.5); piano(t, c.r + 12, 0.55, 3.5); arp(k, ch, 0.34, 12); melody(k, ch, 0.56); melody(k, ch, 0.4, 12);
      glockLine(k, ch, 0.5); melody(k, ch, 0.55, 12, glock);
      strings(t, [c.r + 12, ...c.v, c.v[2] + 12, c.v[3] + 12], BAR + 0.5, 0.075, 5200, 0.25); strings(t, [c.v[2] + 24, c.v[3] + 12], BAR + 0.5, 0.03, 8000, 0.3);
      for (let s = 0; s < 8; s++) bass(bar(k, s * 0.5), c.r + (s === 7 ? 7 : 0), BEAT * 0.45, 0.2);
      groove(k, 3);
    } else if (p === 7) {                              // "Por isso…" — the drums step back, the line sings
      piano(t, c.r + 12, 0.5, 3.5); arp(k, ch, 0.3); melody(k, ch, 0.5);
      strings(t, [c.r + 12, ...c.v, c.v[2] + 12], BAR + 0.5, 0.065, 4000); strings(t, [c.v[2] + 12, c.v[3] + 12], BAR + 0.5, 0.025, 7000, 0.6);
      bass(t, c.r, BAR * 0.95, 0.16); for (let s = 0; s < 8; s++) pluck(bar(k, s * 0.5), c.v[[1, 2, 3, 2][s % 4]], 0.4, s % 2 ? 0.3 : -0.3);
      if (k === 21) groove(k, 1); else for (let b = 0; b < 4; b += 2) kick(bar(k, b), 0.4);
    } else if (k === 22) {                             // sign-off: the home chord rings out
      kick(t, 0.7); sub(t, 0.45, 2.5); crash(t, 0.1, 4);
      piano(t, c.r, 0.6, 6); piano(t, c.r + 12, 0.55, 6); c.v.forEach((m, j) => piano(t + j * 0.04, m, 0.4, 6));
      strings(t, [c.r + 12, ...c.v, c.v[1] + 12], DUR - t, 0.065, 3000, 0.25);
      [[0.5, 88], [1, 92], [1.5, 95], [2.5, 100]].forEach(([b, m], j) => glock(bar(k, b), m, 0.5, j % 2 ? 0.4 : -0.4));
    }
  });
  // transitions
  [[11, 12], [15, 16]].forEach(([a, b]) => swell(bar(a, 1), bar(b), 0.13));
  for (let s = 0; s < 4; s++) tom(bar(11, 3 + s * 0.25), 50 - s * 3, 0.24, s % 2 ? 0.3 : -0.3);   // fill into "três décadas"
  for (let s = 0; s < 8; s++) snare(bar(15, 2 + s * 0.25), 0.07 + s * 0.025);                    // roll into the climax
  kick(bar(12), 0.6); crash(bar(12), 0.07, 2.5);
  sub(bar(16), 0.5, 2.5); crash(bar(16), 0.11, 3.5);
  crash(bar(19), 0.06, 2.5);
  for (let s = 0; s < 6; s++) tom(bar(21, 2.5 + s * 0.25), 52 - s * 2.5, 0.26, s % 2 ? 0.35 : -0.35);   // fill into the logo
  swell(bar(21, 1), bar(22), 0.1);

  const rev = reverb(send);
  for (let i = 0; i < N; i++) { L[i] = Math.tanh((L[i] + rev[0][i] * 0.42) * 1.15) / 1.15; R[i] = Math.tanh((R[i] + rev[1][i] * 0.42) * 1.15) / 1.15; }
  const fade = Math.round(1.2 * SR);
  for (let i = N - fade; i < N; i++) { const g = (N - i) / fade; L[i] *= g; R[i] *= g; }
  return [L, R];
}

export function mix([mL, mR], voice, { musicGain = 1.35, duckDb = -5, musicOnly = false } = {}) {
  const env = new Float32Array(N);
  let e = 0; const att = Math.exp(-1 / (0.03 * SR)), rel = Math.exp(-1 / (0.45 * SR));
  for (let i = 0; i < N; i++) { const x = Math.abs(voice[i] || 0); e = x > e ? att * e + (1 - att) * x : rel * e + (1 - rel) * x; env[i] = e; }
  const thr = 0.02, duck = Math.pow(10, duckDb / 20);
  const L = new Float32Array(N), R = new Float32Array(N);
  let g = 1;
  for (let i = 0; i < N; i++) {
    const target = env[i] > thr ? duck : 1;
    g += (target - g) * (target < g ? 0.0012 : 0.00006);
    const v = musicOnly ? 0 : voice[i] || 0;
    L[i] = v + mL[i] * musicGain * g; R[i] = v + mR[i] * musicGain * g;
  }
  return [L, R];
}

function reverb(x) {
  const chan = (spread) => {
    const combs = [1557, 1617, 1491, 1422, 1277, 1356, 1188, 1116].map((d) => ({ buf: new Float32Array(Math.round((d + spread) * 1.6)), i: 0, lp: 0 }));
    const aps = [556, 441, 341, 225].map((d) => ({ buf: new Float32Array(Math.round((d + spread) * 1.088)), i: 0 }));
    const y = new Float32Array(x.length);
    for (let n = 0; n < x.length; n++) {
      let s = 0;
      for (const c of combs) { const o = c.buf[c.i]; c.lp = o * 0.6 + c.lp * 0.4; c.buf[c.i] = x[n] * 0.5 + c.lp * 0.86; c.i = (c.i + 1) % c.buf.length; s += o; }
      for (const a of aps) { const o = a.buf[a.i]; const v = -s + o; a.buf[a.i] = s + o * 0.5; a.i = (a.i + 1) % a.buf.length; s = v; }
      y[n] = s * 0.14;
    }
    return y;
  };
  return [chan(0), chan(31)];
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
// raw mono f32le (ffmpeg -f f32le) padded/cut to the film length
export function readRawMono(path) {
  const b = fs.readFileSync(path), n = b.length / 4, out = new Float32Array(N);
  for (let i = 0; i < Math.min(n, N); i++) out[i] = b.readFloatLE(i * 4);
  return out;
}
