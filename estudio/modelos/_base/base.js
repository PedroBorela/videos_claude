// Base dos modelos do Estúdio. Cada modelo é um filme: função pura do tempo, `window.seek(t)` pinta o quadro t.
// Nada de estado entre quadros, nada de relógio. `?play` liga uma prévia em tempo real (só fora do render).
// O modelo chama Filme({ w, h, fps, tempos, desenhar }) e recebe os controles já lidos de window.CONTROLES.
'use strict';

(() => {
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  // progresso 0..1 de t dentro de [a, a + d]
  const prog = (t, a, d) => clamp((t - a) / d);
  const E = {
    saiExpo: (k) => (k >= 1 ? 1 : 1 - Math.pow(2, -10 * k)),
    saiCubo: (k) => 1 - Math.pow(1 - k, 3),
    entraCubo: (k) => k * k * k,
    vaiVem: (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
    saiVolta: (k) => { const c = 1.70158; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); },
  };
  // ruído com semente: o mesmo quadro sai igual em qualquer máquina
  function mulberry32(a) {
    return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const hex = (c) => { const m = /^#?([0-9a-f]{6})$/i.exec(String(c || '')); const n = m ? parseInt(m[1], 16) : 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const mistura = (a, b, k) => { const x = hex(a), y = hex(b); return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], k))).join(',')})`; };
  // claro ou escuro: escolhe a tinta que se lê em cima de uma cor
  const tintaSobre = (c, clara = '#ffffff', escura = '#0d0f0e') => { const [r, g, b] = hex(c); return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6 ? escura : clara; };

  const DISPLAY = '"General Sans", "Segoe UI", system-ui, sans-serif';
  const MONO = '"JetBrains Mono", Consolas, ui-monospace, monospace';
  const fonte = (peso, px, familia = DISPLAY) => `${peso} ${Math.round(px)}px ${familia}`;

  // quebra em linhas que cabem em maxW; "\n" força a quebra
  function quebrar(g, texto, maxW) {
    const out = [];
    for (const par of String(texto || '').split('\n')) {
      let linha = '';
      for (const p of par.split(/\s+/).filter(Boolean)) {
        const tenta = linha ? linha + ' ' + p : p;
        if (linha && g.measureText(tenta).width > maxW) { out.push(linha); linha = p; } else linha = tenta;
      }
      out.push(linha);
    }
    return out;
  }
  // o maior corpo (entre pxMin e pxMax) em que o texto cabe em maxW × maxLinhas
  function ajustar(g, texto, { maxW, maxLinhas = 4, pxMax, pxMin, peso = 600, familia = DISPLAY }) {
    let px = pxMax, linhas = [];
    for (; px >= pxMin; px -= Math.max(2, pxMax * 0.03)) {
      g.font = fonte(peso, px, familia);
      linhas = quebrar(g, texto, maxW);
      if (linhas.length <= maxLinhas && linhas.every((l) => g.measureText(l).width <= maxW)) break;
    }
    px = Math.max(px, pxMin);
    g.font = fonte(peso, px, familia);
    return { px, linhas: quebrar(g, texto, maxW), fonte: g.font };
  }
  // Linhas que sobem de trás de uma máscara, palavra por palavra. k = 0..1 do bloco inteiro.
  // Devolve a altura ocupada. `sai` (0..1) empurra tudo para cima, para fora da máscara.
  function revelar(g, bloco, x, y, k, { cor = '#fff', entrelinha = 1.04, atraso = 0.5, sai = 0, direita = false } = {}) {
    const { px, linhas } = bloco, lh = px * entrelinha;
    g.font = bloco.fonte; g.textBaseline = 'alphabetic'; g.fillStyle = cor;
    const total = linhas.reduce((s, l) => s + l.split(' ').length, 0) || 1;
    let n = 0;
    linhas.forEach((l, i) => {
      const base = y + lh * i + px * 0.82;
      let cx = direita ? x - g.measureText(l).width : x;
      g.save(); g.beginPath(); g.rect(-1e4, base - px * 0.98, 2e4, px * 1.22); g.clip();
      for (const p of l.split(' ')) {
        const a = (n / total) * atraso, kk = E.saiExpo(clamp((k - a) / (1 - atraso)));
        const dy = (1 - kk) * px * 1.2 - E.entraCubo(sai) * px * 1.3;
        g.fillText(p, cx, base + dy);
        cx += g.measureText(p + ' ').width; n++;
      }
      g.restore();
    });
    return lh * linhas.length;
  }

  window.Filme = (def) => {
    const CTRL = window.CONTROLES || {};
    const { w: W, h: H } = def, fps = def.fps || 30;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    document.documentElement.style.cssText = 'height:100%;background:#000';
    document.body.style.cssText = 'margin:0;height:100%;display:grid;place-items:center;overflow:hidden;background:#000';
    // no render a página tem exatamente W×H; na prévia o quadro encolhe para caber
    cv.style.cssText = `display:block;width:min(100vw, calc(100vh * ${W} / ${H}));height:auto`;
    document.body.appendChild(cv);
    const g = cv.getContext('2d');
    const T = def.tempos(CTRL);
    window.DUR = T.dur;
    const util = { W, H, fps, CTRL, T, clamp, lerp, prog, E, mulberry32, mistura, tintaSobre, fonte, quebrar, ajustar, revelar, DISPLAY, MONO };

    const fontes = [['General Sans', 'fonts/GeneralSans-500.woff2', '500'], ['General Sans', 'fonts/GeneralSans-600.woff2', '600'], ['JetBrains Mono', 'fonts/jetbrains-mono-latin-500-normal.woff2', '500']];
    window.ready = Promise.all(fontes.map(([nome, url, peso]) => { const f = new FontFace(nome, `url(${url})`, { weight: peso }); return f.load().then((x) => document.fonts.add(x)).catch(() => {}); }))
      .then(() => { window.seek(inicial); return true; });

    window.seek = (t) => {
      t = clamp(+t || 0, 0, T.dur);
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      def.desenhar(g, t, util);
    };
    const q = new URLSearchParams(location.search);
    const inicial = +q.get('t') || 0;
    if (q.has('play')) {
      // prévia: o relógio só existe aqui, nunca no render
      const audio = q.has('som') ? new Audio('audio/mix.wav') : null;
      const t0 = performance.now();
      const passo = () => { const t = ((performance.now() - t0) / 1000) % (T.dur + 0.6); window.seek(Math.min(t, T.dur)); requestAnimationFrame(passo); };
      window.ready.then(() => { audio?.play().catch(() => {}); requestAnimationFrame(passo); });
    }
  };
})();
