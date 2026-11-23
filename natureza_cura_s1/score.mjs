// Trilha + SFX da semana 1 da Natureza em Cura, sintetizados em código. Determinístico (ruído com semente).
// 90 BPM, Ré maior. A música corre na grade fixa; os efeitos caem nas "batidas de projeto" B(d),
// que tempo.json ancora na narração (voz/voz_edit.wav) e que são encaixadas na grade de 1/8 de batida.
// O filme usa o mesmo mapa, então imagem, efeito e fala batem juntos.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const TEMPO = JSON.parse(fs.readFileSync(path.join(HERE, 'tempo.json'), 'utf8'));
export const SR = 48000, BPM = 90, DUR = TEMPO.dur;
const BEAT = 60 / BPM, TAU = Math.PI * 2;
export const BEATS = Math.floor(DUR / BEAT);
const N = Math.ceil(SR * DUR);
// batida de projeto → segundos (interpolação entre âncoras, encaixada em 1/8 de batida)
export function warp(d, anc = TEMPO.ancoras, grid = BEAT / 8, offset = 0) {
  let t;
  if (d <= anc[0][0]) t = anc[0][1] + (d - anc[0][0]) * BEAT;
  else if (d >= anc[anc.length - 1][0]) t = anc[anc.length - 1][1] + (d - anc[anc.length - 1][0]) * BEAT;
  else for (let k = 0; k < anc.length - 1; k++) {
    const [d0, t0] = anc[k], [d1, t1] = anc[k + 1];
    if (d >= d0 && d <= d1) { t = t0 + ((d - d0) / (d1 - d0)) * (t1 - t0); break; }
  }
  return offset + Math.round((t - offset) / grid) * grid;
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
// Filtro de estado variável de Chamberlin (corte por amostra).
function svf() {
  let low = 0, band = 0;
  return (x, fc, q = 0.7) => {
    const f = 2 * Math.sin((Math.PI * Math.min(fc, SR / 6.5)) / SR);
    low += f * band; const high = x - low - q * band; band += f * high;
    return [low, band, high];
  };
}
const note = (m) => 440 * Math.pow(2, (m - 69) / 12);
const CH = {
  D: [50, 54, 57, 61], Bm: [47, 50, 54, 57], G: [43, 47, 50, 54], A: [45, 49, 52, 54], Em: [52, 55, 59, 62],
};
const ROOT = { D: 38, Bm: 35, G: 43, A: 45, Em: 40 };
// um acorde por compasso (4 batidas)
export const BARS = ['D', 'D', 'D', 'Bm', 'G', 'Bm', 'G', 'Bm', 'Bm', 'G', 'A', 'D', 'Bm', 'G', 'A', 'D', 'G', 'D'];
const PENTA = [62, 64, 66, 69, 71, 74, 76, 78, 81]; // Ré pentatônica maior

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

  // ---------- instrumentos ----------
  const kick = (t0, g = 0.8) => {
    kicks.push([t0, g]); let ph = 0;
    add(drm, t0, 0.5, (tt, k, n) => {
      ph += (TAU * (46 + 90 * Math.exp(-tt * 34))) / SR;
      return Math.sin(ph) * Math.exp(-tt * 8) * Math.min(1, k / 24) + n * Math.exp(-tt * 500) * 0.12;
    }, { g });
  };
  const rim = (t0, g = 0.16, pan = 0.15) => {
    const f = svf();
    add(drm, t0, 0.12, (tt, k, n) => (f(n, 2200, 0.5)[1] * 1.6 + Math.sin(TAU * 520 * tt) * 0.5) * Math.exp(-tt * 55), { g, pan, rev: 0.25 });
  };
  const shaker = (t0, g = 0.05, pan = -0.25) => {
    const f = svf();
    add(drm, t0, 0.09, (tt, k, n) => f(n, 7000, 0.8)[2] * Math.min(1, tt * 120) * Math.exp(-tt * 45), { g, pan });
  };
  const bass = (t0, m, len, g = 0.26) => {
    const f = svf(), fr = note(m); let ph = 0;
    add(mus, t0, len, (tt) => {
      ph = (ph + fr / SR) % 1;
      return (Math.sin(TAU * ph) * 0.9 + f(2 * ph - 1, 380 + 500 * Math.exp(-tt * 10), 0.6)[0] * 0.35) * Math.min(1, tt * 200) * Math.exp(-tt * 1.1);
    }, { g });
  };
  // kalimba: FM curto, sino de madeira
  const kal = (t0, m, g = 0.09, pan = 0, rev = 0.45) => {
    const fr = note(m);
    add(mus, t0, 1.2, (tt) => Math.sin(TAU * fr * tt + 1.6 * Math.exp(-tt * 18) * Math.sin(TAU * fr * 3.01 * tt)) * Math.exp(-tt * 3.4) * Math.min(1, tt * 900), { g, pan, rev });
  };
  const pad = (t0, chord, len, g = 0.035, cut = 1100) => {
    CH[chord].forEach((m, vi) => [-1, 1].forEach((d) => {
      const f = svf(), fr = note(m + 12) * Math.pow(2, (d * 7) / 1200); let ph = (vi * 0.23 + d * 0.11 + 1) % 1;
      add(mus, t0, len, (tt) => {
        ph = (ph + fr / SR) % 1;
        const att = Math.min(1, tt / 0.6), relx = Math.min(1, (len - tt) / 0.5);
        return f(2 * ph - 1, cut + 250 * Math.sin(tt * 1.3 + vi), 0.5)[0] * att * relx;
      }, { g, pan: d * 0.55, rev: 0.6 });
    }));
  };
  const drone = (t0, len, g = 0.12) => {
    let a = 0, b = 0;
    add(mus, t0, len, (tt) => {
      a += (TAU * note(38)) / SR; b += (TAU * note(45) * 1.002) / SR;
      return (Math.sin(a) + 0.5 * Math.sin(b) + 0.25 * Math.sin(2 * a)) * Math.min(1, tt / 0.15, (len - tt) / 0.4);
    }, { g, rev: 0.3 });
  };
  // ---------- SFX ----------
  const drip = (t0, f0 = 700, g = 0.22, pan = 0) => {
    let ph = 0;
    add(fx, t0, 0.22, (tt) => { ph += (TAU * f0 * (1 + 2.2 * Math.min(1, tt / 0.05))) / SR; return Math.sin(ph) * Math.exp(-tt * 26) * Math.min(1, tt * 2000); }, { g, pan, rev: 0.5 });
  };
  const buzz = (t0, len, panFn, g = 0.045) => {
    const f = svf(); let ph = 0;
    add(fx, t0, len, (tt, k, n) => {
      const fr = 560 + 40 * Math.sin(tt * 31) + 25 * Math.sin(tt * 7.3);
      ph = (ph + fr / SR) % 1;
      const amp = 0.7 + 0.3 * Math.sin(tt * 53);
      return f(2 * ph - 1 + n * 0.1, 1800, 1.4)[1] * amp * Math.min(1, tt * 8, (len - tt) * 6);
    }, { g, pan: panFn, rev: 0.05 });
  };
  const stamp = (t0, g = 0.5) => {
    const f = svf();
    add(fx, t0, 0.3, (tt, k, n) => f(n, 900, 0.7)[1] * Math.exp(-tt * 30) * 1.8 + Math.sin(TAU * 110 * tt) * Math.exp(-tt * 18), { g, rev: 0.2 });
  };
  const boom = (t0, g = 0.9) => {
    let ph = 0; const f = svf();
    add(fx, t0, 2.4, (tt, k, n) => {
      ph += (TAU * (34 + 70 * Math.exp(-tt * 9))) / SR;
      return Math.sin(ph) * Math.exp(-tt * 1.6) * Math.min(1, k / 30) + f(n, 400 + 3000 * Math.exp(-tt * 12), 0.6)[0] * Math.exp(-tt * 6) * 0.7;
    }, { g, rev: 0.35 });
  };
  const thump = (t0, g = 0.55) => { // batimento: tum-tum
    let ph = 0;
    add(fx, t0, 0.35, (tt, k) => { ph += (TAU * (52 + 30 * Math.exp(-tt * 25))) / SR; return Math.sin(ph) * Math.exp(-tt * 13) * Math.min(1, k / 40); }, { g });
  };
  const whoosh = (tEnd, len = 0.45, g = 0.18, f0 = 400, f1 = 3800, pan = 0) => {
    const f = svf();
    add(fx, tEnd - len, len + 0.15, (tt, k, n) => {
      const u = Math.min(1, tt / len);
      const env = tt < len ? Math.pow(u, 2) : Math.exp(-(tt - len) * 25);
      return f(n, f0 * Math.pow(f1 / f0, u), 1.1)[1] * env * 2.4;
    }, { g, pan, rev: 0.3 });
  };
  const tick = (t0, fr = 1800, g = 0.08, pan = 0) => {
    add(fx, t0, 0.06, (tt, k, n) => (Math.sin(TAU * fr * tt) * 0.8 + n * 0.25) * Math.exp(-tt * 90), { g, pan });
  };
  const clink = (t0, g = 0.16, pan = 0, base = 1) => { // elo de metal
    const parts = [[2380, 1], [3720, 0.7], [5310, 0.45], [7090, 0.3], [1610, 0.4]];
    add(fx, t0, 0.7, (tt, k, n) => {
      let s = 0; for (const [fr, a] of parts) s += a * Math.sin(TAU * fr * base * tt) * Math.exp(-tt * (9 + fr / 900));
      return (s * 0.55 + n * Math.exp(-tt * 300) * 0.6) * Math.min(1, tt * 3000);
    }, { g, pan, rev: 0.25 });
  };
  const bwomp = (t0, f0 = 420, g = 0.18) => { // anel quebrando: queda de altura
    let ph = 0;
    add(mus, t0, 0.55, (tt) => { ph += (TAU * f0 * Math.pow(0.35, tt / 0.5)) / SR; return Math.sin(ph) * Math.exp(-tt * 5) * Math.min(1, tt * 400); }, { g, rev: 0.4 });
  };
  const swell = (t0, t1, g = 0.18) => { // aspiração reversa até o impacto
    const f = svf(), len = t1 - t0;
    add(fx, t0, len, (tt, k, n) => { const u = tt / len; return f(n, 200 * Math.pow(15, u), 0.9)[1] * u * u * u * 2.5; }, { g, rev: 0.4 });
  };
  const pop = (t0, f0 = 500, g = 0.1, pan = 0) => {
    let ph = 0;
    add(fx, t0, 0.12, (tt) => { ph += (TAU * f0 * (1 + 1.4 * Math.exp(-tt * 60))) / SR; return Math.sin(ph) * Math.exp(-tt * 38); }, { g, pan });
  };
  const breath = (t0, len, g = 0.1) => {
    const f = svf();
    add(fx, t0, len, (tt, k, n) => { const u = tt / len; const e = Math.sin(Math.PI * u); return f(n, 900 + 1600 * e, 0.9)[1] * e * e; }, { g, rev: 0.3 });
  };
  const glug = (t0, g = 0.13) => {
    const r = mulberry32(77);
    for (let j = 0; j < 9; j++) { const tj = t0 + j * 0.11 + r() * 0.04; drip(tj, 280 + j * 45 + r() * 60, g * (0.6 + r() * 0.4), (r() - 0.5) * 0.4); }
  };
  const river = (t0, len, g = 0.07) => {
    const f = svf(), f2 = svf();
    add(fx, t0, len, (tt, k, n) => {
      const m = 0.6 + 0.4 * Math.sin(tt * 2.1) * Math.sin(tt * 0.7 + 1);
      return (f(n, 900 + 500 * m, 0.4)[1] * 0.8 + f2(n, 3200, 1.5)[1] * 0.25) * m * Math.min(1, tt / 0.6, (len - tt) / 0.6);
    }, { g, pan: (tt) => 0.4 * Math.sin(tt * 0.8), rev: 0.2 });
  };
  const bowl = (t0, f0 = 196, g = 0.2) => { // taça tibetana
    const parts = [[1, 1, 0.35], [2.76, 0.55, 0.6], [5.4, 0.28, 1.1], [8.93, 0.12, 1.8]];
    add(mus, t0, 6, (tt) => {
      let s = 0; for (const [r, a, d] of parts) s += a * Math.sin(TAU * f0 * r * tt + 0.3 * Math.sin(TAU * 3.2 * tt)) * Math.exp(-tt * d);
      return s * Math.min(1, tt * 500) * (1 + 0.15 * Math.sin(TAU * 2.1 * tt));
    }, { g, rev: 0.6 });
  };
  const scribble = (t0, t1, g = 0.05) => {
    const f = svf(), len = t1 - t0;
    add(fx, t0, len, (tt, k, n) => f(n, 2600 + 900 * Math.sin(tt * 37), 1.6)[1] * (0.6 + 0.4 * Math.sin(tt * 23)) * Math.min(1, tt * 8, (len - tt) * 8), { g, pan: 0.15 });
  };
  const paper = (t0, g = 0.14, pan = 0) => {
    const f = svf();
    add(fx, t0, 0.18, (tt, k, n) => f(n, 2500, 0.5)[1] * Math.exp(-tt * 30) * 1.5 + Math.sin(TAU * 140 * tt) * Math.exp(-tt * 40) * 0.4, { g, pan, rev: 0.2 });
  };

  // ---------- arranjo ----------
  // compasso 0–1 · gancho: gota, mosquito, carimbo, troca, DOR
  drone(0, B(3), 0.09);
  drip(0.3, 760, 0.3);
  drip(0.52, 1100, 0.08, 0.3);
  // mosquito: pan segue o voo (mesma fórmula do filme, ver mosquito())
  const mosX = (t) => { const u = Math.min(1, Math.max(0, (t - 0.15) / 1.1)), e = 1 - Math.pow(1 - u, 3); return 1180 + (700 - 1180) * e + 110 * Math.sin(t * 7.1) * (1 - e); };
  buzz(0.15, B(3) + 0.3 - 0.15, (tt) => Math.max(-1, Math.min(1, (mosX(tt + 0.15) - 540) / 560)), 0.05);
  kick(B(1), 0.9); stamp(B(1), 0.45);
  // ÁGUA cai na poça, letra a letra; CORPO sobe
  for (let j = 0; j < 4; j++) drip(B(2) + 0.18 + j * 0.06, 520 + j * 90, 0.09, -0.4 + j * 0.15);
  for (let j = 0; j < 5; j++) tick(B(2) + 0.05 + j * 0.05, 2200 + j * 180, 0.05);
  tick(B(2.4), 3000, 0.07); tick(B(2.55), 3300, 0.07);
  swell(B(2.2), B(3), 0.2);
  boom(B(3), 0.95); kick(B(3), 1.0);
  // DOR lateja: tum-tum
  [4, 5].forEach((b) => { thump(B(b), 0.6); thump(B(b) + 0.2, 0.4); });
  pop(B(4.5), 560, 0.1);
  whoosh(B(6), 0.4, 0.2, 3000, 500);
  pop(B(5.75), 600, 0.09);

  // compassos 1½–4 · corrente
  // grade real: batida k em k·BEAT; acordes num ciclo por compasso real
  const CICLO = ['D', 'Bm', 'G', 'A'];
  const chordAt = (k) => CICLO[Math.floor(k / 4) % 4];
  const realRange = (d0, d1) => { const a = Math.ceil(B(d0) / BEAT - 1e-6), b = Math.ceil(B(d1) / BEAT - 1e-6); return [a, b]; };
  const groove = (d0, d1, { full = true, hatG = 0.045 } = {}) => {
    const [a, b] = realRange(d0, d1);
    for (let k = a; k < b; k++) {
      const t = k * BEAT;
      kick(t, k % 4 === 0 ? 0.75 : 0.5);
      if (k % 2 === 1) rim(t, 0.13);
      shaker(t + BEAT / 2, hatG); if (full) { shaker(t + BEAT / 4, hatG * 0.5, 0.25); shaker(t + 3 * BEAT / 4, hatG * 0.5, 0.25); }
      if (k % 2 === 0) bass(t, ROOT[chordAt(k)], BEAT * 1.6);
    }
  };
  const padBed = (d0, d1, g = 0.035, cut = 1100, fixo = null) => {
    const [a, b] = realRange(d0, d1);
    for (let k = a - (a % 4); k < b; k += 4) {
      const t0 = Math.max(k, a) * BEAT, t1 = Math.min(k + 4, b) * BEAT;
      if (t1 - t0 > 0.3) pad(t0, fixo || chordAt(k), t1 - t0 + 0.4, g, cut);
    }
  };
  const kalBed = (d0, d1, g = 0.045) => {
    const [a, b] = realRange(d0, d1);
    for (let k = a - (a % 4); k < b; k += 4) [0, 1.5, 2.5, 3].forEach((o, j) => { const kk = k + o; if (kk >= a && kk < b) kal(kk * BEAT, PENTA[(Math.floor(k / 4) + j * 2) % 7 + 1], g, j % 2 ? 0.3 : -0.3); });
  };
  groove(6, 20);
  padBed(6, 20);
  [7, 9, 11, 13, 15].forEach((b, j) => { clink(B(b), 0.17, -0.2 + j * 0.1); clink(B(b) + 0.07, 0.08, 0.2, 1.07); kal(B(b), PENTA[j + 1], 0.07); });
  // corrente estica
  clink(B(17), 0.15, -0.3, 0.95); clink(B(17) + 0.05, 0.13, 0.3, 1.04); clink(B(17) + 0.11, 0.1, 0, 0.9); thump(B(17), 0.4);
  whoosh(B(17), 0.5, 0.12, 300, 1500);
  [16.5, 18.5].forEach((b) => kal(B(b), 66, 0.05, 0.3));
  for (let j = 0; j < 6; j++) tick(B(18.2) + j * 0.04, 2600 + j * 150, 0.04);
  whoosh(B(20), 0.4, 0.2, 500, 4000);

  // compassos 5–7 · anéis: pra fora do corpo
  groove(20, 28, { full: false, hatG: 0.035 });
  padBed(20, 29, 0.04); padBed(29, 32, 0.045, 900, 'Bm');
  [21, 21.5, 22].forEach((b, j) => kal(B(b), [69, 74, 78][j], 0.08, -0.3 + j * 0.3));
  [[23, 440], [25, 370], [27, 300]].forEach(([b, f]) => { bwomp(B(b), f, 0.2); tick(B(b), 1400, 0.06); });
  swell(B(28), B(29), 0.22);
  boom(B(29), 0.7); kick(B(29), 0.8);
  [30, 31].forEach((b) => { thump(B(b), 0.45); thump(B(b) + 0.2, 0.3); });
  whoosh(B(32), 0.35, 0.22, 600, 5000);

  // compassos 8–10 · dado
  groove(32, 40, { full: false, hatG: 0.03 });
  padBed(32, 44, 0.04, 900);
  whoosh(B(32) + 0.25, 0.3, 0.15, 800, 3000); // tarja verde
  pop(B(32.6), 420, 0.12);
  for (let j = 0; j < 15; j++) tick(B(34 + j * 0.25), 1500 + j * 85, 0.07, (j % 5 - 2) * 0.2);
  pop(B(37.75), 700, 0.12); stamp(B(38), 0.25);
  tick(B(38.5), 2600, 0.05);
  // cigarros viram roda de gente: arpejo conectando
  whoosh(B(40), 0.4, 0.14, 2500, 600);
  for (let j = 0; j < 12; j++) kal(B(40.5 + j * (42 - 40.5) / 12), PENTA[j % 9], 0.06, j % 2 ? 0.35 : -0.35);
  groove(40, 44, { full: true });
  kal(B(42), 74, 0.11); kal(B(42), 78, 0.08); boom(B(42), 0.35);

  // compassos 11–14 · o mínimo de hoje
  groove(44, 57, { full: true, hatG: 0.05 });
  padBed(44, 57, 0.035); kalBed(44, 55);
  whoosh(B(44) + 0.3, 0.4, 0.14, 500, 2500); scribble(B(44), B(44.6), 0.05); // pincelada
  [45.5, 48, 50.5, 53].forEach((b) => { whoosh(B(b), 0.25, 0.1, 1500, 4000, 0.3); pop(B(b) + 0.12, 600, 0.1); });
  for (let j = 0; j < 8; j++) tick(B(45.5) + 0.25 + j * 0.12, 2400, 0.06, 0.2); // relógio
  [0, 1, 2, 3].forEach((j) => whoosh(B(48) + 0.3 + (j + 1) * 0.28, 0.18, 0.08, 800 + j * 300, 3000, [0.6, -0.6, 0, 0][j]));
  breath(B(50.5) + 0.2, 1.0, 0.1); breath(B(50.5) + 1.25, 1.0, 0.08);
  glug(B(53) + 0.2, 0.12);
  // compassos 14½–15 · água que corre
  whoosh(B(57), 0.5, 0.15, 300, 1200);
  river(B(57), B(62) - B(57), 0.08);
  groove(57, 62, { full: false, hatG: 0.03 });
  padBed(57, 62, 0.035);
  [57.5, 58, 58.5, 59.5, 60].forEach((b, j) => kal(B(b), [74, 71, 69, 66, 69][j], 0.06, 0.2));
  whoosh(B(62), 0.6, 0.22, 300, 3500);

  // compassos 15½–17 · o espaço + marca
  groove(62, 66, { full: true, hatG: 0.04 });
  paper(B(62) + 0.1, 0.16, -0.3); paper(B(63) + 0.1, 0.14, 0.3);
  [64, 64.5, 65].forEach((b, j) => pop(B(b), 520 + j * 90, 0.1));
  padBed(62, 66, 0.03);
  whoosh(B(66), 0.35, 0.16, 3000, 600);
  bowl(B(66), 196, 0.22); kick(B(66), 0.6);
  pad(B(66), 'D', DUR - B(66), 0.04, 1300);
  [66.25, 66.5, 66.75, 67].forEach((b, j) => kal(B(b), [62, 66, 69, 74][j], 0.05));
  { const [a, b] = realRange(67, 70.5); for (let k = a; k < b; k++) { kick(k * BEAT, 0.35); shaker(k * BEAT + BEAT / 2, 0.03); } }
  scribble(B(68.5), B(70), 0.05);
  pop(B(70), 640, 0.12); pop(B(70.5), 760, 0.08);
  kal(B(70), 74, 0.07); kal(B(70.5), 78, 0.06); kal(B(71), 81, 0.05);

  // ---------- mixagem ----------
  const duck = new Float32Array(N).fill(1);
  for (const [kt, kg] of kicks) {
    const i0 = Math.round(kt * SR);
    for (let k = 0; k < 0.28 * SR && i0 + k < N; k++) duck[i0 + k] = Math.min(duck[i0 + k], 1 - 0.45 * kg * Math.exp(-k / SR / 0.1));
  }
  const rev = reverb(send);
  // grade para medir as batidas: só a música, sem voz
  const grid = new Float32Array(N);
  for (let i = 0; i < N; i++) grid[i] = (drm[0][i] + drm[1][i] + mus[0][i] + mus[1][i]) / 2;
  // narração: a música abaixa sob a voz (seguidor de envelope), os efeitos abaixam menos
  const voz = vozEditada(N);
  const env = new Float32Array(N);
  { let e = 0; const at = Math.exp(-1 / (0.015 * SR)), rl = Math.exp(-1 / (0.35 * SR));
    for (let i = 0; i < N; i++) { const a = Math.abs(voz[i]); e = a > e ? at * e + (1 - at) * a : rl * e + (1 - rl) * a; env[i] = e; } }
  let vr = 0, nv = 0; for (let i = 0; i < N; i++) if (env[i] > 0.02) { vr += voz[i] * voz[i]; nv++; }
  vr = Math.sqrt(vr / Math.max(1, nv));
  let br = 0; for (let i = 0; i < N; i++) { const b = (drm[0][i] + mus[0][i] + drm[1][i] + mus[1][i]) / 2; br += b * b; }
  br = Math.sqrt(br / N);
  const bedG = vr > 0 ? (vr * 0.42) / br : 1; // cama 7,5 dB abaixo da voz antes de abaixar
  const fxG = bedG * 1.15;
  const L = new Float32Array(N), R = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const fade = Math.min(1, (N - i) / (SR * 1.2));
    const fala = Math.min(1, env[i] / (vr * 0.6 || 1));
    const dB = 1 - 0.5 * fala, dF = 1 - 0.3 * fala;
    const l = ((drm[0][i] + mus[0][i] * duck[i] + rev[0][i] * 0.34) * bedG * dB + fx[0][i] * fxG * dF) * fade + voz[i];
    const r = ((drm[1][i] + mus[1][i] * duck[i] + rev[1][i] * 0.34) * bedG * dB + fx[1][i] * fxG * dF) * fade + voz[i];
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

// Reverb estilo Schroeder/Freeverb, dois canais descorrelacionados.
function reverb(x) {
  const chan = (spread) => {
    const combs = [1557, 1617, 1491, 1422, 1277, 1356].map((d) => ({ buf: new Float32Array(Math.round((d + spread) * 1.088)), i: 0, lp: 0 }));
    const aps = [556, 441, 341].map((d) => ({ buf: new Float32Array(Math.round((d + spread) * 1.088)), i: 0 }));
    const y = new Float32Array(x.length);
    for (let n = 0; n < x.length; n++) {
      let s = 0;
      for (const c of combs) { const o = c.buf[c.i]; c.lp = o * 0.7 + c.lp * 0.3; c.buf[c.i] = x[n] * 0.5 + c.lp * 0.84; c.i = (c.i + 1) % c.buf.length; s += o; }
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
