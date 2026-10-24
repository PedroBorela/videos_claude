// term.js: the character-grid engine (technique adapted from the Lemo-Opuscar ascii-crt demo, MIT).
// Scene canvases are drawn with 'lighter': R = amber phosphor intensity, G = the one second colour (warning red).
// crt.js turns those channels into light. Cell: width cw, height 2cw (VT323 advance 0.4em, glyph 0.8em).
export const W = 1080, H = 1920;
export const FONT = 'VT323';
const GS = 160, GW = GS * .4, GH = GS * .8, BASE = GS * .64, PAD = 4;
const CHARS = [];
for (let c = 32; c < 127; c++) CHARS.push(String.fromCharCode(c));
for (const c of 'ÁÀÂÃÉÊÍÓÔÕÚÇáàâãéêíóôõúç·×') CHARS.push(c);
const COLS_ATLAS = 16;
export let ATLAS = null;

export async function initTerm() {
  await document.fonts.load(`${GS}px ${FONT}`);
  const rows = Math.ceil(CHARS.length / COLS_ATLAS);
  const aw = COLS_ATLAS * (GW + PAD * 2), ah = rows * (GH + PAD * 2);
  const white = document.createElement('canvas'); white.width = aw; white.height = ah;
  const g = white.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.font = `${GS}px ${FONT}`; g.textBaseline = 'alphabetic';
  g.lineJoin = 'round'; g.lineWidth = 2.2;            // beam spread: glyphs a touch fatter, corners rounder
  const pos = {};
  CHARS.forEach((ch, i) => {
    const x = (i % COLS_ATLAS) * (GW + PAD * 2) + PAD, y = Math.floor(i / COLS_ATLAS) * (GH + PAD * 2) + PAD;
    pos[ch] = [x, y];
    g.save(); g.beginPath(); g.rect(x, y, GW, GH); g.clip();
    // accented capitals would poke above the cell: squeeze them a little toward the baseline so the accent fits
    if ('ÁÀÂÃÉÊÍÓÔÕÚ'.includes(ch)) { g.translate(x, y + BASE); g.scale(1, .8); g.fillText(ch, 0, 0); g.strokeText(ch, 0, 0); }
    else { g.fillText(ch, x, y + BASE); g.strokeText(ch, x, y + BASE); }
    g.restore();
  });
  const cov = {}, d = g.getImageData(0, 0, aw, ah).data;
  for (const ch of CHARS) {
    const [x, y] = pos[ch]; let s = 0;
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) s += d[((y + j) * aw + x + i) * 4 + 3];
    cov[ch] = s / 255 / (GW * GH);
  }
  const tint = col => { const c = document.createElement('canvas'); c.width = aw; c.height = ah; const x = c.getContext('2d');
    x.drawImage(white, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, aw, ah); return c; };
  ATLAS = { red: tint('#ff0000'), green: tint('#00ff00'), black: tint('#000000'), pos, cov, GW, GH };
  return ATLAS;
}

// one glyph, top-left (x, y), cell width cw; a = brightness 0..2 (above 1 = bold overdraw); chan 0 amber, 1 red
export function glyph(g, ch, x, y, cw, a = 1, chan = 0) {
  if (ch === ' ' || a <= .004) return;
  const p = ATLAS.pos[ch]; if (!p) return;
  const src = chan ? ATLAS.green : ATLAS.red;
  g.globalAlpha = Math.min(1, a);
  g.drawImage(src, p[0], p[1], ATLAS.GW, ATLAS.GH, x, y, cw, cw * 2);
  if (a > 1) { g.globalAlpha = Math.min(1, a - 1); g.drawImage(src, p[0], p[1], ATLAS.GW, ATLAS.GH, x, y, cw, cw * 2); }
}
// a string from column col, row row of view {ox, oy, cw}
export function text(g, str, col, row, view, a = 1, chan = 0) {
  const { ox, oy, cw } = view;
  for (let i = 0; i < str.length; i++) glyph(g, str[i], ox + (col + i) * cw, oy + row * cw * 2, cw, a, chan);
}
// inverse video: a solid block with the glyphs cut out in black
export function inverse(g, str, col, row, view, a = 1, chan = 0) {
  const { ox, oy, cw } = view, x = ox + col * cw, y = oy + row * cw * 2;
  g.globalAlpha = Math.min(1, a); g.fillStyle = chan ? '#00ff00' : '#ff0000';
  g.fillRect(x, y + cw * .1, str.length * cw, cw * 1.8);
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  for (let i = 0; i < str.length; i++) { const p = ATLAS.pos[str[i]]; if (p && str[i] !== ' ') g.drawImage(ATLAS.black, p[0], p[1], ATLAS.GW, ATLAS.GH, x + i * cw, y, cw, cw * 2); }
  g.globalCompositeOperation = 'lighter';
}
export function cursor(g, col, row, view, a = 1, chan = 0) {
  const { ox, oy, cw } = view;
  g.globalAlpha = Math.min(1, a); g.fillStyle = chan ? '#00ff00' : '#ff0000';
  g.fillRect(ox + col * cw + cw * .06, oy + row * cw * 2 + cw * .22, cw * .88, cw * 1.56);
}

// density ramp: glyphs sorted by measured ink × dim/normal/bold, near-duplicates dropped
export function makeRamp(chars, attrs = [.42, .7, 1]) {
  const set = [...new Set(chars.split(''))].filter(c => c !== ' ');
  const mx = Math.max(...set.map(c => ATLAS.cov[c]));
  const lv = [{ ch: ' ', a: 0, v: 0 }];
  for (const c of set) for (const a of attrs) lv.push({ ch: c, a, v: ATLAS.cov[c] / mx * a });
  lv.sort((p, q) => p.v - q.v);
  const out = [lv[0]];
  for (const l of lv.slice(1)) { if (l.v - out[out.length - 1].v > .018) out.push(l); else if (l.a > out[out.length - 1].a) out[out.length - 1] = l; }
  return out;
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16 - .5);
export function pick(ramp, L, i, j, dither = .6) {
  const n = ramp.length - 1;
  let h = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453; h -= Math.floor(h);
  const k = Math.max(0, Math.min(n, Math.round(L * n + (BAYER[(j & 3) * 4 + (i & 3)] * .5 + (h - .5) * .5) * dither * 1.6)));
  return ramp[k];
}
// grayscale "negative" canvas (R = amber, G = red) → per-cell averages
export function cellsFromImage(data, aw, cols, rows, sx, sy) {
  const A = new Float32Array(cols * rows), E = new Float32Array(cols * rows), n = sx * sy * 255;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    let r = 0, gg = 0;
    for (let v = 0; v < sy; v++) { let o = ((j * sy + v) * aw + i * sx) * 4; for (let u = 0; u < sx; u++, o += 4) { r += data[o]; gg += data[o + 1]; } }
    A[j * cols + i] = r / n; E[j * cols + i] = gg / n;
  }
  return { A, E, cols, rows };
}
