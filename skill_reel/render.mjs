// node render.mjs                     → cues → audio (python) → beats + loudness → full render → out/promo.mp4
// node render.mjs --sheet             → contact sheet, one frame per beat → out/contact.png
// node render.mjs --stills=1.2,3.4    → out/check/still_<t>.jpg
// node render.mjs --fps=30 --scale=0.5 → quick preview render
// --noaudio reuses audio/track.wav
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import ffmpeg from 'ffmpeg-static';
import { CONFIG, BPM, BEAT } from './src/config.js';
import { measureBeats } from './beats.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ROOT, 'out'), AUD = path.join(ROOT, 'audio');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const arg = (k) => { const a = process.argv.find((x) => x === `--${k}` || x.startsWith(`--${k}=`)); return a === undefined ? undefined : a.includes('=') ? a.split('=')[1] : true; };
const FPS = +(arg('fps') || CONFIG.FPS), SCALE = +(arg('scale') || 1);
const W = CONFIG.WIDTH, H = CONFIG.HEIGHT, DUR = CONFIG.DUR * CONFIG.TIME_SCALE;
fs.mkdirSync(path.join(OUT, 'check'), { recursive: true });
const ff = (args) => spawnSync(ffmpeg, ['-hide_banner', ...args], { encoding: 'utf8', maxBuffer: 1 << 28 });

function readWavMono(p) {
  const b = fs.readFileSync(p);
  let o = 12, fmt = null, data = null;
  while (o < b.length) { const id = b.toString('ascii', o, o + 4), sz = b.readUInt32LE(o + 4); if (id === 'fmt ') fmt = o + 8; if (id === 'data') { data = [o + 8, sz]; break; } o += 8 + sz; }
  const ch = b.readUInt16LE(fmt + 2), bits = b.readUInt16LE(fmt + 14), n = data[1] / (ch * bits / 8), out = new Float32Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (let c = 0; c < ch; c++) { const p = data[0] + (i * ch + c) * (bits / 8); s += bits === 16 ? b.readInt16LE(p) / 32768 : b.readFloatLE(p); } out[i] = s / ch; }
  return out;
}

function audio(cues) {
  console.time('audio');
  fs.writeFileSync(path.join(AUD, 'cues.json'), JSON.stringify({ bpm: BPM, dur: DUR, cues }, null, 1));
  const py = spawnSync('python', [path.join(AUD, 'make_audio.py')], { encoding: 'utf8', cwd: ROOT });
  if (py.status !== 0) { console.error(py.stdout, py.stderr); process.exit(1); }
  process.stdout.write(py.stdout);
  const raw = path.join(AUD, 'track_raw.wav');
  const m = measureBeats(readWavMono(raw), { count: 60, minBpm: 80, maxBpm: 100 });
  const drift = Math.abs(m.offset - Math.round(m.offset / BEAT) * BEAT);
  console.log(`beats: ${m.bpm} BPM (designed ${BPM}), offset ${m.offset}s (grid drift ${(drift * 1000).toFixed(1)} ms), ${m.matched} onsets, residual ${m.residualRmsMs}ms`);
  fs.writeFileSync(path.join(ROOT, 'beats.json'), JSON.stringify({ bpm: m.bpm, period: m.period, offset: m.offset, matched: m.matched, residualRmsMs: m.residualRmsMs }, null, 2));
  const p1 = ff(['-i', raw, '-af', 'loudnorm=I=-14:TP=-3:LRA=11:print_format=json', '-f', 'null', '-']);
  const j = JSON.parse(p1.stderr.slice(p1.stderr.lastIndexOf('{'), p1.stderr.lastIndexOf('}') + 1));
  ff(['-y', '-i', raw, '-af', `loudnorm=I=-14:TP=-3:LRA=11:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true`, '-ar', '48000', '-c:a', 'pcm_s24le', path.join(AUD, 'track.wav')]);
  const v = ff(['-i', path.join(AUD, 'track.wav'), '-af', 'ebur128=peak=true', '-f', 'null', '-']).stderr;
  console.log(`loudness: ${v.match(/I:\s+(-?[\d.]+) LUFS/g)?.pop()}, true ${v.match(/Peak:\s+(-?[\d.]+) dBFS/g)?.pop()}`);
  console.timeEnd('audio');
}

function serve() {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png' };
  const srv = http.createServer((req, res) => {
    const u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const f = path.join(ROOT, u === '/' ? 'index.html' : u);
    fs.readFile(f, (err, data) => { if (err) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': types[path.extname(f).toLowerCase()] || 'application/octet-stream' }); res.end(data); });
  });
  return new Promise((r) => srv.listen(0, '127.0.0.1', () => r(srv)));
}

(async () => {
  const srv = await serve();
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--hide-scrollbars', '--force-color-profile=srgb', '--font-render-hinting=none'] });
  const pg = await browser.newPage();
  await pg.setViewport({ width: W, height: H, deviceScaleFactor: SCALE });
  pg.on('pageerror', (e) => console.error('PAGE ERROR', e.message));
  pg.on('console', (m) => m.type() === 'error' && !m.text().includes('404') && console.error('console:', m.text()));
  await pg.goto(`http://127.0.0.1:${srv.address().port}/`, { waitUntil: 'load' });
  await pg.waitForFunction(() => window.__ready === true, { timeout: 60000 });
  const cues = await pg.evaluate(() => window.CUES);
  if (!arg('noaudio') || !fs.existsSync(path.join(AUD, 'track.wav'))) audio(cues);
  const shot = async (t) => { await pg.evaluate((t) => window.seek(t), t); return pg.screenshot({ type: 'jpeg', quality: 95, clip: { x: 0, y: 0, width: W, height: H } }); };

  if (arg('sheet')) {
    const dir = path.join(OUT, 'sheet'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    const off = arg('sheet') === true ? 0.5 : +arg('sheet'), n = Math.floor(DUR / BEAT);
    for (let i = 0; i < n; i++) fs.writeFileSync(path.join(dir, `b${String(i).padStart(2, '0')}.jpg`), await shot(Math.min(DUR - 0.02, (i + off) * BEAT)));
    ff(['-y', '-i', path.join(dir, 'b%02d.jpg'), '-vf', 'scale=180:320,tile=12x6:padding=5:color=0x808080', '-frames:v', '1', path.join(OUT, 'contact.png')]);
    console.log(`contact sheet (${n} beats) → out/contact.png`);
  } else if (arg('stills')) {
    for (const t of String(arg('stills')).split(',').map(Number)) fs.writeFileSync(path.join(OUT, 'check', `still_${t.toFixed(2)}.jpg`), await shot(t));
    console.log('stills → out/check/');
  } else {
    console.time('render');
    const file = path.join(OUT, arg('fps') || arg('scale') ? 'preview.mp4' : 'promo.mp4');
    const enc = spawn(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-', '-i', path.join(AUD, 'track.wav'),
      '-vf', `scale=${Math.round(W * SCALE / 2) * 2}:${Math.round(H * SCALE / 2) * 2},format=yuv420p`, '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p',
      '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-af', 'alimiter=limit=0.75:attack=1:release=60:level=false', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', '-t', String(DUR), file], { stdio: ['pipe', 'inherit', 'inherit'] });
    const total = Math.round(FPS * DUR);
    for (let f = 0; f < total; f++) {
      const buf = await shot(f / FPS);
      if (!enc.stdin.write(buf)) await new Promise((r) => enc.stdin.once('drain', r));
      if (f % 60 === 0) process.stdout.write(`\rframe ${f}/${total}`);
    }
    enc.stdin.end(); await new Promise((r) => enc.on('close', r));
    console.log(`\nvideo → ${path.relative(ROOT, file)}`); console.timeEnd('render');
  }
  await browser.close(); srv.close();
})();
