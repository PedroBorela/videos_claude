// node render.mjs           -> out/slides/01.png … 06.png (1080×1350)
// node render.mjs --only=3  -> só aquele slide
// Os valores de estudio.json (controles) entram como window.CONTROLES, igual ao Estúdio.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ROOT, 'out', 'slides');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const only = (process.argv.find((a) => a.startsWith('--only=')) || '').split('=')[1];
fs.mkdirSync(OUT, { recursive: true });

const controles = Object.fromEntries(Object.entries(JSON.parse(fs.readFileSync(path.join(ROOT, 'estudio.json'), 'utf8')).controles).map(([k, v]) => [k, v.valor]));

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.ttf': 'font/ttf', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
}).listen(0);
const port = server.address().port;

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--force-color-profile=srgb', '--font-render-hinting=none'] });
const page = await browser.newPage();
page.on('pageerror', (e) => console.error('[pageerror]', e.message));
await page.evaluateOnNewDocument((c) => { window.CONTROLES = c; }, controles);
await page.setViewport({ width: 1200, height: 1500, deviceScaleFactor: 1 });
await page.goto(`http://localhost:${port}/index.html`, { waitUntil: 'networkidle0' });
await page.waitForFunction('window.__ready === true', { timeout: 30000 });

for (let i = 1; i <= 6; i++) {
  if (only && +only !== i) continue;
  const el = await page.$(`#s${i}`);
  await el.screenshot({ path: path.join(OUT, `${String(i).padStart(2, '0')}.png`) });
  console.log('slide', i);
}
await browser.close();
server.close();
