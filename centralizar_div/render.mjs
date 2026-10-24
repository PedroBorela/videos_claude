// node render.mjs                  → trilha (-14 LUFS), full ~21.8 s render → out/centralizar_div.mp4 (+ _ig CRF20 copy)
// node render.mjs --sheet          → contact sheet, one frame per beat → out/contact.png
// node render.mjs --stills=1.2,3.4 → full-res stills → out/still_<t>.png
// node render.mjs --serve          → preview server (open /?play, click to start)
// node render.mjs --de=A [--ate=B] → re-render only [A,B) and splice it into the current MP4 (old one kept as _anterior)
// --noaudio reuses out/trilha.wav, --mb=N sets motion-blur subframes
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import ffmpeg from 'ffmpeg-static';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ROOT, 'out');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const FPS = 60, W = 1080, H = 1920;
const NOME = 'centralizar_div';
const arg = (k) => {
  const a = process.argv.find((x) => x === `--${k}` || x.startsWith(`--${k}=`));
  return a === undefined ? undefined : a.includes('=') ? a.split('=')[1] : true;
};
fs.mkdirSync(OUT, { recursive: true });

const beats = JSON.parse(fs.readFileSync(path.join(ROOT, 'beats.json'), 'utf8'));
const DUR = beats.dur;
fs.writeFileSync(path.join(OUT, 'beats.js'), `window.BEATS = ${JSON.stringify(beats)};\n`);

function audio() {
  console.time('trilha');
  const py = spawnSync('python', ['-I', path.join(ROOT, 'make_audio.py')], { encoding: 'utf8' });
  if (py.status !== 0) { console.error(py.stderr); process.exit(1); }
  process.stdout.write(py.stdout);
  const raw = path.join(OUT, 'mix_raw.wav');
  const p1 = spawnSync(ffmpeg, ['-hide_banner', '-i', raw, '-af', 'loudnorm=I=-14:TP=-1:LRA=11:print_format=json', '-f', 'null', '-'], { encoding: 'utf8' });
  const m = JSON.parse(p1.stderr.slice(p1.stderr.lastIndexOf('{'), p1.stderr.lastIndexOf('}') + 1));
  const af = `loudnorm=I=-14:TP=-1:LRA=11:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`;
  spawnSync(ffmpeg, ['-hide_banner', '-y', '-i', raw, '-af', af, '-ar', '48000', '-c:a', 'pcm_s24le', path.join(OUT, 'trilha.wav')]);
  const v = spawnSync(ffmpeg, ['-hide_banner', '-i', path.join(OUT, 'trilha.wav'), '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
  console.log(`loudness: ${v.match(/I:\s+(-?[\d.]+) LUFS/g)?.pop()}, true ${v.match(/Peak:\s+(-?[\d.]+) dBFS/g)?.pop()}`);
  console.timeEnd('trilha');
}

function controles() {
  try { const c = JSON.parse(fs.readFileSync(path.join(ROOT, 'estudio.json'), 'utf8')).controles || {}; return Object.fromEntries(Object.entries(c).map(([k, v]) => [k, v?.valor])); } catch { return {}; }
}

function serve() {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.wav': 'audio/wav', '.json': 'application/json' };
  const srv = http.createServer((req, res) => {
    const u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const f = path.join(ROOT, u === '/' ? 'index.html' : u);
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
  if (!arg('sheet') && !arg('stills') && !(arg('noaudio') && fs.existsSync(path.join(OUT, 'trilha.wav')))) audio();
  const srv = await serve();
  const { browser, pg } = await page(srv);
  if (arg('mb')) await pg.evaluate((n) => window.setMB(n), +arg('mb'));

  if (arg('sheet')) {
    const dir = path.join(OUT, 'sheet');
    fs.mkdirSync(dir, { recursive: true });
    const off = arg('sheet') === true ? 0.6 : +arg('sheet');
    const n = beats.beats.length;
    for (let i = 0; i < n; i++) {
      const t = Math.min(DUR - 1 / FPS, beats.offset + (i + off) * beats.period);
      fs.writeFileSync(path.join(dir, `b${String(i).padStart(2, '0')}.png`), await shot(pg, t));
    }
    spawnSync(ffmpeg, ['-hide_banner', '-y', '-i', path.join(dir, 'b%02d.png'), '-vf', `scale=216:384,tile=10x${Math.ceil(n / 10)}:padding=6:color=0x808080`, '-frames:v', '1', path.join(OUT, 'contact.png')]);
    console.log('contact sheet → out/contact.png');
  } else if (arg('stills')) {
    for (const t of String(arg('stills')).split(',').map(Number)) fs.writeFileSync(path.join(OUT, `still_${t.toFixed(2)}.png`), await shot(pg, t));
    console.log('stills written');
  } else if (arg('de')) {
    // partial re-render: frames from --de=<s> to the end are rendered again; earlier frames come from the current MP4
    console.time('trecho');
    const total = Math.round(FPS * DUR), f0 = Math.round(+arg('de') * FPS), f1 = arg('ate') ? Math.min(total, Math.round(+arg('ate') * FPS)) : total;
    const mp4 = path.join(OUT, `${NOME}.mp4`), old = path.join(OUT, `${NOME}_anterior.mp4`), seg = path.join(OUT, 'trecho.mkv');
    fs.copyFileSync(mp4, old);
    const enc = spawn(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-', '-c:v', 'ffv1', seg], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let f = f0; f < f1; f++) {
      const buf = await shot(pg, f / FPS);
      if (!enc.stdin.write(buf)) await new Promise((r) => enc.stdin.once('drain', r));
    }
    enc.stdin.end();
    await new Promise((r) => enc.on('close', r));
    // old frames before --de, the new segment, old frames from --ate on
    const parts = [], fc = [];
    if (f0 > 0) { fc.push(`[0:v]trim=end_frame=${f0},setpts=PTS-STARTPTS,format=yuv420p[a]`); parts.push('[a]'); }
    fc.push('[1:v]scale=out_color_matrix=bt709,format=yuv420p,setpts=PTS-STARTPTS[b]'); parts.push('[b]');
    if (f1 < total) { fc.push(`[2:v]trim=start_frame=${f1},setpts=PTS-STARTPTS,format=yuv420p[c]`); parts.push('[c]'); }
    fc.push(parts.length > 1 ? `${parts.join('')}concat=n=${parts.length}:v=1:a=0[v]` : '[b]null[v]');
    spawnSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-i', old, '-i', seg, '-i', old, '-i', path.join(OUT, 'trilha.wav'),
      '-filter_complex', fc.join(';'),
      '-map', '[v]', '-map', '3:a', '-r', String(FPS), '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-profile:v', 'high',
      '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', '-t', String(DUR), mp4], { stdio: 'inherit' });
    fs.rmSync(seg);
    spawnSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-i', mp4, '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-c:a', 'copy', '-movflags', '+faststart', path.join(OUT, `${NOME}_ig.mp4`)]);
    console.log(`trecho ${arg('de')}s→${arg('ate') || 'fim'} (${f1 - f0} quadros) emendado em out/${NOME}.mp4 (anterior em ${NOME}_anterior.mp4)`);
    console.timeEnd('trecho');
  } else {
    console.time('render');
    const mp4 = path.join(OUT, `${NOME}.mp4`);
    const enc = spawn(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-', '-i', path.join(OUT, 'trilha.wav'),
      '-vf', 'scale=out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-profile:v', 'high',
      '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
      '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', '-t', String(DUR), mp4], { stdio: ['pipe', 'inherit', 'inherit'] });
    const total = Math.round(FPS * DUR);
    for (let f = 0; f < total; f++) {
      const buf = await shot(pg, f / FPS);
      if (!enc.stdin.write(buf)) await new Promise((r) => enc.stdin.once('drain', r));
      if (f % 60 === 0) process.stdout.write(`\rframe ${f}/${total}`);
    }
    enc.stdin.end();
    await new Promise((r) => enc.on('close', r));
    console.log(`\nvideo → out/${NOME}.mp4`);
    // lighter copy for upload / WhatsApp
    spawnSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-i', mp4, '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-c:a', 'copy', '-movflags', '+faststart', path.join(OUT, `${NOME}_ig.mp4`)]);
    spawnSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-ss', String(B29()), '-i', mp4, '-frames:v', '1', '-q:v', '3', path.join(OUT, 'poster.jpg')]);
    console.timeEnd('render');
  }
  await browser.close();
  srv.close();
})();
function B29() { return +(beats.offset + 47 * beats.period).toFixed(3); }
