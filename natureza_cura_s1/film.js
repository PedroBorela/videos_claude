// Natureza em Cura · Reel semana 1 — "Água parada dá dengue, corpo parado dá dor".
// Cada quadro é função pura do tempo: window.seek(t) pinta o quadro t.
// Sem transições CSS, timers ou estado entre quadros. Ruído só com semente (mulberry32).
(() => {
'use strict';
const TEMPO = window.TEMPO || { dur: 48, ancoras: [[0, 0], [72, 48]] };
const W = 1080, H = 1920, DUR = TEMPO.dur;
// Controles do Estúdio (estudio.json → window.CONTROLES). Sem controle, vale o padrão do código.
const CTRL = window.CONTROLES || {};
const cv_ = (k, d) => (CTRL[k] === undefined || CTRL[k] === null || CTRL[k] === '' ? d : String(CTRL[k]));
const cn_ = (k, d) => (CTRL[k] !== '' && CTRL[k] !== null && Number.isFinite(+CTRL[k]) ? +CTRL[k] : d);
const cb_ = (k, d) => (typeof CTRL[k] === 'boolean' ? CTRL[k] : d);
const lista_ = (k, d) => { const v = cv_(k, null); return v ? v.split('|').map((x) => x.trim()) : d; };

// ---------- paleta da marca ----------
const ROXO = cv_('corRoxo', '#6A23B5');      // parede do estúdio
const ROXO_L = cv_('corRoxoLogo', '#AC62EA'); // pétala da logo
const LAV = cv_('corLavanda', '#E6D6FB');
const VERDE = cv_('corVerde', '#9DCD5A');    // folha da logo: destaque
const AZUL = '#8388F1';
const OFF = cv_('corFundo', '#FBF8FF');
const INK = cv_('corTinta', '#2B1248');
const MUTED = '#6E5C8C';
const ROXO_D = '#4E1689';
const VERDE_D = '#4F8A22'; // verde da marca escurecido para texto sobre fundo claro
const LAV_BG = '#EFE5FC';

const BEATS = window.BEATS || { offset: 0, period: 60 / 90 };
const P = BEATS.period;
// B(d): "batida de projeto" d → segundos. tempo.json ancora as batidas de projeto na narração;
// o resultado é encaixado na grade medida (1/8 de batida), a mesma que score.mjs usa para os efeitos.
const B = (d) => {
  const anc = TEMPO.ancoras; let t;
  if (d <= anc[0][0]) t = anc[0][1] + (d - anc[0][0]) * P;
  else if (d >= anc[anc.length - 1][0]) t = anc[anc.length - 1][1] + (d - anc[anc.length - 1][0]) * P;
  else for (let k = 0; k < anc.length - 1; k++) {
    const [d0, t0] = anc[k], [d1, t1] = anc[k + 1];
    if (d >= d0 && d <= d1) { t = t0 + ((d - d0) / (d1 - d0)) * (t1 - t0); break; }
  }
  const g = P / 8;
  return BEATS.offset + Math.round((t - BEATS.offset) / g) * g;
};
const TAU = Math.PI * 2;

const cv = document.getElementById('c');
cv.width = W; cv.height = H;
const ctx = cv.getContext('2d', { alpha: false });

// ---------- matemática ----------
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
const rnd = (n) => mulberry32(Math.imul(n | 0, 2654435761) >>> 0)();
// mola amortecida: 0 → 1 com leve passada
const spring = (t, t0, k = 9, w = 13) => (t < t0 ? 0 : 1 - Math.exp(-(t - t0) * k) * Math.cos((t - t0) * w));
const shake = (t, t0, amp, seed = 1) => {
  if (t < t0) return [0, 0];
  const d = t - t0, a = amp * Math.exp(-d * 9);
  return [a * Math.sin(d * 71 + seed), a * Math.sin(d * 59 + seed * 2.3)];
};

// ---------- tipografia ----------
// Uma face de display (Nunito Black), uma de interface (Inter). Courgette só no manuscrito da marca;
// DejaVu Sans Bold só no logotipo, como no cartão.
const FONT = {
  d: (px) => `900 ${px}px Nunito`,
  u: (px, w = 600) => `${w} ${px}px Inter`,
  s: (px) => `400 ${px}px Courgette`,
  m: (px) => `700 ${px}px DejaVuB`,
};
const tw = (s, f) => { ctx.font = f; return ctx.measureText(s).width; };
const fitPx = (s, kind, maxW, maxPx) => Math.min(maxPx, (100 * maxW) / tw(s, FONT[kind](100)));
let T = 0; // tempo global do quadro em desenho

function bg(c, col) { c.fillStyle = col; c.fillRect(-60, -60, W + 120, H + 120); }

// Texto que sobe de dentro de uma máscara na linha de base (e sai por cima, se houver out).
function rise(c, s, x, y, kind, px, col, t0, o = {}) {
  const { dur = 0.5, align = 'left', stag = 0, out = null, outDur = 0.35, ls = 0, w = 600 } = o;
  if (T < t0) return;
  const f = kind === 'u' ? FONT.u(px, w) : FONT[kind](px);
  c.save();
  c.font = f; c.letterSpacing = `${ls}px`;
  const width = c.measureText(s).width;
  const x0 = align === 'center' ? x - width / 2 : align === 'right' ? x - width : x;
  c.beginPath(); c.rect(x0 - 60, y - px * 1.25, width + 120, px * 1.6); c.clip();
  c.fillStyle = col; c.textBaseline = 'alphabetic';
  const oy = out !== null && T > out ? -px * 1.4 * E.inCubic(ramp(T, out, out + outDur)) : 0;
  if (!stag) {
    const e = E.outCubic(ramp(T, t0, t0 + dur));
    c.fillText(s, x0, y + (1 - e) * px * 1.3 + oy);
  } else {
    let cx = x0;
    for (let i = 0; i < s.length; i++) {
      const ch = s[i], cw = c.measureText(ch).width + ls;
      const e = E.outBack(ramp(T, t0 + i * stag, t0 + i * stag + dur), 1.2);
      c.fillText(ch, cx, y + (1 - e) * px * 1.3 + oy);
      cx += cw;
    }
  }
  c.restore();
  return width;
}

// Pílula arredondada que estala de 0,6 → 1.
function pill(c, s, x, y, o = {}) {
  const { px = 38, bgc = LAV, fg = ROXO_D, align = 'left', t0 = 0, icon = null, w = 600, padX = 30, out = null } = o;
  if (T < t0) return 0;
  c.save();
  c.font = FONT.u(px, w);
  const tw_ = c.measureText(s).width, ic = icon ? px * 1.25 : 0;
  const pw = tw_ + padX * 2 + ic, ph = px * 1.9;
  const x0 = align === 'center' ? x - pw / 2 : x;
  let sc = 0.6 + 0.4 * E.outBack(ramp(T, t0, t0 + 0.35), 2.2);
  if (out !== null) sc *= 1 - E.inCubic(ramp(T, out, out + 0.25));
  if (sc <= 0.001) { c.restore(); return pw; }
  c.translate(x0 + pw / 2, y); c.scale(sc, sc); c.translate(-pw / 2, 0);
  c.fillStyle = bgc; c.beginPath(); c.roundRect(0, -ph / 2, pw, ph, ph / 2); c.fill();
  if (icon) icon(c, padX + ic / 2 - 4, 0, px * 0.55);
  c.fillStyle = fg; c.textBaseline = 'middle'; c.fillText(s, padX + ic, px * 0.06);
  c.restore();
  return pw;
}

// Pincelada roxa atrás do título: borda irregular com semente, revelada da esquerda.
function brush(c, x, y, w, h, col, prog, seed = 3) {
  if (prog <= 0) return;
  const r = mulberry32(seed);
  c.save();
  c.beginPath(); c.rect(x - 40, y - h, (w + 80) * prog, h * 3); c.clip();
  c.fillStyle = col;
  c.beginPath();
  const n = Math.ceil(w / 28);
  c.moveTo(x + 10, y + (r() - 0.5) * 10);
  for (let i = 1; i <= n; i++) c.lineTo(x + (w * i) / n, y + (r() - 0.5) * 12 + Math.sin(i * 0.7) * 4);
  c.quadraticCurveTo(x + w + 26, y + h * 0.5, x + w - 6, y + h + (r() - 0.5) * 8);
  for (let i = n - 1; i >= 0; i--) c.lineTo(x + (w * i) / n, y + h + (r() - 0.5) * 12 - Math.sin(i * 0.9) * 4);
  c.quadraticCurveTo(x - 24, y + h * 0.5, x + 10, y);
  c.fill();
  // ponta seca: dentes afinando
  for (let i = 0; i < 4; i++) {
    const yy = y + h * (0.18 + i * 0.21), len = 24 + r() * 34, th = h * 0.09;
    c.beginPath(); c.moveTo(x + w - 14, yy - th); c.quadraticCurveTo(x + w + len * 0.6, yy - th * 0.6, x + w + len, yy); c.quadraticCurveTo(x + w + len * 0.6, yy + th * 0.6, x + w - 14, yy + th); c.fill();
  }
  c.restore();
}

// ---------- ícones ----------
function iconCircle(c, x, y, r, bgc = LAV) { c.fillStyle = bgc; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
const lineStyle = (c, col, lw) => { c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round'; };
function drawIcon(c, kind, x, y, r, lt, col = ROXO) {
  c.save(); c.translate(x, y);
  lineStyle(c, col, r * 0.12);
  const s = r / 50;
  if (kind === 'cadeira') {
    const b = Math.sin(lt * 3) * 1.5;
    c.beginPath(); c.moveTo(-14 * s, -26 * s + b); c.lineTo(-14 * s, 6 * s); c.lineTo(18 * s, 6 * s); c.moveTo(-14 * s, 6 * s); c.lineTo(-14 * s, 26 * s); c.moveTo(16 * s, 6 * s); c.lineTo(16 * s, 26 * s); c.stroke();
  } else if (kind === 'gota') {
    const u = (lt * 0.6) % 1, dy = E.inCubic(u) * 14 * s;
    c.fillStyle = col; c.beginPath();
    c.moveTo(0, -24 * s + dy); c.bezierCurveTo(10 * s, -8 * s + dy, 16 * s, 2 * s + dy, 16 * s, 10 * s + dy);
    c.arc(0, 10 * s + dy, 16 * s, 0, Math.PI); c.bezierCurveTo(-16 * s, 2 * s + dy, -10 * s, -8 * s + dy, 0, -24 * s + dy); c.fill();
  } else if (kind === 'mola') {
    const k = lerp(1, 0.45, E.inOutCubic(clamp(lt / 0.8))) + 0.04 * Math.sin(lt * 5);
    c.beginPath();
    for (let i = 0; i <= 8; i++) { const xx = (-28 + i * 7) * s * k, yy = (i % 2 ? -14 : 14) * s * (i === 0 || i === 8 ? 0 : 1); i ? c.lineTo(xx, yy) : c.moveTo(xx, yy); }
    c.stroke();
    c.beginPath(); c.moveTo(-30 * s * k - 8 * s, -16 * s); c.lineTo(-30 * s * k - 8 * s, 16 * s); c.moveTo(30 * s * k + 8 * s, -16 * s); c.lineTo(30 * s * k + 8 * s, 16 * s); c.stroke();
  } else if (kind === 'cadeado') {
    const drop = 10 * s * E.outBack(clamp((lt - 0.25) / 0.3), 3);
    c.beginPath(); c.arc(0, -8 * s - 10 * s + drop, 13 * s, Math.PI, 0); c.lineTo(13 * s, -2 * s); c.moveTo(-13 * s, -18 * s + drop); c.lineTo(-13 * s, -2 * s); c.stroke();
    c.fillStyle = col; c.beginPath(); c.roundRect(-20 * s, -4 * s, 40 * s, 30 * s, 5 * s); c.fill();
  } else if (kind === 'raio') {
    const k = 1 + 0.12 * Math.max(0, Math.sin(lt * 18)) * Math.exp(-lt * 2);
    c.scale(k, k); c.fillStyle = col;
    c.beginPath(); c.moveTo(6 * s, -30 * s); c.lineTo(-14 * s, 4 * s); c.lineTo(0, 4 * s); c.lineTo(-6 * s, 30 * s); c.lineTo(16 * s, -6 * s); c.lineTo(2 * s, -6 * s); c.closePath(); c.fill();
  } else if (kind === 'pessoa') {
    c.fillStyle = col;
    c.beginPath(); c.arc(0, -14 * s, 11 * s, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(0, 20 * s, 22 * s, 17 * s, 0, Math.PI, 0); c.fill();
  } else if (kind === 'relogio') {
    c.beginPath(); c.arc(0, 0, 30 * s, 0, TAU); c.stroke();
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; c.lineWidth = r * (i % 3 ? 0.04 : 0.07); c.beginPath(); c.moveTo(Math.cos(a) * 24 * s, Math.sin(a) * 24 * s); c.lineTo(Math.cos(a) * 28 * s, Math.sin(a) * 28 * s); c.stroke(); }
    const m = -Math.PI / 2 + TAU * (E.inOutCubic(clamp((lt - 0.25) / 1.0)) + Math.max(0, lt - 1.3) * 0.05);
    const h = -Math.PI / 2 + TAU / 12 * E.inOutCubic(clamp((lt - 0.25) / 1.0)) + Math.PI / 3;
    lineStyle(c, col, r * 0.1);
    c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(h) * 13 * s, Math.sin(h) * 13 * s); c.stroke();
    lineStyle(c, VERDE_D, r * 0.07);
    c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(m) * 21 * s, Math.sin(m) * 21 * s); c.stroke();
  } else if (kind === 'setas') {
    c.fillStyle = col; c.beginPath(); c.arc(0, 0, 5 * s, 0, TAU); c.fill();
    [[1, 0], [-1, 0], [0, -1], [0, 1]].forEach(([dx, dy], j) => {
      const e = E.outBack(clamp((lt - 0.3 - j * 0.28) / 0.25), 2);
      if (e <= 0) return;
      const L = 30 * s * e, a = Math.atan2(dy, dx);
      c.save(); c.rotate(a); c.beginPath(); c.moveTo(10 * s, 0); c.lineTo(10 * s + L, 0); c.moveTo(10 * s + L - 8 * s, -8 * s); c.lineTo(10 * s + L, 0); c.lineTo(10 * s + L - 8 * s, 8 * s); c.stroke(); c.restore();
    });
  } else if (kind === 'respira') {
    const ph = lt < 0.2 ? 0 : 0.5 - 0.5 * Math.cos((lt - 0.2) * TAU * (lt < 2.3 ? 0.95 : 0.45));
    const rr = (12 + 18 * ph) * s;
    c.fillStyle = 'rgba(106,35,181,0.18)'; c.beginPath(); c.arc(0, 0, rr + 8 * s, 0, TAU); c.fill();
    c.beginPath(); c.arc(0, 0, rr, 0, TAU); c.stroke();
    for (let i = 0; i < 5; i++) { const on = lt > 0.25 + i * 0.42; c.fillStyle = on ? VERDE_D : 'rgba(106,35,181,0.25)'; c.beginPath(); c.arc((-16 + i * 8) * s, 40 * s, 2.6 * s, 0, TAU); c.fill(); }
  } else if (kind === 'copo') {
    const lvl = E.outCubic(clamp((lt - 0.2) / 1.1)) * 0.78;
    c.save();
    c.beginPath(); c.moveTo(-17 * s, -26 * s); c.lineTo(-13 * s, 28 * s); c.lineTo(13 * s, 28 * s); c.lineTo(17 * s, -26 * s); c.closePath(); c.clip();
    const top = 28 * s - lvl * 54 * s;
    c.fillStyle = AZUL; c.beginPath(); c.moveTo(-20 * s, 30 * s);
    for (let xx = -20; xx <= 20; xx += 4) c.lineTo(xx * s, top + Math.sin(xx * 0.3 + lt * 9) * 2.2 * s * (1 - clamp(lt - 1.4)));
    c.lineTo(20 * s, 30 * s); c.fill();
    c.restore();
    c.beginPath(); c.moveTo(-17 * s, -26 * s); c.lineTo(-13 * s, 28 * s); c.lineTo(13 * s, 28 * s); c.lineTo(17 * s, -26 * s); c.stroke();
  } else if (kind === 'corpo') {
    c.fillStyle = col; c.beginPath(); c.arc(0, -22 * s, 8 * s, 0, TAU); c.fill();
    c.beginPath(); c.moveTo(0, -12 * s); c.lineTo(0, 10 * s); c.moveTo(-18 * s, -6 * s); c.lineTo(0, -2 * s); c.lineTo(18 * s, -12 * s); c.moveTo(0, 10 * s); c.lineTo(-12 * s, 28 * s); c.moveTo(0, 10 * s); c.lineTo(12 * s, 28 * s); c.stroke();
  } else if (kind === 'pulmao') {
    c.fillStyle = col;
    c.beginPath(); c.moveTo(-4 * s, -14 * s); c.bezierCurveTo(-26 * s, -12 * s, -24 * s, 26 * s, -6 * s, 22 * s); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(4 * s, -14 * s); c.bezierCurveTo(26 * s, -12 * s, 24 * s, 26 * s, 6 * s, 22 * s); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(0, -28 * s); c.lineTo(0, -8 * s); c.stroke();
  } else if (kind === 'roda') {
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + lt * 0.6; c.fillStyle = col; c.beginPath(); c.arc(Math.cos(a) * 20 * s, Math.sin(a) * 20 * s, 6 * s, 0, TAU); c.fill(); }
  } else if (kind === 'folha') {
    c.fillStyle = col; c.beginPath(); c.moveTo(-22 * s, 18 * s); c.bezierCurveTo(-22 * s, -18 * s, 10 * s, -26 * s, 24 * s, -22 * s); c.bezierCurveTo(22 * s, 6 * s, 0, 22 * s, -22 * s, 18 * s); c.fill();
    lineStyle(c, '#ffffff', r * 0.05); c.beginPath(); c.moveTo(-18 * s, 14 * s); c.lineTo(14 * s, -12 * s); c.stroke();
  }
  c.restore();
}
const leafIcon = (col) => (c, x, y, r) => drawIcon(c, 'folha', x, y, r * 1.1, 0, col);

// ---------- fotos e logo ----------
const IMG = {};
function loadImg(key, src, crop) {
  return new Promise((res) => {
    const im = new Image();
    im.onload = () => {
      const [sx, sy, sw, sh] = crop.map((v, i) => v * (i % 2 ? im.height : im.width));
      const k = document.createElement('canvas'); k.width = 1400; k.height = Math.round((1400 * sh) / sw);
      k.getContext('2d').drawImage(im, sx, sy, sw, sh, 0, 0, k.width, k.height);
      IMG[key] = k; res();
    };
    im.onerror = () => res();
    im.src = src;
  });
}
const LOGO = window.LOGO;
const LOGO_COR = { verde: VERDE, azul: AZUL, roxo: ROXO_L, branco: '#FFFFFF' };
const PATHS = LOGO ? LOGO.parts.map((p) => ({ ...p, path: new Path2D(p.d) })) : [];
// Lótus desabrochando: pétalas laterais abrem a partir da base, centro cresce da base, figura sobe por último.
function lotus(c, cx, cy, width, t0, o = {}) {
  if (!LOGO || T < t0) return;
  const { order = { verde: 0, azul: 0.15, roxo: 0.3, branco: 0.55 }, still = false } = o;
  const s = width / LOGO.w, px = 584, py = 790;
  c.save();
  c.translate(cx, cy); c.scale(s, s); c.translate(-(LOGO.x + LOGO.w / 2), -(LOGO.y + LOGO.h / 2));
  for (const p of PATHS) {
    const side = Math.abs(p.c[0] - px) < 160 ? 0 : Math.sign(p.c[0] - px);
    const d0 = t0 + (order[p.cor] || 0) + (side && p.cor === 'azul' ? 0.12 : 0);
    if (!still && T < d0) continue;
    const u = still ? 1 : clamp((T - d0) / 0.7);
    c.save();
    c.translate(px, py);
    if (p.cor === 'branco') {
      const e = E.outBack(u, 1.6);
      c.translate(0, (1 - e) * 120); c.scale(lerp(0.85, 1, e), lerp(0.85, 1, e));
    } else if (side) {
      const e = E.outBack(u, 1.8);
      c.rotate(-side * 0.75 * (1 - e)); c.scale(lerp(0.4, 1, Math.min(1, e)), lerp(0.4, 1, Math.min(1, e)));
    } else {
      const e = E.outBack(u, 1.6);
      c.scale(lerp(0.3, 1, Math.min(1.08, e)), Math.max(0.01, e));
    }
    c.translate(-px, -py);
    c.fillStyle = LOGO_COR[p.cor]; c.fill(p.path, 'evenodd');
    c.restore();
  }
  c.restore();
}

// =====================================================================
// CENA 1 · GANCHO — água parada dá dengue → corpo parado dá DOR   (B0–B6)
// =====================================================================
const G = {
  agua: cv_('gancho1', 'ÁGUA'), parada: cv_('gancho2', 'PARADA'), da: cv_('gancho3', 'DÁ'), dengue: cv_('gancho4', 'DENGUE.'),
  corpo: cv_('gancho5', 'CORPO'), parado: cv_('gancho6', 'PARADO'), dor: cv_('gancho7', 'DOR.'), pilula: cv_('ganchoPilula', 'a segunda parte do ditado ninguém fala'),
};
let HL = null;
function hookLayout() {
  if (HL) return HL;
  const big = Math.min(fitPx(G.agua, 'd', 900, 230), fitPx(G.corpo, 'd', 900, 230), fitPx(G.parada, 'd', 900, 230), fitPx(G.parado, 'd', 900, 230));
  HL = { big, y1: 540, y2: 540 + big * 0.98, y3: 540 + big * 0.98 + 150, pxDa: 120, pxDengue: fitPx(G.dengue, 'd', 900, 190), pxDor: fitPx(G.dor, 'd', 900, 330) };
  HL.y4 = HL.y3 + HL.pxDengue * 1.05; HL.y4dor = HL.y3 + HL.pxDor * 0.86;
  return HL;
}
const PUDDLE = { x: 560, y: 1440, rx: 400, ry: 64 };
function mosquito(t) { // mesma trajetória que score.mjs usa para o pan do zumbido
  const e = E.outCubic(ramp(t, 0.15, 1.25));
  let x = lerp(1180, 700, e) + 110 * Math.sin(t * 7.1) * (1 - e), y = lerp(260, 915, e) + 80 * Math.sin(t * 11.3 + 1) * (1 - e);
  x += 6 * Math.sin(t * 23); y += 4 * Math.sin(t * 31);
  const f = E.inCubic(ramp(t, B(3) - 0.04, B(3) + 0.45));
  x += 800 * f; y -= 1300 * f;
  const ang = Math.atan2(80 * Math.cos(t * 11.3 + 1) * 11.3 * (1 - e) + 1, -480 + 110 * 7.1 * Math.cos(t * 7.1) * (1 - e)) * 0.25 - 0.3;
  return { x, y, ang: e > 0.95 && f === 0 ? -0.12 : ang, f };
}
function drawMosquito(c, t) {
  if (!cb_('mostrarMosquito', true) || t < 0.12) return;
  const m = mosquito(t);
  if (m.f >= 1) return;
  c.save(); c.translate(m.x, m.y); c.rotate(m.ang); c.scale(2.3, 2.3);
  lineStyle(c, INK, 2.2);
  for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-4 + i * 6, 4); c.lineTo(-14 + i * 10, 22); c.lineTo(-18 + i * 12, 30); c.stroke(); }
  const flap = Math.sin(t * 140);
  c.fillStyle = 'rgba(205,179,245,0.75)';
  c.save(); c.rotate(-0.4 + flap * 0.5); c.beginPath(); c.ellipse(4, -14, 7, 18, -0.3, 0, TAU); c.fill(); c.restore();
  c.save(); c.rotate(0.2 + flap * 0.5); c.beginPath(); c.ellipse(8, -12, 6, 16, 0.3, 0, TAU); c.fill(); c.restore();
  c.fillStyle = INK; c.beginPath(); c.ellipse(-10, 0, 16, 5, 0.15, 0, TAU); c.fill();
  c.beginPath(); c.arc(9, -1, 5, 0, TAU); c.fill();
  lineStyle(c, INK, 1.8); c.beginPath(); c.moveTo(13, 0); c.lineTo(28, 5); c.stroke();
  c.restore();
}
function puddle(c, t) {
  const { x, y, rx, ry } = PUDDLE;
  c.fillStyle = LAV; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill();
  c.fillStyle = '#D8C2F8'; c.beginPath(); c.ellipse(x - 40, y + 8, rx * 0.72, ry * 0.55, 0, 0, TAU); c.fill();
  // ondinhas: gota em 0,3 s e letras caindo
  const rings = [[0.3, 700, 1], [0.52, 640, 0.6]];
  for (let j = 0; j < 4; j++) rings.push([B(2) + 0.18 + j * 0.06, 230 + j * 120, 0.7]);
  c.save(); c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.clip();
  for (const [t0, xx, a] of rings) for (let k = 0; k < 3; k++) {
    const d = t - t0 - k * 0.16; if (d < 0 || d > 1.4) continue;
    const rr = 30 + d * 260;
    lineStyle(c, `rgba(106,35,181,${0.5 * a * (1 - d / 1.4)})`, 4);
    c.beginPath(); c.ellipse(xx, y, rr, rr * 0.16, 0, 0, TAU); c.stroke();
  }
  c.restore();
  // gota caindo
  if (t < 0.3) { const u = t / 0.3, yy = lerp(-60, y, u * u); c.fillStyle = AZUL; c.beginPath(); c.ellipse(700, yy, 22, 36, 0, 0, TAU); c.fill(); }
  // respingo
  const d = t - 0.3;
  if (d > 0 && d < 0.4) for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i - 2) * 0.45, v = 380 + rnd(i) * 160;
    const px = 700 + Math.cos(a) * v * d, py = y + Math.sin(a) * v * d + 1600 * d * d;
    if (py < y) { c.fillStyle = AZUL; c.beginPath(); c.arc(px, py, 6 * (1 - d / 0.4), 0, TAU); c.fill(); }
  }
}
function hookText(c, t, pal) {
  const L = hookLayout(), x0 = 90;
  c.textBaseline = 'alphabetic';
  // linha 1: ÁGUA cai na poça letra a letra; CORPO sobe da máscara
  c.font = FONT.d(L.big);
  let cx = x0;
  for (let i = 0; i < G.agua.length; i++) {
    const ch = G.agua[i], w = c.measureText(ch).width, t0 = B(2) + i * 0.06;
    const d = Math.max(0, t - t0);
    const yy = L.y1 + 0.5 * 9000 * d * d, rot = d * (i % 2 ? 2.2 : -1.8);
    if (yy < PUDDLE.y + 40) {
      c.save(); c.beginPath(); c.rect(-100, -100, W + 200, PUDDLE.y + 100); c.clip();
      c.translate(cx + w / 2, yy - L.big * 0.35); c.rotate(rot); c.fillStyle = pal.l1; c.fillText(ch, -w / 2, L.big * 0.35); c.restore();
    }
    cx += w;
  }
  T = t; rise(c, G.corpo, x0, L.y1, 'd', L.big, pal.l1, B(2) + 0.1, { stag: 0.045, dur: 0.42 });
  // linha 2: PARADA → PARADO (a última letra rola como contador)
  const pre = G.parada.slice(0, -1), lastA = G.parada.slice(-1), lastO = G.parado.slice(-1);
  c.font = FONT.d(L.big); c.fillStyle = pal.l1;
  const samePre = G.parado.slice(0, -1) === pre;
  if (samePre) {
    c.fillText(pre, x0, L.y2);
    const wp = c.measureText(pre).width, roll = E.outBack(ramp(t, B(2) + 0.3, B(2) + 0.62), 1.6) * L.big * 1.1;
    c.save(); c.beginPath(); c.rect(x0 + wp - 10, L.y2 - L.big * 0.95, L.big * 1.1, L.big * 1.15); c.clip();
    c.fillText(lastA, x0 + wp, L.y2 - roll); c.fillText(lastO, x0 + wp, L.y2 - roll + L.big * 1.1);
    c.restore();
  } else {
    if (t < B(2) + 0.3) c.fillText(G.parada, x0, L.y2); else rise(c, G.parado, x0, L.y2, 'd', L.big, pal.l1, B(2) + 0.3);
  }
  // linha 3: DÁ — carimba na batida 1
  const st = (t0, ln) => { const u = ramp(t, t0, t0 + 0.22); return u <= 0 ? 0 : lerp(1.5, 1, E.outBack(u, 2)); };
  const kDa = st(B(1));
  if (kDa > 0) {
    c.save(); c.translate(x0, L.y3); c.scale(kDa, kDa); c.font = FONT.d(L.pxDa); c.fillStyle = pal.l3; c.fillText(G.da, 0, 0); c.restore();
  }
  // linha 4: DENGUE. carimba; na batida 3 é esmagada e DOR. bate em verde
  const kDg = st(B(1) + 0.08);
  const squash = 1 - E.inCubic(ramp(t, B(3) - 0.1, B(3) + 0.02));
  if (kDg > 0 && squash > 0.01) {
    c.save(); c.translate(x0, L.y4); c.scale(kDg, kDg * squash); c.font = FONT.d(L.pxDengue); c.fillStyle = pal.l3; c.fillText(G.dengue, 0, 0); c.restore();
  }
  if (t >= B(3)) {
    const u = ramp(t, B(3), B(3) + 0.2), k = lerp(2.4, 1, E.outExpo(u));
    let throb = 0;
    for (const b of [4, 5]) for (const [dt, a] of [[0.2, 0.08], [0.4, 0.05]]) { const d = t - B(b) - dt + 0.2; if (d > 0) throb += a * Math.exp(-d * 9) * Math.sin(Math.min(Math.PI / 2, d * 30)); }
    c.font = FONT.d(L.pxDor);
    const w = c.measureText(G.dor).width, cy = L.y4dor - L.pxDor * 0.36;
    c.save(); c.translate(x0 + w / 2, cy); c.scale(k * (1 + throb), k * (1 + throb)); c.fillStyle = pal.dor; c.fillText(G.dor, -w / 2, L.pxDor * 0.36); c.restore();
    // marcas de dor latejando
    if (t > B(3) + 0.25) {
      const ax = x0 + w + 8, ay = cy - L.pxDor * 0.42, len = 26 + 260 * throb + 8 * Math.sin(t * 6);
      lineStyle(c, pal.dor, 12);
      [-1.2, -0.65, -0.1].forEach((a) => { c.beginPath(); c.moveTo(ax + Math.cos(a) * 20, ay + Math.sin(a) * 20); c.lineTo(ax + Math.cos(a) * (20 + len), ay + Math.sin(a) * (20 + len)); c.stroke(); });
    }
  }
}
function sHook(c, t) {
  const L = hookLayout();
  bg(c, OFF);
  const [sx, sy] = shake(t, B(3), cn_('tremorDor', 22));
  const [sx1, sy1] = shake(t, B(1), 8, 4);
  c.save(); c.translate(sx + sx1, sy + sy1);
  const light = { l1: INK, l3: ROXO, dor: VERDE_D };
  const dark = { l1: '#FFFFFF', l3: LAV, dor: VERDE };
  puddle(c, t);
  hookText(c, t, light);
  drawMosquito(c, t);
  // íris roxa abrindo a partir do DOR
  if (t >= B(3)) {
    c.font = FONT.d(L.pxDor);
    const cx = 90 + c.measureText(G.dor).width / 2, cy = L.y4dor - L.pxDor * 0.36;
    const r = 2300 * E.outCubic(ramp(t, B(3), B(3) + 0.24));
    c.save(); c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.clip();
    bg(c, ROXO);
    hookText(c, t, dark);
    pill(c, G.pilula, 90, PUDDLE.y - 20, { t0: B(4.5), px: 42, bgc: LAV, fg: ROXO_D, icon: leafIcon(VERDE_D) });
    c.restore();
  }
  c.restore();
}

// =====================================================================
// CENA 2 · A CORRENTE NO CORPO   (B6–B20)
// =====================================================================
const CH = {
  pilula: cv_('correntePilula', 'ninguém acorda com dor do nada'),
  abertura: lista_('correnteAbertura', ['NINGUÉM ACORDA', 'COM DOR DO NADA.']),
  sujeitos: lista_('correnteSujeitos', ['você fica', 'o sangue', 'a musculatura', 'a articulação', 'e aí chega a']),
  verbos: lista_('correnteVerbos', ['PARADO', 'NÃO CIRCULA', 'ENCURTA', 'TRAVA', 'DOR']),
  fecho: cv_('correnteFecho', 'É UMA CORRENTE.'),
};
const CH_ICON = ['cadeira', 'gota', 'mola', 'cadeado', 'raio'];
const LX = 200, Y0 = 640, DY = 270;
function chainWorld(c, t) {
  const n = CH.verbos.length;
  // a frase falada entra grande; quando a corrente começa, vira a pílula do topo
  CH.abertura.forEach((s, j) => rise(c, s, 90, 860 + j * 120, 'd', Math.min(...CH.abertura.map((x) => fitPx(x, 'd', 880, 110))), j ? ROXO : INK, B(5.75) + j * 0.12, { stag: 0.02, out: B(7) - 0.32 + j * 0.05 }));
  pill(c, CH.pilula, 90, 340, { t0: B(7) - 0.1, px: 44 });
  const T0 = (i) => B(7 + 2 * i);
  const ringAng = (i) => {
    const d = t - T0(i); if (d < 0) return null;
    let a = -1.1 * Math.exp(-d * 5) * Math.cos(d * 11);
    if (t > B(17)) a += 0.08 * Math.exp(-(t - B(17)) * 6) * Math.sin((t - B(17)) * 40 + i);
    return a;
  };
  const yi = (i) => Y0 + i * DY;
  // elos de lado (conectores) atrás
  const bar = (i) => {
    if (ringAng(i + 1) === null) return;
    const y = (yi(i) + yi(i + 1)) / 2;
    c.fillStyle = ROXO_D; c.beginPath(); c.roundRect(LX - 15, y - 80, 30, 160, 15); c.fill();
  };
  const ring = (i) => {
    const a = ringAng(i); if (a === null) return;
    const piv = yi(i) - 130;
    c.save(); c.translate(LX, piv); c.rotate(a); c.translate(-LX, -piv);
    const last = i === n - 1;
    lineStyle(c, last ? VERDE_D : ROXO, 24);
    c.beginPath(); c.roundRect(LX - 78, yi(i) - 118, 156, 236, 78); c.stroke();
    iconCircle(c, LX, yi(i), 54, last ? '#E3F1CF' : LAV);
    drawIcon(c, CH_ICON[i % CH_ICON.length], LX, yi(i), 54, t - T0(i), last ? VERDE_D : ROXO);
    c.restore();
  };
  for (let i = 0; i < n - 1; i++) bar(i);
  for (let i = 0; i < n; i++) ring(i);
  // conector passa por cima da parte de baixo do elo de cima: entrelaçado
  for (let i = 0; i < n - 1; i++) {
    if (ringAng(i + 1) === null) continue;
    c.save(); c.beginPath(); c.rect(LX - 40, yi(i) + 70, 80, 60); c.clip(); bar(i); c.restore();
  }
  for (let i = 0; i < n; i++) {
    const t0 = T0(i), last = i === n - 1;
    rise(c, CH.sujeitos[i] || '', 330, yi(i) - 30, 'u', 44, MUTED, t0 + 0.05, { w: 500 });
    const px = fitPx(CH.verbos[i] || '', 'd', 640, last ? 120 : 84);
    rise(c, CH.verbos[i] || '', 330, yi(i) + 62 + (last ? 18 : 0), 'd', px, last ? VERDE_D : INK, t0 + 0.14, { stag: 0.03, dur: 0.4 });
  }
}
function sChain(c, t) {
  bg(c, OFF);
  const n = CH.verbos.length;
  let cam = 0, prev = 0;
  for (let i = 0; i < n; i++) { const tg = Math.max(0, Y0 + i * DY - 1080); cam += (tg - prev) * E.inOutCubic(ramp(t, B(7 + 2 * i) - 0.15, B(7 + 2 * i) + 0.45)); prev = tg; }
  const z = E.inOutCubic(ramp(t, B(17), B(17.9)));
  const s = lerp(1, 0.6, z);
  const worldC = (340 + Y0 + (n - 1) * DY + 140) / 2;
  const ty = lerp(-cam, 1060 - worldC * s, z);
  c.save();
  c.translate(lerp(0, 540 - 540 * s + 40, z), ty); c.scale(s, s);
  chainWorld(c, t);
  c.restore();
  T = t;
  rise(c, CH.fecho, 540, 300, 'd', fitPx(CH.fecho, 'd', 900, 100), ROXO, B(17.6), { align: 'center', stag: 0.03 });
}

// =====================================================================
// CENA 3 · PRA FORA DO CORPO — anéis da vida se apagam   (B20–B32)
// =====================================================================
const RG = {
  topo1: cv_('aneisTopo1', 'e a corrente continua'), topo2: cv_('aneisTopo2', 'PRA FORA DO CORPO.'),
  rotulos: lista_('aneisRotulos', ['sair', 'conversar', 'aprender']),
  antes: lista_('aneisAntes', ['quem para de mexer', 'quem para de sair', 'quem para de conversar']),
  frases: lista_('aneisFrases', ['PARA DE SAIR.', 'PARA DE CONVERSAR.', 'PARA DE APRENDER.']),
  final1: cv_('aneisFinal1', 'aí o que chega já não é só dor.'), final2: cv_('aneisFinal2', 'É SOFRIMENTO.'),
};
const RC = { x: 540, y: 1050 }, RADII = [430, 310, 190], RANG = [-0.62, 3.75, 1.75];
function sRings(c, t) {
  bg(c, LAV_BG);
  T = t;
  // cabeçalho: troca a cada quebra
  const hdr = [[B(19.85), B(23) - 0.3, RG.topo1, RG.topo2]];
  for (let k = 0; k < 3; k++) hdr.push([B(23 + 2 * k), k < 2 ? B(25 + 2 * k) - 0.3 : B(29) - 0.3, RG.antes[k], RG.frases[k]]);
  for (const [a, b, s1, s2] of hdr) {
    if (t < a || t > b + 0.4) continue;
    rise(c, s1, 90, 300, 'u', 46, MUTED, a, { out: b, w: 600 });
    rise(c, s2, 90, 420, 'd', fitPx(s2, 'd', 900, 110), ROXO, a + 0.08, { out: b + 0.04, stag: 0.025 });
  }
  const imp = E.inExpo(ramp(t, B(28), B(29)));
  // anéis
  for (let k = 0; k < 3; k++) {
    const t0 = B(21 + 0.5 * k), tb = B(23 + 2 * k);
    if (t < t0) continue;
    const draw = E.outCubic(ramp(t, t0, t0 + 0.5));
    const br = E.outCubic(ramp(t, tb, tb + 0.45));
    const r = RADII[k] * (1 - 0.08 * br) * (1 - imp * 0.97);
    if (imp >= 1) continue;
    c.save();
    lineStyle(c, br > 0 ? `rgb(${Math.round(lerp(172, 190, br))},${Math.round(lerp(98, 176, br))},${Math.round(lerp(234, 214, br))})` : ROXO_L, lerp(14, 8, br));
    if (br > 0) c.setLineDash([lerp(60, 8, br), lerp(0.1, 34, br)]);
    c.lineDashOffset = -t * 30;
    c.beginPath(); c.arc(RC.x, RC.y, r, -Math.PI / 2, -Math.PI / 2 + TAU * draw); c.stroke();
    c.restore();
    // rótulo no anel
    const a = RANG[k] + imp * 2;
    const lx = RC.x + Math.cos(a) * r, ly = RC.y + Math.sin(a) * r;
    c.save();
    c.font = FONT.u(44, 600);
    const pw = c.measureText(RG.rotulos[k]).width + 60;
    const sc = (0.6 + 0.4 * E.outBack(ramp(t, t0 + 0.4, t0 + 0.75), 2.2)) * (t < t0 + 0.4 ? 0 : 1) * (1 - imp);
    if (sc > 0.01) {
      c.translate(lx, ly); c.scale(sc, sc);
      c.fillStyle = br > 0 ? '#D9CFE8' : '#FFFFFF'; c.beginPath(); c.roundRect(-pw / 2, -38, pw, 76, 38); c.fill();
      c.fillStyle = br > 0 ? '#9686AD' : ROXO_D; c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillText(RG.rotulos[k], 0, 2);
      if (br > 0) { lineStyle(c, ROXO, 5); c.beginPath(); c.moveTo(-pw / 2 + 18, 2); c.lineTo(-pw / 2 + 18 + (pw - 36) * br, 2); c.stroke(); }
    }
    c.restore();
  }
  // pessoa no centro
  const shrink = E.outCubic(ramp(t, B(29), B(29.6)));
  const pr = lerp(64, 40, shrink) * (t < B(20.6) ? E.outBack(ramp(t, B(20.2), B(20.6)), 2) : 1);
  const [sx, sy] = shake(t, B(29), 14);
  const drift = shrink * 10 * Math.sin(t * 1.3);
  if (pr > 0.5) {
    iconCircle(c, RC.x + sx + drift, RC.y + sy, pr, shrink > 0 ? (shrink > 0.5 ? '#9C8CB5' : ROXO) : ROXO);
    drawIcon(c, 'pessoa', RC.x + sx + drift, RC.y + sy, pr * 0.9, 0, '#FFFFFF');
  }
  // desfecho
  rise(c, RG.final1, 90, 300, 'u', 46, MUTED, B(29.4), { w: 600 });
  rise(c, RG.final2, 540, 1370, 'd', fitPx(RG.final2, 'd', 900, 130), ROXO_D, B(30.5), { align: 'center', stag: 0.035, dur: 0.45 });
}

// =====================================================================
// CENA 4 · O QUE A PESQUISA MOSTRA — 15 cigarros viram uma roda   (B32–B44)
// =====================================================================
const DD = {
  tarja: cv_('dadoTarja', 'O QUE A PESQUISA MOSTRA'), titulo: cv_('dadoTitulo', 'ISOLAMENTO SOCIAL'),
  sub: cv_('dadoSub', 'tem risco de mortalidade comparável a'), numero: Math.max(1, Math.min(15, Math.round(cn_('dadoNumero', 15)))),
  un1: cv_('dadoUnidade1', 'cigarros'), un2: cv_('dadoUnidade2', 'por dia'), fonte: cv_('dadoFonte', 'Holt-Lunstad, Smith & Layton, 2010 · PLoS Medicine'),
  conc1: cv_('dadoConclusao1', 'VÍNCULO NÃO É LUXO.'), conc2: cv_('dadoConclusao2', 'É SAÚDE.'),
};
function tarja(c, s, y, t0, o = {}) {
  const { px = 38, fg = '#1F3A0C', col = VERDE, out = null } = o;
  if (T < t0) return;
  const e = E.outExpo(ramp(T, t0, t0 + 0.45));
  const ex = out === null ? 0 : E.inCubic(ramp(T, out, out + 0.35));
  c.save(); c.translate(lerp(-1150, 0, e) + ex * 1150, y); c.rotate(-0.025);
  c.fillStyle = col; c.fillRect(-40, -px * 1.2, 1160, px * 2.4);
  c.font = FONT.u(px, 800); c.letterSpacing = '3px'; c.fillStyle = fg; c.textBaseline = 'middle'; c.fillText(s, 90, 2);
  c.restore();
}
function cig(c, x, y, w, h, k = 1) {
  c.save(); c.translate(x, y); c.scale(k, k);
  c.fillStyle = '#FFFFFF'; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, h / 2); c.fill();
  c.fillStyle = '#CDB3F5'; c.beginPath(); c.roundRect(-w / 2, -h / 2, w * 0.3, h, [h / 2, 0, 0, h / 2]); c.fill();
  c.fillStyle = '#B9B0C6'; c.beginPath(); c.roundRect(w / 2 - h * 0.7, -h / 2, h * 0.7, h, [0, h / 2, h / 2, 0]); c.fill();
  c.restore();
}
function sData(c, t) {
  bg(c, ROXO_D);
  T = t;
  tarja(c, DD.tarja, 330, B(32.25));
  const out1 = B(40);
  rise(c, DD.titulo, 90, 580, 'd', fitPx(DD.titulo, 'd', 900, 104), '#FFFFFF', B(32.6), { stag: 0.025, out: out1 });
  rise(c, DD.sub, 90, 660, 'u', 44, LAV, B(33.1), { out: out1 + 0.05, w: 500 });
  const n = DD.numero;
  const appear = (j) => B(34 + j * 0.25);
  let count = 0;
  for (let j = 0; j < n; j++) if (t >= appear(j)) count = j + 1;
  // cigarros → pessoas em roda
  const circ = { x: 540, y: 820, r: 250 };
  const net = E.inOutCubic(ramp(t, B(40), B(40.9)));
  const pos = [];
  for (let j = 0; j < n; j++) {
    if (t < appear(j)) continue;
    const col = j % 3, row = Math.floor(j / 3);
    const gx = 222 + col * 318, gy = 790 + row * 88;
    const a = -Math.PI / 2 + (j / n) * TAU;
    const u = E.inOutCubic(ramp(t, B(40) + j * 0.02, B(40.9) + j * 0.02));
    const x = lerp(gx, circ.x + Math.cos(a) * circ.r, u), y = lerp(gy, circ.y + Math.sin(a) * circ.r, u);
    pos.push([x, y, u]);
    const k = E.outBack(ramp(t, appear(j), appear(j) + 0.25), 2.5);
    if (u < 0.5) cig(c, x, y, lerp(262, 40, u * 2), lerp(46, 40, u * 2), k);
  }
  // linhas de vínculo
  if (t > B(40.5)) {
    lineStyle(c, 'rgba(230,214,251,0.55)', 4);
    const m = pos.length, prog = ramp(t, B(40.5), B(43.25));
    const links = [];
    for (let i = 0; i < m; i++) links.push([i, (i + 1) % m]);
    for (let i = 0; i < m; i++) links.push([i, (i + 5) % m]);
    links.forEach(([a, b], q) => {
      const p = clamp(prog * links.length - q * 0.5, 0, 1);
      if (p <= 0) return;
      const [x1, y1] = pos[a], [x2, y2] = pos[b];
      c.beginPath(); c.moveTo(x1, y1); c.lineTo(lerp(x1, x2, p), lerp(y1, y2, p)); c.stroke();
    });
  }
  for (const [x, y, u] of pos) if (u >= 0.5) {
    const k = E.outBack(clamp((u - 0.5) * 2), 2);
    iconCircle(c, x, y, 34 * k, '#FFFFFF');
    drawIcon(c, 'pessoa', x, y + 2, 30 * k, 0, ROXO);
  }
  // contador
  if (count > 0) {
    const bump = 1 + 0.12 * Math.exp(-(t - appear(count - 1)) * 14);
    const ox = E.inCubic(ramp(t, out1, out1 + 0.35)) * -1200;
    c.save(); c.translate(ox, 0);
    c.font = FONT.d(290); c.fillStyle = VERDE; c.textBaseline = 'alphabetic';
    const s = String(count), w = c.measureText(String(n)).width;
    c.save(); c.translate(90 + w / 2, 1450 - 100); c.scale(bump, bump); c.textAlign = 'center'; c.fillText(s, 0, 100); c.restore();
    c.restore();
    c.save(); c.translate(ox * 1.1, 0);
    T = t;
    rise(c, DD.un1, 130 + w, 1320, 'd', 80, '#FFFFFF', B(37.75));
    rise(c, DD.un2, 130 + w, 1415, 'd', 80, '#FFFFFF', B(37.9));
    c.restore();
    // fonte, digitada
    if (t > B(38.5)) {
      const k = Math.floor(clamp((t - B(38.5)) * 70, 0, DD.fonte.length));
      c.save(); c.font = FONT.u(30, 500); c.fillStyle = LAV; c.fillText(DD.fonte.slice(0, k), 90, 1540); c.restore();
    }
  }
  rise(c, DD.conc1, 540, 1250, 'd', fitPx(DD.conc1, 'd', 900, 92), '#FFFFFF', B(41), { align: 'center', stag: 0.02 });
  rise(c, DD.conc2, 540, 1440, 'd', fitPx(DD.conc2, 'd', 900, 170), VERDE, B(42), { align: 'center', stag: 0.04, dur: 0.45 });
}

// =====================================================================
// CENA 5 · O MÍNIMO DE HOJE   (B44–B57)
// =====================================================================
const MN = {
  titulo: cv_('minimoTitulo', 'O MÍNIMO DE HOJE'),
  itens: lista_('minimoItens', ['DE HORA EM HORA', '3 ALONGAMENTOS', '5 RESPIRAÇÕES', 'UM COPO D’ÁGUA']),
  detalhes: lista_('minimoDetalhes', ['levanta da cadeira', 'direita, esquerda, frente e trás', 'fundas, com a coluna esticada', 'de meia em meia hora']),
  tarja: cv_('minimoTarja', 'DE HORA EM HORA, NÃO DE MÊS EM MÊS'),
};
const MN_ICON = ['relogio', 'setas', 'respira', 'copo'];
const MN_T = [45.5, 48, 50.5, 53];
function sMin(c, t) {
  bg(c, OFF);
  T = t;
  const px = fitPx(MN.titulo, 'd', 820, 96);
  const w = tw(MN.titulo, FONT.d(px));
  brush(c, 70, 300, w + 50, px * 1.25, ROXO, E.outCubic(ramp(t, B(44), B(44) + 0.4)), 11);
  rise(c, MN.titulo, 95, 300 + px * 1.0, 'd', px, '#FFFFFF', B(44.3), { stag: 0.02 });
  for (let k = 0; k < 4; k++) {
    const t0 = B(MN_T[k]), y = 620 + k * 230;
    if (t < t0) continue;
    const e = E.outBack(ramp(t, t0, t0 + 0.4), 2);
    iconCircle(c, 175, y, 84 * e);
    if (e > 0.3) drawIcon(c, MN_ICON[k], 175, y, 84 * Math.min(1, e), t - t0, ROXO);
    const sl = E.outExpo(ramp(t, t0 + 0.08, t0 + 0.6));
    c.save(); c.beginPath(); c.rect(285, y - 120, 795, 240); c.clip(); c.translate((1 - sl) * 700, 0);
    const it = MN.itens[k] || '';
    c.font = FONT.d(fitPx(it, 'd', 700, 74)); c.fillStyle = INK; c.fillText(it, 298, y + 6);
    c.font = FONT.u(40, 500); c.fillStyle = MUTED; c.fillText(MN.detalhes[k] || '', 300, y + 64, 700);
    c.restore();
  }
  tarja(c, MN.tarja, 1490, B(55), { px: 38 });
}

// =====================================================================
// CENA 6 · ÁGUA QUE CORRE NÃO CRIA LARVA   (B57–B62)
// =====================================================================
const AG = { l1: cv_('aguaLinha1', 'ÁGUA QUE CORRE'), l2: cv_('aguaLinha2', 'NÃO CRIA LARVA.'), extra: cv_('aguaExtra', 'com o corpo é igual.') };
function waves(c, t, level, speed) {
  const layers = [[AZUL, 0, 28, 0.009, 1.0], ['#B7A2F3', 36, 22, 0.012, 1.5], [ROXO, 80, 26, 0.008, 2.2]];
  for (const [col, off, amp, fr, sp] of layers) {
    c.fillStyle = col; c.beginPath(); c.moveTo(-10, H + 10);
    for (let x = -10; x <= W + 10; x += 12) c.lineTo(x, level + off + amp * Math.sin(x * fr + t * speed * sp) + amp * 0.4 * Math.sin(x * fr * 2.3 - t * speed * sp * 0.7));
    c.lineTo(W + 10, H + 10); c.fill();
  }
}
function sWater(c, t) {
  bg(c, OFF);
  T = t;
  const lvl = lerp(1980, 1180, E.outCubic(ramp(t, B(57) - 0.2, B(57.9)))) - 1400 * E.inCubic(ramp(t, B(61.2), B(62)));
  const speed = lerp(2.2, 4.2, E.inOutCubic(ramp(t, B(59.3), B(60.3))));
  rise(c, AG.l1, 90, 600, 'd', fitPx(AG.l1, 'd', 900, 120), ROXO, B(57.2), { stag: 0.03 });
  rise(c, AG.l2, 90, 740, 'd', fitPx(AG.l2, 'd', 900, 120), VERDE_D, B(58), { stag: 0.03 });
  rise(c, AG.extra, 90, 900, 'u', 46, MUTED, B(60), { w: 600 });
  waves(c, t, lvl, speed);
  // folha levada pela correnteza
  if (t > B(59.3)) {
    const d = t - B(59.3), x = -80 + d * 330, y = lvl + 50 + 22 * Math.sin(x * 0.009 + t * speed * 1.5);
    c.save(); c.translate(x, y); c.rotate(0.3 * Math.sin(d * 2.4) - 0.2); drawIcon(c, 'folha', 0, 0, 80, 0, VERDE); c.restore();
  }
}

// =====================================================================
// CENA 7 · O ESPAÇO + MARCA   (B62–B72)
// =====================================================================
const MK = {
  topo: cv_('espacoTopo', 'na Natureza em Cura, a gente'),
  pilulas: lista_('espacoPilulas', ['movimenta o corpo', 'treina a respiração', 'senta em círculo']),
  nome1: cv_('marca1', 'Natureza'), nome2: cv_('marca2', 'em Cura'), sub: cv_('marcaSub', 'Centro de Cuidado e Cultura'),
  manuscrito: cv_('manuscrito', 'Desperte sua natureza em cura'),
  cta1: cv_('cta1', 'Comenta aqui:'), cta2: cv_('cta2', 'quantas horas você ficou sentado ontem?'), arroba: cv_('arroba', '@naturezaemcura'),
};
function photoCard(c, key, x, y, w, h, rot, t0, from, zoom) {
  if (T < t0) return;
  const e = E.outBack(ramp(T, t0, t0 + 0.6), 1.3);
  c.save();
  c.translate(lerp(from[0], x, e), lerp(from[1], y, e)); c.rotate(rot * (0.4 + 0.6 * e) + (1 - e) * 0.25);
  c.fillStyle = 'rgba(20,0,40,0.28)'; c.beginPath(); c.roundRect(-w / 2 + 10, -h / 2 + 22, w, h, 26); c.fill();
  c.fillStyle = '#FFFFFF'; c.beginPath(); c.roundRect(-w / 2 - 14, -h / 2 - 14, w + 28, h + 28, 30); c.fill();
  c.save(); c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 20); c.clip();
  const im = cb_('mostrarFotos', true) ? IMG[key] : null;
  if (im) {
    const k = Math.max(w / im.width, h / im.height) * (1 + zoom * clamp((T - t0) / 4));
    c.drawImage(im, -im.width * k / 2, -im.height * k / 2, im.width * k, im.height * k);
  } else { c.fillStyle = ROXO_L; c.fillRect(-w / 2, -h / 2, w, h); lotus(c, 0, 0, w * 0.5, 0, { still: true }); }
  c.restore();
  c.restore();
}
const PILL_ICONS = ['corpo', 'pulmao', 'roda'];
function sSpace(c, t) {
  bg(c, ROXO);
  T = t;
  rise(c, MK.topo, 90, 300, 'd', fitPx(MK.topo, 'd', 900, 64), '#FFFFFF', B(62.2), { stag: 0.015 });
  const z = cn_('zoomFotos', 0.1);
  photoCard(c, 'sala', 640, 1010, 620, 465, 0.06, B(63), [1500, 1100], z);
  photoCard(c, 'logo', 500, 660, 720, 540, -0.045, B(62), [500, 2300], z);
  MK.pilulas.forEach((s, j) => pill(c, s, 90, 1320 + j * 100, {
    t0: B(64 + j * 0.5), px: 42, bgc: '#FFFFFF', fg: ROXO_D,
    icon: (cc, x, y, r) => { iconCircle(cc, x, y, r * 1.15, LAV); drawIcon(cc, PILL_ICONS[j % 3], x, y, r * 1.05, t - B(64), ROXO); },
  }));
}
function petalPath(c, cx, cy, s) { // vesica: forma de pétala
  c.beginPath(); c.moveTo(cx, cy - s); c.quadraticCurveTo(cx + s * 0.95, cy, cx, cy + s); c.quadraticCurveTo(cx - s * 0.95, cy, cx, cy - s); c.closePath();
}
function sBrand(c, t) {
  bg(c, LAV_BG);
  T = t;
  const breathe = 1 + 0.012 * Math.sin((t - B(68)) * 1.6) * clamp(t - B(68));
  lotus(c, 540, 560, 560 * breathe, B(65.75));
  const p1 = fitPx(MK.nome1, 'm', 700, 132);
  rise(c, MK.nome1, 540, 935, 'm', p1, ROXO_L, B(67), { align: 'center', stag: 0.03 });
  rise(c, MK.nome2, 540, 935 + p1 * 0.98, 'm', p1, ROXO_L, B(67.3), { align: 'center', stag: 0.03 });
  const ys = 935 + p1 * 0.98 + 70;
  rise(c, MK.sub, 540, ys, 'm', fitPx(MK.sub, 'm', 720, 44), AZUL, B(67.7), { align: 'center' });
  // manuscrito escrito da esquerda para a direita
  if (t > B(68.5)) {
    const px = fitPx(MK.manuscrito, 's', 860, 66);
    c.save(); c.font = FONT.s(px);
    const w = c.measureText(MK.manuscrito).width, x0 = 540 - w / 2;
    const p = E.inOutSine(ramp(t, B(68.5), B(70)));
    c.beginPath(); c.rect(x0 - 20, ys + 20, (w + 60) * p, px * 1.6); c.clip();
    c.fillStyle = ROXO; c.fillText(MK.manuscrito, x0, ys + 20 + px * 1.05);
    c.restore();
  }
  // chamada
  if (t > B(70)) {
    const e = 0.6 + 0.4 * E.outBack(ramp(t, B(70), B(70) + 0.4), 2);
    const y = ys + 230;
    c.save(); c.translate(540, y); c.scale(e, e);
    c.font = FONT.u(38, 800); const w1 = c.measureText(MK.cta2).width;
    const cw = Math.min(980, w1 + 90);
    c.fillStyle = ROXO; c.beginPath(); c.roundRect(-cw / 2, -78, cw, 156, 48); c.fill();
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = FONT.u(34, 600); c.fillStyle = LAV; c.fillText(MK.cta1, 0, -28);
    c.font = FONT.u(38, 800); c.fillStyle = '#FFFFFF'; c.fillText(MK.cta2, 0, 26, 940);
    c.restore();
    rise(c, MK.arroba, 540, y + 150, 'u', 38, ROXO_D, B(70.5), { align: 'center', w: 800 });
  }
}

// =====================================================================
// MONTAGEM
// =====================================================================
function push(c, t, t0, t1, dir, outFn, inFn) {
  const e = E.inOutCubic(ramp(t, t0, t1));
  const [dx, dy] = dir === 'up' ? [0, -H] : dir === 'left' ? [-W, 0] : [0, H];
  c.save(); c.translate(dx * e, dy * e); outFn(c, t); c.restore();
  c.save(); c.translate(-dx * (1 - e), -dy * (1 - e)); inFn(c, t); c.restore();
}
function iris(c, t, t0, t1, cx, cy, outFn, inFn, petal = false) {
  outFn(c, t);
  const r = 2400 * E.inOutCubic(ramp(t, t0, t1));
  if (r <= 0) return;
  c.save();
  if (petal) petalPath(c, cx, cy, r); else { c.beginPath(); c.arc(cx, cy, r, 0, TAU); }
  c.clip(); inFn(c, t); c.restore();
}
function liftOut(c, t, t0, t1, outFn, inFn) {
  inFn(c, t);
  c.save(); c.translate(0, -H * E.inCubic(ramp(t, t0, t1))); outFn(c, t); c.restore();
}

function frame(t) {
  T = t;
  const c = ctx;
  c.save();
  c.letterSpacing = '0px'; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  if (t < B(6) - 0.38) sHook(c, t);
  else if (t < B(6)) push(c, t, B(6) - 0.38, B(6), 'up', sHook, sChain);
  else if (t < B(20) - 0.36) sChain(c, t);
  else if (t < B(20)) push(c, t, B(20) - 0.36, B(20), 'left', sChain, sRings);
  else if (t < B(32) - 0.34) sRings(c, t);
  else if (t < B(32)) push(c, t, B(32) - 0.34, B(32), 'down', sRings, sData);
  else if (t < B(44) - 0.34) sData(c, t);
  else if (t < B(44)) iris(c, t, B(44) - 0.34, B(44), 540, 820, sData, sMin);
  else if (t < B(57) - 0.3) sMin(c, t);
  else if (t < B(57)) liftOut(c, t, B(57) - 0.3, B(57), sMin, sWater);
  else if (t < B(62)) sWater(c, t);
  else if (t < B(66) - 0.34) sSpace(c, t);
  else if (t < B(66)) iris(c, t, B(66) - 0.3, B(66) + 0.12, 540, 600, sSpace, sBrand, true);
  else sBrand(c, t);
  c.restore();
}

window.seek = (t) => frame(clamp(t, 0, DUR - 1e-6));
window.ready = Promise.all([
  ...['900 100px Nunito', '800 100px Nunito', '500 40px Inter', '600 40px Inter', '800 40px Inter', '400 60px Courgette', '700 60px DejaVuB'].map((f) => document.fonts.load(f, 'ÁÇÃÕÉÍÊ áçãõéêí')),
  loadImg('logo', 'fotos/estudio_logo.webp', [0.17, 0.12, 0.7, 0.7]),
  loadImg('sala', 'fotos/estudio_sala.webp', [0.08, 0.06, 0.88, 0.88]),
]).then(() => { HL = null; frame(0); });

// prévia: ?play → clique para tocar com a trilha
if (location.search.includes('play')) {
  document.body.classList.add('play');
  const au = new Audio('out/score.wav');
  cv.addEventListener('click', () => { au.currentTime = 0; au.play(); });
  const loop = () => { frame(clamp(au.currentTime, 0, DUR - 1e-6)); requestAnimationFrame(loop); };
  window.ready.then(loop);
}
})();
