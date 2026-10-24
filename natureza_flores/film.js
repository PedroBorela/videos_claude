// "Muito Além das Flores" — Natureza em Flores, 9:16.
// Every frame is a pure function of time: window.seek(t) paints frame t.
// No transitions, timers or carried state. Seeded noise only (mulberry32).
(() => {
'use strict';
const W = 1080, H = 1920, FPS = 60, DUR = 30;
// brand palette: the two symbol colours + paper and ink
const OR = '#F08D1C', GR = '#247C30', GRD = '#15441D', CREAM = '#FBF4E8', INK = '#163A1E';
const BEATS = window.BEATS || { offset: 0, period: 0.5 };
const P = BEATS.period;
const B = (i) => BEATS.offset + i * P;
const TAU = Math.PI * 2;

const cv = document.getElementById('c');
cv.width = W; cv.height = H;
const out = cv.getContext('2d', { alpha: false });
const mk = (w = W, h = H) => { const k = document.createElement('canvas'); k.width = w; k.height = h; return k; };
const work = mk(), ctx = work.getContext('2d', { alpha: false });

// ---------- math ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, u) => a + (b - a) * u;
const ramp = (t, a, b) => clamp((t - a) / (b - a));
const E = {
  outExpo: (u) => (u >= 1 ? 1 : 1 - Math.pow(2, -10 * u)),
  inExpo: (u) => (u <= 0 ? 0 : Math.pow(2, 10 * u - 10)),
  inOutExpo: (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u < 0.5 ? Math.pow(2, 20 * u - 10) / 2 : (2 - Math.pow(2, -20 * u + 10)) / 2),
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
const decay = (t, t0, k) => (t < t0 ? 0 : Math.exp(-(t - t0) * k));

// ---------- assets ----------
const IM = {};
const KEYS = ['rosa', 'rosas', 'campo', 'importadas', 'girassois', 'orquideas', 'vasos', 'chocolates', 'pelucias', 'cestas', 'noiva',
  'arranjos', 'montagem', 'entrega', 'casa', 'coracao', 'vangogh', 'teamo', 'lirios', 'loja', 'coloridas', 'macro', 'mix', 'fachada', 'azuis', 'girassol2'];
const load = (k, src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => { IM[k] = i; res(); }; i.onerror = () => rej(new Error(src)); i.src = src; });
const LOADS = [...KEYS.map((k) => load(k, `assets/img/${k}.jpg`)),
  ...['sym_or', 'sym_gr', 'logo', 'wc_girassol', 'wc_rosa', 'wc_tulipa'].map((k) => load(k, `assets/${k}.png`))];
// focal point (0..1) per photo for cover-cropping
const FOC = { rosa: [0.5, 0.36], rosas: [0.5, 0.42], campo: [0.5, 0.42], importadas: [0.5, 0.58], girassois: [0.5, 0.62],
  orquideas: [0.5, 0.33], vasos: [0.45, 0.4], chocolates: [0.5, 0.5], pelucias: [0.5, 0.42], cestas: [0.5, 0.55], noiva: [0.38, 0.55],
  arranjos: [0.5, 0.42], montagem: [0.48, 0.48], entrega: [0.45, 0.3], casa: [0.5, 0.56], macro: [0.55, 0.5], loja: [0.5, 0.5], fachada: [0.5, 0.48] };
// logo geometry (assets/meta.json): 2400×982, symbol box inside it
const LOGO = { w: 2400, h: 982, sym: [42, 481, 509, 948] };

// ---------- drawing helpers ----------
function cover(c, k, x, y, w, h, z = 1, dx = 0, dy = 0) {
  const img = IM[k]; const [fx, fy] = FOC[k] || [0.5, 0.5];
  const s = Math.max(w / img.width, h / img.height) * z, dw = img.width * s, dh = img.height * s;
  const ox = clamp(x + w / 2 - fx * dw, x + w - dw, x) + dx, oy = clamp(y + h / 2 - fy * dh, y + h - dh, y) + dy;
  c.drawImage(img, ox, oy, dw, dh);
}
const bg = (c, col) => { c.fillStyle = col; c.fillRect(-4e4, -4e4, 8e4, 8e4); };
function setFont(c, px, w = 600, it = false, ui = false, ls = 0) {
  c.font = `${it ? 'italic ' : ''}${w} ${px}px ${ui ? 'UIF' : 'Disp'}`;
  c.letterSpacing = `${ls}px`;
}
const measure = (c, s, px, w, it, ui, ls) => { setFont(c, px, w, it, ui, ls); return c.measureText(s).width; };
const fit = (c, s, maxW, maxPx, w = 600, it = true) => Math.min(maxPx, (100 * maxW) / measure(c, s, 100, w, it));

// Text whose letters rise out of a mask at the baseline (and leave upwards after t1).
function rise(c, s, x, y, px, col, t, t0, o = {}) {
  const { w = 600, it = false, ui = false, stag = 0.03, dur = 0.42, t1 = Infinity, ls = 0, back = 1.3 } = o;
  setFont(c, px, w, it, ui, ls);
  const width = c.measureText(s).width;
  if (t < t0) return width;
  c.save();
  c.beginPath(); c.rect(-4e4, y - px * 1.2, 8e4, px * 1.5); c.clip();
  c.fillStyle = col;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === ' ') continue;
    const xi = x + c.measureText(s.slice(0, i)).width;
    const a = ramp(t, t0 + i * stag, t0 + i * stag + dur);
    let dy = (1 - E.outBack(a, back)) * px * 1.3;
    if (t > t1) dy -= E.inExpo(ramp(t, t1 + i * stag * 0.4, t1 + i * stag * 0.4 + 0.32)) * px * 1.5;
    c.fillText(s[i], xi, y + dy);
  }
  c.restore();
  return width;
}
function rrect(c, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
// arch: rectangle with a round top (the shop's doorway)
function arch(c, x, y, w, h, r) {
  r = Math.min(r, w / 2);
  c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, y + r); c.arc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  c.lineTo(x + w - r, y); c.arc(x + w - r, y + r, r, -Math.PI / 2, 0); c.lineTo(x + w, y + h); c.closePath();
}
// the concave four-point star at the heart of the brand symbol
function star(c, cx, cy, R, rot) {
  c.beginPath();
  for (let k = 0; k < 4; k++) {
    const a0 = rot + (k * TAU) / 4, a1 = a0 + TAU / 4, am = a0 + TAU / 8, ci = R * 0.13;
    if (k === 0) c.moveTo(cx + R * Math.cos(a0), cy + R * Math.sin(a0));
    c.quadraticCurveTo(cx + ci * Math.cos(am), cy + ci * Math.sin(am), cx + R * Math.cos(a1), cy + R * Math.sin(a1));
  }
  c.closePath();
}
function symbol(c, key, cx, cy, size, rot = 0, alpha = 1) {
  c.save(); c.globalAlpha *= alpha; c.translate(cx, cy); c.rotate(rot);
  c.drawImage(IM[key], -size / 2, -size / 2, size, size); c.restore();
}
// cream-tinted symbol for the background pattern
let SYMTINT = null;
function symTint() {
  if (SYMTINT) return SYMTINT;
  SYMTINT = mk(300, 300); const k = SYMTINT.getContext('2d');
  k.drawImage(IM.sym_or, 0, 0, 300, 300); k.globalCompositeOperation = 'source-in'; k.fillStyle = CREAM; k.fillRect(0, 0, 300, 300);
  return SYMTINT;
}
const SYMWIN = mk(980, 980), swc = SYMWIN.getContext('2d');

// Label pill: index number + product name, rolling vertically on each change.
const PR = [
  ['rosa', 'rosa unitária', 10], ['rosas', 'buquê de rosas', 12], ['campo', 'flores do campo', 14], ['importadas', 'rosas importadas', 16],
  ['girassois', 'girassóis', 18], ['orquideas', 'orquídeas', 20], ['vasos', 'vasos', 22], ['chocolates', 'chocolates', 24],
  ['pelucias', 'pelúcias', 26], ['cestas', 'cestas', 28], ['noiva', 'buquê de noiva', 30],
  ['arranjos', 'arranjos', 32], ['montagem', 'montagem', 33.5], ['entrega', 'entrega', 35]];
const prIndex = (t) => { let i = 0; PR.forEach((p, j) => { if (t >= B(p[2])) i = j; }); return i; };
const PH = 96, PNUM = 56, PNAME = 50;
function pillW(c, i) {
  return 34 + measure(c, String(i + 1).padStart(2, '0'), PNUM, 700, true) + 22 + measure(c, PR[i][1].toUpperCase(), PNAME, 600, false, true, 3) + 34;
}
function pillContent(c, i, x, y) {
  setFont(c, PNUM, 700, true); c.fillStyle = OR;
  const num = String(i + 1).padStart(2, '0');
  c.fillText(num, x + 34, y + PH / 2 + 19);
  const nx = x + 34 + c.measureText(num).width + 22;
  setFont(c, PNAME, 600, false, true, 3); c.fillStyle = CREAM;
  c.fillText(PR[i][1].toUpperCase(), nx, y + PH / 2 + 18);
}
function pill(c, t, x, y, lo, hi, tIn) {
  const i = clamp(prIndex(t), lo, hi), tc = B(PR[i][2]);
  const u = i > lo ? E.outExpo(ramp(t, tc, tc + 0.3)) : 1;
  const w = i > lo ? lerp(pillW(c, i - 1), pillW(c, i), u) : pillW(c, i);
  const s = E.outBack(ramp(t, tIn, tIn + 0.35));
  if (s <= 0) return;
  c.save(); c.translate(x, y + PH / 2); c.scale(s, s); c.translate(-x, -y - PH / 2);
  rrect(c, x, y, w, PH, PH / 2); c.fillStyle = INK; c.fill(); c.clip();
  if (i > lo && u < 1) pillContent(c, i - 1, x, y - u * PH);
  pillContent(c, i, x, y + (1 - u) * PH);
  c.restore();
}
// photo stack that swaps with a directional push
function swapIndex(t, list) { let i = 0; list.forEach((p, j) => { if (t >= p.t) i = j; }); return i; }

// =====================================================================
// 1. HOOK — "Você acha que já conhece a Natureza em Flores?"   (B0–B4)
// =====================================================================
function sHook(c, t) {
  bg(c, CREAM);
  const push = E.inCubic(ramp(t, B(5.45), B(6)));
  c.save(); c.translate(560, 1560); c.scale(1 + 0.07 * push, 1 + 0.07 * push); c.translate(-560, -1560);

  // the brand symbol as a window onto real flowers; ticks a quarter-turn on every beat
  const S = 980, SX = 540, SY = 540;
  let rot = 0.18 * t;
  for (let b = 0; b < 6; b++) rot += (Math.PI / 8) * E.outBack(ramp(t, B(b), B(b) + 0.32), 2.2);
  const sc = lerp(0.84, 1, E.outBack(ramp(t, 0, 0.55), 1.6)) * (1 + [0, 1, 2, 3, 4, 5].reduce((a, b) => a + 0.025 * decay(t, B(b), 9), 0));
  symbol(c, 'sym_gr', SX + 22, SY + 22, S * sc, rot);
  swc.setTransform(1, 0, 0, 1, 0, 0); swc.globalCompositeOperation = 'source-over'; swc.clearRect(0, 0, S, S);
  swc.translate(S / 2, S / 2); swc.rotate(rot); swc.drawImage(IM.sym_or, -S / 2, -S / 2, S, S);
  swc.setTransform(1, 0, 0, 1, 0, 0); swc.globalCompositeOperation = 'source-in';
  const ms = 1 + 0.12 * t / 2;
  swc.drawImage(IM.macro, S / 2 - (S * 1.79 * ms) / 2 - 60, S / 2 - (S * ms) / 2, S * 1.79 * ms, S * ms);
  c.drawImage(SYMWIN, SX - (S * sc) / 2, SY - (S * sc) / 2, S * sc, S * sc);

  // the question, word by word on the beat
  const X = 84, px = 150;
  let x = X;
  x += rise(c, 'Você ', x, 1190, px, INK, t, B(0), { w: 500 });
  rise(c, 'acha', x, 1190, px, INK, t, B(0.5), { w: 500 });
  x = X;
  x += rise(c, 'que ', x, 1345, px, INK, t, B(1), { w: 500 });
  rise(c, 'já', x, 1345, px, INK, t, B(1.5), { w: 500 });
  const cpx = fit(c, 'conhece', 912, 300, 800, true);
  rise(c, 'conhece', X - 6, 1612, cpx, OR, t, B(2), { w: 800, it: true, stag: 0.028, back: 1.6 });
  // "a [logo] ?"
  const by = 1835;
  const aw = rise(c, 'a ', X, by, 120, INK, t, B(3), { w: 500 });
  const lh = 196, lw = (lh * LOGO.w) / LOGO.h, lx = X + aw + 6;
  if (t >= B(3) + 0.04) {
    const a = E.outBack(ramp(t, B(3) + 0.04, B(3) + 0.46), 1.3);
    c.save(); c.beginPath(); c.rect(lx - 20, by - lh - 40, lw + 40, lh + 66); c.clip();
    c.drawImage(IM.logo, lx, by - lh + 12 + (1 - a) * (lh + 60), lw, lh); c.restore();
  }
  rise(c, '?', lx + lw + 14, by + 4, 270, OR, t, B(3) + 0.12, { w: 800, it: true, back: 2 });
  c.restore();
}

// =====================================================================
// 2. "Talvez não."  + the symbol cracks open   (B4–B8)
// =====================================================================
function symbolSpin(t) {
  const s = 0.36 * E.outBack(ramp(t, B(8), B(8.5)), 1.8) + 0.64 * E.inOutCubic(ramp(t, B(8.5), B(9.5)));
  const rot = 4 * Math.PI * E.inOutCubic(ramp(t, B(8), B(9.5)));
  return { s, rot };
}
function sTalvez(c, t) {
  bg(c, GRD);
  const fall = (i) => E.inCubic(ramp(t, B(8.3) + i * 0.07, B(8.3) + 0.55 + i * 0.07));
  const shake = 22 * decay(t, B(7), 11);
  c.save(); c.translate(shake * Math.sin(t * 97), shake * Math.cos(t * 83));
  c.save(); c.translate(0, 1500 * fall(0)); c.rotate(0.12 * fall(0));
  rise(c, 'Talvez', 84, 880, 210, CREAM, t, B(6), { w: 400, it: true, stag: 0.035 });
  c.restore();
  if (t >= B(7)) {
    const npx = fit(c, 'não.', 900, 470, 800, true);
    const k = 1 + 0.55 * (1 - E.outExpo(ramp(t, B(7), B(7) + 0.24)));
    c.save(); c.translate(0, 1500 * fall(1)); c.rotate(-0.1 * fall(1));
    c.translate(520, 1180); c.scale(k, k); c.translate(-520, -1180);
    setFont(c, npx, 800, true); c.fillStyle = OR; c.fillText('não.', 70, 1340);
    c.restore();
  }
  c.restore();
  if (t >= B(8) && t < B(9.5)) { const { s, rot } = symbolSpin(t); symbol(c, 'sym_or', 540, 960, 1000 * s, rot); }
}
// four screen quadrants (each carrying a quarter of the symbol) fly apart, revealing what's behind
function crackOverlay(c, t) {
  const u = E.outCubic(ramp(t, B(9.5), B(10.15)));
  if (u >= 1) return;
  for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    c.save();
    c.translate(540 + dx * 1150 * u, 960 + dy * 1150 * u);
    c.rotate(dx * dy * 0.45 * u);
    c.beginPath(); c.rect(dx < 0 ? -3000 : 0, dy < 0 ? -3000 : 0, 3000, 3000); c.clip();
    bg(c, GRD);
    c.drawImage(IM.sym_or, -500, -500, 1000, 1000);
    c.restore();
  }
}

// =====================================================================
// 3. ARCH — the shop's doorway, four products, one per beat   (B8–B12)
// =====================================================================
const AX = 90, AY = 196, AW = 900, AH = 1210;
const ARCH_LIST = [0, 1, 2, 3].map((i) => ({ k: PR[i][0], t: B(PR[i][2]) }));
function archPhotos(c, t, path) {
  const i = swapIndex(t, ARCH_LIST);
  c.save(); path(); c.clip();
  const tc = ARCH_LIST[i].t, u = i > 0 ? E.outExpo(ramp(t, tc, tc + 0.36)) : 1;
  if (i > 0 && u < 1) cover(c, ARCH_LIST[i - 1].k, AX, AY, AW, AH, 1.06 + 0.04 * ramp(t, ARCH_LIST[i - 1].t, tc + 0.4), 0, -0.28 * AH * u);
  cover(c, ARCH_LIST[i].k, AX, AY, AW, AH, 1.12 - 0.08 * E.outCubic(ramp(t, tc, tc + 1.6)), 0, (1 - u) * AH);
  c.restore();
}
function verbs1(c, t) {
  const px1 = fit(c, 'Presentear.', 900, 190), px2 = fit(c, 'Surpreender.', 900, 190);
  rise(c, 'Presentear.', 84, 1772, px1, INK, t, B(10) + 0.05, { it: true, t1: B(14) - 0.12 });
  rise(c, 'Surpreender.', 84, 1772, px2, INK, t, B(14) + 0.08, { it: true, t1: B(18) - 0.1 });
}
function sArch(c, t) {
  bg(c, CREAM);
  const e0 = E.outExpo(ramp(t, B(9.5), B(10.2)));
  let pz = lerp(0.82, 1, e0);
  for (const p of ARCH_LIST) pz += 0.02 * decay(t, p.t, 9) * (p.t > B(10) ? 1 : 0);
  c.save(); c.translate(AX + AW / 2, AY + AH / 2); c.scale(pz, pz); c.translate(-AX - AW / 2, -AY - AH / 2);
  arch(c, AX + 26, AY + 26, AW, AH, AW / 2); c.fillStyle = GR; c.fill();
  archPhotos(c, t, () => arch(c, AX, AY, AW, AH, AW / 2));
  c.restore();
  // watercolour rose leaning in from the right edge (Canva illustration)
  const wr = E.outBack(ramp(t, B(10.5), B(11.2)), 1.4);
  if (wr > 0) {
    c.save(); c.translate(1010, 1500); c.rotate(-0.32 + 0.05 * Math.sin(t * 2.1)); c.scale(wr, wr);
    const ih = 560, iw = (ih * IM.wc_rosa.width) / IM.wc_rosa.height;
    c.drawImage(IM.wc_rosa, -iw / 2, -ih, iw, ih); c.restore();
  }
  pill(c, t, AX, 1452, 0, 3, B(10) + 0.1);
  verbs1(c, t);
}

// =====================================================================
// 4. FULL BLEED — the arch opens up, panels wipe in   (B12–B16)
// =====================================================================
const BLEED = [
  { k: 'girassois', t: B(18) }, { k: 'orquideas', t: B(20), d: 'r' }, { k: 'vasos', t: B(22), d: 'l' }, { k: 'chocolates', t: B(24), d: 't' }];
function wipeClip(c, d, e) {
  c.beginPath();
  if (d === 'r') { const x = lerp(W + 420, -420, e); c.moveTo(x + 280, -10); c.lineTo(W + 900, -10); c.lineTo(W + 900, H + 10); c.lineTo(x - 280, H + 10); }
  if (d === 'l') { const x = lerp(-420, W + 420, e); c.moveTo(x - 280, -10); c.lineTo(-900, -10); c.lineTo(-900, H + 10); c.lineTo(x + 280, H + 10); }
  if (d === 't') { const y = lerp(-500, H + 500, e); c.moveTo(-10, -900); c.lineTo(W + 10, -900); c.lineTo(W + 10, y - 200); c.lineTo(-10, y + 200); }
  c.closePath();
}
function bleedPhoto(c, i, t) {
  const p = BLEED[i];
  cover(c, p.k, 0, 0, W, H, 1.13 - 0.1 * E.outCubic(ramp(t, p.t, p.t + 2)));
}
function band(c, t) {
  const e = E.outExpo(ramp(t, B(18.2), B(18.65)));
  if (e <= 0) return;
  const y = 1452, h = 250, x = -W * (1 - e);
  c.save(); c.translate(x, 0);
  c.fillStyle = OR; c.fillRect(0, y, W, h);
  const g = E.outExpo(ramp(t, B(22), B(22.35)));
  if (g > 0) { c.fillStyle = GR; c.fillRect(0, y, W * g, h); }
  c.beginPath(); c.rect(0, y, W, h); c.clip();
  const p1 = fit(c, 'Celebrar.', 900, 185), p2 = fit(c, 'Pedir desculpas.', 920, 185);
  rise(c, 'Celebrar.', 72, y + 180, p1, CREAM, t, B(18.35), { it: true, w: 700, t1: B(22) - 0.1 });
  rise(c, 'Pedir desculpas.', 64, y + 170, p2, CREAM, t, B(22.1), { it: true, w: 700, stag: 0.022 });
  c.restore();
}
function sBleed(c, t) {
  if (t < B(18.5)) {
    // the doorway grows into the whole screen
    const u = E.outExpo(ramp(t, B(18), B(18.45)));
    bg(c, CREAM);
    c.save(); c.globalAlpha = 1 - u; c.translate(0, 300 * u); verbs1(c, t); c.restore();
    const x = lerp(AX, 0, u), y = lerp(AY, 0, u), w = lerp(AW, W, u), h = lerp(AH, H, u);
    c.save(); arch(c, x, y, w, h, lerp(AW / 2, 0, u)); c.clip(); bleedPhoto(c, 0, t); c.restore();
  } else bleedPhoto(c, 0, t);
  for (let i = 1; i < BLEED.length; i++) {
    const p = BLEED[i];
    if (t < p.t) break;
    const e = E.outExpo(ramp(t, p.t, p.t + 0.42));
    if (e < 1) { c.save(); c.translate(p.d === 'r' ? -46 : p.d === 'l' ? 46 : 0, p.d === 't' ? 46 : 0); wipeClip(c, p.d, e); c.fillStyle = i % 2 ? OR : GR; c.fill(); c.restore(); }
    c.save(); wipeClip(c, p.d, e); c.clip(); bleedPhoto(c, i, t); c.restore();
  }
  band(c, t);
  pill(c, t, 64, 1340, 4, 7, B(18.3));
}

// =====================================================================
// 5. STAR IRIS — the symbol's heart opens onto each gift   (B16–B20)
// =====================================================================
const IRIS = [{ k: 'pelucias', t: B(26) }, { k: 'cestas', t: B(28) }, { k: 'noiva', t: B(30) }];
const ICX = 540, ICY = 880;
function sStar(c, t) {
  cover(c, 'chocolates', 0, 0, W, H, 1.04);
  IRIS.forEach((p, i) => {
    if (t < p.t) return;
    const u = E.inOutCubic(ramp(t, p.t, p.t + 0.42)), R = 3600 * u, rot = Math.PI / 4 * (1 - u) + i * 0.3;
    if (u < 1) { star(c, ICX, ICY, R + 60 + 40 * u, rot); c.fillStyle = i % 2 ? GR : OR; c.fill(); }
    c.save(); star(c, ICX, ICY, R, rot); c.clip();
    const z = i === 2 ? 1.02 + 0.1 * E.inOutSine(ramp(t, p.t, B(32))) : 1.13 - 0.1 * E.outCubic(ramp(t, p.t, p.t + 1.8));
    cover(c, p.k, 0, 0, W, H, z);
    c.restore();
  });
  // verb card: pops, then flips over to "Casar."
  const pop = E.outBack(ramp(t, B(26.15), B(26.55)), 1.6);
  if (pop > 0) {
    const f = ramp(t, B(30), B(30) + 0.3), flip = Math.abs(Math.cos(Math.PI * f));
    const second = f >= 0.5;
    c.save(); c.translate(540, 1640); c.rotate(second ? 0.03 : -0.035); c.scale(pop, pop * Math.max(0.02, flip));
    rrect(c, -470, -135, 940, 270, 34); c.fillStyle = CREAM; c.fill();
    const s = second ? 'Casar.' : 'Agradecer.', px = fit(c, s, 820, 190, 700);
    setFont(c, px, 700, true); c.fillStyle = second ? OR : GR;
    c.fillText(s, -410, 62);
    c.restore();
  }
  pill(c, t, 70, 1400, 8, 10, B(26.3));
}

// =====================================================================
// 6. CARDS — made by hand, delivered; the route dives into a window   (B19.75–B24)
// =====================================================================
const CARDS = [
  { i: 11, land: 32, x: 320, y: 640, r: -0.12 },
  { i: 12, land: 33.5, x: 745, y: 860, r: 0.1 },
  { i: 13, land: 35, x: 470, y: 1090, r: -0.045 }];
const CW = 560, CH = 690;
const HX = 840, HY = 1760, WWIN = 54, HWIN = 96, WCX = HX, WCY = HY - 60;
const ROUTE = [[330, 1470], [170, 1690], [600, 1560], [HX - 110, HY - 30]];
const bez = (u) => {
  const [p0, p1, p2, p3] = ROUTE, v = 1 - u;
  return [0, 1].map((k) => v * v * v * p0[k] + 3 * v * v * u * p1[k] + 3 * v * u * u * p2[k] + u * u * u * p3[k]);
};
function card(c, t, cd) {
  const land = B(cd.land), u = ramp(t, land - 0.42, land);
  if (u <= 0) return;
  const d = t - land, sl = 1 - 0.05 * decay(t, land, 15) * Math.cos(d * 38);
  const y = lerp(cd.y - 1700, cd.y, u * u), r = cd.r + (1 - u) * 0.5 * Math.sign(cd.r);
  c.save(); c.translate(cd.x, y); c.rotate(r); c.scale(1 / Math.sqrt(sl), sl);
  c.fillStyle = 'rgba(0,0,0,0.28)'; rrect(c, -CW / 2 + 16, -CH / 2 + 22, CW, CH, 16); c.fill();
  c.fillStyle = CREAM; rrect(c, -CW / 2, -CH / 2, CW, CH, 16); c.fill();
  c.save(); rrect(c, -CW / 2 + 22, -CH / 2 + 22, CW - 44, CH - 150, 8); c.clip();
  cover(c, PR[cd.i][0], -CW / 2 + 22, -CH / 2 + 22, CW - 44, CH - 150, 1.04); c.restore();
  setFont(c, 56, 700, true); c.fillStyle = OR; const num = String(cd.i + 1);
  c.fillText(num, -CW / 2 + 30, CH / 2 - 44);
  const nw = c.measureText(num).width;
  setFont(c, 52, 600, false, true, 1); c.fillStyle = INK; c.fillText(PR[cd.i][1], -CW / 2 + 30 + nw + 16, CH / 2 - 46);
  c.restore();
}
function house(c, t, s) {
  if (s <= 0) return;
  c.save(); c.translate(HX, HY); c.scale(s, s); c.translate(-HX, -HY);
  c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(HX - 72, HY - 122, 160, 132);
  c.fillStyle = OR;
  c.fillRect(HX - 80, HY - 130, 160, 130);
  c.beginPath(); c.moveTo(HX - 104, HY - 122); c.lineTo(HX, HY - 222); c.lineTo(HX + 104, HY - 122); c.closePath(); c.fill();
  c.save(); c.beginPath(); c.rect(WCX - WWIN / 2, WCY - HWIN / 2, WWIN, HWIN); c.clip();
  cover(c, 'casa', WCX - WWIN / 2, WCY - HWIN / 2, WWIN, HWIN, 1); c.restore();
  c.restore();
}
function sCards(c, t) {
  if (t < B(32.1)) sStar(c, t);
  const slam = E.outExpo(ramp(t, B(31.75), B(32.05)));
  const zu = ramp(t, B(37.2), B(38)), sEnd = W / WWIN, zs = Math.pow(sEnd, E.inCubic(zu));
  const k = (zs - 1) / (sEnd - 1);
  c.save();
  c.translate(lerp(WCX, 540, k), lerp(WCY, 960, k)); c.scale(zs, zs); c.translate(-WCX, -WCY);
  c.save(); c.beginPath(); c.rect(-4e4, H * (1 - slam), 8e4, 8e4); c.clip();
  bg(c, GR);
  // drifting brand-symbol pattern
  const tint = symTint();
  c.globalAlpha = 0.09;
  for (let r = -1; r < 10; r++) for (let q = -1; q < 6; q++) {
    const x = q * 230 + (r % 2) * 115 + ((t * 24) % 230), y = r * 230 + ((t * 40) % 460) - 230;
    c.save(); c.translate(x, y); c.rotate((q + r) % 2 ? t * 0.3 : -t * 0.3); c.drawImage(tint, -80, -80, 160, 160); c.restore();
  }
  c.globalAlpha = 1;
  CARDS.forEach((cd) => card(c, t, cd));
  // the route draws itself, a dot rides it to the house
  const ru = E.inOutCubic(ramp(t, B(35.4), B(36.9)));
  house(c, t, E.outBack(ramp(t, B(35.2), B(35.55)), 2) * (1 + 0.08 * decay(t, B(36.9), 10)));
  if (ru > 0) {
    c.save(); c.lineCap = 'round'; c.setLineDash([2, 26]); c.lineWidth = 14; c.strokeStyle = CREAM;
    c.beginPath(); for (let j = 0; j <= 60; j++) { const [x, y] = bez((j / 60) * ru); j ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
    c.restore();
    const [dx, dy] = bez(ru);
    if (ru < 1) { c.fillStyle = CREAM; c.beginPath(); c.arc(dx, dy, 26, 0, TAU); c.fill(); c.fillStyle = OR; c.beginPath(); c.arc(dx, dy, 16, 0, TAU); c.fill(); }
  }
  c.restore();
  c.restore();
  if (t < B(32.1)) pill(c, t, 70, 1400, 8, 10, B(26.3));
}

// =====================================================================
// 7. HOME — "Ou simplesmente florir a casa."   (B24–B28)
// =====================================================================
function sCasa(c, t) {
  const z = 1 + 0.08 * E.inOutSine(ramp(t, B(38), B(44))) + 0.05 * E.inCubic(ramp(t, B(43.3), B(44)));
  bg(c, CREAM);
  cover(c, 'casa', 0, 0, W, H, z, 0, -300 * E.inOutCubic(ramp(t, B(38.3), B(38.85))));
  const py = lerp(H + 40, 1380, E.outExpo(ramp(t, B(38.35), B(38.8))));
  // watercolour tulip grows out of the panel
  const g = E.outBack(ramp(t, B(40), B(40.6)), 1.5);
  if (g > 0) {
    c.save(); c.translate(905, py + 70); c.rotate(0.05 * Math.sin(t * 1.9)); c.scale(g, g);
    const ih = 560, iw = (ih * IM.wc_tulipa.width) / IM.wc_tulipa.height;
    c.drawImage(IM.wc_tulipa, -iw / 2, -ih, iw, ih); c.restore();
  }
  c.save(); c.translate(0, py - 1380);
  c.beginPath(); c.moveTo(0, 1380 + 56); c.arcTo(0, 1380, 56, 1380, 56); c.lineTo(W - 56, 1380); c.arcTo(W, 1380, W, 1436, 56); c.lineTo(W, H + 200); c.lineTo(0, H + 200); c.closePath();
  c.fillStyle = CREAM; c.fill();
  rise(c, 'Ou simplesmente', 84, 1522, 66, INK, t, B(38.6), { ui: true, w: 600, stag: 0.02 });
  const px = fit(c, 'florir a casa.', 912, 200, 700);
  rise(c, 'florir a casa.', 78, 1748, px, OR, t, B(39.5), { it: true, w: 700, stag: 0.04, dur: 0.5 });
  c.restore();
}

// =====================================================================
// 8. WALL — everything at once, then the two ends of it   (B28–B34)
// =====================================================================
const TW = 300, TH = 380, TG = 28, COLS = 5, ROWS = 7;
const WALL = (() => {
  const pool = ['coracao', 'girassois', 'vangogh', 'campo', 'cestas', 'lirios', 'importadas', 'orquideas', 'montagem', 'teamo',
    'chocolates', 'azuis', 'pelucias', 'vasos', 'coloridas', 'arranjos', 'mix', 'rosas', 'entrega', 'casa', 'girassol2', 'macro'];
  const a = []; let j = 0;
  for (let r = 0; r < ROWS; r++) for (let q = 0; q < COLS; q++) {
    const idx = r * COLS + q;
    a.push({ q, r, k: idx === 11 ? 'rosa' : idx === 23 ? 'noiva' : pool[j++ % pool.length],
      x: (q - 2) * (TW + TG), y: (r - 3) * (TH + TG), d: rnd(idx + 7) });
  }
  return a;
})();
const T_ROSA = WALL[11], T_NOIVA = WALL[23];
function wallCam(t) {
  const s0 = 0.6, s1 = 2.45;
  let s = s0 * (1 + 0.05 * ramp(t, B(44), B(45))), fx = 0, fy = 0, ay = 960;
  const z = E.inOutCubic(ramp(t, B(44.9), B(45.6)));
  s = Math.exp(lerp(Math.log(s), Math.log(s1), z)); fx = lerp(0, T_ROSA.x, z); fy = lerp(0, T_ROSA.y, z); ay = lerp(960, 760, z);
  const w = ramp(t, B(47.5), B(48)), we = E.inOutExpo(w);
  if (w > 0) { fx = lerp(T_ROSA.x, T_NOIVA.x, we); fy = lerp(T_ROSA.y, T_NOIVA.y, we); s *= 1 - 0.35 * Math.sin(Math.PI * w); }
  const o = E.inOutCubic(ramp(t, B(50.2), B(50.9)));
  if (o > 0) { s = Math.exp(lerp(Math.log(s), Math.log(0.55), o)); fx = lerp(fx, 0, o); fy = lerp(fy, 0, o); ay = lerp(ay, 960, o); }
  return { s, fx, fy, ay };
}
function sWall(c, t) {
  bg(c, CREAM);
  const cam = wallCam(t);
  c.save(); c.translate(540, cam.ay); c.scale(cam.s, cam.s); c.translate(-cam.fx, -cam.fy);
  for (const tl of WALL) {
    const t0 = B(44) - 0.04 + tl.d * 0.2, a = E.outBack(ramp(t, t0, t0 + 0.3), 1.5);
    if (a <= 0) continue;
    const dist = Math.hypot(tl.x, tl.y) / 1500, col = E.inCubic(ramp(t, B(50.25) + (1 - dist) * 0.25, B(50.75) + (1 - dist) * 0.2));
    const sc = a * (1 - col), x = tl.x * (1 - col), y = tl.y * (1 - col) + (1 - a) * 160;
    if (sc <= 0.01) continue;
    c.save(); c.translate(x, y); c.rotate((tl.d - 0.5) * 0.2 * (1 - a) + col * (tl.d - 0.5) * 3); c.scale(sc, sc);
    rrect(c, -TW / 2, -TH / 2, TW, TH, 14); c.save(); c.clip(); cover(c, tl.k, -TW / 2, -TH / 2, TW, TH, 1.05); c.restore();
    c.restore();
  }
  c.restore();
  // text panel (screen space)
  const pin = E.outExpo(ramp(t, B(45.1), B(45.5))), pout = E.inCubic(ramp(t, B(50.2), B(50.6)));
  const py = lerp(H + 20, 1320, pin) + 700 * pout;
  if (pin > 0) {
    c.save(); c.translate(0, py - 1320);
    c.beginPath(); c.moveTo(0, 1376); c.arcTo(0, 1320, 56, 1320, 56); c.lineTo(W - 56, 1320); c.arcTo(W, 1320, W, 1376, 56); c.lineTo(W, H + 900); c.lineTo(0, H + 900); c.closePath();
    c.fillStyle = CREAM; c.fill();
    c.beginPath(); c.rect(0, 1320, W, 700); c.clip();
    const o1 = -1150 * E.inCubic(ramp(t, B(47.35), B(47.65))), i2 = 1150 * (1 - E.outExpo(ramp(t, B(47.65), B(48.05))));
    c.save(); c.translate(o1, 0);
    rise(c, 'Do gesto', 84, 1520, 150, INK, t, B(45.3), { it: true, w: 600 });
    rise(c, 'mais simples', 84, 1690, 150, OR, t, B(45.55), { it: true, w: 700 });
    c.restore();
    if (t >= B(47.65)) {
      c.save(); c.translate(i2, 0);
      setFont(c, 112, 600, true); c.fillStyle = INK; c.fillText('aos momentos', 84, 1480); c.fillText('que ficam', 84, 1612);
      setFont(c, 124, 700, true); c.fillStyle = OR; c.fillText('para sempre.', 84, 1756);
      c.restore();
    }
    c.restore();
  }
}

// =====================================================================
// 9. "Tudo isso, num só lugar." — the doorway again: inside, then the shopfront   (B50.6–B55)
// =====================================================================
const LAX = 130, LAY = 170, LAW = 820, LAH = 1080;
const LOJA_LIST = [{ k: 'loja', t: B(50.6) }, { k: 'fachada', t: B(53) }];
function sLoja(c, t, withBg) {
  if (withBg) bg(c, CREAM);
  const g = E.outBack(ramp(t, B(50.6), B(51.15)), 1.3), close = E.inCubic(ramp(t, B(54.35), B(54.9)));
  const s = g * (1 - close) * (1 + 0.02 * decay(t, B(53), 9));
  if (s > 0.002) {
    c.save(); c.translate(LAX + LAW / 2, LAY + LAH / 2); c.rotate(close * 0.4); c.scale(s, s); c.translate(-LAX - LAW / 2, -LAY - LAH / 2);
    arch(c, LAX + 24, LAY + 24, LAW, LAH, LAW / 2); c.fillStyle = OR; c.fill();
    c.save(); arch(c, LAX, LAY, LAW, LAH, LAW / 2); c.clip();
    const i = swapIndex(t, LOJA_LIST), tc = LOJA_LIST[i].t, u = i > 0 ? E.outExpo(ramp(t, tc, tc + 0.4)) : 1;
    if (i > 0 && u < 1) cover(c, LOJA_LIST[0].k, LAX, LAY, LAW, LAH, 1.08, 0, -0.28 * LAH * u);
    cover(c, LOJA_LIST[i].k, LAX, LAY, LAW, LAH, 1.12 - 0.08 * E.outCubic(ramp(t, tc, tc + 1.6)), 0, (1 - u) * LAH);
    c.restore();
    c.restore();
  }
  c.save(); c.translate(0, 900 * close);
  rise(c, 'Tudo isso,', 84, 1530, 170, INK, t, B(51.1), { it: true, w: 600 });
  const px = fit(c, 'num só lugar.', 912, 190, 700);
  rise(c, 'num só lugar.', 78, 1730, px, OR, t, B(53.1), { it: true, w: 700, stag: 0.035 });
  c.restore();
}

// =====================================================================
// 10. SIGN-OFF — the symbol lands in the wordmark   (B33.5–B40)
// =====================================================================
const LW = 920, LK = LW / LOGO.w, LX = 80, LY = 600;
const SYM_DST = { x: LX + ((LOGO.sym[0] + LOGO.sym[2]) / 2) * LK, y: LY + ((LOGO.sym[1] + LOGO.sym[3]) / 2) * LK, s: (LOGO.sym[2] - LOGO.sym[0]) * LK };
function endSymbol(c, t) {
  const a = E.outBack(ramp(t, B(54.55), B(55)), 1.4);
  if (a <= 0) return;
  const m = E.inOutCubic(ramp(t, B(55.45), B(56.05)));
  const x = lerp(540, SYM_DST.x, m), y = lerp(900, SYM_DST.y, m);
  const s = lerp(760 * a * (1 + 0.06 * decay(t, B(55), 9)), SYM_DST.s, m);
  const rot = -Math.PI / 2 * (1 - a) + (Math.PI / 2) * m;
  symbol(c, 'sym_or', x, y, s, rot);
  const g = ramp(t, B(55.85), B(56.05));
  if (g > 0) symbol(c, 'sym_gr', x, y, s, rot, g);
}
function watercolour(c, k, ax, ay, h, t0, t, ph, lean) {
  const g = E.outBack(ramp(t, t0, t0 + 0.55), 1.4);
  if (g <= 0) return;
  c.save(); c.translate(ax, ay); c.rotate(lean + (1 - g) * -0.3 + 0.035 * Math.sin(t * 1.6 + ph)); c.scale(g, g);
  const iw = (h * IM[k].width) / IM[k].height; c.drawImage(IM[k], -iw / 2, -h, iw, h); c.restore();
}
function sEnd(c, t) {
  bg(c, CREAM);
  symbol(c, 'sym_or', 960, 300, 900, t * 0.12, 0.07 * ramp(t, B(55), B(56)));
  watercolour(c, 'wc_girassol', 240, 1990, 720, B(55.6), t, 0, 0.08);
  watercolour(c, 'wc_rosa', 660, 2010, 620, B(56.1), t, 1.3, -0.06);
  watercolour(c, 'wc_tulipa', 945, 1990, 600, B(55.85), t, 2.1, -0.1);
  // wordmark minus its symbol, revealed in two wipes
  const lh = LOGO.h * LK, splitY = LY + 455 * LK, symR = LX + (LOGO.sym[2] + 30) * LK;
  const e1 = E.outExpo(ramp(t, B(55.9), B(56.5))), e2 = E.outExpo(ramp(t, B(56.15), B(56.75)));
  if (e1 > 0) {
    c.save(); c.beginPath(); c.rect(LX - 20, LY - 40, (LW + 40) * e1, splitY - LY + 40); c.clip();
    c.drawImage(IM.logo, LX, LY + (1 - e1) * 50, LW, lh); c.restore();
  }
  if (e2 > 0) {
    c.save(); c.beginPath(); c.rect(symR, splitY, (LX + LW + 40 - symR) * e2, lh); c.clip();
    c.drawImage(IM.logo, LX + (1 - e2) * -60, LY, LW, lh); c.restore();
  }
  // "Manhuaçu e região" with a map pin
  const pin = E.outBack(ramp(t, B(57), B(57.4)), 2);
  if (pin > 0) {
    c.save(); c.translate(104, 1130); c.scale(pin, pin);
    c.fillStyle = OR; c.beginPath(); c.arc(0, -22, 22, Math.PI * 0.85, Math.PI * 2.15); c.lineTo(0, 22); c.closePath(); c.fill();
    c.fillStyle = CREAM; c.beginPath(); c.arc(0, -22, 9, 0, TAU); c.fill(); c.restore();
  }
  const tw = rise(c, 'Manhuaçu e região', 146, 1150, 64, INK, t, B(57.05), { ui: true, w: 600, stag: 0.022, ls: 1 });
  const ul = E.outExpo(ramp(t, B(58), B(58.6)));
  if (ul > 0) { c.fillStyle = OR; c.fillRect(146, 1180, tw * ul, 8); }
}

// =====================================================================
function render(c, t) {
  c.save();
  if (t < B(6)) sHook(c, t);
  else if (t < B(9.5)) sTalvez(c, t);
  else if (t < B(18)) { sArch(c, t); if (t < B(10.15)) crackOverlay(c, t); }
  else if (t < B(26)) sBleed(c, t);
  else if (t < B(31.75)) sStar(c, t);
  else if (t < B(38)) sCards(c, t);
  else if (t < B(44)) sCasa(c, t);
  else if (t < B(50.6)) sWall(c, t);
  else if (t < B(55)) { if (t < B(51.2)) { sWall(c, t); sLoja(c, t, false); } else sLoja(c, t, true); endSymbol(c, t); }
  else { sEnd(c, t); endSymbol(c, t); }
  c.restore();
}

// Motion blur: average sub-frames across a 180° shutter (never across a hard cut).
const CUTS = [6, 9.5, 44, 55].map(B);
let MB = 6;
const SHUTTER = 0.5 / FPS;
window.seek = (t) => {
  let lo = 0, hi = DUR - 1e-6;
  for (const ct of CUTS) { if (ct <= t) lo = Math.max(lo, ct); else hi = Math.min(hi, ct - 1e-6); }
  for (let k = 0; k < MB; k++) {
    const ts = clamp(t + (MB === 1 ? 0 : (k / (MB - 1) - 0.5) * SHUTTER), lo, hi);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.setLineDash([]);
    render(ctx, ts);
    out.globalAlpha = 1 / (k + 1);
    out.drawImage(work, 0, 0);
  }
  out.globalAlpha = 1;
};
window.setMB = (n) => { MB = n; };
window.FILM = { W, H, FPS, DUR, beats: BEATS };
window.ready = Promise.all([
  ...LOADS,
  document.fonts.load('italic 700 100px Disp'), document.fonts.load('italic 800 100px Disp'), document.fonts.load('500 100px Disp'),
  document.fonts.load('600 50px UIF'),
]).then(() => { window.seek(0); return true; });

// Preview mode only (?play): realtime loop driven by the audio clock.
if (location.search.includes('play')) {
  document.body.classList.add('play');
  const au = new Audio('out/score.wav');
  MB = 1;
  window.ready.then(() => {
    document.body.addEventListener('click', () => { au.currentTime = 0; au.play(); });
    const loop = () => { window.seek(au.paused ? 0 : au.currentTime % DUR); requestAnimationFrame(loop); };
    loop();
  });
}
})();
