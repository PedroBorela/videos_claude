// Paper-collage components (BUILD_PROMPT §4). Everything is built once at load; motion is added to the paused
// master timeline by the scenes. Randomness: mulberry32 only, seeded per component.
import { PAL, CONFIG } from './config.js';

const { WIDTH: W, HEIGHT: H } = CONFIG;
export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function el(tag, parent, style = {}, cls = '') {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  Object.assign(e.style, style);
  if (parent) parent.appendChild(e);
  return e;
}
const SVGNS = 'http://www.w3.org/2000/svg';
export function svg(tag, parent, attrs = {}) {
  const e = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (parent) parent.appendChild(e);
  return e;
}
// absolute box, centred on (x, y) unless anchor given
export function place(e, x, y, rot = 0) { Object.assign(e.style, { position: 'absolute', left: `${x}px`, top: `${y}px`, transform: `translate(-50%,-50%) rotate(${rot}deg)` }); return e; }

// ---------- audio cue log (read by render.mjs → audio/make_audio.py) ----------
export const CUES = (window.CUES = []);
export const cue = (type, t, extra = {}) => CUES.push({ type, t: +t.toFixed(4), ...extra });

// ---------- textures (rasterised once) ----------
const svgImage = async (s) => { const i = new Image(); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s); await i.decode(); return i; };
const toURL = (img, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h); return c.toDataURL('image/png'); };
function crumple(w, h, base, freq, oct, seed, amt, elev = 52, light = '#fff') {
  return `<svg xmlns="${SVGNS}" width="${w}" height="${h}"><filter id="f" x="0" y="0" width="100%" height="100%">
<feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="${oct}" seed="${seed}" result="n"/>
<feDiffuseLighting in="n" lighting-color="${light}" surfaceScale="3.4" diffuseConstant="1.1"><feDistantLight azimuth="225" elevation="${elev}"/></feDiffuseLighting></filter>
<rect width="100%" height="100%" fill="${base}"/><rect width="100%" height="100%" filter="url(#f)" style="mix-blend-mode:multiply" opacity="${amt}"/></svg>`;
}
export const TEX = {};
export async function makeTextures() {
  TEX.paper = toURL(await svgImage(crumple(W, H, PAL.paper, 0.012, 4, 7, 0.5)), W, H);
  TEX.paperSmall = toURL(await svgImage(crumple(700, 400, PAL.white, 0.03, 3, 3, 0.35)), 700, 400);
  TEX.rock = toURL(await svgImage(crumple(900, 700, '#3a3840', 0.045, 4, 11, 0.9, 40)), 900, 700);
  TEX.redPaper = toURL(await svgImage(crumple(800, 600, PAL.red, 0.028, 4, 5, 0.42)), 800, 600);
  TEX.concrete = toURL(await svgImage(crumple(800, 500, '#A9A49E', 0.09, 3, 9, 0.6)), 800, 500);
  // grain frames
  TEX.grain = [];
  for (let k = 0; k < 6; k++) {
    const c = document.createElement('canvas'); c.width = 540; c.height = 960;
    const g = c.getContext('2d'), im = g.createImageData(540, 960), r = mulberry32(900 + k);
    for (let p = 0; p < im.data.length; p += 4) { const v = 128 + (r() + r() - 1) * 150; im.data[p] = im.data[p + 1] = im.data[p + 2] = v; im.data[p + 3] = 255; }
    g.putImageData(im, 0, 0); TEX.grain.push(c.toDataURL('image/png'));
  }
  // window-blind light: 7 soft diagonal stripes at −32°
  {
    const c = document.createElement('canvas'); c.width = 1700; c.height = 2600; const g = c.getContext('2d');
    g.translate(850, 1300); g.rotate((-32 * Math.PI) / 180); g.filter = 'blur(60px)'; g.fillStyle = PAL.paperShade;
    for (let k = 0; k < 7; k++) g.fillRect(-1400, -1250 + k * 360, 2800, 110);
    TEX.blinds = c.toDataURL('image/png');
  }
  // distress mask: opaque with 8–15% holes and speckle
  {
    const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d'), r = mulberry32(77);
    g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); g.globalCompositeOperation = 'destination-out';
    for (let k = 0; k < 900; k++) { const s = r() < 0.9 ? 0.6 + r() * 2.2 : 3 + r() * 9; g.globalAlpha = 0.5 + r() * 0.5; g.beginPath(); g.ellipse(r() * 512, r() * 512, s, s * (0.4 + r()), r() * 3, 0, 7); g.fill(); }
    for (let k = 0; k < 40; k++) { g.globalAlpha = 0.85; g.fillRect(r() * 512, r() * 512, 10 + r() * 50, 1 + r() * 2.5); }
    TEX.distress = c.toDataURL('image/png');
  }
  // red grunge splats (clipped into letters)
  {
    const c = document.createElement('canvas'); c.width = 600; c.height = 600; const g = c.getContext('2d'), r = mulberry32(31);
    for (let k = 0; k < 14; k++) {
      const x = r() * 600, y = r() * 600, s = 30 + r() * 90; g.fillStyle = r() < 0.6 ? PAL.red : PAL.redDeep;
      g.beginPath(); for (let a = 0; a <= 24; a++) { const q = (a / 24) * Math.PI * 2, rr = s * (0.7 + r() * 0.5); g.lineTo(x + Math.cos(q) * rr, y + Math.sin(q) * rr); } g.fill();
      for (let d = 0; d < 6; d++) { g.beginPath(); g.arc(x + (r() - 0.5) * s * 3, y + (r() - 0.5) * s * 3, 2 + r() * 9, 0, 7); g.fill(); }
    }
    TEX.splat = c.toDataURL('image/png');
  }
}

// ---------- fonts / measuring ----------
export const F = {
  label: (px) => `700 ${px}px Oswald`, body: (px) => `400 ${px}px Oswald`, stamp: (px) => `400 ${px}px Anton`,
  round: (px) => `400 ${px}px "Russo One"`, brand: (px) => `600 ${px}px Poppins`, ui: (px, w = 600) => `${w} ${px}px Poppins`,
  mono: (px, w = 500) => `${w} ${px}px "JetBrains Mono"`,
};
const mctx = document.createElement('canvas').getContext('2d');
export const measure = (text, font) => { mctx.font = font; return mctx.measureText(text).width; };

// ---------- torn paper ----------
export function tornPath(w, h, seed, { amp = [6, 14], sides = 'tblr', n = [18, 40] } = {}) {
  const r = mulberry32(seed), pts = [];
  const edge = (x0, y0, x1, y1, ix, iy, torn) => {
    const N = torn ? n[0] + Math.floor(r() * (n[1] - n[0])) : 1;
    for (let i = 0; i < N; i++) {
      const u = i / N, d = torn && i > 0 ? (amp[0] + r() * (amp[1] - amp[0])) * r() : 0;
      pts.push([x0 + (x1 - x0) * u + ix * d, y0 + (y1 - y0) * u + iy * d]);
    }
  };
  edge(0, 0, w, 0, 0, 1, sides.includes('t'));
  edge(w, 0, w, h, -1, 0, sides.includes('r'));
  edge(w, h, 0, h, 0, -1, sides.includes('b'));
  edge(0, h, 0, 0, 1, 0, sides.includes('l'));
  return 'M' + pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L') + 'Z';
}
// a torn sheet: wrapper (drop shadow, transforms) > clipped paper (colour + texture) + fibrous edge
export function torn(parent, w, h, { color = PAL.white, tex = TEX.paperSmall, seed = 1, sides = 'tblr', amp, shadow = true, fiber = true } = {}) {
  const wrap = el('div', parent, { position: 'absolute', width: `${w}px`, height: `${h}px`, filter: shadow ? 'drop-shadow(0 10px 18px rgba(0,0,0,.28))' : 'none' });
  const d = tornPath(w, h, seed, { sides, amp });
  el('div', wrap, { position: 'absolute', inset: '0', clipPath: `path('${d}')`, backgroundColor: color, backgroundImage: tex ? `url(${tex})` : 'none', backgroundSize: 'cover', backgroundBlendMode: 'multiply' });
  if (fiber) { const s = svg('svg', wrap, { width: w, height: h, style: 'position:absolute;inset:0;overflow:visible' }); svg('path', s, { d, fill: 'none', stroke: 'rgba(255,255,255,.55)', 'stroke-width': 3 }); }
  return wrap;
}

// ---------- tape label ----------
// returns { el, txt, w, h }; el is positioned by its centre via place()
export function label(parent, text, { fg = PAL.white, bg = PAL.label, font = F.label, size = 120, skew = 0, seed = 3, tex, padX = 0.32, x = 540, y = 960, rot = 0 } = {}) {
  const tw = measure(text, font(size)), w = Math.round(tw + size * padX * 2), h = Math.round(size * 1.28);
  const box = el('div', parent, { width: `${w}px`, height: `${h}px` });
  place(box, x, y, rot);
  const inner = el('div', box, { position: 'absolute', inset: '0', transform: `skewX(${skew}deg)` });
  torn(inner, w, h, { color: bg, tex: tex ?? (bg === PAL.label || bg === PAL.ink ? TEX.rock : bg === PAL.red ? TEX.redPaper : TEX.paperSmall), seed, sides: 'lr', amp: [4, 16], n: [10, 18] });
  const txt = el('div', inner, { position: 'absolute', inset: '0', display: 'flex', alignItems: 'center', justifyContent: 'center', font: font(size), color: fg, whiteSpace: 'pre', lineHeight: '1', paddingTop: font === F.label ? `${size * 0.04}px` : '0' });
  txt.textContent = text;
  return { el: box, inner, txt, w, h };
}
// slide in from a side (110% of its width), text revealed 60 ms behind
export function labelIn(tl, lab, at, from = 'left') {
  gsap.set(lab.el, { autoAlpha: 0 });
  const dx = from === 'left' ? -1.1 * lab.w : from === 'right' ? 1.1 * lab.w : 0, dy = from === 'bottom' ? 1.1 * lab.h + 200 : 0;
  tl.fromTo(lab.inner, { x: dx, y: dy, autoAlpha: 1 }, { x: 0, y: 0, duration: 0.22, ease: 'expo.out', immediateRender: false }, at);
  tl.fromTo(lab.txt, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.26, ease: 'expo.out', immediateRender: false }, at + 0.06);
  tl.set(lab.el, { autoAlpha: 1 }, at);
  cue('rip', at);
}

// ---------- grunge / extrude text ----------
export function grunge(parent, text, { size = 300, font = F.stamp, splat = false, color = PAL.ink, x = 540, y = 960, rot = 0, ls = -0.01 } = {}) {
  const box = el('div', parent, { font: font(size), letterSpacing: `${ls}em`, whiteSpace: 'pre', lineHeight: '0.9', WebkitMaskImage: `url(${TEX.distress})`, WebkitMaskSize: '520px', maskImage: `url(${TEX.distress})`, maskSize: '520px' });
  place(box, x, y, rot);
  const chars = [...text].map((ch, i) => {
    const s = el('span', box, { display: 'inline-block', color: splat ? 'transparent' : color });
    if (splat) Object.assign(s.style, { backgroundImage: `url(${TEX.splat}), linear-gradient(${color}, ${color})`, backgroundPosition: `${-i * 140}px ${(i * 97) % 300}px, 0 0`, backgroundSize: '600px, cover', WebkitBackgroundClip: 'text', backgroundClip: 'text' });
    s.textContent = ch === ' ' ? ' ' : ch;
    return s;
  });
  return { el: box, chars };
}
// typed in: each letter scale 1.25 → 1, back.out(2), stagger 0.035
export function typeIn(tl, g, at, stagger = 0.035) {
  gsap.set(g.el, { autoAlpha: 0 }); gsap.set(g.chars, { autoAlpha: 0 });
  tl.set(g.el, { autoAlpha: 1 }, at);
  tl.fromTo(g.chars, { scale: 1.25, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.18, ease: 'back.out(2)', stagger, immediateRender: false }, at);
  g.chars.forEach((c, i) => { if (c.textContent.trim()) cue('stamp', at + i * stagger); });
}
export const extrude = (col = PAL.ink, n = 10) => Array.from({ length: n }, (_, i) => `${i + 1}px ${i + 1}px 0 ${col}`).join(',');
export function textEl(parent, text, { font, size, color = PAL.ink, x = 540, y = 960, rot = 0, shadow = '', ls = 0, align = 'center' } = {}) {
  const e = el('div', parent, { font: font(size), color, whiteSpace: 'pre', lineHeight: '1', textShadow: shadow, letterSpacing: `${ls}em`, textAlign: align });
  e.textContent = text; place(e, x, y, rot); return e;
}

// ---------- marker ellipse (1.15 loops, overshoot, tapered-ish tail) ----------
export function marker(parent, cx, cy, rx, ry, { seed = 1, rot = -6, width = 9, color = PAL.marker } = {}) {
  const r = mulberry32(seed), s = svg('svg', parent, { width: W, height: H, style: 'position:absolute;left:0;top:0;overflow:visible;pointer-events:none' });
  const pts = [], a0 = -2.2 + r() * 0.6, N = 90, ph = r() * 6;
  for (let k = 0; k <= N; k++) {
    const u = k / N, a = a0 + u * Math.PI * 2 * 1.15, grow = 1 + 0.07 * u + 0.04 * Math.sin(a * 3 + ph);
    const x = rx * grow * Math.cos(a), y = ry * grow * Math.sin(a);
    const rr = (rot * Math.PI) / 180;
    pts.push([cx + x * Math.cos(rr) - y * Math.sin(rr), cy + x * Math.sin(rr) + y * Math.cos(rr)]);
  }
  const p = svg('path', s, { d: 'M' + pts.map((q) => q.map((v) => v.toFixed(1)).join(',')).join('L'), fill: 'none', stroke: color, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  const L = p.getTotalLength();
  p.style.strokeDasharray = `${L}`; p.style.strokeDashoffset = `${L}`;
  return { el: s, path: p, L };
}
export function drawMarker(tl, m, at, dur = 0.35) {
  tl.fromTo(m.path, { strokeDashoffset: m.L }, { strokeDashoffset: 0, duration: dur, ease: 'power2.inOut', immediateRender: false }, at);
  cue('marker', at, { dur });
}

// ---------- stars ----------
export function star(parent, x, y, r, { points = 8, color = PAL.ink, inner = 0.45, rot = 0, text = '', textColor = PAL.white, font = F.round, textSize = 40 } = {}) {
  const box = el('div', parent, { width: `${2 * r}px`, height: `${2 * r}px`, filter: 'drop-shadow(0 8px 12px rgba(0,0,0,.25))' });
  place(box, x, y, rot);
  const s = svg('svg', box, { width: 2 * r, height: 2 * r, viewBox: `${-r} ${-r} ${2 * r} ${2 * r}` });
  let d = '';
  for (let k = 0; k < points * 2; k++) { const a = (k / (points * 2)) * Math.PI * 2 - Math.PI / 2, rr = k % 2 ? r * inner : r * 0.98; d += `${k ? 'L' : 'M'}${(Math.cos(a) * rr).toFixed(1)},${(Math.sin(a) * rr).toFixed(1)}`; }
  svg('path', s, { d: d + 'Z', fill: color });
  if (text) { const t = el('div', box, { position: 'absolute', inset: '0', display: 'flex', alignItems: 'center', justifyContent: 'center', font: font(textSize), color: textColor, textAlign: 'center', lineHeight: '0.95', whiteSpace: 'pre' }); t.textContent = text; }
  return box;
}
export function starIn(tl, s, at) {
  gsap.set(s, { autoAlpha: 0 });
  tl.fromTo(s, { scale: 0, rotation: '-=20', autoAlpha: 1 }, { scale: 1, rotation: '+=20', duration: 0.3, ease: 'back.out(1.7)', immediateRender: false }, at);
  tl.set(s, { autoAlpha: 1 }, at);
  cue('pop', at);
}

// ---------- hand-ruled grid patch ----------
export function grid(parent, x, y, cols, rows, { cell = 140, seed = 2 } = {}) {
  const r = mulberry32(seed), w = cols * cell, h = rows * cell;
  const s = svg('svg', parent, { width: w + 40, height: h + 40, style: `position:absolute;left:${x - w / 2 - 20}px;top:${y - h / 2 - 20}px;overflow:visible` });
  const fade = (k, n) => Math.min(1, Math.min(k, n - k) / 1.2 + 0.15);
  for (let k = 0; k <= cols; k++) { const a = (r() - 0.5) * 2.4 * (Math.PI / 180) * h; svg('line', s, { x1: 20 + k * cell, y1: 20, x2: 20 + k * cell + a, y2: 20 + h, stroke: '#2A2626', 'stroke-opacity': (0.45 * fade(k, cols)).toFixed(2), 'stroke-width': 1.5 }); }
  for (let k = 0; k <= rows; k++) { const a = (r() - 0.5) * 2.4 * (Math.PI / 180) * w; svg('line', s, { x1: 20, y1: 20 + k * cell, x2: 20 + w, y2: 20 + k * cell + a, stroke: '#2A2626', 'stroke-opacity': (0.45 * fade(k, rows)).toFixed(2), 'stroke-width': 1.5 }); }
  return s;
}

// ---------- the generated screens: same prompt, without and with the motion/design skills ----------
function phone(parent, x, y, scale, rot, bg) {
  const box = el('div', parent, { width: '470px', height: '830px', borderRadius: '42px', background: PAL.ink, padding: '14px', boxSizing: 'border-box', filter: 'drop-shadow(0 18px 26px rgba(0,0,0,.35))' });
  place(box, x, y, rot); box.style.transform += ` scale(${scale})`;
  const scr = el('div', box, { position: 'relative', width: '100%', height: '100%', borderRadius: '30px', overflow: 'hidden', background: bg });
  return { box, scr };
}
const at = (parent, x, y, style = {}, text = '') => { const e = el('div', parent, { position: 'absolute', left: `${x}px`, top: `${y}px`, ...style }); if (text) e.textContent = text; return e; };

// what an agent ships with no design guidance: default font, centred stack, stock blue button, grey boxes
export function screenPlain(parent, x, y, { scale = 1, rot = 0 } = {}) {
  const { box, scr } = phone(parent, x, y, scale, rot, '#FFFFFF');
  const A = (px, w = 400, c = '#111') => ({ font: `${w} ${px}px Arial, sans-serif`, color: c });
  at(scr, 24, 26, A(18, 700), 'Logo');
  at(scr, 190, 29, A(14, 400, '#555'), 'Home    Sobre    Contato');
  at(scr, 0, 66, { width: '100%', height: '1px', background: '#DDD' });
  at(scr, 0, 140, { width: '100%', textAlign: 'center', lineHeight: '1.2', whiteSpace: 'pre', ...A(32, 700) }, 'Bem-vindo ao meu\nportfólio');
  at(scr, 0, 238, { width: '100%', textAlign: 'center', lineHeight: '1.4', whiteSpace: 'pre', ...A(15, 400, '#666') }, 'Sou desenvolvedor e crio\nsites incríveis.');
  at(scr, 158, 312, { padding: '10px 22px', borderRadius: '6px', background: '#2563EB', ...A(16, 400, '#fff') }, 'Saiba mais');
  at(scr, 0, 420, { width: '100%', textAlign: 'center', ...A(22, 700) }, 'Meus Projetos');
  [0, 1, 2].forEach((k) => {
    const c = at(scr, 22 + k * 136, 470, { width: '124px', height: '150px', background: '#F3F4F6', borderRadius: '4px' });
    at(c, 10, 10, { width: '104px', height: '90px', background: '#D1D5DB' });
    at(c, 10, 112, A(14, 400, '#333'), `Projeto ${k + 1}`);
  });
  at(scr, 0, 740, { width: '100%', height: '62px', background: '#F3F4F6' });
  at(scr, 0, 762, { width: '100%', textAlign: 'center', ...A(12, 400, '#888') }, '© 2026 Meu Portfólio');
  return { el: box };
}

// what the same agent ships with the GSAP + motion skills loaded
export function screenPro(parent, x, y, { scale = 1, rot = 0 } = {}) {
  const { box, scr } = phone(parent, x, y, scale, rot, '#141317');
  Object.assign(scr.style, { backgroundImage: 'radial-gradient(120% 70% at 85% 18%, #4a1219 0%, rgba(20,19,23,0) 60%), repeating-linear-gradient(0deg, rgba(255,255,255,.035) 0 1px, transparent 1px 44px), repeating-linear-gradient(90deg, rgba(255,255,255,.035) 0 1px, transparent 1px 44px)' });
  // nav
  const mk = svg('svg', scr, { width: 22, height: 22, viewBox: '0 0 10 10', style: 'position:absolute;left:24px;top:28px' });
  svg('path', mk, { d: 'M0 0H10V10H0ZM6 0H10V4H6Z', fill: PAL.red, 'fill-rule': 'evenodd' });
  at(scr, 54, 25, { font: F.ui(20), color: '#fff' }, 'studio');
  at(scr, 322, 22, { font: F.ui(14), color: '#fff', border: '1.5px solid rgba(255,255,255,.4)', borderRadius: '30px', padding: '5px 14px' }, 'contato');
  // status
  at(scr, 26, 92, { width: '9px', height: '9px', borderRadius: '50%', background: PAL.red });
  const pulse = at(scr, 26, 92, { width: '9px', height: '9px', borderRadius: '50%', border: `2px solid ${PAL.red}`, boxSizing: 'border-box' });
  at(scr, 44, 86, { font: F.mono(14), color: '#B9B3B8' }, 'disponível · 2026');
  // orb + ring + satellite
  const orb = at(scr, 250, 118, { width: '200px', height: '200px', borderRadius: '50%', background: 'radial-gradient(circle at 32% 28%, #ffd2d6 0%, #ff6b78 16%, #E3273B 44%, #6d1219 86%)', boxShadow: '0 0 70px rgba(227,39,59,.45)' });
  const ring = at(scr, 205, 178, { width: '290px', height: '86px', borderRadius: '50%', border: '2px dashed rgba(255,255,255,.55)', boxSizing: 'border-box', transform: 'rotate(-16deg)' });
  at(ring, -6, 34, { width: '12px', height: '12px', borderRadius: '50%', background: '#fff', boxShadow: '0 0 12px #fff' });
  // headline, one masked line per row, one span per char
  const chars = [];
  ['Interfaces', 'que se', 'movem.'].forEach((ln, i) => {
    const m = at(scr, 24, 128 + i * 58, { overflow: 'hidden', height: '64px', font: F.ui(54), lineHeight: '60px', color: i === 2 ? PAL.red : '#fff', whiteSpace: 'pre' });
    [...ln].forEach((ch) => { const s = el('span', m, { display: 'inline-block' }); s.textContent = ch === ' ' ? ' ' : ch; chars.push(s); });
  });
  const sheen = at(scr, -200, 110, { width: '120px', height: '200px', background: 'linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,.35), rgba(255,255,255,0))', transform: 'skewX(-20deg)', mixBlendMode: 'overlay' });
  const sub = at(scr, 26, 318, { width: '300px', font: F.ui(16, 400), lineHeight: '1.45', color: '#B9B3B8' }, 'Design e código que dão vida à sua marca, do banco de dados ao último pixel.');
  // buttons + ripple
  const btn = at(scr, 24, 398, { padding: '13px 22px', borderRadius: '40px', background: PAL.red, color: '#fff', font: F.ui(17), overflow: 'hidden' }, 'ver projetos →');
  const ripple = el('div', btn, { position: 'absolute', left: '50%', top: '50%', width: '40px', height: '40px', margin: '-20px', borderRadius: '50%', background: 'rgba(255,255,255,.55)' });
  const btn2 = at(scr, 214, 398, { padding: '11px 20px', borderRadius: '40px', border: '2px solid rgba(255,255,255,.45)', color: '#fff', font: F.ui(17) }, 'portfólio');
  // odometer counter: 120+
  const cols = [], rowH = 62;
  const cnt = at(scr, 24, 474, { height: `${rowH}px`, overflow: 'hidden', display: 'flex', font: F.ui(56), color: '#fff', lineHeight: `${rowH}px` });
  [1, 2, 0].forEach((d) => { const c = el('div', cnt, { display: 'flex', flexDirection: 'column' }); for (let k = 0; k < 20; k++) { const s = el('div', c, { height: `${rowH}px` }); s.textContent = k % 10; } cols.push({ c, d }); });
  el('div', cnt, { color: PAL.red }).textContent = '+';
  const cntLbl = at(scr, 186, 494, { font: F.mono(14), color: '#B9B3B8', lineHeight: '1.3', whiteSpace: 'pre' }, 'projetos\nentregues');
  // project cards
  const cards = [[PAL.ink, PAL.red], [PAL.red, '#ff9a5c'], [PAL.marker, '#1c3a5e']].map(([a, b], k) => {
    const c = at(scr, 22 + k * 138, 566, { width: '126px', height: '160px', borderRadius: '18px', background: 'rgba(255,255,255,.06)', border: '1px solid rgba(255,255,255,.14)', boxSizing: 'border-box' });
    at(c, 10, 10, { width: '104px', height: '84px', borderRadius: '12px', background: `linear-gradient(135deg, ${a}, ${b})` });
    at(c, 12, 106, { font: F.ui(14), color: '#fff' }, ['Trilha', 'Natureza', 'Origenow'][k]);
    at(c, 12, 128, { font: F.mono(11), color: '#8E8A93' }, ['landing · 3D', 'site · motion', 'sistema · dados'][k]);
    return c;
  });
  // marquee band
  const band = at(scr, 0, 752, { width: '100%', height: '50px', background: PAL.red, overflow: 'hidden' });
  const marquee = at(band, 0, 10, { whiteSpace: 'nowrap', font: F.ui(22), color: '#fff' }, 'MOTION ✦ 3D ✦ WEB ✦ MOTION ✦ 3D ✦ WEB ✦ MOTION ✦ 3D ✦ WEB ✦ MOTION ✦ 3D ✦ WEB ✦');
  // cursor
  const cur = svg('svg', scr, { width: 30, height: 38, viewBox: '0 0 20 26', style: 'position:absolute;left:0;top:0;overflow:visible' });
  svg('path', cur, { d: 'M1 1L1 20L6 15L10 24L13 22.5L9 14L16 14Z', fill: '#fff', stroke: PAL.ink, 'stroke-width': 1.5, 'stroke-linejoin': 'round' });
  return { el: box, chars, sheen, sub, btn, btn2, ripple, orb, ring, pulse, cnt, cols, rowH, cntLbl, cards, marquee, cur };
}

// one composed pass: build in (expo/back, staggers under 0.5 s), then stay alive — no exits
export function screenProPlay(tl, sc, t0, dur) {
  const T = (s) => t0 + s;
  gsap.set(sc.chars, { yPercent: 110 }); gsap.set(sc.orb, { scale: 0.3, autoAlpha: 0 }); gsap.set(sc.ring, { scaleX: 0 });
  gsap.set(sc.sub, { clipPath: 'inset(0 100% 0 0)' }); gsap.set([sc.btn, sc.btn2], { scale: 0 }); gsap.set(sc.cards, { y: 90, rotation: 8, autoAlpha: 0 });
  gsap.set(sc.cntLbl, { autoAlpha: 0, x: -10 }); gsap.set(sc.ripple, { scale: 0, autoAlpha: 0 }); gsap.set(sc.cur, { x: 360, y: 700, autoAlpha: 0 });
  const o = { immediateRender: false };
  tl.fromTo(sc.chars, { yPercent: 110, rotation: 10 }, { yPercent: 0, rotation: 0, duration: 0.5, ease: 'expo.out', stagger: 0.018, ...o }, T(0.05))
    .fromTo(sc.orb, { scale: 0.3, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.6, ease: 'back.out(1.7)', ...o }, T(0.15))
    .fromTo(sc.ring, { scaleX: 0 }, { scaleX: 1, duration: 0.5, ease: 'expo.out', ...o }, T(0.3))
    .fromTo(sc.sub, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.45, ease: 'expo.out', ...o }, T(0.35))
    .fromTo([sc.btn, sc.btn2], { scale: 0 }, { scale: 1, duration: 0.35, ease: 'back.out(2)', stagger: 0.06, ...o }, T(0.45))
    .fromTo(sc.cards, { y: 90, rotation: 8, autoAlpha: 0 }, { y: 0, rotation: 0, autoAlpha: 1, duration: 0.5, ease: 'back.out(1.4)', stagger: 0.07, ...o }, T(0.6))
    .fromTo(sc.cntLbl, { autoAlpha: 0, x: -10 }, { autoAlpha: 1, x: 0, duration: 0.3, ease: 'expo.out', ...o }, T(0.9))
    .fromTo(sc.sheen, { x: 0 }, { x: 620, duration: 0.7, ease: 'power2.inOut', ...o }, T(0.9));
  gsap.set(sc.cnt, { autoAlpha: 0 }); tl.set(sc.cnt, { autoAlpha: 1 }, T(0.55));
  sc.cols.forEach(({ c, d }, k) => tl.fromTo(c, { y: 0 }, { y: -(10 + d) * sc.rowH, duration: 0.9, ease: 'expo.out', ...o }, T(0.55 + k * 0.1)));
  // cursor glides to the CTA and clicks: button squash + ripple
  tl.fromTo(sc.cur, { x: 360, y: 700, autoAlpha: 0 }, { x: 120, y: 420, autoAlpha: 1, duration: 0.55, ease: 'power3.inOut', ...o }, T(1.15))
    .fromTo(sc.cur, { scale: 1 }, { scale: 0.82, duration: 0.08, ease: 'power2.out', yoyo: true, repeat: 1, ...o }, T(1.72))
    .fromTo(sc.btn, { scale: 1 }, { scale: 0.93, duration: 0.08, ease: 'power2.out', yoyo: true, repeat: 1, ...o }, T(1.72))
    .fromTo(sc.ripple, { scale: 0, autoAlpha: 0.9 }, { scale: 7, autoAlpha: 0, duration: 0.55, ease: 'expo.out', ...o }, T(1.74));
  // ambient: orb float, ring spin, status pulse, cards breathe, marquee
  tl.fromTo(sc.orb, { y: 0 }, { y: -14, duration: 0.6, ease: 'sine.inOut', yoyo: true, repeat: Math.max(1, Math.floor((dur - 0.75) / 0.6)), ...o }, T(0.75))
    .fromTo(sc.ring, { rotation: -16 }, { rotation: -16 + 120 * dur / 2.67, duration: dur, ease: 'none', ...o }, T(0))
    .fromTo(sc.pulse, { scale: 1, autoAlpha: 0.9 }, { scale: 2.6, autoAlpha: 0, duration: 0.65, ease: 'expo.out', repeat: Math.floor(dur / 0.67), ...o }, T(0))
    .fromTo(sc.marquee, { x: 0 }, { x: -300 * dur / 2.67, duration: dur, ease: 'none', ...o }, T(0));
  sc.cards.forEach((c, k) => tl.fromTo(c, { y: 0 }, { y: -6, duration: 0.7, ease: 'sine.inOut', yoyo: true, repeat: Math.max(0, Math.floor((dur - 1.2) / 0.7)), ...o }, T(1.2 + k * 0.12)));
  cue('ui', T(0.05)); cue('click', T(1.72));
}

// ---------- SKILL.md sheet ----------
export function skillFile(parent, lines, x, y) {
  const w = 880, h = 740;
  const box = el('div', parent, { width: `${w}px`, height: `${h}px` }); place(box, x, y, -2);
  torn(box, w, h, { color: PAL.white, seed: 41 });
  const tab = label(box, 'SKILL.md', { size: 64, x: 190, y: 4, rot: -4, seed: 8 });
  const rows = lines.map((ln, i) => {
    const r = el('div', box, { position: 'absolute', left: '64px', top: `${92 + i * 66}px`, font: F.mono(42), color: PAL.body, whiteSpace: 'pre' });
    const m = ln.match(/^(\s*)([a-z]+:)(.*)$/);
    if (ln.startsWith('---')) { r.style.color = '#A49C96'; r.textContent = ln; }
    else if (ln.startsWith('##')) { r.style.fontWeight = '700'; r.style.color = PAL.ink; r.textContent = ln; }
    else if (m) { r.innerHTML = `${m[1]}<span style="color:${PAL.red};font-weight:700">${m[2]}</span>${m[3]}`; }
    else r.textContent = ln;
    return r;
  });
  return { el: box, rows, tab };
}

// ---------- repo card ----------
export function repoCard(parent, repo, x, y, { rot = -2, seed = 50 } = {}) {
  const w = 930, h = 560;
  const box = el('div', parent, { width: `${w}px`, height: `${h}px` }); place(box, x, y, rot);
  torn(box, w, h, { color: PAL.white, seed });
  // generic repo glyph (open book), not any real logo
  const s = svg('svg', box, { width: 70, height: 70, viewBox: '0 0 24 24', style: 'position:absolute;left:56px;top:58px' });
  svg('path', s, { d: 'M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4zM20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z', fill: 'none', stroke: PAL.ink, 'stroke-width': 1.8, 'stroke-linejoin': 'round' });
  const [own, name] = repo.name.split('/');
  const t = el('div', box, { position: 'absolute', left: '146px', top: '52px', font: F.mono(48, 700), color: PAL.ink, whiteSpace: 'pre', lineHeight: '1.1' });
  t.innerHTML = `<span style="font-weight:500;color:#6E6762">${own}/</span><br>${name}`;
  const sub = el('div', box, { position: 'absolute', left: '60px', top: '212px', font: F.body(44), color: PAL.body }); sub.textContent = repo.sub;
  const chips = el('div', box, { position: 'absolute', left: '56px', top: '300px', width: '820px', display: 'flex', flexWrap: 'wrap', gap: '14px' });
  const chipEls = repo.chips.map((c) => { const e = el('div', chips, { font: F.mono(34), color: PAL.ink, border: `3px solid ${PAL.ink}`, borderRadius: '40px', padding: '6px 20px' }); e.textContent = c; return e; });
  return { el: box, chips: chipEls };
}

// ---------- terminal on black rock paper ----------
export function terminal(parent, x, y) {
  const w = 980, h = 900;
  const box = el('div', parent, { width: `${w}px`, height: `${h}px` }); place(box, x, y, 1.5);
  torn(box, w, h, { color: '#26252B', tex: TEX.rock, seed: 61 });
  [0, 1, 2].forEach((k) => el('div', box, { position: 'absolute', left: `${60 + k * 40}px`, top: '54px', width: '22px', height: '22px', borderRadius: '50%', border: '3px solid #8E8A93' }));
  return { el: box, w, h };
}
// a typed terminal line: char spans revealed one by one
export function termLine(parent, text, x, y, { size = 52, color = PAL.white, prefix = '', prefixColor = PAL.red, weight = 500 } = {}) {
  const line = el('div', parent, { position: 'absolute', left: `${x}px`, top: `${y}px`, font: F.mono(size, weight), color, whiteSpace: 'pre' });
  if (prefix) { const p = el('span', line, { color: prefixColor }); p.textContent = prefix; }
  const chars = [...text].map((ch) => { const s = el('span', line, {}); s.textContent = ch; return s; });
  return { el: line, chars };
}
export function typeLine(tl, ln, at, cps = 26) {
  gsap.set(ln.chars, { autoAlpha: 0 }); gsap.set(ln.el, { autoAlpha: 0 });
  tl.set(ln.el, { autoAlpha: 1 }, at);
  tl.fromTo(ln.chars, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.001, stagger: 1 / cps, immediateRender: false }, at);
  ln.chars.forEach((c, i) => { if (c.textContent !== ' ') cue('key', at + i / cps); });
  return at + ln.chars.length / cps;
}

// ---------- comment box (generic) ----------
export function commentBox(parent, x, y, text) {
  const w = 900, h = 132;
  const box = el('div', parent, { width: `${w}px`, height: `${h}px`, borderRadius: '70px', background: PAL.white, border: `4px solid ${PAL.ink}`, boxSizing: 'border-box', filter: 'drop-shadow(0 12px 18px rgba(0,0,0,.25))' });
  place(box, x, y, -1.5);
  el('div', box, { position: 'absolute', left: '22px', top: '22px', width: '80px', height: '80px', borderRadius: '50%', background: '#C9BFB6' });
  const ln = termLine(box, text, 132, 30, { size: 64, color: PAL.ink, weight: 700 });
  ln.el.style.font = F.ui(64, 600);
  const cur = el('div', box, { position: 'absolute', left: `${140 + measure(text, F.ui(64, 600))}px`, top: '34px', width: '6px', height: '64px', background: PAL.red });
  const send = el('div', box, { position: 'absolute', right: '20px', top: '20px', width: '84px', height: '84px', borderRadius: '50%', background: PAL.red, color: '#fff', font: F.ui(48), display: 'flex', alignItems: 'center', justifyContent: 'center' });
  send.textContent = '➤';
  return { el: box, line: ln, cur, send };
}

// ---------- brand mark: generic red square with a notch ----------
export function brandLabel(parent, x, y) {
  const text = `  ${CONFIG.BRAND.wordmark}`, size = 68;
  const lab = label(parent, text, { fg: PAL.red, bg: PAL.white, font: F.brand, size, x, y, rot: -3, seed: 90 });
  // the mark sits in the leading em-space gap, left of the wordmark
  const gap = measure(text.slice(0, 2), F.brand(size)), left = (lab.w - measure(text, F.brand(size))) / 2 + (gap - 66) / 2;
  const s = svg('svg', lab.txt, { width: 66, height: 66, viewBox: '0 0 10 10', style: `position:absolute;left:${left}px;top:${lab.h / 2 - 33}px` });
  svg('path', s, { d: 'M0 0H10V10H0ZM6 0H10V4H6Z', fill: PAL.red, 'fill-rule': 'evenodd' });
  return lab;
}
