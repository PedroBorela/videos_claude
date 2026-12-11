// node render.mjs                    → trilha + voz, batidas, loudness, render completo 90 s → out/caf_natal.mp4
// node render.mjs --sheet            → folhas de contato, um quadro por batida → out/contact_*.png
// node render.mjs --stills=1.2,3.4   → quadros em resolução cheia → out/still_<t>.png
// node render.mjs --range=38,48      → só esse trecho (render por trechos) → out/trecho_38-48.mp4
// node render.mjs --serve            → servidor de prévia (abra /?play e clique)
// --noaudio reaproveita beats.json/out/mix.wav
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { mix, writeWav, TL } from './score.mjs';
import { measureBeats } from './beats.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ROOT, 'out');
const FPS = 30, DUR = TL.dur, W = 1080, H = 1920;
const CHROME = process.env.CHROME || ['C:/Program Files/Google/Chrome/Application/chrome.exe', '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome', '/usr/bin/chromium', '/usr/bin/google-chrome'].find((p) => fs.existsSync(p));
const FFMPEG = process.env.FFMPEG || (await import('ffmpeg-static').then((m) => m.default).catch(() => null)) || 'ffmpeg';
const arg = (k) => {
  const a = process.argv.find((x) => x === `--${k}` || x.startsWith(`--${k}=`));
  return a === undefined ? undefined : a.includes('=') ? a.split('=')[1] : true;
};
fs.mkdirSync(OUT, { recursive: true });

function dados(beats) {
  const falas = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/voz/falas.json'), 'utf8'));
  fs.writeFileSync(path.join(OUT, 'dados.js'), `window.BEATS = ${JSON.stringify(beats)};\nwindow.FALAS = ${JSON.stringify(falas)};\n`);
}

function audio() {
  console.time('audio');
  const r = mix();
  const raw = path.join(OUT, 'mix_raw.wav');
  writeWav(raw, [r.L, r.R]);
  const beats = measureBeats(r.musicMono);
  fs.writeFileSync(path.join(ROOT, 'beats.json'), JSON.stringify(beats, null, 2));
  console.log(`batidas: ${beats.bpm} BPM, offset ${beats.offset}s, ${beats.matched} ataques, resíduo ${beats.residualRmsMs}ms`);
  // loudnorm em dois passes: -14 LUFS, -1 dBTP
  const p1 = spawnSync(FFMPEG, ['-hide_banner', '-i', raw, '-af', 'loudnorm=I=-14:TP=-1:LRA=11:print_format=json', '-f', 'null', '-'], { encoding: 'utf8' });
  const m = JSON.parse(p1.stderr.slice(p1.stderr.lastIndexOf('{'), p1.stderr.lastIndexOf('}') + 1));
  const af = `loudnorm=I=-14:TP=-1:LRA=11:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`;
  spawnSync(FFMPEG, ['-hide_banner', '-y', '-i', raw, '-af', af, '-ar', '48000', '-c:a', 'pcm_s24le', path.join(OUT, 'mix.wav')]);
  const v = spawnSync(FFMPEG, ['-hide_banner', '-i', path.join(OUT, 'mix.wav'), '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
  console.log(`loudness: ${v.match(/I:\s+(-?[\d.]+) LUFS/g)?.pop()}, ${v.match(/Peak:\s+(-?[\d.]+) dBFS/g)?.pop()}`);
  console.timeEnd('audio');
  return beats;
}

function controles() {
  try { const c = JSON.parse(fs.readFileSync(path.join(ROOT, 'estudio.json'), 'utf8')).controles || {}; return Object.fromEntries(Object.entries(c).map(([k, v]) => [k, v?.valor])); } catch { return {}; }
}

function serve() {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.wav': 'audio/wav', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png' };
  const srv = http.createServer((req, res) => {
    const u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const f = path.join(ROOT, u === '/' ? 'index.html' : u);
    if (!f.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
    fs.readFile(f, (err, data) => {
      if (err) { res.writeHead(404); return res.end(); }
      // os mesmos controles que o Estúdio injeta (estudio.json → window.CONTROLES), para os dois renders baterem
      if (f === path.join(ROOT, 'index.html')) data = Buffer.from(String(data).replace('<script', `<script>window.CONTROLES=${JSON.stringify(controles()).replace(/</g, '\\u003c')};</script>\n<script`));
      res.writeHead(200, { 'content-type': types[path.extname(f).toLowerCase()] || 'application/octet-stream' });
      res.end(data);
    });
  });
  return new Promise((r) => srv.listen(arg('port') ? +arg('port') : 0, '127.0.0.1', () => r(srv)));
}

async function page(srv) {
  const browser = await puppeteer.launch({
    executablePath: CHROME, headless: true,
    args: ['--hide-scrollbars', '--force-color-profile=srgb', '--disable-lcd-text', '--font-render-hinting=none', '--no-sandbox'],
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

async function encode(pg, t0, t1, file) {
  const enc = spawn(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
    '-ss', String(t0), '-t', String(t1 - t0), '-i', path.join(OUT, 'mix.wav'),
    '-vf', 'scale=out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-profile:v', 'high',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', '-t', String(t1 - t0), file], { stdio: ['pipe', 'inherit', 'inherit'] });
  const f0 = Math.round(t0 * FPS), f1 = Math.round(t1 * FPS);
  for (let f = f0; f < f1; f++) {
    const buf = await shot(pg, f / FPS);
    if (!enc.stdin.write(buf)) await new Promise((r) => enc.stdin.once('drain', r));
    if (f % 30 === 0) process.stdout.write(`\rquadro ${f - f0}/${f1 - f0}`);
  }
  enc.stdin.end();
  await new Promise((r) => enc.on('close', r));
  console.log(`\nvídeo → ${path.relative(ROOT, file)}`);
}

(async () => {
  const reuse = arg('noaudio') && fs.existsSync(path.join(ROOT, 'beats.json')) && fs.existsSync(path.join(OUT, 'mix.wav'));
  const beats = reuse ? JSON.parse(fs.readFileSync(path.join(ROOT, 'beats.json'))) : audio();
  dados(beats);
  if (arg('serve')) { const srv = await serve(); console.log(`prévia: http://127.0.0.1:${srv.address().port}/?play`); return; }
  const srv = await serve();
  const { browser, pg } = await page(srv);

  if (arg('sheet')) {
    // uma folha por cena: um quadro por batida (na fase 0,6 da batida), 216×384 cada
    const dir = path.join(OUT, 'sheet');
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
    const off = arg('sheet') === true ? 0.6 : +arg('sheet');
    const so = arg('cenas') ? String(arg('cenas')).split(',') : null;
    for (const c of TL.cenas) {
      if (so && !so.includes(c.id)) continue;
      const d = path.join(dir, c.id); fs.mkdirSync(d);
      let n = 0;
      for (const b of beats.beats) {
        const t = b + off * beats.period;
        if (t < c.a || t >= c.z) continue;
        fs.writeFileSync(path.join(d, `b${String(n++).padStart(2, '0')}.png`), await shot(pg, t));
      }
      const cols = Math.min(n, 8), rows = Math.ceil(n / cols);
      spawnSync(FFMPEG, ['-hide_banner', '-y', '-i', path.join(d, 'b%02d.png'), '-vf', `scale=216:384,tile=${cols}x${rows}:padding=6:color=0x808080`, '-frames:v', '1', path.join(OUT, `contact_${c.id}.png`)]);
      console.log(`folha → out/contact_${c.id}.png (${n} batidas, ${c.a}–${c.z} s)`);
    }
  } else if (arg('stills')) {
    for (const t of String(arg('stills')).split(',').map(Number)) fs.writeFileSync(path.join(OUT, `still_${t.toFixed(2)}.png`), await shot(pg, t));
    console.log('quadros gravados');
  } else if (arg('range')) {
    const [a, b] = String(arg('range')).split(',').map(Number);
    await encode(pg, a, b, path.join(OUT, `trecho_${a}-${b}.mp4`));
  } else {
    console.time('render');
    await encode(pg, 0, DUR, path.join(OUT, 'caf_natal.mp4'));
    console.timeEnd('render');
  }
  await browser.close();
  srv.close();
})();
