// CAF — "Prazer, eu sou o CAF!" · 86 s · 1080×1920
// Todo quadro é função pura do tempo: window.seek(t) pinta o quadro t. Sem transições CSS, timers ou estado
// entre quadros. Ruído só com semente (mulberry32). Tempos vêm de src/timeline.js (os mesmos do score.mjs).
(() => {
'use strict';
const W = 1080, H = 1920;
const TL = window.TL, DES = window.DES;
// Controles do Estúdio (estudio.json → window.CONTROLES). Sem controle, vale o padrão.
const CTRL = window.CONTROLES || {};
const cv_ = (k, d) => (CTRL[k] === undefined || CTRL[k] === null || CTRL[k] === '' ? d : CTRL[k]);
const cn_ = (k, d) => (Number.isFinite(+CTRL[k]) && CTRL[k] !== '' && CTRL[k] !== null ? +CTRL[k] : d);
const cb_ = (k, d) => (typeof CTRL[k] === 'boolean' ? CTRL[k] : d);
const P = {
  preto: cv_('corPreto', '#161616'), verde: cv_('corVerde', '#3DAE49'), vermelho: cv_('corVermelho', '#E8252B'),
  amarelo: cv_('corAmarelo', '#FFE11A'), creme: cv_('corCreme', '#FFF8EC'), branco: '#FFFFFF',
};
const TX = {
  cracha: cv_('textoCracha', 'OLÁ, EU SOU O'),
  linha1: cv_('nome1', 'CENTRO DE'), linha2: cv_('nome2', 'APOIO À'), linha3: cv_('nome3', 'FAMÍLIA'),
  bairro: cv_('textoBairro', 'Bairro São Francisco de Assis'), cidade: cv_('textoCidade', 'MANHUAÇU · MG'),
  anoInicio: cn_('anoInicio', 2009), anoAtual: cn_('anoAtual', 2026),
  atividades: String(cv_('atividades', 'MINHAS CRIANÇAS|E ADOLESCENTES, APRENDERAM, JOGARAM, CRIARAM|AS REGRAS, ARTESANATO, YOGA, MÚSICA, JIU-JITSU, DIVERSÃO')).split(',').map((s) => s.trim()),
  refeicoes: String(cv_('refeicoes', 'CAFÉ DA MANHÃ, ALMOÇO, CAFÉ DA TARDE, JANTAR')).split(',').map((s) => s.trim()),
  parceiros: cv_('textoParceiros', 'PARCEIROS INCRÍVEIS'),
  servicos: String(cv_('servicos', 'DENTISTA, PEDIATRA, PSICÓLOGO, FAMÍLIAS')).split(',').map((s) => s.trim()),
  nomes: String(cv_('agradecidos', 'CRIANÇAS, FAMÍLIAS, EQUIPE, PARCEIROS, DOADORES')).split(',').map((s) => s.trim()),
  carimbo: cv_('textoCarimbo', 'SONHO|REALIZADO'),
  lema: cv_('lema', 'Acolher,|cuidar,|fortalecer vínculos|e construir oportunidades!'),
  nomeCompleto: cv_('nomeCompleto', 'Centro de Apoio à Família'),
  insta: cv_('instagram', '@caf.manhuacu'), site: cv_('site', 'caf-manhuacu.org.br'),
  anoNovo: cn_('anoNovo', 2027),
};
const LEGENDAS = cb_('legendas', true);
const BEATS = window.BEATS || { offset: 0, period: 0.5 };
const PER = BEATS.period;
const TAU = Math.PI * 2;

// deixas: tempo por id (o Estúdio pode mover as do final: t_logo, t_lema, t_insta)
const CUE = {};
TL.cues.forEach(([t, id]) => (CUE[id] = cn_(`t_${id}`, t)));
const Q = (id) => CUE[id];

const cv = document.getElementById('c');
cv.width = W; cv.height = H;
const c = cv.getContext('2d', { alpha: false });

// ---------- matemática ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, u) => a + (b - a) * u;
const ramp = (t, a, b) => clamp((t - a) / (b - a));
const E = {
  outExpo: (u) => (u >= 1 ? 1 : 1 - Math.pow(2, -10 * u)),
  inExpo: (u) => (u <= 0 ? 0 : Math.pow(2, 10 * u - 10)),
  outCubic: (u) => 1 - Math.pow(1 - u, 3),
  inCubic: (u) => u * u * u,
  inOutCubic: (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2),
  outBack: (u, s = 1.9) => 1 + (s + 1) * Math.pow(u - 1, 3) + s * Math.pow(u - 1, 2),
  inOutSine: (u) => -(Math.cos(Math.PI * u) - 1) / 2,
};
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = (n) => mulberry32(Math.imul(n | 0, 2654435761) >>> 0)();
const beatIdx = (t) => Math.floor((t - BEATS.offset) / PER);
const beatFrac = (t) => ((t - BEATS.offset) / PER) - beatIdx(t);
// pulso que decai a cada batida (0..1)
const pulse = (t, k = 6) => Math.exp(-beatFrac(t) * k);
// entrada com overshoot (0 antes, ~1 depois)
const pop = (t, t0, d = 0.32, s = 2.2) => { const u = ramp(t, t0, t0 + d); return u <= 0 ? 0 : E.outBack(u, s); };
// pancada: escala grande → 1
const slamS = (t, t0, d = 0.26, from = 1.45) => lerp(from, 1, E.outBack(ramp(t, t0, t0 + d), 1.4));
// saída para cima (deslocamento em px)
const sai = (t, t0, d = 0.3, dist = -2000) => dist * E.inExpo(ramp(t, t0, t0 + d));
const entra = (t, t0, d = 0.4, dist = 1400) => dist * (1 - E.outExpo(ramp(t, t0, t0 + d)));

// ---------- texto ----------
const DF = (px, w = 800) => `${w} ${px}px Baloo`;
const UF = (px, w = 800) => `${w} ${px}px Nunito`;
function txt(s, x, y, px, col, { align = 'center', font = DF, ls = 0, stroke = null, sw = 0, base = 'alphabetic' } = {}) {
  c.font = font(px); c.textAlign = align; c.textBaseline = base; c.letterSpacing = `${ls}px`;
  if (stroke) { c.lineWidth = sw; c.lineJoin = 'round'; c.strokeStyle = stroke; c.strokeText(s, x, y); }
  c.fillStyle = col; c.fillText(s, x, y);
  c.letterSpacing = '0px';
}
function largura(s, px, font = DF, ls = 0) { c.font = font(px); c.letterSpacing = `${ls}px`; const w = c.measureText(s).width; c.letterSpacing = '0px'; return w; }
const caber = (s, maxW, px, font = DF, ls = 0) => Math.min(px, (px * maxW) / largura(s, px, font, ls));
// texto com sombra chapada deslocada (estilo adesivo)
function txtSombra(s, x, y, px, col, sombra, off = 10, o = {}) { txt(s, x + off, y + off, px, sombra, o); txt(s, x, y, px, col, o); }
function rr(x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function bg(col) { c.fillStyle = col; c.fillRect(0, 0, W, H); }
function sombra(on, blur = 40, dy = 18, a = 0.26) { if (on) { c.shadowColor = `rgba(0,0,0,${a})`; c.shadowBlur = blur; c.shadowOffsetY = dy; c.shadowOffsetX = 0; } else { c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetY = 0; } }
// etiqueta (pílula) com texto; devolve a largura
function pilula(s, x, y, px, fundo, tinta, { rot = 0, s: sc = 1, padX = 0.55, padY = 0.32, font = DF } = {}) {
  if (sc <= 0) return;
  const w = largura(s, px, font) + px * padX * 2, h = px * (1 + padY * 2);
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(sc, sc);
  sombra(true, 18, 8, 0.22); rr(-w / 2, -h / 2, w, h, h / 2); c.fillStyle = fundo; c.fill(); sombra(false);
  txt(s, 0, px * 0.36, px, tinta, { font });
  c.restore();
  return w;
}

// ---------- fotos ----------
const FOTOS = {
  grupo: ['01_grupo', { x: 0, y: 0, w: 712, h: 532 }], equipe: ['02_equipe_arraia', { x: 0, y: 0, w: 556, h: 700 }],
  jogo: ['03_meninas_jogo', { x: 0, y: 0, w: 712, h: 718 }], sala: ['04_sala_aula', { x: 0, y: 0, w: 706, h: 378 }],
  regras: ['05_regras', { x: 0, y: 0, w: 708, h: 712 }], doacao: ['06_doacao', { x: 0, y: 0, w: 710, h: 590 }],
  artesanato: ['07_artesanato', { x: 24, y: 24, w: 566, h: 274 }], idosos: ['08_idosos', { x: 0, y: 0, w: 700, h: 613 }],
  roda: ['09_roda', { x: 0, y: 12, w: 708, h: 505 }], pascoa: ['10_pascoa', { x: 26, y: 0, w: 495, h: 657 }],
  criancas: ['11_dia_criancas', { x: 0, y: 262, w: 745, h: 418 }], parque: ['12_parque', { x: 0, y: 0, w: 671, h: 446 }],
  bloquinho: ['13_bloquinho', { x: 22, y: 0, w: 688, h: 656 }], yoga: ['14_yoga', { x: 0, y: 96, w: 407, h: 306 }],
  brincando: ['15_brincando', { x: 0, y: 0, w: 446, h: 508 }],
  musica: ['17_musica', { x: 0, y: 0, w: 422, h: 256 }], yogaCriancas: ['18_yoga_criancas', { x: 38, y: 590, w: 662, h: 570 }],
  mandalas: ['19_mandalas', { x: 0, y: 0, w: 828, h: 1006 }], jiujitsu: ['20_jiujitsu', { x: 8, y: 0, w: 454, h: 328 }],
};
const IMG = {};
const asp = (k) => FOTOS[k][1].w / FOTOS[k][1].h;
// tamanho do cartão para caber em maxW×maxH mantendo a proporção do recorte
function tam(k, maxW, maxH) { const a = asp(k); return a > maxW / maxH ? [maxW, maxW / a] : [maxH * a, maxH]; }
// cartão de foto (moldura branca, sombra), com zoom lento interno
function cartao(k, cx, cy, maxW, maxH, { rot = 0, s = 1, zoom = 1.04, fx = 0.5, fy = 0.5, borda = 16 } = {}) {
  if (s <= 0) return;
  const im = IMG[k], cr = FOTOS[k][1];
  const [w, h] = tam(k, maxW, maxH);
  c.save(); c.translate(cx, cy); c.rotate(rot); c.scale(s, s);
  sombra(true); rr(-w / 2 - borda, -h / 2 - borda, w + 2 * borda, h + 2 * borda, 20); c.fillStyle = '#fff'; c.fill(); sombra(false);
  c.save(); rr(-w / 2, -h / 2, w, h, 8); c.clip();
  const sc = Math.max(w / cr.w, h / cr.h) * zoom, dw = cr.w * sc, dh = cr.h * sc;
  c.drawImage(im, cr.x, cr.y, cr.w, cr.h, -w / 2 - (dw - w) * fx, -h / 2 - (dh - h) * fy, dw, dh);
  c.restore(); c.restore();
}
// cartão ilustrado: fundo de cor + desenho
function cartaoDes(fn, cx, cy, w, h, fundo, { rot = 0, s = 1, escala = 1, borda = 16 } = {}) {
  if (s <= 0) return;
  c.save(); c.translate(cx, cy); c.rotate(rot); c.scale(s, s);
  sombra(true); rr(-w / 2 - borda, -h / 2 - borda, w + 2 * borda, h + 2 * borda, 20); c.fillStyle = '#fff'; c.fill(); sombra(false);
  rr(-w / 2, -h / 2, w, h, 8); c.fillStyle = fundo; c.fill();
  c.save(); rr(-w / 2, -h / 2, w, h, 8); c.clip(); c.scale(escala, escala); fn(); c.restore();
  c.restore();
}

// ---------- transições ----------
// quatro faixas inclinadas nas cores do anel do logo cruzam a tela; a cena troca quando cobrem tudo (t0)
function faixas(t, t0, dir = 1) {
  const u = ramp(t, t0 - 0.3, t0 + 0.3);
  if (u <= 0 || u >= 1) return;
  const Lx = lerp(-2450, 1480, E.inOutCubic(u));
  const cores = [P.preto, P.verde, P.amarelo, P.vermelho];
  c.save();
  if (dir < 0) { c.translate(W, 0); c.scale(-1, 1); }
  const sl = H * Math.tan(0.36) / 2;
  for (let i = 0; i < 4; i++) {
    const x0 = Lx + i * 500, x1 = x0 + 506;
    c.beginPath(); c.moveTo(x0 + sl, 0); c.lineTo(x1 + sl, 0); c.lineTo(x1 - sl, H); c.lineTo(x0 - sl, H); c.closePath();
    c.fillStyle = cores[i]; c.fill();
  }
  c.restore();
}
// íris redonda em creme (para a gratidão, mais suave)
function iris(t, t0, cor) {
  const u = ramp(t, t0 - 0.35, t0);
  if (u <= 0 || t >= t0 + 0.02) return;
  c.beginPath(); c.arc(W / 2, H / 2, 1150 * E.inCubic(u), 0, TAU); c.fillStyle = cor; c.fill();
}

// ---------- legendas ----------
let LEG = null;
function legendas() {
  if (LEG) return LEG;
  LEG = [];
  const F = window.FALAS || {}, V = TL.velVoz || 1;
  for (const [id, t0] of Object.entries(TL.voz)) {
    if ((TL.semLegenda || []).includes(id)) continue;
    for (const f of F[id]?.frases || []) {
      const ws = f.texto.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w));
      if (!ws.length) continue;
      const tot = ws.reduce((a, w) => a + w.length + 1, 0);
      let tt = t0 + f.a / V; const pal = [];
      for (const w of ws) { const d = ((f.z - f.a) / V * (w.length + 1)) / tot; pal.push({ w, a: tt, z: tt + d }); tt += d; }
      // blocos de até ~20 letras
      let blk = [];
      const flush = () => { if (blk.length) LEG.push({ a: blk[0].a, z: blk[blk.length - 1].z, pal: blk }); blk = []; };
      for (const p of pal) { const len = blk.reduce((a, q) => a + q.w.length + 1, 0); if (blk.length && len + p.w.length > 20) flush(); blk.push(p); }
      flush();
    }
  }
  LEG.forEach((b, i) => { const nx = LEG[i + 1]; b.fim = nx && nx.a - b.z < 0.6 ? nx.a : b.z + 0.35; });
  return LEG;
}
function desenhaLegenda(t) {
  if (!LEGENDAS) return;
  const b = legendas().find((q) => t >= q.a - 0.06 && t < q.fim);
  if (!b) return;
  const px = 60, y = 1462;
  const ws = b.pal.map((p) => p.w.toUpperCase());
  const esp = largura(' ', px);
  const larg = ws.map((w) => largura(w, px));
  const tot = larg.reduce((a, v) => a + v, 0) + esp * (ws.length - 1);
  const sc = 0.86 + 0.14 * E.outBack(ramp(t, b.a - 0.06, b.a + 0.1));
  c.save(); c.translate(W / 2, y); c.scale(sc, sc);
  const bw = tot + 56, bh = px * 1.45;
  rr(-bw / 2, -bh / 2, bw, bh, 22); c.fillStyle = P.preto; c.fill();
  let x = -tot / 2;
  b.pal.forEach((p, i) => {
    const ativo = t >= p.a - 0.03;
    const pu = 1 + 0.16 * Math.exp(-Math.max(0, t - p.a) * 14) * (ativo ? 1 : 0);
    c.save(); c.translate(x + larg[i] / 2, 0); c.scale(pu, pu);
    txt(ws[i], 0, px * 0.36, px, ativo ? P.amarelo : '#ffffff');
    c.restore();
    x += larg[i] + esp;
  });
  c.restore();
}

// ---------- cenas ----------
// 1 · "Oi! Prazer, eu sou o CAF!" (0–3,75 s)
function cenaOi(t) {
  bg(P.verde);
  aneis(t, P.amarelo, 0.22);
  const s = slamS(t, Q('card_grupo'), 0.34, 1.5);
  const rot = lerp(-0.16, -0.04, E.outBack(ramp(t, 0, 0.34)));
  cartao('grupo', 540, 760 - 8 * pulse(t), 960, 720, { rot, s, zoom: 1.02 + 0.03 * t });
  // balão "OI!"
  const sb = pop(t, Q('oi'), 0.3, 2.6);
  if (sb > 0) {
    c.save(); c.translate(820, 380); c.rotate(0.12 + Math.sin(t * 6) * 0.03); c.scale(sb, sb);
    sombra(true, 20, 10); c.beginPath(); c.arc(0, 0, 130, 0, TAU); c.moveTo(-70, 90); c.lineTo(-130, 170); c.lineTo(-10, 120); c.fillStyle = P.amarelo; c.fill(); sombra(false);
    txt('OI!', 0, 50, 140, P.preto);
    c.restore();
  }
  // crachá
  const t0 = Q('cracha');
  if (t >= t0) {
    const u = ramp(t, t0, t0 + 0.2);
    const sc = lerp(1.6, 1, E.outCubic(u)) + 0.04 * Math.sin(ramp(t, t0 + 0.2, t0 + 0.5) * Math.PI);
    c.save(); c.translate(540, 1200); c.rotate(0.05 - 0.1 * (1 - E.outCubic(u))); c.scale(sc, sc);
    sombra(true, 30, 14); rr(-400, -190, 800, 380, 34); c.fillStyle = '#fff'; c.fill(); sombra(false);
    c.save(); rr(-400, -190, 800, 380, 34); c.clip(); c.fillStyle = P.vermelho; c.fillRect(-400, -190, 800, 128); c.restore();
    txt(TX.cracha, 0, -104, caber(TX.cracha, 700, 70), '#fff', { ls: 2 });
    // "CAF" escrito à mão (revelação da esquerda para a direita)
    const w0 = Q('caf_escreve'), wu = E.inOutSine(ramp(t, w0, w0 + 0.5));
    if (wu > 0) {
      c.save(); c.beginPath(); c.rect(-330, -60, 660 * wu, 240); c.clip();
      c.translate(0, 120); c.rotate(-0.04);
      txt('CAF', 0, 0, 220, P.preto, { ls: 8 });
      c.restore();
      // sublinhado de marcador
      const su = ramp(t, w0 + 0.45, w0 + 0.7);
      if (su > 0) { c.lineWidth = 14; c.lineCap = 'round'; c.strokeStyle = P.amarelo; c.beginPath(); c.moveTo(-190, 150); c.quadraticCurveTo(0, 162, lerp(-190, 200, su), 140); c.stroke(); }
    }
    c.restore();
  }
}
// anéis decorativos (quadrantes do logo) girando devagar no fundo
function aneis(t, cor, a = 0.18) {
  c.save(); c.globalAlpha = a; c.lineWidth = 70; c.strokeStyle = cor;
  c.beginPath(); c.arc(1040, 260, 300, t * 0.7, t * 0.7 + Math.PI * 0.75); c.stroke();
  c.beginPath(); c.arc(40, 1720, 360, -t * 0.55, -t * 0.55 + Math.PI * 0.6); c.stroke();
  c.restore();
}

// 2 · quem sou (3,75–15 s)
function cenaQuem(t) {
  bg(P.creme);
  aneis(t, P.verde, 0.12);
  const mp = Q('mapa'), so = Q('sonho');
  // a) nome por extenso
  if (t < mp + 0.25) {
    const dy = sai(t, mp - 0.15, 0.35);
    c.save(); c.translate(0, dy);
    const sCaf = pop(t, Q('w_quem'), 0.3);
    c.save(); c.translate(540, 520); c.scale(sCaf, sCaf); c.rotate(-0.04);
    txtSombra('CAF', 0, 0, 230, P.preto, P.amarelo, 12, { ls: 10 });
    c.restore();
    const linhas = [[TX.linha1, P.verde, '#fff', 'l_centro', -1], [TX.linha2, P.vermelho, '#fff', 'l_apoio', 1], [TX.linha3, P.amarelo, P.preto, 'l_familia', -1]];
    linhas.forEach(([s, fundo, tinta, id, dir], i) => {
      const t0 = Q(id); if (t < t0) return;
      const x = 540 + dir * entra(t, t0, 0.32, 1300);
      const y = 780 + i * 235 - 10 * pulse(t) * (i === 2 ? 1 : 0);
      c.save(); c.translate(x, y); c.rotate(dir * 0.025);
      sombra(true, 20, 10); rr(-470, -95, 940, 190, 26); c.fillStyle = fundo; c.fill(); sombra(false);
      txt(s, 0, 52, caber(s, 860, 150), tinta);
      c.restore();
    });
    c.restore();
  }
  // b) mapa com o pino
  if (t >= mp - 0.2 && t < so - 0.1) {
    const dy = entra(t, mp - 0.2, 0.45, 1700) + sai(t, so - 0.5, 0.35) + 50;
    c.save(); c.translate(0, dy);
    // painel do mapa
    sombra(true); rr(90, 420, 900, 780, 40); c.fillStyle = '#DDEFD9'; c.fill(); sombra(false);
    c.save(); rr(90, 420, 900, 780, 40); c.clip();
    const ru = E.outCubic(ramp(t, mp, mp + 0.7));
    const ruas = [[[90, 560], [990, 700]], [[90, 900], [990, 820]], [[300, 420], [380, 1200]], [[720, 420], [640, 1200]], [[90, 1100], [990, 1180]], [[480, 420], [990, 560]]];
    ruas.forEach(([a, b], i) => {
      const q = clamp(ru * 1.6 - i * 0.12);
      if (q <= 0) return;
      c.lineCap = 'round';
      c.lineWidth = 46; c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(lerp(a[0], b[0], q), lerp(a[1], b[1], q)); c.stroke();
    });
    // quarteirões com as cores da marca, bem claros
    [[420, 600, P.amarelo], [770, 640, P.verde], [180, 760, P.vermelho], [820, 1000, P.amarelo]].forEach(([x, y, col], i) => {
      const q = pop(t, mp + 0.2 + i * 0.08, 0.3);
      c.save(); c.translate(x, y); c.scale(q, q); c.globalAlpha = 0.45; rr(-60, -45, 120, 90, 16); c.fillStyle = col; c.fill(); c.restore();
    });
    c.restore();
    // pino cai e quica
    const p0 = Q('pino');
    if (t >= p0 - 0.3) {
      const u = ramp(t, p0 - 0.3, p0);
      const yq = t < p0 ? lerp(-900, 0, E.inCubic(u)) : -60 * Math.abs(Math.sin(ramp(t, p0, p0 + 0.5) * Math.PI)) * Math.exp(-ramp(t, p0, p0 + 0.5) * 3);
      const sq = t >= p0 ? 1 - 0.18 * Math.exp(-(t - p0) * 14) : 1;
      c.save(); c.translate(540, 820 + yq); c.scale(1 / sq, sq); c.translate(0, -90); DES.pino(c, P); c.restore();
      // anel de onda no chão
      const ou = ramp(t, p0, p0 + 0.6);
      if (ou > 0 && ou < 1) { c.lineWidth = 8 * (1 - ou); c.strokeStyle = P.vermelho; c.beginPath(); c.ellipse(540, 822, 40 + 160 * ou, 14 + 50 * ou, 0, 0, TAU); c.stroke(); }
    }
    pilula(TX.bairro, 540, 1010, caber(TX.bairro, 860, 58), P.preto, '#fff', { s: pop(t, p0 + 0.25, 0.3) });
    const sc = pop(t, Q('cidade'), 0.3);
    if (sc > 0) { c.save(); c.translate(540, 1300); c.scale(sc, sc); txtSombra(TX.cidade, 0, 0, caber(TX.cidade, 900, 120), P.verde, P.preto, 8); c.restore(); }
    c.restore();
  }
  // c) "comecei como um sonho" → contador 2009 → 2026 → colagem
  if (t >= so - 0.2) {
    const dy = entra(t, so - 0.2, 0.4, 1700) + 40;
    c.save(); c.translate(0, dy);
    txt('COMECEI COMO', 540, 470, 64, P.preto, { font: UF, ls: 6 });
    const ss = pop(t, Q('sonho'), 0.35);
    if (ss > 0) {
      c.save(); c.translate(540, 650); c.scale(ss, ss); c.rotate(-0.03);
      txtSombra('UM SONHO', 0, 0, 175, P.vermelho, P.amarelo, 10);
      c.restore();
      // estrelinhas em volta
      [[-400, -150, 46], [410, -170, 36], [-330, 40, 28], [380, 30, 40]].forEach(([x, y, r], i) => {
        const q = pop(t, Q('sonho') + 0.1 + i * 0.07, 0.3);
        c.save(); c.translate(540 + x, 650 + y); c.rotate(t * 1.5 + i); c.scale(q * (0.85 + 0.15 * pulse(t)), q * (0.85 + 0.15 * pulse(t)));
        DES.estrela4(c, r); c.fillStyle = i % 2 ? P.verde : P.amarelo; c.fill(); c.lineWidth = 7; c.strokeStyle = P.preto; c.stroke(); c.restore();
      });
    }
    // contador
    const a0 = Q('ano2009');
    if (t >= a0) {
      const r0 = Q('roll'), r1 = r0 + 0.9;
      const v = TX.anoInicio + (TX.anoAtual - TX.anoInicio) * E.inOutCubic(ramp(t, r0, r1));
      const bate = Math.max(slamS(t, a0, 0.25, 1.35), slamS(t, Q('ano2026'), 0.25, 1.18));
      const cor = t >= Q('ano2026') ? P.verde : P.amarelo;
      odometro(v, 540, 1060, 250, cor, t >= Q('ano2026') ? '#fff' : P.preto, bate);
    }
    // colagem: "olha só até onde a gente chegou"
    const cg = Q('colagem');
    const thumbs = [['pascoa', 190, 1320, -0.14], ['equipe', 890, 1330, 0.12], ['bloquinho', 150, 870, 0.1], ['criancas', 930, 860, -0.1], ['regras', 540, 1380, 0.03]];
    thumbs.forEach(([k, x, y, r], i) => {
      const t0 = cg + i * 0.1; if (t < t0) return;
      cartao(k, x, y + 6 * Math.sin(t * 2 + i), 330, 300, { rot: r, s: slamS(t, t0, 0.25, 1.6), borda: 10 });
    });
    if (t >= cg) {
      // o contador fica por cima das miniaturas
      const v = TX.anoAtual;
      odometro(v, 540, 1060, 250, P.verde, '#fff', slamS(t, Q('ano2026'), 0.25, 1.18) * (1 + 0.04 * pulse(t)));
    }
    const su = pop(t, Q('uai'), 0.3, 3);
    if (su > 0) {
      c.save(); c.translate(860, 330); c.rotate(0.18 + Math.sin(t * 9) * 0.05); c.scale(su, su);
      sombra(true, 16, 8); c.beginPath(); c.arc(0, 0, 120, 0, TAU); c.fillStyle = P.vermelho; c.fill(); sombra(false);
      txt('UAI!', 0, 42, 110, '#fff');
      c.restore();
    }
    c.restore();
  }
}
// contador de rolagem (dígitos giram como num odômetro)
// posições contínuas dos dígitos de v, com o carry suave de um odômetro
function digitosDe(v, digitos = 4) {
  const out = [];
  for (let d = 0; d < digitos; d++) {
    const pot = Math.pow(10, digitos - 1 - d);
    const baixo = v % pot, frac = pot === 1 ? v % 1 : clamp((baixo - (pot - 1)) / 1);
    out.push((Math.floor(v / pot) % 10) + frac);
  }
  return out;
}
function odometro(v, cx, cy, px, fundo, tinta, s = 1, digitos = 4) {
  const pos_ = Array.isArray(v) ? v : digitosDe(v, digitos);
  digitos = pos_.length;
  const dw = px * 0.62, w = dw * digitos + px * 0.5, h = px * 1.25;
  c.save(); c.translate(cx, cy); c.scale(s, s);
  sombra(true, 24, 12); rr(-w / 2, -h / 2, w, h, 36); c.fillStyle = fundo; c.fill(); sombra(false);
  c.save(); rr(-w / 2, -h / 2, w, h, 36); c.clip();
  for (let d = 0; d < digitos; d++) {
    const pos = pos_[d];
    const x = -w / 2 + px * 0.25 + dw * (d + 0.5);
    for (let k = -1; k <= 1; k++) {
      const n = ((Math.floor(pos) + k) % 10 + 10) % 10, off = (k - (pos - Math.floor(pos))) * h;
      txt(String(n), x, off + px * 0.36, px, tinta);
    }
  }
  c.restore(); c.restore();
}

// 3 · crianças e adolescentes (15–26,25 s)
const ITENS_C = [
  { id: 'c_brincando', foto: 'brincando', W: 620, H: 720, rot: -0.06, dir: -1 },
  { id: 'c_sala', foto: 'sala', W: 960, H: 560, rot: 0.04, dir: 1 },
  { id: 'c_jogo', foto: 'jogo', W: 760, H: 740, rot: -0.05, dir: -1 },
  { id: 'c_regras', foto: 'regras', W: 760, H: 740, rot: 0.06, dir: 1 },
  { id: 'c_mandala', foto: 'mandalas', W: 680, H: 780, rot: -0.05, dir: -1 },
  { id: 'c_yoga', foto: 'yogaCriancas', W: 820, H: 740, rot: 0.04, dir: 1 },
  { id: 'c_musica', foto: 'musica', W: 960, H: 620, rot: -0.04, dir: -1 },
  { id: 'c_jiu', foto: 'jiujitsu', W: 940, H: 700, rot: 0.05, dir: 1 },
  { id: 'c_parque', foto: 'parque', W: 960, H: 680, rot: -0.03, dir: -1 },
];
function cenaCriancas(t) {
  bg(P.amarelo);
  aneis(t, P.vermelho, 0.16);
  // "ESSE ANO"
  const e0 = Q('esseano');
  const se = pop(t, e0, 0.3);
  // palavra da atividade atual
  let atual = -1;
  ITENS_C.forEach((it, i) => { if (t >= Q(it.id)) atual = i; });
  if (atual < 0) {
    if (se > 0) { c.save(); c.translate(540, 900); c.scale(se, se); c.rotate(-0.04); txtSombra('ESSE ANO', 0, 0, 220, P.preto, '#fff', 12); c.restore(); }
    pilula(String(TX.anoAtual), 540, 1080, 90, P.vermelho, '#fff', { s: pop(t, e0 + 0.25, 0.3), rot: 0.05 });
  } else {
    pilula('ESSE ANO', 540, 270, 52, P.preto, P.amarelo, { s: 1, rot: -0.03 });
  }
  // pilha de cartões: os 2 anteriores ficam por baixo
  for (let i = Math.max(0, atual - 2); i <= atual; i++) {
    const it = ITENS_C[i], t0 = Q(it.id);
    const prof = atual - i;
    const x = 540 + it.dir * entra(t, t0, 0.32, 1200) + prof * it.dir * 40;
    const y = 950 + prof * 26 + Math.sin(t * 1.6 + i) * 6;
    const s = (t - t0 < 0.32 ? lerp(1.12, 1, E.outCubic(ramp(t, t0, t0 + 0.32))) : 1) * (1 - prof * 0.06);
    const rot = it.rot + prof * it.dir * 0.05;
    if (it.foto) cartao(it.foto, x, y, it.W, it.H, { rot, s, zoom: 1.03 + 0.04 * ramp(t, t0, t0 + 3) });
    else cartaoDes(() => DES[it.des](c, P, t - t0), x, y, it.W, it.H, it.fundo, { rot, s, escala: 1.25 });
  }
  if (atual >= 0) {
    const nome = TX.atividades[atual] || '';
    const t0 = Q(ITENS_C[atual].id);
    const linhas = nome.split('|');
    const sp = pop(t, t0, 0.28, 2.4);
    c.save(); c.translate(540, 420); c.scale(sp, sp); c.rotate(-0.025);
    linhas.forEach((l, j) => {
      const px = caber(l, 960, linhas.length > 1 ? 112 : 150);
      txtSombra(l, 0, (j - (linhas.length - 1) / 2) * px * 0.95 + px * 0.33, px, P.preto, '#fff', 8);
    });
    c.restore();
  }
  // "DEMAIS!"
  const sd = pop(t, Q('demais'), 0.3, 3);
  if (sd > 0) {
    c.save(); c.translate(780, 1300); c.rotate(-0.12 + Math.sin(t * 10) * 0.04); c.scale(sd, sd);
    pilula('DEMAIS!', 0, 0, 110, P.vermelho, '#fff');
    c.restore();
  }
}

// 4 · alimentação (26,25–35,6 s)
function cenaComida(t) {
  bg(P.vermelho);
  aneis(t, P.amarelo, 0.18);
  const d0 = Q('doacao');
  const sobe = sai(t, d0 - 0.1, 0.35, -1800);
  // título
  const b0 = Q('barriga'), a0 = Q('aquinao');
  if (t < a0 + 0.05) {
    const s = pop(t, b0, 0.3);
    c.save(); c.translate(540, 450); c.scale(s, s); c.rotate(-0.03);
    txtSombra('BARRIGA', 0, 0, 170, '#fff', P.preto, 10);
    txtSombra('VAZIA?', 0, 165, 170, '#fff', P.preto, 10);
    c.restore();
  } else {
    const s = slamS(t, a0, 0.25, 1.6);
    c.save(); c.translate(540, 470 + sobe); c.scale(s, s); c.rotate(-0.03);
    txtSombra('AQUI NÃO!', 0, 60, caber('AQUI NÃO!', 960, 200), P.amarelo, P.preto, 12);
    c.restore();
  }
  // arco do dia com sol/lua e o prato
  const refs = ['m_manha', 'm_almoco', 'm_tarde', 'm_jantar'];
  let k = -1; refs.forEach((id, i) => { if (t >= Q(id)) k = i; });
  c.save(); c.translate(0, sobe);
  const ps = pop(t, Q('w_comida') + 0.15, 0.35);
  if (ps > 0) {
    // arco
    if (k >= 0) {
      c.lineWidth = 8; c.setLineDash([4, 22]); c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,0.7)';
      c.beginPath(); c.arc(540, 1190, 440, Math.PI * 1.08, Math.PI * 1.92); c.stroke(); c.setLineDash([]);
      // posição do astro: anda até a refeição atual
      const alvo = [0.08, 0.36, 0.64, 0.92];
      let pos = alvo[0];
      refs.forEach((id, i) => { if (i > 0) pos = lerp(pos, alvo[i], E.inOutCubic(ramp(t, Q(id) - 0.15, Q(id) + 0.25))); });
      const ang = Math.PI * (1.08 + 0.84 * pos);
      c.save(); c.translate(540 + Math.cos(ang) * 440, 1190 + Math.sin(ang) * 440); c.scale(1.15, 1.15);
      DES.astro(c, P, k === 3 && t >= Q('m_jantar') + 0.1, t);
      c.restore();
      // rótulo da refeição
      const r0 = Q(refs[k]);
      pilula(TX.refeicoes[k] || '', 540, 770, caber(TX.refeicoes[k] || '', 760, 78), P.amarelo, P.preto, { s: pop(t, r0, 0.25, 2.6), rot: (k % 2 ? 0.03 : -0.03) });
    }
    c.save(); c.translate(540, 1150); c.scale(ps * 1.12, ps * 1.12);
    // prato troca de refeição com um giro rápido
    const r0 = k >= 0 ? Q(refs[k]) : 0;
    const gira = k >= 0 ? (1 - E.outBack(ramp(t, r0, r0 + 0.3), 1.6)) : 0;
    c.rotate(gira * 0.8); c.scale(1 - 0.15 * gira, 1 - 0.15 * gira);
    c.scale(0.95, 0.95);
    DES.prato(c, P, k, t);
    c.restore();
  }
  c.restore();
  // doação dos parceiros
  if (t >= d0) {
    const x = 540 + entra(t, d0, 0.35, 1300);
    cartao('doacao', x, 990, 900, 840, { rot: -0.035, s: 1, zoom: 1.03 + 0.02 * (t - d0) });
    pilula(TX.parceiros, 540, 430, caber(TX.parceiros, 900, 80), P.amarelo, P.preto, { s: pop(t, d0 + 0.2, 0.3), rot: 0.03 });
    const sh = pop(t, d0 + 0.45, 0.3, 3);
    if (sh > 0) { c.save(); c.translate(890, 1350); c.scale(sh * (1 + 0.08 * pulse(t)), sh * (1 + 0.08 * pulse(t))); DES.coracao(c, P.amarelo); c.restore(); }
  }
}

// 5 · mulheres e melhor idade (35,6–45 s)
function cenaMulheres(t) {
  bg(P.creme);
  aneis(t, P.vermelho, 0.1);
  const m0 = Q('melhoridade');
  // a) mulheres
  if (t < m0 + 0.35) {
    const dx = -1500 * E.inExpo(ramp(t, m0 - 0.1, m0 + 0.3));
    c.save(); c.translate(dx, 0);
    const s0 = pop(t, Q('c_artesanato'), 0.3);
    c.save(); c.translate(540, 330); c.scale(s0, s0); txtSombra('AS MULHERES', 0, 0, caber('AS MULHERES', 960, 140), P.preto, P.amarelo, 9); c.restore();
    if (t >= Q('c_artesanato')) cartao('artesanato', 540 + entra(t, Q('c_artesanato'), 0.35, 1300), 670, 960, 470, { rot: -0.03, zoom: 1.02 + 0.02 * (t - Q('w_mulheres')) });
    // pincelada amarela atrás de "PINTAM"
    const p0 = Q('w_pintam'), pu = E.outCubic(ramp(t, p0 - 0.05, p0 + 0.35));
    if (pu > 0) {
      c.save(); c.beginPath(); c.rect(0, 0, 160 + 820 * pu, H); c.clip();
      c.fillStyle = P.amarelo; c.beginPath(); c.moveTo(150, 1100); c.bezierCurveTo(400, 1060, 700, 1080, 960, 1070); c.lineTo(950, 1205); c.bezierCurveTo(700, 1215, 400, 1190, 140, 1215); c.closePath(); c.fill();
      // cerdas
      c.fillStyle = P.creme; for (let i = 0; i < 9; i++) { const y = 1110 + i * 11; c.fillRect(140 + 820 * pu - 30 - (i % 3) * 18, y, 40, 4); }
      c.restore();
    }
    const palavras = [['CRIAM', 'w_criam', P.verde, 1000], ['PINTAM', 'w_pintam', P.vermelho, 1150], ['E SE CUIDAM', 'w_cuidam', P.preto, 1310]];
    palavras.forEach(([s, id, col, y], i) => {
      const t0 = Q(id); if (t < t0) return;
      const x = 540 - entra(t, t0, 0.3, 1100);
      txt(s, x, y + 40, caber(s, 900, 140), col, { ls: 2 });
      void i;
    });
    c.restore();
  }
  // b) melhor idade
  if (t >= m0 - 0.1) {
    const dx = 1500 * (1 - E.outExpo(ramp(t, m0 - 0.1, m0 + 0.35)));
    c.save(); c.translate(dx, 0);
    const y0 = Q('c_yoga2');
    const titulo = t < Q('c_idosos') ? ['E A MELHOR', 'IDADE?'] : ['CONVERSA', 'BOA!'];
    const tt0 = t < Q('c_idosos') ? m0 : Q('c_idosos');
    const st = pop(t, tt0, 0.3);
    const subir = E.inOutCubic(ramp(t, y0 - 0.2, y0 + 0.2));
    const ty = lerp(820, 300, t < Q('c_idosos') ? subir : 1), tsz = lerp(1.45, 1, t < Q('c_idosos') ? subir : 1);
    c.save(); c.translate(540, ty); c.scale(st * tsz, st * tsz); c.rotate(-0.03);
    txt(titulo[0], 0, 0, 92, P.preto, { ls: 2 });
    txtSombra(titulo[1], 0, 150, caber(titulo[1], 640, 170), P.verde, P.preto, 9);
    c.restore();
    const i0 = Q('c_idosos');
    const yx = 440 - entra(t, y0, 0.32, 1200) - 1300 * E.inExpo(ramp(t, i0 - 0.05, i0 + 0.3));
    if (t >= y0) cartao('yoga', yx, 920, 760, 600, { rot: -0.05, zoom: 1.02 + 0.03 * (t - y0) });
    pilula('YOGA', yx - 190, 710, 80, P.vermelho, '#fff', { s: pop(t, y0 + 0.15, 0.3), rot: -0.1 });
    pilula('GINÁSTICA', yx + 260, 1200, 72, P.verde, '#fff', { s: pop(t, Q('w_ginastica'), 0.3), rot: 0.06 });
    if (t >= i0) cartao('idosos', 540 + entra(t, i0, 0.32, 1200), 960, 920, 760, { rot: 0.04, zoom: 1.02 + 0.03 * (t - i0) });
    const l0 = Q('lanchinho'), sl = pop(t, l0, 0.32, 2.6);
    if (sl > 0) {
      c.save(); c.translate(830, 1240); c.rotate(0.08); c.scale(sl * 0.82, sl * 0.82);
      sombra(true, 20, 10); c.beginPath(); c.arc(0, 0, 190, 0, TAU); c.fillStyle = P.amarelo; c.fill(); sombra(false);
      c.lineWidth = 10; c.strokeStyle = P.preto; c.stroke();
      c.save(); c.translate(10, -20); c.scale(0.68, 0.68); DES.bolo_cafe(c, P, t); c.restore();
      txt('LANCHINHO', 0, 130, 50, P.preto);
      c.restore();
    }
    c.restore();
  }
}

// 6 · saúde (45–52,5 s)
function cenaSaude(t) {
  bg(P.creme);
  aneis(t, P.verde, 0.12);
  const r0 = Q('c_roda');
  const st = pop(t, r0, 0.3);
  c.save(); c.translate(540, 300); c.scale(st, st); c.rotate(-0.02);
  txt('TAMBÉM CUIDO DA', 0, -40, 66, P.preto, { font: UF, ls: 4 });
  txtSombra('SAÚDE', 0, 120, 170, P.verde, P.preto, 9);
  c.restore();
  if (t >= r0) cartao('roda', 540, 760 + entra(t, r0, 0.4, 1400), 900, 520, { rot: 0.02, zoom: 1.04 + 0.03 * (t - r0) });
  const ic = [['i_dente', P.verde, '#fff', (s) => DES.dente(c, s)], ['i_pediatra', P.vermelho, '#fff', (s) => DES.bebe(c, s)],
    ['i_psico', P.amarelo, P.preto, (s) => DES.psico(c, s)], ['i_familia', P.preto, '#fff', (s) => DES.casa(c, s)]];
  ic.forEach(([id, fundo, tinta, fn], i) => {
    const t0 = Q(id), s = pop(t, t0, 0.3, 2.6);
    if (s <= 0) return;
    const x = 150 + i * 260, y = 1200;
    const bate = 1 + 0.06 * pulse(t) * (t > t0 + 0.4 ? 1 : 0);
    c.save(); c.translate(x, y); c.scale(s * bate, s * bate);
    sombra(true, 16, 8); c.beginPath(); c.arc(0, 0, 105, 0, TAU); c.fillStyle = fundo; c.fill(); sombra(false);
    fn(tinta);
    c.restore();
    const nome = TX.servicos[i] || '';
    txt(nome, x, y + 168, caber(nome, 250, 44), P.preto, { font: UF });
  });
}

// 7 · festas (52,5–63,75 s)
const PAGINAS = [['p_fev', 'FEV', 'BLOQUINHO', 'bloquinho', P.vermelho], ['p_abr', 'ABR', 'PÁSCOA', 'pascoa', P.verde], ['p_jun', 'JUN', 'ARRAIÁ', 'equipe', P.preto]];
const MONT = [['criancas', P.vermelho], ['grupo', P.amarelo], ['jiujitsu', P.verde], ['bloquinho', P.preto], ['musica', P.vermelho], ['pascoa', P.amarelo],
  ['yogaCriancas', P.verde], ['parque', P.preto], ['mandalas', P.vermelho], ['jogo', P.amarelo], ['idosos', P.verde], ['brincando', P.preto], ['sala', P.vermelho],
  ['artesanato', P.amarelo], ['regras', P.verde]];
function bandeirinhas(t, y0, t0, seed) {
  const n = 11, u = E.outCubic(ramp(t, t0, t0 + 0.5));
  if (u <= 0) return;
  const cores = [P.vermelho, P.amarelo, '#fff', P.verde];
  c.lineWidth = 5; c.strokeStyle = P.preto;
  const yc = (x) => y0 + 50 * Math.sin((x / W) * Math.PI) - (1 - u) * 300;
  c.beginPath(); for (let x = -20; x <= W + 20; x += 20) c.lineTo(x, yc(x)); c.stroke();
  for (let i = 0; i < n; i++) {
    const x = 40 + i * ((W - 80) / (n - 1)), y = yc(x);
    const bal = Math.sin(t * 4 + i * 0.9 + seed) * 0.12;
    c.save(); c.translate(x, y); c.rotate(bal);
    c.beginPath(); c.moveTo(-36, 0); c.lineTo(36, 0); c.lineTo(36, 80); c.lineTo(0, 56); c.lineTo(-36, 80); c.closePath();
    c.fillStyle = cores[(i + seed) % 4]; c.fill(); c.lineWidth = 4; c.stroke();
    c.restore();
  }
}
function cenaFesta(t) {
  const m0 = Q('mont0');
  if (t >= m0) { // montagem: um corte por batida
    const nM = Math.min(TL.nMont, MONT.length);
    let k = 0; for (let i = 0; i < nM; i++) if (t >= Q(`mont${i}`)) k = i;
    const [foto, cor] = MONT[k], t0 = Q(`mont${k}`);
    bg(cor);
    bandeirinhas(t, 170, 0, k);
    const r = (rnd(k + 9) - 0.5) * 0.14;
    cartao(foto, 540 + (k % 2 ? 1 : -1) * 30 * Math.exp(-(t - t0) * 10), 900, 960, 1000, { rot: r, s: slamS(t, t0, 0.18, 1.3), zoom: 1.05 + 0.06 * ramp(t, t0, t0 + 0.5) });
    if (k >= nM - 3) {
      const s = pop(t, t0, 0.25, 2.8);
      c.save(); c.translate(540, 1480); c.scale(s, s); c.rotate(-0.04); pilula('E MUITO MAIS!', 0, 0, 100, P.preto, P.amarelo); c.restore();
    }
    return;
  }
  bg(P.verde);
  aneis(t, P.amarelo, 0.15);
  bandeirinhas(t, 150, Q('w_festa'), 0);
  bandeirinhas(t, 300, Q('w_festa') + 0.15, 2);
  const f0 = Q('festa'), p0 = Q('p_fev');
  // "FESTA" + "EU ADORO!"
  const sobe = E.outExpo(ramp(t, p0 - 0.1, p0 + 0.3));
  const sf = slamS(t, f0, 0.25, 1.7);
  c.save(); c.translate(540, lerp(820, 480, sobe)); c.scale(sf * lerp(1, 0.55, sobe), sf * lerp(1, 0.55, sobe)); c.rotate(-0.04 + 0.02 * pulse(t));
  txtSombra('FESTA', 0, 0, 280, '#fff', P.preto, 14);
  c.restore();
  if (t < p0 + 0.3) {
    const sa = pop(t, f0 + 0.47, 0.3, 2.6);
    c.save(); c.translate(540, lerp(1010, 1600, sobe)); c.scale(sa, sa); c.rotate(0.04);
    pilula('EU ADORO!', 0, 0, 100, P.amarelo, P.preto);
    c.restore();
  }
  // calendário: páginas que viram
  if (t >= p0) {
    let k = 0; PAGINAS.forEach(([id], i) => { if (t >= Q(id)) k = i; });
    const cx = 540, cy = 1000, cw = 780, ch = 800;
    const ent = entra(t, p0, 0.35, 1400);
    c.save(); c.translate(cx, cy + ent); c.rotate(0.02);
    // páginas de baixo (próximas) e de cima (virando)
    const desenhaPagina = (i, sy) => {
      const [, mes, nome, foto, cor] = PAGINAS[i];
      c.save(); c.scale(1, sy);
      sombra(true, 30, 14); rr(-cw / 2, -ch / 2, cw, ch, 28); c.fillStyle = '#fff'; c.fill(); sombra(false);
      c.save(); rr(-cw / 2, -ch / 2, cw, ch, 28); c.clip(); c.fillStyle = cor; c.fillRect(-cw / 2, -ch / 2, cw, 170); c.restore();
      txt(mes, -cw / 2 + 40, -ch / 2 + 125, 110, '#fff', { align: 'left' });
      txt(nome, cw / 2 - 40, -ch / 2 + 112, caber(nome, 400, 76), cor === P.preto ? P.amarelo : '#fff', { align: 'right' });
      txt(String(TX.anoAtual), cw / 2 - 40, -ch / 2 + 152, 34, 'rgba(255,255,255,0.85)', { align: 'right', font: UF });
      c.restore();
      if (sy > 0.3) cartao(foto, 0, 85 * sy, cw - 70, ch - 230, { rot: 0, s: 1, borda: 0, zoom: 1.03 + 0.03 * (t - Q(PAGINAS[i][0])) });
    };
    // argolas
    desenhaPagina(k, 1);
    if (k < PAGINAS.length - 1) {
      // nada: a próxima entra pela virada
    }
    if (k > 0) { // a página anterior ainda virando para cima
      const t0 = Q(PAGINAS[k][0]), u = ramp(t, t0, t0 + 0.28);
      if (u < 1) { c.save(); c.translate(0, -ch / 2); c.scale(1, 1 - E.inCubic(u) * 2 > -1 ? 1 : 1); c.translate(0, ch / 2); c.save(); c.translate(0, -ch / 2); c.scale(1, Math.cos(u * Math.PI)); c.translate(0, ch / 2); if (Math.cos(u * Math.PI) > 0) desenhaPagina(k - 1, 1); c.restore(); c.restore(); }
    }
    c.fillStyle = P.preto; for (let i = 0; i < 6; i++) { rr(-cw / 2 + 90 + i * 120, -ch / 2 - 30, 22, 66, 11); c.fill(); }
    c.restore();
  }
}

// 8 · gratidão (63,75–71,25 s)
function cenaGratidao(t) {
  const g0 = Q('gratidao');
  bg(P.creme);
  const n0 = Q('n0');
  const mv = E.inOutCubic(ramp(t, n0 - 0.4, n0 + 0.1));
  const px = lerp(540, 300, mv), py = lerp(900, 880, mv), ps = lerp(1, 0.72, mv);
  const sIn = pop(t, Q('w_gratidao'), 0.4, 1.6);
  cartao('equipe', px, py + Math.sin(t * 1.3) * 6, 660, 880, { rot: lerp(0.02, -0.05, mv), s: sIn * ps, zoom: 1.02 + 0.015 * (t - Q('w_gratidao')) });
  // carimbo "SONHO REALIZADO"
  const c0 = Q('carimbo');
  if (t >= c0) {
    const s = lerp(2.2, 1, E.outCubic(ramp(t, c0, c0 + 0.16)));
    const [l1, l2] = TX.carimbo.split('|');
    c.save(); c.translate(px + 150 * ps, py + 300 * ps); c.rotate(-0.2); c.scale(s * ps * 1.1, s * ps * 1.1);
    c.lineWidth = 12; c.strokeStyle = P.vermelho; rr(-260, -120, 520, 240, 26); c.fillStyle = 'rgba(255,255,255,0.9)'; c.fill(); c.stroke();
    c.lineWidth = 4; rr(-240, -100, 480, 200, 18); c.stroke();
    txt(l1 || '', 0, -12, 92, P.vermelho, { ls: 6 }); txt(l2 || '', 0, 76, 66, P.vermelho, { ls: 4 });
    c.restore();
  }
  // nomes de quem fez o sonho acontecer
  const cores = [[P.verde, '#fff'], [P.vermelho, '#fff'], [P.amarelo, P.preto], [P.preto, '#fff'], [P.verde, '#fff']];
  TX.nomes.slice(0, 5).forEach((nome, i) => {
    const t0 = Q(`n${i}`); if (t < t0) return;
    const x = 790 + entra(t, t0, 0.3, 600), y = 520 + i * 150;
    pilula(nome, x, y, caber(nome, 380, 66), cores[i][0], cores[i][1], { rot: (i % 2 ? 0.04 : -0.04) });
  });
  if (t >= n0) txt('POR CAUSA DE VOCÊS', 540, 330, 60, P.preto, { font: UF, ls: 3 });
  // GRATIDÃO: círculo vermelho toma a tela
  const ru = E.outCubic(ramp(t, g0 - 0.05, g0 + 0.4));
  if (ru > 0) {
    c.beginPath(); c.arc(540, 960, 1200 * ru, 0, TAU); c.fillStyle = P.vermelho; c.fill();
    const s = slamS(t, g0 + 0.05, 0.3, 1.5);
    c.save(); c.translate(540, 760); c.scale(s, s); c.rotate(-0.03);
    txtSombra('GRATIDÃO', 0, 0, caber('GRATIDÃO', 960, 210), '#fff', P.preto, 12);
    c.restore();
    const hs = pop(t, g0 + 0.25, 0.35) * (1 + 0.12 * pulse(t, 8));
    c.save(); c.translate(540, 1050); c.scale(hs * 2, hs * 2); DES.coracao(c, P.amarelo); c.restore();
    const sd = pop(t, g0 + 1.0, 0.3);
    c.save(); c.translate(540, 1300); c.scale(sd, sd); txt('DE CORAÇÃO', 0, 0, 84, '#fff', { ls: 4 }); c.restore();
  }
}

// 9 · Feliz Natal (71,25–86,25 s)
function luzes(t, y0, t0, n, seed, chase0) {
  const u = E.outCubic(ramp(t, t0, t0 + 0.6));
  if (u <= 0) return;
  const xmax = lerp(-40, W + 40, u);
  const yc = (x) => y0 + 70 * Math.sin((x / W) * Math.PI);
  c.lineWidth = 6; c.strokeStyle = P.preto;
  c.beginPath(); for (let x = -40; x <= xmax; x += 16) c.lineTo(x, yc(x)); c.stroke();
  const cores = [P.vermelho, P.amarelo, '#fff', P.amarelo];
  const b = beatIdx(t);
  for (let i = 0; i < n; i++) {
    const x = 30 + i * ((W - 60) / (n - 1)); if (x > xmax) continue;
    const y = yc(x);
    const s = pop(t, t0 + (x / W) * 0.55, 0.25, 2.5);
    // pisca com semente por colcheia; no "chase" acende em onda
    let on = rnd(seed * 97 + i * 13 + Math.floor((t - BEATS.offset) / (PER / 2))) > 0.3 ? 1 : 0.45;
    if (t >= chase0) on = ((i + b) % 4 === 0) ? 1 : 0.4;
    const col = cores[(i + seed) % 4];
    c.save(); c.translate(x, y); c.rotate(Math.sin(t * 2 + i) * 0.1); c.scale(s * 1.5, s * 1.5);
    c.globalAlpha = 0.35 * on; c.beginPath(); c.arc(0, 40, 46, 0, TAU); c.fillStyle = col; c.fill(); c.globalAlpha = 1;
    c.fillStyle = P.preto; c.fillRect(-10, 0, 20, 18);
    c.beginPath(); c.ellipse(0, 40, 17, 25, 0, 0, TAU); c.fillStyle = col; c.globalAlpha = 0.5 + 0.5 * on; c.fill(); c.globalAlpha = 1;
    c.lineWidth = 4; c.strokeStyle = P.preto; c.stroke();
    c.restore();
  }
}
const fora_ = (t) => E.inExpo(ramp(t, Q('carinho') - 0.1, Q('carinho') + 0.3));
// quebra um texto longo em duas linhas no espaço mais perto do meio
function quebra(s, max) {
  if (s.length <= max || !s.includes(' ')) return [s];
  let k = -1;
  for (let i = 0; i < s.length; i++) if (s[i] === ' ' && (k < 0 || Math.abs(i - s.length / 2) < Math.abs(k - s.length / 2))) k = i;
  return [s.slice(0, k), s.slice(k + 1)];
}
function cenaNatal(t) {
  bg(P.verde);
  aneis(t, '#fff', 0.1);
  const L0 = Q('luzes'), chase = Q('chase');
  luzes(t, 130, L0, 10, 1, chase);
  const lg = Q('logo'), car = Q('carinho');
  // estrela de Natal ocupa a tela até o "Feliz", depois voa para o lado do NATAL
  const fz = Q('feliz');
  if (t < car) {
    const se = slamS(t, L0 + 0.1, 0.35, 0.2) * (t >= L0 + 0.1 ? 1 : 0);
    const mv = E.inOutCubic(ramp(t, fz - 0.15, fz + 0.35));
    const sx = lerp(540, 870, mv), sy = lerp(900, 545, mv), sr = lerp(260, 70, mv) * (1 + 0.06 * pulse(t));
    if (se > 0) {
      c.save(); c.translate(sx, sy - 1600 * fora_(t)); c.rotate(t * 0.6); c.scale(se, se);
      DES.estrela5(c, sr); c.fillStyle = P.amarelo; c.fill(); c.lineWidth = lerp(16, 8, mv); c.strokeStyle = P.preto; c.stroke();
      c.restore();
      // brilhos em volta da estrela grande
      if (mv < 1) [[-300, -250, 50], [310, -180, 40], [-280, 260, 36], [300, 280, 48]].forEach(([x, y, r], i) => {
        const q = pop(t, L0 + 0.35 + i * 0.12, 0.3) * (1 - mv);
        if (q <= 0) return;
        c.save(); c.translate(540 + x, 900 + y); c.rotate(-t + i); c.scale(q * (0.8 + 0.2 * pulse(t)), q * (0.8 + 0.2 * pulse(t)));
        DES.estrela4(c, r); c.fillStyle = '#fff'; c.fill(); c.restore();
      });
    }
  }
  const fora = fora_(t);
  // FELIZ NATAL + 2027
  if (t < car + 0.35) {
    c.save(); c.translate(0, -1600 * fora);
    const sf = pop(t, Q('feliz'), 0.3), sn = slamS(t, Q('natal'), 0.26, 1.6) * (t >= Q('natal') ? 1 : 0);
    if (sf > 0) { c.save(); c.translate(540, 560); c.scale(sf, sf); c.rotate(-0.04); txtSombra('FELIZ', 0, 0, 200, '#fff', P.preto, 10); c.restore(); }
    if (sn > 0) {
      c.save(); c.translate(540, 800); c.scale(sn, sn); c.rotate(0.02); txtSombra('NATAL', 0, 0, 270, P.amarelo, P.preto, 14); c.restore();
    }
    const r0 = Q('roll2'), a7 = Q('ano2027');
    if (t >= r0) {
      const de = String(TX.anoAtual).split('').map(Number), para = String(TX.anoNovo).split('').map(Number);
      // um passo só, com tranco, na batida do "sete"
      const u7 = E.outBack(ramp(t, a7 - 0.12, a7 + 0.25), 2.4);
      const vv = de.map((dg, i) => dg + (((para[i] - dg) % 10) + 10) % 10 * u7);
      const s = Math.max(pop(t, r0, 0.3), 0) * (t >= a7 ? slamS(t, a7, 0.25, 1.25) : 1);
      odometro(vv, 540, 1080, 220, t >= a7 ? P.amarelo : '#fff', P.preto, s);
    }
    const ss = pop(t, Q('sonhos'), 0.3);
    if (ss > 0) {
      c.save(); c.translate(540, 1290); c.scale(ss, ss);
      txt('CHEIO DE NOVOS', 0, -30, 76, '#fff', { ls: 3 });
      txtSombra('SONHOS!', 0, 70, 110, P.amarelo, P.preto, 7);
      c.restore();
    }
    c.restore();
  }
  // "Com carinho," → (narração: "CAF, Centro de Apoio à Família!") logo + nome + lema palavra por palavra + Instagram
  const ce = Q('centro'), le = Q('lema');
  if (t >= car && t < ce + 0.3) {
    const sc = pop(t, car, 0.3), sai_ = E.inCubic(ramp(t, ce - 0.1, ce + 0.2));
    c.save(); c.translate(540, 410 - 500 * sai_); c.scale(sc, sc); txt('Com carinho,', 0, 0, 84, '#fff', { font: UF }); c.restore();
  }
  if (t >= ce) {
    const sc = slamS(t, ce, 0.3, 1.5);
    c.save(); c.translate(540, 425); c.scale(sc, sc); c.rotate(-0.025);
    quebra(TX.nomeCompleto.toUpperCase(), 16).forEach((ln, j, a) => txtSombra(ln, 0, (j - (a.length - 1) / 2) * 104, caber(ln, 980, 104), P.amarelo, P.preto, 7));
    c.restore();
  }
  if (t >= lg - 0.05) {
    const p = ramp(t, lg - 0.05, lg + 1.0);
    const b = 1 + 0.03 * pulse(t) * (t > lg + 1 ? 1 : 0) + (t >= Q('final') ? 0.08 * Math.exp(-(t - Q('final')) * 5) : 0);
    const enc = E.inOutCubic(ramp(t, ce - 0.25, ce + 0.15)); // a logo encolhe para caber o nome e o lema
    c.save(); c.translate(540, lerp(900, 835, enc)); c.rotate(Math.sin(t * 0.9) * 0.02); c.scale(b * lerp(1, 0.8, enc), b * lerp(1, 0.8, enc));
    sombra(true, 40, 20, 0.3); c.beginPath(); c.arc(0, 0, 390 * clamp(p * 8), 0, TAU); c.fillStyle = '#fff'; c.fill(); sombra(false);
    DES.logo(c, P, 375, p);
    c.restore();
  }
  // cada pedaço do lema entra na palavra dita (deixas lema, lema1, lema2, lema3; t_lema arrasta todas juntas)
  const dL = le - TL.cues.find((q) => q[1] === 'lema')[0];
  let linha = 0;
  TX.lema.split('|').forEach((l, i) => {
    const ti = i ? (CUE['lema' + i] ?? le + i * 0.7) + dL : le;
    const ls = quebra(l.toUpperCase(), 20), y0 = 1222 + linha * 80;
    linha += ls.length;
    if (t < ti) return;
    const s = slamS(t, ti, 0.25, 1.45);
    ls.forEach((x, j) => {
      c.save(); c.translate(540, y0 + j * 80); c.scale(s, s); c.rotate(i % 2 ? 0.02 : -0.02);
      txtSombra(x, 0, 0, caber(x, 960, 76), i % 2 ? P.amarelo : '#fff', P.preto, 6); c.restore();
    });
  });
  const ig = Q('insta');
  if (t >= ig) {
    pilula(TX.insta, 540, 1640, 72, '#fff', P.preto, { s: pop(t, ig, 0.3, 2.4), rot: -0.02 });
    const s2 = pop(t, ig + 0.25, 0.3);
    c.save(); c.translate(540, 1745); c.scale(s2, s2); txt(TX.site, 0, 0, 46, P.amarelo, { font: UF }); c.restore();
  }
}

const CENAS = { oi: cenaOi, quem: cenaQuem, criancas: cenaCriancas, comida: cenaComida, mulheres: cenaMulheres, saude: cenaSaude, festa: cenaFesta, gratidao: cenaGratidao, natal: cenaNatal };
const WIPES = [['w_quem', 1], ['w_criancas', -1], ['w_comida', 1], ['w_mulheres', -1], ['w_saude', 1], ['w_festa', -1], ['w_natal', 1]];

function seek(t) {
  t = clamp(t, 0, TL.dur - 1e-4);
  c.setTransform(1, 0, 0, 1, 0, 0);
  const cena = TL.cenas.find((s) => t >= s.a && t < s.z) || TL.cenas[TL.cenas.length - 1];
  // soco na batida (mais forte no tempo 1) e tranco quando algo bate na tela
  const tempo1 = beatIdx(t) % 4 === 0;
  let k = 1 + 0.014 * pulse(t, 9) + (tempo1 ? 0.012 * pulse(t, 7) : 0);
  let dy = 0;
  for (const [tc, , som] of TL.cues) { if ((som === 'slam' || som === 'stamp' || som === 'hit') && t >= tc && t < tc + 0.3) { const e = Math.exp(-(t - tc) * 16); dy = 16 * e * Math.cos((t - tc) * 60); k += 0.03 * e; } }
  c.save(); c.translate(W / 2, H / 2 + dy); c.scale(k, k); c.translate(-W / 2, -H / 2);
  CENAS[cena.id](t); c.restore();
  sombra(false);
  desenhaLegenda(t);
  for (const [id, dir] of WIPES) faixas(t, Q(id), dir);
  iris(t, Q('w_gratidao'), P.creme);
}
window.seek = seek;
window.ready = (async () => {
  await Promise.all([document.fonts.load(DF(100)), document.fonts.load(DF(100, 700)), document.fonts.load(UF(100)), document.fonts.load(UF(100, 700))]);
  await Promise.all(Object.entries(FOTOS).map(([k, [arq]]) => new Promise((res, rej) => { const im = new Image(); im.onload = () => { IMG[k] = im; res(); }; im.onerror = rej; im.src = `assets/fotos/${arq}.jpg`; })));
  seek(0);
})();

// prévia: /?play toca em tempo real com o áudio (só para olhar; o render usa seek)
if (location.search.includes('play')) {
  document.body.classList.add('play');
  const au = new Audio('out/mix.wav');
  let t0 = null;
  cv.addEventListener('click', () => { au.currentTime = 0; au.play(); t0 = performance.now(); });
  const loop = () => { if (t0 !== null) seek(au.currentTime); requestAnimationFrame(loop); };
  window.ready.then(loop);
}
})();
