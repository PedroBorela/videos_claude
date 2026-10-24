// node render.mjs                  → voice clean-up, score, mix, loudness, full render → out/natureza_historia.mp4
// node render.mjs --sheet          → contact sheet, one frame per beat → out/contact.png
// node render.mjs --stills=1.2,3.4 → full-res stills → out/still_<t>.png
// --noaudio reuses out/score.wav
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import ffmpeg from 'ffmpeg-static';
import { synth, mix, writeWav, readRawMono, BPM, BEAT, OFFSET } from './score.mjs';
import { measureBeats } from './beats.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ROOT, 'out');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const FPS = 30, DUR = 59, W = 1080, H = 1920;
const arg = (k) => {
  const a = process.argv.find((x) => x === `--${k}` || x.startsWith(`--${k}=`));
  return a === undefined ? undefined : a.includes('=') ? a.split('=')[1] : true;
};
fs.mkdirSync(OUT, { recursive: true });
const run = (args) => spawnSync(ffmpeg, ['-hide_banner', ...args], { encoding: 'utf8', maxBuffer: 1 << 28 });

function audio() {
  console.time('audio');
  // narration clean-up: rumble, hiss, mud, presence, sibilance, gentle levelling
  const voiceRaw = path.join(OUT, 'voice.raw');
  run(['-y', '-i', path.join(ROOT, 'src.mp4'), '-vn', '-ac', '1', '-ar', '48000', '-af',
    'highpass=f=110,afftdn=nf=-30:nr=8,equalizer=f=300:t=q:w=1.0:g=-4,equalizer=f=2600:t=q:w=1.2:g=4,highshelf=f=7000:g=3,deesser=i=0.35,acompressor=threshold=-24dB:ratio=3:attack=6:release=140:makeup=4,alimiter=limit=0.7:level=false',
    '-f', 'f32le', voiceRaw]);
  const voice = readRawMono(voiceRaw);
  const music = synth();
  writeWav(path.join(OUT, 'music_only.wav'), music);
  const raw = path.join(OUT, 'mix_raw.wav');
  writeWav(raw, mix(music, voice));
  writeWav(path.join(OUT, 'music_ducked.wav'), mix(music, voice, { musicOnly: true }));
  writeWav(path.join(OUT, 'voice_only.wav'), [voice, voice]);
  for (const f of ['voice_only', 'music_ducked']) { const o = run(['-i', path.join(OUT, f + '.wav'), '-af', 'ebur128', '-f', 'null', '-']).stderr; console.log(`${f}: ${o.match(/I:\s+(-?[\d.]+) LUFS/g)?.pop()}`); }
  // beat grid of the score (the score is synthesized on this grid; graphics accents use it)
  const mono = new Float32Array(music[0].length); for (let i = 0; i < mono.length; i++) mono[i] = (music[0][i] + music[1][i]) / 2;
  const m0 = measureBeats(mono, { count: 90, minBpm: 80, maxBpm: 120 });
  console.log(`measured: ${m0.bpm} BPM, offset ${m0.offset}s, ${m0.matched} onsets, residual ${m0.residualRmsMs}ms (designed ${BPM} BPM)`);
  const beats = { bpm: m0.bpm, period: m0.period, offset: m0.offset, barOffset: +(OFFSET + Math.round((m0.offset - OFFSET) / m0.period) * 0 ).toFixed(5), designedBpm: BPM, designedPeriod: BEAT };
  fs.writeFileSync(path.join(ROOT, 'beats.json'), JSON.stringify(beats, null, 2));
  fs.writeFileSync(path.join(OUT, 'beats.js'), `window.BEATS = ${JSON.stringify(beats)};\n`);
  // two-pass loudnorm to -14 LUFS, -1 dBTP
  const tilt = path.join(OUT, 'mix_tilt.wav');
  run(['-y', '-i', raw, '-af', 'highpass=f=45,lowshelf=f=130:g=-12,equalizer=f=420:t=q:w=0.9:g=-5,highshelf=f=1100:g=8,highshelf=f=9000:g=-8', '-c:a', 'pcm_f32le', tilt]);
  const p1 = run(['-i', tilt, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=9:print_format=json', '-f', 'null', '-']);
  const m = JSON.parse(p1.stderr.slice(p1.stderr.lastIndexOf('{'), p1.stderr.lastIndexOf('}') + 1));
  const af = `loudnorm=I=-14:TP=-1.5:LRA=9:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`;
  run(['-y', '-i', tilt, '-af', af, '-ar', '48000', '-c:a', 'pcm_s24le', path.join(OUT, 'score.wav')]);
  const v = run(['-i', path.join(OUT, 'score.wav'), '-af', 'ebur128=peak=true', '-f', 'null', '-']).stderr;
  console.log(`loudness: ${v.match(/I:\s+(-?[\d.]+) LUFS/g)?.pop()}, true ${v.match(/Peak:\s+(-?[\d.]+) dBFS/g)?.pop()}`);
  console.timeEnd('audio');
}

function serve() {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.ttf': 'font/ttf', '.wav': 'audio/wav', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
  const srv = http.createServer((req, res) => {
    const u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const f = path.join(ROOT, u === '/' ? 'index.html' : u);
    fs.readFile(f, (err, data) => {
      if (err) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'content-type': types[path.extname(f).toLowerCase()] || 'application/octet-stream', 'cache-control': 'max-age=3600' });
      res.end(data);
    });
  });
  return new Promise((r) => srv.listen(0, '127.0.0.1', () => r(srv)));
}

async function page(srv) {
  const browser = await puppeteer.launch({
    executablePath: CHROME, headless: true,
    args: ['--hide-scrollbars', '--force-color-profile=srgb', '--disable-lcd-text', '--font-render-hinting=none'],
  });
  const pg = await browser.newPage();
  await pg.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
  pg.on('pageerror', (e) => console.error('PAGE ERROR', e.message));
  pg.on('console', (m) => m.type() === 'error' && !m.text().includes('404') && console.error('console:', m.text()));
  await pg.goto(`http://127.0.0.1:${srv.address().port}/`, { waitUntil: 'load' });
  await pg.evaluate(() => window.ready);
  return { browser, pg };
}
const shot = async (pg, t) => {
  await pg.evaluate((t) => window.seek(t), t);
  return pg.screenshot({ type: 'png', optimizeForSpeed: true });
};

(async () => {
  if (!arg('noaudio') || !fs.existsSync(path.join(OUT, 'score.wav'))) audio();
  const srv = await serve();
  const { browser, pg } = await page(srv);

  if (arg('sheet')) {
    const dir = path.join(OUT, 'sheet');
    fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    const step = arg('sheet') === true ? 0.8 : +arg('sheet');
    let i = 0;
    for (let t = 0.2; t < DUR; t += step) fs.writeFileSync(path.join(dir, `b${String(i++).padStart(2, '0')}.png`), await shot(pg, t));
    run(['-y', '-i', path.join(dir, 'b%02d.png'), '-vf', 'scale=216:384,tile=12x7:padding=4:color=0x808080', '-frames:v', '1', path.join(OUT, 'contact.png')]);
    console.log('contact sheet → out/contact.png');
  } else if (arg('stills')) {
    for (const t of String(arg('stills')).split(',').map(Number)) fs.writeFileSync(path.join(OUT, `still_${t.toFixed(2)}.png`), await shot(pg, t));
    console.log('stills written');
  } else {
    console.time('render');
    const enc = spawn(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-', '-i', path.join(OUT, 'score.wav'),
      '-vf', 'scale=out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-profile:v', 'high',
      '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
      '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', '-t', String(DUR), path.join(OUT, 'natureza_historia.mp4')], { stdio: ['pipe', 'inherit', 'inherit'] });
    const total = FPS * DUR;
    for (let f = 0; f < total; f++) {
      const buf = await shot(pg, f / FPS);
      if (!enc.stdin.write(buf)) await new Promise((r) => enc.stdin.once('drain', r));
      if (f % 60 === 0) process.stdout.write(`\rframe ${f}/${total}`);
    }
    enc.stdin.end();
    await new Promise((r) => enc.on('close', r));
    console.log('\nvideo → out/natureza_historia.mp4');
    console.timeEnd('render');
  }
  await browser.close();
  srv.close();
})();
