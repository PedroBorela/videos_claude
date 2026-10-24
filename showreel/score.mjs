// Score + SFX, synthesized in code. Deterministic (seeded noise).
// 128 BPM, A minor. 32 beats = 15.000 s. Hits follow the same beat map the film uses.
import fs from 'node:fs';

export const SR = 48000, BPM = 128, DUR = 15;
const BEAT = 60 / BPM, TAU = Math.PI * 2;
const B = (i) => i * BEAT;
const N = Math.ceil(SR * DUR);

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// Chamberlin state-variable filter (per-sample cutoff).
function svf() {
  let low = 0, band = 0;
  return (x, fc, q = 0.7) => {
    const f = 2 * Math.sin((Math.PI * Math.min(fc, SR / 6.5)) / SR);
    low += f * band; const high = x - low - q * band; band += f * high;
    return [low, band, high];
  };
}
const note = (m) => 440 * Math.pow(2, (m - 69) / 12);
const CHORDS = { Am: [57, 60, 64], F: [53, 57, 60], C: [55, 60, 64], G: [55, 59, 62] };
const BARS = ['Am', 'Am', 'F', 'G', 'Am', 'F', 'C', 'Am'];
const ROOT = { Am: 33, F: 29, C: 36, G: 31 };

export function synth() {
  const drums = [new Float32Array(N), new Float32Array(N)];
  const music = [new Float32Array(N), new Float32Array(N)];
  const send = new Float32Array(N);
  const kicks = [];
  let seed = 1;

  // add a voice: fn(tt, k, noise) -> sample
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
    add(drums, t0, 0.6, (tt, k, n) => {
      ph += (TAU * (44 + 125 * Math.exp(-tt * 30))) / SR;
      return Math.sin(ph) * Math.exp(-tt * 7) * Math.min(1, k / 20) + n * Math.exp(-tt * 400) * 0.22;
    }, { g });
  };
  const clap = (t0, g = 0.5, pan = 0) => {
    const f = svf();
    add(drums, t0, 0.35, (tt, k, n) => {
      let e = 0; for (let j = 0; j < 3; j++) if (tt >= j * 0.011) e = Math.max(e, Math.exp(-(tt - j * 0.011) * 160));
      e = Math.max(e, 0.75 * Math.exp(-tt * 20) * (tt > 0.022));
      return f(n, 1500, 0.9)[1] * e * 2.2 + Math.sin(TAU * 190 * tt) * Math.exp(-tt * 35) * 0.25;
    }, { g, pan, rev: 0.25 });
  };
  const hat = (t0, g = 0.12, open = false, pan = 0.2) => {
    const f = svf();
    add(drums, t0, open ? 0.3 : 0.06, (tt, k, n) => f(n, 7800, 0.6)[2] * Math.exp(-tt * (open ? 13 : 70)), { g, pan });
  };
  const sub = (t0, g = 0.8, len = 1.6) => {
    let ph = 0;
    add(drums, t0, len, (tt) => { ph += (TAU * (36 + 34 * Math.exp(-tt * 7))) / SR; return Math.sin(ph) * Math.exp(-tt * 2.4); }, { g });
  };
  const crash = (t0, g = 0.25, len = 2) => {
    const f = svf();
    add(drums, t0, len, (tt, k, n) => f(n, 5200, 0.5)[2] * Math.exp(-tt * 2.2), { g, rev: 0.5 });
  };
  const bass = (t0, m, len, g = 0.32) => {
    const f = svf(), fr = note(m); let ph = 0;
    add(music, t0, len, (tt) => {
      ph = (ph + fr / SR) % 1;
      const saw = 2 * ph - 1, s = Math.sin(TAU * ph);
      return (f(saw, 220 + 900 * Math.exp(-tt * 14), 0.8)[0] * 0.9 + s * 0.7) * Math.min(1, tt * 400);
    }, { g });
  };
  const stab = (t0, chord, g = 0.11, len = 0.32, rev = 0.35) => {
    CHORDS[chord].forEach((m, vi) => [-1, 0, 1].forEach((d) => {
      const f = svf(), fr = note(m + 12) * Math.pow(2, (d * 9) / 1200); let ph = (vi * 0.31 + d * 0.17) % 1;
      add(music, t0, len, (tt) => {
        ph = (ph + fr / SR) % 1;
        return f(2 * ph - 1, 700 + 3200 * Math.exp(-tt * 11), 0.6)[0] * Math.exp(-tt * 6) * Math.min(1, tt * 300);
      }, { g, pan: d * 0.5, rev });
    }));
  };
  const pluck = (t0, m, g = 0.1, pan = 0) => {
    const fr = note(m);
    add(music, t0, 0.5, (tt) => Math.sin(TAU * fr * tt + 2.4 * Math.exp(-tt * 14) * Math.sin(TAU * fr * 2 * tt)) * Math.exp(-tt * 8) * Math.min(1, tt * 500), { g, pan, rev: 0.4 });
  };
  const pad = (t0, chord, len, g = 0.05) => {
    CHORDS[chord].forEach((m, vi) => [-1, 1].forEach((d) => {
      const f = svf(), fr = note(m) * Math.pow(2, (d * 6) / 1200); let ph = vi * 0.2;
      add(music, t0, len, (tt) => {
        ph = (ph + fr / SR) % 1;
        return f(2 * ph - 1, 1300, 0.7)[0] * Math.min(1, tt / 0.05) * Math.exp(-tt * 0.9);
      }, { g, pan: d * 0.6, rev: 0.6 });
    }));
  };
  const whoosh = (tEnd, len = 0.45, g = 0.22, f0 = 500, f1 = 4000) => {
    const f = svf();
    add(drums, tEnd - len, len + 0.12, (tt, k, n) => {
      const u = Math.min(1, tt / len);
      const env = tt < len ? Math.pow(u, 2.2) : Math.exp(-(tt - len) * 30);
      return f(n, f0 * Math.pow(f1 / f0, u), 1.2)[1] * env * 2.5;
    }, { g, rev: 0.3 });
  };
  const riser = (t0, t1, g = 0.18) => {
    const f = svf(), len = t1 - t0;
    add(drums, t0, len, (tt, k, n) => { const u = tt / len; return f(n, 300 * Math.pow(22, u), 1.0)[1] * u * u * 2; }, { g, rev: 0.3 });
  };
  const tick = (t0, fr = 1100, g = 0.12, pan = 0) => {
    add(drums, t0, 0.08, (tt, k, n) => (Math.sin(TAU * fr * tt) * 0.8 + n * 0.3) * Math.exp(-tt * 70), { g, pan });
  };
  const boing = (t0, f0, f1, g = 0.14) => {
    let ph = 0;
    add(music, t0, 0.35, (tt) => {
      const u = Math.min(1, tt / 0.22); const e = 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * Math.pow(u - 1, 2);
      ph += (TAU * (f0 + (f1 - f0) * e)) / SR; return Math.sin(ph) * Math.exp(-tt * 9);
    }, { g, rev: 0.3 });
  };
  const fallWhistle = (t0, t1) => {
    let ph = 0; const len = t1 - t0;
    add(music, t0, len, (tt) => { const u = tt / len; ph += (TAU * 1500 * Math.pow(0.13, u)) / SR; return Math.sin(ph) * (0.4 + 0.6 * u); }, { g: 0.07, rev: 0.2 });
  };
  const glide = (t0, len, preset, g = 0.05) => {
    // sonified easing: pitch follows the curve the ball is running on
    const bz = (s, a, b) => 3 * (1 - s) * (1 - s) * s * a + 3 * (1 - s) * s * s * b + s * s * s;
    const yAt = (p) => { let lo = 0, hi = 1; for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; bz(m, preset[0], preset[2]) < p ? (lo = m) : (hi = m); } return bz(lo, preset[1], preset[3]); };
    let ph = 0;
    add(music, t0, len, (tt) => { const y = yAt(Math.min(1, tt / len)); ph += (TAU * (330 + 660 * y)) / SR; return Math.sin(ph) * Math.min(1, tt * 80) * Math.min(1, (len - tt) * 40); }, { g, pan: -0.3, rev: 0.3 });
  };
  const scribble = (t0, t1, g = 0.05) => {
    const f = svf(), len = t1 - t0;
    add(drums, t0, len, (tt, k, n) => f(n, 2600 + 900 * Math.sin(tt * 37), 1.6)[1] * (0.6 + 0.4 * Math.sin(tt * 23)) * Math.min(1, tt * 8, (len - tt) * 8), { g, pan: 0.15 });
  };

  // ---------- arrangement ----------
  // bar 0 · hook
  fallWhistle(0, B(1));
  kick(B(1), 1.1); sub(B(1), 0.7); crash(B(1), 0.22); stab(B(1), 'Am', 0.12);
  kick(B(2)); stab(B(2), 'Am', 0.1); kick(B(2.5), 0.9); stab(B(2.5), 'Am', 0.1); tick(B(3), 900, 0.1);
  for (let s = 3; s < 4; s += 0.25) hat(B(s), 0.06 + (s - 3) * 0.08);
  whoosh(B(4), 0.6, 0.25);

  // bars 1–3 · groove
  for (let i = 4; i < 16; i++) {
    if (i < 15) kick(B(i));
    if (i % 2 === 1 && i < 14) clap(B(i));
    hat(B(i + 0.5), 0.12);
    if (i >= 12) { hat(B(i + 0.25), 0.05); hat(B(i + 0.75), 0.05); }
    const bar = BARS[Math.floor(i / 4)];
    bass(B(i + 0.5), ROOT[bar], BEAT * 0.45);
  }
  for (let bar = 1; bar <= 3; bar++) [0.5, 1.5, 2.75, 3.5].forEach((o) => stab(B(bar * 4 + o), BARS[bar], 0.09));
  stab(B(6), 'Am', 0.1); crash(B(6), 0.12, 1);
  whoosh(B(8), 0.5, 0.2, 400, 3000);
  // morph: boings + 16th arp
  [[8, 180, 420], [9, 300, 560], [10, 260, 640], [11, 340, 760]].forEach(([b, a, c]) => boing(B(b), a, c));
  const arp = [65, 69, 72, 76, 72, 69, 67, 72];
  for (let s = 0; s < 16; s++) pluck(B(8 + s * 0.25), arp[s % 8], 0.06, s % 2 ? 0.3 : -0.3);
  whoosh(B(12), 0.45, 0.2, 2500, 600);
  // easing: preset ticks + sonified curve, riser + roll
  const PRE = [[0.33, 0.33, 0.67, 0.67], [0.16, 1, 0.3, 1], [0.65, 0, 0.35, 1], [0.34, 1.56, 0.64, 1]];
  for (let k = 0; k < 4; k++) { if (k) tick(B(12 + k), 1600, 0.09, -0.2); glide(B(12 + k) + 0.03, 0.8 * BEAT - 0.03, PRE[k]); }
  riser(B(12), B(16), 0.2);
  for (let s = 14; s < 15; s += 0.25) clap(B(s), 0.18 + (s - 14) * 0.25);
  for (let s = 15; s < 16; s += 0.125) clap(B(s), 0.3 + (s - 15) * 0.4);
  whoosh(B(16), 0.5, 0.28, 300, 6000);

  // bars 4–6 · drop
  kick(B(16), 1.15); sub(B(16), 0.85); crash(B(16), 0.3);
  for (let i = 16; i < 28; i++) {
    if (i > 16) kick(B(i));
    if (i % 2 === 1) clap(B(i), 0.5);
    for (let s = 0; s < 4; s++) hat(B(i + s * 0.25), s === 2 ? 0.13 : 0.06, s === 2 && i % 4 === 3, s % 2 ? 0.3 : -0.2);
    const bar = BARS[Math.floor(i / 4)];
    for (let s = 1; s < 4; s++) bass(B(i + s * 0.25), ROOT[bar] + (s === 3 && i % 2 ? 12 : 0), BEAT * 0.22, 0.3);
  }
  for (let bar = 4; bar <= 6; bar++) [0.5, 1.5, 2.75, 3.5].forEach((o) => stab(B(bar * 4 + o), BARS[bar], 0.08));
  // tunnel: words fly past the camera, clay plane at the end
  [17.55, 18.55, 19.45].forEach((b) => whoosh(B(b), 0.4, 0.22, 600, 5000));
  whoosh(B(20), 0.35, 0.2, 400, 2500); crash(B(20), 0.15, 1.2);
  // draw: pen scribble
  scribble(B(20), B(23.6), 0.06); scribble(B(22), B(23.7), 0.04);
  whoosh(B(24), 0.3, 0.15, 4000, 900);
  // grid: tiles crack, flip, shuffle, collapse
  tick(B(24), 2400, 0.1);
  for (let i = 0; i < 12; i++) { const d = (i % 3) + Math.floor(i / 3); tick(B(24.5) + d * 0.055 + 0.13, 1900 + d * 120, 0.06, ((i % 3) - 1) * 0.5); }
  whoosh(B(26) + 0.25, 0.3, 0.14, 800, 3000);
  for (let n = 0; n < 12; n++) tick(B(26.75) + n * 0.012 + 0.16, 2600 - n * 60, 0.035, 0);
  whoosh(B(28), 0.32, 0.25, 500, 4500);

  // bar 7 · outro
  kick(B(28), 1.2); sub(B(28), 0.9, 1.9); crash(B(28), 0.3, 1.9); stab(B(28), 'Am', 0.16, 0.9, 0.6);
  pad(B(28), 'Am', DUR - B(28), 0.045);
  tick(B(29), 900, 0.1); tick(B(29.5), 1000, 0.07);
  const typeClicks = (t0, text, cps) => [...text].forEach((ch, j) => { if (ch !== ' ') tick(t0 + (j + 1) / cps, 3200 + (j % 3) * 300, 0.025, 0.2); });
  typeClicks(B(29.5), 'PORTFÓLIO — 2026', 30);
  typeClicks(B(28.5), 'Pedro Borela · motion em código', 72);
  whoosh(B(31) + 0.4, 0.4, 0.1, 3000, 700); tick(B(31) + 0.4, 700, 0.12);

  // ---------- mix ----------
  const duck = new Float32Array(N).fill(1);
  for (const kt of kicks) {
    const i0 = Math.round(kt * SR);
    for (let k = 0; k < 0.3 * SR && i0 + k < N; k++) duck[i0 + k] = Math.min(duck[i0 + k], 1 - 0.75 * Math.exp(-k / SR / 0.09));
  }
  const rev = reverb(send);
  const L = new Float32Array(N), R = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const l = drums[0][i] + music[0][i] * duck[i] + rev[0][i] * 0.32;
    const r = drums[1][i] + music[1][i] * duck[i] + rev[1][i] * 0.32;
    L[i] = Math.tanh(l * 1.1) / 1.1; R[i] = Math.tanh(r * 1.1) / 1.1;
  }
  return [L, R];
}

// Schroeder/Freeverb-style reverb, two decorrelated channels.
function reverb(x) {
  const chan = (spread) => {
    const combs = [1557, 1617, 1491, 1422, 1277, 1356].map((d) => ({ buf: new Float32Array(Math.round((d + spread) * 1.088)), i: 0, lp: 0 }));
    const aps = [556, 441, 341].map((d) => ({ buf: new Float32Array(Math.round((d + spread) * 1.088)), i: 0 }));
    const y = new Float32Array(x.length);
    for (let n = 0; n < x.length; n++) {
      let s = 0;
      for (const c of combs) { const o = c.buf[c.i]; c.lp = o * 0.7 + c.lp * 0.3; c.buf[c.i] = x[n] * 0.5 + c.lp * 0.83; c.i = (c.i + 1) % c.buf.length; s += o; }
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
