const puppeteer = require('puppeteer-core');
(async () => {
  const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  const p = await b.newPage(); await p.setViewport({ width: 1440, height: 900 });
  await p.goto('http://127.0.0.1:8765/assets/prototipo/index.html', { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 800));
  console.log(await p.evaluate(() => {
    const out = [];
    const walk = (el, d) => { const r = el.getBoundingClientRect(); if (r.width < 8 || d > 5) return;
      out.push(`${'  '.repeat(d)}${el.tagName} ${r.x|0},${r.y|0} ${r.width|0}x${r.height|0} "${(el.innerText||'').replace(/\s+/g,' ').slice(0,40)}"`);
      [...el.children].forEach(c => walk(c, d + 1)); };
    const aside = document.querySelector('aside'); walk(aside.nextElementSibling, 0);
    return out.slice(0, 120).join('\n');
  }));
  await b.close();
})();
