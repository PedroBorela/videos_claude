export function mix([mL, mR], voice, { musicGain = 0.78, duckDb = -7 } = {}) {
  const env = new Float32Array(N);
  let e = 0; const att = Math.exp(-1 / (0.03 * SR)), rel = Math.exp(-1 / (0.45 * SR));
  for (let i = 0; i < N; i++) { const x = Math.abs(voice[i] || 0); e = x > e ? att * e + (1 - att) * x : rel * e + (1 - rel) * x; env[i] = e; }
  const thr = 0.02, duck = Math.pow(10, duckDb / 20);
  const L = new Float32Array(N), R = new Float32Array(N);
  let g = 1;
  for (let i = 0; i < N; i++) {
    const target = env[i] > thr ? duck : 1;
    g += (target - g) * (target < g ? 0.0012 : 0.00006);
    const v = voice[i] || 0;
    L[i] = v + mL[i] * musicGain * g; R[i] = v + mR[i] * musicGain * g;
  }
  return [L, R];
}

function reverb(x) {
  const chan = (spread) => {
    const combs = [1557, 1617, 1491, 1422, 1277, 1356, 1188, 1116].map((d) => ({ buf: new Float32Array(Math.round((d + spread) * 1.6)), i: 0, lp: 0 }));
    const aps = [556, 441, 341, 225].map((d) => ({ buf: new Float32Array(Math.round((d + spread) * 1.088)), i: 0 }));
    const y = new Float32Array(x.length);
    for (let n = 0; n < x.length; n++) {
      let s = 0;
      for (const c of combs) { const o = c.buf[c.i]; c.lp = o * 0.6 + c.lp * 0.4; c.buf[c.i] = x[n] * 0.5 + c.lp * 0.86; c.i = (c.i + 1) % c.buf.length; s += o; }
      for (const a of aps) { const o = a.buf[a.i]; const v = -s + o; a.buf[a.i] = s + o * 0.5; a.i = (a.i + 1) % a.buf.length; s = v; }
      y[n] = s * 0.14;
    }
    return y;
  };
  return [chan(0), chan(31)];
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
// raw mono f32le (ffmpeg -f f32le) padded/cut to the film length
export function readRawMono(path) {
  const b = fs.readFileSync(path), n = b.length / 4, out = new Float32Array(N);
  for (let i = 0; i < Math.min(n, N); i++) out[i] = b.readFloatLE(i * 4);
  return out;
}
