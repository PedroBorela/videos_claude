// Trilha dos modelos, sintetizada em código: bumbo em toda batida, chimbal no contratempo, baixo que anda
// e uma pancada em cada corte de cena. Como os cortes já caem em batidas inteiras (tempos.js), a pancada
// e o bumbo coincidem por construção. Sem Math.random: o ruído tem semente (mulberry32).
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const SR = 48000;
function mulberry32(a) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// { bpm, dur, cortes: [s] } → Float32Array mono
export function sintetizar({ bpm = 120, dur = 15, cortes = [], semente = 7 } = {}) {
  const n = Math.ceil((dur + 0.5) * SR), out = new Float32Array(n), batida = 60 / bpm, rnd = mulberry32(semente);
  const soma = (t0, len, fn) => { const a = Math.round(t0 * SR), z = Math.min(n, a + Math.round(len * SR)); for (let i = Math.max(0, a); i < z; i++) out[i] += fn((i - a) / SR); };
  const ruido = new Float32Array(SR); for (let i = 0; i < SR; i++) ruido[i] = rnd() * 2 - 1;
  const notas = [55, 55, 65.41, 49];   // lá, lá, dó, sol: uma frase de quatro compassos
  const nb = Math.ceil(dur / batida);
  for (let b = 0; b < nb; b++) {
    const t = b * batida;
    // bumbo: seno que cai de 120 para 45 Hz
    soma(t, 0.32, (x) => Math.sin(2 * Math.PI * (45 * x + (75 / 22) * (1 - Math.exp(-22 * x)))) * Math.exp(-9 * x) * 0.9);
    // chimbal no contratempo: ruído passado por um passa-altas simples (diferença)
    soma(t + batida / 2, 0.06, (x) => { const i = Math.floor(x * SR); return (ruido[(i * 7 + b * 131) % SR] - ruido[(i * 7 + b * 131 + 1) % SR]) * Math.exp(-70 * x) * 0.16; });
    // baixo: uma nota por batida, com um pouco de segundo harmônico
    const f = notas[Math.floor(b / 4) % notas.length];
    soma(t, batida * 0.92, (x) => (Math.sin(2 * Math.PI * f * x) + 0.35 * Math.sin(4 * Math.PI * f * x)) * Math.min(1, x * 60) * Math.exp(-3.2 * x) * 0.34);
    // palma no 2 e no 4
    if (b % 2 === 1) soma(t, 0.14, (x) => ruido[Math.floor(x * SR * 0.9 + b * 977) % SR] * Math.exp(-34 * x) * 0.2);
  }
  for (const c of cortes) {
    // pancada do corte: sub que despenca + estalo de ruído; e um sopro que sobe até ele
    soma(c, 0.6, (x) => Math.sin(2 * Math.PI * (38 * x + (110 / 14) * (1 - Math.exp(-14 * x)))) * Math.exp(-5 * x) * 0.85 + ruido[Math.floor(x * SR) % SR] * Math.exp(-45 * x) * 0.3);
    soma(c - batida, batida, (x) => { const k = x / batida; return ruido[Math.floor(x * SR * (0.3 + k)) % SR] * k * k * 0.16; });
  }
  // fim sem estalo
  const cauda = Math.round(0.25 * SR), fim = Math.min(n, Math.round(dur * SR));
  for (let i = 0; i < n; i++) { if (i >= fim) out[i] = 0; else if (i > fim - cauda) out[i] *= (fim - i) / cauda; out[i] = Math.tanh(out[i] * 1.1); }
  return out.subarray(0, fim);
}

export function escreverWav(arquivo, mono) {
  const b = Buffer.alloc(44 + mono.length * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + mono.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(mono.length * 2, 40);
  for (let i = 0; i < mono.length; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, mono[i])) * 32767), 44 + i * 2);
  fs.mkdirSync(path.dirname(arquivo), { recursive: true });
  fs.writeFileSync(arquivo, b);
}

// escreve <pasta>/audio/mix.wav a -14 LUFS (duas passadas) e <pasta>/beats.json com a grade
export function gerar(pasta, { bpm, dur, cortes }, ffmpeg = 'ffmpeg') {
  const cru = path.join(pasta, 'audio', '_cru.wav'), mix = path.join(pasta, 'audio', 'mix.wav');
  escreverWav(cru, sintetizar({ bpm, dur, cortes }));
  const batida = 60 / bpm;
  fs.writeFileSync(path.join(pasta, 'beats.json'), JSON.stringify({ bpm, offset: 0, period: batida, beats: Array.from({ length: Math.ceil(dur / batida) }, (_, i) => Math.round(i * batida * 1000) / 1000), cortes }, null, 2) + '\n');
  let lufs = null;
  const p1 = spawnSync(ffmpeg, ['-hide_banner', '-i', cru, '-af', 'loudnorm=I=-14:TP=-1:LRA=11:print_format=json', '-f', 'null', '-'], { encoding: 'utf8' });
  try {
    const m = JSON.parse(p1.stderr.slice(p1.stderr.lastIndexOf('{'), p1.stderr.lastIndexOf('}') + 1));
    const af = `loudnorm=I=-14:TP=-1:LRA=11:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`;
    const p2 = spawnSync(ffmpeg, ['-hide_banner', '-y', '-i', cru, '-af', af, '-ar', String(SR), '-ac', '2', '-c:a', 'pcm_s16le', mix], { encoding: 'utf8' });
    if (p2.status !== 0) throw new Error('ffmpeg');
    const v = spawnSync(ffmpeg, ['-hide_banner', '-i', mix, '-af', 'ebur128', '-f', 'null', '-'], { encoding: 'utf8' }).stderr || '';
    lufs = +(/I:\s+(-?[\d.]+) LUFS/g.exec(v.slice(v.lastIndexOf('Integrated loudness')))?.[1] ?? NaN);
    fs.rmSync(cru, { force: true });
  } catch {
    // sem ffmpeg: fica a trilha crua, para o filme não ficar mudo
    fs.renameSync(cru, mix);
  }
  return { arquivo: mix, lufs, bpm, dur };
}
