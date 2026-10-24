// node dev_round2.mjs → out/naturezadigital/dev-folha/rodada2.png: letters that fill the leaf (ECO idea), refined
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';
import { b64Font } from './nd_lib.mjs';
import { OUT, svgBox, k1b, k3 } from './dev_folha.mjs';

const C = { bg: '#E9EDE0', leaf: '#1D3615', leaf2: '#659455' };
const CD = { bg: '#0F1F12', leaf: '#E9EDE0', leaf2: '#8FA67A' };
const V = {
  'A1 Baloo amêndoa': (c) => k1b('Baloo 2 · 800', c),
  'A2 Baloo oval': (c) => k1b('Baloo 2 · 800', c, { leaf: 'oval', h: 270 }),
  'A3 Baloo ECO': (c) => k1b('Baloo 2 · 800', c, { leaf: 'ECO (assimétrica)', h: 250, fill: 1.15 }),
  'A4 Bricolage amêndoa': (c) => k1b('Bricolage · 800', c, { track: -0.06 }),
  'A5 Fraunces amêndoa': (c) => k1b('Fraunces · 900', c, { track: -0.06, fill: 1.0 }),
  'A6 Baloo ponta curva': (c) => k1b('Baloo 2 · 800', c, { leaf: 'ponta curva', h: 250 }),
  'E1 cada letra uma folha': (c) => k3(c),
  'E2 cada letra uma folha · grosso': (c) => k3(c, { sw: 46 }),
};
const css = `@font-face{font-family:GS;src:url(data:font/woff2;base64,${b64Font('GeneralSans-600.woff2')});font-weight:600}
 body{margin:0;font-family:GS;background:#121512;color:#E6EBE2}.cap{font-size:19px;margin-top:8px}`;
const cards = Object.entries(V).map(([k, fn]) => `<div style="width:400px"><div style="display:flex;flex-direction:column;gap:8px">
  <div style="border-radius:14px;overflow:hidden">${svgBox(fn(C), 400, 240, C.bg, '-560 -340 1120 680')}</div>
  <div style="border-radius:14px;overflow:hidden">${svgBox(fn(CD), 400, 240, CD.bg, '-560 -340 1120 680')}</div></div><div class="cap">${k}</div>
  <div style="display:flex;gap:10px;margin-top:6px">${[120, 60].map((w) => `<div style="border-radius:8px;overflow:hidden">${svgBox(fn(CD), w, w * 0.6, CD.bg, '-560 -340 1120 680')}</div>`).join('')}</div></div>`).join('');
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const p = await b.newPage(); await p.setViewport({ width: 1820, height: 600 });
await p.setContent(`<html><head><style>${css}</style></head><body><div style="padding:40px;display:flex;flex-wrap:wrap;gap:30px">${cards}</div></body></html>`, { waitUntil: 'load' });
await p.evaluate(() => document.fonts.ready);
await p.screenshot({ path: path.join(OUT, 'rodada2.png'), fullPage: true }); await b.close();
