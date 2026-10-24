// engine.js: layer stack, seek(t), 2D + DOM-type helpers, the Hairline bridge and the painted (p5.brush) layer.
// Every frame is a pure function of t: seek(t) rebuilds every layer from scratch.
//
// Layers, bottom to top:
//   #bg   canvas 2D   backgrounds, grids, feeds, HUD, ASCII, glitch
//   #hair iframe      a Hairline figure, re-simulated from its scene start on every seek (virtual clock)
//   p5    WEBGL       the painted layer: Clawd and brush marks (Claude Animation Base)
//   #txt  div         kinetic type (Archivo variable: wght + wdth), masks, stamps
//   #fx   canvas 2D   flashes, scanlines, grain (overlay blend)

const BAR = 4 * BEAT;
const bar = (n) => n * BAR;
const S16 = BEAT / 4, S8 = BEAT / 2;
const mulberry32 = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const expoOut = (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * clamp(x)));
const snap = (x) => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }; // ~cubic-bezier(.7,0,.2,1)
const step4 = (x) => Math.floor(clamp(x) * 4 + 1e-6) / 4;

// ---------- DOM refs ----------
const $bg = document.getElementById('bg'), G = $bg.getContext('2d');
const $fx = document.getElementById('fx'), FXC = $fx.getContext('2d');
const $txt = document.getElementById('txt');
const $hair = document.getElementById('hair');

// ---------- scenes ----------
const SCENES = [];
function scene(t0, t1, name, o) { SCENES.push({ t0, t1, name, ...o }); }
const sceneAt = (t) => SCENES.find((s) => t >= s.t0 && t < s.t1) || SCENES[SCENES.length - 1];

// ---------- painted layer (p5 + p5.brush via the Claude Animation Base kit) ----------
let PAINT = null;
async function setup() {
  const c = createCanvas(W, H, WEBGL); pixelDensity(1); noLoop();
  c.parent('paint');
  brush.scaleBrushes(5); defineBrushes();
  glowTex = makeGlowTex(); letG = createGraphics(W, H); letG.pixelDensity(1); paperG = makePaper();
  window.__p5ready = true;
}
function draw() {
  if (!window.__p5ready) return;
  clear();
  LETTERS = []; CAM = LAST_CAM = null;
  if (!PAINT) return;
  push(); translate(-W / 2, -H / 2);
  BOILN = Math.floor(T * BOIL); CLAWD_N = 0; boilSeed('frame'); noiseSeed(77);
  PAINT(T);
  flushBrush();
  pop();
}

// ---------- type (DOM) ----------
// tx(text, x, y, o): absolutely placed text. o: size, wght, wdth, color, align ('l'|'c'|'r'), track (em), lh, rot,
//   rise (0..1 mask reveal from below), out (0..1 exit upward), opacity, z, bg, pad, font ('a' Archivo | 'm' mono), cls
function tx(text, x, y, o = {}) {
  const el = document.createElement('div');
  const size = o.size || 80, mono = o.font === 'm';
  const tr = o.align === 'c' ? 'translateX(-50%)' : o.align === 'r' ? 'translateX(-100%)' : '';
  el.style.cssText = `position:absolute;left:${x}px;top:${y}px;transform:${tr} rotate(${o.rot || 0}deg) scale(${o.sx ?? 1},${o.sy ?? 1});transform-origin:${o.origin || '0 0'};` +
    `font-family:${mono ? 'JB' : 'Arch'};font-size:${size}px;line-height:${o.lh ?? 0.92};letter-spacing:${o.track ?? (mono ? 0 : -0.035)}em;` +
    `color:${o.color || INK};white-space:pre;opacity:${o.opacity ?? 1};z-index:${o.z || 1};` +
    (mono ? `font-weight:${o.wght || 400};` : `font-variation-settings:'wght' ${o.wght || 800},'wdth' ${o.wdth || 100};`) +
    (o.bg ? `background:${o.bg};padding:${o.pad || '0.08em 0.18em'};` : '') + (o.css || '');
  if (o.rise != null || o.out != null) {
    const r = o.rise == null ? 1 : snap(o.rise), u = o.out == null ? 0 : snap(o.out);
    const off = (1 - r) * 105 - u * 105;
    el.style.overflow = 'hidden'; el.style.paddingBottom = '0.12em'; el.style.marginBottom = '-0.12em';
    el.innerHTML = `<span style="display:block;transform:translateY(${off.toFixed(2)}%)">${text}</span>`;
  } else el.innerHTML = text;
  $txt.appendChild(el);
  return el;
}
// split a line into words that rise one after another (stagger in seconds) starting at t0
function riseWords(line, x, y, t, t0, o = {}) {
  const words = line.split(' '), stag = o.stag ?? S16 * 1.5, dur = o.dur ?? S8;
  const holder = document.createElement('div');
  holder.style.cssText = `position:absolute;left:${x}px;top:${y}px;display:flex;flex-wrap:wrap;gap:0 ${o.gap ?? 0.22}em;width:${o.width || 1000}px;` +
    `font-family:Arch;font-size:${o.size || 80}px;line-height:${o.lh ?? 0.95};letter-spacing:${o.track ?? -0.035}em;color:${o.color || INK};` +
    `font-variation-settings:'wght' ${o.wght || 800},'wdth' ${o.wdth || 100};${o.align === 'c' ? 'justify-content:center;transform:translateX(-50%);' : ''}z-index:${o.z || 1};`;
  words.forEach((w, i) => {
    const r = snap(seg(t, t0 + i * stag, t0 + i * stag + dur)), out = o.outAt ? snap(seg(t, o.outAt + i * stag * .5, o.outAt + i * stag * .5 + S8)) : 0;
    const hl = o.hl && o.hl.includes(i);
    holder.insertAdjacentHTML('beforeend', `<span style="display:inline-block;overflow:hidden;padding-bottom:.1em;margin-bottom:-.1em"><span style="display:inline-block;transform:translateY(${((1 - r) * 110 - out * 110).toFixed(1)}%);${hl ? `color:${o.hlColor || ACC};` : ''}">${w}</span></span>`);
  });
  $txt.appendChild(holder);
  return holder;
}
function dBox(x, y, w, h, css) { const el = document.createElement('div'); el.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;${css}`; $txt.appendChild(el); return el; }

// ---------- 2D helpers ----------
function fillBg(c) { G.save(); G.setTransform(1, 0, 0, 1, 0, 0); G.globalAlpha = 1; G.globalCompositeOperation = 'source-over'; G.fillStyle = c; G.fillRect(0, 0, W, H); G.restore(); }
function gRect(x, y, w, h, c) { G.fillStyle = c; G.fillRect(x, y, w, h); }
function gLine(x1, y1, x2, y2, c, w = 2, dash) { G.strokeStyle = c; G.lineWidth = w; G.setLineDash(dash || []); G.beginPath(); G.moveTo(x1, y1); G.lineTo(x2, y2); G.stroke(); G.setLineDash([]); }
function gCirc(x, y, r, c, fill = true, w = 2) { G.beginPath(); G.arc(x, y, Math.max(0, r), 0, TAU); if (fill) { G.fillStyle = c; G.fill(); } else { G.strokeStyle = c; G.lineWidth = w; G.stroke(); } }
function gArc(x, y, r, a0, a1, c, w = 2) { G.strokeStyle = c; G.lineWidth = w; G.beginPath(); G.arc(x, y, r, a0, a1); G.stroke(); }
function gtext(s, x, y, size, c, o = {}) {
  G.font = `${o.wght || 400} ${size}px ${o.font === 'a' ? 'Arch' : 'JB'}`; G.fillStyle = c; G.textAlign = o.align || 'left'; G.textBaseline = o.base || 'alphabetic'; G.fillText(s, x, y);
}
// Swiss modular grid lines growing from p 0..1 (columns first, then rows)
function swissGrid(cols, rows, m, p, c = 'rgba(18,16,19,.14)', w = 1.5) {
  const cw = (W - 2 * m) / cols, rh = (H - 2 * m) / rows;
  for (let i = 0; i <= cols; i++) { const k = snap(seg(p, i * .03, i * .03 + .35)); gLine(m + i * cw, m, m + i * cw, m + k * (H - 2 * m), c, w); }
  for (let j = 0; j <= rows; j++) { const k = snap(seg(p, .3 + j * .02, .65 + j * .02)); gLine(m, m + j * rh, m + k * (W - 2 * m), m + j * rh, c, w); }
}
// A generic "everyone's the same" feed post, drawn flat (grey photo block, text bars, price pill)
function post(x, y, w, h, o = {}) {
  const c = o.tone || '#BDBAB4', d = o.dark || '#8E8A84';
  gRect(x, y, w, h, o.card || '#E4E1DB');
  gRect(x + w * .06, y + w * .06, w * .88, h * .58, c);
  // the "product photo": a stock circle on a pedestal, identical everywhere
  gCirc(x + w * .5, y + w * .06 + h * .29, w * .16, d);
  gRect(x + w * .3, y + w * .06 + h * .29 + w * .14, w * .4, w * .05, d);
  gRect(x + w * .06, y + h * .72, w * .62, h * .045, d);
  gRect(x + w * .06, y + h * .8, w * .44, h * .035, '#B1ADA6');
  if (o.badge !== false) { G.fillStyle = o.badgeC || '#8E8A84'; G.beginPath(); G.roundRect(x + w * .62, y + h * .86, w * .32, h * .08, h * .04); G.fill(); }
}
// Seeded ASCII rendering of a luminance function lum(u,v) in a box
function ascii(x, y, w, h, cell, lum, c, seed = 1, o = {}) {
  const ramp = o.ramp || ' .:-=+*#%@', R = mulberry32(seed);
  G.font = `700 ${cell}px JB`; G.fillStyle = c; G.textAlign = 'left'; G.textBaseline = 'top';
  for (let j = 0; j < h / cell; j++) for (let i = 0; i < w / (cell * .6); i++) {
    const u = i * cell * .6 / w, v = j * cell / h; let L = clamp(lum(u, v) + (R() - .5) * (o.noise ?? .08));
    const ch = ramp[Math.floor(L * (ramp.length - 1))]; if (ch !== ' ') G.fillText(ch, x + i * cell * .6, y + j * cell);
  }
}
// Horizontal slice displacement + RGB split of what's already on the bg canvas (VHS / glitch)
function glitch(amount, seed, o = {}) {
  if (amount <= 0) return;
  const R = mulberry32(seed), snapC = document.createElement('canvas'); snapC.width = W; snapC.height = H;
  const sx = snapC.getContext('2d'); sx.drawImage($bg, 0, 0);
  const n = Math.floor(4 + amount * 14);
  for (let i = 0; i < n; i++) {
    const y = Math.floor(R() * H), h = Math.floor(8 + R() * 120 * amount), dx = (R() - .5) * 180 * amount;
    G.drawImage(snapC, 0, y, W, h, dx, y, W, h);
  }
  if (o.rgb !== false) {
    G.save(); G.globalCompositeOperation = 'screen'; G.globalAlpha = .55 * amount;
    G.filter = 'url(#onlyR)'; G.drawImage(snapC, -14 * amount, 0);
    G.filter = 'url(#onlyC)'; G.drawImage(snapC, 14 * amount, 0);
    G.restore(); G.filter = 'none';
  }
}
function scanlines(a = .12, c = '#000') { G.save(); G.globalAlpha = a; G.fillStyle = c; for (let y = 0; y < H; y += 4) G.fillRect(0, y, W, 2); G.restore(); }

// ---------- fx layer ----------
const GRAIN = [];
function makeGrainTiles() {
  for (let k = 0; k < 6; k++) {
    const c = document.createElement('canvas'); c.width = W / 2; c.height = H / 2; const x = c.getContext('2d'), id = x.createImageData(c.width, c.height), R = mulberry32(900 + k);
    for (let i = 0; i < id.data.length; i += 4) { const v = 128 + (R() - .5) * 200; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
    x.putImageData(id, 0, 0); GRAIN.push(c);
  }
}
function fxGrain(t, a = .16) { const f = Math.floor(t * FPS); FXC.globalAlpha = a; FXC.imageSmoothingEnabled = false; FXC.drawImage(GRAIN[Math.floor(hash(f) * 6) % 6], 0, 0, W, H); FXC.globalAlpha = 1; }
function fxFlash(k, c = '#fff') { if (k <= .01) return; $fx.style.mixBlendMode = 'normal'; FXC.globalAlpha = clamp(k); FXC.fillStyle = c; FXC.fillRect(0, 0, W, H); FXC.globalAlpha = 1; }

// ---------- Hairline bridge ----------
const HW = () => $hair.contentWindow;
async function hairSync(sc, t) {
  const h = sc.hair;
  if (!h || t < (h.t0 ?? sc.t0) || t > (h.t1 ?? sc.t1)) { $hair.style.display = 'none'; return; }
  $hair.style.display = 'block'; $hair.style.opacity = h.opacity ? h.opacity(t) : 1;
  const w = HW(), t0 = h.t0 ?? sc.t0;
  w.__mount(h.fig, { x: h.x, y: h.y, w: h.w, intensity: h.intensity, vars: h.vars });
  const steps = Math.round((t - t0) * 60);
  w.__step(16.667);
  for (let i = 0; i <= steps; i++) {
    const tt = t0 + i / 60, p = h.pointer(tt);
    if (p) w.__pointer(p[0], p[1]); else if (i === 0) w.__pointer(-50, -50, 'pointerleave');
    w.__step(1000 / 60);
  }
}

// ---------- seek ----------
let CUR_SCENE = null;
window.seek = async (t) => {
  T = t;
  const sc = sceneAt(t), lt = t - sc.t0, dur = sc.t1 - sc.t0;
  CUR_SCENE = sc;
  G.setTransform(1, 0, 0, 1, 0, 0); G.globalAlpha = 1; G.globalCompositeOperation = 'source-over'; G.filter = 'none';
  FXC.setTransform(1, 0, 0, 1, 0, 0); FXC.clearRect(0, 0, W, H); $fx.style.mixBlendMode = 'normal';
  $txt.innerHTML = '';
  $txt.style.transform = 'none'; $txt.style.filter = 'none';
  const ctx = { t, lt, dur, p: lt / dur };
  sc.draw && sc.draw(ctx);
  PAINT = sc.paint ? (tt) => sc.paint({ ...ctx, t: tt }) : null;
  await hairSync(sc, t);
  await redraw();
  sc.post && sc.post(ctx);
  // grain goes on its own pass over everything
  FXC.save(); FXC.globalCompositeOperation = 'source-over'; FXC.restore();
  document.getElementById('grain').getContext('2d').clearRect(0, 0, W, H);
  const gc = document.getElementById('grain').getContext('2d'), f = Math.floor(t * FPS);
  gc.imageSmoothingEnabled = false; gc.drawImage(GRAIN[Math.floor(hash(f) * 6) % 6], 0, 0, W, H);
};

window.addEventListener('load', async () => {
  makeGrainTiles();
  await document.fonts.load('800 100px Arch'); await document.fonts.load('400 40px JB'); await document.fonts.load('700 40px JB');
  await new Promise((r) => { const ck = () => (HW() && HW().__hairReady ? r() : setTimeout(ck, 30)); ck(); });
  await new Promise((r) => { const ck = () => (window.__p5ready ? r() : setTimeout(ck, 30)); ck(); });
  window.CUES = typeof CUE_LIST !== 'undefined' ? CUE_LIST : [];
  window.__ready = true;
  if (!location.search.includes('render')) devUI();
});

function devUI() {
  const bar = document.createElement('div');
  bar.style.cssText = 'position:fixed;left:0;bottom:0;right:0;padding:8px;background:#000c;color:#fff;font:13px monospace;z-index:99;display:flex;gap:10px';
  bar.innerHTML = `<input id="scrub" type="range" min="0" max="${DUR}" step="${1 / FPS}" style="flex:1"><span id="tt"></span>`;
  document.body.appendChild(bar);
  const s = bar.querySelector('#scrub'), lab = bar.querySelector('#tt');
  let busy = false, want = +(new URLSearchParams(location.search).get('t') || 0);
  const go = async () => { if (busy) return; busy = true; while (want != null) { const t = want; want = null; const t0 = performance.now(); await window.seek(t); lab.textContent = `${t.toFixed(2)}s ${CUR_SCENE.name} ${Math.round(performance.now() - t0)}ms`; } busy = false; };
  s.oninput = () => { want = +s.value; go(); }; s.value = want; go();
}
