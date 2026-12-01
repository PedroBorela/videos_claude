// Mede a grade de batidas from the rendered score (low-band onset envelope → tempo/phase search → least-squares fit).
import { SR } from './score.mjs';

export function measureBeats(x, { count = 72, minBpm = 60, maxBpm = 90, fc = 150 } = {}) {
  // low-pass (kick band), RMS envelope
  let low = 0, band = 0; const f = 2 * Math.sin((Math.PI * fc) / SR);
  const lp = new Float32Array(x.length);
  for (let i = 0; i < x.length; i++) { low += f * band; const high = x[i] - low - 0.8 * band; band += f * high; lp[i] = low; }
  const HOP = 128, WIN = 256, frames = Math.floor((x.length - WIN) / HOP);
  const env = new Float32Array(frames);
  for (let n = 0; n < frames; n++) { let s = 0; for (let k = 0; k < WIN; k++) { const v = lp[n * HOP + k]; s += v * v; } env[n] = Math.sqrt(s / WIN); }
  const onset = new Float32Array(frames);
  for (let n = 2; n < frames; n++) onset[n] = Math.max(0, env[n] - env[n - 2]);
  const tOf = (n) => (n * HOP + WIN / 2) / SR;
  const at = (t) => { const n = Math.round((t * SR - WIN / 2) / HOP); let m = 0; for (let d = -2; d <= 2; d++) if (n + d >= 0 && n + d < frames) m = Math.max(m, onset[n + d]); return m; };

  // tempo + phase search
  let best = { score: -1 };
  for (let bpm = minBpm; bpm <= maxBpm; bpm += 0.05) {
    const p = 60 / bpm;
    for (let ph = 0; ph < p; ph += HOP / SR) {
      let s = 0; for (let k = 0; ph + k * p < x.length / SR; k++) s += at(ph + k * p);
      if (s > best.score) best = { score: s, bpm, p, ph };
    }
  }
  // refine: snap each grid beat to the local onset peak, then least-squares fit
  const thr = Math.max(...onset) * 0.25, pts = [];
  for (let k = 0; best.ph + k * best.p < x.length / SR; k++) {
    const t = best.ph + k * best.p, n0 = Math.round((t * SR - WIN / 2) / HOP);
    let bn = -1, bv = thr;
    for (let d = -12; d <= 12; d++) { const n = n0 + d; if (n > 0 && n < frames && onset[n] > bv) { bv = onset[n]; bn = n; } }
    if (bn >= 0) pts.push([k, tOf(bn)]);
  }
  const m = pts.length, sx = pts.reduce((a, [k]) => a + k, 0), sy = pts.reduce((a, [, t]) => a + t, 0);
  const sxx = pts.reduce((a, [k]) => a + k * k, 0), sxy = pts.reduce((a, [k, t]) => a + k * t, 0);
  const period = (m * sxy - sx * sy) / (m * sxx - sx * sx);
  let offset = (sy - period * sx) / m;
  // beat 0 is the downbeat nearest t=0 (the opening beat has no kick, so the search may lock onto beat 1)
  const shift = Math.round(offset / period);
  offset -= shift * period;
  pts.forEach((p) => (p[0] += shift));
  const resid = pts.map(([k, t]) => t - (offset + k * period));
  const rms = Math.sqrt(resid.reduce((a, r) => a + r * r, 0) / m);
  return {
    bpm: +(60 / period).toFixed(3), period: +period.toFixed(6), offset: +offset.toFixed(5),
    beats: Array.from({ length: count }, (_, i) => +(offset + i * period).toFixed(5)),
    matched: m, residualRmsMs: +(rms * 1000).toFixed(2),
  };
}
