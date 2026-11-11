// Modelo "Lista": um gancho, de 2 a 5 pontos numerados e um fecho com chamada.
// Função pura do tempo. Textos, cores e tempos vêm de window.CONTROLES (os valores em tempos.js são o padrão).
'use strict';

Filme({
  w: 1080, h: 1920, fps: 30,
  tempos: (C) => TEMPOS(C),
  desenhar(g, t, u) {
    const { W, H, T, E, prog, clamp, lerp } = u;
    const M = 84, TROCA = 0.5;
    const tinta = u.tintaSobre(T.fundo, '#f4f1ea', '#0d0f0e'), sobreCor = u.tintaSobre(T.cor, '#f4f1ea', '#0d0f0e');
    const apagada = u.mistura(T.fundo, tinta, 0.84);
    const N = T.pontos.length;

    // ── cenas ──────────────────────────────────────────────────────────
    function gancho(l, c) {
      g.fillStyle = T.fundo; g.fillRect(0, 0, W, H);
      const b = u.ajustar(g, T.textos.gancho, { maxW: W - M * 2, maxLinhas: 5, pxMax: 176, pxMin: 92 });
      const y0 = H * 0.2, lh = b.px * 1.04;
      u.revelar(g, b, M, y0, prog(l, 0.05, 1.0), { cor: tinta });
      // marca-texto na última linha: a faixa atravessa e a linha troca de tinta por cima dela
      const k = E.saiExpo(prog(l, 0.85, 0.55)), ult = b.linhas.length - 1;
      if (k > 0) {
        g.font = b.fonte;
        const lw = g.measureText(b.linhas[ult]).width, yy = y0 + lh * ult;
        g.save(); g.beginPath(); g.rect(M - 18, yy - b.px * 0.06, (lw + 36) * k, b.px * 1.12); g.clip();
        g.fillStyle = T.cor; g.fillRect(0, 0, W, H);
        g.fillStyle = sobreCor; g.textBaseline = 'alphabetic'; g.fillText(b.linhas[ult], M, yy + b.px * 0.82);
        g.restore();
      }
      // o índice do que vem: uma barra por ponto, numerada
      // na última batida antes do corte a primeira barra toma a largura toda e as outras recolhem
      const base = y0 + lh * b.linhas.length + 130, cheia = W - M * 2 - 140;
      const escolhe = E.vaiVem(prog(l, (c.fim - c.ini) - T.batida * 2, T.batida));
      for (let i = 0; i < N; i++) {
        const kk = E.saiExpo(prog(l, 1.25 + i * 0.12, 0.6));
        if (kk <= 0) continue;
        const yy = base + i * 104, parte = lerp(0.42, 0.8, ((i * 7 + 3) % 5) / 4) + l * 0.012;
        const larg = cheia * (i === 0 ? lerp(parte, 1, escolhe) : parte * (1 - escolhe * 0.75));
        g.fillStyle = i === 0 ? tinta : u.mistura(T.fundo, tinta, lerp(0.75, 0.3, escolhe));
        g.font = u.fonte(500, 60, u.MONO); g.textBaseline = 'middle';
        g.globalAlpha = kk; g.fillText(String(i + 1).padStart(2, '0'), M, yy + 3); g.globalAlpha = 1;
        g.fillStyle = i === 0 ? T.cor : u.mistura(T.fundo, tinta, 0.22);
        g.fillRect(M + 140, yy - 20, larg * kk, 40);
      }
    }

    function ponto(l, c) {
      const par = c.n % 2 === 1, dur = c.fim - c.ini;
      g.fillStyle = par ? u.mistura(T.fundo, tinta, 0.07) : T.fundo; g.fillRect(0, 0, W, H);
      // numeral gigante sangrando para fora do quadro; deriva devagar o tempo todo
      const kn = E.saiExpo(prog(l, 0, 0.8)), num = String(c.n + 1).padStart(2, '0');
      g.save();
      g.font = u.fonte(600, 620); g.textBaseline = 'alphabetic';
      const nw = g.measureText(num).width, deriva = l * 14;
      const nx = par ? lerp(-nw, -70 - deriva, kn) : lerp(W + 40, W - nw + 90 + deriva, kn);
      const ny = H * 0.985;
      if (par) { g.fillStyle = T.cor; g.fillText(num, nx, ny); }
      else { g.lineWidth = 13; g.strokeStyle = T.cor; g.lineJoin = 'round'; g.strokeText(num, nx, ny); }
      g.restore();
      // título
      const b = u.ajustar(g, c.titulo, { maxW: W - M * 2, maxLinhas: 3, pxMax: 156, pxMin: 84 });
      const y0 = H * 0.205;
      const alt = u.revelar(g, b, M, y0, prog(l, 0.12, 0.85), { cor: tinta });
      // régua: cresce depois do título e continua crescendo, devagar, até o corte
      const kr = E.saiExpo(prog(l, 0.6, 0.5)), yr = y0 + alt + 46;
      g.fillStyle = T.cor; g.fillRect(M, yr, (190 + (W - M * 2 - 190) * prog(l, 0.9, dur - 0.9) * 0.55) * kr, 16);
      // texto de apoio
      if (c.texto) {
        const d = u.ajustar(g, c.texto, { maxW: W - M * 2, maxLinhas: 7, pxMax: 68, pxMin: 56, peso: 500, familia: u.MONO });
        u.revelar(g, d, M, yr + 84, prog(l, 0.9, 0.9), { cor: apagada, entrelinha: 1.34, atraso: 0.7 });
      }
    }

    function fecho(l, c) {
      g.fillStyle = T.cor; g.fillRect(0, 0, W, H);
      const b = u.ajustar(g, T.textos.fecho, { maxW: W - M * 2, maxLinhas: 4, pxMax: 190, pxMin: 100 });
      const y0 = H * 0.24;
      const alt = u.revelar(g, b, M, y0, prog(l, 0.1, 0.9), { cor: sobreCor });
      // a etiqueta do perfil: a placa entra da esquerda e o nome é digitado dentro dela
      const a = T.textos.arroba, kp = E.saiExpo(prog(l, 0.8, 0.55));
      if (a && kp > 0) {
        g.font = u.fonte(500, 64, u.MONO);
        const tw = g.measureText(a).width, ph = 124, py = y0 + alt + 90, pw = tw + 96;
        g.fillStyle = sobreCor; g.fillRect(M, py, pw * kp, ph);
        const n = Math.floor(prog(l, 1.05, 0.7) * a.length);
        g.fillStyle = T.cor; g.textBaseline = 'middle'; g.fillText(a.slice(0, n), M + 48, py + ph / 2 + 4);
        // cursor de bloco: pisca pela batida, não por relógio
        if (n < a.length || Math.floor(l / (T.batida / 2)) % 2 === 0) g.fillRect(M + 48 + g.measureText(a.slice(0, n)).width + 6, py + 30, 30, ph - 60);
      }
      // recapitulação: os números dos pontos sobem de baixo e acendem um por batida
      const passo = (W - M * 2) / N, px = Math.min(300, passo * 0.7);
      g.font = u.fonte(600, px); g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
      const sobe = E.saiExpo(prog(l, 0.45, 0.7));
      for (let i = 0; i < N; i++) {
        const txt = String(i + 1).padStart(2, '0'), x = M + passo * i, y = H * 0.88 + (1 - sobe) * px * 1.3 + i * (1 - sobe) * 90;
        const aceso = l >= T.batida * (2 + i);
        const pulo = aceso ? (1 - E.saiExpo(prog(l, T.batida * (2 + i), 0.35))) * 34 : 0;
        g.save(); g.beginPath(); g.rect(0, H * 0.88 - px, W, px * 1.1); g.clip();
        if (aceso) { g.fillStyle = sobreCor; g.fillText(txt, x, y - pulo); }
        else { g.lineWidth = 9; g.strokeStyle = sobreCor; g.strokeText(txt, x, y); }
        g.restore();
      }
    }
    const CENA = { gancho, ponto, fecho };

    // ── montagem: a cena nova empurra a anterior para cima ──────────────
    const achada = T.cenas.findIndex((c) => t < c.fim), i = achada < 0 ? T.cenas.length - 1 : achada;
    const atual = T.cenas[i], antes = T.cenas[i - 1];
    const k = antes ? E.saiExpo(prog(t, atual.ini, TROCA)) : 1;
    const pinta = (c, oy) => {
      g.save(); g.translate(0, Math.round(oy)); g.beginPath(); g.rect(0, 0, W, H); g.clip();
      CENA[c.tipo](Math.max(0, t - c.ini), c);
      g.restore();
    };
    if (k < 1) pinta(antes, -H * k);
    pinta(atual, H * (1 - k));

    // ── andamento: um segmento por ponto, o atual enche até o corte ─────
    const p0 = T.cenas.find((c) => c.tipo === 'ponto'), pf = T.cenas[T.cenas.length - 1];
    if (p0 && t >= p0.ini && t < pf.ini + TROCA) {
      const entra = E.saiExpo(prog(t, p0.ini + 0.2, 0.5)), sai = E.entraCubo(prog(t, pf.ini, 0.3));
      const vao = 12, lw = (W - M * 2 - vao * (N - 1)) / N, y = H * 0.142 - sai * 260;
      T.cenas.filter((c) => c.tipo === 'ponto').forEach((c, n) => {
        const x = M + n * (lw + vao);
        g.fillStyle = u.mistura(T.fundo, tinta, 0.2); g.fillRect(x, y, lw * entra, 10);
        g.fillStyle = T.cor; g.fillRect(x, y, lw * clamp((t - c.ini) / (c.fim - c.ini)) * entra, 10);
      });
    }
  },
});
