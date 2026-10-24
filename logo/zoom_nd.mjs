// node zoom_nd.mjs "<expr>" → out/naturezadigital/zoom.png (one mark, 900px, dark + light)
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import * as M from './marks_nd.mjs';
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DARK = { bg: '#141413', ink: '#F0EEE6', ac: '#22C55E' }, LIGHT = { bg: '#F0EEE6', ink: '#141413', ac: '#16A34A' };
const fn = new Function('M', `return (c) => M.${process.argv[2]}`)(M);
const svg = (c) => `<svg width="900" height="900" viewBox="-500 -500 1000 1000"><rect x="-500" y="-500" width="1000" height="1000" fill="${c.bg}"/><g transform="scale(.86)">${fn(c)}</g></svg>`;
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const p = await b.newPage(); await p.setViewport({ width: 1800, height: 900 });
await p.setContent(`<body style="margin:0;display:flex">${svg(DARK)}${svg(LIGHT)}</body>`);
await p.screenshot({ path: path.join(ROOT, 'out/naturezadigital/zoom.png') }); await b.close();
