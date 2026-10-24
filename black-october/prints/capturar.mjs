// Captures real article prints for the Black October reel.
//   node prints/capturar.mjs [id ...]   -> prints/brutos/<id>_<alvo>.png + <id>_contexto.png + capturas.json
// English pages are read twice: the original locates each target block by its English text,
// then the Google Translate proxy (translate.goog) renders the same block in Portuguese.
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(DIR, 'brutos');
fs.mkdirSync(OUT, { recursive: true });

// alvos: name -> 'h1' or a list of words that must all appear in the block (case-insensitive)
const FONTES = [
  { id: '01_404media', url: 'https://www.404media.co/php2shell-black-october-ai-is-changing-everything-about-hacking-no-one-knows-what-happens-next/', traduzir: true,
    alvos: { titulo: 'h1', subtitulo: ['Black October', 'PHP vulnerabilities'], termo: ['started calling this'] } },
  { id: '02_stateofthefuture', url: 'https://stateofthefuture.substack.com/p/black-october', traduzir: true,
    alvos: { titulo: 'h1', checagem: ['24 are real'] } },
  { id: '03_timesbrasil_outubro_negro', url: 'https://timesbrasil.com.br/empresas-e-negocios/tecnologia-e-inovacao/outubro-negro-da-ia-falhas-criticas-no-php-desencadeiam-corrida-global-pela-seguranca/',
    alvos: { titulo: 'h1', termo: ['Outubro Negro'] } },
  { id: '04_aljazeera', url: 'https://www.aljazeera.com/news/2026/10/22/world-leaders-warn-against-security-flaw-found-in-php-computer-programming', traduzir: true,
    alvos: { titulo: 'h1', setenta: ['70'] } },
  { id: '05_jornaldebrasilia', url: 'https://jornaldebrasilia.com.br/noticias/tecnologia-e-inovacao/falha-faz-governos-e-tribunais-no-brasil-suspenderem-sistemas-em-meio-a-milhoes-de-tentativas-de-invasao/',
    alvos: { titulo: 'h1', anatel: ['Anatel'], tribunais: ['TRF'] } },
  { id: '06_canaltech', url: 'https://canaltech.com.br/seguranca/falhas-no-php-chegam-ao-brasil-e-fazem-anatel-e-tribunais-suspenderem-sistemas/',
    alvos: { titulo: 'h1', nota: ['não se trata'] } },
  { id: '07_theregister_gitlab', url: 'https://www.theregister.com/security/2026/10/22/max-severity-gitlab-bug-allows-remote-code-execution-over-12-years-of-releases/5304854', traduzir: true,
    alvos: { titulo: 'h1', desde: ['2014'] } },
  { id: '08_stepsecurity_npm', url: 'https://www.stepsecurity.io/blog/tensorlake-npm-compromised-hostage-token-worm', traduzir: true,
    alvos: { titulo: 'h1', tokens: ['token', 'npm', 'GitHub'] } },
  { id: '09_nodejs', url: 'https://nodejs.org/en/blog/vulnerability/october-2026-security-releases', traduzir: true,
    alvos: { titulo: 'h1', brotli: ['Brotli'] } },
  { id: '10_securityweek_cairn', url: 'https://www.securityweek.com/ai-platform-cairn-abused-to-hack-over-100-organizations/', traduzir: true,
    alvos: { titulo: 'h1', cem: ['100', 'organizations'] } },
  { id: '11_helpnet_capcom', url: 'https://www.helpnetsecurity.com/2026/10/23/capcom-id-data-breach-11-million-records-exposed/', traduzir: true,
    alvos: { titulo: 'h1', numero: ['11,774,247'] } },
  { id: '12_convergencia_brb', url: 'https://convergenciadigital.com.br/seguranca/hackers-usaram-520-transferencias-pix-para-roubar-r-531-milhoes-no-brb/',
    alvos: { titulo: 'h1', valor: ['53,1'] } },
  { id: '13_helpnet_litellm', url: 'https://www.helpnetsecurity.com/2026/10/22/litellm-compromised-supply-chain-attack-pypi-docker/', traduzir: true,
    alvos: { titulo: 'h1', chaves: ['credentials'] } },
  { id: '14_cnnbrasil_500mil', url: 'https://www.cnnbrasil.com.br/economia/money/tecnologia/quase-500-mil-ataques-hackers-brasil-e-o-principal-alvo-na-america-latina/',
    alvos: { titulo: 'h1', numero: ['487'] } },
  { id: '15_timesbrasil_smartsampa', url: 'https://timesbrasil.com.br/brasil/vazamento-smart-sampa-credenciais-cameras/',
    alvos: { titulo: 'h1', cameras: ['2.243'] } },
  { id: '16_forte_black_october', url: 'https://www.forte.jor.br/2026/10/22/black-october-falhas-criticas-e-vazamentos-mobilizam-empresas-e-autoridades-de-ciberseguranca/',
    alvos: { titulo: 'h1', termo: ['Black October'] } },
];
const TERMO = [
  ['T01_404media', 'https://www.404media.co/php2shell-black-october-ai-is-changing-everything-about-hacking-no-one-knows-what-happens-next/'],
  ['T02_securitytoday', 'https://www.securitytoday.de/en/2026/10/22/black-october-many-attacks-had-been-running-for-months/'],
  ['T03_thestateofai', 'https://www.thestateofai.com/news/black-october-ai-cyberattacks-php2shell'],
  ['T04_forkast', 'https://forkast.news/black-october-is-a-disclosure-wave-the-label-hides-the-clock/'],
  ['T05_yahoo_forkast', 'https://tech.yahoo.com/cybersecurity/articles/black-october-disclosure-wave-label-023233848.html'],
  ['T06_latentspace', 'https://latent.space/p/ainews-black-october'],
  ['T07_worthview', 'https://www.worthview.com/black-october-2026-major-cybersecurity-vulnerabilities-and-incidents-reported-so-far/'],
  ['T08_stateofthefuture', 'https://stateofthefuture.substack.com/p/black-october'],
  ['T09_securityboulevard', 'https://securityboulevard.com/2026/10/black-october-was-an-investigation-problem-before-it-was-a-patching-problem/'],
  ['T10_sify', 'https://www.sify.com/security/black-october-governments-pull-websites-offline-as-cybersecurity-chaos-spreads/'],
  ['T11_exchange4media', 'https://www.exchange4media.com/marketing-news/black-october-2026-is-the-internet-under-attack-as-ai-hacking-sparks-global-fears-159427.html'],
  ['T12_yourstory', 'https://yourstory.com/ai-story/ai-hacking-black-october-php-flaws'],
  ['T13_forte', 'https://www.forte.jor.br/2026/10/22/black-october-falhas-criticas-e-vazamentos-mobilizam-empresas-e-autoridades-de-ciberseguranca/'],
  ['T14_judit', 'https://judit.io/blog/black-october-onda-global-de-ataques-o-que-revisar/'],
  ['T15_cnbc', 'https://www.cnbc.com/2026/10/23/php-vulnerabilities-ai-cybersecurity.html'],
  ['T16_axios', 'https://www.axios.com/2026/10/22/php-vulnerability-security-update-websites'],
  ['T17_yahoo_finance', 'https://finance.yahoo.com/video/black-october-widespread-ai-cyberattacks-are-sounding-alarms-around-the-world-145059067.html'],
  ['T18_secucenter', 'https://www.secucenter.com/blog/black-october-2026-biggest-cyberattacks-list/'],
  ['T19_dev_to', 'https://dev.to/aegisgate/black-october-a-blue-team-field-guide-122i'],
  ['T20_commandeleven', 'https://commandelevenintel.substack.com/p/black-october-php2shell'],
].map(([id, url]) => ({ id, url, alvos: { titulo: 'h1', termo: ['Black October'] } }));
FONTES.push(...TERMO);

const proxy = (u) => {
  const x = new URL(u);
  const host = x.hostname.replace(/-/g, '--').replace(/\./g, '-');
  const q = new URLSearchParams(x.search);
  q.set('_x_tr_sl', 'en'); q.set('_x_tr_tl', 'pt'); q.set('_x_tr_hl', 'pt-BR'); q.set('_x_tr_pto', 'wapp');
  return `https://${host}.translate.goog${x.pathname}?${q}`;
};

// In-page: CSS paths of the smallest text blocks matching each target, and overlay cleanup.
const LOCALIZAR = (alvos) => {
  const caminho = (el) => {
    const p = [];
    for (; el && el.nodeType === 1 && el !== document.body; el = el.parentElement) {
      let i = 1; for (let s = el.previousElementSibling; s; s = s.previousElementSibling) if (s.tagName === el.tagName) i++;
      p.unshift(`${el.tagName.toLowerCase()}:nth-of-type(${i})`);
    }
    return 'body > ' + p.join(' > ');
  };
  const vis = (q) => [...document.querySelectorAll(q)].filter((e) => e.offsetHeight > 0);
  const textuais = vis('p, li, blockquote, h1, h2, h3, h4, h5, figcaption, td, header span, a');
  const divs = vis('div, span');
  const res = {};
  for (const [nome, alvo] of Object.entries(alvos)) {
    let el = null;
    if (alvo === 'h1') el = [...document.querySelectorAll('h1')].find((e) => e.offsetHeight > 0 && e.innerText.trim().length > 10);
    else {
      // smallest matching text block (the paragraph itself, not its container); divs only as fallback
      const casa = (lista) => lista.filter((e) => alvo.every((w) => e.innerText.toLowerCase().includes(w.toLowerCase())))
        .sort((a, b) => a.innerText.length - b.innerText.length).find((e) => e.innerText.length > 12);
      el = casa(textuais) || casa(divs) || null;
    }
    res[nome] = el ? { css: caminho(el), texto: el.innerText.trim().slice(0, 600) } : null;
  }
  return res;
};
const LIMPAR = () => {
  for (const e of document.querySelectorAll('body *')) {
    const s = getComputedStyle(e);
    if ((s.position === 'fixed' || s.position === 'sticky') && e.offsetHeight > 0) e.style.setProperty('display', 'none', 'important');
  }
  document.documentElement.style.overflow = 'auto'; document.body.style.overflow = 'auto';
  const gt = document.querySelector('#gt-nvframe'); if (gt) gt.remove();
  document.body.style.top = '0px';
  const lum = (c) => { const m = c.match(/[\d.]+/g); if (!m || (m[3] !== undefined && +m[3] === 0)) return null; return (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255; };
  let fundo = null;
  for (const e of [document.querySelector('h1'), document.body, document.documentElement]) {
    for (let x = e; x && fundo === null; x = x.parentElement) fundo = lum(getComputedStyle(x).backgroundColor);
    if (fundo !== null) break;
  }
  if (fundo !== null && fundo < 0.35) {
    const st = document.createElement('style');
    st.textContent = 'html{filter:invert(1) hue-rotate(180deg);background:#000!important}img,picture,video,svg image,iframe,[style*="background-image"]{filter:invert(1) hue-rotate(180deg)}';
    document.head.appendChild(st);
    return 'invertido';
  }
  return 'claro';
};

const espera = (ms) => new Promise((r) => setTimeout(r, ms));
async function abrir(page, url) {
  const r = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 }).catch((e) => ({ status: () => 'erro: ' + e.message }));
  await page.waitForNetworkIdle({ idleTime: 800, timeout: 12000 }).catch(() => {});
  await espera(1500);
  return typeof r?.status === 'function' ? r.status() : '?';
}

const so = process.argv.slice(2);
const browser = await puppeteer.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: 'new',
  args: ['--lang=pt-BR', '--disable-blink-features=AutomationControlled'],
});
const log = fs.existsSync(path.join(DIR, 'capturas.json')) ? JSON.parse(fs.readFileSync(path.join(DIR, 'capturas.json'), 'utf8')) : {};
for (const f of FONTES) {
  if (so.length && !so.some((s) => f.id.startsWith(s))) continue;
  const page = await browser.newPage();
  await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36');
  await page.setViewport({ width: 1100, height: 1400, deviceScaleFactor: 2 });
  await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }]);
  const reg = { url: f.url, alvos: {} };
  try {
    reg.status = await abrir(page, f.url);
    const achados = await page.evaluate(LOCALIZAR, f.alvos);
    reg.original = achados;
    if (f.traduzir) {
      reg.proxy = proxy(f.url);
      reg.statusProxy = await abrir(page, reg.proxy);
      await espera(4000); // translation streams in after load
    }
    reg.tema = await page.evaluate(LIMPAR);
    await page.evaluate(() => window.scrollTo(0, 0));
    await espera(500);
    await page.screenshot({ path: path.join(OUT, `${f.id}_contexto.png`) });
    for (const [nome, a] of Object.entries(achados)) {
      if (!a) { reg.alvos[nome] = 'NAO ENCONTRADO'; continue; }
      const el = await page.$(a.css);
      if (!el) { reg.alvos[nome] = 'SEM ELEMENTO NA TRADUCAO'; continue; }
      await el.scrollIntoView(); await espera(800);
      const b = await el.boundingBox();
      const pad = 28;
      const clip = { x: Math.max(0, b.x - pad), y: Math.max(0, b.y - pad), width: Math.min(1100, b.width + pad * 2), height: b.height + pad * 2 };
      const arq = `${f.id}_${nome}.png`;
      await page.screenshot({ path: path.join(OUT, arq), clip, captureBeyondViewport: true });
      reg.alvos[nome] = { arquivo: arq, textoPagina: (await el.evaluate((e) => e.innerText.trim())).slice(0, 600) };
    }
  } catch (e) { reg.erro = String(e.message || e); }
  log[f.id] = reg;
  console.log(f.id, reg.tema, reg.status, reg.statusProxy || '', Object.entries(reg.alvos).map(([k, v]) => `${k}:${typeof v === 'string' ? v : 'ok'}`).join(' '), reg.erro || '');
  await page.close();
}
await browser.close();
fs.writeFileSync(path.join(DIR, 'capturas.json'), JSON.stringify(log, null, 2));
