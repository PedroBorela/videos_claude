// Strips for the "termo travado" effect: one horizontal band per article, centred on the exact
// on-page rectangle of the term (DOM Range, no OCR), light theme, original language.
//   node prints/termo.mjs  -> efeitos/termo-travado/faixas/<id>.png + faixas.json {id: {src, url, termo:[x,y,w,h] px}}
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(DIR, '..', 'efeitos', 'termo-travado', 'faixas');
fs.mkdirSync(OUT, { recursive: true });
const TERMO = 'Black October';
const VW = 1100, DPR = 2, BANDA = 1000; // band height in CSS px around the term

const FONTES = [
  ['404media', '404 Media', '22/10', 'https://www.404media.co/php2shell-black-october-ai-is-changing-everything-about-hacking-no-one-knows-what-happens-next/'],
  ['securitytoday', 'SecurityToday', '22/10', 'https://www.securitytoday.de/en/2026/10/22/black-october-many-attacks-had-been-running-for-months/'],
  ['thestateofai', 'The State of AI', '22/10', 'https://www.thestateofai.com/news/black-october-ai-cyberattacks-php2shell'],
  ['forkast', 'Forkast', '23/10', 'https://forkast.news/black-october-is-a-disclosure-wave-the-label-hides-the-clock/'],
  ['yahoo', 'Yahoo Tech', '23/10', 'https://tech.yahoo.com/cybersecurity/articles/black-october-disclosure-wave-label-023233848.html'],
  ['latentspace', 'Latent Space', '23/10', 'https://latent.space/p/ainews-black-october'],
  ['worthview', 'Worthview', '23/10', 'https://www.worthview.com/black-october-2026-major-cybersecurity-vulnerabilities-and-incidents-reported-so-far/'],
  ['stateofthefuture', 'State of the Future', '23/10', 'https://stateofthefuture.substack.com/p/black-october'],
  ['securityboulevard', 'Security Boulevard', '23/10', 'https://securityboulevard.com/2026/10/black-october-was-an-investigation-problem-before-it-was-a-patching-problem/'],
  ['sify', 'Sify', '10/2026', 'https://www.sify.com/security/black-october-governments-pull-websites-offline-as-cybersecurity-chaos-spreads/'],
  ['exchange4media', 'exchange4media', '10/2026', 'https://www.exchange4media.com/marketing-news/black-october-2026-is-the-internet-under-attack-as-ai-hacking-sparks-global-fears-159427.html'],
  ['yourstory', 'YourStory', '10/2026', 'https://yourstory.com/ai-story/ai-hacking-black-october-php-flaws'],
  ['forte', 'Forças Terrestres', '22/10', 'https://www.forte.jor.br/2026/10/22/black-october-falhas-criticas-e-vazamentos-mobilizam-empresas-e-autoridades-de-ciberseguranca/'],
  ['judit', 'judit.io', '10/2026', 'https://judit.io/blog/black-october-onda-global-de-ataques-o-que-revisar/'],
  ['cnbc', 'CNBC', '23/10', 'https://www.cnbc.com/2026/10/23/php-vulnerabilities-ai-cybersecurity.html'],
  ['axios', 'Axios', '22/10', 'https://www.axios.com/2026/10/22/php-vulnerability-security-update-websites'],
  ['secucenter', 'SecuCenter', '10/2026', 'https://www.secucenter.com/blog/black-october-2026-biggest-cyberattacks-list/'],
  ['devto', 'DEV Community', '10/2026', 'https://dev.to/aegisgate/black-october-a-blue-team-field-guide-122i'],
  ['commandeleven', 'Command Eleven', '10/2026', 'https://commandelevenintel.substack.com/p/black-october-php2shell'],
];

// In-page: hide overlays, force a light look if the site is dark, then find the term —
// first inside a headline (h1/h2), else the first visible occurrence anywhere.
const ACHAR = (termo) => {
  for (const e of document.querySelectorAll('body *')) {
    const s = getComputedStyle(e);
    if ((s.position === 'fixed' || s.position === 'sticky') && e.offsetHeight > 0) e.style.setProperty('display', 'none', 'important');
  }
  document.documentElement.style.overflow = 'auto'; document.body.style.overflow = 'auto';
  const lum = (c) => { const m = c.match(/[\d.]+/g); if (!m || (m[3] !== undefined && +m[3] === 0)) return null; return (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255; };
  let fundo = null;
  for (let x = document.querySelector('h1') || document.body; x && fundo === null; x = x.parentElement) fundo = lum(getComputedStyle(x).backgroundColor);
  let tema = 'claro';
  if (fundo !== null && fundo < 0.35) {
    const st = document.createElement('style');
    st.textContent = 'html{filter:invert(1) hue-rotate(180deg);background:#000!important}img,picture,video,iframe{filter:invert(1) hue-rotate(180deg)}';
    document.head.appendChild(st); tema = 'invertido';
  }
  const ocorr = [];
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = w.nextNode());) {
    const i = n.data.toLowerCase().indexOf(termo.toLowerCase());
    if (i < 0) continue;
    const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + termo.length);
    const rs = [...r.getClientRects()];
    // the term must sit on one line and be visible
    if (rs.length !== 1 || rs[0].width < 20 || rs[0].height < 8) continue;
    const el = n.parentElement, vis = getComputedStyle(el);
    if (vis.visibility === 'hidden' || vis.display === 'none' || el.closest('nav, footer, [aria-hidden="true"]')) continue;
    ocorr.push({ titulo: !!el.closest('h1, h2'), alt: rs[0].height, r });
  }
  ocorr.sort((a, b) => (b.titulo - a.titulo) || (b.alt - a.alt));
  if (!ocorr.length) return { tema, alvo: null };
  const sp = document.createElement('span'); sp.id = '__termo'; ocorr[0].r.surroundContents(sp);
  return { tema, alvo: { titulo: ocorr[0].titulo } };
};
const MEDIR = () => { const b = document.getElementById('__termo').getClientRects()[0]; return { x: b.left + scrollX, y: b.top + scrollY, w: b.width, h: b.height }; };

const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: 'new', args: ['--lang=en-US', '--disable-blink-features=AutomationControlled', '--hide-scrollbars'],
});
const meta = {};
for (const [id, veiculo, data, url] of FONTES) {
  const page = await browser.newPage();
  await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36');
  await page.setViewport({ width: VW, height: 1400, deviceScaleFactor: DPR });
  await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }]);
  let st = '?';
  try {
    const r = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
    st = r ? r.status() : '?';
    await page.waitForNetworkIdle({ idleTime: 800, timeout: 12000 }).catch(() => {});
    await espera(1500);
    const { tema, alvo } = await page.evaluate(ACHAR, TERMO);
    if (!alvo) { console.log(id, st, 'TERMO NAO ENCONTRADO'); meta[id] = { veiculo, data, url, erro: 'termo não encontrado', status: st }; await page.close(); continue; }
    let m = await page.evaluate(MEDIR);
    await page.evaluate((y) => window.scrollTo(0, Math.max(0, y - 500)), m.y); await espera(1200);
    await page.evaluate(() => document.fonts.ready);
    m = await page.evaluate(MEDIR); // after lazy content and fonts settled
    Object.assign(alvo, m);
    const cy = alvo.y + alvo.h / 2, y0 = Math.max(0, cy - BANDA / 2);
    const clip = { x: 0, y: y0, width: VW, height: BANDA };
    await page.screenshot({ path: path.join(OUT, id + '.png'), clip, captureBeyondViewport: true });
    // term rectangle inside the band, in image pixels
    meta[id] = { veiculo, data, url, tema, titulo: alvo.titulo, status: st,
      termo: [alvo.x, alvo.y - y0, alvo.w, alvo.h].map((v) => Math.round(v * DPR)) };
    console.log(id, st, tema, alvo.titulo ? 'manchete' : 'texto', meta[id].termo.join(','));
  } catch (e) { console.log(id, st, 'ERRO', e.message); meta[id] = { veiculo, data, url, erro: e.message, status: st }; }
  await page.close();
}
await browser.close();
fs.writeFileSync(path.join(OUT, '..', 'faixas.json'), JSON.stringify(meta, null, 2));
