// node paletas.mjs → out/naturezadigital/paletas/: one card per palette, estudo.png (all cards), tons.png (shade ramps)
// No pure black or white: darks are deep tinted colours, lights are tinted creams.
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';
import { leafFinal, leafSmall } from './marks_nd.mjs';
import { ROOT, symbolSvg, lockupH, doc, b64Font } from './nd_lib.mjs';

const OUT = path.join(ROOT, 'out/naturezadigital/paletas');
fs.mkdirSync(OUT, { recursive: true });

// bg = fundo, ink = folha lisa + cabo + nome, ac = pixels + pingos do i
const PALETAS = [
  { id: '01', nome: 'Noite roxa', grupo: 'escura', bg: '#1D1433', ink: '#EADFFF', ac: '#3EE08F' },
  { id: '02', nome: 'Mata fechada', grupo: 'escura', bg: '#10291C', ink: '#F4E9D8', ac: '#FF8A3D' },
  { id: '03', nome: 'Ameixa e laranja', grupo: 'escura', bg: '#2A1238', ink: '#FFD7BF', ac: '#FF7A2F' },
  { id: '04', nome: 'Petróleo', grupo: 'escura', bg: '#0E2A30', ink: '#DDF3EC', ac: '#FFA552' },
  { id: '05', nome: 'Musgo e lilás', grupo: 'escura', bg: '#24351F', ink: '#EEF2DF', ac: '#B89CFF' },
  { id: '06', nome: 'Lilás', grupo: 'clara', bg: '#E7DEFF', ink: '#2C1A4D', ac: '#0B7A45' },
  { id: '07', nome: 'Menta', grupo: 'clara', bg: '#D8F3E3', ink: '#173B2A', ac: '#7A4DFF' },
  { id: '08', nome: 'Pêssego', grupo: 'clara', bg: '#FFE1CF', ink: '#3B1E33', ac: '#0E7A44' },
  { id: '09', nome: 'Lavanda e terracota', grupo: 'clara', bg: '#DDD2FA', ink: '#3A1A2E', ac: '#B23A12' },
  { id: '10', nome: 'Roxo elétrico', grupo: 'vibrante', bg: '#5A2DF4', ink: '#F1ECFF', ac: '#B8FF5C' },
  { id: '11', nome: 'Laranja e ameixa', grupo: 'vibrante', bg: '#D24E1A', ink: '#2A1238', ac: '#FFF1C9' },
  { id: '12', nome: 'Verde folha', grupo: 'vibrante', bg: '#137A43', ink: '#F4EFFF', ac: '#FFB547' },
  // tom sobre tom: one hue, three shades (fundo 900–950, folha 100–200, pixels 300–400)
  { id: '13', nome: 'Roxo tom sobre tom', grupo: 'tom sobre tom', bg: '#24103F', ink: '#D9CBFE', ac: '#A27BF4' },
  { id: '14', nome: 'Verde tom sobre tom', grupo: 'tom sobre tom', bg: '#0C2E1C', ink: '#C9F5DA', ac: '#4BDA80' },
  { id: '15', nome: 'Laranja tom sobre tom', grupo: 'tom sobre tom', bg: '#4A1C08', ink: '#FEE1D3', ac: '#FF9F6C' },
];

// WCAG contrast ratio
const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const nota = (r) => (r >= 7 ? 'ótimo' : r >= 4.5 ? 'bom' : r >= 3 ? 'só para formas grandes' : 'fraco');

// ---------- shade ramps in OKLCH (perceptually even steps) ----------
function oklchToHex(L, C, h) {
  const a = C * Math.cos((h * Math.PI) / 180), b = C * Math.sin((h * Math.PI) / 180);
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b, m_ = L - 0.1055613458 * a - 0.0638541728 * b, s_ = L - 0.0894841775 * a - 1.291485548 * b;
  const [l, m, s] = [l_ ** 3, m_ ** 3, s_ ** 3];
  const lin = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
  const srgb = lin.map((v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055));
  if (srgb.some((v) => v < -0.001 || v > 1.001)) return null;
  return '#' + srgb.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
}
function ramp(h, cMax) {
  const steps = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
  const Ls = [0.97, 0.93, 0.87, 0.79, 0.71, 0.63, 0.55, 0.46, 0.37, 0.28, 0.21];
  return steps.map((step, i) => {
    let C = cMax * Math.sin(Math.PI * (0.08 + 0.84 * (1 - Math.abs(Ls[i] - 0.6) / 0.6))) ** 0.6, hex = null;
    while (!(hex = oklchToHex(Ls[i], C, h)) && C > 0) C -= 0.004; // pull chroma back into sRGB
    return { step, hex };
  });
}
const RAMPS = [
  { nome: 'Roxo', h: 298, c: 0.2 },
  { nome: 'Verde', h: 152, c: 0.19 },
  { nome: 'Laranja', h: 48, c: 0.19 },
  { nome: 'Petróleo', h: 205, c: 0.1 },
  { nome: 'Creme quente', h: 70, c: 0.035 },
];

// ---------- render ----------
const fontCss = `@font-face{font-family:GS;src:url(data:font/woff2;base64,${b64Font('GeneralSans-600.woff2')});font-weight:600}
  @font-face{font-family:GS;src:url(data:font/woff2;base64,${b64Font('GeneralSans-400.woff2')});font-weight:400}
  body{margin:0;font-family:GS}`;
const fit = (s, w, h) => s.replace('<svg ', `<svg style="width:${w}px;height:${h}px;display:block" preserveAspectRatio="xMidYMid meet" `);
const D = { bold: leafFinal };

function card(p) {
  const rText = ratio(p.ink, p.bg), rPx = ratio(p.ac, p.bg);
  const chip = (hex, papel) => `<div style="display:flex;align-items:center;gap:12px">
      <div style="width:44px;height:44px;border-radius:10px;background:${hex};box-shadow:inset 0 0 0 2px rgba(127,127,127,.25)"></div>
      <div><div style="font-size:17px;font-weight:600">${hex}</div><div style="font-size:14px;opacity:.65">${papel}</div></div></div>`;
  return `<div style="width:860px;height:520px;position:relative;border-radius:24px;overflow:hidden;background:#232220;color:#E9E6DE">
    <div style="position:absolute;left:0;top:0;width:520px;height:520px;background:${p.bg}">${fit(symbolSvg(leafFinal(p), p, false, 1000, 0.86), 520, 520)}</div>
    <div style="position:absolute;left:540px;top:26px;font-size:15px;opacity:.6;letter-spacing:.06em">${p.id} · ${p.grupo.toUpperCase()}</div>
    <div style="position:absolute;left:540px;top:48px;width:215px;font-size:28px;line-height:1.08;font-weight:600">${p.nome}</div>
    <div style="position:absolute;left:540px;top:124px;width:300px;height:96px;border-radius:14px;background:${p.bg};display:flex;align-items:center;justify-content:center">${fit(lockupH(D, p, false), 270, 70)}</div>
    <div style="position:absolute;left:540px;top:244px;display:flex;flex-direction:column;gap:12px">
      ${chip(p.bg, 'fundo')}${chip(p.ink, 'folha, cabo e nome')}${chip(p.ac, 'pixels')}</div>
    <div style="position:absolute;left:540px;top:446px;font-size:14px;line-height:1.55;opacity:.8">
      nome × fundo: <b>${rText.toFixed(1)}:1</b> ${nota(rText)}<br>pixels × fundo: <b>${rPx.toFixed(1)}:1</b> ${nota(rPx)}</div>
    <div style="position:absolute;left:770px;top:26px;width:64px;height:64px;border-radius:50%;overflow:hidden;box-shadow:0 0 0 2px #444">${fit(symbolSvg(leafSmall(p), p, true, 1000, 0.8), 64, 64)}</div>
  </div>`;
}

const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const page = await browser.newPage();
async function shoot(html, w, h, file) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  await page.setContent(`<html><head><style>${fontCss}</style></head><body>${html}</body></html>`, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: file, fullPage: true });
}

for (const p of PALETAS) await shoot(card(p), 860, 520, path.join(OUT, `${p.id}_${p.nome.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '-')}.png`));

const grid = `<div style="background:#141413;padding:40px;width:${3 * 860 + 2 * 24}px">
  <div style="color:#E9E6DE;font-size:44px;font-weight:600;margin-bottom:6px">Natureza Digital · estudo de paletas</div>
  <div style="color:#8C8A82;font-size:20px;margin-bottom:32px">Sem preto nem branco puros. Fundo, folha/nome e pixels em 15 combinações de roxo, verde e laranja, incluindo tom sobre tom.</div>
  <div style="display:grid;grid-template-columns:repeat(3,860px);gap:24px">${PALETAS.map(card).join('')}</div></div>`;
await shoot(grid, 3 * 860 + 2 * 24 + 80, 400, path.join(OUT, 'estudo.png'));

const ramps = RAMPS.map((r) => ({ ...r, tons: ramp(r.h, r.c) }));
const tons = `<div style="background:#1A1918;padding:40px;width:1700px;color:#E9E6DE">
  <div style="font-size:40px;font-weight:600;margin-bottom:6px">Escalas de tons</div>
  <div style="color:#8C8A82;font-size:19px;margin-bottom:30px">Do 50 (mais claro) ao 950 (mais escuro), em passos perceptualmente iguais (OKLCH). É daqui que saem fundos, folhas e pixels.</div>
  ${ramps.map((r) => `<div style="display:flex;align-items:center;gap:10px;margin-bottom:14px">
    <div style="width:150px;font-size:22px;font-weight:600">${r.nome}</div>
    ${r.tons.map((t) => `<div style="width:128px"><div style="height:84px;border-radius:10px;background:${t.hex}"></div>
      <div style="font-size:13px;margin-top:6px;opacity:.85">${t.step} · ${t.hex}</div></div>`).join('')}</div>`).join('')}</div>`;
await shoot(tons, 1780, 400, path.join(OUT, 'tons.png'));
fs.writeFileSync(path.join(OUT, 'paletas.json'), JSON.stringify({ paletas: PALETAS, tons: ramps.map(({ nome, tons }) => ({ nome, tons })) }, null, 2));
await browser.close();
console.log('ok →', OUT);
