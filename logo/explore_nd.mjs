// node explore_nd.mjs → out/naturezadigital/explore.png
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { ND_MARKS } from './marks_nd.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DARK = { bg: '#141413', ink: '#F0EEE6', ac: '#22C55E' }, LIGHT = { bg: '#F0EEE6', ink: '#141413', ac: '#16A34A' };
const svg = (inner, c, s, k = 0.86) => `<svg width="${s}" height="${s}" viewBox="-500 -500 1000 1000"><rect x="-500" y="-500" width="1000" height="1000" fill="${c.bg}"/><g transform="scale(${k})">${inner}</g></svg>`;
const col = (k, fn) => `<div style="display:flex;flex-direction:column;align-items:center;gap:14px;width:300px">
  <div style="font:600 24px system-ui;color:#ddd">${k}</div>${svg(fn(DARK), DARK, 280)}${svg(fn(LIGHT), LIGHT, 280)}
  <div style="display:flex;gap:14px;align-items:center;background:#000;padding:12px;border-radius:10px">${[96, 48, 24].map((s) => `<div style="width:${s}px;height:${s}px;border-radius:50%;overflow:hidden">${svg(fn(DARK), DARK, s, 0.8)}</div>`).join('')}</div></div>`;
const out = path.join(ROOT, 'out/naturezadigital'); fs.mkdirSync(out, { recursive: true });
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const p = await b.newPage();
await p.setViewport({ width: 48 + Object.keys(ND_MARKS).length * 316, height: 900 });
await p.setContent(`<body style="margin:0;background:#2a2a2a;padding:24px;display:flex;gap:16px">${Object.entries(ND_MARKS).map(([k, fn]) => col(k, fn)).join('')}</body>`);
await p.screenshot({ path: path.join(out, 'explore.png'), fullPage: true });
await b.close();
