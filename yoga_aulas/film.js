// Aulas de Yoga · Natureza em Cura. Reel 1080×1920, 120 BPM.
// Cada quadro é função pura do tempo: window.seek(t) pinta o quadro t.
// Sem transições CSS, timers ou estado entre quadros. Ruído só com semente (mulberry32).
(() => {
'use strict';
const TEMPO = window.TEMPO || { dur: 79, ancoras: [[0, 0], [158, 79]] };
const W = 1080, H = 1920, DUR = TEMPO.dur;
// Controles do Estúdio (estudio.json → window.CONTROLES). Sem controle, vale o padrão do código.
const CTRL = window.CONTROLES || {};
const cv_ = (k, d) => (CTRL[k] === undefined || CTRL[k] === null || CTRL[k] === '' ? d : String(CTRL[k]));
const cb_ = (k, d) => (typeof CTRL[k] === 'boolean' ? CTRL[k] : d);
const lista_ = (k, d) => { const v = cv_(k, null); return v ? v.split('|').map((x) => x.trim()) : d; };

// ---------- paleta (arte do carrossel de yoga) ----------
const ROXO = cv_('corRoxo', '#6A23B5');        // parede do estúdio
const ROXO_T1 = cv_('corTitulo1', '#9A45DD');  // título: topo do degradê
const ROXO_T2 = cv_('corTitulo2', '#4E1286');  // título: base do degradê
const ROXO_L = '#AC62EA';
const LAV = '#E6D6FB', LAV_BG = '#F3ECFD', LAV_BLOB = '#E2CEF9', OFF = '#FBF8FF';
const VERDE = cv_('corVerde', '#7CC243'), VERDE_D = '#4F8A22';
const AZUL = '#6F7CF0', SOL = '#F6BE1A', INK = '#3A1166';
const LA = ['#E8457A', '#F07A2B', '#1FA38F', '#B2163E', '#8E3BD6', '#F2C230']; // novelos da foto

const BEATS = window.BEATS || { offset: 0, period: 0.5 };
const P = BEATS.period;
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
const shake = (t, t0, amp, seed = 1) => {
  if (t < t0) return [0, 0];
  const d = t - t0, a = amp * Math.exp(-d * 10);
  return [a * Math.sin(d * 71 + seed), a * Math.sin(d * 59 + seed * 2.3)];
};
const popS = (t, t0, d = 0.35, s = 2.2) => (t < t0 ? 0 : 0.5 + 0.5 * E.outBack(ramp(t, t0, t0 + d), s));

// ---------- tipografia: Fredoka (display) + Nunito (interface); Courgette e DejaVu só na assinatura da marca ----------
const FONT = {
  d: (px, w = 700) => `${w} ${px}px Fredoka`,
  u: (px, w = 800) => `${w} ${px}px Nunito`,
  s: (px) => `400 ${px}px Courgette`,
  m: (px) => `700 ${px}px DejaVuB`,
};
let T = 0;
const tw = (c, s, f) => { c.font = f; return c.measureText(s).width; };

// Título "gordinho" da arte: sombra lavanda, contorno branco, degradê roxo. Letras estalam uma a uma.
function chunky(c, s, x, y, px, o = {}) {
  const { t0 = 0, stag = 0.035, align = 'center', c1 = ROXO_T1, c2 = ROXO_T2, sw = 0.15, shadow = '#D3B8F4', maxW = 960, dur = 0.3, white = false } = o;
  if (T < t0 || !s) return 0;
  c.save();
  let f = FONT.d(px); c.font = f;
  let w = c.measureText(s).width;
  if (w > maxW) { px = (px * maxW) / w; f = FONT.d(px); c.font = f; w = c.measureText(s).width; }
  let cx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round';
  const chars = [...s];
  const pos = chars.map((ch) => { const cw = c.measureText(ch).width; const p = cx + cw / 2; cx += cw; return p; });
  for (const pass of [0, 1, 2]) {
    chars.forEach((ch, i) => {
      if (ch === ' ') return;
      const u = ramp(T, t0 + i * stag, t0 + i * stag + dur);
      if (u <= 0) return;
      const sc = lerp(2.0, 1, E.outBack(u, 1.5));
      c.save();
      c.globalAlpha = clamp(u * 4);
      c.translate(pos[i], y - px * 0.34); c.scale(sc, sc); c.rotate((1 - u) * (i % 2 ? 0.25 : -0.25));
      if (pass === 0) { c.strokeStyle = shadow; c.lineWidth = px * sw * 2.6; c.strokeText(ch, 0, px * 0.34 + px * 0.06); }
      else if (pass === 1) { c.strokeStyle = white ? ROXO_T2 : '#FFFFFF'; c.lineWidth = px * sw * 2; c.strokeText(ch, 0, px * 0.34); }
      else {
        if (white) c.fillStyle = '#FFFFFF';
        else { const g = c.createLinearGradient(0, -px * 0.4, 0, px * 0.4); g.addColorStop(0, c1); g.addColorStop(1, c2); c.fillStyle = g; }
        c.fillText(ch, 0, px * 0.34);
      }
      c.restore();
    });
  }
  c.restore();
  return w;
}
// Texto simples que sobe de uma máscara.
function rise(c, s, x, y, px, col, t0, o = {}) {
  const { dur = 0.4, align = 'center', kind = 'u', w = 800 } = o;
  if (T < t0 || !s) return;
  c.save();
  c.font = kind === 'd' ? FONT.d(px, w > 700 ? 700 : w) : FONT.u(px, w);
  const width = c.measureText(s).width;
  const x0 = align === 'center' ? x - width / 2 : align === 'right' ? x - width : x;
  c.beginPath(); c.rect(x0 - 40, y - px * 1.2, width + 80, px * 1.55); c.clip();
  c.fillStyle = col; c.textBaseline = 'alphabetic';
  c.fillText(s, x0, y + (1 - E.outCubic(ramp(T, t0, t0 + dur))) * px * 1.3);
  c.restore();
}
// Pílula: estala de 0,5 → 1.
function pill(c, s, x, y, o = {}) {
  const { px = 44, bgc = ROXO_L, bg2 = null, fg = '#FFFFFF', t0 = 0, kind = 'd', w = 600, padX = 34, icon = null, rot = 0, maxW = 980 } = o;
  if (T < t0) return 0;
  c.save();
  let size = px;
  c.font = kind === 'd' ? FONT.d(size, w) : FONT.u(size, w);
  let tw_ = c.measureText(s).width;
  const ic = icon ? size * 1.7 : 0;
  if (tw_ + padX * 2 + ic > maxW) { size = (size * (maxW - padX * 2 - ic)) / tw_; c.font = kind === 'd' ? FONT.d(size, w) : FONT.u(size, w); tw_ = c.measureText(s).width; }
  const pw = tw_ + padX * 2 + ic, ph = size * 1.85;
  const sc = popS(T, t0);
  c.translate(x, y); c.rotate(rot); c.scale(sc, sc);
  c.fillStyle = 'rgba(78,18,134,0.16)'; c.beginPath(); c.roundRect(-pw / 2, -ph / 2 + 8, pw, ph, ph / 2); c.fill();
  if (bg2) { const g = c.createLinearGradient(-pw / 2, 0, pw / 2, 0); g.addColorStop(0, bgc); g.addColorStop(1, bg2); c.fillStyle = g; } else c.fillStyle = bgc;
  c.beginPath(); c.roundRect(-pw / 2, -ph / 2, pw, ph, ph / 2); c.fill();
  if (icon) icon(c, -pw / 2 + padX * 0.6 + size * 0.62, 0, size * 0.62);
  c.fillStyle = fg; c.textBaseline = 'middle'; c.textAlign = 'left';
  c.fillText(s, -pw / 2 + padX + ic, size * 0.07);
  c.restore();
  return pw;
}

// ---------- fundo e rabiscos da arte ----------
function paper(c, t, seed = 1, base = OFF) {
  c.fillStyle = base; c.fillRect(-80, -80, W + 160, H + 160);
  const r = mulberry32(seed * 97);
  const spots = [[-40, -60, 330], [W + 60, 140, 300], [-80, H - 260, 360], [W + 40, H + 40, 380]];
  c.fillStyle = LAV_BLOB;
  spots.forEach(([x, y, rad], j) => {
    const ph = r() * TAU;
    c.beginPath();
    for (let k = 0; k <= 48; k++) {
      const a = (k / 48) * TAU, rr = rad * (1 + 0.08 * Math.sin(3 * a + ph + t * 0.8) + 0.05 * Math.sin(5 * a - ph + t * 0.5));
      const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
      k ? c.lineTo(px, py) : c.moveTo(px, py);
    }
    c.fill();
  });
}
const stroke = (c, col, lw) => { c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round'; };
// raminho de folhas em traço verde (balança)
function leaf(c, x, y, s, rot, t, grow = 1) {
  if (grow <= 0) return;
  c.save(); c.translate(x, y); c.rotate(rot + 0.06 * Math.sin(t * 2.2 + x)); c.scale(s, s);
  stroke(c, VERDE, 7);
  const L = 150 * grow;
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(20, -L * 0.5, 10, -L); c.stroke();
  [[0.35, -1], [0.55, 1], [0.78, -1], [0.95, 1]].forEach(([u, sd], j) => {
    if (grow < u) return;
    const k = clamp((grow - u) / 0.2);
    const py = -L * u / grow * grow, px = 14 * u;
    c.save(); c.translate(px, py); c.rotate(sd * 0.9 - 0.2); c.scale(k, k);
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(24 * sd, -30, 50 * sd, -8); c.quadraticCurveTo(26 * sd, 6, 0, 0); c.stroke();
    c.restore();
  });
  c.restore();
}
// raminho caprichado: galho curvo, folhas cheias com nervura presas no galho, brotando em sequência e balançando
function ramo(c, x, y, len, rot, t, t0, o = {}) {
  const { flip = 1, bend = 0.18, n = 6, size = 1, fill = '#9ED65F', line = '#4F8A22', dur = 0.9, seed = 1 } = o;
  if (t < t0) return;
  const grow = E.outCubic(ramp(t, t0, t0 + dur));
  const P0 = [0, 0], P1 = [bend * len, -len * 0.55], P2 = [-bend * 0.3 * len, -len];
  const at = (u) => [(1 - u) * (1 - u) * P0[0] + 2 * u * (1 - u) * P1[0] + u * u * P2[0], (1 - u) * (1 - u) * P0[1] + 2 * u * (1 - u) * P1[1] + u * u * P2[1]];
  const tan = (u) => Math.atan2(2 * (1 - u) * (P1[1] - P0[1]) + 2 * u * (P2[1] - P1[1]), 2 * (1 - u) * (P1[0] - P0[0]) + 2 * u * (P2[0] - P1[0]));
  c.save(); c.translate(x, y); c.scale(flip, 1); c.rotate(rot + 0.05 * Math.sin(t * 1.3 + seed) + 0.02 * Math.sin(t * 2.9 + seed * 2));
  // galho afinando
  c.lineCap = 'round'; c.strokeStyle = line;
  const steps = 40;
  for (let k = 0; k < steps * grow; k++) {
    const a = at(k / steps), b = at(Math.min(grow, (k + 1) / steps));
    c.lineWidth = lerp(11, 4, k / steps); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
  }
  const folha = (u, side, L) => {
    const k = E.outBack(clamp((grow - u) / 0.22), 2.2);
    if (k <= 0) return;
    const [px, py] = at(u), ang = tan(u) + side * 0.95 + 0.08 * Math.sin(t * 2.6 + u * 9 + seed);
    c.save(); c.translate(px, py); c.rotate(ang); c.scale(k, k);
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(L * 0.45, -L * 0.32, L, 0); c.quadraticCurveTo(L * 0.45, L * 0.32, 0, 0); c.closePath();
    c.fillStyle = fill; c.fill(); c.lineWidth = 4.5; c.strokeStyle = line; c.stroke();
    c.beginPath(); c.moveTo(L * 0.08, 0); c.quadraticCurveTo(L * 0.5, -L * 0.04, L * 0.86, 0); c.lineWidth = 3; c.stroke();
    c.restore();
  };
  for (let i = 0; i < n; i++) { const u = 0.18 + (i / n) * 0.72; folha(u, i % 2 ? 1 : -1, len * 0.3 * size * (1 - i * 0.07)); }
  folha(0.97, 0, len * 0.26 * size); // folha da ponta
  c.restore();
}
// ramos crescendo dos quatro cantos da tela final, devagar e balançando
function cantos(c, t, t0) {
  const R = [
    // x, y, comprimento, rotação, flip, atraso, folhas
    [-30, H + 30, 440, 0.95, 1, 0, 7], [-20, H - 120, 250, 0.5, 1, 0.25, 5],
    [W + 30, H + 30, 440, 0.95, -1, 0.12, 7], [W + 20, H - 120, 250, 0.5, -1, 0.37, 5],
    [-30, -30, 400, Math.PI - 0.95, 1, 0.3, 6], [W + 30, -30, 400, Math.PI - 0.95, -1, 0.42, 6],
  ];
  R.forEach(([x, y, len, rot, flip, d, n], j) => ramo(c, x, y, len, rot, t, t0 + d, { flip, n, dur: 1.6, seed: 11 + j * 3, bend: 0.22 }));
}
function sun(c, x, y, s, t, prog = 1) {
  if (prog <= 0) return;
  c.save(); c.translate(x, y); c.scale(s, s);
  stroke(c, SOL, 7);
  c.beginPath(); c.arc(0, 0, 42, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(prog * 1.6)); c.stroke();
  if (prog > 0.5) {
    c.beginPath(); c.arc(-14, -6, 4, 0, TAU); c.arc(14, -6, 4, 0, TAU); c.fillStyle = SOL; c.fill();
    c.beginPath(); c.arc(0, 4, 18, 0.25, Math.PI - 0.25); c.stroke();
  }
  for (let i = 0; i < 9; i++) {
    const k = clamp((prog - 0.4 - i * 0.05) / 0.2); if (k <= 0) continue;
    const a = (i / 9) * TAU + t * 0.5;
    c.beginPath(); c.moveTo(Math.cos(a) * 58, Math.sin(a) * 58); c.lineTo(Math.cos(a) * (58 + 26 * k), Math.sin(a) * (58 + 26 * k)); c.stroke();
  }
  c.restore();
}
function dashes(c, x, y, s, rot, prog = 1, col = AZUL) { // risquinhos de destaque
  if (prog <= 0) return;
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); stroke(c, col, 12);
  [-0.55, 0, 0.55].forEach((a, i) => { const k = clamp(prog * 1.5 - i * 0.2); if (k <= 0) return; c.beginPath(); c.moveTo(Math.cos(a) * 20, Math.sin(a) * 20); c.lineTo(Math.cos(a) * (20 + 44 * k), Math.sin(a) * (20 + 44 * k)); c.stroke(); });
  c.restore();
}
function heartPath(c, s) {
  c.beginPath(); c.moveTo(0, s * 0.35);
  c.bezierCurveTo(-s * 1.1, -s * 0.35, -s * 0.5, -s * 1.05, 0, -s * 0.45);
  c.bezierCurveTo(s * 0.5, -s * 1.05, s * 1.1, -s * 0.35, 0, s * 0.35);
}
function heart(c, x, y, s, t0, col = ROXO_L, fill = false) {
  if (T < t0) return;
  const k = popS(T, t0, 0.4, 3);
  c.save(); c.translate(x, y - (T - t0) * 14); c.scale(k, k); c.rotate(0.15 * Math.sin((T - t0) * 3));
  heartPath(c, s);
  if (fill) { c.fillStyle = col; c.fill(); } else { stroke(c, col, s * 0.16); c.stroke(); }
  c.restore();
}
function plane(c, t, t0, t1) { // aviãozinho de papel com trilha tracejada
  if (t < t0) return;
  const u = E.inOutSine(ramp(t, t0, t1));
  const path = (v) => [lerp(-80, 1160, v), 915 - 45 * Math.sin(v * Math.PI) + 25 * Math.sin(v * 9) * (1 - v)];
  c.save(); stroke(c, ROXO_L, 6); c.setLineDash([16, 16]);
  c.beginPath(); for (let k = 0; k <= 60; k++) { const v = (k / 60) * u; const [px, py] = path(v); k ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke();
  c.setLineDash([]);
  const [px, py] = path(u), [qx, qy] = path(Math.min(1, u + 0.01));
  c.translate(px, py); c.rotate(Math.atan2(qy - py, qx - px));
  c.fillStyle = '#FFFFFF'; stroke(c, ROXO, 6);
  c.beginPath(); c.moveTo(46, 0); c.lineTo(-40, -30); c.lineTo(-22, 0); c.lineTo(-40, 26); c.closePath(); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(46, 0); c.lineTo(-22, 0); c.stroke();
  c.restore();
}

// ---------- fotos ----------
const IMG = {};
function loadImg(key, src) {
  return new Promise((res) => {
    const im = new Image();
    im.onload = () => {
      const s = Math.min(1, 1400 / im.width), k = document.createElement('canvas');
      k.width = Math.round(im.width * s); k.height = Math.round(im.height * s);
      k.getContext('2d').drawImage(im, 0, 0, k.width, k.height);
      IMG[key] = k; res();
    };
    im.onerror = () => res();
    im.src = src;
  });
}
// ponto focal (fração da imagem) de cada foto
const FOCO = {
  tata: [0.5, 0.42], arvore: [0.5, 0.645], prece: [0.5, 0.45], ceu: [0.5, 0.6], amigos: [0.5, 0.5],
  adultos: [0.5, 0.45], mandalas: [0.5, 0.62], novelos: [0.5, 0.6], tour: [0.5, 0.5],
};
function cover(c, key, cx, cy, w, h, zoom = 1, foco = null) {
  const im = cb_('mostrarFotos', true) ? IMG[key] : null;
  if (!im) { c.fillStyle = ROXO_L; c.fillRect(cx - w / 2, cy - h / 2, w, h); return; }
  const [fx, fy] = foco || FOCO[key] || [0.5, 0.5];
  const k = Math.max(w / im.width, h / im.height) * zoom;
  const dw = im.width * k, dh = im.height * k;
  const x0 = clamp(cx - fx * dw, cx + w / 2 - dw, cx - w / 2), y0 = clamp(cy - fy * dh, cy + h / 2 - dh, cy - h / 2);
  c.drawImage(im, x0, y0, dw, dh);
}
function blobPath(c, cx, cy, w, h, seed, t) {
  const r = mulberry32(seed * 31), p1 = r() * TAU, p2 = r() * TAU;
  c.beginPath();
  for (let k = 0; k <= 72; k++) {
    const a = (k / 72) * TAU, ca = Math.cos(a), sa = Math.sin(a);
    const se = 3.2; // superelipse: retângulo arredondado
    const ex = Math.sign(ca) * Math.pow(Math.abs(ca), 2 / se), ey = Math.sign(sa) * Math.pow(Math.abs(sa), 2 / se);
    const wob = 1 + 0.035 * Math.sin(3 * a + p1 + t * 0.9) + 0.022 * Math.sin(5 * a + p2 - t * 0.7);
    const px = cx + ex * (w / 2) * wob, py = cy + ey * (h / 2) * wob;
    k ? c.lineTo(px, py) : c.moveTo(px, py);
  }
  c.closePath();
}
// Foto que "abre": a mancha roxa estala, a foto vem com flash e zoom lento.
function photoBlob(c, key, cx, cy, w, h, t0, o = {}) {
  const { seed = 1, rot = 0, back = true, zoom = 0.08, from = 0.2, wobble = 0 } = o;
  if (T < t0) return;
  const u = ramp(T, t0, t0 + 0.45), e = E.outBack(u, 1.6);
  c.save();
  c.translate(cx, cy); c.rotate(rot + wobble); c.scale(lerp(from, 1, e), lerp(from, 1, e));
  if (back) { c.save(); c.rotate(-0.05); c.fillStyle = ROXO_L; blobPath(c, 18, 22, w * 1.06, h * 1.05, seed + 7, T); c.fill(); c.restore(); }
  blobPath(c, 0, 0, w, h, seed, T);
  c.save(); c.clip();
  cover(c, key, 0, 0, w, h, 1.18 - 0.18 * E.outCubic(u) + zoom * clamp((T - t0) / 4));
  const fl = Math.exp(-(T - t0) * 9) * 0.85; if (fl > 0.01) { c.fillStyle = `rgba(255,255,255,${fl})`; c.fillRect(-w, -h, w * 2, h * 2); }
  c.restore();
  stroke(c, '#FFFFFF', 12); blobPath(c, 0, 0, w, h, seed, T); c.stroke();
  c.restore();
}
function polaroid(c, key, x, y, w, h, rot, t0, from = [0, 900]) {
  if (T < t0) return;
  const e = E.outBack(ramp(T, t0, t0 + 0.42), 1.4);
  c.save();
  c.translate(lerp(x + from[0], x, e), lerp(y + from[1], y, e)); c.rotate(rot * e + (1 - e) * 0.4);
  c.fillStyle = 'rgba(58,17,102,0.22)'; c.beginPath(); c.roundRect(-w / 2 - 10, -h / 2 + 6, w + 40, h + 110, 14); c.fill();
  c.fillStyle = '#FFFFFF'; c.beginPath(); c.roundRect(-w / 2 - 22, -h / 2 - 22, w + 44, h + 110, 14); c.fill();
  c.save(); c.beginPath(); c.rect(-w / 2, -h / 2, w, h); c.clip();
  cover(c, key, 0, 0, w, h, 1.04 + 0.05 * clamp((T - t0) / 3));
  const fl = Math.exp(-(T - t0) * 9) * 0.85; if (fl > 0.01) { c.fillStyle = `rgba(255,255,255,${fl})`; c.fillRect(-w, -h, w * 2, h * 2); }
  c.restore();
  c.restore();
}
// carimbo "1ª VEZ"
function stamp(c, x, y, t0, n, rot = -0.12) {
  if (T < t0) return;
  const u = ramp(T, t0, t0 + 0.16), sc = lerp(2.4, 1, E.outCubic(u));
  const [sx, sy] = shake(T, t0 + 0.16, 10, n);
  c.save(); c.translate(x + sx, y + sy); c.rotate(rot); c.scale(sc, sc); c.globalAlpha = clamp(u * 3);
  const w = 340, h = 136;
  c.fillStyle = VERDE; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 26); c.fill();
  stroke(c, '#FFFFFF', 6); c.beginPath(); c.roundRect(-w / 2 + 10, -h / 2 + 10, w - 20, h - 20, 18); c.stroke();
  c.fillStyle = '#FFFFFF'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = FONT.d(74); c.fillText(cv_('selo', '1ª VEZ'), -28, 4);
  c.font = FONT.d(38, 600); c.fillText(`#${n}`, 118, 6);
  c.restore();
}
// ---------- ícones (traço em círculo lavanda) ----------
function iconBg(c, x, y, r, col = LAV) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
function icon(c, kind, x, y, r, col = ROXO) {
  c.save(); c.translate(x, y); const s = r / 30; c.scale(s, s); stroke(c, col, 4.6);
  if (kind === 'yoga') {
    c.beginPath(); c.arc(0, -16, 6, 0, TAU); c.stroke();
    c.beginPath(); c.moveTo(0, -9); c.lineTo(0, 6); c.moveTo(-16, -4); c.lineTo(0, 0); c.lineTo(16, -4); c.moveTo(-20, 14); c.quadraticCurveTo(0, 2, 20, 14); c.stroke();
  } else if (kind === 'paleta') {
    c.beginPath(); c.moveTo(4, -20); c.bezierCurveTo(-26, -22, -26, 18, 0, 20); c.bezierCurveTo(10, 20, 6, 10, 12, 8); c.bezierCurveTo(22, 6, 24, -16, 4, -20); c.stroke();
    [[-10, -8], [2, -12], [-12, 6]].forEach(([a, b]) => { c.beginPath(); c.arc(a, b, 3.2, 0, TAU); c.fillStyle = col; c.fill(); });
  } else if (kind === 'vaso') {
    c.beginPath(); c.moveTo(-14, 4); c.lineTo(14, 4); c.lineTo(10, 22); c.lineTo(-10, 22); c.closePath(); c.stroke();
    c.beginPath(); c.moveTo(0, 4); c.lineTo(0, -10); c.moveTo(0, -8); c.quadraticCurveTo(-16, -12, -16, -24); c.quadraticCurveTo(-2, -22, 0, -8); c.moveTo(0, -10); c.quadraticCurveTo(14, -14, 16, -24); c.quadraticCurveTo(2, -24, 0, -10); c.stroke();
  } else if (kind === 'chef') {
    c.beginPath(); c.moveTo(-12, 18); c.lineTo(-12, 2); c.bezierCurveTo(-28, 0, -24, -22, -8, -16); c.bezierCurveTo(-6, -28, 10, -28, 10, -16); c.bezierCurveTo(26, -22, 28, 2, 12, 2); c.lineTo(12, 18); c.closePath(); c.stroke();
    c.beginPath(); c.moveTo(-12, 10); c.lineTo(12, 10); c.stroke();
  } else if (kind === 'amigos') {
    c.beginPath(); c.arc(-10, -10, 7, 0, TAU); c.arc(12, -10, 7, 0, TAU); c.stroke();
    c.beginPath(); c.moveTo(-24, 20); c.quadraticCurveTo(-22, 2, -10, 2); c.quadraticCurveTo(2, 2, 2, 14); c.moveTo(0, 14); c.quadraticCurveTo(2, 2, 12, 2); c.quadraticCurveTo(24, 2, 26, 20); c.stroke();
  } else if (kind === 'relogio') {
    c.beginPath(); c.arc(0, 0, 22, 0, TAU); c.stroke();
    c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -13); c.moveTo(0, 0); c.lineTo(10, 6); c.stroke();
  } else if (kind === 'sino') {
    c.beginPath(); c.moveTo(-18, 12); c.quadraticCurveTo(-14, 6, -14, -4); c.bezierCurveTo(-14, -26, 14, -26, 14, -4); c.quadraticCurveTo(14, 6, 18, 12); c.closePath(); c.stroke();
    c.beginPath(); c.arc(0, 17, 5, 0, Math.PI); c.stroke();
    c.beginPath(); c.moveTo(-22, -22); c.lineTo(22, 22); c.stroke();
  } else if (kind === 'zap') { // balão com telefone (genérico)
    c.beginPath(); c.arc(0, -2, 20, 0.5, TAU + 0.2); c.lineTo(-20, 22); c.closePath(); c.stroke();
    c.beginPath(); c.moveTo(-8, -10); c.quadraticCurveTo(-8, 8, 8, 8); c.stroke();
  } else if (kind === 'camera') {
    c.beginPath(); c.roundRect(-20, -20, 40, 40, 12); c.stroke(); c.beginPath(); c.arc(0, 0, 9, 0, TAU); c.stroke();
    c.beginPath(); c.arc(12, -12, 2.4, 0, TAU); c.fillStyle = col; c.fill();
  } else if (kind === 'pin') {
    c.beginPath(); c.moveTo(0, 22); c.bezierCurveTo(-26, -6, -18, -24, 0, -24); c.bezierCurveTo(18, -24, 26, -6, 0, 22); c.stroke();
    c.beginPath(); c.arc(0, -8, 6, 0, TAU); c.stroke();
  }
  c.restore();
}
const iconFn = (kind, bgc = '#FFFFFF', col = ROXO) => (c, x, y, r) => { iconBg(c, x, y, r * 1.12, bgc); icon(c, kind, x, y, r, col); };

// ---------- logo ----------
const LOGO = window.LOGO;
const LOGO_COR = { verde: '#9DCD5A', azul: '#8388F1', roxo: ROXO_L, branco: '#FFFFFF' };
const PATHS = LOGO ? LOGO.parts.map((p) => ({ ...p, path: new Path2D(p.d) })) : [];
function lotus(c, cx, cy, width, t0, still = false) {
  if (!LOGO || T < t0) return;
  const order = { verde: 0, azul: 0.15, roxo: 0.3, branco: 0.55 };
  const s = width / LOGO.w, px = 584, py = 790;
  c.save();
  c.translate(cx, cy); c.scale(s, s); c.translate(-(LOGO.x + LOGO.w / 2), -(LOGO.y + LOGO.h / 2));
  for (const p of PATHS) {
    const side = Math.abs(p.c[0] - px) < 160 ? 0 : Math.sign(p.c[0] - px);
    const d0 = t0 + (order[p.cor] || 0) + (side && p.cor === 'azul' ? 0.12 : 0);
    if (!still && T < d0) continue;
    const u = still ? 1 : clamp((T - d0) / 0.7);
    c.save(); c.translate(px, py);
    if (p.cor === 'branco') { const e = E.outBack(u, 1.6); c.translate(0, (1 - e) * 120); c.scale(lerp(0.85, 1, e), lerp(0.85, 1, e)); }
    else if (side) { const e = E.outBack(u, 1.8); c.rotate(-side * 0.75 * (1 - e)); c.scale(lerp(0.4, 1, Math.min(1, e)), lerp(0.4, 1, Math.min(1, e))); }
    else { const e = E.outBack(u, 1.6); c.scale(lerp(0.3, 1, Math.min(1.08, e)), Math.max(0.01, e)); }
    c.translate(-px, -py);
    c.fillStyle = LOGO_COR[p.cor]; c.fill(p.path, 'evenodd');
    c.restore();
  }
  c.restore();
}
function logoLockup(c, x, y, s, t0) { // lótus + "Natureza em Cura" lado a lado, como no topo da arte
  if (T < t0) return;
  lotus(c, x - 150 * s, y, 230 * s, t0);
  const u = E.outCubic(ramp(T, t0 + 0.3, t0 + 0.7));
  c.save(); c.globalAlpha = u; c.translate((1 - u) * 30, 0);
  c.fillStyle = ROXO_L; c.font = FONT.m(58 * s); c.textBaseline = 'alphabetic';
  c.fillText('Natureza', x - 20 * s, y - 8 * s); c.fillText('em Cura', x - 20 * s, y + 50 * s);
  c.fillStyle = AZUL; c.font = FONT.m(21 * s); c.fillText('Centro de Cuidado e Cultura', x - 20 * s, y + 82 * s);
  c.restore();
}
const mixC = (a, b, u) => {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16)), pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(lerp(v, pb[i], clamp(u)))).join(',')})`;
};
const ROSA = '#E8457A';
// texto que cabe numa largura
function fit(c, s, x, y, px, maxW, font, col, align = 'left') {
  c.font = font(px); let w = c.measureText(s).width;
  if (w > maxW) { px = (px * maxW) / w; c.font = font(px); }
  c.fillStyle = col; c.textAlign = align; c.fillText(s, x, y);
}
function fonte(c, s, y, t0, col = '#8A78A6') { // linha de fonte do dado, pequena e centralizada
  if (T < t0 || !s) return;
  c.save(); c.globalAlpha = E.outCubic(ramp(T, t0, t0 + 0.4)); c.font = FONT.u(30, 700); c.fillStyle = col; c.textAlign = 'center';
  c.fillText(s, 540, y); c.restore();
}
// selo verde com várias linhas, que bate como carimbo
function selo(c, x, y, t0, lines, rot = -0.1, o = {}) {
  if (T < t0) return;
  const { bg = VERDE, px = 50, padX = 36 } = o;
  const u = ramp(T, t0, t0 + 0.16), sc = lerp(2.4, 1, E.outCubic(u));
  const [sx, sy] = shake(T, t0 + 0.16, 10, x);
  c.save(); c.translate(x + sx, y + sy); c.rotate(rot); c.scale(sc, sc); c.globalAlpha = clamp(u * 3);
  c.font = FONT.d(px); const w = Math.max(...lines.map((l) => c.measureText(l).width)) + padX * 2, h = lines.length * px * 1.08 + 44;
  c.fillStyle = 'rgba(58,17,102,0.18)'; c.beginPath(); c.roundRect(-w / 2 + 8, -h / 2 + 10, w, h, 26); c.fill();
  c.fillStyle = bg; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 26); c.fill();
  stroke(c, '#FFFFFF', 5); c.beginPath(); c.roundRect(-w / 2 + 10, -h / 2 + 10, w - 20, h - 20, 18); c.stroke();
  c.fillStyle = '#FFFFFF'; c.textAlign = 'center'; c.textBaseline = 'middle';
  lines.forEach((l, i) => c.fillText(l, 0, (i - (lines.length - 1) / 2) * px * 1.08 + 3));
  c.restore();
}
function paperSpots(c, t, col = '#8E45D6') {
  c.fillStyle = col;
  [[-40, -60, 330, 1], [W + 60, 240, 300, 2], [-80, H - 260, 360, 3], [W + 40, H + 40, 380, 4]].forEach(([x, y, rad, j]) => {
    c.beginPath(); for (let k = 0; k <= 48; k++) { const a = (k / 48) * TAU, rr = rad * (1 + 0.08 * Math.sin(3 * a + j + t * 0.8)); const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr; k ? c.lineTo(px, py) : c.moveTo(px, py); } c.fill();
  });
}
function escuro(c, t) { c.fillStyle = '#4A1488'; c.fillRect(0, 0, W, H); c.save(); c.globalAlpha = 0.4; paperSpots(c, t, '#6A23B5'); c.restore(); }

// =====================================================================
// figura de perfil olhando o celular + kettlebell com o peso na nuca
// =====================================================================
const A60 = Math.PI / 3;
// Hansraj (2014): 0° ≈ 5 kg · 15° ≈ 12 · 30° ≈ 18 · 45° ≈ 22 · 60° ≈ 27
const KG = [[0, 5], [15, 12], [30, 18], [45, 22], [60, 27]];
const kgDe = (ang) => {
  const d = (ang * 180) / Math.PI;
  for (let i = 0; i < KG.length - 1; i++) if (d <= KG[i + 1][0]) return lerp(KG[i][1], KG[i + 1][1], (d - KG[i][0]) / (KG[i + 1][0] - KG[i][0]));
  return 27;
};
function kettle(c, r, kg) {
  stroke(c, INK, r * 0.2);
  c.beginPath(); c.arc(0, -r * 0.85, r * 0.55, Math.PI * 0.8, Math.PI * 2.2); c.stroke();
  c.fillStyle = 'rgba(58,17,102,0.2)'; c.beginPath(); c.arc(8, 10, r, 0, TAU); c.fill();
  c.fillStyle = INK; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
  c.fillStyle = '#FFFFFF'; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  c.font = FONT.d(r * 0.8); c.fillText(String(Math.round(kg)), 0, r * 0.2);
  c.font = FONT.u(r * 0.32, 900); c.fillText('kg', 0, r * 0.6);
}
function figura(c, x, y, ang, o = {}) {
  const { s = 1, arm = 1, kg = null, kScale = 1, land = null, graus = 0 } = o;
  const stress = clamp((kgDe(ang) - 5) / 22);
  c.save(); c.translate(x, y); c.scale(s, s);
  // transferidor: do prumo até a cabeça
  if (graus > 0) {
    c.save(); c.globalAlpha = graus; c.setLineDash([14, 14]); stroke(c, ROXO_L, 6);
    c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -330); c.stroke(); c.setLineDash([]);
    if (ang > 0.02) { stroke(c, ROSA, 8); c.beginPath(); c.arc(0, 0, 300, -Math.PI / 2, -Math.PI / 2 + ang); c.stroke(); }
    c.fillStyle = ROSA; c.font = FONT.d(64); c.textAlign = 'right';
    c.fillText(`${Math.round((ang * 180) / Math.PI)}°`, -30, -250);
    c.restore();
  }
  // tronco
  c.fillStyle = 'rgba(58,17,102,0.14)'; c.beginPath(); c.roundRect(-92, 36, 200, 470, [100, 100, 30, 30]); c.fill();
  c.fillStyle = ROXO_L; c.beginPath(); c.roundRect(-100, 22, 200, 470, [100, 100, 30, 30]); c.fill();
  // pescoço: verde → rosa conforme o peso
  const hx = Math.sin(ang) * 150, hy = -Math.cos(ang) * 150;
  c.lineCap = 'round'; c.strokeStyle = mixC('#9ED65F', ROSA, stress); c.lineWidth = 58;
  c.beginPath(); c.moveTo(0, 40); c.lineTo(hx * 0.55, hy * 0.55); c.stroke();
  // braço e celular
  const hand = [lerp(40, 190, arm), lerp(440, 200, arm)], elb = [lerp(20, 70, arm), lerp(260, 320, arm)];
  c.strokeStyle = '#9A4FDB'; c.lineWidth = 54; c.beginPath(); c.moveTo(20, 90); c.lineTo(elb[0], elb[1]); c.lineTo(hand[0], hand[1]); c.stroke();
  c.save(); c.translate(hand[0], hand[1] - 30 * arm); c.rotate(lerp(0.2, -0.9, arm));
  c.fillStyle = INK; c.beginPath(); c.roundRect(-42, -78, 84, 156, 18); c.fill();
  c.fillStyle = mixC('#7A5BA6', '#CDB6F2', arm); c.beginPath(); c.roundRect(-34, -68, 68, 136, 12); c.fill();
  c.restore();
  c.fillStyle = '#9A4FDB'; c.beginPath(); c.arc(hand[0], hand[1], 30, 0, TAU); c.fill();
  // cabeça
  c.save(); c.translate(hx, hy); c.rotate(ang);
  c.fillStyle = ROXO; c.beginPath(); c.arc(-104, -64, 42, 0, TAU); c.fill(); // coque
  c.fillStyle = '#FFFFFF'; stroke(c, ROXO, 10);
  c.beginPath(); c.arc(104, 18, 17, -Math.PI / 2, Math.PI / 2); c.fill(); c.stroke(); // nariz
  c.beginPath(); c.arc(0, 0, 110, 0, TAU); c.fill();
  c.save(); c.clip(); c.fillStyle = ROXO; c.beginPath(); c.arc(-78, -86, 128, 0, TAU); c.fill(); c.restore();
  c.beginPath(); c.arc(0, 0, 110, 0, TAU); c.stroke();
  c.fillStyle = 'rgba(232,69,122,0.3)'; c.beginPath(); c.arc(52, 40, 16, 0, TAU); c.fill();
  c.fillStyle = INK;
  if (stress > 0.5) { stroke(c, INK, 7); c.beginPath(); c.arc(56, -10, 12, 0.2, Math.PI - 0.2); c.stroke(); }
  else { c.beginPath(); c.arc(56, -12, 9, 0, TAU); c.fill(); }
  stroke(c, ROXO, 7); c.beginPath();
  if (stress > 0.5) { c.moveTo(66, 64); c.quadraticCurveTo(78, 58, 90, 64); } else { c.moveTo(64, 56); c.quadraticCurveTo(78, 68, 92, 56); }
  c.stroke();
  // kettlebell em cima da cabeça
  if (kg !== null && kScale > 0) {
    const r = lerp(58, 112, clamp((kg - 5) / 22));
    let sq = 1;
    if (land !== null && T > land) sq = 1 + 0.25 * Math.exp(-(T - land) * 9) * Math.cos((T - land) * 30);
    c.save(); c.translate(-10, -110 - r * 0.95); c.rotate(-ang); c.scale(kScale / Math.sqrt(sq), kScale * sq); kettle(c, r, kg); c.restore();
  }
  c.restore();
  c.restore();
}

// =====================================================================
// 1 · GANCHO (B0–B12): quanto pesa sua cabeça?
// =====================================================================
const PE = {
  a: cv_('gancho1', 'QUANTO PESA'), b: cv_('gancho2', 'SUA CABEÇA?'),
  pill: cv_('ganchoPilula', 'olhando o celular assim'),
  selo: lista_('ganchoSelo', ['O PESO DE UMA', 'CRIANÇA DE 8 ANOS', 'NA SUA NUCA']),
  fonte: cv_('ganchoFonte', 'estudo de K. Hansraj (2014) sobre a coluna cervical'),
};
const PV0 = { x: 380, y: 1060, s: 1.15 };
function sPeso(c, t) {
  paper(c, t, 3, LAV_BG);
  chunky(c, PE.a, 540, 250, 120, { t0: B(0), stag: 0.025 });
  chunky(c, PE.b, 540, 390, 140, { t0: B(0.4), stag: 0.03 });
  const u = E.inOutSine(ramp(t, B(1), B(6)));
  const ang = A60 * u, kg = kgDe(ang);
  const [sx, sy] = shake(t, B(6), 18, 2);
  c.save(); c.translate(sx, sy);
  figura(c, PV0.x, PV0.y, ang, { s: PV0.s, kg, land: B(6), graus: clamp(ramp(t, B(1), B(1.6))) });
  c.restore();
  if (t > B(6)) dashes(c, PV0.x - 80, PV0.y - 30, 1.1, Math.PI + 0.2, ramp(t, B(6), B(6.5)), ROSA);
  pill(c, PE.pill, 540, 1690, { t0: B(6.5), px: 54, bgc: ROXO, kind: 'd', w: 600 });
  selo(c, 790, 1420, B(8), PE.selo, 0.08, { px: 46 });
  fonte(c, PE.fonte, 1790, B(9));
}
// =====================================================================
// 2 · O DIA (B12–B22): 9 horas por dia conectado
// =====================================================================
const DI = {
  a: cv_('dia1', 'MAIS DE 9 HORAS'), b: cv_('dia2', 'por dia na internet: é o brasileiro'),
  seg: lista_('diaFatias', ['tela · 9h', 'sono · 8h', 'trabalho, casa, trânsito…', 'você?']),
  centro1: cv_('diaCentro1', 'e pra'), centro2: cv_('diaCentro2', 'você?'),
  fonte: cv_('diaFonte', 'média no Brasil · Bain & Company, 2025'),
};
function sDia(c, t) {
  paper(c, t, 12);
  chunky(c, DI.a, 540, 270, 124, { t0: B(12), stag: 0.025 });
  rise(c, DI.b, 540, 380, 48, ROXO, B(12.6));
  const cx = 540, cy = 1040, R = 290, lw = 124;
  c.lineCap = 'butt'; c.strokeStyle = '#EDE3FA'; c.lineWidth = lw; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.stroke();
  const segs = [[9, ROSA, 13, 15, [930, 820]], [8, AZUL, 15.5, 16.25, [400, 1470]], [6.5, '#B9A6D6', 17, 17.75, [250, 680]], [0.5, VERDE, 18.5, 18.75, [690, 640]]];
  let a0 = -Math.PI / 2;
  segs.forEach(([h, col, b0, b1, lp], j) => {
    const span = (h / 24) * TAU, u = E.outCubic(ramp(t, B(b0), B(b1)));
    if (u > 0) {
      c.strokeStyle = col; c.lineWidth = j === 3 ? lw * (1.15 + 0.1 * Math.sin(t * 12)) : lw;
      c.beginPath(); c.arc(cx, cy, R, a0 + (j === 3 ? -0.03 : 0), a0 + span * u + (j === 3 ? 0.03 : 0)); c.stroke();
      pill(c, DI.seg[j] || '', lp[0], lp[1], { t0: B(b0 + 0.5), px: j === 2 ? 40 : 48, bgc: col, fg: j === 2 ? INK : '#FFFFFF', kind: j === 2 ? 'u' : 'd', w: j === 2 ? 800 : 700, rot: j % 2 ? 0.04 : -0.04 });
    }
    a0 += span;
  });
  // tique da tela correndo junto
  if (t < B(18.5)) {
    c.fillStyle = INK; c.textAlign = 'center'; c.font = FONT.u(44, 800); c.fillText('seu dia', cx, cy - 40);
    c.font = FONT.d(150); c.fillText('24h', cx, cy + 100);
  } else {
    chunky(c, DI.centro1, cx, cy - 20, 90, { t0: B(18.5), stag: 0.03 });
    chunky(c, DI.centro2, cx, cy + 100, 120, { t0: B(18.75), stag: 0.03 });
  }
  fonte(c, DI.fonte, 1640, B(14));
}
// =====================================================================
// 3 · ANSIEDADE (B22–B31)
// =====================================================================
const AN = {
  a: cv_('ansia1', 'O BRASIL É O PAÍS'), b: cv_('ansia2', 'MAIS ANSIOSO'), c: cv_('ansia3', 'DO MUNDO'),
  dado: cv_('ansiaDado', '9,3% da população, segundo a OMS'), fonte: cv_('ansiaFonte', 'Organização Mundial da Saúde, relatório de 2017'),
};
function medalha(c, x, y, t, t0) {
  if (t < t0) return;
  const d = t - t0, e = E.outBack(ramp(t, t0, t0 + 0.4), 1.5), sw = 0.14 * Math.exp(-d * 1.6) * Math.sin(d * 7);
  c.save(); c.translate(x, lerp(y - 1100, y, e)); c.rotate(sw);
  c.fillStyle = VERDE; c.beginPath(); c.moveTo(-120, -290); c.lineTo(-30, -290); c.lineTo(40, -110); c.lineTo(-50, -110); c.closePath(); c.fill();
  c.fillStyle = AZUL; c.beginPath(); c.moveTo(120, -290); c.lineTo(30, -290); c.lineTo(-40, -110); c.lineTo(50, -110); c.closePath(); c.fill();
  c.fillStyle = 'rgba(20,0,40,0.3)'; c.beginPath(); c.arc(10, 14, 165, 0, TAU); c.fill();
  c.fillStyle = SOL; c.beginPath(); c.arc(0, 0, 165, 0, TAU); c.fill();
  stroke(c, '#D89A0A', 14); c.beginPath(); c.arc(0, 0, 132, 0, TAU); c.stroke();
  c.fillStyle = '#7A4A00'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = FONT.d(170); c.fillText('1º', 8, 10);
  c.restore();
}
function ecg(c, t, y, t0, calm = 0, col = ROSA) {
  if (t < t0) return;
  const reveal = E.outCubic(ramp(t, t0, t0 + 0.9)), scroll = (t - t0) * 520;
  const f = (x) => {
    const xx = x + scroll, k = Math.floor(xx / 120), loc = xx - k * 120, r = mulberry32(k * 7919 + 3)();
    let v = 10 * Math.sin(xx * 0.09) * (0.5 + r);
    if (loc > 40 && loc < 80) { const q = (loc - 40) / 40; v += (q < 0.5 ? q * 2 : (1 - q) * 2) * (90 + r * 200) * (k % 2 ? 1 : -0.7); }
    return lerp(v, 60 * Math.sin(x * 0.01 - t * 1.6), calm);
  };
  c.save(); stroke(c, col, 9); c.beginPath();
  for (let x = 0; x <= W * reveal; x += 5) { const yy = y + f(x); x ? c.lineTo(x, yy) : c.moveTo(x, yy); }
  c.stroke();
  const xe = W * reveal; c.fillStyle = col; c.beginPath(); c.arc(Math.min(xe, W - 10), y + f(xe), 14, 0, TAU); c.fill();
  c.restore();
}
function sAnsia(c, t) {
  escuro(c, t);
  const jx = 3 * Math.sin(t * 53), jy = 3 * Math.sin(t * 47 + 1);
  c.save(); c.translate(jx, jy);
  chunky(c, AN.a, 540, 240, 92, { t0: B(22), stag: 0.015, white: true, shadow: '#2A0656' });
  chunky(c, AN.b, 540, 380, 140, { t0: B(22.4), stag: 0.03, white: true, shadow: '#2A0656' });
  chunky(c, AN.c, 540, 510, 120, { t0: B(22.8), stag: 0.03, white: true, shadow: '#2A0656' });
  c.restore();
  medalha(c, 540, 900, t, B(24));
  ecg(c, t, 1290, B(25));
  pill(c, AN.dado, 540, 1500, { t0: B(27), px: 50, bgc: '#FFFFFF', fg: ROXO_T2, kind: 'u', w: 900 });
  fonte(c, AN.fonte, 1610, B(27.5), 'rgba(255,255,255,0.7)');
}
// =====================================================================
// 4 · E AS CRIANÇAS? (B31–B43)
// =====================================================================
const CR = {
  a: cv_('criancas1', 'E AS CRIANÇAS?'),
  c1: lista_('criancasTela', ['6 a 10 anos', 'até 2h de tela', 'por dia, no máximo', 'Sociedade Brasileira de Pediatria']),
  c2: lista_('criancasMovimento', ['5 a 17 anos', '60 min de movimento', 'todo santo dia', 'Organização Mundial da Saúde']),
  q1: cv_('criancasPergunta1', 'QUEM GARANTE'), q2: cv_('criancasPergunta2', 'ESSA HORA?'),
};
function cartao(c, x, y, w, h, t0, draw) {
  if (T < t0) return;
  const e = E.outBack(ramp(T, t0, t0 + 0.4), 1.5);
  c.save(); c.translate(lerp(x + 600, x, e), y); c.rotate((1 - e) * 0.2);
  c.fillStyle = 'rgba(58,17,102,0.16)'; c.beginPath(); c.roundRect(-w / 2 + 10, -h / 2 + 14, w, h, 44); c.fill();
  c.fillStyle = '#FFFFFF'; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 44); c.fill();
  draw(c, w, h);
  c.restore();
}
function cartaoTexto(c, L, x0, col) {
  fit(c, L[0], x0, -82, 42, 560, (p) => FONT.u(p, 900), col);
  fit(c, L[1], x0, 10, 84, 590, (p) => FONT.d(p), INK);
  fit(c, L[2], x0, 70, 40, 560, (p) => FONT.u(p, 800), INK);
  fit(c, L[3], x0, 132, 28, 560, (p) => FONT.u(p, 700), '#8A78A6');
}
function sCriancas(c, t) {
  paper(c, t, 31, LAV_BG);
  chunky(c, CR.a, 540, 290, 130, { t0: B(31), stag: 0.03 });
  cartao(c, 540, 700, 960, 380, B(32.5), (c, w) => {
    const dx = -w / 2 + 160;
    c.fillStyle = LAV_BG; c.beginPath(); c.arc(dx, 0, 112, 0, TAU); c.fill();
    const u = E.inOutCubic(ramp(T, B(33.2), B(34.2)));
    c.fillStyle = ROSA; c.beginPath(); c.moveTo(dx, 0); c.arc(dx, 0, 112, -Math.PI / 2, -Math.PI / 2 + (TAU / 6) * u); c.closePath(); c.fill();
    stroke(c, ROXO, 10); c.beginPath(); c.arc(dx, 0, 112, 0, TAU); c.stroke();
    for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; c.beginPath(); c.moveTo(dx + Math.cos(a) * 92, Math.sin(a) * 92); c.lineTo(dx + Math.cos(a) * 104, Math.sin(a) * 104); c.stroke(); }
    const ah = -Math.PI / 2 + (TAU / 6) * u;
    c.beginPath(); c.moveTo(dx, 0); c.lineTo(dx + Math.cos(ah) * 70, Math.sin(ah) * 70); c.stroke();
    cartaoTexto(c, CR.c1, -w / 2 + 300, ROSA);
  });
  cartao(c, 540, 1150, 960, 380, B(36), (c, w) => {
    const dx = -w / 2 + 160;
    c.fillStyle = '#EEF8E3'; c.beginPath(); c.arc(dx, 10, 108, 0, TAU); c.fill();
    const u = E.inOutCubic(ramp(T, B(36.7), B(38)));
    stroke(c, VERDE, 26); c.lineCap = 'butt'; c.beginPath(); c.arc(dx, 10, 84, -Math.PI / 2, -Math.PI / 2 + TAU * u); c.stroke();
    stroke(c, VERDE_D, 10); c.beginPath(); c.arc(dx, 10, 108, 0, TAU); c.stroke();
    c.beginPath(); c.moveTo(dx, -98); c.lineTo(dx, -122); c.moveTo(dx - 22, -126); c.lineTo(dx + 22, -126); c.stroke();
    c.fillStyle = VERDE_D; c.font = FONT.d(58); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(Math.round(60 * u)), dx, 14);
    c.textBaseline = 'alphabetic';
    cartaoTexto(c, CR.c2, -w / 2 + 300, VERDE_D);
  });
  chunky(c, CR.q1, 540, 1530, 100, { t0: B(39.5), stag: 0.025 });
  chunky(c, CR.q2, 540, 1660, 124, { t0: B(40.25), stag: 0.03 });
}
// =====================================================================
// 5 · A PAUSA (B43–B62): levanta a cabeça e respira junto
// =====================================================================
const LV = { a: cv_('levanta1', 'AGORA, LEVANTA'), b: cv_('levanta2', 'A CABEÇA.'), pill: cv_('levantaPilula', 'de volta pros 5 kg') };
const PV1 = { x: 400, y: 1080, s: 1.1 };
const headPos = (ang, P) => [P.x + Math.sin(ang) * 150 * P.s, P.y - Math.cos(ang) * 150 * P.s];
function sLevanta(c, t) {
  paper(c, t, 45, OFF);
  chunky(c, LV.a, 540, 250, 116, { t0: B(43), stag: 0.025 });
  chunky(c, LV.b, 540, 390, 150, { t0: B(43.5), stag: 0.03 });
  const u = E.inOutCubic(ramp(t, B(44.5), B(46.5)));
  const ang = lerp(A60, 0, u), kg = kgDe(ang);
  const ks = t < B(46.6) ? 1 : 1 - E.inCubic(ramp(t, B(46.6), B(47.1)));
  figura(c, PV1.x, PV1.y, ang, { s: PV1.s, kg, kScale: ks, arm: 1 - u, graus: 1 - clamp(ramp(t, B(46.5), B(47))) });
  if (t > B(46.6)) {
    const [hx, hy] = headPos(0, PV1);
    dashes(c, hx - 150, hy - 120, 1, Math.PI + 0.6, ramp(t, B(46.6), B(47.1)), VERDE);
    dashes(c, hx + 150, hy - 120, 1, -0.6, ramp(t, B(46.6), B(47.1)), VERDE);
  }
  pill(c, LV.pill, 540, 1690, { t0: B(46.75), px: 54, bgc: VERDE });
}
const RS = {
  a: cv_('respira1', 'respira comigo:'), in: cv_('respiraInspira', 'inspira…'), out: cv_('respiraSolta', 'solta devagar…'),
  s1: cv_('respiraSentiu', 'SENTIU?'), s2: cv_('respiraYoga', 'ISSO JÁ É YOGA.'),
};
function sRespira(c, t) {
  paper(c, t, 47, LAV_BG);
  rise(c, RS.a, 540, 280, 76, ROXO, B(47.6), { kind: 'd', w: 700 });
  const i0 = B(48), i1 = B(53), o1 = B(58.5), cx = 540, cy = 900;
  const r = t < i0 ? 150 : t < i1 ? lerp(150, 380, E.inOutSine(ramp(t, i0, i1))) : lerp(380, 170, E.inOutSine(ramp(t, i1, o1)));
  // pétalas em volta: uma por batida da inspiração
  for (let k = 0; k < 8; k++) {
    const tk = B(48.3 + k * 0.55); if (t < tk) continue;
    const e = E.outBack(ramp(t, tk, tk + 0.35), 2), a = -Math.PI / 2 + (k / 8) * TAU + 0.06 * Math.sin(t * 0.8);
    c.save(); c.translate(cx + Math.cos(a) * (r + 18), cy + Math.sin(a) * (r + 18)); c.rotate(a); c.scale(e, e);
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(50, -34, 104, 0); c.quadraticCurveTo(50, 34, 0, 0);
    c.fillStyle = k % 2 ? '#9ED65F' : '#B9A6F6'; c.fill(); stroke(c, k % 2 ? VERDE_D : ROXO_L, 4); c.stroke();
    c.restore();
  }
  const g = c.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
  g.addColorStop(0, '#C79BF2'); g.addColorStop(1, '#8E45D6');
  c.fillStyle = g; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fill();
  stroke(c, '#FFFFFF', 8); c.beginPath(); c.arc(cx, cy, r - 16, 0, TAU); c.stroke();
  if (t >= i0 && t < o1 + 0.3) {
    const word = t < i1 ? RS.in : RS.out, ts = t < i1 ? i0 : i1;
    const k = E.outBack(ramp(t, ts, ts + 0.35), 1.6);
    c.save(); c.translate(cx, cy); c.scale(k, k); c.fillStyle = '#FFFFFF'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = FONT.d(clamp(54 + (r - 150) * 0.2, 54, 110)); c.fillText(word, 0, 6, r * 1.7); c.restore();
  }
  ecg(c, t, 1400, B(47.5) - 3, 1, VERDE);
  chunky(c, RS.s1, 540, 1560, 110, { t0: B(58.5), stag: 0.03 });
  chunky(c, RS.s2, 540, 1690, 104, { t0: B(59.5), stag: 0.025 });
}
// =====================================================================
// 6 · A PROFESSORA (B62–B74)
// =====================================================================
const TH = {
  nome: cv_('thaisNome', 'Thaís Campbell'), pill: cv_('thaisPilula', 'professora de yoga'),
  selo: lista_('thaisSelo', ['PROFESSORA', 'RECÉM-FORMADA']),
  casa: cv_('thaisCasa', 'tem uma aula pra cada um da casa:'),
  turmas: lista_('thaisTurmas', ['ADULTOS', 'YOGA KIDS', 'ADOLESCENTES', 'MANDALA YOGA']),
};
function sThais(c, t) {
  paper(c, t, 62);
  photoBlob(c, 'prece', 540, 690, 800, 760, B(62), { seed: 62 });
  selo(c, 830, 1010, B(65), TH.selo, -0.12, { px: 52 });
  chunky(c, TH.nome, 540, 1200, 112, { t0: B(62.5), stag: 0.03 });
  pill(c, TH.pill, 540, 1310, { t0: B(63.5), px: 50, bgc: ROXO_L });
  rise(c, TH.casa, 540, 1450, 46, INK, B(67.5));
  const cols = [ROXO, VERDE, AZUL, ROSA];
  TH.turmas.slice(0, 4).forEach((s_, j) => pill(c, s_, j % 2 ? 790 : 290, 1560 + Math.floor(j / 2) * 112, { t0: B(68 + j * 0.5), px: 44, bgc: cols[j], maxW: 470, rot: j % 2 ? 0.03 : -0.03 }));
}
// =====================================================================
// 7–8 · AULAS (adultos, kids): mesmo molde, fotos e cores próprias
// =====================================================================
function sAula(c, t, A) {
  paper(c, t, A.b0, A.base || OFF);
  rise(c, A.pra, 540, 200, 46, ROXO_L, B(A.b0), { w: 900 });
  chunky(c, A.titulo, 540, 330, 130, { t0: B(A.b0 + 0.2), stag: 0.03 });
  photoBlob(c, A.foto, 540, 760, 900, 640, B(A.b0 + 0.5), { seed: A.b0 });
  if (A.foto2 && t > B(A.b0 + 4.5)) photoBlob(c, A.foto2, 540, 760, 900, 640, B(A.b0 + 4.5), { seed: A.b0 + 1, from: 0.85 });
  pill(c, A.dias, 540, 1180, { t0: B(A.b0 + 2), px: 62, bgc: A.cor, bg2: A.cor2, icon: iconFn('relogio', '#FFFFFF', A.cor) });
  A.tags.slice(0, 4).forEach((s_, j) => pill(c, s_, j % 2 ? 790 : 290, 1320 + Math.floor(j / 2) * 110, { t0: B(A.b0 + 3 + j * 0.5), px: 44, bgc: '#FFFFFF', fg: INK, kind: 'u', w: 800, maxW: 470, rot: j % 2 ? 0.025 : -0.025 }));
  pill(c, A.punch, 540, 1580, { t0: B(A.b0 + 6.5), px: 48, bgc: VERDE, maxW: 960 });
  if (A.extra) A.extra(c, t);
}
const AD = {
  b0: 74, pra: cv_('adultosPra', 'PRA VOCÊ'), titulo: cv_('adultosTitulo', 'YOGA ADULTOS'), foto: 'adultos', cor: ROXO, cor2: '#8E45D6',
  dias: cv_('adultosDias', 'TER e QUI · 19h às 20h'),
  tags: lista_('adultosPraticas', ['respiração', 'alongamento', 'relaxamento', 'meditação']),
  punch: cv_('adultosFrase', 'a hora em que o seu dia desacelera'),
};
const KI = {
  b0: 84, pra: cv_('kidsPra', 'PROS PEQUENOS'), titulo: cv_('kidsTitulo', 'YOGA KIDS'), foto: 'arvore', foto2: 'ceu', cor: '#5FA82E', cor2: VERDE_D, base: LAV_BG,
  dias: cv_('kidsDias', 'SEG e QUA · 18h às 19h'),
  tags: lista_('kidsPraticas', ['movimento', 'atenção', 'respiração', 'criatividade']),
  punch: cv_('kidsFrase', 'movimento de verdade, longe da tela'),
};
AD.extra = (c, t) => { ramo(c, 60, 640, 260, -0.3, t, B(75), { seed: 7, n: 5 }); };
KI.extra = (c, t) => { sun(c, 950, 430, 1, t, ramp(t, B(85), B(86))); };
// =====================================================================
// 9 · ADOLESCENTES (B94–B102): só animação. Celular vira tapete.
// =====================================================================
const TE = {
  pra: cv_('teensPra', 'PROS ADOLESCENTES'), a: cv_('teensTitulo', 'YOGA TEEN'),
  notif: lista_('teensNotificacoes', ['Grupo da sala (47)', '@ te marcou num vídeo', '+38 curtidas', 'Vídeo novo pra você', 'Nova mensagem (12)', 'Desafio do dia', 'Alguém comentou', 'Você tem 5 notificações']),
  dias: cv_('teensDias', 'TER e QUI · 15h às 16h'), punch: cv_('teensFrase', '1 hora sem notificação'),
};
const TE_B = [94.5, 94.9, 95.3, 95.6, 95.9, 96.2, 96.45, 96.7];
function sTeens(c, t) {
  escuro(c, t);
  rise(c, TE.pra, 540, 200, 46, '#D9C2F7', B(94), { w: 900 });
  chunky(c, TE.a, 540, 330, 130, { t0: B(94.2), stag: 0.03, white: true, shadow: '#2A0656' });
  const m = E.inOutCubic(ramp(t, B(97.5), B(98.2)));
  const pw = lerp(440, 900, m), ph = lerp(780, 150, m), cx = 540, cy = lerp(900, 1010, m), rad = lerp(64, 75, m);
  const [sx, sy] = t < B(97.5) ? [3 * Math.sin(t * 61), 3 * Math.sin(t * 53)] : [0, 0];
  c.save(); c.translate(cx + sx, cy + sy);
  c.fillStyle = 'rgba(20,0,40,0.3)'; c.beginPath(); c.roundRect(-pw / 2 + 12, -ph / 2 + 20, pw, ph, rad); c.fill();
  c.fillStyle = mixC('#1C1029', '#7CC243', m); c.beginPath(); c.roundRect(-pw / 2, -ph / 2, pw, ph, rad); c.fill();
  if (m < 0.6) {
    c.save(); c.globalAlpha = 1 - m / 0.6;
    c.fillStyle = '#251838'; c.beginPath(); c.roundRect(-pw / 2 + 18, -ph / 2 + 18, pw - 36, ph - 36, rad - 12); c.fill(); c.clip();
    const shown = TE_B.filter((b) => t >= B(b)).length;
    for (let i = 0; i < shown; i++) {
      const tb = B(TE_B[i]), e = E.outBack(ramp(t, tb, tb + 0.25), 1.6), slot = shown - 1 - i;
      const yy = -ph / 2 + 110 + slot * 104 - (1 - e) * 120;
      c.save(); c.translate(0, yy); c.globalAlpha *= clamp(e * 2);
      c.fillStyle = 'rgba(255,255,255,0.96)'; c.beginPath(); c.roundRect(-pw / 2 + 36, -44, pw - 72, 88, 24); c.fill();
      c.fillStyle = LA[i % LA.length]; c.beginPath(); c.roundRect(-pw / 2 + 54, -26, 52, 52, 14); c.fill();
      c.fillStyle = '#1C1029'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.font = FONT.u(28, 800); c.fillText(TE.notif[i] || '', -pw / 2 + 124, 2, pw - 190);
      c.restore();
    }
    c.restore();
    // contador vermelho
    if (t > B(94.5)) {
      const n = Math.min(99, Math.round(lerp(1, 99, E.inCubic(ramp(t, B(94.5), B(97.2)))))), e = popS(t, B(94.5));
      c.save(); c.translate(pw / 2 - 10, -ph / 2 + 10); c.scale(e * (1 - m), e * (1 - m));
      c.fillStyle = '#FF3B5C'; c.beginPath(); c.arc(0, 0, 66, 0, TAU); c.fill(); stroke(c, '#FFFFFF', 8); c.stroke();
      c.fillStyle = '#FFFFFF'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = FONT.d(n > 9 ? 54 : 64); c.fillText(n >= 99 ? '+99' : String(n), 0, 4);
      c.restore();
    }
  } else {
    // listras do tapete enrolando
    c.save(); c.globalAlpha = (m - 0.6) / 0.4; stroke(c, 'rgba(255,255,255,0.35)', 6);
    for (let k = -3; k <= 3; k++) { c.beginPath(); c.moveTo(k * 110, -ph / 2 + 22); c.lineTo(k * 110, ph / 2 - 22); c.stroke(); }
    c.restore();
  }
  c.restore();
  // praticante em cima do tapete
  if (t > B(98.3)) {
    const e = popS(t, B(98.3), 0.4, 2.6);
    c.save(); c.translate(540, 860); c.scale(e, e); iconBg(c, 0, 0, 120, '#FFFFFF'); icon(c, 'yoga', 0, 0, 96, ROXO); c.restore();
    const e2 = popS(t, B(98.8), 0.35, 2.6);
    if (t > B(98.8)) { c.save(); c.translate(820, 720); c.scale(e2, e2); c.rotate(0.15); iconBg(c, 0, 0, 64, ROSA); icon(c, 'sino', 0, 0, 50, '#FFFFFF'); c.restore(); }
  }
  pill(c, TE.dias, 540, 1250, { t0: B(99), px: 62, bgc: '#FFFFFF', fg: ROXO_T2, icon: iconFn('relogio', LAV, ROXO) });
  pill(c, TE.punch, 540, 1390, { t0: B(100), px: 56, bgc: VERDE });
}
// =====================================================================
// 10 · MANDALA YOGA (B102–B118): artesanato. Mãos ocupadas, mente quieta.
// =====================================================================
const MD = {
  titulo: cv_('mandalaTitulo', 'MANDALA YOGA'), sub: cv_('mandalaPilula', 'artesanato criativo'),
  l1: cv_('mandala1', 'mãos ocupadas,'), l2: cv_('mandala2', 'mente quieta.'),
  dias: cv_('mandalaDias', 'SEXTA · 18h às 19h'),
  tags: cv_('mandalaTags', 'presença · criatividade · expressão'),
  punch: cv_('mandalaFrase', 'e você leva pra casa a mandala que fez'),
};
function olhoDeDeus(c, cx, cy, R, t, t0, t1) { // a mandala sendo tecida volta a volta; devolve a ponta do fio
  if (t < t0) return null;
  const rings = 11, grow = rings * ramp(t, t0, t1), rot = Math.PI / 4 + (t - t0) * 0.35;
  c.save(); c.translate(cx, cy); c.rotate(rot);
  stroke(c, '#C8975B', 16);
  const sk = R * 1.22 * E.outCubic(clamp((t - t0) / 0.3));
  c.beginPath(); c.moveTo(-sk, 0); c.lineTo(sk, 0); c.moveTo(0, -sk); c.lineTo(0, sk); c.stroke();
  const full = Math.floor(grow), part = grow - full;
  const ringsToDraw = Math.min(rings, full + (part > 0 ? 1 : 0));
  for (let k = ringsToDraw; k >= 1; k--) {
    const s = (R * k) / rings * (k === full + 1 ? E.outBack(part, 1.4) : 1);
    if (s <= 0) continue;
    c.fillStyle = LA[(k * 2) % LA.length];
    c.beginPath(); c.moveTo(0, -s); c.lineTo(s, 0); c.lineTo(0, s); c.lineTo(-s, 0); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.18)'; c.lineWidth = 3; c.stroke();
    // fios
    c.strokeStyle = 'rgba(255,255,255,0.22)'; c.lineWidth = 2;
    for (let q = 0.25; q < 1; q += 0.25) { const ss = s * (1 - q * 0.06); c.beginPath(); c.moveTo(0, -ss); c.lineTo(ss, 0); c.lineTo(0, ss); c.lineTo(-ss, 0); c.closePath(); c.stroke(); }
  }
  c.restore();
  const s = (R * Math.max(1, Math.min(rings, Math.ceil(grow)))) / rings, a = rot + (grow % 1) * TAU;
  return [cx + Math.cos(a) * s, cy + Math.sin(a) * s];
}
function novelo(c, x, y, r, t, col) {
  c.save(); c.translate(x, y); c.rotate(t * 3);
  c.fillStyle = col; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
  c.save(); c.clip(); stroke(c, 'rgba(255,255,255,0.35)', 5);
  for (let k = -4; k <= 4; k++) { c.beginPath(); c.ellipse(0, 0, r * 1.1, Math.abs(k) * r * 0.25 + 4, 0.6, 0, TAU); c.stroke(); }
  c.restore(); c.restore();
}
function sMandala(c, t) {
  paper(c, t, 102);
  chunky(c, MD.titulo, 540, 260, 128, { t0: B(102), stag: 0.03 });
  pill(c, MD.sub, 540, 380, { t0: B(102.8), px: 48, bgc: ROSA });
  const p = olhoDeDeus(c, 540, 860, 300, t, B(103), B(107.5));
  if (p && t < B(107.6)) { stroke(c, LA[(Math.ceil(11 * ramp(t, B(103), B(107.5))) * 2) % LA.length], 8); c.beginPath(); c.moveTo(p[0], p[1]); c.quadraticCurveTo(900, 1000, 880, 1250); c.stroke(); }
  if (t > B(103)) novelo(c, 880, 1250, 80 * popS(t, B(103)), t, LA[0]);
  chunky(c, MD.l1, 540, 1430, 104, { t0: B(104.5), stag: 0.03 });
  chunky(c, MD.l2, 540, 1560, 104, { t0: B(106), stag: 0.03, c1: '#7CC243', c2: '#3F7A16' });
}
function sMandala2(c, t) {
  paper(c, t, 102);
  chunky(c, MD.titulo, 540, 260, 128, { t0: B(102), stag: 0.03 });
  pill(c, MD.sub, 540, 380, { t0: B(102.8), px: 48, bgc: ROSA });
  photoBlob(c, t < B(115) ? 'mandalas' : 'novelos', 540, 780, 900, 640, t < B(115) ? B(108.5) : B(115), { seed: 108, from: t < B(115) ? 0.2 : 0.85 });
  if (t > B(109.5)) { const e = popS(t, B(109.5)); c.save(); c.translate(905, 470); c.scale(e, e); olhoDeDeus(c, 0, 0, 105, t, B(100), B(101)); c.restore(); }
  pill(c, MD.dias, 540, 1200, { t0: B(110), px: 62, bgc: ROSA, bg2: '#C42E62', icon: iconFn('relogio', '#FFFFFF', ROSA) });
  pill(c, MD.tags, 540, 1330, { t0: B(111.5), px: 44, bgc: '#FFFFFF', fg: INK, kind: 'u', w: 800 });
  pill(c, MD.punch, 540, 1460, { t0: B(113), px: 46, bgc: VERDE, maxW: 960 });
}
// =====================================================================
// 11 · ONDE (B118–B128): mapa do Coqueiro + o silêncio do estúdio
// =====================================================================
const LG = {
  a: cv_('lugar1', 'DENTRO DO'), b: cv_('lugar2', 'COQUEIRO'), bairro: cv_('lugarBairro', 'Coqueiro'), cidade: cv_('lugarCidade', 'Manhuaçu'),
  end: cv_('endereco', 'Rua da Conceição, 170'),
  l1: cv_('lugarFrase1', 'um dos bairros mais bem'), l2: cv_('lugarFrase2', 'localizados de Manhuaçu'),
  s1: cv_('silencio1', 'UM CANTINHO'), s2: cv_('silencio2', 'SILENCIOSO'), sp: cv_('silencioPilula', 'do jeito que a yoga pede'),
};
const MAP = { x: 540, y: 860, w: 920, h: 640 };
const PIN = [600, 840];
function mapa(c, t, t0) {
  if (t < t0) return;
  const { x, y, w, h } = MAP, e = E.outBack(ramp(t, t0, t0 + 0.4), 1.3);
  c.save(); c.translate(x, y); c.scale(lerp(0.7, 1, e), lerp(0.7, 1, e)); c.globalAlpha = clamp(e * 3);
  c.fillStyle = 'rgba(58,17,102,0.16)'; c.beginPath(); c.roundRect(-w / 2 + 10, -h / 2 + 14, w, h, 44); c.fill();
  c.fillStyle = '#F1EAFB'; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 44); c.fill();
  c.save(); c.clip();
  const r = mulberry32(118);
  for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) {
    const bx = -w / 2 + 20 + i * 135 + r() * 20, by = -h / 2 + 20 + j * 130 + r() * 20;
    c.fillStyle = r() > 0.75 ? '#DDEFC9' : '#E3D3F8'; c.beginPath(); c.roundRect(bx, by, 100 + r() * 20, 96 + r() * 16, 18); c.fill();
  }
  stroke(c, AZUL, 46); c.globalAlpha = 0.55; c.beginPath(); c.moveTo(-w / 2 - 20, h / 2 - 80); c.bezierCurveTo(-200, 120, 60, 260, w / 2 + 20, 140); c.stroke(); c.globalAlpha = 1;
  stroke(c, '#FFFFFF', 20);
  c.beginPath(); c.moveTo(-w / 2, -60); c.bezierCurveTo(-150, -110, 120, 0, w / 2, -90); c.stroke();
  c.beginPath(); c.moveTo(-120, -h / 2); c.bezierCurveTo(-60, -40, -160, 120, -40, h / 2); c.stroke();
  c.beginPath(); c.moveTo(260, -h / 2); c.bezierCurveTo(200, -80, 300, 100, 220, h / 2); c.stroke();
  // o bairro acende
  if (t > B(119.5)) {
    const k = popS(t, B(119.5), 0.4, 2);
    c.save(); c.translate(PIN[0] - x, PIN[1] - y + 30); c.scale(k, k);
    c.fillStyle = 'rgba(172,98,234,0.85)'; blobPath(c, 0, 0, 360, 250, 9, t); c.fill();
    stroke(c, '#FFFFFF', 8); blobPath(c, 0, 0, 360, 250, 9, t); c.stroke();
    c.fillStyle = '#FFFFFF'; c.textAlign = 'center'; c.font = FONT.d(52); c.fillText(LG.bairro, 0, 100);
    c.restore();
  }
  c.fillStyle = 'rgba(58,17,102,0.55)'; c.textAlign = 'left'; c.font = FONT.u(36, 900); c.fillText(LG.cidade.toUpperCase(), -w / 2 + 34, -h / 2 + 60);
  c.restore();
  c.restore();
}
function pino(c, x, y, t, t0) {
  if (t < t0) return;
  const e = E.outBack(ramp(t, t0, t0 + 0.4), 1.8), [sx, sy] = shake(t, t0 + 0.3, 8, 4);
  c.save(); c.translate(x + sx, lerp(y - 700, y, e) + sy);
  c.fillStyle = 'rgba(58,17,102,0.25)'; c.beginPath(); c.ellipse(0, 6, 40, 12, 0, 0, TAU); c.fill();
  c.fillStyle = ROXO; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-110, -120, -92, -240, 0, -240); c.bezierCurveTo(92, -240, 110, -120, 0, 0); c.fill();
  c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(0, -158, 62, 0, TAU); c.fill();
  lotus(c, 0, -158, 96, t0, true);
  c.restore();
}
function sLugar(c, t) {
  paper(c, t, 118);
  chunky(c, LG.a, 540, 250, 100, { t0: B(118), stag: 0.03 });
  chunky(c, LG.b, 540, 390, 150, { t0: B(118.3), stag: 0.035 });
  mapa(c, t, B(118.6));
  pino(c, PIN[0], PIN[1], t, B(120));
  pill(c, LG.end, 540, 1300, { t0: B(121), px: 56, bgc: ROXO, icon: iconFn('pin', '#FFFFFF', ROXO) });
  rise(c, LG.l1, 540, 1440, 54, INK, B(121.5), { kind: 'd', w: 600 });
  rise(c, LG.l2, 540, 1515, 54, INK, B(121.75), { kind: 'd', w: 600 });
}
const TOUR_N = 126;
function sSilencio(c, t) {
  paper(c, t, 123, LAV_BG);
  chunky(c, LG.s1, 540, 250, 100, { t0: B(123), stag: 0.03 });
  chunky(c, LG.s2, 540, 380, 136, { t0: B(123.4), stag: 0.035 });
  // o tour do estúdio, dentro da mancha
  const fi = clamp(Math.floor((t - B(122.6)) * 30), 0, TOUR_N - 1);
  const cx = 540, cy = 960, w = 860, h = 1060;
  const u = ramp(t, B(122.7), B(122.7) + 0.45), e = E.outBack(u, 1.4);
  c.save(); c.translate(cx, cy); c.scale(lerp(0.3, 1, e), lerp(0.3, 1, e));
  c.save(); c.rotate(-0.05); c.fillStyle = ROXO_L; blobPath(c, 18, 22, w * 1.05, h * 1.04, 130, t); c.fill(); c.restore();
  blobPath(c, 0, 0, w, h, 123, t); c.save(); c.clip(); cover(c, `tour${fi}`, 0, 0, w, h, 1.02, [0.5, 0.5]);
  // ondas da tigela
  [B(123), B(125.5)].forEach((tb) => { if (t < tb) return; const d = t - tb; for (let k = 0; k < 3; k++) { const rr = (d - k * 0.25) * 420; if (rr <= 0) continue; c.strokeStyle = `rgba(255,255,255,${0.5 * Math.exp(-(d - k * 0.25) * 1.2)})`; c.lineWidth = 6; c.beginPath(); c.arc(0, 60, rr, 0, TAU); c.stroke(); } });
  c.restore();
  stroke(c, '#FFFFFF', 12); blobPath(c, 0, 0, w, h, 123, t); c.stroke();
  c.restore();
  pill(c, LG.sp, 540, 1580, { t0: B(124.5), px: 52, bgc: VERDE });
}
// =====================================================================
// 12 · VALORES (B128–B140)
// =====================================================================
const VL = {
  a: cv_('valores1', 'INVESTIMENTO'),
  tags: [
    { t: cv_('preco1Nome', 'YOGA 1x/SEMANA'), v: cv_('preco1', '105'), s: cv_('preco1Sub', 'por mês'), bg: ROXO, fg: '#FFFFFF', sub: LAV },
    { t: cv_('preco2Nome', 'YOGA 2x/SEMANA'), v: cv_('preco2', '145'), s: cv_('preco2Sub', 'por mês'), bg: '#8E45D6', fg: '#FFFFFF', sub: LAV },
    { t: cv_('preco3Nome', 'MANDALA YOGA'), v: cv_('preco3', '135'), s: cv_('preco3Sub', 'por mês · 1x/semana'), bg: ROSA, fg: '#FFFFFF', sub: '#FFE3EC' },
  ],
  todas: cv_('valoresTodas', 'mesmo valor pra kids, adolescentes e adultos'),
};
const TAG_B = [129, 131.5, 134];
function tagCard(c, tag, x, y, t0, j) {
  if (T < t0) return;
  const d = T - t0, drop = E.outBack(ramp(T, t0, t0 + 0.35), 1.2);
  const ang = 0.28 * Math.exp(-d * 2.6) * Math.sin(d * 9 + 0.6) * (j % 2 ? -1 : 1);
  const w = 470, h = 410;
  c.save(); c.translate(x, lerp(y - 700, y, drop)); c.rotate(ang);
  c.fillStyle = '#C8975B'; c.beginPath(); c.roundRect(-14, -26, 28, 64, 6); c.fill();
  c.fillStyle = 'rgba(58,17,102,0.18)'; c.beginPath(); c.roundRect(-w / 2 + 10, 34, w, h, 34); c.fill();
  c.fillStyle = tag.bg; c.beginPath(); c.roundRect(-w / 2, 22, w, h, 34); c.fill();
  c.fillStyle = OFF; c.beginPath(); c.arc(0, 56, 12, 0, TAU); c.fill();
  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  c.fillStyle = tag.sub; c.font = FONT.u(40, 900); c.fillText(tag.t, 0, 134, w - 40);
  const v = +tag.v || 0, cnt = Math.round(v * E.outCubic(ramp(T, t0 + 0.15, t0 + 0.45)));
  c.fillStyle = tag.fg; c.font = FONT.d(58, 600); const rw = c.measureText('R$ ').width; c.font = FONT.d(176);
  const nw = c.measureText(String(cnt)).width, x0 = -(rw + nw) / 2;
  c.textAlign = 'left'; c.font = FONT.d(58, 600); c.fillText('R$', x0, 286); c.font = FONT.d(176); c.fillText(String(cnt), x0 + rw, 308);
  c.textAlign = 'center'; c.fillStyle = tag.sub; c.font = FONT.u(40, 800); c.fillText(tag.s, 0, 385, w - 40);
  c.restore();
  if (T > t0 + 0.45) dashes(c, x + w / 2 - 10, y + 60, 0.7, -0.6, ramp(T, t0 + 0.45, t0 + 0.8), SOL);
}
function varal(c, y, t, t0) {
  const u = E.outCubic(ramp(t, t0, t0 + 0.5)); if (u <= 0) return;
  stroke(c, ROSA, 9);
  c.beginPath(); for (let k = 0; k <= 40; k++) { const v = k / 40; if (v > u) break; const x = lerp(-20, W + 20, v); const yy = y + 50 * Math.sin(v * Math.PI) + 3 * Math.sin(v * 40); k ? c.lineTo(x, yy) : c.moveTo(x, yy); } c.stroke();
}
function sValores(c, t) {
  paper(c, t, 128, LAV_BG);
  chunky(c, VL.a, 540, 300, 124, { t0: B(128), stag: 0.025 });
  varal(c, 470, t, B(128.2)); varal(c, 1000, t, B(128.6));
  const pos = [[280, 510], [800, 510], [540, 1040]];
  VL.tags.forEach((tag, j) => tagCard(c, tag, pos[j][0], pos[j][1] + 50 * Math.sin(((pos[j][0] + 20) / (W + 40)) * Math.PI), B(TAG_B[j]), j));
  const dif = (+VL.tags[1].v || 0) - (+VL.tags[0].v || 0);
  if (dif > 0) selo(c, 890, 1330, B(135.5), [cv_('valoresSelo1', '2ª aula'), cv_('valoresSelo2', 'na semana:'), `+ R$ ${dif}`], 0.1, { px: 46 });
  pill(c, VL.todas, 540, 1600, { t0: B(137.5), px: 42, bgc: '#FFFFFF', fg: INK, kind: 'u', w: 800, maxW: 980 });
}
// =====================================================================
// 13 · CHAMADA (B140–B150)
// =====================================================================
const CT = {
  a: cv_('chamada1', 'LEVANTA A CABEÇA'), b: cv_('chamada2', 'E VEM RESPIRAR'),
  zap: cv_('whatsapp', '(33) 99977-4309'), insta: cv_('instagram', '@NaturezaemCura'), end: cv_('enderecoCompleto', 'Rua da Conceição, 170 · Coqueiro'),
};
function sChamada(c, t) {
  c.fillStyle = ROXO; c.fillRect(0, 0, W, H);
  c.save(); c.globalAlpha = 0.35; paperSpots(c, t); c.restore();
  const [sx, sy] = shake(t, B(140), 16, 5);
  c.save(); c.translate(sx, sy);
  chunky(c, CT.a, 540, 280, 110, { t0: B(140), stag: 0.02, white: true, shadow: '#3B0C74' });
  chunky(c, CT.b, 540, 420, 120, { t0: B(140.4), stag: 0.025, white: true, shadow: '#3B0C74' });
  c.restore();
  ramo(c, 70, 1250, 380, -0.12, t, B(141.5), { seed: 1 });
  ramo(c, 1010, 1250, 380, -0.12, t, B(141.75), { flip: -1, seed: 2 });
  ramo(c, 150, 700, 230, -0.9, t, B(142.5), { seed: 3, n: 4 });
  ramo(c, 930, 700, 230, -0.9, t, B(142.75), { flip: -1, seed: 4, n: 4 });
  photoBlob(c, 'tata', 540, 880, 760, 680, B(141), { seed: 141, rot: 0.02 });
  pill(c, CT.zap, 540, 1360, { t0: B(142), px: 74, bgc: '#4FC244', bg2: '#2EA043', icon: iconFn('zap', '#FFFFFF', '#2EA043') });
  pill(c, CT.insta, 540, 1490, { t0: B(143), px: 54, bgc: '#FFFFFF', fg: ROXO_T2, icon: iconFn('camera', LAV, ROXO) });
  pill(c, CT.end, 540, 1600, { t0: B(144), px: 42, bgc: LAV, fg: ROXO_T2, kind: 'u', w: 800, icon: iconFn('pin', '#FFFFFF', ROXO) });
}
// =====================================================================
// 14 · FECHO (B150–fim)
// =====================================================================
const FE = { a: cv_('fecho1', 'Te espero no tapete!'), manuscrito: cv_('manuscrito', 'Desperte sua natureza em cura'), pilula: cv_('fechoPilula', 'Yoga · Yoga Kids · Yoga Teen · Mandala Yoga') };
function sFecho(c, t) {
  paper(c, t, 70, LAV_BG);
  const br = 1 + 0.015 * Math.sin((t - B(152)) * 2) * clamp(t - B(152));
  cantos(c, t, B(150));
  lotus(c, 540, 600, 600 * br, B(150));
  if (t > B(151)) {
    const u = E.outCubic(ramp(t, B(151), B(151.5)));
    c.save(); c.globalAlpha = u; c.textAlign = 'center'; c.fillStyle = ROXO_L; c.font = FONT.m(118);
    c.fillText('Natureza', 540, 960 + (1 - u) * 40); c.fillText('em Cura', 540, 1075 + (1 - u) * 40);
    c.fillStyle = AZUL; c.font = FONT.m(40); c.fillText('Centro de Cuidado e Cultura', 540, 1140);
    c.restore();
  }
  chunky(c, FE.a, 540, 1310, 112, { t0: B(152), stag: 0.03 });
  if (t > B(153)) {
    const px = 70; c.save(); c.font = FONT.s(px);
    const w = c.measureText(FE.manuscrito).width, s = Math.min(1, 940 / w), x0 = 540 - (w * s) / 2;
    const p = E.inOutSine(ramp(t, B(153), B(155)));
    c.beginPath(); c.rect(x0 - 20, 1360, (w * s + 60) * p, 160); c.clip();
    c.translate(x0, 1450); c.scale(s, s); c.fillStyle = ROXO; c.fillText(FE.manuscrito, 0, 0);
    c.restore();
    stroke(c, VERDE, 7); c.beginPath(); c.moveTo(540 - 200 * E.outCubic(ramp(t, B(154.5), B(155.5))), 1490); c.quadraticCurveTo(540, 1510, 540 + 200 * E.outCubic(ramp(t, B(154.5), B(155.5))), 1490); c.stroke();
  }
  pill(c, FE.pilula, 540, 1600, { t0: B(154), px: 40, bgc: '#B57BEE', bg2: '#8E45D6', maxW: 980 });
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
  const r = 2300 * E.inOutCubic(ramp(t, t0, t1));
  if (r <= 0) return;
  c.save();
  if (petal) { c.beginPath(); c.moveTo(cx, cy - r); c.quadraticCurveTo(cx + r * 0.95, cy, cx, cy + r); c.quadraticCurveTo(cx - r * 0.95, cy, cx, cy - r); c.closePath(); }
  else { c.beginPath(); c.arc(cx, cy, r, 0, TAU); }
  c.clip(); inFn(c, t); c.restore();
}
const TR = 0.32;
const H0 = headPos(0, PV1);
const SCENES = [
  [0, sPeso],
  [12, sDia, 'left'],
  [22, sAnsia, 'cut'],
  [31, sCriancas, 'up'],
  [43, sLevanta, 'left'],
  [47.5, sRespira, 'iris', H0[0], H0[1]],
  [62, sThais, 'petal', 540, 860],
  [74, (c, t) => sAula(c, t, AD), 'left'],
  [84, (c, t) => sAula(c, t, KI), 'left'],
  [94, sTeens, 'cut'],
  [102, sMandala, 'iris', 540, 900],
  [108.5, sMandala2, 'cut'],
  [118, sLugar, 'up'],
  [123, sSilencio, 'iris', PIN[0], PIN[1] - 160],
  [128, sValores, 'left'],
  [140, sChamada, 'cut'],
  [150, sFecho, 'petal', 540, 560],
];
function frame(t) {
  T = t;
  const c = ctx;
  c.save(); c.letterSpacing = '0px'; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  let k = 0; while (k + 1 < SCENES.length && t >= B(SCENES[k + 1][0]) - (SCENES[k + 1][2] === 'cut' ? 0 : TR)) k++;
  const [b0, fn, tr, cx, cy] = SCENES[k], start = B(b0);
  const prev = k > 0 ? SCENES[k - 1][1] : null;
  const irisLike = tr === 'iris' || tr === 'petal';
  if (k > 0 && irisLike && t < start + 0.1) iris(c, t, start - TR, start + 0.1, cx, cy, prev, fn, tr === 'petal');
  else if (k > 0 && t < start && tr !== 'cut') push(c, t, start - TR, start, tr, prev, fn);
  else fn(c, t);
  c.restore();
}

window.seek = (t) => frame(clamp(t, 0, DUR - 1e-6));
const FOTOS = {
  tata: 'thais_apresentando.jpg', arvore: 'kids_posturas_arvore.jpg', prece: 'thais_prece.jpg', ceu: 'kids_ceu_estrelado.jpg', amigos: 'thais_kids_em_pe.jpg',
  adultos: 'yoga/adultos.jpg', mandalas: 'yoga/mandalas.jpg', novelos: 'yoga/novelos.jpg',
};
for (let i = 0; i < TOUR_N; i++) FOTOS[`tour${i}`] = `yoga/tour/f${String(i + 1).padStart(3, '0')}.jpg`;
window.ready = Promise.all([
  ...['700 100px Fredoka', '600 100px Fredoka', '700 40px Nunito', '800 40px Nunito', '900 40px Nunito', '400 60px Courgette', '700 60px DejaVuB'].map((f) => document.fonts.load(f, 'ÁÇÃÕÉÍÊÔ áçãõéêíô ª º°')),
  ...Object.entries(FOTOS).map(([k, f]) => loadImg(k, `fotos/${f}`)),
]).then(() => frame(0));

if (location.search.includes('play')) {
  document.body.classList.add('play');
  const au = new Audio('out/score.wav');
  cv.addEventListener('click', () => { au.currentTime = 0; au.play(); });
  const loop = () => { frame(clamp(au.currentTime, 0, DUR - 1e-6)); requestAnimationFrame(loop); };
  window.ready.then(loop);
}
})();
