import fs from 'node:fs';
import { measureBeats } from '../beats.mjs';
const b = fs.readFileSync(process.argv[2]); let o = 12, fmt, data;
while (o < b.length) { const id = b.toString('ascii', o, o + 4), sz = b.readUInt32LE(o + 4); if (id === 'fmt ') fmt = o + 8; if (id === 'data') { data = [o + 8, sz]; break; } o += 8 + sz; }
const ch = b.readUInt16LE(fmt + 2), bits = b.readUInt16LE(fmt + 14), n = data[1] / (ch * bits / 8), x = new Float32Array(n);
for (let i = 0; i < n; i++) { let s = 0; for (let c = 0; c < ch; c++) { const p = data[0] + (i * ch + c) * (bits / 8); s += bits === 16 ? b.readInt16LE(p) / 32768 : (b.readIntLE(p, 3) / 8388608); } x[i] = s / ch; }
const seg = x.subarray(Math.round(15.6 * 48000), Math.round(31 * 48000));
const m = measureBeats(seg, { count: 40, minBpm: 110, maxBpm: 140 });
m.offset = +(m.offset + 15.6).toFixed(4);
const beat = 60 / 124, drift = Math.abs(m.offset - Math.round(m.offset / beat) * beat);
console.log(JSON.stringify(m), 'drift ms', (drift * 1000).toFixed(1));
fs.writeFileSync('beats.json', JSON.stringify({ bpm: m.bpm, period: m.period, offset: m.offset, matched: m.matched, residualRmsMs: m.residualRmsMs, gridDriftMs: +(drift * 1000).toFixed(1) }, null, 2));
