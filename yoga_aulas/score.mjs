// Aulas de Yoga · Natureza em Cura · trilha + SFX sintetizados em código. Determinístico (ruído com semente).
// 120 BPM, Sol maior (G · D · Em · C). A música corre na grade fixa; os efeitos caem nas "batidas de projeto" B(d)
// de tempo.json (hoje 1:1 com a grade; quando a narração chegar, as âncoras passam a seguir a voz, como em natureza_cura_s1).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const TEMPO = JSON.parse(fs.readFileSync(path.join(HERE, 'tempo.json'), 'utf8'));
export const SR = 48000, BPM = 120, DUR = TEMPO.dur;
const BEAT = 60 / BPM, TAU = Math.PI * 2;
export const BEATS = Math.floor(DUR / BEAT);
const N = Math.ceil(SR * DUR);
export function warp(d, anc = TEMPO.ancoras, grid = BEAT / 8) {
  let t;
  if (d <= anc[0][0]) t = anc[0][1] + (d - anc[0][0]) * BEAT;
  else if (d >= anc[anc.length - 1][0]) t = anc[anc.length - 1][1] + (d - anc[anc.length - 1][0]) * BEAT;
  else for (let k = 0; k < anc.length - 1; k++) {
    const [d0, t0] = anc[k], [d1, t1] = anc[k + 1];
    if (d >= d0 && d <= d1) { t = t0 + ((d - d0) / (d1 - d0)) * (t1 - t0); break; }
  }
  return Math.round(t / grid) * grid;
}
const B = (d) => warp(d);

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
// ukulele (afinação reentrante, vozes próximas)
const UKE = { G: [67, 62, 71, 74], D: [69, 62, 66, 69], Em: [67, 64, 71, 76], C: [67, 60, 64, 72] };
const ROOT = { G: 43, D: 38, Em: 40, C: 36 };
const CICLO = ['G', 'D', 'Em', 'C'];
const chordAt = (k) => CICLO[Math.floor(k / 4) % 4];
// motivo do metalofone: 2 compassos (8 batidas), em colcheias
const MOTIVO = [
  [79, 0], [83, 0.5], [86, 1], [83, 2], [79, 2.5], [81, 3], [83, 3.5],
  [81, 4], [78, 4.5], [74, 5], [76, 6], [78, 6.5], [81, 7],
];

export function synth() {
  const fx = [new Float32Array(N), new Float32Array(N)];
  const mus = [new Float32Array(N), new Float32Array(N)];
  const drm = [new Float32Array(N), new Float32Array(N)];
  const send = new Float32Array(N);
  const kicks = [];
  let seed = 1;

  function add(bus, t0, len, fn, { g = 1, pan = 0, rev = 0 } = {}) {
    const rng = mulberry32(seed++ * 7919);
    const i0 = Math.round(t0 * SR), n = Math.round(len * SR);
    const p = typeof pan === 'function' ? pan : () => pan;
    const rel = 0.008 * SR;
    for (let k = 0; k < n; k++) {
      const i = i0 + k;
      if (i >= N) break;
      const v = fn(k / SR, k, rng() * 2 - 1) * Math.min(1, (n - k) / rel);
      if (i < 0) continue;
      const pp = p(k / SR);
      bus[0][i] += v * g * Math.cos(((pp + 1) * Math.PI) / 4); bus[1][i] += v * g * Math.sin(((pp + 1) * Math.PI) / 4); send[i] += v * g * rev;
    }
  }

  // ---------- bateria ----------
  const kick = (t0, g = 0.8) => {
    kicks.push([t0, g]); let ph = 0;
    add(drm, t0, 0.45, (tt, k, n) => {
      ph += (TAU * (50 + 110 * Math.exp(-tt * 40))) / SR;
      return Math.sin(ph) * Math.exp(-tt * 9) * Math.min(1, k / 24) + n * Math.exp(-tt * 600) * 0.15;
    }, { g });
  };
  const clap = (t0, g = 0.22, pan = 0) => {
    const f = svf();
    add(drm, t0, 0.3, (tt, k, n) => {
      const bursts = [0, 0.009, 0.018].reduce((a, o) => a + (tt >= o ? Math.exp(-(tt - o) * (o === 0.018 ? 22 : 180)) : 0), 0);
      return f(n, 1400, 0.6)[1] * bursts * 1.8;
    }, { g, pan, rev: 0.25 });
  };
  const shaker = (t0, g = 0.04, pan = -0.25) => {
    const f = svf();
    add(drm, t0, 0.08, (tt, k, n) => f(n, 7500, 0.8)[2] * Math.min(1, tt * 150) * Math.exp(-tt * 50), { g, pan });
  };
  const crash = (t0, g = 0.12) => {
    const f = svf();
    add(drm, t0, 2.2, (tt, k, n) => f(n, 6000, 0.5)[2] * Math.exp(-tt * 1.8) * Math.min(1, tt * 800), { g, rev: 0.3, pan: 0.1 });
  };
  // ---------- instrumentos ----------
  const bass = (t0, m, len, g = 0.24) => {
    const f = svf(), fr = note(m); let ph = 0;
    add(mus, t0, len, (tt) => {
      ph = (ph + fr / SR) % 1;
      return (Math.sin(TAU * ph) * 0.9 + f(2 * ph - 1, 420 + 700 * Math.exp(-tt * 14), 0.6)[0] * 0.3) * Math.min(1, tt * 200) * Math.exp(-tt * 2.2);
    }, { g });
  };
  // Karplus-Strong: corda de nylon
  const pluck = (t0, m, g = 0.1, pan = 0, len = 1.1, bright = 0.5) => {
    const fr = note(m), L = Math.max(2, Math.round(SR / fr)), buf = new Float32Array(L), r = mulberry32(seed * 131 + m);
    let lp = 0; for (let i = 0; i < L; i++) { lp = lp * (1 - bright) + (r() * 2 - 1) * bright; buf[i] = lp; }
    let idx = 0;
    add(mus, t0, len, () => { const a = buf[idx], b = buf[(idx + 1) % L]; buf[idx] = 0.497 * (a + b); idx = (idx + 1) % L; return a; }, { g, pan, rev: 0.2 });
  };
  const strum = (t0, chord, g = 0.07, up = false) => {
    const v = up ? [...UKE[chord]].reverse() : UKE[chord];
    v.forEach((m, j) => pluck(t0 + j * 0.011, m, g * (up ? 0.7 : 1), -0.25 + j * 0.17, 0.9, up ? 0.7 : 0.5));
  };
  const glock = (t0, m, g = 0.07, pan = 0.2) => {
    const fr = note(m);
    add(mus, t0, 1.4, (tt) => (Math.sin(TAU * fr * tt) * Math.exp(-tt * 2.6) + 0.32 * Math.sin(TAU * fr * 2.756 * tt) * Math.exp(-tt * 9) + 0.12 * Math.sin(TAU * fr * 5.4 * tt) * Math.exp(-tt * 16)) * Math.min(1, tt * 1500), { g, pan, rev: 0.45 });
  };
  const bowl = (t0, f0 = 262, g = 0.18) => {
    const parts = [[1, 1, 0.35], [2.76, 0.55, 0.6], [5.4, 0.28, 1.1], [8.93, 0.12, 1.8]];
    add(mus, t0, 5, (tt) => {
      let s = 0; for (const [r, a, d] of parts) s += a * Math.sin(TAU * f0 * r * tt + 0.3 * Math.sin(TAU * 3.2 * tt)) * Math.exp(-tt * d);
      return s * Math.min(1, tt * 500) * (1 + 0.15 * Math.sin(TAU * 2.1 * tt));
    }, { g, rev: 0.6 });
  };
  // ---------- SFX ----------
  const pop = (t0, f0 = 520, g = 0.12, pan = 0) => {
    let ph = 0;
    add(fx, t0, 0.12, (tt) => { ph += (TAU * f0 * (1 + 1.4 * Math.exp(-tt * 60))) / SR; return Math.sin(ph) * Math.exp(-tt * 36); }, { g, pan });
  };
  const whoosh = (tEnd, len = 0.4, g = 0.16, f0 = 400, f1 = 3800, pan = 0) => {
    const f = svf();
    add(fx, tEnd - len, len + 0.15, (tt, k, n) => {
      const u = Math.min(1, tt / len), env = tt < len ? Math.pow(u, 2) : Math.exp(-(tt - len) * 25);
      return f(n, f0 * Math.pow(f1 / f0, u), 1.1)[1] * env * 2.4;
    }, { g, pan, rev: 0.3 });
  };
  const tick = (t0, fr = 1800, g = 0.07, pan = 0) => {
    add(fx, t0, 0.05, (tt, k, n) => (Math.sin(TAU * fr * tt) * 0.8 + n * 0.25) * Math.exp(-tt * 95), { g, pan });
  };
  const stamp = (t0, g = 0.45) => {
    const f = svf();
    add(fx, t0, 0.3, (tt, k, n) => f(n, 900, 0.7)[1] * Math.exp(-tt * 30) * 1.8 + Math.sin(TAU * 105 * tt) * Math.exp(-tt * 18), { g, rev: 0.2 });
  };
  const boom = (t0, g = 0.7) => {
    let ph = 0; const f = svf();
    add(fx, t0, 1.8, (tt, k, n) => {
      ph += (TAU * (38 + 80 * Math.exp(-tt * 10))) / SR;
      return Math.sin(ph) * Math.exp(-tt * 2.2) * Math.min(1, k / 30) + f(n, 400 + 3000 * Math.exp(-tt * 12), 0.6)[0] * Math.exp(-tt * 7) * 0.6;
    }, { g, rev: 0.3 });
  };
  const swell = (t0, t1, g = 0.16) => {
    const f = svf(), len = t1 - t0;
    add(fx, t0, len, (tt, k, n) => { const u = tt / len; return f(n, 200 * Math.pow(18, u), 0.9)[1] * u * u * u * 2.5; }, { g, rev: 0.4 });
  };
  const ping = (t0, g = 0.09, pan = 0.3) => { // notificação: dois tons
    add(fx, t0, 0.35, (tt) => (tt < 0.08 ? Math.sin(TAU * 1318 * tt) : Math.sin(TAU * 1760 * tt)) * Math.exp(-(tt < 0.08 ? tt : tt - 0.08) * 14) * Math.min(1, tt * 2000), { g, pan, rev: 0.15 });
  };
  const scribble = (t0, t1, g = 0.05) => { // fio de lã enrolando
    const f = svf(), len = t1 - t0;
    add(fx, t0, len, (tt, k, n) => f(n, 1800 + 900 * Math.sin(tt * 29), 1.4)[1] * (0.55 + 0.45 * Math.sin(tt * 19)) * Math.min(1, tt * 8, (len - tt) * 8), { g, pan: (tt) => 0.5 * Math.sin(tt * 9) });
  };
  const shutter = (t0, g = 0.14, pan = 0) => { // obturador: clique duplo
    const f = svf();
    add(fx, t0, 0.14, (tt, k, n) => {
      const e = Math.exp(-tt * 160) + (tt > 0.055 ? Math.exp(-(tt - 0.055) * 120) * 0.8 : 0);
      return f(n, 3200, 0.8)[1] * e * 2 + Math.sin(TAU * 240 * tt) * Math.exp(-tt * 70) * 0.3;
    }, { g, pan, rev: 0.1 });
  };
  const boing = (t0, g = 0.12) => { // mola: postura da árvore balançando
    let ph = 0;
    add(fx, t0, 0.7, (tt) => { const fr = 220 + 120 * Math.sin(tt * 38) * Math.exp(-tt * 4) + 60 * Math.exp(-tt * 6); ph += (TAU * fr) / SR; return Math.sin(ph) * Math.exp(-tt * 4.5) * Math.min(1, tt * 600); }, { g, rev: 0.2 });
  };
  const sprout = (t0, g = 0.1, f0 = 330) => { // brotinho: glissando subindo
    let ph = 0;
    add(fx, t0, 0.3, (tt) => { ph += (TAU * f0 * Math.pow(2.6, Math.min(1, tt / 0.18))) / SR; return Math.sin(ph) * Math.exp(-tt * 9) * Math.min(1, tt * 500); }, { g, rev: 0.35, pan: 0.15 });
  };
  const splat = (t0, g = 0.2, pan = 0) => { // tinta: estalo molhado
    const f = svf();
    add(fx, t0, 0.25, (tt, k, n) => f(n, 700 + 1600 * Math.exp(-tt * 30), 1.2)[0] * Math.exp(-tt * 22) * 2.2 + Math.sin(TAU * 90 * tt) * Math.exp(-tt * 30) * 0.4, { g, pan, rev: 0.15 });
  };
  const sprinkles = (t0, len, g = 0.05) => {
    const r = mulberry32(4242), n = Math.round(len * 28);
    for (let j = 0; j < n; j++) tick(t0 + r() * len, 2500 + r() * 3500, g * (0.4 + r() * 0.6), (r() - 0.5) * 1.4);
  };
  const kaching = (t0, g = 0.13) => { // caixa registradora: moedinhas + sino
    const parts = [[2093, 1], [3136, 0.6], [4186, 0.4], [5274, 0.25]];
    add(fx, t0 + 0.06, 0.9, (tt) => { let s = 0; for (const [fr, a] of parts) s += a * Math.sin(TAU * fr * tt) * Math.exp(-tt * (5 + fr / 1200)); return s * Math.min(1, tt * 3000); }, { g, rev: 0.3 });
    const f = svf();
    add(fx, t0, 0.08, (tt, k, n) => f(n, 5000, 0.7)[1] * Math.exp(-tt * 60) * 1.6, { g: g * 0.8 });
  };
  const paper = (t0, g = 0.12, pan = 0) => {
    const f = svf();
    add(fx, t0, 0.16, (tt, k, n) => f(n, 2500, 0.5)[1] * Math.exp(-tt * 32) * 1.5 + Math.sin(TAU * 140 * tt) * Math.exp(-tt * 40) * 0.35, { g, pan, rev: 0.2 });
  };

  // ---------- arranjo ----------
  const realRange = (d0, d1) => [Math.ceil(B(d0) / BEAT - 1e-6), Math.ceil(B(d1) / BEAT - 1e-6)];
  const groove = (d0, d1, { claps = true, uke = true, mel = true, hat = 0.035, melG = 0.055, kickG = 1 } = {}) => {
    const [a, b] = realRange(d0, d1);
    for (let k = a; k < b; k++) {
      const t = k * BEAT, ch = chordAt(k);
      kick(t, (k % 2 === 0 ? 0.8 : 0.55) * kickG);
      if (claps && k % 2 === 1) clap(t, 0.2);
      shaker(t + BEAT / 2, hat); shaker(t + BEAT / 4, hat * 0.45, 0.3); shaker(t + (3 * BEAT) / 4, hat * 0.45, 0.3);
      if (k % 4 === 0) bass(t, ROOT[ch], BEAT * 1.4);
      if (k % 4 === 1) bass(t + BEAT / 2, ROOT[ch] + 12, BEAT * 0.5, 0.15);
      if (k % 4 === 2) bass(t, ROOT[ch] + 7, BEAT * 1.2, 0.2);
      if (uke) { const s = k % 2; strum(t, ch, 0.065, false); if (s === 1) strum(t + BEAT / 2, ch, 0.06, true); else strum(t + BEAT / 2, ch, 0.045, true); }
    }
    if (mel) for (let k = a - (a % 8); k < b; k += 8) MOTIVO.forEach(([m, o]) => { const kk = k + o; if (kk >= a && kk < b) glock(kk * BEAT, m, melG, 0.25); });
  };
  // coração acelerado: tum-tum
  const heartbeat = (d0, d1, g = 0.7) => { const [a, b] = realRange(d0, d1); for (let k = a; k < b; k++) { kick(k * BEAT, g); kick(k * BEAT + 0.16, g * 0.6); } };
  // ruído de rua (motor + buzina) que some
  const cidade = (t0, t1, g = 0.12) => {
    const f = svf(), len = t1 - t0;
    add(fx, t0, len, (tt, k, n) => f(n, 180 + 60 * Math.sin(tt * 3), 0.8)[0] * 3 * Math.min(1, tt * 4) * (1 - tt / len), { g });
    [[0.3, 392, 0.25], [0.9, 349, 0.35]].forEach(([o, fr, d]) => add(fx, t0 + o, d, (tt) => Math.sign(Math.sin(TAU * fr * tt)) * 0.3 * Math.min(1, tt * 200) * Math.min(1, (d - tt) * 50) * (1 - o / len), { g: g * 0.6, pan: 0.4 }));
  };
  // respiração: ruído filtrado subindo (inspira) e descendo (solta)
  const sopro = (t0, len, up = true, g = 0.12) => {
    const f = svf();
    add(fx, t0, len, (tt, k, n) => { const u = tt / len, env = Math.sin(Math.PI * u); return f(n, up ? 500 + 1400 * u : 1900 - 1400 * u, 0.9)[1] * env * 2; }, { g, rev: 0.3 });
  };
  // pad suave (acorde sustentado) para a pausa
  const pad = (t0, len, notes, g = 0.05) => {
    notes.forEach((m, j) => { const fr = note(m); add(mus, t0, len, (tt) => (Math.sin(TAU * fr * tt) + 0.3 * Math.sin(TAU * fr * 2.001 * tt)) * Math.min(1, tt / 1.2, (len - tt) / 1.2), { g, pan: -0.3 + j * 0.2, rev: 0.5 }); });
  };

  // 0–12 · gancho: a cabeça inclina, o peso sobe
  heartbeat(0, 6, 0.55);
  { const n = 22; for (let j = 0; j < n; j++) tick(B(1) + (B(6) - B(1)) * Math.pow(j / n, 0.8), 1400 + j * 60, 0.05, 0.2); }
  bass(B(0), ROOT.G, 3, 0.18); bass(B(3), ROOT.G + 1, 1.5, 0.15);
  swell(B(3.5), B(6), 0.22);
  boom(B(6), 0.7); stamp(B(6), 0.4); crash(B(6), 0.12);
  groove(6, 12, { mel: false });
  pop(B(6.5), 600, 0.12); stamp(B(8), 0.35); pop(B(9), 900, 0.06);
  // 12–22 · o dia: 9 horas
  whoosh(B(12), 0.35, 0.15, 500, 3500);
  groove(12, 22);
  for (let j = 0; j < 18; j++) tick(B(13) + j * 0.055, 2200, 0.045);
  [15.5, 17, 18.5].forEach((b, j) => { pop(B(b), 500 + j * 120, 0.12); whoosh(B(b), 0.2, 0.08, 800, 2500, j % 2 ? 0.3 : -0.3); });
  [13.5, 16, 17.5, 19].forEach((b, j) => pop(B(b), 760 + j * 40, 0.07, 0.3));
  ping(B(18.75), 0.1, 0);
  // 22–31 · ansiedade: coração disparado
  boom(B(22), 0.45);
  heartbeat(22, 31, 0.6);
  { const [a, b] = realRange(22, 31); for (let k = a; k < b; k++) { bass(k * BEAT, ROOT.Em, BEAT * 0.9, 0.16); shaker(k * BEAT + BEAT / 2, 0.03); } }
  [22, 22.4, 22.8].forEach((b) => stamp(B(b), 0.25));
  whoosh(B(24), 0.3, 0.15, 3000, 400); stamp(B(24) + 0.3, 0.5); kaching(B(24) + 0.35, 0.08);
  for (let j = 0; j < 14; j++) tick(B(25) + j * 0.23, 1000, 0.06, 0); // bipe do monitor
  pop(B(27), 640, 0.12);
  // 31–43 · crianças
  whoosh(B(31), 0.35, 0.15, 3000, 600);
  groove(31, 43, { melG: 0.045 });
  whoosh(B(32.5), 0.25, 0.12, 600, 2600, 0.4); paper(B(32.6), 0.12);
  for (let j = 0; j < 10; j++) tick(B(33.2) + j * 0.05, 2400, 0.045);
  whoosh(B(36), 0.25, 0.12, 600, 2600, 0.4); paper(B(36.1), 0.12);
  for (let j = 0; j < 14; j++) tick(B(36.7) + j * 0.045, 2000 + j * 50, 0.04);
  stamp(B(39.5), 0.4); stamp(B(40.25), 0.45);
  // 43–47.5 · para tudo: levanta a cabeça
  boom(B(43), 0.35); whoosh(B(43), 0.3, 0.1, 2500, 300);
  { const n = 16; for (let j = 0; j < n; j++) tick(B(44.5) + j * ((B(46.5) - B(44.5)) / n), 2600 - j * 80, 0.045); }
  sprout(B(46.6), 0.12, 380); sprout(B(46.8), 0.08, 520); pop(B(46.75), 700, 0.1);
  // 47.5–62 · respira comigo
  bowl(B(47.5), 196, 0.22);
  pad(B(47.5), B(60) - B(47.5), [55, 62, 67, 71], 0.045);
  sopro(B(48), B(53) - B(48), true, 0.14); sopro(B(53), B(58.5) - B(53), false, 0.12);
  for (let k = 0; k < 8; k++) glock(B(48.3 + k * 0.55), [67, 71, 74, 79, 78, 74, 71, 67][k], 0.035, (k % 2 ? 0.3 : -0.3));
  glock(B(58.5), 79, 0.06); glock(B(58.5) + 0.12, 83, 0.05); stamp(B(59.5), 0.3);
  swell(B(60), B(62), 0.18);
  // 62–74 · a professora
  crash(B(62), 0.12); whoosh(B(62), 0.4, 0.15, 3000, 500);
  groove(62, 74);
  shutter(B(62) + 0.05, 0.12); pop(B(62.5), 700, 0.08); pop(B(63.5), 640, 0.12); stamp(B(65), 0.45);
  [68, 68.5, 69, 69.5].forEach((b, j) => { pop(B(b), 560 + j * 90, 0.12, j % 2 ? 0.3 : -0.3); glock(B(b), [74, 79, 83, 86][j], 0.04); });
  // 74–94 · adultos e kids
  for (const b0 of [74, 84]) {
    whoosh(B(b0), 0.32, 0.15, 500, 3500, b0 === 74 ? -0.3 : 0.3);
    shutter(B(b0 + 0.5), 0.12); pop(B(b0 + 2), 620, 0.13);
    for (let j = 0; j < 4; j++) pop(B(b0 + 3 + j * 0.5), 760 + j * 70, 0.1, j % 2 ? 0.3 : -0.3);
    sprout(B(b0 + 6.5), 0.1, 360);
  }
  groove(74, 94);
  shutter(B(88.5), 0.12); boing(B(85), 0.1);
  // 94–102 · adolescentes: notificações até +99, celular vira tapete
  { const [a, b] = realRange(94, 97.5); for (let k = a; k < b; k++) { kick(k * BEAT, 0.6); shaker(k * BEAT + BEAT / 2, 0.035); } }
  [94.5, 94.9, 95.3, 95.6, 95.9, 96.2, 96.45, 96.7].forEach((b, j) => ping(B(b), 0.08, j % 2 ? -0.4 : 0.4));
  for (let j = 0; j < 12; j++) ping(B(96.8) + j * 0.05, 0.03, (j % 3 - 1) * 0.5);
  whoosh(B(97.5), 0.3, 0.18, 3500, 300); boom(B(97.6), 0.4);
  sprout(B(98.3), 0.12, 340); pop(B(98.8), 800, 0.1);
  groove(98, 102);
  pop(B(99), 620, 0.13); stamp(B(100), 0.35);
  // 102–118 · mandala yoga: o fio tecendo
  whoosh(B(102), 0.35, 0.14, 3000, 500);
  groove(102, 118, { claps: false, melG: 0.05 });
  pop(B(102.8), 700, 0.1);
  scribble(B(103), B(107.5), 0.06);
  for (let j = 0; j < 11; j++) pluck(B(103) + ((B(107.5) - B(103)) * j) / 11, [67, 71, 74, 79, 74, 71, 76, 79, 83, 79, 86][j], 0.07, 0.3);
  stamp(B(104.5), 0.35); stamp(B(106), 0.35);
  shutter(B(108.5), 0.14); pop(B(109.5), 800, 0.08);
  pop(B(110), 620, 0.13); pop(B(111.5), 700, 0.1); sprout(B(113), 0.1, 360); shutter(B(115), 0.12);
  // 118–128 · onde: mapa, pino, e o silêncio
  whoosh(B(118), 0.35, 0.15, 500, 3500);
  groove(118, 122.5, { mel: false });
  pop(B(118.6), 520, 0.1); pop(B(119.5), 640, 0.1);
  whoosh(B(120) + 0.2, 0.3, 0.12, 3000, 500); stamp(B(120) + 0.3, 0.45);
  pop(B(121), 700, 0.12);
  cidade(B(120.5), B(123), 0.14);
  bowl(B(123), 262, 0.24); bowl(B(125.5), 196, 0.14);
  pad(B(123), B(128) - B(123), [55, 62, 67, 71], 0.03);
  swell(B(126.5), B(128), 0.16);
  // 128–140 · valores
  whoosh(B(128), 0.35, 0.15, 3000, 600);
  groove(128, 140, { melG: 0.04 });
  [129, 131.5, 134].forEach((b) => { whoosh(B(b), 0.22, 0.1, 2000, 600); for (let j = 0; j < 6; j++) tick(B(b) + 0.15 + j * 0.05, 2600 + j * 200, 0.04); kaching(B(b) + 0.45, 0.13); });
  stamp(B(135.5), 0.45); pop(B(137.5), 640, 0.1);
  // 140–150 · chamada
  boom(B(140), 0.5); stamp(B(140), 0.35); crash(B(141), 0.1);
  groove(141, 150);
  shutter(B(141), 0.1);
  ping(B(142), 0.1, 0); [141.5, 141.75, 142.5, 142.75].forEach((b, j) => sprout(B(b), 0.07, 340 + j * 40)); pop(B(143), 640, 0.12); pop(B(144), 720, 0.1);
  // 150–158 · fecho
  whoosh(B(150), 0.4, 0.15, 3000, 500);
  bowl(B(150), 196, 0.2); sprout(B(150.25), 0.07, 360); sprout(B(150.5), 0.07, 400); kick(B(150), 0.6); strum(B(150), 'G', 0.08);
  [150.5, 151, 151.5, 152].forEach((b, j) => glock(B(b), [67, 71, 74, 79][j], 0.06));
  strum(B(152), 'C', 0.06); strum(B(153), 'D', 0.06); strum(B(154), 'G', 0.08);
  pop(B(154), 700, 0.1); glock(B(154), 79, 0.06); glock(B(154), 83, 0.04);

  // ---------- mixagem ----------
  const duck = new Float32Array(N).fill(1);
  for (const [kt, kg] of kicks) {
    const i0 = Math.round(kt * SR);
    for (let k = 0; k < 0.22 * SR && i0 + k < N; k++) duck[i0 + k] = Math.min(duck[i0 + k], 1 - 0.3 * kg * Math.exp(-k / SR / 0.08));
  }
  const rev = reverb(send);
  const grid = new Float32Array(N);
  for (let i = 0; i < N; i++) grid[i] = (drm[0][i] + drm[1][i]) / 2;
  // narração (quando houver): a música abaixa sob a voz
  const voz = vozEditada(N);
  const env = new Float32Array(N);
  { let e = 0; const at = Math.exp(-1 / (0.015 * SR)), rl = Math.exp(-1 / (0.35 * SR));
    for (let i = 0; i < N; i++) { const a = Math.abs(voz[i]); e = a > e ? at * e + (1 - at) * a : rl * e + (1 - rl) * a; env[i] = e; } }
  let vr = 0, nv = 0; for (let i = 0; i < N; i++) if (env[i] > 0.02) { vr += voz[i] * voz[i]; nv++; }
  vr = Math.sqrt(vr / Math.max(1, nv));
  const L = new Float32Array(N), R = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const fade = Math.min(1, (N - i) / (SR * 1.5));
    const fala = vr > 0 ? Math.min(1, env[i] / (vr * 0.6)) : 0;
    const dB = 1 - 0.5 * fala, dF = 1 - 0.3 * fala;
    const l = ((drm[0][i] + mus[0][i] * duck[i] + rev[0][i] * 0.3) * dB + fx[0][i] * 1.15 * dF) * fade + voz[i];
    const r = ((drm[1][i] + mus[1][i] * duck[i] + rev[1][i] * 0.3) * dB + fx[1][i] * 1.15 * dF) * fade + voz[i];
    L[i] = Math.tanh(l * 1.1) / 1.1; R[i] = Math.tanh(r * 1.1) / 1.1;
  }
  return { mix: [L, R], grid };
}

function vozEditada(N) {
  const f = path.join(HERE, 'voz', 'voz_edit.wav'), out = new Float32Array(N);
  if (!fs.existsSync(f)) return out;
  const b = fs.readFileSync(f);
  let p = 12, data = null, bits = 16, ch = 1;
  while (p < b.length - 8) {
    const id = b.toString('ascii', p, p + 4), len = b.readUInt32LE(p + 4);
    if (id === 'fmt ') { ch = b.readUInt16LE(p + 10); bits = b.readUInt16LE(p + 22); }
    if (id === 'data') { data = [p + 8, len]; break; }
    p += 8 + len + (len & 1);
  }
  const [o, len] = data, step = (bits / 8) * ch;
  for (let i = 0; i < Math.min(N, len / step); i++) out[i] = bits === 16 ? b.readInt16LE(o + i * step) / 32768 : b.readFloatLE(o + i * step);
  return out;
}

function reverb(x) {
  const chan = (spread) => {
    const combs = [1557, 1617, 1491, 1422, 1277, 1356].map((d) => ({ buf: new Float32Array(Math.round((d + spread) * 1.088)), i: 0, lp: 0 }));
    const aps = [556, 441, 341].map((d) => ({ buf: new Float32Array(Math.round((d + spread) * 1.088)), i: 0 }));
    const y = new Float32Array(x.length);
    for (let n = 0; n < x.length; n++) {
      let s = 0;
      for (const c of combs) { const o = c.buf[c.i]; c.lp = o * 0.7 + c.lp * 0.3; c.buf[c.i] = x[n] * 0.5 + c.lp * 0.82; c.i = (c.i + 1) % c.buf.length; s += o; }
      for (const a of aps) { const o = a.buf[a.i]; const v = -s + o; a.buf[a.i] = s + o * 0.5; a.i = (a.i + 1) % a.buf.length; s = v; }
      y[n] = s * 0.18;
    }
    return y;
  };
  return [chan(0), chan(23)];
}

export function writeWav(file, [L, R]) {
  const n = L.length, buf = Buffer.alloc(44 + n * 8);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 8, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(3, 20); buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 8, 28); buf.writeUInt16LE(8, 32); buf.writeUInt16LE(32, 34);
  buf.write('data', 36); buf.writeUInt32LE(n * 8, 40);
  for (let i = 0; i < n; i++) { buf.writeFloatLE(L[i], 44 + i * 8); buf.writeFloatLE(R[i], 48 + i * 8); }
  fs.writeFileSync(file, buf);
}
