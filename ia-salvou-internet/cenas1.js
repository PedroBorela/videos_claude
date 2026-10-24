// Scenes 1-10. Each scene = {bg(c, t, s), fg(c, t, s)}; t is film time, s the scene (s.t start, s.end end).
// The news is shown as Pedro's real prints (with source credits); risk is told by the voice, never demonstrated on screen.
window.CENAS.push((F) => {
  const { C, LOOK, W, H, wt, clamp, lerp, pr, outCubic, outExpo, inOut, outBack, noise, img, rr, font, bg, tiles, printCard, cursor, chip, sticker } = F;

  // ---------- 1 · capa / gancho ----------
  const capa = {
    bg: (c, t) => { bg(c, t, 'grade', { warp: .03, dim: .2, zoom: 1.04 + t * .01 }); tiles(c, t, { alpha: .55, off: 1.7, span: 1.6 }); },
    fg: (c, t, s) => {
      const L1 = C('capa_linha1', 'A IA salvou'), L2 = C('capa_linha2', 'a internet'), EM = C('capa_emoji', '😳🚨');
      const z = 1 + .06 * outExpo(pr(t, wt('hook', 'salvar') - .03, .18)) + t * .008;
      c.save(); c.translate(W / 2, 900); c.scale(z, z); c.translate(-W / 2, -900);
      const size = 150; font(c, size, 700); c.textBaseline = 'middle';
      // black tapes behind each line (news lower-third), "salvou" on the green tape — full at frame 0: this frame is the cover
      const words1 = L1.split(' '), last = words1.pop(), pre = words1.join(' ') + ' ';
      const wPre = c.measureText(pre).width, wLast = c.measureText(last).width, x = 70;
      const y1 = 760, y2 = y1 + size * 1.12, y3 = y2 + size * 1.2;
      const bob = (k) => Math.sin(t * 3 + k) * 6;
      c.fillStyle = '#060707'; c.fillRect(x - 24, y1 - size * .62, wPre + 10, size * 1.2);
      c.fillStyle = LOOK.ACC; c.fillRect(x + wPre - 14, y1 - size * .62, wLast + 38, size * 1.2);
      c.fillStyle = '#FFFFFF'; c.fillText(pre, x, y1 + 6); c.fillStyle = '#06110A'; c.fillText(last, x + wPre, y1 + 6);
      const w2 = c.measureText(L2).width;
      c.fillStyle = '#060707'; c.fillRect(x - 24, y2 - size * .62, w2 + 48, size * 1.2);
      c.fillStyle = '#FFFFFF'; c.fillText(L2, x, y2 + 6);
      c.font = `${size * 1.05}px ${LOOK.EMOJI}`; const em = [...EM];
      em.forEach((e, k) => c.fillText(e, x + k * size * 1.25, y3 + 14 + bob(k)));
      c.restore();
      // the cursor clicks "salvou" when Pedro says "salvar"
      const tc = wt('hook', 'salvar'), p = outCubic(pr(t, tc - .45, .45));
      cursor(c, lerp(980, 70 + 560, p), lerp(1250, 790, p), t >= tc && t < tc + .1 ? .85 : 1, pr(t, tc - .45, .1));
      // red alert bar slides in on "silenciosamente"
      const ta = wt('hook', 'silenciosamente'), pa = outExpo(pr(t, ta, .3));
      if (pa > 0) {
        c.fillStyle = LOOK.RED; c.fillRect(0, 1210, W * pa, 76);
        font(c, 36, 700); c.fillStyle = '#FFF'; c.textBaseline = 'middle';
        c.save(); c.beginPath(); c.rect(0, 1210, W * pa, 76); c.clip();
        const msg = 'ALERTA GLOBAL · PHP · ALERTA GLOBAL · PHP · ALERTA GLOBAL · PHP · ';
        c.fillText(msg + msg, 40 - ((t - ta) * 220) % 900, 1250); c.restore();
      }
    },
  };

  // ---------- 2 · CNN: sites fora do ar ----------
  const cnn = {
    bg: (c, t) => { bg(c, t, 'grade', { warp: .03, dim: .3, zoom: 1.08 }); tiles(c, t, { alpha: .7, off: wt('cnn', 'sairam') - .2, span: 1.4 }); c.fillStyle = 'rgba(6,7,7,.35)'; c.fillRect(0, 0, W, H); },
    fg: (c, t) => printCard(c, t, {
      print: '05_cnn_titulo_pt', w: 980, y: 700, zoom: 1.35,
      tab: { logo: null, label: 'CNN · edition.cnn.com · 21/10/2026' },
      hl: [{ k: 'sites', t: wt('cnn', 'sairam'), col: 'blue' }],
      credit: 'Fonte: CNN · tradução automática do Google',
    }),
  };

  // ---------- 3 · Forbes ----------
  const forbes = {
    bg: (c, t) => { bg(c, t, 'grade', { warp: .04, dim: .45, zoom: 1.1, seed: 2 }); },
    fg: (c, t) => printCard(c, t, {
      print: '01_forbes_completo_pt', crop: [.105, 1], w: 980, y: 520, zoom: 1.45,
      hl: [{ k: 'maiores', t: wt('forbes', 'maior'), col: 'red' }, { k: 'graves', t: wt('forbes', 'ultimos'), col: 'blue', z: 1.7 }],
      credit: 'Fonte: Forbes · forbes.com.au · tradução automática',
    }),
  };

  // ---------- 4 · alertas: NSA (título do comunicado) + BBC ----------
  const bbc = {
    bg: (c, t) => { bg(c, t, 'grade', { warp: .05, dim: .5, zoom: 1.12, seed: 4 }); },
    fg: (c, t, s) => {
      const ta = wt('bbc', 'alertas'), tb = wt('bbc', 'autoridades');
      // the NSA advisory title, set in our own type and credited to nsa.gov (no print of it exists in Portuguese)
      const up = outExpo(pr(t, tb, .5));
      c.save(); c.translate(0, -230 * up);
      sticker(c, 'nsa.png', 190, 560, 230, pr(t, ta - .05, .35), -.08);
      const pa = outExpo(pr(t, ta + .1, .35));
      if (pa > 0) {
        c.save(); c.globalAlpha = pa; c.translate((1 - pa) * 60, 0);
        font(c, 26, 600); c.fillStyle = LOOK.ACC; c.textBaseline = 'alphabetic'; c.fillText('ALERTA DA NSA · nsa.gov', 330, 480);
        font(c, 46, 700); c.fillStyle = '#FFF';
        ['Correções críticas', 'recomendadas para', 'vulnerabilidades no PHP'].forEach((l, i) => c.fillText(l, 330, 540 + i * 56));
        c.restore();
      }
      c.restore();
      if (t >= tb - .6) printCard(c, t, {
        print: '10_bbc_whitehouse_pt', w: 980, y: 760 + (1 - outExpo(pr(t, tb - .1, .5))) * 1200, zoom: 1.4, dark: true,
        tab: { logo: 'bbc.jpg', label: 'BBC News · ao vivo' },
        hl: [{ k: 'autoridade', t: wt('bbc', 'seguranca'), col: 'blue' }, { k: 'ncsc', t: wt('bbc', 'reino'), col: 'blue', z: 1.6 }],
        credit: 'Fontes: NSA · BBC (tradução automática)',
      });
      else F.credit(c, 'Fonte: nsa.gov', pr(t, ta, .3));
      // where the warnings came from
      ['EUA', 'EUROPA', 'REINO UNIDO'].forEach((n, i) => {
        const tt = wt('bbc', ['estados', 'europa', 'reino'][i]);
        chip(c, 250 + i * 290, 1300, n, pr(t, tt, .3), { size: 34, bg: '#0F1311', col: LOOK.ACC, line: 'rgba(61,220,132,.5)' });
      });
    },
  };

  // ---------- 5 · PHP ----------
  const php = {
    bg: (c, t) => { bg(c, t, 'aurora', { warp: .16, dim: .3 }); },
    fg: (c, t, s) => {
      const p = outBack(pr(t, s.t, .45)), im = img('php.png'), w = 860 * p, h = w * im.height / im.width;
      const tilt = Math.sin((t - s.t) * 1.6) * .12;
      c.save(); c.translate(W / 2, 820); c.scale(1 - Math.abs(tilt) * .4, 1); c.rotate(-.04);
      c.drawImage(im, -w / 2, -h / 2, w, h);
      // light sweep clipped to the logo
      const sw = pr(t, wt('php', 'php'), .7);
      if (sw > 0 && sw < 1) {
        const tm = F.mkTmp(); tm.clearRect(0, 0, W, H); tm.drawImage(im, W / 2 - w / 2, 820 - h / 2, w, h);
        tm.globalCompositeOperation = 'source-atop';
        const gx = lerp(-200, W + 200, sw), g = tm.createLinearGradient(gx - 160, 0, gx + 160, 0);
        g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        tm.fillStyle = g; tm.fillRect(0, 0, W, H); tm.globalCompositeOperation = 'source-over';
        c.drawImage(tm.canvas, -W / 2, -820);
      }
      c.restore();
      font(c, 34, 600); c.fillStyle = 'rgba(242,244,241,.8)'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.globalAlpha = pr(t, s.t + .3, .3); c.fillText('linguagem de programação · desde 1995', W / 2, 1120); c.globalAlpha = 1; c.textAlign = 'left';
    },
  };

  // ---------- 6 · 70% + Reuters ----------
  const reuters = {
    bg: (c, t) => { bg(c, t, 'aurora', { warp: .16, dim: .45 }); },
    fg: (c, t, s) => {
      const t70 = wt('reuters', '70'), tr = wt('reuters', 'todos') - .55;
      const shrink = outExpo(pr(t, s.t, .5)), up = outExpo(pr(t, tr - .3, .5));
      // PHP logo moves up, 10x10 grid of sites fills to 70
      const im = img('php.png'), lw = lerp(860, 300, shrink);
      c.drawImage(im, W / 2 - lw / 2, lerp(820, 330, shrink) - lw * im.height / im.width / 2 - up * 80, lw, lw * im.height / im.width);
      const n = Math.round(70 * outCubic(pr(t, s.t + .2, t70 - s.t - .2)));
      c.save(); c.translate(0, -up * 260); c.globalAlpha = 1 - up * .6;
      const cell = 62, gx = W / 2 - 5 * cell, gy = 520;
      for (let i = 0; i < 100; i++) {
        const q = i % 10, r = Math.floor(i / 10), on = i < n;
        c.fillStyle = on ? (i === n - 1 ? '#FFFFFF' : LOOK.ACC) : 'rgba(242,244,241,.12)';
        rr(c, gx + q * cell + 5, gy + r * cell + 5, cell - 10, cell - 10, 8); c.fill();
      }
      font(c, 170, 700); c.fillStyle = '#FFF'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(n + '%', W / 2, gy + 10 * cell + 120); c.textAlign = 'left';
      font(c, 32, 500); c.fillStyle = 'rgba(242,244,241,.75)'; c.textAlign = 'center';
      c.fillText('dos sites com linguagem identificável', W / 2, gy + 10 * cell + 220); c.textAlign = 'left';
      c.restore();
      if (t >= tr - .3) printCard(c, t, {
        print: '08_reuters_trecho_pt', w: 980, y: 880 + (1 - up) * 1100, zoom: 1.9,
        tab: { logo: 'reuters.jpg', label: 'Reuters · via Global Banking & Finance Review' },
        hl: [{ k: '70', t: wt('reuters', 'todos'), col: 'blue' }],
        credit: 'Fonte: Reuters · dados W3Techs · tradução automática',
      });
    },
  };

  // ---------- 7 · duas falhas (php.net) ----------
  const falhas = {
    bg: (c, t) => { bg(c, t, 'onda', { warp: .1, dim: .72, sat: .7 }); },
    fg: (c, t, s) => {
      const td = wt('falhas', '21'), t2 = wt('falhas', 'duas'), tf = wt('falhas', 'falhas');
      // date stamp
      const pd = outBack(pr(t, td - .1, .35));
      if (pd > 0) {
        c.save(); c.translate(W / 2, 520); c.rotate(-.05); c.scale(pd, pd);
        c.fillStyle = '#F2F4F1'; rr(c, -230, -150, 460, 300, 26); c.fill();
        c.fillStyle = LOOK.RED; rr(c, -230, -150, 460, 84, [26, 26, 0, 0]); c.fill();
        font(c, 44, 700); c.fillStyle = '#FFF'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('OUTUBRO 2026', 0, -108);
        font(c, 170, 700); c.fillStyle = '#111'; c.fillText('21', 0, 40); c.textAlign = 'left';
        c.restore();
      }
      // "2 falhas críticas" + the CVE ids from php.net
      const p2 = outExpo(pr(t, t2 - .05, .4));
      if (p2 > 0) {
        c.save(); c.globalAlpha = p2; c.translate(0, (1 - p2) * 80);
        font(c, 120, 700); c.fillStyle = '#FFF'; c.textBaseline = 'alphabetic'; c.fillText('2 falhas', 80, 900);
        c.fillStyle = LOOK.RED; c.fillText('críticas', 80, 1020);
        c.restore();
      }
      ['CVE-2026-109618', 'CVE-2026-109619'].forEach((id, i) => chip(c, 330 + i * 0, 1120 + i * 92, id, pr(t, tf - .1 + i * .18, .3), { size: 40, fam: LOOK.MONO, w: 500, bg: '#101214', col: '#E8ECEF', line: 'rgba(229,22,43,.6)', r: 10 }));
      F.credit(c, 'Fonte: php.net · avisos de segurança de 21/10/2026', pr(t, tf, .3));
    },
  };

  // ---------- 8 · o risco (contado pela voz; na tela só o alerta genérico) ----------
  const servidor = {
    bg: (c, t) => { bg(c, t, 'grade', { warp: .04, dim: .55, zoom: 1.2, seed: 7 }); tiles(c, t, { alpha: .35, rot: -.1, scale: .8 }); },
    fg: (c, t, s) => {
      const p = outBack(pr(t, s.t, .4)), th = wt('servidor', 'hackers'), tc = wt('servidor', 'controle'), ts = wt('servidor', 'senha');
      // the pixel computer = "um site", its screen goes from green to red warning
      c.save(); c.translate(W / 2, 780); c.scale(p, p);
      const im = img('computador.png'), w = 700, h = w * im.height / im.width;
      c.imageSmoothingEnabled = false; c.drawImage(im, -w / 2, -h / 2, w, h);
      c.restore();
      // a red warning on the screen, blinking from "controle"
      const red = pr(t, tc, .2), on = red > 0 && Math.floor((t - tc) * 4) % 2 === 0;
      if (red > 0) {
        c.save(); c.translate(W / 2 + 40, 700); c.scale(outBack(red), outBack(red));
        c.fillStyle = on ? LOOK.RED : '#8A0B17'; c.beginPath(); c.moveTo(0, -120); c.lineTo(130, 105); c.lineTo(-130, 105); c.closePath(); c.fill();
        c.fillStyle = '#0B0C0C'; rr(c, -12, -50, 24, 96, 8); c.fill(); c.beginPath(); c.arc(0, 75, 14, 0, 7); c.fill();
        c.restore();
      }
      chip(c, W / 2, 380, 'RISCO CRÍTICO', pr(t, th, .3), { size: 46, bg: LOOK.RED, col: '#FFF', w: 700 });
      chip(c, W / 2, 1230, 'atualize o PHP do seu servidor', pr(t, ts, .3), { size: 40, bg: '#F2F4F1', col: '#0B0C0C' });
    },
  };

  // ---------- 9 · The Guardian ----------
  const guardian = {
    bg: (c, t) => { bg(c, t, 'aurora', { warp: .14, dim: .55, seed: 3 }); },
    fg: (c, t, s) => {
      printCard(c, t, {
        print: '03_guardian_trecho_pt', w: 980, y: 760, zoom: 2.1,
        tab: { logo: 'guardian.jpg', label: 'The Guardian · 22/10/2026' },
        hl: [{ k: 'nsa', t: wt('guardian', 'nsa'), col: 'blue' }, { k: 'caminho', t: wt('guardian', 'arquivos'), col: 'blue', z: 1.9 }],
        credit: 'Fonte: The Guardian · tradução automática',
      });
      sticker(c, 'ic_pasta.png', 220, 1220, 170, pr(t, wt('guardian', 'arquivos') + .4, .3), -.1, true);
      sticker(c, 'ic_cd.png', 860, 1210, 170, pr(t, wt('guardian', 'informacoes'), .3), .1, true);
    },
  };

  // ---------- 10 · Facebook usa PHP (foto original, inteira) ----------
  const meta = {
    bg: (c, t) => { bg(c, t, 'grade', { warp: .05, dim: .6, zoom: 1.15, seed: 9 }); },
    fg: (c, t, s) => {
      const im = img('meta.jpg'), p = outExpo(pr(t, s.t, .5)), w = 1000, h = w * im.height / im.width;
      const z = 1 + .04 * pr(t, s.t, 4);
      c.save(); c.translate(W / 2, 760 + (1 - p) * 300); c.rotate(-.03 * (1 - p) - .015); c.scale(z, z);
      c.fillStyle = 'rgba(0,0,0,.5)'; c.filter = 'blur(24px)'; c.fillRect(-w / 2 + 10, -h / 2 + 26, w, h); c.filter = 'none';
      c.fillStyle = '#F2F4F1'; c.fillRect(-w / 2 - 14, -h / 2 - 14, w + 28, h + 28);
      c.drawImage(im, -w / 2, -h / 2, w, h);
      c.restore();
      chip(c, 300, 340, 'Facebook / Meta', pr(t, wt('meta', 'facebook'), .3), { size: 50, bg: '#1877F2', col: '#FFF', rot: -.05 });
      sticker(c, 'php.png', 800, 1180, 330, pr(t, wt('meta', 'php'), .35), .06);
      F.credit(c, 'Foto: Reuters', pr(t, s.t + .3, .3));
    },
  };

  return { hook: capa, cnn, forbes, bbc, php, reuters, falhas, servidor, guardian, meta };
});
