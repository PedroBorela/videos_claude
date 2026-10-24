// node render.mjs                  → score, beats, loudness, full 15s render → out/showreel.mp4
// node render.mjs --sheet          → contact sheet, one frame per beat → out/contact.png
// node render.mjs --stills=1.2,3.4 → full-res stills → out/still_<t>.png
// node render.mjs --serve          → preview server (open /?play, click to start)
// --noaudio reuses beats.json/score.wav, --mb=N sets motion-blur subframes
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import ffmpeg from 'ffmpeg-static';
import { synth, writeWav, readWavMono } from './score.mjs';
import { measureBeats } from './beats.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ROOT, 'out');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const FPS = 60, DUR = 15, W = 1080, H = 1920;
const arg = (k) => {
  const a = process.argv.find((x) => x === `--${k}` || x.startsWith(`--${k}=`));
  return a === undefined ? undefined : a.includes('=') ? a.split('=')[1] : true;
};
fs.mkdirSync(OUT, { recursive: true });

function audio() {
  console.time('score');
  const raw = path.join(OUT, 'score_raw.wav');
  writeWav(raw, synth());
  const beats = measureBeats(readWavMono(raw));
  fs.writeFileSync(path.join(ROOT, 'beats.json'), JSON.stringify(beats, null, 2));
  fs.writeFileSync(path.join(OUT, 'beats.js'), `window.BEATS = ${JSON.stringify(beats)};\n`);
  console.log(`beats: ${beats.bpm} BPM, offset ${beats.offset}s, ${beats.matched} onsets, residual ${beats.residualRmsMs}ms`);
  // two-pass loudnorm to -14 LUFS, -1 dBTP
  const p1 = spawnSync(ffmpeg, ['-hide_banner', '-i', raw, '-af', 'loudnorm=I=-14:TP=-1:LRA=11:print_format=json', '-f', 'null', '-'], { encoding: 'utf8' });
  const m = JSON.parse(p1.stderr.slice(p1.stderr.lastIndexOf('{'), p1.stderr.lastIndexOf('}') + 1));
  const af = `loudnorm=I=-14:TP=-1:LRA=11:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`;
  spawnSync(ffmpeg, ['-hide_banner', '-y', '-i', raw, '-af', af, '-ar', '48000', '-c:a', 'pcm_s24le', path.join(OUT, 'score.wav')]);
  const v = spawnSync(ffmpeg, ['-hide_banner', '-i', path.join(OUT, 'score.wav'), '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
  const I = v.match(/I:\s+(-?[\d.]+) LUFS/g)?.pop(), TP = v.match(/Peak:\s+(-?[\d.]+) dBFS/g)?.pop();
  console.log(`loudness: ${I}, true ${TP}`);
  console.timeEnd('score');
  return beats;
}

function controles() {
  try { const c = JSON.parse(fs.readFileSync(path.join(ROOT, 'estudio.json'), 'utf8')).controles || {}; return Object.fromEntries(Object.entries(c).map(([k, v]) => [k, v?.valor])); } catch { return {}; }
}

function serve() {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.ttf': 'font/ttf', '.wav': 'audio/wav', '.json': 'application/json' };
  const srv = http.createServer((req, res) => {
    const u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const f = u.startsWith('/sysfonts/') ? path.join('C:/Windows/Fonts', path.basename(u)) : path.join(ROOT, u === '/' ? 'index.html' : u);
    fs.readFile(f, (err, data) => {
      if (err) { res.writeHead(404); return res.end(); }
      // same controls the Estudio injects (estudio.json -> window.CONTROLES), so both renders match
      if (f === path.join(ROOT, 'index.html')) data = Buffer.from(String(data).replace('<script', `<script>window.CONTROLES=${JSON.stringify(controles()).replace(/</g, '\\u003c')};</script>
<script`));
      res.writeHead(200, { 'content-type': types[path.extname(f).toLowerCase()] || 'application/octet-stream' });
      res.end(data);
    });
  });
  return new Promise((r) => srv.listen(arg('port') ? +arg('port') : 0, '127.0.0.1', () => r(srv)));
}

async function page(srv) {
  const browser = await puppeteer.launch({
    executablePath: CHROME, headless: true,
    args: ['--hide-scrollbars', '--force-color-profile=srgb', '--disable-lcd-text', '--font-render-hinting=none'],
  });
  const pg = await browser.newPage();
  await pg.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
  pg.on('pageerror', (e) => console.error('PAGE ERROR', e.message));
  pg.on('console', (m) => m.type() === 'error' && console.error('console:', m.text()));
  await pg.goto(`http://127.0.0.1:${srv.address().port}/`, { waitUntil: 'load' });
  await pg.evaluate(() => window.ready);
  return { browser, pg };
}
const shot = async (pg, t) => {
  await pg.evaluate((t) => window.seek(t), t);
  return pg.screenshot({ type: 'png', optimizeForSpeed: true });
};

(async () => {
  if (arg('serve')) { const srv = await serve(); console.log(`preview: http://127.0.0.1:${srv.address().port}/?play`); return; }
  const reuse = arg('noaudio') && fs.existsSync(path.join(ROOT, 'beats.json'));
  const beats = reuse ? JSON.parse(fs.readFileSync(path.join(ROOT, 'beats.json'))) : audio();
  const srv = await serve();
  const { browser, pg } = await page(srv);
  if (arg('mb')) await pg.evaluate((n) => window.setMB(n), +arg('mb'));

  if (arg('sheet')) {
    const dir = path.join(OUT, 'sheet');
    fs.mkdirSync(dir, { recursive: true });
    const off = arg('sheet') === true ? 0.6 : +arg('sheet');
    for (let i = 0; i < 32; i++) {
      const t = Math.min(DUR - 1 / FPS, beats.beats[i] + off * beats.period);
      fs.writeFileSync(path.join(dir, `b${String(i).padStart(2, '0')}.png`), await shot(pg, t));
    }
    spawnSync(ffmpeg, ['-hide_banner', '-y', '-i', path.join(dir, 'b%02d.png'), '-vf', 'scale=270:480,tile=8x4:padding=6:color=0x808080', '-frames:v', '1', path.join(OUT, 'contact.png')]);
    console.log('contact sheet → out/contact.png');
  } else if (arg('stills')) {
    for (const t of String(arg('stills')).split(',').map(Number)) fs.writeFileSync(path.join(OUT, `still_${t.toFixed(2)}.png`), await shot(pg, t));
    console.log('stills written');
  } else {
    console.time('render');
    const enc = spawn(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-', '-i', path.join(OUT, 'score.wav'),
      '-vf', 'scale=out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-profile:v', 'high',
      '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
      '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', '-t', String(DUR), path.join(OUT, 'showreel.mp4')], { stdio: ['pipe', 'inherit', 'inherit'] });
    const total = FPS * DUR;
    for (let f = 0; f < total; f++) {
      const buf = await shot(pg, f / FPS);
      if (!enc.stdin.write(buf)) await new Promise((r) => enc.stdin.once('drain', r));
      if (f % 60 === 0) process.stdout.write(`\rframe ${f}/${total}`);
    }
    enc.stdin.end();
    await new Promise((r) => enc.on('close', r));
    console.log('\nvideo → out/showreel.mp4');
    console.timeEnd('render');
  }
  await browser.close();
  srv.close();
})();
