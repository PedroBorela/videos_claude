// Showreel — every frame is a pure function of time: window.seek(t) paints frame t.
// No transitions, timers or carried state. Seeded noise only (mulberry32).
(() => {
'use strict';
const W = 1080, H = 1920, FPS = 60, DUR = 15;
// Controles do Estúdio (estudio.json → window.CONTROLES). Sem controle, vale o padrão.
const CTRL = window.CONTROLES || {};
const cv_ = (k, d) => (CTRL[k] === undefined || CTRL[k] === null || CTRL[k] === '' ? d : CTRL[k]);
const cn_ = (k, d) => (Number.isFinite(+CTRL[k]) && CTRL[k] !== '' && CTRL[k] !== null ? +CTRL[k] : d);
const lista_ = (k, d) => { const v = cv_(k, null); return v ? String(v).split(',').map((x) => x.trim()).filter(Boolean) : d; };
const BG = cv_('corFundo', '#141413'), INK = cv_('corTinta', '#F0EEE6'), AC = cv_('corDestaque', '#D97757'), TILE = cv_('corBloco', '#262522');
const hexRgb = (h) => { const n = parseInt(String(h).replace('#', '').padEnd(6, '0').slice(0, 6), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const INKRGB = hexRgb(INK).join(',');
const inkA = (a) => `rgba(${INKRGB},${a})`;
const BEATS = window.BEATS || { offset: 0, period: 60 / 128 };
const P = BEATS.period;
const B = (i) => BEATS.offset + i * P;
const TAU = Math.PI * 2;

const cv = document.getElementById('c');
cv.width = W; cv.height = H;
const out = cv.getContext('2d', { alpha: false });
const mk = () => { const k = document.createElement('canvas'); k.width = W; k.height = H; return k; };
const work = mk(), ctx = work.getContext('2d', { alpha: false });
const aux = mk(), actx = aux.getContext('2d', { alpha: false });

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
const rnd = (n) => mulberry32(Math.imul(n | 0, 2654435761) >>> 0)();
const sumBeats = (t, list, amt, dur, ez = E.outExpo) => list.reduce((s, i) => s + amt * ez(ramp(t, B(i), B(i) + dur)), 0);

// ---------- type ----------
const dfont = (c, px) => { c.font = `700 condensed ${px}px Disp`; c.fontStretch = 'condensed'; };
const ufont = (c, px, w = 400) => { c.font = `${w} ${px}px UIF`; c.fontStretch = 'normal'; };
let LAY = null;
function lay() {
  if (LAY) return LAY;
  const meas = (s, px) => { dfont(ctx, px); const m = ctx.measureText(s); return { s, px, w: m.width, a: m.actualBoundingBoxAscent }; };
  const fit = (s, w) => { dfont(ctx, 100); return meas(s, (100 * w) / ctx.measureText(s).width); };
  LAY = {
    hook: [fit(cv_('abertura1', 'EU FAÇO'), 560), fit(cv_('abertura2', 'TUDO SE'), 920), fit(cv_('abertura3', 'MOVER'), 690)],
    morph: fit(cv_('palavraForma', 'FORMA'), 920),
    ease: fit(cv_('palavraCurvas', 'CURVAS'), 600),
    draw: fit(cv_('palavraTraco', 'TRAÇO'), 920),
    outro: [fit(cv_('outro1', 'CLAUDE'), cn_('outroLargura1', 720)), fit(cv_('outro2', 'DESIGNER DE'), cn_('outroLargura2', 760)), fit(cv_('outro3', 'MOVIMENTO'), cn_('outroLargura3', 800))],
  };
  return LAY;
}
const ROWWORDS = lista_('palavrasFaixas', null) || ['TEMPO', 'ESPAÇAMENTO', 'PESO', 'RITMO', 'CURVAS', 'ARCOS', 'COMPRESSÃO', 'ELASTICIDADE',
  'SOBREPOSIÇÃO', 'CADÊNCIA', 'INÉRCIA', 'POSE', 'IMPACTO', 'SALTO', 'EXAGERO', 'ANTECIPAÇÃO'];

function bg(c, col) { c.fillStyle = col; c.fillRect(-2e4, -2e4, 5e4, 5e4); }
function blob(c, x, y, r, sx, sy, col) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, Math.max(0.1, r * sx), Math.max(0.1, r * sy), 0, 0, TAU); c.fill(); }

// Word whose letters rise out of a mask at the baseline, with an optional per-letter squash wave on beats.
function riseWord(c, L, x, y, col, t0, stag, squashAt = [], dur = 0.4) {
  dfont(c, L.px);
  c.save();
  c.beginPath(); c.rect(-2e4, -2e4, 5e4, y + 2e4 + 2); c.clip();
  c.fillStyle = col;
  let cx = x;
  for (let i = 0; i < L.s.length; i++) {
    const ch = L.s[i];
    const w = c.measureText(ch).width;
    const e = E.outBack(ramp(globalT, t0 + i * stag, t0 + i * stag + dur), 1.4);
    let s = 0;
    for (const bt of squashAt) { const d = globalT - bt - i * 0.03; if (d > 0) s += 0.22 * Math.exp(-d * 9) * Math.sin(TAU * 2.2 * d); }
    if (e > 0) {
      c.save();
      c.translate(cx + w / 2, y + (1 - e) * (L.a + 40));
      c.scale(1 - s * 0.35, 1 + s);
      c.fillText(ch, -w / 2, 0);
      c.restore();
    }
    cx += w;
  }
  c.restore();
}
let globalT = 0;

// Typewriter line with a block caret.
function typeLine(c, text, x, y, px, col, t, t0, cps, caretCol = AC) {
  ufont(c, px);
  const n = clamp(Math.floor((t - t0) * cps), 0, text.length);
  if (t < t0) return;
  const s = text.slice(0, n);
  c.fillStyle = col; c.fillText(s, x, y);
  const typing = n < text.length;
  const blink = Math.floor((t - B(0)) / (P / 2)) % 2 === 0;
  if (typing || blink) { c.fillStyle = caretCol; c.fillRect(x + c.measureText(s).width + 4, y - px * 0.78, px * 0.55, px * 0.95); }
}

// Dot with gravity hops and squash on contact.
function bounce(t, contacts, hops) {
  let h = 0, st = 1, air = false;
  for (const [a, b, ht] of hops) if (t >= a && t < b) { const u = (t - a) / (b - a); h = 4 * ht * u * (1 - u); st = 1 + 0.3 * Math.abs(1 - 2 * u); air = true; }
  let q = 0;
  if (!air) for (const [ct, g] of contacts) if (t >= ct) { const d = t - ct; q += g * Math.exp(-d * 12) * Math.cos(TAU * 2.4 * d); }
  const sy = st * (1 - q);
  return { h, sy, sx: 1 / Math.sqrt(Math.max(0.2, sy)) * (air ? 1 : 1 + q * 0.6) };
}

// =====================================================================
// 1+2. HOOK → KINETIC TYPE   (B0 – B8)
// =====================================================================
const FLOOR = 1330, X0 = 80, GAP = 36, DR = 44;
function sOpen(c, t) {
  const L = lay(), hk = L.hook;
  bg(c, BG);
  const R = [B(1), B(2), B(2.5)];
  const e = R.map((r) => E.outBack(ramp(t, r, r + 0.36), 1.3));
  const base = hk.map((h, i) => {
    let y = FLOOR + (1 - e[i]) * (h.a + 50);
    for (let j = i + 1; j < 3; j++) y -= e[j] * (hk[j].a + GAP);
    return y;
  });
  const ROWP = hk[1].a + GAP;

  // stage: the hook stack tilts and pulls back into the row field
  const u = E.inOutCubic(ramp(t, B(3.3), B(4.15)));
  const pivX = 540, pivY = FLOOR - 260;
  c.save();
  c.translate(pivX, lerp(pivY, 960, u));
  c.rotate(-0.17 * u);
  const sc = lerp(1, 0.56, u);
  c.scale(sc, sc);
  c.translate(-pivX, -pivY);

  const scroll = t < B(4) ? 0 : 70 * (t - B(4)) + sumBeats(t, [4, 5, 6, 7], 240, 0.42);
  const swap = t >= B(6) ? 1 : 0;

  const rows = [];
  for (let r = -9; r <= 7; r++) {
    let y, Lr, style, hookIdx = -1;
    if (r >= -2 && r <= 0) { hookIdx = r + 2; Lr = hk[hookIdx]; y = base[hookIdx]; style = hookIdx === 2 ? 'move' : 'fill'; }
    else {
      y = r > 0 ? FLOOR + r * ROWP : base[0] + (r + 2) * ROWP;
      Lr = { s: ROWWORDS[(r + 9) % ROWWORDS.length], px: hk[1].px, a: hk[1].a };
      style = ((((r + swap) % 2) + 2) % 2) === 0 ? 'outline' : 'fill';
    }
    rows.push({ r, y, Lr, style, hookIdx });
  }

  const drawRow = (row) => {
    const { r, y, Lr, style, hookIdx } = row;
    const dir = ((r % 2) + 2) % 2 === 0 ? -1 : 1;
    const order = Math.abs(r + 1);
    const Er = B(3.55) + order * 0.022;
    // exit collapse (all rows except MOVE)
    let sy = 1;
    if (style !== 'move') { const Cr = B(7.15) + (9 - Math.abs(r)) * 0.018; sy = 1 - E.inCubic(ramp(t, Cr, Cr + 0.24)); }
    if (sy <= 0.001) return;
    dfont(c, Lr.px);
    const w = c.measureText(Lr.s).width;
    const pitch = w + (style === 'move' ? 26 + 2 * DR + 70 : 80);
    const xs = dir * scroll;
    c.save();
    if (hookIdx >= 0) { c.beginPath(); c.rect(-2e4, -2e4, 5e4, FLOOR + 2e4); c.clip(); }
    c.translate(0, y - Lr.a / 2); c.scale(1, sy); c.translate(0, -(y - Lr.a / 2));
    for (let n = -9; n <= 9; n++) {
      // every instance except the hook's own words unfolds from its centre line
      const anchor = hookIdx >= 0 && n === 0;
      const en = anchor ? 1 : E.outBack(ramp(t, Er + Math.abs(n) * 0.012, Er + Math.abs(n) * 0.012 + 0.34), 1.7);
      if (en <= 0.001) continue;
      const x = X0 + n * pitch + xs + dir * 160 * (1 - en);
      if (x > 3200 || x + w < -2200) continue;
      c.save();
      if (!anchor) { c.translate(0, y - Lr.a / 2); c.scale(1, en); c.translate(0, -(y - Lr.a / 2)); }
      if (style === 'outline') { c.strokeStyle = INK; c.lineWidth = 6; c.lineJoin = 'round'; c.strokeText(Lr.s, x, y); }
      else { c.fillStyle = style === 'move' ? AC : INK; c.fillText(Lr.s, x, y); }
      if (style === 'move' && n !== 0) blob(c, x + w + 26 + DR, y - DR, DR, 1, 1, AC);
      c.restore();
    }
    c.restore();
  };
  for (const row of rows) if (row.style !== 'move') drawRow(row);

  // floor line + impact ring
  const dotX = X0 + hk[2].w + 26 + DR + scroll * -1;
  const hl = (W + 400) * E.outExpo(ramp(t, B(1), B(1) + 0.45)) * (1 - E.inCubic(ramp(t, B(3.35), B(3.9))));
  if (hl > 0.5) { c.fillStyle = INK; c.fillRect(dotX - hl, FLOOR - 2, hl * 2, 5); }
  const k = ramp(t, B(1), B(1) + 0.5);
  if (k > 0 && k < 1) {
    c.strokeStyle = INK; c.lineWidth = 9 * (1 - k);
    c.beginPath(); const rx = DR + 330 * E.outExpo(k); c.ellipse(dotX, FLOOR, rx, rx * 0.2, 0, 0, TAU); c.stroke();
  }

  // MOVE band swallows the screen
  const moveRow = rows.find((r) => r.style === 'move');
  const hb = DR + 3400 * E.inCubic(ramp(t, B(7.4), B(8)));
  if (t > B(7.4)) { c.fillStyle = AC; c.fillRect(-2e4, moveRow.y - hk[2].a / 2 - hb, 5e4, hb * 2); }
  drawRow(moveRow);

  // hero dot
  let dy, sx, sy, dx = dotX, dr = DR;
  if (t < B(1)) {
    const v = t / B(1);
    dr = lerp(560, DR, E.inOutCubic(v));
    dx = lerp(540, dotX, E.inOutCubic(v));
    dy = lerp(860, FLOOR - DR, v * v);
    sy = 1 + 0.55 * v * v; sx = 1 / Math.sqrt(sy);
  } else {
    const bs = bounce(t, [[B(1), 0.42], [B(2.5), 0.3], [B(3), 0.24]], [[B(2), B(2.5), 170], [B(2.5) + 0.06, B(3), 110]]);
    sy = bs.sy; sx = bs.sx; dy = FLOOR - bs.h - DR * sy;
  }
  blob(c, dx, dy, dr, sx, sy, AC);
  c.restore();
}

// =====================================================================
// 3. MORPH   (B8 – B12)
// =====================================================================
const MC = { x: 540, y: 790 }, MR = 280;
function polyRadial(verts) {
  return (th) => {
    const dx = Math.cos(th), dy = Math.sin(th);
    let best = 1e9;
    for (let i = 0; i < verts.length; i++) {
      const [x1, y1] = verts[i], [x2, y2] = verts[(i + 1) % verts.length];
      const ex = x2 - x1, ey = y2 - y1, den = dx * ey - dy * ex;
      if (Math.abs(den) < 1e-9) continue;
      const s = (x1 * ey - y1 * ex) / den, v = (x1 * dy - y1 * dx) / den;
      if (s > 0 && v >= -1e-9 && v <= 1 + 1e-9 && s < best) best = s;
    }
    return best;
  };
}
const ngon = (n, r, a0 = -Math.PI / 2) => Array.from({ length: n }, (_, i) => [Math.cos(a0 + (TAU * i) / n) * r, Math.sin(a0 + (TAU * i) / n) * r]);
const SHAPES = {
  circle: () => MR,
  square: polyRadial([[-0.86 * MR, -0.86 * MR], [0.86 * MR, -0.86 * MR], [0.86 * MR, 0.86 * MR], [-0.86 * MR, 0.86 * MR]]),
  tri: polyRadial(ngon(3, 1.18 * MR, -Math.PI / 2).map(([x, y]) => [x, y + 0.12 * MR])),
  star: polyRadial(Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 0.5 * MR : 1.25 * MR, a = -Math.PI / 2 + (Math.PI * i) / 5; return [Math.cos(a) * r, Math.sin(a) * r]; })),
  screen: polyRadial([[-MC.x - 8, -MC.y - 8], [W - MC.x + 8, -MC.y - 8], [W - MC.x + 8, H - MC.y + 8], [-MC.x - 8, H - MC.y + 8]]),
};
const MKEYS = [
  { T: () => B(8), a: 'screen', b: 'circle' },
  { T: () => B(9), a: 'circle', b: 'square' },
  { T: () => B(10), a: 'square', b: 'tri' },
  { T: () => B(11), a: 'tri', b: 'star' },
  { T: () => B(11.4), a: 'star', b: 'circle' },
];
const GX = 130, GY = 1200, GS = 820;      // easing graph (scene 4)
function morphState(t) {
  let k = 0;
  for (let i = 0; i < MKEYS.length; i++) if (t >= MKEYS[i].T()) k = i;
  const T = MKEYS[k].T();
  const e = k === 0 ? E.outExpo(ramp(t, T, T + 0.55)) : E.outBack(ramp(t, T, T + 0.42), 1.6);
  let rot = 0, yoff = 0, q = 0;
  for (let i = 1; i <= 3; i++) {
    const Ti = MKEYS[i].T();
    rot += (Math.PI / 2) * E.outBack(ramp(t, Ti, Ti + 0.5), 1.2);
    yoff -= 70 * Math.sin(Math.PI * ramp(t, Ti, Ti + 0.38));
    if (t > Ti) { const d = t - Ti; q += 0.13 * Math.exp(-d * 7) * Math.sin(TAU * 2.4 * d); }
  }
  const x = E.inOutCubic(ramp(t, B(11.4), B(11.92)));
  const shrink = lerp(1, 26 / MR, x);
  const cx = lerp(MC.x, GX, x), cy = lerp(MC.y + yoff, GY, x);
  return { a: SHAPES[MKEYS[k].a], b: SHAPES[MKEYS[k].b], e, rot, q, cx, cy, shrink, screen: k === 0 };
}
function shapePath(c, st) {
  const N = 240;
  c.beginPath();
  for (let j = 0; j < N; j++) {
    const th = (TAU * j) / N;
    const r = lerp(st.a(th), st.b(th), st.e) * st.shrink;
    const ang = th + (st.screen ? 0 : st.rot);
    const x = st.cx + Math.cos(ang) * r * (1 + st.q), y = st.cy + Math.sin(ang) * r * (1 - st.q);
    j ? c.lineTo(x, y) : c.moveTo(x, y);
  }
  c.closePath();
}
function sMorph(c, t) {
  const L = lay();
  bg(c, INK);
  // ambient: dot grid with beat ripples from the shape
  c.fillStyle = 'rgba(20,20,19,0.22)';
  for (let gy = 27; gy < H; gy += 54) for (let gx = 27; gx < W; gx += 54) {
    const dx = gx - MC.x, dy = gy - MC.y, d = Math.hypot(dx, dy) || 1;
    let disp = 0;
    for (let i = 8; i <= 11; i++) { const dt = t - B(i); if (dt > 0) { const rr = dt * 2300; disp += 24 * Math.exp(-dt * 2.4) * Math.exp(-(((d - rr) / 70) ** 2)); } }
    c.beginPath(); c.arc(gx + (dx / d) * disp, gy + (dy / d) * disp, 3 + disp * 0.14, 0, TAU); c.fill();
  }
  // word + caption
  riseWord(c, L.morph, X0, 1490, BG, B(8.3), 0.045, [B(9), B(10), B(11)]);
  const names = ['círculo', 'quadrado', 'triângulo', 'estrela'];
  ufont(c, 44);
  let x = X0; const xs = [];
  for (const nm of names) { const w = c.measureText(nm).width; xs.push([x, w]); x += w + 44; }
  const rev = E.outExpo(ramp(t, B(8.5), B(8.5) + 0.5));
  const ki = clamp(Math.floor((t - B(8)) / P), 0, 3);
  c.save(); c.beginPath(); c.rect(0, 1500, X0 + (x - X0) * rev, 140); c.clip();
  names.forEach((nm, i) => { c.fillStyle = i === ki ? BG : 'rgba(20,20,19,0.38)'; c.fillText(nm, xs[i][0], 1590); });
  const ue = ki === 0 ? 1 : E.outExpo(ramp(t, B(8 + ki), B(8 + ki) + 0.3));
  const pa = xs[Math.max(0, ki - 1)], pb = xs[ki];
  c.fillStyle = AC; c.fillRect(lerp(pa[0], pb[0], ue), 1612, lerp(pa[1], pb[1], ue), 7);
  c.restore();

  // iris into scene 4
  const st = morphState(t);
  const ir = 2400 * E.inCubic(ramp(t, B(11.5), B(12)));
  if (ir > 1) { c.save(); c.beginPath(); c.arc(st.cx, st.cy, ir, 0, TAU); c.clip(); sEase(c, Math.max(t, B(12) - 1e-4), true); c.restore(); }

  // shadow, trails, shape
  if (!st.screen && t < B(11.4)) {
    const lift = (MC.y - st.cy) / 70;
    c.fillStyle = 'rgba(20,20,19,0.13)';
    c.beginPath(); c.ellipse(MC.x, MC.y + MR * 1.14, MR * (0.9 - lift * 0.15), 26 * (1 - lift * 0.2), 0, 0, TAU); c.fill();
  }
  [[0.105, 0.12], [0.07, 0.22], [0.035, 0.36]].forEach(([lag, a]) => {
    if (t - lag < B(8) + 0.5) return;
    c.strokeStyle = `rgba(20,20,19,${a})`; c.lineWidth = 3; shapePath(c, morphState(t - lag)); c.stroke();
  });
  c.fillStyle = AC; shapePath(c, st); c.fill();
}

// =====================================================================
// 4. EASING   (B12 – B16)
// =====================================================================
const PRE = [[0.33, 0.33, 0.67, 0.67], [0.16, 1, 0.3, 1], [0.65, 0, 0.35, 1], [0.34, 1.56, 0.64, 1]];
const TRACK = 1480;
function cpAt(t) {
  const k = clamp(Math.floor((t - B(12)) / P), 0, 3);
  const e = k === 0 ? 1 : E.outBack(ramp(t, B(12 + k), B(12 + k) + 0.32), 1.4);
  return PRE[k].map((v, i) => lerp(PRE[Math.max(0, k - 1)][i], v, e));
}
const bz = (s, a, b) => 3 * (1 - s) * (1 - s) * s * a + 3 * (1 - s) * s * s * b + s * s * s;
function bzY(p, cp) {
  let lo = 0, hi = 1;
  for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; bz(m, cp[0], cp[2]) < p ? (lo = m) : (hi = m); }
  return bz((lo + hi) / 2, cp[1], cp[3]);
}
const runP = (t) => { const k = clamp(Math.floor((t - B(12)) / P), 0, 3); return ramp(t, B(12 + k) + 0.03, B(12 + k) + 0.8 * P); };
function ballX(t) { return GX + GS * bzY(runP(t), cpAt(t)); }
function sEase(c, t, inIris = false) {
  const L = lay();
  c.save();
  if (!inIris && t > B(15.45)) {
    const z = E.inExpo(ramp(t, B(15.45), B(16))), z2 = E.outCubic(ramp(t, B(15.45), B(16)));
    const bx = ballX(t), S = 1 + 72 * z;
    c.translate(lerp(bx, 540, z2), lerp(TRACK, 960, z2)); c.scale(S, S); c.translate(-bx, -TRACK);
  }
  bg(c, BG);
  riseWord(c, L.ease, X0, 320, INK, B(12.05), 0.04);
  const cp = cpAt(t);
  const toS = (x, y) => [GX + x * GS, GY - y * GS];
  // grid
  c.strokeStyle = inkA(0.13); c.lineWidth = 2;
  for (let i = 0; i <= 4; i++) {
    const g = E.outExpo(ramp(t, B(12) + i * 0.03, B(12) + 0.4 + i * 0.03));
    if (g <= 0) continue;
    c.beginPath(); c.moveTo(GX + (i * GS) / 4, GY); c.lineTo(GX + (i * GS) / 4, GY - GS * g); c.stroke();
    c.beginPath(); c.moveTo(GX, GY - (i * GS) / 4); c.lineTo(GX + GS * g, GY - (i * GS) / 4); c.stroke();
  }
  ufont(c, 30); c.fillStyle = inkA(0.5);
  if (t > B(12.3)) { c.fillText('tempo →', GX + GS - 125, GY + 44); c.save(); c.translate(GX - 22, GY - GS + 120); c.rotate(-Math.PI / 2); c.fillText('valor →', 0, 0); c.restore(); }
  // handles
  const p0 = toS(0, 0), p3 = toS(1, 1), p1 = toS(cp[0], cp[1]), p2 = toS(cp[2], cp[3]);
  const hd = E.outExpo(ramp(t, B(12.2), B(12.2) + 0.4));
  if (hd > 0) {
    c.strokeStyle = inkA(0.5); c.lineWidth = 3;
    c.beginPath(); c.moveTo(...p0); c.lineTo(lerp(p0[0], p1[0], hd), lerp(p0[1], p1[1], hd)); c.moveTo(...p3); c.lineTo(lerp(p3[0], p2[0], hd), lerp(p3[1], p2[1], hd)); c.stroke();
    const k = clamp(Math.floor((t - B(12)) / P), 0, 3);
    const pop = k === 0 ? 0 : 0.5 * Math.exp(-(t - B(12 + k)) * 8);
    for (const p of [p1, p2]) { const s = 13 * hd * (1 + pop); c.fillStyle = INK; c.fillRect(p[0] - s, p[1] - s, 2 * s, 2 * s); }
  }
  // curve (draws on)
  const sMax = E.outCubic(ramp(t, B(12.1), B(12.1) + 0.45));
  c.strokeStyle = INK; c.lineWidth = 7; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath();
  for (let i = 0; i <= 90; i++) { const s = (i / 90) * sMax; const q = toS(bz(s, cp[0], cp[2]), bz(s, cp[1], cp[3])); i ? c.lineTo(...q) : c.moveTo(...q); }
  c.stroke();
  // playhead + tracer
  const p = runP(t), y = bzY(p, cp);
  if (t > B(12.4)) {
    const [hx, hy] = toS(p, y);
    c.strokeStyle = inkA(0.28); c.lineWidth = 2; c.setLineDash([8, 10]);
    c.beginPath(); c.moveTo(hx, GY); c.lineTo(hx, hy); c.lineTo(GX, hy); c.stroke(); c.setLineDash([]);
    blob(c, hx, hy, 17, 1, 1, AC);
  }
  // live caption
  const cr = E.outExpo(ramp(t, B(12.3), B(12.3) + 0.5));
  c.save(); c.beginPath(); c.rect(0, 1280, X0 + 940 * cr, 90); c.clip();
  ufont(c, 46);
  const parts = ['cubic-bezier(', cp[0].toFixed(2), ', ', cp[1].toFixed(2), ', ', cp[2].toFixed(2), ', ', cp[3].toFixed(2), ')'];
  let cx = X0;
  parts.forEach((s, i) => { c.fillStyle = i % 2 ? AC : inkA(0.75); c.fillText(s, cx, 1340); cx += c.measureText(s).width; });
  c.restore();
  // track with onion-skin spacing
  const tr = E.outExpo(ramp(t, B(12.15), B(12.15) + 0.5));
  c.fillStyle = inkA(0.2); c.fillRect(GX, TRACK + 40, GS * tr, 3);
  if (t > B(12.4)) {
    c.strokeStyle = inkA(0.32); c.lineWidth = 3;
    for (let j = 0; j <= 9; j++) { const gx = GX + GS * bzY(j / 9, cp); c.beginPath(); c.arc(gx, TRACK, 34, 0, TAU); c.stroke(); }
    const v = (bzY(Math.min(1, p + 0.01), cp) - bzY(Math.max(0, p - 0.01), cp)) / 0.02;
    const stx = 1 + Math.min(0.55, Math.abs(v) * 0.16);
    blob(c, GX + GS * y, TRACK, 34, stx, 1 / stx, AC);
  }
  c.restore();
}

// =====================================================================
// 5. TUNNEL   (B16 – B20)
// =====================================================================
const TF = 620, TD = 240, TS = 640;
function zc(t) { return 1700 * Math.max(0, t - B(16)) + 700 * E.outExpo(ramp(t, B(16), B(16) + 0.6)) + sumBeats(t, [17, 18, 19], 520, 0.35); }
const toff = (z) => [380 * Math.sin(z * 0.00085), 300 * Math.sin(z * 0.0011 + 1.1)];
const TWORDS = (() => { const w = lista_('palavrasTunel', ['ESPAÇO', 'VELOCIDADE', 'ESCALA']); return [17.55, 18.55, 19.45].map((bt, i) => [w[i] || '', bt]).filter(([x]) => x); })();
const TWPX = 430;
function sTunnel(c, t) {
  bg(c, BG);
  const z0 = zc(t), cam = toff(z0 + 400);
  const VP = [540 + 40 * Math.sin(t * 1.7), 900 + 50 * Math.sin(t * 1.3)];
  const items = [];
  const k0 = Math.floor(z0 / TD) + 1;
  for (let k = k0; k < k0 + 30; k++) items.push({ z: k * TD, kind: 'sq', k });
  TWORDS.forEach(([w, bt]) => items.push({ z: zc(B(bt)) + 90, kind: 'word', w, cue: B(bt - 1.02) }));
  items.push({ z: zc(B(20)) + 40, kind: 'end' });
  items.sort((a, b) => b.z - a.z);
  for (const it of items) {
    const dz = it.z - z0;
    if (dz < 25 || dz > 7500) continue;
    const s = TF / dz, o = toff(it.z);
    const x = VP[0] + (o[0] - cam[0]) * s, y = VP[1] + (o[1] - cam[1]) * s;
    const depth = clamp(1.3 - dz / 6000);
    c.save(); c.translate(x, y);
    if (it.kind === 'sq') {
      c.rotate(0.075 * it.k + 0.4 * Math.sin(t * 1.3));
      const h = TS * s, accent = it.k % 5 === 0;
      c.globalAlpha = depth;
      c.strokeStyle = accent ? AC : INK; c.lineWidth = clamp((accent ? 16 : 8) * s, 0.8, 70);
      c.strokeRect(-h, -h, 2 * h, 2 * h);
    } else if (it.kind === 'word') {
      const un = E.outBack(ramp(t, it.cue, it.cue + 0.3), 1.8);
      const near = 1 - ramp(s, 1.5, 2.3);
      if (un <= 0 || near <= 0) { c.restore(); continue; }
      c.rotate(-0.06); c.scale(1, un);
      dfont(c, 100); const px = Math.min(TWPX, (100 * 1050) / c.measureText(it.w).width);
      dfont(c, px * s); c.fillStyle = INK; c.globalAlpha = near;
      const w = c.measureText(it.w).width; c.fillText(it.w, -w / 2, 0.35 * px * s);
    } else {
      c.rotate(0.075 * (it.z / TD) + 0.4 * Math.sin(t * 1.3));
      const h = TS * 0.6 * s; c.fillStyle = AC; c.fillRect(-h, -h, 2 * h, 2 * h);
    }
    c.restore();
  }
  // we enter through the clay ball: a plane with a hole opening past the camera
  const hh = 30 + 1700 * E.outExpo(ramp(t, B(16), B(16) + 0.42));
  if (hh < 1600) {
    c.save(); c.fillStyle = AC; c.beginPath(); c.rect(-50, -50, W + 100, H + 100);
    c.translate(540, 960); c.rotate(0.3);
    c.rect(hh, -hh, -2 * hh, 2 * hh); c.fill('evenodd'); c.restore();
  }
}

// =====================================================================
// 6. DRAW   (B20 – B24)
// =====================================================================
const hg1 = (s) => { const d = Math.exp(-0.011 * s); return [(Math.sin(2.0 * s + 0.3) * 0.55 + Math.sin(3.01 * s) * 0.45) * d, (Math.sin(3.0 * s + 1.2) * 0.5 + Math.sin(2.02 * s + 0.4) * 0.5) * d]; };
const hg2 = (s) => { const d = Math.exp(-0.02 * s); return [(Math.sin(4.0 * s + 0.2) * 0.5 + Math.sin(1.01 * s) * 0.5) * d, (Math.sin(5.0 * s) * 0.45 + Math.sin(1.0 * s + 1.6) * 0.55) * d]; };
function pen(c, f, s0, s1, cx, cy, sc, rot, col, wmax) {
  if (s1 - s0 < 0.01) return;
  const cr = Math.cos(rot), sr = Math.sin(rot);
  const pt = (s) => { const [x, y] = f(s); return [cx + (x * cr - y * sr) * sc, cy + (x * sr + y * cr) * sc]; };
  c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round';
  const ds = 0.025, n = Math.ceil((s1 - s0) / ds);
  for (let i = 0; i < n; i += 6) {
    c.lineWidth = 1.5 + wmax * ((i + 3) / n);
    c.beginPath();
    for (let j = i; j <= Math.min(n, i + 6); j++) { const q = pt(Math.min(s1, s0 + j * ds)); j === i ? c.moveTo(...q) : c.lineTo(...q); }
    c.stroke();
  }
  const h = pt(s1); blob(c, h[0], h[1], wmax * 0.9 + 4, 1, 1, col);
}
function drawState(t) {
  const out = E.inCubic(ramp(t, B(23.3), B(23.85)));
  const e1 = 46 * E.outCubic(ramp(t, B(20), B(23.6)));
  const e2 = 34 * E.inOutSine(ramp(t, B(22), B(23.7)));
  const s1 = lerp(Math.max(0, e1 - 20), e1, out), s2 = lerp(Math.max(0, e2 - 14), e2, out);
  return { e1, s1, e2, s2 };
}
function sDraw(c, t) {
  const L = lay();
  bg(c, AC);
  const ds = drawState(t);
  const rot = 0.06 * (t - B(20)) + sumBeats(t, [21, 22, 23], Math.PI / 7, 0.45);
  pen(c, hg1, ds.s1, ds.e1, 540, 730, 370, rot, BG, 9);
  if (t > B(22)) pen(c, hg2, ds.s2, ds.e2, 540, 730, 300, -rot * 0.7, INK, 7);
  // outline type drawing on, then a fill wipe
  dfont(c, L.draw.px);
  const e = E.inOutCubic(ramp(t, B(20.15), B(21.7)));
  c.save(); c.strokeStyle = BG; c.lineWidth = 5; c.lineJoin = 'round';
  c.setLineDash([2400, 2400]); c.lineDashOffset = 2400 * (1 - e);
  if (e > 0) c.strokeText(L.draw.s, X0, 1490);
  c.restore();
  const f = E.outExpo(ramp(t, B(21.7), B(21.7) + 0.55));
  if (f > 0) { c.save(); c.beginPath(); c.rect(0, 0, X0 + 940 * f, H); c.clip(); c.fillStyle = BG; c.fillText(L.draw.s, X0, 1490); c.restore(); }
  // caption
  const cr = E.outExpo(ramp(t, B(20.3), B(20.3) + 0.5));
  c.save(); c.beginPath(); c.rect(0, 1570, X0 + 940 * cr, 100); c.clip();
  ufont(c, 44); c.fillStyle = BG;
  c.fillText(`stroke.trim(${(ds.s1 / 46).toFixed(2)}, ${(ds.e1 / 46).toFixed(2)})`, X0, 1635);
  c.restore();
}

// =====================================================================
// 7. GRID   (B24 – B28)
// =====================================================================
const TSZ = 290, TG = 24, TY0 = 250;
const slotRect = (s) => [X0 + (s % 3) * (TSZ + TG), TY0 + Math.floor(s / 3) * (TSZ + TG), TSZ, TSZ];
const STYLE = ['D', 'L', 'D', 'L', 'A', 'L', 'D', 'L', 'D', 'L', 'D', 'L'];
const MICRO = [0, 1, 2, 3, 8, 4, 5, 6, 7, 9, 10, 11];
const PERM = [4, 8, 0, 11, 6, 2, 9, 1, 10, 3, 7, 5];
const GC = [540, 900];
const diag = (i) => (i % 3) + Math.floor(i / 3);
const flipT = (i) => B(24.5) + diag(i) * 0.055;
const COLLAPSE_ORDER = (() => {
  const d = PERM.map((s, i) => { const r = slotRect(s); return [i, Math.hypot(r[0] + TSZ / 2 - GC[0], r[1] + TSZ / 2 - GC[1])]; });
  d.sort((a, b) => b[1] - a[1]);
  const o = []; d.forEach(([i], n) => (o[i] = n)); return o;
})();
const dotTime = (i) => B(26.75) + COLLAPSE_ORDER[i] * 0.012 + 0.16;
function heart(c, s) {
  c.beginPath(); c.moveTo(0, 30 * s);
  c.bezierCurveTo(-70 * s, -12 * s, -40 * s, -62 * s, 0, -32 * s);
  c.bezierCurveTo(40 * s, -62 * s, 70 * s, -12 * s, 0, 30 * s); c.fill();
}
function micro(c, id, t, fg, ac) {
  const tb = (t - B(0)) / P, ph = ((tb % 1) + 1) % 1, ph2 = (((tb / 2) % 1) + 1) % 1, beat = Math.floor(tb);
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.fillStyle = fg; c.strokeStyle = fg;
  switch (id) {
    case 0: { // bouncing ball
      const h = 4 * ph * (1 - ph), cont = Math.min(ph, 1 - ph), q = 0.45 * Math.exp(-cont / 0.035);
      const sy = (1 + 0.25 * Math.abs(1 - 2 * ph)) * (1 - q);
      c.globalAlpha = 0.18; c.beginPath(); c.ellipse(0, 92, 34 * (1 - 0.45 * h), 7, 0, 0, TAU); c.fill(); c.globalAlpha = 1;
      blob(c, 0, 92 - 150 * h - 26 * sy, 26, 1 / Math.sqrt(sy), sy, ac); break;
    }
    case 1: { // spinner
      c.lineWidth = 14; c.globalAlpha = 0.16; c.beginPath(); c.arc(0, 0, 62, 0, TAU); c.stroke(); c.globalAlpha = 1;
      const sw = 0.25 * Math.PI + 1.4 * Math.PI * E.inOutSine(1 - Math.abs(1 - 2 * ph2)), a0 = tb * 2.4 + ph2 * 3;
      c.strokeStyle = ac; c.beginPath(); c.arc(0, 0, 62, a0, a0 + sw); c.stroke(); break;
    }
    case 2: { // check
      const e1 = E.outCubic(ramp(ph2, 0.05, 0.4)), e2 = E.outCubic(ramp(ph2, 0.32, 0.58));
      c.lineWidth = 12; c.beginPath(); c.arc(0, 0, 70, -Math.PI / 2, -Math.PI / 2 + TAU * e1); c.stroke();
      const pts = [[-34, 2], [-10, 28], [38, -26]], seg = [Math.hypot(24, 26), Math.hypot(48, 54)], tot = seg[0] + seg[1];
      let len = tot * e2; c.strokeStyle = ac; c.beginPath(); c.moveTo(...pts[0]);
      for (let i = 0; i < 2 && len > 0; i++) { const u = Math.min(1, len / seg[i]); c.lineTo(lerp(pts[i][0], pts[i + 1][0], u), lerp(pts[i][1], pts[i + 1][1], u)); len -= seg[i]; }
      if (e2 > 0) c.stroke(); break;
    }
    case 3: { // toggle
      const on = beat % 2 === 0, e = E.outBack(ramp(ph, 0, 0.3), 1.8), pos = on ? e : 1 - e;
      c.lineWidth = 6; c.beginPath(); c.roundRect(-85, -42, 170, 84, 42); c.stroke();
      c.save(); c.clip(); c.fillStyle = ac; c.fillRect(-85, -42, 84 + 86 * pos, 84); c.restore();
      const str = 1 + 0.45 * Math.sin(Math.PI * ramp(ph, 0, 0.3));
      blob(c, -43 + 86 * pos, 0, 28, str, 1 / str, fg); break;
    }
    case 4: { // loading bar
      const k = tb * 2, step = Math.floor(k) % 8, v = (step + E.outExpo(clamp((k % 1) * 3))) / 8;
      c.lineWidth = 5; c.beginPath(); c.roundRect(-95, 10, 190, 26, 13); c.stroke();
      c.fillStyle = ac; c.beginPath(); c.roundRect(-89, 16, Math.max(14, 178 * v), 14, 7); c.fill();
      ufont(c, 52, 700); c.fillStyle = fg; const s = `${Math.round(v * 100)}%`; c.fillText(s, -c.measureText(s).width / 2, -18); break;
    }
    case 5: { // newton's cradle
      c.lineWidth = 6; c.beginPath(); c.moveTo(-80, -80); c.lineTo(80, -80); c.stroke(); c.lineWidth = 3;
      const aL = ph < 0.5 ? -0.6 * Math.sin(Math.PI * ph * 2) : 0, aR = ph >= 0.5 ? 0.6 * Math.sin(Math.PI * (ph - 0.5) * 2) : 0;
      [[-42, aL], [0, 0], [42, aR]].forEach(([x, a], i) => {
        const bx = x + Math.sin(a) * 110, by = -80 + Math.cos(a) * 110;
        c.beginPath(); c.moveTo(x, -80); c.lineTo(bx, by); c.stroke(); blob(c, bx, by, 21, 1, 1, i === 1 ? fg : ac);
      }); break;
    }
    case 6: { // equalizer
      const k = tb * 2, st = Math.floor(k), sub = E.outExpo(clamp((k % 1) * 3));
      for (let j = 0; j < 5; j++) {
        const v = lerp(rnd(st * 7 + j), rnd((st + 1) * 7 + j), sub), h = 24 + 120 * v;
        c.fillStyle = j === 2 ? ac : fg; c.beginPath(); c.roundRect(-74 + j * 32, 70 - h, 20, h, 10); c.fill();
      } break;
    }
    case 7: { // hamburger ↔ close
      const on = beat % 2 === 0, e = E.outBack(ramp(ph, 0, 0.35), 1.5), x = on ? e : 1 - e;
      c.lineWidth = 14;
      const line = (y, r, sc) => { c.save(); c.translate(0, y); c.rotate(r); c.beginPath(); c.moveTo(-55 * sc, 0); c.lineTo(55 * sc, 0); c.stroke(); c.restore(); };
      line(lerp(-32, 0, x), lerp(0, Math.PI / 4, x), 1);
      if (x < 0.98) line(0, 0, 1 - x);
      line(lerp(32, 0, x), lerp(0, -Math.PI / 4, x), 1); break;
    }
    case 8: { // heart pop
      const s = 1.15 + 0.35 * Math.exp(-ph * 7) * Math.cos(ph * 18);
      c.fillStyle = fg; heart(c, s); break;
    }
    case 9: { // orbit
      c.lineWidth = 3; c.globalAlpha = 0.25; c.beginPath(); c.arc(0, 0, 78, 0, TAU); c.stroke(); c.globalAlpha = 1;
      blob(c, 0, 0, 16, 1, 1, fg);
      for (let j = 9; j >= 0; j--) { const a = TAU * ph2 - j * 0.11; blob(c, Math.cos(a) * 78, Math.sin(a) * 78, 16 * (1 - j / 11), 1, 1, j ? fg : ac); } break;
    }
    case 10: { // rolling counter
      const k = tb * 2, n = (12 + Math.floor(k)) % 100, e = E.outExpo(clamp((k % 1) * 4));
      dfont(c, 170); c.save(); c.beginPath(); c.rect(-120, -95, 240, 160); c.clip();
      const draw = (v, dy) => { const s = String(v).padStart(2, '0'); c.fillText(s, -c.measureText(s).width / 2, 60 + dy); };
      c.fillStyle = fg; draw((n + 99) % 100, -170 * e); draw(n, 170 * (1 - e)); c.restore(); break;
    }
    case 11: { // wave
      for (let j = 0; j < 7; j++) { const y = 42 * Math.sin(TAU * (ph2 + j * 0.11)); blob(c, -90 + j * 30, y, 10 + 3 * Math.sin(TAU * (ph2 + j * 0.11)), 1, 1, j === 3 ? ac : fg); } break;
    }
  }
}
let auxReady = false;
function sGrid(c, t) {
  if (!auxReady) { actx.save(); globalT = B(24) - 1e-3; sDraw(actx, B(24) - 1e-3); actx.restore(); auxReady = true; globalT = t; }
  bg(c, BG);
  const order = (i) => Math.hypot((i % 3) - 1, Math.floor(i / 3) - 1.5);
  const merged = [];
  for (let i = 0; i < 12; i++) {
    const cell = [(i % 3) * 360, Math.floor(i / 3) * 480, 360, 480];
    const se = E.outExpo(ramp(t, B(24) + order(i) * 0.03, B(24) + 0.42 + order(i) * 0.03));
    const a = slotRect(i), b = slotRect(PERM[i]);
    const me = E.outExpo(ramp(t, B(26) + i * 0.02, B(26) + 0.45 + i * 0.02));
    let r = [lerp(a[0], b[0], me), lerp(a[1], b[1], me) - 90 * Math.sin(Math.PI * me), TSZ, TSZ];
    if (se < 1) r = cell.map((v, j) => lerp(v, r[j], se));
    const cx = r[0] + r[2] / 2, cy = r[1] + r[3] / 2;
    // collapse into dots, dots fly home
    const cs = B(26.75) + COLLAPSE_ORDER[i] * 0.012, dt = dotTime(i);
    if (t >= dt) { const f = E.inCubic(ramp(t, dt, dt + 0.18)); if (f < 1) {
        const px = lerp(cx, GC[0], f), py = lerp(cy, GC[1], f);
        c.strokeStyle = inkA(0.35); c.lineWidth = 3; c.beginPath(); c.moveTo(px, py); c.lineTo(GC[0], GC[1]); c.stroke();
        blob(c, px, py, 16, 1, 1, STYLE[i] === 'A' ? AC : INK);
      } else merged.push(i); continue; }
    const shrink = 1 - E.inCubic(ramp(t, cs, cs + 0.16));
    const bump = 1 - 0.08 * Math.sin(Math.PI * me);
    const f = ramp(t, flipT(i), flipT(i) + 0.26);
    const sx = Math.max(0.001, Math.abs(Math.cos(Math.PI * f))) * shrink * bump, sy = (1 + 0.07 * Math.sin(Math.PI * f)) * shrink * bump;
    const rad = lerp(0, 30, se) / Math.max(0.3, shrink);
    c.save(); c.translate(cx, cy); c.scale(sx, sy);
    c.beginPath(); c.roundRect(-r[2] / 2, -r[3] / 2, r[2], r[3], Math.min(rad, r[2] / 2));
    if (f < 0.5) { c.clip(); c.drawImage(aux, -cx, -cy); }
    else {
      const st = STYLE[i];
      c.fillStyle = st === 'D' ? TILE : st === 'L' ? INK : AC; c.fill(); c.clip();
      micro(c, MICRO[i], t, st === 'D' ? INK : BG, st === 'A' ? BG : AC);
    }
    c.restore();
  }
  // merged hero dot, thrown to the outro
  if (merged.length) {
    const o = outroLayout();
    const tt = B(27.68), u = ramp(t, tt, B(28));
    const rr = 10 + (DR - 10) * (merged.length / 12);
    const x = lerp(GC[0], o.dotX, E.inCubic(u)), y = lerp(GC[1], OFLOOR - DR, u) - 420 * Math.sin(Math.PI * u);
    const st = 1 + 0.5 * Math.sin(Math.PI * u);
    blob(c, x, y, rr, 1 / Math.sqrt(st), st, AC);
  }
}

// =====================================================================
// 8. OUTRO   (B28 – end)
// =====================================================================
const OFLOOR = 1190;
function outroLayout() { const L = lay(); return { dotX: X0 + L.outro[2].w + 26 + DR, L }; }
const OUT_LINE = cv_('outroLinha', 'Pedro Borela · motion em código');
const OUT_TOPO = cv_('outroTopo', 'PORTFÓLIO — 2026');
const OUT_CPS = cn_('outroDigitacao', 72);
const OUT_COR1 = cv_('outroDestaque1', true);
function sOutro(c, t) {
  const { dotX, L } = outroLayout(), ol = L.outro;
  bg(c, BG);
  const drift = -22 * E.inOutSine(ramp(t, B(29.5), DUR));
  c.save(); c.translate(0, drift);
  const R = [B(28), B(28.5), B(29)];
  const e = R.map((r) => E.outBack(ramp(t, r, r + 0.34), 1.3));
  const base = ol.map((h, i) => { let y = OFLOOR + (1 - e[i]) * (h.a + 50); for (let j = i + 1; j < 3; j++) y -= e[j] * (ol[j].a + GAP); return y; });
  c.save(); c.beginPath(); c.rect(0, -500, W, OFLOOR + 500); c.clip();
  ol.forEach((h, i) => { if (e[i] <= 0) return; dfont(c, h.px); c.fillStyle = i === 0 && OUT_COR1 ? AC : INK; c.fillText(h.s, X0, base[i]); });
  c.restore();
  // floor slash in, retract on the last beat
  const hl = (W + 400) * E.outExpo(ramp(t, B(28), B(28) + 0.45)) * (1 - E.inCubic(ramp(t, B(31), B(31) + 0.4)));
  if (hl > 0.5) { c.fillStyle = INK; c.fillRect(dotX - hl, OFLOOR - 2, hl * 2, 5); }
  const k = ramp(t, B(28), B(28) + 0.5);
  if (k < 1) { c.strokeStyle = INK; c.lineWidth = 9 * (1 - k); c.beginPath(); const rx = DR + 330 * E.outExpo(k); c.ellipse(dotX, OFLOOR, rx, rx * 0.2, 0, 0, TAU); c.stroke(); }
  const topY = base[0] - ol[0].a - 60;
  typeLine(c, OUT_TOPO, X0, topY, 48, inkA(0.7), t, B(29.5), 30);
  typeLine(c, OUT_LINE, X0, OFLOOR + 100, 40, inkA(0.7), t, B(28.5), OUT_CPS);
  const bs = bounce(t, [[B(28), 0.42], [B(29), 0.28], [B(29.5), 0.18], [B(31) + 0.4, 0.2]], [[B(28.5), B(29), 140], [B(29) + 0.05, B(29.5), 70]]);
  const breathe = 1 + 0.03 * Math.sin(TAU * (t - B(29.5)) / (2 * P)) * ramp(t, B(29.5), B(30));
  blob(c, dotX, OFLOOR - bs.h - DR * bs.sy * breathe, DR * breathe, bs.sx, bs.sy, AC);
  c.restore();
}

// =====================================================================
function render(c, t) {
  globalT = t;
  c.save();
  if (t < B(8)) sOpen(c, t);
  else if (t < B(12)) sMorph(c, t);
  else if (t < B(16)) sEase(c, t);
  else if (t < B(20)) sTunnel(c, t);
  else if (t < B(24)) sDraw(c, t);
  else if (t < B(28)) sGrid(c, t);
  else sOutro(c, t);
  c.restore();
}

// Motion blur: average sub-frames across a 180° shutter.
let MB = Math.max(1, Math.round(cn_('desfoqueSubquadros', 8)));
const SHUTTER = 0.5 / FPS;
window.seek = (t) => {
  for (let k = 0; k < MB; k++) {
    const ts = clamp(t + (MB === 1 ? 0 : (k / (MB - 1) - 0.5) * SHUTTER), 0, DUR - 1e-6);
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
  document.fonts.load('700 condensed 100px Disp'),
  document.fonts.load('400 40px UIF'),
  document.fonts.load('700 40px UIF'),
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
