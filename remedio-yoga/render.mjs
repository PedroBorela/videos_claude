// node render.mjs                → render completo (precisa de out/mix.wav, do audio.mjs) → out/remedio-yoga.mp4
// node render.mjs --sheet        → contact sheet, um frame por batida (beats.json) → out/contact.png
// node render.mjs --stills=1,2.5 → stills em resolução cheia → out/still_<t>.png
// node render.mjs --from=40 --to=52 → só esse trecho → out/trecho_40-52.mp4 (render por trechos)
// node render.mjs --serve        → prévia (abra /?play e clique)
// Contrato do estúdio: window.seek(t) determinístico, 1080x1920, 30 fps, H.264 yuv420p CRF 16.
// Os controles do estudio.json entram como window.CONTROLES, igual ao Ensaio do Estúdio.
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path'; import { spawn, spawnSync } from 'node:child_process'; import { once } from 'node:events';
import puppeteer from 'puppeteer-core';
const ROOT = import.meta.dirname, OUT = path.join(ROOT, 'out'); fs.mkdirSync(OUT, { recursive: true });
const FPS = 30, W = 1080, H = 1920;
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const CHROME = process.env.CHROME || ['C:/Program Files/Google/Chrome/Application/chrome.exe', '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome', '/usr/bin/chromium', '/usr/bin/google-chrome'].find((p) => fs.existsSync(p));
const arg = (k) => { const a = process.argv.find((v) => v === `--${k}` || v.startsWith(`--${k}=`)); return a === undefined ? undefined : a.includes('=') ? a.slice(a.indexOf('=') + 1) : true; };
const controls = () => { try { return Object.fromEntries(Object.entries(JSON.parse(fs.readFileSync(path.join(ROOT, 'estudio.json'))).controles).map(([k, v]) => [k, v.valor])); } catch { return {}; } };
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.wav': 'audio/wav' };
const srv = http.createServer((rq, rs) => {
  const u = new URL(rq.url, 'http://localhost'), p = path.resolve(ROOT, '.' + (u.pathname === '/' ? '/index.html' : decodeURIComponent(u.pathname)));
  if (!p.startsWith(ROOT + path.sep)) { rs.writeHead(403); return rs.end(); }
  fs.readFile(p, (e, b) => {
    if (e) { rs.writeHead(404); return rs.end(); }
    if (p.endsWith('index.html')) b = Buffer.from(String(b).replace('<head>', '<head><script>window.CONTROLES=' + JSON.stringify(controls()).replace(/</g, '\\u003c') + ';</script>'));
    rs.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); rs.end(b);
  });
});
await new Promise((r) => srv.listen(arg('port') ? +arg('port') : 0, '127.0.0.1', r));
const url = `http://127.0.0.1:${srv.address().port}/`;
if (arg('serve')) console.log('prévia: ' + url + '?play');
else {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--hide-scrollbars', '--force-color-profile=srgb', '--disable-lcd-text', '--font-render-hinting=none', '--no-sandbox'] });
  const pg = await browser.newPage(); await pg.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
  const errors = []; pg.on('pageerror', (e) => { errors.push(e.message); console.error('PAGE ERROR: ' + e.message); });
  pg.on('console', (m) => m.type() === 'error' && console.error('console: ' + m.text()));
  pg.on('response', (r) => { if (r.status() >= 400 && !r.url().includes('favicon')) errors.push(`${r.status()} ${r.url()}`); });
  await pg.goto(url, { waitUntil: 'load' }); await pg.evaluate(() => window.ready);
  const DUR = await pg.evaluate(() => window.DUR);
  const cv = await pg.$('#film');
  const shot = async (t) => { await pg.evaluate((t) => window.seek(t), t); return cv.screenshot({ type: 'png', optimizeForSpeed: true }); };
  if (arg('sheet')) {
    const beats = JSON.parse(fs.readFileSync(path.join(ROOT, 'beats.json'))).beats.filter((b) => b < DUR);
    const step = Math.max(1, +(arg('every') || 1));
    const pick = beats.filter((_, i) => i % step === 0);
    const dir = path.join(OUT, 'sheet'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    for (let i = 0; i < pick.length; i++) fs.writeFileSync(path.join(dir, `b${String(i).padStart(3, '0')}.png`), await shot(Math.min(DUR - 0.04, pick[i] + (+arg('sheet') || 0.25))));
    const cols = 12, rows = Math.ceil(pick.length / cols);
    const p = spawnSync(FFMPEG, ['-v', 'error', '-y', '-framerate', '1', '-i', path.join(dir, 'b%03d.png'), '-vf', `scale=180:320,tile=${cols}x${rows}:padding=6:color=0x555555`, '-frames:v', '1', '-update', '1', path.join(OUT, 'contact.png')], { encoding: 'utf8' });
    if (p.status) throw Error(p.stderr);
    // determinismo: seeks fora de ordem pintam os mesmos pixels
    const a = await shot(39.3), b0 = (await shot(70.1), await shot(4.2), await shot(39.3));
    if (!a.equals(b0)) errors.push('non-deterministic seek');
    console.log(`contact sheet: out/contact.png (${pick.length} frames)`);
  } else if (arg('stills')) {
    for (const t of String(arg('stills')).split(',').map(Number)) fs.writeFileSync(path.join(OUT, `still_${t.toFixed(2)}.png`), await shot(t));
    console.log('stills ok');
  } else {
    const from = +(arg('from') || 0), to = Math.min(DUR, +(arg('to') || DUR));
    const parcial = arg('from') !== undefined || arg('to') !== undefined;
    const video = path.join(OUT, parcial ? `trecho_${from}-${to}.mp4` : 'remedio-yoga.mp4');
    const enc = spawn(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-', '-ss', String(from), '-i', path.join(OUT, 'mix.wav'),
      '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
      '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', '-t', (to - from).toFixed(3), video], { stdio: ['pipe', 'inherit', 'inherit'] });
    const done = once(enc, 'close'), n = Math.round((to - from) * FPS), t0 = Date.now();
    for (let f = 0; f < n; f++) {
      const b = await shot(from + f / FPS);
      if (!enc.stdin.write(b)) await once(enc.stdin, 'drain');
      if (f % 300 === 0) console.log(`frame ${f}/${n} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
    }
    enc.stdin.end(); const [code] = await done; if (code) throw Error('encoder ' + code);
    console.log('vídeo: ' + video);
  }
  fs.writeFileSync(path.join(OUT, 'render-check.json'), JSON.stringify({ errors, dimensions: [W, H], fps: FPS, duration: DUR, deterministic: !errors.includes('non-deterministic seek') }, null, 2));
  await browser.close(); srv.close();
  if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
}
