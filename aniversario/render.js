// Renderiza index.html quadro a quadro no Chrome headless e codifica em MP4 com o áudio.
const path = require('path');
const { spawn } = require('child_process');
const puppeteer = require('puppeteer-core');
const ffmpeg = require('ffmpeg-static');

const FPS = 30, DUR = 34, TOTAL = FPS * DUR;
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const OUT = process.argv[2] || 'parabens_pedro_borela.mp4';
const ONLY = process.argv[3] ? process.argv[3].split(',').map(Number) : null; // quadros de teste

(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--allow-file-access-from-files'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  const url = 'file:///' + path.resolve(__dirname, 'index.html').replace(/\\/g, '/') + '?render=1';
  await page.goto(url, { waitUntil: 'networkidle0' });
  await page.evaluate(() => window.ready);

  if (ONLY) {
    const fs = require('fs');
    for (const i of ONLY) {
      const b64 = await page.evaluate(i => window.renderFrame(i), i);
      fs.writeFileSync(path.join(__dirname, 'preview', `f${String(i).padStart(4, '0')}.jpg`), Buffer.from(b64.split(',')[1], 'base64'));
    }
    await browser.close();
    return;
  }

  const ff = spawn(ffmpeg, ['-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-i', path.join(__dirname, 'audio.wav'),
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', path.join(__dirname, OUT)],
    { stdio: ['pipe', 'ignore', 'inherit'] });

  const t0 = Date.now();
  for (let i = 0; i < TOTAL; i++) {
    const b64 = await page.evaluate(i => window.renderFrame(i), i);
    const buf = Buffer.from(b64.split(',')[1], 'base64');
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 60 === 0) console.log(`quadro ${i}/${TOTAL} (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
  }
  ff.stdin.end();
  await new Promise(r => ff.on('close', r));
  await browser.close();
  console.log('pronto:', OUT);
})();
