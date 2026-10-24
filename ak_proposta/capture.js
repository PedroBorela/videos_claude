// Captura as telas reais do protótipo (AK Prototipo v2) e do site akconcept.com.br.
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const OUT = path.join(__dirname, 'assets', 'shots');
fs.mkdirSync(OUT, { recursive: true });
const URL = 'http://127.0.0.1:8765/assets/prototipo/index.html';
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 2 });
  await page.goto(URL, { waitUntil: 'networkidle0' });
  await sleep(1500);
  await page.screenshot({ path: path.join(OUT, '01-dashboard.png') });

  const navs = await page.$$eval('aside nav button', bs => bs.map(b => b.innerText.split('\n')[0].trim()));
  console.log('menu:', navs);
  let i = 2;
  for (const label of navs) {
    await page.evaluate(l => [...document.querySelectorAll('aside nav button')].find(b => b.innerText.startsWith(l)).click(), label);
    await sleep(900);
    const slug = label.normalize('NFD').replace(/[^\w]+/g, '-').toLowerCase();
    await page.screenshot({ path: path.join(OUT, `${String(i++).padStart(2, '0')}-${slug}.png`) });
    await page.screenshot({ path: path.join(OUT, `${String(i - 1).padStart(2, '0')}-${slug}-full.png`), fullPage: true });
  }

  // site atual do cliente
  try {
    const site = await browser.newPage();
    await site.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    await site.goto('https://akconcept.com.br/', { waitUntil: 'networkidle2', timeout: 45000 });
    await sleep(2000);
    await site.screenshot({ path: path.join(OUT, 'site-akconcept.png') });
    const info = await site.evaluate(() => ({
      logos: [...document.images].map(i => i.src).filter(s => /logo|ak/i.test(s)).slice(0, 10),
      fonts: [...new Set([...document.querySelectorAll('h1,h2,p,a,body')].map(e => getComputedStyle(e).fontFamily))],
    }));
    console.log('site:', JSON.stringify(info, null, 1));
  } catch (e) { console.log('site falhou:', e.message); }

  await browser.close();
})();
