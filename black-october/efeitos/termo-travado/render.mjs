// node render.mjs           → out/termo-travado.mp4 (1080x1920, 30 fps, H.264 yuv420p CRF 16, clicks on every cut)
// node render.mjs --sheet   → out/contact.png (one frame every 0.15 s) + determinism check
// node render.mjs --serve   → preview server
// estudio.json controles are injected as window.CONTROLES like the Estúdio's Ensaio.
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path'; import { createRequire } from 'node:module'; import { spawn, spawnSync } from 'node:child_process'; import { once } from 'node:events';
const req = createRequire(new URL('../../../showreel/package.json', import.meta.url)), puppeteer = req('puppeteer-core'), ffmpeg = req('ffmpeg-static');
const ROOT = import.meta.dirname, OUT = path.join(ROOT, 'out'), SFX = path.join(ROOT, '../../../sfx_lib/sounds'); fs.mkdirSync(OUT, { recursive: true });
const FPS = 30, W = 1080, H = 1920;
const arg = (k) => { const a = process.argv.find((v) => v === `--${k}` || v.startsWith(`--${k}=`)); return a === undefined ? undefined : a.includes('=') ? a.slice(a.indexOf('=') + 1) : true; };
const controls = () => { try { return Object.fromEntries(Object.entries(JSON.parse(fs.readFileSync(path.join(ROOT, 'estudio.json'))).controles).map(([k, v]) => [k, v.valor])); } catch { return {}; } };
const types = { '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2' };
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
if (arg('serve')) console.log('preview: ' + url);
else {
  const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--hide-scrollbars', '--force-color-profile=srgb', '--disable-lcd-text', '--font-render-hinting=none'] });
  const pg = await browser.newPage(); await pg.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
  const errors = []; pg.on('pageerror', (e) => { errors.push(e.message); console.error('PAGE ERROR: ' + e.message); });
  pg.on('response', (r) => { if (r.status() >= 400 && !r.url().includes('favicon')) errors.push(`${r.status()} ${r.url()}`); });
  await pg.goto(url, { waitUntil: 'load' }); await pg.evaluate(() => window.ready);
  const { dur, cuts, fimT } = await pg.evaluate(() => ({ dur: window.DUR, cuts: plan.cuts, fimT: plan.fimT }));
  const cv = await pg.$('#film');
  const shot = async (t) => { await pg.evaluate((t) => window.seek(t), t); return cv.screenshot({ type: 'png', optimizeForSpeed: true }); };
  if (arg('sheet')) {
    const dir = path.join(OUT, 'sheet'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    const ts = []; for (let t = 0.05; t < dur; t += 0.15) ts.push(t);
    for (let i = 0; i < ts.length; i++) fs.writeFileSync(path.join(dir, `b${String(i).padStart(2, '0')}.png`), await shot(ts[i]));
    const cols = 8, rows = Math.ceil(ts.length / cols);
    const p = spawnSync(ffmpeg, ['-v', 'error', '-y', '-framerate', '1', '-i', path.join(dir, 'b%02d.png'), '-vf', `scale=270:480,tile=${cols}x${rows}:padding=6:color=0x555555`, '-frames:v', '1', '-update', '1', path.join(OUT, 'contact.png')], { encoding: 'utf8' });
    if (p.status) throw Error(p.stderr);
    const a = await shot(1.7), b0 = (await shot(dur - .1), await shot(0.4), await shot(1.7));
    if (!a.equals(b0)) errors.push('non-deterministic seek');
    console.log(`contact sheet: out/contact.png (${ts.length} frames)`);
  } else if (arg('stills')) {
    for (const t of String(arg('stills')).split(',').map(Number)) fs.writeFileSync(path.join(OUT, `still_${t.toFixed(2)}.png`), await shot(t));
    console.log('stills written');
  } else {
    // sound (synthesized, gerar_sons.py): a lens-autofocus whirr on every print, a pro-flash charging
    // whine that climbs until the last cut, and the flash firing (crack_flash) when the last print locks
    const ps = spawnSync('python', ['-I', path.join(ROOT, 'gerar_sons.py'), String(fimT)], { encoding: 'utf8' });
    if (ps.status) throw Error(ps.stderr);
    const SONS = path.join(ROOT, 'sons'), som = (n) => path.join(SONS, n + '.wav'), lib = (n) => path.join(SFX, n + '.wav');
    const hits = [[som('flash_carga'), 0, -14], [lib('crack_flash'), fimT, -3],
      ...[0, ...cuts].map((c, i) => [som('foco_' + (i % 3 + 1)), c, -9])];
    const ins = [], fl = [];
    hits.forEach(([s, t, db], i) => { ins.push('-i', s); fl.push(`[${i}:a]volume=${db}dB,adelay=${Math.round(t * 1000)}:all=1[a${i}]`); });
    fl.push(hits.map((_, i) => `[a${i}]`).join('') + `amix=inputs=${hits.length}:normalize=0,apad,atrim=0:${dur}[mix]`);
    const wav = path.join(OUT, 'mix.wav');
    const pa = spawnSync(ffmpeg, ['-v', 'error', '-y', ...ins, '-filter_complex', fl.join(';'), '-map', '[mix]', '-ar', '48000', wav], { encoding: 'utf8' });
    if (pa.status) throw Error(pa.stderr);
    const video = path.join(OUT, 'termo-travado.mp4');
    const enc = spawn(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-', '-i', wav,
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
      '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', '-t', dur.toFixed(3), video], { stdio: ['pipe', 'inherit', 'inherit'] });
    const done = once(enc, 'close'), n = Math.round(dur * FPS);
    for (let f = 0; f < n; f++) { const b = await shot(f / FPS); if (!enc.stdin.write(b)) await once(enc.stdin, 'drain'); }
    enc.stdin.end(); const [code] = await done; if (code) throw Error('encoder ' + code);
    console.log('video: ' + video);
  }
  await browser.close(); srv.close();
  if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
}
