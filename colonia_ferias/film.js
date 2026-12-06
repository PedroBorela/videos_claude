// Colônia de Férias com a Tia Tatá · Natureza em Cura. Reel 1080×1920, 120 BPM.
// Cada quadro é função pura do tempo: window.seek(t) pinta o quadro t.
// Sem transições CSS, timers ou estado entre quadros. Ruído só com semente (mulberry32).
(() => {
'use strict';
const TEMPO = window.TEMPO || { dur: 59, ancoras: [[0, 0], [118, 59]] }; // com a narração, render.mjs serve tempo.json
const W = 1080, H = 1920, DUR = TEMPO.dur;
// Controles do Estúdio (estudio.json → window.CONTROLES). Sem controle, vale o padrão do código.
const CTRL = window.CONTROLES || {};
const cv_ = (k, d) => (CTRL[k] === undefined || CTRL[k] === null || CTRL[k] === '' ? d : String(CTRL[k]));
const cb_ = (k, d) => (typeof CTRL[k] === 'boolean' ? CTRL[k] : d);
const lista_ = (k, d) => { const v = cv_(k, null); return v ? v.split('|').map((x) => x.trim()) : d; };

// ---------- paleta (arte da colônia) ----------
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
  mandala: [0.42, 0.42], tata: [0.5, 0.42], arvore: [0.5, 0.62], plantio: [0.52, 0.55], pintArvore: [0.47, 0.48], pintBolas: [0.5, 0.56],
  pintEspeto: [0.5, 0.5], boloPe: [0.5, 0.5], boloMesa: [0.45, 0.5], amigos: [0.5, 0.5], prece: [0.5, 0.45], sentados: [0.5, 0.68], ceu: [0.5, 0.6],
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

// =====================================================================
// 1 · GANCHO (B0–B9): tempo de tela subindo, fio de lã enrola o celular
// =====================================================================
const GH = {
  l1: lista_('gancho1', ['Não deixe seu filho', 'se perder nas telas', 'nessas férias']),
  l2: lista_('gancho2', ['Daqui a 5 ou 10 anos,', 'ele não vai lembrar', 'de nada disso…']),
  tempo: cv_('ganchoTempo', '6h47'),
  notif: lista_('ganchoNotificacoes', ['Vídeo novo pra você', 'Nova fase liberada!', '+12 curtidas', 'Desafio do dia', 'Você está aqui há 6h']),
};
const PH = { x: 540, y: 1120, w: 560, h: 1000 };
function phone(c, t) {
  const { x, y, w, h } = PH;
  const [sx, sy] = shake(t, B(5), 6, 3);
  c.save(); c.translate(x + sx, y + sy);
  c.fillStyle = 'rgba(58,17,102,0.25)'; c.beginPath(); c.roundRect(-w / 2 + 14, -h / 2 + 26, w, h, 70); c.fill();
  c.fillStyle = '#1C1029'; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 70); c.fill();
  c.fillStyle = '#251838'; c.beginPath(); c.roundRect(-w / 2 + 20, -h / 2 + 20, w - 40, h - 40, 52); c.fill();
  c.fillStyle = '#000'; c.beginPath(); c.roundRect(-60, -h / 2 + 38, 120, 30, 15); c.fill();
  // tempo de tela
  c.textAlign = 'center'; c.fillStyle = 'rgba(255,255,255,0.65)'; c.font = FONT.u(36, 700);
  c.fillText('Tempo de tela · hoje', 0, -h / 2 + 170);
  const m = t => { const [hh, mm] = GH.tempo.split('h').map((v) => +v || 0); return hh * 60 + mm; };
  const tot = m(), u = E.inOutSine(ramp(t, B(1), B(5)));
  const mins = Math.round(lerp(12, tot, u));
  c.fillStyle = '#FFFFFF'; c.font = FONT.d(150);
  c.fillText(`${Math.floor(mins / 60)}h${String(mins % 60).padStart(2, '0')}`, 0, -h / 2 + 340);
  // barras da semana
  const bars = [0.35, 0.5, 0.42, 0.65, 0.58, 0.8, 1];
  bars.forEach((v, i) => {
    const bh = 300 * v * (i === 6 ? u : 1) * E.outCubic(ramp(t, B(0.5) + i * 0.06, B(1.5) + i * 0.06));
    c.fillStyle = i === 6 ? '#FF5C8A' : '#7A5BA6';
    c.beginPath(); c.roundRect(-210 + i * 62, 300 - bh, 40, Math.max(0.1, bh), 10); c.fill();
  });
  c.fillStyle = 'rgba(255,255,255,0.5)'; c.font = FONT.u(26, 700);
  ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].forEach((d, i) => c.fillText(d, -190 + i * 62, 345));
  // notificações caindo do topo
  [2, 3, 4, 4.5, 5].forEach((b, i) => {
    const t0 = B(b); if (t < t0) return;
    const e = E.outBack(ramp(t, t0, t0 + 0.3), 1.6);
    const yy = -h / 2 + 420 + (4 - i) * 0 + i * 18 - (1 - e) * 120;
    const k = Math.min(4, [2, 3, 4, 4.5, 5].filter((bb) => B(bb) <= t).length - 1 - i);
    c.save(); c.translate(0, yy + k * 0); c.globalAlpha = clamp(e * 2) * (1 - k * 0.12);
    c.scale(1 - k * 0.04, 1 - k * 0.04); c.translate(0, -k * 26);
    c.fillStyle = 'rgba(255,255,255,0.96)'; c.beginPath(); c.roundRect(-235, -50, 470, 100, 28); c.fill();
    c.fillStyle = LA[i % LA.length]; c.beginPath(); c.roundRect(-210, -30, 60, 60, 16); c.fill();
    c.fillStyle = '#1C1029'; c.textAlign = 'left'; c.font = FONT.u(30, 800); c.fillText(GH.notif[i] || '', -132, 10, 350);
    c.restore();
  });
  c.restore();
}
function yarnWrap(c, t) { // fios cruzando o celular até cobrir
  const t0 = B(5), t1 = B(7.2), n = 70;
  const { x, y, w, h } = PH;
  c.save();
  c.beginPath(); c.roundRect(x - w / 2 - 14, y - h / 2 - 14, w + 28, h + 28, 80); c.clip();
  for (let i = 0; i < n; i++) {
    const ts = t0 + (i / n) * (t1 - t0); if (t < ts) break;
    const u = E.outCubic(ramp(t, ts, ts + 0.18));
    const r = mulberry32(i * 977 + 5);
    const ang = (r() - 0.5) * 1.3 + (i % 2 ? 0.5 : -0.5), off = (r() - 0.5) * h * 0.95;
    const dx = Math.cos(ang), dy = Math.sin(ang), L = 900;
    const ax = x - dx * L / 2 - dy * off * 0.3, ay = y + off - dy * L / 2;
    const col = LA[i % LA.length];
    c.lineCap = 'round';
    c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 30; c.beginPath(); c.moveTo(ax, ay + 4); c.lineTo(ax + dx * L * u, ay + dy * L * u + 4); c.stroke();
    c.strokeStyle = col; c.lineWidth = 26; c.beginPath(); c.moveTo(ax, ay); c.lineTo(ax + dx * L * u, ay + dy * L * u); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.25)'; c.lineWidth = 4; c.setLineDash([10, 9]); c.beginPath(); c.moveTo(ax, ay - 5); c.lineTo(ax + dx * L * u, ay + dy * L * u - 5); c.stroke(); c.setLineDash([]);
  }
  c.restore();
}
function godsEye(c, cx, cy, R, t, t0) { // mandala "olho de Deus": losangos de lã em volta das varetas
  if (t < t0) return;
  const rings = 11, grow = clamp((t - t0) / 0.55);
  const punch = 1 + (t > B(8) ? 0.18 * Math.exp(-(t - B(8)) * 7) : 0);
  c.save(); c.translate(cx, cy); c.scale(punch, punch); c.rotate(Math.PI / 4 + (t - t0) * 0.5);
  stroke(c, '#C8975B', 16);
  const sk = R * 1.25 * E.outCubic(clamp((t - t0) / 0.25));
  c.beginPath(); c.moveTo(-sk, 0); c.lineTo(sk, 0); c.moveTo(0, -sk); c.lineTo(0, sk); c.stroke();
  const shown = Math.ceil(rings * grow);
  for (let k = shown; k >= 1; k--) {
    const s = (R * k) / rings;
    c.fillStyle = LA[(k * 2) % LA.length];
    c.beginPath(); c.moveTo(0, -s); c.lineTo(s, 0); c.lineTo(0, s); c.lineTo(-s, 0); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.18)'; c.lineWidth = 3; c.stroke();
  }
  c.restore();
}
function sHook(c, t) {
  paper(c, t, 1, LAV_BG);
  // textos do topo
  if (t < B(4.2)) {
    chunky(c, GH.l1[0], 540, 250, 108, { t0: 0, stag: 0.025 });
    chunky(c, GH.l1[1] || '', 540, 380, 108, { t0: B(0.9), stag: 0.025 });
    chunky(c, GH.l1[2] || '', 540, 515, 116, { t0: B(2.9), stag: 0.03, c1: '#8FD14F', c2: VERDE_D });
  } else {
    chunky(c, GH.l2[0], 540, 250, 88, { t0: B(4.2), stag: 0.018 });
    chunky(c, GH.l2[1] || '', 540, 365, 88, { t0: B(4.6), stag: 0.018 });
    chunky(c, GH.l2[2] || '', 540, 480, 88, { t0: B(5.2), stag: 0.018 });
  }
  if (t < B(7.7)) {
    const e = 1 - E.inCubic(ramp(t, B(7.3), B(7.7)));
    c.save(); c.translate(PH.x, PH.y); c.scale(e, e); c.rotate((1 - e) * 0.8); c.translate(-PH.x, -PH.y);
    phone(c, t); yarnWrap(c, t);
    c.restore();
  }
  godsEye(c, PH.x, PH.y - 40, 380, t, B(7.4));
}
// =====================================================================
// 2 · VIRADA (B9–B16): a foto real das mandalas
// =====================================================================
const VI = { l1: cv_('virada1', '…mas vai lembrar da'), l2: cv_('virada2', '1ª mandala que fez'), l3: cv_('virada3', 'com as próprias mãos.') };
function sVirada(c, t) {
  c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
  const z = 1.12 + 0.08 * clamp((t - B(9)) / 4);
  cover(c, 'mandala', 540, 960, W, H, z, [0.4, 0.4]);
  const fl = Math.exp(-(t - B(9)) * 7) * 0.9; if (t > B(9) && fl > 0.01) { c.fillStyle = `rgba(255,255,255,${fl})`; c.fillRect(0, 0, W, H); }
  // faixa de leitura no topo
  const g = c.createLinearGradient(0, 0, 0, 760); g.addColorStop(0, 'rgba(251,248,255,0.96)'); g.addColorStop(0.75, 'rgba(251,248,255,0.85)'); g.addColorStop(1, 'rgba(251,248,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, W, 760);
  chunky(c, VI.l1, 540, 300, 66, { t0: B(9.6), stag: 0.02 });
  chunky(c, VI.l2, 540, 410, 92, { t0: B(10.4), stag: 0.03 });
  chunky(c, VI.l3, 540, 520, 76, { t0: B(11.2), stag: 0.02 });
  // círculo desenhado à mão em volta da mandala da menina + seta
  const im = IMG.mandala;
  if (im && t > B(12.5)) {
    const k = Math.max(W / im.width, H / im.height) * z, dw = im.width * k, dh = im.height * k;
    const x0 = clamp(540 - 0.4 * dw, W - dw, 0), y0 = clamp(960 - 0.4 * dh, H - dh, 0);
    const mx = x0 + 0.225 * dw, my = y0 + 0.39 * dh, R = 0.1 * dw;
    const u = E.inOutSine(ramp(t, B(12.5), B(13.5)));
    stroke(c, SOL, 12);
    c.beginPath();
    for (let j = 0; j <= 80 * u; j++) { const a = -1.2 + (j / 80) * TAU * 1.12, rr = R * (1 + 0.08 * Math.sin(j * 0.3)); const px = mx + Math.cos(a) * rr * 1.1, py = my + Math.sin(a) * rr; j ? c.lineTo(px, py) : c.moveTo(px, py); }
    c.stroke();
    dashes(c, mx + R * 0.9, my - R * 1.1, 1.1, -0.9, ramp(t, B(13.5), B(14)), SOL);
  }
}
// =====================================================================
// 3 · TÍTULO (B16–B26)
// =====================================================================
const TI = { a: cv_('titulo1', 'COLÔNIA DE'), b: cv_('titulo2', 'FÉRIAS'), tia: cv_('tituloPilula', 'com a Tia Tatá'), nome: cv_('tituloNome', 'Thaís Campbell') };
function sTitulo(c, t) {
  paper(c, t, 2);
  // "Eu sou a Thaís": foto e nome primeiro; o título entra quando ela fala "Colônia de Férias"
  photoBlob(c, 'tata', 560, 1320, 760, 690, B(16.1), { seed: 4, rot: -0.02 });
  pill(c, TI.nome, 560, 1010, { t0: B(16.9), px: 58, bgc: VERDE, rot: -0.03 });
  pill(c, TI.tia, 540, 800, { t0: B(18), px: 58, bgc: '#B57BEE', bg2: '#8E45D6' });
  leaf(c, 70, 300, 0.9, -0.5, t, E.outCubic(ramp(t, B(19.6), B(20.8))));
  leaf(c, 1010, 290, 0.9, 0.5, t, E.outCubic(ramp(t, B(19.8), B(21))));
  chunky(c, TI.a, 540, 520, 150, { t0: B(19.6), stag: 0.03 });
  chunky(c, TI.b, 540, 690, 190, { t0: B(20.3), stag: 0.04 });
  dashes(c, 95, 560, 1.1, Math.PI, ramp(t, B(20.5), B(21)));
  dashes(c, 985, 560, 1.1, 0, ramp(t, B(20.5), B(21)));
  logoLockup(c, 600, 230, 0.95, B(21));
  sun(c, 130, 1640, 0.95, t, ramp(t, B(21), B(22)));
  plane(c, t, B(20.3), B(23));
  heart(c, 180, 1110, 34, B(21.5), ROXO_L);
  heart(c, 930, 1560, 26, B(22.5), VERDE);
}
// =====================================================================
// 4 · AS PRIMEIRAS VEZES (B26–B56): 5 figurinhas de 6 batidas
// =====================================================================
const PV = [
  { a: cv_('vez1a', 'na postura da árvore…'), b: cv_('vez1b', 'sem cair!') },
  { a: cv_('vez2a', 'plantando a própria'), b: cv_('vez2b', 'plantinha') },
  { a: cv_('vez3a', 'criando a própria'), b: cv_('vez3b', 'obra de arte') },
  { a: cv_('vez4a', 'fazendo bolo'), b: cv_('vez4b', 'com os amigos') },
  { a: cv_('vez5a', 'e fazendo'), b: cv_('vez5b', 'amigos novos') },
];
const V0 = (i) => 26 + i * 6;
function vezHead(c, t, i, b0) {
  stamp(c, 270, 290, B(b0 + 1), i + 1);
  chunky(c, PV[i].a, 540, 470, 88, { t0: B(b0 + 0.3), stag: 0.018 });
  const late = i === 0 ? 3.5 : 1.2;
  chunky(c, PV[i].b, 540, 600, 116, { t0: B(b0 + late), stag: 0.03, ...(i === 0 ? { c1: '#8FD14F', c2: VERDE_D } : {}) });
}
function sprout(c, x, y, s, t0) { // brotinho crescendo
  if (T < t0) return;
  leaf(c, x, y, s, 0, T, E.outBack(ramp(T, t0, t0 + 0.5), 1.4));
}
function splatShape(c, x, y, r, seed, col, t0) {
  if (T < t0) return;
  const k = E.outBack(ramp(T, t0, t0 + 0.2), 2), rr = mulberry32(seed);
  c.save(); c.translate(x, y); c.scale(k, k); c.fillStyle = col;
  c.beginPath();
  for (let j = 0; j <= 28; j++) { const a = (j / 28) * TAU, q = r * (0.75 + rr() * 0.45) * (j % 4 === 0 ? 1.35 : 1); j ? c.lineTo(Math.cos(a) * q, Math.sin(a) * q) : c.moveTo(Math.cos(a) * q, Math.sin(a) * q); }
  c.closePath(); c.fill();
  for (let j = 0; j < 6; j++) { const a = rr() * TAU, d = r * (1.5 + rr() * 0.8); c.beginPath(); c.arc(Math.cos(a) * d, Math.sin(a) * d, r * (0.08 + rr() * 0.12), 0, TAU); c.fill(); }
  c.restore();
}
function sVez(c, t, i) {
  const b0 = V0(i);
  paper(c, t, 10 + i, i % 2 ? LAV_BG : OFF);
  if (i === 0) {
    // balança e firma
    const wob = t < B(b0 + 2) ? 0 : 0.11 * Math.sin((t - B(b0 + 2)) * 13) * Math.exp(-(t - B(b0 + 2)) * 1.7) * (t < B(b0 + 3.5) ? 1 : Math.exp(-(t - B(b0 + 3.5)) * 8));
    c.save(); c.translate(540, 1500); c.rotate(wob); c.translate(-540, -1500);
    photoBlob(c, 'arvore', 540, 1110, 880, 880, B(b0), { seed: 21 });
    c.restore();
    if (t > B(b0 + 3.5)) { dashes(c, 160, 760, 1, Math.PI + 0.5, ramp(t, B(b0 + 3.5), B(b0 + 4))); dashes(c, 920, 760, 1, -0.5, ramp(t, B(b0 + 3.5), B(b0 + 4))); }
  } else if (i === 1) {
    photoBlob(c, 'plantio', 540, 1110, 880, 900, B(b0), { seed: 22, rot: 0.02 });
    [[170, 1560, 0.9], [380, 1590, 0.7], [700, 1590, 0.75], [910, 1560, 0.95]].forEach(([x, y, s], j) => sprout(c, x, y, s, B(b0 + 2 + j * 0.5)));
  } else if (i === 2) {
    splatShape(c, 260, 1000, 150, 31, '#F6D23A', B(b0 + 0.2));
    splatShape(c, 820, 900, 130, 32, '#8A9BF2', B(b0 + 1.3));
    splatShape(c, 560, 1400, 150, 33, '#9DD95E', B(b0 + 2.4));
    polaroid(c, 'pintArvore', 300, 1060, 380, 540, -0.08, B(b0 + 0.2), [-600, 300]);
    polaroid(c, 'pintBolas', 780, 1000, 380, 540, 0.07, B(b0 + 1.3), [600, 300]);
    polaroid(c, 'pintEspeto', 540, 1300, 360, 480, -0.02, B(b0 + 2.4), [0, 900]);
  } else if (i === 3) {
    photoBlob(c, 'boloPe', 520, 1080, 860, 860, B(b0), { seed: 24, rot: -0.02 });
    polaroid(c, 'boloMesa', 800, 1420, 300, 300, 0.1, B(b0 + 2.5), [500, 200]);
    // granulado caindo
    if (t > B(b0 + 2)) {
      const r = mulberry32(77);
      for (let j = 0; j < 90; j++) {
        const x = r() * W, sp = 500 + r() * 500, ph = r(), a0 = r() * TAU, col = ['#5A3217', '#7B4A26', '#3E200E', '#E8457A', '#F2C230', '#8E3BD6'][j % 6];
        const yy = -40 + (t - B(b0 + 2) - ph * 0.6) * sp; if (yy < -40 || yy > H + 40) continue;
        c.save(); c.translate(x, yy); c.rotate(a0 + t * 4); c.fillStyle = col; c.beginPath(); c.roundRect(-11, -4, 22, 8, 4); c.fill(); c.restore();
      }
    }
  } else {
    photoBlob(c, 'amigos', 540, 1110, 880, 900, B(b0), { seed: 25 });
    [[150, 900, 40, 0], [950, 860, 34, 0.5], [130, 1480, 30, 1], [960, 1430, 44, 1.5], [540, 1610, 30, 2]].forEach(([x, y, s, d], j) => heart(c, x, y, s, B(b0 + 2 + d), j % 2 ? VERDE : ROXO_L, j % 3 === 0));
  }
  vezHead(c, t, i, b0);
}
// =====================================================================
// 5 · ÁLBUM (B56–B60)
// =====================================================================
const AL = { a: cv_('album1', 'um álbum inteiro de'), b: cv_('album2', 'primeiras vezes') };
function sAlbum(c, t) {
  paper(c, t, 30, LAV_BG);
  chunky(c, AL.a, 540, 380, 74, { t0: B(56), stag: 0.015 });
  chunky(c, AL.b, 540, 490, 100, { t0: B(56.4), stag: 0.025 });
  const keys = ['arvore', 'plantio', 'pintArvore', 'boloPe', 'amigos'];
  const pos = [[290, 820, -0.08], [780, 800, 0.07], [540, 1100, 0.02], [290, 1380, 0.06], [790, 1370, -0.07]];
  keys.forEach((k, j) => { const [x, y, r] = pos[j]; polaroid(c, k, x, y, 340, 300, r, B(56.25 + j * 0.25), [(j % 2 ? 1 : -1) * 700, 600]); });
  keys.forEach((k, j) => { const [x, y, r] = pos[j]; if (T > B(56.5 + j * 0.25)) { c.save(); c.translate(x - 130, y - 150); c.rotate(r - 0.2); c.scale(0.42, 0.42); stamp(c, 0, 0, B(56.5 + j * 0.25), j + 1, 0); c.restore(); } });
  dashes(c, 120, 300, 1, Math.PI + 0.4, ramp(t, B(58), B(58.6)));
  dashes(c, 960, 300, 1, -0.4, ramp(t, B(58), B(58.6)));
}
// =====================================================================
// 6 · VIVÊNCIAS (B60–B70)
// =====================================================================
const VV = {
  a: cv_('vivencias1', 'VIVÊNCIAS'), b: cv_('vivencias2', 'CRIATIVAS'),
  itens: lista_('vivenciasItens', ['Yoga', 'Pintura e artes', 'Plantio', 'Culinária divertida', 'Brincadeiras e cuidado']),
  fim: cv_('vivenciasFim', 'e muito carinho!'),
};
const VV_ICON = ['yoga', 'paleta', 'vaso', 'chef', 'amigos'];
const VV_FOTO = ['ceu', 'pintBolas', 'plantio', 'boloMesa', 'sentados'];
function sVivencias(c, t) {
  paper(c, t, 40);
  chunky(c, VV.a, 540, 270, 124, { t0: B(60), stag: 0.03 });
  chunky(c, VV.b, 540, 400, 124, { t0: B(60.4), stag: 0.03 });
  // foto troca a cada batida, acompanhando o item
  let idx = -1; for (let j = 0; j < 5; j++) if (t >= B(61 + j)) idx = j;
  if (idx >= 0) photoBlob(c, VV_FOTO[idx], 540, 730, 820, 500, idx === 0 ? B(61) : B(61 + idx), { seed: 41 + idx, from: idx === 0 ? 0.2 : 0.85 });
  // uma pílula por linha, em zigue-zague
  VV.itens.slice(0, 5).forEach((s_, j) => {
    const x = 540 + (j % 2 ? 70 : -70) * (j === 4 ? 0 : 1);
    pill(c, s_, x, 1095 + j * 118, { t0: B(61 + j), px: 60, bgc: '#FFFFFF', fg: INK, w: 600, icon: iconFn(VV_ICON[j], LAV, ROXO), rot: (j % 2 ? 0.025 : -0.025) });
  });
  pill(c, VV.fim, 820, 960, { t0: B(66.5), px: 48, bgc: VERDE, rot: -0.06 });
  heart(c, 990, 880, 30, B(67), ROXO_L, true);
}
// =====================================================================
// 7 · QUANDO (B70–B84): calendário, horário, idade
// =====================================================================
const QD = {
  titulo: cv_('quandoTitulo', 'QUANDO?'), mes: cv_('quandoMes', 'DEZEMBRO'),
  s1: cv_('semana1', '7 a 11 de dezembro · seg a sex'), s2: cv_('semana2', '14 a 18 de dezembro · seg a sex'),
  hora: cv_('horario', '13h às 17h30'), idade: cv_('idade', 'a partir de 4 anos'),
};
function sQuando(c, t) {
  paper(c, t, 50);
  chunky(c, QD.titulo, 540, 280, 140, { t0: B(70), stag: 0.04 });
  const cx = 540, top = 370, cw = 1000, cell = 136, rh = 100, ch = 720;
  const u = E.outBack(ramp(t, B(70.5), B(71.1)), 1.4);
  c.save(); c.translate(cx, top + ch / 2); c.scale(lerp(0.6, 1, u), lerp(0.6, 1, u)); c.globalAlpha = clamp(u * 3); c.translate(-cx, -(top + ch / 2));
  c.fillStyle = 'rgba(58,17,102,0.14)'; c.beginPath(); c.roundRect(cx - cw / 2 + 10, top + 16, cw, ch, 46); c.fill();
  c.fillStyle = '#FFFFFF'; c.beginPath(); c.roundRect(cx - cw / 2, top, cw, ch, 46); c.fill();
  c.fillStyle = ROXO; c.beginPath(); c.roundRect(cx - cw / 2, top, cw, 110, [46, 46, 0, 0]); c.fill();
  c.fillStyle = '#FFFFFF'; c.font = FONT.d(64); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(QD.mes, cx, top + 58);
  const x0 = cx - (cell * 7) / 2 + cell / 2;
  c.fillStyle = '#9B86B8'; c.font = FONT.u(36, 800);
  ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].forEach((d, i) => c.fillText(d, x0 + i * cell, top + 155));
  const first = 2; // 1º de dezembro de 2026 cai numa terça
  const on = (d) => { const list = [[7, 72], [8, 72.5], [9, 73], [10, 73.5], [11, 74], [14, 75.5], [15, 76], [16, 76.5], [17, 77], [18, 77.5]]; const f = list.find((q) => q[0] === d); return f ? B(f[1]) : null; };
  for (let d = 1; d <= 31; d++) {
    const k = d - 1 + first, col = k % 7, row = Math.floor(k / 7);
    const x = x0 + col * cell, y = top + 232 + row * rh;
    const ts = on(d);
    if (ts !== null && t > ts) {
      const e = popS(t, ts, 0.3, 2.6);
      c.fillStyle = d <= 11 ? ROXO_L : VERDE; c.beginPath(); c.arc(x, y, 46 * e, 0, TAU); c.fill();
      c.fillStyle = '#FFFFFF';
    } else c.fillStyle = d === 24 || d === 25 ? '#E8457A' : INK;
    c.font = FONT.d(48, 600); c.fillText(String(d), x, y + 2);
  }
  c.restore();
  pill(c, QD.s1, 540, 1175, { t0: B(74.5), px: 48, bgc: ROXO_L, kind: 'u', w: 800 });
  pill(c, QD.s2, 540, 1290, { t0: B(78), px: 48, bgc: VERDE, kind: 'u', w: 800 });
  // relógio girando de 13h até 17h30
  if (t > B(78.5)) {
    const e = popS(t, B(78.5), 0.35, 2.4), cx2 = 200, cy2 = 1440;
    c.save(); c.translate(cx2, cy2); c.scale(e, e);
    c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(0, 0, 74, 0, TAU); c.fill(); stroke(c, ROXO, 10); c.stroke();
    const hh = lerp(13, 17.5, E.inOutCubic(ramp(t, B(79), B(80.5))));
    const ah = ((hh % 12) / 12) * TAU - Math.PI / 2, am = ((hh % 1) * TAU) - Math.PI / 2;
    stroke(c, ROXO, 10); c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(ah) * 38, Math.sin(ah) * 38); c.stroke();
    stroke(c, '#E8457A', 7); c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(am) * 56, Math.sin(am) * 56); c.stroke();
    c.restore();
    chunky(c, QD.hora, 610, 1478, 96, { t0: B(79), stag: 0.03, maxW: 740 });
  }
  pill(c, QD.idade, 540, 1610, { t0: B(82), px: 56, bgc: '#B57BEE', bg2: '#8E45D6' });
}
// =====================================================================
// 8 · VALORES (B84–B100): etiquetas penduradas no varal de lã
// =====================================================================
const VL = {
  a: cv_('valores1', 'PLANOS E'), b: cv_('valores2', 'INVESTIMENTO'),
  tags: [
    { t: cv_('preco1Nome', 'SEMANA INTEIRA'), v: cv_('preco1', '260'), s: cv_('preco1Sub', 'por semana'), bg: ROXO, fg: '#FFFFFF', sub: LAV },
    { t: cv_('preco2Nome', 'ALUNO YOGA KIDS'), v: cv_('preco2', '230'), s: cv_('preco2Sub', 'por semana'), bg: LAV, fg: ROXO_T2, sub: ROXO },
    { t: cv_('preco3Nome', 'AS 2 SEMANAS'), v: cv_('preco3', '520'), s: cv_('preco3Sub', '7 a 18 de dez'), bg: '#8E45D6', fg: '#FFFFFF', sub: LAV },
    { t: cv_('preco4Nome', 'DIÁRIA AVULSA'), v: cv_('preco4', '60'), s: cv_('preco4Sub', 'por dia'), bg: VERDE, fg: '#FFFFFF', sub: '#F2FFE6' },
  ],
};
const TAG_B = [85, 88, 91, 94];
function tagCard(c, tag, x, y, t0, j) {
  if (T < t0) return;
  const d = T - t0;
  const drop = E.outBack(ramp(T, t0, t0 + 0.35), 1.2);
  const ang = 0.28 * Math.exp(-d * 2.6) * Math.sin(d * 9 + 0.6) * (j % 2 ? -1 : 1);
  const w = 470, h = 410;
  c.save(); c.translate(x, lerp(y - 700, y, drop)); c.rotate(ang);
  // prendedor
  c.fillStyle = '#C8975B'; c.beginPath(); c.roundRect(-14, -26, 28, 64, 6); c.fill();
  c.fillStyle = 'rgba(58,17,102,0.18)'; c.beginPath(); c.roundRect(-w / 2 + 10, 34, w, h, 34); c.fill();
  c.fillStyle = tag.bg; c.beginPath(); c.roundRect(-w / 2, 22, w, h, 34); c.fill();
  c.fillStyle = OFF; c.beginPath(); c.arc(0, 56, 12, 0, TAU); c.fill();
  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  c.fillStyle = tag.sub; c.font = FONT.u(40, 900); c.fillText(tag.t, 0, 134, w - 40);
  // número contando até o valor
  const v = +tag.v || 0, cnt = Math.round(v * E.outCubic(ramp(T, t0 + 0.15, t0 + 0.45)));
  c.fillStyle = tag.fg; c.font = FONT.d(58, 600); const rw = c.measureText('R$ ').width; c.font = FONT.d(176);
  const nw = c.measureText(String(cnt)).width, x0 = -(rw + nw) / 2;
  c.textAlign = 'left'; c.font = FONT.d(58, 600); c.fillText('R$', x0, 286); c.font = FONT.d(176); c.fillText(String(cnt), x0 + rw, 308);
  c.textAlign = 'center'; c.fillStyle = tag.sub; c.font = FONT.u(40, 800); c.fillText(tag.s, 0, 385, w - 40);
  c.restore();
  if (T > t0 + 0.45) { dashes(c, x + w / 2 - 10, y + 60, 0.7, -0.6, ramp(T, t0 + 0.45, t0 + 0.8), SOL); }
}
function varal(c, y, t, t0) { // fio de lã atravessando a tela
  const u = E.outCubic(ramp(t, t0, t0 + 0.5)); if (u <= 0) return;
  stroke(c, '#E8457A', 9);
  c.beginPath(); for (let k = 0; k <= 40; k++) { const v = k / 40; if (v > u) break; const x = lerp(-20, W + 20, v); const yy = y + 50 * Math.sin(v * Math.PI) + 3 * Math.sin(v * 40); k ? c.lineTo(x, yy) : c.moveTo(x, yy); } c.stroke();
}
function sValores(c, t) {
  paper(c, t, 60, LAV_BG);
  chunky(c, VL.a, 540, 270, 110, { t0: B(84), stag: 0.03 });
  chunky(c, VL.b, 540, 400, 120, { t0: B(84.4), stag: 0.025 });
  varal(c, 520, t, B(84.2)); varal(c, 1050, t, B(84.6));
  const pos = [[280, 560], [800, 560], [280, 1090], [800, 1090]];
  VL.tags.forEach((tag, j) => tagCard(c, tag, pos[j][0], pos[j][1] + 50 * Math.sin(((pos[j][0] + 20) / (W + 40)) * Math.PI), B(TAG_B[j]), j));
}
// =====================================================================
// 9 · CHAMADA (B100–B110)
// =====================================================================
const CT = {
  a: cv_('chamada1', 'GARANTA'), b: cv_('chamada2', 'A VAGA!'),
  zap: cv_('whatsapp', '(33) 99977-4309'), insta: cv_('instagram', '@NaturezaemCura'), end: cv_('endereco', 'Rua da Conceição, 170 · Coqueiro'),
};
function sChamada(c, t) {
  c.fillStyle = ROXO; c.fillRect(0, 0, W, H);
  // manchas mais claras sobre o roxo da parede
  c.save(); c.globalAlpha = 0.35; paperSpots(c, t); c.restore();
  const [sx, sy] = shake(t, B(100), 16, 5);
  c.save(); c.translate(sx, sy);
  chunky(c, CT.a, 540, 300, 150, { t0: B(100), stag: 0.02, white: true, shadow: '#3B0C74' });
  chunky(c, CT.b, 540, 460, 160, { t0: B(100.25), stag: 0.03, white: true, shadow: '#3B0C74' });
  c.restore();
  ramo(c, 70, 1250, 380, -0.12, t, B(101.5), { seed: 1 });
  ramo(c, 1010, 1250, 380, -0.12, t, B(101.75), { flip: -1, seed: 2 });
  ramo(c, 150, 700, 230, -0.9, t, B(102.5), { seed: 3, n: 4 });
  ramo(c, 930, 700, 230, -0.9, t, B(102.75), { flip: -1, seed: 4, n: 4 });
  photoBlob(c, 'prece', 540, 900, 760, 680, B(101), { seed: 91, rot: 0.02 });
  pill(c, CT.zap, 540, 1375, { t0: B(102), px: 74, bgc: '#4FC244', bg2: '#2EA043', icon: iconFn('zap', '#FFFFFF', '#2EA043') });
  pill(c, CT.insta, 540, 1505, { t0: B(103), px: 54, bgc: '#FFFFFF', fg: ROXO_T2, icon: iconFn('camera', LAV, ROXO) });
  pill(c, CT.end, 540, 1615, { t0: B(104), px: 42, bgc: LAV, fg: ROXO_T2, kind: 'u', w: 800, icon: iconFn('pin', '#FFFFFF', ROXO) });
}
function paperSpots(c, t) {
  c.fillStyle = '#8E45D6';
  [[-40, -60, 330, 1], [W + 60, 240, 300, 2], [-80, H - 260, 360, 3], [W + 40, H + 40, 380, 4]].forEach(([x, y, rad, j]) => {
    c.beginPath(); for (let k = 0; k <= 48; k++) { const a = (k / 48) * TAU, rr = rad * (1 + 0.08 * Math.sin(3 * a + j + t * 0.8)); const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr; k ? c.lineTo(px, py) : c.moveTo(px, py); } c.fill();
  });
}
// =====================================================================
// 10 · FECHO (B110–fim): lótus, "Esperamos vocês!", manuscrito
// =====================================================================
const FE = { a: cv_('fecho1', 'Esperamos vocês!'), manuscrito: cv_('manuscrito', 'Desperte sua natureza em cura'), pilula: cv_('fechoPilula', 'Colônia de Férias com a Tia Tatá') };
function sFecho(c, t) {
  paper(c, t, 70, LAV_BG);
  const br = 1 + 0.015 * Math.sin((t - B(112)) * 2) * clamp(t - B(112));
  cantos(c, t, B(110));
  lotus(c, 540, 600, 600 * br, B(110));
  // logotipo em DejaVu Bold (como no cartão)
  if (t > B(111)) {
    const u = E.outCubic(ramp(t, B(111), B(111.5)));
    c.save(); c.globalAlpha = u; c.textAlign = 'center'; c.fillStyle = ROXO_L; c.font = FONT.m(118);
    c.fillText('Natureza', 540, 960 + (1 - u) * 40); c.fillText('em Cura', 540, 1075 + (1 - u) * 40);
    c.fillStyle = AZUL; c.font = FONT.m(40); c.fillText('Centro de Cuidado e Cultura', 540, 1140);
    c.restore();
  }
  chunky(c, FE.a, 540, 1310, 120, { t0: B(112), stag: 0.03 });
  if (t > B(113)) {
    const px = 70; c.save(); c.font = FONT.s(px);
    const w = c.measureText(FE.manuscrito).width, s = Math.min(1, 940 / w), x0 = 540 - (w * s) / 2;
    const p = E.inOutSine(ramp(t, B(113), B(115)));
    c.beginPath(); c.rect(x0 - 20, 1360, (w * s + 60) * p, 160); c.clip();
    c.translate(x0, 1450); c.scale(s, s); c.fillStyle = ROXO; c.fillText(FE.manuscrito, 0, 0);
    c.restore();
    stroke(c, VERDE, 7); c.beginPath(); c.moveTo(540 - 200 * E.outCubic(ramp(t, B(114.5), B(115.5))), 1490); c.quadraticCurveTo(540, 1510, 540 + 200 * E.outCubic(ramp(t, B(114.5), B(115.5))), 1490); c.stroke();
  }
  pill(c, FE.pilula, 540, 1600, { t0: B(114), px: 44, bgc: '#B57BEE', bg2: '#8E45D6' });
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
const TR = 0.32; // duração das transições
const SCENES = [
  [0, (c, t) => sHook(c, t)],
  [9, (c, t) => sVirada(c, t), 'iris'],
  [16, (c, t) => sTitulo(c, t), 'up'],
  ...[0, 1, 2, 3, 4].map((i) => [V0(i), (c, t) => sVez(c, t, i), 'left']),
  [56, (c, t) => sAlbum(c, t), 'left'],
  [60, (c, t) => sVivencias(c, t), 'up'],
  [70, (c, t) => sQuando(c, t), 'left'],
  [84, (c, t) => sValores(c, t), 'up'],
  [100, (c, t) => sChamada(c, t), 'cut'],
  [110, (c, t) => sFecho(c, t), 'petal'],
];
function frame(t) {
  T = t;
  const c = ctx;
  c.save(); c.letterSpacing = '0px'; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  let k = 0; while (k + 1 < SCENES.length && t >= B(SCENES[k + 1][0]) - (SCENES[k + 1][2] === 'cut' ? 0 : TR)) k++;
  const [b0, fn, tr] = SCENES[k], start = B(b0);
  if (k > 0 && t < start && tr !== 'cut') {
    const prev = SCENES[k - 1][1];
    if (tr === 'iris') iris(c, t, start - TR, start + 0.1, PH.x, PH.y - 40, prev, fn);
    else if (tr === 'petal') iris(c, t, start - TR, start + 0.1, 540, 560, prev, fn, true);
    else push(c, t, start - TR, start, tr, prev, fn);
  } else if (k > 0 && tr === 'iris' && t < start + 0.1) iris(c, t, start - TR, start + 0.1, PH.x, PH.y - 40, SCENES[k - 1][1], fn);
  else if (k > 0 && tr === 'petal' && t < start + 0.1) iris(c, t, start - TR, start + 0.1, 540, 560, SCENES[k - 1][1], fn, true);
  else fn(c, t);
  c.restore();
}

window.seek = (t) => frame(clamp(t, 0, DUR - 1e-6));
const FOTOS = {
  mandala: 'mandala_criancas_novelos.jpg', tata: 'thais_apresentando.jpg', arvore: 'kids_posturas_arvore.jpg', plantio: 'plantio_thais_kids.jpg',
  pintArvore: 'pintura_arvore.jpg', pintBolas: 'pintura_bolinhas.jpg', pintEspeto: 'pintura_espetinho.jpg', boloPe: 'bolo_kids_em_pe.jpg',
  boloMesa: 'bolo_kids_mesa.jpg', amigos: 'thais_kids_em_pe.jpg', prece: 'thais_prece.jpg', sentados: 'thais_kids_sentados.jpg', ceu: 'kids_ceu_estrelado.jpg',
};
window.ready = Promise.all([
  ...['700 100px Fredoka', '600 100px Fredoka', '700 40px Nunito', '800 40px Nunito', '900 40px Nunito', '400 60px Courgette', '700 60px DejaVuB'].map((f) => document.fonts.load(f, 'ÁÇÃÕÉÍÊÔ áçãõéêíô ª')),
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
