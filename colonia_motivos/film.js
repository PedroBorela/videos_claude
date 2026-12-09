// Colônia de Férias da Tia Tatá · 5 motivos · Natureza em Cura. Reel 1080×1920: "o relatório de tempo de tela".
// Cada quadro é função pura do tempo: window.seek(t) pinta o quadro t.
// Sem transições CSS, timers ou estado entre quadros. Ruído só com semente (mulberry32).
(() => {
'use strict';
// falas.json (tools/alinhar.py): início e fim de cada frase e o tempo de cada palavra do roteiro, no áudio editado
const FALAS = window.FALAS || [];
const DUR = (FALAS.length ? FALAS[FALAS.length - 1].t1 : 55) + 2.4;
const W = 1080, H = 1920;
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

// F(i): início da frase i · Fe(i): fim · Wd(i, 'palavra', n): início da n-ésima 'palavra' (sem acento) na frase i
const FM = Object.fromEntries(FALAS.map((f, j) => [f.n ?? j, f])); // falas por número (0–11) ou nome (m1, m2, t1 na abertura alternativa)
const ABERTURA = FM.m1 ? FM.m1.abertura : 0;
const F = (i) => (FM[i] ? FM[i].t0 : 0);
const Fe = (i) => (FM[i] ? FM[i].t1 : 0);
const Wd = (i, w, n = 1) => { const f = FM[i]; if (!f) return 0; let k = 0; for (const [tk, s] of f.w) if (tk === w && ++k === n) return s; return f.t0; };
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
const NOITE = '#1B0B33', NOITE2 = '#2C1050';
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

// =====================================================================
// O mundo da tela (frio) e o celular que vira o fio da história
// =====================================================================
const FRIO = { bg: '#0D0B14', card: '#1A1724', linha: '#2A2638', txt: '#ECE9F2', sub: '#8C87A0', barra: '#5B6788', alerta: '#F25C54' };
const hm = (m) => { m = Math.max(0, Math.round(m)); return `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`; };
const APPS = lista_('relatorioApps', ['Vídeos curtos · 2h58', 'Jogos · 1h52', 'Redes sociais · 1h17', 'Mensagens · 0h40']);
const BARRAS = [0.42, 0.55, 0.5, 0.68, 0.74, 0.88, 1.0];
// a tela do relatório de tempo de tela (desenhada em 1080×1920)
function telaRelatorio(c, t, o = {}) {
  const { conta = 1, limite = 0, alerta = 0 } = o;
  c.fillStyle = FRIO.bg; c.fillRect(0, 0, W, H);
  c.fillStyle = FRIO.txt; c.font = FONT.u(34, 800); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText('9:41', 70, 78);
  c.textAlign = 'right'; c.fillText('▮▮▮  100%', W - 70, 78);
  c.textAlign = 'left'; c.fillStyle = '#6F7CF0'; c.font = FONT.u(38, 800); c.fillText('‹ Ajustes', 56, 170);
  c.fillStyle = FRIO.txt; c.font = FONT.u(88, 900); c.fillText(cv_('relatorioTitulo', 'Tempo de tela'), 56, 290);
  c.fillStyle = FRIO.sub; c.font = FONT.u(36, 800); c.fillText(cv_('relatorioSub', 'MÉDIA DIÁRIA · FÉRIAS'), 56, 380);
  // o número grande
  const min = 407 * conta;
  c.fillStyle = mixC(FRIO.txt, FRIO.alerta, alerta); c.font = FONT.u(190, 900); c.fillText(hm(min), 48, 560);
  if (conta >= 1) { c.fillStyle = FRIO.alerta; c.font = FONT.u(40, 900); c.fillText(cv_('relatorioAlta', '▲ 38% em relação à semana passada'), 56, 640); }
  // gráfico da semana
  const gx = 56, gy = 1010, gw = W - 112, gh = 300, bw = 92;
  c.strokeStyle = FRIO.linha; c.lineWidth = 3; for (let k = 0; k <= 3; k++) { c.beginPath(); c.moveTo(gx, gy - (k * gh) / 3); c.lineTo(gx + gw, gy - (k * gh) / 3); c.stroke(); }
  ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].forEach((d, i) => {
    const x = gx + 30 + i * ((gw - 60 - bw) / 6), hh = gh * BARRAS[i] * E.outCubic(clamp(conta * 1.15 - i * 0.05));
    const g = c.createLinearGradient(0, gy - hh, 0, gy); g.addColorStop(0, limite > 0.5 ? VERDE : i === 6 ? FRIO.alerta : '#7E8BB0'); g.addColorStop(1, limite > 0.5 ? VERDE_D : FRIO.barra);
    c.fillStyle = g; c.beginPath(); c.roundRect(x, gy - hh, bw, hh, [14, 14, 0, 0]); c.fill();
    c.fillStyle = FRIO.sub; c.font = FONT.u(32, 800); c.textAlign = 'center'; c.fillText(d, x + bw / 2, gy + 50);
  });
  c.textAlign = 'left';
  // apps mais usados
  c.fillStyle = FRIO.card; c.beginPath(); c.roundRect(40, 1120, W - 80, 430, 40); c.fill();
  c.fillStyle = FRIO.sub; c.font = FONT.u(32, 900); c.fillText(cv_('relatorioMaisUsados', 'MAIS USADOS'), 84, 1190);
  APPS.slice(0, 4).forEach((a, i) => {
    const [nome, tempo] = a.split('·').map((x) => x.trim()), y = 1270 + i * 80;
    c.fillStyle = ['#6F7CF0', '#AC62EA', '#4E8FD9', '#5BB98C'][i]; c.beginPath(); c.roundRect(84, y - 42, 56, 56, 14); c.fill();
    c.fillStyle = FRIO.txt; c.font = FONT.u(40, 800); c.fillText(nome, 168, y);
    c.fillStyle = FRIO.sub; c.textAlign = 'right'; c.fillText(tempo || '', W - 84, y); c.textAlign = 'left';
  });
  // botão "limitar" (a Thaís aperta)
  const on = E.outBack(clamp(limite), 1.5);
  c.fillStyle = FRIO.card; c.beginPath(); c.roundRect(40, 1600, W - 80, 170, 40); c.fill();
  c.fillStyle = FRIO.txt; c.font = FONT.u(46, 900); c.fillText(cv_('relatorioLimitar', 'Limitar tempo de tela'), 84, 1700);
  c.fillStyle = mixC('#3A364A', '#34C759', clamp(limite)); c.beginPath(); c.roundRect(W - 250, 1642, 170, 92, 46); c.fill();
  c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(W - 204 + 78 * on, 1688, 40, 0, TAU); c.fill();
}
// feed frio: cartões de vídeo rolando sem parar
function telaFeed(c, t, vel = 1) {
  c.fillStyle = FRIO.bg; c.fillRect(0, 0, W, H);
  const off = (t * 900 * vel) % 620;
  for (let k = -1; k < 5; k++) {
    const y = 140 + k * 620 - off + 620;
    c.fillStyle = FRIO.card; c.beginPath(); c.roundRect(40, y, W - 80, 560, 40); c.fill();
    c.fillStyle = '#23202F'; c.beginPath(); c.roundRect(40, y, W - 80, 420, [40, 40, 0, 0]); c.fill();
    c.fillStyle = 'rgba(236,233,242,0.25)'; c.beginPath(); c.moveTo(500, y + 160); c.lineTo(600, y + 210); c.lineTo(500, y + 260); c.closePath(); c.fill();
    c.fillStyle = FRIO.linha; c.beginPath(); c.roundRect(80, y + 450, 600, 30, 15); c.fill(); c.beginPath(); c.roundRect(80, y + 500, 380, 26, 13); c.fill();
  }
  c.fillStyle = FRIO.bg; c.fillRect(0, 0, W, 110);
  c.fillStyle = FRIO.txt; c.font = FONT.u(34, 800); c.textAlign = 'left'; c.fillText('9:41', 70, 78);
}
// galeria "Memórias": a tela acende com as fotos das férias
const GAL = ['plantio', 'bolo', 'arvore', 'bolinhas', 'kids', 'mandala', 'espetinho', 'bolomesa', 'sentados'];
function telaGaleria(c, t, t0) {
  c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, W, H);
  c.fillStyle = INK; c.font = FONT.u(34, 800); c.textAlign = 'left'; c.fillText('9:41', 70, 78);
  c.font = FONT.u(84, 900); c.fillText(cv_('galeriaTitulo', 'Memórias'), 56, 250);
  c.fillStyle = '#8A7AA6'; c.font = FONT.u(40, 800); c.fillText(cv_('galeriaSub', 'Férias 2026 · com a Tia Tatá'), 56, 320);
  const cw = (W - 112 - 24) / 3;
  GAL.forEach((k, i) => {
    const x = 56 + (i % 3) * (cw + 12), y = 380 + Math.floor(i / 3) * (cw * 1.3 + 12), u = E.outBack(ramp(t, t0 + i * 0.05, t0 + i * 0.05 + 0.3), 1.6);
    if (u <= 0) return;
    c.save(); c.translate(x + cw / 2, y + cw * 0.65); c.scale(u, u);
    c.beginPath(); c.roundRect(-cw / 2, -cw * 0.65, cw, cw * 1.3, 18); c.clip(); cover(c, k, 0, 0, cw, cw * 1.3); c.restore();
  });
}
// o celular (tela 1080×1920 em escala s): draw(c) pinta a tela em coordenadas de tela cheia
function fone(c, x, y, s, rot, draw, o = {}) {
  const { apagada = 0 } = o;
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
  if (s < 0.98) { c.shadowColor = 'rgba(20,6,40,0.5)'; c.shadowBlur = 120; c.shadowOffsetY = 60; }
  c.fillStyle = '#17121F'; c.beginPath(); c.roundRect(-590, -1010, 1180, 2020, 150); c.fill(); c.shadowColor = 'transparent';
  c.strokeStyle = '#5A5268'; c.lineWidth = 8; c.beginPath(); c.roundRect(-584, -1004, 1168, 2008, 146); c.stroke();
  c.save(); c.beginPath(); c.roundRect(-540, -960, 1080, 1920, 110); c.clip(); c.translate(-540, -960); draw(c);
  if (apagada > 0) { c.fillStyle = `rgba(5,3,10,${apagada})`; c.fillRect(0, 0, W, H); }
  c.restore();
  c.fillStyle = '#17121F'; c.beginPath(); c.roundRect(-130, -925, 260, 70, 35); c.fill(); // ilha
  c.fillStyle = 'rgba(255,255,255,0.06)'; c.beginPath(); c.moveTo(-540, -960); c.lineTo(200, -960); c.lineTo(-540, 300); c.closePath(); c.fill(); // reflexo do vidro
  c.restore();
}
// placar do tempo de tela (cartão escuro no topo)
const CONTA = [[0, 407], [1, 320], [2, 245], [3, 150], [4, 60], [5, 0]];
function placar(c, t, x, y, minutos, t0, cai) {
  const e = E.outBack(ramp(t, t0, t0 + 0.4), 1.5); if (e <= 0) return;
  c.save(); c.translate(x, y); c.scale(e, e);
  c.shadowColor = 'rgba(20,6,40,0.45)'; c.shadowBlur = 40; c.shadowOffsetY = 16;
  c.fillStyle = FRIO.bg; c.beginPath(); c.roundRect(-430, -95, 860, 190, 46); c.fill(); c.shadowColor = 'transparent';
  c.fillStyle = FRIO.sub; c.font = FONT.u(34, 900); c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  c.fillText(cv_('placarRotulo', 'TEMPO DE TELA'), -380, -14); c.fillText(cv_('placarRotulo2', 'POR DIA'), -380, 34);
  const verde = clamp(1 - minutos / 407);
  c.fillStyle = mixC(FRIO.alerta, '#9BE15D', verde); c.font = FONT.u(124, 900); c.textAlign = 'right'; c.fillText(hm(minutos), 390, 48);
  // −1h27: a diferença que pula do número
  if (cai) { const [d0, dm] = cai, u = ramp(t, d0, d0 + 0.9); if (u > 0 && u < 1) { c.globalAlpha = 1 - u; c.fillStyle = '#9BE15D'; c.font = FONT.d(64); c.fillText(`−${hm(dm)}`, 380, -70 - 80 * E.outCubic(u)); } }
  c.restore();
}

// =====================================================================
// 1 · O RELATÓRIO (frases 0–1): 6h47 de tela… por dia
// =====================================================================
const NOTIFS_FRIAS = [
  ['Vídeos', ['#5B6788', '#3B4566'], 'camera', cv_('frio1', 'Vídeo novo pra você'), cv_('frio1b', 'Assista agora · 0:58')],
  ['Jogos', ['#6E5B8A', '#463A60'], 'zap', cv_('frio2', 'Nova fase liberada!'), cv_('frio2b', 'Seus amigos já passaram')],
  ['Redes', ['#4E6E9A', '#2F4566'], 'camera', cv_('frio3', '+12 curtidas'), cv_('frio3b', 'Veja quem curtiu')],
  ['Lembrete', ['#7A6A8A', '#4A3E5A'], 'relogio', cv_('frio4', 'Você está aqui há 6h'), cv_('frio4b', 'Continuar assistindo?')],
];
function sRelatorio(c, t) {
  const conta = E.inOutSine(ramp(t, 0.1, Wd(0, 'minutos') + 0.2));
  const pd = Wd(1, 'por'), soco = t > pd ? Math.exp(-(t - pd) * 7) : 0;
  const [sx, sy] = t > pd ? shake(t, pd, 26, 3) : [0, 0];
  c.save(); c.translate(sx, sy);
  telaRelatorio(c, t, { conta, alerta: clamp((t - pd) * 4), limite: ramp(t, Wd(2, 'trocar'), Wd(2, 'trocar') + 0.25) });
  // notificações caem em cascata enquanto o número sobe
  if (t < pd - 0.05) NOTIFS_FRIAS.forEach((n, i) => {
    const t0 = 0.15 + i * 0.85; if (t < t0) return;
    let slot = 0; for (let j = i + 1; j < NOTIFS_FRIAS.length; j++) slot += E.outCubic(ramp(t, 0.15 + j * 0.85, 0.15 + j * 0.85 + 0.3));
    if (slot > 1.95) return;
    c.save(); c.globalAlpha = clamp(2 - slot); notificacao(c, 540, 150 + slot * 168, 980, n[0], n[1], n[2], n[3], n[4], t0, 0, t); c.restore();
  });
  c.restore();
  // POR DIA: o número cresce, a tela treme e escurece em volta
  if (t > pd) {
    c.fillStyle = `rgba(13,11,20,${0.75 * clamp((t - pd) * 5)})`; c.fillRect(0, 0, W, H);
    const k = lerp(1.9, 1.6, E.outCubic(ramp(t, pd, pd + 0.3))) + 0.1 * soco;
    c.save(); c.translate(540 + sx, 760 + sy); c.scale(k, k); c.fillStyle = FRIO.alerta; c.font = FONT.u(190, 900); c.textAlign = 'center'; c.fillText(hm(407), 0, 60); c.restore();
    chunky(c, cv_('porDia', 'POR DIA.'), 540, 1180, 210, { t0: pd, stag: 0.06, white: true, shadow: '#3A0F18' });
    // linhas de interferência
    const r = mulberry32(Math.floor(t * 20));
    for (let i = 0; i < 5; i++) { c.fillStyle = `rgba(242,92,84,${0.25 * soco})`; c.fillRect(0, r() * H, W, 6 + r() * 20); }
  }
}
// =====================================================================
// 2 · IMAGINA TROCAR (frase 2): o dedo liga o limite e a tela vira um celular no mundo de verdade
// =====================================================================
const IM = { a: cv_('imagina1', '5 COISAS QUE'), b: cv_('imagina2', 'TELA NENHUMA ENTREGA') };
const FONE = { x: 540, y: 1200, s: 0.42 };
function sImagina(c, t) {
  const tz = Wd(2, 'cinco'), z = E.inOutCubic(ramp(t, tz - 0.15, tz + 0.55));
  paper(c, t, 21, LAV_BG);
  if (z > 0.05) cantos(c, t, tz);
  const s = lerp(1, FONE.s, z), x = lerp(540, FONE.x, z), y = lerp(960, FONE.y, z);
  const lim = ramp(t, Wd(2, 'trocar'), Wd(2, 'trocar') + 0.25);
  fone(c, x, y, s, -0.04 * z, (cc) => telaRelatorio(cc, t, { conta: 1, alerta: 1 - lim, limite: lim }));
  // o dedo aperta "limitar"
  const td = Wd(2, 'trocar'), dd = ramp(t, Wd(2, 'agora'), td), saida = ramp(t, td + 0.3, td + 0.7);
  if (dd > 0 && saida < 1) { const px = lerp(1200, 900, E.outCubic(dd)) + saida * 400, py = lerp(2100, 1760, E.outCubic(dd)) + saida * 500, aperta = t > td - 0.06 && t < td + 0.12 ? 0.92 : 1; c.save(); c.translate(px, py); c.scale(2.2 * aperta, 2.2 * aperta); dedo(c, 0, 0, -0.35); c.restore(); }
  // o tempo de tela vai para o placar do topo e o título entra
  placar(c, t, 540, 150, 407, tz + 0.2);
  // cinco bolhas numeradas em volta do celular
  for (let i = 0; i < 5; i++) {
    const t0 = Math.max(Wd(2, 'coisas'), tz + 0.45) + i * 0.08, e = popS(t, t0, 0.35, 2.4); if (e <= 0) continue;
    const bx = 540 + (i - 2) * 170, by = 680 + 6 * Math.sin(t * 3 + i);
    c.save(); c.translate(bx, by); c.scale(e, e); c.fillStyle = [ROXO, VERDE, AZUL, ROXO_L, VERDE][i]; c.beginPath(); c.arc(0, 0, 62, 0, TAU); c.fill();
    c.fillStyle = '#FFFFFF'; c.font = FONT.d(76); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(i + 1), 0, 4); c.restore();
  }
  if (ABERTURA === 2) {
    const t2 = F(2), e = E.outBack(ramp(t, t2, t2 + 0.4), 1.5) * (1 - E.inCubic(ramp(t, tz - 0.25, tz + 0.1)));
    if (e > 0.01) { janela(c, 860, 330, 300, 300, 150, (cc, w, h) => cover(cc, 'tata', 0, 0, w, h, 1.15, [0.5, 0.36]), { sc: e, aro: '#FFFFFF' }); c.save(); c.globalAlpha = clamp(e); pill(c, MAE.thais, 860, 520, { t0: t2 + 0.15, px: 36, bgc: VERDE, bg2: VERDE_D }); c.restore(); }
    if (FM[2].w.some((w) => w[0] === 'nessas')) pill(c, MAE.ferias, 540, 1690, { t0: Wd(2, 'nessas'), px: 60, bgc: SOL, fg: INK, rot: -0.03 });
  }
  chunky(c, IM.a, 540, 380, 104, { t0: tz + 0.4, stag: 0.03 });
  chunky(c, IM.b, 540, 500, 96, { t0: Math.max(Wd(2, 'tela'), tz + 0.6), stag: 0.025, c1: '#9ED65F', c2: '#3F7A16', shadow: '#D9F0C2' });
}
// =====================================================================
// 3 · OS CINCO MOTIVOS (frases 3–7)
// =====================================================================
const MOT = [
  { f: 3, l1: cv_('motivo1a', 'MENOS TELA.'), l2: cv_('motivo1b', 'MAIS VIDA REAL.'), nN: 'vida', nB: 'aqui',
    notif: [cv_('notif1', 'Movimento'), cv_('notif1b', '40 min de yoga hoje'), 'yoga'], fotos: [['kids', 'aqui', [0.5, 0.6]]],
    pills: lista_('pilulas1', ['movimento', 'presença', 'diversão']), nP: 'movimento' },
  { f: 4, l1: cv_('motivo2a', 'CRIATIVIDADE NÃO VEM'), l2: cv_('motivo2b', 'PRONTA NO YOUTUBE'), nN: 'criatividade', nB: 'aqui',
    notif: [cv_('notif2', 'Nova obra de arte criada'), cv_('notif2b', 'feita à mão, sem tutorial'), 'paleta'], fotos: [['bolinhas', 'aqui', [0.58, 0.42]]],
    pills: lista_('pilulas2', ['arte', 'criação', 'mão na massa']), nP: 'so' },
  { f: 5, l1: cv_('motivo3a', 'CONVIVER TAMBÉM'), l2: cv_('motivo3b', 'É APRENDER'), nN: 'tambem', nB: 'outra',
    notif: [cv_('notif3', '3 amigos novos'), cv_('notif3b', 'e nenhum deles é online'), 'amigos'], fotos: [['sentados', 'outra', [0.5, 0.62]]],
    pills: lista_('pilulas3', ['amizade', 'cooperação', 'troca']), nP: 'aprender' },
  { f: 6, l1: cv_('motivo4a', 'ELE DESCOBRE'), l2: cv_('motivo4b', 'QUE CONSEGUE'), nN: 'consegue', nB: 'plantar',
    notif: [cv_('notif4', 'Conquista desbloqueada'), cv_('notif4b', 'plantou pela 1ª vez'), 'vaso'], fotos: [['plantio', 'plantar', [0.5, 0.55]], ['bolo', 'cozinhar', [0.5, 0.45]], ['mandala', 'criar', [0.5, 0.6]]],
    pills: lista_('pilulas4', ['autonomia', 'confiança', 'descoberta']), nP: 'fiz' },
  { f: 7, l1: cv_('motivo5a', 'FÉRIAS BOAS'), l2: cv_('motivo5b', 'VIRAM MEMÓRIA'), nN: 'video', nB: null, notif: null, fotos: [], pills: [], nP: null },
];
const FOTO_W = 960, FOTO_H = 900, FOTO_Y = 1110;
function sMotivo(c, t, i) {
  const M = MOT[i], f = M.f, t0 = F(f);
  paper(c, t, 30 + i, i % 2 ? LAV_BG : OFF);
  cantos(c, t, -10);
  // título do motivo: número + duas linhas
  const ne = popS(t, t0, 0.35, 2.6);
  c.save(); c.translate(130, 440); c.scale(ne, ne); c.rotate(-0.08);
  c.fillStyle = 'rgba(58,17,102,0.2)'; c.beginPath(); c.arc(8, 12, 96, 0, TAU); c.fill();
  c.fillStyle = ROXO; c.beginPath(); c.arc(0, 0, 96, 0, TAU); c.fill();
  c.fillStyle = '#FFFFFF'; c.font = FONT.d(140); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(i + 1), 0, 8); c.restore();
  chunky(c, M.l1, 610, 400, 84, { t0: t0 + 0.08, stag: 0.02, maxW: 790 });
  chunky(c, M.l2, 610, 510, 84, { t0: t0 + 0.3, stag: 0.02, maxW: 790, c1: '#9ED65F', c2: '#3F7A16', shadow: '#D9F0C2' });
  // placar: o tempo de tela cai quando chega a notificação da vida real
  const tN = Wd(f, M.nN), antes = CONTA[i][1], depois = CONTA[i + 1][1];
  const m = lerp(antes, depois, E.inOutCubic(ramp(t, tN, tN + 0.7)));
  placar(c, t, 540, 150, m, -10, [tN, antes - depois]);
  if (i === 4) return sMemoria(c, t, M, tN);
  // o celular entra por baixo com o feed frio; a notificação chega; a foto pula para fora
  const tB = Wd(f, M.nB), entra = i === 0 ? 1 : E.outBack(ramp(t, t0 - 0.35, t0 + 0.15), 1.2), sai = E.inCubic(ramp(t, tB + 0.1, tB + 0.55));
  const fy = lerp(2500, FONE.y, entra) + sai * 1300;
  if (sai < 1) fone(c, FONE.x, fy, FONE.s * (1 - 0.15 * sai), -0.04 + 0.3 * sai, (cc) => {
    if (i === 2 && t > Wd(f, 'nenhum')) telaChat(cc, t, Wd(f, 'nenhum'));
    else telaFeed(cc, t, i === 0 && t > Wd(f, 'menos') ? 2.5 : 0.6);
  });
  if (sai < 1) { c.save(); c.translate(0, sai * 1300); notificacao(c, 540, FONE.y - 330, 940, cv_('notifApp', 'Vida real'), [VERDE, VERDE_D], M.notif[2], M.notif[0], M.notif[1], tN, 0.02, t); c.restore(); }
  // a foto sai da tela e ocupa o quadro
  if (t > tB) {
    const u = E.outBack(ramp(t, tB, tB + 0.5), 1.25);
    const w = lerp(1080 * FONE.s, FOTO_W, u), h = lerp(1920 * FONE.s, FOTO_H, u), y = lerp(FONE.y, FOTO_Y, u);
    let key = M.fotos[0][0], foco = M.fotos[0][2], tk = tB;
    M.fotos.forEach(([k, w_, fc]) => { const ts = Wd(f, w_); if (t >= ts) { key = k; foco = fc; tk = ts; } });
    const pulo = Math.exp(-(t - tk) * 10);
    janela(c, 540, y, w, h, 50, (cc, ww, hh) => {
      cover(cc, key, 0, 0, ww, hh, 1.05 + 0.04 * clamp((t - tk) / 3) + 0.06 * pulo, foco);
      const fl = Math.exp(-(t - tk) * 12) * 0.7; if (fl > 0.02) { cc.fillStyle = `rgba(255,255,255,${fl})`; cc.fillRect(-ww, -hh, ww * 2, hh * 2); }
    }, { rot: lerp(-0.04, -0.015 + 0.01 * i, u), aro: '#FFFFFF' });
    extrasMotivo(c, t, i, f);
  }
  // as três palavras do carrossel
  if (M.nP) M.pills.forEach((p, j) => pill(c, p, 200 + j * 340, 1700, { t0: Wd(f, M.nP) + j * 0.1, px: 44, bgc: [ROXO_L, VERDE, AZUL][j], kind: 'd', maxW: 320 }));
}
// conversa fria no celular (motivo 3): ninguém responde
function telaChat(c, t, t0) {
  c.fillStyle = FRIO.bg; c.fillRect(0, 0, W, H);
  c.fillStyle = FRIO.card; c.fillRect(0, 0, W, 230);
  c.fillStyle = FRIO.txt; c.font = FONT.u(48, 900); c.textAlign = 'left'; c.fillText(cv_('chatFrio', 'Grupo dos amigos'), 180, 160);
  c.fillStyle = '#3A3550'; c.beginPath(); c.arc(100, 145, 50, 0, TAU); c.fill();
  [['online há 3 dias', 520], ['visto por ninguém', 760]].forEach(([s, y], k) => { if (t < t0 + k * 0.3) return; c.fillStyle = FRIO.card; c.beginPath(); c.roundRect(60, y, 620, 140, 40); c.fill(); c.fillStyle = FRIO.sub; c.font = FONT.u(46, 800); c.fillText(s, 110, y + 88); });
  const pts = Math.floor(t * 3) % 4; c.fillStyle = FRIO.sub; c.font = FONT.u(46, 800); c.fillText('digitando' + '.'.repeat(pts), 60, 1100);
}
// detalhes de cada motivo em cima da foto
function extrasMotivo(c, t, i, f) {
  if (i === 1) { // as outras artes entram como figurinhas e o carimbo "ELES CRIAM."
    polaroid(c, 'arvore', 230, 1300, 260, 330, -0.12, Wd(f, 'nao', 2), [-500, 300]);
    polaroid(c, 'espetinho', 860, 1290, 240, 330, 0.1, Wd(f, 'assistem'), [500, 300]);
    selo(c, 540, 1460, Wd(f, 'criam') - 0.05, [cv_('elesCriam', 'ELES CRIAM.')], -0.06, { bg: ROXO, px: 96, padX: 44 });
  }
  if (i === 2) { // o balão "vamos brincar?" sai da foto
    const t0 = Wd(f, 'vamos'), e = E.outBack(ramp(t, t0, t0 + 0.35), 2); if (e <= 0) return;
    c.save(); c.translate(560, 800); c.scale(e, e); c.rotate(-0.05);
    c.fillStyle = 'rgba(58,17,102,0.2)'; c.beginPath(); c.roundRect(-330, -86, 680, 180, 90); c.fill();
    c.fillStyle = '#FFFFFF'; c.beginPath(); c.roundRect(-340, -100, 680, 180, 90); c.fill();
    c.beginPath(); c.moveTo(-120, 70); c.lineTo(-170, 150); c.lineTo(-40, 74); c.fill();
    c.fillStyle = ROXO; c.font = FONT.d(84); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(cv_('vamosBrincar', 'VAMOS BRINCAR?'), 0, -6);
    c.restore();
    for (let k = 0; k < 6; k++) { const d = t - t0 - k * 0.05; if (d < 0) continue; const r = mulberry32(310 + k); coracao3d(c, 300 + r() * 520, 760 - d * (260 + r() * 160), 0.5 + r() * 0.3, [ROXO_L, VERDE, AZUL][k % 3]); }
  }
  if (i === 3) { // barra de orgulho: de "carregando 12%" até "FUI EU QUE FIZ!"
    const ta = Wd(f, 'plantar'), tf = Wd(f, 'fui'), u = E.inOutSine(ramp(t, ta, tf)), x0 = 140, bw = 800, y = 1470;
    c.save(); c.shadowColor = 'rgba(20,6,40,0.4)'; c.shadowBlur = 30; c.shadowOffsetY = 10;
    c.fillStyle = 'rgba(255,255,255,0.95)'; c.beginPath(); c.roundRect(x0 - 30, y - 60, bw + 60, 120, 60); c.fill(); c.restore();
    c.fillStyle = '#EDE4FA'; c.beginPath(); c.roundRect(x0, y - 26, bw, 52, 26); c.fill();
    const g = c.createLinearGradient(x0, 0, x0 + bw, 0); g.addColorStop(0, ROXO_L); g.addColorStop(1, VERDE);
    c.fillStyle = g; c.beginPath(); c.roundRect(x0, y - 26, bw * lerp(0.12, 1, u), 52, 26); c.fill();
    c.fillStyle = INK; c.font = FONT.u(34, 900); c.textAlign = 'right'; c.textBaseline = 'alphabetic'; c.fillText(`${Math.round(lerp(12, 100, u))}%`, x0 + bw - 10, y - 40);
    c.textAlign = 'left'; c.fillText(cv_('barraOrgulho', 'orgulho'), x0 + 10, y - 40);
    if (t > tf) { selo(c, 540, 860, tf - 0.05, [cv_('fuiEu', 'FUI EU QUE FIZ!')], -0.07, { bg: VERDE, px: 92, padX: 40 }); for (let k = 0; k < 14; k++) { const r = mulberry32(400 + k), d = t - tf; const a = r() * TAU, v = 400 + r() * 500; brilho(c, 540 + Math.cos(a) * v * d, 860 + Math.sin(a) * v * d + 300 * d * d, 20 * (1 - clamp(d)), 1, [SOL, VERDE, ROXO_L][k % 3]); } }
  }
}
// motivo 5: o tempo de tela zera, o celular apaga… e acende nas memórias
function sMemoria(c, t, M, tN) {
  const f = M.f, t0 = F(f), entra = E.outBack(ramp(t, t0, t0 + 0.45), 1.2);
  const apaga = ramp(t, Wd(f, 'esquece') - 0.1, Wd(f, 'esquece') + 0.25), acende = Wd(f, 'o', 2);
  const y = lerp(2500, 1120, entra), s = lerp(FONE.s, 0.42, E.inOutCubic(ramp(t, acende, acende + 0.5)));
  fone(c, 540, y, s, -0.03, (cc) => { if (t < acende) telaFeed(cc, t, 0.4); else telaGaleria(cc, t, acende + 0.1); }, { apagada: t < acende ? apaga : 0 });
  // as memórias saem do celular como polaroides
  const P = [['plantio', 190, 820, -0.14], ['bolo', 890, 860, 0.12], ['kids', 180, 1450, 0.1], ['mandala', 900, 1470, -0.1]];
  P.forEach(([k, x, yy, r], j) => polaroid(c, k, x, yy, 250, 300, r, Wd(f, 'viveu') + j * 0.12, [540 - x, 1120 - yy]));
  const tv = Wd(f, 'video');
  if (t < acende + 0.3) { c.save(); c.globalAlpha = 1 - ramp(t, acende, acende + 0.3); const ve = cv_('videoEsquece', 'o vídeo? ele esquece.'); pill(c, ve, 540, 1720, { t0: tv, px: 56, bgc: '#3A364A', fg: '#C9C4D6' });
    const x = ramp(t, Wd(f, 'esquece'), Wd(f, 'esquece') + 0.3), lw = tw(c, ve, FONT.d(56, 600)); if (x > 0) { stroke(c, FRIO.alerta, 10); c.beginPath(); c.moveTo(540 - lw / 2, 1720); c.lineTo(540 - lw / 2 + lw * x, 1720); c.stroke(); } c.restore(); }
  pill(c, cv_('vividoFica', 'o que viveu aqui, não.'), 540, 1730, { t0: Wd(f, 'viveu'), px: 56, bgc: VERDE, bg2: VERDE_D });
  if (t > Wd(f, 'aqui')) for (let k = 0; k < 8; k++) { const d = t - Wd(f, 'aqui') - k * 0.05; if (d < 0) continue; const r = mulberry32(500 + k); coracao3d(c, 200 + r() * 680, 1500 - d * (300 + r() * 200), 0.5 + r() * 0.35, [ROXO_L, VERDE, AZUL][k % 3]); }
}
// =====================================================================
// 4 · A COLÔNIA JÁ COMEÇOU (frase 8)
// =====================================================================
const OF = {
  a: cv_('oferta1', 'COLÔNIA DE'), b: cv_('oferta2', 'FÉRIAS'), tia: cv_('ofertaPilula', 'com a Tia Tatá'),
  vivo: cv_('ofertaVivo', 'ACONTECENDO AGORA'), tempo: cv_('ofertaTempo', 'AINDA DÁ TEMPO!'),
  hora: cv_('horario', '13h às 17h30'), idade: cv_('idade', 'a partir de 4 anos'),
  tags: [
    { t: cv_('preco1Nome', 'SEMANA INTEIRA'), v: cv_('preco1', '260'), s: cv_('preco1Sub', '14 a 18 de dez'), bg: ROXO, fg: '#FFFFFF', sub: LAV },
    { t: cv_('preco2Nome', 'ALUNO YOGA KIDS'), v: cv_('preco2', '230'), s: cv_('preco2Sub', 'por semana'), bg: LAV, fg: ROXO_T2, sub: ROXO },
    { t: cv_('preco3Nome', 'DIÁRIA AVULSA'), v: cv_('preco3', '60'), s: cv_('preco3Sub', 'por dia'), bg: VERDE, fg: '#FFFFFF', sub: '#F2FFE6' },
  ],
};
function aoVivo(c, x, y, t, t0) {
  const e = popS(t, t0, 0.3, 2.6); if (e <= 0) return;
  c.save(); c.translate(x, y); c.scale(e, e); c.rotate(-0.04);
  c.font = FONT.d(56); const w = c.measureText(OF.vivo).width + 150;
  c.fillStyle = 'rgba(58,17,102,0.2)'; c.beginPath(); c.roundRect(-w / 2 + 8, -48, w, 108, 54); c.fill();
  c.fillStyle = INK; c.beginPath(); c.roundRect(-w / 2, -56, w, 108, 54); c.fill();
  const p = (t * 1.3) % 1; c.fillStyle = `rgba(124,194,67,${0.6 * (1 - p)})`; c.beginPath(); c.arc(-w / 2 + 62, -2, 20 + 26 * p, 0, TAU); c.fill();
  c.fillStyle = '#9BE15D'; c.beginPath(); c.arc(-w / 2 + 62, -2, 20, 0, TAU); c.fill();
  c.fillStyle = '#FFFFFF'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(OF.vivo, -w / 2 + 104, 2);
  c.restore();
}
function calendario(c, cx, top, t, mes, sc, marcas, virada = 0) {
  const cw = 900, cell = 118, rh = 80, ch = 660;
  c.save(); c.translate(cx, top + ch / 2); c.scale(sc, sc); c.translate(-cx, -(top + ch / 2));
  c.fillStyle = 'rgba(58,17,102,0.16)'; c.beginPath(); c.roundRect(cx - cw / 2 + 10, top + 16, cw, ch, 44); c.fill();
  c.fillStyle = '#FFFFFF'; c.beginPath(); c.roundRect(cx - cw / 2, top, cw, ch, 44); c.fill();
  c.fillStyle = ROXO; c.beginPath(); c.roundRect(cx - cw / 2, top, cw, 100, [44, 44, 0, 0]); c.fill();
  c.fillStyle = '#FFFFFF'; c.font = FONT.d(58); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(mes.nome, cx, top + 54);
  const x0 = cx - (cell * 7) / 2 + cell / 2;
  c.fillStyle = '#9B86B8'; c.font = FONT.u(32, 800); ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].forEach((d, i) => c.fillText(d, x0 + i * cell, top + 140));
  for (let d = 1; d <= mes.dias; d++) {
    const k = d - 1 + mes.first, x = x0 + (k % 7) * cell, y = top + 205 + Math.floor(k / 7) * rh, mk = marcas(d);
    if (mk) { const e = popS(t, mk[0], 0.3, 2.6); if (e > 0) { c.fillStyle = mk[1]; c.beginPath(); c.arc(x, y, 38 * e, 0, TAU); c.fill(); } }
    c.fillStyle = mk && t > mk[0] ? '#FFFFFF' : INK; c.font = FONT.d(42, 600); c.fillText(String(d), x, y + 2);
  }
  if (mes.legenda) mes.legenda.forEach(([cor, txt], j) => { const lx = cx - 300 + j * 330, ly = top + ch - 34; c.fillStyle = cor; c.beginPath(); c.arc(lx, ly, 16, 0, TAU); c.fill(); c.fillStyle = INK; c.font = FONT.u(30, 800); c.textAlign = 'left'; c.fillText(txt, lx + 28, ly + 2); });
  c.restore();
}
function sOferta(c, t) {
  paper(c, t, 40, OFF);
  cantos(c, t, F(8));
  const tc = Wd(8, 'semana');
  if (t < tc) { // a colônia, a Tia Tatá, já começou
    lotus(c, 540, 250, 220, F(8) - 0.1);
    chunky(c, OF.a, 540, 470, 120, { t0: Wd(8, 'colonia'), stag: 0.03 });
    chunky(c, OF.b, 540, 610, 150, { t0: Wd(8, 'ferias'), stag: 0.04 });
    pill(c, OF.tia, 540, 730, { t0: Wd(8, 'tia'), px: 54, bgc: VERDE, bg2: VERDE_D });
    const fe = E.outBack(ramp(t, Wd(8, 'tia'), Wd(8, 'tia') + 0.45), 1.4);
    janela(c, 540, 1160, 640, 600, 300, (cc, w, h) => cover(cc, 'tata', 0, 0, w, h, 1.08, [0.5, 0.42]), { sc: fe, aro: '#FFFFFF' });
    aoVivo(c, 540, 1500, t, Wd(8, 'ja'));
    chunky(c, OF.tempo, 540, 1700, 110, { t0: Wd(8, 'ainda'), stag: 0.03, c1: '#9ED65F', c2: '#3F7A16', shadow: '#D9F0C2' });
    return;
  }
  // semana de 14 a 18 · diária avulsa · a partir de 4 anos
  const ue = E.outBack(ramp(t, tc - 0.05, tc + 0.4), 1.3);
  const DEZ = { nome: cv_('mes1', 'DEZEMBRO'), dias: 31, first: 2, legenda: [['#C9B3E8', cv_('legenda1', 'já está rolando')], [VERDE, cv_('legenda2', 'ainda dá tempo')]] };
  const marc = (d) => (d >= 7 && d <= 11 ? [tc + 0.05, '#C9B3E8'] : d >= 14 && d <= 18 ? [Wd(8, 'catorze') + (d - 14) * ((Wd(8, 'dezoito') - Wd(8, 'catorze')) / 4), VERDE] : null);
  calendario(c, 540, 120, t, DEZ, 0.86 * ue, marc);
  pill(c, OF.hora, 330, 760, { t0: Wd(8, 'dezembro'), px: 42, bgc: ROXO_L, icon: iconFn('relogio', '#FFFFFF', ROXO) });
  pill(c, OF.idade, 750, 760, { t0: Wd(8, 'quatro'), px: 42, bgc: AZUL });
  const pos = [[195, 1100], [540, 1130], [885, 1100]], tt = [Wd(8, 'semana') + 0.5, Wd(8, 'dezembro') + 0.2, Wd(8, 'diaria')];
  OF.tags.forEach((tag, j) => etiqueta(c, tag, pos[j][0], pos[j][1], tt[j], j, t));
  chunky(c, cv_('ofertaTitulo', 'GARANTA A VAGA DO SEU FILHO'), 540, 1620, 80, { t0: Wd(8, 'pra'), stag: 0.02, maxW: 960 });
}
function etiqueta(c, tag, x, y, t0, j, t) {
  if (t < t0) return;
  const d = t - t0, drop = E.outBack(ramp(t, t0, t0 + 0.35), 1.3), ang = 0.22 * Math.exp(-d * 2.6) * Math.sin(d * 9 + 0.6) * (j % 2 ? -1 : 1);
  const w = 320, h = 360;
  c.save(); c.translate(x, lerp(y - 900, y, drop)); c.rotate(ang);
  c.fillStyle = 'rgba(58,17,102,0.2)'; c.beginPath(); c.roundRect(-w / 2 + 8, -h / 2 + 12, w, h, 30); c.fill();
  c.fillStyle = tag.bg; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 30); c.fill();
  c.fillStyle = OFF; c.beginPath(); c.arc(0, -h / 2 + 34, 11, 0, TAU); c.fill();
  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  c.fillStyle = tag.sub; c.font = FONT.u(30, 900); c.fillText(tag.t, 0, -h / 2 + 100, w - 30);
  const v = +tag.v || 0, cnt = Math.round(v * E.outCubic(ramp(t, t0 + 0.15, t0 + 0.5)));
  c.fillStyle = tag.fg; c.font = FONT.d(44, 600); const rw = c.measureText('R$ ').width; c.font = FONT.d(124); const nw = c.measureText(String(cnt)).width, x0 = -(rw + nw) / 2;
  c.textAlign = 'left'; c.font = FONT.d(44, 600); c.fillText('R$', x0, 50); c.font = FONT.d(124); c.fillText(String(cnt), x0 + rw, 66);
  c.textAlign = 'center'; c.fillStyle = tag.sub; c.font = FONT.u(32, 800); c.fillText(tag.s, 0, h / 2 - 40, w - 30);
  c.restore();
}
// =====================================================================
// 5 · EM JANEIRO TEM MAIS (frase 9)
// =====================================================================
function sJaneiro(c, t) {
  paper(c, t, 41, OFF);
  cantos(c, t, -10);
  const t0 = F(9), vira = E.inOutCubic(ramp(t, t0, t0 + 0.5));
  const JAN = { nome: cv_('mes2', 'JANEIRO 2027'), dias: 31, first: 5 };
  calendario(c, 540, 380, t, JAN, 0.95, () => null);
  // a folha de dezembro sobe e sai
  if (vira < 1) { c.save(); c.translate(540, 380); c.rotate(-0.5 * vira); c.translate(-540, -380 - vira * 1400); calendario(c, 540, 380, t, { nome: cv_('mes1', 'DEZEMBRO'), dias: 31, first: 2 }, 0.95, (d) => (d >= 7 && d <= 18 && d % 7 !== 5 && d % 7 !== 6 ? [0, VERDE] : null)); c.restore(); }
  const mais = popS(t, Wd(9, 'mais'), 0.35, 2.4);
  if (mais > 0) { c.save(); c.translate(900, 400); c.scale(mais, mais); c.rotate(0.1); c.fillStyle = VERDE; c.beginPath(); c.arc(0, 0, 110, 0, TAU); c.fill(); stroke(c, '#FFFFFF', 26); c.beginPath(); c.moveTo(-50, 0); c.lineTo(50, 0); c.moveTo(0, -50); c.lineTo(0, 50); c.stroke(); c.restore(); }
  chunky(c, cv_('janeiro1', 'EM JANEIRO'), 540, 1240, 130, { t0: Wd(9, 'janeiro'), stag: 0.03 });
  chunky(c, cv_('janeiro2', 'TEM MAIS!'), 540, 1400, 160, { t0: Wd(9, 'tem'), stag: 0.04, c1: '#9ED65F', c2: '#3F7A16', shadow: '#D9F0C2' });
  for (let k = 0; k < 10; k++) { const r = mulberry32(600 + k); brilho(c, 100 + r() * 880, 300 + r() * 1300, 26 * popS(t, Wd(9, 'mais') + k * 0.04, 0.3, 2) * (0.6 + 0.4 * Math.sin(t * 4 + k)), 1, [SOL, VERDE, ROXO_L][k % 3]); }
}
// =====================================================================
// 6 · VAGAS LIMITADAS · WHATSAPP (frase 10)
// =====================================================================
const ZP = {
  num: cv_('whatsapp', '(33) 99977-4309'), msg: cv_('zapMensagem', 'Oi! Quero garantir a vaga do meu filho na Colônia de Férias'),
  resp: cv_('zapResposta', 'Oba! Tem vaga sim, vem com a gente!'), vagas: lista_('carimboVagas', ['VAGAS', 'LIMITADAS']),
};
function sZap(c, t) {
  paper(c, t, 42, LAV_BG);
  const t0 = F(10), e = E.outBack(ramp(t, t0 - 0.2, t0 + 0.3), 1.2);
  celular(c, 540, 1150 + (1 - e) * 1200, 1.04, t, { msg: ZP.msg, resp: ZP.resp, tDig: t0 + 0.1, tEnv: Wd(10, 'chama') + 0.1, tResp: Wd(10, 'whatsapp') + 0.2, nome: 'Natureza em Cura' });
  carimbo(c, 540, 300, ZP.vagas, t0 + 0.05, t, -0.08, '#2E9E44');
  pill(c, ZP.num, 540, 1810, { t0: Wd(10, 'whatsapp'), px: 66, bgc: '#2FC25B', bg2: '#1F8A70', icon: ilusFn('zap') });
}
// =====================================================================
// 7 · FECHO (frase 11 até o fim)
// =====================================================================
function sFecho(c, t) {
  c.fillStyle = '#4A1488'; c.fillRect(0, 0, W, H);
  ceuBrilhos(c, t, 61, 30, 1900);
  const t0 = F(11);
  lotus(c, 540, 470, 460, t0 - 0.2);
  const u = E.outCubic(ramp(t, Wd(11, 'natureza'), Wd(11, 'natureza') + 0.4));
  c.save(); c.globalAlpha = u; c.textAlign = 'center'; c.fillStyle = '#FFFFFF'; c.font = FONT.m(100); c.fillText('Natureza', 540, 820 + (1 - u) * 30); c.fillText('em Cura', 540, 925 + (1 - u) * 30);
  c.fillStyle = '#C9CCFF'; c.font = FONT.m(36); c.fillText('Centro de Cuidado e Cultura', 540, 985); c.restore();
  if (t > t0) { c.save(); c.font = FONT.s(64); const tw_ = c.measureText(cv_('manuscrito', 'Desperte sua natureza em cura')).width, p = E.inOutSine(ramp(t, t0, Fe(11) + 0.2)); c.beginPath(); c.rect(540 - tw_ / 2 - 10, 1020, (tw_ + 20) * p, 120); c.clip(); c.fillStyle = '#E6D6FB'; c.textAlign = 'center'; c.fillText(cv_('manuscrito', 'Desperte sua natureza em cura'), 540, 1100); c.restore(); }
  // o último relatório: 0h00, 100% vida real
  const re = E.outBack(ramp(t, Fe(11) + 0.1, Fe(11) + 0.5), 1.4);
  if (re > 0) {
    c.save(); c.translate(540, 1300); c.scale(re, re);
    c.fillStyle = FRIO.bg; c.beginPath(); c.roundRect(-430, -90, 860, 180, 46); c.fill();
    c.fillStyle = FRIO.sub; c.font = FONT.u(32, 900); c.textAlign = 'left'; c.fillText(cv_('relatorioFinal', 'RELATÓRIO DAS FÉRIAS'), -380, -14);
    c.fillStyle = '#9BE15D'; c.font = FONT.u(44, 900); c.fillText(cv_('relatorioFinal2', '100% vida real'), -380, 44);
    c.font = FONT.u(110, 900); c.textAlign = 'right'; c.fillText('0h00', 390, 42); c.restore();
  }
  pill(c, ZP.num, 540, 1500, { t0: Fe(11) + 0.5, px: 50, bgc: '#2FC25B', bg2: '#1F8A70', icon: ilusFn('zap') });
  pill(c, cv_('instagram', '@NaturezaemCura'), 540, 1610, { t0: Fe(11) + 0.65, px: 42, bgc: '#FFFFFF', fg: ROXO_T2, icon: iconFn('camera', LAV, ROXO) });
  pill(c, cv_('endereco', 'Rua da Conceição, 170 · Coqueiro, Manhuaçu'), 540, 1710, { t0: Fe(11) + 0.8, px: 36, bgc: LAV, fg: ROXO_T2, kind: 'u', w: 800, icon: iconFn('pin', '#FFFFFF', ROXO) });
}

// ---------- a mãe ilustrada (abertura 2): cabelo com mechas, rosto com sombra, expressões, blusa estampada ----------
const MC = { pele: '#EDB48A', peleS: '#D3906A', peleL: '#F9D6B6', cab: '#5A301A', cabS: '#2E150A', cabL: '#8A5432', blusa: ROXO_L, blusaS: '#8238C9', blusaL: '#C995F4', linha: '#2B1238', boca: '#B24A57', bocaS: '#7E2A3A' };
// mão: as formas recebem contorno juntas (traço grosso primeiro, preenchimento depois), então a silhueta sai inteira
function maoM(c, x, y, rot, sc, tipo = 'aberta') {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(sc, sc);
  const F_ = [];
  const cap = (x0, y0, ang, len, w) => F_.push(() => { c.save(); c.translate(x0, y0); c.rotate(ang); c.beginPath(); c.roundRect(-w / 2, -len, w, len + w / 2, w / 2); c.restore(); });
  if (tipo === 'aberta') {
    [[-27, -0.2, 64], [-9, -0.07, 76], [9, 0.06, 72], [27, 0.19, 58]].forEach(([fx, a, l]) => cap(fx, -22, a, l, 21));
    cap(-30, 18, -1.05, 52, 24);
    F_.push(() => { c.beginPath(); c.roundRect(-40, -34, 80, 84, [22, 22, 34, 34]); });
  } else if (tipo === 'punho') { // dedos dobrados, indicador encostado no queixo
    cap(-20, -30, -0.15, 66, 22);
    F_.push(() => { c.beginPath(); c.roundRect(-42, -36, 84, 78, 30); });
    [[-6, -26], [14, -24], [30, -18]].forEach(([fx, fy]) => F_.push(() => { c.beginPath(); c.roundRect(fx - 12, fy - 18, 26, 34, 13); }));
    cap(-34, 20, -1.3, 34, 22);
  } else { // segura: palma por baixo, dedos sobre a borda
    F_.push(() => { c.beginPath(); c.roundRect(-44, -30, 88, 70, 30); });
    [[-30, -34], [-10, -40], [10, -40], [30, -34]].forEach(([fx, fy]) => F_.push(() => { c.beginPath(); c.roundRect(fx - 11, fy - 22, 22, 40, 11); }));
    cap(-40, 6, -0.6, 44, 22);
  }
  F_.forEach((f) => { f(); c.strokeStyle = MC.linha; c.lineWidth = 10; c.lineJoin = 'round'; c.stroke(); });
  const g = c.createLinearGradient(0, -90, 0, 60); g.addColorStop(0, MC.peleL); g.addColorStop(1, MC.pele);
  F_.forEach((f) => { f(); c.fillStyle = g; c.fill(); });
  if (tipo === 'aberta') { c.fillStyle = LAV; [[-27, -0.2, 64], [-9, -0.07, 76], [9, 0.06, 72], [27, 0.19, 58]].forEach(([fx, a, l]) => { c.save(); c.translate(fx, -22); c.rotate(a); c.beginPath(); c.roundRect(-7, -l + 2, 14, 16, 7); c.fill(); c.restore(); }); }
  c.restore();
}
// braço: manga da blusa até o cotovelo, antebraço de pele até o pulso
function bracoM(c, sh, el, pu) {
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(el[0], el[1]); c.lineTo(pu[0], pu[1]); c.strokeStyle = MC.linha; c.lineWidth = 76; c.stroke(); c.strokeStyle = MC.pele; c.lineWidth = 64; c.stroke();
  c.beginPath(); c.moveTo(sh[0], sh[1]); c.lineTo(el[0], el[1]); c.strokeStyle = MC.linha; c.lineWidth = 112; c.stroke(); c.strokeStyle = MC.blusa; c.lineWidth = 100; c.stroke();
  c.beginPath(); c.moveTo(lerp(sh[0], el[0], 0.15) + 12, lerp(sh[1], el[1], 0.15)); c.lineTo(lerp(sh[0], el[0], 0.85) + 12, lerp(sh[1], el[1], 0.85)); c.strokeStyle = MC.blusaS; c.lineWidth = 26; c.stroke(); // dobra da manga
  const a = Math.atan2(pu[1] - el[1], pu[0] - el[0]);
  c.save(); c.translate(el[0], el[1]); c.rotate(a); c.fillStyle = MC.blusa; c.strokeStyle = MC.linha; c.lineWidth = 6; c.beginPath(); c.ellipse(10, 0, 22, 58, 0, 0, TAU); c.fill(); c.stroke(); c.restore(); // punho da manga
}
// celular na mão dela: de costas (capinha verde) ou de frente (tela com o tempo de tela)
function celularMae(c, x, y, rot, sc, frente, t) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(sc, sc);
  c.fillStyle = MC.linha; c.beginPath(); c.roundRect(-80, -150, 160, 300, 30); c.fill();
  if (frente) {
    c.fillStyle = FRIO.bg; c.beginPath(); c.roundRect(-70, -140, 140, 280, 22); c.fill();
    c.fillStyle = FRIO.sub; c.font = FONT.u(16, 900); c.textAlign = 'left'; c.fillText('TEMPO DE TELA', -54, -96);
    c.fillStyle = FRIO.alerta; c.font = FONT.u(50, 900); c.fillText('6h47', -56, -46);
    for (let i = 0; i < 6; i++) { const h = [30, 44, 40, 58, 66, 84][i]; c.fillStyle = i === 5 ? FRIO.alerta : '#5B6788'; c.beginPath(); c.roundRect(-54 + i * 19, 60 - h, 13, h, 4); c.fill(); }
    c.fillStyle = '#2A2638'; [84, 108].forEach((yy) => { c.beginPath(); c.roundRect(-54, yy, 108, 14, 7); c.fill(); });
  } else {
    const g = c.createLinearGradient(-80, 0, 80, 0); g.addColorStop(0, VERDE_D); g.addColorStop(0.5, VERDE); g.addColorStop(1, VERDE_D);
    c.fillStyle = g; c.beginPath(); c.roundRect(-74, -144, 148, 288, 26); c.fill();
    c.fillStyle = '#1E2A14'; c.beginPath(); c.roundRect(-58, -128, 66, 76, 20); c.fill();
    c.fillStyle = '#3D4A33'; [[-38, -108], [-12, -108], [-25, -74]].forEach(([a, b]) => { c.beginPath(); c.arc(a, b, 11, 0, TAU); c.fill(); });
    c.fillStyle = 'rgba(255,255,255,0.85)'; c.beginPath(); c.arc(0, 40, 16, 0, TAU); c.fill();
  }
  c.restore();
}
function maeIlustrada(c, x, y, s, t, o = {}) {
  const { expr = 'olhando', pose = 'fone' } = o;
  const C = MC, L = C.linha;
  const resp = Math.sin(t * 2.1), sway = Math.sin(t * 1.3), treme = expr === 'choque' ? Math.sin(t * 40) * 2 : 0;
  c.save(); c.translate(x + treme, y); c.scale(s, s * (1 + 0.006 * resp));
  c.lineJoin = 'round'; c.lineCap = 'round';
  const ol = (w = 5, col = L) => { c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
  const hx = 4 * sway, hy = -3 * resp, tilt = expr === 'preocupada' ? -0.07 : expr === 'choque' ? 0.0 : 0.06;
  const cabeca = (fn) => { c.save(); c.translate(hx, hy); c.rotate(tilt); fn(); c.restore(); };
  const gH = c.createLinearGradient(0, -320, 0, 440); gH.addColorStop(0, C.cabL); gH.addColorStop(0.35, C.cab); gH.addColorStop(1, C.cabS);
  // 1 · cabelo de trás, com cachos nas pontas
  cabeca(() => {
    c.fillStyle = gH; c.beginPath(); c.moveTo(-30, -305);
    c.bezierCurveTo(-225, -300, -275, -120, -258, 40);
    c.bezierCurveTo(-248, 170, -300, 290, -250 + 10 * sway, 390);
    c.quadraticCurveTo(-232, 450, -180, 430); c.quadraticCurveTo(-150, 470, -100, 430); c.quadraticCurveTo(-70, 440, -60, 400);
    c.lineTo(60, 400); c.quadraticCurveTo(80, 445, 115, 430); c.quadraticCurveTo(165, 468, 195, 425); c.quadraticCurveTo(250, 445, 262 + 10 * sway, 380);
    c.bezierCurveTo(305, 280, 252, 170, 262, 40);
    c.bezierCurveTo(272, -130, 205, -305, -30, -305);
    c.closePath(); c.fill(); ol(6);
    stroke(c, 'rgba(255,214,170,0.18)', 10); [[-200, 40, -230, 300], [200, 60, 235, 300], [-150, -230, -240, -60]].forEach(([a, b, d, e]) => { c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo((a + d) / 2 - 30, (b + e) / 2, d, e); c.stroke(); });
  });
  // 2 · pescoço, blusa estampada, gola e colar
  c.fillStyle = C.peleS; c.beginPath(); c.moveTo(-56, 110); c.lineTo(-62, 300); c.lineTo(62, 300); c.lineTo(56, 110); c.closePath(); c.fill(); ol(5);
  c.fillStyle = 'rgba(120,60,40,0.25)'; c.beginPath(); c.ellipse(0, 175, 60, 40, 0, 0, Math.PI); c.fill();
  const corpo = () => { c.beginPath(); c.moveTo(-72, 262); c.bezierCurveTo(-170, 268, -292, 298, -322, 382); c.bezierCurveTo(-352, 470, -362, 700, -372, 1050); c.lineTo(372, 1050); c.bezierCurveTo(362, 700, 352, 470, 322, 382); c.bezierCurveTo(292, 298, 170, 268, 72, 262); c.lineTo(0, 410); c.closePath(); };
  const gB = c.createLinearGradient(-360, 0, 360, 0); gB.addColorStop(0, C.blusaS); gB.addColorStop(0.42, C.blusa); gB.addColorStop(0.62, C.blusaL); gB.addColorStop(1, C.blusaS);
  corpo(); c.fillStyle = gB; c.fill();
  c.save(); corpo(); c.clip(); // estampa de folhinhas
  const r = mulberry32(808);
  for (let i = 0; i < 46; i++) { const px = -360 + (i % 7) * 120 + (Math.floor(i / 7) % 2) * 60 + r() * 20, py = 300 + Math.floor(i / 7) * 115 + r() * 20; c.save(); c.translate(px, py); c.rotate(r() * TAU); c.fillStyle = i % 3 ? 'rgba(255,255,255,0.55)' : 'rgba(124,194,67,0.8)'; c.beginPath(); c.moveTo(0, -18); c.quadraticCurveTo(12, 0, 0, 18); c.quadraticCurveTo(-12, 0, 0, -18); c.fill(); c.restore(); }
  c.fillStyle = 'rgba(60,10,90,0.18)'; c.beginPath(); c.ellipse(-250, 700, 90, 400, 0.05, 0, TAU); c.ellipse(250, 700, 90, 400, -0.05, 0, TAU); c.fill(); // volume nas laterais
  c.restore();
  corpo(); ol(6);
  c.fillStyle = C.pele; c.beginPath(); c.moveTo(-68, 266); c.lineTo(0, 400); c.lineTo(68, 266); c.closePath(); c.fill();
  c.fillStyle = 'rgba(150,80,50,0.22)'; c.beginPath(); c.moveTo(-68, 266); c.lineTo(68, 266); c.lineTo(40, 300); c.lineTo(-40, 300); c.closePath(); c.fill();
  stroke(c, '#FFFFFF', 12); c.beginPath(); c.moveTo(-74, 262); c.lineTo(0, 412); c.lineTo(74, 262); c.stroke(); // gola
  stroke(c, '#E9C15A', 4); c.beginPath(); c.moveTo(-58, 266); c.quadraticCurveTo(0, 360, 58, 266); c.stroke(); // colar
  c.save(); c.translate(0, 330 + 2 * sway); c.fillStyle = VERDE; c.beginPath(); c.moveTo(0, -4); c.quadraticCurveTo(16, 14, 0, 34); c.quadraticCurveTo(-16, 14, 0, -4); c.fill(); stroke(c, VERDE_D, 3); c.stroke(); c.restore();
  // 3 · braços (por trás das mãos, na frente do corpo)
  const Ps = {
    fone: { R: [[300, 380], [350, 720], [185, 530]], L: [[-300, 380], [-350, 820], [-320, 1080]] },
    cabeca: { R: [[300, 370], [390, 120], [215, -60]], L: [[-300, 370], [-390, 120], [-215, -60]] },
    queixo: { R: [[300, 380], [365, 760], [235, 500]], L: [[-300, 380], [-260, 840], [-40, 330]] },
  }[pose];
  bracoM(c, ...Ps.L); bracoM(c, ...Ps.R);
  // 4 · cabeça: orelhas e brincos, rosto, olhos, sobrancelhas, nariz, boca, franja
  cabeca(() => {
    [-1, 1].forEach((d) => {
      c.fillStyle = C.pele; c.beginPath(); c.ellipse(d * 160, 18, 28, 42, d * 0.15, 0, TAU); c.fill(); ol(5);
      c.fillStyle = C.peleS; c.beginPath(); c.ellipse(d * 164, 20, 12, 22, d * 0.15, 0, TAU); c.fill();
      const ba = 0.25 * Math.sin(t * 3 + d); c.save(); c.translate(d * 162, 58); c.rotate(ba); // brinco de folha
      stroke(c, '#E9C15A', 4); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 22); c.stroke();
      c.fillStyle = VERDE; c.beginPath(); c.moveTo(0, 20); c.quadraticCurveTo(16, 42, 0, 66); c.quadraticCurveTo(-16, 42, 0, 20); c.fill(); stroke(c, VERDE_D, 3); c.stroke(); c.restore();
    });
    const rosto = () => { c.beginPath(); c.moveTo(0, -215); c.bezierCurveTo(108, -215, 165, -140, 165, -30); c.bezierCurveTo(165, 72, 128, 152, 60, 196); c.quadraticCurveTo(0, 230, -60, 196); c.bezierCurveTo(-128, 152, -165, 72, -165, -30); c.bezierCurveTo(-165, -140, -108, -215, 0, -215); c.closePath(); };
    const gF = c.createRadialGradient(-50, -70, 20, 0, 0, 270); gF.addColorStop(0, C.peleL); gF.addColorStop(0.55, C.pele); gF.addColorStop(1, C.peleS);
    rosto(); c.fillStyle = gF; c.fill();
    c.save(); rosto(); c.clip();
    c.fillStyle = 'rgba(140,70,40,0.28)'; c.beginPath(); c.moveTo(60, -200); c.bezierCurveTo(-60, -200, -160, -150, -170, -20); c.lineTo(-170, -230); c.lineTo(200, -230); c.lineTo(200, -10); c.bezierCurveTo(160, -120, 130, -150, 60, -150); c.closePath(); c.fill(); // sombra da franja
    [-1, 1].forEach((d) => { const g = c.createRadialGradient(d * 98, 74, 4, d * 98, 74, 56); g.addColorStop(0, 'rgba(230,110,110,0.42)'); g.addColorStop(1, 'rgba(230,110,110,0)'); c.fillStyle = g; c.fillRect(d * 98 - 60, 14, 120, 120); });
    c.fillStyle = 'rgba(160,90,55,0.45)'; const rr = mulberry32(5); for (let i = 0; i < 14; i++) { const d = i % 2 ? 1 : -1; c.beginPath(); c.arc(d * (50 + rr() * 70), 40 + rr() * 50, 2.4 + rr() * 1.4, 0, TAU); c.fill(); } // sardas
    c.restore();
    rosto(); ol(6);
    // olhos
    const pis = ((t * 0.42 + 0.31) % 1) < 0.045 && expr !== 'choque' ? 0.08 : 1;
    const ab = (expr === 'choque' ? 1.3 : expr === 'olhando' ? 0.72 : 1) * pis;
    const [gx, gy] = expr === 'olhando' ? [8, 9] : expr === 'preocupada' ? [-9, -8] : [0, 1];
    [-1, 1].forEach((d) => {
      const ex = d * 70, ey = -8, ew = 48, eh = 24 * ab;
      if (ab < 0.2) { stroke(c, L, 7); c.beginPath(); c.moveTo(ex - ew, ey); c.quadraticCurveTo(ex, ey + 12, ex + ew, ey); c.stroke(); }
      else {
        const amend = () => { c.beginPath(); c.moveTo(ex - ew, ey + 2); c.quadraticCurveTo(ex, ey - eh * 2, ex + ew, ey - 2); c.quadraticCurveTo(ex, ey + eh * 1.15, ex - ew, ey + 2); c.closePath(); };
        amend(); c.fillStyle = '#FFFFFF'; c.fill();
        c.save(); amend(); c.clip();
        const ir = expr === 'choque' ? 17 : 22, ix = ex + gx, iy = ey - eh * 0.35 + gy;
        const gI = c.createRadialGradient(ix - 4, iy - 4, 2, ix, iy, ir); gI.addColorStop(0, '#9A6A3C'); gI.addColorStop(1, '#4A2A16');
        c.fillStyle = gI; c.beginPath(); c.arc(ix, iy, ir, 0, TAU); c.fill();
        c.fillStyle = '#1A0C08'; c.beginPath(); c.arc(ix, iy, ir * 0.45, 0, TAU); c.fill();
        c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(ix - 6, iy - 7, 5.5, 0, TAU); c.fill(); c.beginPath(); c.arc(ix + 6, iy + 5, 2.4, 0, TAU); c.fill();
        c.fillStyle = 'rgba(120,60,40,0.25)'; c.fillRect(ex - ew, ey - eh * 2, ew * 2, eh * 0.7); // sombra da pálpebra
        c.restore();
        stroke(c, L, 7); c.beginPath(); c.moveTo(ex - ew - 4, ey + 3); c.quadraticCurveTo(ex, ey - eh * 2 - 2, ex + ew + 5, ey - 3); c.stroke();
        stroke(c, L, 4); [[0.7, -0.9], [0.86, -0.6], [1, -0.25]].forEach(([k, a]) => { const px = ex + d * ew * k, py = ey - eh * (k > 0.95 ? 0.2 : 1.1) * (1.2 - k * 0.5); c.beginPath(); c.moveTo(px, py); c.lineTo(px + d * 14, py - 12 * -a * -1 - 6); c.stroke(); }); // cílios
        stroke(c, 'rgba(43,18,56,0.45)', 3); c.beginPath(); c.moveTo(ex - ew + 8, ey + 6); c.quadraticCurveTo(ex, ey + eh * 1.05, ex + ew - 6, ey + 4); c.stroke();
        stroke(c, 'rgba(150,80,50,0.5)', 3.5); c.beginPath(); c.moveTo(ex - ew + 6, ey - eh * 2 - 12); c.quadraticCurveTo(ex, ey - eh * 2 - 24, ex + ew - 4, ey - eh * 2 - 14); c.stroke(); // dobra da pálpebra
      }
      // sobrancelha
      const sb = expr === 'choque' ? [-30, -40, -26] : expr === 'preocupada' ? [-30, -10, 4] : [0, -8, 2];
      const xi = d * 28, xo = d * 116, yb = -76;
      c.fillStyle = C.cabS; c.beginPath();
      c.moveTo(xi, yb + sb[0] * (expr === 'preocupada' ? 1 : 0.7));
      c.quadraticCurveTo(d * 72, yb - 22 + sb[1], xo, yb + 8 + sb[2]);
      c.quadraticCurveTo(d * 72, yb - 6 + sb[1], xi, yb + 14 + sb[0] * (expr === 'preocupada' ? 1 : 0.7));
      c.closePath(); c.fill();
    });
    // nariz
    stroke(c, C.peleS, 6); c.beginPath(); c.moveTo(10, 4); c.quadraticCurveTo(22, 52, 10, 68); c.quadraticCurveTo(0, 74, -12, 66); c.stroke();
    c.fillStyle = 'rgba(255,240,225,0.6)'; c.beginPath(); c.ellipse(-4, 40, 6, 14, 0, 0, TAU); c.fill();
    // boca
    c.save(); c.translate(0, 126);
    if (expr === 'choque') {
      const ab2 = 1 + 0.08 * Math.sin(t * 9);
      c.fillStyle = '#4A0F1C'; c.beginPath(); c.ellipse(0, 6, 34, 46 * ab2, 0, 0, TAU); c.fill();
      c.save(); c.beginPath(); c.ellipse(0, 6, 34, 46 * ab2, 0, 0, TAU); c.clip();
      c.fillStyle = '#FFFFFF'; c.fillRect(-34, -44, 68, 18); c.fillStyle = '#D0606C'; c.beginPath(); c.ellipse(0, 46, 26, 20, 0, 0, TAU); c.fill(); c.restore();
      c.beginPath(); c.ellipse(0, 6, 34, 46 * ab2, 0, 0, TAU); ol(9, C.boca);
    } else if (expr === 'preocupada') {
      c.fillStyle = C.boca; c.beginPath(); c.moveTo(-34, 6); c.quadraticCurveTo(-18, -6, -4, 2); c.quadraticCurveTo(14, -8, 34, 8); c.quadraticCurveTo(10, 22, -34, 6); c.fill();
      stroke(c, C.bocaS, 4); c.beginPath(); c.moveTo(-32, 6); c.quadraticCurveTo(-14, 2, 0, 6); c.quadraticCurveTo(16, 2, 32, 8); c.stroke();
    } else {
      c.fillStyle = C.boca; c.beginPath(); c.moveTo(-36, 2); c.quadraticCurveTo(-18, -12, 0, -4); c.quadraticCurveTo(18, -12, 36, 2); c.quadraticCurveTo(0, 26, -36, 2); c.fill();
      stroke(c, C.bocaS, 4); c.beginPath(); c.moveTo(-34, 2); c.quadraticCurveTo(0, 8, 34, 2); c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.4)'; c.beginPath(); c.ellipse(-8, 12, 10, 3.5, 0, 0, TAU); c.fill();
    }
    c.restore();
    // franja lateral e mechas da frente
    const gH2 = c.createLinearGradient(-180, -230, 120, 200); gH2.addColorStop(0, C.cabL); gH2.addColorStop(0.5, C.cab); gH2.addColorStop(1, C.cabS);
    c.fillStyle = gH2;
    c.beginPath(); c.moveTo(20, -150); c.quadraticCurveTo(40, -200, 30, -238); c.lineTo(86, -238); c.quadraticCurveTo(72, -200, 70, -176); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(52, -232); c.bezierCurveTo(-60, -236, -172, -176, -180, -40); c.bezierCurveTo(-188, 62, -176, 170, -204, 268); c.quadraticCurveTo(-160, 206, -150, 62); c.bezierCurveTo(-142, -50, -86, -124, 30, -152); c.quadraticCurveTo(8, -176, 52, -232); c.closePath(); c.fill(); ol(5);
    c.beginPath(); c.moveTo(64, -230); c.bezierCurveTo(152, -218, 194, -132, 184, -20); c.bezierCurveTo(178, 82, 198, 182, 218, 252); c.quadraticCurveTo(170, 192, 158, 72); c.bezierCurveTo(150, -40, 132, -142, 64, -178); c.closePath(); c.fill(); ol(5);
    stroke(c, 'rgba(255,214,170,0.35)', 8); [[30, -200, -120, -110], [-10, -214, -150, -60], [110, -200, 168, -40]].forEach(([a, b, d, e]) => { c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo((a + d) / 2 - 10, (b + e) / 2 - 30, d, e); c.stroke(); });
    stroke(c, 'rgba(30,10,4,0.5)', 4); [[-40, -180, -140, -40], [140, -120, 176, 100]].forEach(([a, b, d, e]) => { c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo((a + d) / 2, (b + e) / 2 - 20, d, e); c.stroke(); });
    c.save(); c.translate(-118, -168); c.rotate(-0.6); c.fillStyle = ROXO_L; c.beginPath(); c.roundRect(-40, -11, 80, 22, 11); c.fill(); stroke(c, L, 4); c.stroke(); c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(-22, 0, 4, 0, TAU); c.arc(0, 0, 4, 0, TAU); c.arc(22, 0, 4, 0, TAU); c.fill(); c.restore(); // presilha
    if (expr === 'choque') { const g = (t * 0.9) % 1; c.save(); c.globalAlpha = 1 - g * 0.6; c.translate(146, -110 + g * 40); c.fillStyle = '#A9C8F5'; c.beginPath(); c.moveTo(0, -22); c.quadraticCurveTo(16, 4, 0, 12); c.quadraticCurveTo(-16, 4, 0, -22); c.fill(); stroke(c, L, 3.5); c.stroke(); c.restore(); }
  });
  // 5 · mãos e celular
  if (pose === 'fone') { celularMae(c, 120, 400, -0.22, 1, false, t); maoM(c, 152, 540, -0.3, 1.05, 'segura'); }
  if (pose === 'cabeca') { c.save(); c.translate(hx, hy); maoM(c, -200, -110, 0.6, 1.05, 'aberta'); c.save(); c.scale(-1, 1); maoM(c, -200, -110, 0.6, 1.05, 'aberta'); c.restore(); c.restore(); }
  if (pose === 'queixo') { maoM(c, -6 + hx, 262 + hy, 0.15, 1.05, 'punho'); celularMae(c, 215, 360, 0.12, 1.25, true, t); maoM(c, 228, 520, 0.1, 1.1, 'segura'); }
  c.restore();
}

// =====================================================================
// 0 · ABERTURAS COM A MÃE (tools/abertura.py · ABERTURA=1 mãe e filho, ABERTURA=2 só a mãe)
// =====================================================================
const MAE = {
  a1f1: cv_('a1Fala1', 'Filho, sai da tela do celular!'), a1f2: cv_('a1Fala2', 'Você já tá no celular há quanto tempo?'), a1grito: cv_('a1Grito', 'SEIS HORAS?!'),
  a2f1: cv_('a2Fala1', 'Quantas horas os meus filhos já mexeram no celular hoje, nessas férias?'), a2grito: cv_('a2Grito', 'SEIS HORAS?! NÃO É POSSÍVEL!'),
  a2f3: cv_('a2Fala3', 'O que eu vou fazer para que eles saiam das telas?'), ferias: cv_('a2Ferias', 'nessas férias'),
  t1a: cv_('thaisAbre1', 'VOCÊ NÃO QUER'), t1b: cv_('thaisAbre2', 'QUE ISSO ACONTEÇA'),
  t1c: ABERTURA === 2 ? cv_('a2Thais3', 'COM VOCÊ, NÉ?') : cv_('a1Thais3', 'COM O SEU FILHO, NÉ?'),
  filhos: lista_('a2Filhos', ['Theo · 9 anos', 'Bia · 6 anos']), app: cv_('a2App', 'Família'), thais: cv_('thaisNome', 'Thaís · Tia Tatá'),
};
// balão de fala: as palavras estalam no tempo em que são faladas (palavra i do texto = palavra i+idx0 da fala)
function balao(c, t, fala, texto, x, y, o = {}) {
  const { px = 58, maxW = 860, cauda = 0, grito = false, idx0 = 0, rot = 0, alpha = 1 } = o;
  const f = FM[fala]; if (!f || alpha <= 0) return;
  const ws = texto.split(/\s+/).filter(Boolean);
  const tW = (i) => { const w = f.w[Math.min(idx0 + i, f.w.length - 1)]; return w ? w[1] : f.t0; };
  const t0 = tW(0) - 0.12; if (t < t0) return;
  const font = grito ? FONT.d(px) : FONT.u(px, 900);
  c.save(); c.font = font;
  const sp = c.measureText(' ').width, lh = px * 1.2, padX = grito ? 70 : 50, padY = grito ? 60 : 34;
  const lines = [[]]; let cx = 0;
  ws.forEach((w, i) => { const ww = c.measureText(w).width; if (cx > 0 && cx + sp + ww > maxW) { lines.push([]); cx = 0; } const x0 = cx > 0 ? cx + sp : 0; lines[lines.length - 1].push([w, i, x0, ww]); cx = x0 + ww; });
  const lw = lines.map((l) => l[l.length - 1][2] + l[l.length - 1][3]);
  const bw = Math.max(...lw) + padX * 2, bh = lines.length * lh + padY * 2;
  const e = popS(t, t0, 0.3, 2.6);
  c.globalAlpha = alpha; c.translate(x, y); c.rotate(rot); c.scale(e, e);
  if (grito) {
    const [sx, sy] = shake(t, tW(0), 16, 5); c.translate(sx, sy);
    const n = 26, rx = bw / 2 + 30, ry = bh / 2 + 34;
    const pts = []; for (let k = 0; k < n; k++) { const a = (k / n) * TAU, r = k % 2 ? 0.84 : 1.06; pts.push([Math.cos(a) * rx * r, Math.sin(a) * ry * r]); }
    const path = () => { c.beginPath(); pts.forEach(([a, b], k) => (k ? c.lineTo(a, b) : c.moveTo(a, b))); c.closePath(); };
    c.save(); c.translate(10, 14); path(); c.fillStyle = 'rgba(20,6,40,0.35)'; c.fill(); c.restore();
    path(); c.fillStyle = FRIO.alerta; c.fill(); c.strokeStyle = INK; c.lineWidth = 9; c.lineJoin = 'round'; c.stroke();
  } else {
    c.fillStyle = 'rgba(58,17,102,0.22)'; c.beginPath(); c.roundRect(-bw / 2 + 8, -bh / 2 + 12, bw, bh, 44); c.fill();
    const tx = cauda * bw * 0.32;
    c.fillStyle = '#FFFFFF'; c.strokeStyle = INK; c.lineWidth = 7; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(tx - 34, bh / 2 - 6); c.lineTo(tx + 26 * Math.sign(cauda || 1) + cauda * 70, bh / 2 + 70); c.lineTo(tx + 34, bh / 2 - 6); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.roundRect(-bw / 2, -bh / 2, bw, bh, 44); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(tx - 30, bh / 2 - 4); c.lineTo(tx + 30, bh / 2 - 4); c.lineWidth = 10; c.strokeStyle = '#FFFFFF'; c.stroke();
  }
  c.font = font; c.textBaseline = 'middle'; c.textAlign = 'center';
  lines.forEach((l, li) => l.forEach(([w, i, x0, ww]) => {
    const we = popS(t, tW(i) - 0.04, 0.2, 2.8); if (we <= 0) return;
    const wx = -lw[li] / 2 + x0 + ww / 2, wy = -bh / 2 + padY + lh * (li + 0.5);
    c.save(); c.translate(wx, wy); c.scale(we, we); c.fillStyle = grito ? '#FFFFFF' : INK; c.fillText(w, 0, 2); c.restore();
  }));
  c.restore();
}
// dedão (cápsula de pele com unha), da base até a ponta, em coordenadas do celular
function dedao(c, base, tip, w = 124) {
  const a = Math.atan2(tip[1] - base[1], tip[0] - base[0]) + Math.PI / 2, len = Math.hypot(tip[0] - base[0], tip[1] - base[1]);
  c.save(); c.translate(base[0], base[1]); c.rotate(a);
  c.fillStyle = PELE[0]; c.strokeStyle = INK; c.lineWidth = 12;
  c.beginPath(); c.roundRect(-w / 2, -len - w / 2, w, len + w, w / 2); c.fill(); c.stroke();
  c.fillStyle = LAV; c.beginPath(); c.roundRect(-w * 0.32, -len - w * 0.38, w * 0.64, w * 0.62, w * 0.28); c.fill(); c.lineWidth = 7; c.stroke(); // unha lilás
  c.strokeStyle = PELE_S[0]; c.lineWidth = 8; c.beginPath(); c.moveTo(-w * 0.26, -len * 0.42); c.quadraticCurveTo(0, -len * 0.36, w * 0.26, -len * 0.42); c.stroke(); // dobra
  c.restore();
}
// as mãos da mãe segurando um celular (vista dela). x, y, s como em fone(); draw pinta a tela 1080×1920.
function maosFone(c, t, x, y, s, draw, o = {}) {
  const { treme = 0, sai = 0, rot = 0, so = false } = o;
  const tr = treme > 0 ? [treme * 12 * Math.sin(t * 61), treme * 9 * Math.sin(t * 47 + 1)] : [0, 0];
  c.save(); c.translate(x + tr[0], y + tr[1]); c.rotate(rot); c.scale(s, s);
  const lados = so ? [-1] : [-1, 1], dy = sai * 1500;
  // mangas e palmas (atrás do celular)
  lados.forEach((d) => {
    c.save(); c.translate(0, dy);
    const manga = () => { c.beginPath(); c.moveTo(d * 600, 860); c.quadraticCurveTo(d * 700, 1300, d * 860, 1900); };
    manga(); c.strokeStyle = INK; c.lineWidth = 344; c.lineCap = 'round'; c.stroke();
    manga(); c.strokeStyle = ROXO_L; c.lineWidth = 320; c.stroke();
    c.strokeStyle = ROXO; c.lineWidth = 22; c.beginPath(); c.moveTo(d * 450, 1080); c.lineTo(d * 770, 1000); c.stroke(); // punho
    c.fillStyle = PELE[0]; c.strokeStyle = INK; c.lineWidth = 12;
    c.beginPath(); c.ellipse(d * 590, 640, 170, 300, d * 0.12, 0, TAU); c.fill(); c.stroke();
    c.restore();
  });
  // sombra do celular e o celular
  c.fillStyle = 'rgba(10,3,24,0.35)'; c.beginPath(); c.roundRect(-560, -960, 1180, 2020, 150); c.fill();
  fone(c, 0, 0, 1, 0, draw);
  // dedões na frente
  lados.forEach((d) => { c.save(); c.translate(0, dy); dedao(c, [d * 660, 1010], [d * 430, 830]); c.restore(); });
  c.restore();
}
// sala à noite: parede roxa, janela com lua, relógio, sofá
function salaNoite(c, t, o = {}) {
  const { giro = 0 } = o;
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#34145E'); g.addColorStop(1, '#1B0B33'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(255,255,255,0.03)'; for (let i = 0; i < 9; i++) c.fillRect(i * 130, 0, 6, 1500); // listras do papel de parede
  // janela
  c.fillStyle = '#0E0620'; c.beginPath(); c.roundRect(660, 170, 330, 300, 22); c.fill(); stroke(c, '#5A3A8A', 14); c.stroke();
  c.save(); c.beginPath(); c.roundRect(660, 170, 330, 300, 22); c.clip();
  c.fillStyle = LAV; c.beginPath(); c.arc(900, 250, 42, 0, TAU); c.fill(); c.fillStyle = '#0E0620'; c.beginPath(); c.arc(920, 236, 38, 0, TAU); c.fill();
  const r = mulberry32(12); for (let i = 0; i < 9; i++) brilho(c, 680 + r() * 280, 190 + r() * 260, 8 * (0.6 + 0.4 * Math.sin(t * 3 + i)), 0.9, '#E6D6FB');
  c.restore(); stroke(c, '#5A3A8A', 10); c.beginPath(); c.moveTo(825, 170); c.lineTo(825, 470); c.moveTo(660, 320); c.lineTo(990, 320); c.stroke();
  // relógio de parede: dispara quando ela pergunta "há quanto tempo?"
  c.save(); c.translate(250, 320);
  c.fillStyle = '#FBF8FF'; c.beginPath(); c.arc(0, 0, 120, 0, TAU); c.fill(); stroke(c, ROXO_L, 18); c.stroke();
  stroke(c, INK, 8); for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; c.beginPath(); c.moveTo(Math.cos(a) * 88, Math.sin(a) * 88); c.lineTo(Math.cos(a) * 104, Math.sin(a) * 104); c.stroke(); }
  const am = -Math.PI / 2 + 0.4 + t * 0.2 + giro * TAU * 4, ah = -Math.PI / 2 + 2.4 + (t * 0.2 + giro * TAU * 4) / 12;
  stroke(c, INK, 12); c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(ah) * 52, Math.sin(ah) * 52); c.stroke();
  stroke(c, ROXO, 8); c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(am) * 84, Math.sin(am) * 84); c.stroke();
  c.fillStyle = INK; c.beginPath(); c.arc(0, 0, 12, 0, TAU); c.fill(); c.restore();
  // chão e sofá
  c.fillStyle = '#150828'; c.fillRect(0, 1760, W, 160); c.fillStyle = 'rgba(172,98,234,0.18)'; c.beginPath(); c.ellipse(560, 1840, 520, 60, 0, 0, TAU); c.fill();
  c.fillStyle = '#5B2A9A'; c.strokeStyle = INK; c.lineWidth = 8;
  c.beginPath(); c.roundRect(430, 1120, 700, 460, 90); c.fill(); c.stroke();
  c.fillStyle = '#4A2084'; c.beginPath(); c.roundRect(380, 1480, 760, 300, 70); c.fill(); c.stroke();
  c.fillStyle = '#5B2A9A'; c.beginPath(); c.roundRect(360, 1340, 130, 440, 60); c.fill(); c.stroke();
  c.fillStyle = '#7A3FC8'; c.beginPath(); c.roundRect(500, 1200, 200, 170, 50); c.fill(); c.stroke(); // almofada
}
// ícones de app subindo do celular do filho
function bolhasApp(c, t, x, y, t1) {
  const K = [['camera', '#4E6E9A'], ['zap', '#6E5B8A'], ['sino', '#5B6788'], ['camera', '#AC62EA']];
  for (let i = 0; i < 7; i++) {
    const p0 = 0.3 + i * 0.45, d = t - p0; if (d < 0 || d > 1.4 || p0 > t1) continue;
    const r = mulberry32(70 + i), u = d / 1.4, [k, col] = K[i % 4];
    const bx = x + (r() - 0.5) * 260 + Math.sin(d * 4 + i) * 20, by = y - 60 - u * 420, e = popS(t, p0, 0.25, 2.6);
    c.save(); c.globalAlpha = 1 - u * u; c.translate(bx, by); c.scale(e * 0.9, e * 0.9);
    c.fillStyle = col; c.beginPath(); c.roundRect(-38, -38, 76, 76, 20); c.fill(); stroke(c, INK, 5); c.stroke(); icon(c, k, 0, 0, 24, '#FFFFFF'); c.restore();
  }
}
// sala de dia, desfocada (abertura 2)
function salaDia(c, t) {
  c.fillStyle = '#EDE2FA'; c.fillRect(0, 0, W, H);
  c.save(); c.filter = 'blur(22px)';
  c.fillStyle = '#FFFFFF'; c.globalAlpha = 0.9; c.beginPath(); c.roundRect(-60, 120, 520, 760, 40); c.fill(); c.globalAlpha = 1; // janela clara
  c.fillStyle = '#D9C6F4'; c.fillRect(560, 420, 560, 30); c.fillRect(560, 760, 560, 30); // prateleiras
  [[640, 360, ROXO_L], [780, 340, SOL], [940, 370, AZUL], [700, 700, VERDE], [900, 690, ROXO]].forEach(([a, b, col]) => { c.fillStyle = col; c.beginPath(); c.roundRect(a - 50, b - 70, 100, 130, 20); c.fill(); });
  c.fillStyle = VERDE; for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(140 + i * 40, 980 - i * 30, 70, 30, -0.6 + i * 0.2, 0, TAU); c.fill(); } // planta
  c.fillStyle = '#C7AEEF'; c.fillRect(0, 1450, W, 470); // bancada
  c.restore();
}
// app de família da mãe: os dois filhos e o tempo de tela de hoje subindo
function telaFamilia(c, t, o) {
  const { tc, seis, tp } = o;
  c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, W, H);
  c.fillStyle = INK; c.font = FONT.u(34, 800); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText('9:41', 70, 78);
  c.textAlign = 'right'; c.fillText('▮▮▮  100%', W - 70, 78); c.textAlign = 'left';
  c.font = FONT.u(92, 900); c.fillText(MAE.app, 60, 280);
  c.fillStyle = '#8A7AA6'; c.font = FONT.u(40, 800); c.fillText(cv_('a2AppSub', 'Tempo de tela · hoje'), 60, 350);
  const u = ramp(t, tc, seis + 0.15), MIN = [407 * Math.pow(u, 1.6), 252 * Math.pow(u, 1.3)];
  MAE.filhos.slice(0, 2).forEach((nome, j) => {
    const cy = 690 + j * 590, e = popS(t, tp + j * 0.12, 0.3, 2.4); if (e <= 0) return;
    const [nm, idade] = nome.split('·').map((x) => x.trim()), m = MIN[j], quente = clamp((m - 120) / 200);
    c.save(); c.translate(540, cy); c.scale(e, e); c.translate(-540, -cy);
    c.fillStyle = j === 0 && t > seis ? mixC('#F3ECFD', '#FFE3E1', clamp((t - seis) * 4)) : '#F3ECFD'; c.beginPath(); c.roundRect(40, cy - 260, 1000, 520, 50); c.fill();
    c.fillStyle = j ? VERDE : AZUL; c.beginPath(); c.arc(160, cy - 150, 76, 0, TAU); c.fill();
    c.fillStyle = '#FFFFFF'; c.font = FONT.d(84); c.textAlign = 'center'; c.fillText(nm[0] || '?', 160, cy - 120);
    c.textAlign = 'left'; c.fillStyle = INK; c.font = FONT.u(66, 900); c.fillText(nm, 270, cy - 160);
    c.fillStyle = '#8A7AA6'; c.font = FONT.u(40, 800); c.fillText(idade || '', 270, cy - 106);
    c.font = FONT.u(210, 900); c.fillStyle = t < tc ? '#C9BEDA' : mixC(INK, FRIO.alerta, quente);
    c.fillText(t < tc ? '—' : hm(m), 70, cy + 120);
    const bw = 920, fr = clamp(m / 420);
    c.fillStyle = '#E2D6F3'; c.beginPath(); c.roundRect(80, cy + 160, bw, 40, 20); c.fill();
    c.fillStyle = mixC(VERDE, FRIO.alerta, quente); c.beginPath(); c.roundRect(80, cy + 160, Math.max(40, bw * fr), 40, 20); c.fill();
    c.fillStyle = INK; c.fillRect(80 + bw * (120 / 420) - 3, cy + 148, 6, 64);
    c.fillStyle = '#8A7AA6'; c.font = FONT.u(34, 800); c.fillText(cv_('a2Limite', 'limite sugerido: 2h'), 80 + bw * (120 / 420) + 16, cy + 240);
    if (j === 0 && t > seis) { const a = popS(t, seis + 0.1, 0.3, 2.6); c.save(); c.translate(820, cy - 150); c.scale(a, a); c.fillStyle = FRIO.alerta; c.beginPath(); c.roundRect(-190, -40, 380, 80, 40); c.fill(); c.fillStyle = '#FFFFFF'; c.font = FONT.u(36, 900); c.textAlign = 'center'; c.fillText(cv_('a2Alerta', '3x acima do limite'), 0, 13); c.restore(); }
    c.restore();
  });
  // barra de abas
  c.fillStyle = '#F6F1FC'; c.fillRect(0, 1700, W, 220); c.fillStyle = '#C9BEDA';
  [180, 420, 660, 900].forEach((x, k) => { c.beginPath(); c.roundRect(x - 34, 1760, 68, 68, 18); c.fill(); });
  c.fillStyle = ROXO; c.beginPath(); c.roundRect(420 - 34, 1760, 68, 68, 18); c.fill();
}
// a fala da Thaís: o celular cresce até a tela tomar o quadro, escurece e a pergunta entra
function thaisPergunta(c, t) {
  const ag = Wd(2, 'agora'), some = 1 - ramp(t, ag - 0.3, ag - 0.02), v = ramp(t, F('t1') + 0.25, F('t1') + 0.55) * some;
  if (v <= 0) return;
  c.fillStyle = `rgba(13,11,20,${0.86 * v})`; c.fillRect(0, 0, W, H);
  c.save(); c.globalAlpha = some;
  chunky(c, MAE.t1a, 540, 930, 100, { t0: Wd('t1', 'voce'), stag: 0.03, white: true, shadow: '#140A24', maxW: 980 });
  chunky(c, MAE.t1b, 540, 1060, 100, { t0: Wd('t1', 'isso'), stag: 0.03, white: true, shadow: '#140A24', maxW: 980 });
  chunky(c, MAE.t1c, 540, 1200, 104, { t0: Wd('t1', 'com'), stag: 0.03, c1: '#9ED65F', c2: '#3F7A16', shadow: '#140A24', maxW: 1000 });
  const e = E.outBack(ramp(t, F('t1') + 0.1, F('t1') + 0.5), 1.4);
  if (e > 0) {
    janela(c, 540, 1530, 300, 300, 150, (cc, w, h) => cover(cc, 'tata', 0, 0, w, h, 1.15, [0.5, 0.36]), { sc: e, aro: '#FFFFFF' });
    pill(c, MAE.thais, 540, 1730, { t0: F('t1') + 0.25, px: 44, bgc: VERDE, bg2: VERDE_D });
  }
  c.restore();
}
function sMae1(c, t) {
  const ts = Fe('m1') + 0.15, seis = Wd('m2', 'seis'), tv = Wd('m1', 'voce');
  if (t < ts) { // a sala: a mãe chama, o filho nem olha
    const zq = E.inCubic(ramp(t, Wd('m1', 'quanto'), ts)), z = 1 + 0.025 * t + 0.35 * zq;
    const fx = lerp(540, 790, zq), fy = lerp(960, 1470, zq);
    c.save(); c.translate(fx, fy); c.scale(z, z); c.translate(-fx, -fy);
    salaNoite(c, t, { giro: E.inOutCubic(ramp(t, Wd('m1', 'quanto') - 0.1, ts)) });
    pessoa(c, 790, 1250, 1.2, 2, t, { fone: 0.8 });
    c.save(); c.globalCompositeOperation = 'screen'; const gl = c.createRadialGradient(790, 1470, 10, 790, 1420, 420); gl.addColorStop(0, 'rgba(150,160,255,0.45)'); gl.addColorStop(1, 'rgba(150,160,255,0)'); c.fillStyle = gl; c.fillRect(330, 950, 900, 900); c.restore();
    bolhasApp(c, t, 790, 1430, ts - 0.4);
    const en = E.outBack(ramp(t, 0, 0.45), 1.2);
    pessoa(c, lerp(-300, 250, en), 1200, 1.4, 0, t, { poseT: t < tv ? 'agita' : 'unha' });
    c.restore();
    balao(c, t, 'm1', MAE.a1f1, 540, 640, { cauda: -1, alpha: 1 - ramp(t, tv - 0.12, tv - 0.02) });
    balao(c, t, 'm1', MAE.a1f2, 540, 640, { cauda: -1, idx0: MAE.a1f1.split(/\s+/).length });
    // a mão dela entra e pega o celular
    const pu = ramp(t, ts - 0.28, ts); if (pu > 0) { c.save(); c.translate(lerp(-200, 660, E.outCubic(pu)), lerp(1900, 1480, E.outCubic(pu))); c.scale(2.2, 2.2); maoPuxa(c, 0, 0, -0.4); c.restore(); }
    return;
  }
  // a vista da mãe: o celular do filho na mão dela, o tempo de tela subindo
  c.save(); c.filter = 'blur(18px)'; salaNoite(c, t, { giro: 1 }); c.restore();
  c.fillStyle = 'rgba(13,6,26,0.45)'; c.fillRect(0, 0, W, H);
  const ch = E.outBack(ramp(t, ts, ts + 0.4), 1.3), zf = E.inOutCubic(ramp(t, F('t1') - 0.15, F('t1') + 0.45));
  const s = lerp(lerp(0.12, 0.6, ch), 1, zf), x = lerp(lerp(790, 540, ch), 540, zf), y = lerp(lerp(1470, 1010, ch), 960, zf), rot = (1 - ch) * 0.7;
  const conta = E.inOutSine(ramp(t, ts + 0.35, seis + 0.05));
  maosFone(c, t, x, y, s, (cc) => telaRelatorio(cc, t, { conta, alerta: clamp((t - seis) * 4) }), { rot, sai: Math.max(1 - ramp(t, ts + 0.05, ts + 0.4), zf * 1.3), treme: t > seis ? Math.exp(-(t - seis) * 1.5) : 0 });
  balao(c, t, 'm2', MAE.a1grito, 540, 260, { grito: true, px: 110, rot: -0.04, alpha: 1 - zf });
  thaisPergunta(c, t);
}
function sMae2(c, t) {
  const tA = Wd('m1', 'celular') - 0.05, seis = Wd('m2', 'seis'), t3 = F('m3');
  salaDia(c, t);
  if (t < tA) { // ela pega o celular para conferir
    const e = E.outCubic(ramp(t, 0, 0.5)), z = 1 + 0.025 * t;
    c.save(); c.translate(540, 1920); c.scale(z, z); c.translate(-540, -1920);
    maeIlustrada(c, 540, lerp(1300, 1140, e), 1.32, t, { expr: 'olhando', pose: 'fone' });
    c.restore();
  } else if (t < seis) { // a vista dela: o app de família, os contadores subindo
    const sobe = E.outCubic(ramp(t, tA, tA + 0.35));
    maosFone(c, t, 540, lerp(1500, 1010, sobe), 0.6, (cc) => telaFamilia(cc, t, { tc: tA + 0.3, seis, tp: tA + 0.05 }), { so: true });
  } else if (t < t3 - 0.05) { // a reação
    const e = E.outBack(ramp(t, seis, seis + 0.25), 1.6), k = lerp(0.92, 1, e);
    c.save(); c.translate(540, 1920); c.scale(k, k); c.translate(-540, -1920);
    maeIlustrada(c, 540, 1220, 1.6, t, { expr: 'choque', pose: 'cabeca' });
    c.restore();
  } else { // e agora? o que fazer?
    const z = 1 + 0.03 * (t - t3);
    c.save(); c.translate(540, 1920); c.scale(z, z); c.translate(-540, -1920);
    maeIlustrada(c, 540, 1130, 1.35, t, { expr: 'preocupada', pose: 'queixo' });
    c.restore();
    for (let k = 0; k < 3; k++) { const d = t - t3 - 0.25 - k * 0.35; if (d < 0) continue; const e = popS(t, t3 + 0.25 + k * 0.35, 0.3, 2.6), px = [210, 870, 800][k], py = [760, 700, 980][k] + 10 * Math.sin(t * 3 + k); c.save(); c.translate(px, py); c.rotate([-0.25, 0.2, 0.3][k]); c.scale(e, e); chunky(c, '?', 0, 40, [150, 120, 90][k], { t0: -10, white: false }); c.restore(); }
  }
  if (t < seis) balao(c, t, 'm1', MAE.a2f1, 540, 260, { px: 54, maxW: 820, cauda: 0.4 });
  else if (t < t3 - 0.05) balao(c, t, 'm2', MAE.a2grito, 540, 300, { grito: true, px: 92, maxW: 760, rot: -0.04 });
  else balao(c, t, 'm3', MAE.a2f3, 540, 300, { px: 56, maxW: 820, cauda: 0.3 });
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
const TR = 0.3;
// [início (s), cena, transição]
const CENAS = () => [
  [0, ABERTURA === 1 ? sMae1 : ABERTURA === 2 ? sMae2 : sRelatorio],
  [Wd(2, 'agora'), sImagina, 'cut'],
  [F(3) - 0.15, (c, t) => sMotivo(c, t, 0), 'cut'],
  [F(4) - 0.1, (c, t) => sMotivo(c, t, 1), 'left'],
  [F(5) - 0.1, (c, t) => sMotivo(c, t, 2), 'left'],
  [F(6) - 0.05, (c, t) => sMotivo(c, t, 3), 'left'],
  [F(7) - 0.1, (c, t) => sMotivo(c, t, 4), 'left'],
  [F(8) - 0.15, sOferta, 'up'],
  [F(9) - 0.1, sJaneiro, 'left'],
  [F(10) - 0.15, sZap, 'up'],
  [F(11) - 0.2, sFecho, 'up'],
];
let SC = null;
function frame(t) {
  T = t;
  const c = ctx;
  if (!SC) SC = CENAS();
  c.save(); c.letterSpacing = '0px'; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  let k = 0; while (k + 1 < SC.length && t >= SC[k + 1][0] - (SC[k + 1][2] === 'cut' ? 0 : TR)) k++;
  const [start, fn, tr] = SC[k], prev = k > 0 ? SC[k - 1][1] : null;
  c.fillStyle = OFF; c.fillRect(0, 0, W, H);
  if (k > 0 && t < start && tr !== 'cut') push(c, t, start - TR, start, tr, prev, fn);
  else fn(c, t);
  c.restore();
}

window.seek = (t) => frame(clamp(t, 0, DUR - 1e-6));
const FOTOS = {
  tata: 'thais_apresentando.jpg', kids: 'kids_posturas_arvore.jpg', sentados: 'thais_kids_sentados.jpg', plantio: 'plantio_thais_kids.jpg',
  bolo: 'bolo_kids_em_pe.jpg', bolomesa: 'bolo_kids_mesa.jpg', mandala: 'mandala_criancas_novelos.jpg',
  arvore: 'pintura_arvore.jpg', bolinhas: 'pintura_bolinhas.jpg', espetinho: 'pintura_espetinho.jpg',
};
window.ready = Promise.all([
  ...['700 100px Fredoka', '600 100px Fredoka', '700 40px Nunito', '800 40px Nunito', '900 40px Nunito', '400 60px Courgette', '700 60px DejaVuB'].map((f) => document.fonts.load(f, 'ÁÇÃÕÉÍÊÔ áçãõéêíô ª º° ▲▮‹−')),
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
