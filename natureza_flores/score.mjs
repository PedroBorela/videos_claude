// Score + SFX for "Muito Além das Flores", synthesized in code. Deterministic (seeded noise).
// 120 BPM, F major, 60 beats = 30.000 s. Hits follow the same beat map the film uses (film.js).
import fs from 'node:fs';

export const SR = 48000, BPM = 120, DUR = 30;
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
const CHORDS = { F: [57, 60, 65], C: [55, 60, 64], Dm: [57, 62, 65], Bb: [58, 62, 65], Fadd9: [57, 60, 65, 67] };
const PROG = ['F', 'C', 'Dm', 'Bb'];
const ROOT = { F: 41, C: 36, Dm: 38, Bb: 34 };
const barChord = (i) => PROG[Math.floor(i / 4) % 4];
// product changes in the film (beat index), each one climbs a step of the F major scale
export const PRODUCTS = [10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 33.5, 35];
const SCALE = [65, 67, 69, 72, 74, 76, 77, 79, 81, 84, 86, 88, 89, 91];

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
    add(drums, t0, 0.55, (tt, k, n) => {
      ph += (TAU * (46 + 120 * Math.exp(-tt * 32))) / SR;
      return Math.sin(ph) * Math.exp(-tt * 7.5) * Math.min(1, k / 20) + n * Math.exp(-tt * 420) * 0.2;
    }, { g });
  };
  const clap = (t0, g = 0.45, pan = 0) => {
    const f = svf();
    add(drums, t0, 0.32, (tt, k, n) => {
      let e = 0; for (let j = 0; j < 3; j++) if (tt >= j * 0.01) e = Math.max(e, Math.exp(-(tt - j * 0.01) * 170));
      e = Math.max(e, 0.7 * Math.exp(-tt * 22) * (tt > 0.02));
      return f(n, 1700, 0.9)[1] * e * 2.2;
    }, { g, pan, rev: 0.3 });
  };
  const hat = (t0, g = 0.1, open = false, pan = 0.2) => {
    const f = svf();
    add(drums, t0, open ? 0.28 : 0.05, (tt, k, n) => f(n, 8200, 0.6)[2] * Math.exp(-tt * (open ? 14 : 80)), { g, pan });
  };
  const shaker = (t0, g = 0.05, pan = -0.3) => {
    const f = svf();
    add(drums, t0, 0.09, (tt, k, n) => f(n, 6000, 1.2)[1] * Math.sin(Math.PI * Math.min(1, tt / 0.09)), { g, pan });
  };
  const sub = (t0, g = 0.8, len = 1.4) => {
    let ph = 0;
    add(drums, t0, len, (tt) => { ph += (TAU * (38 + 30 * Math.exp(-tt * 8))) / SR; return Math.sin(ph) * Math.exp(-tt * 2.6); }, { g });
  };
  const crash = (t0, g = 0.2, len = 2) => {
    const f = svf();
    add(drums, t0, len, (tt, k, n) => f(n, 5600, 0.5)[2] * Math.exp(-tt * 2.3), { g, rev: 0.5 });
  };
  const bass = (t0, m, len, g = 0.3) => {
    const f = svf(), fr = note(m); let ph = 0;
    add(music, t0, len, (tt) => {
      ph = (ph + fr / SR) % 1;
      return (f(2 * ph - 1, 260 + 700 * Math.exp(-tt * 16), 0.8)[0] * 0.8 + Math.sin(TAU * ph) * 0.75) * Math.min(1, tt * 400);
    }, { g });
  };
  // soft electric-piano stab (FM, bell-ish attack)
  const stab = (t0, chord, g = 0.09, len = 0.4, rev = 0.35) => {
    CHORDS[chord].forEach((m, vi) => {
      const fr = note(m + 12);
      add(music, t0, len, (tt) => Math.sin(TAU * fr * tt + 1.6 * Math.exp(-tt * 9) * Math.sin(TAU * fr * tt))
        * Math.exp(-tt * (3.5 / len)) * Math.min(1, tt * 300), { g, pan: (vi - 1) * 0.35, rev });
    });
  };
  // marimba-ish pluck
  const pluck = (t0, m, g = 0.1, pan = 0, rev = 0.35) => {
    const fr = note(m);
    add(music, t0, 0.6, (tt) => (Math.sin(TAU * fr * tt) + 0.35 * Math.sin(TAU * fr * 4 * tt) * Math.exp(-tt * 40))
      * Math.exp(-tt * 9) * Math.min(1, tt * 600), { g, pan, rev });
  };
  const bell = (t0, m, g = 0.06, pan = 0, len = 1.6) => {
    const fr = note(m);
    add(music, t0, len, (tt) => (Math.sin(TAU * fr * tt) * 0.7 + Math.sin(TAU * fr * 2.76 * tt) * 0.25 * Math.exp(-tt * 3) + Math.sin(TAU * fr * 5.4 * tt) * 0.12 * Math.exp(-tt * 6))
      * Math.exp(-tt * 2.2) * Math.min(1, tt * 800), { g, pan, rev: 0.55 });
  };
  const pad = (t0, chord, len, g = 0.045, cutoff = 1400) => {
    CHORDS[chord].forEach((m, vi) => [-1, 1].forEach((d) => {
      const f = svf(), fr = note(m) * Math.pow(2, (d * 7) / 1200); let ph = vi * 0.21 + d * 0.1;
      add(music, t0, len, (tt) => {
        ph = (ph + fr / SR) % 1;
        return f(2 * ph - 1, cutoff, 0.7)[0] * Math.min(1, tt / 0.12) * Math.min(1, (len - tt) / 0.3);
      }, { g, pan: d * 0.6, rev: 0.6 });
    }));
  };
  // tape-stop: a held chord whose playback speed collapses to zero
  const tapeStop = (t0, len, chord, g = 0.12) => {
    CHORDS[chord].forEach((m, vi) => {
      const fr = note(m + 12); let ph = 0;
      add(music, t0, len, (tt) => {
        const u = tt / len, sp = Math.pow(1 - u, 1.6);
        ph += (TAU * fr * sp) / SR;
        return (Math.sin(ph) + 0.3 * Math.sin(2 * ph)) * (1 - u * 0.6);
      }, { g, pan: (vi - 1) * 0.3, rev: 0.2 });
    });
  };
  const whoosh = (tEnd, len = 0.45, g = 0.2, f0 = 500, f1 = 4000) => {
    const f = svf();
    add(drums, tEnd - len, len + 0.12, (tt, k, n) => {
      const u = Math.min(1, tt / len);
      const env = tt < len ? Math.pow(u, 2.2) : Math.exp(-(tt - len) * 30);
      return f(n, f0 * Math.pow(f1 / f0, u), 1.2)[1] * env * 2.5;
    }, { g, rev: 0.3 });
  };
  const riser = (t0, t1, g = 0.16) => {
    const f = svf(), len = t1 - t0;
    add(drums, t0, len, (tt, k, n) => { const u = tt / len; return f(n, 300 * Math.pow(25, u), 1.0)[1] * u * u * 2; }, { g, rev: 0.3 });
  };
  const tick = (t0, fr = 1500, g = 0.08, pan = 0) => {
    add(drums, t0, 0.06, (tt, k, n) => (Math.sin(TAU * fr * tt) * 0.8 + n * 0.25) * Math.exp(-tt * 80), { g, pan });
  };
  // symbol cracking open: bright snap + falling band-pass
  const crack = (t0, g = 0.3) => {
    const f = svf();
    add(drums, t0, 0.5, (tt, k, n) => f(n, 6000 * Math.exp(-tt * 6) + 500, 0.3)[1] * Math.exp(-tt * 9) * 2 + n * Math.exp(-tt * 300) * 0.6, { g, rev: 0.4 });
  };
  // card landing on a table: low thump + paper slap
  const thud = (t0, g = 0.35, pan = 0) => {
    const f = svf(); let ph = 0;
    add(drums, t0, 0.3, (tt, k, n) => {
      ph += (TAU * (90 + 80 * Math.exp(-tt * 40))) / SR;
      return Math.sin(ph) * Math.exp(-tt * 18) + f(n, 2200, 1)[1] * Math.exp(-tt * 45) * 1.2;
    }, { g, pan });
  };
  // route being drawn: rising filtered zip
  const zip = (t0, t1, g = 0.07) => {
    const f = svf(), len = t1 - t0;
    add(drums, t0, len, (tt, k, n) => { const u = tt / len; return f(n, 900 + 3800 * u, 0.35)[1] * (0.4 + 0.6 * Math.abs(Math.sin(tt * 52))) * Math.min(1, tt * 20, (len - tt) * 20); }, { g, pan: 0.2 });
  };
  const revCymbal = (t0, t1, g = 0.16) => {
    const f = svf(), len = t1 - t0;
    add(drums, t0, len, (tt, k, n) => f(n, 7000, 0.5)[2] * Math.pow(tt / len, 3), { g, rev: 0.2 });
  };

  // ---------- arrangement ----------
  // hook · "Você acha que já conhece a Natureza em Flores?"  (B0–B6)
  for (let b = 0; b < 6; b++) kick(B(b), b ? 0.82 : 1);
  sub(B(0), 0.5, 1.2);
  [[0, 77], [0.5, 81], [1, 84], [1.5, 86]].forEach(([b, m], j) => pluck(B(b), m, 0.12, j % 2 ? 0.25 : -0.25));
  stab(B(2), 'F', 0.13, 0.6); crash(B(2), 0.1, 1.2); clap(B(2), 0.3);
  for (let s = 2; s < 5.5; s += 0.25) (s % 0.5 ? shaker(B(s), 0.04) : hat(B(s), 0.09));
  stab(B(3), 'Fadd9', 0.11, 0.6); bell(B(3), 89, 0.05, 0.3); bell(B(3) + 0.08, 93, 0.04, -0.3);
  clap(B(3), 0.32); clap(B(5), 0.32);
  [3.5, 4.5].forEach((b) => bass(B(b), ROOT.F, BEAT * 0.4, 0.26));
  stab(B(4), 'C', 0.07, 0.4);
  tapeStop(B(5.5), B(0.5), 'Fadd9', 0.1);

  // "Talvez não." (B6–B8): music gone, two dry hits
  tick(B(6), 700, 0.12); sub(B(6), 0.35, 0.6);
  kick(B(7), 1.15); sub(B(7), 0.9, 1.4); clap(B(7), 0.5); stab(B(7), 'Dm', 0.07, 0.8, 0.6);
  // the symbol spins up and cracks open (B8–B10)
  riser(B(8), B(10), 0.17);
  for (let s = 9; s < 9.5; s += 0.125) clap(B(s), 0.12 + (s - 9) * 0.4, (s * 8) % 2 ? 0.3 : -0.3);
  crack(B(9.5), 0.32);
  whoosh(B(10), 0.35, 0.22, 400, 5000);

  // montage + cards (B10–B38): each product climbs the scale
  kick(B(10), 1.15); sub(B(10), 0.8); crash(B(10), 0.22);
  for (let i = 10; i < 38; i++) {
    if (i > 10) kick(B(i), i >= 32 ? 0.9 : 1);
    if (i % 2 === 1) clap(B(i), 0.42);
    for (let s = 0; s < 4; s++) (s === 2 ? hat(B(i + 0.5), 0.12, i % 4 === 1) : shaker(B(i + s * 0.25), 0.045, s % 2 ? 0.35 : -0.35));
    const ch = barChord(i - 10);
    bass(B(i + 0.5), ROOT[ch], BEAT * 0.4);
    if (i % 4 === 1) bass(B(i + 0.75), ROOT[ch] + 12, BEAT * 0.2, 0.22);
  }
  for (let bar = 0; bar < 7; bar++) [0, 1.5, 2.5].forEach((o) => stab(B(10 + bar * 4 + o), PROG[bar % 4], 0.075, 0.35));
  PRODUCTS.forEach((b, j) => { pluck(B(b) + 0.004, SCALE[j], 0.085, j % 2 ? 0.4 : -0.4); tick(B(b), 2600 + j * 60, 0.03, j % 2 ? -0.5 : 0.5); });
  whoosh(B(18), 0.3, 0.12, 300, 2500); crash(B(18), 0.1, 1);
  [20, 22, 24].forEach((b) => whoosh(B(b), 0.22, 0.09, 800, 5000));
  [26, 28, 30].forEach((b) => whoosh(B(b), 0.32, 0.1, 2500, 500));
  crash(B(26), 0.1, 1);
  // "Casar." — wedding bells
  [[30, 84], [30.25, 89], [30.5, 93], [30.75, 96]].forEach(([b, m], j) => bell(B(b), m, 0.045, j % 2 ? 0.4 : -0.4, 1.4));
  // cards hit the table, the route draws itself, the house window opens
  whoosh(B(32), 0.25, 0.12, 600, 3000);
  [[32, -0.3], [33.5, 0.35], [35, 0]].forEach(([b, p]) => thud(B(b), 0.38, p));
  zip(B(35.4), B(36.9));
  bell(B(36.9), 96, 0.06, 0.2, 1.2); bell(B(36.9) + 0.05, 89, 0.04, -0.2, 1.2);
  whoosh(B(38), 0.5, 0.18, 300, 6000);

  // "Ou simplesmente florir a casa." (B38–B44): breakdown
  pad(B(38), 'F', B(3), 0.05, 1100); pad(B(41), 'Bb', B(3), 0.05, 1100);
  sub(B(38), 0.4, 1.6);
  [[38.6, 72], [39.5, 81], [39.75, 79], [40, 77], [40.5, 77], [41, 76], [41.5, 72], [42, 74], [42.5, 72]].forEach(([b, m], j) => pluck(B(b), m, 0.09, j % 2 ? 0.2 : -0.2, 0.55));
  riser(B(42), B(44), 0.15);
  for (let s = 43; s < 44; s += 0.125) clap(B(s), 0.08 + (s - 43) * 0.35, (s * 8) % 2 ? 0.25 : -0.25);
  whoosh(B(44), 0.4, 0.2, 400, 5000);

  // wall of everything (B44–B51) → "Tudo isso, num só lugar." (B51–B55)
  kick(B(44), 1.15); sub(B(44), 0.85); crash(B(44), 0.25, 1.8);
  for (let n = 0; n < 14; n++) tick(B(44) + 0.02 + n * 0.028, 2000 + (n % 5) * 180, 0.035, ((n % 3) - 1) * 0.5);
  const WALLCH = ['F', 'F', 'Dm', 'Dm', 'Bb', 'Bb', 'C', 'F', 'F', 'Dm', 'Bb'];
  for (let i = 44; i < 55; i++) {
    if (i > 44) kick(B(i), 0.85);
    if (i % 2 === 1) clap(B(i), 0.38);
    hat(B(i + 0.5), 0.1); shaker(B(i + 0.25), 0.04); shaker(B(i + 0.75), 0.04, 0.35);
    const ch = WALLCH[i - 44];
    bass(B(i + 0.5), ROOT[ch], BEAT * 0.4);
    stab(B(i), ch, 0.07, 0.5);
  }
  whoosh(B(47.5), 0.35, 0.18, 700, 6000);
  whoosh(B(51), 0.4, 0.14, 4000, 600); crash(B(51), 0.12, 1.4);
  whoosh(B(53), 0.3, 0.1, 500, 3500); pluck(B(53), 84, 0.08, 0.3); pluck(B(53.5), 89, 0.07, -0.3);
  revCymbal(B(54), B(55), 0.18);
  whoosh(B(55), 0.4, 0.2, 5000, 300);

  // end card (B55–B60)
  kick(B(55), 1.2); sub(B(55), 0.9, 2.2); crash(B(55), 0.28, 3); stab(B(55), 'Fadd9', 0.15, 2.2, 0.7);
  pad(B(55), 'Fadd9', DUR - B(55), 0.04, 1600);
  [[55.75, 89], [56.25, 93], [56.5, 96], [57, 101]].forEach(([b, m], j) => bell(B(b), m, 0.04, j % 2 ? 0.35 : -0.35, 2));
  const typeClicks = (t0, text, cps) => [...text].forEach((ch, j) => { if (ch !== ' ') tick(t0 + j / cps, 3200 + (j % 3) * 300, 0.02, 0.2); });
  typeClicks(B(57.05), 'Manhuaçu e região', 40);

  // ---------- mix ----------
  const duck = new Float32Array(N).fill(1);
  for (const kt of kicks) {
    const i0 = Math.round(kt * SR);
    for (let k = 0; k < 0.3 * SR && i0 + k < N; k++) duck[i0 + k] = Math.min(duck[i0 + k], 1 - 0.6 * Math.exp(-k / SR / 0.1));
  }
  const rev = reverb(send);
  const L = new Float32Array(N), R = new Float32Array(N);
  const fade = Math.round(0.5 * SR);
  for (let i = 0; i < N; i++) {
    const g = Math.min(1, (N - i) / fade);
    const l = drums[0][i] + music[0][i] * duck[i] + rev[0][i] * 0.32;
    const r = drums[1][i] + music[1][i] * duck[i] + rev[1][i] * 0.32;
    L[i] = (Math.tanh(l * 1.1) / 1.1) * g; R[i] = (Math.tanh(r * 1.1) / 1.1) * g;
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
