// Colônia de Férias com a Tia Tatá · trilha + SFX sintetizados em código. Determinístico (ruído com semente).
// 120 BPM, Dó maior (C · G · Am · F). A música corre na grade fixa; os efeitos caem nas "batidas de projeto" B(d)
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
const UKE = { C: [67, 60, 64, 72], G: [67, 62, 71, 74], Am: [69, 60, 64, 72], F: [69, 60, 65, 72] };
const ROOT = { C: 36, G: 43, Am: 45, F: 41 };
const CICLO = ['C', 'G', 'Am', 'F'];
const chordAt = (k) => CICLO[Math.floor(k / 4) % 4];
// motivo do metalofone: 2 compassos (8 batidas), em colcheias; null = pausa
const MOTIVO = [
  [76, 0], [79, 0.5], [84, 1], [79, 2], [76, 2.5], [77, 3], [79, 3.5],
  [81, 4], [79, 4.5], [76, 5], [74, 6], [76, 6.5], [72, 7],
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
  const groove = (d0, d1, { claps = true, uke = true, mel = true, hat = 0.035, melG = 0.055 } = {}) => {
    const [a, b] = realRange(d0, d1);
    for (let k = a; k < b; k++) {
      const t = k * BEAT, ch = chordAt(k);
      kick(t, k % 2 === 0 ? 0.8 : 0.55);
      if (claps && k % 2 === 1) clap(t, 0.2);
      shaker(t + BEAT / 2, hat); shaker(t + BEAT / 4, hat * 0.45, 0.3); shaker(t + (3 * BEAT) / 4, hat * 0.45, 0.3);
      if (k % 4 === 0) bass(t, ROOT[ch], BEAT * 1.4);
      if (k % 4 === 1) bass(t + BEAT / 2, ROOT[ch] + 12, BEAT * 0.5, 0.15);
      if (k % 4 === 2) bass(t, ROOT[ch] + 7, BEAT * 1.2, 0.2);
      // "baixo, baixo-cima, cima-baixo-cima"
      if (uke) { const s = k % 2; strum(t, ch, 0.065, false); if (s === 1) { strum(t + BEAT / 2, ch, 0.06, true); } else strum(t + BEAT / 2, ch, 0.045, true); }
    }
    if (mel) {
      for (let k = a - (a % 8); k < b; k += 8) MOTIVO.forEach(([m, o]) => { const kk = k + o; if (kk >= a && kk < b) glock(kk * BEAT, m, melG, 0.25); });
    }
  };

  // 0–8 · gancho: tela subindo, notificações, fio enrolando
  { const [a, b] = realRange(0, 8); for (let k = a; k < b; k++) { kick(k * BEAT, 0.5 + 0.04 * k); tick(k * BEAT + BEAT / 2, 1500, 0.04); } }
  for (let j = 0; j < 40; j++) tick(B(1) + j * 0.06, 2000 + (j % 5) * 220, 0.045, (j % 3 - 1) * 0.3); // contador rolando
  [2, 3, 4, 4.5, 5].forEach((b, j) => ping(B(b), 0.09, j % 2 ? -0.35 : 0.35));
  scribble(B(5), B(8), 0.06);
  swell(B(6), B(8), 0.2);
  // 8 · virada: drop
  boom(B(8), 0.6); crash(B(8), 0.12); glock(B(8), 84, 0.08); glock(B(8.5), 88, 0.06);
  groove(8, 16, { mel: true });
  shutter(B(9), 0.12);
  // 16–26 · título
  groove(16, 26);
  whoosh(B(16), 0.35, 0.15, 3000, 500);
  shutter(B(16.1), 0.12, 0.3); pop(B(16.9), 620, 0.13); pop(B(18), 700, 0.12);
  [19.6, 20.3].forEach((b, j) => stamp(B(b), 0.4 - j * 0.05)); whoosh(B(21), 0.3, 0.1, 600, 3000, 0.3);
  pop(B(21.5), 760, 0.1);
  // 26–56 · primeiras vezes: 5 figurinhas de 6 batidas
  groove(26, 56);
  for (let i = 0; i < 5; i++) {
    const b0 = 26 + i * 6;
    whoosh(B(b0), 0.32, 0.15, 500, 3500, i % 2 ? 0.4 : -0.4); shutter(B(b0) + 0.05, 0.12);
    stamp(B(b0 + 1), 0.42); pop(B(b0 + 1.5), 760 + i * 60, 0.08);
  }
  boing(B(28), 0.14); boing(B(29), 0.09); pop(B(30), 880, 0.12);                 // árvore balança e firma
  [34, 34.5, 35, 35.5].forEach((b, j) => sprout(B(b), 0.1, 300 + j * 60));       // brotos
  [38.2, 39.3, 40.4].forEach((b, j) => { splat(B(b), 0.2, -0.3 + j * 0.3); shutter(B(b) + 0.03, 0.08); }); // pinturas
  sprinkles(B(46), 1.8, 0.05); pop(B(46.5), 600, 0.08);                         // granulado
  [52, 52.5, 53, 53.5, 54].forEach((b, j) => pop(B(b), 700 + j * 90, 0.1, (j % 2 ? 0.3 : -0.3))); // corações
  // 56–60 · álbum
  [56.25, 56.5, 56.75, 57, 57.25].forEach((b, j) => paper(B(b), 0.12, -0.4 + j * 0.2));
  groove(56, 60, { mel: false });
  [72, 76, 79, 84].forEach((m, j) => glock(B(58) + j * 0.12, m, 0.06));
  // 60–70 · vivências
  whoosh(B(60), 0.35, 0.15, 3000, 600);
  groove(60, 70);
  [61, 62, 63, 64, 65].forEach((b, j) => { pop(B(b), 520 + j * 80, 0.13); glock(B(b), [72, 74, 76, 79, 84][j], 0.05, -0.2); });
  // 70–84 · datas, horário, idade
  whoosh(B(70), 0.35, 0.15, 500, 3500);
  groove(70, 84);
  [72, 72.5, 73, 73.5, 74].forEach((b, j) => pop(B(b), 500 + j * 70, 0.12, -0.3 + j * 0.15));
  [75.5, 76, 76.5, 77, 77.5].forEach((b, j) => pop(B(b), 600 + j * 70, 0.12, 0.2));
  pop(B(78), 680, 0.1);
  for (let j = 0; j < 12; j++) tick(B(79) + j * 0.1, 2400, 0.05, 0.2); // relógio girando
  glock(B(80.5), 84, 0.07); pop(B(82), 700, 0.12);
  // 84–100 · valores
  whoosh(B(84), 0.35, 0.15, 3000, 600);
  groove(84, 100, { melG: 0.04 });
  [85, 88, 91, 94].forEach((b) => { whoosh(B(b), 0.22, 0.1, 2000, 600); for (let j = 0; j < 6; j++) tick(B(b) + 0.15 + j * 0.05, 2600 + j * 200, 0.04); kaching(B(b) + 0.45, 0.13); });
  // 100–110 · chamada: parada seca e volta
  boom(B(100), 0.5); stamp(B(100), 0.35); crash(B(101), 0.1);
  groove(101, 110);
  ping(B(102), 0.1, 0); [101.5, 101.75, 102.5, 102.75].forEach((b, j) => sprout(B(b), 0.07, 340 + j * 40)); pop(B(103), 640, 0.12); pop(B(104), 720, 0.1); pop(B(105), 800, 0.1);
  // 110–118 · fecho: lótus
  whoosh(B(110), 0.4, 0.15, 3000, 500);
  bowl(B(110), 262, 0.2); sprout(B(110.25), 0.07, 360); sprout(B(110.5), 0.07, 400); kick(B(110), 0.6); strum(B(110), 'C', 0.08);
  [110.5, 111, 111.5, 112].forEach((b, j) => glock(B(b), [72, 76, 79, 84][j], 0.06));
  strum(B(112), 'F', 0.06); strum(B(113), 'G', 0.06); strum(B(114), 'C', 0.08);
  pop(B(114), 700, 0.1); glock(B(114), 84, 0.06); glock(B(114), 88, 0.04);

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
