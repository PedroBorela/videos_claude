// Trilha e efeitos sonoros do filme do CAF, sintetizados em código. Determinístico (ruído com semente).
// 128 BPM, Dó maior, ciclo C–G–Am–F. Guizos + glockenspiel dão o clima de Natal.
// Seções (de src/timeline.js): groove até a gratidão · gratidão mais leve (sem parar) · refrão final no Natal ·
// acorde final na deixa "final". Virada de caixa no último tempo de cada cena e prato na entrada da seguinte.
// Os efeitos caem nas deixas de src/timeline.js; a voz entra com ducking da música.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
export const SR = 48000;
export const TL = new Function(fs.readFileSync(path.join(ROOT, 'src/timeline.js'), 'utf8') + ';return TL;')();
// os mesmos ajustes de tempo que o Estúdio dá ao filme (controles t_<deixa>), para o som acompanhar a imagem
try {
  const ctl = JSON.parse(fs.readFileSync(path.join(ROOT, 'estudio.json'), 'utf8')).controles || {};
  for (const cue of TL.cues) { const v = ctl[`t_${cue[1]}`]?.valor; if (Number.isFinite(+v)) cue[0] = +v; }
} catch { /* sem estudio.json: tempos padrão */ }
const DUR = TL.dur, BEAT = 60 / TL.bpm, BAR = 4 * BEAT, TAU = Math.PI * 2;
const N = Math.ceil(SR * DUR);
export const FFMPEG = process.env.FFMPEG || 'ffmpeg';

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
const CICLO = ['C', 'G', 'Am', 'F'];
const ACORDE = { C: [60, 64, 67], G: [59, 62, 67], Am: [57, 60, 64], F: [57, 60, 65] };
const BAIXO = { C: 36, G: 43, Am: 45, F: 41 };
// glockenspiel: 8 colcheias por compasso (null = pausa)
const MELODIA = {
  C: [76, 79, 84, 79, 76, null, 79, null], G: [74, 79, 83, 79, 74, null, 71, null],
  Am: [72, 76, 81, 76, 72, null, 76, null], F: [77, 81, 84, 81, 79, null, null, null],
};
const MELODIA_B = { // refrão final: mais alta e cantada
  C: [84, null, 83, 84, 88, null, 84, null], G: [86, null, 83, 79, 83, null, null, null],
  Am: [84, null, 81, 84, 88, null, 86, 84], F: [81, null, 84, 86, 84, null, 79, null],
};
const CENA = Object.fromEntries(TL.cenas.map((c) => [c.id, c]));
const T_FINAL = TL.cues.find((c) => c[1] === 'final')[0];
const secao = (t) => (t < CENA.gratidao.a - 1e-6 ? 'groove' : t < CENA.natal.a - 1e-6 ? 'respiro' : t < T_FINAL - 1e-6 ? 'final' : 'fim');

export function synth() {
  const bus = () => [new Float32Array(N), new Float32Array(N)];
  const music = bus(), sfx = bus(), drums = bus();
  const send = new Float32Array(N);
  let seed = 1;
  function add(b, t0, len, fn, { g = 1, pan = 0, rev = 0 } = {}) {
    const rng = mulberry32(seed++ * 7919);
    const i0 = Math.round(t0 * SR), n = Math.round(len * SR);
    const gl = g * Math.cos(((pan + 1) * Math.PI) / 4), gr = g * Math.sin(((pan + 1) * Math.PI) / 4);
    const rel = 0.008 * SR;
    for (let k = 0; k < n; k++) {
      const i = i0 + k;
      if (i >= N) break;
      const v = fn(k / SR, k, rng() * 2 - 1) * Math.min(1, (n - k) / rel);
      if (i < 0) continue;
      b[0][i] += v * gl; b[1][i] += v * gr; send[i] += v * g * rev;
    }
  }

  // ---------- instrumentos ----------
  const kick = (t0, g = 1) => { let ph = 0; add(drums, t0, 0.5, (tt, k, n) => { ph += (TAU * (48 + 140 * Math.exp(-tt * 32))) / SR; return Math.sin(ph) * Math.exp(-tt * 8) * Math.min(1, k / 24) + n * Math.exp(-tt * 300) * 0.2; }, { g }); };
  const clap = (t0, g = 1) => { const f = svf(); add(drums, t0, 0.3, (tt, k, n) => { const e = [0, 0.011, 0.022].reduce((s, d) => s + (tt >= d ? Math.exp(-(tt - d) * (d < 0.02 ? 140 : 18)) : 0), 0); return f(n, 1600, 0.9)[1] * e * 1.6; }, { g, rev: 0.25 }); };
  const guizo = (t0, g = 1, pan = 0) => {
    const r = mulberry32(Math.round(t0 * 1000) + 77); const parc = Array.from({ length: 7 }, () => 4200 + r() * 6500);
    let prev = 0;
    add(drums, t0, 0.18, (tt, k, n) => { const hp = n - prev; prev = n; let s = 0; for (const p of parc) s += Math.sin(TAU * p * tt + p); return (s / 7) * Math.exp(-tt * 28) * 0.7 + hp * Math.exp(-tt * 45) * 0.35; }, { g, pan, rev: 0.15 });
  };
  const baixo = (t0, m, len, g = 1) => { const f = hz(m); add(music, t0, len, (tt) => { const e = Math.exp(-tt * 7) * Math.min(1, tt * 400); return (Math.sin(TAU * f * tt) + 0.5 * Math.sin(TAU * 2 * f * tt) + 0.22 * Math.sin(TAU * 3 * f * tt)) * e; }, { g }); };
  const ep = (t0, m, len, g = 1, pan = 0) => { const f = hz(m); add(music, t0, len, (tt) => { const e = Math.exp(-tt * 5) * Math.min(1, tt * 300); return (Math.sin(TAU * f * tt) + 0.35 * Math.sin(TAU * 2 * f * tt) * Math.exp(-tt * 6) + 0.12 * Math.sin(TAU * 3 * f * tt) * Math.exp(-tt * 10)) * e; }, { g, pan, rev: 0.2 }); };
  const pad = (t0, m, len, g = 1) => { const f = hz(m); add(music, t0, len, (tt) => { const a = Math.min(1, tt / 0.5) * Math.min(1, (len - tt) / 0.6); return (Math.sin(TAU * f * tt) + Math.sin(TAU * f * 1.004 * tt + 1) + 0.3 * Math.sin(TAU * 2 * f * tt)) * 0.33 * a; }, { g, rev: 0.5 }); };
  const chimbal = (t0, g = 1) => { let prev = 0; add(drums, t0, 0.12, (tt, k, n) => { const hp = n - prev; prev = n; return hp * Math.exp(-tt * 30); }, { g, pan: 0.25 }); };
  const prato = (t0, g = 1) => { let p1 = 0, p2 = 0; add(drums, t0, 1.8, (tt, k, n) => { const hp = n - 2 * p1 + p2; p2 = p1; p1 = n; return hp * Math.exp(-tt * 2.6) * 0.5; }, { g, rev: 0.3 }); };
  const sino = (t0, m, g = 1, pan = 0, dec = 2.2) => { const f = hz(m); add(music, t0, 1.6, (tt) => (Math.sin(TAU * f * tt) + 0.4 * Math.sin(TAU * f * 2.756 * tt) * Math.exp(-tt * 6) + 0.18 * Math.sin(TAU * f * 5.404 * tt) * Math.exp(-tt * 12)) * Math.exp(-tt * dec) * Math.min(1, tt * 2000), { g, pan, rev: 0.35 }); };

  // ---------- música ----------
  const nBars = Math.ceil(DUR / BAR);
  for (let b = 0; b < nBars; b++) {
    const t0 = b * BAR, s = secao(t0), ch = CICLO[b % 4];
    if (s === 'fim') break;
    const notas = ACORDE[ch];
    if (s === 'groove' || s === 'final') {
      for (let q = 0; q < 4; q++) kick(t0 + q * BEAT, s === 'final' ? 1.05 : 0.95);
      clap(t0 + BEAT, 0.62); clap(t0 + 3 * BEAT, 0.62);
      if (b % 2 === 1) clap(t0 + 3.75 * BEAT, 0.3);
      for (let e = 0; e < 16; e++) guizo(t0 + e * BEAT / 4, (e % 4 === 2 ? 0.55 : e % 2 ? 0.2 : 0.32), e % 2 ? 0.4 : -0.4);
      for (let q = 0; q < 4; q++) chimbal(t0 + q * BEAT + BEAT / 2, 0.32);
      for (let q = 0; q < 4; q++) { baixo(t0 + q * BEAT, BAIXO[ch] - 12, 0.24, 0.5); baixo(t0 + q * BEAT + BEAT / 2, BAIXO[ch], 0.16, 0.32); }
      for (let q = 0; q < 4; q++) notas.forEach((m, j) => ep(t0 + q * BEAT + BEAT / 2, m, 0.3, 0.11, (j - 1) * 0.4));
      const mel = s === 'final' ? MELODIA_B[ch] : MELODIA[ch];
      mel.forEach((m, e) => m && sino(t0 + e * BEAT / 2, m, s === 'final' ? 0.2 : 0.14, 0.2));
      if (s === 'final') mel.forEach((m, e) => m && sino(t0 + e * BEAT / 2, m - 12, 0.08, -0.25));
    } else if (s === 'respiro') { // gratidão: mais leve, mas sem parar
      notas.forEach((m) => pad(t0, m, BAR + 0.4, 0.16));
      kick(t0, 0.8); kick(t0 + 2 * BEAT, 0.7); clap(t0 + BEAT, 0.35); clap(t0 + 3 * BEAT, 0.35);
      for (let e = 0; e < 8; e++) guizo(t0 + e * BEAT / 2, e % 2 ? 0.35 : 0.18, e % 2 ? 0.4 : -0.4);
      for (let q = 0; q < 4; q++) baixo(t0 + q * BEAT, BAIXO[ch] - 12, 0.3, 0.4);
      MELODIA[ch].forEach((m, e) => m && sino(t0 + e * BEAT / 2, m, 0.11, 0.3, 1.8));
    }
  }
  for (const cn of TL.cenas.slice(1)) {
    if (cn.a > T_FINAL) continue;
    for (let e = 0; e < 4; e++) clap(cn.a - BEAT + e * BEAT / 4, 0.25 + e * 0.1);
    prato(cn.a, 0.5);
  }
  // acorde final: ressoa até o fim
  const tf = T_FINAL, rest = DUR - tf;
  ACORDE.C.concat([72, 76, 79]).forEach((m) => pad(tf, m, rest, 0.16));
  [84, 88, 91, 96].forEach((m, i) => sino(tf + i * 0.06, m, 0.16, (i - 1.5) * 0.3, 1.2));
  baixo(tf, 36, rest - 0.1, 0.6); prato(tf, 0.7);

  // ---------- efeitos ----------
  const SOM = {
    slam: (t, g = 1) => { let ph = 0; add(sfx, t, 0.4, (tt, k, n) => { ph += (TAU * (95 * Math.exp(-tt * 9) + 45)) / SR; return Math.sin(ph) * Math.exp(-tt * 13) * 0.9 + n * Math.exp(-tt * 55) * 0.45; }, { g, rev: 0.12 }); },
    pop: (t, g = 1) => add(sfx, t, 0.12, (tt) => Math.sin(TAU * (420 * tt + 3500 * tt * tt)) * Math.exp(-tt * 34) * Math.min(1, tt * 3000), { g: g * 0.55, rev: 0.1 }),
    slap: (t, g = 1) => { const f = svf(); add(sfx, t, 0.2, (tt, k, n) => f(n, 2200, 0.8)[1] * Math.exp(-tt * 40) * 2.2 + Math.sin(TAU * 110 * tt) * Math.exp(-tt * 25) * 0.5, { g }); },
    marker: (t, g = 1) => { const f = svf(); add(sfx, t, 0.55, (tt, k, n) => { const am = 0.55 + 0.45 * Math.sin(TAU * 38 * tt); const env = Math.min(1, tt * 30) * (tt < 0.22 || tt > 0.3 ? 1 : 0.1); return f(n, 3200 + 800 * Math.sin(TAU * 3 * tt), 0.3)[1] * am * env * 0.9; }, { g }); },
    whoosh: (t, g = 1) => { const f = svf(); add(sfx, t - 0.22, 0.55, (tt, k, n) => { const u = tt / 0.55; return f(n, 250 + 3200 * u * u, 0.5)[1] * Math.sin(Math.PI * u) ** 2 * 1.3; }, { g: g * 0.8, rev: 0.2 }); },
    drop: (t, g = 1) => { add(sfx, t - 0.3, 0.3, (tt) => Math.sin(TAU * (1300 * tt - 1400 * tt * tt)) * 0.18 * Math.min(1, tt * 50), { g }); SOM.slam(t, 0.7 * g); },
    sparkle: (t, g = 1) => [91, 96, 98, 100, 103, 108].forEach((m, i) => sino(t + i * 0.045, m, 0.07 * g, (i / 5 - 0.5) * 0.8, 3)),
    ticks: (t, g = 1, dur = 1, n = 17) => { for (let i = 0; i < n; i++) add(sfx, t + (i * dur) / n, 0.03, (tt, k, x) => x * Math.exp(-tt * 300) + Math.sin(TAU * 2400 * tt) * Math.exp(-tt * 200) * 0.6, { g: 0.22 * g }); },
    ding: (t, g = 1) => { sino(t, 84, 0.16 * g, 0.2, 3); sino(t + 0.07, 88, 0.12 * g, -0.2, 3); },
    brush: (t, g = 1) => { const f = svf(); add(sfx, t, 0.45, (tt, k, n) => f(n, 900 + 2500 * tt, 0.6)[1] * Math.sin((Math.PI * tt) / 0.45) * 0.9, { g }); },
    flip: (t, g = 1) => { const f = svf(); [0, 0.05].forEach((d) => add(sfx, t + d, 0.09, (tt, k, n) => f(n, 2600, 0.7)[1] * Math.exp(-tt * 45) * 1.6, { g: g * 0.8 })); },
    stamp: (t, g = 1) => { SOM.slam(t, g); const f = svf(); add(sfx, t, 0.15, (tt, k, n) => f(n, 1200, 0.9)[0] * Math.exp(-tt * 35) * 1.5, { g }); },
    swell: (t, g = 1) => { const f = svf(); add(sfx, t - 0.6, 0.9, (tt, k, n) => { const u = tt / 0.9; return f(n, 400 + 1800 * u, 0.6)[1] * u * u * (u < 0.85 ? 1 : (1 - u) / 0.15) * 0.8; }, { g, rev: 0.4 }); },
    hit: (t, g = 1) => { kick(t, 1.2); let prev = 0; add(sfx, t, 2, (tt, k, n) => { const hp = n - prev; prev = n; return hp * Math.exp(-tt * 2.2) * 0.5; }, { g, rev: 0.3 }); },
    tick: (t, g = 1) => add(sfx, t, 0.05, (tt, k, n) => (n * 0.5 + Math.sin(TAU * 1800 * tt)) * Math.exp(-tt * 120), { g: 0.3 * g }),
  };
  for (const [t, id, som] of TL.cues) {
    if (som === 'ticks') SOM.ticks(t, 1, 1, id === 'roll2' ? 14 : 17);
    else SOM[som](t);
  }
  // virada para o refrão final
  const fr = svf(); add(sfx, CENA.natal.a - 1.2, 1.2, (tt, k, n) => { const u = tt / 1.2; return fr(n, 300 + 5000 * u * u, 0.4)[1] * u * u * 0.9; }, { g: 0.6, rev: 0.3 });

  // ---------- reverb (Schroeder) no send ----------
  const wet = new Float32Array(N);
  const combs = [1557, 1617, 1491, 1422].map((d) => ({ d: Math.round(d * SR / 44100), buf: null, i: 0, fb: 0.78 }));
  combs.forEach((c) => (c.buf = new Float32Array(c.d)));
  const aps = [225, 556].map((d) => ({ d: Math.round(d * SR / 44100), buf: null, i: 0 }));
  aps.forEach((a) => (a.buf = new Float32Array(a.d)));
  for (let i = 0; i < N; i++) {
    let s = 0;
    for (const c of combs) { const y = c.buf[c.i]; c.buf[c.i] = send[i] + y * c.fb; c.i = (c.i + 1) % c.d; s += y; }
    for (const a of aps) { const y = a.buf[a.i]; const v = -s + y; a.buf[a.i] = s + y * 0.5; a.i = (a.i + 1) % a.d; s = v; }
    wet[i] = s * 0.12;
  }
  for (let i = 0; i < N; i++) { music[0][i] += drums[0][i] + wet[i]; music[1][i] += drums[1][i] + wet[i] * 0.95; }
  return { music, sfx };
}

// decodifica um mp3 da voz para mono float a 48 kHz
function lerVoz(f) {
  const r = spawnSync(FFMPEG, ['-v', 'error', '-i', f, '-af', `atempo=${TL.velVoz || 1}`, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1 << 28 });
  return new Float32Array(r.stdout.buffer, r.stdout.byteOffset, r.stdout.length / 4);
}

export function mix() {
  const { music, sfx } = synth();
  const voz = new Float32Array(N);
  for (const [id, t0] of Object.entries(TL.voz)) {
    const x = lerVoz(path.join(ROOT, 'assets/voz', `${id}.mp3`));
    const i0 = Math.round(t0 * SR);
    for (let k = 0; k < x.length && i0 + k < N; k++) voz[i0 + k] += x[k];
  }
  // ducking: envelope da voz (ataque 15 ms, soltura 350 ms) baixa a música até ~-8 dB
  const at = Math.exp(-1 / (0.015 * SR)), rl = Math.exp(-1 / (0.35 * SR));
  let env = 0;
  const L = new Float32Array(N), R = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const a = Math.abs(voz[i]); env = a > env ? at * env + (1 - at) * a : rl * env + (1 - rl) * a;
    const duck = 1 - 0.6 * Math.min(1, env / 0.06);
    const fade = i > N - 0.4 * SR ? (N - i) / (0.4 * SR) : 1;
    L[i] = (music[0][i] * 0.55 * duck + sfx[0][i] * 0.6 + voz[i] * 1.0) * fade;
    R[i] = (music[1][i] * 0.55 * duck + sfx[1][i] * 0.6 + voz[i] * 1.0) * fade;
  }
  return { L, R, musicMono: music[0].map((v, i) => (v + music[1][i]) / 2) };
}

export function writeWav(file, chans) {
  const n = chans[0].length, nc = chans.length, buf = Buffer.alloc(44 + n * nc * 4);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * nc * 4, 4); buf.write('WAVE', 8); buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(3, 20); buf.writeUInt16LE(nc, 22); buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * nc * 4, 28); buf.writeUInt16LE(nc * 4, 32); buf.writeUInt16LE(32, 34); buf.write('data', 36); buf.writeUInt32LE(n * nc * 4, 40);
  let o = 44;
  for (let i = 0; i < n; i++) for (let c = 0; c < nc; c++) { buf.writeFloatLE(chans[c][i], o); o += 4; }
  fs.writeFileSync(file, buf);
}
