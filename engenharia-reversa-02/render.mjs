// render.mjs: headless Chrome renderer for ENGENHARIA REVERSA #02.
//   node render.mjs --serve                      → preview URL (?play, ?t=12.5, ?nosub)
//   node render.mjs --events                     → events.json (DUR, EV, SUBS, CUES) for the audio
//   node render.mjs --sheet[=t1,t2,…] [--cols=6] [--w=270] --out=out/check/sheet.jpg   (no list: one frame per beat)
//   node render.mjs --stills=1.2,3.4             → out/check/still_<t>.jpg
//   node render.mjs --frames [--range=a:b] [--workers=2]   → out/frames/f00000.jpg … (resumable)
//   node render.mjs --encode                     → out/video.mp4 (H.264 yuv420p CRF 16) [+ audio/mix.wav if present]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import ffmpeg from 'ffmpeg-static';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const arg = k => { const a = process.argv.find(x => x === `--${k}` || x.startsWith(`--${k}=`)); return a === undefined ? undefined : a.includes('=') ? a.slice(a.indexOf('=') + 1) : true; };
const W = 1080, H = 1920, FPS = 30;
const OUT = path.join(ROOT, 'out'), FR = path.join(OUT, 'frames');
fs.mkdirSync(path.join(OUT, 'check'), { recursive: true });

if (arg('encode')) {
  const n = fs.readdirSync(FR).filter(f => f.endsWith('.jpg')).length, mix = path.join(ROOT, 'audio', 'mix.wav'), hasA = fs.existsSync(mix);
  const outF = arg('out') || path.join(OUT, 'video.mp4');
  console.log(`encoding ${n} frames${hasA ? ' + audio/mix.wav' : ''} → ${outF}`);
  const r = spawnSync(ffmpeg, ['-y', '-hide_banner', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(FR, 'f%05d.jpg'),
    ...(hasA ? ['-i', mix, '-map', '0:v', '-map', '1:a', '-c:a', 'aac', '-b:a', '256k', '-shortest'] : []),
    '-c:v', 'libx264', '-preset', 'slow', '-crf', String(arg('crf') || 16), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', outF], { stdio: 'inherit' });
  process.exit(r.status);
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2', '.wav': 'audio/wav', '.css': 'text/css', '.jpg': 'image/jpeg', '.png': 'image/png' };
const srv = http.createServer((req, res) => {
  const u = decodeURIComponent(new URL(req.url, 'http://x').pathname), f = path.join(ROOT, u === '/' ? 'index.html' : u);
  if (!f.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (err, d) => { if (err) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); res.end(d); });
});
await new Promise(r => srv.listen(arg('port') ? +arg('port') : 0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${srv.address().port}/`;
if (arg('serve')) { console.log(`preview: ${BASE}?play`); await new Promise(() => {}); }

const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, protocolTimeout: 0,
  args: ['--hide-scrollbars', '--force-color-profile=srgb', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--disable-renderer-backgrounding', '--disable-background-timer-throttling'] });
async function open(tag = '') {
  const pg = await browser.newPage();
  await pg.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
  pg.on('pageerror', e => { console.error(`[page error${tag}]`, e.message); process.exitCode = 1; });
  pg.on('console', m => { if (m.type() === 'error') console.error(`[page${tag}]`, m.text()); });
  await pg.goto(BASE + (arg('nosub') ? '?nosub' : ''), { waitUntil: 'load' });
  await pg.waitForFunction('window.READY === true', { timeout: 120000 });
  return pg;
}
const shot = async (pg, t, q = 90) => { const err = await pg.evaluate(t => window.render(t).then(() => null, e => e.stack), t); if (err) throw new Error(err); const el = await pg.$('#c'); return el.screenshot({ type: 'jpeg', quality: q }); };

const pg = await open();
const DUR = await pg.evaluate('window.DUR');
if (arg('events')) {
  const data = await pg.evaluate(() => ({ DUR: window.DUR, BPM: window.BPM, EV: window.EV, SUBS: window.SUBS, CUES: window.CUES }));
  fs.writeFileSync(path.join(ROOT, 'events.json'), JSON.stringify(data, null, 1));
  console.log(`events.json: ${data.EV.length} events, ${data.DUR.toFixed(2)} s`);
}
if (arg('stills')) {
  for (const t of String(arg('stills')).split(',').map(Number)) { fs.writeFileSync(path.join(OUT, 'check', `still_${t.toFixed(2)}.jpg`), await shot(pg, t)); }
  console.log('stills → out/check');
}
if (arg('sheet')) {
  const beat = 60 / (await pg.evaluate('window.BPM'));
  const times = arg('sheet') === true ? Array.from({ length: Math.ceil(DUR / beat) }, (_, i) => +(i * beat + .12).toFixed(2)) : String(arg('sheet')).split(',').map(Number);
  const t0 = Date.now();
  const url = await pg.evaluate((ts, c, w) => window.renderSheet(ts, c, w).catch(e => { throw new Error(e.stack); }), times, +(arg('cols') || 6), +(arg('w') || 270));
  const f = arg('out') || path.join(OUT, 'check', 'sheet.jpg');
  fs.writeFileSync(path.resolve(ROOT, f), Buffer.from(url.split(',')[1], 'base64'));
  console.log(`sheet (${times.length} frames, ${((Date.now() - t0) / times.length).toFixed(0)} ms/frame) → ${f}`);
}
if (arg('frames')) {
  fs.mkdirSync(FR, { recursive: true });
  const [a, b] = arg('range') ? String(arg('range')).split(':').map(Number) : [0, DUR];
  const f0 = Math.round(a * FPS), f1 = Math.min(Math.ceil(DUR * FPS), Math.round(b * FPS));
  const todo = []; for (let f = f0; f < f1; f++) if (!fs.existsSync(path.join(FR, `f${String(f).padStart(5, '0')}.jpg`))) todo.push(f);
  const nw = Math.max(1, +(arg('workers') || 2)), pages = [pg]; for (let i = 1; i < nw; i++) pages.push(await open(' w' + i));
  let next = 0, done = 0; const t0 = Date.now();
  await Promise.all(pages.map(async p => { while (next < todo.length) { const f = todo[next++]; const buf = await shot(p, f / FPS, 94); fs.writeFileSync(path.join(FR, `f${String(f).padStart(5, '0')}.jpg`), buf); if (++done % 60 === 0) console.log(`${done}/${todo.length}  ${((Date.now() - t0) / done).toFixed(0)} ms/frame`); } }));
  console.log(`frames done: ${todo.length}`);
}
await browser.close(); srv.close();
