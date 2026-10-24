// "Há 1 ano eu não sabia centralizar uma div." — reel 9:16 de pedroborela.dev.
// Every frame is a pure function of time: window.seek(t) paints frame t.
// No transitions, timers or carried state. Seeded noise only (mulberry32).
(() => {
'use strict';
const W = 1080, H = 1920, FPS = 60;

// Controles do Estúdio (estudio.json → window.CONTROLES). Sem controle, vale o padrão.
const CTRL = window.CONTROLES || {};
const cv_ = (k, d) => (CTRL[k] === undefined || CTRL[k] === null || CTRL[k] === '' ? d : CTRL[k]);
const cn_ = (k, d) => (Number.isFinite(+CTRL[k]) && CTRL[k] !== '' && CTRL[k] !== null ? +CTRL[k] : d);
const lista_ = (k, d) => { const v = cv_(k, null); return v ? String(v).split('|').map((x) => x.trim()).filter(Boolean) : d; };

const PAPEL = cv_('corPapel', '#D6D9E9');   // fundo "1 ano atrás" (o lilás do site)
const FOLHA = cv_('corFolha', '#F3F4F9');   // tiras de papel
const TINTA = cv_('corTinta', '#0E0E10');   // tinta
const ESC = cv_('corEscuro', '#0E0E10');    // fundo do site
const AC = cv_('corDestaque', '#2B4BFF');   // único destaque: azul cobalto dos brilhos
const VERDE = cv_('corStatus', '#22C55E');  // bolinha "agenda aberta" do site
const GRAO = cn_('grao', 0.16);
const TREMOR = cn_('tremorCamera', 1);

const hexRgb = (h) => { const n = parseInt(String(h).replace('#', '').padEnd(6, '0').slice(0, 6), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const rgba = (h, a) => `rgba(${hexRgb(h).join(',')},${a})`;

const BEATS = window.BEATS || { offset: 0.324, period: 0.4256 };
const P = BEATS.period;
const B = (i) => BEATS.offset + i * P;
const S16 = P / 4;
const KICKS = BEATS.kicks || [0, 5, 8, 13, 16, 21, 24, 29, 32, 37, 40, 45, 48];
const DUR = BEATS.dur || 21.784;
const TAU = Math.PI * 2;

// ---------- canvases ----------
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
  outCubic: (u) => 1 - Math.pow(1 - u, 3),
  inCubic: (u) => u * u * u,
  inOutCubic: (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2),
  outBack: (u, s = 1.70158) => 1 + (s + 1) * Math.pow(u - 1, 3) + s * Math.pow(u - 1, 2),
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
// damped wobble after an impact at t0
const wob = (t, t0, f = 26, k = 9) => (t < t0 ? 0 : Math.sin((t - t0) * f) * Math.exp(-(t - t0) * k));

// ---------- assets ----------
const PNGS = ['mao_celular', 'aperto_mao', 'buraco_ceu', 'nuvem', 'bomba', 'rasgo_vermelho', 'estrela', 'onda', 'computador', 'raios', 'brilhos', 'olhos_tv',
  ...Array.from({ length: 16 }, (_, i) => `icone_${String(i).padStart(2, '0')}`)];
const JPGS = ['cidade', 'grad_azul', 'grad_lilas', 'grad_aurora'];
const IMG = {};
const loadImg = (n, f) => new Promise((res, rej) => { const im = new Image(); im.onload = () => { IMG[n] = im; res(); }; im.onerror = rej; im.src = 'assets/' + f; });

// ---------- boil: collage pieces jitter on twos (12 fps), like stop motion ----------
let T = 0;
const boil = (seed, amp = 1) => {
  const f = Math.floor(T * 12);
  return [(rnd(seed * 7919 + f) - 0.5) * 3.2 * amp, (rnd(seed * 104729 + f + 3) - 0.5) * 3.2 * amp, (rnd(seed * 31337 + f + 7) - 0.5) * 0.014 * amp];
};
function shadowOn(c, k = 1) { c.shadowColor = 'rgba(8,8,14,0.36)'; c.shadowOffsetX = 7 * k; c.shadowOffsetY = 11 * k; c.shadowBlur = 7 * k; }
function shadowOff(c) { c.shadowColor = 'transparent'; c.shadowOffsetX = 0; c.shadowOffsetY = 0; c.shadowBlur = 0; }

// image sticker centred at x,y
function sticker(c, name, x, y, s, r = 0, o = {}) {
  const im = IMG[name]; if (!im || s <= 0) return;
  const [bx, by, br] = o.boil === 0 ? [0, 0, 0] : boil(o.seed || name.length * 13, o.boil ?? 1);
  c.save();
  c.translate(x + bx, y + by); c.rotate(r + br); c.scale(s * (o.sx || 1), s * (o.sy || 1));
  if (o.shadow !== false) shadowOn(c, o.sh || 1);
  c.drawImage(im, -im.width / 2, -im.height / 2);
  c.restore();
}
// image cover-fit into a rect (caller clips)
function cover(c, im, x, y, w, h, zoom = 1, fx = 0.5, fy = 0.5) {
  const s = Math.max(w / im.width, h / im.height) * zoom;
  const dw = im.width * s, dh = im.height * s;
  c.drawImage(im, x + (w - dw) * fx, y + (h - dh) * fy, dw, dh);
}
function tornPath(c, x, y, w, h, seed, amp = 5, step = 18) {
  const R = mulberry32((seed * 2654435761) >>> 0);
  c.beginPath();
  const edge = (x0, y0, x1, y1, first) => {
    const len = Math.hypot(x1 - x0, y1 - y0) || 1;
    const n = Math.max(2, Math.round(len / step));
    const nx = -(y1 - y0) / len, ny = (x1 - x0) / len;
    for (let i = first ? 0 : 1; i <= n; i++) {
      const u = i / n, j = i === 0 || i === n ? 0 : (R() - 0.5) * 2 * amp;
      const px = x0 + (x1 - x0) * u + nx * j, py = y0 + (y1 - y0) * u + ny * j;
      if (first && i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
  };
  edge(x, y, x + w, y, true); edge(x + w, y, x + w, y + h); edge(x + w, y + h, x, y + h); edge(x, y + h, x, y);
  c.closePath();
}
function rrect(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }

// ---------- type ----------
const gs = (px, w = 700) => `${w} ${px}px GS`;
const jb = (px, w = 500) => `${w} ${px}px JB`;
const fitPx = (txt, width, font) => { ctx.font = font(100); return (100 * width) / ctx.measureText(txt).width; };

// slam in at t0: big → settles; returns null before t0
const slam = (t, t0, d = 0.24, from = 1.42) => {
  if (t < t0) return null;
  const u = ramp(t, t0, t0 + d);
  return { s: lerp(from, 1, E.outBack(u, 2)), r: lerp(0.09, 0, E.outCubic(u)) };
};
// ripped off upward at t0
const away = (t, t0, seed) => {
  const u = ramp(t, t0, t0 + 0.5);
  const e = Math.pow(u, 1.7);
  return { x: (rnd(seed) - 0.5) * 700 * e, y: -2100 * e, r: (rnd(seed + 5) - 0.5) * 2.2 * e };
};

// paper strip with text. x,y = centre (or left edge if o.left)
function strip(c, txt, x, y, px, o = {}) {
  const font = o.mono ? jb(px, o.w || 500) : gs(px, o.w || 700);
  c.font = font;
  const tw = c.measureText(txt).width;
  const padX = px * (o.mono ? 0.42 : 0.3), hh = px * (o.mono ? 1.55 : 1.16);
  const bw = tw + padX * 2;
  const [bx, by, br] = o.boil === 0 ? [0, 0, 0] : boil(o.seed || 3, 0.8);
  const s = o.s ?? 1;
  c.save();
  c.translate((o.left ? x + bw / 2 : x) + bx + (o.dx || 0), y + by + (o.dy || 0));
  c.rotate((o.rot || 0) + br + (o.r || 0));
  c.scale(s, s);
  shadowOn(c, o.sh ?? 1);
  c.fillStyle = o.bg || FOLHA;
  tornPath(c, -bw / 2, -hh / 2, bw, hh, o.seed || 3, o.mono ? 3 : 4.5, 16);
  c.fill();
  shadowOff(c);
  c.fillStyle = o.fg || TINTA;
  c.font = font;
  c.fillText(txt, -tw / 2, px * (o.mono ? 0.36 : 0.35));
  if (o.strike > 0) {
    c.strokeStyle = o.strikeCol || TINTA; c.lineWidth = px * 0.13; c.lineCap = 'round';
    c.beginPath();
    const n = 8, L = (tw + padX) * o.strike;
    for (let i = 0; i <= n; i++) { const xx = -tw / 2 - padX * 0.4 + (L * i) / n; const yy = -px * 0.02 + Math.sin(i * 2.3 + (o.seed || 0)) * px * 0.06; i ? c.lineTo(xx, yy) : c.moveTo(xx, yy); }
    c.stroke();
  }
  c.restore();
  return bw;
}
function pill(c, txt, x, y, px = 32, bg = AC, fg = FOLHA) {
  c.font = jb(px, 700);
  const tw = c.measureText(txt).width, h = px * 1.45;
  c.fillStyle = bg; rrect(c, x - tw / 2 - px * 0.45, y - h / 2, tw + px * 0.9, h, h / 2); c.fill();
  c.fillStyle = fg; c.fillText(txt, x - tw / 2, y + px * 0.36);
}

// ---------- backgrounds (cached once: constant images, no per-frame state) ----------
let GRID_PAPEL = null, GRID_ESC = null, GRAIN = null;
function makeBgs() {
  GRID_PAPEL = mk(); let c = GRID_PAPEL.getContext('2d');
  c.strokeStyle = rgba(AC, 0.085); c.lineWidth = 2;
  for (let x = 0; x <= W; x += 60) { c.beginPath(); c.moveTo(x + 0.5, 0); c.lineTo(x + 0.5, H); c.stroke(); }
  for (let y = 0; y <= H; y += 60) { c.beginPath(); c.moveTo(0, y + 0.5); c.lineTo(W, y + 0.5); c.stroke(); }
  GRID_ESC = mk(); c = GRID_ESC.getContext('2d');
  c.fillStyle = rgba(PAPEL, 0.11);
  for (let x = 30; x < W; x += 60) for (let y = 30; y < H; y += 60) { c.beginPath(); c.arc(x, y, 2.4, 0, TAU); c.fill(); }
  GRAIN = mk(512, 512); c = GRAIN.getContext('2d');
  const id = c.createImageData(512, 512), R = mulberry32(99);
  for (let i = 0; i < id.data.length; i += 4) { const v = 128 + (R() + R() + R() - 1.5) * 120; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
  c.putImageData(id, 0, 0);
}
function fill(c, col) { c.fillStyle = col; c.fillRect(-4000, -4000, 9000, 9000); }

// ---------- the protagonist: a div with a devtools highlight ----------
function drawDiv(c, x, y, w, h, o = {}) {
  c.save();
  c.fillStyle = rgba(AC, o.fillA ?? 0.17); c.fillRect(x, y, w, h);
  c.setLineDash([12, 9]); c.lineDashOffset = -T * 60;
  c.strokeStyle = rgba(AC, 0.6); c.lineWidth = 2.5;
  const pad = Math.min(22, w * 0.08, h * 0.08);
  c.strokeRect(x + pad, y + pad, w - pad * 2, h - pad * 2);
  c.setLineDash([]);
  c.strokeStyle = AC; c.lineWidth = 5; c.strokeRect(x, y, w, h);
  c.fillStyle = FOLHA;
  for (const [hx, hy] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) { c.fillRect(hx - 7, hy - 7, 14, 14); c.strokeStyle = AC; c.lineWidth = 3; c.strokeRect(hx - 7, hy - 7, 14, 14); }
  if (o.tag !== false) {
    c.font = jb(25, 700);
    const tag = o.tag || 'div.caixa', dim = `${Math.round(w)} × ${Math.round(h)}`;
    const t1 = c.measureText(tag).width; c.font = jb(25, 400); const t2 = c.measureText(dim).width;
    const pw = t1 + t2 + 52, ph = 40;
    c.fillStyle = AC; rrect(c, x, y - ph - 12, pw, ph, 8); c.fill();
    c.fillStyle = FOLHA; c.font = jb(25, 700); c.fillText(tag, x + 16, y - 12 - 11);
    c.fillStyle = rgba(FOLHA, 0.72); c.font = jb(25, 400); c.fillText(dim, x + 36 + t1, y - 12 - 11);
  }
  if (o.label) {
    c.font = jb(o.labelPx || 60, 700); c.fillStyle = AC;
    const tw = c.measureText(o.label).width;
    c.fillText(o.label, lerp(x + pad + 14, x + w / 2 - tw / 2, o.inner ?? 1), y + h / 2 + (o.labelPx || 60) * 0.35);
  }
  c.restore();
}
// dashed guides from a box to the frame edges with distance pills (= centred)
function guides(c, x, y, w, h, u, col = AC) {
  if (u <= 0) return;
  c.save();
  c.strokeStyle = col; c.lineWidth = 3; c.setLineDash([14, 10]); c.lineDashOffset = -T * 50;
  const cx = x + w / 2, cy = y + h / 2;
  const seg = (x0, y0, x1, y1) => { c.beginPath(); c.moveTo(x0, y0); c.lineTo(lerp(x0, x1, u), lerp(y0, y1, u)); c.stroke(); };
  seg(x, cy, 0, cy); seg(x + w, cy, W, cy); seg(cx, y, cx, 0); seg(cx, y + h, cx, H);
  c.setLineDash([]);
  if (u > 0.55) {
    const k = E.outBack(ramp(u, 0.55, 1), 2);
    c.save(); c.translate(x / 2, cy); c.scale(k, k); pill(c, String(Math.round(x)), 0, 0); c.restore();
    c.save(); c.translate((x + w + W) / 2, cy); c.scale(k, k); pill(c, String(Math.round(W - x - w)), 0, 0); c.restore();
    c.save(); c.translate(cx, y / 2); c.scale(k, k); pill(c, String(Math.round(y)), 0, 0); c.restore();
    c.save(); c.translate(cx, (y + h + H) / 2); c.scale(k, k); pill(c, String(Math.round(H - y - h)), 0, 0); c.restore();
  }
  c.restore();
}

// ---------- pedroborela.dev hero, in local 390×844 coords ----------
function blobPath(c, x, y, R, t) {
  c.beginPath();
  for (let i = 0; i <= 96; i++) {
    const a = (i / 96) * TAU;
    const r = R * (1 + 0.07 * Math.sin(3 * a + t * 1.6) + 0.045 * Math.sin(5 * a - t * 2.1) + 0.03 * Math.sin(2 * a + t * 0.9));
    const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    i ? c.lineTo(px, py) : c.moveTo(px, py);
  }
  c.closePath();
}
function glassBlob(c, x, y, R, t) {
  c.save();
  blobPath(c, x, y, R, t); c.clip();
  c.save(); c.translate(x, y); c.rotate(t * 0.5); cover(c, IMG.grad_lilas, -R * 1.5, -R * 1.5, R * 3, R * 3); c.restore();
  let g = c.createRadialGradient(x - R * 0.35, y - R * 0.4, 0, x - R * 0.35, y - R * 0.4, R * 0.9);
  g.addColorStop(0, 'rgba(255,255,255,0.75)'); g.addColorStop(0.35, 'rgba(255,255,255,0.12)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(x - R * 2, y - R * 2, R * 4, R * 4);
  g = c.createRadialGradient(x + R * 0.3, y + R * 0.4, R * 0.2, x, y, R * 1.15);
  g.addColorStop(0, 'rgba(14,14,16,0)'); g.addColorStop(1, 'rgba(14,14,16,0.7)');
  c.fillStyle = g; c.fillRect(x - R * 2, y - R * 2, R * 4, R * 4);
  c.restore();
  c.save(); blobPath(c, x, y, R, t); c.strokeStyle = rgba(PAPEL, 0.45); c.lineWidth = R * 0.018; c.stroke(); c.restore();
  c.fillStyle = 'rgba(255,255,255,0.85)';
  c.beginPath(); c.ellipse(x - R * 0.38, y - R * 0.45, R * 0.13, R * 0.06, -0.6, 0, TAU); c.fill();
}
function siteUI(c, t, o = {}) {
  c.save();
  c.beginPath(); c.rect(0, 0, 390, 844); c.clip();
  c.fillStyle = ESC; c.fillRect(0, 0, 390, 844);
  c.fillStyle = PAPEL; c.font = gs(17, 600); c.fillText('pedroborela.dev', 22, 46);
  c.fillRect(330, 34, 38, 2.5); c.fillRect(340, 44, 28, 2.5);
  glassBlob(c, 195, 300, 112 * (1 + 0.1 * (o.breath || 0) * breath(t)), t);
  if (!o.min) {
    c.fillStyle = PAPEL; c.font = gs(33, 600);
    ['Desenvolvimento', 'full-stack, dados', 'e interfaces'].forEach((l, i) => c.fillText(l, 22, 520 + i * 40));
  }
  const pulse = 1 + 0.35 * Math.max(0, 1 - ((t - BEATS.offset) / P - Math.floor((t - BEATS.offset) / P)) * 3);
  c.fillStyle = VERDE; c.beginPath(); c.arc(28, 731, 5 * pulse, 0, TAU); c.fill();
  if (!o.min) { c.fillStyle = PAPEL; c.font = jb(12, 500); c.fillText('Agenda aberta para novos projetos', 42, 735); }
  c.fillStyle = PAPEL; rrect(c, 22, 765, 196, 44, 22); c.fill();
  c.fillStyle = ESC; c.font = gs(15, 600); c.fillText('Vamos conversar  →', 42, 792);
  c.restore();
}
// draw 390×844 local content into a parallelogram given by 3 points (TL, TR, BL)
function intoQuad(c, tl, tr, bl, lw, lh, fn) {
  c.save();
  c.transform((tr[0] - tl[0]) / lw, (tr[1] - tl[1]) / lw, (bl[0] - tl[0]) / lh, (bl[1] - tl[1]) / lh, tl[0], tl[1]);
  fn(c);
  c.restore();
}

// =====================================================================
// shared: commit strips, springs, breathing
// =====================================================================
const spring = (t, t0, w = 16, z = 0.22) => { const d = t - t0; return d <= 0 ? 0 : 1 - Math.exp(-z * w * d) * Math.cos(w * Math.sqrt(1 - z * z) * d); };
const kick = (t, t0, w = 16, z = 0.2) => { const d = t - t0; return d <= 0 ? 0 : Math.exp(-z * w * d) * Math.sin(w * Math.sqrt(1 - z * z) * d); };
const breath = (t) => Math.sin(((t - BEATS.offset) / (P * 4)) * TAU - Math.PI / 2);
// "commit #N" pill + the message on a paper strip, left aligned at x
function commitStrip(c, t, t0, num, msg, x, y, o = {}) {
  const s = slam(t, t0); if (!s) return;
  const a = o.away !== undefined && t > o.away ? away(t, o.away, 400 + y) : { x: 0, y: 0, r: 0 };
  const px = Math.min(o.max || 136, fitPx(`“${msg}”`, o.w || 930, (p) => gs(p)));
  const k = o.scale || 1;
  c.save();
  c.translate(x + a.x, y + a.y); c.rotate(a.r); c.scale(k, k);
  strip(c, `commit #${num}`, 0, 0, 34, { mono: true, w: 700, left: true, s: s.s, r: s.r, rot: -0.02, seed: 300 + num % 97, bg: AC, fg: FOLHA });
  const ms = slam(t, t0 + 0.06);
  if (ms) strip(c, `“${msg}”`, 0, 34 * 0.8 + px * 0.72, px, { left: true, s: ms.s, r: ms.r, rot: 0.012, seed: 330 + num % 89, sh: 1.4, strike: o.strike || 0 });
  if (o.check > 0) { // stamped tick
    c.font = gs(px); const mw = c.measureText(`“${msg}”`).width + px * 0.6;
    const ck = E.outBack(clamp(o.check), 2.4);
    c.save(); c.translate(mw + 70, 34 * 0.8 + px * 0.72); c.scale(ck, ck); c.rotate(-0.12);
    c.fillStyle = AC; c.beginPath(); c.arc(0, 0, 46, 0, TAU); c.fill();
    c.strokeStyle = FOLHA; c.lineWidth = 11; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(-20, 2); c.lineTo(-5, 18); c.lineTo(22, -16); c.stroke();
    c.restore();
  }
  c.restore();
}
const CM = [
  [cn_('commit1n', 1), cv_('commit1', 'centraliza a div')],
  [cn_('commit2n', 2), cv_('commit2', 'agora vai')],
  [cn_('commit3n', 3), cv_('commit3', 'agora foi')],
  [cn_('commit4n', 47), cv_('commit4', 'descobri o grid')],
  [cn_('commit5n', 212), cv_('commit5', 'o botão agora tem mola')],
  [cn_('commit6n', 580), cv_('commit6', 'o site inteiro respira')],
  [cn_('commit7n', 1024), cv_('commit7', 'tudo no lugar')],
];

// =====================================================================
// S1 + S2 — the page: the div that won't centre, three commits, the snap  [0, B16)
// =====================================================================
const HOOK = [cv_('gancho1', 'Há 3 anos'), cv_('gancho2', 'eu não sabia'), cv_('gancho3', 'centralizar'), cv_('gancho4', 'uma div.')];
const HOOK_W = [700, 900, 960, 660];
const HOOK_T = [-0.13, B(1), B(2), B(3)];
const TENT = lista_('tentativas', ['text-align: center;', 'margin: 0 auto;', 'vertical-align: middle;', 'top: 50%; left: 50%;', 'margin-top: 37%;', '!important']);
const TENT_B = [1, 3, 4, 5, 6, 7];
const SOLUCAO = lista_('solucao', ['display: flex;', 'justify-content: center;', 'align-items: center;']);
const BOX = 260;
const CENTRO = [(W - BOX) / 2, (H - BOX) / 2];
const BOXK = [[-0.25, -330, 140], [B(0) - 0.16, 50, 140], [B(3) - 0.09, 410, 140], [B(5) - 0.09, 540, 960], [B(6) - 0.09, 760, 1250],
  [B(8) - 0.09, 730, 1500], [B(10) - 0.09, 80, 1120], [B(12) - 0.09, CENTRO[0] + 34, CENTRO[1] + 26], [B(13) - 0.1, CENTRO[0], CENTRO[1]]];
let LAY = null;
function lay() {
  if (LAY) return LAY;
  const hook = HOOK.map((s, i) => fitPx(s, HOOK_W[i], (p) => gs(p)));
  const ys = []; let y = 330;
  hook.forEach((px) => { ys.push(y + px * 0.58); y += px * 1.16 + 26; });
  LAY = { hook, ys };
  return LAY;
}
function boxPos(t) {
  let x = BOXK[0][1], y = BOXK[0][2];
  for (let i = 1; i < BOXK.length; i++) {
    const [k, kx, ky] = BOXK[i];
    const u = E.outBack(ramp(t, k, k + 0.24), 1.5);
    x = lerp(x, kx, u); y = lerp(y, ky, u);
  }
  x += wob(t, B(4), 70, 7) * 18;
  if (t > B(7) && t < B(8) - 0.09) { const f = Math.floor(t * 24); x += (rnd(f * 3) - 0.5) * 70; y += (rnd(f * 3 + 1) - 0.5) * 50; }
  return [x, y];
}
function sPagina(c, t) {
  const L = lay();
  fill(c, PAPEL);
  c.drawImage(GRID_PAPEL, 0, 0);
  const [bx, by] = boxPos(t);
  const snapped = t >= B(13) - 0.1;
  const sq = snapped ? wob(t, B(13) + 0.02, 30, 8) * 0.14 : 0;
  if (t > B(5) - 0.05 && t < B(13)) { // where the centre is
    c.save(); c.strokeStyle = rgba(TINTA, 0.55); c.lineWidth = 2; c.setLineDash([8, 8]);
    c.beginPath(); c.moveTo(0, 960); c.lineTo(W, 960); c.moveTo(540, 0); c.lineTo(540, H); c.stroke();
    c.setLineDash([]); c.strokeStyle = TINTA; c.lineWidth = 4; c.beginPath(); c.arc(540, 960, 16, 0, TAU); c.stroke();
    c.restore();
  }
  if (t < B(15)) guides(c, CENTRO[0], CENTRO[1], BOX, BOX, E.outCubic(ramp(t, B(13) + 0.04, B(13) + 0.36)));
  if (t < B(15)) {
    c.save();
    c.translate(bx + BOX / 2, by + BOX / 2); c.scale(1 + sq, 1 - sq); c.translate(-(bx + BOX / 2), -(by + BOX / 2));
    if (t > B(7) && t < B(8) - 0.09) { const f = Math.floor(t * 24); c.strokeStyle = rgba(TINTA, 0.6); c.lineWidth = 3; c.strokeRect(bx + (rnd(f) - 0.5) * 40, by + (rnd(f + 9) - 0.5) * 40, BOX, BOX); }
    drawDiv(c, bx, by, BOX, BOX, { label: 'div', inner: E.outCubic(ramp(t, B(1), B(1) + 0.2)) });
    c.restore();
  } else celulas(c, t);
  // css attempts pile
  TENT.forEach((txt, i) => {
    const t0 = B(TENT_B[i] || 7);
    const s = slam(t, t0, 0.2, 1.3); if (!s) return;
    const a = away(t, B(8) - 0.05 + i * 0.02, 70 + i);
    strip(c, txt, 52 + a.x, 1270 + i * 90 + a.y, 50, { mono: true, left: true, s: s.s, r: s.r + a.r, rot: (i % 2 ? 0.03 : -0.026), seed: 20 + i, strike: E.outCubic(ramp(t, t0 + 0.2, t0 + 0.36)) });
  });
  // the hook
  HOOK.forEach((txt, i) => {
    const s = slam(t, HOOK_T[i]); if (!s) return;
    const a = away(t, B(8) - 0.09 + i * 0.03, 50 + i);
    const acc = i === 2;
    strip(c, txt, 64 + a.x, L.ys[i] + a.y, L.hook[i], { left: true, s: s.s, r: s.r + a.r, rot: [-0.03, 0.018, -0.022, 0.026][i], seed: 10 + i, bg: acc ? AC : FOLHA, fg: acc ? FOLHA : TINTA, sh: 1.3 });
  });
  // three commits, two crossed out, the third one lands
  const awayT = B(15) - 0.06;
  commitStrip(c, t, B(8), CM[0][0], CM[0][1], 64, 200, { max: 112, strike: E.outCubic(ramp(t, B(10), B(10) + 0.2)), away: awayT });
  commitStrip(c, t, B(10), CM[1][0], CM[1][1], 64, 420, { max: 112, strike: E.outCubic(ramp(t, B(12), B(12) + 0.2)), away: awayT + 0.03 });
  commitStrip(c, t, B(12), CM[2][0], CM[2][1], 64, 640, { max: 112, check: ramp(t, B(13) + 0.08, B(13) + 0.34), away: awayT + 0.06 });
  // the fix
  SOLUCAO.forEach((ln, i) => {
    const s = slam(t, B(13) + i * S16); if (!s) return;
    const a = away(t, awayT + 0.04 * i, 360 + i);
    strip(c, ln, 540 + a.x, 1230 + i * 92 + a.y, 52, { mono: true, w: 700, s: s.s, r: s.r + a.r, rot: i % 2 ? 0.015 : -0.02, seed: 31 + i, bg: AC, fg: FOLHA });
  });
}

// =====================================================================
// S3 — commit #47 "descobri o grid": the div clones itself into a grid  [B15, B24)
// =====================================================================
const G = { x: 60, y: 520, w: 960, h: 1130, gap: 24 };
const gw = (G.w - G.gap * 2) / 3, gh = (G.h - G.gap * 3) / 4;
const cell = (c0, r0, cs, rs) => [G.x + c0 * (gw + G.gap), G.y + r0 * (gh + G.gap), cs * gw + (cs - 1) * G.gap, rs * gh + (rs - 1) * G.gap];
const TILES = [ // [col,row,colspan,rowspan,kind]
  [0, 0, 2, 1, 'cidade'], [2, 0, 1, 2, 'onda'], [0, 1, 1, 1, 'estrela'], [1, 1, 1, 1, 'div'],
  [0, 2, 1, 2, 'site'], [1, 2, 2, 1, 'botao'], [1, 3, 1, 1, 'computador'], [2, 3, 1, 1, 'icones'],
];
const REFLOW = () => B(21);
function tileRect(i, t) {
  const [c0, r0, cs, rs] = TILES[i];
  const a = cell(c0, r0, cs, rs), b = cell(3 - c0 - cs, r0, cs, rs); // mirrored flow on the kick
  const u = E.outBack(ramp(t, REFLOW() + i * 0.025, REFLOW() + 0.4 + i * 0.025), 1.4);
  return [lerp(a[0], b[0], u), a[1], a[2], a[3]];
}
function celulas(c, t) { // empty div clones flying out of the centred div (B15→B16)
  TILES.forEach((tl, i) => {
    const u = E.outExpo(ramp(t, B(15) + i * 0.03, B(15) + 0.42 + i * 0.03));
    const [x, y, w, h] = tileRect(i, t);
    const X = lerp(CENTRO[0], x, u), Y = lerp(CENTRO[1], y, u), Wd = lerp(BOX, w, u), Hd = lerp(BOX, h, u);
    drawDiv(c, X, Y, Wd, Hd, { tag: tl[4] === 'div' ? 'div' : false, label: tl[4] === 'div' ? 'div' : '', fillA: 0.12 });
  });
}
function miniBotao(c, x, y, w, h, t) {
  cover(c, IMG.grad_lilas, x, y, w, h);
  const bw = w * 0.62, bh = h * 0.34;
  c.fillStyle = AC; rrect(c, x + (w - bw) / 2, y + (h - bh) / 2 + 10, bw, bh, bh / 2); c.fill();
  c.fillStyle = FOLHA; rrect(c, x + (w - bw) / 2, y + (h - bh) / 2, bw, bh, bh / 2); c.fill();
  c.strokeStyle = TINTA; c.lineWidth = 4; c.stroke();
  c.fillStyle = TINTA; c.font = gs(bh * 0.42, 600); const lb = cv_('botao', 'Enviar'); c.fillText(lb, x + w / 2 - c.measureText(lb).width / 2, y + h / 2 + bh * 0.15);
}
function tileContent(c, k, x, y, w, h, t) {
  if (k === 'cidade') cover(c, IMG.cidade, x, y, w, h, 1.15, 0.5, 0.42 + Math.sin(t) * 0.05);
  else if (k === 'onda') cover(c, IMG.onda, x, y, w, h, 1.05 + (t - B(16)) * 0.04, 0.5, 0.6);
  else if (k === 'estrela') { c.fillStyle = PAPEL; c.fillRect(x, y, w, h); sticker(c, 'estrela', x + w / 2, y + h / 2, 0.42, t * 0.7, { shadow: false }); }
  else if (k === 'site') { c.save(); c.translate(x + (w - 390 * (h / 844)) / 2, y); c.scale(h / 844, h / 844); siteUI(c, t, { min: true }); c.restore(); }
  else if (k === 'botao') miniBotao(c, x, y, w, h, t);
  else if (k === 'computador') { c.fillStyle = PAPEL; c.fillRect(x, y, w, h); sticker(c, 'computador', x + w / 2, y + h / 2 + 8, 0.3, 0.03, { seed: 152, shadow: false }); }
  else if (k === 'icones') { c.fillStyle = FOLHA; c.fillRect(x, y, w, h); ['icone_00', 'icone_07', 'icone_15', 'icone_13'].forEach((n, i) => sticker(c, n, x + w * (0.28 + (i % 2) * 0.44), y + h * (0.28 + Math.floor(i / 2) * 0.44), 0.33, Math.sin(t * 2 + i) * 0.08, { seed: 160 + i, shadow: false })); }
}
function sGrade(c, t) {
  // push into the button tile at the end
  const bi = TILES.findIndex((x) => x[4] === 'botao');
  const [bxr, byr, bwr, bhr] = tileRect(bi, t);
  const fx = bxr + bwr / 2, fy = byr + bhr / 2;
  const zs = Math.exp(Math.log(4.2) * E.inCubic(ramp(t, B(23) + 0.05, B(24))));
  c.save();
  c.translate(fx, fy); c.scale(zs, zs); c.translate(-fx, -fy);
  fill(c, PAPEL); c.drawImage(GRID_PAPEL, 0, 0);
  TILES.forEach((tl, i) => {
    const kind = tl[4];
    const t0 = B(17) + i * S16;
    const [x, y, w, h] = tileRect(i, t);
    if (kind === 'div' || t < t0) { drawDiv(c, x, y, w, h, { tag: kind === 'div' ? 'div' : false, label: kind === 'div' ? 'div' : '', fillA: 0.12 }); if (kind === 'div') return; if (t < t0) return; }
    const s = slam(t, t0, 0.24, 1.3);
    const [bx, by, br] = boil(170 + i, 0.7);
    c.save();
    c.translate(x + w / 2 + bx, y + h / 2 + by); c.rotate(s.r + br + (rnd(i + 40) - 0.5) * 0.03); c.scale(s.s, s.s);
    shadowOn(c, 1.4); c.fillStyle = FOLHA; tornPath(c, -w / 2, -h / 2, w, h, 180 + i, 3.5, 16); c.fill(); shadowOff(c);
    c.save(); c.beginPath(); c.rect(-w / 2 + 12, -h / 2 + 12, w - 24, h - 24); c.clip();
    tileContent(c, kind, -w / 2 + 12, -h / 2 + 12, w - 24, h - 24, t);
    c.restore();
    c.restore();
  });
  // grid-template label rides the reflow
  const gl = slam(t, B(19), 0.24);
  if (gl) {
    const lab = t < REFLOW() ? 'grid-template-columns: repeat(3, 1fr);' : 'direction: rtl;';
    strip(c, lab, 540, 1700, 34, { mono: true, w: 700, s: t < REFLOW() ? gl.s : (slam(t, REFLOW()) || gl).s, rot: -0.012, seed: t < REFLOW() ? 391 : 392, bg: AC, fg: FOLHA });
  }
  c.restore();
  commitStrip(c, t, B(16), CM[3][0], CM[3][1], 64, 250, {});
}

// =====================================================================
// S4 — commit #212 "o botão agora tem mola": a button on a real spring  [B24, B31)
// =====================================================================
const BOTAO = cv_('botao', 'Enviar'), BOTAO2 = cv_('botaoClicado', 'Enviado ✓');
function coil(c, x, y0, y1, wdt, n, col) {
  c.save();
  c.strokeStyle = col; c.lineWidth = 12; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(x, y0);
  const L = y1 - y0;
  for (let i = 0; i <= n * 2; i++) { const yy = y0 + 20 + ((L - 40) * i) / (n * 2); c.lineTo(x + (i === 0 || i === n * 2 ? 0 : i % 2 ? wdt / 2 : -wdt / 2), yy); }
  c.lineTo(x, y1); c.stroke();
  c.restore();
}
function sBotao(c, t) {
  const land = lerp(1.6, 1, E.outExpo(ramp(t, B(24), B(24) + 0.4)));
  c.save();
  c.translate(540, 1050); c.scale(land, land); c.translate(-540, -1050);
  fill(c, ESC); c.drawImage(GRID_ESC, 0, 0);
  const tc = B(26), t2 = B(28), t3 = B(29);
  // vertical offset: entrance spring, press on click, launch on the kick
  let dy = lerp(-1300, 0, spring(t, B(24) - 0.05, 13, 0.18));
  dy += 190 * kick(t, tc, 15, 0.13);
  dy += -460 * kick(t, t3, 11, 0.16);
  const sx = 1 + 0.32 * kick(t, t2, 17, 0.14) + 0.12 * kick(t, tc + 0.02, 20, 0.2);
  const sy = 1 / sx;
  const REST = 1050, BASE = 1600;
  const by = REST + dy;
  // base + coil
  const bs = slam(t, B(24), 0.22, 1.3);
  if (bs) {
    coil(c, 540, by + 80, BASE - 18, 190, 7, rgba(PAPEL, 0.9));
    c.save(); c.translate(540, BASE + 8); c.scale(bs.s, bs.s); shadowOn(c, 1.2); c.fillStyle = FOLHA; tornPath(c, -240, -26, 480, 52, 411, 3, 16); c.fill(); c.restore();
  }
  const done = t > tc + 0.05;
  const bw = lerp(640, 560, E.outBack(ramp(t, tc + 0.05, tc + 0.3), 2)), bh = 170;
  c.save();
  c.translate(540, by); c.scale(sx, sy); c.rotate(kick(t, t3, 9, 0.2) * 0.12);
  c.fillStyle = AC; rrect(c, -bw / 2, -bh / 2 + 20, bw, bh, 85); c.fill();
  c.fillStyle = done ? AC : FOLHA; rrect(c, -bw / 2, -bh / 2, bw, bh, 85); c.fill();
  c.strokeStyle = TINTA; c.lineWidth = 6; c.stroke();
  c.fillStyle = done ? FOLHA : TINTA; c.font = gs(66, 600);
  const lab = done ? BOTAO2 : BOTAO;
  c.fillText(lab, -c.measureText(lab).width / 2, 23);
  c.restore();
  if (t > tc) { const u = ramp(t, tc, tc + 0.45); c.strokeStyle = rgba(AC, 1 - u); c.lineWidth = 12 * (1 - u); c.beginPath(); c.arc(700, REST + 30, 30 + 320 * E.outCubic(u), 0, TAU); c.stroke(); }
  // cursor: comes in, clicks, pokes the side, then leaves
  const cu = E.outCubic(ramp(t, B(25), tc));
  const cu2 = E.inOutCubic(ramp(t, tc + 0.25, t2 - 0.05));
  const cu3 = E.inCubic(ramp(t, t2 + 0.15, t3));
  const cxp = lerp(lerp(lerp(1080, 700, cu), 880, cu2), 1300, cu3), cyp = lerp(lerp(1900, REST + 30, cu), REST + 10, cu2) + dy * 0.0;
  sticker(c, 'icone_14', cxp + 30, cyp + 50, 0.45 * ((t > tc && t < tc + 0.1) || (t > t2 && t < t2 + 0.1) ? 0.86 : 1), -0.1, { seed: 430, sh: 0.8 });
  // pixel friends bounce in on springs after the launch
  [['icone_00', 210, 760], ['icone_15', 880, 720], ['icone_13', 180, 1380], ['icone_07', 900, 1380]].forEach(([n, x, y], i) => {
    const t0 = t3 + 0.12 + i * S16;
    if (t < t0) return;
    const sp = spring(t, t0, 18, 0.2);
    sticker(c, n, x, y + (1 - sp) * 120, 0.5 * sp, (i % 2 ? 0.1 : -0.1) * kick(t, t0, 12, 0.2), { seed: 440 + i, sh: 1.2 });
  });
  const br = slam(t, tc + 0.02, 0.3, 0.1);
  if (br && t < t3) sticker(c, 'brilhos', 880, REST - 220, 0.5 * br.s, 0.15, { seed: 450 });
  c.restore();
  commitStrip(c, t, B(24) + S16, CM[4][0], CM[4][1], 64, 250, {});
}

// =====================================================================
// S5 — commit #580 "o site inteiro respira": sky, city, hand, phone, then the site  [B31, B37)
// =====================================================================
const MAO = { x: 540, y: 1230, s: 1.16, tl: [374, 72], tr: [612, 64], bl: [300, 618] };
function maoPose(t) {
  const u = E.outBack(ramp(t, B(32) - 0.1, B(32) + 0.18), 1.4);
  return { x: MAO.x, y: lerp(MAO.y + 1300, MAO.y, u) + Math.sin(t * 2.2) * 8, r: lerp(0.25, -0.04, u) + Math.sin(t * 1.7) * 0.012 };
}
function maoToWorld(p, pose) {
  const im = IMG.mao_celular, s = MAO.s;
  const lx = (p[0] - im.width / 2) * s, ly = (p[1] - im.height / 2) * s;
  const cs = Math.cos(pose.r), sn = Math.sin(pose.r);
  return [pose.x + lx * cs - ly * sn, pose.y + lx * sn + ly * cs];
}
function sCeu(c, t) {
  const pose = maoPose(t);
  const scr = maoToWorld([456, 345], pose);
  const land = lerp(1.5, 1, E.outExpo(ramp(t, B(31), B(31) + 0.5)));
  const push = Math.exp(Math.log(5) * E.inCubic(ramp(t, B(35) + 0.15, B(36))));
  c.save();
  c.translate(scr[0], scr[1]); c.scale(land * push, land * push); c.translate(-scr[0], -scr[1]);
  const bc = IMG.buraco_ceu;
  c.save();
  const sk = Math.max(W / 560, H / 780) * 1.06;
  c.translate(540, 960 - (t - B(31)) * 30); c.scale(sk, sk);
  c.drawImage(bc, 150, 120, 560, 780, -280, -390, 560, 780);
  c.restore();
  c.fillStyle = rgba(AC, 0.12); c.fillRect(-100, -100, W + 200, H + 200);
  sticker(c, 'nuvem', 260 + (t - B(31)) * 70, 560, 0.95, -0.03, { seed: 51 });
  sticker(c, 'nuvem', 900 - (t - B(31)) * 40, 800, 0.55, 0.05, { seed: 52 });
  const st = slam(t, B(31) + S16 * 2, 0.3, 0.1);
  if (st) sticker(c, 'estrela', 905, 1060, 0.42 * st.s, t * 0.8, { seed: 53 });
  const cu = E.outExpo(ramp(t, B(31), B(31) + 0.45));
  const cy = lerp(H + 50, 1080, cu);
  c.save(); c.translate(540, cy); c.rotate(-0.025);
  const cs = 1180 / IMG.cidade.width;
  shadowOn(c, 1.6);
  tornPath(c, -590, 0, 1180, IMG.cidade.height * cs, 61, 10, 22); c.fillStyle = FOLHA; c.fill();
  shadowOff(c);
  c.save(); tornPath(c, -584, 6, 1168, IMG.cidade.height * cs, 62, 9, 22); c.clip();
  c.drawImage(IMG.cidade, -590, 0, 1180, IMG.cidade.height * cs);
  c.restore(); c.restore();
  if (t > B(32) - 0.1) {
    sticker(c, 'mao_celular', pose.x, pose.y, MAO.s, pose.r, { boil: 0, sh: 1.8 });
    c.save();
    c.translate(pose.x, pose.y); c.rotate(pose.r); c.scale(MAO.s, MAO.s); c.translate(-IMG.mao_celular.width / 2, -IMG.mao_celular.height / 2);
    intoQuad(c, MAO.tl, MAO.tr, MAO.bl, 390, 844, (k) => siteUI(k, t, { breath: 1, min: true }));
    c.restore();
  }
  const br = slam(t, B(34), 0.3, 0.1);
  if (br) sticker(c, 'brilhos', 870, 780, 0.55 * br.s, 0.1, { seed: 54 });
  c.restore();
}
function sSite(c, t) { // the site, full frame, breathing
  fill(c, ESC);
  const land = lerp(1.35, 1, E.outExpo(ramp(t, B(36), B(36) + 0.4)));
  c.save();
  c.translate(540, 900); c.scale(land, land); c.translate(-540, -900);
  c.translate(0, 120); c.scale(W / 390, W / 390);
  siteUI(c, t, { breath: 1.6, min: true });
  c.restore();
}
function sRespira(c, t) {
  if (t < B(36)) sCeu(c, t); else sSite(c, t);
  commitStrip(c, t, B(31) + S16, CM[5][0], CM[5][1], 64, 250, { scale: 1 + 0.025 * breath(t) });
}

// =====================================================================
// S6 — commit #1024 "tudo no lugar": the frame bursts, a messy pile, tidy up  [B37, B45)
// =====================================================================
const ITENS = ['estrela', 'icone_00', 'computador', 'bomba', 'aperto_mao', 'icone_15', 'nuvem', 'olhos_tv', 'icone_07'];
const TIDY = { cell: 250, gap: 50, x0: 115, y0: 580 };
let SHATTER = null;
function shatterImg() {
  if (SHATTER) return SHATTER;
  SHATTER = mk(); const k = SHATTER.getContext('2d', { alpha: false });
  const keep = T; T = B(37) - 1e-3;
  sRespira(k, B(37) - 1e-3);
  T = keep;
  return SHATTER;
}
function shards(c, t, t0, O) {
  const dt = t - t0; if (dt < 0 || dt > 0.9) return;
  const img = shatterImg();
  const cols = 3, rows = 5, R = mulberry32(5);
  const V = [];
  for (let j = 0; j <= rows; j++) { V.push([]); for (let i = 0; i <= cols; i++) { const ex = i === 0 || i === cols, ey = j === 0 || j === rows; V[j].push([(i / cols) * W + (ex ? 0 : (R() - 0.5) * 180), (j / rows) * H + (ey ? 0 : (R() - 0.5) * 200)]); } }
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const q = [V[j][i], V[j][i + 1], V[j + 1][i + 1], V[j + 1][i]];
    const pc = [(q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2];
    const dx = pc[0] - O[0], dy = pc[1] - O[1], d = Math.hypot(dx, dy) || 1;
    const sp = 1400 + rnd(i * 7 + j * 13) * 900;
    const ox = (dx / d) * sp * dt, oy = (dy / d) * sp * dt + 2600 * dt * dt;
    const rot = (rnd(i * 31 + j * 5) - 0.5) * 7 * dt;
    c.save();
    c.translate(pc[0] + ox, pc[1] + oy); c.rotate(rot); c.translate(-pc[0], -pc[1]);
    c.beginPath(); q.forEach((p, n) => (n ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath();
    shadowOn(c, 1.4); c.fillStyle = FOLHA; c.fill(); shadowOff(c);
    c.save(); c.clip(); c.drawImage(img, 0, 0); c.restore();
    c.strokeStyle = FOLHA; c.lineWidth = 7; c.stroke();
    c.restore();
  }
}
function sLugar(c, t) {
  fill(c, PAPEL); c.drawImage(GRID_PAPEL, 0, 0);
  const tTidy = B(40), tSuck = B(44);
  const { cell: CS, gap: GP, x0, y0 } = TIDY;
  const tidyU = (i) => E.outBack(ramp(t, tTidy + i * 0.022, tTidy + 0.45 + i * 0.022), 1.5);
  const suck = E.inExpo(ramp(t, tSuck, B(45) - 0.02));
  // selection boxes + spacing once tidy
  const sel = ramp(t, tTidy + 0.35, tTidy + 0.6);
  if (sel > 0 && suck < 0.05) {
    c.save();
    for (let i = 0; i < 9; i++) { const cx = x0 + (i % 3) * (CS + GP), cy = y0 + Math.floor(i / 3) * (CS + GP); c.strokeStyle = AC; c.lineWidth = 3; c.setLineDash([10, 8]); c.lineDashOffset = -T * 40; c.strokeRect(cx, cy, CS, CS); }
    c.setLineDash([]);
    const k = E.outBack(ramp(t, tTidy + 0.5, tTidy + 0.8), 2);
    for (let r = 0; r < 3; r++) for (let q = 0; q < 2; q++) { // horizontal gaps
      const gx = x0 + (q + 1) * CS + q * GP + GP / 2, gy = y0 + r * (CS + GP) + CS / 2;
      c.save(); c.translate(gx, gy); c.scale(k, k); pill(c, String(GP), 0, 0, 26); c.restore();
    }
    for (let q = 0; q < 2; q++) for (let col = 0; col < 3; col++) { // vertical gaps
      const gx = x0 + col * (CS + GP) + CS / 2, gy = y0 + (q + 1) * CS + q * GP + GP / 2;
      c.save(); c.translate(gx, gy); c.scale(k, k); pill(c, String(GP), 0, 0, 26); c.restore();
    }
    c.restore();
  }
  ITENS.forEach((n, i) => {
    const t0 = B(37) + 0.15 + i * S16 * 0.75;
    const s = slam(t, t0, 0.24, 1.6); if (!s) return;
    const im = IMG[n];
    const mx = 170 + rnd(i * 11 + 3) * 740, my = 560 + rnd(i * 17 + 5) * 1000, mr = (rnd(i * 23 + 1) - 0.5) * 1.2;
    const ms = (0.5 + rnd(i * 29) * 0.5) * (300 / Math.max(im.width, im.height));
    const tx = x0 + (i % 3) * (CS + GP) + CS / 2, ty = y0 + Math.floor(i / 3) * (CS + GP) + CS / 2;
    const ts = (CS * 0.82) / Math.max(im.width, im.height);
    const u = tidyU(i);
    let x = lerp(mx, tx, u), y = lerp(my, ty, u), sc = lerp(ms, ts, u) * s.s, r = lerp(mr, 0, u) + s.r;
    x = lerp(x, 540, suck); y = lerp(y, 960, suck); sc *= 1 - suck;
    sticker(c, n, x, y, sc, r, { seed: 500 + i, boil: u > 0.9 ? 0.3 : 1 });
  });
  shards(c, t, B(37), [540, 960]);
  if (suck < 0.6) commitStrip(c, t, B(37) + S16 * 2, CM[6][0], CM[6][1], 64, 250, { away: tSuck - 0.1 });
}

// =====================================================================
// END — pedroborela.dev, perfectly centred, and the push  [B45, DUR]
// =====================================================================
const FIM = { x: 70, y: 820, w: 940, h: 280 };
const MARCA = cv_('marca', 'pedroborela.dev');
const CMD = cv_('comando', 'git push --o-próximo-ano');
const CTA = cv_('cta', 'Me segue pra ver o commit #1025.');
function sFim(c, t) {
  fill(c, ESC); c.drawImage(GRID_ESC, 0, 0);
  const t0 = B(45);
  guides(c, FIM.x, FIM.y, FIM.w, FIM.h, E.outCubic(ramp(t, t0 + 0.1, t0 + 0.45)));
  const bu = E.outExpo(ramp(t, t0 - 0.05, t0 + 0.3));
  const bw = lerp(BOX, FIM.w, bu), bh = lerp(BOX, FIM.h, bu);
  drawDiv(c, 540 - bw / 2, 960 - bh / 2, bw, bh, { tag: 'div.marca', fillA: 0.08 });
  const px = fitPx(MARCA, 820, (p) => gs(p, 700));
  c.font = gs(px, 700);
  const tw = c.measureText(MARCA).width;
  let x = 540 - tw / 2;
  const by = FIM.y + FIM.h / 2 + px * 0.33;
  [...MARCA].forEach((ch, i) => {
    const cw = c.measureText(ch).width;
    const tl = t0 + 0.02 + i * 0.016;
    if (t >= tl) {
      const u = ramp(t, tl, tl + 0.26);
      const s = lerp(1.9, 1, E.outBack(u, 2.2)), dy = lerp(-90, 0, E.outCubic(u));
      c.save(); c.translate(x + cw / 2, by - px * 0.33 + dy); c.scale(s, s);
      c.fillStyle = ch === '.' ? AC : PAPEL; c.font = gs(px, 700);
      c.fillText(ch, -cw / 2, px * 0.33);
      c.restore();
    }
    x += cw;
  });
  // the command, typed, on a dark strip that hides the guide
  const tt = B(46);
  if (t > tt) {
    const n = Math.min(CMD.length, Math.floor((t - tt) * 48));
    c.font = jb(44, 500);
    const full = c.measureText('$ ' + CMD).width;
    const lx = 540 - full / 2, ly = 1250;
    c.fillStyle = ESC; c.fillRect(lx - 24, ly - 46, full + 60, 66);
    c.fillStyle = AC; c.font = jb(44, 700); c.fillText('$', lx, ly);
    c.fillStyle = PAPEL; c.font = jb(44, 500); c.fillText(CMD.slice(0, n), lx + c.measureText('$ ').width, ly);
    const cx = lx + c.measureText('$ ' + CMD.slice(0, n)).width + 4;
    if (n < CMD.length || Math.floor(t * 3) % 2 === 0) { c.fillStyle = PAPEL; c.fillRect(cx, ly - 36, 22, 44); }
  }
  // CTA: the next commit is the follow
  const so = slam(t, B(47), 0.24, 1.3);
  if (so) {
    const [pre, num] = CTA.includes('#') ? [CTA.slice(0, CTA.lastIndexOf('#')), CTA.slice(CTA.lastIndexOf('#'))] : [CTA, ''];
    c.font = gs(54, 600);
    const w1 = c.measureText(pre).width, w2 = c.measureText(num).width, sw = w1 + w2;
    c.save(); c.translate(540, 1370); c.scale(so.s, so.s); c.rotate(so.r * 0.5);
    c.fillStyle = ESC; c.fillRect(-sw / 2 - 24, -50, sw + 48, 76);
    c.fillStyle = PAPEL; c.fillText(pre, -sw / 2, 0);
    if (num) { c.fillStyle = AC; c.fillText(num, -sw / 2 + w1, 0); }
    c.restore();
  }
  const sp = slam(t, B(48) + S16, 0.3, 0.1);
  if (sp) sticker(c, 'brilhos', 930, 690, 0.36 * sp.s, 0.15, { seed: 221 });
  const es = slam(t, t0 + 0.3, 0.3, 0.1);
  if (es) sticker(c, 'estrela', 150, 690, 0.22 * es.s, t * 0.9, { seed: 222 });
}

// ---------- master ----------
function camera(c, t) {
  let s = 1, r = 0;
  for (const k of KICKS) {
    const d = t - B(k); if (d < 0 || d > 0.6) continue;
    s += 0.028 * Math.exp(-d * 11) * TREMOR;
    r += 0.006 * Math.sin(d * 46) * Math.exp(-d * 9) * TREMOR;
  }
  c.translate(540, 960); c.scale(s, s); c.rotate(r); c.translate(-540, -960);
}
function render(c, t) {
  T = t;
  c.save();
  camera(c, t);
  if (t < B(16)) sPagina(c, t);
  else if (t < B(24)) sGrade(c, t);
  else if (t < B(31)) sBotao(c, t);
  else if (t < B(37)) sRespira(c, t);
  else if (t < B(45) - 0.02) sLugar(c, t);
  else sFim(c, t);
  c.restore();
}

let MB = Math.max(1, Math.round(cn_('desfoqueSubquadros', 6)));
const SHUTTER = 0.5 / FPS;
window.seek = (t) => {
  for (let k = 0; k < MB; k++) {
    const ts = clamp(t + (MB === 1 ? 0 : (k / (MB - 1) - 0.5) * SHUTTER), 0, DUR - 1e-6);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.setLineDash([]); shadowOff(ctx);
    render(ctx, ts);
    out.globalAlpha = 1 / (k + 1);
    out.drawImage(work, 0, 0);
  }
  // paper grain, boiling at 12 fps
  out.globalAlpha = GRAO;
  out.globalCompositeOperation = 'overlay';
  const f = Math.floor(t * 12);
  const ox = Math.floor(rnd(f) * 512), oy = Math.floor(rnd(f + 77) * 512);
  for (let x = -ox; x < W; x += 512) for (let y = -oy; y < H; y += 512) out.drawImage(GRAIN, x, y);
  out.globalCompositeOperation = 'source-over';
  out.globalAlpha = 1;
};
window.setMB = (n) => { MB = n; };
window.FILM = { W, H, FPS, DUR, beats: BEATS };
window.ready = Promise.all([
  ...PNGS.map((n) => loadImg(n, n + '.png')),
  ...JPGS.map((n) => loadImg(n, n + '.jpg')),
  document.fonts.load('700 100px GS'), document.fonts.load('600 100px GS'), document.fonts.load('500 100px GS'),
  document.fonts.load('400 40px JB'), document.fonts.load('500 40px JB'), document.fonts.load('700 40px JB'),
]).then(() => { makeBgs(); window.seek(0); return true; });

// Preview mode only (?play): realtime loop driven by the audio clock.
if (location.search.includes('play')) {
  document.body.classList.add('play');
  const au = new Audio('out/trilha.wav');
  MB = 1;
  window.ready.then(() => {
    document.body.addEventListener('click', () => { au.currentTime = 0; au.play(); });
    const loop = () => { window.seek(au.paused ? 0 : au.currentTime % DUR); requestAnimationFrame(loop); };
    loop();
  });
}
})();
