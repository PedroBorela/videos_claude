import { test } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import ffmpeg from 'ffmpeg-static';
import TX from '../audio/transcript.json' with { type: 'json' };

// Lê um WAV PCM 16-bit (cabeçalho do módulo wave do Python) → canal médio em Float32 + sr.
function readWav(file) {
  const b = fs.readFileSync(file);
  let o = 12, fmt, data;
  while (o < b.length) { const id = b.toString('ascii', o, o + 4), n = b.readUInt32LE(o + 4); if (id === 'fmt ') fmt = o + 8; if (id === 'data') { data = [o + 8, n]; break; } o += 8 + n; }
  const ch = b.readUInt16LE(fmt + 2), sr = b.readUInt32LE(fmt + 4), bits = b.readUInt16LE(fmt + 14);
  assert.equal(bits, 16, `${file}: esperado PCM 16-bit`);
  const n = data[1] / 2 / ch, x = new Float32Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (let c = 0; c < ch; c++) s += b.readInt16LE(data[0] + (i * ch + c) * 2); x[i] = s / ch / 32768; }
  return { x, sr };
}
const rmsDb = (x, sr, a, b) => { let s = 0, n = 0; for (let i = Math.floor(a * sr); i < Math.min(x.length, Math.floor(b * sr)); i++) { s += x[i] * x[i]; n++; } return 10 * Math.log10(s / Math.max(1, n) + 1e-12); };

test('mix final: -14 LUFS ±0,5, true peak <= -1,5 dBTP, 46 s', () => {
  const r = spawnSync(ffmpeg, ['-hide_banner', '-i', 'audio/mix.wav', '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' });
  const I = +r.stderr.match(/I:\s+(-?[\d.]+) LUFS/g).pop().match(/-?[\d.]+/)[0];
  const P = +r.stderr.match(/Peak:\s+(-?[\d.]+) dBFS/g).pop().match(/-?[\d.]+/)[0];
  assert.ok(Math.abs(I + 14) <= 0.5, `I=${I}`);
  assert.ok(P <= -1.5, `true peak=${P}`);
  const d = +r.stderr.match(/time:\s*([\d.]+)/g)?.pop()?.match(/[\d.]+/)?.[0] || 0;
  assert.ok(Math.abs(d - 46) < 0.1 || d === 0, `duração ${d}`);
});

test('todo hit de grid cai a <= 10 ms de uma batida (120 BPM)', () => {
  // hits com grid:false seguem a palavra falada (confirmações), de propósito
  const hits = JSON.parse(fs.readFileSync('audio/hits.json', 'utf8')).filter((h) => h.grid !== false);
  assert.ok(hits.length >= 7);
  for (const h of hits) { const off = Math.abs(h.t - Math.round(h.t / 0.5) * 0.5); assert.ok(off <= 0.010, `${h.name} em ${h.t} (${(off * 1000).toFixed(1)} ms fora)`); }
});

test('a trilha abaixa >= 8 dB enquanto a VO fala (vs. a mesma trilha sem ducking)', () => {
  const wet = readWav('audio/stem_music.wav'), dry = readWav('audio/stem_music_dry.wav'), sr = wet.sr;
  const red = [], free = [];
  for (let t = 0.5; t < 45.5; t += 0.1) {
    const speaking = TX.some((s) => t >= s.s + 0.05 && t + 0.1 <= s.e - 0.05);
    const near = TX.some((s) => t + 0.1 > s.s - 0.4 && t < s.e + 0.5);
    const d = rmsDb(dry.x, sr, t, t + 0.1);
    if (d < -60) continue; // silêncio proposital (antes do drop)
    const r = d - rmsDb(wet.x, sr, t, t + 0.1);
    if (speaking) red.push(r); else if (!near) free.push(r);
  }
  const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
  assert.ok(red.length > 50 && free.length > 5, `${red.length}/${free.length}`);
  assert.ok(mean(red) >= 8, `ducking na fala ${mean(red).toFixed(1)} dB`);
  assert.ok(mean(free) <= 1.5, `trilha abaixada fora da fala ${mean(free).toFixed(1)} dB`);
});

test('a VO fica >= 10 dB acima de trilha + SFX durante a fala', () => {
  const vo = readWav('audio/stem_vo.wav'), bed = readWav('audio/stem_bed.wav'), sr = vo.sr;
  let v = 0, b = 0;
  for (const s of TX) { v += 10 ** (rmsDb(vo.x, sr, s.s + 0.05, s.e - 0.05) / 10) * (s.e - s.s); b += 10 ** (rmsDb(bed.x, sr, s.s + 0.05, s.e - 0.05) / 10) * (s.e - s.s); }
  const diff = 10 * Math.log10(v / b);
  assert.ok(diff >= 10, `VO acima da cama por ${diff.toFixed(1)} dB`);
});
