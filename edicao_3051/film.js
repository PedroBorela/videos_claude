// Natureza em Flores — "30 anos" history film, re-edit of IMG_3051.
// Every frame is a pure function of time: window.seek(t) paints frame t (async only to fetch source frames).
// Source footage = tone-mapped, graded frames in frames/f####.jpg (30 fps). Seeded noise only.
(() => {
'use strict';
const W = 1080, H = 1920, DUR = 59, SFPS = 30, NFR = 1704;
const OR = '#F08D1C', GR = '#247C30', CREAM = '#FBF4E8', PAPER = '#F1E7D6', INK = '#163A1E', WHITE = '#FFFDF7';
const BEATS = window.BEATS || { period: 0.8, barOffset: 1.36 };
const BAR = (k, b = 0) => BEATS.barOffset + k * 4 * (BEATS.designedPeriod || BEATS.period) + b * (BEATS.designedPeriod || BEATS.period);
const TAU = Math.PI * 2;

const cv = document.getElementById('c');
cv.width = W; cv.height = H;
const ctx = cv.getContext('2d', { alpha: false });
const mk = (w, h) => { const k = document.createElement('canvas'); k.width = w; k.height = h; return k; };

// ---------- math ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, u) => a + (b - a) * u;
const ramp = (t, a, b) => clamp((t - a) / (b - a));
const E = {
  outExpo: (u) => (u >= 1 ? 1 : 1 - Math.pow(2, -10 * u)),
  inExpo: (u) => (u <= 0 ? 0 : Math.pow(2, 10 * u - 10)),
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
const decay = (t, t0, k) => (t < t0 ? 0 : Math.exp(-(t - t0) * k));

// ---------- source frames ----------
const CACHE = new Map();
function frameImg(n) {
  n = clamp(Math.round(n), 1, NFR);
  if (CACHE.has(n)) return CACHE.get(n);
  const p = new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = `frames/f${String(n).padStart(4, '0')}.jpg`; });
  CACHE.set(n, p);
  if (CACHE.size > 24) CACHE.delete(CACHE.keys().next().value);
  return p;
}
// time remap: slow the shots around the two dips-to-black so the gaps disappear (narration stays in sync)
function srcFrame(t) {
  if (t >= 9.4 && t < 11.4) return lerp(283, 324, (t - 9.4) / 2.0);
  if (t >= 11.4 && t < 13.6) return lerp(381, 408, (t - 11.4) / 2.2);
  if (t >= 33.43 && t < 35.1) return lerp(1004, 1040, (t - 33.43) / 1.67);
  if (t >= 35.1 && t < 36.43) return lerp(1075, 1093, (t - 35.1) / 1.33);
  return t * SFPS + 1;
}
const ARCH = [
  { t0: 0, t1: 1.43, f: [20, 20], y: [140, 1782], rot: -0.035, dx: -10 },
  { t0: 1.43, t1: 2.47, f: [60, 60], y: [420, 1500], rot: 0.04, dx: 18 },
  { t0: 2.47, t1: 3.53, f: [95, 95], y: [343, 1576], rot: -0.02, dx: -14 },
  { t0: 3.53, t1: 4.7, f: [125, 125], y: [285, 1635], rot: 0.03, dx: 8 }];
const IRIS = [{ a: 11.4, b: 11.85, prev: 324, next: 381, rim: OR }, { a: 35.1, b: 35.55, prev: 1040, next: 1075, rim: GR }];
// every source frame a time t needs (blend pairs + frozen frames)
function needed(t) {
  const out = new Set();
  const f = srcFrame(t); out.add(Math.floor(f)); out.add(Math.ceil(f));
  if (t < 4.7) ARCH.forEach((s) => { if (t >= s.t0) out.add(s.f[0]); });
  for (const g of IRIS) if (t >= g.a && t < g.b) { out.add(g.prev); out.add(g.next); }
  return [...out].map((n) => clamp(n, 1, NFR));
}
let FR = {};
function drawSrc(c, f, z = 1, filter = '') {
  const a = Math.floor(f), b = Math.ceil(f), u = f - a;
  c.save();
  if (filter) c.filter = filter;
  if (z !== 1) { c.translate(W / 2, H / 2); c.scale(z, z); c.translate(-W / 2, -H / 2); }
  c.drawImage(FR[clamp(a, 1, NFR)], 0, 0, W, H);
  if (b !== a && u > 0.01) { c.globalAlpha = u; c.drawImage(FR[clamp(b, 1, NFR)], 0, 0, W, H); }
  c.restore();
}

// ---------- assets ----------
const IM = {};
const load = (k, src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => { IM[k] = i; res(); }; i.onerror = () => rej(new Error(src)); i.src = src; });
const LOADS = ['sym_or', 'sym_gr', 'logo', 'wc_girassol', 'wc_rosa', 'wc_tulipa'].map((k) => load(k, `assets/${k}.png`));
const LOGO = { w: 2400, h: 982, sym: [42, 481, 509, 948] };
// film grain: a few seeded noise tiles, picked per frame
const GRAIN = [0, 1, 2, 3].map((s) => {
  const k = mk(540, 960), g = k.getContext('2d'), img = g.createImageData(540, 960), r = mulberry32(1000 + s);
  for (let i = 0; i < img.data.length; i += 4) { const v = 128 + (r() - 0.5) * 120; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
  g.putImageData(img, 0, 0); return k;
});
function grain(c, t, amt) {
  const fi = Math.floor(t * SFPS);
  c.save(); c.globalCompositeOperation = 'overlay'; c.globalAlpha = amt;
  c.drawImage(GRAIN[fi % 4], (fi * 37) % 40 - 40, (fi * 53) % 40 - 40, W + 80, H + 80); c.restore();
}
function vignette(c, amt) {
  const g = c.createRadialGradient(W / 2, H * 0.46, H * 0.3, W / 2, H * 0.46, H * 0.72);
  g.addColorStop(0, 'rgba(10,20,10,0)'); g.addColorStop(1, `rgba(10,20,10,${amt})`);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
}

// ---------- type ----------
function setFont(c, px, w = 600, it = false, ui = false, ls = 0) { c.font = `${it ? 'italic ' : ''}${w} ${px}px ${ui ? 'UIF' : 'Disp'}`; c.letterSpacing = `${ls}px`; }
function rrect(c, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function star(c, cx, cy, R, rot) {
  c.beginPath();
  for (let k = 0; k < 4; k++) {
    const a0 = rot + (k * TAU) / 4, a1 = a0 + TAU / 4, am = a0 + TAU / 8, ci = R * 0.13;
    if (k === 0) c.moveTo(cx + R * Math.cos(a0), cy + R * Math.sin(a0));
    c.quadraticCurveTo(cx + ci * Math.cos(am), cy + ci * Math.sin(am), cx + R * Math.cos(a1), cy + R * Math.sin(a1));
  }
  c.closePath();
}

// ---------- captions (corrected transcript, word timings from Whisper) ----------
// [word, start, highlight]
const CAP = [
  [['Há', 0.0], ['mais', 0.24], ['de', 0.38], ['30', 0.48, 1], ['anos,', 0.7, 1]],
  [['uma', 1.24], ['pequena', 1.32], ['história', 1.56]],
  [['começava', 1.86], ['a', 2.32], ['florescer', 2.44], ['em', 2.84], ['Manhuaçu.', 3.0, 1]],
  [['Lá', 3.82], ['em', 4.04], ['95,', 4.12, 1]],
  [['nasceu', 4.72], ['a', 5.02], ['Natureza', 5.12, 1], ['em', 5.52, 1], ['Flores,', 5.62, 1]],
  [['e', 6.24], ['desde', 6.32], ['então,', 6.44], ['muita', 6.84], ['coisa', 7.14], ['mudou.', 7.54]],
  [['Nossa', 8.14], ['família', 8.32], ['cresceu,', 8.66]],
  [['novas', 9.32], ['pessoas', 9.58], ['chegaram', 9.72]],
  [['e', 10.32], ['milhares', 10.4], ['de', 10.82], ['flores', 10.92]],
  [['passaram', 11.22], ['pelas', 11.64], ['nossas', 11.86], ['mãos.', 12.02]],
  [['Só', 12.82], ['uma', 13.04], ['coisa', 13.16], ['não', 13.36, 1], ['mudou:', 13.56, 1]],
  [['o', 14.12], ['motivo', 14.24], ['pelo', 14.54], ['qual', 14.8], ['fazemos', 14.96], ['tudo', 15.3], ['isso.', 15.64]],
  [['Porque,', 16.62], ['para', 16.92], ['nós,', 17.1]],
  [['nunca', 17.62], ['foi', 17.76], ['apenas', 18.16], ['sobre', 18.46], ['vender', 18.7], ['flores.', 18.94]],
  [['É', 19.76], ['sobre', 19.9], ['estar', 20.1], ['presente', 20.32, 1]],
  [['quando', 20.66], ['alguém', 20.86], ['quer', 21.08], ['dizer', 21.2], ['eu', 21.44, 1], ['te', 21.64, 1], ['amo,', 21.82, 1]],
  [['quando', 22.16], ['alguém', 22.28], ['quer', 22.54], ['agradecer,', 22.8, 1]],
  [['pedir', 23.54, 1], ['desculpas,', 23.66, 1]],
  [['comemorar', 24.36], ['uma', 24.8], ['conquista,', 24.9, 1]],
  [['ou', 25.3], ['simplesmente', 25.5], ['tornar', 25.92]],
  [['o', 26.36], ['dia', 26.56], ['comum', 26.7], ['inesquecível.', 27.0, 1]],
  [['São', 30.0], ['mais', 30.2], ['de', 30.48], ['três', 30.62, 1], ['décadas', 30.84, 1]],
  [['participando', 31.24], ['de', 31.82], ['aniversários,', 31.98]],
  [['casamentos,', 32.88], ['reencontros,', 33.76]],
  [['despedidas', 34.7]],
  [['e', 35.4], ['tantas', 35.74], ['histórias', 36.26, 1]],
  [['que', 36.82], ['também', 36.98], ['passaram', 37.28], ['a', 37.68], ['fazer', 37.74], ['parte', 37.94], ['da', 38.22], ['nossa.', 38.44]],
  [['Hoje', 39.76], ['somos', 40.2], ['maiores,', 40.72, 1]],
  [['mas', 41.56], ['continuamos', 41.66], ['cuidando', 42.42]],
  [['de', 42.9], ['cada', 43.08], ['flor', 43.38]],
  [['com', 43.7], ['o', 43.92], ['mesmo', 44.08], ['propósito', 44.32, 1]],
  [['de', 45.02], ['quando', 45.18], ['tudo', 45.34], ['começou.', 45.6]],
  [['Por', 47.6], ['isso,', 47.96]],
  [['Natureza', 48.48, 1], ['em', 49.14, 1], ['Flores,', 49.24, 1]],
  [['há', 49.58], ['mais', 49.94], ['de', 50.3], ['30', 50.48, 1], ['anos', 50.92, 1]],
  [['florescendo', 51.34], ['histórias', 51.94, 1]],
  [['em', 52.46], ['Manhuaçu', 52.68, 1]],
  [['e', 53.2], ['toda', 53.7], ['a', 54.0], ['região.', 54.18]]];
const CAP_END = CAP.map((ch, i) => {
  const next = CAP[i + 1] ? CAP[i + 1][0][1] : 54.9, last = ch[ch.length - 1][1];
  return next - last > 1.3 ? last + 0.95 : next;
});
const CPX = 66, CLH = 84, CMAXW = 920, CY = 1500;
function captions(c, t, onPaper) {
  const i = CAP.findIndex((ch, j) => t >= ch[0][1] - 0.04 && t < CAP_END[j]);
  if (i < 0) return;
  const ch = CAP[i];
  setFont(c, CPX, 700, false, true, 0.5);
  const sp = c.measureText(' ').width;
  // greedy line wrap
  const lines = [[]]; let lw = 0;
  for (const w of ch) {
    const ww = c.measureText(w[0]).width;
    if (lines[lines.length - 1].length && lw + sp + ww > CMAXW) { lines.push([]); lw = 0; }
    lines[lines.length - 1].push([w[0], w[1], !!w[2], ww]); lw += (lw ? sp : 0) + ww;
  }
  const y0 = CY - ((lines.length - 1) * CLH) / 2;
  c.save(); c.lineJoin = 'round'; c.textBaseline = 'alphabetic';
  lines.forEach((ln, li) => {
    const tw = ln.reduce((a, w) => a + w[3], 0) + sp * (ln.length - 1);
    let x = W / 2 - tw / 2;
    for (const [word, ws, hl, ww] of ln) {
      const a = ramp(t, ws - 0.04, ws + 0.14);
      if (a > 0) {
        const s = lerp(0.82, 1, E.outBack(a, 2)), y = y0 + li * CLH + (1 - E.outCubic(a)) * 16;
        c.save(); c.translate(x + ww / 2, y); c.scale(s, s);
        if (onPaper) { c.fillStyle = hl ? OR : INK; }
        else {
          c.shadowColor = 'rgba(0,0,0,0.45)'; c.shadowBlur = 22; c.shadowOffsetY = 4;
          c.strokeStyle = 'rgba(14,26,16,0.62)'; c.lineWidth = 11; c.strokeText(word, -ww / 2, 0);
          c.shadowColor = 'transparent'; c.fillStyle = hl ? OR : WHITE;
        }
        c.globalAlpha = Math.min(1, a * 3);
        c.fillText(word, -ww / 2, 0);
        c.restore();
      }
      x += ww + sp;
    }
  });
  c.restore();
}

// ---------- titles ----------
function tag(c, t, t0, t1, x, y, text) {
  const a = E.outBack(ramp(t, t0, t0 + 0.4), 1.6), o = E.inCubic(ramp(t, t1 - 0.3, t1));
  if (a <= 0 || o >= 1) return;
  setFont(c, 50, 700, false, true, 6);
  const w = c.measureText(text).width + 64, h = 92;
  c.save(); c.translate(x, y + h / 2 - o * 140); c.scale(a, a); c.rotate(-0.02);
  c.fillStyle = 'rgba(0,0,0,0.18)'; rrect(c, 6, -h / 2 + 8, w, h, h / 2); c.fill();
  c.fillStyle = OR; rrect(c, 0, -h / 2, w, h, h / 2); c.fill();
  c.fillStyle = WHITE; c.fillText(text, 32, 18);
  c.restore();
}
// "mais de 30 anos" card for the three-decades passage
function decadesCard(c, t) {
  const t0 = 30.0, t1 = 34.5;
  const a = E.outBack(ramp(t, t0, t0 + 0.45), 1.3), o = E.inCubic(ramp(t, t1 - 0.35, t1));
  if (a <= 0 || o >= 1) return;
  c.save(); c.translate(540, 360 - o * 700); c.scale(a, a);
  c.fillStyle = 'rgba(0,0,0,0.2)'; rrect(c, -430 + 10, -170 + 14, 860, 340, 40); c.fill();
  c.fillStyle = CREAM; rrect(c, -430, -170, 860, 340, 40); c.fill();
  setFont(c, 44, 600, false, true, 8); c.fillStyle = INK; c.textAlign = 'center';
  c.fillText('MAIS DE', 0, -80);
  // the number counts up to 30 as the card lands
  const n = Math.round(30 * E.outCubic(ramp(t, t0 + 0.05, t0 + 0.9)));
  setFont(c, 190, 700, true); c.fillStyle = OR; c.fillText(`${n} anos`, 0, 105);
  c.restore();
}

// ---------- scenes ----------
function sArchive(c, t) {
  // the old shop as printed photographs on paper, dropping onto a stack
  c.fillStyle = PAPER; c.fillRect(0, 0, W, H);
  const push = E.inCubic(ramp(t, 4.4, 4.7));
  ARCH.forEach((s, i) => {
    if (t < s.t0) return;
    const img = FR[s.f[0]];
    const ch = s.y[1] - s.y[0], cw = 1080, k = Math.min(880 / cw, 1080 / ch), pw = cw * k, ph = ch * k;
    const d = i === 0 ? 1 : E.outBack(ramp(t, s.t0, s.t0 + 0.38), 1.4);
    const top = i === ARCH.length - 1 || (ARCH[i + 1] && t < ARCH[i + 1].t0);
    let sc = lerp(1.18, 1, d) * (1 + 0.025 * ramp(t, s.t0, s.t0 + 2.5));
    let rot = s.rot * d + (1 - d) * 0.12 * (i % 2 ? 1 : -1);
    let cx = 540 + s.dx, cy = 830 - (1 - d) * 80;
    if (top && i === ARCH.length - 1 && push > 0) {
      // the last print fills the frame, handing over to today's footage
      sc = lerp(sc, Math.max(W / pw, H / ph) * 1.02, push); rot = lerp(rot, 0, push); cx = lerp(cx, 540, push); cy = lerp(cy, 960, push);
    }
    c.save(); c.translate(cx, cy); c.rotate(rot); c.scale(sc, sc);
    c.fillStyle = 'rgba(40,30,10,0.25)'; c.fillRect(-pw / 2 - 22 + 10, -ph / 2 - 22 + 16, pw + 44, ph + 44);
    c.fillStyle = '#FFFDF8'; c.fillRect(-pw / 2 - 22, -ph / 2 - 22, pw + 44, ph + 44);
    c.filter = 'sepia(0.32) saturate(0.88) contrast(1.06) brightness(0.98)';
    c.drawImage(img, 0, s.y[0], cw, ch, -pw / 2, -ph / 2, pw, ph);
    c.restore();
  });
  grain(c, t, 0.16);
  tag(c, t, 3.82, 6.4, 70, 120, 'DESDE 1995');
  captions(c, t, push < 0.5);
}
function sFootage(c, t) {
  let f = srcFrame(t);
  const iris = IRIS.find((g) => t >= g.a && t < g.b);
  if (iris) f = iris.prev;
  // slight push-in on the slowed shots so the remap reads as intent
  const z = (t >= 9.4 && t < 13.6) || (t >= 33.43 && t < 36.43) ? 1.02 + 0.015 * Math.sin(t) : 1;
  drawSrc(c, f, z);
  if (iris) {
    const u = E.inOutCubic(ramp(t, iris.a, iris.b)), R = 2800 * u, rot = Math.PI / 4 * (1 - u);
    star(c, 540, 900, R + 50 + 30 * u, rot); c.fillStyle = iris.rim; c.fill();
    c.save(); star(c, 540, 900, R, rot); c.clip(); drawSrc(c, iris.next, 1.02); c.restore();
  }
  vignette(c, 0.32);
  grain(c, t, 0.06);
  tag(c, t, 3.82, 6.4, 70, 120, 'DESDE 1995');
  decadesCard(c, t);
  captions(c, t, false);
}

// sign-off
const LW = 900, LK = LW / LOGO.w, LX = 90, LY = 560;
const SYM_DST = { x: LX + ((LOGO.sym[0] + LOGO.sym[2]) / 2) * LK, y: LY + ((LOGO.sym[1] + LOGO.sym[3]) / 2) * LK, s: (LOGO.sym[2] - LOGO.sym[0]) * LK };
const T_HIT = BAR(22, 1);     // second beat of the score's final bar (glockenspiel), right after the closing hit
function watercolour(c, k, ax, ay, h, t0, t, ph, lean) {
  const g = E.outBack(ramp(t, t0, t0 + 0.6), 1.4);
  if (g <= 0) return;
  c.save(); c.translate(ax, ay); c.rotate(lean + (1 - g) * -0.3 + 0.03 * Math.sin(t * 1.4 + ph)); c.scale(g, g);
  const iw = (h * IM[k].width) / IM[k].height; c.drawImage(IM[k], -iw / 2, -h, iw, h); c.restore();
}
function sEnd(c, t) {
  c.fillStyle = CREAM; c.fillRect(0, 0, W, H);
  c.save(); c.globalAlpha = 0.07; c.translate(940, 300); c.rotate(t * 0.1); c.drawImage(IM.sym_or, -450, -450, 900, 900); c.restore();
  watercolour(c, 'wc_girassol', 230, 1990, 560, T_HIT + 0.25, t, 0, 0.08);
  watercolour(c, 'wc_tulipa', 950, 1990, 480, T_HIT + 0.45, t, 2.1, -0.1);
  watercolour(c, 'wc_rosa', 680, 2010, 500, T_HIT + 0.65, t, 1.3, -0.06);
  // symbol: pops on the downbeat, then settles into the wordmark
  const a = E.outBack(ramp(t, T_HIT - 0.45, T_HIT), 1.4), m = E.inOutCubic(ramp(t, T_HIT + 0.35, T_HIT + 0.95));
  if (a > 0) {
    const x = lerp(540, SYM_DST.x, m), y = lerp(860, SYM_DST.y, m), s = lerp(700 * a * (1 + 0.05 * decay(t, T_HIT, 9)), SYM_DST.s, m);
    const rot = -Math.PI / 2 * (1 - a) + (Math.PI / 2) * m;
    c.save(); c.translate(x, y); c.rotate(rot); c.drawImage(IM.sym_or, -s / 2, -s / 2, s, s);
    const g = ramp(t, T_HIT + 0.75, T_HIT + 0.95);
    if (g > 0) { c.globalAlpha = g; c.drawImage(IM.sym_gr, -s / 2, -s / 2, s, s); }
    c.restore();
  }
  const lh = LOGO.h * LK, splitY = LY + 455 * LK, symR = LX + (LOGO.sym[2] + 30) * LK;
  const e1 = E.outExpo(ramp(t, T_HIT + 0.8, T_HIT + 1.4)), e2 = E.outExpo(ramp(t, T_HIT + 1.0, T_HIT + 1.6));
  if (e1 > 0) { c.save(); c.beginPath(); c.rect(LX - 20, LY - 40, (LW + 40) * e1, splitY - LY + 40); c.clip(); c.drawImage(IM.logo, LX, LY + (1 - e1) * 50, LW, lh); c.restore(); }
  if (e2 > 0) { c.save(); c.beginPath(); c.rect(symR, splitY, (LX + LW + 40 - symR) * e2, lh); c.clip(); c.drawImage(IM.logo, LX + (1 - e2) * -60, LY, LW, lh); c.restore(); }
  // tagline + place
  const tl = E.outCubic(ramp(t, T_HIT + 1.5, T_HIT + 2.0));
  if (tl > 0) {
    c.save(); c.beginPath(); c.rect(0, 1000, W, 220); c.clip();
    setFont(c, 64, 600, true); c.fillStyle = INK; c.fillText('há mais de 30 anos', 94, 1080 + (1 - tl) * 90);
    setFont(c, 64, 700, true); c.fillStyle = OR; c.fillText('florescendo histórias', 94, 1160 + (1 - tl) * 120);
    c.restore();
  }
  const pl = E.outBack(ramp(t, T_HIT + 2.1, T_HIT + 2.45), 1.8);
  if (pl > 0) {
    c.save(); c.translate(116, 1262); c.scale(pl, pl);
    c.fillStyle = OR; c.beginPath(); c.arc(0, -22, 22, Math.PI * 0.85, Math.PI * 2.15); c.lineTo(0, 22); c.closePath(); c.fill();
    c.fillStyle = CREAM; c.beginPath(); c.arc(0, -22, 9, 0, TAU); c.fill(); c.restore();
    c.save(); c.globalAlpha = Math.min(1, pl); setFont(c, 52, 600, false, true, 1); c.fillStyle = INK;
    c.fillText('Manhuaçu e região', 154, 1282);
    setFont(c, 46, 500, false, true, 1); c.fillStyle = GR; c.fillText('@naturezaemflores', 154, 1348); c.restore();
  }
}
function sEndIris(c, t) {
  // cream star opens over the last shot into the sign-off
  sFootage(c, t);
  const u = E.inOutCubic(ramp(t, 54.85, 55.45)), R = 2900 * u, rot = Math.PI / 4 * (1 - u);
  star(c, 540, 900, R + 60, rot); c.fillStyle = OR; c.fill();
  c.save(); star(c, 540, 900, R, rot); c.clip(); sEnd(c, t); c.restore();
}

function render(c, t) {
  c.save();
  if (t < 4.7) sArchive(c, t);
  else if (t < 54.85) sFootage(c, t);
  else if (t < 55.45) sEndIris(c, t);
  else sEnd(c, t);
  c.restore();
}

window.seek = async (t) => {
  t = clamp(t, 0, DUR - 1e-6);
  const ns = t < 55.45 ? needed(t) : [];
  const imgs = await Promise.all(ns.map(frameImg));
  FR = {}; ns.forEach((n, i) => { FR[n] = imgs[i]; });
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.filter = 'none';
  render(ctx, t);
};
window.ready = Promise.all([
  ...LOADS,
  document.fonts.load('italic 700 100px Disp'), document.fonts.load('italic 600 100px Disp'),
  document.fonts.load('700 50px UIF'), document.fonts.load('600 50px UIF'),
]).then(() => window.seek(0)).then(() => true);
})();
