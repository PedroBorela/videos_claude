// node build_nd.mjs → out/naturezadigital/<direção>/ SVG + PNG kit and prancha.png
// Natureza Digital (@naturezadigital.dev): same two symbols as the Pedro Borela kit, green accent,
// wordmark = "natureza" in General Sans (organic) + "digital" in JetBrains Mono (code) with pixel i-dots.
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';
import { leafFinal, leafSmall } from './marks_nd.mjs';
import { ROOT, VC, JBR, run, wordmark, sym, doc, symbolSvg, lockupH } from './nd_lib.mjs';

// the site's green on dark; a deeper green of the same family on light, for contrast
const DARK = { bg: '#141413', ink: '#F0EEE6', ac: '#22C55E', mute: '#8C8A82' };
const LIGHT = { bg: '#F0EEE6', ink: '#141413', ac: '#16A34A', mute: '#77746C' };

const DIRS = {
  'folha-pixel': {
    mark: leafFinal,
    bold: leafFinal,
    small: leafSmall,
    nome: 'Folha pixel',
    ideia: ['Metade da folha é curva, metade é pixel.', 'A natureza virando digital, num desenho só.'],
  },
};

// stacked: symbol, wordmark, handle
function lockupV(D, c, bg) {
  const S = 640, wm = wordmark(200, c), h = run(JBR, '@naturezadigital.dev', 54, -0.01);
  const pad = 90, W = Math.max(S, wm.w, h.w) + pad * 2;
  const y1 = pad + S + 90 + wm.asc, y2 = y1 + 90 + h.cap;
  return doc(W, y2 + pad, sym(D.bold(c), (W - S) / 2, pad, S)
    + `<g transform="translate(${((W - wm.w) / 2).toFixed(2)} ${y1.toFixed(2)})">${wm.body}</g>`
    + `<path d="${h.d}" fill="${c.mute}" transform="translate(${((W - h.w) / 2).toFixed(2)} ${y2.toFixed(2)})"/>`, bg && c.bg);
}

// wordmark alone (for places where the symbol is already shown, e.g. next to the IG avatar)
const wordOnly = (c, bg, dev) => { const wm = wordmark(250, c, { dev }), pad = 60; return doc(wm.w + pad * 2, wm.asc + pad * 2 + 20, `<g transform="translate(${pad} ${pad + wm.asc})">${wm.body}</g>`, bg && c.bg); };

const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const page = await browser.newPage();
// the board loads fonts from about:blank, which can't read file:// — inline them
const b64 = (name) => fs.readFileSync(path.join(VC, 'borela_promo/fonts', name)).toString('base64');
const dims = (s) => s.match(/width="([\d.]+)" height="([\d.]+)"/).slice(1).map(Number);
async function png(svgText, file, w, h, transparent = false) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  await page.setContent(`<html><body style="margin:0;background:transparent">${svgText.replace('<svg ', `<svg style="display:block;width:${w}px;height:${h}px" `)}</body></html>`);
  await page.screenshot({ path: file, omitBackground: transparent, clip: { x: 0, y: 0, width: w, height: h } });
}

for (const [dir, D] of Object.entries(DIRS)) {
  const out = path.join(ROOT, 'out', 'naturezadigital', dir);
  fs.mkdirSync(out, { recursive: true });
  const files = {
    'simbolo_escuro.svg': symbolSvg(D.mark(DARK), DARK, true),
    'simbolo_claro.svg': symbolSvg(D.mark(LIGHT), LIGHT, true),
    'simbolo_transparente_p-fundo-escuro.svg': symbolSvg(D.mark(DARK), DARK, false),
    'simbolo_transparente_p-fundo-claro.svg': symbolSvg(D.mark(LIGHT), LIGHT, false),
    'simbolo_pequeno.svg': symbolSvg(D.small(DARK), DARK, true),
    'logo_horizontal_escuro.svg': lockupH(D, DARK, true),
    'logo_horizontal_claro.svg': lockupH(D, LIGHT, true),
    'logo_horizontal_dev_escuro.svg': lockupH(D, DARK, true, true),
    'logo_empilhada_escuro.svg': lockupV(D, DARK, true),
    'logo_empilhada_claro.svg': lockupV(D, LIGHT, true),
    'nome_escuro.svg': wordOnly(DARK, true, false),
    'nome_claro.svg': wordOnly(LIGHT, true, false),
    'foto_perfil.svg': symbolSvg(D.mark(DARK), DARK, true, 1080, 0.72),
  };
  for (const [name, s] of Object.entries(files)) {
    fs.writeFileSync(path.join(out, name), s);
    const [w, h] = dims(s), k = w > 1500 ? 1 : 2;
    await png(s, path.join(out, name.replace('.svg', '.png')), Math.round(w * (name.startsWith('simbolo') || name.startsWith('foto') ? 1 : k)), Math.round(h * (name.startsWith('simbolo') || name.startsWith('foto') ? 1 : k)), name.includes('transparente'));
  }
  for (const s of [16, 32, 48]) await png(symbolSvg(D.small(DARK), DARK, true, s, 0.94), path.join(out, `favicon_${s}.png`), s, s);

  // board 1920×1080: big symbol + idea | lockups on light/dark | sizes + IG profile mock
  const fit = (s, x, y, mw, mh) => { const [w, h] = dims(s), k = Math.min(mw / w, mh / h); return `<div style="position:absolute;left:${x + (mw - w * k) / 2}px;top:${y + (mh - h * k) / 2}px;width:${w * k}px;height:${h * k}px">${s.replace('<svg ', '<svg style="width:100%;height:100%;display:block" ')}</div>`; };
  const t = (txt, x, y, size, color, weight = 600, fam = 'GS') => `<div style="position:absolute;left:${x}px;top:${y}px;font:${weight} ${size}px ${fam};color:${color};white-space:nowrap">${txt}</div>`;
  const sizes = [128, 64, 40, 24].map((s, i) => {
    const mk = s <= 40 ? D.small : s <= 64 ? D.bold : D.mark;
    return `<div style="position:absolute;left:${880 + i * 150}px;top:${905 - s / 2}px;width:${s}px;height:${s}px;border-radius:50%;overflow:hidden">${symbolSvg(mk(DARK), DARK, true, s, s <= 40 ? 0.92 : 0.82)}</div>${t(`${s} px`, 880 + i * 150, 995, 18, '#8C8A82', 400)}`;
  }).join('');
  const ig = `<div style="position:absolute;left:1500px;top:790px;width:350px;height:230px;font-family:system-ui;color:#f5f5f5">
      <div style="position:absolute;left:0;top:0;width:110px;height:110px;border-radius:50%;overflow:hidden;box-shadow:0 0 0 3px #333">${symbolSvg(D.mark(DARK), DARK, true, 110, 0.72)}</div>
      <div style="position:absolute;left:130px;top:28px;font-weight:600;font-size:22px">naturezadigital.dev</div>
      <div style="position:absolute;left:130px;top:62px;font-size:17px;color:#aaa">Natureza Digital</div>
      <div style="position:absolute;left:0;top:135px;font-size:17px;line-height:1.45;color:#ddd">Motion design e sites feitos em código.<br><span style="color:${DARK.ac}">● agenda aberta</span></div></div>`;
  const html = `<html><head><style>
      @font-face{font-family:GS;src:url(data:font/woff2;base64,${b64('GeneralSans-600.woff2')});font-weight:600}
      @font-face{font-family:GS;src:url(data:font/woff2;base64,${b64('GeneralSans-400.woff2')});font-weight:400}
    </style></head><body style="margin:0"><div style="position:relative;width:1920px;height:1080px;background:#0D0D0C;overflow:hidden">
    <div style="position:absolute;left:40px;top:40px;width:760px;height:1000px;border-radius:28px;background:${DARK.bg}"></div>
    ${fit(symbolSvg(D.mark(DARK), DARK, false), 100, 120, 640, 640)}
    ${t(D.nome, 100, 820, 60, DARK.ink)}${D.ideia.map((l, i) => t(l, 100, 910 + i * 42, 29, '#8C8A82', 400)).join('')}
    <div style="position:absolute;left:840px;top:40px;width:1040px;height:330px;border-radius:28px;background:${LIGHT.bg}"></div>
    <div style="position:absolute;left:840px;top:400px;width:1040px;height:330px;border-radius:28px;background:${DARK.bg}"></div>
    <div style="position:absolute;left:840px;top:760px;width:1040px;height:280px;border-radius:28px;background:${DARK.bg}"></div>
    ${fit(lockupH(D, LIGHT, false), 880, 75, 960, 260)}${fit(lockupH(D, DARK, false, true), 880, 435, 960, 260)}${sizes}${ig}
    </div></body></html>`;
  await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
  await page.setContent(html, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(out, 'prancha.png') });
  console.log(dir, 'ok');
}
await browser.close();
