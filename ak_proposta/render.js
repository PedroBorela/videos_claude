// node render.js <fmt 16x9|9x16|1x1> [sheet]
const path = require('path'), fs = require('fs');
const { spawn } = require('child_process');
const puppeteer = require('puppeteer-core');
const ffmpeg = require('ffmpeg-static');

const FMT = process.argv[2] || '16x9';
const SHEET = process.argv[3] === 'sheet';
const SIZES = { '16x9': [1920, 1080], '9x16': [1080, 1920], '1x1': [1080, 1080] };
const [W, H] = SIZES[FMT];
const FPS = 30, DUR = 20, N = FPS * DUR;
const BEATS = [[2.7, '1 · Gancho'], [5.4, '2 · Produto'], [7.9, '3a · IA no WhatsApp'], [10.4, '3b · Status em 1 clique'],
               [13.3, '3c · Leads qualificados'], [16.3, '4 · 5 ferramentas → 1'], [19.2, '5 · Logo + CTA']];
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true,
    args: ['--hide-scrollbars', '--force-color-profile=srgb'] });
  const page = await browser.newPage();
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
  await page.goto(`http://127.0.0.1:8765/comp.html?render=1&fmt=${FMT}`, { waitUntil: 'networkidle0' });
  await page.evaluate(() => window.ready);

  const outDir = path.join(__dirname, 'out'); fs.mkdirSync(outDir, { recursive: true });
  let ff = null;
  if (!SHEET) {
    ff = spawn(ffmpeg, ['-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
      '-i', path.join(__dirname, 'audio.wav'), '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p',
      '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', path.join(outDir, `ak_proposta_${FMT}.mp4`)],
      { stdio: ['pipe', 'ignore', 'inherit'] });
  }
  const want = new Set(BEATS.map(([t]) => Math.round(t * FPS)));
  for (let i = 0; i < N; i++) {
    const t = i / FPS;
    const acted = await page.evaluate(t => window.seek(t), t);
    if (acted) { await sleep(550); await page.evaluate(t => window.seek(t), t); }
    if (SHEET && !want.has(i)) continue;
    const buf = await page.screenshot({ type: SHEET ? 'png' : 'jpeg', quality: SHEET ? undefined : 93 });
    if (SHEET) fs.writeFileSync(path.join(outDir, `sheet_${FMT}_${String(i).padStart(3, '0')}.png`), buf);
    else if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (!SHEET && i % 60 === 0) console.log(`${FMT}: quadro ${i}/${N}`);
  }
  if (ff) { ff.stdin.end(); await new Promise(r => ff.on('close', r)); }

  if (SHEET) {
    // monta a folha de contato
    const imgs = BEATS.map(([t, label]) => ({ label, t, src: 'data:image/png;base64,' + fs.readFileSync(path.join(outDir, `sheet_${FMT}_${String(Math.round(t * FPS)).padStart(3, '0')}.png`)).toString('base64') }));
    const cols = FMT === '9x16' ? 7 : 4, tw = FMT === '9x16' ? 300 : 460, th = Math.round(tw * H / W);
    const html = `<body style="margin:0;background:#1b0a1a;font-family:'Segoe UI',sans-serif;color:#fff;padding:28px">
      <div style="font-size:22px;font-weight:700;margin-bottom:18px">Sistema AK · contact sheet ${FMT} · 1 quadro por beat</div>
      <div style="display:grid;grid-template-columns:repeat(${cols},${tw}px);gap:18px">${imgs.map(o => `<div><img src="${o.src}" style="width:${tw}px;height:${th}px;border-radius:8px;display:block">
      <div style="font-size:15px;margin-top:8px;opacity:.9">${o.label} <span style="opacity:.55">· ${o.t.toFixed(1)}s</span></div></div>`).join('')}</div></body>`;
    const sp = await browser.newPage();
    await sp.setViewport({ width: cols * (tw + 18) + 56, height: 400, deviceScaleFactor: 1 });
    await sp.setContent(html, { waitUntil: 'load' });
    await sp.screenshot({ path: path.join(__dirname, `contact_sheet_${FMT}.png`), fullPage: true });
  }
  await browser.close();
  console.log('ok', FMT, SHEET ? 'sheet' : 'video');
})();
