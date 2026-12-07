// O Estúdio · Natureza em Cura · trilha + SFX sintetizados em código. Determinístico (ruído com semente).
// 120 BPM, Sol maior (G · D · Em · C). A música corre na grade fixa; os efeitos caem nas "batidas de projeto" B(d)
// de tempo.json, que segue a narração da Thaís (d = 2 × segundos da fala; o arranjo escreve S(s)).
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

  // ---------- SFX do estúdio ----------
  const buzina = (t0, fr = 392, len = 0.3, g = 0.08, pan = 0.4) => { // buzina de carro: quadrada filtrada, dois tons
    const f = svf();
    add(fx, t0, len, (tt) => { const s = Math.sign(Math.sin(TAU * fr * tt)) + 0.6 * Math.sign(Math.sin(TAU * fr * 1.26 * tt)); return f(s, 1800, 0.7)[0] * Math.min(1, tt * 300, (len - tt) * 60); }, { g, pan, rev: 0.2 });
  };
  const vibra = (t0, len = 0.45, g = 0.12, pan = -0.2) => { // celular vibrando na mesa
    const f = svf();
    add(fx, t0, len, (tt, k, n) => (Math.sin(TAU * 165 * tt) * 0.7 + f(n, 300, 0.6)[1] * 0.6) * (Math.sin(TAU * 11 * tt) > -0.2 ? 1 : 0.1) * Math.min(1, tt * 100, (len - tt) * 60), { g, pan });
  };
  const trafego = (t0, t1, g = 0.16) => { // ronco de rua que cresce
    const f = svf(), f2 = svf(), len = t1 - t0;
    add(fx, t0, len, (tt, k, n) => { const u = tt / len; return (f(n, 140 + 50 * Math.sin(tt * 2.3), 0.7)[0] * 3 + f2(n, 900, 0.5)[1] * 0.4 * u) * Math.min(1, tt * 6) * (0.5 + 0.5 * u); }, { g, pan: (tt) => 0.3 * Math.sin(tt * 1.7) });
  };
  const porta = (t0, g = 0.7) => { // porta pesada batendo: grave + madeira
    let ph = 0; const f = svf();
    add(fx, t0, 1.0, (tt, k, n) => { ph += (TAU * (55 + 60 * Math.exp(-tt * 25))) / SR; return Math.sin(ph) * Math.exp(-tt * 7) + f(n, 600, 1.2)[1] * Math.exp(-tt * 40) * 2 + Math.sin(TAU * 190 * tt) * Math.exp(-tt * 22) * 0.4; }, { g, rev: 0.35 });
  };
  const chiado = (t0, len, g = 0.06, fc = 5200) => { // ar-condicionado / vapor
    const f = svf();
    add(fx, t0, len, (tt, k, n) => f(n, fc, 0.5)[1] * Math.min(1, tt * 3, (len - tt) * 3) * (0.85 + 0.15 * Math.sin(tt * 7)), { g, pan: 0.2, rev: 0.2 });
  };
  const bipe = (t0, fr = 1500, g = 0.06, pan = 0) => add(fx, t0, 0.09, (tt) => Math.sin(TAU * fr * tt) * Math.min(1, tt * 2000, (0.09 - tt) * 400), { g, pan });
  const fwip = (t0, g = 0.12, pan = 0) => { // tapete desenrolando
    const f = svf();
    add(fx, t0, 0.35, (tt, k, n) => f(n, 600 + 5000 * (tt / 0.35), 1.0)[1] * Math.sin(Math.PI * tt / 0.35) * 2.2, { g, pan, rev: 0.15 });
  };
  const fofo = (t0, g = 0.16) => { // almofada caindo
    const f = svf();
    add(fx, t0, 0.3, (tt, k, n) => f(n, 380, 0.8)[0] * Math.exp(-tt * 14) * 2.5 + Math.sin(TAU * 80 * tt) * Math.exp(-tt * 20) * 0.5, { g });
  };
  const sinos = (t0, n = 7, g = 0.035) => { // sinos de vento da parede
    const r = mulberry32(777 + Math.round(t0 * 100)), esc = [84, 86, 88, 91, 93, 96, 98];
    for (let j = 0; j < n; j++) glock(t0 + j * (0.06 + r() * 0.09), esc[Math.floor(r() * esc.length)], g * (0.6 + r() * 0.5), (r() - 0.5) * 1.2);
  };
  const cadente = (t0, g = 0.06) => { // estrela cadente: glissando que cai, com brilho
    let ph = 0;
    add(fx, t0, 0.9, (tt) => { ph += (TAU * (3200 * Math.pow(0.35, tt / 0.6))) / SR; return Math.sin(ph) * Math.min(1, tt * 60) * Math.exp(-tt * 3.5); }, { g, rev: 0.6, pan: (tt) => 0.6 - tt * 1.4 });
  };
  const freia = (t0, len, g = 0.12) => { // desacelerar: tom que escorrega para o grave
    let ph = 0;
    add(fx, t0, len, (tt) => { const u = tt / len; ph += (TAU * 330 * Math.pow(0.25, u)) / SR; return (Math.sin(ph) + 0.3 * Math.sin(2 * ph)) * Math.min(1, tt * 20, (len - tt) * 4) * 0.6; }, { g, rev: 0.4 });
  };
  const cafe = (t0, len = 1.1, g = 0.12) => { // café caindo na xícara: borbulho
    const f = svf(), r = mulberry32(55);
    let bolha = 0, fb = 600;
    add(fx, t0, len, (tt, k, n) => {
      if (k % 900 === 0) { bolha = 1; fb = 500 + r() * 900; }
      bolha *= 0.9993;
      return (f(n, 1400 + 400 * Math.sin(tt * 13), 1.6)[1] * 0.9 + Math.sin(TAU * fb * (1 + 0.6 * (1 - bolha)) * tt) * bolha * 0.25) * Math.min(1, tt * 10, (len - tt) * 6);
    }, { g, pan: -0.3, rev: 0.15 });
  };
  const tim = (t0, g = 0.1, pan = -0.3) => { // colher na xícara
    add(fx, t0, 0.8, (tt) => (Math.sin(TAU * 2637 * tt) + 0.6 * Math.sin(TAU * 3951 * tt) * Math.exp(-tt * 6) + 0.3 * Math.sin(TAU * 6100 * tt) * Math.exp(-tt * 14)) * Math.exp(-tt * 5) * Math.min(1, tt * 4000), { g, pan, rev: 0.35 });
  };
  const tecla = (t0, g = 0.05, pan = 0) => { const f = svf(); add(fx, t0, 0.04, (tt, k, n) => f(n, 3800, 0.9)[1] * Math.exp(-tt * 140) * 2 + Math.sin(TAU * 900 * tt) * Math.exp(-tt * 200) * 0.3, { g, pan }); };
  const enviada = (t0, g = 0.12) => { let ph = 0; add(fx, t0, 0.18, (tt) => { ph += (TAU * (700 + 1400 * Math.min(1, tt / 0.1))) / SR; return Math.sin(ph) * Math.exp(-tt * 18) * Math.min(1, tt * 2000); }, { g, rev: 0.2 }); };
  const chegou = (t0, g = 0.1) => { [1568, 2093].forEach((fr, j) => add(fx, t0 + j * 0.09, 0.4, (tt) => Math.sin(TAU * fr * tt) * Math.exp(-tt * 9) * Math.min(1, tt * 3000), { g, pan: 0.2, rev: 0.3 })); };

  // ---------- arranjo · tudo no tempo da fala: S(s), s em segundos do áudio original ----------
  const S = (s) => B(s * 2);
  const G = (a, b, o) => groove(a * 2, b * 2, o);
  // 0–2,24 · lá fora: rua, notificações, celular vibrando, relógio; tudo crescendo até a porta bater
  trafego(0, S(2.24), 0.2);
  buzina(0.12, 392, 0.28, 0.07, 0.5); buzina(S(1.0), 349, 0.42, 0.08, -0.5); buzina(S(1.9), 440, 0.2, 0.06, 0.3);
  [0.05, 0.45, 0.85, 1.3, 1.7].forEach((s, j) => { const t = Math.max(0.02, S(s)); (j % 2 ? vibra : ping)(t, j % 2 ? 0.4 : 0.1, j % 2 ? 0.12 : -0.3); whoosh(t + 0.05, 0.12, 0.06, 2500, 700, (j % 2 ? 0.4 : -0.4)); });
  heartbeat(0.0, 2 * 2.24, 0.45);
  for (let t = 0.05; t < S(2.2); t += 0.25) tick(t, 1900 - 300 * (Math.round(t * 4) % 2), 0.045, 0.35);
  stamp(S(1.12), 0.28); stamp(S(1.68), 0.35);
  swell(S(1.2), S(2.24), 0.14);
  porta(S(2.24) + 0.24, 0.75); // e o silêncio
  // 2,6–10 · aqui dentro: céu estrelado, a marca, o Coqueiro
  bowl(S(2.9), 262, 0.2); whoosh(S(2.9) + 0.4, 0.5, 0.06, 300, 1800, 0);
  sprinkles(S(2.95), S(4.8) - S(2.95), 0.03);
  pop(S(3.12), 480, 0.07); glock(S(3.92), 79, 0.06); glock(S(3.92) + 0.1, 86, 0.04);
  pad(S(2.9), S(5.9) - S(2.9), [55, 62, 67, 71], 0.03);
  whoosh(S(5.98) - 0.02, 0.9, 0.18, 300, 5000, -0.2); // o chicote da câmera
  kick(S(5.98), 0.9); crash(S(5.98), 0.1); strum(S(5.98), 'G', 0.08); sprout(S(6.1), 0.08, 380);
  G(5.98, 10.3, { claps: false, melG: 0.045 });
  pop(S(7.48), 640, 0.12);
  whoosh(S(8.1) + 0.25, 0.3, 0.12, 600, 3200, 0.5); paper(S(8.15) + 0.2, 0.1);
  { let ph = 0; add(fx, S(8.6) - 0.28, 0.3, (tt) => { ph += (TAU * (1800 - 4000 * tt)) / SR; return Math.sin(ph) * 0.5 * Math.min(1, tt * 40); }, { g: 0.06 }); } // alfinete caindo
  stamp(S(8.6) + 0.02, 0.35); ping(S(9.14), 0.07, 0);
  // 10–17 · aconchegante, silencioso, climatizado, desacelerar
  whoosh(S(10.3), 0.3, 0.13, 3000, 600);
  G(10.3, 14.4, { claps: true, melG: 0.04, hat: 0.028 });
  pop(S(10.64), 560, 0.12); fofo(S(10.64) + 0.05, 0.18);
  pop(S(11.94), 660, 0.12); for (let j = 0; j < 5; j++) bipe(S(11.94) + 0.2 + j * 0.13, 1700 - j * 220, 0.05 * (1 - j * 0.15), 0.2);
  pop(S(13.0), 760, 0.12); chiado(S(13.0), S(14.5) - S(13.0), 0.07); sinos(S(13.1), 4, 0.025);
  whoosh(S(14.4) + 0.35, 0.3, 0.1, 2500, 500);
  pop(S(14.54), 520, 0.1); freia(S(15.3), S(16.4) - S(15.3), 0.12);
  bowl(S(15.5), 220, 0.16); pad(S(14.5), S(16.85) - S(14.5), [52, 59, 64, 67], 0.03);
  stamp(S(15.5), 0.25);
  // 17–25,4 · o que tem aqui
  whoosh(S(16.85), 0.32, 0.14, 500, 3500, -0.3);
  G(16.9, 24.2, { melG: 0.045 });
  paper(S(17.08), 0.12);
  [17.24, 18.24, 20.36, 22.48].forEach((s) => { tick(S(s), 2600, 0.07); pop(S(s) + 0.05, 820, 0.08); });
  fwip(S(17.24), 0.13, -0.3); fofo(S(18.24) + 0.05, 0.16);
  sprinkles(S(20.18), 1.8, 0.035); cadente(S(20.36), 0.07); shutter(S(20.88), 0.1);
  for (let j = 0; j < 4; j++) strum(S(22.48) + j * BEAT, j % 2 ? 'C' : 'G', 0.06, j % 2 === 1);
  sinos(S(23.04), 9, 0.035);
  swell(S(24.2), S(25.42), 0.12); whoosh(S(25.42), 1.0, 0.08, 300, 1500, 0.2); pad(S(24.2), S(25.9) - S(24.2), [60, 64, 67, 71], 0.035);
  glock(S(24.62), 84, 0.05); glock(S(24.92), 88, 0.05);
  // 25,4–30,6 · cantinho do café
  whoosh(S(25.42) + 0.5, 0.6, 0.08, 1800, 300, -0.2);
  cafe(S(25.6), 1.2, 0.14); tim(S(26.4) + 0.5, 0.09);
  G(26.9, 30.55, { claps: false, melG: 0.04 });
  stamp(S(26.98), 0.3); stamp(S(27.32), 0.35); pop(S(27.88), 600, 0.08); chiado(S(26.4), 2.2, 0.025, 2600);
  pop(S(28.42), 600, 0.12); whoosh(S(28.42) + 0.1, 0.2, 0.08, 600, 2600, 0.3); pop(S(28.6), 760, 0.08);
  glock(S(29.66), 79, 0.05); glock(S(29.66) + 0.12, 83, 0.04);
  // 30,6–36,6 · a Thaís
  whoosh(S(30.55), 0.3, 0.14, 500, 3500, 0.3);
  G(30.55, 36.6, { melG: 0.05 });
  shutter(S(30.6), 0.1); pop(S(31.2), 640, 0.1); pop(S(31.6), 760, 0.1);
  [32.36, 32.78, 33.04, 33.52].forEach((s, j) => { paper(S(s), 0.11, (j % 2 ? 0.3 : -0.3)); pop(S(s) + 0.04, 600 + j * 80, 0.08); });
  stamp(S(32.78), 0.25); stamp(S(33.84), 0.3);
  for (let j = 0; j < 6; j++) sprout(S(34.18) + j * 0.08, 0.05, 360 + j * 40);
  whoosh(S(34.5), 0.3, 0.1, 2500, 600); shutter(S(35.72), 0.1); paper(S(35.72) + 0.1, 0.1);
  for (let j = 0; j < 4; j++) sprout(S(35.84) + j * 0.09, 0.045, 420 + j * 40);
  // 36,6–44 · as turmas
  whoosh(S(36.6), 0.35, 0.15, 3000, 600);
  G(36.6, 44.0, { melG: 0.05 });
  stamp(S(37.0), 0.25);
  [37.16, 38.32, 39.94, 41.16].forEach((s, j) => { whoosh(S(s) + 0.15, 0.2, 0.1, 2000, 600, j % 2 ? 0.3 : -0.3); paper(S(s) + 0.2, 0.12); shutter(S(s) + 0.3, 0.06); glock(S(s) + 0.3, [79, 83, 86, 91][j], 0.04); });
  stamp(S(40.8), 0.3);
  whoosh(S(42.74) + 0.2, 0.3, 0.12, 400, 3000); [79, 83, 86].forEach((m, j) => glock(S(42.74) + 0.25 + j * 0.08, m, 0.05));
  stamp(S(42.14), 0.4); for (let j = 0; j < 7; j++) sprout(S(42.32) + j * 0.05, 0.045, 380 + j * 35);
  // 44–49,6 · chamada
  whoosh(S(44.0), 0.32, 0.14, 500, 3500);
  stamp(S(44.22), 0.3); stamp(S(44.68), 0.38);
  swell(S(44.4), S(45.6), 0.16); boom(S(45.6), 0.4); crash(S(45.6), 0.1);
  G(45.6, 49.6, { melG: 0.045 });
  pop(S(45.8), 700, 0.12); whoosh(S(45.7) + 0.35, 0.35, 0.1, 400, 2500);
  { const r = mulberry32(99); let t = S(46.0); while (t < S(47.05)) { tecla(t, 0.05, (r() - 0.5) * 0.4); t += 0.045 + r() * 0.06; } }
  enviada(S(47.1), 0.12);
  stamp(S(47.28) + 0.12, 0.6); kaching(S(47.28) + 0.2, 0.1);
  chegou(S(48.2), 0.1); pop(S(48.14), 640, 0.08);
  // 49,6–fim · fecho
  whoosh(S(49.62), 0.4, 0.15, 3000, 500);
  bowl(S(49.7), 196, 0.22); kick(S(49.7), 0.6); strum(S(49.7), 'G', 0.08); sprinkles(S(49.8), 1.6, 0.04);
  [0.4, 0.8, 1.2, 1.6].forEach((o, j) => glock(S(49.7) + o, [67, 71, 74, 79][j], 0.06));
  strum(S(50.5), 'C', 0.06); strum(S(51.0), 'D', 0.06); strum(S(51.4), 'G', 0.08);
  pop(S(51.2), 700, 0.1); pop(S(51.4), 820, 0.08); pop(S(51.4) + 0.7, 640, 0.12); ping(S(51.4) + 0.75, 0.06, 0); glock(S(51.4) + 0.1, 79, 0.06); glock(S(51.4) + 0.1, 83, 0.04);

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
