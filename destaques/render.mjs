// node render.mjs  → out/<NN_destaque>/{capa.png, capa_quadrada.png, story_N.png} + out/contact.png + out/perfil.png
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ROOT, 'out');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const HL = [
  ['01_comece-aqui', 'comece', 'comece', 3],
  ['02_showreel', 'showreel', 'showreel', 2],
  ['03_conceitos', 'conceitos', 'conceitos', 2],
  ['04_bastidores', 'bastidores', 'bastidores', 3],
  ['05_pra-marcas', 'marcas', 'marcas', 4],
];

const types = { '.html': 'text/html', '.js': 'text/javascript', '.ttf': 'font/ttf', '.jpg': 'image/jpeg', '.png': 'image/png' };
const srv = http.createServer((req, res) => {
  const u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const f = u.startsWith('/sysfonts/') ? path.join('C:/Windows/Fonts', path.basename(u)) : path.join(ROOT, u === '/' ? 'index.html' : u);
  if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
}).listen(0);
const base = `http://127.0.0.1:${srv.address().port}/`;

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--force-color-profile=srgb'] });
const page = await browser.newPage();

async function shot(query, file, w, h) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  await page.goto(base + '?' + query, { waitUntil: 'networkidle0' });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.querySelectorAll('.img')].map((el) => new Promise((ok) => {
      const i = new Image(); i.onload = i.onerror = ok; i.src = getComputedStyle(el).backgroundImage.slice(5, -2);
    })));
  });
  fs.mkdirSync(path.dirname(file), { recursive: true });
  await page.screenshot({ path: file, clip: { x: 0, y: 0, width: w, height: h } });
}

const all = [];
for (const [dir, icon, prefix, n] of HL) {
  const d = path.join(OUT, dir);
  await shot(`f=cover-${icon}`, path.join(d, 'capa.png'), 1080, 1920);
  await shot(`f=cover-${icon}&sq`, path.join(d, 'capa_quadrada.png'), 1080, 1080);
  all.push(path.join(d, 'capa.png'));
  for (let i = 1; i <= n; i++) {
    const file = path.join(d, `story_${i}.png`);
    await shot(`f=${prefix}-${i}`, file, 1080, 1920);
    all.push(file);
  }
  console.log(dir, n + 1, 'frames');
}
await shot('f=profile', path.join(OUT, 'perfil.png'), 1080, 420);

// contact sheet: one row per highlight, cover first
const rows = HL.map(([dir, , , n]) => [path.join(OUT, dir, 'capa.png'), ...Array.from({ length: n }, (_, i) => path.join(OUT, dir, `story_${i + 1}.png`))]);
const html = `<body style="margin:0;background:#555;display:flex;flex-direction:column;gap:12px;padding:12px">${rows.map((r) =>
  `<div style="display:flex;gap:12px">${r.map((f) => `<img src="/${path.relative(ROOT, f).replaceAll('\\', '/')}" style="width:270px;height:480px">`).join('')}</div>`).join('')}</body>`;
fs.writeFileSync(path.join(ROOT, "sheet.html"), html);
await page.setViewport({ width: 12 + 5 * 282, height: 12 + 5 * 492, deviceScaleFactor: 1 });
await page.goto(base + 'sheet.html', { waitUntil: 'networkidle0' });
await page.screenshot({ path: path.join(OUT, 'contact.png'), fullPage: true });

await browser.close();
srv.close();
console.log('done →', OUT);
