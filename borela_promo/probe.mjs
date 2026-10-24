// node probe.mjs page.html out.png [w h] — serve the folder, open a page, wait for window.ready, screenshot it.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const [, , pageName = 'probe.html', outName = 'out/probe.png', w = 1080, h = 1920] = process.argv;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.json': 'application/json' };
const srv = http.createServer((req, res) => {
  const u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const f = u.startsWith('/sysfonts/') ? path.join('C:/Windows/Fonts', path.basename(u)) : path.join(ROOT, u);
  fs.readFile(f, (err, data) => {
    if (err) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': types[path.extname(f).toLowerCase()] || 'application/octet-stream' });
    res.end(data);
  });
});
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--hide-scrollbars', '--use-angle=d3d11', '--enable-webgl', '--ignore-gpu-blocklist'] });
const pg = await browser.newPage();
await pg.setViewport({ width: +w, height: +h });
pg.on('pageerror', (e) => console.error('PAGE ERROR', e.message));
pg.on('console', (m) => console.log('console:', m.text()));
await pg.goto(`http://127.0.0.1:${srv.address().port}/${pageName}`, { waitUntil: 'load' });
await pg.evaluate(() => window.ready);
fs.writeFileSync(path.join(ROOT, outName), await pg.screenshot({ type: 'png' }));
await browser.close(); srv.close();
console.log('→', outName);
