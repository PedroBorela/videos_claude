// "Como escolher um buquê em 30 segundos" — Natureza em Flores. 1080x1920, pure function of time: window.seek(t) paints frame t.
// The attendant's own takes are the narration (prep.py); every graphic is timed from her words (timing.js <- timing.mjs).
// Effects, in the request's order: checklist (2, 7), cover story (1), vertigo (5), doodle boil (4) + split screen (3), colour key (6).
// Editable values come from estudio.json (window.CONTROLES), with the defaults below.
(() => {
  const CTRL = window.CONTROLES || {};
  const C = (k, d) => (CTRL[k] === undefined || CTRL[k] === null || CTRL[k] === '' ? d : CTRL[k]);
  const T = window.TIMING, W = 1080, H = 1920, FPS = 30;
  const DUR = T.dur; window.DUR = DUR;

  // ---------- look (brand: cream paper, forest-green ink, one orange accent) ----------
  const PAPEL = C('cor_papel', '#FBF3E6'), TINTA = C('cor_tinta', '#1D4F2A'), ACC = C('cor_destaque', '#EE8418');
  const FAV = C('cor_favorita', '#EE8418');
  const DISP = 'Fraunces', UI = 'Outfit';
  const PUNCH = +C('zoom_corte', 1.09), VERT = +C('vertigo_forca', 1.5), GRAO = +C('grao', .07);
  const TX = {
    capaTopo: C('capa_topo', 'como escolher um'), capa: C('capa_titulo', 'buquê'), capaBase: C('capa_base', 'em 30 segundos'),
    tres: C('tres_titulo', 'detalhes'), lista: C('lista_titulo', 'antes de escolher'),
    itens: [C('item_1', 'ocasião'), C('item_2', 'personalidade'), C('item_3', 'cor favorita')],
    encontro: C('encontro', 'encontro'), encontroChip: C('encontro_chip', 'algo delicado'),
    celebra: C('celebracao', 'celebração'), celebraChip: C('celebracao_chip', 'mais presença'),
    receber: C('receber', 'quem vai receber'),
    discreta: C('discreta', 'discreta'), marcante: C('marcante', 'marcante'), leve: C('leve', 'leve'),
    formas: C('formas', 'formas'), contrastes: C('contrastes', 'contrastes'),
    partida: C('partida', 'ponto de partida'), paleta: C('paleta_txt', 'a paleta se espalha'),
    salva: C('salva', 'salva para a próxima escolha'),
  };
  const LEG = C('legendas', true) !== false && C('legendas', true) !== 'false';
  const CAP_SIZE = +C('tamanho_legenda', 78), CAP_Y = +C('legenda_y', 1440);

  // ---------- math ----------
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, p) => a + (b - a) * p;
  const pr = (t, a, d) => clamp((t - a) / d);
  const outCubic = (p) => 1 - Math.pow(1 - p, 3);
  const outExpo = (p) => (p >= 1 ? 1 : 1 - Math.pow(2, -10 * p));
  const inCubic = (p) => p * p * p;
  const inOut = (p) => (p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
  const outBack = (p, c = 1.7) => 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2);
  const outElastic = (p) => (p <= 0 ? 0 : p >= 1 ? 1 : Math.pow(2, -9 * p) * Math.sin((p * 10 - .75) * (2 * Math.PI) / 3.2) + 1);
  function mulberry32(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const noise = (seed, t) => { const i = Math.floor(t), f = t - i, a = mulberry32(seed * 7919 + i)(), b = mulberry32(seed * 7919 + i + 1)(); return lerp(a, b, f * f * (3 - 2 * f)) * 2 - 1; };
  const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const boil = (t) => Math.floor(t * 12);          // doodles redraw on twos at 24 -> 12 fps "boil"
  const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const rgba = (h, a) => { const [r, g, b] = hex2rgb(h); return `rgba(${r},${g},${b},${a})`; };

  // ---------- timing lookups ----------
  const S = T.scenes;
  // by frame number: scene times are rounded to ms, so a cut frame (k/30) could land in the previous scene
  const sceneAt = (t) => { const f = Math.floor(t * FPS + 1e-3); return S.find((s) => f >= s.f0 && f < s.f0 + s.n) || (f < 0 ? S[0] : S[S.length - 1]); };
  function wt(id, w, n = 0, end = false) {
    const s = S[id - 1]; let k = -1;
    for (let i = s.w0; i < s.w1; i++) if (norm(T.words[i][0]).startsWith(norm(w)) && ++k === n) return T.words[i][end ? 2 : 1];
    throw Error(`word ${w} in scene ${id}`);
  }
  const VO_END = T.vodur;

  // ---------- assets ----------
  const cache = new Map();
  function load(src) {
    if (cache.has(src)) return cache.get(src);
    const p = new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(Error('img ' + src)); im.src = src; });
    const e = { p, im: null }; p.then((im) => (e.im = im)); cache.set(src, e);
    if (cache.size > 700) for (const k of cache.keys()) { if (/assets\/(face|mask|fill|broll)/.test(k)) { cache.delete(k); break; } }
    return e;
  }
  const get = (src) => cache.get(src)?.im;
  const pad = (n, l) => String(n).padStart(l, '0');
  const fIdx = (t) => clamp(Math.floor(t * FPS + 1e-3), 0, T.faceFrames - 1) + 1;
  const facePath = (t) => `assets/face/f${pad(fIdx(t), 4)}.jpg`;
  const maskPath = (t) => `assets/mask/f${pad(fIdx(t), 4)}.png`;
  const fillPath = (t) => `assets/fill/f${pad(fIdx(t), 4)}.jpg`;
  // b-roll plays at 1x from `t0`, ping-pongs if it runs out
  const brollPath = (id, t, t0) => { const n = T.broll[id], i = Math.max(0, Math.round((t - t0) * FPS)), k = i % (2 * n - 2 || 1); return `assets/broll/${id}/f${pad((k < n ? k : 2 * n - 2 - k) + 1, 3)}.jpg`; };
  const STK = ['faixa_flores', 'mulher_flores', 'buque_ilustrado', 'buque_aquarela', 'girassois', 'buque_jornal', 'lisianto', 'jasmim_peonia', 'buque_campo', 'paleta'];
  const st = (n) => get(`assets/st/${n}.png`);
  let CONT = {};

  // ---------- canvases ----------
  const cv = document.getElementById('film'), X = cv.getContext('2d');
  const mk = (w = W, h = H) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const lay = mk(), L = lay.getContext('2d');      // person cut-out
  const lay2 = mk(), L2 = lay2.getContext('2d');   // panel / scratch
  const buf = mk(), B = buf.getContext('2d');      // whole scene buffer (whip, colour pass)
  let paper, grain = [];

  // ---------- drawing helpers ----------
  function font(c, size, w = 600, fam = UI, it = false) { c.font = `${it ? 'italic ' : ''}${w} ${size}px ${fam}`; }
  function text(c, s, x, y, o = {}) {
    font(c, o.size || 60, o.w || 600, o.fam || UI, o.it);
    c.textAlign = o.align || 'center'; c.textBaseline = o.base || 'alphabetic';
    c.letterSpacing = (o.track || 0) + 'px';
    if (o.stroke) { c.lineJoin = 'round'; c.lineWidth = o.stroke; c.strokeStyle = o.strokeColor || TINTA; c.strokeText(s, x, y); }
    c.fillStyle = o.color || PAPEL; c.fillText(s, x, y);
    const m = c.measureText(s).width; c.letterSpacing = '0px'; return m;
  }
  const measure = (c, s, size, w = 600, fam = UI, it = false, track = 0) => { font(c, size, w, fam, it); c.letterSpacing = track + 'px'; const m = c.measureText(s).width; c.letterSpacing = '0px'; return m; };

  // a torn paper edge from (x0,y0) to (x1,y1): small seeded zig-zag + a slow wave
  function tornPts(x0, y0, x1, y1, seed, amp = 9, step = 16) {
    const r = mulberry32(seed), len = Math.hypot(x1 - x0, y1 - y0), n = Math.max(2, Math.round(len / step)), nx = -(y1 - y0) / len, ny = (x1 - x0) / len, pts = [];
    for (let i = 0; i <= n; i++) { const u = i / n, d = (r() * 2 - 1) * amp + Math.sin(u * 7 + seed) * amp * .8; pts.push([lerp(x0, x1, u) + nx * d, lerp(y0, y1, u) + ny * d]); }
    return pts;
  }
  // paper rect with torn top/bottom (or all four) edges
  function paperShape(c, x, y, w, h, seed, edges = 'tb', amp = 8) {
    const top = edges.includes('t') ? tornPts(x, y, x + w, y, seed, amp) : [[x, y], [x + w, y]];
    const right = edges.includes('r') ? tornPts(x + w, y, x + w, y + h, seed + 1, amp) : [[x + w, y], [x + w, y + h]];
    const bot = edges.includes('b') ? tornPts(x + w, y + h, x, y + h, seed + 2, amp) : [[x + w, y + h], [x, y + h]];
    const left = edges.includes('l') ? tornPts(x, y + h, x, y, seed + 3, amp) : [[x, y + h], [x, y]];
    c.beginPath(); [...top, ...right, ...bot, ...left].forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py))); c.closePath();
  }
  function paperFill(c, alpha = 1) { c.save(); c.clip(); c.globalAlpha = alpha; c.drawImage(paper, 0, 0); c.restore(); }
  function shadow(c, blur = 30, oy = 12, a = .28) { c.shadowColor = `rgba(20,30,20,${a})`; c.shadowBlur = blur; c.shadowOffsetY = oy; c.shadowOffsetX = 0; }
  function noShadow(c) { c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetY = 0; }

  // a sticker that pops in at `t0` (overshoot + settle), sways gently, optional exit at `t1`
  function sticker(c, name, t, t0, cx, cy, w, rot = 0, o = {}) {
    const im = st(name); if (!im || t < t0) return;
    const pIn = pr(t, t0, .42), pOut = o.t1 !== undefined ? pr(t, o.t1, .28) : 0;
    if (pOut >= 1) return;
    const s = (o.from === undefined ? outBack(pIn, 2.2) : lerp(o.from, 1, outBack(pIn, 2.2))) * (1 - inCubic(pOut));
    const sway = Math.sin((t - t0) * 1.6 + cx) * .025;
    const h = w * im.height / im.width;
    c.save(); c.translate(cx + (o.dx || 0) * (1 - outCubic(pIn)), cy + (o.dy || 0) * (1 - outCubic(pIn)) - inCubic(pOut) * 260);
    c.rotate(rot + sway + (1 - outCubic(pIn)) * (o.spin ?? -.35)); c.scale(s, s);
    shadow(c, 34, 16, .32); c.drawImage(im, -w / 2, -h / 2, w, h); noShadow(c); c.restore();
  }

  // boiling hand-drawn stroke through points (quadratic through midpoints), jitter re-seeded 12x/s
  function boilPath(c, pts, t, seed, j = 3.2, closed = false) {
    const r = mulberry32(seed * 131 + boil(t)), P = pts.map(([x, y]) => [x + (r() * 2 - 1) * j, y + (r() * 2 - 1) * j]);
    c.beginPath(); c.moveTo(P[0][0], P[0][1]);
    for (let i = 1; i < P.length - 1; i++) { const mx = (P[i][0] + P[i + 1][0]) / 2, my = (P[i][1] + P[i + 1][1]) / 2; c.quadraticCurveTo(P[i][0], P[i][1], mx, my); }
    const l = P[P.length - 1]; if (closed) c.quadraticCurveTo(l[0], l[1], P[0][0], P[0][1]); else c.lineTo(l[0], l[1]);
  }
  // partial path: first `p` of the points (stroke-draw-on)
  const part = (pts, p) => pts.slice(0, Math.max(2, Math.ceil(pts.length * clamp(p))));
  function doodle(c, pts, t, seed, color, lw, p = 1, j = 3, closed = false) {
    if (p <= 0) return; c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = color; c.lineWidth = lw;
    boilPath(c, p >= 1 ? pts : part(pts, p), t, seed, j, closed && p >= 1); c.stroke(); c.restore();
  }
  const ring = (cx, cy, rx, ry, n = 40, turns = 1.08, wob = .06, seed = 1) => { const r = mulberry32(seed), ph = r() * 6; return Array.from({ length: n + 1 }, (_, i) => { const a = ph + i / n * Math.PI * 2 * turns, k = 1 + Math.sin(i * .7 + seed) * wob; return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]; }); };
  const heart = (cx, cy, s) => Array.from({ length: 41 }, (_, i) => { const a = i / 40 * Math.PI * 2; return [cx + s * 16 * Math.pow(Math.sin(a), 3) / 16, cy - s * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16]; });
  const spark = (cx, cy, s) => [[cx, cy - s], [cx + s * .18, cy - s * .18], [cx + s, cy], [cx + s * .18, cy + s * .18], [cx, cy + s], [cx - s * .18, cy + s * .18], [cx - s, cy], [cx - s * .18, cy - s * .18], [cx, cy - s]];
  const checkPts = (x, y, s) => [[x - s * .5, y], [x - s * .32, y + s * .14], [x - s * .14, y + s * .34], [x + s * .1, y + s * .02], [x + s * .32, y - s * .28], [x + s * .55, y - s * .55]];
  const arrow = (x0, y0, x1, y1, bend = 80) => { const pts = []; for (let i = 0; i <= 18; i++) { const u = i / 18, mx = (x0 + x1) / 2 - (y1 - y0) / Math.hypot(x1 - x0, y1 - y0) * bend, my = (y0 + y1) / 2 + (x1 - x0) / Math.hypot(x1 - x0, y1 - y0) * bend; pts.push([(1 - u) * (1 - u) * x0 + 2 * u * (1 - u) * mx + u * u * x1, (1 - u) * (1 - u) * y0 + 2 * u * (1 - u) * my + u * u * y1]); } return pts; };

  // convex hull (monotone chain), grown by `grow` px, opened at its longest (bottom) edge and densified
  function hullOpen(pts, grow) {
    if (pts.length < 4) return pts;
    const a = pts.slice().sort((p, q) => p[0] - q[0] || p[1] - q[1]), cr = (o, p, q) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]);
    const lo = [], up = [];
    for (const p of a) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
    for (const p of a.reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
    const h = lo.slice(0, -1).concat(up.slice(0, -1));
    let cx = 0, cy = 0; h.forEach(([x, y]) => { cx += x; cy += y; }); cx /= h.length; cy /= h.length;
    const g = h.map(([x, y]) => { const d = Math.hypot(x - cx, y - cy) || 1; return [x + (x - cx) / d * grow, y + (y - cy) / d * grow]; });
    let k = 0, best = 0; g.forEach((p, i) => { const q = g[(i + 1) % g.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]) * (1 + ((p[1] + q[1]) / 2) / H); if (l > best) { best = l; k = i; } });
    const ring_ = g.slice(k + 1).concat(g.slice(0, k + 1)), out = [];
    for (let i = 0; i < ring_.length - 1; i++) { const [x0, y0] = ring_[i], [x1, y1] = ring_[i + 1], n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / 36)); for (let j = 0; j < n; j++) out.push([lerp(x0, x1, j / n), lerp(y0, y1, j / n)]); }
    out.push(ring_[ring_.length - 1]); return out;
  }

  // ---------- the attendant ----------
  // camera: slow push across each scene + a punch-in/out on every jump cut inside it
  function camZ(t) {
    const s = sceneAt(t); let z = 1 + .03 * pr(t, s.t, s.end - s.t);
    const n = (s.jumps || []).filter((j) => j <= t).length; if (n % 2) z *= PUNCH;
    return z;
  }
  const FOCUS = { 1: [.5, .3], 2: [.5, .3], 3: [.5, .3], 4: [.45, .3], 5: [.48, .32], 6: [.5, .3], 7: [.5, .28] };
  function frameXf(c, t, z, f) { const [fx, fy] = f || FOCUS[sceneAt(t).id] || [.5, .3]; c.translate(fx * W, fy * H); c.scale(z, z); c.translate(-fx * W, -fy * H); }
  function face(c, t, o = {}) {
    const im = get(facePath(t)); if (!im) return;
    c.save(); frameXf(c, t, o.z ?? camZ(t), o.f); if (o.filter) c.filter = o.filter; c.drawImage(im, 0, 0, W, H); c.restore();
  }
  // person only, into L (alpha = matte); optional extra transform
  function person(t, o = {}) {
    L.setTransform(1, 0, 0, 1, 0, 0); L.clearRect(0, 0, W, H);
    const im = get(facePath(t)), m = get(maskPath(t)); if (!im || !m) return lay;
    L.save(); frameXf(L, t, o.z ?? camZ(t), o.f); if (o.filter) L.filter = o.filter; L.drawImage(im, 0, 0, W, H); L.filter = 'none';
    L.globalCompositeOperation = 'destination-in'; L.drawImage(m, 0, 0, W, H); L.restore(); L.globalCompositeOperation = 'source-over';
    return lay;
  }

  // ---------- captions (word build, highlighted keywords get an orange tab) ----------
  const HLW = new Set(String(C('destaques', 'ocasiao,personalidade,cor,favorita,encontro,delicado,celebracao,marcante,discreta,leve,formas,contrastes,partida,salva,presente,pronto,detalhes,tres,3')).split(',').map((x) => norm(x.trim())).filter(Boolean));
  const CAPY = { 2: 1010, 3: 1600, 5: 1530, 7: 900 };   // per-scene caption height (avoid cards/panels)
  const NOCAP = new Set([1]);
  function captions(c, t) {
    if (!LEG) return;
    const ch = T.chunks.find((x) => t >= x.t && t < x.end); if (!ch || NOCAP.has(ch.scene)) return;
    if (ch.scene === 7 && t >= wt(7, 'salva') - .1) return;
    if (ch.scene === 2 && t >= wt(2, 'ocasi') - .1) return;      // the checklist card carries the words
    const y = CAPY[ch.scene] ?? CAP_Y, size = CAP_SIZE;
    const ws = ch.words.map(([w, t0]) => ({ w, t0, hl: HLW.has(norm(w)) }));
    const gap = size * .28, widths = ws.map((x) => measure(c, x.w, size, 800, UI) + (x.hl ? 34 : 0));
    let total = widths.reduce((a, b) => a + b, 0) + gap * (ws.length - 1), sc = Math.min(1, 940 / total);
    let x = W / 2 - total * sc / 2;
    c.save(); c.translate(W / 2, y); c.scale(sc, sc); c.translate(-W / 2, -y);
    x = W / 2 - total / 2;
    ws.forEach((o, i) => {
      const p = pr(t, o.t0 - .03, .16); if (p <= 0) { x += widths[i] + gap; return; }
      const s = lerp(.6, 1, outBack(p, 2.6)), cx = x + widths[i] / 2;
      c.save(); c.translate(cx, y - size * .32); c.scale(s, s); c.rotate((1 - p) * -.08); c.translate(-cx, -(y - size * .32));
      if (o.hl) {
        c.save(); c.translate(cx, y - size * .34); c.rotate(-.035 + (i % 2) * .05);
        shadow(c, 18, 6, .3); c.fillStyle = ACC; c.beginPath(); c.roundRect(-widths[i] / 2, -size * .62, widths[i], size * 1.12, 14); c.fill(); noShadow(c); c.restore();
        text(c, o.w, cx, y, { size, w: 800, color: TINTA });
      } else text(c, o.w, cx, y, { size, w: 800, color: PAPEL, stroke: 14, strokeColor: rgba(TINTA, .92) });
      c.restore(); x += widths[i] + gap;
    });
    c.restore();
  }

  // ---------- chapter tab: "01 ocasião" on torn paper, slides in from the left, a boiling underline ----------
  function chapter(c, t, n, label, t0, t1) {
    if (t < t0 || t > t1 + .4) return;
    const pIn = outBack(pr(t, t0, .5), 1.4), pOut = inCubic(pr(t, t1, .35));
    const wLab = measure(c, label, 92, 600, DISP, true), w = 210 + wLab + 70, h = 168, x = lerp(-w - 40, 54, pIn), y = 150 - pOut * 420;
    c.save(); c.translate(x, y); c.rotate(-.025 + (1 - pIn) * -.12);
    shadow(c, 30, 14, .3); paperShape(c, 0, 0, w, h, 40 + n, 'tbr', 6); c.fillStyle = PAPEL; c.fill(); noShadow(c); paperShape(c, 0, 0, w, h, 40 + n, 'tbr', 6); paperFill(c, .9);
    text(c, String(n).padStart(2, '0'), 40, 122, { size: 116, w: 800, fam: DISP, color: ACC, align: 'left' });
    text(c, label, 200, 116, { size: 92, w: 600, fam: DISP, it: true, color: TINTA, align: 'left' });
    doodle(c, tornPts(200, 140, 200 + wLab, 146, 9 + n, 3, 30), t, 7 + n, ACC, 7, pr(t, t0 + .3, .4), 2.4);
    c.restore();
  }

  // ---------- checklist card (frosted cream glass over the footage, thin border, no glow) ----------
  const ICON = [
    (c, x, y, s, t) => { doodle(c, [[x - s, y - s * .6], [x + s, y - s * .6], [x + s, y + s], [x - s, y + s], [x - s, y - s * .6]], t, 31, TINTA, 6, 1, 1.6); doodle(c, [[x - s, y - s * .1], [x + s, y - s * .1]], t, 32, TINTA, 5, 1, 1.2); doodle(c, heart(x, y + s * .45, s * .42), t, 33, ACC, 5, 1, 1.2, true); },
    (c, x, y, s, t) => { doodle(c, ring(x, y, s, s, 30, 1.02, .04, 5), t, 34, TINTA, 6, 1, 1.6); doodle(c, [[x - s * .45, y + s * .2], [x, y + s * .5], [x + s * .45, y + s * .2]], t, 35, ACC, 6, 1, 1.4); doodle(c, [[x - s * .35, y - s * .3], [x - s * .3, y - s * .1]], t, 36, TINTA, 7, 1, 1); doodle(c, [[x + s * .35, y - s * .3], [x + s * .3, y - s * .1]], t, 37, TINTA, 7, 1, 1); },
    (c, x, y, s, t) => { doodle(c, [[x, y - s * 1.1], [x + s * .75, y + s * .1], [x + s * .6, y + s * .7], [x, y + s * 1.0], [x - s * .6, y + s * .7], [x - s * .75, y + s * .1], [x, y - s * 1.1]], t, 38, TINTA, 6, 1, 1.6); c.save(); c.fillStyle = FAV; c.beginPath(); c.arc(x, y + s * .45, s * .38, 0, 7); c.fill(); c.restore(); },
  ];
  function checklist(c, t, o) {
    // o: {x,y,w, pIn, pOut, rows:[t0..], checks:[t0..], count}
    const { x, w } = o, rowH = 132, h = 150 + rowH * 3 + 40, y = o.y + (1 - outCubic(o.pIn)) * 520 + inCubic(o.pOut) * 700;
    if (o.pIn <= 0 || o.pOut >= 1) return;
    c.save(); c.globalAlpha = 1;
    const tilt = (1 - outCubic(o.pIn)) * .08;
    c.translate(x + w / 2, y + h / 2); c.rotate(tilt - .012); c.translate(-(x + w / 2), -(y + h / 2));
    // frost: the frame behind, blurred, then cream
    shadow(c, 40, 18, .3); c.beginPath(); c.roundRect(x, y, w, h, 34); c.fillStyle = rgba(PAPEL, .5); c.fill(); noShadow(c);
    c.save(); c.beginPath(); c.roundRect(x, y, w, h, 34); c.clip();
    c.filter = 'blur(26px) saturate(1.1)'; c.drawImage(buf, 0, 0); c.filter = 'none';
    c.fillStyle = rgba(PAPEL, .8); c.fillRect(x, y, w, h); c.globalAlpha = .5; c.drawImage(paper, 0, 0); c.globalAlpha = 1;
    c.restore();
    c.beginPath(); c.roundRect(x + 1, y + 1, w - 2, h - 2, 33); c.lineWidth = 2; c.strokeStyle = rgba(TINTA, .22); c.stroke();
    text(c, TX.lista.toUpperCase(), x + 56, y + 92, { size: 38, w: 700, color: TINTA, align: 'left', track: 5 });
    const done = o.checks.filter((k) => t >= k + .1).length;
    const cnt = `${done} de 3`;
    c.save(); const cw = measure(c, cnt, 40, 700) + 44; const bump = o.checks.reduce((a, k) => a + Math.max(0, 1 - Math.abs(t - k - .14) / .14) * .25, 0);
    c.translate(x + w - 56 - cw / 2, y + 78); c.scale(1 + bump, 1 + bump);
    c.fillStyle = done === 3 ? ACC : TINTA; c.beginPath(); c.roundRect(-cw / 2, -34, cw, 66, 33); c.fill();
    text(c, cnt, 0, 14, { size: 40, w: 700, color: PAPEL }); c.restore();
    for (let i = 0; i < 3; i++) {
      const pr_ = pr(t, o.rows[i], .4); if (pr_ <= 0) continue;
      const ry = y + 150 + i * rowH, e = outBack(pr_, 1.8), dx = (1 - e) * 260;
      c.save(); c.translate(dx, 0); c.globalAlpha = clamp(pr_ * 3);
      // checkbox
      const bx = x + 96, by = ry + rowH / 2 - 8, ck = o.checks[i] !== undefined ? pr(t, o.checks[i], .3) : 0;
      if (ck > 0) { c.save(); c.translate(bx, by); const pop = 1 + Math.sin(clamp(ck) * Math.PI) * .25; c.scale(pop, pop); c.fillStyle = ACC; c.beginPath(); c.arc(0, 0, 38, 0, 7); c.fill(); c.restore(); }
      doodle(c, ring(bx, by, 38, 38, 26, 1.04, .05, 11 + i), t, 50 + i, TINTA, 5, 1, 1.4);
      if (ck > 0) doodle(c, checkPts(bx + 4, by - 2, 62), t, 60 + i, TINTA, 10, ck * 1.2, 1.6);
      text(c, TX.itens[i], x + 170, ry + rowH / 2 + 22, { size: 72, w: 600, fam: DISP, color: TINTA, align: 'left' });
      if (ck > .3) { const lw = measure(c, TX.itens[i], 72, 600, DISP); doodle(c, tornPts(x + 170, ry + rowH / 2 + 40, x + 170 + lw * pr(t, o.checks[i] + .1, .3), ry + rowH / 2 + 44, 70 + i, 3, 26), t, 70 + i, ACC, 7, 1, 2); }
      ICON[i](c, x + w - 100, ry + rowH / 2 - 10, 34, t);
      c.restore();
      if (i < 2) { c.save(); c.globalAlpha = .18 * clamp(pr_ * 2); c.fillStyle = TINTA; c.fillRect(x + 56, ry + rowH - 2, w - 112, 2); c.restore(); }
    }
    c.restore();
  }

  // ---------- transitions ----------
  // paper sheet with torn edges sweeping down: covers the old scene, uncovers the new one (centred on tc)
  function tear(c, t, tc, seed, label) {
    const p = pr(t, tc - .26, .52); if (p <= 0 || p >= 1) return;
    const lead = lerp(-260, H + 260, outCubic(clamp(p * 1.9))), trail = lerp(-260, H + 260, inCubic(clamp((p - .45) * 1.9)));
    c.save(); c.translate(W / 2, H / 2); c.rotate(-.12); c.translate(-W / 2, -H / 2);
    const a = tornPts(-200, trail, W + 200, trail, seed, 14, 22), b = tornPts(W + 200, lead, -200, lead, seed + 9, 14, 22);
    c.beginPath(); [...a, ...b].forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath();
    shadow(c, 40, 0, .35); c.fillStyle = PAPEL; c.fill(); noShadow(c);
    c.beginPath(); [...a, ...b].forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); paperFill(c);
    // fibrous white rim on the leading edge
    c.beginPath(); b.forEach(([x, y], i) => (i ? c.lineTo(x, y + 6) : c.moveTo(x, y + 6))); c.lineWidth = 10; c.strokeStyle = 'rgba(255,255,255,.85)'; c.stroke();
    const yy = (lead + trail) / 2, sym = get('assets/sym_gr.png');
    if (yy > -300 && yy < H + 300) {
      c.save(); c.beginPath(); [...a, ...b].forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.clip();
      if (sym) { c.save(); c.translate(W / 2, yy); c.rotate(p * 2.4); c.globalAlpha = .95; c.drawImage(sym, -230, -230, 460, 460); c.restore(); }
      if (label) text(c, label, W / 2, yy + 70, { size: 200, w: 800, fam: DISP, color: ACC, stroke: 18, strokeColor: PAPEL });
      c.restore();
    }
    c.restore();
  }
  // whip: horizontal smear of the buffer around a cut
  function whip(c, t, tc, dir = 1) {
    const p = pr(t, tc - .12, .24); if (p <= 0 || p >= 1) return false;
    const k = Math.sin(p * Math.PI), off = (p < .5 ? p : p - 1) * W * .9 * dir;
    const wrap = (x) => { c.drawImage(buf, x, 0); c.drawImage(buf, x - Math.sign(x || 1) * W, 0); };
    c.save(); c.globalAlpha = 1; wrap(off);
    for (let i = 1; i <= 6; i++) { c.globalAlpha = .16; wrap(off - dir * i * 40 * k); }
    c.restore(); return true;
  }

  // ---------- WebGL colour pass (scene 6): everything grey but the favourite colour, then the colour spreads ----------
  let gl, glc, glU = {};
  function initGL() {
    glc = mk(); gl = glc.getContext('webgl', { preserveDrawingBuffer: true, premultipliedAlpha: false });
    const vs = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
    const fs = `precision mediump float;uniform sampler2D u;uniform float hue,tol,amt,rad,boost;uniform vec2 ctr;varying vec2 v;
      vec3 hsv(vec3 c){vec4 K=vec4(0.,-1./3.,2./3.,-1.);vec4 p=mix(vec4(c.bg,K.wz),vec4(c.gb,K.xy),step(c.b,c.g));vec4 q=mix(vec4(p.xyw,c.r),vec4(c.r,p.yzx),step(p.x,c.r));float d=q.x-min(q.w,q.y);return vec3(abs(q.z+(q.w-q.y)/(6.*d+1e-10)),d/(q.x+1e-10),q.x);}
      void main(){vec2 uv=vec2(v.x,1.-v.y);vec3 c=texture2D(u,uv).rgb;vec3 h=hsv(c);float d=abs(h.x-hue);d=min(d,1.-d);
        float k=(1.-smoothstep(tol,tol+.06,d))*smoothstep(.22,.42,h.y)*smoothstep(.15,.3,h.z);
        vec2 q=(uv-ctr)*vec2(1.,1.7778);float s=1.-smoothstep(rad-.12,rad,length(q));
        float keep=max(k,s);float l=dot(c,vec3(.299,.587,.114));vec3 g=vec3(l)*vec3(1.03,1.,.95)*.92+.04;
        vec3 kc=mix(c,c*(1.+boost*.25)+vec3(.02),k*(1.-s));
        gl_FragColor=vec4(mix(c,mix(g,kc,keep),amt),1.);}`;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); return s; };
    const pg = gl.createProgram(); gl.attachShader(pg, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pg, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pg); gl.useProgram(pg);
    const bf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pg, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    ['hue', 'tol', 'amt', 'rad', 'boost', 'ctr', 'u'].forEach((n) => (glU[n] = gl.getUniformLocation(pg, n)));
    const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.viewport(0, 0, W, H);
  }
  const FAV_HUE = (() => { const [r, g, b] = hex2rgb(FAV).map((v) => v / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (!d) return 0; let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return ((h / 6) + 1) % 1; })();
  function colourPass(src, amt, rad, cx = .5, cy = .5, tol = +C('tolerancia_cor', .055)) {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.uniform1f(glU.hue, FAV_HUE); gl.uniform1f(glU.tol, tol); gl.uniform1f(glU.amt, amt); gl.uniform1f(glU.rad, rad); gl.uniform1f(glU.boost, 1); gl.uniform2f(glU.ctr, cx, cy); gl.uniform1i(glU.u, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); return glc;
  }

  // ======================= SCENES =======================
  const SC = {};

  // 1 · COVER STORY — giant serif "buquê" behind her head, tracking opening, gleam
  const COVER = { z: +C('capa_zoom', .8), f: [.5, 1] };
  SC[1] = (c, t, s) => {
    const wall = get(brollPath('IMG_3500', t, 0));
    if (wall) { c.save(); c.filter = 'blur(5px) saturate(1.1) brightness(.8)'; const z = 1.08 + .04 * t; c.translate(W / 2, H / 2); c.scale(z, z); c.translate(-W / 2, -H / 2); c.drawImage(wall, 0, 0, W, H); c.restore(); c.filter = 'none'; }
    const sym = get('assets/sym_gr.png');
    if (sym) { c.save(); c.globalAlpha = .85; c.translate(W / 2, 1180); c.rotate(t * .25); c.drawImage(sym, -520, -520, 1040, 1040); c.restore(); }
    // green veil at the top so the masthead reads
    const g = c.createLinearGradient(0, 0, 0, 1100); g.addColorStop(0, rgba(TINTA, .62)); g.addColorStop(1, rgba(TINTA, 0)); c.fillStyle = g; c.fillRect(0, 0, W, 1100);
    const p = outExpo(pr(t, .05, .7));
    // "como escolher um"
    const p0 = Math.max(.75, outBack(pr(t, 0, .35), 1.8));
    c.save(); c.translate(W / 2, 250 - (1 - p0) * 60); c.globalAlpha = clamp(p0 * 2);
    text(c, TX.capaTopo.toUpperCase(), 0, 0, { size: 50, w: 700, color: PAPEL, track: lerp(30, 12, p0) }); c.restore();
    // the title, behind her
    const size = 330 * C('capa_escala', 1);
    c.save(); c.translate(W / 2, 500); c.scale(lerp(1.12, 1, p), lerp(1.12, 1, p));
    const track = lerp(16, -6, p);
    text(c, TX.capa, 0, 0, { size, w: 700, fam: DISP, it: true, color: PAPEL, track });
    // gleam: a bright band through the letters
    const gp = pr(t, .75, .7);
    if (gp > 0 && gp < 1) {
      font(c, size, 700, DISP, true); c.letterSpacing = track + 'px'; const tw = c.measureText(TX.capa).width;
      c.save(); c.globalCompositeOperation = 'source-atop';
      const gx = lerp(-tw, tw, gp), gr = c.createLinearGradient(gx - 120, 0, gx + 120, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, rgba(ACC, .95)); gr.addColorStop(1, 'rgba(255,255,255,0)');
      c.restore();
      // draw gleam as text clip
      c.save(); c.beginPath(); c.rect(gx - 140, -size, 280, size * 1.3); c.clip(); text(c, TX.capa, 0, 0, { size, w: 700, fam: DISP, it: true, color: ACC, track }); c.restore();
      c.letterSpacing = '0px';
    }
    c.restore();
    // her, in front of the title
    c.save(); shadow(c, 40, 20, .45); c.drawImage(person(t, { ...COVER, filter: 'saturate(1.05)' }), -40, 0); noShadow(c); c.restore();
    // "em 30 segundos" on a paper tab + boiling stopwatch ring, in front
    const p2 = outBack(pr(t, .55, .5), 1.6);
    if (p2 > 0) {
      const tw = measure(c, TX.capaBase, 62, 700, UI) + 130;
      c.save(); c.translate(Math.min(W - tw / 2 - 30, 790), 650); c.rotate(.04 - (1 - p2) * .3); c.scale(p2, p2);
      shadow(c, 26, 10, .3); paperShape(c, -tw / 2, -56, tw, 100, 77, 'lr', 6); c.fillStyle = ACC; c.fill(); noShadow(c);
      text(c, TX.capaBase, 36, 20, { size: 62, w: 700, color: TINTA });
      // stopwatch
      const sx = -tw / 2 + 52, sy = -4;
      doodle(c, ring(sx, sy, 30, 30, 24, 1.04, .04, 3), t, 81, TINTA, 6, 1, 1.4);
      const ang = -Math.PI / 2 + (t - .55) * 5; doodle(c, [[sx, sy], [sx + Math.cos(ang) * 22, sy + Math.sin(ang) * 22]], t, 82, TINTA, 6, 1, 1);
      doodle(c, [[sx - 8, sy - 42], [sx + 8, sy - 42]], t, 83, TINTA, 6, 1, 1);
      c.restore();
    }
    // boiling sparkles around the title
    [[110, 330, 34, .9], [960, 820, 28, 1.1], [900, 210, 22, 1.3]].forEach(([x, y, r, d], i) => doodle(c, spark(x, y, r), t, 90 + i, ACC, 6, pr(t, d, .3), 2.2));
  };

  // 2 · "olha 3 detalhes" — giant 3 behind her, then the checklist card builds with the three words
  SC[2] = (c, t, s) => {
    face(c, t);
    const t3 = (() => { try { return wt(2, 'tres'); } catch { return wt(2, '3'); } })();
    const p = outBack(pr(t, t3 - .05, .45), 1.5), pOut = inCubic(pr(t, wt(2, 'ocasi') - .3, .35));
    if (p > 0 && pOut < 1) {
      c.save(); c.translate(W / 2 + 230, 520); c.scale(p * (1 - pOut * .4), p * (1 - pOut * .4)); c.rotate((1 - p) * .4 + .06); c.globalAlpha = 1 - pOut;
      text(c, '3', 0, 160, { size: 620, w: 800, fam: DISP, color: ACC });
      c.restore();
      c.drawImage(person(t), 0, 0);
      c.save(); c.globalAlpha = 1 - pOut; c.translate(W / 2 + 250, 700); c.rotate(-.05);
      const pp = outBack(pr(t, t3 + .12, .4), 2);
      c.scale(pp, pp); shadow(c, 20, 8, .3); paperShape(c, -190, -58, 380, 100, 21, 'lr', 5); c.fillStyle = PAPEL; c.fill(); noShadow(c);
      text(c, TX.tres, 0, 18, { size: 64, w: 600, fam: DISP, it: true, color: TINTA }); c.restore();
      doodle(c, tornPts(W / 2 + 90, 745, W / 2 + 410, 750, 25, 3, 28), t, 25, ACC, 8, pr(t, t3 + .3, .3), 2.4);
    }
    // checklist
    B.setTransform(1, 0, 0, 1, 0, 0); B.drawImage(cv, 0, 0);
    const r0 = wt(2, 'ocasi') - .08, r1 = wt(2, 'personalidade') - .08, r2 = wt(2, 'cor') - .08;
    checklist(c, t, { x: 70, y: 1050, w: 940, pIn: pr(t, r0 - .4, .5), pOut: pr(t, s.end - .25, .3), rows: [r0, r1, r2], checks: [] });
  };

  // 3 · OCASIÃO — split screen: delicate (paper + lisianthus) | voluminous (shop footage); she pops out of a round window
  SC[3] = (c, t, s) => {
    const tE = wt(3, 'encontro') - .1, tC = (() => { try { return wt(3, 'celebra'); } catch { return wt(3, 'comemora'); } })() - .1;
    const pL = outExpo(pr(t, tE, .45)), pR = outExpo(pr(t, tC, .45)), pClose = inOut(pr(t, s.end - .3, .3));
    const half = W / 2;
    // her: full frame, then sliding to the right half, then into a circle
    face(c, t);
    if (pR > 0) {
      // right panel: footage of a full, red celebration bouquet
      c.save(); const rx = lerp(W, half, pR) + pClose * half; c.beginPath(); c.rect(rx, 0, W - rx + 10, H); c.clip();
      const im = get(brollPath('IMG_3505', t, tC)); if (im) { c.filter = 'saturate(1.15) contrast(1.05)'; c.drawImage(im, rx - half * .5, 0, W, H); c.filter = 'none'; }
      c.restore();
    }
    if (pL > 0) {
      const lx = lerp(-half - 30, 0, pL) - pClose * (half + 30), lw = half + 6;
      c.save(); shadow(c, 40, 0, .35);
      c.beginPath(); tornPts(lx + lw, -20, lx + lw, H + 20, 301, 10, 24).forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.lineTo(lx - 20, H + 20); c.lineTo(lx - 20, -20); c.closePath();
      c.fillStyle = PAPEL; c.fill(); noShadow(c); paperFill(c); c.restore();
      c.save(); c.beginPath(); c.rect(lx, 0, lw, H); c.clip();
      const cx = lx + lw / 2;
      text(c, TX.encontro, cx, 470, { size: 104, w: 600, fam: DISP, it: true, color: TINTA });
      sticker(c, 'lisianto', t, tE + .15, cx, 1020, 400, -.06, { dy: 200 });
      sticker(c, 'jasmim_peonia', t, tE + .4, cx - 150, 1230, 240, .2, { dy: 200 });
      doodle(c, heart(cx + 170, 760, 46), t, 302, ACC, 7, pr(t, tE + .5, .4), 2, true);
      // chip
      const cp = outBack(pr(t, (() => { try { return wt(3, 'delicad'); } catch { return tE + .6; } })() - .05, .35), 2);
      if (cp > 0) { c.save(); c.translate(cx, 575); c.scale(cp, cp); const cw = measure(c, TX.encontroChip, 46, 600) + 60; c.fillStyle = TINTA; c.beginPath(); c.roundRect(-cw / 2, -40, cw, 74, 37); c.fill(); text(c, TX.encontroChip, 0, 14, { size: 46, w: 600, color: PAPEL }); c.restore(); }
      c.restore();
    }
    if (pR > 0) {
      const cx = lerp(W + half / 2, half + half / 2, pR) + pClose * half;
      c.save(); c.translate(cx, 470); const pr2 = outBack(pr(t, tC + .1, .4), 1.6); c.scale(pr2, pr2);
      const tw = measure(c, TX.celebra, 96, 600, DISP, true) + 70; shadow(c, 22, 8, .3); paperShape(c, -tw / 2, -92, tw, 128, 311, 'lr', 6); c.fillStyle = PAPEL; c.fill(); noShadow(c);
      text(c, TX.celebra, 0, 4, { size: 96, w: 600, fam: DISP, it: true, color: TINTA }); c.restore();
      const cp = outBack(pr(t, (() => { try { return wt(3, 'marcante'); } catch { return tC + .8; } })() - .1, .35), 2);
      if (cp > 0) { c.save(); c.translate(cx, 590); c.scale(cp, cp); const cw = measure(c, TX.celebraChip, 46, 600) + 60; c.fillStyle = ACC; c.beginPath(); c.roundRect(-cw / 2, -40, cw, 74, 37); c.fill(); text(c, TX.celebraChip, 0, 14, { size: 46, w: 600, color: TINTA }); c.restore(); }
      [[cx - 170, 760, 40, 0], [cx + 160, 900, 30, .2], [cx + 120, 700, 22, .35]].forEach(([x, y, r, d], i) => doodle(c, spark(x, y, r), t, 320 + i, PAPEL, 7, pr(t, tC + .3 + d, .3), 2.4));
      // her in a round window on the seam, breaking out of it
      const pc = outBack(pr(t, tC + .05, .5), 1.5) * (1 - pClose);
      if (pc > 0) {
        const R = 185 * pc, ox = 810, oy = 1210;
        const f = [.5, .3];
        c.save(); shadow(c, 30, 12, .35); c.beginPath(); c.arc(ox, oy, R + 12, 0, 7); c.fillStyle = PAPEL; c.fill(); noShadow(c); c.restore();
        c.save(); c.beginPath(); c.arc(ox, oy, R, 0, 7); c.clip();
        const z = .62; c.translate(ox, oy); c.scale(z, z); c.translate(-f[0] * W, -f[1] * H - 120);
        c.fillStyle = ACC; c.fillRect(0, 0, W, H); const im = get(facePath(t)); if (im) c.drawImage(im, 0, 0, W, H); c.restore();
        // head breaks out above the circle
        c.save(); c.beginPath(); c.rect(0, 0, W, oy); c.clip();
        c.translate(ox, oy); c.scale(z, z); c.translate(-f[0] * W, -f[1] * H - 120);
        c.drawImage(person(t, { z: 1, f }), 0, 0); c.restore();
        doodle(c, ring(ox, oy, R + 30, R + 30, 44, 1.06, .03, 7), t, 330, ACC, 7, pr(t, tC + .3, .5), 2);
      }
    }
    if (pL <= 0) chapter(c, t, 1, TX.itens[0], s.t + .05, tE - .2);
  };

  // 4 · PERSONALIDADE — doodle boil: her outline drawn by hand, hearts, sparkles, "quem vai receber"
  SC[4] = (c, t, s) => {
    face(c, t, { filter: 'saturate(1.05)' });
    const pts = CONT['f' + pad(fIdx(t), 4)];
    const z = camZ(t), [fx, fy] = FOCUS[4];
    if (pts && pts.length > 4) {
      // outward offset from the blob centre so the line hugs outside her
      let mx = 0, my = 0; pts.forEach(([x, y]) => { mx += x; my += y; }); mx /= pts.length; my /= pts.length;
      const scr = pts.map(([x, y]) => [fx * W + (x * W - fx * W) * z, fy * H + (y * H - fy * H) * z]).filter(([, y]) => y < H * .62);
      const P = hullOpen(scr, 22);
      const pd = pr(t, s.t + .15, .9);
      doodle(c, P, t, 400, PAPEL, 22, pd, 4.5);
      doodle(c, P, t, 401, ACC, 12, pd, 4.5);
    }
    const tp = wt(4, 'personalidade');
    doodle(c, heart(220, 620, 70), t, 410, ACC, 9, pr(t, tp, .45), 3, true);
    doodle(c, heart(880, 820, 46), t, 411, PAPEL, 8, pr(t, tp + .25, .4), 3, true);
    [[860, 560, 36], [170, 900, 28], [930, 1060, 22]].forEach(([x, y, r], i) => doodle(c, spark(x, y, r), t, 420 + i, i % 2 ? PAPEL : ACC, 7, pr(t, tp + .1 + i * .15, .3), 2.6));
    sticker(c, 'mulher_flores', t, tp + .05, 185, 1010, 300, -.12, { dx: -200 });
    const tr = (() => { try { return wt(4, 'receber') - .35; } catch { return tp + .8; } })();
    const pq = outBack(pr(t, tr, .4), 1.8);
    if (pq > 0) {
      c.save(); c.translate(760, 1270); c.rotate(-.06); c.scale(pq, pq);
      const tw = measure(c, TX.receber, 66, 600, DISP, true) + 70; shadow(c, 22, 8, .3); paperShape(c, -tw / 2, -66, tw, 100, 431, 'lr', 5); c.fillStyle = PAPEL; c.fill(); noShadow(c);
      text(c, TX.receber, 0, 6, { size: 66, w: 600, fam: DISP, it: true, color: TINTA }); c.restore();
      doodle(c, arrow(640, 1200, 520, 960, -70), t, 432, ACC, 8, pr(t, tr + .2, .35), 2.5);
    }
    chapter(c, t, 2, TX.itens[1], s.t + .05, s.end - .45);
  };

  // 5 · DISCRETA × MARCANTE — a slider; soft wash for "discreta", vertigo dolly zoom + contrast punch for "marcante"
  SC[5] = (c, t, s) => {
    const tD = wt(5, 'discreta') - .1, tL = (() => { try { return wt(5, 'leve'); } catch { return tD + .8; } })(), tM = wt(5, 'marcante') - .12;
    const tV0 = (() => { try { return wt(5, 'se', 1) + .05; } catch { return tM - .9; } })();
    const tU = Math.min(tM + +C('vertigo_depois', .32), (() => { try { return wt(5, 'use'); } catch { return tM + 1.4; } })() - .06, s.end);
    const tF = (() => { try { return wt(5, 'formas'); } catch { return tU + .5; } })(), tCo = (() => { try { return wt(5, 'contraste'); } catch { return tF + .6; } })();
    const knob = outBack(pr(t, tM, .45), 1.6);
    const soft = pr(t, tD, .3) * (1 - pr(t, Math.min(tM, tV0), .2));
    const vp = pr(t, tV0, tU - tV0), inV = t >= tV0 && t < tU + .14;
    const punch = pr(t, tM, .25);
    if (inV) {
      // vertigo: the room (her inpainted out) slides away while she keeps her size
      const back = inOut(pr(t, tU, .14)), zb = lerp(1, VERT, inOut(vp)) * (1 - back) + back, zp = lerp(1.0, 1.08, inOut(vp)) * (1 - back) + back;
      const bg = get(fillPath(t));
      c.save(); frameXf(c, t, camZ(t) * zb); if (bg) c.drawImage(bg, 0, 0, W, H); c.filter = 'none'; c.restore();
      // speed lines from the centre while it moves
      const k = Math.sin(inOut(vp) * Math.PI) * (1 - back);
      if (k > .02) { c.save(); c.globalAlpha = .35 * k; c.strokeStyle = PAPEL; c.lineWidth = 3; const r = mulberry32(500 + boil(t)); for (let i = 0; i < 40; i++) { const a = r() * 6.283, r0 = 420 + r() * 200; c.beginPath(); c.moveTo(W / 2 + Math.cos(a) * r0, H * .42 + Math.sin(a) * r0); c.lineTo(W / 2 + Math.cos(a) * (r0 + 300 * k), H * .42 + Math.sin(a) * (r0 + 300 * k)); c.stroke(); } c.restore(); }
      c.drawImage(person(t, { z: camZ(t) * zp }), 0, 0);
    } else {
      const f = t >= tU ? 'none' : `saturate(${1 - .35 * soft}) contrast(${1 - .12 * soft}) brightness(${1 + .06 * soft})`;
      face(c, t, { filter: f });
      if (soft > 0) { c.fillStyle = rgba(PAPEL, .22 * soft); c.fillRect(0, 0, W, H); }
    }
    // slider: discreta ——●—— marcante (both labels stay)
    const pS = outBack(pr(t, s.t + .05, .45), 1.4);
    c.save(); c.translate(W / 2, 250 - (1 - pS) * 300);
    const sw = 940, sh = 170; shadow(c, 30, 12, .3); paperShape(c, -sw / 2, -sh / 2, sw, sh, 501, 'tb', 6); c.fillStyle = PAPEL; c.fill(); noShadow(c); paperShape(c, -sw / 2, -sh / 2, sw, sh, 501, 'tb', 6); paperFill(c, .9);
    const onL = t >= tD && knob < .5, onR = knob >= .5;
    const wl = measure(c, TX.discreta, 66, 600, DISP, true), wr = measure(c, TX.marcante, 66, 800, DISP);
    text(c, TX.discreta, -sw / 2 + 44, 22, { size: 66, w: 600, fam: DISP, it: true, color: onL ? TINTA : rgba(TINTA, .4), align: 'left' });
    text(c, TX.marcante, sw / 2 - 44, 22, { size: 66, w: 800, fam: DISP, color: onR ? TINTA : rgba(TINTA, .4), align: 'right' });
    const ax = -sw / 2 + 44 + wl + 50, bx = sw / 2 - 44 - wr - 50; c.lineCap = 'round'; c.lineWidth = 10; c.strokeStyle = rgba(TINTA, .25); c.beginPath(); c.moveTo(ax, 0); c.lineTo(bx, 0); c.stroke();
    const kx = lerp(ax, bx, knob); c.strokeStyle = ACC; c.beginPath(); c.moveTo(ax, 0); c.lineTo(kx, 0); c.stroke();
    shadow(c, 10, 4, .3); c.fillStyle = ACC; c.beginPath(); c.arc(kx, 0, 28 + 6 * Math.sin(pr(t, tM, .3) * Math.PI), 0, 7); c.fill(); noShadow(c);
    c.restore();
    // "leve" sticker + tag
    sticker(c, 'jasmim_peonia', t, tL - .1, 190, 1060, 300, .1, { dx: -220, t1: tM + .2 });
    const pl = outBack(pr(t, tL, .35), 2) * (1 - inCubic(pr(t, tM + .2, .25)));
    if (pl > 0) { c.save(); c.translate(250, 1300); c.rotate(-.08); c.scale(pl, pl); c.fillStyle = TINTA; c.beginPath(); c.roundRect(-100, -46, 200, 84, 42); c.fill(); text(c, TX.leve, 0, 16, { size: 54, w: 700, color: PAPEL }); c.restore(); }
    // "marcante": bold bouquet sticker, then chips for formas / contrastes, scribbled frame
    sticker(c, 'buque_aquarela', t, tM + .5, 820, 1080, 360, -.1, { dx: 260 });
    [[TX.formas, tF, 270, 1150, -.06], [TX.contrastes, tCo, 330, 1265, .04]].forEach(([s_, t0, x, y, r]) => {
      const p = outBack(pr(t, t0 - .05, .35), 2.2); if (p <= 0) return;
      c.save(); c.translate(x, y); c.rotate(r); c.scale(p, p); const cw = measure(c, s_, 54, 700) + 64; shadow(c, 16, 6, .3); c.fillStyle = ACC; c.beginPath(); c.roundRect(-cw / 2, -44, cw, 82, 41); c.fill(); noShadow(c);
      text(c, s_, 0, 16, { size: 54, w: 700, color: TINTA }); c.restore();
    });
    if (t >= tV0 + .2 && t < tU + .1) doodle(c, ring(W / 2, 800, 340, 500, 46, 1.07, .05, 9), t, 520, ACC, 9, pr(t, tV0 + .2, .45), 4);
  };

  // 6 · COR FAVORITA — the frame goes grey except her favourite colour; then the colour spreads to the whole bouquet
  SC[6] = (c, t, s) => {
    const tFav = (() => { try { return wt(6, 'favorita'); } catch { return s.t + 1; } })(), tPt = (() => { try { return wt(6, 'partida'); } catch { return tFav + .7; } })();
    const tN = (() => { try { return wt(6, 'precisa'); } catch { return tPt + .8; } })(), tMes = (() => { try { return wt(6, 'mesma'); } catch { return tN + .7; } })();
    B.setTransform(1, 0, 0, 1, 0, 0); face(B, t);
    // v2: the grey-out read as washed out ("muito desbotado") — off by default, the control brings it back
    const amt = +C('cinza_forca', 0) * inOut(pr(t, wt(6, 'cor') - .1, .35)), rad = lerp(0, 1.3, inOut(pr(t, tN - .1, 1.6)));
    c.drawImage(amt > 0 ? colourPass(buf, amt, rad, .5, .55) : buf, 0, 0);
    // her skin keeps some warmth (full grey read as sickly)
    if (amt > 0) { c.save(); c.globalAlpha = +C('cor_pele', .45) * amt * (1 - clamp(rad)); c.drawImage(person(t), 0, 0); c.restore(); }
    chapter(c, t, 3, TX.itens[2], s.t + .05, tFav + .2);
    // palette sticker + the favourite swatch with a boiling ring
    sticker(c, 'paleta', t, tFav + .1, 830, 1080, 330, .18, { dx: 260, t1: s.end - .35 });
    const pw = outBack(pr(t, tFav + .25, .4), 2);
    if (pw > 0) {
      c.save(); c.translate(250, 520); c.scale(pw, pw);
      shadow(c, 20, 8, .35); c.fillStyle = FAV; c.beginPath(); c.arc(0, 0, 96, 0, 7); c.fill(); noShadow(c);
      c.lineWidth = 10; c.strokeStyle = PAPEL; c.stroke(); c.restore();
      doodle(c, ring(250, 520, 135, 135, 34, 1.06, .04, 4), t, 610, PAPEL, 7, pr(t, tPt - .1, .4), 2.6);
      const pt = outBack(pr(t, tPt - .1, .35), 1.8);
      if (pt > 0) { c.save(); c.translate(260, 720); c.rotate(-.05); c.scale(pt, pt); const tw = measure(c, TX.partida, 56, 600, DISP, true) + 60; shadow(c, 16, 6, .3); paperShape(c, -tw / 2, -58, tw, 90, 611, 'lr', 5); c.fillStyle = PAPEL; c.fill(); noShadow(c); text(c, TX.partida, 0, 4, { size: 56, w: 600, fam: DISP, it: true, color: TINTA }); c.restore(); }
    }
    // the palette spreads: swatches roll out from the favourite colour
    const PAL = String(C('paleta_cores', '#F2C230,#C8202F,#F4B8C8,#FFFFFF,#5C8F3A')).split(',').map((x) => x.trim());
    PAL.forEach((col, i) => {
      const p = outBack(pr(t, tMes - .2 + i * .1, .35), 2.2); if (p <= 0) return;
      const x = 250 + (i + 1) * 118 * p, y = 520 + Math.sin(i) * 14;
      c.save(); c.translate(x, y); c.scale(p, p); shadow(c, 14, 6, .3); c.fillStyle = col; c.beginPath(); c.arc(0, 0, 50, 0, 7); c.fill(); noShadow(c); c.lineWidth = 7; c.strokeStyle = PAPEL; c.stroke(); c.restore();
    });
    const ps = outBack(pr(t, tMes + .4, .4), 1.6);
    if (ps > 0) { c.save(); c.translate(W / 2 + 80, 400); c.rotate(.04); c.scale(ps, ps); const tw = measure(c, TX.paleta, 54, 700) + 60; shadow(c, 16, 6, .3); c.fillStyle = TINTA; c.beginPath(); c.roundRect(-tw / 2, -44, tw, 82, 41); c.fill(); noShadow(c); text(c, TX.paleta, 0, 16, { size: 54, w: 700, color: PAPEL }); c.restore(); }
  };

  // 7 · PRONTO — checklist ticks on each word, then "salva" + bookmark; ends on the brand card over the shop wall
  SC[7] = (c, t, s) => {
    const tS = wt(7, 'salva') - .1;
    face(c, t, { filter: `brightness(${1 - .25 * pr(t, tS, .4)})` });
    B.setTransform(1, 0, 0, 1, 0, 0); B.drawImage(cv, 0, 0);
    const k0 = wt(7, 'ocasi'), k1 = wt(7, 'personalidade'), k2 = wt(7, 'cor');
    checklist(c, t, { x: 70, y: 1040, w: 940, pIn: pr(t, s.t - .05, .45), pOut: pr(t, tS, .4), rows: [s.t, s.t + .08, s.t + .16], checks: [k0, k1, k2] });
    if (t >= tS) {
      // bookmark drops + fills
      const pb = outElastic(pr(t, tS, .8)), fill = pr(t, tS + .45, .25);
      c.save(); c.translate(W / 2, lerp(-200, 1150, clamp(pb, 0, 1.2))); c.rotate(Math.sin(t * 3) * .03);
      const bw = 230, bh = 290; c.beginPath(); c.moveTo(-bw / 2, -bh / 2); c.lineTo(bw / 2, -bh / 2); c.lineTo(bw / 2, bh / 2); c.lineTo(0, bh / 2 - 80); c.lineTo(-bw / 2, bh / 2); c.closePath();
      shadow(c, 30, 12, .35); c.fillStyle = fill > 0 ? ACC : 'rgba(0,0,0,0)'; c.fill(); noShadow(c); c.lineJoin = 'round'; c.lineWidth = 16; c.strokeStyle = PAPEL; c.stroke();
      if (fill > 0) { c.save(); c.clip(); c.fillStyle = PAPEL; c.globalAlpha = .9 * (1 - fill); c.fillRect(-bw, -bh, bw * 2, bh * 2); c.restore(); }
      c.restore();
      [[W / 2 - 220, 1040, 34], [W / 2 + 230, 1080, 28], [W / 2 + 190, 1290, 20]].forEach(([x, y, r], i) => doodle(c, spark(x, y, r), t, 700 + i, ACC, 7, pr(t, tS + .5 + i * .08, .25), 2.4));
      // the line, word by word, done by tS + 1.9 s (brief: in by 3.5 s)
      const ws = TX.salva.split(' '), size = 96, lines = [ws.slice(0, 2).join(' '), ws.slice(2).join(' ')];
      let k = 0;
      lines.forEach((ln, li) => {
        const parts = ln.split(' '), widths = parts.map((p) => measure(c, p, size, 600, DISP, true)), tot = widths.reduce((a, b) => a + b, 0) + 26 * (parts.length - 1);
        let x = W / 2 - tot / 2; const y = 1440 + li * 116;
        parts.forEach((p, i) => {
          const q = outBack(pr(t, tS + .3 + k * .14, .35), 2); k++;
          if (q > 0) { c.save(); c.translate(x + widths[i] / 2, y); c.scale(q, q); c.rotate((1 - q) * .2); text(c, p, 0, 0, { size, w: 600, fam: DISP, it: true, color: PAPEL, stroke: 12, strokeColor: rgba(TINTA, .95) }); c.restore(); }
          x += widths[i] + 26;
        });
      });
    }
  };

  // end card: shop wall footage behind, a torn cream sheet with the logo + stickers
  function endCard(c, t) {
    const t0 = VO_END - .15, p = outCubic(pr(t, t0, .55));
    if (p <= 0) return;
    c.save(); c.translate(0, (1 - p) * H);
    const im = get(brollPath('IMG_3499', t, t0)); if (im) { c.filter = 'blur(6px) brightness(.75)'; c.drawImage(im, -20, -20, W + 40, H + 40); c.filter = 'none'; }
    c.fillStyle = rgba(TINTA, .35); c.fillRect(0, 0, W, H);
    shadow(c, 50, 20, .4); paperShape(c, 90, 520, 900, 760, 801, 'tblr', 10); c.fillStyle = PAPEL; c.fill(); noShadow(c); paperShape(c, 90, 520, 900, 760, 801, 'tblr', 10); paperFill(c);
    const sg = get('assets/sym_or.png'); if (sg) { c.save(); c.translate(W / 2, 1480); c.rotate(t * .3); c.globalAlpha = .9; c.drawImage(sg, -260, -260, 520, 520); c.restore(); }
    const lg = get('assets/logo.png'); if (lg) { const w = 720, h = w * lg.height / lg.width; c.drawImage(lg, W / 2 - w / 2, 640, w, h); }
    text(c, TX.salva, W / 2, 1130, { size: 64, w: 600, fam: DISP, it: true, color: TINTA });
    c.restore();
    sticker(c, 'faixa_flores', t, t0 + .3, W / 2, 520, 760, -.04, { dy: -200, spin: .1 });
    sticker(c, 'girassois', t, t0 + .5, 880, 1290, 300, .2, { dx: 200 });
    sticker(c, 'buque_jornal', t, t0 + .65, 190, 1300, 270, -.18, { dx: -200 });
  }

  // ======================= PAINT =======================
  function paint(t) {
    X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over'; X.filter = 'none';
    X.fillStyle = TINTA; X.fillRect(0, 0, W, H);
    const s = sceneAt(t);
    if (t < VO_END + .5) { SC[s.id](X, t, s); captions(X, t); }
    endCard(X, t);
    // transitions on the cuts
    const tr = { 2: 'whip', 3: 'tear', 4: 'tear', 5: 'whip', 6: 'tear', 7: 'whip' };
    for (const sc of S) {
      if (!tr[sc.id] || Math.abs(t - sc.t) > .3) continue;
      if (tr[sc.id] === 'tear') tear(X, t, sc.t, 900 + sc.id, { 3: '01', 4: '02', 6: '03' }[sc.id]);
      else { B.setTransform(1, 0, 0, 1, 0, 0); B.drawImage(cv, 0, 0); X.fillStyle = TINTA; if (Math.abs(t - sc.t) < .12) { X.fillRect(0, 0, W, H); whip(X, t, sc.t, sc.id % 2 ? 1 : -1); } }
    }
    // paper grain on everything, re-seeded on twos
    const gi = grain[boil(t) % grain.length]; X.save(); X.globalCompositeOperation = 'overlay'; X.globalAlpha = GRAO * 2.2; X.drawImage(gi, 0, 0, W, H); X.restore();
  }

  function needs(t) {
    const s = sceneAt(t), list = [];
    if (t < VO_END + .5) { list.push(facePath(t), maskPath(t)); if (s.id === 5) list.push(fillPath(t)); }
    if (s.id === 1) list.push(brollPath('IMG_3500', t, 0));
    if (s.id === 3) { try { list.push(brollPath('IMG_3505', t, wt(3, 'celebra') - .1)); } catch { } }
    if (t >= VO_END - .2) list.push(brollPath('IMG_3499', t, VO_END - .15));
    return list;
  }
  async function seek(t) {
    t = clamp(+t || 0, 0, DUR - 1e-4);
    await ready;
    await Promise.all(needs(t).map((p) => load(p).p.catch(() => null)));
    paint(t);
  }

  const ready = (async () => {
    const faces = [['Fraunces', 'fonts/Fraunces.ttf', 'normal'], ['Fraunces', 'fonts/Fraunces-Italic.ttf', 'italic'], ['Outfit', 'fonts/Outfit.ttf', 'normal']];
    await Promise.all(faces.map(async ([f, u, style]) => { const ff = new FontFace(f, `url(${u})`, { weight: '100 900', style }); await ff.load(); document.fonts.add(ff); }));
    await Promise.all([...STK.map((n) => load(`assets/st/${n}.png`).p), ...['logo', 'sym_or', 'sym_gr'].map((n) => load(`assets/${n}.png`).p)]);
    CONT = await (await fetch('assets/contorno.json')).json();
    // paper: cream with seeded fibres and tooth
    paper = mk(); const p = paper.getContext('2d'); p.fillStyle = PAPEL; p.fillRect(0, 0, W, H);
    const id = p.getImageData(0, 0, W, H), d = id.data, r = mulberry32(77);
    for (let i = 0; i < d.length; i += 4) { const n = (r() - .5) * 14; d[i] += n; d[i + 1] += n; d[i + 2] += n * .9; }
    p.putImageData(id, 0, 0);
    p.globalAlpha = .07; p.strokeStyle = '#8a6a3a'; p.lineWidth = 1; for (let i = 0; i < 900; i++) { const x = r() * W, y = r() * H, a = r() * 6.28, l = 6 + r() * 22; p.beginPath(); p.moveTo(x, y); p.quadraticCurveTo(x + Math.cos(a + 1) * l * .5, y + Math.sin(a + 1) * l * .5, x + Math.cos(a) * l, y + Math.sin(a) * l); p.stroke(); }
    p.globalAlpha = 1;
    // grain tiles (half res, 6 variations)
    for (let k = 0; k < 6; k++) { const g = mk(540, 960), gx = g.getContext('2d'), gd = gx.createImageData(540, 960), rr = mulberry32(300 + k); for (let i = 0; i < gd.data.length; i += 4) { const v = 128 + (rr() - .5) * 120; gd.data[i] = gd.data[i + 1] = gd.data[i + 2] = v; gd.data[i + 3] = 255; } gx.putImageData(gd, 0, 0); grain.push(g); }
    initGL();
  })();

  window.ready = ready;
  window.seek = seek;
  window.render = seek;

  if (location.search.includes('play')) {
    const au = new Audio('out/mix.wav');
    addEventListener('click', () => { au.currentTime = 0; au.play(); const t0 = performance.now(); const loop = async () => { const t = (performance.now() - t0) / 1000; if (t < DUR) { await seek(t); requestAnimationFrame(loop); } }; loop(); }, { once: true });
    ready.then(() => seek(1.2));
  } else ready.then(() => seek(0));
})();
