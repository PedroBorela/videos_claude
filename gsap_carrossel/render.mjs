// node render.mjs                 -> out/slide-1.png ... slide-8.png + out/contact.png (static carousel)
// node render.mjs --only=3        -> just that slide (faster iteration)
// node render.mjs --anim          -> score + SFX, then out/anim/slide-1.mp4 ... slide-8.mp4 (each loops) + carrossel-animado.mp4
// node render.mjs --anim --only=3 -> just that slide's MP4
// node render.mjs --sheet[=3]     -> one frame per beat per slide -> out/anim/sheet-N.png (look before rendering)
// node render.mjs --stills=1.2,30 -> full-res frames at those times of the whole run -> out/anim/still_<t>.png
// node render.mjs --serve         -> preview server (open /anim.html?play)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import ffmpeg from 'ffmpeg-static';
import { T, BEAT, START, FPS } from './tempo.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ROOT, 'out');
const ANIM = path.join(OUT, 'anim');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const arg = (k) => {
  const a = process.argv.find((x) => x === `--${k}` || x.startsWith(`--${k}=`));
  return a === undefined ? undefined : a.includes('=') ? a.split('=')[1] : true;
};
const only = arg('only');
fs.mkdirSync(OUT, { recursive: true });

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.json': 'application/json' };
// same controls the Estúdio injects (estudio.json -> window.CONTROLES), so both renders match
const controles = () => {
  try { const c = JSON.parse(fs.readFileSync(path.join(ROOT, 'estudio.json'), 'utf8')).controles || {}; return Object.fromEntries(Object.entries(c).map(([k, v]) => [k, v?.valor])); } catch { return {}; }
};
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  const p = path.join(ROOT, u === '/' ? 'anim.html' : u);
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
  if (path.extname(p) === '.html' && path.dirname(p) === ROOT)
    return res.end(fs.readFileSync(p, 'utf8').replace('<script', `<script>window.CONTROLES=${JSON.stringify(controles()).replace(/</g, '\\u003c')};</script>
<script`));
  fs.createReadStream(p).pipe(res);
}).listen(arg('port') ? +arg('port') : 0, '127.0.0.1');
await new Promise((r) => server.once('listening', r));
const port = server.address().port;
if (arg('serve')) { console.log(`preview: http://127.0.0.1:${port}/anim.html?play`); await new Promise(() => {}); }

const browser = await puppeteer.launch({
  executablePath: CHROME, headless: true,
  args: ['--hide-scrollbars', '--force-color-profile=srgb', '--disable-lcd-text', '--font-render-hinting=none'],
});
const page = await browser.newPage();
page.on('console', (m) => console.log('[page]', m.text()));
page.on('pageerror', (e) => console.error('[pageerror]', e.message));

const film = arg('anim') || arg('sheet') || arg('stills');
if (!film) {
  await page.setViewport({ width: 1200, height: 1500, deviceScaleFactor: 1 });
  await page.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil: 'networkidle0' });
  await page.waitForFunction('window.__ready === true', { timeout: 20000 });
  for (let i = 1; i <= 8; i++) {
    if (only && +only !== i) continue;
    const el = await page.$(`#s${i}`);
    await el.screenshot({ path: path.join(OUT, `slide-${i}.png`) });
    console.log('slide', i);
  }
  if (!only) {
    // contact sheet: all 8 at 1/3 size, 4 x 2
    const imgs = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => `<img src="slide-${i}.png?${Date.now()}" style="width:360px;height:450px;display:block">`).join('');
    fs.writeFileSync(path.join(OUT, 'sheet.html'), `<body style="margin:0;background:#3b393e;display:grid;grid-template-columns:repeat(4,360px);gap:16px;padding:16px">${imgs}</body>`);
    await page.setViewport({ width: 4 * 360 + 5 * 16, height: 2 * 450 + 3 * 16, deviceScaleFactor: 1 });
    await page.goto(`http://127.0.0.1:${port}/out/sheet.html`, { waitUntil: 'load' });
    await page.screenshot({ path: path.join(OUT, 'contact.png') });
    console.log('contact sheet');
  }
} else {
  fs.mkdirSync(ANIM, { recursive: true });
  await page.setViewport({ width: 1080, height: 1350, deviceScaleFactor: 1 });
  await page.goto(`http://127.0.0.1:${port}/anim.html`, { waitUntil: 'networkidle0' });
  await page.waitForFunction('window.__ready === true', { timeout: 30000 });
  const shot = async (t) => { await page.evaluate((t) => window.seek(t), t); return page.screenshot({ type: 'png', optimizeForSpeed: true }); };
  const slides = T.map((_, i) => i + 1).filter((i) => !only || +only === i);

  if (arg('stills')) {
    for (const t of String(arg('stills')).split(',').map(Number)) fs.writeFileSync(path.join(ANIM, `still_${t.toFixed(2)}.png`), await shot(t));
    console.log('stills → out/anim/');
  } else if (arg('sheet')) {
    const which = arg('sheet') === true ? slides : [+arg('sheet')];
    for (const i of which) {
      const dir = path.join(ANIM, 'sheet', String(i));
      fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
      for (let k = 0; k < T[i - 1].beats; k++)
        fs.writeFileSync(path.join(dir, `b${String(k).padStart(2, '0')}.png`), await shot(START[i - 1] + (k + 0.5) * BEAT));
      const cols = 8, rows = Math.ceil(T[i - 1].beats / cols);
      spawnSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-i', path.join(dir, 'b%02d.png'), '-vf', `scale=270:338,tile=${cols}x${rows}:padding=6:color=0x808080`, '-frames:v', '1', path.join(ANIM, `sheet-${i}.png`)]);
      console.log(`sheet ${i} → out/anim/sheet-${i}.png`);
    }
  } else {
    const { buildAudio } = await import('./audio.mjs');
    const wavs = arg('noaudio') && slides.every((i) => fs.existsSync(path.join(ANIM, 'audio', `slide-${i}.wav`)))
      ? slides.map((i) => path.join(ANIM, 'audio', `slide-${i}.wav`)) : buildAudio(slides);
    console.time('render');
    for (const [j, i] of slides.entries()) {
      const n = Math.round(T[i - 1].beats * BEAT * FPS), out = path.join(ANIM, `slide-${i}.mp4`);
      const enc = spawn(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-', '-i', wavs[j],
        '-vf', 'scale=out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-profile:v', 'high',
        '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
        '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-movflags', '+faststart', '-t', String(n / FPS), out], { stdio: ['pipe', 'inherit', 'inherit'] });
      for (let f = 0; f < n; f++) {
        const buf = await shot(START[i - 1] + f / FPS);
        if (!enc.stdin.write(buf)) await new Promise((r) => enc.stdin.once('drain', r));
        if (f % 30 === 0) process.stdout.write(`\rslide ${i}: frame ${f}/${n}`);
      }
      enc.stdin.end();
      await new Promise((r) => enc.on('close', r));
      console.log(`\rslide ${i} → out/anim/slide-${i}.mp4      `);
    }
    console.timeEnd('render');
    if (T.every((_, i) => fs.existsSync(path.join(ANIM, `slide-${i + 1}.mp4`)))) {
      const list = path.join(ANIM, 'lista.txt');
      fs.writeFileSync(list, T.map((_, i) => `file 'slide-${i + 1}.mp4'`).join('\n'));
      spawnSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', '-movflags', '+faststart', path.join(ANIM, 'carrossel-animado.mp4')]);
      console.log('full run → out/anim/carrossel-animado.mp4');
    }
  }
}
await browser.close();
server.close();
