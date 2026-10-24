// Explora o protótipo: abre uma tela, executa cliques por texto e salva screenshot.
// uso: node probe.js "<menu>" "<texto a clicar>|<texto>..." saida.png [dump]
const puppeteer = require('puppeteer-core');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const [menu, clicks = '', out = 'probe.png', dump] = process.argv.slice(2);

(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
  await page.goto('http://127.0.0.1:8765/assets/prototipo/index.html', { waitUntil: 'networkidle0' });
  await sleep(800);
  const clickText = async (txt, scope = 'body') => {
    const box = await page.evaluate((txt, scope) => {
      const norm = s => (s || '').replace(/\s+/g, ' ').trim();
      const els = [...document.querySelectorAll(scope + ' button'), ...document.querySelectorAll(scope + ' *')].filter(e => e.children.length === 0 || e.tagName === 'BUTTON');
      const el = els.find(e => norm(e.innerText).startsWith(txt) && e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().x < 1440);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    }, txt, scope);
    if (!box) { console.log('não achei:', txt); return; }
    await page.mouse.click(box.x, box.y);
    console.log('clique', txt, box);
    await sleep(700);
  };
  await clickText(menu, 'aside nav');
  for (const c of clicks.split('|').filter(Boolean)) await clickText(c, 'main, body > x-dc > div > div:last-child, body');
  if (dump) {
    const items = await page.evaluate(() => [...document.querySelectorAll('button, [onclick], input, select, [role=button]')]
      .map(e => { const r = e.getBoundingClientRect(); return r.width && r.y < 900 ? `${e.tagName} "${(e.innerText || e.value || e.placeholder || '').replace(/\s+/g, ' ').slice(0, 50)}" @${r.x | 0},${r.y | 0} ${r.width | 0}x${r.height | 0}` : null; })
      .filter(Boolean));
    console.log(items.join('\n'));
  }
  await page.screenshot({ path: out });
  await browser.close();
})();
