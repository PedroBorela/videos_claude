// O Estúdio · Natureza em Cura · reel do estúdio por dentro. 1080×1920, 120 BPM, narração da Thaís sobre o vídeo da sala.
// Cada quadro é função pura do tempo: window.seek(t) pinta o quadro t.
// Sem transições CSS, timers ou estado entre quadros. Ruído só com semente (mulberry32).
(() => {
'use strict';
const TEMPO = window.TEMPO || { dur: 53.2, ancoras: [[0.6, 0], [104, 50.58]] };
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
// O Estúdio · tudo no tempo da fala da Thaís.
// S(s): s = segundos no áudio ORIGINAL da narração (voz/palavras.json) → tempo do filme.
// =====================================================================
const S = (s) => B(s * 2);
const NOITE = '#1B0B33', NOITE2 = '#2C1050';

// ---------- vídeo da sala: quadros 928×1664 (2× do original, nitidez e cor ajustadas), carregados sob demanda ----------
// a: 0–18,6 s do tour_estudio.mp4 · b: 27,4–36,8 s, espelhado (a Thaís no espelho, com a placa legível)
const CLIPES = { a: { n: 558, t0: 0 }, b: { n: 283, t0: 27.4 } };
const VID = new Map(), FALTA = new Set();
function vq(src, ts) {
  const C = CLIPES[src], i = clamp(Math.round((ts - C.t0) * 30), 0, C.n - 1);
  const k = `${src}_${String(i).padStart(4, '0')}`, im = VID.get(k);
  if (!im) { FALTA.add(k); return null; }
  VID.delete(k); VID.set(k, im); // LRU
  return im;
}
async function carrega(k) {
  try {
    const r = await fetch(`quadros/${k}.jpg`); if (!r.ok) return;
    VID.set(k, await createImageBitmap(await r.blob()));
    while (VID.size > 40) { const [old] = VID.keys(); VID.get(old).close?.(); VID.delete(old); }
  } catch (e) { /* sem o quadro: fica o fundo */ }
}
// desenha o quadro ts (segundos do vídeo original) cobrindo o retângulo centrado em (x, y)
function video(c, src, ts, x, y, w, h, o = {}) {
  const { zoom = 1, fx = 0.5, fy = 0.5, esc = 0, blur = 0, sat = 1, bri = 1 } = o;
  const im = vq(src, ts);
  if (!im) { c.fillStyle = NOITE2; c.fillRect(x - w / 2, y - h / 2, w, h); return; }
  const k = Math.max(w / im.width, h / im.height) * zoom, dw = im.width * k, dh = im.height * k;
  const x0 = clamp(x - fx * dw, x + w / 2 - dw, x - w / 2), y0 = clamp(y - fy * dh, y + h / 2 - dh, y - h / 2);
  const fl = [];
  if (blur) fl.push(`blur(${blur}px)`);
  if (sat !== 1) fl.push(`saturate(${sat})`);
  if (bri !== 1) fl.push(`brightness(${bri})`);
  if (fl.length) c.filter = fl.join(' ');
  c.drawImage(im, x0, y0, dw, dh);
  c.filter = 'none';
  if (esc) { c.fillStyle = `rgba(22,6,44,${esc})`; c.fillRect(x - w / 2, y - h / 2, w, h); }
}
// janela de cantos arredondados com sombra; draw(c, w, h) pinta centrado em 0,0
function janela(c, x, y, w, h, r, draw, o = {}) {
  const { rot = 0, sc = 1, sombra = 0.42, aro = null } = o;
  if (sc <= 0) return;
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(sc, sc);
  if (sombra) { c.save(); c.shadowColor = `rgba(18,4,40,${sombra})`; c.shadowBlur = 60; c.shadowOffsetY = 28; c.fillStyle = NOITE2; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, r); c.fill(); c.restore(); }
  c.save(); c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, r); c.clip(); draw(c, w, h); c.restore();
  if (aro) { c.strokeStyle = aro; c.lineWidth = 10; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, r); c.stroke(); }
  c.restore();
}
// véu escuro para o texto em cima do vídeo (em cima ou embaixo)
function veu(c, y0, y1, a = 0.72) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, 'rgba(22,6,44,0)'); g.addColorStop(1, `rgba(22,6,44,${a})`);
  c.fillStyle = g; c.fillRect(0, Math.min(y0, y1), W, Math.abs(y1 - y0));
}
// lupa: recorte em alta resolução (foto) num círculo com aro branco e um traço até o ponto
function lupa(c, key, fx, fy, frac, x, y, r, t0, o = {}) {
  if (T < t0) return;
  const { alvo = null, rotulo = '', cor = VERDE } = o;
  const e = E.outBack(ramp(T, t0, t0 + 0.42), 1.7), d = T - t0;
  if (alvo) { // traço pontilhado até o detalhe
    c.save(); c.globalAlpha = clamp(d * 4); c.setLineDash([2, 18]); stroke(c, '#FFFFFF', 9);
    c.beginPath(); c.moveTo(alvo[0], alvo[1]); c.lineTo(lerp(alvo[0], x, clamp(d * 3)), lerp(alvo[1], y, clamp(d * 3))); c.stroke(); c.setLineDash([]);
    c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(alvo[0], alvo[1], 14 * E.outBack(clamp(d * 4), 2), 0, TAU); c.fill();
    c.restore();
  }
  c.save(); c.translate(x, y + 6 * Math.sin(d * 2.2)); c.scale(e, e);
  c.shadowColor = 'rgba(18,4,40,0.45)'; c.shadowBlur = 40; c.shadowOffsetY = 20;
  c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(0, 0, r + 14, 0, TAU); c.fill(); c.shadowColor = 'transparent';
  c.save(); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.clip();
  const im = IMG[key];
  if (im) { const s = (2 * r) / (frac * im.width) * (1 + 0.04 * clamp(d / 3)); c.drawImage(im, -fx * im.width * s, -fy * im.height * s, im.width * s, im.height * s); }
  const g = c.createLinearGradient(0, -r, 0, r); g.addColorStop(0, 'rgba(255,255,255,0.28)'); g.addColorStop(0.45, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(-r, -r, 2 * r, r); // reflexo do vidro
  c.restore();
  if (rotulo) {
    c.font = FONT.d(46); const tw_ = c.measureText(rotulo).width + 56;
    c.fillStyle = cor; c.beginPath(); c.roundRect(-tw_ / 2, r - 18, tw_, 70, 35); c.fill();
    c.fillStyle = '#FFFFFF'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(rotulo, 0, r + 19);
  }
  c.restore();
}

// ---------- elementos gráficos ----------
// notificação de celular (cartão translúcido)
function notificacao(c, x, y, w, app, cor, glifo, tit, txt, t0, rot, t) {
  if (t < t0) return;
  const e = E.outBack(ramp(t, t0, t0 + 0.35), 1.5), h = 150;
  const [sx, sy] = [6 * Math.sin(t * 47 + x), 5 * Math.sin(t * 53 + y)];
  c.save(); c.translate(x + sx, lerp(y - 260, y, e) + sy); c.rotate(rot); c.globalAlpha = clamp(e * 3);
  c.shadowColor = 'rgba(0,0,0,0.45)'; c.shadowBlur = 40; c.shadowOffsetY = 18;
  c.fillStyle = 'rgba(246,243,250,0.94)'; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 36); c.fill(); c.shadowColor = 'transparent';
  const g = c.createLinearGradient(0, -40, 0, 40); g.addColorStop(0, cor[0]); g.addColorStop(1, cor[1]);
  c.fillStyle = g; c.beginPath(); c.roundRect(-w / 2 + 26, -40, 80, 80, 20); c.fill();
  icon(c, glifo, -w / 2 + 66, 0, 28, '#FFFFFF');
  c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  c.fillStyle = '#7A7287'; c.font = FONT.u(24, 800); c.fillText(app.toUpperCase(), -w / 2 + 128, -28);
  c.textAlign = 'right'; c.fillText('agora', w / 2 - 28, -28); c.textAlign = 'left';
  c.fillStyle = '#1E1530'; c.font = FONT.u(36, 900); c.fillText(tit, -w / 2 + 128, 12);
  c.fillStyle = '#4A4257'; c.font = FONT.u(30, 700); c.fillText(txt, -w / 2 + 128, 50);
  c.restore();
}
// porta de correr (duas folhas); fecha: 0 aberta → 1 fechada
function portas(c, fecha, t) {
  if (fecha <= 0) return;
  const pw = W / 2 + 6;
  [-1, 1].forEach((d) => {
    const x0 = d < 0 ? lerp(-pw, 0, fecha) : lerp(W, W / 2 - 6, fecha);
    c.save(); c.translate(x0, 0);
    const g = c.createLinearGradient(0, 0, pw, 0);
    if (d < 0) { g.addColorStop(0, '#3E1270'); g.addColorStop(1, '#6A23B5'); } else { g.addColorStop(0, '#6A23B5'); g.addColorStop(1, '#3A106A'); }
    c.fillStyle = g; c.fillRect(0, 0, pw, H);
    // almofadas da porta, em baixo-relevo
    [[90, 160, pw - 180, 760], [90, 1010, pw - 180, 760]].forEach(([px, py, w_, h_]) => {
      c.strokeStyle = 'rgba(20,4,40,0.35)'; c.lineWidth = 10; c.beginPath(); c.roundRect(px + 4, py + 4, w_, h_, 16); c.stroke();
      c.strokeStyle = 'rgba(200,160,255,0.45)'; c.lineWidth = 6; c.beginPath(); c.roundRect(px - 2, py - 2, w_, h_, 16); c.stroke();
    });
    // puxador dourado perto da junta
    const hx = d < 0 ? pw - 60 : 52;
    const gg = c.createLinearGradient(hx - 14, 0, hx + 14, 0); gg.addColorStop(0, '#B8892E'); gg.addColorStop(0.45, '#F7DC8A'); gg.addColorStop(1, '#9C7124');
    c.fillStyle = gg; c.beginPath(); c.roundRect(hx - 12, 820, 24, 280, 12); c.fill();
    c.fillStyle = 'rgba(58,17,102,0.18)'; c.fillRect(d < 0 ? pw - 8 : 0, 0, 8, H); // sombra na junta
    c.restore();
  });
  // a placa da marca no meio da porta fechada
  if (fecha > 0.97) { c.save(); c.fillStyle = '#FFFFFF'; c.shadowColor = 'rgba(0,0,0,0.35)'; c.shadowBlur = 30; c.beginPath(); c.roundRect(W / 2 - 170, 330, 340, 300, 30); c.fill(); c.restore(); lotus(c, W / 2, 470, 240, 0, true); c.fillStyle = ROXO; c.font = FONT.m(30); c.textAlign = 'center'; c.fillText('Natureza em Cura', W / 2, 600); }
  // a luz que escapa por baixo da porta
  if (fecha > 0.95) {
    const g = c.createLinearGradient(0, H - 70, 0, H); g.addColorStop(0, 'rgba(255,214,140,0)'); g.addColorStop(1, `rgba(255,214,140,${0.55 + 0.1 * Math.sin(t * 6)})`);
    c.fillStyle = g; c.fillRect(0, H - 70, W, 70);
  }
}
// alfinete de mapa em 3D, que cai e quica
function pino(c, x, y, s, t0, t) {
  if (t < t0) return;
  const d = t - t0, u = clamp(d / 0.45), queda = u < 1 ? -600 * Math.pow(1 - E.outBack(u, 2.2), 1) : 0;
  const pulso = (d * 1.2) % 1;
  c.save(); c.translate(x, y);
  // sombra no chão e onda
  c.fillStyle = `rgba(30,10,60,${0.35 * clamp(u)})`; c.beginPath(); c.ellipse(0, 0, 46 * s * (0.5 + 0.5 * u), 14 * s * (0.5 + 0.5 * u), 0, 0, TAU); c.fill();
  if (d > 0.45) { c.strokeStyle = `rgba(124,194,67,${0.7 * (1 - pulso)})`; c.lineWidth = 6; c.beginPath(); c.ellipse(0, 0, 50 * s + pulso * 130 * s, 16 * s + pulso * 40 * s, 0, 0, TAU); c.stroke(); }
  c.translate(0, queda * s); c.scale(s, s);
  const g = c.createRadialGradient(-26, -150, 10, 0, -120, 110); g.addColorStop(0, '#D7A6FF'); g.addColorStop(0.5, ROXO_L); g.addColorStop(1, '#4E1286');
  c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-30, -50, -78, -86, -78, -132); c.arc(0, -132, 78, Math.PI, 0); c.bezierCurveTo(78, -86, 30, -50, 0, 0); c.fill();
  c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(0, -134, 44, 0, TAU); c.fill();
  lotus(c, 0, -136, 64, 0, true);
  c.fillStyle = 'rgba(255,255,255,0.5)'; c.beginPath(); c.ellipse(-36, -168, 14, 26, 0.5, 0, TAU); c.fill(); // brilho
  c.restore();
}
// mapinha ilustrado do bairro
function mapa(c, w, h, t, t0) {
  c.fillStyle = '#F2ECE2'; c.fillRect(-w / 2, -h / 2, w, h);
  const r = mulberry32(51);
  c.fillStyle = '#E6DDCF'; for (let i = 0; i < 26; i++) { const bx = -w / 2 + r() * w, by = -h / 2 + r() * h; c.beginPath(); c.roundRect(bx, by, 60 + r() * 120, 40 + r() * 90, 10); c.fill(); }
  c.fillStyle = '#CFE6B8'; c.beginPath(); c.roundRect(-w / 2 + 40, h / 2 - 200, 260, 150, 30); c.fill(); // praça
  c.fillStyle = '#B9D4F5'; c.beginPath(); c.moveTo(w / 2, -h / 2 + 40); c.bezierCurveTo(w / 2 - 120, -h / 2 + 160, w / 2 - 40, -h / 2 + 300, w / 2 - 170, h / 2); c.lineTo(w / 2, h / 2); c.fill(); // rio
  const ruas = [[[-w / 2, -60], [-120, -90], [w / 2, -20]], [[-200, -h / 2], [-150, 0], [-230, h / 2]], [[60, -h / 2], [90, 40], [40, h / 2]], [[-w / 2, 170], [30, 140], [w / 2, 210]]];
  const prog = E.outCubic(ramp(t, t0, t0 + 0.8));
  ruas.forEach((p, j) => {
    for (const [col, lw] of [['#D9CDBB', 46], ['#FFFFFF', 34]]) { c.strokeStyle = col; c.lineWidth = lw * (j === 0 ? 1.15 : 1); c.lineCap = 'round'; c.beginPath(); c.moveTo(p[0][0], p[0][1]); c.quadraticCurveTo(p[1][0], p[1][1], lerp(p[0][0], p[2][0], prog), lerp(p[0][1], p[2][1], prog)); c.stroke(); }
  });
  c.save(); c.rotate(-0.06); c.fillStyle = '#8A7D6B'; c.font = FONT.u(26, 800); c.textAlign = 'center'; c.fillText(cv_('mapaRua', 'R. da Conceição'), 210, -76); c.restore();
  c.fillStyle = 'rgba(106,35,181,0.5)'; c.font = FONT.d(64); c.textAlign = 'center'; c.fillText(cv_('bairro', 'COQUEIRO'), -40, 108);
}
// almofada de meditação redonda (zafu)
function almofada(c, x, y, s, t, cor = ROXO_L) {
  c.save(); c.translate(x, y); c.scale(s, s * (1 + 0.04 * Math.sin(t * 5)));
  c.fillStyle = 'rgba(30,10,60,0.25)'; c.beginPath(); c.ellipse(0, 70, 150, 30, 0, 0, TAU); c.fill();
  const g = c.createLinearGradient(0, -20, 0, 80); g.addColorStop(0, cor); g.addColorStop(1, '#4E1286');
  c.fillStyle = g; c.beginPath(); c.ellipse(0, 30, 150, 52, 0, 0, TAU); c.fill(); c.fillRect(-150, -30, 300, 60);
  const g2 = c.createRadialGradient(-40, -60, 10, 0, -30, 170); g2.addColorStop(0, '#E2C2FF'); g2.addColorStop(1, cor);
  c.fillStyle = g2; c.beginPath(); c.ellipse(0, -30, 150, 52, 0, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(78,18,134,0.35)'; c.lineWidth = 3;
  for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; c.beginPath(); c.moveTo(Math.cos(a) * 20, -30 + Math.sin(a) * 7); c.lineTo(Math.cos(a) * 140, -30 + Math.sin(a) * 48); c.stroke(); }
  c.fillStyle = '#4E1286'; c.beginPath(); c.ellipse(0, -30, 16, 7, 0, 0, TAU); c.fill();
  c.restore();
}
// medidor de barulho: barras de LED que descem até quase zero
function medidor(c, x, y, s, nivel) {
  c.save(); c.translate(x, y); c.scale(s, s);
  const g = c.createLinearGradient(0, -130, 0, 130); g.addColorStop(0, '#4B3A66'); g.addColorStop(1, '#1E1330');
  c.fillStyle = g; c.beginPath(); c.roundRect(-110, -130, 220, 260, 36); c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.18)'; c.lineWidth = 4; c.beginPath(); c.roundRect(-104, -124, 208, 248, 32); c.stroke();
  c.fillStyle = '#0F0A1A'; c.beginPath(); c.roundRect(-80, -100, 160, 190, 18); c.fill();
  const n = 8;
  for (let i = 0; i < n; i++) {
    const on = i < Math.ceil(nivel * n), yy = 70 - i * 22, col = i < 3 ? '#7CC243' : i < 6 ? '#F6BE1A' : '#F25C54';
    c.fillStyle = on ? col : 'rgba(255,255,255,0.08)'; c.beginPath(); c.roundRect(-56, yy - 8, 112, 16, 6); c.fill();
  }
  c.fillStyle = 'rgba(255,255,255,0.08)'; c.beginPath(); c.roundRect(-80, -100, 160, 70, [18, 18, 0, 0]); c.fill(); // reflexo
  c.restore();
}
// termômetro de vidro: o líquido desce e esfria
function termometro(c, x, y, s, nivel) {
  c.save(); c.translate(x, y); c.scale(s, s);
  const cor = mixC('#F25C54', '#6FA8F5', 1 - nivel);
  c.fillStyle = 'rgba(255,255,255,0.85)'; c.beginPath(); c.roundRect(-24, -130, 48, 210, 24); c.arc(0, 96, 44, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(58,17,102,0.35)'; c.lineWidth = 4; c.beginPath(); c.roundRect(-24, -130, 48, 210, 24); c.stroke(); c.beginPath(); c.arc(0, 96, 44, -1.2, Math.PI + 1.2); c.stroke();
  c.fillStyle = cor; c.beginPath(); c.arc(0, 96, 32, 0, TAU); c.fill();
  const top = lerp(60, -110, nivel); c.beginPath(); c.roundRect(-11, top, 22, 100 - top, 11); c.fill();
  c.strokeStyle = 'rgba(58,17,102,0.4)'; c.lineWidth = 3; for (let i = 0; i < 7; i++) { const yy = -100 + i * 24; c.beginPath(); c.moveTo(28, yy); c.lineTo(i % 2 ? 40 : 48, yy); c.stroke(); }
  c.fillStyle = 'rgba(255,255,255,0.7)'; c.beginPath(); c.roundRect(-16, -120, 8, 150, 4); c.fill();
  c.restore();
}
function flocoNeve(c, x, y, r, rot, col = '#FFFFFF') {
  c.save(); c.translate(x, y); c.rotate(rot); stroke(c, col, Math.max(2, r * 0.12));
  for (let i = 0; i < 6; i++) { c.rotate(Math.PI / 3); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -r); c.moveTo(0, -r * 0.55); c.lineTo(-r * 0.25, -r * 0.78); c.moveTo(0, -r * 0.55); c.lineTo(r * 0.25, -r * 0.78); c.stroke(); }
  c.restore();
}
// velocímetro: o ponteiro sai do vermelho e desce até a lótus
function velocimetro(c, x, y, r, v, t) {
  c.save(); c.translate(x, y);
  const a0 = Math.PI * 0.8, a1 = Math.PI * 2.2;
  c.shadowColor = 'rgba(18,4,40,0.4)'; c.shadowBlur = 40; c.shadowOffsetY = 18;
  const aro = c.createLinearGradient(0, -r, 0, r); aro.addColorStop(0, '#FFFFFF'); aro.addColorStop(0.5, '#BFB3D3'); aro.addColorStop(1, '#F4EFFA');
  c.fillStyle = aro; c.beginPath(); c.arc(0, 0, r + 26, 0, TAU); c.fill(); c.shadowColor = 'transparent';
  const face = c.createRadialGradient(0, -r * 0.3, r * 0.1, 0, 0, r); face.addColorStop(0, '#3B1A66'); face.addColorStop(1, '#170828');
  c.fillStyle = face; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
  // faixa de cor: verde (devagar) → vermelho (correria)
  const segs = 40;
  for (let i = 0; i < segs; i++) { const u = i / segs, a = lerp(a0, a1, u); c.strokeStyle = mixC('#7CC243', '#F25C54', u); c.lineWidth = 22; c.beginPath(); c.arc(0, 0, r - 30, a, a + (a1 - a0) / segs + 0.01); c.stroke(); }
  c.strokeStyle = 'rgba(255,255,255,0.75)'; for (let i = 0; i <= 10; i++) { const a = lerp(a0, a1, i / 10); c.lineWidth = i % 5 ? 4 : 8; c.beginPath(); c.moveTo(Math.cos(a) * (r - 58), Math.sin(a) * (r - 58)); c.lineTo(Math.cos(a) * (r - (i % 5 ? 76 : 88)), Math.sin(a) * (r - (i % 5 ? 76 : 88))); c.stroke(); }
  lotus(c, Math.cos(a0 + 0.35) * (r - 130), Math.sin(a0 + 0.35) * (r - 130), r * 0.34, 0, true);
  ilus(c, 'tenis', Math.cos(a1 - 0.4) * (r - 130), Math.sin(a1 - 0.4) * (r - 130), r * 0.2);
  const a = lerp(a0, a1, v) + 0.02 * Math.sin(t * 30) * v;
  c.save(); c.rotate(a); c.fillStyle = '#F25C54'; c.beginPath(); c.moveTo(-18, -10); c.lineTo(r - 50, -3); c.lineTo(r - 50, 3); c.lineTo(-18, 10); c.closePath(); c.fill(); c.restore();
  const hub = c.createRadialGradient(-6, -6, 2, 0, 0, 30); hub.addColorStop(0, '#FFFFFF'); hub.addColorStop(1, '#9A8BB5');
  c.fillStyle = hub; c.beginPath(); c.arc(0, 0, 28, 0, TAU); c.fill();
  c.restore();
}
// estrelinha de 4 pontas (brilho de estrela no teto)
function brilho(c, x, y, r, a = 1, col = '#FFFFFF') {
  if (r <= 0 || a <= 0) return;
  c.save(); c.globalAlpha *= a; c.translate(x, y); c.fillStyle = col;
  c.beginPath(); c.moveTo(0, -r); c.quadraticCurveTo(0, 0, r, 0); c.quadraticCurveTo(0, 0, 0, r); c.quadraticCurveTo(0, 0, -r, 0); c.quadraticCurveTo(0, 0, 0, -r); c.fill();
  c.restore();
}
function ceuBrilhos(c, t, seed, n = 26, y1 = 1100) {
  const r = mulberry32(seed);
  for (let i = 0; i < n; i++) { const x = r() * W, y = r() * y1, ph = r() * TAU, sz = 8 + r() * 22, col = ['#FFFFFF', '#CFE8FF', '#E6D6FB', '#D8F5C0'][i % 4]; brilho(c, x, y, sz * (0.5 + 0.5 * Math.sin(t * 3 + ph)), 0.9, col); }
}
function estrelaCadente(c, t, t0, x0, y0, x1, y1) {
  const u = ramp(t, t0, t0 + 0.7); if (u <= 0 || u >= 1) return;
  const e = E.outCubic(u), x = lerp(x0, x1, e), y = lerp(y0, y1, e), tx = lerp(x0, x1, Math.max(0, e - 0.25)), ty = lerp(y0, y1, Math.max(0, e - 0.25));
  const g = c.createLinearGradient(tx, ty, x, y); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,0.95)');
  c.strokeStyle = g; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(tx, ty); c.lineTo(x, y); c.stroke();
  brilho(c, x, y, 26, 1 - u * 0.5);
}
// nota musical brilhante
function nota(c, x, y, s, rot, col) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
  const g = c.createRadialGradient(-10, -8, 2, 0, 0, 30); g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.35, col); g.addColorStop(1, mixC(col, '#2A0B4F', 0.5));
  c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, 28, 20, -0.4, 0, TAU); c.fill();
  c.fillStyle = col; c.fillRect(20, -110, 9, 108);
  c.beginPath(); c.moveTo(29, -110); c.quadraticCurveTo(70, -80, 52, -36); c.quadraticCurveTo(58, -70, 29, -78); c.fill();
  c.restore();
}
// nuvem fofa (camadas de círculos com sombra lilás)
function nuvem(c, x, y, s, seed) {
  const r = mulberry32(seed), bs = [];
  for (let i = 0; i < 9; i++) bs.push([(r() - 0.5) * 360, (r() - 0.5) * 70 - Math.abs(i - 4) * 6, 70 + r() * 70]);
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = 'rgba(120,80,180,0.25)'; bs.forEach(([bx, by, br]) => { c.beginPath(); c.arc(bx + 10, by + 26, br, 0, TAU); c.fill(); });
  bs.forEach(([bx, by, br]) => { const g = c.createRadialGradient(bx - br * 0.3, by - br * 0.4, br * 0.1, bx, by, br); g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.7, '#F4EEFF'); g.addColorStop(1, '#D9C8F5'); c.fillStyle = g; c.beginPath(); c.arc(bx, by, br, 0, TAU); c.fill(); });
  c.restore();
}
function nuvens(c, t, cobre, seed = 3) { // cobre: 0 (nada) → 1 (tela toda)
  if (cobre <= 0) return;
  const r = mulberry32(seed);
  for (let i = 0; i < 22; i++) {
    const x = r() * W, y0 = 300 + r() * 1700, dy = (1 - cobre) * (900 + r() * 700), s = 1.1 + r() * 1.3;
    nuvem(c, x + 30 * Math.sin(t * 0.7 + i), y0 + dy, s, seed * 50 + i);
  }
}
// xícara de café com pires e vapor
function xicara(c, x, y, s, t) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = 'rgba(30,10,60,0.28)'; c.beginPath(); c.ellipse(10, 112, 200, 34, 0, 0, TAU); c.fill();
  let g = c.createLinearGradient(0, 70, 0, 120); g.addColorStop(0, '#FFFFFF'); g.addColorStop(1, '#D8CCE8');
  c.fillStyle = g; c.beginPath(); c.ellipse(0, 96, 190, 36, 0, 0, TAU); c.fill();
  c.fillStyle = '#EDE5F7'; c.beginPath(); c.ellipse(0, 88, 120, 20, 0, 0, TAU); c.fill();
  c.strokeStyle = '#FFFFFF'; c.lineWidth = 26; c.beginPath(); c.ellipse(118, 6, 46, 40, 0, -1.4, 1.4); c.stroke(); // asa
  c.strokeStyle = '#D2C4E6'; c.lineWidth = 6; c.beginPath(); c.ellipse(118, 6, 58, 52, 0, -1.2, 1.2); c.stroke();
  g = c.createLinearGradient(-120, 0, 120, 0); g.addColorStop(0, '#E6DCF2'); g.addColorStop(0.35, '#FFFFFF'); g.addColorStop(1, '#CFC1E3');
  c.fillStyle = g; c.beginPath(); c.moveTo(-124, -60); c.lineTo(124, -60); c.bezierCurveTo(120, 40, 80, 92, 0, 92); c.bezierCurveTo(-80, 92, -120, 40, -124, -60); c.fill();
  c.fillStyle = ROXO_L; c.beginPath(); c.moveTo(-121, -30); c.lineTo(121, -30); c.lineTo(118, -10); c.lineTo(-118, -10); c.fill(); // faixa roxa
  c.fillStyle = '#F4EFFA'; c.beginPath(); c.ellipse(0, -60, 124, 26, 0, 0, TAU); c.fill();
  g = c.createRadialGradient(-20, -64, 4, 0, -60, 110); g.addColorStop(0, '#C89A6A'); g.addColorStop(0.6, '#7A4A2A'); g.addColorStop(1, '#4A2A16');
  c.fillStyle = g; c.beginPath(); c.ellipse(0, -60, 110, 20, 0, 0, TAU); c.fill();
  c.save(); c.translate(0, -60); c.scale(1, 0.18); heartPath(c, 46); c.fillStyle = 'rgba(245,225,200,0.9)'; c.fill(); c.restore();
  for (let i = 0; i < 3; i++) { // vapor
    const ph = t * 1.6 + i * 2.1, x0 = -50 + i * 50;
    c.strokeStyle = `rgba(255,255,255,${0.55 - i * 0.1})`; c.lineWidth = 16 - i * 3; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x0, -90); for (let k = 1; k <= 14; k++) { const yy = -90 - k * 18; c.lineTo(x0 + 24 * Math.sin(ph + k * 0.5), yy); } c.stroke();
  }
  c.restore();
}
// coração 3D brilhante
function coracao3d(c, x, y, s, col = ROXO_L) {
  c.save(); c.translate(x, y); c.scale(s, s);
  const g = c.createRadialGradient(-14, -18, 4, 0, 0, 60); g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.25, mixC(col, '#FFFFFF', 0.35)); g.addColorStop(1, mixC(col, '#2A0B4F', 0.35));
  heartPath(c, 46); c.fillStyle = g; c.fill();
  c.restore();
}
// celular com uma conversa digitada
function celular(c, x, y, s, t, o) {
  const { msg, resp, tDig, tEnv, tResp, nome } = o;
  const w = 560, h = 1120;
  c.save(); c.translate(x, y); c.scale(s, s);
  c.shadowColor = 'rgba(10,0,30,0.55)'; c.shadowBlur = 70; c.shadowOffsetY = 36;
  c.fillStyle = '#16101F'; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 76); c.fill(); c.shadowColor = 'transparent';
  c.strokeStyle = '#4B4458'; c.lineWidth = 5; c.beginPath(); c.roundRect(-w / 2 + 3, -h / 2 + 3, w - 6, h - 6, 74); c.stroke();
  const sw = w - 36, sh = h - 36;
  c.save(); c.beginPath(); c.roundRect(-sw / 2, -sh / 2, sw, sh, 60); c.clip();
  c.fillStyle = '#EFE7DD'; c.fillRect(-sw / 2, -sh / 2, sw, sh);
  c.fillStyle = 'rgba(160,140,120,0.09)'; const r = mulberry32(8); for (let i = 0; i < 40; i++) { c.beginPath(); c.arc(-sw / 2 + r() * sw, -sh / 2 + r() * sh, 6 + r() * 10, 0, TAU); c.fill(); }
  // cabeçalho
  c.fillStyle = '#1F8A70'; c.fillRect(-sw / 2, -sh / 2, sw, 190);
  c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(-sw / 2 + 92, -sh / 2 + 120, 42, 0, TAU); c.fill();
  lotus(c, -sw / 2 + 92, -sh / 2 + 122, 62, 0, true);
  c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = '#FFFFFF'; c.font = FONT.u(36, 900); c.fillText(nome, -sw / 2 + 150, -sh / 2 + 116);
  c.font = FONT.u(26, 700); c.fillStyle = 'rgba(255,255,255,0.85)'; c.fillText(t > tResp - 0.9 && t < tResp ? 'digitando…' : 'online', -sw / 2 + 150, -sh / 2 + 152);
  c.fillStyle = 'rgba(255,255,255,0.9)'; c.font = FONT.u(26, 700); c.fillText('9:41', -sw / 2 + 60, -sh / 2 + 50);
  // balões
  const bal = (txt, dir, yy, t0, extra = '') => {
    if (t < t0) return;
    const e = E.outBack(ramp(t, t0, t0 + 0.3), 1.6);
    c.font = FONT.u(34, 800); const lines = quebra(c, txt, 360); const bw = Math.max(...lines.map((l) => c.measureText(l).width)) + 60, bh = lines.length * 44 + 56;
    const bx = dir > 0 ? sw / 2 - 26 - bw : -sw / 2 + 26;
    c.save(); c.translate(bx + (dir > 0 ? bw : 0), yy); c.scale(e, e); c.translate(-(dir > 0 ? bw : 0), 0);
    c.shadowColor = 'rgba(0,0,0,0.12)'; c.shadowBlur = 6; c.shadowOffsetY = 3;
    c.fillStyle = dir > 0 ? '#D9FDD3' : '#FFFFFF'; c.beginPath(); c.roundRect(0, 0, bw, bh, 22); c.fill(); c.shadowColor = 'transparent';
    c.fillStyle = '#1E1530'; c.textAlign = 'left'; lines.forEach((l, i) => c.fillText(l, 30, 50 + i * 44));
    if (extra) { c.fillStyle = '#53BDEB'; c.font = FONT.u(24, 900); c.textAlign = 'right'; c.fillText(extra, bw - 18, bh - 14); }
    c.restore();
  };
  bal(cv_('zapBoasVindas', 'Oi! Seja bem-vinda à Natureza em Cura'), -1, -sh / 2 + 230, tDig - 0.6);
  bal(msg, 1, -sh / 2 + 400, tEnv, '✓✓');
  bal(resp, -1, -sh / 2 + 600, tResp);
  // caixa de texto com a mensagem sendo digitada
  c.fillStyle = '#FFFFFF'; c.beginPath(); c.roundRect(-sw / 2 + 20, sh / 2 - 120, sw - 140, 84, 42); c.fill();
  const n = t < tEnv ? Math.floor(msg.length * ramp(t, tDig, tEnv - 0.15)) : 0;
  c.font = FONT.u(30, 700); c.fillStyle = '#1E1530'; c.textAlign = 'left';
  let txt = msg.slice(0, n); while (c.measureText(txt).width > sw - 200 && txt.length) txt = txt.slice(1);
  c.fillText(txt || (t < tDig ? 'Mensagem' : ''), -sw / 2 + 52, sh / 2 - 68); if (!txt && t < tDig) { c.fillStyle = '#9A90A8'; c.fillText('Mensagem', -sw / 2 + 52, sh / 2 - 68); }
  if (t >= tDig && t < tEnv && Math.floor(t * 3) % 2 === 0) { c.fillStyle = '#1F8A70'; c.fillRect(-sw / 2 + 56 + c.measureText(txt).width, sh / 2 - 98, 4, 40); }
  const pr = t > tEnv - 0.12 && t < tEnv + 0.12 ? 0.86 : 1;
  c.save(); c.translate(sw / 2 - 66, sh / 2 - 78); c.scale(pr, pr); c.fillStyle = '#1F8A70'; c.beginPath(); c.arc(0, 0, 44, 0, TAU); c.fill();
  c.fillStyle = '#FFFFFF'; c.beginPath(); c.moveTo(-16, -18); c.lineTo(22, 0); c.lineTo(-16, 18); c.lineTo(-10, 0); c.closePath(); c.fill(); c.restore();
  c.restore();
  c.fillStyle = '#16101F'; c.beginPath(); c.roundRect(-70, -h / 2 + 30, 140, 36, 18); c.fill(); // ilha da câmera
  c.restore();
}
function quebra(c, s, maxW) {
  const ws = s.split(' '), out = []; let l = '';
  ws.forEach((w) => { const tl = l ? l + ' ' + w : w; if (c.measureText(tl).width > maxW && l) { out.push(l); l = w; } else l = tl; });
  if (l) out.push(l); return out;
}
// carimbo de tinta com textura
function carimbo(c, x, y, linhas, t0, t, rot = -0.14, cor = '#3F9A2A') {
  if (t < t0) return;
  const u = ramp(t, t0, t0 + 0.14), sc = lerp(2.6, 1, E.outCubic(u));
  const [sx, sy] = shake(t, t0 + 0.14, 14, 7);
  c.save(); c.translate(x + sx, y + sy); c.rotate(rot); c.scale(sc, sc); c.globalAlpha = clamp(u * 3) * 0.95;
  c.font = FONT.d(86); const w = Math.max(...linhas.map((l) => c.measureText(l).width)) + 110, h = linhas.length * 92 + 70;
  c.strokeStyle = cor; c.lineWidth = 14; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 26); c.stroke();
  c.lineWidth = 5; c.beginPath(); c.roundRect(-w / 2 + 20, -h / 2 + 20, w - 40, h - 40, 16); c.stroke();
  c.fillStyle = cor; c.textAlign = 'center'; c.textBaseline = 'middle'; linhas.forEach((l, i) => c.fillText(l, 0, (i - (linhas.length - 1) / 2) * 92 + 4));
  c.globalCompositeOperation = 'destination-out'; const r = mulberry32(99); // falhas da tinta
  for (let i = 0; i < 90; i++) { c.beginPath(); c.arc((r() - 0.5) * w, (r() - 0.5) * h, 2 + r() * 6, 0, TAU); c.fill(); }
  c.restore();
}
// lista "o que tem aqui" com checks que se desenham
function lista(c, x, y, itens, t, sc = 1) {
  const w = 940, h = 120 + Math.ceil(itens.length / 2) * 96;
  c.save(); c.translate(x, y); c.scale(sc, sc);
  c.shadowColor = 'rgba(18,4,40,0.4)'; c.shadowBlur = 50; c.shadowOffsetY = 20;
  c.fillStyle = 'rgba(255,255,255,0.95)'; c.beginPath(); c.roundRect(-w / 2, 0, w, h, 40); c.fill(); c.shadowColor = 'transparent';
  c.fillStyle = ROXO; c.font = FONT.d(44); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(cv_('listaTitulo', 'O QUE TEM AQUI'), -w / 2 + 44, 74);
  itens.forEach(([txt, t0], i) => {
    const cx = -w / 2 + 70 + (i % 2) * 450, cy = 140 + Math.floor(i / 2) * 96, on = t >= t0, u = ramp(t, t0, t0 + 0.3);
    c.fillStyle = on ? VERDE : '#EFE6FB'; c.beginPath(); c.arc(cx, cy, 30 * (on ? lerp(1.3, 1, E.outBack(u, 2)) : 1), 0, TAU); c.fill();
    if (on) { stroke(c, '#FFFFFF', 8); c.beginPath(); const p = [[-13, 0], [-3, 11], [15, -11]]; c.moveTo(cx + p[0][0], cy + p[0][1]); c.lineTo(cx + lerp(p[0][0], p[1][0], clamp(u * 2)), cy + lerp(p[0][1], p[1][1], clamp(u * 2))); if (u > 0.5) c.lineTo(cx + lerp(p[1][0], p[2][0], clamp(u * 2 - 1)), cy + lerp(p[1][1], p[2][1], clamp(u * 2 - 1))); c.stroke(); }
    c.fillStyle = on ? INK : '#B7A6CF'; c.font = FONT.u(40, 900); c.fillText(txt, cx + 50, cy + 14);
  });
  c.restore();
}
// cartão de turma: foto (ou desenho) com faixa colorida e horário
function cartaoTurma(c, C, x, y, t0, t, j) {
  if (t < t0) return;
  const d = t - t0, u = ramp(t, t0, t0 + 0.45), flip = E.outBack(u, 1.4);
  const w = 470, h = 640;
  c.save(); c.translate(x, y + (1 - E.outCubic(u)) * 120); c.rotate((j % 2 ? 0.035 : -0.035) * (1 + Math.sin(d * 2) * 0.15)); c.scale(Math.max(0.01, flip), 1);
  c.shadowColor = 'rgba(10,0,30,0.5)'; c.shadowBlur = 50; c.shadowOffsetY = 24;
  c.fillStyle = '#FFFFFF'; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 34); c.fill(); c.shadowColor = 'transparent';
  c.save(); c.beginPath(); c.roundRect(-w / 2 + 14, -h / 2 + 14, w - 28, 400, 24); c.clip();
  if (C.foto) cover(c, C.foto, 0, -h / 2 + 214, w - 28, 400, 1.06 + 0.06 * clamp(d / 4), C.foco);
  else { c.translate(0, -h / 2 + 214); C.desenho(c, w - 28, 400, d); }
  c.restore();
  c.fillStyle = C.cor; c.beginPath(); c.roundRect(-w / 2 + 14, h / 2 - 216, w - 28, 202, 24); c.fill();
  fit(c, C.nome, 0, h / 2 - 140, 58, w - 70, (p) => FONT.d(p), '#FFFFFF', 'center');
  c.fillStyle = 'rgba(255,255,255,0.24)'; c.beginPath(); c.roundRect(-w / 2 + 50, h / 2 - 104, w - 100, 66, 33); c.fill();
  icon(c, 'relogio', -w / 2 + 92, h / 2 - 71, 20, '#FFFFFF');
  fit(c, C.dias, 18, h / 2 - 58, 36, w - 170, (p) => FONT.u(p, 900), '#FFFFFF', 'center');
  c.restore();
}

// =====================================================================
// 1 · LÁ FORA (0–2,6 s da fala): o mundo não para
// =====================================================================
const FO = {
  a: cv_('fora1', 'LÁ FORA,'), b: cv_('fora2', 'O MUNDO'), c: cv_('fora3', 'NÃO PARA.'),
  notifs: [
    ['Agenda', ['#FF6B6B', '#D93A3A'], 'relogio', cv_('notif1', 'Reunião às 8h'), cv_('notif1b', 'Você está atrasado(a)')],
    ['Trânsito', ['#FFB347', '#F07D1A'], 'pin', cv_('notif2', 'Trânsito intenso'), cv_('notif2b', '+25 min no seu caminho')],
    ['Mensagens', ['#5BD97A', '#22A447'], 'zap', cv_('notif3', 'Grupo da família'), cv_('notif3b', '128 mensagens novas')],
    ['Lembrete', ['#8FA0FF', '#5560E0'], 'sino', cv_('notif4', 'Buscar as crianças'), cv_('notif4b', 'Hoje, 17h30')],
    ['Banco', ['#C79BF2', '#7A3BC8'], 'doc', cv_('notif5', 'Fatura vence hoje'), cv_('notif5b', 'Toque para pagar')],
  ],
};
const FO_T = [0.05, 0.45, 0.85, 1.3, 1.7], FO_Y = [560, 760, 960, 1160, 1360], FO_X = [520, 560, 515, 565, 530];
function cidade(c, t) { // noite de cidade: luzes desfocadas e rastros de farol
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#120822'); g.addColorStop(1, '#2A1440'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const r = mulberry32(12);
  for (let i = 0; i < 34; i++) {
    const x = r() * W, y = r() * H, rr = 40 + r() * 120, col = ['255,170,60', '255,80,80', '120,160,255', '255,230,160', '190,120,255'][i % 5], a = 0.18 + 0.18 * Math.sin(t * (2 + r() * 4) + i);
    const gg = c.createRadialGradient(x, y, 0, x, y, rr); gg.addColorStop(0, `rgba(${col},${a})`); gg.addColorStop(1, `rgba(${col},0)`); c.fillStyle = gg; c.fillRect(x - rr, y - rr, rr * 2, rr * 2);
  }
  for (let i = 0; i < 9; i++) { // rastros de farol
    const y = 300 + r() * 1400, sp = 1400 + r() * 1800, len = 200 + r() * 400, x = ((t * sp + r() * 3000) % (W + len * 2)) - len, col = i % 2 ? '255,90,80' : '255,240,210';
    const gg = c.createLinearGradient(x - len, 0, x, 0); gg.addColorStop(0, `rgba(${col},0)`); gg.addColorStop(1, `rgba(${col},0.55)`);
    c.strokeStyle = gg; c.lineWidth = 6 + r() * 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - len, y); c.lineTo(x, y); c.stroke();
  }
}
function sFora(c, t) {
  const caos = ramp(t, S(0), S(2.1));
  const [sx, sy] = [9 * caos * Math.sin(t * 61), 7 * caos * Math.sin(t * 73)];
  c.save(); c.translate(sx, sy);
  cidade(c, t);
  FO.notifs.forEach((n, i) => notificacao(c, FO_X[i], FO_Y[i], 900, n[0], n[1], n[2], n[3], n[4], S(FO_T[i]), (i % 2 ? 0.03 : -0.03), t));
  chunky(c, FO.a, 540, 250, 120, { t0: S(0.05), stag: 0.03, white: true, shadow: '#120822' });
  chunky(c, FO.b, 540, 1620, 150, { t0: S(1.12), stag: 0.03, white: true, shadow: '#120822' });
  chunky(c, FO.c, 540, 1790, 170, { t0: S(1.68), stag: 0.035, c1: '#FF8A7A', c2: '#E0344A', shadow: '#120822' });
  c.restore();
  // a porta fecha na pausa
  portas(c, E.outBack(ramp(t, S(2.24), S(2.24) + 0.32), 1.1), t);
}
// =====================================================================
// 2 · AQUI DENTRO (2,6–10 s): a porta abre para o céu estrelado; a sala; a marca; o Coqueiro
// =====================================================================
const DE = {
  a: cv_('dentro1', 'AQUI DENTRO,'), b: cv_('dentro2', 'ELE PARA.'),
  essa: cv_('natureza0', 'essa é a'), estudio: cv_('estudioPilula', 'ESTÚDIO DE YOGA'),
  end: cv_('endereco', 'Rua da Conceição, 170 · Coqueiro'),
};
// o tempo do vídeo da sala nesta cena: estrelas em câmera lenta, chicote até a placa, depois a sala
function srcDentro(t) {
  const a = S(2.9), b = S(4.95), c2 = S(5.98);
  if (t < b) return 0.15 + 0.42 * Math.max(0, t - a);
  if (t < c2) return lerp(0.15 + 0.42 * (b - a), 4.0, E.inOutCubic(ramp(t, b, c2)));
  return 4.0 + 1.05 * (t - c2);
}
function sDentro(c, t) {
  const st = srcDentro(t), zoom = 1.12 - 0.08 * ramp(t, S(2.9), S(4.9)) + 0.06 * ramp(t, S(5.98), S(10));
  video(c, 'a', st, 540, 960, W, H, { zoom, esc: t < S(4.95) ? 0.12 : 0 });
  if (t < S(5.1)) { c.save(); c.globalAlpha = 1 - ramp(t, S(4.8), S(5.1)); ceuBrilhos(c, t, 7, 22, 1300); c.restore(); }
  // texto da virada
  const sai = E.inCubic(ramp(t, S(4.85), S(5.05)));
  if (sai < 1) {
    c.save(); c.translate(-W * 1.2 * sai, 0);
    veu(c, 1050, 1920, 0.78);
    chunky(c, DE.a, 540, 1500, 120, { t0: S(3.12), stag: 0.03, white: true, shadow: '#2A0B4F' });
    chunky(c, DE.b, 540, 1690, 190, { t0: S(3.92), stag: 0.05, c1: '#C7F59A', c2: '#5FA82E', shadow: '#2A0B4F' });
    c.restore();
  }
  // a marca, o estúdio, o Coqueiro
  if (t > S(5.3)) {
    veu(c, 1100, 1920, 0.6);
    rise(c, DE.essa, 540, 1405, 50, '#FFFFFF', S(5.44), { kind: 'd', w: 600 });
    janela(c, 540, 1590, 900, 250, 40, (cc, w, h) => {
      cc.fillStyle = '#FFFFFF'; cc.fillRect(-w / 2, -h / 2, w, h);
      lotus(cc, -w / 2 + 150, 2, 190, S(5.98));
      const u = E.outCubic(ramp(T, S(6.1), S(6.5)));
      cc.globalAlpha = u; fit(cc, 'Natureza em Cura', -w / 2 + 268, -4 + (1 - u) * 20, 70, w - 300, (p) => FONT.m(p), ROXO_L, 'left');
      cc.fillStyle = AZUL; cc.font = FONT.m(30); cc.fillText('Centro de Cuidado e Cultura', -w / 2 + 272, 48);
    }, { sc: E.outBack(ramp(t, S(5.98) - 0.05, S(5.98) + 0.35), 1.5) });
    pill(c, DE.estudio, 540, 1370 - 0, { t0: S(7.48), px: 46, bgc: VERDE, bg2: '#4F8A22', icon: ilusFn('yoga') });
  }
  if (t > S(8.05)) { // o mapa do bairro, com o alfinete no endereço
    const u = E.outBack(ramp(t, S(8.1), S(8.1) + 0.45), 1.3);
    janela(c, lerp(1500, 540, u), 600, 900, 640, 44, (cc, w, h) => { mapa(cc, w, h, T, S(8.15)); pino(cc, 170, 20, 1.1, S(8.6), T); }, { rot: -0.035 * u });
    pill(c, DE.end, 540, 980, { t0: S(9.14), px: 40, bgc: '#FFFFFF', fg: ROXO_T2, icon: iconFn('pin', LAV, ROXO) });
  }
  // a porta da sala abre para o céu estrelado
  portas(c, 1 - E.inOutCubic(ramp(t, S(2.9), S(2.9) + 0.6)), t);
}
// =====================================================================
// 3 · O ESPAÇO (10–17 s): aconchegante, silencioso, climatizado, pensado pra desacelerar
// =====================================================================
const ES = {
  a: cv_('espaco1', 'ACONCHEGANTE'), b: cv_('espaco2', 'SILENCIOSO'), c: cv_('espaco3', 'CLIMATIZADO'),
  d: cv_('espaco4', 'pensado pra você'), e: cv_('espaco5', 'DESACELERAR'), um: cv_('espaco0', 'um espaço'),
};
const ES_T = [10.64, 11.94, 13.0, 14.54];
function srcEspaco(t) { // [início da fala, início no vídeo, velocidade]
  const P = [[10.0, 2.7, 0.9], [11.94, 6.0, 0.7], [13.0, 10.05, 0.55], [14.54, 7.0, 0.35]];
  let k = 0; while (k + 1 < P.length && t >= S(P[k + 1][0])) k++;
  return [P[k][1] + (t - S(P[k][0])) * P[k][2], k];
}
function sEspaco(c, t) {
  paper(c, t, 10, LAV_BG);
  const [st, k] = srcEspaco(t), dk = t - S([10.0, 11.94, 13.0, 14.54][k]);
  const pulo = Math.exp(-dk * 12) * 40;
  janela(c, 540 + (k > 0 ? pulo : 0), 640, 960, 1060, 54, (cc, w, h) => {
    video(cc, 'a', st, 0, 0, w, h, { zoom: k === 2 ? 1.25 : 1.08, fx: k === 2 ? 0.55 : 0.5, fy: k === 2 ? 0.2 : 0.5 });
    if (k === 2) { // ar frio saindo do ar-condicionado
      for (let i = 0; i < 7; i++) {
        const ph = (dk * 0.7 + i / 7) % 1, x0 = -260 + i * 80;
        cc.strokeStyle = `rgba(220,240,255,${0.55 * Math.sin(Math.PI * ph)})`; cc.lineWidth = 10; cc.lineCap = 'round';
        cc.beginPath(); for (let j = 0; j <= 10; j++) { const yy = -360 + ph * 500 + j * 22; cc.lineTo(x0 + j * 8 + 16 * Math.sin(j * 0.8 + dk * 4 + i), yy); } cc.stroke();
      }
      for (let i = 0; i < 9; i++) { const r = mulberry32(400 + i); const fy = ((dk * (60 + r() * 50)) + r() * 900) % 1000 - 500; flocoNeve(cc, (r() - 0.5) * 860, fy, 14 + r() * 16, dk * (r() - 0.5) * 2, 'rgba(255,255,255,0.85)'); }
    }
  }, { sc: E.outBack(ramp(t, S(10.3) - TR - 0.05, S(10.3) + 0.15), 1.3) });
  if (t < S(14.4)) rise(c, ES.um, 540, 1255, 46, ROXO_L, S(10.14), { kind: 'd', w: 600 });
  // três cartões com o detalhe de cada qualidade
  const fora = E.inCubic(ramp(t, S(14.4), S(14.4) + 0.35));
  const tiles = [
    [ES.a, (cc, x, y, d) => almofada(cc, x, y + 10, 0.62, d)],
    [ES.b, (cc, x, y, d) => medidor(cc, x, y, 0.62, lerp(1, 0.12, E.outCubic(clamp((d - 0.2) / 0.8))))],
    [ES.c, (cc, x, y, d) => { termometro(cc, x - 20, y, 0.6, lerp(0.9, 0.2, E.outCubic(clamp((d - 0.2) / 0.9)))); flocoNeve(cc, x + 52, y - 40, 30, d * 1.5, AZUL); }],
  ];
  if (fora < 1) tiles.forEach(([txt, draw], i) => {
    const t0 = S(ES_T[i]); if (t < t0) return;
    const e = E.outBack(ramp(t, t0, t0 + 0.4), 1.7), x = 190 + i * 350, y = 1480 + fora * 700, d = t - t0;
    c.save(); c.translate(x, y); c.scale(e, e); c.rotate((i - 1) * 0.04);
    c.shadowColor = 'rgba(58,17,102,0.28)'; c.shadowBlur = 36; c.shadowOffsetY = 16;
    c.fillStyle = '#FFFFFF'; c.beginPath(); c.roundRect(-160, -170, 320, 380, 40); c.fill(); c.shadowColor = 'transparent';
    draw(c, 0, -40, d);
    fit(c, txt, 0, 172, 42, 290, (p) => FONT.d(p), [ROXO, ROXO_T2, AZUL][i], 'center');
    c.restore();
  });
  // pensado pra você desacelerar: o velocímetro desce até a lótus
  if (t > S(14.4)) {
    const e = E.outBack(ramp(t, S(14.5), S(14.5) + 0.45), 1.4), v = lerp(0.95, 0.06, E.inOutCubic(ramp(t, S(15.3), S(16.4))));
    c.save(); c.translate(540, 1560 + (1 - e) * 600); velocimetro(c, 0, 0, 200, v, t); c.restore();
    rise(c, ES.d, 540, 1265, 46, ROXO_L, S(14.54), { kind: 'd', w: 600 });
  }
  chunky(c, ES.e, 540, 1820, 92, { t0: S(15.5), stag: 0.03, c1: '#9ED65F', c2: '#3F7A16' });
}
// =====================================================================
// 4 · O QUE TEM AQUI (17–25,4 s): tapete e almofada, céu estrelado, instrumentos, nas nuvens
// =====================================================================
const TO = {
  itens: lista_('listaItens', ['Tapete', 'Almofada', 'Céu estrelado', 'Instrumentos', 'Cantinho do café']),
  tapete: cv_('lupaTapete', 'tapete'), almofada: cv_('lupaAlmofada', 'almofada'),
  ceu: cv_('ceu1', 'CÉU ESTRELADO'), relax: cv_('ceu2', 'no relaxamento'),
  ukulele: cv_('lupaUkulele', 'ukulele'), sinos: cv_('lupaSinos', 'sinos de vento'),
  nuvens: cv_('nuvens', 'NAS NUVENS'),
};
const LI_T = [17.24, 18.24, 20.36, 22.48, 26.98];
const itensLista = () => TO.itens.slice(0, 5).map((s, i) => [s, S(LI_T[i])]);
function srcTour(t) {
  if (t < S(20.1)) return [2.45 + (t - S(16.85)) * 0.55, 1.1];
  if (t < S(22.4)) return [0.05 + (t - S(20.1)) * 0.6, 1.05];
  return [4.5 + (t - S(22.4)) * 0.6, 1.3];
}
function sTour(c, t) {
  const [st, z] = srcTour(t), ceu = t >= S(20.1) && t < S(22.4), inst = t >= S(22.4);
  video(c, 'a', st, 540, 960, W, H, { zoom: z, fx: inst ? 0.62 : 0.5, fy: inst ? 0.42 : 0.5, esc: ceu ? 0.1 : 0 });
  veu(c, 1000, 1920, 0.55);
  if (t < S(20.1)) { // detalhes em alta resolução: o tapete e a almofada
    lupa(c, 'ceu', 0.62, 0.88, 0.32, 300, 640, 210, S(17.24), { rotulo: TO.tapete, cor: ROXO_L, alvo: [500, 1180] });
    lupa(c, 'ceu', 0.76, 0.75, 0.36, 790, 460, 190, S(18.24), { rotulo: TO.almofada, cor: AZUL, alvo: [640, 1050] });
  } else if (ceu) {
    ceuBrilhos(c, t, 21, 30, 1100);
    estrelaCadente(c, t, S(20.36), 980, 120, 360, 520);
    chunky(c, TO.ceu, 540, 300, 118, { t0: S(20.18), stag: 0.03, white: true, shadow: '#2A0B4F' });
    rise(c, TO.relax, 540, 400, 54, '#FFFFFF', S(20.88), { kind: 'd', w: 600 });
    // a foto das crianças relaxando sob o céu do estúdio
    janela(c, 540, 840, 700, 560, 36, (cc, w, h) => cover(cc, 'ceu', 0, 0, w, h, 1.05 + 0.04 * clamp((T - S(20.88)) / 2), [0.5, 0.56]), { rot: -0.03, sc: E.outBack(ramp(t, S(20.88), S(20.88) + 0.4), 1.5) });
  } else { // instrumentos: notas saindo do violão e lupas no ukulele e nos sinos
    const d = t - S(22.4);
    for (let i = 0; i < 9; i++) { const r = mulberry32(700 + i), p = (d * 0.55 + r()) % 1; nota(c, 760 + (r() - 0.5) * 300 + 60 * Math.sin(d * 2 + i), 760 - p * 700, 0.9 + r() * 0.6, -0.2 + 0.3 * Math.sin(d * 3 + i), [VERDE, '#A3A8FA', '#E2C2FF', SOL][i % 4]); }
    lupa(c, 'sentados', 0.895, 0.29, 0.22, 300, 470, 190, S(22.48), { rotulo: TO.ukulele, cor: VERDE });
    lupa(c, 'sentados', 0.135, 0.305, 0.15, 760, 300, 160, S(23.04), { rotulo: TO.sinos, cor: AZUL });
  }
  lista(c, 540, 1300, itensLista(), t, E.outBack(ramp(t, S(17.08), S(17.08) + 0.4), 1.4));
  // nas nuvens: as nuvens sobem e cobrem tudo
  const cobre = E.inOutCubic(ramp(t, S(24.2), S(25.42)));
  nuvens(c, t, cobre, 3);
  if (t > S(24.62)) chunky(c, TO.nuvens, 540, 960, 140, { t0: S(24.62), stag: 0.04, c1: '#B98AF0', c2: ROXO_T2, shadow: '#FFFFFF' });
}
// =====================================================================
// 5 · CANTINHO DO CAFÉ (25,4–30,6 s)
// =====================================================================
const CA = { a: cv_('cafe1', 'CANTINHO'), b: cv_('cafe2', 'DO CAFÉ'), c: cv_('cafe3', 'pra você chegar com calma'), lupa: cv_('lupaCafe', 'cafezinho e água') };
function sCafe(c, t) {
  const st = 14.0 + (t - S(25.42)) * 0.7;
  video(c, 'a', st, 540, 960, W, H, { zoom: 1.08, fy: 0.62, bri: 1.25 });
  veu(c, 700, 0, 0.6);
  chunky(c, CA.a, 540, 250, 130, { t0: S(26.98), stag: 0.03, white: true, shadow: '#2A0B4F' });
  chunky(c, CA.b, 540, 400, 150, { t0: S(27.32), stag: 0.035, c1: '#F2C48D', c2: '#B8742E', shadow: '#2A0B4F' });
  rise(c, CA.c, 540, 500, 50, '#FFFFFF', S(27.88), { kind: 'd', w: 600 });
  const e = E.outBack(ramp(t, S(26.4), S(26.4) + 0.5), 1.4);
  xicara(c, 300, 1500 + (1 - e) * 700, 1.45, t);
  lista(c, 540, 700, itensLista(), t, 0.62 * (1 - E.inCubic(ramp(t, S(28.3), S(28.3) + 0.3))) * E.outBack(ramp(t, S(26.6), S(26.6) + 0.35), 1.5));
  // o detalhe: a cafeteira e o cantinho, numa lupa redonda do próprio vídeo
  if (t > S(28.42)) {
    const u = E.outBack(ramp(t, S(28.42), S(28.42) + 0.4), 1.6), d = t - S(28.42);
    janela(c, 760, 1180, 460, 460, 230, (cc, w, h) => video(cc, 'a', 15.0 + d * 0.25, 0, 0, w, h, { zoom: 2.1 + 0.15 * d, fx: 0.62, fy: 0.7, bri: 1.6, sat: 1.15 }), { sc: u, aro: '#FFFFFF' });
    pill(c, CA.lupa, 760, 1440, { t0: S(28.6), px: 40, bgc: '#B8742E', bg2: '#8A5220' });
  }
  nuvens(c, t, 1 - E.inOutCubic(ramp(t, S(25.42), S(25.42) + 0.8)), 3);
}
// =====================================================================
// 6 · A THAÍS (30,6–36,6 s): cada detalhe com carinho, pra receber a família
// =====================================================================
const TA = {
  sou: cv_('thais0', 'eu sou a'), nome: cv_('thaisNome', 'Thaís Campbell'), prof: cv_('thaisPilula', 'professora de yoga'),
  det: cv_('thais1', 'CADA DETALHE'), car: cv_('thais2', 'COM CARINHO'), fam: cv_('thais3', 'pra receber você e sua família'),
};
function sThais(c, t) {
  if (t < S(32.3)) { // a Thaís no espelho do estúdio
    video(c, 'b', 28.7 + (t - S(30.55)) * 0.85, 540, 960, W, H, { zoom: 1.18, fy: 0.42 });
    veu(c, 1150, 1920, 0.8);
    rise(c, TA.sou, 540, 1430, 52, '#FFFFFF', S(30.82), { kind: 'd', w: 600 });
    chunky(c, TA.nome, 540, 1590, 128, { t0: S(31.2), stag: 0.03, white: true, shadow: '#2A0B4F' });
    pill(c, TA.prof, 540, 1700, { t0: S(31.6), px: 44, bgc: VERDE, bg2: '#4F8A22' });
    return;
  }
  if (t < S(34.5)) { // os detalhes da sala, em mosaico
    paper(c, t, 33, NOITE);
    const tiles = [
      ['a', 11.1, 300, 520, -0.05, 32.36, 1.2, [0.5, 0.45]], ['a', 13.2, 780, 640, 0.04, 32.78, 1.25, [0.6, 0.35]],
      ['a', 6.4, 330, 1160, 0.03, 33.04, 1.3, [0.75, 0.3]], ['a', 0.5, 770, 1280, -0.04, 33.52, 1.1, [0.5, 0.3]],
    ];
    tiles.forEach(([src, ts, x, y, rot, b, zm, [fx, fy]]) => {
      const t0 = S(b); if (t < t0) return;
      janela(c, x, y, 420, 560, 34, (cc, w, h) => video(cc, src, ts + (t - t0) * 0.3, 0, 0, w, h, { zoom: zm, fx, fy }), { rot, sc: E.outBack(ramp(t, t0, t0 + 0.35), 1.6) });
    });
    chunky(c, TA.det, 540, 220, 110, { t0: S(32.78), stag: 0.03, white: true, shadow: '#2A0B4F' });
    chunky(c, TA.car, 540, 1720, 120, { t0: S(33.84), stag: 0.03, c1: '#E2C2FF', c2: ROXO_L, shadow: '#2A0B4F' });
    for (let i = 0; i < 10; i++) { const t0 = S(34.18) + i * 0.05; if (t < t0) continue; const r = mulberry32(900 + i), d = t - t0; coracao3d(c, 120 + r() * 840, 1900 - d * (500 + r() * 300), (0.7 + r() * 0.6) * E.outBack(clamp(d * 4), 2), [ROXO_L, VERDE, AZUL, '#E2C2FF'][i % 4]); }
    return;
  }
  // pra receber você e sua família
  paper(c, t, 35, LAV_BG);
  janela(c, 540, 820, 900, 1100, 48, (cc, w, h) => cover(cc, 'empe', 0, 0, w, h, 1.04 + 0.05 * clamp((T - S(34.5)) / 2), [0.5, 0.5]), { sc: E.outBack(ramp(t, S(34.5), S(34.5) + 0.4), 1.4), rot: 0.015 });
  polaroid(c, 'adultos', 790, 1500, 360, 250, 0.08, S(35.72), [400, 300]);
  chunky(c, TA.fam, 520, 1800, 64, { t0: S(34.78), stag: 0.015 });
  for (let i = 0; i < 6; i++) { const t0 = S(35.84) + i * 0.06; if (t < t0) continue; const r = mulberry32(950 + i), d = t - t0; coracao3d(c, 140 + r() * 800, 1500 - d * (420 + r() * 200), 0.6 + r() * 0.4, [ROXO_L, VERDE, AZUL][i % 3]); }
}
// =====================================================================
// 7 · AS TURMAS (36,6–44 s)
// =====================================================================
const TU = {
  cards: [
    { b: 37.16, nome: cv_('turma1', 'YOGA KIDS'), dias: cv_('horario1', 'SEG e QUA · 18h'), cor: '#5FA82E', foto: 'arvore', foco: [0.5, 0.62] },
    { b: 38.32, nome: cv_('turma2', 'ADOLESCENTES'), dias: cv_('horario2', 'TER e QUI · 15h'), cor: AZUL, desenho: (c, w, h, d) => cenaTeens(c, w, h, d) },
    { b: 39.94, nome: cv_('turma3', 'ADULTOS'), dias: cv_('horario3', 'TER e QUI · 19h'), cor: ROXO, foto: 'adultos', foco: [0.46, 0.62] },
    { b: 41.16, nome: cv_('turma4', 'MANDALA YOGA'), dias: cv_('horario4', 'SEXTA · 18h'), cor: ROXO_L, foto: 'mandalas', foco: [0.45, 0.62] },
  ],
  tit: cv_('turmasTitulo', 'PRA TODA A FAMÍLIA'), querida: cv_('turmasSelo', 'a tão querida!'),
};
const TU_POS = [[290, 610], [790, 640], [290, 1290], [790, 1320]];
function cenaTeens(c, w, h, d) {
  const g = c.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, '#5A2A9C'); g.addColorStop(1, ROXO); c.fillStyle = g; c.fillRect(-w / 2, -h / 2, w, h);
  c.fillStyle = 'rgba(255,255,255,0.12)'; for (let i = 0; i < 22; i++) { const r = mulberry32(300 + i); brilho(c, -w / 2 + r() * w, -h / 2 + r() * 180, 4 + r() * 6, 0.5 + 0.5 * Math.sin(d * 3 + i)); }
  c.fillStyle = '#C8975B'; c.fillRect(-w / 2, h / 2 - 70, w, 70);
  [[-140, '#7FD6C2'], [0, LAV], [140, '#A3A8FA']].forEach(([mx, col]) => { c.fillStyle = col; c.beginPath(); c.roundRect(mx - 64, h / 2 - 78, 128, 34, 10); c.fill(); });
  pessoa(c, -140, h / 2 - 150, 0.44, 2, d, { calma: 1, poseC: 'prece' });
  pessoa(c, 140, h / 2 - 150, 0.44, 2, d, { calma: 1, poseC: 'prece', menina: true, cabelo: '#6B3E26' });
  pessoa(c, 0, h / 2 - 170, 0.5, 0, d, { calma: 1, poseC: 'viva', cabelo: '#8A5A34' });
}
function sTurmas(c, t) {
  video(c, 'a', 6.2 + (t - S(36.6)) * 0.2, 540, 960, W, H, { zoom: 1.2, blur: 24, esc: 0.45, sat: 1.1 });
  chunky(c, cv_('turmasTem', 'TEM YOGA'), 540, 150, 92, { t0: S(37.0), stag: 0.03, white: true, shadow: '#2A0B4F' });
  chunky(c, TU.tit, 540, 1790, 96, { t0: S(40.8), stag: 0.03, c1: '#C7F59A', c2: '#5FA82E', shadow: '#2A0B4F' });
  // na "aula de Mandala" o cartão da sexta cresce para o centro
  const destaque = E.outBack(ramp(t, S(42.74), S(42.74) + 0.45), 1.4);
  TU.cards.forEach((C, j) => {
    if (j < 3 || destaque <= 0) return cartaoTurma(c, C, TU_POS[j][0], TU_POS[j][1], S(C.b), t, j);
    c.save(); c.fillStyle = `rgba(18,4,40,${0.45 * clamp(destaque)})`; c.fillRect(0, 0, W, H);
    const [x0, y0] = TU_POS[j], k = 1 + 0.5 * destaque;
    c.translate(lerp(x0, 540, destaque), lerp(y0, 1000, destaque)); c.scale(k, k); c.translate(-x0, -y0);
    cartaoTurma(c, C, x0, y0, S(C.b), t, j); c.restore();
  });
  if (t > S(42.14)) { // a tão querida: selo e corações em volta do cartão da mandala
    const dq = E.outBack(ramp(t, S(42.74), S(42.74) + 0.45), 1.4);
    selo(c, lerp(900, 830, dq), lerp(1030, 560, dq), S(42.14), [TU.querida], 0.12, { bg: VERDE, px: 44, padX: 28 });
    for (let i = 0; i < 7; i++) { const t0 = S(42.32) + i * 0.05, r = mulberry32(980 + i), d = t - t0; if (d < 0) continue; coracao3d(c, 790 + (r() - 0.5) * 420, 1320 - d * (380 + r() * 200), 0.55 + r() * 0.35, [ROXO_L, VERDE, AZUL][i % 3]); }
  }
}
// =====================================================================
// 8 · CHAMADA (44–49,6 s): vem conhecer de perto; WhatsApp; vaga garantida
// =====================================================================
const CH = {
  a: cv_('chamada1', 'VEM CONHECER'), b: cv_('chamada2', 'DE PERTO'),
  zap: cv_('whatsapp', '(33) 99977-4309'), msg: cv_('zapMensagem', 'Oi! Quero conhecer o estúdio e garantir minha vaga'),
  resp: cv_('zapResposta', 'Oba! Sua vaga está te esperando'), vaga: lista_('carimboVaga', ['VAGA', 'GARANTIDA']),
  fam: cv_('chamada3', 'pra você e sua família'),
};
function sChamada(c, t) {
  if (t < S(45.6)) { // a câmera entra na sala
    const u = E.inCubic(ramp(t, S(44.0), S(45.6)));
    video(c, 'a', 4.3 + (t - S(44.0)) * 0.6, 540, 960, W, H, { zoom: 1.05 + 0.75 * u, fx: 0.62, fy: 0.36 });
    veu(c, 700, 0, 0.6);
    chunky(c, CH.a, 540, 300, 130, { t0: S(44.22), stag: 0.03, white: true, shadow: '#2A0B4F' });
    chunky(c, CH.b, 540, 460, 160, { t0: S(44.68), stag: 0.04, c1: '#C7F59A', c2: '#5FA82E', shadow: '#2A0B4F' });
    return;
  }
  video(c, 'a', 6.0 + (t - S(45.6)) * 0.3, 540, 960, W, H, { zoom: 1.3, blur: 26, esc: 0.5 });
  pill(c, CH.zap, 540, 190, { t0: S(45.8), px: 72, bgc: '#2FC25B', bg2: '#1F8A70', icon: ilusFn('zap') });
  const e = E.outBack(ramp(t, S(45.7), S(45.7) + 0.5), 1.2);
  celular(c, 540, 1130 + (1 - e) * 1100, 1.0, t, { msg: CH.msg, resp: CH.resp, tDig: S(46.0), tEnv: S(47.1), tResp: S(48.2), nome: 'Natureza em Cura' });
  carimbo(c, 790, 1690, CH.vaga, S(47.28), t, -0.16, '#2E9E44');
  rise(c, CH.fam, 540, 1830, 50, '#FFFFFF', S(48.14), { kind: 'd', w: 600 });
}
// =====================================================================
// 9 · FECHO (49,6–fim): desperte sua natureza em cura
// =====================================================================
const FE = { manuscrito: cv_('manuscrito', 'Desperte sua natureza em cura'), insta: cv_('instagram', '@NaturezaemCura') };
function sFecho(c, t) {
  video(c, 'a', 0.1 + (t - S(49.62)) * 0.25, 540, 960, W, H, { zoom: 1.15, esc: 0.45 });
  ceuBrilhos(c, t, 33, 34, 1900);
  lotus(c, 540, 640, 560, S(49.7));
  const u = E.outCubic(ramp(t, S(50.5), S(50.9)));
  c.save(); c.globalAlpha = u; c.textAlign = 'center'; c.fillStyle = '#FFFFFF'; c.font = FONT.m(104);
  c.fillText('Natureza', 540, 1010 + (1 - u) * 30); c.fillText('em Cura', 540, 1120 + (1 - u) * 30);
  c.fillStyle = '#C9CCFF'; c.font = FONT.m(38); c.fillText('Centro de Cuidado e Cultura', 540, 1180);
  c.restore();
  if (t > S(49.84)) { // assinatura escrita da esquerda pra direita
    c.save(); c.font = FONT.s(62); const tw_ = c.measureText(FE.manuscrito).width, p = E.inOutSine(ramp(t, S(49.84), S(51.3)));
    c.beginPath(); c.rect(540 - tw_ / 2 - 10, 1220, (tw_ + 20) * p, 120); c.clip();
    c.fillStyle = '#E6D6FB'; c.textAlign = 'center'; c.fillText(FE.manuscrito, 540, 1300); c.restore();
  }
  pill(c, FE.insta, 540, 1450, { t0: S(51.2), px: 44, bgc: '#FFFFFF', fg: ROXO_T2, icon: iconFn('camera', LAV, ROXO) });
  pill(c, DE.end, 540, 1560, { t0: S(51.4), px: 38, bgc: LAV, fg: ROXO_T2, kind: 'u', w: 800, icon: iconFn('pin', '#FFFFFF', ROXO) });
  pill(c, CH.zap, 540, 1700, { t0: S(51.4) + 0.7, px: 56, bgc: '#2FC25B', bg2: '#1F8A70', icon: ilusFn('zap') });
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
function zoomCut(c, t, t0, t1, outFn, inFn) { // a cena de saída cresce e a nova entra pequena girando
  const e = E.inOutCubic(ramp(t, t0, t1));
  if (e < 0.5) { const k = 1 + e * 0.6; c.save(); c.translate(540, 960); c.scale(k, k); c.rotate(e * 0.08); c.translate(-540, -960); outFn(c, t); c.restore(); }
  else { const k = 1.3 - (e - 0.5) * 0.6; c.save(); c.translate(540, 960); c.scale(k, k); c.rotate(-(1 - e) * 0.08); c.translate(-540, -960); inFn(c, t); c.restore(); }
}
const TR = 0.3;
// [início em segundos da fala, cena, transição]
const SCENES = [
  [0, sFora],
  [2.6, sDentro, 'cut'],
  [10.3, sEspaco, 'zoom'],
  [16.85, sTour, 'up'],
  [25.42, sCafe, 'cut'],
  [30.55, sThais, 'left'],
  [36.6, sTurmas, 'zoom'],
  [44.0, sChamada, 'up'],
  [49.62, sFecho, 'zoom'],
];
function frame(t) {
  T = t;
  const c = ctx;
  c.save(); c.letterSpacing = '0px'; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  let k = 0; while (k + 1 < SCENES.length && t >= S(SCENES[k + 1][0]) - (SCENES[k + 1][2] === 'cut' ? 0 : TR)) k++;
  const [s0, fn, tr] = SCENES[k], start = S(s0);
  const prev = k > 0 ? SCENES[k - 1][1] : null;
  c.fillStyle = NOITE; c.fillRect(0, 0, W, H);
  if (k > 0 && tr === 'zoom' && t < start) zoomCut(c, t, start - TR, start, prev, fn);
  else if (k > 0 && t < start && tr !== 'cut') push(c, t, start - TR, start, tr, prev, fn);
  else fn(c, t);
  c.restore();
}

// render: pinta, carrega os quadros do vídeo que faltaram e pinta de novo
window.seek = async (t) => {
  const tt = clamp(t, 0, DUR - 1e-6);
  FALTA.clear(); frame(tt);
  if (FALTA.size) { await Promise.all([...FALTA].map(carrega)); FALTA.clear(); frame(tt); }
};
const FOTOS = {
  tata: 'thais_apresentando.jpg', arvore: 'kids_posturas_arvore.jpg', ceu: 'kids_ceu_estrelado.jpg', sentados: 'thais_kids_sentados.jpg',
  empe: 'thais_kids_em_pe.jpg', adultos: 'yoga/adultos.jpg', mandalas: 'yoga/mandalas.jpg',
};
window.ready = Promise.all([
  ...['700 100px Fredoka', '600 100px Fredoka', '700 40px Nunito', '800 40px Nunito', '900 40px Nunito', '400 60px Courgette', '700 60px DejaVuB'].map((f) => document.fonts.load(f, 'ÁÇÃÕÉÍÊÔ áçãõéêíô ª º°')),
  ...Object.entries(FOTOS).map(([k, f]) => loadImg(k, `fotos/${f}`)),
]).then(() => window.seek(0));

if (location.search.includes('play')) {
  document.body.classList.add('play');
  const au = new Audio('out/score.wav');
  cv.addEventListener('click', () => { au.currentTime = 0; au.play(); });
  const loop = () => { const tt = clamp(au.currentTime, 0, DUR - 1e-6); FALTA.clear(); frame(tt); FALTA.forEach((k) => carrega(k)); requestAnimationFrame(loop); };
  window.ready.then(loop);
}
})();
