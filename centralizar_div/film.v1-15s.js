// "Há 1 ano eu não sabia centralizar uma div." — reel 9:16 de pedroborela.dev.
// Every frame is a pure function of time: window.seek(t) paints frame t.
// No transitions, timers or carried state. Seeded noise only (mulberry32).
(() => {
'use strict';
const W = 1080, H = 1920, FPS = 60, DUR = 15;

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
const KICKS = [0, 5, 8, 13, 16, 21, 24, 29, 32];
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
  glassBlob(c, 195, 300, 112, t);
  c.fillStyle = PAPEL; c.font = gs(33, 600);
  ['Desenvolvimento', 'full-stack, dados', 'e interfaces'].forEach((l, i) => c.fillText(l, 22, 520 + i * 40));
  c.fillStyle = rgba(PAPEL, 0.6); c.font = jb(11.5, 400);
  c.fillText('Do banco de dados à última', 22, 660); c.fillText('micro-interação.', 22, 677);
  const pulse = 1 + 0.35 * Math.max(0, 1 - ((t - BEATS.offset) / P - Math.floor((t - BEATS.offset) / P)) * 3);
  c.fillStyle = VERDE; c.beginPath(); c.arc(28, 731, 5 * pulse, 0, TAU); c.fill();
  c.fillStyle = PAPEL; c.font = jb(12, 500); c.fillText('Agenda aberta para novos projetos', 42, 735);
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
// S1 + S2 — the page: the div that won't centre, then the snap  [0, B12)
// =====================================================================
const HOOK = [cv_('gancho1', 'Há 1 ano'), cv_('gancho2', 'eu não sabia'), cv_('gancho3', 'centralizar'), cv_('gancho4', 'uma div.')];
const HOOK_W = [640, 900, 960, 660];
const HOOK_T = [-0.13, B(1), B(2), B(3)];
const TENT = lista_('tentativas', ['text-align: center;', 'margin: 0 auto;', 'vertical-align: middle;', 'top: 50%; left: 50%;', 'margin-top: 37%;', '!important']);
const TENT_B = [1, 3, 4, 5, 6, 7];
const CODE1 = cv_('codigo1', 'display: grid;'), CODE2 = cv_('codigo2', 'place-items: center;');
const HOJE = cv_('hoje', 'Hoje:');
const BOX = 260;
const BOXK = [[-0.25, -330, 140], [B(0) - 0.16, 50, 140], [B(3) - 0.09, 410, 140], [B(5) - 0.09, 540, 960], [B(6) - 0.09, 760, 1250], [B(8) - 0.11, (W - BOX) / 2, (H - BOX) / 2]];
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
  x += wob(t, B(4), 70, 7) * 18;                 // vertical-align: nothing happens, it shakes
  if (t > B(7) && t < B(8) - 0.11) {             // !important: panic jitter
    const f = Math.floor(t * 24);
    x += (rnd(f * 3) - 0.5) * 70; y += (rnd(f * 3 + 1) - 0.5) * 50;
  }
  return [x, y];
}
function sPagina(c, t) {
  const L = lay();
  // zoom through the hole (B11→B12)
  const zu = ramp(t, B(11), B(12));
  const zs = Math.exp(Math.log(16) * E.inCubic(zu));
  c.save();
  c.translate(540, 952); c.scale(zs, zs); c.translate(-540, -952);
  fill(c, PAPEL);
  c.drawImage(GRID_PAPEL, 0, 0);

  const [bx, by] = boxPos(t);
  const snapped = t >= B(8) - 0.11;
  // the snap lands with a squash
  const sq = snapped ? wob(t, B(8) + 0.02, 30, 8) * 0.14 : 0;
  // centre crosshair while it is "almost" there
  if (t > B(5) - 0.05 && t < B(8)) {
    c.save(); c.strokeStyle = rgba(TINTA, 0.55); c.lineWidth = 2; c.setLineDash([8, 8]);
    c.beginPath(); c.moveTo(0, 960); c.lineTo(W, 960); c.moveTo(540, 0); c.lineTo(540, H); c.stroke();
    c.setLineDash([]); c.strokeStyle = TINTA; c.lineWidth = 4; c.beginPath(); c.arc(540, 960, 16, 0, TAU); c.stroke();
    c.restore();
  }
  // guides once centred
  guides(c, (W - BOX) / 2, (H - BOX) / 2, BOX, BOX, E.outCubic(ramp(t, B(8) + 0.04, B(8) + 0.36)));

  c.save();
  c.translate(bx + BOX / 2, by + BOX / 2); c.scale(1 + sq, 1 - sq); c.translate(-(bx + BOX / 2), -(by + BOX / 2));
  if (t > B(7) && !snapped) { // ghost outline while panicking
    const f = Math.floor(t * 24);
    c.strokeStyle = rgba(TINTA, 0.6); c.lineWidth = 3; c.strokeRect(bx + (rnd(f) - 0.5) * 40, by + (rnd(f + 9) - 0.5) * 40, BOX, BOX);
  }
  drawDiv(c, bx, by, BOX, BOX, { label: 'div', inner: E.outCubic(ramp(t, B(1), B(1) + 0.2)), tag: t > B(9.5) ? 'div.hoje' : 'div.caixa' });
  // the div opens: a torn hole with sky
  const hs = slam(t, B(10), 0.26, 0.2);
  if (hs) sticker(c, 'buraco_ceu', 540, 960, 0.34 * hs.s, -hs.r * 0.5, { seed: 41 });
  c.restore();

  // css attempts pile (crossed out one by one)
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
  // the fix
  const c1 = slam(t, B(8)), c2 = slam(t, B(8) + S16);
  if (c1) strip(c, CODE1, 540, 1200, 58, { mono: true, w: 700, s: c1.s, r: c1.r, rot: -0.02, seed: 31, bg: AC, fg: FOLHA });
  if (c2) strip(c, CODE2, 540, 1300, 58, { mono: true, w: 700, s: c2.s, r: c2.r, rot: 0.015, seed: 32, bg: AC, fg: FOLHA });
  const hj = slam(t, B(9), 0.26);
  if (hj) strip(c, HOJE, 540, 640, 190, { s: hj.s, r: hj.r, rot: -0.035, seed: 33, sh: 1.5 });
  c.restore();
}

// =====================================================================
// S3 — through the hole: sky, city, the hand with the phone  [B12, B16)
// =====================================================================
const MAO = { x: 540, y: 1210, s: 1.16, tl: [374, 72], tr: [612, 64], bl: [300, 618] };
const S3A = cv_('cena3a', 'Full-stack,'), S3B = cv_('cena3b', 'dados e interfaces.');
function maoPose(t) {
  const u = E.outBack(ramp(t, B(13) - 0.1, B(13) + 0.18), 1.4);
  return { x: MAO.x, y: lerp(MAO.y + 1300, MAO.y, u) + Math.sin(t * 2.2) * 8, r: lerp(0.25, -0.04, u) + Math.sin(t * 1.7) * 0.012 };
}
function maoToWorld(p, pose) { // image coords → world
  const im = IMG.mao_celular, s = MAO.s;
  const lx = (p[0] - im.width / 2) * s, ly = (p[1] - im.height / 2) * s;
  const cs = Math.cos(pose.r), sn = Math.sin(pose.r);
  return [pose.x + lx * cs - ly * sn, pose.y + lx * sn + ly * cs];
}
function sCeu(c, t) {
  const pose = maoPose(t);
  const scr = maoToWorld([(MAO.tl[0] + MAO.tr[0] + MAO.bl[0] * 2 - MAO.tl[0]) / 2.6, 345], pose);
  // land from the zoom, then push into the phone screen
  const land = lerp(1.5, 1, E.outExpo(ramp(t, B(12), B(12) + 0.5)));
  const push = Math.exp(Math.log(5) * E.inCubic(ramp(t, B(15) + 0.15, B(16))));
  c.save();
  c.translate(scr[0], scr[1]); c.scale(land * push, land * push); c.translate(-scr[0], -scr[1]);
  // sky = inside of the torn hole
  const bc = IMG.buraco_ceu;
  c.save();
  const sk = Math.max(W / 560, H / 780) * 1.06;
  c.translate(540, 960 - (t - B(12)) * 30); c.scale(sk, sk);
  c.drawImage(bc, 150, 120, 560, 780, -280, -390, 560, 780);
  c.restore();
  c.fillStyle = rgba(AC, 0.12); c.fillRect(-100, -100, W + 200, H + 200);
  // clouds (parallax) + star
  sticker(c, 'nuvem', 260 + (t - B(12)) * 70, 470, 0.95, -0.03, { seed: 51 });
  sticker(c, 'nuvem', 900 - (t - B(12)) * 40, 720, 0.55, 0.05, { seed: 52 });
  const st = slam(t, B(12) + S16 * 2, 0.3, 0.1);
  if (st) sticker(c, 'estrela', 905, 1000, 0.42 * st.s, t * 0.8, { seed: 53 });
  // city rises (torn top edge)
  const cu = E.outExpo(ramp(t, B(12), B(12) + 0.45));
  const cy = lerp(H + 50, 1040, cu);
  c.save(); c.translate(540, cy); c.rotate(-0.025);
  const cs = 1180 / IMG.cidade.width;
  shadowOn(c, 1.6);
  tornPath(c, -590, 0, 1180, IMG.cidade.height * cs, 61, 10, 22); c.fillStyle = FOLHA; c.fill();
  shadowOff(c);
  c.save(); tornPath(c, -584, 6, 1168, IMG.cidade.height * cs, 62, 9, 22); c.clip();
  c.drawImage(IMG.cidade, -590, 0, 1180, IMG.cidade.height * cs);
  c.restore(); c.restore();
  // hand + phone with the real site on the screen
  if (t > B(13) - 0.1) {
    sticker(c, 'mao_celular', pose.x, pose.y, MAO.s, pose.r, { boil: 0, sh: 1.8 });
    c.save();
    c.translate(pose.x, pose.y); c.rotate(pose.r); c.scale(MAO.s, MAO.s); c.translate(-IMG.mao_celular.width / 2, -IMG.mao_celular.height / 2);
    intoQuad(c, MAO.tl, MAO.tr, MAO.bl, 390, 844, (k) => siteUI(k, t));
    c.restore();
  }
  const br = slam(t, B(14) + S16 * 2, 0.3, 0.1);
  if (br) sticker(c, 'brilhos', 860, 760, 0.55 * br.s, 0.1, { seed: 54 });
  c.restore();
  // words (ripped off before the push)
  const a = slam(t, B(13)), b = slam(t, B(14));
  const aw = (i) => away(t, B(15) + 0.05 + i * 0.04, 80 + i);
  if (a) { const w = aw(0); strip(c, S3A, 540 + w.x, 300 + w.y, 120, { s: a.s, r: a.r + w.r, rot: -0.03, seed: 71, sh: 1.4 }); }
  if (b) { const w = aw(1); strip(c, S3B, 540 + w.x, 455 + w.y, 84, { s: b.s, r: b.r + w.r, rot: 0.02, seed: 72, bg: AC, fg: FOLHA, sh: 1.4 }); }
}

// =====================================================================
// S4 — brand montage on the site's black  [B16, B24)
// =====================================================================
const S4A = cv_('cena4a', 'Do webhook'), S4B = cv_('cena4b', 'ao painel.');
const S4C = cv_('cena4c', 'Do banco de dados'), S4D = cv_('cena4d', 'à última micro-interação.');
const WEBHOOK = cv_('webhook', 'POST /webhook');
const PAINEL = cv_('painelTitulo', 'pedidos · hoje'), PAINELN = cn_('painelNumero', 128);
const BOTAO = cv_('botao', 'Agendar conversa'), BOTAO2 = cv_('botaoClicado', 'Agendado ✓');
const COMP = { tl: [294, 196], tr: [530, 179], bl: [306, 386] };
const JSON_L = ['{', '  "evento": "pedido",', '  "valor": 129.90,', '  "ok": true', '}'];

function sSite(c, t) { // B16 → B17: the site, full frame
  fill(c, ESC);
  const land = lerp(1.35, 1, E.outExpo(ramp(t, B(16), B(16) + 0.4)));
  c.save();
  c.translate(540, 900); c.scale(land, land); c.translate(-540, -900);
  c.translate(0, -60); c.scale(W / 390, W / 390);
  siteUI(c, t);
  c.restore();
}
function sWebhook(c, t) { // B17 → B20
  fill(c, ESC); c.drawImage(GRID_ESC, 0, 0);
  // computer: slams in, then moves up-left when the panel arrives
  const cs = slam(t, B(17) + S16 * 2, 0.24, 1.6);
  const mv = E.outExpo(ramp(t, B(18), B(18) + 0.35));
  const cx = lerp(540, 330, mv), cy = lerp(1080, 930, mv), sc = lerp(0.8, 0.6, mv);
  if (cs) {
    sticker(c, 'computador', cx, cy, sc * cs.s, cs.r * 0.5 - 0.02, { seed: 81, sh: 1.5 });
    const im = IMG.computador;
    c.save();
    c.translate(cx, cy); c.rotate(cs.r * 0.5 - 0.02); c.scale(sc * cs.s, sc * cs.s); c.translate(-im.width / 2, -im.height / 2);
    intoQuad(c, COMP.tl, COMP.tr, COMP.bl, 250, 200, (k) => {
      let chars = Math.floor((t - B(17) - 0.3) * 48);
      k.font = jb(17, 700); k.fillStyle = TINTA;
      JSON_L.forEach((l, i) => { if (chars <= 0) return; k.fillText(l.slice(0, chars), 14, 34 + i * 30); chars -= l.length; });
      if (Math.floor(t * 4) % 2 === 0) k.fillRect(14 + 0, 160, 10, 20);
    });
    c.restore();
  }
  // webhook label + lightning
  const wl = slam(t, B(17));
  if (wl) strip(c, WEBHOOK, 540, 560, 50, { mono: true, w: 700, s: wl.s, r: wl.r, rot: -0.03, seed: 82 });
  if (t > B(17) + S16 && t < B(18) + 0.3) {
    const on = t > B(17) + 0.35 || Math.floor((t - B(17)) / 0.053) % 2 === 0;
    if (on) sticker(c, 'raios', 820, 760, 0.5, 0.35, { seed: 83, shadow: false });
  }
  // dashboard panel slides in from the right
  const pu = E.outExpo(ramp(t, B(18) - 0.04, B(18) + 0.36));
  if (pu > 0) {
    c.save();
    c.translate(lerp(1500, 560, pu), 1360); c.rotate(lerp(0.12, 0.022, pu));
    shadowOn(c, 1.6); c.fillStyle = FOLHA; tornPath(c, -430, -250, 860, 500, 91, 5, 20); c.fill(); shadowOff(c);
    c.fillStyle = rgba(TINTA, 0.55); c.font = jb(30, 500); c.fillText(PAINEL, -380, -180);
    const n = Math.round(PAINELN * E.outCubic(ramp(t, B(18) + 0.05, B(19) + 0.2)));
    c.fillStyle = TINTA; c.font = gs(150, 700); c.fillText(String(n), -390, -20);
    c.fillStyle = AC; c.font = jb(28, 700); c.fillText('+38% na semana', -380, 40);
    const R = mulberry32(7);
    for (let i = 0; i < 7; i++) {
      const hgt = 70 + R() * 230 + i * 18;
      const g = E.outBack(ramp(t, B(18) + 0.1 + i * S16 * 0.5, B(18) + 0.35 + i * S16 * 0.5), 1.6);
      c.fillStyle = i === 6 ? AC : TINTA;
      c.fillRect(-380 + i * 112, 200 - hgt * g, 76, hgt * g);
    }
    c.fillStyle = TINTA; c.fillRect(-395, 200, 790, 4);
    c.restore();
  }
  // pixel icons pop as widgets
  [['icone_00', 905, 1110, 0.42], ['icone_08', 140, 1210, 0.4], ['icone_07', 170, 1640, 0.42], ['icone_02', 920, 1650, 0.4]].forEach(([n, x, y, s], i) => {
    const p = slam(t, B(19) + i * S16, 0.22, 0.1);
    if (p) sticker(c, n, x, y, s * p.s, (i % 2 ? 0.12 : -0.1) + Math.sin(t * 3 + i) * 0.04, { seed: 90 + i, sh: 1.2 });
  });
  const a = slam(t, B(16)), b = slam(t, B(17) + S16 * 2);
  if (a) strip(c, S4A, 540, 270, 130, { s: B(17) > t ? a.s : 1, r: t < B(17) ? a.r : 0, rot: -0.025, seed: 95, sh: 1.4 });
  if (b) strip(c, S4B, 600, 410, 110, { s: b.s, r: b.r, rot: 0.02, seed: 96, bg: AC, fg: FOLHA, sh: 1.4 });
}
function sBanco(c, t) { // B20 → B24
  fill(c, ESC); c.drawImage(GRID_ESC, 0, 0);
  // database: three discs dropping in on 16ths, squash on the kick
  const sq = wob(t, B(21), 28, 8) * 0.12;
  c.save();
  c.translate(540, 980); c.scale(1 + sq, 1 - sq); c.translate(-540, -980);
  for (let i = 2; i >= 0; i--) {
    const t0 = B(20) + 0.05 + (2 - i) * S16;
    if (t < t0) continue;
    const u = E.outBack(ramp(t, t0, t0 + 0.22), 1.8);
    const cy = 700 + i * 125 + lerp(-700, 0, u);
    const [bx, by] = boil(110 + i, 0.6);
    c.save(); c.translate(bx, by);
    shadowOn(c, 1.3);
    c.fillStyle = FOLHA;
    c.beginPath(); c.ellipse(540, cy + 55, 250, 66, 0, 0, Math.PI); c.lineTo(290, cy - 55); c.ellipse(540, cy - 55, 250, 66, 0, Math.PI, 0, true); c.closePath(); c.fill();
    shadowOff(c);
    c.strokeStyle = TINTA; c.lineWidth = 6; c.stroke();
    // halftone shade on the right
    c.save(); c.clip();
    c.fillStyle = TINTA;
    for (let x = 560; x < 800; x += 16) for (let y = cy - 120; y < cy + 130; y += 16) { const r = ((x - 560) / 240) * 5.2; if (r > 0.4) { c.beginPath(); c.arc(x + ((y / 16) % 2) * 8, y, r, 0, TAU); c.fill(); } }
    c.restore();
    c.fillStyle = AC; c.fillRect(290, cy + 2, 500, 16);
    c.fillStyle = FOLHA; c.beginPath(); c.ellipse(540, cy - 55, 250, 66, 0, 0, TAU); c.fill(); c.stroke();
    c.restore();
  }
  c.restore();
  // rows of data shoot out of the top
  const ROWS = ['#1042  ana      pago', '#1043  joão     pago', '#1044  marina   enviado', '#1045  caio     novo', '#1046  bia      pago'];
  ROWS.forEach((r, j) => {
    const t0 = B(21) + 0.08 + j * S16;
    if (t < t0) return;
    const u = ramp(t, t0, t0 + 0.75);
    const x = 540 + 1100 * E.inCubic(u), y = 590 - 150 * E.outCubic(Math.min(1, u * 3)) - j * 4;
    strip(c, r, x, y, 30, { mono: true, s: lerp(0.4, 1, E.outBack(Math.min(1, u * 4), 2)), rot: -0.02 + j * 0.01, seed: 120 + j });
  });
  // the button and its micro-interaction
  const bs = slam(t, B(22) - S16, 0.24, 1.5);
  const tc = B(22) + 0.3;
  if (bs) {
    const press = t > tc ? Math.sin(Math.min(1, (t - tc) / 0.16) * Math.PI) : 0;
    const swap = E.outBack(ramp(t, tc + 0.05, tc + 0.3), 1.8);
    const bw = lerp(780, 600, swap), bh = 160;
    c.save();
    c.translate(540, 1300 + press * 12); c.scale(bs.s, bs.s); c.rotate(bs.r * 0.4 - 0.015);
    c.fillStyle = AC; rrect(c, -bw / 2, -bh / 2 + 18 - press * 12, bw, bh, 80); c.fill();
    c.fillStyle = t > tc + 0.05 ? AC : FOLHA; rrect(c, -bw / 2, -bh / 2, bw, bh, 80); c.fill();
    c.strokeStyle = TINTA; c.lineWidth = 6; c.stroke();
    c.fillStyle = t > tc + 0.05 ? FOLHA : TINTA; c.font = gs(58, 600);
    const lab = t > tc + 0.05 ? BOTAO2 : BOTAO;
    c.fillText(lab, -c.measureText(lab).width / 2, 20);
    c.restore();
    if (t > tc) { // click ring
      const u = ramp(t, tc, tc + 0.45);
      c.strokeStyle = rgba(AC, 1 - u); c.lineWidth = 10 * (1 - u);
      c.beginPath(); c.arc(760, 1320, 30 + 300 * E.outCubic(u), 0, TAU); c.stroke();
    }
    const cu = E.outCubic(ramp(t, B(22), tc));
    sticker(c, 'icone_14', lerp(1050, 770, cu) + 30, lerp(1800, 1330, cu) + 50, 0.42 * (t > tc && t < tc + 0.1 ? 0.88 : 1), -0.1, { seed: 130, sh: 0.8 });
    const sp = slam(t, tc, 0.3, 0.1);
    if (sp) sticker(c, 'brilhos', 905, 1150, 0.5 * sp.s, 0.2, { seed: 131 });
  }
  // heart toggle, eyes peeking, the bomb with a lit fuse
  const hz = slam(t, B(23), 0.26, 0.2);
  if (hz) sticker(c, 'icone_00', 190, 1110, 0.62 * hz.s * (1 + wob(t, B(23) + 0.2, 30, 7) * 0.15), -0.12, { seed: 132 });
  const ey = E.outExpo(ramp(t, B(23) + S16, B(23) + S16 + 0.3));
  if (ey > 0) sticker(c, 'olhos_tv', lerp(-260, 70, ey), 1610, 0.55, 0.06, { seed: 133 });
  const bu = E.outBack(ramp(t, B(23) - 0.05, B(23) + 0.25), 1.5);
  if (bu > 0) {
    const bx = lerp(1350, 830, bu), by = 1600, s = 0.52 * (1 + Math.max(0, t - B(23.5)) * 0.25);
    const sh = t > B(23.5) ? Math.sin(t * 90) * 5 * ramp(t, B(23.5), B(24)) : 0;
    sticker(c, 'bomba', bx + sh, by, s, -0.15 + bu * 0.1, { seed: 134 });
    const fs = 0.12 + rnd(Math.floor(t * 30)) * 0.08;
    sticker(c, 'estrela', bx + sh + (560 - 319.5) * s * 0.98, by + (55 - 307) * s, fs, t * 9, { shadow: false, boil: 0 });
  }
  const a = slam(t, B(20)), b = slam(t, B(21));
  if (a) strip(c, S4C, 540, 270, 104, { s: a.s, r: a.r, rot: -0.022, seed: 140, sh: 1.4 });
  if (b) strip(c, S4D, 540, 400, 76, { s: b.s, r: b.r, rot: 0.018, seed: 141, bg: AC, fg: FOLHA, sh: 1.4 });
}
function sMontagem(c, t) {
  if (t < B(17)) { sSite(c, t); return; }
  // whip from the webhook scene to the database scene
  const w0 = B(20) - 0.1;
  if (t < w0) { sWebhook(c, t); return; }
  const outX = -1300 * E.inExpo(ramp(t, w0, B(20) + 0.06));
  const inX = 1300 * (1 - E.outExpo(ramp(t, B(20) - 0.02, B(20) + 0.28)));
  if (outX > -1290) { c.save(); c.translate(outX, 0); sWebhook(c, t); c.restore(); }
  c.save(); c.translate(inX, 0);
  c.beginPath(); c.rect(0, -100, W + 1400, H + 200); c.clip();
  sBanco(c, t);
  c.restore();
}

// =====================================================================
// S5 — boom: the page tears apart, the work snaps into a grid  [B24, B29)
// =====================================================================
const GRADE = cv_('grade', 'display: grid;');
const G = { x: 60, y: 340, w: 960, h: 1260, gap: 24, cols: 3, rows: 4 };
const gw = (G.w - G.gap * 2) / 3, gh = (G.h - G.gap * 3) / 4;
const cell = (c0, r0, cs, rs) => [G.x + c0 * (gw + G.gap), G.y + r0 * (gh + G.gap), cs * gw + (cs - 1) * G.gap, rs * gh + (rs - 1) * G.gap];
const TILES = [
  { r: cell(0, 0, 2, 1), k: 'cidade' }, { r: cell(1, 1, 1, 1), k: 'div' }, { r: cell(2, 0, 1, 2), k: 'onda' }, { r: cell(0, 1, 1, 1), k: 'estrela' },
  { r: cell(0, 2, 1, 2), k: 'site' }, { r: cell(1, 2, 2, 1), k: 'aperto' }, { r: cell(1, 3, 1, 1), k: 'computador' }, { r: cell(2, 3, 1, 1), k: 'icones' },
];
const FIM = { x: 70, y: 820, w: 940, h: 280 };
let SHATTER = null;
function shatterImg() {
  if (SHATTER) return SHATTER;
  SHATTER = mk(); const k = SHATTER.getContext('2d', { alpha: false });
  const keep = T; T = B(24) - 1e-3;
  sMontagem(k, B(24) - 1e-3);
  T = keep;
  return SHATTER;
}
function shards(c, t) {
  const dt = t - B(24); if (dt > 0.9) return;
  const img = shatterImg();
  const cols = 3, rows = 5, R = mulberry32(5);
  const V = []; // shared jittered vertices
  for (let j = 0; j <= rows; j++) { V.push([]); for (let i = 0; i <= cols; i++) { const ex = i === 0 || i === cols, ey = j === 0 || j === rows; V[j].push([(i / cols) * W + (ex ? 0 : (R() - 0.5) * 180), (j / rows) * H + (ey ? 0 : (R() - 0.5) * 200)]); } }
  const O = [830, 1600];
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
function tileContent(c, k, x, y, w, h, t) {
  if (k === 'cidade') cover(c, IMG.cidade, x, y, w, h, 1.15, 0.5, 0.42 + Math.sin(t) * 0.05);
  else if (k === 'onda') cover(c, IMG.onda, x, y, w, h, 1.05 + (t - B(24)) * 0.04, 0.5, 0.6);
  else if (k === 'estrela') { c.fillStyle = PAPEL; c.fillRect(x, y, w, h); sticker(c, 'estrela', x + w / 2, y + h / 2, 0.45, t * 0.7, { shadow: false }); }
  else if (k === 'site') { c.save(); c.translate(x + (w - 390 * (h / 844)) / 2, y); c.scale(h / 844, h / 844); siteUI(c, t); c.restore(); }
  else if (k === 'aperto') { cover(c, IMG.grad_lilas, x, y, w, h); sticker(c, 'aperto_mao', x + w / 2, y + h / 2, 0.6, -0.04, { seed: 151 }); }
  else if (k === 'computador') { c.fillStyle = PAPEL; c.fillRect(x, y, w, h); sticker(c, 'computador', x + w / 2, y + h / 2 + 8, 0.33, 0.03, { seed: 152, shadow: false }); }
  else if (k === 'icones') { c.fillStyle = FOLHA; c.fillRect(x, y, w, h); ['icone_00', 'icone_07', 'icone_15', 'icone_13'].forEach((n, i) => sticker(c, n, x + w * (0.28 + (i % 2) * 0.44), y + h * (0.28 + Math.floor(i / 2) * 0.44), 0.36, Math.sin(t * 2 + i) * 0.08, { seed: 160 + i, shadow: false })); }
  else if (k === 'div') { c.fillStyle = PAPEL; c.fillRect(x, y, w, h); }
}
function sGrade(c, t) {
  fill(c, ESC);
  c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip();
  cover(c, IMG.grad_azul, 0, 0, W, H, 1.15 + (t - B(24)) * 0.03);
  c.restore();
  c.drawImage(GRID_ESC, 0, 0);
  const fall = (i) => { const t0 = B(28) + i * 0.03; const d = Math.max(0, t - t0); return { y: 2400 * d * d + 300 * d, r: (rnd(i + 200) - 0.5) * 3 * d }; };
  TILES.forEach((tl, i) => {
    if (tl.k === 'div') return;
    const t0 = B(24) + 0.2 + i * S16;
    const s = slam(t, t0, 0.24, 1.35); if (!s) return;
    const [x, y, w, h] = tl.r, f = fall(i);
    const [bx, by, br] = boil(170 + i, 0.7);
    c.save();
    c.translate(x + w / 2 + bx, y + h / 2 + by + f.y); c.rotate(s.r + br + f.r + (rnd(i + 40) - 0.5) * 0.03); c.scale(s.s, s.s);
    shadowOn(c, 1.4); c.fillStyle = FOLHA; tornPath(c, -w / 2, -h / 2, w, h, 180 + i, 3.5, 16); c.fill(); shadowOff(c);
    c.save(); c.beginPath(); c.rect(-w / 2 + 12, -h / 2 + 12, w - 24, h - 24); c.clip();
    tileContent(c, tl.k, -w / 2 + 12, -h / 2 + 12, w - 24, h - 24, t);
    c.restore();
    c.restore();
  });
  // the label on the red torn strip
  const lb = slam(t, B(24) + 0.12, 0.26);
  if (lb && t < B(28) + 0.3) {
    const a = t > B(28) ? away(t, B(28), 300) : { x: 0, y: 0, r: 0 };
    sticker(c, 'rasgo_vermelho', 540 + a.x, 215 + a.y, 2.5 * lb.s, -0.04 + lb.r + a.r, { seed: 190 });
    c.save(); c.translate(540 + a.x, 222 + a.y); c.rotate(-0.04 + lb.r + a.r); c.scale(lb.s, lb.s);
    c.font = jb(58, 700); c.fillStyle = FOLHA; const tw = c.measureText(GRADE).width; c.fillText(GRADE, -tw / 2, 20);
    c.restore();
  }
  // dark sheet rises from the bottom (torn top edge)
  const du = E.inOutCubic(ramp(t, B(28) + 0.12, B(29)));
  if (du > 0) {
    const top = lerp(H + 60, -80, du);
    shadowOn(c, 2); c.fillStyle = ESC; tornPath(c, -20, top, W + 40, H + 200, 210, 14, 26); c.fill(); shadowOff(c);
    c.save(); c.beginPath(); c.rect(0, top + 20, W, H); c.clip(); c.drawImage(GRID_ESC, 0, 0); c.restore();
  }
  // the div tile: one of the works, then it becomes the end card
  const td = TILES[1];
  const s = slam(t, B(24) + 0.2 + S16, 0.24, 1.35);
  if (s) {
    const m = E.outExpo(ramp(t, B(28), B(29) + 0.1));
    const [x0, y0, w0, h0] = td.r;
    const x = lerp(x0, FIM.x, m), y = lerp(y0, FIM.y, m), w = lerp(w0, FIM.w, m), h = lerp(h0, FIM.h, m);
    c.save(); c.translate(x + w / 2, y + h / 2); c.scale(s.s, s.s); c.rotate(s.r); c.translate(-(x + w / 2), -(y + h / 2));
    if (m < 0.5) { shadowOn(c, 1.4); c.fillStyle = PAPEL; c.fillRect(x, y, w, h); shadowOff(c); }
    drawDiv(c, x + 18 * (1 - m), y + 18 * (1 - m), w - 36 * (1 - m), h - 36 * (1 - m), { label: m < 0.3 ? 'div' : '', tag: m > 0.5 ? 'div.marca' : 'div.caixa', fillA: lerp(0.17, 0.08, m) });
    c.restore();
  }
  shards(c, t);
}

// =====================================================================
// S6 — end card: the brand, perfectly centred  [B29, 15]
// =====================================================================
const MARCA = cv_('marca', 'pedroborela.dev');
const TAG = cv_('tagline', 'Desenvolvimento full-stack, | dados e interfaces');
const STATUS = cv_('status', 'Agenda aberta para novos projetos');
function sFim(c, t) {
  fill(c, ESC); c.drawImage(GRID_ESC, 0, 0);
  guides(c, FIM.x, FIM.y, FIM.w, FIM.h, E.outCubic(ramp(t, B(29) + 0.1, B(29) + 0.45)));
  drawDiv(c, FIM.x, FIM.y, FIM.w, FIM.h, { tag: 'div.marca', fillA: 0.08 });
  // the name, letter by letter
  const px = fitPx(MARCA, 820, (p) => gs(p, 700));
  c.font = gs(px, 700);
  const tw = c.measureText(MARCA).width;
  let x = 540 - tw / 2;
  const by = FIM.y + FIM.h / 2 + px * 0.33;
  [...MARCA].forEach((ch, i) => {
    const cw = c.measureText(ch).width;
    const t0 = B(29) - 0.04 + i * 0.016;
    if (t >= t0) {
      const u = ramp(t, t0, t0 + 0.26);
      const s = lerp(1.9, 1, E.outBack(u, 2.2)), dy = lerp(-90, 0, E.outCubic(u));
      c.save(); c.translate(x + cw / 2, by - px * 0.33 + dy); c.scale(s, s);
      c.fillStyle = ch === '.' ? AC : PAPEL; c.font = gs(px, 700);
      c.fillText(ch, -cw / 2, px * 0.33);
      c.restore();
    }
    x += cw;
  });
  // tagline (two lines, above) + status (below), on dark strips that hide the guide behind them
  TAG.split('|').forEach((ln, i) => {
    const tg = slam(t, B(30) + i * S16, 0.22, 1.25);
    if (tg) strip(c, ln.trim(), 540, 600 + i * 74, 54, { w: 600, s: tg.s, r: tg.r, bg: ESC, fg: PAPEL, sh: 0, boil: 0 });
  });
  const st = slam(t, B(31), 0.22, 1.25);
  if (st) {
    c.font = jb(40, 500);
    const w2 = c.measureText(STATUS).width + 56;
    c.save(); c.translate(540, 1215); c.scale(st.s, st.s); c.rotate(st.r);
    c.fillStyle = ESC; c.fillRect(-w2 / 2 - 20, -36, w2 + 40, 72);
    const beatPh = ((t - BEATS.offset) / P) % 1;
    c.fillStyle = VERDE; c.beginPath(); c.arc(-w2 / 2 + 15, 0, 14 * (1 + 0.4 * Math.max(0, 1 - beatPh * 3)), 0, TAU); c.fill();
    c.fillStyle = PAPEL; c.font = jb(40, 500); c.fillText(STATUS, -w2 / 2 + 56, 14);
    c.restore();
  }
  const hs = slam(t, B(32), 0.26, 0.2);
  if (hs) sticker(c, 'aperto_mao', 540, 1440, 0.62 * hs.s, -0.05 + hs.r, { seed: 220, sh: 1.4 });
  const sp = slam(t, B(32) + S16, 0.3, 0.1);
  if (sp) sticker(c, 'brilhos', 930, 690, 0.36 * sp.s, 0.15, { seed: 221 });
  const es = slam(t, B(29) + 0.3, 0.3, 0.1);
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
  if (t < B(12)) sPagina(c, t);
  else if (t < B(16)) sCeu(c, t);
  else if (t < B(24)) sMontagem(c, t);
  else if (t < B(29) + 0.1) sGrade(c, t);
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
