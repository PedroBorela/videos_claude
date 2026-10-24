// node dev_folha.mjs → out/naturezadigital/dev-folha/{estudo.png, conceitos.png, <conceito>.svg}
// "dev" escrito em folha: study of colour, leaf curves, type and blending, then logo concepts.
import fs from 'node:fs';
import path from 'node:path';
import * as fontkit from 'fontkit';
import puppeteer from 'puppeteer-core';
import { pathToFileURL } from 'node:url';
import { ROOT, VC, b64Font } from './nd_lib.mjs';

export const OUT = path.join(ROOT, 'out/naturezadigital/dev-folha');
fs.mkdirSync(OUT, { recursive: true });
const FS = path.join(ROOT, 'node_modules/@fontsource');
const font = (p) => fontkit.openSync(p);
export const FONTS = {
  'Baloo 2 · 800': font(`${FS}/baloo-2/files/baloo-2-latin-800-normal.woff2`),
  'Fraunces · 900': font(`${FS}/fraunces/files/fraunces-latin-900-normal.woff2`),
  'Fraunces · 300': font(`${FS}/fraunces/files/fraunces-latin-300-normal.woff2`),
  'Bricolage · 800': font(`${FS}/bricolage-grotesque/files/bricolage-grotesque-latin-800-normal.woff2`),
  'Outfit · 200': font(`${FS}/outfit/files/outfit-latin-200-normal.woff2`),
  'General Sans · 600': font(path.join(VC, 'borela_promo/fonts/GeneralSans-600.woff2')),
  'JetBrains Mono · 700': font(path.join(VC, 'gsap_carrossel/fonts/jetbrains-mono-latin-700-normal.woff2')),
};

// outlined text, baseline y=0, x from 0; returns { d, w, xh, asc, desc }
export function text(f, str, size, track = 0) {
  const r = f.layout(str), s = size / f.unitsPerEm;
  let x = 0, d = '';
  r.glyphs.forEach((g, i) => { d += g.path.scale(s, -s).translate(x, 0).toSVG(); x += r.positions[i].xAdvance * s + track * size; });
  const bb = r.glyphs.reduce((a, g) => ({ minY: Math.min(a.minY, g.bbox.minY), maxY: Math.max(a.maxY, g.bbox.maxY) }), { minY: 0, maxY: 0 });
  return { d, w: x - track * size, xh: f.xHeight * s, asc: bb.maxY * s, desc: -bb.minY * s };
}
const f2 = (n) => +n.toFixed(2);

// ---------- palettes sampled from the references ----------
export const PAL = {
  macro: { nome: 'Folha macro', ref: 'foto 1', cores: ['#06140C', '#1D3615', '#415933', '#8FA67A', '#E9EDE0'] },
  eco: { nome: 'Verde ECO', ref: 'ECO', cores: ['#2F4F27', '#3F6B32', '#659455', '#A9C79A', '#F2F4EE'] },
  rosa: { nome: 'Rosa estrela', ref: 'estrela', cores: ['#10240F', '#1D3615', '#E679A9', '#F4CAE0', '#FBF3F7'] },
  salvia: { nome: 'Sálvia', ref: 'grade', cores: ['#0F1811', '#203521', '#46583E', '#729890', '#CDD8D4'] },
  terra: { nome: 'Terra e folha', ref: 'corpo/mente', cores: ['#2B1D14', '#6B4A35', '#344527', '#C9B79C', '#EFE6D8'] },
};

// ---------- leaf silhouettes (horizontal, base at left x=-W/2, tip at right) ----------
// each returns a closed path in a box ~ 800×(2h); h = half height
export const LEAVES = {
  amêndoa: (L = 800, h = 230) => `M${-L / 2},0 C${-L / 4},${-h * 1.3} ${L / 4},${-h * 1.1} ${L / 2},0 C${L / 4},${h * 1.1} ${-L / 4},${h * 1.3} ${-L / 2},0 Z`,
  oval: (L = 800, h = 270) => `M${-L / 2},0 C${-L / 2},${-h * 1.35} ${L * 0.3},${-h * 1.25} ${L / 2},0 C${L * 0.3},${h * 1.25} ${-L / 2},${h * 1.35} ${-L / 2},0 Z`,
  lanceolada: (L = 840, h = 170) => `M${-L / 2},0 C${-L * 0.2},${-h * 1.6} ${L * 0.1},${-h * 1.1} ${L / 2},${-h * 0.25} C${L * 0.1},${h * 1.0} ${-L * 0.2},${h * 1.5} ${-L / 2},0 Z`,
  'ponta curva': (L = 800, h = 240) => `M${-L / 2},0 C${-L * 0.3},${-h * 1.4} ${L * 0.25},${-h * 1.3} ${L * 0.38},${-h * 0.35} Q${L * 0.45},${-h * 0.05} ${L / 2},${-h * 0.45} Q${L * 0.42},${h * 0.35} ${L * 0.25},${h * 0.75} C${0},${h * 1.25} ${-L * 0.3},${h * 1.2} ${-L / 2},0 Z`,
  'ECO (assimétrica)': (L = 820, h = 250) => `M${-L / 2},${h * 0.1} C${-L * 0.42},${-h * 1.2} ${L * 0.1},${-h * 1.05} ${L / 2},${-h * 1.1} C${L * 0.42},${h * 0.2} ${L * 0.05},${h * 1.25} ${-L / 2},${h * 0.1} Z`,
};

export const svgBox = (inner, w, h, bg, vb) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${vb || `${-w / 2} ${-h / 2} ${w} ${h}`}">${bg ? `<rect x="-5000" y="-5000" width="10000" height="10000" fill="${bg}"/>` : ''}${inner}</svg>`;
let uid = 0;

// ---------- concepts: "dev" as a leaf ----------
// K1 — the letters ARE the leaf: heavy "dev" stretched to overflow, clipped by the leaf silhouette (ECO idea)
export function k1(fontKey, leafKey, c, { stretch = 1.55, size = 400, stem = true, two = false } = {}) {
  const t = text(FONTS[fontKey], 'dev', size, -0.02), id = `k1_${uid++}`;
  const leaf = LEAVES[leafKey]();
  const sx = 860 / t.w; // fill the leaf length
  const yMid = -(t.xh / 2);
  const glyphs = `<g transform="translate(-430 0) scale(${f2(sx)} ${f2(stretch)}) translate(0 ${f2(-yMid)})"><path d="${t.d}"/></g>`;
  return `<defs><clipPath id="${id}"><path d="${leaf}"/></clipPath></defs>
    ${stem ? `<path d="M-400,10 Q-470,30 -540,10" fill="none" stroke="${c.leaf}" stroke-width="30" stroke-linecap="round"/>` : ''}
    <g clip-path="url(#${id})" fill="${c.leaf}">${glyphs}</g>
    ${two ? `<g clip-path="url(#${id})" fill="${c.leaf2}"><g transform="translate(-430 0) scale(${f2(sx)} ${f2(stretch)}) translate(0 ${f2(-yMid)})"><path d="${text(FONTS[fontKey], 'd', size, -0.02).d}" fill="none"/></g></g>` : ''}`;
}

// K2 — solid leaf with "dev" cut out of it (knockout), letters kissing the edges
export function k2(fontKey, leafKey, c, { size = 300, dy = 0 } = {}) {
  const t = text(FONTS[fontKey], 'dev', size, -0.01), id = `k2_${uid++}`, m = `m_${uid++}`;
  const leaf = LEAVES[leafKey]();
  return `<defs><mask id="${m}"><path d="${leaf}" fill="#fff"/><g transform="translate(${f2(-t.w / 2 + 20)} ${f2(t.xh / 2 + dy)})"><path d="${t.d}" fill="#000"/></g></mask></defs>
    <path d="M-400,0 Q-470,22 -540,4" fill="none" stroke="${c.leaf}" stroke-width="30" stroke-linecap="round"/>
    <rect x="-500" y="-400" width="1000" height="800" fill="${c.leaf}" mask="url(#${m})"/>
    <path d="M-330,0 L330,0" stroke="${c.bg}" stroke-width="0" />`;
}

// K3 — letters made of leaves (monoline): d = leaf bowl on a stem, e = leaf with midrib crossbar, v = sprout
export function k3(c, { sw = 30 } = {}) {
  const st = `fill="none" stroke="${c.leaf}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"`;
  // d: lens-shaped bowl against the stem, stem rising into the ascender with a tiny leaf on top
  const d = `<g transform="translate(-300 0)">
      <path d="M60,-120 C-60,-150 -150,-40 -120,50 C-95,130 10,140 60,110" ${st}/>
      <path d="M60,150 L60,-300" ${st}/>
      <path d="M60,-300 C110,-330 150,-300 170,-260 C120,-250 80,-260 60,-300 Z" fill="${c.leaf2}" stroke="none"/></g>`;
  // e: leaf whose midrib is the crossbar; aperture opens bottom-right and curls
  const e = `<g transform="translate(0 0)">
      <path d="M-120,0 L120,0 C120,-90 60,-140 0,-140 C-80,-140 -130,-70 -130,0 C-130,90 -60,145 20,140 C70,137 105,115 125,85" ${st}/></g>`;
  // v: two leaves meeting at the base, a sprout
  const v = `<g transform="translate(290 0)">
      <path d="M0,140 C-40,40 -110,-60 -150,-130 C-60,-120 -10,-40 0,140 Z" fill="${c.leaf}"/>
      <path d="M0,140 C30,40 90,-50 150,-140 C50,-125 5,-40 0,140 Z" fill="${c.leaf2}"/></g>`;
  return d + e + v;
}

// K4 — monogram: a "d" whose bowl is a solid leaf and whose ascender is the stem
export function k4(c) {
  return `<path d="M120,-330 L120,250" fill="none" stroke="${c.leaf}" stroke-width="70" stroke-linecap="round"/>
    <path d="M120,-40 C40,-170 -200,-150 -250,30 C-280,140 -170,250 -30,250 C40,250 95,230 120,200 Z" fill="${c.leaf}"/>
    <path d="M110,-30 C10,40 -90,110 -200,150" fill="none" stroke="${c.bg}" stroke-width="22" stroke-linecap="round"/>
    <path d="M120,-330 C200,-400 300,-380 330,-300 C250,-270 170,-280 120,-330 Z" fill="${c.leaf2}"/>`;
}

// K5 — monoline leaf (ref 1) whose inner curl is an "e" and whose stem tail forms the tail of "v"
export function k5(c, { sw = 26 } = {}) {
  const st = `fill="none" stroke="${c.leaf}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"`;
  return `<path d="M0,330 C-260,180 -250,-150 0,-360 C250,-150 260,150 70,300" ${st}/>
    <path d="M0,330 C70,320 150,260 200,170" ${st}/>
    <path d="M-80,80 L90,80 C95,10 50,-40 -5,-40 C-70,-40 -110,15 -105,80 C-100,150 -40,190 25,185 C55,182 80,170 95,150" ${st}/>`;
}

// ---------- render (only when run directly) ----------
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
// ---------- render ----------
const css = `@font-face{font-family:GS;src:url(data:font/woff2;base64,${b64Font('GeneralSans-600.woff2')});font-weight:600}
  @font-face{font-family:GS;src:url(data:font/woff2;base64,${b64Font('GeneralSans-400.woff2')});font-weight:400}
  body{margin:0;font-family:GS;background:#121512;color:#E6EBE2}
  h1{font-size:46px;font-weight:600;margin:0 0 6px} h2{font-size:28px;font-weight:600;margin:46px 0 6px} .s{color:#8E9A8B;font-size:18px;margin:0 0 18px}
  .row{display:flex;gap:18px;flex-wrap:wrap} .cap{font-size:15px;color:#A9B3A5;margin-top:8px}`;
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const page = await browser.newPage();
async function shoot(html, w, file) {
  await page.setViewport({ width: w, height: 600 });
  await page.setContent(`<html><head><style>${css}</style></head><body>${html}</body></html>`, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: file, fullPage: true });
}

const C = { bg: '#E9EDE0', leaf: '#1D3615', leaf2: '#659455' };
const CD = { bg: '#0F1F12', leaf: '#E9EDE0', leaf2: '#8FA67A' };
const tile = (inner, cap, bg, w = 300, h = 240, vb = '-500 -400 1000 800') => `<div><div style="border-radius:16px;overflow:hidden">${svgBox(inner, w, h, bg, vb)}</div><div class="cap">${cap}</div></div>`;

// board 1: colour · curves · type · blending
const cores = Object.values(PAL).map((p) => `<div style="width:330px"><div style="display:flex;height:120px;border-radius:14px;overflow:hidden">${p.cores.map((h) => `<div style="flex:1;background:${h}"></div>`).join('')}</div>
  <div class="cap"><b style="color:#E6EBE2">${p.nome}</b> · da ref. ${p.ref}<br>${p.cores.join(' ')}</div></div>`).join('');
const curvas = Object.entries(LEAVES).map(([k, fn]) => tile(`<path d="${fn()}" fill="${C.leaf}"/><path d="M-400,0 L400,0" stroke="${C.bg}" stroke-width="10" opacity=".5"/>`, k, C.bg)).join('');
const tipos = Object.entries(FONTS).map(([k, f]) => { const t = text(f, 'dev', 220); return tile(`<g transform="translate(${f2(-t.w / 2)} ${f2(t.xh / 2)})"><path d="${t.d}" fill="${C.leaf}"/></g>`, k, C.bg); }).join('');
const blend = [
  [k1('Baloo 2 · 800', 'amêndoa', C, { stem: false }), 'recorte: letras cortadas pela folha'],
  [k2('Baloo 2 · 800', 'oval', C, { size: 260 }), 'vazado: letras furadas na folha'],
  [`<path d="${LEAVES.amêndoa()}" fill="${C.leaf2}" opacity=".85"/><g style="mix-blend-mode:multiply"><g transform="translate(-215 70)"><path d="${text(FONTS['Bricolage · 800'], 'dev', 260).d}" fill="${C.leaf}" opacity=".9"/></g></g>`, 'sobreposição: duas camadas que se misturam'],
  [`<g transform="translate(-260 90)"><path d="${text(FONTS['Outfit · 200'], 'dev', 300).d}" fill="${C.leaf}"/></g><path d="M-75,-130 C-40,-230 60,-240 110,-200 C40,-150 -20,-140 -75,-130 Z" fill="${C.leaf2}"/>`, 'folha que brota da letra (ref. Aura)'],
  [k5(C), 'traço único: folha com "e" dentro (ref. 1)'],
].map(([s, cap]) => tile(s, cap, C.bg)).join('');

await shoot(`<div style="padding:50px;width:1700px">
  <h1>dev em folha · estudo</h1><p class="s">Cores tiradas das suas referências, curvas de folha, tipografia e formas de mesclar letra com folha.</p>
  <h2>Cores</h2><p class="s">Amostradas das imagens que você mandou. A dupla verde profundo + rosa da estrela é a mais inesperada.</p><div class="row">${cores}</div>
  <h2>Curvas da folha</h2><p class="s">A silhueta define o tom: amêndoa é neutra, oval é amigável, lanceolada é elegante, ponta curva tem movimento.</p><div class="row">${curvas}</div>
  <h2>Tipografia do "dev"</h2><p class="s">Pesada e arredondada (Baloo) mistura melhor com a folha. Serifa macia (Fraunces) traz o lado orgânico. Mono lembra código.</p><div class="row">${tipos}</div>
  <h2>Mesclagem</h2><p class="s">Cinco jeitos de juntar letra e folha.</p><div class="row">${blend}</div></div>`, 1800, path.join(OUT, 'estudo.png'));

// board 2: concepts, each on light and dark
const CONCEPTS = {
  'A · letras-folha Baloo': (c) => k1('Baloo 2 · 800', 'amêndoa', c),
  'B · letras-folha Fraunces': (c) => k1('Fraunces · 900', 'ECO (assimétrica)', c, { stretch: 1.45 }),
  'C · letras-folha Bricolage': (c) => k1('Bricolage · 800', 'ponta curva', c, { stretch: 1.5 }),
  'D · folha vazada': (c) => k2('Baloo 2 · 800', 'oval', c, { size: 270 }),
  'E · cada letra uma folha': (c) => k3(c),
  'F · monograma d-folha': (c) => `<g transform="scale(.95)">${k4(c)}</g>`,
};
const conc = Object.entries(CONCEPTS).map(([k, fn]) => `<div style="width:540px"><div style="display:flex;gap:10px">
    <div style="border-radius:16px;overflow:hidden">${svgBox(fn(C), 265, 265, C.bg, '-520 -520 1040 1040')}</div>
    <div style="border-radius:16px;overflow:hidden">${svgBox(fn(CD), 265, 265, CD.bg, '-520 -520 1040 1040')}</div></div>
    <div class="cap" style="font-size:19px;color:#E6EBE2">${k}</div>
    <div style="display:flex;gap:10px;align-items:center;margin-top:6px">${[64, 32].map((s) => `<div style="width:${s}px;height:${s}px;border-radius:50%;overflow:hidden">${svgBox(fn(CD), s, s, CD.bg, '-560 -560 1120 1120')}</div>`).join('')}<span class="cap" style="margin:0">64 / 32 px</span></div></div>`).join('');
await shoot(`<div style="padding:50px;width:1700px"><h1>dev em folha · conceitos</h1><p class="s">Primeiras tentativas. Cada uma em fundo claro e escuro, e pequena.</p><div class="row" style="gap:30px 40px">${conc}</div></div>`, 1800, path.join(OUT, 'conceitos.png'));
for (const [k, fn] of Object.entries(CONCEPTS)) fs.writeFileSync(path.join(OUT, `${k.split(' · ')[0]}.svg`), svgBox(fn(C), 1040, 1040, C.bg, '-520 -520 1040 1040'));
await browser.close();
console.log('ok →', OUT);
}

// ---------- round 2: letters fill the leaf top to bottom, tight gaps, middle letter in a second shade ----------
export function glyphRun(f, str, size, track) {
  const r = f.layout(str), s = size / f.unitsPerEm;
  let x = 0;
  const gs = r.glyphs.map((g, i) => { const d = g.path.scale(s, -s).translate(x, 0).toSVG(); x += r.positions[i].xAdvance * s + track * size; return d; });
  return { gs, w: x - track * size, xh: f.xHeight * s };
}
export function k1b(fontKey, c, { L = 820, h = 250, leaf = 'amêndoa', track = -0.05, fill = 1.08, shade = 1, stem = true } = {}) {
  const t = glyphRun(FONTS[fontKey], 'dev', 400, track), id = `k1b_${uid++}`;
  const sx = L / t.w, sy = (2 * h * fill) / t.xh;
  const leafPath = LEAVES[leaf](L, h);
  const g = t.gs.map((d, i) => `<path d="${d}" fill="${i === shade ? c.leaf2 : c.leaf}"/>`).join('');
  return `<defs><clipPath id="${id}"><path d="${leafPath}"/></clipPath></defs>
    ${stem ? `<path d="M${-L / 2 + 30},6 Q${-L / 2 - 40},26 ${-L / 2 - 100},6" fill="none" stroke="${c.leaf}" stroke-width="28" stroke-linecap="round"/>` : ''}
    <g clip-path="url(#${id})"><g transform="translate(${-L / 2} 0) scale(${f2(sx)} ${f2(sy)}) translate(0 ${f2(t.xh / 2)})">${g}</g></g>`;
}
