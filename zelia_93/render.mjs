// Zélia, 93 · reel com narração do filho, sobre envelhecer e cuidar.
// node render.mjs                  → trilha (com a narração), batidas, loudness, render completo → out/zelia_93.mp4
// node render.mjs --frames         → (uma vez) extrai os quadros da caminhada em câmera lenta → video/frames/
// node render.mjs --sheet          → folha de contato, um quadro por batida → out/contact.png
// node render.mjs --stills=1.2,3.4 → quadros em resolução cheia → out/still_<t>.png
// node render.mjs --range=12-20    → só esse trecho → out/trecho_12-20.mp4
// node render.mjs --serve          → servidor de prévia (abra /?play e clique)
// --noaudio reaproveita beats.json/score.wav
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import ffmpegStatic from 'ffmpeg-static';
import { synth, writeWav, DUR, BEATS } from './score.mjs';
import { measureBeats } from './beats.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ROOT, 'out');
const ffmpeg = process.env.FFMPEG || ffmpegStatic;
const CHROME = process.env.CHROME || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',
  '/usr/bin/google-chrome', '/usr/bin/chromium',
].find((p) => fs.existsSync(p));
// 30 fps: a caminhada original é 30 fps; em câmera lenta (0,75×, quadros interpolados) cada quadro do filme tem o seu
const FPS = 30, W = 1080, H = 1920;
const arg = (k) => {
  const a = process.argv.find((x) => x === `--${k}` || x.startsWith(`--${k}=`));
  return a === undefined ? undefined : a.includes('=') ? a.split('=')[1] : true;
};
fs.mkdirSync(OUT, { recursive: true });

function frames() {
  // video/caminhada.mp4 (464×832, 30 fps, 55,6 s) → interpola para 40 fps e toca a 0,75× → 30 fps, 74 s
  const lenta = path.join(ROOT, 'video', 'caminhada_lenta.mp4');
  if (!fs.existsSync(lenta)) {
    console.log('câmera lenta (interpolação de movimento, alguns minutos)…');
    spawnSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-i', path.join(ROOT, 'video', 'caminhada.mp4'), '-an', '-vf',
      'minterpolate=fps=40:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1,setpts=PTS*4/3,fps=30', '-c:v', 'libx264', '-crf', '12', '-preset', 'fast', lenta], { stdio: 'inherit' });
  }
  const dir = path.join(ROOT, 'video', 'frames');
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  // amplia com lanczos para a largura do quadro cheio, nitidez leve, cor um pouco mais quente
  spawnSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-i', lenta, '-vf',
    'scale=1080:-2:flags=lanczos,unsharp=5:5:0.6,eq=saturation=1.06:gamma=1.02,colorbalance=rs=0.02:bs=-0.02', '-q:v', '3', path.join(dir, 'f%05d.jpg')], { stdio: 'inherit' });
  console.log(`quadros: ${fs.readdirSync(dir).length}`);
}

function audio() {
  console.time('trilha');
  const raw = path.join(OUT, 'score_raw.wav');
  const { mix, musMono } = synth();
  writeWav(raw, mix);
  const beats = measureBeats(musMono, { count: BEATS, fc: 400 });
  fs.writeFileSync(path.join(ROOT, 'beats.json'), JSON.stringify(beats, null, 2));
  console.log(`batidas: ${beats.bpm} BPM, offset ${beats.offset}s, ${beats.matched} onsets, resíduo ${beats.residualRmsMs}ms`);
  // loudnorm em duas passadas: -14 LUFS, -1,5 dBTP
  const p1 = spawnSync(ffmpeg, ['-hide_banner', '-i', raw, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], { encoding: 'utf8' });
  const m = JSON.parse(p1.stderr.slice(p1.stderr.lastIndexOf('{'), p1.stderr.lastIndexOf('}') + 1));
  const af = `loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`;
  spawnSync(ffmpeg, ['-hide_banner', '-y', '-i', raw, '-af', af, '-ar', '48000', '-c:a', 'pcm_s24le', path.join(OUT, 'score.wav')]);
  const v = spawnSync(ffmpeg, ['-hide_banner', '-i', path.join(OUT, 'score.wav'), '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
  const I = v.match(/I:\s+(-?[\d.]+) LUFS/g)?.pop(), TP = v.match(/Peak:\s+(-?[\d.]+) dBFS/g)?.pop();
  console.log(`loudness: ${I}, true ${TP}`);
  console.timeEnd('trilha');
  return beats;
}

function controles() {
  try { const c = JSON.parse(fs.readFileSync(path.join(ROOT, 'estudio.json'), 'utf8')).controles || {}; return Object.fromEntries(Object.entries(c).map(([k, v]) => [k, v?.valor])); } catch { return {}; }
}

function serve() {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.wav': 'audio/wav', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
  const srv = http.createServer((req, res) => {
    const u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (u === '/tempo.js') {
      res.writeHead(200, { 'content-type': 'text/javascript' }); return res.end(`window.TEMPO = ${fs.readFileSync(path.join(ROOT, 'tempo.json'), 'utf8')};\n`);
    }
    if (u === '/beats.js') {
      const b = fs.existsSync(path.join(ROOT, 'beats.json')) ? fs.readFileSync(path.join(ROOT, 'beats.json'), 'utf8') : 'null';
      res.writeHead(200, { 'content-type': 'text/javascript' }); return res.end(`window.BEATS = ${b};\n`);
    }
    if (u === '/frames.js') {
      const d = path.join(ROOT, 'video', 'frames'), n = fs.existsSync(d) ? fs.readdirSync(d).filter((f) => f.endsWith('.jpg')).length : 0;
      res.writeHead(200, { 'content-type': 'text/javascript' }); return res.end(`window.QUADROS = ${n};\n`);
    }
    const f = path.join(ROOT, u === '/' ? 'index.html' : u);
    if (!f.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
    fs.readFile(f, (err, data) => {
      if (err) { res.writeHead(404); return res.end(); }
      // mesmos controles que o Estúdio injeta (estudio.json → window.CONTROLES), para os dois renders baterem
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
    args: ['--hide-scrollbars', '--force-color-profile=srgb', '--disable-lcd-text', '--font-render-hinting=none', '--no-sandbox'],
  });
  const pg = await browser.newPage();
  await pg.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
  pg.on('pageerror', (e) => console.error('PAGE ERROR', e.message));
  pg.on('console', (m) => (m.type() === 'error' || m.type() === 'warn') && console.error('console:', m.text()));
  await pg.goto(`http://127.0.0.1:${srv.address().port}/`, { waitUntil: 'load' });
  await pg.evaluate(() => window.ready);
  return { browser, pg };
}
// seek é assíncrono: espera o quadro da caminhada decodificar antes de pintar
const shot = async (pg, t) => {
  await pg.evaluate((t) => window.seek(t), t);
  return pg.screenshot({ type: 'jpeg', quality: 95, optimizeForSpeed: true });
};

async function encode(pg, t0, t1, file, withAudio = true) {
  const a = withAudio ? ['-ss', String(t0), '-t', String(t1 - t0), '-i', path.join(OUT, 'score.wav')] : [];
  const enc = spawn(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-', ...a,
    '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-profile:v', 'high',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    ...(withAudio ? ['-c:a', 'aac', '-b:a', '256k'] : []), '-movflags', '+faststart', '-t', String(t1 - t0), file], { stdio: ['pipe', 'inherit', 'inherit'] });
  const f0 = Math.round(t0 * FPS), f1 = Math.round(t1 * FPS);
  for (let f = f0; f < f1; f++) {
    const buf = await shot(pg, f / FPS);
    if (!enc.stdin.write(buf)) await new Promise((r) => enc.stdin.once('drain', r));
    if (f % 30 === 0) process.stdout.write(`\rquadro ${f - f0}/${f1 - f0}`);
  }
  enc.stdin.end();
  await new Promise((r) => enc.on('close', r));
}

(async () => {
  if (arg('frames')) { frames(); return; }
  if (arg('serve')) { const srv = await serve(); console.log(`prévia: http://127.0.0.1:${srv.address().port}/?play`); return; }
  const reuse = arg('noaudio') && fs.existsSync(path.join(ROOT, 'beats.json')) && fs.existsSync(path.join(OUT, 'score.wav'));
  const beats = reuse ? JSON.parse(fs.readFileSync(path.join(ROOT, 'beats.json'))) : audio();
  if (arg('audioonly')) return;
  const srv = await serve();
  const { browser, pg } = await page(srv);

  if (arg('sheet')) {
    const dir = path.join(OUT, 'sheet');
    fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    const off = arg('sheet') === true ? 0.6 : +arg('sheet');
    const ts = beats.beats.map((b) => Math.min(DUR - 1 / FPS, b + off * beats.period));
    for (let i = 0; i < ts.length; i++) {
      await pg.evaluate((t) => window.seek(t), ts[i]);
      fs.writeFileSync(path.join(dir, `b${String(i).padStart(2, '0')}.png`), await pg.screenshot({ type: 'png' }));
    }
    const cols = 11;
    spawnSync(ffmpeg, ['-hide_banner', '-y', '-i', path.join(dir, 'b%02d.png'), '-vf', `scale=270:480,tile=${cols}x${Math.ceil(ts.length / cols)}:padding=4:color=0x808080`, '-frames:v', '1', path.join(OUT, 'contact.png')]);
    console.log('folha de contato → out/contact.png  (' + ts.map((t, i) => `${i}:${t.toFixed(1)}`).join(' ') + ')');
  } else if (arg('stills')) {
    for (const t of String(arg('stills')).split(',').map(Number)) { await pg.evaluate((t) => window.seek(t), t); fs.writeFileSync(path.join(OUT, `still_${t.toFixed(2)}.png`), await pg.screenshot({ type: 'png' })); }
    console.log('quadros gravados');
  } else if (arg('range')) {
    const [a, b] = String(arg('range')).split('-').map(Number);
    const file = path.join(OUT, `trecho_${a}-${b}.mp4`);
    console.time('render'); await encode(pg, a, b, file); console.log(`\nvídeo → ${path.relative(ROOT, file)}`); console.timeEnd('render');
  } else {
    console.time('render');
    await encode(pg, 0, DUR, path.join(OUT, 'zelia_93.mp4'));
    console.log('\nvídeo → out/zelia_93.mp4');
    // capa do card no Estúdio: o nome dela sobre a caminhada
    await pg.evaluate((t) => window.seek(t), 7.0);
    fs.writeFileSync(path.join(ROOT, 'poster.jpg'), await pg.screenshot({ type: 'jpeg', quality: 90 }));
    console.timeEnd('render');
  }
  await browser.close();
  srv.close();
})();
