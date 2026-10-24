// audio.mjs: soundtrack → audio/mix.wav.  node audio.mjs
// 1) python audio/make_audio.py (score, foley, voice, mix)  2) measure the beat grid of the score → beats.json and check
// it against the designed 100 BPM grid  3) two-pass loudnorm to -14 LUFS, true peak -1 dB.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import ffmpeg from 'ffmpeg-static';
import { measureBeats } from './beats.mjs';
const ROOT = path.dirname(fileURLToPath(import.meta.url)), A = p => path.join(ROOT, 'audio', p);
const ff = a => spawnSync(ffmpeg, ['-hide_banner', ...a], { encoding: 'utf8', maxBuffer: 1 << 28 });
console.time('synth');
const py = spawnSync('python', ['-I', A('make_audio.py')], { encoding: 'utf8', env: { ...process.env, PYTHONUTF8: '1' } });
if (py.status !== 0) { console.error(py.stdout, py.stderr); process.exit(1); }
process.stdout.write(py.stdout); console.timeEnd('synth');
function readWav(p) { const b = fs.readFileSync(p); let o = 12, data; while (o < b.length) { const id = b.toString('ascii', o, o + 4), sz = b.readUInt32LE(o + 4); if (id === 'data') { data = [o + 8, sz]; break; } o += 8 + sz; } const n = data[1] / 2, x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = b.readInt16LE(data[0] + 2 * i) / 32768; return x; }
const DES = JSON.parse(fs.readFileSync(path.join(ROOT, 'events.json'), 'utf8')).BPM;
const m = measureBeats(readWav(A('score.wav')), { count: 40, minBpm: DES - 8, maxBpm: DES + 8 });
const P = 60 / DES, drift = Math.abs(m.offset - Math.round(m.offset / P) * P);
fs.writeFileSync(path.join(ROOT, 'beats.json'), JSON.stringify({ bpm: m.bpm, period: m.period, offset: m.offset, residualRmsMs: m.residualRmsMs }, null, 2));
console.log(`beats: ${m.bpm} BPM (designed ${DES}), grid drift ${(drift * 1000).toFixed(1)} ms, residual ${m.residualRmsMs} ms`);
const p1 = ff(['-i', A('mix_raw.wav'), '-af', 'loudnorm=I=-14:TP=-1:LRA=11:print_format=json', '-f', 'null', '-']);
const j = JSON.parse(p1.stderr.slice(p1.stderr.lastIndexOf('{'), p1.stderr.lastIndexOf('}') + 1));
ff(['-y', '-i', A('mix_raw.wav'), '-af', `loudnorm=I=-14:TP=-1:LRA=11:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true`, '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s24le', A('mix.wav')]);
const v = ff(['-i', A('mix.wav'), '-af', 'ebur128=peak=true', '-f', 'null', '-']).stderr;
console.log(`loudness: ${v.match(/I:\s+(-?[\d.]+) LUFS/g)?.pop()}, true ${v.match(/Peak:\s+(-?[\d.]+) dBFS/g)?.pop()}`);
