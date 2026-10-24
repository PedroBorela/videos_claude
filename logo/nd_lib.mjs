// Shared Natureza Digital drawing helpers: outlined text, the wordmark, symbol placement, lockups.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as fontkit from 'fontkit';

export const ROOT = path.dirname(fileURLToPath(import.meta.url));
export const VC = path.join(ROOT, '..');
export const GS = fontkit.openSync(path.join(VC, 'borela_promo/fonts/GeneralSans-600.woff2'));
export const GSR = fontkit.openSync(path.join(VC, 'borela_promo/fonts/GeneralSans-400.woff2'));
export const JB = fontkit.openSync(path.join(VC, 'gsap_carrossel/fonts/jetbrains-mono-latin-700-normal.woff2'));
export const JBR = fontkit.openSync(path.join(VC, 'gsap_carrossel/fonts/jetbrains-mono-latin-500-normal.woff2'));

// glyph run → { d, w, glyphs:[{x, bbox}] } in px, baseline y=0
export function run(font, str, size, track = 0) {
  const r = font.layout(str), s = size / font.unitsPerEm;
  let x = 0, d = '';
  const glyphs = [];
  r.glyphs.forEach((g, i) => {
    d += g.path.scale(s, -s).translate(x, 0).toSVG();
    glyphs.push({ x, b: g.bbox, s });
    x += r.positions[i].xAdvance * s + track * size;
  });
  return { d, w: x - track * size, glyphs, xh: font.xHeight * s, cap: font.capHeight * s };
}

// "natureza" + "digital": the mono is scaled so both x-heights match; i-dots become square pixels
export function wordmark(size, c, { dev = false } = {}) {
  const a = run(GS, 'natureza', size, -0.012);
  const monoSize = size * (GS.xHeight / GS.unitsPerEm) / (JB.xHeight / JB.unitsPerEm);
  const b = run(JB, 'd\u0131g\u0131tal', monoSize, -0.02);
  const gap = size * 0.06, bx = a.w + gap;
  const px = monoSize * 0.17, py = -(b.xh + px * 0.55 + px);
  const dots = [1, 3].map((i) => {
    const g = b.glyphs[i], cx = bx + g.x + ((g.b.minX + g.b.maxX) / 2) * g.s;
    return `<rect x="${(cx - px / 2).toFixed(2)}" y="${py.toFixed(2)}" width="${px.toFixed(2)}" height="${px.toFixed(2)}" fill="${c.ac}"/>`;
  }).join('');
  let body = `<path d="${a.d}" fill="${c.ink}"/><path d="${b.d}" fill="${c.ink}" transform="translate(${bx.toFixed(2)} 0)"/>${dots}`;
  let w = bx + b.w;
  if (dev) {
    const t = run(JB, '.dev', monoSize, -0.02);
    body += `<path d="${t.d}" fill="${c.ac}" transform="translate(${w.toFixed(2)} 0)"/>`;
    w += t.w;
  }
  return { body, w, xh: a.xh, asc: a.cap }; // ascenders of d/t/l sit near cap height
}

export const sym = (inner, x, y, size) => `<g transform="translate(${(x + size / 2).toFixed(2)} ${(y + size / 2).toFixed(2)}) scale(${size / 1000})">${inner}</g>`;
export const doc = (w, h, body, bg) => `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil(w)}" height="${Math.ceil(h)}" viewBox="0 0 ${Math.ceil(w)} ${Math.ceil(h)}">${bg ? `<rect width="100%" height="100%" fill="${bg}"/>` : ''}${body}</svg>`;
export const symbolSvg = (inner, c, bg, size = 1000, scale = 1) => doc(size, size, `<g transform="translate(${size / 2} ${size / 2}) scale(${(size / 1000) * scale})">${inner}</g>`, bg && c.bg);

// horizontal: symbol + wordmark; the symbol is centred on the ascender band
export function lockupH(D, c, bg, dev = false) {
  const S = 560, wm = wordmark(250, c, { dev }), gap = 10, pad = 30;
  const W = pad * 2 + S + gap + wm.w, H = S + pad * 2, base = pad + S / 2 + wm.asc / 2;
  return doc(W, H, sym(D.bold(c), pad, pad, S) + `<g transform="translate(${pad + S + gap} ${base.toFixed(2)})">${wm.body}</g>`, bg && c.bg);
}


// font file as base64, for pages loaded from about:blank (they can't read file://)
import fs from 'node:fs';
export const b64Font = (name) => fs.readFileSync(path.join(VC, 'borela_promo/fonts', name)).toString('base64');
