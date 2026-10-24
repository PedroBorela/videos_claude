// Emotional score for the Natureza em Flores history film, synthesized in code. Deterministic (seeded noise).
// 75 BPM, D major. The bar grid is anchored so a downbeat lands on "Hoje somos maiores" (39.76 s).
// The narration is mixed on top and ducks the music through a sidechain envelope.
import fs from 'node:fs';

export const SR = 48000, BPM = 75, DUR = 59;
export const BEAT = 60 / BPM, BAR = 4 * BEAT, OFFSET = 39.76 - 12 * BAR;   // = 1.36 s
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
// chord voicings (MIDI): bass root + close voicing around middle C
const CH = {
  D: { r: 38, v: [62, 66, 69, 74] }, A: { r: 33, v: [61, 64, 69, 73] }, Bm: { r: 35, v: [62, 66, 71, 74] },
  G: { r: 31, v: [62, 67, 71, 74] }, Gmaj7: { r: 31, v: [62, 66, 67, 71] }, Asus: { r: 33, v: [62, 64, 69, 74] },
};
// one chord per bar, k = 0..17 (bar 12 = 39.76 s, the climax)
export const PROG = ['Bm', 'G', 'D', 'A', 'Gmaj7', 'D', 'A', 'Bm', 'G', 'D', 'A', 'G', 'D', 'A', 'Bm', 'G', 'Asus', 'D'];
// lyrical top line per chord: [beat, midi, beats]
const MEL = {
  D: [[0, 78, 1.5], [1.5, 79, 0.5], [2, 81, 2]], A: [[0, 76, 1.5], [1.5, 78, 0.5], [2, 76, 1], [3, 73, 1]],
  Bm: [[0, 74, 1.5], [1.5, 76, 0.5], [2, 78, 2]], G: [[0, 79, 1], [1, 78, 1], [2, 76, 1], [3, 74, 1]],
  Gmaj7: [[0, 78, 4]], Asus: [[0, 76, 2], [2, 74, 2]],
};

export function synth() {
  const L = new Float32Array(N), R = new Float32Array(N), send = new Float32Array(N);
  let seed = 1;
  function add(t0, len, fn, { g = 1, pan = 0, rev = 0.3 } = {}) {
    const rng = mulberry32(seed++ * 7919);
    const i0 = Math.round(t0 * SR), n = Math.round(len * SR);
    const gl = g * Math.cos(((pan + 1) * Math.PI) / 4), gr = g * Math.sin(((pan + 1) * Math.PI) / 4);
    const rel = 0.02 * SR;
    for (let k = 0; k < n; k++) {
      const i = i0 + k;
      if (i >= N) break;
      if (i < 0) continue;
      const v = fn(k / SR, k, rng() * 2 - 1) * Math.min(1, (n - k) / rel);
      L[i] += v * gl; R[i] += v * gr; send[i] += v * g * rev;
    }
  }

  // ---------- instruments ----------
  // additive piano: stretched partials, faster decay up the series, soft hammer
  const piano = (t0, m, vel = 0.5, len = 3, pan = 0) => {
    const f0 = hz(m), B = 0.0004, bright = 0.4 + vel * 0.8;
    const parts = [];
    for (let p = 1; p <= 10; p++) {
      const f = f0 * p * Math.sqrt(1 + B * p * p);
      if (f > 9000) break;
      parts.push([f, Math.pow(bright, p - 1) / p, 1.2 + p * 0.9 + f0 / 600]);
    }
    const hf = svf();
    add(t0, len, (tt, k, n) => {
      let s = 0;
      for (const [f, a, d] of parts) s += a * Math.sin(TAU * f * tt) * Math.exp(-tt * d);
      const att = Math.min(1, tt / 0.004);
      return (s * 0.55 + hf(n, 2500, 1)[1] * Math.exp(-tt * 60) * 0.15) * att * vel;
    }, { g: 0.32, pan: pan + (m - 64) / 90, rev: 0.4 });
  };
  // string ensemble: detuned saws, slow bow, gentle vibrato
  const strings = (t0, notes, len, g = 0.05, cut = 2600, atk = 0.8) => {
    notes.forEach((m, vi) => {
      [-1, -0.35, 0.35, 1].forEach((d, j) => {
        const f = svf(), fr = hz(m) * Math.pow(2, (d * 9) / 1200); let ph = (vi * 0.37 + j * 0.21) % 1;
        add(t0, len, (tt) => {
          const vib = 1 + 0.0035 * Math.sin(TAU * (5 + j * 0.3) * tt + vi) * Math.min(1, tt / 1.2);
          ph = (ph + (fr * vib) / SR) % 1;
          const env = Math.min(1, tt / atk) * Math.min(1, (len - tt) / 0.9);
          return f(2 * ph - 1, cut, 0.8)[0] * env;
        }, { g: g / 2, pan: d * 0.55, rev: 0.7 });
      });
    });
  };
  const cello = (t0, m, len, g = 0.12) => {
    const f = svf(), fr = hz(m); let ph = 0;
    add(t0, len, (tt) => {
      ph = (ph + (fr * (1 + 0.003 * Math.sin(TAU * 4.8 * tt))) / SR) % 1;
      return (f(2 * ph - 1, 700, 0.9)[0] * 0.8 + Math.sin(TAU * ph) * 0.4) * Math.min(1, tt / 0.5) * Math.min(1, (len - tt) / 0.8);
    }, { g, rev: 0.45 });
  };
  const heart = (t0, g = 0.5) => {
    let ph = 0;
    add(t0, 0.5, (tt) => { ph += (TAU * (48 + 40 * Math.exp(-tt * 25))) / SR; return Math.sin(ph) * Math.exp(-tt * 9) * Math.min(1, tt * 300); }, { g, rev: 0.1 });
  };
  const swell = (t0, t1, g = 0.12) => {
    const f = svf(), len = t1 - t0;
    add(t0, len, (tt, k, n) => f(n, 5000, 0.5)[2] * Math.pow(tt / len, 3), { g, rev: 0.4 });
  };
  const cymbal = (t0, g = 0.08, len = 3.5) => {
    const f = svf();
    add(t0, len, (tt, k, n) => f(n, 6500, 0.5)[2] * Math.exp(-tt * 1.4) * Math.min(1, tt * 60), { g, rev: 0.6 });
  };
  const bell = (t0, m, g = 0.04, pan = 0) => {
    const fr = hz(m);
    add(t0, 3, (tt) => (Math.sin(TAU * fr * tt) * 0.7 + Math.sin(TAU * fr * 2.76 * tt) * 0.2 * Math.exp(-tt * 3)) * Math.exp(-tt * 1.6) * Math.min(1, tt * 900), { g, pan, rev: 0.7 });
  };

  // ---------- arrangement ----------
  const arp = (k, ch, vel, rate = 0.5, oct = 0) => {
    // rolling 8th-note arpeggio across the bar
    const v = CH[ch].v, seq = [v[0], v[1], v[2], v[3], v[2], v[1], v[2], v[3]];
    for (let s = 0; s < 4 / rate; s++) piano(bar(k, s * rate), seq[s % seq.length] + oct, vel * (s % 2 ? 0.8 : 1), 2.4, s % 2 ? 0.15 : -0.15);
  };
  const melody = (k, ch, vel, oct = 0) => MEL[ch].forEach(([b, m, d]) => piano(bar(k, b), m + oct, vel, Math.max(1.5, d * BEAT + 1)));

  // pickup into the first bar
  piano(0.15, 69, 0.28, 3); piano(0.55, 74, 0.3, 3); piano(0.95, 78, 0.32, 3);
  strings(0, [50, 57], OFFSET + BAR, 0.025, 1200, 1.2);

  PROG.forEach((ch, k) => {
    const c = CH[ch];
    if (k <= 3) {                       // the old shop: piano alone, nostalgic
      piano(bar(k), c.r + 12, 0.42, 3.4); arp(k, ch, 0.3);
      if (k >= 2) strings(bar(k), [c.r + 24, c.v[1]], BAR + 0.5, 0.025, 1400);
    } else if (k === 4) {               // "Só uma coisa não mudou" — the breath
      piano(bar(k), c.r + 12, 0.38, 4.5); [0, 2].forEach((b) => c.v.forEach((m, j) => piano(bar(k, b) + j * 0.03, m, 0.26, 3.5)));
      strings(bar(k), [c.r + 12, c.v[1], c.v[3]], BAR + 0.6, 0.04, 1600, 1.6);
    } else if (k <= 8) {                // purpose: strings arrive, the line starts singing
      piano(bar(k), c.r + 12, 0.45, 3.4); arp(k, ch, 0.28); melody(k, ch, 0.42);
      strings(bar(k), [c.r + 12, ...c.v.slice(1)], BAR + 0.6, 0.045, 2200);
      cello(bar(k), c.r + 12, BAR + 0.3, 0.09);
    } else if (k <= 11) {               // three decades: heartbeat pulse, fuller
      piano(bar(k), c.r + 12, 0.5, 3.4); arp(k, ch, 0.32); melody(k, ch, 0.45);
      strings(bar(k), [c.r + 12, ...c.v], BAR + 0.6, 0.055, 2800);
      cello(bar(k), c.r, BAR + 0.3, 0.13);
      [0, 2].forEach((b) => heart(bar(k, b), 0.4 + (k - 9) * 0.08));
      if (k === 11) [3, 3.5].forEach((b) => heart(bar(k, b), 0.35));
    } else if (k <= 15) {               // "Hoje somos maiores" — climax, line in octaves
      piano(bar(k), c.r, 0.6, 4); piano(bar(k), c.r + 12, 0.55, 4); arp(k, ch, 0.36, 0.5, 12); melody(k, ch, 0.55); melody(k, ch, 0.35, 12);
      strings(bar(k), [c.r + 12, ...c.v, c.v[2] + 12], BAR + 0.6, 0.07, 3400, 0.4);
      cello(bar(k), c.r, BAR + 0.3, 0.15);
      [0, 1, 2, 3].forEach((b) => heart(bar(k, b), b % 2 ? 0.25 : 0.45));
    } else if (k === 16) {              // landing
      piano(bar(k), c.r + 12, 0.45, 4); arp(k, ch, 0.26, 1); strings(bar(k), [c.r + 12, ...c.v], BAR + 0.6, 0.05, 2200);
      cello(bar(k), c.r, BAR, 0.1);
    } else {                            // end card: the home chord rings out
      piano(bar(k), c.r, 0.55, 6); piano(bar(k), c.r + 12, 0.5, 6); c.v.forEach((m, j) => piano(bar(k) + j * 0.04, m, 0.38, 6));
      piano(bar(k, 1), 81, 0.35, 5); piano(bar(k, 1.5), 86, 0.3, 5);
      strings(bar(k), [c.r + 12, ...c.v, 78], DUR - bar(k), 0.06, 2600, 0.3);
      cello(bar(k), c.r, DUR - bar(k), 0.12);
      [[0.5, 90], [1, 93], [1.5, 98]].forEach(([b, m], j) => bell(bar(k, b), m, 0.03, j % 2 ? 0.4 : -0.4));
    }
  });
  swell(bar(11, 1), bar(12), 0.14); cymbal(bar(12), 0.09);
  swell(bar(16, 2), bar(17), 0.08); cymbal(bar(17), 0.07, 4);

  // ---------- reverb + soft clip ----------
  const rev = reverb(send);
  for (let i = 0; i < N; i++) { L[i] = Math.tanh((L[i] + rev[0][i] * 0.45) * 1.2) / 1.2; R[i] = Math.tanh((R[i] + rev[1][i] * 0.45) * 1.2) / 1.2; }
  const fade = Math.round(1.5 * SR);
  for (let i = N - fade; i < N; i++) { const g = (N - i) / fade; L[i] *= g; R[i] *= g; }
  return [L, R];
}

// Narration on top; music ducks under the voice (envelope follower sidechain).
export function mix([mL, mR], voice, { musicGain = 0.78, duckDb = -7 } = {}) {
  const env = new Float32Array(N);
  let e = 0; const att = Math.exp(-1 / (0.03 * SR)), rel = Math.exp(-1 / (0.45 * SR));
  for (let i = 0; i < N; i++) { const x = Math.abs(voice[i] || 0); e = x > e ? att * e + (1 - att) * x : rel * e + (1 - rel) * x; env[i] = e; }
  const thr = 0.02, duck = Math.pow(10, duckDb / 20);
  const L = new Float32Array(N), R = new Float32Array(N);
  let g = 1;
  for (let i = 0; i < N; i++) {
    const target = env[i] > thr ? duck : 1;
    g += (target - g) * (target < g ? 0.0012 : 0.00006);
    const v = voice[i] || 0;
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
