// Aulas de Yoga · Natureza em Cura · v3 "Você conhece alguém assim?". Reel 1080×1920, 120 BPM, narração da Thaís.
// Cada quadro é função pura do tempo: window.seek(t) pinta o quadro t.
// Sem transições CSS, timers ou estado entre quadros. Ruído só com semente (mulberry32).
(() => {
'use strict';
const TEMPO = window.TEMPO || { dur: 92.85, ancoras: [[0.6, 0], [182, 90.7]] };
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
const LA = ['#AC62EA', '#8388F1', '#9DCD5A', '#6A23B5', '#F6BE1A', '#4E1286']; // lãs nas cores da marca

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
  const ga = c.globalAlpha;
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
      c.globalAlpha = ga * clamp(u * 4);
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
  adultos: [0.46, 0.62], mandalas: [0.45, 0.62], novelos: [0.5, 0.6], tour: [0.5, 0.5],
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
  } else if (kind === 'halter') {
    c.beginPath(); c.moveTo(-16, 0); c.lineTo(16, 0); c.stroke();
    c.beginPath(); c.roundRect(-24, -14, 8, 28, 3); c.roundRect(16, -14, 8, 28, 3); c.roundRect(-31, -9, 6, 18, 3); c.roundRect(25, -9, 6, 18, 3); c.stroke();
  } else if (kind === 'corre') {
    c.beginPath(); c.arc(6, -19, 5.5, 0, TAU); c.stroke();
    c.beginPath(); c.moveTo(3, -11); c.lineTo(-3, 5); c.moveTo(-14, -4); c.lineTo(1, -8); c.lineTo(14, -1); c.moveTo(-3, 5); c.lineTo(-15, 13); c.moveTo(-3, 5); c.lineTo(9, 11); c.lineTo(7, 23); c.stroke();
  } else if (kind === 'doc') {
    c.beginPath(); c.roundRect(-17, -23, 34, 46, 6); c.stroke();
    c.beginPath(); c.moveTo(-9, -11); c.lineTo(9, -11); c.moveTo(-9, -1); c.lineTo(9, -1); c.moveTo(-9, 9); c.lineTo(3, 9); c.stroke();
  } else if (kind === 'pin') {
    c.beginPath(); c.moveTo(0, 22); c.bezierCurveTo(-26, -6, -18, -24, 0, -24); c.bezierCurveTo(18, -24, 26, -6, 0, 22); c.stroke();
    c.beginPath(); c.arc(0, -8, 6, 0, TAU); c.stroke();
  }
  c.restore();
}
const iconFn = (kind, bgc = '#FFFFFF', col = ROXO) => (c, x, y, r) => { iconBg(c, x, y, r * 1.12, bgc); icon(c, kind, x, y, r, col); };
// ---------- ilustrações coloridas (quiz, pódio, arte, WhatsApp): desenhadas numa caixa de ±60 ----------
function ilus(c, kind, x, y, r, t = T) {
  c.save(); c.translate(x, y); const s = r / 60; c.scale(s, s); c.lineJoin = 'round'; c.lineCap = 'round';
  const out = (lw = 5) => { c.strokeStyle = INK; c.lineWidth = lw; c.stroke(); };
  if (kind === 'halter') { // halter com anilhas, inclinado
    c.rotate(-0.42 + 0.06 * Math.sin(t * 3));
    c.fillStyle = '#C9C2D8'; c.beginPath(); c.roundRect(-40, -8, 80, 16, 8); c.fill(); out();
    stroke(c, '#9C93B2', 3); for (let i = -12; i <= 12; i += 6) { c.beginPath(); c.moveTo(i, -6); c.lineTo(i - 3, 6); c.stroke(); }
    [-1, 1].forEach((d) => {
      c.fillStyle = ROXO; c.beginPath(); c.roundRect(d * 40 - (d > 0 ? 0 : 18), -38, 18, 76, 7); c.fill(); out();
      c.fillStyle = ROXO_L; c.beginPath(); c.roundRect(d * 58 - (d > 0 ? 0 : 14), -28, 14, 56, 6); c.fill(); out();
      c.fillStyle = '#C9C2D8'; c.beginPath(); c.roundRect(d * 72 - (d > 0 ? 0 : 8), -9, 8, 18, 4); c.fill(); out(4);
      c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); c.roundRect(d * 40 - (d > 0 ? -4 : 14), -32, 5, 30, 3); c.fill();
    });
    c.rotate(0.42);
    c.fillStyle = SOL; [[-46, -52, 8], [52, 44, 6]].forEach(([a, b, rr]) => { c.beginPath(); for (let i = 0; i < 8; i++) { const ang = (i * Math.PI) / 4, q = i % 2 ? rr * 0.4 : rr; c.lineTo(a + Math.cos(ang) * q, b + Math.sin(ang) * q); } c.closePath(); c.fill(); });
  } else if (kind === 'tenis') { // tênis de corrida com riscos de velocidade
    const b = -6 * Math.abs(Math.sin(t * 6));
    stroke(c, '#A3A8FA', 6); [[-28, 0], [-12, 18], [-24, 36]].forEach(([yy, dx]) => { c.beginPath(); c.moveTo(-86 + dx, yy + b * 0.3); c.lineTo(-64 + dx, yy + b * 0.3); c.stroke(); });
    c.translate(8, b);
    c.fillStyle = AZUL; c.beginPath(); c.moveTo(-54, 16); c.lineTo(-54, -16); c.quadraticCurveTo(-54, -30, -40, -30); c.lineTo(-18, -26);
    c.quadraticCurveTo(-8, -26, -4, -38); c.lineTo(10, -40); c.quadraticCurveTo(14, -26, 22, -18); c.quadraticCurveTo(50, -8, 62, 4); c.quadraticCurveTo(66, 14, 58, 16); c.closePath(); c.fill(); out();
    c.fillStyle = '#FFFFFF'; c.beginPath(); c.moveTo(-40, 4); c.lineTo(-20, -10); c.lineTo(-14, 0); c.lineTo(10, -14); c.lineTo(4, 0); c.lineTo(-18, 12); c.lineTo(-22, 4); c.closePath(); c.fill(); // raio na lateral
    stroke(c, '#FFFFFF', 4); for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-2 + i * 9, -30 + i * 6); c.lineTo(10 + i * 9, -24 + i * 6); c.stroke(); }
    c.fillStyle = '#FFFFFF'; c.beginPath(); c.roundRect(-60, 12, 128, 16, 8); c.fill(); out();
    c.fillStyle = VERDE; c.beginPath(); c.roundRect(-52, 18, 112, 5, 3); c.fill();
    c.fillStyle = ROXO_T2; c.beginPath(); c.roundRect(-58, -22, 10, 22, 4); c.fill();
  } else if (kind === 'yoga') { // figura meditando na lótus da marca
    const br = 1 + 0.03 * Math.sin(t * 2.4);
    c.save(); c.scale(br, br);
    [[-1.25, 46, VERDE], [1.25, 46, VERDE], [-0.62, 40, AZUL], [0.62, 40, AZUL], [0, 44, ROXO_L]].forEach(([a, len, col]) => {
      c.save(); c.translate(0, 8); c.rotate(a); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(22, -len * 0.6, 0, -len - 14); c.quadraticCurveTo(-22, -len * 0.6, 0, 0); c.fillStyle = col; c.fill(); out(4); c.restore();
    });
    c.restore();
    c.fillStyle = '#FFFFFF'; stroke(c, INK, 4);
    c.beginPath(); c.arc(0, -26, 11, 0, TAU); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(-12, -12); c.quadraticCurveTo(0, -16, 12, -12); c.lineTo(16, 12); c.lineTo(-16, 12); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(-12, -8); c.quadraticCurveTo(-30, 4, -30, 16); c.moveTo(12, -8); c.quadraticCurveTo(30, 4, 30, 16); c.lineWidth = 9; c.strokeStyle = INK; c.stroke(); c.lineWidth = 5; c.strokeStyle = '#FFFFFF'; c.stroke();
    c.beginPath(); c.ellipse(0, 22, 40, 12, 0, 0, TAU); c.fillStyle = '#FFFFFF'; c.fill(); out(4);
  } else if (kind === 'calma') { // folha boiando em ondas que se acalmam
    const a = 6 * Math.sin(t * 2.2);
    stroke(c, AZUL, 8); [18, 40].forEach((yy, i) => { c.beginPath(); for (let k = 0; k <= 24; k++) { const xx = -54 + k * 4.5; const yv = yy + Math.sin(k * 0.55 + t * 2.5 + i) * (5 - i * 2); k ? c.lineTo(xx, yv) : c.moveTo(xx, yv); } c.stroke(); });
    c.save(); c.translate(0, -6 + a * 0.5); c.rotate(-0.5 + a * 0.02);
    c.fillStyle = VERDE; c.beginPath(); c.moveTo(-36, 6); c.quadraticCurveTo(-6, -40, 40, -20); c.quadraticCurveTo(14, 26, -36, 6); c.fill(); out();
    c.beginPath(); c.moveTo(-30, 4); c.quadraticCurveTo(6, -10, 34, -18); c.strokeStyle = VERDE_D; c.lineWidth = 4; c.stroke();
    c.restore();
  } else if (kind === 'ideia') { // lâmpada acesa com pincel
    const p = 0.5 + 0.5 * Math.sin(t * 5);
    stroke(c, SOL, 6); for (let i = 0; i < 7; i++) { const ang = -Math.PI + 0.25 + i * 0.44; const r0 = 42, r1 = 52 + 6 * p; c.beginPath(); c.moveTo(Math.cos(ang) * r0, -12 + Math.sin(ang) * r0); c.lineTo(Math.cos(ang) * r1, -12 + Math.sin(ang) * r1); c.stroke(); }
    c.fillStyle = '#FFE9A6'; c.beginPath(); c.arc(0, -12, 32, Math.PI * 0.8, Math.PI * 2.2); c.lineTo(14, 22); c.lineTo(-14, 22); c.closePath(); c.fill(); out();
    stroke(c, ROXO_L, 4); c.beginPath(); c.moveTo(-10, 18); c.lineTo(-8, -6); c.quadraticCurveTo(0, -18, 8, -6); c.lineTo(10, 18); c.stroke();
    c.fillStyle = '#C9C2D8'; c.beginPath(); c.roundRect(-15, 22, 30, 18, 5); c.fill(); out(4);
    c.save(); c.translate(34, 30); c.rotate(0.7); c.fillStyle = ROXO; c.beginPath(); c.roundRect(-5, -2, 10, 34, 4); c.fill(); out(3.5);
    c.fillStyle = '#C9C2D8'; c.beginPath(); c.rect(-6, -10, 12, 10); c.fill(); out(3.5);
    c.fillStyle = AZUL; c.beginPath(); c.moveTo(-6, -10); c.quadraticCurveTo(0, -30, 6, -10); c.closePath(); c.fill(); out(3.5); c.restore();
  } else if (kind === 'leve') { // ampulheta com uma pena saindo
    c.save(); c.rotate(0.12 * Math.sin(t * 1.5) - 0.1);
    c.fillStyle = '#C8975B'; c.beginPath(); c.roundRect(-34, -48, 68, 10, 5); c.roundRect(-34, 38, 68, 10, 5); c.fill(); out(4);
    c.fillStyle = '#EEF0FF'; c.beginPath(); c.moveTo(-26, -38); c.lineTo(26, -38); c.quadraticCurveTo(24, -10, 5, 0); c.quadraticCurveTo(24, 10, 26, 38); c.lineTo(-26, 38); c.quadraticCurveTo(-24, 10, -5, 0); c.quadraticCurveTo(-24, -10, -26, -38); c.fill(); out(4);
    const f = (t * 0.25) % 1;
    c.fillStyle = AZUL; c.beginPath(); c.moveTo(-20 + f * 12, -30 + f * 24); c.lineTo(20 - f * 12, -30 + f * 24); c.lineTo(0, -4); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(-22, 36); c.quadraticCurveTo(0, 36 - 28 * (0.4 + f * 0.6), 22, 36); c.closePath(); c.fill();
    c.restore();
    const fy = -30 - 8 * Math.sin(t * 2), fx = 40 + 6 * Math.cos(t * 1.7);
    c.save(); c.translate(fx, fy); c.rotate(0.6 + 0.2 * Math.sin(t * 2));
    c.fillStyle = '#FFFFFF'; c.beginPath(); c.moveTo(0, 30); c.quadraticCurveTo(-18, 0, 0, -32); c.quadraticCurveTo(18, 0, 0, 30); c.fill(); out(4);
    c.beginPath(); c.moveTo(0, 36); c.lineTo(0, -26); c.strokeStyle = ROXO_L; c.lineWidth = 3; c.stroke(); c.restore();
  } else if (kind === 'zap') { // balão de conversa com telefone
    c.fillStyle = '#25D366'; c.beginPath(); c.arc(0, -2, 52, 0, TAU); c.fill();
    c.beginPath(); c.moveTo(-34, 34); c.lineTo(-54, 56); c.lineTo(-14, 46); c.closePath(); c.fill();
    stroke(c, '#FFFFFF', 7); c.beginPath(); c.arc(0, -2, 40, 2.2, 2.2 + TAU - 0.5); c.stroke();
    c.beginPath(); c.moveTo(-30, 30); c.lineTo(-38, 42); c.lineTo(-24, 38); c.stroke();
    c.save(); c.translate(0, -2); c.rotate(-0.15); c.fillStyle = '#FFFFFF';
    c.beginPath(); c.moveTo(-18, -20); c.quadraticCurveTo(-26, -10, -18, 4); c.quadraticCurveTo(-6, 22, 12, 24); c.quadraticCurveTo(22, 24, 24, 16); c.lineTo(12, 6); c.lineTo(4, 12); c.quadraticCurveTo(-6, 6, -10, -4); c.lineTo(-4, -12); c.lineTo(-12, -24); c.closePath(); c.fill();
    c.restore();
  }
  c.restore();
}
const ilusFn = (kind, bgc = '#FFFFFF') => (c, x, y, r) => { iconBg(c, x, y, r * 1.12, bgc); ilus(c, kind, x, y, r * 0.95); };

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
// v3 · "Você conhece alguém assim?" · tudo no tempo da fala da Thaís.
// S(s): s = segundos no áudio ORIGINAL da narração (voz/palavras.json) → tempo do filme.
// =====================================================================
const S = (s) => B(s * 2);

// ---------- o fio embolado (a ansiedade) ----------
const FIO = {}; // pontos fixos por semente (memo de função pura)
function fioPts(seed, r) {
  const key = seed + '|' + r;
  if (FIO[key]) return FIO[key];
  const rnd = mulberry32(seed * 173 + 5), pts = [];
  let a = rnd() * TAU;
  for (let i = 0; i < 44; i++) { a += 1.1 + rnd() * 1.7; const rr = r * (0.3 + 0.7 * Math.sqrt(rnd())); pts.push([Math.cos(a) * rr, Math.sin(a) * rr * 0.78]); }
  return (FIO[key] = pts);
}
// desenha o novelo embolado até a fração prog; solta (0→1) desenrola do começo. Devolve a ponta solta.
function emaranhado(c, x, y, r, prog, t, seed, o = {}) {
  const { col = ROXO, lw = 7, solta = 0 } = o;
  const pts = fioPts(seed, r), n = pts.length;
  const P = (i) => [x + pts[i][0] + 4 * Math.sin(t * 4 + i * 1.7), y + pts[i][1] + 4 * Math.cos(t * 3.3 + i)];
  if (prog <= 0) return P(0);
  const i0 = Math.floor(clamp(solta) * (n - 1)), i1 = Math.floor(clamp(prog) * (n - 1));
  if (i1 > i0) {
    c.save(); stroke(c, col, lw); c.beginPath();
    const p = P(i0); c.moveTo(p[0], p[1]);
    for (let i = i0 + 1; i <= i1; i++) { const a = P(i - 1), b = P(i); c.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
    c.stroke(); c.restore();
  }
  return P(Math.min(i0, n - 1));
}
function fioLinha(c, a, b, col = ROXO, lw = 7, sag = 60, prog = 1) {
  if (prog <= 0) return;
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 + sag;
  c.save(); stroke(c, col, lw); c.beginPath(); c.moveTo(a[0], a[1]);
  const n = 30;
  for (let k = 1; k <= n * prog; k++) { const u = k / n; c.lineTo((1 - u) * (1 - u) * a[0] + 2 * u * (1 - u) * mx + u * u * b[0], (1 - u) * (1 - u) * a[1] + 2 * u * (1 - u) * my + u * u * b[1]); }
  c.stroke(); c.restore();
}

// ---------- personagens: 0 adulto, 1 criança, 2 adolescente ----------
// traço chapado com contorno roxo-escuro; tenso (calma < 0,5) ou calmo; braços em poses que se misturam
const PELE = ['#F3C9A5', '#B9774C', '#E9B48C'], PELE_S = ['#DDA882', '#985C35', '#D09468'];
const CABELO = ['#5A3A24', '#2A1810', '#231833'], CABELO_L = ['#7A5034', '#4A2C1C', '#3D2C55'];
const ROUPA = ['#AC62EA', '#7CC243', '#6F7CF0'], ROUPA_S = ['#8E45D6', '#5E9C2E', '#535FD6'];
const POSE_T = ['unha', 'agita', 'fone'], POSE_C = ['prece', 'viva', 'aceno'];
function poseBracos(nome, t) { // [cotovelo, mão] de cada braço, no corpo do adulto (ombros em ±104, 118)
  const w = Math.sin(t * 11), z = Math.sin(t * 5);
  switch (nome) {
    case 'unha': return { L: [[-132, 205], [-120, 286]], R: [[150, 196], [30 + 3 * Math.sin(t * 23), 58]] };
    case 'agita': return { L: [[-165, 40 + 22 * w], [-190, -66 + 46 * w]], R: [[165, 40 - 22 * w], [190, -66 - 46 * w]] };
    case 'fone': return { L: [[-124, 236], [-40, 200]], R: [[124, 236], [40, 200]] };
    case 'cabeca': return { L: [[-196, 70], [-104, -36]], R: [[196, 70], [104, -36]] };
    case 'prece': return { L: [[-120, 236], [-14, 158]], R: [[120, 236], [14, 158]] };
    case 'viva': return { L: [[-160, 24], [-182, -84 + 8 * z]], R: [[160, 24], [182, -84 - 8 * z]] };
    case 'aceno': return { L: [[-132, 205], [-120, 286]], R: [[176, 70], [204, -34 + 10 * z]] };
    default: return { L: [[-132, 205], [-120, 286]], R: [[132, 205], [120, 286]] };
  }
}
const mixP = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
function pessoa(c, x, y, s, k, t, o = {}) {
  const { calma = 0, fone = 0, poseT = POSE_T[k], poseC = POSE_C[k], folhas = 0, menina = false, cabelo = null } = o;
  const tenso = calma < 0.5, u = E.inOutCubic(clamp(calma));
  const kid = k === 1, bw = kid ? 204 : 240, bh = kid ? 196 : 232, sw = bw / 2 - 16, sx = sw / 104, sy = kid ? 0.86 : 1;
  const pele = PELE[k], cab = cabelo || CABELO[k], roupa = ROUPA[k], roupaS = ROUPA_S[k];
  const RX = kid ? 86 : 84, RY = kid ? 86 : 92, hy = -20;
  c.save(); c.translate(x, y); c.scale(s, s);
  c.lineJoin = 'round'; c.lineCap = 'round';
  const out = (lw = 7) => { c.strokeStyle = INK; c.lineWidth = lw; c.stroke(); };
  // sombra no chão
  c.fillStyle = 'rgba(58,17,102,0.12)'; c.beginPath(); c.ellipse(0, 72 + bh + 10, bw * 0.55, 16, 0, 0, TAU); c.fill();
  // cabelo de trás
  c.fillStyle = cab;
  if (k === 0) {
    c.beginPath(); c.arc(0, hy - 112, 40, 0, TAU); c.fill(); out(6);
    c.beginPath(); c.ellipse(0, hy - 14, RX + 16, RY + 6, 0, 0, TAU); c.fill(); out(6);
  } else if (k === 1) {
    [-1, 1].forEach((d) => { c.beginPath(); c.arc(d * 80, hy - 70, 50, 0, TAU); c.fillStyle = cab; c.fill(); out(6); c.strokeStyle = CABELO_L[1]; c.lineWidth = 4; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(d * 80 + (i - 1) * 16, hy - 74 + (i % 2) * 14, 10, 0.3, 2.6); c.stroke(); } });
    stroke(c, VERDE_D, 10); [-1, 1].forEach((d) => { c.beginPath(); c.arc(d * 80, hy - 70, 40, d > 0 ? 2.3 : -0.8, d > 0 ? 2.9 : -0.2); c.stroke(); });
  } else {
    if (menina) { c.fillStyle = cab; c.beginPath(); c.roundRect(-RX - 16, hy - 40, 2 * RX + 32, 200, [40, 40, 50, 50]); c.fill(); out(6); }
    c.fillStyle = roupaS; c.beginPath(); c.ellipse(0, 78, 118, 46, 0, 0, TAU); c.fill(); out(6); // capuz
    c.fillStyle = cab; c.beginPath(); c.ellipse(0, hy - 18, RX + 8, RY + 2, 0, 0, TAU); c.fill(); out(6);
  }
  // pescoço e tronco
  c.fillStyle = PELE_S[k]; c.beginPath(); c.roundRect(-24, hy + RY - 30, 48, 70, 14); c.fill(); out(6);
  c.fillStyle = roupa; c.beginPath(); c.roundRect(-bw / 2, 72, bw, bh, [bw * 0.4, bw * 0.4, 22, 22]); c.fill(); out(7);
  c.fillStyle = pele; c.beginPath(); c.ellipse(0, 74, 30, 22, 0, 0, Math.PI); c.fill(); out(5); // gola
  if (k === 0) { // coração na blusa: dispara quando tenso
    const b = tenso ? 1 + 0.32 * Math.pow(Math.max(0, Math.sin(t * 13)), 4) : 1;
    c.save(); c.translate(-50, 176); c.scale(b, b); heartPath(c, 30); c.fillStyle = '#FFFFFF'; c.fill(); c.restore();
  }
  if (k === 1) { // estrelinha na camiseta
    c.save(); c.translate(0, 168); c.rotate(0.2); c.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 13 : 30; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    c.closePath(); c.fillStyle = SOL; c.fill(); out(5); c.restore();
  }
  if (k === 2) { // cordão do moletom e fone no pescoço
    stroke(c, '#FFFFFF', 6); c.beginPath(); c.moveTo(-26, 96); c.lineTo(-30, 168); c.moveTo(26, 96); c.lineTo(30, 168); c.stroke();
    c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(-30, 172, 7, 0, TAU); c.arc(30, 172, 7, 0, TAU); c.fill();
    if (!tenso) { stroke(c, INK, 14); c.beginPath(); c.arc(0, 40, 74, 0.35, Math.PI - 0.35); c.stroke(); c.fillStyle = ROXO_T2; [-1, 1].forEach((d) => { c.beginPath(); c.roundRect(d * 70 - 18, 58, 36, 46, 14); c.fill(); out(5); }); }
  }
  // cabeça
  c.fillStyle = pele; [-1, 1].forEach((d) => { c.beginPath(); c.arc(d * (RX - 2), hy + 6, 18, 0, TAU); c.fill(); out(6); });
  c.beginPath(); c.ellipse(0, hy, RX, RY, 0, 0, TAU); c.fill(); out(7);
  c.save(); c.beginPath(); c.ellipse(0, hy, RX, RY, 0, 0, TAU); c.clip();
  c.fillStyle = cab; c.beginPath();
  if (k === 0) { c.ellipse(18, hy - 92, 118, 62, 0.16, 0, TAU); c.fill(); c.beginPath(); c.ellipse(-58, hy - 52, 52, 34, 0.9, 0, TAU); c.fill(); }
  else if (k === 1) { c.ellipse(0, hy - 96, 104, 54, 0, 0, TAU); c.fill(); }
  else { const P = [[-100, hy - 40], [-66, hy - 24], [-44, hy - 58], [-6, hy - 30], [18, hy - 64], [56, hy - 40], [100, hy - 66], [100, hy - 160], [-100, hy - 160]]; P.forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b))); c.closePath(); c.fill(); }
  c.restore();
  c.beginPath(); c.ellipse(0, hy, RX, RY, 0, 0, TAU); out(7);
  if (k === 2) { c.fillStyle = cab; c.beginPath(); c.moveTo(-10, hy - RY + 6); c.quadraticCurveTo(30, hy - RY - 50, 70, hy - RY - 22); c.quadraticCurveTo(48, hy - RY + 4, 30, hy - RY + 14); c.closePath(); c.fill(); out(6); }
  if (k === 0) { c.fillStyle = ROXO_L; c.beginPath(); c.roundRect(-34, hy - 88, 68, 14, 7); c.fill(); } // prendedor do coque
  // rosto
  c.fillStyle = 'rgba(172,98,234,0.28)'; c.beginPath(); c.ellipse(-50, hy + 34, 15, 9, 0, 0, TAU); c.ellipse(50, hy + 34, 15, 9, 0, 0, TAU); c.fill();
  stroke(c, INK, 6);
  if (tenso) {
    const gx = k === 0 ? 5 * Math.sign(Math.sin(t * 2.6)) : 0, gy = k === 2 ? 6 : 0;
    if (k === 1) { c.beginPath(); c.arc(-34, hy - 40, 18, Math.PI + 0.5, -0.5); c.arc(34, hy - 40, 18, Math.PI + 0.5, -0.5); c.stroke(); }
    else if (k === 2) { c.beginPath(); c.moveTo(-54, hy - 34); c.lineTo(-18, hy - 34); c.moveTo(54, hy - 34); c.lineTo(18, hy - 34); c.stroke(); }
    else { c.beginPath(); c.moveTo(-54, hy - 30); c.lineTo(-16, hy - 44); c.moveTo(54, hy - 30); c.lineTo(16, hy - 44); c.stroke(); }
    [-34, 34].forEach((ex) => {
      c.fillStyle = '#FFFFFF'; c.beginPath(); c.ellipse(ex, hy - 4, 16, k === 1 ? 20 : 18, 0, 0, TAU); c.fill(); c.lineWidth = 4; c.stroke();
      c.fillStyle = INK; c.beginPath(); c.arc(ex + gx, hy - 2 + gy, 8, 0, TAU); c.fill();
      c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(ex + gx + 3, hy - 5 + gy, 2.6, 0, TAU); c.fill();
      if (k === 2) { c.fillStyle = pele; c.beginPath(); c.ellipse(ex, hy - 14, 18, 10, 0, Math.PI, TAU); c.fill(); c.beginPath(); c.moveTo(ex - 17, hy - 12); c.lineTo(ex + 17, hy - 12); c.lineWidth = 4; c.stroke(); }
    });
    c.lineWidth = 6;
    if (k === 1) { c.fillStyle = INK; c.beginPath(); c.ellipse(0, hy + 44, 26, 20, 0, 0, Math.PI); c.closePath(); c.fill(); c.fillStyle = '#E07A8A'; c.beginPath(); c.ellipse(0, hy + 56, 13, 6, 0, 0, TAU); c.fill(); }
    else if (k === 2) { c.beginPath(); c.moveTo(-18, hy + 50); c.quadraticCurveTo(0, hy + 44, 18, hy + 50); c.stroke(); }
    else { c.beginPath(); for (let i = 0; i <= 6; i++) { const xx = -22 + (i * 44) / 6, yy = hy + 50 + (i % 2 ? -5 : 5); i ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke(); }
    if (k === 0) { // gota de suor
      const gy2 = (t * 0.8) % 1;
      c.save(); c.translate(RX - 4, hy - 46 + gy2 * 26); c.globalAlpha = 1 - gy2 * 0.6;
      c.fillStyle = '#A3A8FA'; c.beginPath(); c.moveTo(0, -18); c.quadraticCurveTo(13, 2, 0, 9); c.quadraticCurveTo(-13, 2, 0, -18); c.fill(); c.lineWidth = 3.5; c.stroke(); c.restore();
    }
  } else {
    c.beginPath(); c.arc(-34, hy - 40, 16, Math.PI + 0.6, -0.6); c.arc(34, hy - 40, 16, Math.PI + 0.6, -0.6); c.lineWidth = 5; c.stroke();
    c.lineWidth = 6; c.beginPath(); c.arc(-34, hy + 2, 13, Math.PI + 0.3, -0.3); c.stroke(); c.beginPath(); c.arc(34, hy + 2, 13, Math.PI + 0.3, -0.3); c.stroke();
    c.fillStyle = INK; c.beginPath(); c.arc(0, hy + 32, 24, 0.15, Math.PI - 0.15); c.closePath(); c.fill();
    c.fillStyle = '#FFFFFF'; c.beginPath(); c.rect(-18, hy + 34, 36, 6); c.fill();
  }
  c.strokeStyle = PELE_S[k]; c.lineWidth = 5; c.beginPath(); c.arc(0, hy + 14, 8, 0.2, Math.PI - 0.2); c.stroke(); // nariz
  // celular (antes das mãos)
  const pa = poseBracos(poseT, t), pb = poseBracos(poseC, t);
  if (k === 2 && u < 0.5) {
    c.save(); c.globalAlpha *= 1 - u * 2; c.translate(0, 186); c.rotate(-0.08);
    c.fillStyle = INK; c.beginPath(); c.roundRect(-40, -64, 80, 128, 16); c.fill();
    const gl = c.createLinearGradient(0, -56, 0, 56); gl.addColorStop(0, '#CFC8FF'); gl.addColorStop(1, '#8F96F5');
    c.fillStyle = gl; c.beginPath(); c.roundRect(-32, -56, 64, 112, 10); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.7)'; [-36, -12, 12].forEach((yy, i) => { c.beginPath(); c.roundRect(-24, yy, 48 - i * 10, 14, 7); c.fill(); });
    if (fone > 0) {
      const e = popS(T, fone);
      c.save(); c.translate(42, -64); c.scale(e, e);
      c.fillStyle = ROXO_T2; c.beginPath(); c.arc(0, 0, 32, 0, TAU); c.fill(); stroke(c, '#FFFFFF', 5); c.stroke();
      c.fillStyle = '#FFFFFF'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = FONT.d(28); c.fillText('+99', 0, 2);
      c.restore();
    }
    c.restore();
  }
  // braços
  const lw = kid ? 40 : 46;
  const P = (p) => [p[0] * sx, p[1] > 72 ? 72 + (p[1] - 72) * sy : p[1]];
  const maos = [];
  ['L', 'R'].forEach((lado, i) => {
    const d = i ? 1 : -1, sh = [d * sw, 118 * sy + 72 * (1 - sy)];
    const el = P(mixP(pa[lado][0], pb[lado][0], u)), hd = P(mixP(pa[lado][1], pb[lado][1], u));
    const path = () => { c.beginPath(); c.moveTo(sh[0], sh[1]); c.quadraticCurveTo(el[0], el[1], hd[0], hd[1]); };
    path(); c.strokeStyle = INK; c.lineWidth = lw + 12; c.stroke();
    path(); c.strokeStyle = roupaS; c.lineWidth = lw; c.stroke();
    maos.push(hd);
  });
  const junta = Math.hypot(maos[0][0] - maos[1][0], maos[0][1] - maos[1][1]) < 40;
  if (junta) { // mãos em prece
    const mx = (maos[0][0] + maos[1][0]) / 2, my = (maos[0][1] + maos[1][1]) / 2;
    c.fillStyle = pele; c.beginPath(); c.moveTo(mx, my - 46); c.quadraticCurveTo(mx + 30, my, mx + 20, my + 22); c.lineTo(mx - 20, my + 22); c.quadraticCurveTo(mx - 30, my, mx, my - 46); c.fill(); out(6);
    c.beginPath(); c.moveTo(mx, my - 40); c.lineTo(mx, my + 20); c.lineWidth = 4; c.stroke();
  } else maos.forEach(([hx, hy2]) => { c.fillStyle = pele; c.beginPath(); c.arc(hx, hy2, lw * 0.56, 0, TAU); c.fill(); out(6); });
  // folhinhas brotando na cabeça (depois de acalmar)
  if (folhas > 0) [[-30, -1.0, 0], [6, -0.2, 0.12], [40, 0.7, 0.24]].forEach(([fx, rot, dl]) => {
    const g = E.outBack(clamp((folhas - dl) / 0.5), 2);
    if (g <= 0) return;
    c.save(); c.translate(fx, hy - RY - (k === 0 ? 34 : 4)); c.rotate(rot); c.scale(g, g);
    c.fillStyle = VERDE; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(26, -30, 0, -66); c.quadraticCurveTo(-26, -30, 0, 0); c.fill(); out(5);
    c.beginPath(); c.moveTo(0, -4); c.lineTo(0, -52); c.strokeStyle = VERDE_D; c.lineWidth = 4; c.stroke();
    c.restore();
  });
  c.restore();
}
// mão que aponta (quiz): indicador e polegar esticados, os outros três dedos dobrados
function dedo(c, x, y, rot = -0.3) {
  c.save(); c.translate(x, y); c.rotate(rot); c.lineJoin = 'round';
  const pele = PELE[2];
  const formas = [
    () => { c.beginPath(); c.roundRect(-40, -104, 32, 118, 16); }, // indicador
    () => { c.save(); c.translate(-36, 34); c.rotate(-1.05); c.beginPath(); c.roundRect(-15, -78, 30, 82, 15); c.restore(); }, // polegar
    () => { c.beginPath(); c.roundRect(-42, -14, 86, 86, [22, 30, 30, 30]); }, // palma
    () => { c.beginPath(); c.roundRect(-6, -26, 48, 30, 15); }, // médio dobrado
    () => { c.beginPath(); c.roundRect(-4, 2, 48, 28, 14); }, // anelar dobrado
    () => { c.beginPath(); c.roundRect(-2, 28, 44, 26, 13); }, // mindinho dobrado
  ];
  c.fillStyle = 'rgba(58,17,102,0.18)'; c.save(); c.translate(10, 12); formas.slice(0, 3).forEach((f) => { f(); c.fill(); }); c.restore();
  formas.forEach((f) => { f(); c.strokeStyle = INK; c.lineWidth = 12; c.stroke(); });
  formas.slice(0, 3).forEach((f) => { f(); c.fillStyle = pele; c.fill(); });
  formas.slice(3).forEach((f) => { f(); c.fillStyle = PELE_S[2]; c.fill(); c.strokeStyle = INK; c.lineWidth = 5; c.stroke(); });
  c.fillStyle = '#FFFFFF'; c.globalAlpha = 0.5; c.beginPath(); c.roundRect(-34, -96, 9, 40, 5); c.fill(); c.globalAlpha = 1; // brilho no indicador
  c.fillStyle = 'rgba(255,255,255,0.85)'; c.beginPath(); c.roundRect(-32, -100, 16, 14, 6); c.fill(); // unha
  c.fillStyle = ROXO_L; c.beginPath(); c.roundRect(-46, 66, 94, 40, 12); c.fill(); c.strokeStyle = INK; c.lineWidth = 6; c.stroke(); // punho
  c.restore();
}
function maoPuxa(c, x, y, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot); c.lineJoin = 'round';
  c.fillStyle = PELE[2]; stroke(c, INK, 7);
  c.beginPath(); c.roundRect(-6, -40, 110, 80, 34); c.fill(); c.stroke();
  c.beginPath(); c.roundRect(-34, -8, 58, 34, 17); c.fill(); c.stroke();
  c.fillStyle = ROXO_L; c.beginPath(); c.roundRect(96, -30, 60, 60, 12); c.fill(); c.stroke();
  c.restore();
}

// =====================================================================
// 1 · GANCHO (0–12,3 s da fala): você conhece alguém assim? → o nó: ANSIEDADE
// =====================================================================
const GA = {
  t1: cv_('gancho1', 'VOCÊ CONHECE'), t2: cv_('gancho2', 'ALGUÉM ASSIM?'),
  l: [
    [cv_('adulto1', 'algum adulto'), lista_('adulto2', ['ANSIOSO?'])],
    [cv_('crianca1', 'uma criança que'), lista_('crianca2', ['NÃO PARA', 'QUIETA?'])],
    [cv_('teen1', 'um adolescente que'), lista_('teen2', ['NÃO SE', 'CONCENTRA?'])],
  ],
  n1: cv_('no1', 'os três podem ser'), n2: cv_('no2', 'SINAIS DE'), selo: cv_('noSelo', 'ANSIEDADE'),
};
const GA_IN = [1.3, 3.45, 5.6], GA_TX = [2.16, 4.28, 6.94], GA_ROW = [700, 1135, 1570];
const GA_FIM = [[225, 1430], [540, 1610], [855, 1430]];
const NO = [540, 860];
function sGancho(c, t) {
  paper(c, t, 1, LAV_BG);
  const m = E.inOutCubic(ramp(t, S(8.8), S(9.6)));
  // títulos: saem pra cima quando vira o nó
  c.save(); c.globalAlpha = 1 - m; c.translate(0, -160 * m);
  chunky(c, GA.t1, 540, 210, 104, { t0: S(0.3), stag: 0.03 });
  chunky(c, GA.t2, 540, 350, 120, { t0: S(0.75), stag: 0.03, c1: '#A3A8FA', c2: '#4E5AD0' });
  c.restore();
  rise(c, GA.n1, 540, 200, 58, ROXO, S(9.62), { kind: 'd', w: 600 });
  chunky(c, GA.n2, 540, 340, 130, { t0: S(10.62), stag: 0.035 });
  // o nó no centro
  const kn = ramp(t, S(9.0), S(11.1));
  const heads = [];
  for (let k = 0; k < 3; k++) {
    const tin = S(GA_IN[k]);
    if (t < tin) continue;
    const e = E.outBack(ramp(t, tin, tin + 0.45), 1.3);
    const s0 = k === 1 ? 0.9 : 0.92, s1 = k === 1 ? 0.7 : 0.74;
    let x = lerp(lerp(-320, 240, e), GA_FIM[k][0], m), y = lerp(GA_ROW[k], GA_FIM[k][1], m);
    const s = lerp(s0, s1, m);
    if (k === 1) y -= Math.abs(Math.sin(t * 9)) * 30 * (1 - m * 0.6); // a criança não para
    // texto da linha, que sai pra esquerda
    if (m < 1) {
      c.save(); c.globalAlpha = 1 - m; c.translate(-500 * m, 0);
      const L2 = GA.l[k][1], y0 = GA_ROW[k] - (L2.length > 1 ? 70 : 20);
      rise(c, GA.l[k][0], 455, y0, 56, INK, tin + 0.15, { align: 'left', w: 800 });
      L2.slice(0, 2).forEach((l, i) => chunky(c, l, 455, y0 + 115 + i * 108, 100, { t0: S(GA_TX[k]) + i * 0.15, stag: 0.025, align: 'left', maxW: 590, c1: '#A3A8FA', c2: '#4E5AD0' }));
      c.restore();
    }
    if (k === 1 && m < 1) { dashes(c, x - 215 * s, y - 40, 0.8, Math.PI + 0.3, 1 - m, AZUL); dashes(c, x + 215 * s, y - 40, 0.8, -0.3, 1 - m, AZUL); }
    pessoa(c, x, y, s, k, t, { fone: k === 2 ? S(6.48) : 0 });
    const hx = x, hy = y + (k === 1 ? -150 : -172) * s;
    const g = ramp(t, tin + 0.4, tin + 2.6);
    const ponta = emaranhado(c, hx, hy, 86 * s, g, t, 3 + k * 7, { lw: 8, col: AZUL });
    heads.push(ponta);
  }
  if (kn > 0) {
    heads.forEach((p) => fioLinha(c, p, NO, AZUL, 6, 40, kn));
    emaranhado(c, NO[0], NO[1], 250, kn, t, 41, { lw: 9 });
  }
  selo(c, NO[0], NO[1], S(11.28), [GA.selo], -0.08, { bg: ROXO_T2, px: 120, padX: 50 });
}
// =====================================================================
// 2 · O BRASIL (12,3–19,8 s): o país mais ansioso do mundo
// =====================================================================
const BR = {
  sabia: cv_('brasilSabia', 'você sabia?'),
  a: cv_('ansia1', 'O BRASIL É O PAÍS'), b: cv_('ansia2', 'MAIS ANSIOSO'), c: cv_('ansia3', 'DO MUNDO'),
  dado: cv_('ansiaDado', '9,3% da população, segundo a OMS'), fonte: cv_('ansiaFonte', 'Organização Mundial da Saúde, relatório de 2017'),
};
const BR_PTS = [[-60, 5], [-56, 2], [-52, 2], [-50, 1.5], [-49, 0], [-44, -2], [-40, -3], [-35, -5], [-35, -9], [-38, -13], [-39, -18], [-41, -22], [-44, -23], [-48, -26], [-49, -29], [-53, -33.7], [-57, -30], [-55, -27], [-54, -25], [-58, -24], [-58, -20], [-60, -16], [-65, -12], [-69, -11], [-73, -9], [-74, -6], [-70, -4], [-70, 1], [-67, 2], [-63, 4]];
function brasilPath(c, w) {
  c.beginPath();
  BR_PTS.forEach(([lo, la], i) => { const px = ((lo + 54) / 40) * w, py = ((-14.5 - la) / 39) * w; i ? c.lineTo(px, py) : c.moveTo(px, py); });
  c.closePath();
}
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
function sBrasil(c, t) {
  escuro(c, t);
  pill(c, BR.sabia, 540, 120, { t0: S(12.4), px: 44, bgc: '#FFFFFF', fg: ROXO_T2 });
  const jx = 3 * Math.sin(t * 53), jy = 3 * Math.sin(t * 47 + 1);
  c.save(); c.translate(jx, jy);
  chunky(c, BR.a, 540, 270, 86, { t0: S(13.58), stag: 0.015, white: true, shadow: '#2A0656' });
  chunky(c, BR.b, 540, 410, 136, { t0: S(14.78), stag: 0.03, white: true, shadow: '#2A0656' });
  chunky(c, BR.c, 540, 540, 116, { t0: S(16.14), stag: 0.03, white: true, shadow: '#2A0656' });
  c.restore();
  // o mapa, todo embolado por dentro
  const t0 = S(13.0);
  if (t > t0) {
    const e = E.outBack(ramp(t, t0, t0 + 0.5), 1.4), w = 760;
    c.save(); c.translate(530, 1080); c.scale(e, e);
    c.fillStyle = 'rgba(20,0,40,0.35)'; c.save(); c.translate(14, 18); brasilPath(c, w); c.fill(); c.restore();
    c.fillStyle = '#7B35C8'; brasilPath(c, w); c.fill();
    c.save(); brasilPath(c, w); c.clip();
    emaranhado(c, 30, -20, 330, ramp(t, t0 + 0.3, S(17.5)), t, 77, { lw: 9, col: '#E6D6FB' });
    emaranhado(c, -60, 60, 260, ramp(t, t0 + 0.9, S(18.5)), t, 78, { lw: 7, col: '#A3A8FA' });
    c.restore();
    stroke(c, '#FFFFFF', 9); brasilPath(c, w); c.stroke();
    c.restore();
  }
  c.save(); c.translate(820, 1290); c.scale(0.62, 0.62); medalha(c, 0, 0, t, S(16.3)); c.restore();
  pill(c, BR.dado, 540, 1680, { t0: S(17.5), px: 50, bgc: '#FFFFFF', fg: ROXO_T2, kind: 'u', w: 900 });
  fonte(c, BR.fonte, 1790, S(18.0), 'rgba(255,255,255,0.7)');
}
// =====================================================================
// 3 · O QUIZ (19,8–31 s): qual atividade mais alivia a ansiedade?
// =====================================================================
const QZ = {
  a: cv_('quiz1', 'AGORA'), b: cv_('quiz2', 'ME DIZ:'),
  q: lista_('quizPergunta', ['QUAL ATIVIDADE MAIS', 'ALIVIA A ANSIEDADE?']),
  op: lista_('quizOpcoes', ['Musculação', 'Aeróbico', 'Yoga']),
};
const QZ_B = [26.74, 28.22, 29.48], QZ_IC = ['halter', 'tenis', 'yoga'];
const QZ_C = { x: 540, y: 1080, w: 900, h: 1000 };
const qzRow = (j) => QZ_C.y - QZ_C.h / 2 + 410 + j * 175;
function interroga(c, x, y, t0, rot) {
  if (T < t0) return;
  const e = popS(T, t0, 0.4, 3);
  c.save(); c.translate(x, y + 8 * Math.sin((T - t0) * 3)); c.rotate(rot + 0.08 * Math.sin((T - t0) * 2.4)); c.scale(e, e);
  c.font = FONT.d(170); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.strokeStyle = '#FFFFFF'; c.lineWidth = 22; c.strokeText('?', 0, 0); c.fillStyle = ROXO_L; c.fillText('?', 0, 0);
  c.restore();
}
function sQuiz(c, t) {
  paper(c, t, 20, LAV_BG);
  chunky(c, QZ.a, 540, 220, 110, { t0: S(19.78), stag: 0.03 });
  chunky(c, QZ.b, 540, 360, 130, { t0: S(20.14), stag: 0.03 });
  const t0 = S(21.04); if (t < t0) return;
  const { x, y, w, h } = QZ_C, e = E.outBack(ramp(t, t0, t0 + 0.45), 1.4);
  c.save(); c.translate(x, y); c.scale(lerp(0.4, 1, e), lerp(0.4, 1, e)); c.rotate((1 - e) * 0.12); c.globalAlpha = clamp(e * 3);
  c.fillStyle = 'rgba(58,17,102,0.18)'; c.beginPath(); c.roundRect(-w / 2 + 12, -h / 2 + 18, w, h, 50); c.fill();
  c.fillStyle = '#FFFFFF'; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 50); c.fill();
  const g = c.createLinearGradient(0, -h / 2, 0, -h / 2 + 300); g.addColorStop(0, ROXO_T1); g.addColorStop(1, ROXO);
  c.fillStyle = g; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, 300, [50, 50, 0, 0]); c.fill();
  c.fillStyle = '#FFFFFF'; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  QZ.q.slice(0, 2).forEach((l, i) => { const u = E.outCubic(ramp(t, t0 + 0.2 + i * 0.35, t0 + 0.55 + i * 0.35)); if (u <= 0) return; c.save(); c.globalAlpha *= u; fit(c, l, 0, -h / 2 + 125 + i * 92 + (1 - u) * 30, 66, w - 80, (p) => FONT.d(p), '#FFFFFF', 'center'); c.restore(); });
  c.restore();
  [[22.02, 155, 560, -0.25], [23.64, 930, 650, 0.2], [24.66, 160, 1600, 0.15], [25.26, 925, 1560, -0.2]].forEach(([b, px, py, rot]) => interroga(c, px, py, S(b), rot));
  for (let j = 0; j < 3; j++) { // linha vazia piscando até a opção ser falada
    if (t >= S(QZ_B[j])) continue;
    const oy = qzRow(j), sh = 0.5 + 0.5 * Math.sin(t * 5 - j);
    c.save(); c.globalAlpha = e * (0.55 + 0.25 * sh);
    c.fillStyle = LAV_BG; c.beginPath(); c.roundRect(x - w / 2 + 50, oy - 68, w - 100, 136, 68); c.fill();
    c.fillStyle = '#E3D3F8'; c.beginPath(); c.roundRect(x - w / 2 + 205, oy - 16, 300 - j * 50, 32, 16); c.fill();
    iconBg(c, x - w / 2 + 128, oy, 50, '#FFFFFF'); c.fillStyle = ROXO_L; c.font = FONT.d(64); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', x - w / 2 + 128, oy + 4);
    c.restore();
  }
  for (let j = 0; j < 3; j++) {
    const tj = S(QZ_B[j]); if (t < tj) continue;
    const ee = E.outBack(ramp(t, tj, tj + 0.35), 1.6), oy = qzRow(j);
    c.save(); c.translate(x, oy); c.scale(ee, ee);
    c.fillStyle = LAV_BG; c.beginPath(); c.roundRect(-w / 2 + 50, -68, w - 100, 136, 68); c.fill();
    stroke(c, '#D9C6F5', 5); c.stroke();
    iconBg(c, -w / 2 + 128, 0, 58, '#FFFFFF'); stroke(c, '#D9C6F5', 4); c.stroke(); ilus(c, QZ_IC[j], -w / 2 + 128, 0, 48);
    fit(c, QZ.op[j] || '', -w / 2 + 205, 22, 62, w - 380, (p) => FONT.d(p), INK, 'left');
    c.fillStyle = ROXO_L; c.beginPath(); c.arc(w / 2 - 120, 0, 34, 0, TAU); c.fill();
    c.fillStyle = '#FFFFFF'; c.font = FONT.d(40); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ABC'[j], w / 2 - 120, 3);
    c.restore();
  }
  // dedinho indeciso
  if (t > S(26.95)) {
    const alvo = (tt) => (tt < S(28.4) ? 0 : tt < S(29.7) ? 1 : 2);
    const j = alvo(t), tj = [S(26.95), S(28.4), S(29.7)][j], jp = Math.max(0, j - 1);
    const u = j === 0 ? 1 : E.outCubic(ramp(t, tj, tj + 0.35));
    const yy = lerp(qzRow(jp), qzRow(j), u) + 60 + (j === 2 ? 26 * Math.sin((t - tj) * 5) : 8 * Math.sin(t * 4));
    const xx = 790 + 10 * Math.sin(t * 3) - (j === 2 ? 40 * Math.sin((t - tj) * 2.5) : 0);
    const e2 = popS(t, S(26.95));
    c.save(); c.translate(xx, yy); c.scale(e2, e2); dedo(c, 0, 0, -0.35); c.restore();
  }
}
// =====================================================================
// 4 · O PÓDIO (31–37,8 s): a meta-análise de 2026
// =====================================================================
const PD = {
  meta: cv_('podioMeta', 'META-ANÁLISE · 2026'), sub: cv_('podioSub', 'comparou os exercícios'),
  a: cv_('podio1', 'O YOGA FICOU'), b: cv_('podio2', 'NA FRENTE!'),
  nomes: lista_('podioNomes', ['Musculação', 'Yoga', 'Aeróbico']),
  fonte: cv_('podioFonte', 'Liu et al., Psychology Research and Behavior Management, 2026'),
};
function bloco(c, x, base, w, h, t0, col, col2, lugar, nome, ic, t) {
  if (t < t0) return;
  const e = E.outBack(ramp(t, t0, t0 + 0.5), 1.3), hh = Math.max(0, h * e);
  c.fillStyle = 'rgba(58,17,102,0.16)'; c.beginPath(); c.roundRect(x - w / 2 + 10, base - hh + 12, w, hh, [26, 26, 0, 0]); c.fill();
  const g = c.createLinearGradient(0, base - h, 0, base); g.addColorStop(0, col); g.addColorStop(1, col2);
  c.fillStyle = g; c.beginPath(); c.roundRect(x - w / 2, base - hh, w, hh, [26, 26, 0, 0]); c.fill();
  c.save(); c.beginPath(); c.rect(x - w / 2, base - hh, w, hh); c.clip();
  c.fillStyle = '#FFFFFF'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = FONT.d(124); c.fillText(lugar, x, base - hh + 160);
  fit(c, nome, x, base - 40, 40, w - 30, (p) => FONT.u(p, 900), 'rgba(255,255,255,0.92)', 'center');
  c.restore();
}
const PD_X = [225, 540, 855], PD_H = [420, 580, 300], PD_T = [34.98, 35.52, 34.36], PD_IC = ['halter', 'yoga', 'tenis'], PD_COR = [ROXO_L, VERDE_D, AZUL];
function filaPodio(c, t, base) { // os três exercícios: em fila, comparados pela lupa, depois cada um sobe no seu bloco
  for (let j = 0; j < 3; j++) {
    const ta = S(31.6 + j * 0.3); if (t < ta) continue;
    const k = popS(t, ta, 0.4, 2.4), tb = S(PD_T[j]);
    const e = E.outBack(ramp(t, tb, tb + 0.5), 1.3), y = lerp(860, base - PD_H[j] * e - 92, ramp(t, tb, tb + 0.5));
    c.save(); c.translate(PD_X[j], y); c.scale(k, k); iconBg(c, 0, 0, 78, '#FFFFFF'); stroke(c, '#E3D3F8', 6); c.beginPath(); c.arc(0, 0, 78, 0, TAU); c.stroke(); ilus(c, PD_IC[j], 0, 0, 64); c.restore();
    const a = 1 - ramp(t, tb, tb + 0.2);
    if (a > 0) { c.save(); c.globalAlpha = a * clamp(k); fit(c, PD.nomes[j] || '', PD_X[j], 1000, 44, 300, (p) => FONT.u(p, 900), INK, 'center'); c.restore(); }
  }
  const u = ramp(t, S(33.34), S(34.3)); // a lupa passa pelos três
  if (u > 0 && u < 1) {
    const lx = lerp(120, 960, E.inOutSine(u)), ly = 860 + 30 * Math.sin(u * 9);
    c.save(); c.translate(lx, ly); c.rotate(-0.6); stroke(c, INK, 14); c.beginPath(); c.arc(0, 0, 92, 0, TAU); c.stroke();
    c.fillStyle = 'rgba(111,124,240,0.15)'; c.fill(); c.lineWidth = 24; c.beginPath(); c.moveTo(0, 96); c.lineTo(0, 200); c.stroke(); c.restore();
  }
}
function petalas(c, t, t0, n = 30) {
  if (t < t0) return;
  const r = mulberry32(77), d = t - t0;
  for (let i = 0; i < n; i++) {
    const x0 = 540 + (r() - 0.5) * 260, vx = (r() - 0.5) * 900, vy = -(500 + r() * 700), rot0 = r() * TAU, sp = (r() - 0.5) * 9, col = [VERDE, '#B9A6F6', SOL, AZUL][i % 4];
    const px = x0 + vx * d + 30 * Math.sin(d * 4 + i), py = 760 + vy * d + 900 * d * d;
    if (py > H + 50) continue;
    c.save(); c.globalAlpha = clamp(3 - d); c.translate(px, py); c.rotate(rot0 + sp * d); c.scale(0.5, 0.5);
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(50, -34, 104, 0); c.quadraticCurveTo(50, 34, 0, 0); c.fillStyle = col; c.fill();
    c.restore();
  }
}
function sPodio(c, t) {
  paper(c, t, 31);
  pill(c, PD.meta, 540, 200, { t0: S(31.22), px: 52, bgc: ROXO, icon: iconFn('doc', '#FFFFFF', ROXO) });
  rise(c, PD.sub, 540, 330, 56, INK, S(33.34), { kind: 'd', w: 600 });
  const base = 1400;
  c.fillStyle = '#E3D3F8'; c.beginPath(); c.roundRect(50, base, 980, 40, 20); c.fill();
  bloco(c, 855, base, 290, 300, S(34.36), '#8FA0FF', AZUL, '3º', PD.nomes[2] || '', 'corre', t);
  bloco(c, 225, base, 290, 420, S(34.98), '#C79BF2', ROXO_L, '2º', PD.nomes[0] || '', 'halter', t);
  bloco(c, 540, base, 300, 580, S(35.52), '#9ED65F', VERDE_D, '1º', PD.nomes[1] || '', 'yoga', t);
  filaPodio(c, t, base);
  petalas(c, t, S(36.32));
  chunky(c, PD.a, 540, 1600, 100, { t0: S(35.6), stag: 0.03 });
  chunky(c, PD.b, 540, 1735, 130, { t0: S(36.32), stag: 0.035, c1: '#7CC243', c2: '#3F7A16' });
  fonte(c, PD.fonte, 1845, S(36.7));
}
// =====================================================================
// 5 · A VIRADA (37,8–44,7 s): o que acalma uma cabeça embolada? Fazer arte com as mãos.
// =====================================================================
const VR = {
  a: cv_('virada1', 'além disso…'), b: cv_('virada2', 'SABE O QUE MAIS ACALMA'), c: cv_('virada3', 'UMA CABEÇA EMBOLADA?'),
  d: cv_('virada4', 'FAZER ARTE'), e: cv_('virada5', 'COM AS MÃOS'),
};
const VR_P = { x: 540, y: 1130, s: 1.5 }, VR_N = [540, 830];
function sVirada(c, t) {
  paper(c, t, 38, OFF);
  rise(c, VR.a, 540, 190, 56, ROXO_L, S(37.8), { kind: 'd', w: 600 });
  chunky(c, VR.b, 540, 310, 80, { t0: S(39.2), stag: 0.02 });
  chunky(c, VR.c, 540, 440, 96, { t0: S(41.02), stag: 0.025, c1: '#A3A8FA', c2: '#4E5AD0' });
  const u = E.inOutSine(ramp(t, S(42.6), S(44.5)));
  pessoa(c, VR_P.x, VR_P.y, VR_P.s, 0, t, { calma: ramp(t, S(43.1), S(43.5)), poseT: 'cabeca', poseC: 'prece', folhas: ramp(t, S(43.6), S(44.6)) });
  const g = ramp(t, S(37.9), S(41.6));
  const ponta = emaranhado(c, VR_N[0], VR_N[1], 190, g, t, 55, { lw: 9, solta: u, col: AZUL });
  if (u > 0) {
    const hx = lerp(820, 1200, u), hy = lerp(760, 620, u);
    fioLinha(c, ponta, [hx, hy], AZUL, 9, 30);
    maoPuxa(c, hx, hy, -0.25);
    if (u > 0.5) { dashes(c, VR_P.x - 230, VR_P.y - 200, 1, Math.PI + 0.5, ramp(t, S(43.6), S(44.1)), VERDE); dashes(c, VR_P.x + 230, VR_P.y - 200, 1, -0.5, ramp(t, S(43.6), S(44.1)), VERDE); }
  }
  chunky(c, VR.d, 540, 1700, 120, { t0: S(42.6), stag: 0.03, c1: '#7CC243', c2: '#3F7A16' });
  chunky(c, VR.e, 540, 1830, 110, { t0: S(43.34), stag: 0.03, c1: '#7CC243', c2: '#3F7A16' });
}
// =====================================================================
// 6 · A MANDALA (44,7–50,6 s): 20 minutos colorindo uma mandala
// =====================================================================
const MD = {
  a: cv_('mandala1', 'outro estudo mostrou:'), b: cv_('mandala2', 'COLORIR UMA MANDALA'),
  min: cv_('mandalaMinutos', 'por 20 minutos'), c: cv_('mandala3', 'JÁ REDUZ A ANSIEDADE'),
  fonte: cv_('mandalaFonte', 'Curry & Kasser, Art Therapy, 2005'),
};
const MD_T = [44.8, 50.2];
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
    c.fillStyle = LA[k % LA.length];
    c.beginPath(); c.moveTo(0, -s); c.lineTo(s, 0); c.lineTo(0, s); c.lineTo(-s, 0); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.18)'; c.lineWidth = 3; c.stroke();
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
  paper(c, t, 45);
  rise(c, MD.a, 540, 190, 56, ROXO_L, S(44.66), { kind: 'd', w: 600 });
  chunky(c, MD.b, 540, 320, 94, { t0: S(46.02), stag: 0.025 });
  const cx = 540, cy = 930, t0 = S(MD_T[0]), t1 = S(MD_T[1]);
  // anel do cronômetro: 20 minutos
  const rg = E.inOutCubic(ramp(t, S(47.34), S(48.6)));
  if (rg > 0) {
    stroke(c, '#E3D3F8', 20); c.beginPath(); c.arc(cx, cy, 420, 0, TAU); c.stroke();
    stroke(c, VERDE, 20); c.beginPath(); c.arc(cx, cy, 420, -Math.PI / 2, -Math.PI / 2 + TAU * rg); c.stroke();
    for (let k = 0; k < 4; k++) { const a = -Math.PI / 2 + (k / 4) * TAU; c.fillStyle = VERDE_D; c.beginPath(); c.arc(cx + Math.cos(a) * 420, cy + Math.sin(a) * 420, 12, 0, TAU); c.fill(); }
  }
  const p = olhoDeDeus(c, cx, cy, 290, t, t0, t1);
  if (p && t < t1 + 0.1) { stroke(c, LA[Math.ceil(11 * ramp(t, t0, t1)) % LA.length], 8); c.beginPath(); c.moveTo(p[0], p[1]); c.quadraticCurveTo(1000, 1100, 960, 1290); c.stroke(); }
  if (t > t0) novelo(c, 960, 1290, 70 * popS(t, t0), t, LA[0]);
  pill(c, MD.min, 540, 1450, { t0: S(47.34), px: 58, bgc: VERDE, bg2: VERDE_D, icon: iconFn('relogio', '#FFFFFF', VERDE_D) });
  chunky(c, MD.c, 540, 1640, 92, { t0: S(48.8), stag: 0.025, c1: '#7CC243', c2: '#3F7A16' });
  fonte(c, MD.fonte, 1760, S(49.4));
}
// =====================================================================
// 7 · A ARTE (50,6–56,4 s): acalma, desperta a criatividade, o tempo passa leve
// =====================================================================
const AR = {
  a: cv_('arte1', 'A ARTE'),
  b: lista_('arteBeneficios', ['ACALMA', 'DESPERTA A CRIATIVIDADE', 'O TEMPO PASSA LEVE']),
};
const AR_B = [51.08, 52.54, 54.44], AR_IC = ['calma', 'ideia', 'leve'], AR_COR = [VERDE, ROXO_L, AZUL];
function sArte(c, t) {
  paper(c, t, 51, LAV_BG);
  chunky(c, AR.a, 540, 240, 150, { t0: S(50.76), stag: 0.04 });
  const m = E.inOutCubic(ramp(t, S(50.58), S(50.58) + 0.5));
  const cy = lerp(930, 800, m), R = lerp(290, 250, m);
  olhoDeDeus(c, 540, cy, R, t, S(MD_T[0]), S(MD_T[1]));
  AR_B.forEach((b, j) => { if (t > S(b)) { const a = -2.4 + j * 1.5; dashes(c, 540 + Math.cos(a) * 380, cy + Math.sin(a) * 380, 0.9, a, ramp(t, S(b), S(b) + 0.4), AR_COR[j]); } });
  AR.b.slice(0, 3).forEach((s_, j) => pill(c, s_, 540 + [-130, 0, -30][j], 1310 + j * 175, { t0: S(AR_B[j]), px: 74, bgc: AR_COR[j], icon: (c2, x2, y2, r2) => { iconBg(c2, x2, y2, r2 * 1.55, '#FFFFFF'); stroke(c2, AR_COR[j], 6); c2.stroke(); ilus(c2, AR_IC[j], x2, y2, r2 * 1.22); }, rot: [-0.04, 0.03, -0.02][j], maxW: 980 }));
}
// =====================================================================
// 8 · A NATUREZA EM CURA (56,4–63,4 s): cuidar do mal do século, em cada pessoa da casa
// =====================================================================
const NT = {
  a: cv_('natureza1', 'é pra isso que a'), b: cv_('natureza2', 'CUIDAR DO'), c: cv_('natureza3', 'MAL DO SÉCULO'),
  casa: cv_('naturezaCasa', 'em cada pessoa da sua casa'),
};
function sNatureza(c, t) {
  paper(c, t, 57, OFF);
  rise(c, NT.a, 540, 170, 54, ROXO_L, S(56.46), { kind: 'd', w: 600 });
  lotus(c, 540, 470, 400, S(56.6));
  if (t > S(57.62)) {
    const u = E.outCubic(ramp(t, S(57.62), S(58.1)));
    c.save(); c.globalAlpha = u; c.textAlign = 'center'; c.fillStyle = ROXO_L; c.font = FONT.m(92);
    c.fillText('Natureza em Cura', 540, 760 + (1 - u) * 30);
    c.fillStyle = AZUL; c.font = FONT.m(34); c.fillText('Centro de Cuidado e Cultura', 540, 820);
    c.restore();
  }
  chunky(c, NT.b, 540, 1000, 96, { t0: S(59.32), stag: 0.03 });
  chunky(c, NT.c, 540, 1135, 124, { t0: S(59.88), stag: 0.035 });
  [[230, 0, 61.38], [540, 1, 61.7], [850, 2, 62.12]].forEach(([x, k, b]) => {
    if (t < S(b)) return;
    const e = popS(t, S(b), 0.4, 2.4);
    c.save(); c.translate(x, 1450); c.scale(e, e); pessoa(c, 0, 0, k === 1 ? 0.82 : 0.9, k, t, { calma: 1 }); c.restore();
    if (t > S(b) + 0.3) heart(c, x + 95, 1240, 28, S(b) + 0.3, ROXO_L, true);
  });
  pill(c, NT.casa, 540, 1820, { t0: S(61.38), px: 48, bgc: ROXO_L });
}
// =====================================================================
// 9 · A PROFESSORA (63,4–68 s)
// =====================================================================
const TH = {
  nome: cv_('thaisNome', 'Thaís Campbell'), pill: cv_('thaisPilula', 'professora de yoga'),
  selo: lista_('thaisSelo', ['PROFESSORA', 'RECÉM-FORMADA']), guia: cv_('thaisGuia', 'e vou guiar vocês'),
};
function sThais(c, t) {
  paper(c, t, 62);
  photoBlob(c, 'prece', 540, 690, 800, 760, S(63.42), { seed: 62 });
  selo(c, 830, 1010, S(65.6), TH.selo, -0.12, { px: 52 });
  chunky(c, TH.nome, 540, 1200, 112, { t0: S(63.9), stag: 0.03 });
  pill(c, TH.pill, 540, 1310, { t0: S(65.04), px: 50, bgc: ROXO_L });
  rise(c, TH.guia, 540, 1470, 64, ROXO, S(66.58), { kind: 'd', w: 600 });
  if (t > S(66.98)) { heart(c, 820, 1420, 26, S(66.98), VERDE, true); heart(c, 250, 1440, 20, S(67.2), ROXO_L, true); }
  ramo(c, 40, 1900, 300, 0.2, t, S(64.5), { seed: 5, n: 5 });
  ramo(c, 1040, 1900, 300, 0.2, t, S(64.8), { flip: -1, seed: 6, n: 5 });
}
// =====================================================================
// 10 · AS TURMAS (68–75,7 s): cartões pendurados no fio
// =====================================================================
const TU = {
  a: cv_('turmas1', 'TEM YOGA PRA'), b: cv_('turmas2', 'TODA A FAMÍLIA'),
  cards: [
    { nome: cv_('kidsNome', 'YOGA KIDS'), dias: cv_('kidsDias', 'SEG e QUA · 18h'), sub: cv_('kidsSub', 'pros pequenos'), foto: 'arvore', bg: '#5FA82E', b: 68.62 },
    { nome: cv_('teensNome', 'ADOLESCENTES'), dias: cv_('teensDias', 'TER e QUI · 15h'), sub: cv_('teensSub', '1 hora sem notificação'), foto: null, bg: AZUL, b: 69.88 },
    { nome: cv_('adultosNome', 'ADULTOS'), dias: cv_('adultosDias', 'TER e QUI · 19h'), sub: cv_('adultosSub', 'pra você desacelerar'), foto: 'adultos', bg: ROXO, b: 71.4 },
    { nome: cv_('mandalaNome', 'MANDALA YOGA'), dias: cv_('mandalaDias', 'SEXTA · 18h'), sub: cv_('mandalaSub', 'crianças e adultos'), foto: 'mandalas', bg: ROXO_L, b: 72.7 },
  ],
};
const TU_POS = [[285, 400], [795, 400], [285, 1075], [795, 1075]];
const varalY = (x, y) => y + 50 * Math.sin(((x + 20) / (W + 40)) * Math.PI);
function varal(c, y, t, t0) {
  const u = E.outCubic(ramp(t, t0, t0 + 0.5)); if (u <= 0) return;
  stroke(c, ROXO_L, 9);
  c.beginPath(); for (let k = 0; k <= 40; k++) { const v = k / 40; if (v > u) break; const x = lerp(-20, W + 20, v); const yy = y + 50 * Math.sin(v * Math.PI) + 3 * Math.sin(v * 40); k ? c.lineTo(x, yy) : c.moveTo(x, yy); } c.stroke();
}
function cardTurma(c, C, x, y, t0, j, t) {
  if (t < t0) return;
  const d = t - t0, drop = E.outBack(ramp(t, t0, t0 + 0.4), 1.2), ang = 0.2 * Math.exp(-d * 2.6) * Math.sin(d * 9 + 0.6) * (j % 2 ? -1 : 1);
  const w = 460, h = 590;
  c.save(); c.translate(x, lerp(y - 900, y, drop)); c.rotate(ang);
  c.fillStyle = 'rgba(58,17,102,0.18)'; c.beginPath(); c.roundRect(-w / 2 + 10, 34, w, h, 34); c.fill();
  c.fillStyle = C.bg; c.beginPath(); c.roundRect(-w / 2, 22, w, h, 34); c.fill();
  c.save(); c.beginPath(); c.roundRect(-w / 2 + 18, 40, w - 36, 300, 24); c.clip();
  if (C.foto) cover(c, C.foto, 0, 190, w - 36, 300, ({ adultos: 1.4, mandalas: 1.4 }[C.foto] || 1) * (1.04 + 0.05 * clamp(d / 3)));
  else { // adolescentes: a Thaís (ilustrada) com dois adolescentes, cada um no seu tapete
    const g = c.createLinearGradient(0, 40, 0, 340); g.addColorStop(0, '#5A2A9C'); g.addColorStop(1, ROXO);
    c.fillStyle = g; c.fillRect(-w / 2, 40, w, 300);
    c.fillStyle = 'rgba(255,255,255,0.10)'; for (let i = 0; i < 18; i++) { const r_ = mulberry32(300 + i); c.beginPath(); c.arc(-w / 2 + r_() * w, 50 + r_() * 120, 2 + r_() * 3, 0, TAU); c.fill(); }
    c.fillStyle = '#C8975B'; c.fillRect(-w / 2, 290, w, 60);
    [[-140, '#7FD6C2'], [0, LAV], [140, '#A3A8FA']].forEach(([mx, col]) => { c.fillStyle = col; c.beginPath(); c.roundRect(mx - 62, 284, 124, 30, 10); c.fill(); });
    const tt = T - t0;
    pessoa(c, -140, 196, 0.36, 2, tt, { calma: 1, poseC: 'prece' });
    pessoa(c, 140, 196, 0.36, 2, tt, { calma: 1, poseC: 'prece', menina: true, cabelo: '#6B3E26' });
    pessoa(c, 0, 178, 0.42, 0, tt, { calma: 1, poseC: 'viva', cabelo: '#8A5A34' });
  }
  const fl = Math.exp(-d * 9) * 0.85; if (fl > 0.01) { c.fillStyle = `rgba(255,255,255,${fl})`; c.fillRect(-w / 2, 40, w, 300); }
  c.restore();
  c.fillStyle = '#C8975B'; c.beginPath(); c.roundRect(-14, -26, 28, 64, 6); c.fill();
  c.textBaseline = 'alphabetic';
  fit(c, C.nome, 0, 418, 62, w - 40, (p) => FONT.d(p), '#FFFFFF', 'center');
  c.fillStyle = 'rgba(255,255,255,0.22)'; c.beginPath(); c.roundRect(-w / 2 + 30, 446, w - 60, 66, 33); c.fill();
  fit(c, C.dias, 0, 492, 38, w - 90, (p) => FONT.u(p, 900), '#FFFFFF', 'center');
  fit(c, C.sub, 0, 568, 34, w - 50, (p) => FONT.u(p, 800), 'rgba(255,255,255,0.92)', 'center');
  c.restore();
}
function sTurmas(c, t) {
  paper(c, t, 68, LAV_BG);
  chunky(c, TU.a, 540, 180, 92, { t0: S(68.08), stag: 0.03 });
  chunky(c, TU.b, 540, 300, 104, { t0: S(68.3), stag: 0.03 });
  varal(c, 400, t, S(68.2)); varal(c, 1075, t, S(68.5));
  TU.cards.forEach((C, j) => { const [x, y] = TU_POS[j]; cardTurma(c, C, x, varalY(x, y), S(C.b), j, t); });
  if (t > S(73.7)) { const [x, y] = TU_POS[3]; heart(c, x + 175, varalY(x, y) + 70, 34, S(73.7), '#FFFFFF', true); heart(c, x - 170, varalY(x, y) + 110, 24, S(74.0), SOL, true); }
}
// =====================================================================
// 11 · VALORES (75,7–85,6 s)
// =====================================================================
const VL = {
  a: cv_('valores1', 'INVESTIMENTO'),
  tags: [
    { t: cv_('preco1Nome', 'YOGA 1x/SEMANA'), v: cv_('preco1', '105'), s: cv_('preco1Sub', 'por mês'), bg: ROXO, fg: '#FFFFFF', sub: LAV },
    { t: cv_('preco2Nome', 'YOGA 2x/SEMANA'), v: cv_('preco2', '145'), s: cv_('preco2Sub', 'por mês'), bg: '#8E45D6', fg: '#FFFFFF', sub: LAV },
    { t: cv_('preco3Nome', 'MANDALA YOGA'), v: cv_('preco3', '135'), s: cv_('preco3Sub', 'por mês · 1x/semana'), bg: '#5FA82E', fg: '#FFFFFF', sub: '#EAF6DC' },
  ],
  todas: cv_('valoresTodas', 'mesmo valor pra kids, adolescentes e adultos'),
};
const TAG_B = [76.95, 79.4, 82.3];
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
function sValores(c, t) {
  paper(c, t, 128, LAV_BG);
  chunky(c, VL.a, 540, 300, 124, { t0: S(76.4), stag: 0.025 });
  varal(c, 470, t, S(76.5)); varal(c, 1000, t, S(76.8));
  const pos = [[280, 510], [800, 510], [540, 1040]];
  VL.tags.forEach((tag, j) => tagCard(c, tag, pos[j][0], varalY(pos[j][0], pos[j][1]), S(TAG_B[j]), j));
  const dif = (+VL.tags[1].v || 0) - (+VL.tags[0].v || 0);
  if (dif > 0) selo(c, 890, 1330, S(81.0), [cv_('valoresSelo1', '2ª aula'), cv_('valoresSelo2', 'na semana:'), `+ R$ ${dif}`], 0.1, { px: 46, bg: AZUL });
  [[250, 0, 83.3], [540, 1, 83.6], [830, 2, 83.9]].forEach(([x, k, b]) => { // a família toda, mesmo preço
    if (t < S(b)) return;
    const e = popS(t, S(b), 0.4, 2.4);
    c.save(); c.translate(x, 1660); c.scale(e, e); pessoa(c, 0, 0, k === 1 ? 0.56 : 0.62, k, t, { calma: 1 }); c.restore();
  });
  pill(c, VL.todas, 540, 1490, { t0: S(84.3), px: 42, bgc: '#FFFFFF', fg: INK, kind: 'u', w: 800, maxW: 980 });
}
// =====================================================================
// 12 · CHAMADA (85,6–89 s): vem desatar esse nó
// =====================================================================
const CT = {
  a: cv_('chamada1', 'VEM DESATAR'), b: cv_('chamada2', 'ESSE NÓ'),
  zap: cv_('whatsapp', '(33) 99977-4309'), insta: cv_('instagram', '@NaturezaemCura'), end: cv_('enderecoCompleto', 'Rua da Conceição, 170 · Coqueiro'),
};
function laco(c, x, y, s, k) {
  if (k <= 0) return;
  const e = E.outBack(clamp(k), 2);
  c.save(); c.translate(x, y); c.scale(s * e, s * e);
  c.fillStyle = 'rgba(124,194,67,0.25)'; stroke(c, VERDE, 9);
  c.beginPath(); c.ellipse(-56, -16, 58, 34, -0.35, 0, TAU); c.fill(); c.stroke();
  c.beginPath(); c.ellipse(56, -16, 58, 34, 0.35, 0, TAU); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(-6, 6); c.quadraticCurveTo(-30, 40, -50, 72); c.moveTo(6, 6); c.quadraticCurveTo(30, 40, 54, 70); c.stroke();
  c.fillStyle = VERDE_D; c.beginPath(); c.arc(0, 0, 16, 0, TAU); c.fill();
  c.restore();
}
function sChamada(c, t) {
  c.fillStyle = ROXO; c.fillRect(0, 0, W, H);
  c.save(); c.globalAlpha = 0.35; paperSpots(c, t); c.restore();
  photoBlob(c, 'tata', 540, 840, 720, 640, S(85.64), { seed: 141, rot: 0.02 });
  ramo(c, 70, 1220, 360, -0.12, t, S(85.9), { seed: 1 });
  ramo(c, 1010, 1220, 360, -0.12, t, S(86.1), { flip: -1, seed: 2 });
  const [sx, sy] = shake(t, S(86.9), 14, 5);
  c.save(); c.translate(sx, sy);
  chunky(c, CT.a, 540, 250, 116, { t0: S(86.9), stag: 0.025, white: true, shadow: '#3B0C74' });
  chunky(c, CT.b, 540, 395, 140, { t0: S(87.72), stag: 0.035, white: true, shadow: '#3B0C74' });
  c.restore();
  pill(c, CT.zap, 540, 1300, { t0: S(86.04), px: 74, bgc: '#4FC244', bg2: '#2EA043', icon: ilusFn('zap') });
  pill(c, CT.insta, 540, 1430, { t0: S(86.6), px: 54, bgc: '#FFFFFF', fg: ROXO_T2, icon: iconFn('camera', LAV, ROXO) });
  pill(c, CT.end, 540, 1540, { t0: S(87.1), px: 42, bgc: LAV, fg: ROXO_T2, kind: 'u', w: 800, icon: iconFn('pin', '#FFFFFF', ROXO) });
  // o fio com o nó, que se desfaz num laço
  const u = E.inOutSine(ramp(t, S(88.0), S(88.6)));
  const ky = 1740;
  stroke(c, LAV, 10); c.beginPath(); c.moveTo(-20, ky + 10); c.quadraticCurveTo(230, ky - 20, 430, ky); c.moveTo(650, ky); c.quadraticCurveTo(850, ky - 20, W + 20, ky + 10); c.stroke();
  if (u < 1) emaranhado(c, 540, ky, 120, 1, t, 9, { lw: 10, solta: u, col: LAV });
  laco(c, 540, ky, 1.7, ramp(t, S(88.3), S(88.8)));
}
// =====================================================================
// 13 · FECHO (89–fim)
// =====================================================================
const FE = { a: cv_('fecho1', 'Te espero no tapete!'), manuscrito: cv_('manuscrito', 'Desperte sua natureza em cura'), pilula: cv_('fechoPilula', 'Yoga Kids · Adolescentes · Adultos · Mandala Yoga') };
function sFecho(c, t) {
  paper(c, t, 70, LAV_BG);
  const t0 = S(89.0);
  const br = 1 + 0.015 * Math.sin((t - t0) * 2) * clamp(t - t0 - 1);
  cantos(c, t, t0);
  lotus(c, 540, 600, 600 * br, t0);
  if (t > t0 + 0.4) {
    const u = E.outCubic(ramp(t, t0 + 0.4, t0 + 0.9));
    c.save(); c.globalAlpha = u; c.textAlign = 'center'; c.fillStyle = ROXO_L; c.font = FONT.m(118);
    c.fillText('Natureza', 540, 960 + (1 - u) * 40); c.fillText('em Cura', 540, 1075 + (1 - u) * 40);
    c.fillStyle = AZUL; c.font = FONT.m(40); c.fillText('Centro de Cuidado e Cultura', 540, 1140);
    c.restore();
  }
  chunky(c, FE.a, 540, 1310, 112, { t0: S(90.2), stag: 0.03 });
  const m0 = S(89.74);
  if (t > m0) {
    const px = 70; c.save(); c.font = FONT.s(px);
    const w = c.measureText(FE.manuscrito).width, s = Math.min(1, 940 / w), x0 = 540 - (w * s) / 2;
    const p = E.inOutSine(ramp(t, m0, m0 + 1.3));
    c.beginPath(); c.rect(x0 - 20, 1360, (w * s + 60) * p, 160); c.clip();
    c.translate(x0, 1450); c.scale(s, s); c.fillStyle = ROXO; c.fillText(FE.manuscrito, 0, 0);
    c.restore();
    const q = E.outCubic(ramp(t, m0 + 1.1, m0 + 1.8));
    stroke(c, VERDE, 7); c.beginPath(); c.moveTo(540 - 200 * q, 1490); c.quadraticCurveTo(540, 1510, 540 + 200 * q, 1490); c.stroke();
  }
  pill(c, FE.pilula, 540, 1600, { t0: S(90.9), px: 38, bgc: '#B57BEE', bg2: '#8E45D6', maxW: 980 });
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
// [início em segundos da fala, cena, transição, centro]
const SCENES = [
  [0, sGancho],
  [12.28, sBrasil, 'cut'],
  [19.7, sQuiz, 'up'],
  [30.95, sPodio, 'left'],
  [37.75, sVirada, 'up'],
  [44.6, sMandala, 'iris', 1100, 640],
  [50.55, sArte, 'cut'],
  [56.4, sNatureza, 'petal', 540, 900],
  [63.38, sThais, 'left'],
  [68.0, sTurmas, 'up'],
  [75.65, sValores, 'left'],
  [85.55, sChamada, 'cut'],
  [88.95, sFecho, 'petal', 540, 560],
];
function frame(t) {
  T = t;
  const c = ctx;
  c.save(); c.letterSpacing = '0px'; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  let k = 0; while (k + 1 < SCENES.length && t >= S(SCENES[k + 1][0]) - (SCENES[k + 1][2] === 'cut' ? 0 : TR)) k++;
  const [s0, fn, tr, cx, cy] = SCENES[k], start = S(s0);
  const prev = k > 0 ? SCENES[k - 1][1] : null;
  const irisLike = tr === 'iris' || tr === 'petal';
  if (k > 0 && irisLike && t < start + 0.1) iris(c, t, start - TR, start + 0.1, cx, cy, prev, fn, tr === 'petal');
  else if (k > 0 && t < start && tr !== 'cut') push(c, t, start - TR, start, tr, prev, fn);
  else fn(c, t);
  c.restore();
}

window.seek = (t) => frame(clamp(t, 0, DUR - 1e-6));
const FOTOS = {
  tata: 'thais_apresentando.jpg', arvore: 'kids_posturas_arvore.jpg', prece: 'thais_prece.jpg',
  adultos: 'yoga/adultos.jpg', mandalas: 'yoga/mandalas.jpg',
};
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
