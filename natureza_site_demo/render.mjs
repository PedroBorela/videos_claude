// node render.mjs                   → score, beats, loudness, full render → out/natureza_como_comprar.mp4
// node render.mjs --sheet           → contact sheet, one frame per beat → out/contact.png (+ out/sheet/bNN.png)
// node render.mjs --stills=1.2,3.4  → full-res stills → out/still_<t>.png
// node render.mjs --range=20,30     → render only that range → out/trecho_20-30.mp4
// node render.mjs --serve           → preview server (open /?play, click to start)
// --noaudio reuses beats.json/out/score.wav
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { synth, writeWav, readWavMono, DUR } from './score.mjs';
import { measureBeats } from './beats.mjs';

const require = createRequire(import.meta.url);
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ROOT, 'out');
const FPS = 60, W = 1080, H = 1920;
const arg = (k) => {
  const a = process.argv.find((x) => x === `--${k}` || x.startsWith(`--${k}=`));
  return a === undefined ? undefined : a.includes('=') ? a.split('=')[1] : true;
};
let FFMPEG = 'ffmpeg';
try { FFMPEG = require('ffmpeg-static') || FFMPEG; } catch {}
fs.mkdirSync(OUT, { recursive: true });

function audio() {
  console.time('score');
  const raw = path.join(OUT, 'score_raw.wav');
  writeWav(raw, synth());
  const beats = measureBeats(readWavMono(raw), { count: 96, minBpm: 100, maxBpm: 140 });
  fs.writeFileSync(path.join(ROOT, 'beats.json'), JSON.stringify(beats, null, 2));
  console.log(`beats: ${beats.bpm} BPM, offset ${beats.offset}s, ${beats.matched} onsets, residual ${beats.residualRmsMs}ms`);
  const p1 = spawnSync(FFMPEG, ['-hide_banner', '-i', raw, '-af', 'loudnorm=I=-14:TP=-1:LRA=11:print_format=json', '-f', 'null', '-'], { encoding: 'utf8' });
  const m = JSON.parse(p1.stderr.slice(p1.stderr.lastIndexOf('{'), p1.stderr.lastIndexOf('}') + 1));
  const af = `loudnorm=I=-14:TP=-1:LRA=11:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`;
  spawnSync(FFMPEG, ['-hide_banner', '-y', '-i', raw, '-af', af, '-ar', '48000', '-c:a', 'pcm_s24le', path.join(OUT, 'score.wav')]);
  const v = spawnSync(FFMPEG, ['-hide_banner', '-i', path.join(OUT, 'score.wav'), '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
  const I = v.match(/I:\s+(-?[\d.]+) LUFS/g)?.pop(), TP = v.match(/Peak:\s+(-?[\d.]+) dBFS/g)?.pop();
  console.log(`loudness: ${I}, true ${TP}`);
  console.timeEnd('score');
  return beats;
}

// same controls the Estúdio injects (estudio.json → window.CONTROLES), so both renders match
function controles() {
  try { const c = JSON.parse(fs.readFileSync(path.join(ROOT, 'estudio.json'), 'utf8')).controles || {}; return Object.fromEntries(Object.entries(c).map(([k, v]) => [k, v?.valor])); } catch { return {}; }
}

function serve() {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.wav': 'audio/wav', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
  const srv = http.createServer((req, res) => {
    const u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const f = path.join(ROOT, u === '/' ? 'index.html' : u);
    if (!f.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
    fs.readFile(f, (err, data) => {
      if (err) { res.writeHead(404); return res.end(); }
      if (f === path.join(ROOT, 'index.html')) data = Buffer.from(String(data).replace('<script', `<script>window.CONTROLES=${JSON.stringify(controles()).replace(/</g, '\\u003c')};</script>\n<script`));
      res.writeHead(200, { 'content-type': types[path.extname(f).toLowerCase()] || 'application/octet-stream' });
      res.end(data);
    });
  });
  return new Promise((r) => srv.listen(arg('port') ? +arg('port') : 0, '127.0.0.1', () => r(srv)));
}

async function page(srv) {
  let browser, pg;
  try {
    const { chromium } = require('playwright');
    browser = await chromium.launch({ args: ['--hide-scrollbars', '--force-color-profile=srgb', '--disable-lcd-text', '--font-render-hinting=none'] });
    pg = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  } catch {
    const puppeteer = (await import('puppeteer-core')).default;
    browser = await puppeteer.launch({ executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--hide-scrollbars', '--force-color-profile=srgb', '--disable-lcd-text', '--font-render-hinting=none'] });
    pg = await browser.newPage(); await pg.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
  }
  pg.on('pageerror', (e) => console.error('PAGE ERROR', e.message));
  pg.on('console', (m) => m.type() === 'error' && console.error('console:', m.text()));
  await pg.goto(`http://127.0.0.1:${srv.address().port}/`, { waitUntil: 'load' });
  await pg.evaluate(() => window.ready);
  return { browser, pg };
}
const shot = async (pg, t) => {
  await pg.evaluate((t) => window.seek(t), t);
  return pg.screenshot({ type: 'png' });
};

(async () => {
  if (arg('serve')) { const srv = await serve(); console.log(`preview: http://127.0.0.1:${srv.address().port}/?play`); return; }
  const reuse = arg('noaudio') && fs.existsSync(path.join(ROOT, 'beats.json')) && fs.existsSync(path.join(OUT, 'score.wav'));
  const beats = reuse ? JSON.parse(fs.readFileSync(path.join(ROOT, 'beats.json'))) : audio();
  const srv = await serve();
  const { browser, pg } = await page(srv);

  if (arg('sheet')) {
    const dir = path.join(OUT, 'sheet');
    fs.mkdirSync(dir, { recursive: true });
    const off = arg('sheet') === true ? 0.6 : +arg('sheet');
    const n = beats.beats.length;
    for (let i = 0; i < n; i++) {
      const t = Math.min(DUR - 1 / FPS, beats.beats[i] + off * beats.period);
      fs.writeFileSync(path.join(dir, `b${String(i).padStart(2, '0')}.png`), await shot(pg, t));
    }
    spawnSync(FFMPEG, ['-hide_banner', '-y', '-i', path.join(dir, 'b%02d.png'), '-vf', 'scale=180:320,tile=16x6:padding=4:color=0x808080', '-frames:v', '1', path.join(OUT, 'contact.png')]);
    console.log('contact sheet → out/contact.png');
  } else if (arg('stills')) {
    for (const t of String(arg('stills')).split(',').map(Number)) fs.writeFileSync(path.join(OUT, `still_${t.toFixed(2)}.png`), await shot(pg, t));
    console.log('stills written');
  } else {
    const [a, z] = arg('range') ? String(arg('range')).split(',').map(Number) : [0, DUR];
    const name = arg('range') ? `trecho_${a}-${z}.mp4` : 'natureza_como_comprar.mp4';
    console.time('render');
    const enc = spawn(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-', '-ss', String(a), '-i', path.join(OUT, 'score.wav'),
      '-vf', 'scale=out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-profile:v', 'high',
      '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
      '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', '-t', String(z - a), path.join(OUT, name)], { stdio: ['pipe', 'inherit', 'inherit'] });
    const f0 = Math.round(a * FPS), f1 = Math.round(z * FPS);
    for (let f = f0; f < f1; f++) {
      const buf = await shot(pg, f / FPS);
      if (!enc.stdin.write(buf)) await new Promise((r) => enc.stdin.once('drain', r));
      if (f % 60 === 0) process.stdout.write(`\rframe ${f - f0}/${f1 - f0}`);
    }
    enc.stdin.end();
    await new Promise((r) => enc.on('close', r));
    console.log(`\nvideo → out/${name}`);
    console.timeEnd('render');
  }
  await browser.close();
  srv.close();
})();
