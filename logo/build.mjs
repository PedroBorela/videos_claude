// node build.mjs → out/<direção>/ SVG + PNG kit and out/<direção>/prancha.png
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as fontkit from 'fontkit';
import puppeteer from 'puppeteer-core';
import { outline, stem, DARK, LIGHT } from './marks.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const FONTS = path.join(ROOT, '..', 'borela_promo', 'fonts');
const semi = fontkit.openSync(path.join(FONTS, 'GeneralSans-600.woff2'));
const reg = fontkit.openSync(path.join(FONTS, 'GeneralSans-400.woff2'));

// text → outlined SVG path, baseline at y=0, starting at x=0; returns { d, w, cap }
function textPath(font, str, size, track = 0) {
  const run = font.layout(str), s = size / font.unitsPerEm;
  let x = 0, d = '';
  run.glyphs.forEach((g, i) => {
    const p = g.path.scale(s, -s).translate(x, 0);
    d += p.toSVG();
    x += run.positions[i].xAdvance * s + track * size;
  });
  return { d, w: x - track * size, cap: font.capHeight * s };
}

const DIRS = {
  '1_flor-em-movimento': {
    mark: (c) => outline(c, { r0: 80, w: 140, sw: 26 }),
    bold: (c) => outline(c, { r0: 80, w: 140, sw: 54 }),
    small: (c) => outline(c, { n: 6, r0: 70, w: 175, sw: 44 }),
    nome: 'Flor em movimento',
    ideia: ['Uma única pétala girando, desenhada em 8 quadros', 'sobrepostos. A laranja é o quadro atual.'],
  },
  '3_flor-de-codigo': {
    mark: (c) => stem(c),
    bold: (c) => stem(c, { sw: 72 }),
    small: (c) => stem(c, { sw: 66 }),
    nome: 'Flor de código',
    ideia: ['A barra do </> vira caule e floresce.', 'A pétala laranja é a mesma da direção 1.'],
  },
};

const sym = (inner, x, y, size) => `<g transform="translate(${x + size / 2} ${y + size / 2}) scale(${size / 1000})">${inner}</g>`;
const doc = (w, h, body, bg) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${bg ? `<rect width="${w}" height="${h}" fill="${bg}"/>` : ''}${body}</svg>`;

// horizontal lockup: symbol + "Pedro Borela", cap height = 42% of the symbol
function lockupH(D, c, bg) {
  const S = 400, name = textPath(semi, 'Pedro Borela', 230, -0.01);
  const gap = 70, pad = 60, W = pad * 2 + S + gap + name.w, H = S + pad * 2;
  const by = pad + S / 2 + name.cap / 2;
  return doc(Math.ceil(W), H, sym(D.bold(c), pad, pad, S) + `<path d="${name.d}" fill="${c.ink}" transform="translate(${pad + S + gap} ${by})"/>`, bg && c.bg);
}

// stacked lockup with the handle under the name
function lockupV(D, c, bg) {
  const S = 520, name = textPath(semi, 'Pedro Borela', 190, -0.01), sub = textPath(reg, '@borelacoding', 64, 0.01);
  const pad = 80, W = Math.ceil(Math.max(S, name.w) + pad * 2), H = pad + S + 70 + name.cap + 60 + sub.cap + pad + 20;
  const ny = pad + S + 70 + name.cap;
  return doc(W, H, sym(D.bold(c), (W - S) / 2, pad, S)
    + `<path d="${name.d}" fill="${c.ink}" transform="translate(${(W - name.w) / 2} ${ny})"/>`
    + `<path d="${sub.d}" fill="${c.ac}" transform="translate(${(W - sub.w) / 2} ${ny + 60 + sub.cap})"/>`, bg && c.bg);
}

const symbolSvg = (inner, c, bg, size = 1000, scale = 1) =>
  doc(size, size, `<g transform="translate(${size / 2} ${size / 2}) scale(${(size / 1000) * scale})">${inner}</g>`, bg && c.bg);

// ---------- render ----------
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const page = await browser.newPage();
async function png(svgText, file, w, h, transparent = false) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  await page.setContent(`<html><body style="margin:0;background:transparent">${svgText.replace('<svg ', `<svg style="display:block;width:${w}px;height:${h}px" `)}</body></html>`);
  await page.screenshot({ path: file, omitBackground: transparent, clip: { x: 0, y: 0, width: w, height: h } });
}
const dims = (s) => s.match(/width="([\d.]+)" height="([\d.]+)"/).slice(1).map(Number);

for (const [dir, D] of Object.entries(DIRS)) {
  const out = path.join(ROOT, 'out', dir);
  fs.mkdirSync(out, { recursive: true });
  const files = {
    'simbolo_escuro.svg': symbolSvg(D.mark(DARK), DARK, true),
    'simbolo_claro.svg': symbolSvg(D.mark(LIGHT), LIGHT, true),
    'simbolo_transparente_p-fundo-escuro.svg': symbolSvg(D.mark(DARK), DARK, false),
    'simbolo_transparente_p-fundo-claro.svg': symbolSvg(D.mark(LIGHT), LIGHT, false),
    'simbolo_pequeno.svg': symbolSvg(D.small(DARK), DARK, true),
    'logo_horizontal_escuro.svg': lockupH(D, DARK, true),
    'logo_horizontal_claro.svg': lockupH(D, LIGHT, true),
    'logo_empilhada_escuro.svg': lockupV(D, DARK, true),
    'logo_empilhada_claro.svg': lockupV(D, LIGHT, true),
    // profile photo: symbol at 72% so the circle crop keeps a margin
    'foto_perfil.svg': symbolSvg(D.mark(DARK), DARK, true, 1080, 0.72),
  };
  for (const [name, s] of Object.entries(files)) {
    fs.writeFileSync(path.join(out, name), s);
    const [w, h] = dims(s), k = name.startsWith('logo') ? 2 : 1;
    await png(s, path.join(out, name.replace('.svg', '.png')), Math.round(w * k / (w > 1500 ? 2 : 1)), Math.round(h * k / (w > 1500 ? 2 : 1)), name.includes('transparente'));
  }
  for (const s of [16, 32, 48]) await png(symbolSvg(D.small(DARK), DARK, true, s, 0.94), path.join(out, `favicon_${s}.png`), s, s);

  // presentation board 1920×1080
  const ideia = D.ideia.map((l) => textPath(reg, l, 30)), titulo = textPath(semi, D.nome, 64);
  const board = `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">
    <rect width="1920" height="1080" fill="#0D0D0C"/>
    <rect x="40" y="40" width="760" height="1000" rx="28" fill="${DARK.bg}"/>
    ${sym(D.mark(DARK), 100, 150, 640)}
    <path d="${titulo.d}" fill="${DARK.ink}" transform="translate(100 880)"/>
    ${ideia.map((l, i) => `<path d="${l.d}" fill="#8C8A82" transform="translate(100 ${955 + i * 42})"/>`).join('')}
    <rect x="840" y="40" width="1040" height="330" rx="28" fill="${LIGHT.bg}"/>
    <rect x="840" y="400" width="1040" height="330" rx="28" fill="${DARK.bg}"/>
    <rect x="840" y="760" width="1040" height="280" rx="28" fill="${DARK.bg}"/>
  </svg>`;
  const lh = lockupH(D, LIGHT, false), ld = lockupH(D, DARK, false);
  const [lw, lhh] = dims(lh);
  const fit = (s, x, y, maxW, maxH) => { const k = Math.min(maxW / lw, maxH / lhh); return `<div style="position:absolute;left:${x + (maxW - lw * k) / 2}px;top:${y + (maxH - lhh * k) / 2}px;width:${lw * k}px;height:${lhh * k}px">${s.replace('<svg ', '<svg style="width:100%;height:100%" ')}</div>`; };
  const sizes = [128, 64, 40, 24].map((s, i) => {
    const mk = s <= 40 ? D.small : s <= 64 ? D.bold : D.mark;
    return `<div style="position:absolute;left:${900 + i * 170}px;top:${900 - s / 2}px;width:${s}px;height:${s}px;border-radius:50%;overflow:hidden">${symbolSvg(mk(DARK), DARK, true, s, s <= 40 ? 0.92 : 0.82)}</div>
      <div style="position:absolute;left:${900 + i * 170}px;top:990px;font:400 20px system-ui;color:#8C8A82">${s} px</div>`;
  }).join('');
  const html = `<div style="position:relative;width:1920px;height:1080px">${board}
    ${fit(lh, 880, 70, 960, 270)}${fit(ld, 880, 430, 960, 270)}${sizes}
    <div style="position:absolute;left:1580px;top:790px;width:220px;height:220px;border-radius:50%;overflow:hidden;box-shadow:0 0 0 4px #333">${symbolSvg(D.mark(DARK), DARK, true, 220, 0.72)}</div></div>`;
  await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
  await page.setContent(`<html><body style="margin:0">${html}</body></html>`);
  await page.screenshot({ path: path.join(out, 'prancha.png') });
  console.log(dir, Object.keys(files).length * 2 + 4, 'arquivos');
}
await browser.close();
