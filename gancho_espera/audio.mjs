// Score + SFX for "Torre de tags", synthesized in code (seeded noise), 125 BPM, A minor.
// Every hit sits on the same beat grid the film reads (beats.json). If voice/vo.wav exists (Pedro's narration,
// already aligned to the film's timeline), it is mixed on top and the music ducks under it.
//   node audio.mjs → out/mix.wav (-14 LUFS, -1 dBTP), beats.json, beats.js
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { spawnSync } from 'node:child_process';
import { writeWav } from '../showreel/score.mjs';
import { measureBeats } from '../showreel/beats.mjs';
const req = createRequire(new URL('../showreel/package.json', import.meta.url)); const ff = req('ffmpeg-static');
const R = import.meta.dirname, OUT = path.join(R, 'out'); fs.mkdirSync(OUT, { recursive: true });
const SR = 48000, DUR = 30, N = Math.ceil(DUR * SR), BPM = 125, P = 60 / BPM, TAU = Math.PI * 2;
const B = (i) => i * P;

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

const mus = [new Float32Array(N), new Float32Array(N)], sfx = [new Float32Array(N), new Float32Array(N)], send = new Float32Array(N);
let seed = 1;
function add(bus, t0, len, fn, { g = 1, pan = 0, rev = 0 } = {}) {
  const rng = mulberry32(seed++ * 7919);
  const i0 = Math.round(t0 * SR), n = Math.round(len * SR);
  const gl = g * Math.cos(((pan + 1) * Math.PI) / 4), gr = g * Math.sin(((pan + 1) * Math.PI) / 4);
  const rel = 0.006 * SR;
  for (let k = 0; k < n; k++) {
    const i = i0 + k; if (i >= N) break;
    const v = fn(k / SR, k, rng() * 2 - 1) * Math.min(1, (n - k) / rel);
    if (i < 0) continue;
    bus[0][i] += v * gl; bus[1][i] += v * gr; send[i] += v * g * rev;
  }
}

// ---------- instruments ----------
const kick = (t0, g = 1) => { let ph = 0; add(mus, t0, 0.5, (tt, k, n) => { ph += (TAU * (46 + 120 * Math.exp(-tt * 32))) / SR; return Math.sin(ph) * Math.exp(-tt * 8) * Math.min(1, k / 20) + n * Math.exp(-tt * 400) * 0.2; }, { g }); };
const pulse = (t0, g = 0.6) => { let ph = 0; add(mus, t0, 0.4, (tt) => { ph += (TAU * (40 + 30 * Math.exp(-tt * 25))) / SR; return Math.sin(ph) * Math.exp(-tt * 9); }, { g }); };
const hat = (t0, g = 0.1, pan = 0.25) => { const f = svf(); add(mus, t0, 0.05, (tt, k, n) => f(n, 8000, 0.6)[2] * Math.exp(-tt * 80), { g, pan }); };
const clap = (t0, g = 0.35) => {
  const f = svf();
  add(mus, t0, 0.3, (tt, k, n) => {
    let e = 0; for (let j = 0; j < 3; j++) if (tt >= j * 0.01) e = Math.max(e, Math.exp(-(tt - j * 0.01) * 150));
    e = Math.max(e, 0.7 * Math.exp(-tt * 22) * (tt > 0.02));
    return f(n, 1400, 0.9)[1] * e * 2.2;
  }, { g, rev: 0.2 });
};
const bass = (t0, m, len, g = 0.32) => { const f = svf(); let ph = 0; add(mus, t0, len, (tt) => { ph += note(m) / SR; const saw = 2 * (ph % 1) - 1; return f(saw, 260 + 900 * Math.exp(-tt * 14), 0.6)[0] * Math.min(1, tt * 300) * Math.exp(-tt * 1.6); }, { g }); };
const pad = (t0, ms, len, g = 0.05) => ms.forEach((m, j) => add(mus, t0, len, (tt) => {
  const env = Math.min(1, tt / 0.8) * Math.min(1, (len - tt) / 1.2);
  return (Math.sin(TAU * note(m) * tt) + 0.3 * Math.sin(TAU * note(m) * 2.003 * tt)) * env * (0.8 + 0.2 * Math.sin(TAU * 0.5 * tt + j));
}, { g, pan: (j - 1) * 0.4, rev: 0.6 }));
const tick = (t0, g = 0.12, f0 = 2100, pan = 0) => add(sfx, t0, 0.04, (tt, k, n) => (Math.sin(TAU * f0 * tt) * 0.8 + n * 0.4) * Math.exp(-tt * 160), { g, pan });
const knock = (t0, g = 0.5, pitch = 1, pan = 0) => add(sfx, t0, 0.45, (tt, k, n) =>
  (Math.sin(TAU * 190 * pitch * tt) * Math.exp(-tt * 22) + 0.6 * Math.sin(TAU * 430 * pitch * tt) * Math.exp(-tt * 38) + 0.35 * Math.sin(TAU * 710 * pitch * tt) * Math.exp(-tt * 55) + n * Math.exp(-tt * 300) * 0.5), { g, pan, rev: 0.15 });
// stick-slip scrape of wood on wood
const scrape = (t0, len, g = 0.22, fc = 750) => {
  const f = svf(); const grain = mulberry32(seed * 31);
  let e = 0;
  add(sfx, t0, len, (tt, k, n) => {
    if (k % 240 === 0) e = 0.3 + grain() * 0.9;
    const env = Math.sin(Math.PI * Math.min(1, tt / len)) * e;
    return f(n, fc + 300 * Math.sin(tt * 40), 0.25)[1] * env * 2;
  }, { g, pan: 0.3 });
};
const creak = (t0, len, g = 0.12, f0 = 105) => {
  const f = svf(); let ph = 0;
  add(sfx, t0, len, (tt) => {
    const fr = f0 * (1 + 0.35 * tt / len) * (1 + 0.04 * Math.sin(TAU * 7 * tt));
    ph += fr / SR; const pls = (ph % 1) < 0.12 ? 1 : -0.14;
    return f(pls, 620, 0.18)[1] * Math.sin(Math.PI * Math.min(1, tt / len));
  }, { g, pan: -0.2, rev: 0.3 });
};
const boom = (t0, g = 0.9) => { let ph = 0; const f = svf(); add(mus, t0, 2.2, (tt, k, n) => { ph += (TAU * (62 * Math.exp(-tt * 0.9) + 26)) / SR; return Math.sin(ph) * Math.exp(-tt * 1.6) + f(n, 300, 0.7)[0] * Math.exp(-tt * 5) * 0.6; }, { g, rev: 0.4 }); };
const swell = (t0, len, g = 0.12) => { const f = svf(); add(sfx, t0, len, (tt, k, n) => f(n, 400 + 5000 * Math.pow(tt / len, 2), 0.5)[1] * Math.pow(tt / len, 2.5), { g, rev: 0.3 }); };
const sweep = (t0, len, f0, f1, g = 0.05) => { let ph = 0; add(sfx, t0, len, (tt) => { const fr = f0 * Math.pow(f1 / f0, tt / len); ph += fr / SR; return (Math.sin(TAU * ph) + 0.25 * Math.sign(Math.sin(TAU * ph * 2))) * Math.sin(Math.PI * tt / len); }, { g, rev: 0.3 }); };
const whoosh = (t0, len, g = 0.18) => { const f = svf(); add(sfx, t0, len, (tt, k, n) => f(n, 3000 * Math.pow(0.15, tt / len) + 300, 0.4)[1] * Math.sin(Math.PI * tt / len), { g, pan: -0.1, rev: 0.2 }); };
const boing = (t0, g = 0.12) => { let ph = 0; add(sfx, t0, 0.35, (tt) => { ph += (330 * Math.exp(-tt * 3) + 140) / SR; return Math.sin(TAU * ph) * Math.exp(-tt * 9); }, { g }); };
const bell = (t0, g = 0.08) => [1, 1.5, 2.01, 3].forEach((r, j) => add(sfx, t0, 1.8, (tt) => Math.sin(TAU * 880 * r * tt) * Math.exp(-tt * (3 + j * 1.5)), { g: g / (j + 1), pan: (j % 2 ? 0.3 : -0.3), rev: 0.5 }));
const mclick = (t0, g = 0.25) => { tick(t0, g, 3200); tick(t0 + 0.07, g * 0.7, 2600); };
const key = (t0, g = 0.05, i = 0) => tick(t0, g, 1500 + (i % 5) * 180, (i % 3 - 1) * 0.3);
// gear / lens zoom ring: one metallic detent click; roll() fires them at a rate that follows the motion
let det = 0;
const detent = (t0, g, tone = 1, pan = 0) => {
  const r = mulberry32(9000 + det++), p = tone * (0.97 + 0.06 * r()), gg = g * (0.75 + 0.5 * r()), f = svf();
  add(sfx, t0, 0.035, (tt, k, n) => {
    const e = Math.exp(-tt * 420);
    return (f(n, 3600 * p, 0.12)[1] * 1.6 + 0.5 * Math.sin(TAU * 2150 * p * tt) + 0.35 * Math.sin(TAU * 4720 * p * tt) + 0.2 * Math.sin(TAU * 6300 * p * tt)) * e
      + 0.25 * Math.sin(TAU * 190 * tt) * Math.exp(-tt * 120);
  }, { g: gg, pan: pan + (r() - 0.5) * 0.15 });
};
// rate(t) in clicks per second; integrated so the spacing glides with the motion
const roll = (t0, t1, rate, g = 0.1, tone = 1, pan = 0) => {
  let ph = 0;
  for (let t = t0; t < t1; t += 1 / 2000) { ph += rate(t) / 2000; if (ph >= 1) { ph -= 1; detent(t, g, tone, pan); } }
};
// speed of an ease between a and b (0..1 normalized to its peak)
const speed = (t, a, b, ez) => { if (t < a || t > b) return 0; const h = 1e-3, u0 = (t - a) / (b - a); return Math.abs(ez(Math.min(1, u0 + h)) - ez(Math.max(0, u0 - h))) / (2 * h); };
const ioc = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2), ocub = (u) => 1 - Math.pow(1 - u, 3), oexp = (u) => (u >= 1 ? 1 : 1 - Math.pow(2, -10 * u));

// ---------- 0–7.2 s: the wait ----------
// drone rises under everything until the reveal cuts it
{ const f = svf(); add(mus, 0, B(15), (tt) => {
  const u = tt / B(15); let s = 0;
  for (let h = 1; h <= 8; h++) s += (Math.sin(TAU * 55 * h * tt) + Math.sin(TAU * 55.4 * h * tt + h)) / h;
  return f(s * 0.3, 180 + 1400 * u * u, 0.6)[0] * (0.3 + 0.7 * u);
}, { g: 0.12 }); }
// the counter rolls like a zoom ring: a slow ratchet between pulls, a fast burst on every jerk of the block
roll(0, B(15), (t) => {
  let v = 0; for (let k = 0; k < 15; k++) v = Math.max(v, speed(t, B(k), B(k) + 0.24, ocub) / 3);
  return 7 + 6 * (t / B(15)) + 55 * v;
}, 0.11);
for (let k = 0; k < 15; k++) {
  scrape(B(k) + 0.01, 0.24, 0.05 + k * 0.003);
  if (k >= 4) pulse(B(k), 0.35 + k * 0.03);
}
creak(B(2.4), 0.9, 0.1, 100); creak(B(6.3), 1.1, 0.12, 92); creak(B(11.2), 1.3, 0.15, 86);
knock(B(9), 0.35, 1.3, 0.2);
// near-falls (film.js leanAt): the top tips back over the middle block with a long creak, hangs, and drops home with a clack
for (const [t0, g] of [[B(10), 0.16], [B(13.5), 0.2], [B(29) + 0.2, 0.16]]) { creak(t0, 0.9, g, 78); knock(t0 + 0.9, g * 2.2, 0.8, -0.1); knock(t0 + 1.0, g * 1.2, 1.05, 0.1); }
swell(B(13), B(15) - B(13), 0.16);

// ---------- 7.2–15.84 s: reveal + code ----------
boom(B(15), 0.9); knock(B(15), 0.25, 0.7);
roll(B(15), B(15) + 0.6, (t) => 70 * speed(t, B(15), B(15) + 0.6, oexp) / 6.93, 0.1, 1.1);
roll(B(15) - 0.45, B(15) + 0.55, (t) => 40 * speed(t, B(15) - 0.45, B(15) + 0.55, ioc) / 1.5, 0.07, 0.85, -0.2);
pad(B(15) + 0.05, [57, 60, 64], B(33) - B(15), 0.035);
sweep(B(17), 0.96, 280, 2400, 0.04); sweep(B(27.5), B(29) - B(27.5), 2400, 280, 0.035);
{ let i = 0; const code = ['// a torre inteira:', 'for (let n = 0; n < 14; n++)', '  for (let i = 0; i < 3; i++)', '    bloco(n, i);', 'puxar(bloco(4, 2), t);'];
  let ch = 0; for (const s of code) { for (let c = 0; c < s.length; c += 2) key(B(18) + (ch + c) / 34, 0.045, i++); ch += s.length + 3; } }
bell(B(23.5), 0.05); tick(B(23.5), 0.1, 3000);
// measuring overlay: the ruler ticks out level by level, then each gauge clicks in
for (let k = 0; k <= 14; k++) detent(B(18.5) + 0.7 * (1 - Math.cbrt(1 - k / 14)), k % 5 === 0 ? 0.13 : 0.08, 1.15, -0.3);
roll(B(20), B(20) + 0.45, (t) => 40 * speed(t, B(20), B(20) + 0.45, ocub) / 3, 0.09, 1.05, 0.2);
detent(B(21.5), 0.14, 0.9); tick(B(21.5) + 0.05, 0.06, 2600);
for (let i = 0; i < 3; i++) key(B(22.5) + i * 0.22, 0.06, i);
for (let k = 16; k < 29; k += 2) pulse(B(k), 0.25);
// 13.92: the tug again
creak(B(29), 0.9, 0.14, 96); roll(B(29) + 0.15, B(29) + 0.4, (t) => 45 * speed(t, B(29) + 0.15, B(29) + 0.4, ocub) / 3, 0.11); detent(B(29) + 0.2, 0.14);
roll(B(29) - 0.2, B(29) + 1.2, (t) => 26 * speed(t, B(29) - 0.2, B(29) + 1.2, ioc) / 1.5, 0.06, 0.85, -0.2);

// ---------- 15.84–21.6 s: in the feed ----------
const PROG = [45, 41, 36, 43]; // A F C G (bass roots)
const groove = (b0, b1, { clapOn = true, hats = true } = {}) => {
  for (let b = b0; b < b1; b++) {
    kick(B(b), 0.85);
    if (hats) hat(B(b + 0.5), 0.09);
    if (clapOn && (b - 33) % 2 === 1) clap(B(b), 0.3);
    const root = PROG[Math.floor((b - 33) / 4) % 4];
    bass(B(b), root, P * 0.45); bass(B(b + 0.5), root + 12 * ((b % 2)), P * 0.4, 0.22);
  }
};
groove(33, 45);
whoosh(B(33) - 0.05, B(36.5) - B(33), 0.1);
roll(B(33), B(36.5), (t) => 4 + 60 * Math.pow(1 - (t - B(33)) / (B(36.5) - B(33)), 2.2), 0.07, 0.9, 0.15);
for (const b of [41, 43]) roll(B(b), B(b) + 0.28, (t) => 40 * speed(t, B(b), B(b) + 0.28, ocub) / 3, 0.07, 0.9, 0.15); knock(B(36.5), 0.25, 0.8); kick(B(36.5), 0.4);
boing(B(41) + 0.28, 0.12); boing(B(43) + 0.28, 0.16);
for (let k = 0; k < 15; k++) key(B(33) + 0.4 + k / 14, 0.03, k);

// ---------- 21.6–26.4 s: signature ----------
creak(B(45), 0.5, 0.1, 110);
knock(B(46), 0.6, 0.9, 0.1); knock(B(46) + 0.09, 0.4, 1.15, -0.1); boom(B(46), 0.35);
// the 11 missing blocks slide back in, one detent + small knock each (film.js MISSING / fillAt)
for (let k = 0; k < 11; k++) { const t = B(46) + 0.3 + k * 0.06 + 0.3; detent(t, 0.09, 1 + k * 0.02); knock(t, 0.12, 1.2 + k * 0.03, (k % 2 ? 0.3 : -0.3)); }
knock(B(46.5) + 0.24, 0.25, 1.4, 0.3);
whoosh(B(47), 1.25, 0.06);
roll(B(47), B(47) + 1.25, (t) => 6 + 42 * speed(t, B(47), B(47) + 1.25, ioc) / 1.5, 0.1);
roll(B(51.5), B(54.5), (t) => 3 + 30 * speed(t, B(51.5), B(54.5), ioc) / 1.5, 0.07, 0.85);
bell(B(48.5), 0.09); pad(B(48.5), [57, 64, 67, 72], B(55) - B(48.5), 0.03);
groove(48, 55, { clapOn: true });
{ const s = 'sites que ninguém passa reto'; for (let c = 0; c < s.length; c += 2) key(B(50.5) + c / 26, 0.04, c); }

// ---------- 26.4–30 s: CTA ----------
groove(55, 60);
creak(B(55.5), 1.4, 0.08, 98); creak(B(58), 1.2, 0.09, 104);
mclick(B(60), 0.3); knock(B(60), 0.5, 1.1); kick(B(60), 0.9); boom(B(60), 0.3);
for (let k = 0; k < 11; k++) { const t = B(60) + 0.05 + k * 0.035 + 0.25; detent(t, 0.08, 1 + k * 0.02); knock(t, 0.09, 1.3 + k * 0.03, (k % 2 ? 0.3 : -0.3)); }
pad(B(60), [57, 60, 64, 69], DUR - B(60), 0.04);

// ---------- reverb (Schroeder) on the send ----------
function reverb(x) {
  const out = [new Float32Array(N), new Float32Array(N)];
  [[1557, 1617, 1491, 1422], [1277, 1356, 1188, 1116]].forEach((combs, ch) => {
    const y = out[ch];
    for (const d of combs) { const buf = new Float32Array(d); let p = 0, lp = 0; for (let i = 0; i < N; i++) { const o = buf[p]; lp = o * 0.7 + lp * 0.3; buf[p] = x[i] + lp * 0.8; p = (p + 1) % d; y[i] += o * 0.22; } }
    for (const d of [225, 556]) { const buf = new Float32Array(d); let p = 0; for (let i = 0; i < N; i++) { const b = buf[p], v = -0.5 * y[i] + b; buf[p] = y[i] + 0.5 * b; p = (p + 1) % d; y[i] = v; } }
  });
  return out;
}
const rv = reverb(send);

// ---------- voice (optional) + ducking ----------
let vo = null;
const voFile = path.join(R, 'voice', 'vo.wav');
if (fs.existsSync(voFile)) {
  const p = spawnSync(ff, ['-v', 'error', '-i', voFile, '-af', 'highpass=f=80,acompressor=threshold=0.08:ratio=2.5:attack=6:release=90:makeup=1.3', '-ar', '48000', '-ac', '1', '-f', 'f32le', '-'], { maxBuffer: 200e6 });
  if (p.status) throw Error(p.stderr.toString());
  vo = new Float32Array(p.stdout.buffer, p.stdout.byteOffset, p.stdout.length / 4);
  console.log(`voice: ${(vo.length / SR).toFixed(2)} s`);
}
const L = new Float32Array(N), Rr = new Float32Array(N);
let env = 0;
for (let i = 0; i < N; i++) {
  const v = vo && i < vo.length ? vo[i] : 0;
  env = Math.max(Math.abs(v), env * 0.9995);
  const duck = 1 - 0.5 * Math.min(1, env * 6);
  L[i] = (mus[0][i] + rv[0][i] * 0.5) * duck + sfx[0][i] + v;
  Rr[i] = (mus[1][i] + rv[1][i] * 0.5) * duck + sfx[1][i] + v;
}

// beat grid measured from the rendered score (kick band)
const mono = new Float32Array(N); for (let i = 0; i < N; i++) mono[i] = (mus[0][i] + mus[1][i]) / 2;
const beats = measureBeats(mono, { count: Math.ceil(DUR / P) });
fs.writeFileSync(path.join(R, 'beats.json'), JSON.stringify(beats, null, 2));
fs.writeFileSync(path.join(R, 'beats.js'), `window.BEATS = ${JSON.stringify(beats)};\n`);
console.log(`beats: ${beats.bpm} BPM, offset ${beats.offset}s, ${beats.matched} onsets, residual ${beats.residualRmsMs}ms`);

// two-pass loudnorm to -14 LUFS, -1 dBTP
const raw = path.join(OUT, 'mix_raw.wav');
writeWav(raw, [L, Rr]);
const p1 = spawnSync(ff, ['-hide_banner', '-i', raw, '-af', 'loudnorm=I=-14:TP=-1:LRA=11:print_format=json', '-f', 'null', '-'], { encoding: 'utf8' });
const m = JSON.parse(p1.stderr.slice(p1.stderr.lastIndexOf('{'), p1.stderr.lastIndexOf('}') + 1));
const af = `loudnorm=I=-14:TP=-1:LRA=11:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`;
spawnSync(ff, ['-hide_banner', '-y', '-i', raw, '-af', af, '-ar', '48000', '-c:a', 'pcm_s24le', path.join(OUT, 'mix.wav')]);
const v = spawnSync(ff, ['-hide_banner', '-i', path.join(OUT, 'mix.wav'), '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
console.log(`loudness: ${v.match(/I:\s+(-?[\d.]+) LUFS/g)?.pop()}, true ${v.match(/Peak:\s+(-?[\d.]+) dBFS/g)?.pop()}`);
