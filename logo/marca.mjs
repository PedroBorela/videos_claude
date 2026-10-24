// node marca.mjs → out/naturezadigital/marca-final/
//   svg/<peça>_<cor>.svg   one file per piece × colourway (transparent background, veins cut out)
//   naturezadigital_marca.pdf   multi-artboard vector PDF — opens in Illustrator, one artboard per page
//   prancha.png   overview board
// Source art: the user's favourite generations, vectorized by Adobe (image_vectorize) into vetor/adobe/*.svg.
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';
import * as fontkit from 'fontkit';
import { ROOT, VC, b64Font, run } from './nd_lib.mjs';

const SRC = path.join(ROOT, 'vetor/adobe');
const OUT = path.join(ROOT, 'out/naturezadigital/marca-final');
fs.mkdirSync(path.join(OUT, 'svg'), { recursive: true });

// ---------- palette ----------
export const CORES = {
  floresta: { nome: 'Floresta (claro)', bg: '#F4F5EE', ink: '#1D3A1F', ink2: '#4E8A3C' },
  noite: { nome: 'Noite verde (escuro)', bg: '#0F2414', ink: '#E9EDE0', ink2: '#8FC27A' },
  salvia: { nome: 'Sálvia', bg: '#CDD8D4', ink: '#1D3A1F', ink2: '#3F6B32' },
  mono: { nome: 'Uma cor', bg: '#F4F5EE', ink: '#1D3A1F', ink2: '#1D3A1F' },
  negativo: { nome: 'Negativo (sobre foto)', bg: '#1D3A1F', ink: '#F4F5EE', ink2: '#F4F5EE' },
};

// ---------- read an Adobe-vectorized SVG into classified paths ----------
const lum = ([r, g, b]) => [r, g, b].map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
function load(name) {
  const s = fs.readFileSync(path.join(SRC, `${name}.svg`), 'utf8');
  const [, W, H] = s.match(/width="(\d+)" height="(\d+)"/).map(Number);
  const paths = [...s.matchAll(/<path d="([^"]+)"\s*fill="rgb\((\d+),(\d+),(\d+)\)"\s*\/>/g)].map((m) => {
    const rgb = [+m[2], +m[3], +m[4]], L = lum(rgb);
    // light = background or vein cut; dark = main ink; mid = second green
    return { d: m[1], cls: L > 0.45 ? 'light' : L < 0.115 ? 'ink' : 'ink2' };
  });
  return { W, H, paths };
}

// a piece renders as: green paths, with every light path cut out of them (mask), on a transparent ground
let uid = 0;
function pieceSvgInner(src, c, { lightAs = 'cut', inkOnly = false, keep } = {}) {
  const id = `cut${uid++}`;
  const all = keep ? src.paths.filter((p, i) => i === 0 || keep(p.bb)) : src.paths; // i=0 is the full-canvas background
  const lights = all.filter((p) => p.cls === 'light');
  const greens = all.filter((p) => p.cls !== 'light');
  const col = (p) => (inkOnly ? c.ink : p.cls === 'ink' ? c.ink : c.ink2);
  if (lightAs === 'fill') { // keep light shapes as a fill colour (used by the app icon: cream letters on a dark tile)
    return src.paths.slice(1).map((p) => `<path d="${p.d}" fill="${p.cls === 'light' ? c.bg : col(p)}"/>`).join('');
  }
  return `<defs><mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="${src.W}" height="${src.H}">
      <rect width="${src.W}" height="${src.H}" fill="#fff"/>${lights.map((p) => `<path d="${p.d}" fill="#000"/>`).join('')}</mask></defs>
    <g mask="url(#${id})">${greens.map((p) => `<path d="${p.d}" fill="${col(p)}"/>`).join('')}</g>`;
}

// tight bounding boxes, measured in the browser
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const page = await browser.newPage();
async function bbox(inner, W, H) {
  await page.setContent(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><g id="g">${inner}</g></svg>`);
  return page.evaluate(() => { const b = document.getElementById('g').getBBox(); return { x: b.x, y: b.y, w: b.width, h: b.height }; });
}

const SRCS = Object.fromEntries(['dev', 'naturezadigital', 'natureza_mono', 'ND', 'nd_app', 'folha_e'].map((n) => [n, load(n)]));
// per-path bounding boxes (used to split a vectorized line into separate words)
for (const s of Object.values(SRCS)) {
  await page.setContent(`<svg xmlns="http://www.w3.org/2000/svg" width="${s.W}" height="${s.H}">${s.paths.map((p) => `<path d="${p.d}"/>`).join('')}</svg>`);
  const bbs = await page.evaluate(() => [...document.querySelectorAll('path')].map((e) => { const b = e.getBBox(); return { x: b.x, y: b.y, w: b.width, h: b.height, cx: b.x + b.width / 2 }; }));
  s.paths.forEach((p, i) => (p.bb = bbs[i]));
}
// pieces: name → { src, opts }  (natureza_mono: "natureza" in leaves + "digital" mono)
const PIECES = {
  'dev-folhas': { src: 'dev' },
  'naturezadigital-folhas': { src: 'naturezadigital' },
  'natureza-folhas_digital-mono': { src: 'natureza_mono' },
  'monograma-ND': { src: 'ND' },
  // just the word "natureza" in leaves, split out of the natureza+digital line (everything left of the gap)
  'natureza-folhas': { src: 'natureza_mono', opts: { keep: (bb) => bb.cx < 1185 } },
  'icone-nd': { src: 'nd_app', opts: { lightAs: 'fill' } },
  // the open monoline leaf with the "e" and the hook — the user's generation (replaced my code-drawn version)
  'folha-e-anzol': { src: 'folha_e' },
};

// measure each piece once (geometry is colour-independent)
const BOX = {};
for (const [k, p] of Object.entries(PIECES)) {
  const s = SRCS[p.src];
  BOX[k] = await bbox(pieceSvgInner(s, CORES.floresta, p.opts), s.W, s.H);
}

// place a piece into a box (x,y,w,h), keeping aspect, returning SVG markup
function place(key, c, x, y, w, h, align = 'center', opts = {}) {
  const b = BOX[key], k = Math.min(w / b.w, h / b.h);
  const dx = align === 'left' ? x : x + (w - b.w * k) / 2, dy = y + (h - b.h * k) / 2;
  const inner = pieceSvgInner(SRCS[PIECES[key].src], c, { ...PIECES[key].opts, ...opts });
  return `<g transform="translate(${(dx - b.x * k).toFixed(2)} ${(dy - b.y * k).toFixed(2)}) scale(${k.toFixed(5)})">${inner}</g>`;
}
const svgDoc = (w, h, body, bg) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${bg ? `<rect width="${w}" height="${h}" fill="${bg}"/>` : ''}${body}</svg>`;

// ---------- lockups ----------
const LOCKUPS = {
  // dev on top, "natureza digital" (leaves + mono) below — the main logo
  'logo-principal-empilhada': { w: 1600, h: 1400, body: (c) => place('dev-folhas', c, 360, 90, 880, 720) + place('natureza-folhas_digital-mono', c, 90, 900, 1420, 420) },
  // dev on the left, wordmark on the right
  'logo-horizontal': { w: 2600, h: 700, body: (c) => place('dev-folhas', c, 60, 60, 760, 580) + place('natureza-folhas_digital-mono', c, 880, 180, 1660, 340, 'left') },
  'nome-natureza-folhas_digital-mono': { w: 2400, h: 600, body: (c) => place('natureza-folhas_digital-mono', c, 60, 60, 2280, 480) },
  'nome-naturezadigital-folhas': { w: 2400, h: 720, body: (c) => place('naturezadigital-folhas', c, 60, 60, 2280, 600) },
  'simbolo-dev': { w: 1200, h: 1000, body: (c) => place('dev-folhas', c, 80, 80, 1040, 840) },
  'monograma-ND': { w: 1000, h: 1000, body: (c) => place('monograma-ND', c, 90, 90, 820, 820) },
  'folha-e-anzol': { w: 1000, h: 1000, body: (c) => place('folha-e-anzol', c, 140, 100, 720, 800) },
};

// ---------- text under the leaf (outlined, so files open anywhere without the fonts) ----------
const F = {
  sans: fontkit.openSync(path.join(VC, 'borela_promo/fonts/GeneralSans-500.woff2')),
  mono: fontkit.openSync(path.join(VC, 'gsap_carrossel/fonts/jetbrains-mono-latin-500-normal.woff2')),
};
// parts: [{ t, f: 'sans'|'mono', role: 'ink'|'ink2', track }] → one line; mono is scaled to the sans x-height
function textLine(parts, size0, c, cx, baseline, maxW = 1000) {
  // shrink the size if the line would run wider than maxW
  const est = (sz) => parts.reduce((w, p) => w + run(F[p.f], p.t, p.f === 'mono' ? sz * (F.sans.xHeight / F.sans.unitsPerEm) / (F.mono.xHeight / F.mono.unitsPerEm) : sz, p.track ?? 0).w + (p.gap ?? 0) * sz, 0);
  const size = size0 * Math.min(1, maxW / est(size0));
  const xhS = F.sans.xHeight / F.sans.unitsPerEm, xhM = F.mono.xHeight / F.mono.unitsPerEm;
  let x = 0; const runs = [];
  for (const p of parts) {
    const sz = p.f === 'mono' ? size * xhS / xhM : size;
    const r = run(F[p.f], p.t, sz, p.track ?? 0);
    runs.push({ r, x, fill: p.role === 'ink2' ? c.ink2 : c.ink }); x += r.w + (p.gap ?? 0) * size;
  }
  const x0 = cx - x / 2;
  return runs.map(({ r, x, fill }) => `<path d="${r.d}" fill="${fill}" transform="translate(${(x0 + x).toFixed(2)} ${baseline})"/>`).join('');
}
const TXT = {
  'natureza-digital_A': [{ t: 'natureza', f: 'sans', track: 0.01, gap: 0.32 }, { t: 'digital', f: 'mono', track: 0.02 }],
  'natureza-digital_B': [{ t: 'natureza digital', f: 'sans', track: 0.09 }],
  'naturezadigital-dev_A': [{ t: 'natureza', f: 'sans', track: 0.01, gap: 0.04 }, { t: 'digital', f: 'mono', track: 0.02 }, { t: '.dev', f: 'mono', role: 'ink2', track: 0.02 }],
  'naturezadigital-dev_B': [{ t: 'naturezadigital', f: 'sans', track: 0.06 }, { t: '.dev', f: 'sans', role: 'ink2', track: 0.06 }],
};
// stacked: small leaf on top, "natureza" in leaves, "digital" in mono tracked to ~the same width
LOCKUPS['empilhada_natureza-sobre-digital'] = { w: 1400, h: 1500, body: (c) => {
  const b = BOX['natureza-folhas'], k = Math.min(1240 / b.w, 520 / b.h), nw = b.w * k, nh = b.h * k;
  const top = 430;
  return place('folha-e-anzol', c, 590, 70, 220, 300)
    + place('natureza-folhas', c, 80, top, 1240, 520)
    + textLine([{ t: 'digital', f: 'mono', track: 0.32 }], 400, c, 700, top + (520 + nh) / 2 + 210, nw * 0.86);
} };
for (const [k, parts] of Object.entries(TXT)) {
  LOCKUPS[`folha_${k}`] = { w: 1400, h: 1500, body: (c) => place('folha-e-anzol', c, 400, 110, 600, 940) + textLine(parts, 118, c, 700, 1330) };
}

const written = [];
for (const [k, L] of Object.entries(LOCKUPS)) for (const [ck, c] of Object.entries(CORES)) {
  const f = path.join(OUT, 'svg', `${k}_${ck}.svg`);
  fs.writeFileSync(f, svgDoc(L.w, L.h, L.body(c), null)); written.push(f);
}
// app icon: its own tile, in the dark and the light colourway
for (const ck of ['floresta', 'noite']) {
  const c = CORES[ck];
  const f = path.join(OUT, 'svg', `icone-nd_${ck}.svg`);
  fs.writeFileSync(f, svgDoc(1000, 1000, place('icone-nd', ck === 'floresta' ? c : { ...c, ink: '#E9EDE0', ink2: '#E9EDE0', bg: '#1D3A1F' }, 40, 40, 920, 920), null)); written.push(f);
}

// ---------- multi-artboard PDF (Illustrator opens each page as an artboard) ----------
const css = `@font-face{font-family:GS;src:url(data:font/woff2;base64,${b64Font('GeneralSans-600.woff2')});font-weight:600}
  @font-face{font-family:GS;src:url(data:font/woff2;base64,${b64Font('GeneralSans-400.woff2')});font-weight:400}
  @page{margin:0} body{margin:0;font-family:GS} .pg{page-break-after:always;position:relative;overflow:hidden}`;
const ART = [
  ['logo-principal-empilhada', 'floresta'], ['logo-principal-empilhada', 'noite'],
  ['logo-horizontal', 'floresta'], ['logo-horizontal', 'noite'], ['logo-horizontal', 'salvia'],
  ['nome-natureza-folhas_digital-mono', 'floresta'], ['nome-naturezadigital-folhas', 'floresta'],
  ['simbolo-dev', 'floresta'], ['simbolo-dev', 'mono'], ['monograma-ND', 'floresta'], ['monograma-ND', 'noite'],
  ['folha-e-anzol', 'noite'], ['folha-e-anzol', 'floresta'],
  ...Object.keys(TXT).flatMap((k) => [[`folha_${k}`, 'floresta'], [`folha_${k}`, 'noite']]),
  ['empilhada_natureza-sobre-digital', 'floresta'], ['empilhada_natureza-sobre-digital', 'noite'],
];
const pages = ART.map(([k, ck]) => { const L = LOCKUPS[k], c = CORES[ck]; return { w: L.w, h: L.h, html: svgDoc(L.w, L.h, L.body(c), c.bg) }; });
pages.push(...['floresta', 'noite'].map((ck) => ({ w: 1000, h: 1000, html: svgDoc(1000, 1000, place('icone-nd', ck === 'floresta' ? CORES.floresta : { ...CORES.noite, ink: '#E9EDE0', ink2: '#E9EDE0', bg: '#1D3A1F' }, 40, 40, 920, 920), ck === 'floresta' ? '#F4F5EE' : '#0F2414') })));
// palette artboard
const paleta = `<div style="width:1600px;height:900px;background:#F4F5EE;padding:80px;box-sizing:border-box;color:#1D3A1F">
  <div style="font-size:56px;font-weight:600">natureza digital · cores</div>
  <div style="display:flex;gap:28px;margin-top:60px">${[['#0F2414', 'noite'], ['#1D3A1F', 'floresta'], ['#3F6B32', 'folha escura'], ['#4E8A3C', 'folha'], ['#8FC27A', 'broto'], ['#CDD8D4', 'sálvia'], ['#E9EDE0', 'névoa'], ['#F4F5EE', 'papel']].map(([h, n]) => `<div style="width:160px"><div style="height:300px;border-radius:20px;background:${h};box-shadow:inset 0 0 0 2px rgba(0,0,0,.08)"></div><div style="font-size:24px;font-weight:600;margin-top:14px">${n}</div><div style="font-size:20px;opacity:.7">${h}</div></div>`).join('')}</div>
  <div style="font-size:24px;margin-top:70px;line-height:1.5;opacity:.8">Sem preto nem branco puros. Folha em dois verdes (floresta + folha). No escuro, a folha clara usa névoa + broto.<br>Tipografia de apoio: General Sans (texto) e JetBrains Mono (detalhes de código).</div></div>`;
pages.push({ w: 1600, h: 900, html: paleta });

// one PDF page per artboard, each sized to its own artboard
const { PDFDocument } = await import('pdf-lib').catch(() => ({ PDFDocument: null }));
const parts = [];
for (const [i, p] of pages.entries()) {
  await page.setContent(`<html><head><style>${css}</style></head><body><div class="pg" style="width:${p.w}px;height:${p.h}px">${p.html}</div></body></html>`, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  parts.push(await page.pdf({ width: `${p.w}px`, height: `${p.h}px`, printBackground: true, pageRanges: '1' }));
}
if (PDFDocument) {
  const doc = await PDFDocument.create();
  for (const buf of parts) { const src = await PDFDocument.load(buf); const [pg] = await doc.copyPages(src, [0]); doc.addPage(pg); }
  fs.writeFileSync(path.join(OUT, 'naturezadigital_marca.pdf'), await doc.save());
} else {
  parts.forEach((b, i) => fs.writeFileSync(path.join(OUT, `artboard_${String(i + 1).padStart(2, '0')}.pdf`), b));
}

// ---------- overview board ----------
const thumbs = pages.slice(0, -1).map((p) => `<div style="background:#ddd;border-radius:12px;overflow:hidden;width:${Math.round(p.w * 280 / p.h)}px;height:280px">${p.html.replace('<svg ', '<svg style="width:100%;height:100%;display:block" ')}</div>`).join('');
await page.setViewport({ width: 2000, height: 800 });
await page.setContent(`<html><head><style>${css}</style></head><body style="background:#0B0D0B;padding:30px;display:flex;flex-wrap:wrap;gap:16px;width:1940px">${thumbs}</body></html>`, { waitUntil: 'load' });
await page.screenshot({ path: path.join(OUT, 'prancha.png'), fullPage: true });
await browser.close();
console.log(`ok · ${written.length} svg · ${pages.length} artboards`);
