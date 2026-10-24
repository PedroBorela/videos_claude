// node render.mjs --stills=1,2.5          -> out/check/still_<t>.jpg (t repetido -> still_<t>_b.jpg)
// node render.mjs --sheet                 -> one frame per beat -> out/contact.png
// node render.mjs --strip=15.3:16.2       -> every frame of a stretch -> out/strip.png
// node render.mjs --test=<name>           -> prints JSON of window.__tests[name]()
// node render.mjs --audio                 -> synth score + mix with VO -> audio/mix.wav (-14 LUFS)
// node render.mjs                         -> out/reel.mp4 (CRF16) + out/reel_upload.mp4 (CRF20)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import ffmpeg from 'ffmpeg-static';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ROOT, 'out'), AUD = path.join(ROOT, 'audio');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const arg = (k) => { const a = process.argv.find((x) => x === `--${k}` || x.startsWith(`--${k}=`)); return a === undefined ? undefined : a.includes('=') ? a.split('=')[1] : true; };
const W = 1080, H = 1920, FPS = 30, BEAT = 0.5, DUR = 46;
fs.mkdirSync(path.join(OUT, 'check'), { recursive: true });
const ff = (a) => spawnSync(ffmpeg, ['-hide_banner', ...a], { encoding: 'utf8', maxBuffer: 1 << 28 });

function audio() {
  console.time('audio');
  const py = spawnSync('python', ['-I', path.join(AUD, 'make_audio.py')], { encoding: 'utf8', cwd: ROOT });
  if (py.status !== 0) { console.error(py.stdout, py.stderr); process.exit(1); }
  process.stdout.write(py.stdout);
  const raw = path.join(AUD, 'mix_raw.wav');
  const p1 = ff(['-i', raw, '-af', 'loudnorm=I=-14:TP=-2:LRA=11:print_format=json', '-f', 'null', '-']);
  const j = JSON.parse(p1.stderr.slice(p1.stderr.lastIndexOf('{'), p1.stderr.lastIndexOf('}') + 1));
  ff(['-y', '-i', raw, '-af', `loudnorm=I=-14:TP=-2:LRA=11:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true`, '-ar', '48000', '-c:a', 'pcm_s24le', path.join(AUD, 'mix.wav')]);
  const v = ff(['-i', path.join(AUD, 'mix.wav'), '-af', 'ebur128=peak=true', '-f', 'null', '-']).stderr;
  console.log(`loudness: ${v.match(/I:\s+(-?[\d.]+) LUFS/g)?.pop()}, true ${v.match(/Peak:\s+(-?[\d.]+) dBFS/g)?.pop()}`);
  console.timeEnd('audio');
}
if (arg('audio')) { audio(); process.exit(0); }

function serve() {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.woff2': 'font/woff2', '.woff': 'font/woff', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
  const srv = http.createServer((req, res) => {
    const u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const f = path.join(ROOT, u === '/' ? 'index.html' : u);
    fs.readFile(f, (err, data) => { if (err) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': types[path.extname(f).toLowerCase()] || 'application/octet-stream' }); res.end(data); });
  });
  return new Promise((r) => srv.listen(0, '127.0.0.1', () => r(srv)));
}

const srv = await serve();
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--hide-scrollbars', '--force-color-profile=srgb', '--font-render-hinting=none', '--use-angle=d3d11', '--enable-gpu-rasterization', '--ignore-gpu-blocklist'] });
const pg = await browser.newPage();
await pg.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
pg.on('pageerror', (e) => console.error('PAGE ERROR', e.message));
pg.on('console', (m) => ((m.type() === 'error' && !m.text().includes('404')) || m.text().startsWith('[film]')) && console.error('console:', m.text()));
// O render nunca toca a rede: tudo vem do disco (capturas congeladas).
await pg.setRequestInterception(true);
pg.on('request', (r) => { if (r.url().startsWith('http://127.0.0.1') || r.url().startsWith('data:') || r.url().startsWith('blob:')) r.continue(); else { console.error('BLOCKED external request', r.url()); r.abort(); } });
await pg.goto(`http://127.0.0.1:${srv.address().port}/index.html?render`, { waitUntil: 'load' });
await pg.waitForFunction(() => window.__ready === true, { timeout: 120000 });
const shot = async (t) => { await pg.evaluate((t) => window.seek(t), t); return pg.screenshot({ type: 'jpeg', quality: 94, clip: { x: 0, y: 0, width: W, height: H } }); };
const tile = (pattern, cols, rows, w, out) => ff(['-y', '-i', pattern, '-vf', `scale=${w}:-1,tile=${cols}x${rows}:padding=6:color=0x444444`, '-frames:v', '1', out]);

if (arg('test')) {
  console.log(JSON.stringify(await pg.evaluate((n) => window.__tests[n](), String(arg('test')))));
} else if (arg('stills')) {
  const seen = new Set();
  for (const t of String(arg('stills')).split(',').map(Number)) {
    let name = t.toFixed(2); while (seen.has(name)) name += '_b'; seen.add(name);
    const t0 = Date.now(); fs.writeFileSync(path.join(OUT, 'check', `still_${name}.jpg`), await shot(t)); console.log(`still ${t} ${Date.now() - t0}ms`);
  }
} else if (arg('sheet')) {
  const dir = path.join(OUT, 'sheet'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const off = arg('sheet') === true ? 0.5 : +arg('sheet'), n = Math.floor(DUR / BEAT);
  for (let i = 0; i < n; i++) fs.writeFileSync(path.join(dir, `b${String(i).padStart(2, '0')}.jpg`), await shot(Math.min(DUR - 0.02, (i + off) * BEAT)));
  tile(path.join(dir, 'b%02d.jpg'), 10, 10, 180, path.join(OUT, 'contact.png'));
  console.log(`contact sheet (${n} beats) -> out/contact.png`);
} else if (arg('strip')) {
  const [a, b] = String(arg('strip')).split(':').map(Number), dir = path.join(OUT, 'strip'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  let i = 0; for (let f = Math.round(a * FPS); f <= Math.round(b * FPS); f++) fs.writeFileSync(path.join(dir, `f${String(i++).padStart(3, '0')}.jpg`), await shot(f / FPS));
  tile(path.join(dir, 'f%03d.jpg'), 8, Math.ceil(i / 8), 200, path.join(OUT, 'strip.png'));
  console.log(`strip ${i} frames -> out/strip.png`);
} else {
  console.time('render');
  const mix = path.join(AUD, 'mix.wav'), file = path.join(OUT, 'reel.mp4');
  const enc = spawn(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-', '-i', mix,
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-movflags', '+faststart', '-t', DUR.toFixed(3), file], { stdio: ['pipe', 'inherit', 'inherit'] });
  const total = Math.round(FPS * DUR);
  for (let f = 0; f < total; f++) {
    const buf = await shot(f / FPS);
    if (!enc.stdin.write(buf)) await new Promise((r) => enc.stdin.once('drain', r));
    if (f % 30 === 0) process.stdout.write(`\rframe ${f}/${total}`);
  }
  enc.stdin.end(); await new Promise((r) => enc.on('close', r));
  ff(['-y', '-i', file, '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'copy', '-movflags', '+faststart', path.join(OUT, 'reel_upload.mp4')]);
  console.log('\nvideo -> out/reel.mp4 + out/reel_upload.mp4'); console.timeEnd('render');
}
await browser.close(); srv.close();
