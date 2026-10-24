// kit.js: shared helpers. Palette (pedroborela.dev dark + ONE yellow accent), two faces (General Sans display,
// JetBrains Mono UI/code), easing, seeded noise, text, boxes, the code editor and the gameplay "camera".
export const W = 1080, H = 1920, FPS = 30;
export const BPM = 112, BEAT = 60 / BPM, E8 = BEAT / 2;
export const C = { bg: '#0B0D12', panel: '#10131A', bar: '#151924', line: '#222838', mute: '#4C5263', dim: '#7E8496', soft: '#AEB3C2', text: '#D6D9E9', white: '#F4F5FA', acc: '#FFD23F' };
export const DISPLAY = '"General Sans"', MONO = '"JetBrains Mono"';

export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const ease = {
  out3: k => 1 - (1 - k) ** 3, in3: k => k ** 3, io3: k => (k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2),
  outExpo: k => (k >= 1 ? 1 : 1 - 2 ** (-10 * k)), ioSine: k => -(Math.cos(Math.PI * k) - 1) / 2,
  outBack: k => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * (k - 1) ** 3 + c1 * (k - 1) ** 2; },
};
export function mulberry32(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const hash = (...n) => mulberry32(n.reduce((h, x) => Math.imul(h ^ Math.round(x * 1000), 2654435761) >>> 0, 7))();
// snap a cue to the eighth-note grid, so picture hits land on the music
export const q = t => Math.round(t / E8) * E8;

// ── text ────────────────────────────────────────────────────────────────────
export function font(ctx, face, size, weight = 600) { ctx.font = `${weight} ${size}px ${face}`; }
export function text(ctx, s, x, y, o = {}) {
  ctx.save();
  font(ctx, o.face || DISPLAY, o.size || 40, o.weight || 600);
  ctx.letterSpacing = `${o.ls ?? (o.face === MONO ? 0 : -0.02 * (o.size || 40))}px`;
  ctx.textAlign = o.align || 'left'; ctx.textBaseline = o.base || 'alphabetic';
  ctx.globalAlpha *= o.alpha ?? 1; ctx.fillStyle = o.col || C.text;
  if (o.shadow) { ctx.shadowColor = 'rgba(0,0,0,.75)'; ctx.shadowBlur = o.shadow; ctx.shadowOffsetY = o.shadow / 4; }
  ctx.fillText(s, x, y);
  const w = ctx.measureText(s).width; ctx.restore(); return w;
}
export function measure(ctx, s, face, size, weight = 600, ls) { ctx.save(); font(ctx, face, size, weight); ctx.letterSpacing = `${ls ?? (face === MONO ? 0 : -0.02 * size)}px`; const w = ctx.measureText(s).width; ctx.restore(); return w; }
// type-on: the first n characters, n grows at cps from t0
export const typed = (s, t, t0, cps = 38) => s.slice(0, Math.max(0, Math.floor((t - t0) * cps)));

export function rrect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
// small mono chip: "reconstituição ilustrativa", tags, variant cards
export function chip(ctx, s, x, y, o = {}) {
  const size = o.size || 24, pad = o.pad ?? 14, w = measure(ctx, s, MONO, size, o.weight || 500) + pad * 2, h = size * 1.75;
  const x0 = o.align === 'right' ? x - w : o.align === 'center' ? x - w / 2 : x;
  ctx.save(); ctx.globalAlpha *= o.alpha ?? 1;
  rrect(ctx, x0, y, w, h, o.r ?? 8);
  if (o.fill) { ctx.fillStyle = o.fill; ctx.fill(); }
  if (o.stroke) { ctx.strokeStyle = o.stroke; ctx.lineWidth = 1.5; ctx.stroke(); }
  ctx.restore();
  text(ctx, s, x0 + pad, y + h * .66, { face: MONO, size, weight: o.weight || 500, col: o.col || C.soft, alpha: o.alpha ?? 1 });
  return w;
}
// HUD lock box (hud-holograma, after apresentacao_marca/src/hud.js lockBox): corners converge 1.6× → 1× in .25 s
export function lockBox(ctx, x, y, w, h, t, t0, o = {}) {
  if (t < t0) return;
  const k = ease.outExpo(seg(t, t0, t0 + .25)), s = 1.6 - .6 * k, cx = x + w / 2, cy = y + h / 2, hw = w / 2 * s, hh = h / 2 * s, L = Math.min(34, hw * .5, hh * .5);
  ctx.save(); ctx.globalAlpha *= clamp(k * 1.5) * (o.alpha ?? 1);
  ctx.strokeStyle = o.col || C.acc; ctx.lineWidth = o.lw || 4; ctx.lineCap = 'square';
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const px = cx + sx * hw, py = cy + sy * hh;
    ctx.beginPath(); ctx.moveTo(px, py - sy * L); ctx.lineTo(px, py); ctx.lineTo(px - sx * L, py); ctx.stroke();
  }
  ctx.restore();
  if (o.label && k > .6) chip(ctx, o.label, cx - hw, cy - hh - 58, { size: 26, weight: 700, fill: o.col || C.acc, col: C.bg, alpha: clamp((k - .6) * 3) });
}

// ── gameplay camera ─────────────────────────────────────────────────────────
// The supplied gameplay clip (360×640, 30 fps) as frames; a "shot" maps film time → clip time inside one segment.
export const SEGS = { sky: [0.0, 2.0], tracks: [2.0, 3.6], train: [3.6, 7.0], city: [7.0, 12.6] };
export const clipT = (segName, t, t0, rate = 1, off = 0) => { const [a, b] = SEGS[segName]; const L = b - a; return a + (((off + (t - t0) * rate) % L) + L) % L; };
let FR = [], TR = [];
export const runnerAt = src => TR[clamp(Math.floor(src * FPS), 0, TR.length - 1)] || [.5, .75];
export async function loadGameplay(n = 382) {
  TR = await (await fetch('/assets/track.json')).json();
  FR = await Promise.all(Array.from({ length: n }, (_, i) => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = `/assets/gameplay/g${String(i + 1).padStart(4, '0')}.jpg`; })));
}
// Pedro's camera takes (tools/voice.py): 9:16 frames per fala, placed where the take sits in the narration
export async function loadCam(fala, n) {
  return Promise.all(Array.from({ length: n }, (_, i) => new Promise(ok => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = `/assets/cam/f${fala}/c${String(i + 1).padStart(4, '0')}.jpg`; })));
}
export function cam(ctx, frames, i, o = {}) {
  const im = frames[clamp(i, 0, frames.length - 1)] || frames.find(Boolean); if (!im) return;
  const z = o.z ?? 1.04, w = W * z, h = H * z;
  ctx.save(); ctx.filter = 'contrast(1.12) saturate(.82) brightness(1.04)';
  ctx.drawImage(im, W / 2 - w / 2, H * .45 - h * .45 + (o.oy || 0), w, h); ctx.filter = 'none';
  if (o.dark) { ctx.fillStyle = `rgba(11,13,18,${o.dark})`; ctx.fillRect(0, 0, W, H); }
  ctx.restore();
}
// draw clip time `src` covering (x,y,w,h); z = digital zoom about the source point (fx,fy), which stays put on screen
export function game(ctx, src, o = {}) {
  const { x = 0, y = 0, w = W, h = H, z = 1, fx = .5, fy = .5, dark = 0, alpha = 1, gray = 0 } = o;
  const im = FR[clamp(Math.floor(src * FPS), 0, FR.length - 1)];
  const s1 = Math.max(w / 360, h / 640), d1w = 360 * s1, d1h = 640 * s1;
  const px = x + w / 2 + (o.center ? 0 : (fx - .5) * d1w), py = y + h / 2 + (o.center ? 0 : (fy - .5) * d1h);
  const dw = d1w * z, dh = d1h * z;
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.globalAlpha *= alpha;
  if (gray) ctx.filter = `grayscale(${gray}) contrast(1.05)`;
  ctx.drawImage(im, px - fx * dw, py - fy * dh, dw, dh);
  ctx.filter = 'none';
  if (dark) { ctx.fillStyle = `rgba(11,13,18,${dark})`; ctx.fillRect(x, y, w, h); }
  ctx.restore();
}
// screen position of a source point under the same camera (for lock boxes that follow the runner)
export function gamePt(sx, sy, o = {}) {
  const { x = 0, y = 0, w = W, h = H, z = 1, fx = .5, fy = .5 } = o;
  const s1 = Math.max(w / 360, h / 640), d1w = 360 * s1, d1h = 640 * s1;
  const px = x + w / 2 + (o.center ? 0 : (fx - .5) * d1w), py = y + h / 2 + (o.center ? 0 : (fy - .5) * d1h);
  return [px + (sx - fx) * d1w * z, py + (sy - fy) * d1h * z, d1w * z, d1h * z];
}

// ── code editor ─────────────────────────────────────────────────────────────
// Lines are plain strings; tokens are coloured in greys (keywords, punctuation, comments) so the yellow focus box is
// the only colour. focus = {line, from, to} (character columns, to = -1 → end of line) or null.
function tokens(s) {
  const out = []; let i = 0;
  const push = (str, col, w = 400) => str && out.push([str, col, w]);
  if (/^\s*\/\//.test(s)) { push(s, C.mute); return out; }
  const re = /("[^"]*"\s*:)|("[^"]*")|(-?\d+(?:\.\d+)?)|([{}[\],:;=()])|(\/\/.*$)|(\b(?:public|enum|int|class|static|true|false|null)\b)/g;
  let m;
  while ((m = re.exec(s))) {
    push(s.slice(i, m.index), C.text);
    if (m[1]) push(m[1], C.soft); else if (m[2]) push(m[2], C.white); else if (m[3]) push(m[3], C.white, 700);
    else if (m[4]) push(m[4], C.mute); else if (m[5]) push(m[5], C.mute); else push(m[6], C.dim, 700);
    i = re.lastIndex;
  }
  push(s.slice(i), C.text);
  return out;
}
export const ED = { x: 40, y: 300, w: 1000, size: 42, lh: 66, gut: 70, top: 110 };
// layout of a character position in editor space (before the camera)
export function edPos(lines, line, col, size = ED.size) {
  const cw = size * .6;  // JetBrains Mono advance
  return [ED.x + ED.gut + 22 + col * cw, ED.y + ED.top + line * ED.lh];
}
export function editor(ctx, t, o) {
  const { lines, tabs = [], active = 0, cam = { z: 1, cx: W / 2, cy: 900 }, focus = null, fprev = null, fk = 1, dimK = 0, label = 'reconstituição ilustrativa', alpha = 1, edits = {} } = o;
  const h = o.h ?? ED.top + lines.length * ED.lh + 20;
  ctx.save(); ctx.globalAlpha *= alpha;
  // camera: scale about (cam.cx, cam.cy) and bring that point to screen (W/2, 860)
  ctx.translate(W / 2, cam.sy ?? 860); ctx.scale(cam.z, cam.z); ctx.translate(-cam.cx, -cam.cy);
  rrect(ctx, ED.x, ED.y, ED.w, h, 22); ctx.fillStyle = C.panel; ctx.fill(); ctx.strokeStyle = C.line; ctx.lineWidth = 2; ctx.stroke();
  // title bar + tabs
  ctx.save(); rrect(ctx, ED.x, ED.y, ED.w, 64, [22, 22, 0, 0]); ctx.fillStyle = C.bar; ctx.fill(); ctx.restore();
  for (let i = 0; i < 3; i++) { ctx.fillStyle = C.line; ctx.beginPath(); ctx.arc(ED.x + 34 + i * 26, ED.y + 32, 7, 0, 7); ctx.fill(); }
  let tx = ED.x + 124;
  tabs.forEach((tb, i) => {
    const w = measure(ctx, tb, MONO, 24, 500) + 36;
    if (i === active) { rrect(ctx, tx, ED.y + 12, w, 52, [10, 10, 0, 0]); ctx.fillStyle = C.panel; ctx.fill(); }
    text(ctx, tb, tx + 18, ED.y + 46, { face: MONO, size: 24, weight: 500, col: i === active ? C.text : C.mute });
    tx += w + 4;
  });
  // focus box (behind the text), eased from the previous focus
  const box = f => { if (!f) return null; const L = lines[f.line] ?? ''; const to = f.to < 0 ? L.length : f.to; const [x0, y0] = edPos(lines, f.line, f.from); const [x1] = edPos(lines, f.line, to); return [x0 - 10, y0 - ED.size * .95, x1 - x0 + 20, ED.lh * .98]; };
  const b1 = box(focus), b0 = box(fprev) || b1;
  if (b1) {
    const k = ease.outExpo(fk), b = b0.map((v, i) => lerp(v, b1[i], k));
    rrect(ctx, b[0], b[1], b[2], b[3], 8); ctx.fillStyle = 'rgba(255,210,63,.2)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,210,63,.75)'; ctx.lineWidth = 2; ctx.stroke();
  }
  // gutter + code
  lines.forEach((L, i) => {
    const y = ED.y + ED.top + i * ED.lh;
    const on = focus && focus.line === i;
    text(ctx, String(i + 1).padStart(2, ' '), ED.x + ED.gut, y, { face: MONO, size: ED.size * .8, weight: 400, col: on ? C.acc : C.mute, align: 'right' });
    let x = ED.x + ED.gut + 22;
    const a = on ? 1 : 1 - .68 * dimK;
    const src = edits[i] !== undefined ? edits[i] : L;
    for (const [s, col, w] of tokens(src)) x += text(ctx, s, x, y, { face: MONO, size: ED.size, weight: on ? Math.max(w, 500) : w, col: on && col === C.text ? C.white : col, alpha: a });
  });
  ctx.restore();
  if (label) chip(ctx, label, W - 64, 220, { align: 'right', size: 22, stroke: C.line, col: C.dim, alpha });
}
