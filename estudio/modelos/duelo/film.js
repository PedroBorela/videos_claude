// Modelo "Duelo": uma afirmação é riscada e a resposta sobe por baixo, empurrando-a. De 1 a 3 pares.
// Função pura do tempo. Textos, cores e tempos vêm de window.CONTROLES (os valores em tempos.js são o padrão).
'use strict';

Filme({
  w: 1080, h: 1920, fps: 30,
  tempos: (C) => TEMPOS(C),
  desenhar(g, t, u) {
    const { W, H, T, E, prog, clamp, lerp } = u;
    const M = 84, TROCA = 0.5, X = T.textos;
    const tinta = u.tintaSobre(T.fundo, '#f4f1ea', '#0d0f0e'), sobreCor = u.tintaSobre(T.cor, '#f4f1ea', '#0d0f0e');
    const N = T.pares.length;

    // etiqueta: contorno para a afirmação, cheia para a resposta
    function etiqueta(txt, x, y, { cheia, cor, sobre, k = 1, px = 74 }) {
      g.font = u.fonte(500, px, u.MONO);
      const w = g.measureText(txt).width + px * 1.1, h = px * 1.75;
      g.save(); g.beginPath(); g.rect(x, y, w * k, h); g.clip();
      if (cheia) { g.fillStyle = cor; g.fillRect(x, y, w, h); } else { g.lineWidth = 6; g.strokeStyle = cor; g.strokeRect(x + 3, y + 3, w - 6, h - 6); }
      g.fillStyle = cheia ? sobre : cor; g.textBaseline = 'middle'; g.fillText(txt, x + px * 0.55, y + h / 2 + 3);
      g.restore();
      return { w, h };
    }

    function gancho(l, c) {
      g.fillStyle = T.fundo; g.fillRect(0, 0, W, H);
      const b = u.ajustar(g, X.gancho, { maxW: W - M * 2, maxLinhas: 5, pxMax: 176, pxMin: 96 });
      const y0 = H * 0.2, alt = u.revelar(g, b, M, y0, prog(l, 0.05, 1.0), { cor: tinta });
      // a última linha é riscada, como vai acontecer com cada afirmação
      g.font = b.fonte;
      const ult = b.linhas.length - 1, kr = E.saiExpo(prog(l, 0.8, 0.4));
      if (kr > 0) { g.fillStyle = T.cor; g.fillRect(M - 12, y0 + b.px * 1.04 * ult + b.px * 0.5, (g.measureText(b.linhas[ult]).width + 24) * kr, b.px * 0.12); }
      // as duas etiquetas entram de lados opostos e se encostam no ×
      const y = y0 + alt + 110, ka = E.saiExpo(prog(l, 1.1, 0.6)), kb = E.saiExpo(prog(l, 1.3, 0.6));
      g.font = u.fonte(500, 84, u.MONO);
      const wa = g.measureText(X.rotuloA).width + 84 * 1.1;
      g.save(); g.translate(lerp(-wa - M, 0, ka), 0); etiqueta(X.rotuloA, M, y, { cor: tinta, px: 84 }); g.restore();
      const kx = E.saiVolta(prog(l, 1.75, 0.4));
      if (kx > 0) { g.save(); g.translate(M + wa + 66, y + 74); g.scale(kx, kx); g.rotate(Math.PI / 4 + (1 - kx) * 1.2); g.fillStyle = T.cor; g.fillRect(-34, -7, 68, 14); g.fillRect(-7, -34, 14, 68); g.restore(); }
      g.save(); g.translate(lerp(W, 0, kb), 0); etiqueta(X.rotuloB, M + wa + 132, y, { cheia: true, cor: T.cor, sobre: sobreCor, px: 84 }); g.restore();
    }

    function par(l, c) {
      const dur = c.fim - c.ini, v = c.virada;
      const sobe = E.saiExpo(prog(l, v, 0.55));              // 0 → 1 quando a resposta toma a tela
      g.fillStyle = T.fundo; g.fillRect(0, 0, W, H);
      // afirmação: grande; na virada encolhe para o topo e perde força
      const esc = lerp(1, 0.66, sobe), yA = lerp(H * 0.2, H * 0.145, sobe);
      g.save(); g.translate(M, yA); g.scale(esc, esc);
      const et = etiqueta(X.rotuloA, 0, 0, { cor: u.mistura(T.fundo, tinta, lerp(1, 0.55, sobe)), k: E.saiExpo(prog(l, 0.05, 0.45)) });
      const a = u.ajustar(g, c.a, { maxW: W - M * 2, maxLinhas: 4, pxMax: 150, pxMin: 88 });
      const corA = u.mistura(T.fundo, tinta, lerp(1, 0.62, sobe));
      u.revelar(g, a, 0, et.h + 54, prog(l, 0.2, 0.8), { cor: corA });
      // o risco atravessa linha por linha na batida antes da virada
      g.font = a.fonte;
      a.linhas.forEach((ln, i) => {
        const kr = E.saiExpo(prog(l, v - T.batida + i * 0.07, 0.34));
        if (kr > 0) { g.fillStyle = T.cor; g.fillRect(-10, et.h + 54 + a.px * 1.04 * i + a.px * 0.5, (g.measureText(ln).width + 20) * kr, a.px * 0.11); }
      });
      g.restore();
      // resposta: o painel sobe de baixo e continua subindo devagar até o corte
      if (sobe > 0) {
        const topo = lerp(H, H * 0.43, sobe) - prog(l, v + 0.55, dur - v) * 34;
        g.fillStyle = T.cor; g.fillRect(0, topo, W, H - topo);
        g.save(); g.beginPath(); g.rect(0, topo, W, H - topo); g.clip();
        const lb = l - v, e2 = etiqueta(X.rotuloB, M, topo + 84, { cheia: true, cor: sobreCor, sobre: T.cor, k: E.saiExpo(prog(lb, 0.15, 0.4)) });
        const b = u.ajustar(g, c.b, { maxW: W - M * 2, maxLinhas: 6, pxMax: 128, pxMin: 80 });
        u.revelar(g, b, M, topo + 84 + e2.h + 54, prog(lb, 0.25, 0.85), { cor: sobreCor });
        g.restore();
      }
    }

    function fecho(l, c) {
      g.fillStyle = T.fundo; g.fillRect(0, 0, W, H);
      // a palavra da resposta, enorme e só em contorno, atravessa o pé do quadro o tempo todo
      g.save(); g.font = u.fonte(600, 520); g.textBaseline = 'alphabetic'; g.lineWidth = 10; g.lineJoin = 'round'; g.strokeStyle = T.cor;
      const pw = g.measureText(X.rotuloB + '  ').width, x0 = W * 0.2 - l * 150 - (1 - E.saiExpo(prog(l, 0, 0.9))) * W;
      for (let i = 0; i < Math.ceil(W / pw) + 3; i++) g.strokeText(X.rotuloB, x0 + i * pw, H * 0.97);
      g.restore();
      const b = u.ajustar(g, X.fecho, { maxW: W - M * 2, maxLinhas: 4, pxMax: 170, pxMin: 96 });
      const y0 = H * 0.2, alt = u.revelar(g, b, M, y0, prog(l, 0.1, 0.9), { cor: tinta });
      const a = X.arroba, kp = E.saiExpo(prog(l, 0.8, 0.55));
      if (a && kp > 0) {
        g.font = u.fonte(500, 64, u.MONO);
        const tw = g.measureText(a).width, ph = 124, py = y0 + alt + 90;
        g.fillStyle = T.cor; g.fillRect(M, py, (tw + 96) * kp, ph);
        const n = Math.floor(prog(l, 1.05, 0.7) * a.length);
        g.fillStyle = sobreCor; g.textBaseline = 'middle'; g.fillText(a.slice(0, n), M + 48, py + ph / 2 + 4);
        if (n < a.length || Math.floor(l / (T.batida / 2)) % 2 === 0) g.fillRect(M + 48 + g.measureText(a.slice(0, n)).width + 6, py + 30, 30, ph - 60);
      }
    }
    const CENA = { gancho, par, fecho };

    // a cena nova entra pela direita e empurra a anterior
    const achada = T.cenas.findIndex((c) => t < c.fim), i = achada < 0 ? T.cenas.length - 1 : achada;
    const atual = T.cenas[i], antes = T.cenas[i - 1];
    const k = antes ? E.saiExpo(prog(t, atual.ini, TROCA)) : 1;
    const pinta = (c, ox) => { g.save(); g.translate(Math.round(ox), 0); g.beginPath(); g.rect(0, 0, W, H); g.clip(); CENA[c.tipo](Math.max(0, t - c.ini), c); g.restore(); };
    if (k < 1) pinta(antes, -W * k);
    pinta(atual, W * (1 - k));

    // andamento dos pares
    const p0 = T.cenas.find((c) => c.tipo === 'par'), pf = T.cenas[T.cenas.length - 1];
    if (p0 && N > 1 && t >= p0.ini && t < pf.ini + TROCA) {
      const entra = E.saiExpo(prog(t, p0.ini + 0.2, 0.5)), sai = E.entraCubo(prog(t, pf.ini, 0.3));
      const vao = 12, lw = (W - M * 2 - vao * (N - 1)) / N, y = H * 0.105 - sai * 220;
      T.cenas.filter((c) => c.tipo === 'par').forEach((c, n) => {
        const x = M + n * (lw + vao);
        g.fillStyle = u.mistura(T.fundo, tinta, 0.2); g.fillRect(x, y, lw * entra, 10);
        g.fillStyle = tinta; g.fillRect(x, y, lw * clamp((t - c.ini) / (c.fim - c.ini)) * entra, 10);
      });
    }
  },
});
