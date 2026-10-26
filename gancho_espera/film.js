// Torre de tags — every frame is a pure function of time: window.seek(t) paints frame t.
// No transitions, timers or carried state. Seeded noise only (mulberry32).
(() => {
'use strict';
const W = 1080, H = 1920, FPS = 30, DUR = 30;
// Controles do Estúdio (estudio.json → window.CONTROLES). Sem controle, vale o padrão.
const CTRL = window.CONTROLES || {};
const cv_ = (k, d) => (CTRL[k] === undefined || CTRL[k] === null || CTRL[k] === '' ? d : CTRL[k]);
const cn_ = (k, d) => (CTRL[k] !== '' && CTRL[k] !== null && Number.isFinite(+CTRL[k]) ? +CTRL[k] : d);
const BG = cv_('corFundo', '#0E0E10'), INK = cv_('corTinta', '#D6D9E9'), AC = cv_('corDestaque', '#22C55E');
const BEATS = window.BEATS || { offset: 0, period: 60 / 125 };
const P = BEATS.period, B = (i) => BEATS.offset + i * P;
const TAU = Math.PI * 2;

// ---------- color ----------
const rgb = (h) => { const n = parseInt(String(h).replace('#', '').padEnd(6, '0').slice(0, 6), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const mix = (a, b, u) => { const x = rgb(a), y = rgb(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * u)).join(',')})`; };
const alpha = (h, a) => `rgba(${rgb(h).join(',')},${a})`;

// ---------- math ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, u) => a + (b - a) * u;
const ramp = (t, a, b) => clamp((t - a) / (b - a));
const E = {
  outExpo: (u) => (u >= 1 ? 1 : 1 - Math.pow(2, -10 * u)),
  outCubic: (u) => 1 - Math.pow(1 - u, 3),
  inCubic: (u) => u * u * u,
  inOutCubic: (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2),
  outBack: (u, s = 1.70158) => 1 + (s + 1) * Math.pow(u - 1, 3) + s * Math.pow(u - 1, 2),
  inOutSine: (u) => -(Math.cos(Math.PI * u) - 1) / 2,
};
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = (n) => mulberry32(Math.imul(n | 0, 2654435761) >>> 0)();
// smooth seeded wobble: sum of three sines with seeded phases
const wob = (t, s) => (Math.sin(t * 2.1 + rnd(s) * TAU) + 0.6 * Math.sin(t * 3.7 + rnd(s + 1) * TAU) + 0.35 * Math.sin(t * 6.3 + rnd(s + 2) * TAU)) / 1.95;

// ---------- key times (beat grid, 125 BPM) ----------
const T = {
  cut1: B(4), slip: B(9), rev: B(15), wireIn: B(17), code: B(18), only: B(23.5), wireOut: B(27.5), mir: B(29),
  feed: B(33), stop: B(36.5), try1: B(41), try2: B(43), sig: B(45), letGo: B(45.5), snap: B(46), face: B(47), word: B(48.5), tag: B(50.5),
  cta: B(55), pill: B(57.5), click: B(60), end: DUR,
  ruler: B(18.5), dim: B(20), gauge: B(21.5), read: B(22.5),
};
const C0 = cn_('contagemInicial', 2400), CFREEZE = cn_('contagemCongela', 29);
const PULL_LV = 4, PULL_I = 2, LV = 14;

// ---------- tower ----------
const TAGS = ['<html>', '<body>', '<main>', '<header>', '<nav>', '<ul>', '<li>', '<a>', '<section>', '<h1>', '<p>', '<img>', '<article>', '<aside>',
  '<form>', '<input>', '<button>', '<span>', '<footer>', '<svg>', '<canvas>', '<style>', '<script>', '<meta>', '<link>', '<figure>', '<video>',
  '<label>', '<table>', '<tr>', '<td>', '<h2>', '<em>', '<strong>', '<picture>', '<source>', '<dialog>', '<details>', '<summary>', '<head>', '<title>', '<br>'];
const PULL_TAG = cv_('tagPuxada', '<div>');

// how far the pulled block is out (units; block length is 3)
function pullAt(t) {
  if (t >= T.snap) return 0.0 + 1.82 * (1 - E.outBack(ramp(t, T.snap, T.snap + 0.26), 1.2));
  let p = 0.25;
  for (let k = 0; k <= 14; k++) p += (0.08 + 0.05 * rnd(40 + k)) * E.outCubic(ramp(t, B(k), B(k) + 0.24));
  p += 0.05 * E.outCubic(ramp(t, T.mir + 0.15, T.mir + 0.4));
  return p;
}
const PULL_MAX = pullAt(T.sig - 0.01);
// lean + wobble of everything above the pulled level (radians around z and x)
function leanAt(t) {
  if (t >= T.cta) {
    // the viewer's tower: sways until the click fixes it
    const a = 0.035 * E.outCubic(ramp(t, T.cta, T.cta + 1.2));
    const d = t - T.click;
    if (d >= 0) return [0.012 * Math.exp(-d * 9) * Math.sin(TAU * 3 * d), -0.02 * Math.exp(-d * 8) * Math.cos(TAU * 3 * d)];
    return [a * 0.35 * Math.sin(TAU * 0.9 * (t - T.cta)), -a * (0.6 + 0.4 * Math.sin(TAU * 0.9 * (t - T.cta) + 1))];
  }
  const p = Math.min(pullAt(t), PULL_MAX) / PULL_MAX;
  // sideways: small; front/back: the rock over the middle block, growing with the pull
  let z = -0.012 * p * p + (0.004 + 0.01 * p) * wob(t * 1.3, 3);
  let x = -(0.012 + 0.05 * p * p) * (0.55 + 0.45 * Math.sin(TAU * 0.85 * t + 0.6)) - 0.008 * p * wob(t * 1.7, 6);
  for (let k = 0; k <= 14; k++) { const d = t - B(k) - 0.18; if (d > 0) { z += 0.006 * (0.5 + p) * Math.exp(-d * 6) * Math.sin(TAU * 2.6 * d); x -= 0.018 * (0.3 + p) * Math.exp(-d * 4.5) * Math.abs(Math.sin(TAU * 1.6 * d)); } }
  // two near-falls: it tips far back, hangs, and drops home
  for (const [ta, a] of [[B(10), 0.085], [B(13.5), 0.12], [T.mir + 0.2, 0.09]]) { const d = t - ta; if (d > 0 && d < 1.6) x -= a * Math.sin(Math.PI * Math.min(1, d / 0.9)) * (d < 0.9 ? 1 : Math.exp(-(d - 0.9) * 8) * Math.cos(TAU * 3 * (d - 0.9))); }
  { const d = t - T.slip; if (d > 0) z += 0.014 * Math.exp(-d * 4) * Math.sin(TAU * 2 * d); }
  x = Math.min(x, 0.004);
  if (t >= T.snap) {
    const d = t - T.snap, k = Math.exp(-d * 7);
    return [(z * k) + 0.012 * k * Math.sin(TAU * 4 * d), x * k];
  }
  return [z, x];
}
function slipAt(t) {
  const out = 0.55 * E.outCubic(ramp(t, T.slip, T.slip + 0.32));
  return t >= T.snap + 0.24 ? out * (1 - E.outBack(ramp(t, T.snap + 0.24, T.snap + 0.5), 1.4)) : out;
}

// blocks already pulled out before the film starts (level, index): the tower is mid-game, close to falling.
// One per level at most, like a real game. On the pulled level the back edge is gone, so once the <div> (front edge)
// comes out everything above balances on the middle block alone and rocks back and forth around it.
// They slide back in (from behind the tower) when the block snaps home (signature) and when the viewer clicks the link (CTA).
const MISSING = [[1, 2], [2, 1], [3, 0], [4, 0], [5, 2], [6, 0], [7, 1], [8, 2], [9, 1], [10, 2], [11, 2]];
const MISS_AT = new Map(MISSING.map(([lv, i], k) => [lv * 3 + i, k]));
function fillAt(t, k) {
  if (t >= T.cta) return E.outBack(ramp(t, T.click + 0.05 + k * 0.035, T.click + 0.35 + k * 0.035), 1.2);
  return E.outBack(ramp(t, T.snap + 0.3 + k * 0.06, T.snap + 0.65 + k * 0.06), 1.2);
}
const blocksLeft = (t) => LV * 3 - MISSING.filter((_, k) => fillAt(t, k) < 1).length;
function towerBoxes(t) {
  const boxes = [], pull = pullAt(t), [lz, lx] = leanAt(t), slip = slipAt(t), pivotY = (PULL_LV + 1) * 0.6;
  for (let lv = 0; lv < LV; lv++) for (let i = 0; i < 3; i++) {
    const along = lv % 2 === 0 ? 'x' : 'z', j = (i - 1) * 1.0, n = lv * 3 + i;
    const jit = (rnd(200 + n) - 0.5) * 0.06;
    const b = { lv, i, n, along, tag: TAGS[n % TAGS.length], pulled: lv === PULL_LV && i === PULL_I, c: [0, lv * 0.6 + 0.3, 0], h: [0, 0.29, 0] };
    if (along === 'x') { b.c = [jit, b.c[1], j]; b.h = [1.5, 0.29, 0.47]; } else { b.c = [j, b.c[1], jit]; b.h = [0.47, 0.29, 1.5]; }
    if (b.pulled) { b.c[0] += pull; b.tag = PULL_TAG; }
    if (lv === LV - 1 && i === 2) b.c[2] += slip;
    if (MISS_AT.has(n)) {
      const f = fillAt(t, MISS_AT.get(n));
      if (f <= 0) continue;
      if (along === 'x') b.c[0] -= (1 - f) * 5; else b.c[2] -= (1 - f) * 5;
    }
    b.rot = lv > PULL_LV ? { z: lz, x: lx, py: pivotY } : null;
    boxes.push(b);
  }
  return boxes;
}
function rotP(p, r) {
  if (!r) return p;
  let x = p[0], y = p[1] - r.py, z = p[2];
  const cz = Math.cos(r.z), sz = Math.sin(r.z);
  [x, y] = [x * cz - y * sz, x * sz + y * cz];
  const cx = Math.cos(r.x), sx = Math.sin(r.x);
  [y, z] = [y * cx - z * sx, y * sx + z * cx];
  return [x, y + r.py, z];
}
const local = (b, u, v, w) => rotP([b.c[0] + u * b.h[0], b.c[1] + v * b.h[1], b.c[2] + w * b.h[2]], b.rot);

// ---------- camera ----------
function camera(o) {
  const cp = Math.cos(o.pitch);
  const pos = [o.tg[0] + o.dist * Math.sin(o.yaw) * cp, o.tg[1] + o.dist * Math.sin(o.pitch), o.tg[2] + o.dist * Math.cos(o.yaw) * cp];
  const f = norm3(sub3(o.tg, pos)), r = norm3(cross3(f, [0, 1, 0])), u = cross3(r, f);
  return { ...o, pos, f, r, u, proj(p) { const v = sub3(p, pos), z = dot3(v, f); return [o.cx + o.fl * dot3(v, r) / z, o.cy - o.fl * dot3(v, u) / z, z]; } };
}
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm3 = (a) => { const l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l]; };

// faces: [axis, sign, kind]
const FACES = [['x', 1], ['x', -1], ['y', 1], ['y', -1], ['z', 1], ['z', -1]];
function faceCorners(b, ax, s) {
  // ordered: top-left, top-right, bottom-right, bottom-left as seen from outside (for side faces, v points down)
  if (ax === 'y') return s > 0 ? [local(b, -1, 1, -1), local(b, 1, 1, -1), local(b, 1, 1, 1), local(b, -1, 1, 1)] : [local(b, -1, -1, 1), local(b, 1, -1, 1), local(b, 1, -1, -1), local(b, -1, -1, -1)];
  if (ax === 'z') return s > 0 ? [local(b, -1, 1, 1), local(b, 1, 1, 1), local(b, 1, -1, 1), local(b, -1, -1, 1)] : [local(b, 1, 1, -1), local(b, -1, 1, -1), local(b, -1, -1, -1), local(b, 1, -1, -1)];
  return s > 0 ? [local(b, 1, 1, 1), local(b, 1, 1, -1), local(b, 1, -1, -1), local(b, 1, -1, 1)] : [local(b, -1, 1, -1), local(b, -1, 1, 1), local(b, -1, -1, 1), local(b, -1, -1, -1)];
}

// ---------- procedural wood (seeded value noise, built once) ----------
const hash2 = (x, y, s) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s, 2246822519); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function vnoise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y, s) => vnoise(x, y, s) * 0.5 + vnoise(x * 2.03, y * 2.03, s + 1) * 0.25 + vnoise(x * 4.1, y * 4.1, s + 2) * 0.125 + vnoise(x * 8.3, y * 8.3, s + 3) * 0.0625;
const TEX = {};
function makeTex(w, h, fn) {
  const k = document.createElement('canvas'); k.width = w; k.height = h;
  const g = k.getContext('2d'), im = g.createImageData(w, h), d = im.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const [r, gg, b] = fn(x, y), i = (y * w + x) * 4; d[i] = r; d[i + 1] = gg; d[i + 2] = b; d[i + 3] = 255; }
  g.putImageData(im, 0, 0);
  return k;
}
const mixc = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
function buildTextures() {
  const L = [226, 192, 146], D = [184, 140, 94];
  // long grain (beech Jenga stock): near-straight fine lines along x, gentle warp, pores and long streaks
  TEX.side = makeTex(1024, 160, (x, y) => {
    const g = y * 0.11 + 0.9 * fbm(x * 0.0018, y * 0.015, 11);
    const line = Math.pow(Math.abs(Math.sin(g * Math.PI)), 8);
    const streak = fbm(x * 0.004, y * 0.35, 31);
    const pore = vnoise(x * 1.3, y * 0.5, 21) > 0.82 ? 1 : 0;
    const c = mixc(L, D, 0.3 * line + 0.35 * streak + 0.12 * pore + 0.2 * fbm(x * 0.003, y * 0.01, 41));
    return c.map((v) => v * (0.96 + 0.06 * vnoise(x * 0.03, y * 0.8, 51)));
  });
  // end grain: partial rings around an off-face pith
  TEX.end = makeTex(160, 100, (x, y) => {
    const r = Math.hypot(x + 70, y - 260) * 0.16 + 0.6 * fbm(x * 0.04, y * 0.04, 61);
    const line = Math.pow(Math.abs(Math.sin(r * Math.PI)), 6);
    return mixc([206, 170, 122], [160, 118, 74], 0.4 * line + 0.35 * fbm(x * 0.15, y * 0.15, 71));
  });
  // film grain tiles (half-res, chosen by frame)
  TEX.grain = [0, 1, 2].map((s) => makeTex(540, 960, (x, y) => { const v = 128 + (hash2(x, y, 900 + s) - 0.5) * 120; return [v, v, v]; }));
}
// light from upper right-front
const LIGHT = norm3([0.55, 0.8, 0.3]);

// labels drawn on long side faces; fn(c, w, h) paints into a w×h face-space rect
// Two triangles, each with its own affine map, so strong perspective leaves no uncovered corner.
function onFace(c, q, w, h, fn) {
  const [p0, p1, p2, p3] = q;
  const tri = (a, b, d) => {
    // clip to the triangle grown ~0.8 px so the two halves meet without a seam
    const cx = (a[0] + b[0] + d[0]) / 3, cy = (a[1] + b[1] + d[1]) / 3;
    const g = (p) => { const dx = p[0] - cx, dy = p[1] - cy, l = Math.hypot(dx, dy) || 1; return [p[0] + dx / l * 0.8, p[1] + dy / l * 0.8]; };
    c.beginPath(); [a, b, d].map(g).forEach((p, k) => (k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.clip();
  };
  c.save(); tri(p0, p1, p3);
  c.transform((p1[0] - p0[0]) / w, (p1[1] - p0[1]) / w, (p3[0] - p0[0]) / h, (p3[1] - p0[1]) / h, p0[0], p0[1]);
  fn(c, w, h); c.restore();
  c.save(); tri(p2, p3, p1);
  c.transform((p2[0] - p3[0]) / w, (p2[1] - p3[1]) / w, (p2[0] - p1[0]) / h, (p2[1] - p1[1]) / h, p3[0] + p1[0] - p2[0], p3[1] + p1[1] - p2[1]);
  fn(c, w, h); c.restore();
}

// one textured, lit face of a block. The texture goes on in two triangles (opaque, so their overlap is harmless);
// every translucent layer goes on once over the whole quad, so no seam shows.
function onFace1(c, q, w, h, fn) {
  const [p0, p1, , p3] = q;
  c.save(); c.beginPath(); q.forEach((p, k) => (k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.clip();
  c.transform((p1[0] - p0[0]) / w, (p1[1] - p0[1]) / w, (p3[0] - p0[0]) / h, (p3[1] - p0[1]) / h, p0[0], p0[1]);
  fn(c, w, h); c.restore();
}
function woodFace(c, b, ax, s, q, nOut, dim) {
  const long = (ax === 'z' && b.along === 'x') || (ax === 'x' && b.along === 'z'), end = !long && ax !== 'y';
  const ox = rnd(300 + b.n) * 700, oy = rnd(400 + b.n) * 90;
  const w = end || (ax === 'y' && b.along === 'z') ? 94 : 300, h = ax === 'y' ? (b.along === 'z' ? 300 : 94) : 58;
  onFace(c, q, w, h, (k) => {
    if (end) k.drawImage(TEX.end, (rnd(500 + b.n) * 60) | 0, 0, 94, 58, 0, 0, w, h);
    else if (ax === 'y' && b.along === 'z') { k.save(); k.translate(w, 0); k.rotate(Math.PI / 2); k.drawImage(TEX.side, ox, oy, 300, 64, 0, 0, h, w); k.restore(); }
    else k.drawImage(TEX.side, ox, oy, 300, ax === 'y' ? 70 : 44, 0, 0, w, h);
  });
  const quad = () => { c.beginPath(); q.forEach((p, k) => (k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); };
  c.save(); quad(); c.clip();
  if (b.pulled) { c.globalCompositeOperation = 'multiply'; c.fillStyle = AC; c.fill(); c.globalCompositeOperation = 'screen'; c.fillStyle = alpha(AC, 0.18); c.fill(); c.globalCompositeOperation = 'source-over'; }
  // lambert + ambient
  const lit = 0.38 + 0.8 * Math.max(0, dot3(nOut, LIGHT));
  c.fillStyle = lit < 1 ? `rgba(12,6,2,${(1 - lit).toFixed(3)})` : `rgba(255,236,205,${((lit - 1) * 0.6).toFixed(3)})`; c.fill();
  c.restore();
  // contact shadow where the layers touch + a worn highlight on the top edge (face space, single pass)
  if (long) onFace1(c, q, 300, 58, (k, fw, fh) => {
    const gr = k.createLinearGradient(0, 0, 0, fh);
    gr.addColorStop(0, 'rgba(0,0,0,0.28)'); gr.addColorStop(0.18, 'rgba(0,0,0,0)'); gr.addColorStop(0.75, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.42)');
    k.fillStyle = gr; k.fillRect(0, 0, fw, fh);
    k.fillStyle = 'rgba(255,235,200,0.16)'; k.fillRect(0, 0, fw, 1.6);
  });
  if (dim) { c.save(); quad(); c.fillStyle = alpha(BG, dim); c.fill(); c.restore(); }
}

// the room: dark wall with a warm pool of light, a walnut table, the tower's shadow. view = [x, y, w, h] on screen.
function drawStage(c, cam, t, view = [0, 0, W, H], wire = false) {
  const [vx, vy, vw, vh] = view;
  c.save(); c.beginPath(); c.rect(vx, vy, vw, vh); c.clip();
  const top = cam.proj([0, LV * 0.6 + 1.5, -3]), base = cam.proj([0, 0, 0]);
  c.fillStyle = wire ? BG : '#0B0A09'; c.fillRect(vx, vy, vw, vh);
  if (!wire) {
    const R = Math.max(vw, vh) * 0.75, gr = c.createRadialGradient(top[0], (top[1] + base[1]) / 2, 0, top[0], (top[1] + base[1]) / 2, R);
    gr.addColorStop(0, 'rgba(70,52,38,0.55)'); gr.addColorStop(0.45, 'rgba(36,27,21,0.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = gr; c.fillRect(vx, vy, vw, vh);
  }
  // table plane (y = 0), clipped against the near plane in camera space
  const S = 16, poly = clipNear(cam, [[-S, 0, -S], [S, 0, -S], [S, 0, S], [-S, 0, S]]);
  if (poly.length > 2) {
    const path = () => { c.beginPath(); poly.forEach((p, k) => (k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); };
    path(); c.fillStyle = wire ? BG : '#2A1B12'; c.fill();
    c.save(); path(); c.clip();
    // planks run along z: seams + grain streaks, all in perspective
    const line = (a, b2, col, lw) => { const s2 = clipNearSeg(cam, a, b2); if (!s2) return; c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(s2[0][0], s2[0][1]); c.lineTo(s2[1][0], s2[1][1]); c.stroke(); };
    if (wire) {
      for (let k = -S; k <= S; k += 1) { line([k, 0, -S], [k, 0, S], alpha(AC, k % 4 === 0 ? 0.22 : 0.08), 1.5); line([-S, 0, k], [S, 0, k], alpha(AC, k % 4 === 0 ? 0.22 : 0.08), 1.5); }
    } else {
      for (let px = -S; px < S; px += 1.35) {
        const pk = Math.round(px * 10);
        for (let j = 0; j < 9; j++) {
          const x = px + 0.06 + rnd(pk * 31 + j) * 1.23, a = 0.05 + 0.12 * rnd(pk * 17 + j);
          line([x, 0, -S], [x + (rnd(pk + j * 7) - 0.5) * 0.3, 0, S], rnd(pk * 5 + j) > 0.5 ? `rgba(90,60,38,${a})` : `rgba(10,5,2,${a + 0.05})`, 1 + rnd(pk * 3 + j) * 2.5);
        }
        line([px, 0, -S], [px, 0, S], 'rgba(0,0,0,0.65)', 2.5);
      }
      // light pool on the table, falling off into the dark
      const g2 = c.createRadialGradient(base[0], base[1], 0, base[0], base[1], vw * 0.9);
      g2.addColorStop(0, 'rgba(255,214,160,0.16)'); g2.addColorStop(0.5, 'rgba(0,0,0,0.25)'); g2.addColorStop(1, 'rgba(0,0,0,0.85)');
      c.fillStyle = g2; c.fillRect(vx, vy, vw, vh);
      // tower shadow, thrown away from the light (soft) + tight contact shadow
      const sh = (dx, dz, sp) => clipNear(cam, [[-1.5 - sp + dx, 0, -1.5 - sp + dz], [1.5 + sp + dx, 0, -1.5 - sp + dz], [1.5 + sp + dx, 0, 1.5 + sp + dz], [-1.5 - sp + dx, 0, 1.5 + sp + dz]]);
      c.filter = 'blur(26px)'; c.fillStyle = 'rgba(0,0,0,0.75)';
      let sp2 = sh(-1.6, -0.9, 0.5); c.beginPath(); sp2.forEach((p, k) => (k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.fill();
      c.filter = 'blur(6px)'; c.fillStyle = 'rgba(0,0,0,0.85)';
      sp2 = sh(0, 0, 0.05); c.beginPath(); sp2.forEach((p, k) => (k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.fill();
      c.filter = 'none';
    }
    c.restore();
    // the table's far edge melts into the wall
    if (!wire) {
      const hz = cam.proj([0, 0, -S]);
      const g3 = c.createLinearGradient(0, hz[1] - 40, 0, hz[1] + 220);
      g3.addColorStop(0, 'rgba(11,10,9,1)'); g3.addColorStop(1, 'rgba(11,10,9,0)');
      c.fillStyle = g3; c.fillRect(vx, hz[1] - 40, vw, 260);
    }
  }
  c.restore();
}
function camSpace(cam, p) { const v = sub3(p, cam.pos); return [dot3(v, cam.r), dot3(v, cam.u), dot3(v, cam.f)]; }
const projCS = (cam, v) => [cam.cx + cam.fl * v[0] / v[2], cam.cy - cam.fl * v[1] / v[2]];
function clipNear(cam, pts, zn = 0.3) {
  const v = pts.map((p) => camSpace(cam, p)), out = [];
  for (let i = 0; i < v.length; i++) {
    const a = v[i], b = v[(i + 1) % v.length], ia = a[2] > zn, ib = b[2] > zn;
    if (ia) out.push(a);
    if (ia !== ib) { const u = (zn - a[2]) / (b[2] - a[2]); out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, zn]); }
  }
  return out.map((p) => projCS(cam, p));
}
function clipNearSeg(cam, a, b, zn = 0.3) {
  let A = camSpace(cam, a), Bv = camSpace(cam, b);
  if (A[2] <= zn && Bv[2] <= zn) return null;
  if (A[2] < zn) { const u = (zn - A[2]) / (Bv[2] - A[2]); A = A.map((x, i) => x + (Bv[i] - x) * u); }
  if (Bv[2] < zn) { const u = (zn - Bv[2]) / (A[2] - Bv[2]); Bv = Bv.map((x, i) => x + (A[i] - x) * u); }
  return [projCS(cam, A), projCS(cam, Bv)];
}
function grain(c, t, a = 0.06) {
  c.save(); c.globalAlpha = a; c.globalCompositeOperation = 'overlay'; c.imageSmoothingEnabled = false;
  c.drawImage(TEX.grain[Math.floor(t * FPS) % 3], 0, 0, W, H); c.restore();
}

// opts: wire (0..1 per screen y via fn), label(b) override, scan
function drawTower(c, cam, t, opts = {}) {
  const boxes = towerBoxes(t);
  const depth = (b) => { const d = sub3(local(b, 0, 0, 0), cam.pos); return Math.hypot(d[0], d[1], d[2]); };
  // layers are slabs: paint the ones vertically farthest from the camera first (below it bottom-up, above it top-down)
  const ly = (b) => Math.abs(b.lv * 0.6 + 0.3 - cam.pos[1]);
  boxes.sort((a, b) => (a.lv !== b.lv ? ly(b) - ly(a) : depth(b) - depth(a)));
  const wireY = opts.wireY; // screen y: below it, wireframe
  for (const b of boxes) {
    for (const [ax, s] of FACES) {
      const q3 = faceCorners(b, ax, s);
      const ctr = q3.reduce((a, p) => [a[0] + p[0] / 4, a[1] + p[1] / 4, a[2] + p[2] / 4], [0, 0, 0]);
      const nrm = norm3(cross3(sub3(q3[1], q3[0]), sub3(q3[3], q3[0])));
      // cross(right, down) points into the box for this winding
      if (dot3(nrm, sub3(cam.pos, ctr)) >= 0) continue;
      const q = q3.map((p) => cam.proj(p));
      if (q.some((p) => p[2] <= 0.1)) continue;
      const path = () => { c.beginPath(); q.forEach((p, k) => (k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); };
      const solid = () => {
        woodFace(c, b, ax, s, q, [-nrm[0], -nrm[1], -nrm[2]], b.pulled ? 0 : opts.dim || 0);
        path(); c.lineWidth = Math.max(1, cam.fl / depth(b) * 0.012); c.strokeStyle = 'rgba(20,10,4,0.6)'; c.lineJoin = 'round'; c.stroke();
        const long = (ax === 'z' && b.along === 'x') || (ax === 'x' && b.along === 'z');
        const px = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]);
        if (long && px > 60) onFace1(c, q, 300, 58, (k, w, h) => (opts.label ? opts.label(k, b, w, h) : defaultLabel(k, b, w, h)));
      };
      const wire = () => { path(); c.lineWidth = b.pulled ? 3 : 2; c.strokeStyle = b.pulled ? AC : alpha(AC, 0.55); c.stroke(); };
      if (wireY === undefined) solid();
      else {
        c.save(); c.beginPath(); c.rect(-10, -1e4, W + 20, wireY + 1e4); c.clip(); solid(); c.restore();
        c.save(); c.beginPath(); c.rect(-10, wireY, W + 20, 2e4); c.clip(); wire(); c.restore();
      }
    }
  }
  return boxes;
}
function defaultLabel(c, b, w, h) {
  ufont(c, 26);
  // stamped into the wood
  c.fillStyle = b.pulled ? 'rgba(4,28,12,0.75)' : 'rgba(58,32,14,0.62)';
  c.textBaseline = 'middle';
  c.fillText(b.tag, 18, h / 2 + 1);
  c.textBaseline = 'alphabetic';
}

// ---------- type ----------
const dfont = (c, px) => { c.font = `600 ${px}px Disp`; };
const ufont = (c, px) => { c.font = `500 ${px}px UIF`; };
function spaced(c, s, x, y, sp) { for (const ch of s) { c.fillText(ch, x, y); x += c.measureText(ch).width + sp; } return x; }
const spacedW = (c, s, sp) => [...s].reduce((a, ch) => a + c.measureText(ch).width + sp, 0);

// captions: "*palavra*" = cor de destaque
const FALAS = [
  ['fala1', 'Você ficou *sete segundos* olhando uma torre cair.', 7.2, 9.4],
  ['fala2', 'Uma torre que *nem existe.*', 9.6, 10.9],
  ['fala3', 'É só *código.*', 11.2, 12.1],
  ['fala4', 'E você ainda tá *esperando* ela cair.', 13.92, 15.4],
  ['fala5', 'Agora imagina que essa torre fosse *o seu site.*', 15.9, 18.0],
  ['fala6', 'É isso que eu faço: sites que ninguém consegue *passar reto.*', 18.4, 21.1],
  ['fala7', 'E que *não quebram.*', 22.1, 23.1],
].map(([k, s, a, b]) => ({ text: cv_(k, s), t0: cn_(k + 'Inicio', a), t1: cn_(k + 'Inicio', a) + (b - a) }));
const CAP = { x: 80, y: cn_('legendaY', 1500), px: cn_('legendaTamanho', 68), w: 920 };
const capCache = new Map();
function capLayout(c, text) {
  if (capCache.has(text)) return capCache.get(text);
  dfont(c, CAP.px);
  const words = []; let acc = false;
  for (const raw of text.split(/\s+/).filter(Boolean)) {
    const open = raw.startsWith('*'), close = raw.endsWith('*') || raw.replace(/[.,:!?]+$/, '').endsWith('*');
    if (open) acc = true;
    const s = raw.replace(/\*/g, '');
    words.push({ s, acc });
    if (close) acc = false;
  }
  const sp = c.measureText(' ').width, lh = CAP.px * 1.18;
  let x = 0, line = 0;
  for (const w of words) { w.w = c.measureText(w.s).width; if (x > 0 && x + w.w > CAP.w) { x = 0; line++; } w.x = x; w.line = line; x += w.w + sp; }
  const L = { words, lh, lines: line + 1 };
  capCache.set(text, L);
  return L;
}
function captions(c, t) {
  for (let k = 0; k < FALAS.length; k++) {
    const F = FALAS[k], next = FALAS[k + 1];
    const off = Math.min(next ? next.t0 : Infinity, F.t1 + 1.1, F.t0 < T.feed && F.t1 + 1.1 > T.feed ? T.feed : Infinity, F.t0 < T.sig && F.t1 + 1.1 > T.sig ? T.sig : Infinity);
    if (t < F.t0 || t >= off) continue;
    const L = capLayout(c, F.text), n = L.words.length;
    dfont(c, CAP.px);
    L.words.forEach((w, i) => {
      const ta = F.t0 + (i / n) * (F.t1 - F.t0);
      if (t < ta) return;
      const e = E.outCubic(ramp(t, ta, ta + 0.14));
      const y = CAP.y + w.line * L.lh;
      c.save(); c.beginPath(); c.rect(CAP.x + w.x - 10, y - CAP.px - 4, w.w + 20, CAP.px * 1.4); c.clip();
      const yy = y + (1 - e) * CAP.px * 0.9;
      c.lineWidth = 14; c.lineJoin = 'round'; c.strokeStyle = BG; c.strokeText(w.s, CAP.x + w.x, yy);
      c.fillStyle = w.acc ? AC : INK;
      c.fillText(w.s, CAP.x + w.x, yy);
      c.restore();
    });
  }
}

// ---------- cursor ----------
const ARROW = [[0, 0], [0, 38], [9.5, 29.5], [16, 44], [22.5, 41], [16, 27.5], [28, 27.5]];
function cursor(c, x, y, s = 1.9, press = 0) {
  c.save(); c.translate(x, y); c.scale(s * (1 - 0.12 * press), s * (1 - 0.12 * press));
  c.beginPath(); ARROW.forEach((p, k) => (k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath();
  c.fillStyle = '#FFFFFF'; c.fill(); c.lineWidth = 2.2; c.lineJoin = 'round'; c.strokeStyle = '#000000'; c.stroke();
  c.restore();
}

// ---------- counter ----------
function countAt(t) {
  if (t < T.rev) return Math.round(lerp(C0, 290, Math.pow(t / T.rev, 0.85)));
  if (t < T.mir + 0.2) return Math.round(lerp(290, CFREEZE, E.outExpo(ramp(t, T.rev, T.rev + 0.6))));
  return CFREEZE - 1;
}
function counter(c, t) {
  const shrink = E.inOutCubic(ramp(t, T.wireIn - 0.3, T.wireIn + 0.2)) * (1 - E.inOutCubic(ramp(t, T.wireOut, T.mir)));
  const px = lerp(300, 110, shrink), y = lerp(560, 340, shrink);
  ufont(c, 30); c.fillStyle = alpha(INK, 0.75);
  spaced(c, cv_('rotuloContagem', 'MS ATÉ O LAYOUT QUEBRAR'), 80, 230, 3);
  // time watched, right-aligned on the label row
  if (t >= B(6)) {
    const s = `ASSISTINDO ${String(Math.floor(t)).padStart(2, '0')}.${Math.floor((t % 1) * 10)}s`;
    const hot = t >= T.rev && t < B(19.5);
    ufont(c, 30); c.fillStyle = hot ? AC : alpha(INK, 0.5);
    const w = spacedW(c, s, 3);
    spaced(c, s, 1000 - w, 230, 3);
  }
  dfont(c, px);
  c.save(); c.shadowColor = 'rgba(0,0,0,0.7)'; c.shadowBlur = 40; c.shadowOffsetY = 6;
  c.fillStyle = countAt(t) < 500 && t < T.rev ? AC : INK;
  const v = String(countAt(t)).padStart(4, '0');
  // tabular: fixed cell per digit so the number does not jitter
  const cell = px * 0.62;
  for (let k = 0; k < 4; k++) { const ch = v[k], w = c.measureText(ch).width; c.fillText(ch, 74 + k * cell + (cell - w) / 2, y); }
  c.restore();
}

// ---------- code panel (the tower is code) ----------
const CODE = [
  ['// a torre inteira:', 0],
  ['for (let n = 0; n < 14; n++)', 1],
  ['  for (let i = 0; i < 3; i++)', 1],
  ['    bloco(n, i);', 1],
  [`puxar(bloco(4, 2), t);`, 2],
];
function codePanel(c, t) {
  if (t < T.code || t >= T.wireOut + 0.3) return;
  ufont(c, 34);
  let ch = Math.floor((t - T.code) * 34);
  CODE.forEach(([s, kind], i) => {
    const y = 450 + i * 50;
    const n = clamp(ch, 0, s.length); ch -= s.length + 3;
    if (n <= 0) return;
    const hot = kind === 2 && t >= T.only;
    if (hot) { c.fillStyle = alpha(AC, 0.16); c.fillRect(70, y - 36, c.measureText(s).width + 20, 48); }
    c.fillStyle = kind === 0 ? alpha(INK, 0.45) : hot ? AC : INK;
    c.fillText(s.slice(0, n), 80, y);
    if (n < s.length) { c.fillStyle = AC; c.fillRect(80 + c.measureText(s.slice(0, n)).width + 3, y - 30, 18, 38); }
  });
}

// ---------- dust from the slot ----------
function dust(c, cam, t) {
  if (t >= T.rev + 1) return;
  for (let k = 1; k <= 14; k++) {
    const t0 = B(k) + 0.05;
    for (let j = 0; j < 5; j++) {
      const d = t - t0 - j * 0.03; if (d < 0 || d > 0.9) continue;
      const s = 500 + k * 13 + j;
      const x0 = 1.5 + 0.05, y0 = PULL_LV * 0.6 + 0.1 + rnd(s) * 0.4, z0 = 0.55 + rnd(s + 1) * 0.4;
      const p = cam.proj([x0 + (0.2 + rnd(s + 2) * 0.5) * d, y0 + 0.6 * d - 4.9 * d * d, z0 + (rnd(s + 3) - 0.3) * 0.4 * d]);
      const sz = (3 + rnd(s + 4) * 5) * (1 - d / 0.9);
      c.fillStyle = 'rgba(232,204,160,0.75)';
      c.fillRect(p[0] - sz / 2, p[1] - sz / 2, sz, sz);
    }
  }
}

// ---------- shots ----------
function towerCam(t) {
  const hx = 0.03 * wob(t * 0.7, 21), hy = 0.03 * wob(t * 0.8, 24);
  if (t < T.cut1) {
    const u = E.inOutSine(ramp(t, 0, T.cut1));
    return camera({ tg: [0.3, 4.2, 0], yaw: 0.62, pitch: 0.2, dist: lerp(13.6, 12.4, u), fl: 1600, cx: 540, cy: 1110 });
  }
  if (t < T.rev) {
    const u = ramp(t, T.cut1, T.rev);
    const j = Math.exp(-Math.max(0, t - T.slip) * 6) * (t > T.slip ? 1 : 0) * Math.sin(TAU * 5 * (t - T.slip));
    return camera({ tg: [0.8 + hx + 0.08 * j, lerp(4.6, 4.0, u) + hy + 0.06 * j, 0.3], yaw: lerp(0.38, 0.72, E.inOutSine(u)), pitch: lerp(0.24, 0.12, u), dist: lerp(10.4, 8.2, E.inOutSine(u)), fl: 1600, cx: 520, cy: lerp(1330, 1460, u) });
  }
  if (t < T.feed) {
    const u = E.inOutCubic(ramp(t, T.rev - 0.45, T.rev + 0.55)), m = E.inOutCubic(ramp(t, T.mir - 0.2, T.mir + 1.2));
    return camera({ tg: [0.5 + hx, lerp(4.3, 4.2, u), lerp(0.3, 0, u)], yaw: lerp(0.6, 0.86, ramp(t, T.rev, T.mir)), pitch: lerp(0.17, 0.22, u),
      dist: lerp(lerp(7.4, 21, u), 16, m), fl: 1600, cx: lerp(520, 640, u), cy: lerp(1320, 1130, u) - 85 * m });
  }
  // signature: close on the block, then frontal push into its face
  const u = E.inOutCubic(ramp(t, T.face, T.face + 1.25)), o = E.inOutCubic(ramp(t, B(51.5), B(54.5)));
  const bz = PULL_I - 1 + 0.47; // block front face z
  return camera({ tg: [lerp(0.9, 0, u) + hx * (1 - u), lerp(lerp(3.6, PULL_LV * 0.6 + 0.3, u), 4.2, o) + hy * (1 - u), lerp(lerp(0.6, bz, u), 0, o)], yaw: lerp(0.58, 0.0, u) + 0.35 * o, pitch: lerp(0.18, 0.04, u) + 0.14 * o,
    dist: lerp(lerp(8.4, 5.6, u), 8.6, o), fl: 1600, cx: 540, cy: lerp(lerp(1150, 860, u), 820, o) });
}

function sceneTower(c, t) {
  const cam = towerCam(t);
  let wireY;
  if (t >= T.wireIn && t < T.mir) {
    const up = E.inOutCubic(ramp(t, T.wireIn, T.wireIn + 0.96)), down = E.inOutCubic(ramp(t, T.wireOut, T.mir));
    wireY = lerp(lerp(1600, 520, up), 1600, down);
  }
  if (wireY === undefined) drawStage(c, cam, t);
  else { drawStage(c, cam, t, [0, 0, W, wireY]); drawStage(c, cam, t, [0, wireY, W, H - wireY], true); }
  const dim = t >= T.sig ? 0.5 * E.inOutCubic(ramp(t, T.word, T.word + 0.6)) : 0;
  const boxes = drawTower(c, cam, t, { wireY, dim, label: t >= T.sig ? sigLabel(t, dim) : null });
  if (wireY !== undefined) { c.save(); c.beginPath(); c.rect(0, wireY, W, H); c.clip(); measures(c, cam, t); c.restore(); }
  if (wireY !== undefined && wireY < 1590 && wireY > 530) { c.fillStyle = AC; c.fillRect(0, wireY - 1.5, W, 3); }
  dust(c, cam, t);
  // cursor grips the pulled block's outer end
  const pb = boxes.find((b) => b.pulled);
  const grip = cam.proj(local(pb, 1, 0.1, 0.5));
  if (t < T.sig + 0.5) {
    const away = E.inCubic(ramp(t, T.letGo, T.letGo + 0.4));
    const tug = Math.exp(-Math.max(0, (t - T.mir - 0.15)) * 8) * (t > T.mir ? 1 : 0);
    if (t < T.sig || away < 1) cursor(c, grip[0] - 6 + away * 260 + tug * 10, grip[1] - 10 + away * 380, 1.9, t < T.letGo ? 1 : 0);
  }
  return cam;
}

// ---------- measuring overlay in the wireframe (ruler, dimension, lean gauge, readouts) ----------
function tagText(c, s, x, y, col = AC, px = 24, align = 'left') {
  ufont(c, px); const w = c.measureText(s).width, X = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
  c.fillStyle = BG; c.fillRect(X - 6, y - px * 0.9, w + 12, px * 1.25);
  c.fillStyle = col; c.fillText(s, X, y);
}
function measures(c, cam, t) {
  c.lineWidth = 2; c.strokeStyle = INK; c.lineCap = 'butt';
  const seg = (a, b) => { c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); };
  // 1. vertical ruler along the front-left edge, grows from the base, a tick per level
  if (t >= T.ruler) {
    const g = E.outCubic(ramp(t, T.ruler, T.ruler + 0.7)), top = LV * 0.6 * g;
    const at = (y) => cam.proj([-2.1, y, 1.5]);
    c.strokeStyle = alpha(INK, 0.9); seg(at(0), at(top));
    for (let k = 0; k <= LV; k++) {
      const y = k * 0.6; if (y > top + 1e-6) break;
      const p = at(y), len = k % 5 === 0 ? 30 : 16;
      seg([p[0] - len, p[1]], [p[0], p[1]]);
      if (k % 5 === 0) tagText(c, String(k * 60), p[0] - len - 8, p[1] + 8, alpha(INK, 0.8), 22, 'right');
    }
    if (g >= 1) { const p = at(LV * 0.6); tagText(c, 'h 840px · 14 níveis', p[0] - 30, p[1] - 22, AC, 24); }
  }
  // 2. dimension line on the pulled block: how far it is out
  if (t >= T.dim) {
    const g = E.outCubic(ramp(t, T.dim, T.dim + 0.45)), pull = pullAt(t), y = PULL_LV * 0.6 + 0.9, z = 1.5;
    const a = cam.proj([1.5, y, z]), b = cam.proj([1.5 + pull * g, y, z]);
    c.strokeStyle = AC; seg(a, b);
    for (const p of [a, b]) seg([p[0], p[1] - 14], [p[0], p[1] + 14]);
    seg(a, cam.proj([1.5, y - 0.6, z])); seg(b, cam.proj([1.5 + pull * g, y - 0.6, z]));
    if (g >= 1) tagText(c, `Δx ${(pull * 100).toFixed(0)}px · ${Math.round(pull / 3 * 100)}% fora`, (a[0] + b[0]) / 2, a[1] - 22, AC, 24, 'center');
  }
  // 3. lean gauge on top: plumb line, leaning line (×8 so it reads), arc and live angle
  if (t >= T.gauge) {
    const g = E.outBack(ramp(t, T.gauge, T.gauge + 0.4), 1.2), lean = leanAt(t)[0];
    const o = cam.proj([0, LV * 0.6 + 0.15, 0]), R = 105 * g, ang = clamp(-lean * 8, -0.6, 0.6);
    c.save(); c.setLineDash([8, 8]); c.strokeStyle = alpha(INK, 0.6); seg(o, [o[0], o[1] - R]); c.restore();
    c.strokeStyle = AC; seg(o, [o[0] + Math.sin(ang) * R, o[1] - Math.cos(ang) * R]);
    c.beginPath(); c.arc(o[0], o[1], R * 0.6, -Math.PI / 2, -Math.PI / 2 + ang, ang < 0); c.stroke();
    if (g > 0.9) tagText(c, `θ ${(Math.abs(lean) * 180 / Math.PI).toFixed(2)}°`, o[0] + 26, o[1] - R * 0.7, AC, 26);
  }
  // 4. readouts, right column, one row at a time
  if (t >= T.read) {
    const pull = pullAt(t), stab = clamp(1 - pull / 2.6, 0.05, 1);
    const rows = [['NÓS', String(blocksLeft(t))], ['FPS', String(FPS)], ['ESTABILIDADE', null]];
    rows.forEach(([k, v], i) => {
      const ta = T.read + i * 0.22; if (t < ta) return;
      const y = 580 + i * 50;
      tagText(c, k, 760, y, alpha(INK, 0.7), 24);
      if (v) tagText(c, v, 1010, y, INK, 24, 'right');
      else {
        // 10-segment bar; the last lit one blinks on the beat
        const lit = Math.round(stab * 10), blink = Math.floor((t - B(0)) / (P / 2)) % 2 === 0;
        for (let s = 0; s < 10; s++) {
          c.fillStyle = s < lit - 1 || (s === lit - 1 && blink) ? (s < 3 ? AC : INK) : alpha(INK, 0.15);
          c.fillRect(760 + s * 25, y + 14, 19, 22);
        }
      }
    });
  }
}

function sigLabel(t, dim) {
  return (c, b, w, h) => {
    if (!b.pulled) { c.globalAlpha = 1 - dim; defaultLabel(c, b, w, h); c.globalAlpha = 1; return; }
    const u = E.inOutCubic(ramp(t, T.word, T.word + 0.4));
    c.save(); c.translate(0, -u * h);
    defaultLabel(c, b, w, h);
    c.restore();
    if (u <= 0) return;
    dfont(c, 34); c.fillStyle = BG; c.textBaseline = 'middle';
    const s = cv_('marca', 'pedroborela.dev'), sw = c.measureText(s).width;
    c.fillText(s, (w - sw) / 2, h / 2 + 2 + (1 - u) * h);
    c.textBaseline = 'alphabetic';
  };
}

// ---------- feed (phone) ----------
const PH = { x: 240, y: 150, w: 600, h: 1260, r: 78, in: 18 };
const POST = 900, TOWER_POST = 3;
function feedScroll(t) {
  const target = TOWER_POST * POST - 150;
  const u = ramp(t, T.feed, T.stop);
  let s = target * (1 - Math.pow(1 - u, 3.2));
  // over-scroll then settle
  s += 60 * Math.exp(-Math.max(0, t - T.stop) * 7) * Math.sin(TAU * 1.4 * Math.max(0, t - T.stop)) * (t > T.stop ? 1 : 0);
  // two tries to scroll past, both spring back
  for (const [ta, a] of [[T.try1, 180], [T.try2, 300]]) {
    const d = t - ta; if (d < 0) continue;
    s += d < 0.28 ? a * E.outCubic(d / 0.28) : a * Math.exp(-(d - 0.28) * 9) * Math.cos(TAU * 1.1 * (d - 0.28));
  }
  return s;
}
function sceneFeed(c, t) {
  const sx = PH.x + PH.in, sy = PH.y + PH.in, sw = PH.w - PH.in * 2, sh = PH.h - PH.in * 2;
  // phone body
  c.fillStyle = mix(BG, INK, 0.1); rr(c, PH.x, PH.y, PH.w, PH.h, PH.r); c.fill();
  c.fillStyle = mix(BG, '#000000', 0.5); rr(c, sx, sy, sw, sh, PH.r - PH.in); c.fill();
  c.save(); rr(c, sx, sy, sw, sh, PH.r - PH.in); c.clip();
  const s = feedScroll(t);
  for (let k = 0; k < 6; k++) {
    const y = sy + 90 + k * POST - s;
    if (y > sy + sh || y + POST < sy) continue;
    // header
    c.fillStyle = mix(BG, INK, 0.22); c.beginPath(); c.arc(sx + 50, y + 36, 24, 0, TAU); c.fill();
    c.fillStyle = mix(BG, INK, 0.18); rr(c, sx + 90, y + 24, 150 + rnd(k) * 80, 22, 11); c.fill();
    const my = y + 76, mh = 640;
    if (k === TOWER_POST) towerPost(c, t, sx, my, sw, mh);
    else placeholder(c, k, sx, my, sw, mh);
    c.fillStyle = mix(BG, INK, 0.16);
    for (let j = 0; j < 3; j++) { c.beginPath(); c.arc(sx + 44 + j * 60, my + mh + 50, 16, 0, TAU); c.fill(); }
    rr(c, sx + 28, my + mh + 92, sw * 0.7, 18, 9); c.fill();
    rr(c, sx + 28, my + mh + 124, sw * 0.45, 18, 9); c.fill();
  }
  c.restore();
}
function placeholder(c, k, x, y, w, h) {
  const tones = [0.07, 0.11, 0.09, 0, 0.13, 0.08];
  c.fillStyle = mix(BG, INK, tones[k]); c.fillRect(x, y, w, h);
  c.fillStyle = mix(BG, INK, tones[k] + 0.06);
  if (k % 2 === 0) { c.beginPath(); c.arc(x + w * (0.3 + rnd(k + 9) * 0.4), y + h * 0.45, 120 + rnd(k) * 60, 0, TAU); c.fill(); }
  else { c.fillRect(x + 60, y + h - 260, w - 120, 180); c.fillRect(x + 120, y + 120, w - 240, 160); }
}
function towerPost(c, t, x, y, w, h) {
  c.fillStyle = BG; c.fillRect(x, y, w, h);
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  const cam = camera({ tg: [0.3, 4.2, 0], yaw: 0.62 + 0.25 * ramp(t, T.feed, T.sig), pitch: 0.2, dist: 17, fl: 1050, cx: x + w / 2, cy: y + h / 2 + 40 });
  drawStage(c, cam, t, [x, y, w, h]);
  drawTower(c, cam, t, {});
  const pb = towerBoxes(t).find((b) => b.pulled), g = cam.proj(local(pb, 1, 0.1, 0.5));
  cursor(c, g[0] - 3, g[1] - 4, 1.2, 1);
  // browser bar
  c.fillStyle = mix(BG, INK, 0.12); rr(c, x + 20, y + 18, w - 40, 52, 26); c.fill();
  ufont(c, 24); c.fillStyle = INK;
  const url = cv_('urlCliente', 'suamarca.com.br'), n = clamp(Math.floor((t - T.feed - 0.4) * 14), 0, url.length);
  c.fillText(url.slice(0, n), x + 46, y + 53);
  // time on page
  if (t >= T.stop) {
    const s = t - T.stop;
    const txt = `tempo na página 00:${String(Math.floor(s)).padStart(2, '0')}`;
    ufont(c, 24); c.fillStyle = s > 2.4 ? AC : alpha(INK, 0.7);
    c.fillText(txt, x + 26, y + h - 26);
  }
  c.restore();
}
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }

// ---------- signature tagline ----------
function sigText(c, t) {
  if (t < T.tag) return;
  ufont(c, 40);
  const s = cv_('assinatura', 'sites que ninguém passa reto'), n = clamp(Math.floor((t - T.tag) * 26), 0, s.length);
  const w = c.measureText(s).width;
  const ty = lerp(1120, 1560, E.inOutCubic(ramp(t, B(51.5), B(54.5))));
  c.fillStyle = INK; c.fillText(s.slice(0, n), (W - w) / 2, ty);
  if (n < s.length || Math.floor(t / (P / 2)) % 2 === 0) { c.fillStyle = AC; c.fillRect((W - w) / 2 + c.measureText(s.slice(0, n)).width + 4, ty - 32, 20, 40); }
}

// ---------- CTA ----------
function sceneCta(c, t) {
  // the viewer's tower, small, swaying
  const cam = camera({ tg: [0, 4.2, 0], yaw: 0.62 + 0.15 * ramp(t, T.cta, DUR), pitch: 0.2, dist: 15, fl: 1600, cx: 760, cy: 1440 });
  drawStage(c, cam, t);
  drawTower(c, cam, t, {});
  const lines = String(cv_('ctaTitulo', 'O seu site tá|*balançando?*')).split('|');
  dfont(c, 128);
  lines.forEach((raw, i) => {
    const acc = raw.startsWith('*'), s = raw.replace(/\*/g, '');
    const ta = T.cta + i * 0.3, e = E.outCubic(ramp(t, ta, ta + 0.3));
    if (e <= 0) return;
    const y = 470 + i * 150;
    c.save(); c.beginPath(); c.rect(60, y - 128, 1000, 168); c.clip();
    c.fillStyle = acc ? AC : INK;
    // the accent line sways like the tower until the click
    const sway = acc && t < T.click ? 6 * Math.sin(TAU * 0.9 * (t - T.cta)) * E.outCubic(ramp(t, T.cta, T.cta + 1.5)) : 0;
    c.translate(80, y + (1 - e) * 140); c.rotate(sway * 0.004);
    c.fillText(s, 0, 0);
    c.restore();
  });
  if (t >= T.pill) {
    const e = E.outBack(ramp(t, T.pill, T.pill + 0.35), 1.3);
    const press = Math.exp(-Math.max(0, t - T.click) * 10) * (t >= T.click ? 1 : 0);
    ufont(c, 36); c.fillStyle = alpha(INK, 0.75);
    spaced(c, cv_('ctaLinha', 'LINK NA BIO'), 84, 820, 3);
    dfont(c, 66);
    const s = cv_('marca', 'pedroborela.dev'), sw = c.measureText(s).width;
    c.save(); c.translate(80, 860); c.scale(e * (1 - 0.05 * press), e * (1 - 0.05 * press));
    c.fillStyle = AC; rr(c, 0, 0, sw + 80, 112, 56); c.fill();
    c.fillStyle = BG; c.fillText(s, 40, 79);
    c.restore();
    // cursor travels in and clicks
    const u = E.inOutCubic(ramp(t, T.click - 0.6, T.click));
    if (t >= T.click - 0.6) cursor(c, lerp(1120, 80 + sw * 0.7, u), lerp(1500, 940, u), 1.9, press);
  }
}

// ---------- frame ----------
const cv = document.getElementById('film');
cv.width = W; cv.height = H;
const ctx = cv.getContext('2d', { alpha: false });

function render(t) {
  t = clamp(t, 0, DUR - 1e-6);
  const c = ctx;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = BG; c.fillRect(0, 0, W, H);
  if (t < T.feed || (t >= T.sig && t < T.cta)) {
    sceneTower(c, t);
    if (t < T.feed) { counter(c, t); codePanel(c, t); }
    else sigText(c, t);
  } else if (t < T.sig) sceneFeed(c, t);
  else sceneCta(c, t);
  grain(c, t);
  if (cv_('legendas', true) !== false) captions(c, t);
}

window.seek = (t) => render(t);
window.ready = document.fonts.load('600 40px Disp').then(() => document.fonts.load('500 40px UIF')).then(() => document.fonts.ready).then(() => { buildTextures(); render(0); });
window.DUR = DUR; window.FPS = FPS;

// preview: /?play, click to start
if (/[?&]play/.test(location.search)) {
  document.body.classList.add('play');
  const audio = new Audio('out/mix.wav');
  cv.addEventListener('click', () => { audio.currentTime = 0; audio.play(); });
  const loop = () => { if (!audio.paused) render(audio.currentTime); requestAnimationFrame(loop); };
  window.ready.then(loop);
}
})();
