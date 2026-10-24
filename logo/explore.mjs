// node explore.mjs → out/explore.png: every candidate mark big, on dark and light, and at 96/48/24 px
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { MARKS, DARK, LIGHT, svg } from './marks.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
fs.mkdirSync(path.join(ROOT, 'out'), { recursive: true });

const col = (name, fn) => `<div style="display:flex;flex-direction:column;align-items:center;gap:14px;width:300px">
  <div style="font:600 22px system-ui;color:#ddd">${name}</div>
  ${svg(fn(DARK), DARK, 280)}
  ${svg(fn(LIGHT), LIGHT, 280)}
  <div style="display:flex;gap:14px;align-items:center;background:#000;padding:12px;border-radius:10px">
    ${[96, 48, 24].map((s) => `<div style="width:${s}px;height:${s}px;border-radius:50%;overflow:hidden">${svg(fn(DARK), DARK, s)}</div>`).join('')}
  </div></div>`;

const html = `<body style="margin:0;background:#2a2a2a;padding:24px;display:flex;gap:16px">${Object.entries(MARKS).map(([k, fn]) => col(k, fn)).join('')}</body>`;
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const p = await b.newPage();
await p.setViewport({ width: 48 + Object.keys(MARKS).length * 316, height: 900 });
await p.setContent(html);
await p.screenshot({ path: path.join(ROOT, 'out/explore.png'), fullPage: true });
await b.close();
console.log('out/explore.png');
