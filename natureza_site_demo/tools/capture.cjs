// Captures the real site (phone viewport, 3x) in the states the film needs, plus element boxes.
// node tools/capture.cjs   → assets/cap/*.png + assets/cap/layout.json
// Never submits an order: stops on the checkout form.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const SITE = 'https://naturezaemflores.com.br';
const PROD = '/produto/buque-03-girassois-03-rosas';
const OUT = path.join(__dirname, '..', 'assets', 'cap');
fs.mkdirSync(OUT, { recursive: true });
const ONLY = process.argv[2];
let layout = {};
try { layout = JSON.parse(fs.readFileSync(path.join(OUT, 'layout.json'))); } catch {}
const wait = (p, ms) => p.waitForTimeout(ms);

// freeze motion + hide the floating chat bubble (the film draws its own) so full-page shots are clean
const CALM = `*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;transition:none!important;caret-color:transparent!important}
a[href*="wa.me"].fixed, .fixed.bottom-4.right-4, [class*="fixed"][class*="bottom-"][class*="right-"]{display:none!important}
header{position:absolute!important;top:0!important}`;

async function settle(p) {
  console.log('  settle', p.url());
  // walk the page so lazy images and scroll-reveals all fire, then return to top
  const h = await p.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < h; y += 250) { await p.evaluate((y) => window.scrollTo(0, y), y); await wait(p, 120); }
  await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await wait(p, 800);
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.evaluate(() => Promise.race([new Promise((r) => setTimeout(r, 6000)), Promise.all([...document.images].map((i) => i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; }))).then(() => document.fonts.ready)]));
  await wait(p, 900);
}
async function boxes(p, name, map) {
  const r = {};
  for (const [k, fn] of Object.entries(map)) {
    const loc = fn(p);
    if (!(await loc.count())) { console.warn(`  [${name}] missing ${k}`); continue; }
    const b = await loc.first().evaluate((e) => { const r = e.getBoundingClientRect(); return [r.x + scrollX, r.y + scrollY, r.width, r.height]; });
    r[k] = b.map((v) => Math.round(v * 10) / 10);
  }
  const height = await p.evaluate(() => document.documentElement.scrollHeight);
  layout[name] = { ...(layout[name] || {}), height, boxes: { ...(layout[name]?.boxes || {}), ...r } };
}
const shot = async (p, name, full = true) => { await p.screenshot({ path: path.join(OUT, name + '.png'), fullPage: full }); console.log('  shot', name); };

(async () => {
  const b = await chromium.launch({ args: ['--lang=pt-BR'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' });
  const p = await ctx.newPage();

  // ---------- home
  await p.goto(SITE + '/', { waitUntil: 'load', timeout: 60000 });
  await settle(p);
  // hero carousel: back to slide 01 and pause it there
  await p.getByRole('button', { name: 'Pausar destaques' }).click({ timeout: 1500 }).catch(() => console.warn('  no pause button'));
  await p.getByRole('button', { name: /Destaque 1 de 3/ }).first().click({ timeout: 2000 }).catch(() => console.warn('  no slide-01 button'));
  await wait(p, 1800);
  // bring the example product to the front of its carousel
  // (the carousel resets its scroll on the full-page resize, so move the card to the front instead)
  await p.locator(`a[href="${PROD}"]`).first().evaluate((e) => { const w = e.closest('.snap-start'), sc = w.parentElement; sc.prepend(w); sc.style.scrollBehavior = 'auto'; sc.scrollLeft = 0; });
  await wait(p, 600);
  await p.addStyleTag({ content: CALM });
  await wait(p, 600);
  await shot(p, 'home_view', false);
  await shot(p, 'home');
  await boxes(p, 'home', {
    header: (p) => p.locator('header').first(),
    hero: (p) => p.locator('h1').first().locator('xpath=ancestor::section[1]'),
    cats: (p) => p.getByText('Explore por ocasião').first().locator('xpath=ancestor::section[1]'),
    novidades: (p) => p.getByText('Recém-chegadas ao ateliê').first().locator('xpath=ancestor::section[1]'),
    imperdiveis: (p) => p.getByText('As melhores opções pra presentear com carinho').first().locator('xpath=ancestor::section[1]'),
    card: (p) => p.locator(`a[href="${PROD}"]`).first().locator('xpath=ancestor::div[contains(@class,"snap-start")][1]'),
    depo: (p) => p.getByText('Quem recebeu, conta').first().locator('xpath=ancestor::section[1]'),
    cartBtn: (p) => p.getByRole('button', { name: /Abrir carrinho/ }),
    search: (p) => p.locator('input[type=search]').first(),
  });

  if (ONLY !== 'home') {
  // ---------- product
  await p.goto(SITE + PROD, { waitUntil: 'load', timeout: 60000 });
  await settle(p);
  await p.addStyleTag({ content: CALM });
  await wait(p, 400);
  await shot(p, 'prod');
  const prodMap = {
    photo: (p) => p.locator('main img').first(),
    title: (p) => p.locator('h1').first(),
    price: (p) => p.getByText(/^R\$\s?179,90$/).first(),
    gift: (p) => p.getByText('É um presente?').first().locator('xpath=ancestor::*[self::button or self::summary][1]'),
    coupon: (p) => p.getByText('Tem um cupom?').first(),
    addBtn: (p) => p.getByRole('button', { name: 'Adicionar ao carrinho' }),
    waBtn: (p) => p.getByText('Comprar no WhatsApp').first(),
    frete: (p) => p.getByText('Entrega e retirada').first().locator('xpath=..'),
    cep: (p) => p.locator('input[placeholder="00000-000"]').first(),
    complementos: (p) => p.getByText('Complete o presente').first().locator('xpath=ancestor::section[1]'),
    avaliacoes: (p) => p.getByText('Quem comprou, conta').first().locator('xpath=ancestor::section[1]'),
    cartBtn: (p) => p.getByRole('button', { name: /Abrir carrinho/ }),
  };
  await boxes(p, 'prod', prodMap);

  // gift panel open, empty
  await p.getByText('É um presente?').first().click();
  await wait(p, 700);
  await shot(p, 'prod_gift');
  const giftMap = {
    ...prodMap,
    date: (p) => p.locator('main input[type=date]').first(),
    period: (p) => p.locator('main select').first(),
    de: (p) => p.locator('input[placeholder="Quem envia"]'),
    para: (p) => p.locator('input[placeholder="Quem recebe"]'),
    msg: (p) => p.locator('textarea').first(),
    giftPanel: (p) => p.locator('textarea').first().locator('xpath=ancestor::*[.//input[@type="date"]][1]'),
  };
  await boxes(p, 'prod_gift', giftMap);
  // gift panel filled
  const today = layout.today = await p.evaluate(() => { const d = new Date(); return d.toISOString().slice(0, 10); });
  await p.locator('main input[type=date]').first().fill(today);
  await p.locator('main select').first().selectOption({ index: 2 });
  await p.locator('input[placeholder="Quem envia"]').fill('Lucas');
  await p.locator('input[placeholder="Quem recebe"]').fill('Mariana');
  await p.locator('textarea').first().fill('Feliz aniversário, Mari! Que seu dia seja tão iluminado quanto esses girassóis.');
  await p.locator(':focus').evaluate((e) => e.blur()).catch(() => {});
  await wait(p, 300);
  await shot(p, 'prod_gift_filled');
  await boxes(p, 'prod_gift_filled', giftMap);

  // add to cart → drawer
  await p.getByRole('button', { name: 'Adicionar ao carrinho' }).click();
  await wait(p, 2500);
  await shot(p, 'drawer', false);
  await boxes(p, 'drawer', {
    finalizar: (p) => p.getByText('Finalizar compra').first(),
    item: (p) => p.getByText('Sua sacola').first(),
    ferrero: (p) => p.getByRole('button', { name: /Adicionar Ferrero Rocher/ }).first(),
  });
  // add a Ferrero from the drawer
  await p.getByRole('button', { name: /Adicionar Ferrero Rocher/ }).first().click().catch(() => console.warn('  no ferrero button'));
  await wait(p, 2000);
  await shot(p, 'drawer2', false);

  // ---------- checkout
  await p.goto(SITE + '/checkout', { waitUntil: 'load', timeout: 60000 });
  await settle(p);
  await p.addStyleTag({ content: CALM });
  await shot(p, 'checkout');
  const coMap = {
    steps: (p) => p.getByText('Quase lá').first().locator('xpath=..'),
    dados: (p) => p.getByText('Seus dados').first().locator('xpath=ancestor::section[1]'),
    nome: (p) => p.locator('input[placeholder="Seu nome completo"]'),
    zap: (p) => p.locator('input[type=tel]').first(),
    email: (p) => p.locator('main input[type=email]').first(),
    receber: (p) => p.getByText('Como você quer receber?').first().locator('xpath=ancestor::section[1]'),
    entrega: (p) => p.locator('input[value=entrega]').locator('xpath=ancestor::label[1]'),
    retirada: (p) => p.locator('input[value=retirada]').locator('xpath=ancestor::label[1]'),
    cep: (p) => p.locator('main input[placeholder="00000-000"]').first(),
    quando: (p) => p.getByText('Quando entregar?').first().locator('xpath=ancestor::section[1]'),
    hoje: (p) => p.locator('main input[type=radio]').nth(2).locator('xpath=ancestor::label[1]'),
    outra: (p) => p.getByText('Outra pessoa vai receber').first().locator('xpath=ancestor::label[1]'),
    cartao: (p) => p.getByText('Incluir cartão com mensagem').first().locator('xpath=ancestor::label[1]'),
    tarde: (p) => p.locator('input[value=tarde]').locator('xpath=ancestor::label[1]'),
    presentear: (p) => p.getByText('É para presentear?').first().locator('xpath=ancestor::section[1]'),
    resumo: (p) => p.getByText('Seu pedido').first().locator('xpath=ancestor::*[self::section or self::aside][1]'),
    total: (p) => p.getByText('Total', { exact: true }).first().locator('xpath=..'),
    seguro: (p) => p.getByText('Pagamento seguro pelo Mercado Pago').first(),
    salvar: (p) => p.getByRole('button', { name: 'Salvar e continuar' }),
  };
  await boxes(p, 'checkout', coMap);
  // filled (no submit)
  await p.locator('input[placeholder="Seu nome completo"]').fill('Lucas Andrade');
  await p.locator('input[type=tel]').first().fill('33999990000');
  await p.locator('main input[type=email]').first().fill('lucas@email.com');
  await p.locator('input[value=entrega]').check({ force: true }).catch(() => {});
  await p.locator('main input[placeholder="00000-000"]').first().fill('36900-000');
  await p.locator('input[placeholder="Rua das Flores"]').fill('Rua das Flores').catch(() => {});
  await p.locator('input[placeholder="120"]').fill('120').catch(() => {});
  await p.locator('input[placeholder="Centro"]').fill('Centro').catch(() => {});
  await p.locator('input[placeholder="Sua cidade"]').fill('Manhuaçu').catch(() => {});
  await p.locator('input[placeholder="MG"]').fill('MG').catch(() => {});
  await p.locator(`input[type=radio][value="${today}"]`).check({ force: true }).catch(() => console.warn('  no today radio'));
  await p.locator('input[value=tarde]').check({ force: true }).catch(() => {});
  const cbs = p.locator('main input[type=checkbox]');
  for (let i = 0; i < await cbs.count(); i++) await cbs.nth(i).check({ force: true }).catch(() => {});
  await wait(p, 600);
  await p.locator(':focus').evaluate((e) => e.blur()).catch(() => {});
  await wait(p, 300);
  await shot(p, 'checkout_filled');
  await boxes(p, 'checkout_filled', coMap);

  }
  fs.writeFileSync(path.join(OUT, 'layout.json'), JSON.stringify({ ...layout, dpr: 3, width: 390 }, null, 1));
  await b.close();
  console.log('done');
})();
