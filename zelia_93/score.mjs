// Trilha de "Zélia, 93", sintetizada em código. Determinística (ruído com semente).
// Piano de feltro + cordas macias, 72 BPM, Fá maior. A música corre numa grade fixa e abaixa
// sob a narração (voz/voz_edit.wav); os poucos efeitos caem na grade de 1/8 de batida,
// nos mesmos instantes que o filme usa (Q(t) abaixo e em film.js).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const TEMPO = JSON.parse(fs.readFileSync(path.join(HERE, 'tempo.json'), 'utf8'));
export const SR = 48000, BPM = 72, DUR = TEMPO.dur;
const BEAT = 60 / BPM, TAU = Math.PI * 2;
export const BEATS = Math.floor(DUR / BEAT);
const N = Math.ceil(SR * DUR);
export const Q = (t, g = BEAT / 8) => Math.round(t / g) * g;
// instante da n-ésima ocorrência de uma palavra na fala editada
export function palavra(w, n = 1, fim = false) {
  let k = 0;
  for (const p of TEMPO.palavras) if (p[0].toLowerCase().replace(/[.,?!]/g, '') === w.toLowerCase() && ++k === n) return fim ? p[2] : p[1];
  throw new Error(`palavra não encontrada: ${w} #${n}`);
}

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const note = (m) => 440 * Math.pow(2, (m - 69) / 12);
function onePole(fc) { const a = Math.exp(-TAU * fc / SR); let z = 0; return (x) => (z = x * (1 - a) + z * a); }

// Fá maior. Um acorde a cada 2 compassos (8 batidas).
const PROG = [
  { b: 41, v: [53, 57, 60, 64] },   // F(add9 nas vozes do piano)
  { b: 36, v: [52, 55, 60, 64] },   // C/E → baixo C
  { b: 38, v: [53, 57, 62, 65] },   // Dm
  { b: 34, v: [50, 53, 58, 62] },   // Bb
  { b: 41, v: [53, 57, 60, 65] },   // F
  { b: 33, v: [52, 57, 60, 64] },   // Am
  { b: 34, v: [50, 55, 58, 62] },   // Gm/Bb
  { b: 36, v: [52, 55, 58, 64] },   // C7
];
// figura do arpejo em colcheias (índice nas vozes; -1 = pausa)
const ARP = [0, 2, 1, 3, 2, -1, 1, -1];

// piano de feltro: parciais com decaimento, ataque macio, filtro que fecha com o tempo
function piano(buf, t0, m, vel, pan = 0, dur = 3.2) {
  const f = note(m), i0 = Math.floor(t0 * SR), n = Math.floor(dur * SR);
  const lp = onePole(900 + vel * 1800);
  const det = 1 + (m % 3 - 1) * 0.0006;
  const gl = Math.cos((pan + 1) * Math.PI / 4), gr = Math.sin((pan + 1) * Math.PI / 4);
  for (let k = 0; k < n && i0 + k < N; k++) {
    const t = k / SR;
    const env = Math.min(1, t / 0.006) * Math.exp(-t * (1.6 + m / 60));
    const s = Math.sin(TAU * f * t) + 0.42 * Math.sin(TAU * 2 * f * det * t) * Math.exp(-t * 2.5)
      + 0.18 * Math.sin(TAU * 3 * f * t) * Math.exp(-t * 4) + 0.08 * Math.sin(TAU * 4.01 * f * t) * Math.exp(-t * 6);
    const y = lp(s * env * vel * 0.22);
    if (i0 + k >= 0) { buf[0][i0 + k] += y * gl; buf[1][i0 + k] += y * gr; }
  }
}
// cordas macias: serras desafinadas, bem filtradas, ataque lento
function pad(buf, t0, t1, ms, amp) {
  const i0 = Math.floor(t0 * SR), i1 = Math.min(N, Math.floor(t1 * SR));
  const lpL = onePole(700), lpR = onePole(700);
  const ph = ms.map(() => [0, 0, 0]);
  for (let i = i0; i < i1; i++) {
    const t = (i - i0) / SR, T = (i1 - i) / SR;
    const env = Math.min(1, t / 1.6) * Math.min(1, T / 1.8);
    let l = 0, r = 0;
    ms.forEach((m, j) => {
      const f = note(m);
      [0.997, 1, 1.003].forEach((d, q) => {
        ph[j][q] = (ph[j][q] + f * d / SR) % 1;
        const s = 2 * ph[j][q] - 1;
        if (q === 0) l += s; else if (q === 2) r += s; else { l += s * 0.5; r += s * 0.5; }
      });
    });
    buf[0][i] += lpL(l) * env * amp; buf[1][i] += lpR(r) * env * amp;
  }
}
// reverberação: 4 pentes + 2 passa-tudo por canal (Schroeder)
function reverb(x, mix = 0.3, seed = 0) {
  const combs = [1557, 1617, 1491, 1422].map((d) => ({ d: d + seed * 23, b: new Float32Array(d + seed * 23), i: 0, z: 0 }));
  const aps = [225, 556].map((d) => ({ d, b: new Float32Array(d), i: 0 }));
  const y = new Float32Array(x.length);
  for (let n = 0; n < x.length; n++) {
    let s = 0;
    for (const c of combs) { const o = c.b[c.i]; c.z = o * 0.75 + c.z * 0.25; c.b[c.i] = x[n] * 0.015 + c.z * 0.86; c.i = (c.i + 1) % c.d; s += o; }
    for (const a of aps) { const o = a.b[a.i]; const v = s + o * 0.5; a.b[a.i] = v; s = o - v * 0.5; a.i = (a.i + 1) % a.d; }
    y[n] = x[n] * (1 - mix) + s * mix * 2.2;
  }
  return y;
}

function wavRead(file) {
  const b = fs.readFileSync(file);
  let o = 12, fmt, data;
  while (o < b.length) { const id = b.toString('ascii', o, o + 4), sz = b.readUInt32LE(o + 4); if (id === 'fmt ') fmt = o + 8; if (id === 'data') { data = [o + 8, sz]; break; } o += 8 + sz; }
  const ch = b.readUInt16LE(fmt + 2), sr = b.readUInt32LE(fmt + 4), bits = b.readUInt16LE(fmt + 14);
  if (bits !== 16) throw new Error('wav 16 bits esperado');
  const n = data[1] / 2 / ch, x = new Float32Array(n);
  for (let i = 0; i < n; i++) x[i] = b.readInt16LE(data[0] + i * 2 * ch) / 32768;
  return { x, sr };
}

// efeitos (poucos, macios): tique de madeira e "pluma" grave
function tick(buf, t, amp = 0.12, f = 2400, seed = 1) {
  const r = mulberry32(seed), i0 = Math.floor(t * SR), n = Math.floor(0.05 * SR), bp = onePole(f);
  for (let k = 0; k < n && i0 + k < N; k++) {
    const e = Math.exp(-k / SR * 160);
    const s = (Math.sin(TAU * f * k / SR) * 0.7 + (r() * 2 - 1) * 0.3) * e * amp;
    buf[0][i0 + k] += s; buf[1][i0 + k] += s;
  }
}
function thump(buf, t, amp = 0.35, f = 62) {
  const i0 = Math.floor(t * SR), n = Math.floor(1.2 * SR);
  for (let k = 0; k < n && i0 + k < N; k++) {
    const tt = k / SR, e = Math.min(1, tt / 0.004) * Math.exp(-tt * 4.5);
    const s = Math.sin(TAU * f * tt * (1 + 0.4 * Math.exp(-tt * 18))) * e * amp;
    buf[0][i0 + k] += s; buf[1][i0 + k] += s;
  }
}
function swell(buf, t0, t1, amp = 0.05, seed = 7) {
  const r = mulberry32(seed), i0 = Math.floor(t0 * SR), i1 = Math.min(N, Math.floor(t1 * SR));
  const lp = onePole(1200), lp2 = onePole(400);
  for (let i = i0; i < i1; i++) {
    const u = (i - i0) / (i1 - i0), e = Math.pow(u, 2.2) * (u > 0.97 ? (1 - u) / 0.03 : 1);
    const s = (lp(r() * 2 - 1) - lp2(r() * 2 - 1)) * e * amp;
    buf[0][i] += s; buf[1][i] += s;
  }
}

// eventos sonoros, nos mesmos instantes do filme
export function eventos() {
  const p = (w, n, fim) => Q(palavra(w, n, fim));
  const ev = [];
  ev.push({ k: 'thump', t: p('93') });
  // pontinhos da família: um tique por pessoa (mesma conta de film.js)
  [['12', 12], ['20', 20], ['9', 9], ['2', 2]].forEach(([w, n], g) => {
    const t0 = p(w), dt = Math.min(0.06, 0.9 / n);
    for (let i = 0; i < n; i++) ev.push({ k: 'tick', t: t0 + i * dt, f: 2000 + g * 450 + (i % 4) * 90, amp: 0.05 });
  });
  ['guerreira', 'trabalhadeira', 'companheira'].forEach((w) => ev.push({ k: 'tick', t: p(w), f: 1400, amp: 0.09 }));
  ev.push({ k: 'thump', t: p('hoje'), f: 55, amp: 0.22 });
  ev.push({ k: 'swell', t0: p('lugar') - 0.9, t1: p('lugar') });
  ev.push({ k: 'swell', t0: p('afinal') - 1.4, t1: p('afinal'), amp: 0.06 });
  // chamada final (curte, comenta, compartilha): mesma conta de film.js
  let cauda = 1.2;
  try { cauda = +JSON.parse(fs.readFileSync(path.join(HERE, 'estudio.json'), 'utf8')).controles.caudaTexto.valor || 1.2; } catch {}
  const ta = Q(TEMPO.fimVoz) + cauda + 1.0;
  for (let i = 0; i < 3; i++) ev.push({ k: 'tick', t: Q(ta + 0.75 + i * BEAT * 0.5), f: 1700 + i * 260, amp: 0.1 });
  return ev;
}

export function synth() {
  const mus = [new Float32Array(N), new Float32Array(N)];
  const fx = [new Float32Array(N), new Float32Array(N)];
  const grid = new Float32Array(N); // trilho de pulso (só para medir a grade)
  const r = mulberry32(93);
  const bars = Math.ceil(DUR / (BEAT * 4)) + 1;
  for (let bar = 0; bar < bars; bar++) {
    const c = PROG[Math.floor(bar / 2) % PROG.length];
    const tb = bar * 4 * BEAT;
    if (tb > DUR) break;
    // baixo no 1 e no 3 do compasso
    piano(mus, tb, c.b, 0.55, -0.1, 4);
    if (bar % 2 === 1) piano(mus, tb + 2 * BEAT, c.b + 12, 0.32, -0.1, 3);
    // arpejo: começa rarefeito, enche no meio, rarefaz na cauda
    const dens = bar < 2 ? 0.45 : tb > TEMPO.fimVoz ? 0.6 : 0.85;
    for (let e = 0; e < 8; e++) {
      const v = ARP[(e + bar) % 8];
      if (v < 0 || r() > dens) continue;
      const m = c.v[v] + 12 * (e === 3 && bar % 4 === 3 ? 1 : 0);
      piano(mus, tb + e * BEAT / 2 + (r() - 0.5) * 0.012, m, 0.3 + r() * 0.18, (v - 1.5) * 0.25, 3);
    }
    // nota de melodia lenta a cada 2 compassos, oitava acima
    if (bar % 2 === 0 && bar > 1) piano(mus, tb + BEAT * (bar % 4 === 0 ? 0 : 1.5), c.v[3] + 12, 0.34, 0.2, 4.5);
    for (let k = 0; k < 4; k++) { const i = Math.floor((tb + k * BEAT) * SR); if (i < N) grid[i] = 1; }
  }
  // cordas: entram depois do gancho, seguram a cauda
  for (let bar = 0; bar < bars; bar += 2) {
    const c = PROG[Math.floor(bar / 2) % PROG.length], t0 = bar * 4 * BEAT;
    if (t0 > DUR) break;
    const amp = bar < 4 ? 0.004 : t0 > TEMPO.fimVoz - 4 ? 0.011 : 0.007;
    pad(mus, t0, Math.min(DUR, t0 + 8 * BEAT + 0.6), [c.b + 12, ...c.v.slice(0, 3)], amp);
  }
  // final: acorde de Fá segurado no último quadro
  const tf = Q(DUR - 3.2, BEAT);
  [41, 53, 57, 60, 65, 72].forEach((m, i) => piano(mus, tf + i * 0.05, m, 0.42, (i - 2.5) * 0.15, 4));

  for (const e of eventos()) {
    if (e.k === 'tick') tick(fx, e.t, e.amp, e.f, Math.round(e.t * 100));
    if (e.k === 'thump') thump(fx, e.t, e.amp ?? 0.3, e.f ?? 62);
    if (e.k === 'swell') swell(fx, e.t0, e.t1, e.amp ?? 0.05);
  }

  const L = reverb(mus[0], 0.32, 0), R = reverb(mus[1], 0.32, 1);
  const fL = reverb(fx[0], 0.18, 2), fR = reverb(fx[1], 0.18, 3);

  // voz + ducking: envelope da voz abaixa a música ~7 dB
  const vfile = path.join(HERE, 'voz', 'voz_edit.wav');
  const voz = fs.existsSync(vfile) ? wavRead(vfile).x : new Float32Array(N);
  const env = new Float32Array(N); let z = 0;
  for (let i = 0; i < N; i++) { const a = Math.abs(voz[i] || 0); z = a > z ? z + (a - z) * 0.002 : z * 0.99996; env[i] = z; }
  const mix = [new Float32Array(N), new Float32Array(N)];
  const fadeIn = 0.25 * SR, fadeOut = 0.6 * SR;
  for (let i = 0; i < N; i++) {
    const duck = 1 - Math.min(0.55, env[i] * 4.5);
    const edge = Math.min(1, i / fadeIn, (N - i) / fadeOut);
    const v = (voz[i] || 0) * 1.0;
    mix[0][i] = (L[i] * 2.7 * duck + fL[i] + v) * edge;
    mix[1][i] = (R[i] * 2.7 * duck + fR[i] + v) * edge;
  }
  const musMono = new Float32Array(N); for (let i = 0; i < N; i++) musMono[i] = L[i] + R[i];
  return { mix, grid, musMono };
}

export function writeWav(file, [L, R]) {
  const n = L.length, b = Buffer.alloc(44 + n * 4);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVE', 8); b.write('fmt ', 12);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(SR, 24);
  b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) {
    b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i])) * 32767), 44 + i * 4);
    b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i])) * 32767), 46 + i * 4);
  }
  fs.writeFileSync(file, b);
}
