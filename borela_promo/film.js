// Borela promo — every frame is a pure function of time: window.seek(t) paints frame t.
// No transitions, timers or carried state; seeded noise only. Orbs: thinking-orbs engine (pure geometry of t).
// Ink: p5.brush standalone build, re-seeded per stroke. Easing + letter choreography: anime.js (timeline.seek).
import { createTimeline, eases } from './lib/anime.esm.min.js';
import * as ORB from './lib/engine.es.js';
import { ICONS, PAL } from './icons.mjs';
import { SHOTS, TYPES, DUR, sh } from './cues.mjs';

const W = 1080, H = 1920, TAU = Math.PI * 2;
const C = {
  paper: '#E4E4E6', grey: '#CFCFD4', night: '#0E0E10', ink: '#121214', lil: '#D6D9E9',
  ac: '#22C55E', acL: '#86EFAC', mid: '#AFB0B6', dim: '#62646C', slate: '#3A3A49',
};
const BEATS = window.BEATS || { offset: 0, period: 60 / 128 };
const P = BEATS.period;
const B = (i) => BEATS.offset + sh(i) * P;   // cue beats → time, through the insert map
const B5 = (i) => B(i + 5); // scenes after the montage, written against the original grid

// ---------- math ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, u) => a + (b - a) * u;
const ramp = (t, a, b) => clamp((t - a) / (b - a));
const E = {
  outExpo: eases.outExpo, inExpo: eases.inExpo, outCubic: eases.outCubic, inCubic: eases.inCubic,
  inOutCubic: eases.inOutCubic, inOutSine: eases.inOutSine, outQuart: eases.outQuart, inOutExpo: eases.inOutExpo,
  outBack: eases.outBack(1.8), outElastic: eases.outElastic(1, 0.5),
};
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = (n, k = 0) => mulberry32(Math.imul((n | 0) + 1, 2654435761) ^ Math.imul(k + 7, 40503))();
const n1 = (x, s = 0) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(rnd(i, s), rnd(i + 1, s), u); };

// ---------- canvases ----------
const cv = document.getElementById('c');
cv.width = W; cv.height = H;
const ctx = cv.getContext('2d', { alpha: false });
const mk = (w, h) => { const k = document.createElement('canvas'); k.width = w; k.height = h; return k; };
const inkCv = mk(W, H);
// own the context: p5.brush clears to (255,255,255,0), which only reads as transparent when alpha is not premultiplied
inkCv.getContext('webgl2', { premultipliedAlpha: false, preserveDrawingBuffer: true });
brush.load(inkCv);
brush.scaleBrushes(5);

// ink pass: everything drawn in fn lands on the transparent ink canvas, then composites under the current transform
function ink(fn, alpha = 1) {
  brush.clear();
  brush.push(); brush.translate(-W / 2, -H / 2);
  fn();
  brush.pop();
  brush.render();
  ctx.save(); ctx.globalAlpha = alpha; ctx.drawImage(inkCv, 0, 0); ctx.restore();
}
// Catmull-Rom densify
function dense(pts, per = 8) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < per; k++) {
      const s = k / per, s2 = s * s, s3 = s2 * s;
      out.push([0, 1].map((d) => 0.5 * (2 * p1[d] + (-p0[d] + p2[d]) * s + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * s2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * s3)));
    }
  }
  out.push(pts[pts.length - 1].slice(0, 2));
  return out;
}
// first u (0..1) of a polyline by arc length
function cut(pts, u) {
  if (u <= 0) return null;
  if (u >= 1) return pts;
  let L = 0; const acc = [0];
  for (let i = 1; i < pts.length; i++) { L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); acc.push(L); }
  const target = L * u, out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    if (acc[i] >= target) { const f = (target - acc[i - 1]) / (acc[i] - acc[i - 1] || 1); out.push([lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)]); break; }
    out.push(pts[i]);
  }
  return out;
}
// the [u0, u1] stretch of a polyline (by arc length)
function sub(pts, u0, u1) {
  const head = cut(pts, u1);
  if (!head || u0 <= 0) return head || [];
  const rev = cut(head.slice().reverse(), 1 - u0 / Math.max(u1, 1e-6));
  return rev ? rev.reverse() : [];
}
function stroke(seed, name, color, weight, pts, u = 1, curv = 0.3) {
  const p = cut(pts, u);
  if (!p || p.length < 2) return;
  brush.seed(seed); brush.noiseSeed(seed);
  brush.set(name, color, weight);
  brush.spline(p, curv);
}

// ---------- type ----------
const gs = (px, w = 700) => `${w} ${px}px GS`;
const mono = (px, w = 400) => `${w} ${px}px Mono`;
const TY = Object.fromEntries(TYPES.map(([b, s, cps]) => [s, { b, s, cps }]));
const nTyped = (s, t, lag = 0) => { const e = TY[s]; return clamp(Math.floor((t - B(e.b) - lag) * e.cps), 0, s.length); };
const typeDone = (s) => B(TY[s].b) + s.length / TY[s].cps;
function txt(s, x, y, font, color, { align = 'left', ls = 0, base = 'alphabetic' } = {}) {
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = base; ctx.letterSpacing = `${ls}px`;
  ctx.fillText(s, x, y);
  ctx.letterSpacing = '0px';
}
function tw(s, font, ls = 0) { ctx.font = font; ctx.letterSpacing = `${ls}px`; const w = ctx.measureText(s).width; ctx.letterSpacing = '0px'; return w; }
// typed line, left-aligned from x (pass centred x for a line that ends centred); grey → colour reveal + cursor
function typed(s, x, y, font, color, t, { greyCol = C.mid, cursor = 'block', curCol = color, px = 100, ls = 0 } = {}) {
  const n = nTyped(s, t), nInk = nTyped(s, t, 0.12);
  if (n === 0 && t < B(TY[s].b)) return;
  txt(s.slice(0, n), x, y, font, greyCol, { ls });
  txt(s.slice(0, nInk), x, y, font, color, { ls });
  if (!cursor) return;
  const cx = x + tw(s.slice(0, n), font, ls) + px * 0.06;
  const done = typeDone(s);
  const blinkOn = t < done + 0.05 || Math.floor((t - done) / (P / 2)) % 2 === 0;
  if (!blinkOn) return;
  ctx.fillStyle = curCol;
  const bar = cursor === 'bar' || (cursor === 'block' && t > done + 0.3);
  if (bar) ctx.fillRect(cx, y - px * 0.78, Math.max(5, px * 0.07), px * 0.92);
  else ctx.fillRect(cx, y - px * 0.78, px * 0.5, px * 0.92);
}

// ---------- pixel icons ----------
const ICN = {};
for (const [name, rows] of Object.entries(ICONS)) {
  const v = {};
  for (const variant of ['', 'sil', 'acc', 'lil']) {
    const c = mk(16, 16), g = c.getContext('2d');
    rows.forEach((r, y) => [...r].forEach((ch, x) => {
      if (ch === '.') return;
      g.fillStyle = variant === 'sil' ? C.ink : variant === 'acc' ? C.ac : variant === 'lil' ? C.lil : PAL[ch];
      g.fillRect(x, y, 1, 1);
    }));
    v[variant] = c;
  }
  ICN[name] = v;
}
function icon(name, x, y, cell, { rot = 0, v = '', alpha = 1, sx = 1, sy = 1 } = {}) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sx, sy);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(ICN[name][v], -8 * cell, -8 * cell, 16 * cell, 16 * cell);
  ctx.restore();
}
// motion-blurred icon (ghosts along velocity)
function iconBlur(name, x, y, cell, vx, vy, opts = {}) {
  const n = 6;
  for (let k = n; k >= 0; k--) icon(name, x - vx * k / n, y - vy * k / n, cell, { ...opts, alpha: (opts.alpha ?? 1) * (k === 0 ? 1 : 0.18) });
}

// ---------- marks ----------
function sparkle(x, y, r, rot, fill, pinch = 0.1) {
  ctx.beginPath();
  for (let k = 0; k < 4; k++) {
    const a = rot + k * TAU / 4, b = a + TAU / 8, c = a + TAU / 4;
    if (k === 0) ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    ctx.quadraticCurveTo(x + Math.cos(b) * r * pinch, y + Math.sin(b) * r * pinch, x + Math.cos(c) * r, y + Math.sin(c) * r);
  }
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
function ticks(x, y, r0, len, n, col, w, seed, rot = 0) {
  ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round';
  for (let k = 0; k < n; k++) {
    const a = rot + k * TAU / n + (rnd(seed, k) - 0.5) * 0.5;
    ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); ctx.lineTo(x + Math.cos(a) * (r0 + len), y + Math.sin(a) * (r0 + len)); ctx.stroke();
  }
}
function selBox(x, y, w, h, u, col = C.dim, handle = C.ac) {
  ctx.save();
  ctx.setLineDash([14, 10]); ctx.lineWidth = 3; ctx.strokeStyle = col;
  const per = 2 * (w + h), L = per * clamp(u);
  ctx.lineDashOffset = 0;
  ctx.beginPath();
  const pts = [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]];
  let left = L; ctx.moveTo(x, y);
  for (let i = 1; i < pts.length && left > 0; i++) {
    const seg = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]), f = Math.min(1, left / seg);
    ctx.lineTo(lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)); left -= seg;
  }
  ctx.stroke(); ctx.setLineDash([]);
  if (u >= 1) for (const [hx, hy] of [[x, y], [x + w / 2, y], [x + w, y], [x + w, y + h / 2], [x + w, y + h], [x + w / 2, y + h], [x, y + h], [x, y + h / 2]]) {
    ctx.fillStyle = '#fff'; ctx.fillRect(hx - 9, hy - 9, 18, 18); ctx.strokeStyle = handle; ctx.lineWidth = 3; ctx.strokeRect(hx - 9, hy - 9, 18, 18);
  }
  ctx.restore();
}
function blob(x, y, r, seed, sx = 1, sy = 1, col = C.ink) {
  ctx.beginPath();
  for (let k = 0; k <= 28; k++) {
    const a = k / 28 * TAU, rr = r * (1 + 0.16 * (n1(k * 0.7, seed) - 0.5) + 0.08 * Math.sin(a * 3 + seed));
    const px = x + Math.cos(a) * rr * sx, py = y + Math.sin(a) * rr * sy;
    k ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath(); ctx.fillStyle = col; ctx.fill();
}
function splat(x, y, r, seed, u, col = C.ink) {
  if (u <= 0) return;
  const s = E.outExpo(u);
  blob(x, y, r * s, seed, 1, 1, col);
  for (let k = 0; k < 9; k++) {
    const a = rnd(seed, k) * TAU, d = r * (1.1 + rnd(seed, k + 20) * 1.1) * s, rr = r * (0.06 + rnd(seed, k + 40) * 0.14);
    blob(x + Math.cos(a) * d, y + Math.sin(a) * d, rr, seed + k, 1, 1, col);
  }
}
function slashes(t, seed, n, cols, dir = -1) {
  ctx.lineCap = 'round';
  for (let k = 0; k < n; k++) {
    const y = rnd(seed, k) * H, len = 180 + rnd(seed, k + 50) * 420, sp = 2600 + rnd(seed, k + 90) * 2200;
    const x = ((rnd(seed, k + 130) * 3000 + t * sp) % 3000) - 900;
    const xx = dir < 0 ? W - x : x;
    ctx.strokeStyle = cols[k % cols.length]; ctx.lineWidth = 2 + rnd(seed, k + 170) * 5;
    ctx.beginPath(); ctx.moveTo(xx, y); ctx.lineTo(xx - dir * len, y + len * 0.12); ctx.stroke();
  }
}
function bokeh(t, seed, n, col) {
  for (let k = 0; k < n; k++) {
    const x = rnd(seed, k) * W + Math.sin(t * 0.4 + k) * 40, y = ((rnd(seed, k + 9) * H - t * (30 + 40 * rnd(seed, k + 3))) % H + H) % H;
    const r = 30 + rnd(seed, k + 5) * 90;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col + '55'); g.addColorStop(0.6, col + '22'); g.addColorStop(1, col + '00');
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
}
function bg(col) { ctx.fillStyle = col; ctx.fillRect(-200, -200, W + 400, H + 400); }

// ---------- orbs (thinking-orbs engine) ----------
const TINT = { lil: { r: 214, g: 217, b: 233 }, ac: { r: 34, g: 197, b: 94 } };
function orb(state, cx, cy, size, tt, { dark = true, tint = null, scale = 1, alpha = 1, quant = 0, chunk = 1, seed = 1, k = 2.2 } = {}) {
  const r = ORB.resolvePreset(state, 64);
  const fr = ORB.MODE_FRAMES[r.mode](size / k, tt * r.speed, r.opts);
  scale *= k; size /= k; quant /= k;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(cx, cy); ctx.scale(scale, scale); ctx.translate(-size / 2, -size / 2);
  if (!quant) { ORB.paintFrame(ctx, fr, dark, tint || undefined); if (dark) { ctx.globalCompositeOperation = 'lighter'; ORB.paintFrame(ctx, fr, dark, tint || undefined); } }
  else {
    // glitch: dots snap to a coarse grid and become chunky pixels
    for (const [i, d] of fr.dots.entries()) {
      const gx = Math.round(d.x / quant) * quant, gy = Math.round(d.y / quant) * quant;
      const v = dark ? 1 - d.white : d.white;
      const s = quant * chunk * (0.45 + 0.55 * (1 - d.white));
      ctx.fillStyle = rnd(seed, i) < 0.06 ? C.ac : `rgba(18,18,20,${(0.35 + 0.65 * (1 - v)).toFixed(3)})`;
      ctx.fillRect(gx - s / 2, gy - s / 2, s, s);
    }
  }
  ctx.restore();
}

// ---------- post ----------
const GR = [0, 1, 2, 3].map((i) => {
  const c = mk(540, 960), g = c.getContext('2d'), im = g.createImageData(540, 960), r = mulberry32(991 + i);
  for (let p = 0; p < im.data.length; p += 4) { const v = 128 + (r() + r() + r() - 1.5) * 90; im.data[p] = im.data[p + 1] = im.data[p + 2] = v; im.data[p + 3] = 255; }
  g.putImageData(im, 0, 0); return c;
});
function post(t, vig = 0.32, grain = 0.13) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = grain;
  ctx.drawImage(GR[Math.floor(t * 12) % 4], 0, 0, W, H); ctx.restore();
  const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.72);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${vig})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
// handheld camera: offset + tiny roll around the frame centre, plus a zoom
function cam(t, amp = 6, zoom = 1, ox = 0, oy = 0) {
  const x = (n1(t * 1.7, 11) - 0.5) * amp + ox, y = (n1(t * 1.4, 12) - 0.5) * amp + oy, r = (n1(t * 0.9, 13) - 0.5) * amp * 0.0009;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.translate(W / 2 + x, H / 2 + y); ctx.rotate(r); ctx.scale(zoom, zoom); ctx.translate(-W / 2, -H / 2);
}

// ---------- handwriting for the opening scrawl ----------
const HAND = (() => {
  const S = [[0.42, 0.56], [0.3, 0.49], [0.13, 0.52], [0.12, 0.65], [0.3, 0.73], [0.43, 0.85], [0.33, 0.99], [0.13, 0.98], [0.04, 0.91]];
  const sh = (pts, dx) => pts.map(([x, y]) => [x + dx, y]);
  const o = []; for (let k = 0; k <= 22; k++) { const a = -1.75 + k / 22 * 7.1; o.push([1.55 + Math.cos(a) * 0.21, 0.76 + Math.sin(a) * 0.25]); }
  const strokes = [
    [[0.06, 0.52], [0.04, 0.75], [0.0, 1.0]],
    [[0.06, 0.27], [0.1, 0.24], [0.11, 0.3], [0.06, 0.29]],
    sh(S, 0.22), sh(S, 0.72), o,
    [[-0.05, 1.16], [0.5, 1.12], [1.2, 1.15], [1.85, 1.1]],
  ];
  const sc = 400, ox = 540 - 0.9 * sc, oy = 640;
  return strokes.map((s) => dense(s.map(([x, y]) => [ox + (x - (y - 0.75) * 0.18) * sc, oy + y * sc]), 10));
})();
function scrawl(paths, u, seed, col, w, name = 'pen') {
  // draw strokes sequentially across u (by total length)
  const lens = paths.map((p) => p.reduce((s, q, i) => i ? s + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0, 0));
  const tot = lens.reduce((a, b) => a + b, 0);
  let left = u * tot;
  paths.forEach((p, i) => { const f = clamp(left / lens[i]); left -= lens[i]; if (f > 0) stroke(seed + i, name, col, w, p, f, 0.2); });
}

// ---------- ring geometry (shared by 'ring' and 'scatter') ----------
const RING = ['terminal', 'database', 'cloud', 'gear', 'hook', 'chart', 'cube', 'cursor', 'coffee', 'robot', 'browser', 'phone'];
const RC = { x: 540, y: 980, rx: 400, ry: 610 };
const ringPos = (i, t) => { const a = -Math.PI / 2 + i * TAU / 12 + 0.22 * (t - B(14)); return [RC.x + RC.rx * Math.cos(a), RC.y + RC.ry * Math.sin(a)]; };
const HITB = [14.5, 15, 15.5, 16, 16.5, 17, 17.5], HITI = [0, 3, 6, 9, 1, 4, 7];
function ballPos(t) {
  if (t < B(HITB[0])) { const u = E.outCubic(ramp(t, B(14), B(HITB[0]))), [x, y] = ringPos(HITI[0], B(HITB[0])); return [lerp(540, x, u), lerp(1750, y, u)]; }
  for (let k = 0; k < HITB.length - 1; k++) {
    if (t < B(HITB[k + 1])) {
      const u = ramp(t, B(HITB[k]), B(HITB[k + 1])), a = ringPos(HITI[k], B(HITB[k])), b = ringPos(HITI[k + 1], B(HITB[k + 1]));
      const ue = u * u * (3 - 2 * u) * 0.35 + u * 0.65;
      return [lerp(a[0], b[0], ue), lerp(a[1], b[1], ue)];
    }
  }
  const u = ramp(t, B(17.5), B(18)), a = ringPos(HITI[6], B(17.5));
  return [lerp(a[0], 540, E.inCubic(u)), lerp(a[1], 960, E.inCubic(u))];
}
function drawRing(t, { hitFlash = true, ballOn = true } = {}) {
  RING.forEach((name, i) => {
    const [x, y] = ringPos(i, t);
    const bob = Math.sin(t * 2.4 + i) * 6;
    let flash = 0;
    if (hitFlash) HITB.forEach((hb, k) => { if (HITI[k] === i) flash = Math.max(flash, 1 - ramp(t, B(hb), B(hb) + 0.22) * (t >= B(hb) ? 1 : 0)); });
    if (flash > 0 && flash < 1) {
      icon(name, x, y + bob, 7 * (1.2 + 0.15 * flash), { v: 'acc' });
      ticks(x, y + bob, 78, 26 + 40 * (1 - flash), 7, C.ac, 6, i * 3, 0.3);
    }
    const kick = flash > 0 && flash < 1 ? 1 + 0.18 * flash : 1;
    icon(name, x, y + bob, 7 * kick, { rot: Math.sin(t * 1.3 + i * 2) * 0.06 });
  });
}

// ---------- letters choreography (anime.js timeline, seeked by time) ----------
const LET = ['C', 'O', 'D', 'E'];
const CODE_X = (i) => 540 + (i - 1.5) * 225, CODE_Y = 1150;
const L = LET.map((ch, i) => ({ x: CODE_X(i), y: CODE_Y, r: 0, s: 1 }));
const FLOAT = [[250, 560, -0.5], [820, 760, 0.42], [300, 1330, 0.3], [790, 1530, -0.62]];
const KNOT = [[340, 880, -0.1], [480, 902, 0.07], [612, 874, -0.05], [742, 896, 0.11]];
const tl = createTimeline({ autoplay: false });
L.forEach((o, i) => {
  const kx = lerp(CODE_X(i), FLOAT[i][0], 0.35) + (i - 1.5) * 60, ky = lerp(CODE_Y, FLOAT[i][1], 0.35);
  tl.add(o, { x: [CODE_X(i), kx], y: [CODE_Y, ky], r: [0, FLOAT[i][2] * 0.6], s: [1, 0.86], duration: P * 500, ease: 'outExpo' }, B5(39.05) * 1000 + i * 25)
    .add(o, { x: [kx, FLOAT[i][0]], y: [ky, FLOAT[i][1]], r: [FLOAT[i][2] * 0.6, FLOAT[i][2]], s: [0.86, 0.8], duration: (B5(42) - B5(39.6)) * 1000, ease: 'inOutSine' }, B5(39.6) * 1000)
    .add(o, { x: [FLOAT[i][0], KNOT[i][0]], y: [FLOAT[i][1], KNOT[i][1]], r: [FLOAT[i][2], KNOT[i][2]], s: [0.8, 0.72], duration: 520, ease: 'outElastic(1, .55)' }, B5(42) * 1000 - 120 + i * 18);
});
function letters(t, col, size = 330) {
  tl.seek(Math.max(0, t * 1000));
  L.forEach((o, i) => {
    ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.r); ctx.scale(o.s, o.s);
    txt(LET[i], 0, size * 0.36, gs(size), col, { align: 'center' });
    ctx.restore();
  });
}

// =====================================================================================
// shots
// =====================================================================================
const SC = {};

SC.scribble = (t) => {
  cam(t, 4, 1.04 - 0.04 * ramp(t, 0, B(1)));
  bg(C.paper);
  const u = 0.12 + 0.88 * E.outCubic(ramp(t, 0, B(0.92)));
  ink(() => scrawl(HAND, u, 21, C.ink, 9, 'pen'));
};

SC.ecu = (t) => {
  const u = ramp(t, B(1), B(2.5));
  cam(t, 7, 1 + 0.05 * u);
  bg(C.paper);
  const fs = 640, s = 'isso aqui', f = gs(fs), w = tw(s, f, -24);
  const x = lerp(70, W - w - 60, E.inOutSine(u)) + 30 * (1 - E.outExpo(ramp(t, B(1), B(1.3))));
  const base = 1240, xh = base - fs * 0.52;
  ctx.save();
  ctx.setLineDash([26, 16]); ctx.lineWidth = 4; ctx.strokeStyle = C.ac;
  for (const y of [base, xh, base - fs * 0.72]) { ctx.beginPath(); ctx.moveTo(-100, y); ctx.lineTo(W + 100, y); ctx.stroke(); }
  ctx.restore();
  txt(s, x, base, f, C.ink, { ls: -24 });
  const ul = dense([[x + 20, base + 70], [x + w * 0.35, base + 52], [x + w * 0.7, base + 78], [x + w, base + 58]], 12);
  ink(() => stroke(5, 'pen', C.ink, 4, ul, E.outCubic(ramp(t, B(1.5), B(2.2)))));
};

SC.zoomout = (t) => {
  const z = E.inOutExpo(ramp(t, B(2.5), B(3.0)));
  cam(t, 5, 1);
  bg(C.paper);
  const fs = lerp(640, 120, z), s = 'isso aqui', f = gs(fs), ls = lerp(-24, -3, z), w = tw(s, f, ls);
  const cx = 540, by = lerp(1240, 900, z);
  ctx.save();
  const blur = Math.sin(Math.PI * z) * 14;
  if (blur > 0.5) ctx.filter = `blur(${blur.toFixed(1)}px)`;
  txt(s, cx - w / 2, by, f, C.ink, { ls });
  ctx.restore();
  if (z >= 1) {
    selBox(cx - w / 2 - 34, by - fs * 0.92, w + 68, fs * 1.18, E.outCubic(ramp(t, B(2.95), B(3.4))));
    const s2 = 'não foi editado.', f2 = gs(84, 600), w2 = tw(s2, f2);
    typed(s2, 540 - w2 / 2, 1080, f2, C.ink, t, { px: 84, curCol: C.ac });
    // signature scribble sweeps across, then is struck through and gone
    const sig = []; for (let k = 0; k <= 90; k++) { const q = k / 90; sig.push([170 + 760 * q - 46 * Math.sin(q * TAU * 6), 1190 + 40 * Math.cos(q * TAU * 6) - 60 * q]); }
    const su = ramp(t, B(3.55), B(4.2));
    if (t < B(4.38)) ink(() => stroke(9, 'HB', C.ink, 1.6, sig, E.outCubic(su), 0.1));
  }
};

SC.flash = (t) => {
  cam(t, 16, 1.02);
  bg(C.ac);
  sparkle(540, 960, 760, 0.2, C.ink, 0.08);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 16; ctx.lineJoin = 'round';
  ctx.beginPath(); for (let k = 0; k < 9; k++) ctx.lineTo(160 + k * 95, 420 + (k % 2) * 120); ctx.stroke();
  ctx.save(); ctx.translate(560, 1000); ctx.rotate(-Math.PI / 2); ctx.scale(1, 1.7);
  const f = gs(220), w = tw('código.', f, -6);
  txt('código.', -w / 2, 70, f, C.paper, { ls: -6 });
  ctx.restore();
  selBox(560 - 150, 1000 - w / 2 - 30, 300, w + 60, 1, C.ink, C.ink);
};

SC.question = (t) => {
  const lt = t - B(4.75), dk = ramp(t, B(7.5), B(8.4));
  cam(t, 9, 1 + 0.03 * ramp(t, B(4.75), B(8.5)));
  bg(C.grey);
  // big sparkle bleeding in from the left edge
  const sr = 760 * E.outExpo(ramp(t, B(4.75), B(5.6)));
  const g = ctx.createLinearGradient(-300, 300, 500, 1300);
  g.addColorStop(0, C.acL); g.addColorStop(1, C.ac);
  sparkle(-60 + 30 * Math.sin(lt * 0.8), 620, sr, 0.35 + lt * 0.12, g, 0.1);
  // drifting icons, motion-blurred
  [['cloud', 820, 420, 6], ['terminal', 180, 1500, 5], ['coffee', 870, 1600, 5], ['cube', 900, 1180, 4]].forEach(([n, x, y, c], i) => {
    const vx = -260 - i * 60, px = x + vx * lt * 0.18 + Math.sin(lt * 1.3 + i) * 20, py = y + Math.cos(lt + i) * 24;
    iconBlur(n, px, py, c, vx * 0.12, 0, { rot: Math.sin(lt + i) * 0.2 });
  });
  const f = gs(118), s1 = 'foi ', s2 = 'programado.', w = tw(s1 + s2, f, -3), x0 = 540 - w / 2;
  txt(s1, x0, 930, f, C.ink, { ls: -3 });
  txt(s2, x0 + tw(s1, f, -3), 930, f, t > B(7.9) ? '#FFFFFF' : C.ink, { ls: -3 });
  const fm = mono(72, 700), wm = tw('window.seek(t)', fm);
  typed('window.seek(t)', 540 - wm / 2, 1060, fm, C.ink, t, { px: 72, curCol: C.ac, greyCol: C.dim });
  const words = 'cada frame é uma função do tempo.'.split(' '), fw = gs(56, 600), ww = tw(words.join(' '), fw);
  let xx = 540 - ww / 2;
  words.forEach((wd, k) => { if (t > B(6.7) + k * 0.075) txt(wd, xx, 1170, fw, t > B(7.9) ? C.lil : C.slate); xx += tw(wd + ' ', fw); });
  // darken toward the cut: frame dims, a green bloom opens, a pen loop crosses the top
  if (dk > 0) {
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = `rgba(14,14,16,${(0.88 * E.inCubic(dk)).toFixed(3)})`; ctx.fillRect(0, 0, W, H);
    const r = 900 * E.outCubic(dk), bl = ctx.createRadialGradient(540, 930, 0, 540, 930, r);
    bl.addColorStop(0, 'rgba(34,197,94,0.55)'); bl.addColorStop(1, 'rgba(34,197,94,0)');
    ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = bl; ctx.fillRect(0, 0, W, H);
    ctx.restore();
    txt(s2, x0 + tw(s1, f, -3), 930, f, '#FFFFFF', { ls: -3 });
    const loop = []; for (let k = 0; k <= 70; k++) { const q = k / 70; loop.push([120 + 840 * q + 60 * Math.cos(q * TAU * 2.2), 760 - 70 * Math.sin(q * TAU * 2.2)]); }
    ink(() => stroke(17, 'pen', C.ac, 2.2, loop, E.outCubic(ramp(t, B(7.6), B(8.25))), 0.2));
  }
};

SC.orbdark = (t) => {
  const lt = t - B(8.5);
  cam(t, 8, 1 + 0.06 * ramp(t, B(8.5), B(12)));
  bg(C.night);
  orb('searching', 600, 1280, 980, t, { dark: true, tint: TINT.lil, scale: 1 + 0.04 * Math.sin(lt * 1.2) });
  const f = gs(104);
  if (t < B(10.45)) typed('você não explica.', 90, 560, f, '#FFFFFF', t, { px: 104, cursor: 'bar', greyCol: C.dim });
  else typed('você só mostra', 90, 560, f, '#FFFFFF', t, { px: 104, cursor: 'bar', greyCol: C.dim });
};

SC.orbflip = (t) => {
  const lt = t - B(12);
  cam(t, 6, 1.06);
  bg(C.paper);
  const q = ramp(t, B(13), B(13.9));
  if (q <= 0) orb('searching', 600, 1280, 980, t, { dark: false });
  else orb('searching', 600, 1280, 980, t, { dark: false, quant: Math.round(lerp(14, 64, E.inCubic(q)) / 2) * 2, chunk: lerp(1, 1.6, q), seed: 3 });
  const f = gs(104);
  txt('você só mostra.', 90, 560, f, C.ink);
  const done = Math.floor(lt / (P / 2)) % 2 === 0;
  if (done) { ctx.fillStyle = C.ac; ctx.fillRect(90 + tw('você só mostra.', f) + 8, 560 - 81, 52, 96); }
};

SC.ring = (t) => {
  const u = ramp(t, B(14), B(18));
  cam(t, 6, 0.94 + 0.1 * E.inOutSine(u));
  bg(C.paper);
  txt('pedro borela', 540, 975, gs(104), C.ink, { align: 'center', ls: -3 });
  txt('dev full-stack & motion', 540, 1060, mono(50, 700), C.slate, { align: 'center' });
  // smear trail of the ink ball
  const trail = []; for (let k = 16; k >= 0; k--) { const tt = t - k * 0.03; if (tt >= B(14)) trail.push(ballPos(tt)); }
  if (trail.length > 2) ink(() => stroke(31, 'charcoal', C.ink, 2.2, trail, 1, 0.4), 0.8);
  drawRing(t);
  // the ball: squashes on each impact
  const [bx, by] = ballPos(t);
  let sq = 0; HITB.forEach((hb) => { const d = t - B(hb); if (d >= 0 && d < 0.12) sq = Math.max(sq, 1 - d / 0.12); });
  const grow = 1 + 3.5 * E.inCubic(ramp(t, B(17.5), B(18)));
  blob(bx, by, 36 * grow, 5, 1 + 0.35 * sq, 1 - 0.3 * sq);
};

function wordShot(t, b0, word, fsz, drawProp) {
  const lt = t - B(b0);
  cam(t, 10, 1.02 + 0.04 * ramp(t, B(b0), B(b0 + 2)));
  bg(C.night);
  slashes(t, b0 * 7, 12, ['#FFFFFF', C.ac, '#FFFFFF']);
  drawProp(lt);
  const f = gs(fsz), w = tw(word, f, -3);
  typed(word, 540 - w / 2, 1320, f, '#FFFFFF', t, { px: fsz, curCol: '#FFFFFF', greyCol: C.dim, ls: -3 });
}
SC.w_sistemas = (t) => wordShot(t, 18, 'sistemas.', 150, (lt) => {
  const k = E.outCubic(clamp(lt / (2 * P)));
  icon('database', 540, 720, 15 * (1 + 0.3 * k), { sx: Math.cos(0.5 - 0.5 * k), rot: -0.08 + 0.08 * k });
  const su = ramp(lt, P * 0.5, P * 1.2);
  if (su > 0) sparkle(700, 560, 190 * E.outExpo(su) * (1 - 0.25 * ramp(lt, P * 1.2, P * 2)), lt * 2, C.ac, 0.12);
});

function conga(t, b0, names, labels, head) {
  const pos = (tt) => {
    const u = ramp(tt, B(b0), B(b0 + 3));
    if (u < 0.14) return 1500 * (1 - E.outExpo(u / 0.14)) + 30;
    if (u > 0.86) return -30 - 1500 * E.inExpo((u - 0.86) / 0.14);
    return lerp(30, -30, (u - 0.14) / 0.72);
  };
  cam(t, 6, 1);
  bg(C.paper);
  const off = pos(t), vel = (pos(t - 1 / 60) - off) * 60, v = clamp(Math.abs(vel) / 6000);
  ctx.save(); ctx.strokeStyle = C.ac; ctx.lineCap = 'round';
  for (let k = 0; k < 9; k++) { const y = 700 + rnd(b0, k) * 560, x = (rnd(b0, k + 9) * 1600 + off * 1.6) % 1600 - 300; ctx.lineWidth = 3 + rnd(b0, k + 3) * 5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 160 + Math.abs(vel) * 0.02, y); ctx.stroke(); }
  ctx.restore();
  txt(head, 540, 690, gs(84), C.ink, { align: 'center' });
  const sp = 262, x0 = 540 - (names.length - 1) * sp / 2 + off;
  names.forEach((n, i) => {
    const x = x0 + i * sp;
    iconBlur(n, x, 960, 8, clamp(-vel * 0.03, -220, 220), 0, { rot: Math.sin(t * 9 + i) * 0.05 * v });
    txt(labels[i], x, 1135, mono(50, 700), C.slate, { align: 'center' });
    if (i < names.length - 1) txt('→', x + sp / 2, 975, mono(52, 700), C.ac, { align: 'center' });
  });
}
SC.conga1 = (t) => conga(t, 20, ['hook', 'terminal', 'database', 'chart'], ['webhook', 'api', 'postgres', 'painel'], 'do webhook ao painel');
SC.w_dados = (t) => wordShot(t, 23, 'dados.', 170, (lt) => {
  const x = 300 + lt * 260, y = 720 + Math.sin(lt * 3) * 30;
  const path = []; for (let k = 0; k <= 30; k++) { const q = lt - (30 - k) * 0.025; path.push([300 + q * 260 - 40, 760 + Math.sin(q * 3) * 30 + 70 * Math.sin(q * 5.5)]); }
  ink(() => stroke(41, 'marker', C.ac, 5, path.map(([a, b]) => [a - 70, b]), 1, 0.4));
  icon('chart', x, y, 14, { rot: -0.12 + lt * 0.08 });
});
SC.conga2 = (t) => conga(t, 25, ['browser', 'phone', 'cube', 'cursor'], ['landing', 'apps', '3d', 'ux'], 'sites, apps e 3D');
SC.w_interfaces = (t) => wordShot(t, 28, 'interfaces.', 132, (lt) => {
  orb('solving', 540, 730, 640, t, { dark: true, tint: TINT.lil });
  [['</>', 210, 520, 28.5], ['{ }', 870, 640, 29], ['( )', 250, 960, 29.5]].forEach(([g, x, y, b]) => {
    const p = ramp(t, B(b), B(b) + 0.18);
    if (p > 0) txt(g, x, y, mono(96 * E.outBack(p), 700), C.ac, { align: 'center' });
  });
});
SC.w_ia = (t) => {
  const lt = t - B(30);
  cam(t, 8, 1.02 + 0.04 * ramp(t, B(30), B(33)));
  bg(C.night);
  orb('connecting', 540, 720, 760, t, { dark: true, tint: TINT.lil });
  const f = gs(240), w = tw('IA.', f, -6);
  typed('IA.', 540 - w / 2, 1330, f, '#FFFFFF', t, { px: 240, greyCol: C.dim, ls: -6, curCol: C.ac });
  const f2 = gs(100, 600), w2 = tw('na prática.', f2);
  typed('na prática.', 540 - w2 / 2, 1490, f2, C.ac, t, { px: 100, cursor: false, greyCol: C.dim });
};

SC.scatter = (t) => {
  const lt = t - B5(28);
  cam(t, 7, 1.02 - 0.06 * ramp(t, B5(28), B5(31)));
  bg(C.paper);
  // charcoal swirl sweeping round the ring
  const sw = []; for (let k = 0; k <= 120; k++) { const q = k / 120, a = -Math.PI / 2 + q * TAU * 1.3; sw.push([RC.x + (RC.rx + 120 - 160 * q) * Math.cos(a), RC.y + (RC.ry + 120 - 200 * q) * Math.sin(a)]); }
  const swu = E.outCubic(ramp(t, B5(28), B5(29.3)));
  const brk = ramp(t, B5(29.2), B5(30));
  // splats behind the icons that turn to ink
  const INKED = [2, 5, 8, 11];
  INKED.forEach((i, k) => {
    const sp = SCAT(i, t);
    splat(sp[0], sp[1], 70, 50 + i, ramp(t, B5(29.7 + k * 0.25), B5(29.7 + k * 0.25) + 0.2));
  });
  ink(() => stroke(61, 'charcoal', '#7A7C86', 3, sw, swu, 0.4), 0.9);
  RING.forEach((name, i) => {
    const [x, y] = SCAT(i, t);
    const isInk = INKED.includes(i) && t > B5(29.7 + INKED.indexOf(i) * 0.25) + 0.05;
    icon(name, x, y, lerp(7, 6, brk), { rot: brk * (rnd(i, 3) - 0.5) * 1.6 + Math.sin(lt + i) * 0.1 * brk, v: isInk ? 'sil' : '' });
  });
};
function SCAT(i, t) {
  const [rx, ry] = ringPos(i, Math.min(t, B5(29.2)));
  const brk = E.outExpo(ramp(t, B5(29.2), B5(30)));
  const tx = 120 + rnd(i, 1) * 840, ty = 260 + rnd(i, 2) * 1400;
  const lt = t - B5(29.2);
  return [lerp(rx, tx, brk) + Math.sin(lt * 0.9 + i) * 26 * brk, lerp(ry, ty, brk) + Math.cos(lt * 0.7 + i) * 30 * brk];
}

SC.orbbig = (t) => {
  const lt = t - B5(31), cq = ramp(t, B5(33.5), B5(34.15)), warm = ramp(t, B5(33.6), B5(34.6));
  cam(t, 7, 1 + 0.04 * ramp(t, B5(31), B5(35)));
  bg(warm > 0 ? `rgb(${Math.round(lerp(14, 10, warm))},${Math.round(lerp(14, 36, warm))},${Math.round(lerp(16, 22, warm))})` : C.night);
  const sc = 1 - E.inExpo(cq);
  if (sc > 0.02) {
    ctx.save(); ctx.translate(540, 960); ctx.scale(sc, sc);
    ctx.strokeStyle = 'rgba(214,217,233,0.85)'; ctx.lineWidth = 3;
    for (const [rot, rx, ry, sp] of [[-0.35, 520, 130, 0.6], [0.5, 470, 110, -0.8]]) {
      ctx.save(); ctx.rotate(rot + Math.sin(lt * sp) * 0.08); ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, TAU); ctx.stroke();
      const a = lt * sp * 2.2; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(Math.cos(a) * rx, Math.sin(a) * ry, 9, 0, TAU); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    orb('listening', 540, 960, 700, t, { dark: true, tint: TINT.lil, scale: sc });
  }
  // sparks above on the beat
  for (let k = 0; k < 14; k++) { const on = (Math.floor(t / (P / 2)) + k) % 3 === 0; if (on) { ctx.fillStyle = k % 4 ? '#fff' : C.ac; ctx.fillRect(160 + rnd(k, 1) * 760, 560 + rnd(k, 2) * 120, 6, 6); } }
  const f = gs(80, 600);
  txt('do banco de dados', 540, 430, f, C.lil, { align: 'center', ls: -1 });
  const words = ['à', 'última', 'micro-interação'], wsum = tw('à última micro-interação.', f, -1);
  let x = 540 - wsum / 2;
  words.forEach((wd, k) => { if (t > B5(32 + k * 0.5)) txt(wd, x, 1560, f, C.lil, { ls: -1 }); x += tw(wd + (k < 2 ? ' ' : ''), f, -1); });
  // the orb collapses into a single green point that flies to the full stop
  if (cq > 0.6) {
    const fu = E.outExpo(ramp(t, B5(34.15), B5(34.6)));
    const px = lerp(540, x + 12, fu), py = lerp(960, 1560 - 10, fu);
    ctx.fillStyle = C.ac; ctx.beginPath(); ctx.arc(px, py, lerp(26, 12, fu), 0, TAU); ctx.fill();
  }
};

SC.code = (t) => {
  const k = clamp(Math.floor((t - B5(35)) / P), 0, 3);
  const cfg = [[C.paper, C.ink, 'terminal'], [C.night, C.lil, 'database'], [C.ac, C.ink, 'cube'], [C.night, C.lil, 'robot']][k];
  cam(t, 12, 1.0 + 0.02 * k);
  bg(cfg[0]);
  const lt = t - B5(35 + k);
  icon(cfg[2], 540, 640, 16 * (0.9 + 0.1 * E.outBack(clamp(lt / 0.16))), {});
  for (let i = 0; i <= k; i++) {
    const p = i === k ? E.outBack(clamp(lt / 0.14)) : 1;
    ctx.save(); ctx.translate(CODE_X(i), CODE_Y); ctx.scale(p, p);
    txt(LET[i], 0, 330 * 0.36, gs(330), cfg[1], { align: 'center' });
    ctx.restore();
  }
};

SC.swish = (t) => {
  cam(t, 18, 1.03);
  bg(C.paper);
  letters(t, C.ink);
  // two calligraphic strokes sweep through: the head draws in, the tail follows it off frame before the cut
  const a = B5(39), e = B5(39.5), d = e - a;
  const head = E.outCubic(ramp(t, a, a + d * 0.62)), tail = E.inOutSine(ramp(t, a + d * 0.38, e));
  const s1 = dense([[-350, 760], [100, 600], [420, 900], [700, 740], [1000, 560], [1450, 640]], 14);
  const s2 = dense([[1450, 1180], [1000, 1400], [640, 1110], [330, 1290], [0, 1480], [-400, 1400]], 14);
  ink(() => { stroke(71, 'charcoal', C.ink, 14, sub(s1, tail, head), 1, 0.5); stroke(72, 'charcoal', '#6B6D77', 11, sub(s2, tail * 0.97, head * 0.95), 1, 0.5); });
};

function petals(cx, cy, r0, r1, n, seed, u, col, w) {
  for (let k = 0; k < n; k++) {
    const a = k * TAU / n + rnd(seed, k) * 0.5, pts = [];
    for (let j = 0; j <= 24; j++) { const q = j / 24, rr = lerp(r0, r1, Math.sin(q * Math.PI)), aa = a + (q - 0.5) * 0.9; pts.push([cx + Math.cos(aa) * rr, cy + Math.sin(aa) * rr]); }
    stroke(seed + k, 'pen', col, w, pts, clamp(u * 1.4 - k * 0.06), 0.3);
  }
}
SC.float = (t) => {
  const lt = t - B5(39.5);
  cam(t, 6, 1, Math.sin(lt * 0.6) * 30, Math.cos(lt * 0.5) * 24);
  bg(C.paper);
  for (let k = 0; k < 26; k++) { ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(rnd(k, 61) * W + Math.sin(lt + k) * 14, rnd(k, 62) * H + lt * 12 * (rnd(k, 63) - 0.5), 4 + rnd(k, 64) * 6, 0, TAU); ctx.fill(); }
  tl.seek(t * 1000);
  ink(() => L.forEach((o, i) => {
    const loop = []; for (let j = 0; j <= 60; j++) { const q = j / 60, a = q * TAU * 1.6 + i; loop.push([o.x + Math.cos(a) * (150 + 30 * Math.sin(q * 9)), o.y + Math.sin(a) * (170 + 26 * Math.cos(q * 7)) * 0.9]); }
    stroke(80 + i, 'pen', C.ac, 2.8, loop, E.outCubic(ramp(t, B5(39.7 + i * 0.35), B5(40.9 + i * 0.35))), 0.3);
  }));
  letters(t, C.ink);
};

SC.knot = (t) => {
  const lt = t - B5(42), still = t > DUR - 0.65;
  const tc = still ? DUR - 0.65 : t;
  cam(tc, still ? 0 : 5, 1);
  bg(C.paper);
  const bu = E.outExpo(ramp(t, B5(42), B5(42.7)));
  ink(() => {
    // thick ink squiggles curling out of the knot's top corners, red-pen loops become green petals
    const sqL = dense([[300, 740], [210, 620], [300, 540], [200, 450], [110, 520], [150, 380]], 10);
    const sqR = dense([[790, 740], [880, 630], [800, 540], [910, 460], [980, 540], [950, 390]], 10);
    stroke(91, '2B', C.ink, 3.2, sqL, bu, 0.5); stroke(92, '2B', C.ink, 3.2, sqR, bu, 0.5);
    petals(545, 860, 230, 470, 9, 100, E.outCubic(ramp(t, B5(42.1), B5(43.2))), C.ac, 2.6);
  });
  letters(tc, C.ink, 330);
  const f1 = gs(104), w1 = tw('@pedroborela.dev', f1, -2);
  typed('@pedroborela.dev', 540 - w1 / 2, 1330, f1, C.ink, tc, { px: 104, curCol: C.ac, ls: -2, cursor: still ? false : 'block' });
  if (t > B5(44.8)) {
    const f3 = gs(46, 500), s3 = 'agenda aberta para novos projetos', w3 = tw(s3, f3) + 34;
    const pulse = 1 + 0.25 * Math.max(0, Math.sin((tc - B5(44.8)) * TAU / (2 * P)));
    ctx.fillStyle = C.ac; ctx.beginPath(); ctx.arc(540 - w3 / 2 + 10, 1450 - 16, 10 * pulse, 0, TAU); ctx.fill();
    txt(s3, 540 - w3 / 2 + 34, 1450, f3, C.dim);
  }
};

// =====================================================================================
const SHOT_T = SHOTS.map(([a, b, id]) => ({ a: B(a), b: b >= 52 ? DUR + 1 : B(b), id }));
function seek(t) {
  t = clamp(t, 0, DUR - 1e-4);
  const s = SHOT_T.find((x) => t >= x.a && t < x.b) || SHOT_T[SHOT_T.length - 1];
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.save();
  SC[s.id](t);
  ctx.restore();
  const dark = ['orbdark', 'w_sistemas', 'w_dados', 'w_interfaces', 'w_ia', 'orbbig'].includes(s.id);
  post(t, s.id === 'question' ? 0.55 : dark ? 0.45 : 0.26, dark ? 0.09 : 0.14);
}
window.seek = seek;
window.ready = (async () => {
  await Promise.all(['500 40px GS', '600 40px GS', '700 40px GS', '400 40px Mono', '700 40px Mono'].map((f) => document.fonts.load(f)));
  seek(0);
  return true;
})();
if (location.search.includes('play')) {
  document.body.classList.add('play');
  let t0 = null;
  const audio = new Audio('out/score.wav');
  document.body.onclick = () => { audio.currentTime = 0; audio.play(); t0 = performance.now(); };
  const loop = () => { if (t0 !== null) seek(((performance.now() - t0) / 1000) % DUR); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
