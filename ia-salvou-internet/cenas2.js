// Scenes 11-20 (see cenas1.js for the contract).
window.CENAS.push((F) => {
  const { C, LOOK, W, H, wt, clamp, lerp, pr, outCubic, outExpo, inOut, outBack, img, rr, font, bg, tiles, printCard, cursor, chip, sticker } = F;

  // the Al Jazeera print is shared by scenes 11-13 (the versions list sits on top of it, blurred)
  const AJ = (t, hl, extra = {}) => ({
    print: '09_aljazeera_trecho_pt', w: 980, y: 780, zoom: 2.0,
    tab: { logo: 'aljazeera.jpg', label: 'Al Jazeera · 22/10/2026' }, hl,
    credit: 'Fonte: Al Jazeera · tradução automática', ...extra,
  });
  const ajBg = (c, t) => bg(c, t, 'aurora', { warp: .14, dim: .55, seed: 6 });
  // draw into the scratch canvas, then onto c blurred/dimmed by p (0 = sharp)
  function blurred(c, p, draw) {
    if (p <= .01) return draw(c);
    const k = F.mkTmp(); k.clearRect(0, 0, W, H); draw(k);
    c.save(); c.filter = `blur(${(12 * p).toFixed(1)}px) brightness(${1 - .4 * p})`; c.drawImage(k.canvas, 0, 0); c.restore();
  }

  // ---------- 11 · Al Jazeera ----------
  const aljazeera = {
    bg: ajBg,
    fg: (c, t) => {
      printCard(c, t, AJ(t, [{ k: 'raro', t: wt('aljazeera', 'grave'), col: 'blue' }, { k: 'caso', t: wt('aljazeera', 'pudessem'), col: 'blue', z: 1.8 }]));
      chip(c, W / 2, 400, 'até sites do governo', pr(t, wt('aljazeera', 'governo'), .3), { size: 44, bg: LOOK.RED, col: '#FFF', rot: -.03 });
    },
  };

  // ---------- 12 · versões corrigidas (php.net) ----------
  const VERS = ['8.2.35', '8.3.36', '8.4.27', '8.5.12'];
  const versoes = {
    bg: ajBg,
    fg: (c, t, s) => {
      const tb = s.t, p = outExpo(pr(t, tb, .3));
      blurred(c, p, (k) => printCard(k, t, AJ(t, [{ k: 'caso', t: wt('aljazeera', 'pudessem'), col: 'blue', z: 1.8, cursor: false }], { credit: null })));
      // checklist card
      const cw = 760, ch = 640, x = (W - cw) / 2, y = 560 + (1 - p) * 900;
      c.save(); c.translate(0, 0);
      c.fillStyle = 'rgba(0,0,0,.5)'; c.filter = 'blur(26px)'; rr(c, x + 10, y + 30, cw, ch, 28); c.fill(); c.filter = 'none';
      c.fillStyle = '#F7F8F5'; rr(c, x, y, cw, ch, 28); c.fill();
      const im = img('php.png'); c.drawImage(im, x + 54, y + 48, 130, 130 * im.height / im.width);
      font(c, 44, 700); c.fillStyle = '#0E100F'; c.textBaseline = 'middle'; c.fillText('Versões corrigidas', x + 210, y + 84);
      font(c, 28, 500); c.fillStyle = '#5E6461'; c.fillText('php.net · 21/10/2026', x + 210, y + 128);
      const t0 = wt('versoes', 'pacote');
      VERS.forEach((v, i) => {
        const tt = t0 + i * .32, q = outBack(pr(t, tt, .3)), yy = y + 230 + i * 100;
        c.fillStyle = 'rgba(14,16,15,.07)'; rr(c, x + 54, yy - 38, cw - 108, 80, 14); c.fill();
        font(c, 52, 500, LOOK.MONO); c.fillStyle = '#0E100F'; c.fillText('PHP ' + v, x + 90, yy + 2);
        if (q > 0) {
          c.save(); c.translate(x + cw - 110, yy); c.scale(q, q);
          c.fillStyle = LOOK.ACC; rr(c, -28, -28, 56, 56, 12); c.fill();
          c.strokeStyle = '#06110A'; c.lineWidth = 8; c.lineCap = 'round'; c.lineJoin = 'round';
          c.beginPath(); c.moveTo(-13, 1); c.lineTo(-3, 11); c.lineTo(15, -11); c.stroke(); c.restore();
        }
      });
      c.restore();
      F.credit(c, 'Fonte: php.net · versões com as duas correções', p);
    },
  };

  // ---------- 13 · tirar do ar ----------
  const tirar = {
    bg: ajBg,
    fg: (c, t, s) => {
      const p = 1 - outExpo(pr(t, s.t, .3));
      blurred(c, p, (k) => printCard(k, t, AJ(t, [{ k: 'retirada', t: wt('tirar', 'tirar'), col: 'red', z: 1.7 }])));
      // a site window switching to "fora do ar"
      const to = wt('tirar', 'ar'), q = outBack(pr(t, to - .1, .35));
      if (q > 0) {
        c.save(); c.translate(W / 2, 1200); c.rotate(.03); c.scale(q, q);
        c.fillStyle = '#151719'; rr(c, -300, -110, 600, 220, 20); c.fill();
        c.fillStyle = '#2A2E32'; rr(c, -300, -110, 600, 44, [20, 20, 0, 0]); c.fill();
        ['#FF5F57', '#FEBC2E', '#28C840'].forEach((k, i) => { c.fillStyle = k; c.beginPath(); c.arc(-268 + i * 26, -88, 8, 0, 7); c.fill(); });
        font(c, 54, 700); c.fillStyle = LOOK.RED; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('503 · FORA DO AR', 0, 4);
        font(c, 28, 500); c.fillStyle = '#B9BFBB'; c.fillText('por precaução, até atualizar', 0, 62); c.textAlign = 'left';
        c.restore();
      }
    },
  };

  // ---------- 14 · países que tiraram sites do ar ----------
  const FLAGS = {
    belgica: (c, w, h) => { ['#111', '#FDDA24', '#EF3340'].forEach((k, i) => { c.fillStyle = k; c.fillRect(i * w / 3, 0, w / 3 + 1, h); }); },
    holanda: (c, w, h) => { ['#AE1C28', '#FFF', '#21468B'].forEach((k, i) => { c.fillStyle = k; c.fillRect(0, i * h / 3, w, h / 3 + 1); }); },
    finlandia: (c, w, h) => { c.fillStyle = '#FFF'; c.fillRect(0, 0, w, h); c.fillStyle = '#002F6C'; c.fillRect(w * .28, 0, w * .16, h); c.fillRect(0, h * .4, w, h * .2); },
    tcheca: (c, w, h) => { c.fillStyle = '#FFF'; c.fillRect(0, 0, w, h / 2); c.fillStyle = '#D7141A'; c.fillRect(0, h / 2, w, h / 2); c.fillStyle = '#11457E'; c.beginPath(); c.moveTo(0, 0); c.lineTo(w * .5, h / 2); c.lineTo(0, h); c.closePath(); c.fill(); },
  };
  const PAISES = [['belgica', 'Bélgica', 'belgica'], ['holanda', 'Holanda', 'holanda'], ['finlandia', 'Finlândia', 'finlandia'], ['tcheca', 'República Tcheca', 'republica']];
  const paises = {
    bg: (c, t, s) => { bg(c, t, 'grade', { warp: .04, dim: .45, zoom: 1.1, seed: 11 }); tiles(c, t, { alpha: .5, off: wt('paises', 'forcados'), span: 2.4 }); c.fillStyle = 'rgba(6,7,7,.45)'; c.fillRect(0, 0, W, H); },
    fg: (c, t, s) => {
      const ph = outExpo(pr(t, s.t, .4));
      c.save(); c.globalAlpha = ph; font(c, 30, 600); c.fillStyle = LOOK.ACC; c.textBaseline = 'alphabetic';
      c.fillText('GOVERNOS QUE TIRARAM SITES DO AR', 80, 330); font(c, 76, 700); c.fillStyle = '#FFF';
      c.fillText('por precaução', 80, 410); c.restore();
      PAISES.forEach(([k, nome, palavra], i) => {
        const tt = wt('paises', palavra), q = outExpo(pr(t, tt - .08, .35)), y = 520 + i * 200;
        if (q <= 0) return;
        c.save(); c.translate((1 - q) * 700, y); c.globalAlpha = clamp(q * 2);
        c.fillStyle = '#F4F5F2'; rr(c, 60, 0, W - 120, 168, 22); c.fill();
        c.save(); rr(c, 90, 30, 160, 108, 10); c.clip(); c.translate(90, 30); FLAGS[k](c, 160, 108); c.restore();
        // the blue marker sweeps the name as Pedro says it
        font(c, 66, 700); const nw = c.measureText(nome).width, sw = outCubic(pr(t, tt, .3));
        c.fillStyle = LOOK.BLUE; rr(c, 282, 44, (nw + 30) * sw, 82, 8); c.fill();
        c.fillStyle = sw > .5 ? '#FFF' : '#0E100F'; c.textBaseline = 'middle'; c.fillText(nome, 298, 88);
        c.restore();
        if (t >= tt - .3 && t < tt + .6) cursor(c, lerp(298, 298 + nw, outCubic(pr(t, tt, .3))), y + 96, t < tt + .1 && t >= tt ? .85 : 1, pr(t, tt - .3, .1) * (1 - pr(t, tt + .4, .2)));
      });
      F.credit(c, 'Fonte: Reuters · lista de países e serviços afetados', pr(t, wt('paises', 'belgica'), .3));
    },
  };

  // ---------- 15 · a parte mais louca ----------
  const louca = {
    bg: (c, t) => { bg(c, t, 'onda', { warp: .22, dim: .05, sat: 1.15 }); },
    fg: (c, t, s) => {
      // black news tapes over the bright wave (same grammar as the cover), "LOUCA" on the green tape
      const tape = (txt, x, y, size, bgc, fg, q) => {
        if (q <= 0) return;
        c.save(); c.translate(x, y); c.scale(q, q); font(c, size, 700); c.textBaseline = 'middle';
        const w = c.measureText(txt).width; c.fillStyle = bgc; c.fillRect(-28, -size * .62, w + 56, size * 1.2);
        c.fillStyle = fg; c.fillText(txt, 0, size * .04); c.restore();
      };
      tape('MAS AQUI ESTÁ', 80, 610, 60, '#0B0C0C', '#FFFFFF', outBack(pr(t, s.t, .2)));
      tape('A PARTE', 80, 800, 170, '#0B0C0C', '#FFFFFF', outBack(pr(t, wt('louca', 'parte') - .06, .22)));
      tape('MAIS', 80, 1000, 170, '#0B0C0C', '#FFFFFF', outBack(pr(t, wt('louca', 'mais') - .06, .22)));
      tape('LOUCA', 80, 1230, 250, LOOK.ACC, '#06110A', outBack(pr(t, wt('louca', 'louca') - .06, .22)));
    },
  };

  // ---------- 16 · Fortune: 14 anos ----------
  const fortune = {
    bg: (c, t) => { bg(c, t, 'grade', { warp: .05, dim: .5, zoom: 1.1, seed: 13 }); },
    fg: (c, t, s) => {
      printCard(c, t, {
        print: '06_fortune_yahoo_trecho_pt', w: 980, y: 820, zoom: 1.75,
        tab: { logo: 'fortune.png', label: 'via Yahoo Tech · tradução automática' },
        hl: [{ k: '14', t: wt('fortune', '14'), col: 'blue' }],
        credit: 'Fonte: Fortune (republicada no Yahoo Tech)',
      });
      // year counter 2012 -> 2026 while "escondida ... por mais de 14 anos"
      const te = wt('fortune', 'escondida'), t14 = wt('fortune', '14');
      const q = outBack(pr(t, te - .1, .3));
      if (q > 0) {
        const yr = Math.round(lerp(2012, 2026, inOut(pr(t, te, t14 - te))));
        c.save(); c.translate(W / 2, 330); c.scale(q, q);
        c.fillStyle = '#101214'; rr(c, -330, -80, 660, 160, 80); c.fill();
        const ic = img('ic_ampulheta.png'); c.imageSmoothingEnabled = false; c.save(); c.translate(-250, 0); c.rotate(Math.PI * outCubic(pr(t, t14, .4))); c.drawImage(ic, -32, -54, 64, 108); c.restore();
        font(c, 84, 700, LOOK.MONO); c.fillStyle = t >= t14 ? LOOK.ACC : '#FFF'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(t >= t14 ? '14 ANOS' : '2012→' + yr, 40, 4); c.textAlign = 'left';
        c.restore();
      }
    },
  };

  // ---------- 17 · Wiz: as ferramentas de IA ----------
  const wiz = {
    bg: (c, t) => { bg(c, t, 'aurora', { warp: .14, dim: .5, seed: 15 }); },
    fg: (c, t, s) => {
      printCard(c, t, {
        print: '04_wiz_trecho_pt', w: 1000, y: 800, zoom: 2.15,
        tab: { logo: 'wiz.png', label: 'blog da Wiz · PHP2Shell' },
        hl: [{ k: 'atlas', t: wt('wiz', 'descoberta'), col: 'yellow' }, { k: 'modelos', t: wt('wiz', 'catastrofe'), col: 'blue' }, { k: 'longo', t: wt('wiz', 'uso'), col: 'blue' }],
        credit: 'Fonte: wiz.io · tradução automática',
      });
      chip(c, W / 2, 420, 'descoberta com ajuda de IA', pr(t, wt('wiz', 'ia'), .3), { size: 46, bg: LOOK.ACC, col: '#06110A', w: 700 });
    },
  };

  // ---------- 18 · as mesmas ferramentas, dos dois lados ----------
  const TOOLS = ['Wiz Atlas', 'Gemini 4 Argon', 'GPT-5.6 Sol'];
  const hacker = {
    bg: (c, t) => { bg(c, t, 'onda', { warp: .12, dim: .78, sat: .4, seed: 17 }); },
    fg: (c, t, s) => {
      const tf = wt('hacker', 'ferramentas'), tt = wt('hacker', 'tambem'), tm = wt('hacker', 'maos');
      // the same AI laptop at the top from the first word, then it splits into the two sides
      const q0 = outBack(pr(t, s.t, .35)), lap = img('laptop.jpg');
      if (q0 > 0) {
        c.save(); c.translate(W / 2, 400); c.scale(q0, q0); c.imageSmoothingEnabled = false;
        c.save(); rr(c, -170, -170, 340, 340, 26); c.clip(); c.drawImage(lap, -170, -170, 340, 340); c.restore();
        c.restore();
        chip(c, W / 2, 620, 'as mesmas ferramentas de IA', pr(t, s.t + .25, .3), { size: 40, bg: '#F2F4F1', col: '#0B0C0C' });
      }
      font(c, 38, 700); c.textBaseline = 'alphabetic'; c.textAlign = 'center';
      c.globalAlpha = pr(t, tf, .3); c.fillStyle = LOOK.ACC; c.fillText('QUEM DEFENDE', W / 4 + 10, 760);
      c.globalAlpha = pr(t, tt, .3); c.fillStyle = LOOK.RED; c.fillText('QUEM ATACA', W * .75 - 10, 760); c.globalAlpha = 1; c.textAlign = 'left';
      c.fillStyle = 'rgba(242,244,241,.25)'; c.fillRect(W / 2 - 1, 720, 2, 620 * outExpo(pr(t, tt, .4)));
      TOOLS.forEach((n, i) => {
        chip(c, W / 4 + 10, 860 + i * 120, n, pr(t, tf + i * .15, .3), { size: 42, bg: '#0F1311', col: '#E8ECEF', line: 'rgba(61,220,132,.8)' });
        chip(c, W * .75 - 10, 860 + i * 120, n, pr(t, tm - .2 + i * .15, .3), { size: 42, bg: '#170C0E', col: '#E8ECEF', line: 'rgba(229,22,43,.8)' });
      });
      chip(c, W / 4 + 10, 1250, '✓ falha corrigida', pr(t, wt('hacker', 'salvaram'), .3), { size: 40, bg: LOOK.ACC, col: '#06110A' });
      const q = outBack(pr(t, tm + .3, .35));
      if (q > 0) { c.save(); c.translate(W * .75 - 10, 1250); c.scale(q, q); font(c, 150, 700); c.fillStyle = LOOK.RED; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', 0, 0); c.textAlign = 'left'; c.restore(); }
    },
  };

  // ---------- 19 · manchete da Fortune ----------
  const manchete = {
    bg: (c, t) => { bg(c, t, 'onda', { warp: .12, dim: .78, sat: .4, seed: 17 }); },
    fg: (c, t, s) => printCard(c, t, {
      print: '07_fortune_manchete_pt', w: 900, y: 560 + (1 - outExpo(pr(t, s.t, .5))) * 1300, zoom: 1.35,
      tab: { logo: 'fortune.png', label: 'fortune.com · 21/10/2026' },
      hl: [{ k: 'onda', t: wt('manchete', 'descobrir'), col: 'red' }],
      credit: 'Fonte: Fortune · tradução automática',
    }),
  };

  // ---------- 20 · cartão final ----------
  const fim = {
    bg: (c, t) => { bg(c, t, 'papel', { warp: .1, dim: 0, zoom: 1.05 }); },
    fg: (c, t, s) => {
      const p = outExpo(pr(t, s.t + .1, .45));
      c.save(); c.globalAlpha = p; c.translate(0, (1 - p) * 60);
      // every line fitted inside the 80 px side margins (v1 ran off the right edge)
      const lines = String(C('cta', 'Me segue pra mais|notícias de tecnologia')).split('|');
      font(c, 100, 700); const size = Math.min(100, 100 * (W - 160) / Math.max(...lines.map((l) => c.measureText(l).width)));
      font(c, size, 700); c.fillStyle = '#0D1A10'; c.textBaseline = 'alphabetic';
      lines.forEach((l, i) => c.fillText(l, 80, 720 + i * size * 1.12));
      c.restore();
      // follow button clicked by the pixel hand
      const tb = s.t + 1.1, q = outBack(pr(t, s.t + .4, .35)), on = t >= tb;
      if (q > 0) {
        c.save(); c.translate(80, 960); c.scale(q, q);
        c.fillStyle = on ? '#E9EDE8' : '#0D1A10'; rr(c, 0, 0, 470, 110, 55); c.fill();
        font(c, 44, 700); c.fillStyle = on ? '#0D1A10' : '#FFF'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(on ? 'Seguindo ✓' : 'Seguir', 235, 58); c.textAlign = 'left'; c.restore();
        // handle under the button, with the green status dot (fits the frame)
        font(c, 54, 600); c.fillStyle = '#0D1A10'; c.textBaseline = 'middle'; c.fillText(C('handle', '@pedroborela.dev'), 80, 1150);
        c.fillStyle = '#16A34A'; c.beginPath(); c.arc(80 + c.measureText(C('handle', '@pedroborela.dev')).width + 30, 1150, 11, 0, 7); c.fill();
      }
      const pm = outCubic(pr(t, tb - .5, .5));
      cursor(c, lerp(700, 300, pm), lerp(1300, 1010, pm), on && t < tb + .1 ? .85 : 1, pr(t, tb - .5, .1), 'ic_mao.png');
    },
  };

  return { aljazeera, versoes, tirar, paises, louca, fortune, wiz, hacker, manchete, fim };
});
