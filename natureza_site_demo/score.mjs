// Score + SFX for the Natureza Em Flores site demo, synthesized in code. Deterministic (seeded noise).
// 120 BPM, F major, 96 beats = 48 s. Every hit/SFX is read from timeline.js, the same cue sheet film.js draws from.
import fs from 'node:fs';
import './timeline.js';

const TL = globalThis.TL;
export const SR = 48000, BPM = TL.bpm, DUR = TL.beats * 60 / TL.bpm;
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
function svf() {
  let low = 0, band = 0;
  return (x, fc, q = 0.7) => {
    const f = 2 * Math.sin((Math.PI * Math.min(fc, SR / 6.5)) / SR);
    low += f * band; const high = x - low - q * band; band += f * high;
    return [low, band, high];
  };
}
const note = (m) => 440 * Math.pow(2, (m - 69) / 12);
const CHORDS = { F: [57, 60, 65], C: [55, 60, 64], Dm: [57, 62, 65], Bb: [58, 62, 65], Fadd9: [57, 60, 65, 67], Gm: [58, 62, 67] };
const PROG = ['F', 'C', 'Dm', 'Bb'];
const ROOT = { F: 41, C: 36, Dm: 38, Bb: 34, Gm: 43, Fadd9: 41 };
const barChord = (b) => PROG[Math.floor(b / 4) % 4];
const SCALE = [65, 67, 69, 72, 74, 76, 77, 79, 81, 84, 86, 88, 89, 91, 93, 96];

export function synth() {
  const drums = [new Float32Array(N), new Float32Array(N)];
  const music = [new Float32Array(N), new Float32Array(N)];
  const sfx = [new Float32Array(N), new Float32Array(N)];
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
      ph += (TAU * (48 + 115 * Math.exp(-tt * 30))) / SR;
      return Math.sin(ph) * Math.exp(-tt * 7.5) * Math.min(1, k / 20) + n * Math.exp(-tt * 420) * 0.18;
    }, { g });
  };
  const clap = (t0, g = 0.42, pan = 0) => {
    const f = svf();
    add(drums, t0, 0.3, (tt, k, n) => {
      let e = 0; for (let j = 0; j < 3; j++) if (tt >= j * 0.01) e = Math.max(e, Math.exp(-(tt - j * 0.01) * 170));
      e = Math.max(e, 0.7 * Math.exp(-tt * 22) * (tt > 0.02));
      return f(n, 1800, 0.9)[1] * e * 2.2;
    }, { g, pan, rev: 0.28 });
  };
  const hat = (t0, g = 0.09, open = false, pan = 0.2) => {
    const f = svf();
    add(drums, t0, open ? 0.26 : 0.05, (tt, k, n) => f(n, 8400, 0.6)[2] * Math.exp(-tt * (open ? 14 : 80)), { g, pan });
  };
  const shaker = (t0, g = 0.04, pan = -0.3) => {
    const f = svf();
    add(drums, t0, 0.09, (tt, k, n) => f(n, 6200, 1.2)[1] * Math.sin(Math.PI * Math.min(1, tt / 0.09)), { g, pan });
  };
  const sub = (t0, g = 0.7, len = 1.2) => {
    let ph = 0;
    add(drums, t0, len, (tt) => { ph += (TAU * (40 + 28 * Math.exp(-tt * 8))) / SR; return Math.sin(ph) * Math.exp(-tt * 2.6); }, { g });
  };
  const crash = (t0, g = 0.18, len = 2) => {
    const f = svf();
    add(drums, t0, len, (tt, k, n) => f(n, 5800, 0.5)[2] * Math.exp(-tt * 2.3), { g, rev: 0.5 });
  };
  const bass = (t0, m, len, g = 0.28) => {
    const f = svf(), fr = note(m); let ph = 0;
    add(music, t0, len, (tt) => {
      ph = (ph + fr / SR) % 1;
      return (f(2 * ph - 1, 260 + 700 * Math.exp(-tt * 16), 0.8)[0] * 0.8 + Math.sin(TAU * ph) * 0.75) * Math.min(1, tt * 400);
    }, { g });
  };
  const stab = (t0, chord, g = 0.08, len = 0.4, rev = 0.35) => {
    CHORDS[chord].forEach((m, vi) => {
      const fr = note(m + 12);
      add(music, t0, len, (tt) => Math.sin(TAU * fr * tt + 1.6 * Math.exp(-tt * 9) * Math.sin(TAU * fr * tt))
        * Math.exp(-tt * (3.5 / len)) * Math.min(1, tt * 300), { g, pan: (vi - 1) * 0.35, rev });
    });
  };
  const pluck = (t0, m, g = 0.09, pan = 0, rev = 0.35) => {
    const fr = note(m);
    add(music, t0, 0.6, (tt) => (Math.sin(TAU * fr * tt) + 0.35 * Math.sin(TAU * fr * 4 * tt) * Math.exp(-tt * 40))
      * Math.exp(-tt * 9) * Math.min(1, tt * 600), { g, pan, rev });
  };
  const bell = (t0, m, g = 0.05, pan = 0, len = 1.6) => {
    const fr = note(m);
    add(music, t0, len, (tt) => (Math.sin(TAU * fr * tt) * 0.7 + Math.sin(TAU * fr * 2.76 * tt) * 0.25 * Math.exp(-tt * 3) + Math.sin(TAU * fr * 5.4 * tt) * 0.12 * Math.exp(-tt * 6))
      * Math.exp(-tt * 2.2) * Math.min(1, tt * 800), { g, pan, rev: 0.55 });
  };
  const pad = (t0, chord, len, g = 0.04, cutoff = 1400) => {
    CHORDS[chord].forEach((m, vi) => [-1, 1].forEach((d) => {
      const f = svf(), fr = note(m) * Math.pow(2, (d * 7) / 1200); let ph = vi * 0.21 + d * 0.1;
      add(music, t0, len, (tt) => {
        ph = (ph + fr / SR) % 1;
        return f(2 * ph - 1, cutoff, 0.7)[0] * Math.min(1, tt / 0.12) * Math.min(1, (len - tt) / 0.3);
      }, { g, pan: d * 0.6, rev: 0.6 });
    }));
  };
  const whoosh = (tEnd, len = 0.4, g = 0.16, f0 = 500, f1 = 4000) => {
    const f = svf();
    add(sfx, tEnd - len, len + 0.12, (tt, k, n) => {
      const u = Math.min(1, tt / len);
      const env = tt < len ? Math.pow(u, 2.2) : Math.exp(-(tt - len) * 30);
      return f(n, f0 * Math.pow(f1 / f0, u), 1.2)[1] * env * 2.5;
    }, { g, rev: 0.3 });
  };
  const riser = (t0, t1, g = 0.14) => {
    const f = svf(), len = t1 - t0;
    add(sfx, t0, len, (tt, k, n) => { const u = tt / len; return f(n, 300 * Math.pow(25, u), 1.0)[1] * u * u * 2; }, { g, rev: 0.3 });
  };
  const tick = (t0, fr = 1500, g = 0.06, pan = 0) => {
    add(sfx, t0, 0.05, (tt, k, n) => (Math.sin(TAU * fr * tt) * 0.8 + n * 0.3) * Math.exp(-tt * 90), { g, pan });
  };
  // finger tap on glass: soft low knock + tiny click
  const tap = (t0, g = 0.32) => {
    let ph = 0; const f = svf();
    add(sfx, t0, 0.14, (tt, k, n) => {
      ph += (TAU * (210 + 260 * Math.exp(-tt * 60))) / SR;
      return Math.sin(ph) * Math.exp(-tt * 38) + f(n, 3800, 1)[1] * Math.exp(-tt * 260) * 0.9;
    }, { g });
  };
  // bubbly pop for stickers / chips
  const pop = (t0, m, g = 0.07, pan = 0) => {
    let ph = 0; const fr = note(m);
    add(sfx, t0, 0.16, (tt) => { ph += (TAU * fr * (0.7 + 0.5 * Math.min(1, tt / 0.03))) / SR; return Math.sin(ph) * Math.exp(-tt * 26) * Math.min(1, tt * 900); }, { g, pan, rev: 0.25 });
  };
  const typeClicks = ([b, text, cps]) => [...text].forEach((ch, j) => {
    if (ch !== ' ') tick(B(b) + j / cps, 2900 + ((j * 7) % 5) * 220, 0.026, ((j % 3) - 1) * 0.25);
  });

  // ---------- arrangement ----------
  const groove = (b0, b1, { kickG = 0.9, full = true } = {}) => {
    for (let i = b0; i < b1; i++) {
      kick(B(i), kickG);
      if (i % 2 === 1) clap(B(i), 0.38);
      hat(B(i + 0.5), 0.085, full && i % 4 === 3);
      if (full) { shaker(B(i + 0.25), 0.035, -0.35); shaker(B(i + 0.75), 0.035, 0.35); }
      const ch = barChord(i);
      bass(B(i + 0.5), ROOT[ch], BEAT * 0.42);
      if (i % 4 === 3) bass(B(i + 0.75), ROOT[ch] + 12, BEAT * 0.2, 0.2);
    }
    for (let bar = Math.ceil(b0 / 4) * 4; bar < b1; bar += 4) [0, 1.5, 2.5].forEach((o) => bar + o < b1 && stab(B(bar + o), barChord(bar), 0.065, 0.35));
  };

  // hook (B0–B8)
  kick(B(0), 1.1); sub(B(0), 0.6, 1.4); stab(B(0), 'Fadd9', 0.12, 0.9); crash(B(0), 0.12, 1.6);
  [[0.5, 77], [1.5, 81], [2.5, 84], [3.5, 86]].forEach(([b, m], j) => pluck(B(b), m, 0.11, j % 2 ? 0.25 : -0.25));
  for (let i = 2; i < 8; i++) { kick(B(i), 0.8); if (i % 2 === 1) clap(B(i), 0.34); hat(B(i + 0.5), 0.08); }
  for (let i = 4; i < 8; i++) bass(B(i + 0.5), ROOT[barChord(i)], BEAT * 0.4, 0.24);
  riser(B(6.5), B(8), 0.12);

  // site (B8–B16): lighter, half-time while the URL is typed
  [8, 10, 12, 14].forEach((i) => kick(B(i), 0.85)); [11, 15].forEach((i) => clap(B(i), 0.34));
  for (let i = 8; i < 16; i++) { hat(B(i + 0.5), 0.07); bass(B(i + 0.5), ROOT[barChord(i)], BEAT * 0.35, 0.2); }
  pad(B(8), 'F', B(4), 0.03, 1100); pad(B(12), 'C', B(4), 0.03, 1100);

  // main groove (B16–B76)
  groove(16, 76);
  // breakdown: depoimentos (B76–B84)
  pad(B(76), 'Dm', B(4), 0.045, 1200); pad(B(80), 'Bb', B(4), 0.045, 1200);
  sub(B(76), 0.45, 1.6);
  [[76, 81], [76.5, 84], [77, 86], [78, 84], [78.5, 81], [80, 79], [80.5, 81], [81, 84], [82, 86], [82.5, 89]].forEach(([b, m], j) => pluck(B(b), m, 0.075, j % 2 ? 0.25 : -0.25, 0.5));
  for (let i = 76; i < 82; i++) hat(B(i + 0.5), 0.05);
  riser(B(82), B(84), 0.15);
  for (let s = 83; s < 84; s += 0.125) clap(B(s), 0.06 + (s - 83) * 0.3, (s * 8) % 2 ? 0.25 : -0.25);
  // CTA drop (B84–B92) → end (B92–B96)
  groove(84, 92, { kickG: 1 });
  kick(B(92), 1.15); sub(B(92), 0.85, 2); stab(B(92), 'Fadd9', 0.13, 2.2, 0.7); pad(B(92), 'Fadd9', DUR - B(92), 0.035, 1600);
  [[92.5, 89], [93, 93], [93.5, 96], [94, 101]].forEach(([b, m], j) => bell(B(b), m, 0.035, j % 2 ? 0.35 : -0.35, 2));

  // ---------- cue-sheet SFX ----------
  TL.hits.forEach((b) => { if (b) { crash(B(b), 0.14, 1.6); sub(B(b), 0.5, 1); } });
  TL.whooshes.forEach((b, j) => whoosh(B(b), 0.36, 0.12, j % 2 ? 4200 : 450, j % 2 ? 450 : 4200));
  TL.taps.forEach((b) => tap(B(b)));
  TL.pops.forEach((b, j) => pop(B(b), SCALE[j % SCALE.length], 0.06, j % 2 ? 0.35 : -0.35));
  Object.values(TL.types).forEach(typeClicks);
  TL.steps.forEach(([b, n]) => { bell(B(b), 84 + [0, 2, 4, 5, 7][n - 1], 0.04, 0.1, 1.1); });
  bell(B(TL.ding), 89, 0.06, 0.2, 1.3); bell(B(TL.ding) + 0.09, 96, 0.05, -0.2, 1.3);
  [[0, 84], [0.12, 88], [0.24, 91], [0.36, 96]].forEach(([d, m], j) => bell(B(TL.chime) + d, m, 0.045, j % 2 ? 0.3 : -0.3, 1.4));
  TL.proofCards.forEach((b, j) => { tap(B(b), 0.2); pluck(B(b), [89, 91, 93][j], 0.06, 0); });

  // ---------- mix ----------
  const duck = new Float32Array(N).fill(1);
  for (const kt of kicks) {
    const i0 = Math.round(kt * SR);
    for (let k = 0; k < 0.3 * SR && i0 + k < N; k++) duck[i0 + k] = Math.min(duck[i0 + k], 1 - 0.55 * Math.exp(-k / SR / 0.1));
  }
  const rev = reverb(send);
  const L = new Float32Array(N), R = new Float32Array(N);
  const fade = Math.round(0.6 * SR);
  for (let i = 0; i < N; i++) {
    const g = Math.min(1, (N - i) / fade);
    const l = drums[0][i] + music[0][i] * duck[i] + sfx[0][i] * 1.1 + rev[0][i] * 0.3;
    const r = drums[1][i] + music[1][i] * duck[i] + sfx[1][i] * 1.1 + rev[1][i] * 0.3;
    L[i] = (Math.tanh(l * 1.1) / 1.1) * g; R[i] = (Math.tanh(r * 1.1) / 1.1) * g;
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
