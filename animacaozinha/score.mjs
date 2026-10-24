// Score + SFX, synthesized in code. Deterministic (seeded noise).
// 132 BPM acid techno in A minor. 44 beats = 20.000 s. Scene map (beats):
//  0 hook (toy plinks)  4 "o dev, 3 semanas depois" booms + riser  8 DROP star  12 globe  16 bear lands
//  20 fire  24 cube  28 wall  32 point cloud  36 build  40 end card  41 bubble  42.5 colour swap
import fs from 'node:fs';

export const SR = 48000, BPM = 132, DUR = 20;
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
      ph += (TAU * (46 + 150 * Math.exp(-tt * 34))) / SR;
      return Math.tanh(Math.sin(ph) * 1.6 * Math.exp(-tt * 7.5)) * Math.min(1, k / 16) + n * Math.exp(-tt * 500) * 0.25;
    }, { g });
  };
  const clap = (t0, g = 0.45, pan = 0) => {
    const f = svf();
    add(drums, t0, 0.3, (tt, k, n) => {
      let e = 0; for (let j = 0; j < 3; j++) if (tt >= j * 0.01) e = Math.max(e, Math.exp(-(tt - j * 0.01) * 170));
      e = Math.max(e, 0.7 * Math.exp(-tt * 22) * (tt > 0.02));
      return f(n, 1700, 0.85)[1] * e * 2.3;
    }, { g, pan, rev: 0.22 });
  };
  const snare = (t0, g = 0.3) => {
    const f = svf();
    add(drums, t0, 0.18, (tt, k, n) => f(n, 2400, 0.9)[1] * Math.exp(-tt * 30) * 2 + Math.sin(TAU * 200 * tt) * Math.exp(-tt * 40) * 0.4, { g, rev: 0.15 });
  };
  const hat = (t0, g = 0.1, open = false, pan = 0.2) => {
    const f = svf();
    add(drums, t0, open ? 0.25 : 0.05, (tt, k, n) => f(n, 8200, 0.6)[2] * Math.exp(-tt * (open ? 15 : 80)), { g, pan });
  };
  const crash = (t0, g = 0.22, len = 2) => {
    const f = svf();
    add(drums, t0, len, (tt, k, n) => f(n, 5600, 0.5)[2] * Math.exp(-tt * 2.1), { g, rev: 0.5 });
  };
  const sub = (t0, g = 0.8, len = 1.4, f0 = 44) => {
    let ph = 0;
    add(drums, t0, len, (tt) => { ph += (TAU * (f0 + 40 * Math.exp(-tt * 8))) / SR; return Math.tanh(Math.sin(ph) * 1.4) * Math.exp(-tt * 2.2); }, { g });
  };
  // "vine boom": low distorted sine drop with a body thump
  const boom = (t0, g = 0.7, f0 = 70) => {
    let ph = 0; kicks.push(t0);
    add(drums, t0, 1.2, (tt, k, n) => {
      ph += (TAU * (f0 * (0.55 + 0.45 * Math.exp(-tt * 6)))) / SR;
      return Math.tanh(Math.sin(ph) * 3 * Math.exp(-tt * 2.6)) * 0.9 + n * Math.exp(-tt * 60) * 0.3;
    }, { g, rev: 0.25 });
  };
  const acid = (t0, m, len, cut, acc, slideFrom, g = 0.17) => {
    const f = svf(); let ph = 0; const fr1 = note(m), fr0 = slideFrom ? note(slideFrom) : fr1;
    add(music, t0, len, (tt) => {
      const fr = fr0 + (fr1 - fr0) * Math.min(1, tt / 0.04);
      ph = (ph + fr / SR) % 1;
      const saw = 2 * ph - 1;
      const env = Math.exp(-tt * (acc ? 9 : 16));
      const [lp] = f(saw, cut * (0.35 + (acc ? 2.4 : 1.2) * env), 0.14);
      return Math.tanh(lp * (acc ? 2.4 : 1.6)) * Math.min(1, tt * 600);
    }, { g, pan: -0.05 });
  };
  const saws = (t0, ms, len, g = 0.06, cut = 2600, rev = 0.45) => {
    ms.forEach((m, vi) => [-1, -0.4, 0.4, 1].forEach((d, di) => {
      const f = svf(), fr = note(m) * Math.pow(2, (d * 14) / 1200); let ph = (vi * 0.37 + di * 0.21) % 1;
      add(music, t0, len, (tt) => {
        ph = (ph + fr / SR) % 1;
        return f(2 * ph - 1, cut * (0.3 + Math.exp(-tt * 3)), 0.5)[0] * Math.min(1, tt * 200) * Math.exp(-tt * 1.6);
      }, { g, pan: d * 0.6, rev });
    }));
  };
  const plink = (t0, m, g = 0.12, pan = 0) => {
    const fr = note(m);
    add(music, t0, 0.6, (tt) => (Math.sin(TAU * fr * tt) + 0.3 * Math.sin(TAU * fr * 4.01 * tt) * Math.exp(-tt * 30)) * Math.exp(-tt * 7) * Math.min(1, tt * 800), { g, pan, rev: 0.3 });
  };
  const whoosh = (tEnd, len = 0.4, g = 0.2, f0 = 500, f1 = 4000) => {
    const f = svf();
    add(drums, tEnd - len, len + 0.12, (tt, k, n) => {
      const u = Math.min(1, tt / len);
      const env = tt < len ? Math.pow(u, 2.2) : Math.exp(-(tt - len) * 30);
      return f(n, f0 * Math.pow(f1 / f0, u), 1.1)[1] * env * 2.5;
    }, { g, rev: 0.3 });
  };
  const riser = (t0, t1, g = 0.16) => {
    const f = svf(), len = t1 - t0;
    add(drums, t0, len, (tt, k, n) => { const u = tt / len; return f(n, 300 * Math.pow(25, u), 0.9)[1] * u * u * 2; }, { g, rev: 0.3 });
  };
  const tick = (t0, fr = 1100, g = 0.1, pan = 0) => {
    add(drums, t0, 0.07, (tt, k, n) => (Math.sin(TAU * fr * tt) * 0.8 + n * 0.3) * Math.exp(-tt * 75), { g, pan });
  };
  const clack = (t0, g = 0.2, pan = 0) => {
    const f = svf();
    add(drums, t0, 0.12, (tt, k, n) => f(n, 1200, 0.4)[1] * Math.exp(-tt * 55) * 2.4 + Math.sin(TAU * 160 * tt) * Math.exp(-tt * 45) * 0.7, { g, pan, rev: 0.1 });
  };
  const flip = (t0, g = 0.1, pan = 0) => {
    const f = svf();
    add(drums, t0, 0.14, (tt, k, n) => f(n, 3000 + 4000 * tt / 0.14, 1.2)[1] * Math.sin(Math.PI * Math.min(1, tt / 0.14)) * 1.8, { g, pan });
  };
  const crackle = (t0, len, g = 0.12) => {
    const rng = mulberry32(991); const pops = [];
    for (let i = 0; i < len * 60; i++) pops.push([rng() * len, 0.3 + rng() * 0.7]);
    const f = svf();
    add(drums, t0, len, (tt, k, n) => {
      let v = f(n, 900, 0.8)[0] * 0.5 * Math.min(1, tt * 4) * Math.min(1, (len - tt) * 3); // roar
      for (const [p, a] of pops) { const d = tt - p; if (d >= 0 && d < 0.006) v += n * a * 2 * (1 - d / 0.006); }
      return v;
    }, { g, pan: 0.1, rev: 0.2 });
  };
  const glitch = (t0, len, g = 0.06) => {
    add(drums, t0, len, (tt, k, n) => { const step = Math.floor(tt * 48); const fr = 600 + ((step * 7919) % 13) * 230; return Math.sign(Math.sin(TAU * fr * tt)) * (step % 3 === 0 ? 0 : 1) * 0.5; }, { g, pan: -0.2 });
  };
  const pop = (t0, g = 0.2) => {
    let ph = 0;
    add(music, t0, 0.12, (tt) => { ph += (TAU * (300 + 900 * Math.min(1, tt / 0.03))) / SR; return Math.sin(ph) * Math.exp(-tt * 40); }, { g });
  };
  const ding = (t0, g = 0.1) => {
    [88, 95].forEach((m, i) => { const fr = note(m); add(music, t0 + i * 0.09, 1.0, (tt) => Math.sin(TAU * fr * tt) * Math.exp(-tt * 4.5) * Math.min(1, tt * 900), { g, pan: 0.2, rev: 0.4 }); });
  };
  const wah = (t0, len = 0.6, g = 0.18) => {
    // comic pitch-down "wah-wah" on the colour swap
    let ph = 0; const f = svf();
    add(music, t0, len, (tt) => {
      const u = tt / len; ph = (ph + (note(57) * Math.pow(0.5, u * 1.2)) / SR) % 1;
      return f(2 * ph - 1, 500 + 1800 * Math.abs(Math.sin(u * Math.PI * 2)), 0.3)[0] * Math.min(1, tt * 200);
    }, { g, rev: 0.3 });
  };
  const scratch = (t0, len = 0.28, g = 0.18) => {
    const f = svf();
    add(drums, t0, len, (tt, k, n) => { const u = tt / len; return f(n, 600 + 2600 * Math.abs(Math.sin(u * Math.PI * 3)), 1.1)[1] * 2.2; }, { g });
  };

  // ---------- arrangement ----------
  // 0–4 hook: the sad little linear ball. Toy plinks where it touches the walls.
  [[0, 72], [1, 76], [2, 72], [3, 79]].forEach(([b, m]) => plink(B(b) + 0.002, m, 0.13, b % 2 ? 0.4 : -0.4));
  plink(B(3.5), 84, 0.06, 0.2);
  // 4–8 "O DEV, / 3 SEMANAS / DEPOIS:" booms, then riser and roll into the drop
  scratch(B(4) - 0.2, 0.22, 0.16);
  boom(B(4), 0.75, 64); boom(B(4.5), 0.5, 76); boom(B(5), 0.6, 58);
  riser(B(5.5), B(8), 0.17);
  for (let s = 6; s < 7; s += 0.25) snare(B(s), 0.12 + (s - 6) * 0.12);
  for (let s = 7; s < 7.75; s += 0.125) snare(B(s), 0.22 + (s - 7) * 0.25);
  whoosh(B(8), 0.5, 0.22, 400, 6000);

  // 8–36 acid groove
  const PAT = [[45, 1, 0], [45, 0, 0], [57, 1, 1], [45, 0, 0], [48, 0, 0], [45, 1, 0], [57, 0, 1], [55, 0, 1],
    [45, 1, 0], [45, 0, 0], [52, 0, 0], [45, 1, 0], [60, 1, 1], [57, 0, 1], [55, 0, 0], [52, 1, 1]];
  for (let i = 8; i < 36; i++) {
    kick(B(i), i % 4 === 0 ? 1.1 : 1);
    if (i % 2 === 1) clap(B(i), 0.42);
    hat(B(i + 0.5), 0.13, true, 0.25);
    hat(B(i + 0.25), 0.05, false, -0.3); hat(B(i + 0.75), 0.05, false, 0.3);
    for (let s = 0; s < 4; s++) {
      const step = ((i - 8) * 4 + s) % 16, [m, acc, sl] = PAT[step];
      const prev = PAT[(step + 15) % 16][0];
      // cutoff opens over each 8-beat phrase and with the whole track
      const cut = 500 + 1600 * (((i - 8) % 8) / 8) + 40 * (i - 8);
      acid(B(i + s * 0.25), m, BEAT * 0.25 * (sl ? 1.02 : 0.6), cut, acc, sl ? prev : 0);
    }
  }
  // scene changes: stab + crash + whoosh in
  const CH = { Am: [57, 60, 64, 69], F: [53, 57, 60, 65], G: [55, 59, 62, 67], Em: [52, 55, 59, 64] };
  [[8, 'Am'], [12, 'F'], [16, 'Am'], [20, 'G'], [24, 'Am'], [28, 'F'], [32, 'Em'], [36, 'G']].forEach(([b, c], j) => {
    saws(B(b), CH[c], BEAT * 3.5, 0.045);
    if (b > 8) whoosh(B(b), 0.32, 0.17, j % 2 ? 4500 : 500, j % 2 ? 700 : 5000);
  });
  crash(B(8), 0.3, 2.4); sub(B(8), 0.85, 1.6);
  // 12 globe: rising arp ticks as the lines draw on
  for (let k = 0; k < 8; k++) tick(B(12 + k * 0.25), 1400 + k * 180, 0.06, (k % 2 ? 0.4 : -0.4));
  // 16 bear lands on 17
  whoosh(B(17), 0.6, 0.2, 3000, 300); boom(B(17), 0.55, 52); crash(B(17), 0.2, 1.4);
  // 20 fire
  crackle(B(20), BEAT * 4, 0.16); crash(B(20), 0.18, 1.5);
  // 24 cube flips every beat
  for (let k = 0; k < 4; k++) clack(B(24 + k) + 0.02, 0.2, k % 2 ? 0.3 : -0.3);
  // 28 wall: panel flips
  for (let k = 0; k < 16; k++) flip(B(28 + k * 0.25) + 0.01, 0.06, ((k * 5) % 7) / 3.5 - 1);
  // 32 point cloud
  glitch(B(34), BEAT * 1.4, 0.05); crash(B(32), 0.16, 1.3);
  // 36–40 build: drums thin out, riser, roll
  riser(B(36), B(40), 0.2);
  for (let s = 38; s < 39; s += 0.25) snare(B(s), 0.15 + (s - 38) * 0.15);
  for (let s = 39; s < 39.875; s += 0.125) snare(B(s), 0.25 + (s - 39) * 0.3);
  whoosh(B(40), 0.45, 0.25, 300, 7000);
  // 40 end card
  kick(B(40), 1.2); sub(B(40), 0.9, 2.2, 41); crash(B(40), 0.3, 2.8); saws(B(40), CH.Am, BEAT * 5, 0.07, 3200, 0.6);
  for (let s = 40.5; s < 42.5; s += 0.5) hat(B(s), 0.06, false, 0.2);
  pop(B(41), 0.2); ding(B(41) + 0.05, 0.08);
  wah(B(42.5), 0.7, 0.2); clack(B(42.5), 0.15);

  // ---------- mix ----------
  const duck = new Float32Array(N).fill(1);
  for (const kt of kicks) {
    const i0 = Math.round(kt * SR);
    for (let k = 0; k < 0.25 * SR && i0 + k < N; k++) duck[i0 + k] = Math.min(duck[i0 + k], 1 - 0.6 * Math.exp(-k / SR / 0.08));
  }
  const rev = reverb(send);
  const L = new Float32Array(N), R = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const l = drums[0][i] + music[0][i] * duck[i] + rev[0][i] * 0.3;
    const r = drums[1][i] + music[1][i] * duck[i] + rev[1][i] * 0.3;
    L[i] = Math.tanh(l * 1.1) / 1.1; R[i] = Math.tanh(r * 1.1) / 1.1;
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
