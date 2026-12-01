// Zélia, 93 · "O envelhecimento também nos ensina sobre a vida."
// Cada quadro é função pura do tempo: window.seek(t) pinta o quadro t (espera só o quadro da caminhada decodificar).
// Sem transições CSS, timers ou estado entre quadros. Ruído só com semente (mulberry32).
// A caminhada começa pequena, ao longe, e a janela cresce cena a cena até ocupar a tela inteira.
// Os textos aparecem palavra por palavra no instante em que são falados (tempo.json).
(() => {
'use strict';
const TEMPO = window.TEMPO || { dur: 74, fimVoz: 69, palavras: [] };
const W = 1080, H = 1920, DUR = TEMPO.dur, FPS = 30;
const QUADROS = window.QUADROS || 0;
// Controles do Estúdio (estudio.json → window.CONTROLES). Sem controle, vale o padrão do código.
const CTRL = window.CONTROLES || {};
const cv_ = (k, d) => (CTRL[k] === undefined || CTRL[k] === null || CTRL[k] === '' ? d : String(CTRL[k]));
const cn_ = (k, d) => (CTRL[k] !== '' && CTRL[k] !== null && CTRL[k] !== undefined && Number.isFinite(+CTRL[k]) ? +CTRL[k] : d);

// ---------- paleta: papel, tinta e o mostarda do suéter dela ----------
const PAPEL = cv_('corPapel', '#F3EEE4');
const TINTA = cv_('corTinta', '#1F2A24');
const ACENTO = cv_('corAcento', '#B8860B');
const MUDO = '#6F7A72';
const BRANCO = '#FBF8F2';

const BEATS = window.BEATS || { offset: 0, period: 60 / 72 };
const P = BEATS.period;
const Q = (t) => BEATS.offset + Math.round((t - BEATS.offset) / (P / 8)) * (P / 8); // 1/8 de batida

const cv = document.getElementById('c');
cv.width = W; cv.height = H;
const ctx = cv.getContext('2d', { alpha: false });

// ---------- matemática ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, u) => a + (b - a) * u;
const ramp = (t, a, b) => clamp((t - a) / (b - a));
const E = {
  outExpo: (u) => (u >= 1 ? 1 : 1 - Math.pow(2, -10 * u)),
  outCubic: (u) => 1 - Math.pow(1 - u, 3),
  inCubic: (u) => u * u * u,
  inOutCubic: (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2),
  inOutSine: (u) => -(Math.cos(Math.PI * u) - 1) / 2,
  outBack: (u, s = 1.4) => 1 + (s + 1) * Math.pow(u - 1, 3) + s * Math.pow(u - 1, 2),
};
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const spring = (t, t0, k = 8, w = 11) => (t < t0 ? 0 : 1 - Math.exp(-(t - t0) * k) * Math.cos((t - t0) * w));

// ---------- fala: instante de cada palavra ----------
const norm = (s) => s.toLowerCase().replace(/[*.,?!:;"“”]/g, '');
const PAL = TEMPO.palavras.map(([w, a, b]) => ({ w: norm(w), a, b }));
// n-ésima ocorrência da palavra falada (início, ou fim)
function fala(w, n = 1, fim = false) {
  let k = 0;
  for (const p of PAL) if (p.w === norm(w) && ++k === n) return fim ? p.b : p.a;
  return null;
}
const F = (w, n = 1) => Q(fala(w, n) ?? 0);

// texto do controle → linhas de palavras com o instante em que cada uma é falada.
// "|" quebra linha; *trecho* vai em itálico na cor de acento. A busca anda pela fala a partir de t0;
// palavra que não foi falada (texto editado no Estúdio) entra logo depois da anterior.
function sincroniza(texto, t0) {
  let cur = PAL.findIndex((p) => p.a >= t0 - 0.05);
  if (cur < 0) cur = PAL.length;
  let last = t0, acc = false;
  return texto.split('|').map((ln) => ln.trim().split(/\s+/).filter(Boolean).map((raw) => {
    const abre = raw.startsWith('*'), fecha = raw.endsWith('*') || raw.replace(/[.,?!]+$/, '').endsWith('*');
    if (abre) acc = true;
    const w = raw.replace(/\*/g, '');
    const it = acc;
    if (fecha) acc = false;
    let t = null;
    for (let j = cur; j < Math.min(PAL.length, cur + 5); j++) {
      if (PAL[j].w === norm(w) && PAL[j].a < last + 4) { t = PAL[j].a; cur = j + 1; break; }
    }
    if (t === null) t = last + 0.14;
    last = t;
    return { w, t: Q(t), it };
  }));
}

// ---------- tipografia: uma face de display (Fraunces), uma de interface (Inter) ----------
const fDisp = (px, it = false) => `${it ? 'italic ' : ''}600 ${px}px Fraunces`;
const fLeve = (px) => `italic 400 ${px}px Fraunces`;
const fUI = (px, w = 600) => `${w} ${px}px Inter`;
function txt(s, x, y, font, cor, { align = 'left', ls = 0 } = {}) {
  ctx.font = font; ctx.fillStyle = cor; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${ls}px`;
  ctx.fillText(s, x, y);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
}
const larg = (s, font) => { ctx.font = font; return ctx.measureText(s).width; };

// Bloco de texto: cada linha numa máscara; cada palavra sobe para dentro dela quando é falada
// e o bloco inteiro sai subindo (saida) ou descendo (desce). Sem fade.
function bloco(t, linhas, { x = 90, y, px, lh = px * 1.22, cor = TINTA, acento = ACENTO, saida = null, desce = false, maxW = 900, align = 'left', italic = false, pre = 0.1 }) {
  // encolhe a fonte se alguma linha passar de maxW
  let s = px;
  for (const ln of linhas) {
    const w = ln.reduce((a, p, i) => a + larg(p.w, fDisp(px, italic || p.it)) + (i ? larg(' ', fDisp(px)) : 0), 0);
    if (w > maxW) s = Math.min(s, px * maxW / w);
  }
  const k = s / px;
  linhas.forEach((ln, li) => {
    const yb = y + li * lh * k;
    const eo = saida === null ? 0 : E.inCubic(ramp(t, saida + li * 0.05, saida + li * 0.05 + 0.42));
    if (eo >= 1) return;
    const sp = larg(' ', fDisp(s));
    const ws = ln.map((p) => larg(p.w, fDisp(s, italic || p.it)));
    const tot = ws.reduce((a, b) => a + b, 0) + sp * (ln.length - 1);
    let xx = align === 'center' ? x - tot / 2 : x;
    ctx.save();
    ctx.beginPath(); ctx.rect(0, yb - s * 1.02, W, s * 1.34); ctx.clip();
    ln.forEach((p, i) => {
      const u = E.outCubic(ramp(t, p.t - pre, p.t - pre + 0.42));
      if (u > 0) {
        const dy = (1 - u) * s * 1.2 + (desce ? 1 : -1) * eo * s * 1.4;
        txt(p.w, xx, yb + dy, fDisp(s, italic || p.it), p.it ? acento : cor);
      }
      xx += ws[i] + sp;
    });
    ctx.restore();
  });
}

// contador tipo odômetro: cada dígito rola dentro da própria máscara
function odometro(v, x, y, px, cor, { align = 'left', digitos = 2 } = {}) {
  const font = fDisp(px);
  const dw = larg('0', font) * 1.0;
  const tw = dw * digitos;
  const x0 = align === 'right' ? x - tw : align === 'center' ? x - tw / 2 : x;
  ctx.save(); ctx.beginPath(); ctx.rect(x0 - 10, y - px * 0.82, tw + 20, px * 0.98); ctx.clip();
  for (let k = 0; k < digitos; k++) {
    const col = digitos - 1 - k;
    const c = v / Math.pow(10, k);
    let d = Math.floor(c + 1e-6) % 10, fr = 0;
    if (k === 0) fr = c - Math.floor(c + 1e-6);
    else { const low = (v / Math.pow(10, k - 1)) % 10; fr = Math.max(0, low - 9); }
    const lead = k > 0 && Math.floor(v / Math.pow(10, k) + 1e-6) === 0 && fr === 0;
    if (lead) continue;
    const xx = x0 + col * dw + dw / 2;
    txt(String(d), xx, y - fr * px * 1.0, font, cor, { align: 'center' });
    txt(String((d + 1) % 10), xx, y + (1 - fr) * px * 1.0, font, cor, { align: 'center' });
  }
  ctx.restore();
}

// ---------- papel ----------
const grao = document.createElement('canvas');
grao.width = 540; grao.height = 960;
{
  const g = grao.getContext('2d'), id = g.createImageData(540, 960), r = mulberry32(1933);
  for (let i = 0; i < id.data.length; i += 4) {
    const v = r();
    id.data[i] = id.data[i + 1] = id.data[i + 2] = v > 0.5 ? 255 : 0;
    id.data[i + 3] = Math.floor(Math.abs(v - 0.5) * 22);
  }
  g.putImageData(id, 0, 0);
}
function papel() {
  ctx.fillStyle = PAPEL; ctx.fillRect(0, 0, W, H);
  ctx.drawImage(grao, 0, 0, W, H);
}

// ---------- a caminhada ----------
const IMG_W = 1080, IMG_H = 1936;
let quadro = null, quadroN = -1;
function carrega(n) {
  if (n === quadroN || !QUADROS) return Promise.resolve();
  const img = new Image();
  img.src = `/video/frames/f${String(n).padStart(5, '0')}.jpg`;
  return img.decode().then(() => { quadro = img; quadroN = n; }).catch(() => {});
}
const nQuadro = (t) => clamp(Math.floor(t * FPS + 1e-6) + 1, 1, Math.max(1, QUADROS));

// recorte "cover" da caminhada dentro de uma janela qualquer, com foco nela e zoom suave
const FOCO_X = 0.5, FOCO_Y = cn_('focoVertical', 0.57);
function caminhada(t, r) {
  const a = r.w / r.h, sa = IMG_W / IMG_H;
  let cw, ch;
  if (a < sa) { ch = IMG_H; cw = ch * a; } else { cw = IMG_W; ch = cw / a; }
  const z = lerp(1.0, cn_('zoomFinal', 1.1), E.inOutSine(clamp(t / DUR)));
  cw /= z; ch /= z;
  const sx = clamp(FOCO_X * IMG_W - cw / 2, 0, IMG_W - cw), sy = clamp(FOCO_Y * IMG_H - ch / 2, 0, IMG_H - ch);
  ctx.save();
  if (r.r > 0) {
    // sombra macia por baixo da janela (só quando ela é janela, não tela cheia)
    ctx.shadowColor = 'rgba(31,42,36,0.22)'; ctx.shadowBlur = 50; ctx.shadowOffsetY = 18;
    ctx.fillStyle = PAPEL;
    ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, r.r); ctx.fill();
    ctx.shadowColor = 'transparent';
  }
  ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, r.r); ctx.clip();
  if (quadro) ctx.drawImage(quadro, sx, sy, cw, ch, r.x, r.y, r.w, r.h);
  else { ctx.fillStyle = '#7a8f6a'; ctx.fillRect(r.x, r.y, r.w, r.h); }
  ctx.restore();
}

// ---------- tempos das cenas (todos ancorados na fala) ----------
const T = {
  esta: F('esta'), zelia: F('zélia'), aos: F('aos'), mae2: F('mãe', 2),
  uma: F('uma', 1), que1: F('que', 1), ha: F('há', 1), dez: F('10'), dem: F('demência'), trouxe: F('trouxe'),
  hoje: F('hoje', 1), nos: F('nós', 1), assumimos: F('assumimos'), recebemos: F('recebemos'),
  e_esta: F('e', 5), mudanca: F('mudança'), lugar: F('lugar'),
  processo: F('processo'), sobre2: F('sobre', 2),
  como: F('como', 1), velhice: F('velhice'), afinal: F('afinal'), vocesE: Q((fala('vocês') ?? 0) - 0.22),
};
const FIM = Q(TEMPO.fimVoz);

// ---------- a janela da caminhada, cena a cena ----------
// [início da transição, duração, retângulo-alvo]. r = raio do canto (0 = tela cheia).
const CIRC = { x: 100, y: 560, w: 400, h: 400, r: 200 };
const KF = [
  [0, 0, { x: 375, y: 1010, w: 330, h: 590, r: 26 }],
  [0, Math.max(1, T.esta - 0.3), { x: 345, y: 960, w: 390, h: 660, r: 26 }],             // ao longe, aproximando devagar
  [T.esta - 0.25, 0.9, { x: 240, y: 250, w: 600, h: 1080, r: 28 }],                     // "Esta é minha mãe"
  [T.aos - 0.2, 0.8, { x: 70, y: 250, w: 500, h: 900, r: 28 }],                         // 93
  [T.mae2 - 0.3, 0.8, { x: 70, y: 250, w: 330, h: 600, r: 24 }],                        // a família
  [T.uma - 0.35, 0.9, { x: 90, y: 250, w: 900, h: 860, r: 28 }],                        // guerreira…
  [T.ha - 0.3, 0.8, { x: 90, y: 250, w: 900, h: 700, r: 28 }],                          // 15 e 10 anos
  [T.hoje - 0.4, 0.9, CIRC],                                                            // o cuidado
  [T.processo - 0.45, 0.9, { x: 90, y: 250, w: 900, h: 800, r: 28 }],                   // o processo
  [T.como - 0.4, 1.0, { x: 0, y: 0, w: 1080, h: 1120, r: 0 }],                          // a pergunta
  [T.afinal - 0.5, 1.2, { x: 0, y: 0, w: 1080, h: 1920, r: 0 }],                        // tela cheia
];
// troca de lugar: o círculo dela e o anel "nós" giram 180° em volta do meio
const MEIO = { x: 540, y: 760 }, MEIA = 240;
const giro = (t) => Math.PI * E.inOutCubic(ramp(t, T.mudanca - 0.1, T.lugar + 0.7));
function janela(t) {
  let r = { ...KF[0][2] };
  for (const [t0, d, alvo] of KF) {
    if (t < t0) break;
    const u = d > 0 ? E.inOutCubic(ramp(t, t0, t0 + d)) : 1;
    r = { x: lerp(r.x, alvo.x, u), y: lerp(r.y, alvo.y, u), w: lerp(r.w, alvo.w, u), h: lerp(r.h, alvo.h, u), r: lerp(r.r, alvo.r, u) };
  }
  // durante o cuidado, o centro do círculo segue o giro; ao sair, volta a seguir os quadros-chave
  const ph = giro(t);
  if (ph > 0) {
    const cx = MEIO.x - Math.cos(ph) * MEIA, cy = MEIO.y - Math.sin(ph) * MEIA * 0.9;
    const base = { x: CIRC.x + CIRC.w / 2, y: CIRC.y + CIRC.h / 2 };
    const fora = 1 - E.inOutCubic(ramp(t, T.processo - 0.45, T.processo + 0.45));
    r.x += (cx - base.x) * fora; r.y += (cy - base.y) * fora;
  }
  return r;
}

// ---------- cenas ----------
const TX = {
  abertura: sincroniza(cv_('textoAbertura', 'O envelhecimento|também nos ensina|sobre a *vida.*'), 0),
  cuidado: sincroniza(cv_('textoCuidado', 'assumimos o cuidado|que um dia *recebemos dela.*'), T.assumimos - 0.2),
  hoje: sincroniza(cv_('textoHoje', 'Hoje,'), T.hoje - 0.2),
  familia: sincroniza(cv_('textoFamilia', 'que construiu uma linda família|pautada em *princípios e valores.*'), T.que1 - 0.2),
  mudancas: sincroniza(cv_('textoMudancas', 'que trouxe mudanças para a sua vida|e para a nossa família.'), T.trouxe - 0.5),
  lugar: sincroniza(cv_('textoLugar', 'Esta *mudança de lugar*|não é simples.'), T.e_esta - 0.2),
  processo: sincroniza(cv_('textoProcesso', 'nos *mobiliza,*|nos *emociona,*|nos faz *pensar*'), T.processo),
  tempo: sincroniza(cv_('textoTempo', 'sobre a passagem do *tempo.*'), T.sobre2 - 0.2),
  pergunta: sincroniza(cv_('textoPergunta', 'Como estamos vivendo hoje|para chegar à *velhice*|da melhor maneira possível?'), T.como - 0.2),
  afinal: sincroniza(cv_('textoAfinal', 'Afinal, um dia também|estaremos nessa etapa|da *vida.*'), T.afinal - 0.2),
  final: sincroniza(cv_('textoFinal', 'E vocês, que têm pais idosos,|como têm vivido essa experiência|de *cuidar* de quem um dia|*cuidou* de vocês?'), T.vocesE - 0.2),
};
// se o texto do controle não tem "Hoje", usa o instante falado
if (!TX.hoje[0]?.[0]) TX.hoje = [[{ w: 'Hoje,', t: T.hoje, it: false }]];

// ---- 1. gancho: a janela abre como uma porta, as palavras sobem ----
function cenaAbertura(t) {
  if (t > T.esta + 1) return;
  bloco(t, TX.abertura, { x: 90, y: 400, px: 116, lh: 132, saida: T.esta - 0.3, pre: 0.25 });
}

// ---- 2. o nome ----
const NOME1 = cv_('nome', 'Zélia'), NOME2 = cv_('sobrenome', 'Ferreira Borela');
const ROT_MAE = cv_('rotuloMae', 'esta é minha mãe');
function cenaNome(t) {
  if (t < T.esta - 0.3 || t > T.uma + 1) return;
  // rótulo
  const ur = E.outCubic(ramp(t, T.esta, T.esta + 0.5)), sr = E.inCubic(ramp(t, T.aos - 0.25, T.aos + 0.2));
  if (ur > 0 && sr < 1) {
    ctx.save(); ctx.beginPath(); ctx.rect(0, 1388, W, 50); ctx.clip();
    txt(ROT_MAE.toUpperCase(), 240, 1424 + (1 - ur) * 50 - sr * 50, fUI(30), MUDO, { ls: 4 });
    ctx.restore();
  }
  // nome grande (cena 2) → nome pequeno sob a janela (cena 3) → sai descendo (cena 4)
  const m = E.inOutCubic(ramp(t, T.aos - 0.2, T.aos + 0.6));
  const sai = E.inCubic(ramp(t, T.mae2 - 0.35, T.mae2 + 0.1));
  const x = lerp(240, 70, m), y1 = lerp(1560, 1250, m), px1 = lerp(150, 64, m), px2 = lerp(60, 40, m);
  const y2 = lerp(1640, 1310, m);
  const u1 = E.outCubic(ramp(t, T.zelia - 0.1, T.zelia + 0.45));
  const tsob = Q(fala('ferreira') ?? T.zelia + 0.5);
  const u2 = E.outCubic(ramp(t, tsob - 0.1, tsob + 0.45));
  ctx.save(); ctx.beginPath(); ctx.rect(0, y1 - px1 * 1.0, W, px1 * 1.3); ctx.clip();
  if (u1 > 0) txt(NOME1, x, y1 + (1 - u1) * px1 * 1.2 + sai * px1 * 1.4, fDisp(px1, true), TINTA);
  ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.rect(0, y2 - px2 * 1.0, W, px2 * 1.35); ctx.clip();
  if (u2 > 0) txt(NOME2, x + (m < 1 ? 4 : 0), y2 + (1 - u2) * px2 * 1.2 + sai * px2 * 1.5, fLeve(px2), TINTA);
  ctx.restore();
  // traço de acento desenhado sob o nome
  const tr = E.outExpo(ramp(t, T.zelia + 0.15, T.zelia + 1.0)) * (1 - sai);
  if (tr > 0) {
    ctx.fillStyle = ACENTO;
    const wl = larg(NOME1, fDisp(px1, true));
    ctx.fillRect(x, y1 + px1 * 0.16, wl * tr, Math.max(4, px1 * 0.045));
  }
}

// ---- 3. 93 anos: odômetro atrás da janela, depois encolhe ao lado do retrato ----
const IDADE = cn_('idade', 93);
function cenaIdade(t) {
  const t93 = F(String(IDADE)) || T.aos + 0.3;
  if (t < t93 - 0.3 || t > T.uma + 1) return;
  const v = IDADE * E.outCubic(ramp(t, t93 - 0.15, t93 + 0.7));
  const m = E.inOutCubic(ramp(t, T.mae2 - 0.3, T.mae2 + 0.5));
  const sai = E.inCubic(ramp(t, T.uma - 0.35, T.uma + 0.25));
  const px = lerp(360, 230, m), x = lerp(596, 440, m) + sai * 700, y = lerp(760, 600, m);
  const su = E.outBack(ramp(t, t93 - 0.15, t93 + 0.5));
  odometro(v, x, y + (1 - su) * 40, px, ACENTO, { digitos: String(IDADE).length });
  const ua = E.outCubic(ramp(t, t93 + 0.35, t93 + 0.8));
  ctx.save(); ctx.beginPath(); ctx.rect(x, y + 10, 600, px * 0.3); ctx.clip();
  txt(cv_('rotuloIdade', 'anos').toUpperCase(), x + 12, y + lerp(70, 50, m) - (1 - ua) * 60, fUI(lerp(44, 32, m)), TINTA, { ls: 6 });
  ctx.restore();
}

// ---- 4. a família: um boneco por pessoa, geração por geração ----
const GER = cv_('geracoes', 'filhos|netos|bisnetos|trinetos').split('|').map((s) => s.trim());
const CONT = cv_('contagens', '12|20|9|2').split('|').map((s) => parseInt(s, 10) || 0);
// boneco de perfil (cabeça + ombros), apoiado na base, altura h
function boneco(cx, base, h, cor) {
  if (h <= 0.5) return;
  const rc = h * 0.19, wo = h * 0.25;
  ctx.fillStyle = cor;
  ctx.beginPath(); ctx.arc(cx, base - h + rc, rc, 0, Math.PI * 2); ctx.fill();
  const top = base - h * 0.5;
  ctx.beginPath();
  ctx.moveTo(cx - wo, base);
  ctx.lineTo(cx - wo, top + wo * 0.9);
  ctx.quadraticCurveTo(cx - wo, top, cx, top);
  ctx.quadraticCurveTo(cx + wo, top, cx + wo, top + wo * 0.9);
  ctx.lineTo(cx + wo, base);
  ctx.closePath(); ctx.fill();
}
function cenaFamilia(t) {
  if (t < T.mae2 - 0.4 || t > T.uma + 1.2) return;
  const y0 = 1000, dy = 132, pitch = 36, d = 26, xd = 290;
  GER.forEach((g, k) => {
    const n = CONT[k] || 0;
    const tn = F(String(n), k === 3 && CONT[3] === CONT[2] ? 2 : 1) || T.mae2 + k * 1.8;
    if (t < tn - 0.4) return;
    const y = y0 + k * dy;
    const sai = E.inCubic(ramp(t, T.uma - 0.35 + k * 0.07, T.uma + 0.25 + k * 0.07));
    const sx = -sai * 1150;
    const dt = Math.min(0.06, 0.9 / Math.max(1, n));
    // quantos já apareceram (o número acompanha os bonecos)
    let vis = 0;
    for (let i = 0; i < n; i++) {
      const ti = tn + i * dt;
      if (t < ti) continue;
      vis = Math.min(n, vis + 1);
      const s = spring(t, ti, 10, 14);
      boneco(xd + d / 2 + i * pitch + sx, y - 2, 58 * clamp(s, 0, 1.25), k === GER.length - 1 ? ACENTO : TINTA);
    }
    const vu = clamp(ramp(t, tn, tn + dt * n));
    // número + nome da geração
    const un = E.outCubic(ramp(t, tn - 0.3, tn + 0.15));
    ctx.save(); ctx.beginPath(); ctx.rect(0, y - 100, 285, 140); ctx.clip();
    odometro(n * vu, 250 + sx, y + (1 - un) * 90, 92, TINTA, { align: 'right', digitos: String(n).length });
    ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.rect(0, y + 2, W, 44); ctx.clip();
    txt(g.toUpperCase(), xd + sx, y + 34 - (1 - un) * 44, fUI(26), MUDO, { ls: 5 });
    ctx.restore();
  });
}

// ---- 5. guerreira, trabalhadeira, companheira: um rolo de palavras ----
const ADJ = cv_('adjetivos', 'guerreira,|trabalhadeira,|companheira,').split('|').map((s) => s.trim());
function cenaMulher(t) {
  if (t < T.uma - 0.3 || t > T.ha + 1) return;
  const sai = T.ha - 0.35;
  const eo = E.inCubic(ramp(t, sai, sai + 0.45));
  // rótulo "UMA MULHER"
  const ur = E.outCubic(ramp(t, T.uma - 0.1, T.uma + 0.35));
  ctx.save(); ctx.beginPath(); ctx.rect(0, 1160, W, 50); ctx.clip();
  txt(cv_('rotuloMulher', 'uma mulher').toUpperCase(), 90, 1196 + (1 - ur) * 50 - eo * 50, fUI(30), MUDO, { ls: 5 });
  ctx.restore();
  // rolo
  const ts = ADJ.map((w, i) => F(w, 1) || T.uma + 0.6 + i * 1.2);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 1216, W, 150); ctx.clip();
  ADJ.forEach((w, i) => {
    const ui = E.outCubic(ramp(t, ts[i] - 0.12, ts[i] + 0.38));
    const uo = i + 1 < ADJ.length ? E.outCubic(ramp(t, ts[i + 1] - 0.12, ts[i + 1] + 0.38)) : eo;
    if (ui <= 0 || uo >= 1) return;
    const y = 1330 + (1 - ui) * 140 - uo * 140;
    txt(w, 90, y, fDisp(124, true), ACENTO);
  });
  ctx.restore();
  bloco(t, TX.familia, { x: 90, y: 1460, px: 60, lh: 76, saida: sai });
}

// ---- 6. 15 anos viúva, 10 anos de demência: a régua da vida (um traço por ano) ----
function regua(t, x0, x1, y, anos, prog, desloca = 0, cor = TINTA) {
  const pitch = (x1 - x0) / anos;
  ctx.fillStyle = cor;
  const n = Math.floor(anos * prog);
  for (let i = 0; i <= n; i++) {
    let x = x0 + i * pitch - desloca;
    if (desloca) x = x0 + ((((i * pitch - desloca) % (x1 - x0)) + (x1 - x0)) % (x1 - x0));
    const h = i % 10 === 0 ? 30 : i % 5 === 0 ? 20 : 12;
    ctx.fillRect(x - 1.5, y - h, 3, h);
  }
  ctx.fillRect(x0, y, (x1 - x0) * prog, 3);
}
function cenaAnos(t) {
  if (t < T.ha - 0.4 || t > T.hoje + 1) return;
  const sai = T.hoje - 0.45, eo = E.inCubic(ramp(t, sai, sai + 0.45));
  const t15 = F('15') || T.ha, viuva = F('viúva') || t15 + 0.8;
  const x0 = 90, x1 = 990, yR = 1345, anos = IDADE, pitch = (x1 - x0) / anos;
  ctx.save(); ctx.beginPath(); ctx.rect(0, 960, W, 640); ctx.clip();
  ctx.translate(0, eo * 700);
  // número grande: 15 → 10
  const v = t < T.dez - 0.15 ? 15 * E.outCubic(ramp(t, t15 - 0.15, t15 + 0.55)) : lerp(15, 10, E.inOutCubic(ramp(t, T.dez - 0.15, T.dez + 0.45)));
  const un = E.outCubic(ramp(t, t15 - 0.3, t15 + 0.2));
  ctx.save(); ctx.beginPath(); ctx.rect(0, 1000, 420, 240); ctx.clip();
  odometro(v, 90, 1215 + (1 - un) * 230, 230, t < T.dez ? TINTA : ACENTO, { digitos: 2 });
  ctx.restore();
  // rótulos que rolam: "anos, viúva" → "anos com demência"
  const rot = [[cv_('rotuloViuva', 'anos viúva'), viuva], [cv_('rotuloDemencia', 'anos com demência'), T.dez]];
  ctx.save(); ctx.beginPath(); ctx.rect(400, 1090, W, 150); ctx.clip();
  rot.forEach(([s, ts], i) => {
    const ui = E.outCubic(ramp(t, ts - 0.12, ts + 0.38)), uo = i === 0 ? E.outCubic(ramp(t, rot[1][1] - 0.12, rot[1][1] + 0.38)) : 0;
    if (ui <= 0 || uo >= 1) return;
    const [a, ...b] = s.split(' ');
    const y = 1150 + (1 - ui) * 150 - uo * 150;
    txt(a.toUpperCase(), 420, y, fUI(34), MUDO, { ls: 5 });
    txt(b.join(' '), 418, y + 66, fDisp(64, true), i === 1 ? ACENTO : TINTA);
  });
  ctx.restore();
  // régua de 93 anos
  const pr = E.outCubic(ramp(t, T.ha - 0.2, T.ha + 0.9));
  regua(t, x0, x1, yR, anos, pr);
  txt('0', x0, yR + 44, fUI(24, 500), MUDO);
  if (pr > 0.98) txt(String(anos), x1, yR + 44, fUI(24, 500), MUDO, { align: 'right' });
  // colchete dos 15 anos (em cima) e faixa dos 10 anos (embaixo, acento)
  const b15 = E.outExpo(ramp(t, t15, t15 + 0.8));
  if (b15 > 0) {
    const xa = x1 - 15 * pitch;
    ctx.fillStyle = TINTA;
    ctx.fillRect(x1 - (x1 - xa) * b15, yR - 62, (x1 - xa) * b15, 4);
    ctx.fillRect(xa, yR - 62, 4, 20 * b15); ctx.fillRect(x1 - 4, yR - 62, 4, 20 * b15);
  }
  const b10 = E.outExpo(ramp(t, T.dez, T.dez + 0.8));
  if (b10 > 0) {
    const xa = x1 - 10 * pitch;
    ctx.fillStyle = ACENTO;
    ctx.fillRect(x1 - (x1 - xa) * b10, yR + 10, (x1 - xa) * b10, 14);
  }
  ctx.restore();
  bloco(t, TX.mudancas, { x: 90, y: 1470, px: 54, lh: 70, saida: sai });
}

// ---- 7. o cuidado que volta: o círculo dela e o anel "nós" ligados por dois arcos ----
function cenaCuidado(t) {
  if (t < T.hoje - 0.4 || t > T.processo + 0.8) return;
  const sai = T.processo - 0.45, eo = E.inCubic(ramp(t, sai, sai + 0.45));
  bloco(t, TX.hoje, { x: 90, y: 400, px: 120, saida: sai, pre: 0.2 });
  const ph = giro(t);
  const cx = MEIO.x + Math.cos(ph) * MEIA, cy = MEIO.y + Math.sin(ph) * MEIA * 0.9; // anel "nós"
  const ex = MEIO.x - Math.cos(ph) * MEIA, ey = MEIO.y - Math.sin(ph) * MEIA * 0.9; // ela
  // anel "nós"
  const un = E.outCubic(ramp(t, T.nos - 0.15, T.nos + 0.7)) * (1 - eo);
  if (un > 0) {
    ctx.strokeStyle = TINTA; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cx, cy, 196, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * un); ctx.stroke();
    const ut = E.outCubic(ramp(t, T.nos, T.nos + 0.45));
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, 190, 0, Math.PI * 2); ctx.clip();
    txt(cv_('rotuloNos', 'nós'), cx, cy + 20 + (1 - ut) * 120 + eo * 200, fDisp(110, true), TINTA, { align: 'center' });
    txt(cv_('rotuloFilhos', 'seus filhos').toUpperCase(), cx, cy + 76 + (1 - ut) * 120 + eo * 200, fUI(24), MUDO, { align: 'center', ls: 4 });
    ctx.restore();
  }
  // arcos: nós → ela ("assumimos") por cima; ela → nós ("recebemos dela") por baixo, tracejado
  const arco = (de, para, lado, prog, tracejado, cor, t0) => {
    if (prog <= 0) return;
    const mx = (de[0] + para[0]) / 2, my = (de[1] + para[1]) / 2;
    const nx = -(para[1] - de[1]), ny = para[0] - de[0], nl = Math.hypot(nx, ny);
    const c = [mx + nx / nl * 330 * lado, my + ny / nl * 330 * lado];
    const pt = (u) => [(1 - u) * (1 - u) * de[0] + 2 * (1 - u) * u * c[0] + u * u * para[0], (1 - u) * (1 - u) * de[1] + 2 * (1 - u) * u * c[1] + u * u * para[1]];
    ctx.strokeStyle = cor; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.setLineDash(tracejado ? [2, 16] : []);
    ctx.beginPath();
    const u0 = 0.2, u1 = lerp(0.2, 0.8, prog);
    for (let k = 0; k <= 40; k++) { const p = pt(lerp(u0, u1, k / 40)); k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }
    ctx.stroke(); ctx.setLineDash([]);
    // ponta da seta
    const a = pt(u1), b = pt(u1 - 0.02), ang = Math.atan2(a[1] - b[1], a[0] - b[0]);
    ctx.fillStyle = cor; ctx.beginPath();
    ctx.moveTo(a[0] + Math.cos(ang) * 16, a[1] + Math.sin(ang) * 16);
    ctx.lineTo(a[0] + Math.cos(ang + 2.4) * 18, a[1] + Math.sin(ang + 2.4) * 18);
    ctx.lineTo(a[0] + Math.cos(ang - 2.4) * 18, a[1] + Math.sin(ang - 2.4) * 18);
    ctx.fill();
    // um ponto corre pelo arco, sem parar: o cuidado circulando
    if (prog >= 1) {
      const q = pt(lerp(0.22, 0.78, ((t - t0) * 0.45) % 1));
      ctx.beginPath(); ctx.arc(q[0], q[1], 8, 0, Math.PI * 2); ctx.fill();
    }
  };
  const pa = E.outCubic(ramp(t, T.assumimos - 0.1, T.assumimos + 0.9)) * (1 - eo);
  const pr = E.outCubic(ramp(t, T.recebemos - 0.1, T.recebemos + 0.9)) * (1 - eo);
  arco([cx, cy], [ex, ey], 1, pa, false, ACENTO, T.assumimos + 0.9);
  arco([ex, ey], [cx, cy], 1, pr, true, TINTA, T.recebemos + 0.9);
  const saiCuidado = T.e_esta - 0.35;
  bloco(t, TX.cuidado, { x: 90, y: 1300, px: 72, lh: 90, saida: saiCuidado });
  bloco(t, TX.lugar, { x: 90, y: 1300, px: 72, lh: 90, saida: sai });
}

// ---- 8. o processo: mobiliza, emociona, faz pensar; a régua corre ----
function cenaProcesso(t) {
  if (t < T.processo - 0.3 || t > T.como + 1) return;
  const sai = T.como - 0.45;
  bloco(t, TX.processo, { x: 90, y: 1170, px: 84, lh: 98, saida: sai });
  bloco(t, TX.tempo, { x: 90, y: 1470, px: 58, saida: sai });
  const ur = E.outCubic(ramp(t, T.sobre2, T.sobre2 + 0.8)) * (1 - E.inCubic(ramp(t, sai, sai + 0.45)));
  if (ur > 0) {
    ctx.save(); ctx.beginPath(); ctx.rect(90, 1490, 900 * ur, 60); ctx.clip();
    regua(t, 90, 990, 1540, IDADE, 1, (t - T.sobre2) * 90, MUDO);
    ctx.restore();
  }
}

// ---- 9. a pergunta, a tela cheia e a pergunta para quem assiste ----
function cenaPergunta(t) {
  if (t < T.como - 0.3) return;
  const saiP = T.afinal - 0.5;
  if (t < saiP + 0.8) bloco(t, TX.pergunta, { x: 90, y: 1270, px: 74, lh: 92, saida: saiP });
  if (t < T.afinal - 1) return;
  // véu escuro por baixo do texto (só na tela cheia)
  const vu = E.inOutCubic(ramp(t, T.afinal - 0.3, T.afinal + 0.8));
  const fimTexto = FIM + cn_('caudaTexto', 1.2);
  const vs = 1 - E.inOutCubic(ramp(t, fimTexto, fimTexto + 1.4)) * 0.25;
  if (vu > 0) {
    const g = ctx.createLinearGradient(0, 860, 0, H);
    g.addColorStop(0, 'rgba(14,20,16,0)'); g.addColorStop(0.45, `rgba(14,20,16,${0.5 * vu * vs})`); g.addColorStop(1, `rgba(14,20,16,${0.78 * vu * vs})`);
    const jr = janela(t);
    ctx.save(); ctx.beginPath(); ctx.rect(jr.x, jr.y, jr.w, jr.h); ctx.clip();
    ctx.fillStyle = g; ctx.fillRect(0, 860, W, H - 860);
    ctx.restore();
  }
  const saiA = T.vocesE - 0.4;
  bloco(t, TX.afinal, { x: 90, y: 1250, px: 78, lh: 94, cor: BRANCO, acento: '#E5B54A', saida: saiA });
  if (t < saiA) return;
  bloco(t, TX.final, { x: 90, y: 1190, px: 66, lh: 84, cor: BRANCO, acento: '#E5B54A', saida: fimTexto, desce: true });
  // assinatura no fim, só a caminhada e o nome dela
  const ta = fimTexto + 1.0;
  const ua = E.outCubic(ramp(t, ta, ta + 0.6));
  if (ua > 0) {
    ctx.fillStyle = '#E5B54A';
    ctx.fillRect(90, 1372, 90 * E.outExpo(ramp(t, ta, ta + 0.9)), 5);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 1390, W, 110); ctx.clip();
    txt(cv_('assinatura', 'Zélia, 93 anos'), 90, 1470 + (1 - ua) * 100, fDisp(76, true), BRANCO);
    ctx.restore();
  }
  // chamada: curte, comenta e compartilha, um ícone de cada vez na grade de batidas
  const itens = cv_('chamada', 'Curte|Comenta|Compartilha').split('|').map((x) => x.trim()).slice(0, 3);
  const yc = 1590, ic = 46, gap = 54;
  let xx = 90;
  itens.forEach((nome, i) => {
    const ti = Q(ta + 0.75 + i * P * 0.5);
    const wt = larg(nome, fUI(40));
    const si = clamp(spring(t, ti, 9, 13), 0, 1.25);
    if (t >= ti) {
      icone(i, xx + ic / 2, yc, ic * si, i === 0 && t > ti + 0.25);
      const ut = E.outCubic(ramp(t, ti + 0.05, ti + 0.45));
      ctx.save(); ctx.beginPath(); ctx.rect(xx + ic + 14, yc - 40, wt + 20, 64); ctx.clip();
      txt(nome, xx + ic + 16, yc + 14 + (1 - ut) * 60, fUI(40), BRANCO);
      ctx.restore();
    }
    xx += ic + 16 + wt + gap;
  });
}
// ícones da chamada, em traço branco: coração (enche de mostarda), balão e avião de papel
function icone(k, cx, cy, s, cheio) {
  if (s <= 0.5) return;
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s / 46, s / 46);
  ctx.strokeStyle = BRANCO; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.beginPath();
  if (k === 0) {
    ctx.moveTo(0, 18);
    ctx.bezierCurveTo(-30, -2, -24, -24, -11, -22); ctx.bezierCurveTo(-4, -21, 0, -15, 0, -11);
    ctx.bezierCurveTo(0, -15, 4, -21, 11, -22); ctx.bezierCurveTo(24, -24, 30, -2, 0, 18);
    ctx.closePath();
    if (cheio) { ctx.fillStyle = '#E5B54A'; ctx.fill(); }
  } else if (k === 1) {
    ctx.roundRect(-21, -19, 42, 30, 9);
    ctx.moveTo(-8, 11); ctx.lineTo(-13, 21); ctx.lineTo(3, 11);
  } else {
    ctx.moveTo(-21, -3); ctx.lineTo(21, -19); ctx.lineTo(8, 21); ctx.lineTo(1, 4); ctx.closePath();
    ctx.moveTo(1, 4); ctx.lineTo(21, -19);
  }
  ctx.stroke();
  ctx.restore();
}

// ---------- quadro ----------
function pinta(t) {
  papel();
  // a janela abre como uma porta no primeiro meio segundo
  const r = janela(t);
  const porta = E.outExpo(ramp(t, 0, 0.7));
  const rr = porta < 1 ? { ...r, x: r.x + r.w / 2 * (1 - porta), w: Math.max(4, r.w * porta) } : r;
  cenaIdade(t);         // o 93 fica atrás da janela
  caminhada(t, rr);
  cenaAbertura(t);
  cenaNome(t);
  cenaFamilia(t);
  cenaMulher(t);
  cenaAnos(t);
  cenaCuidado(t);
  cenaProcesso(t);
  cenaPergunta(t);
}

window.seek = async (t) => {
  t = clamp(t, 0, DUR - 1e-4);
  await carrega(nQuadro(t));
  pinta(t);
};
window.DUR = DUR;
window.ready = Promise.all([
  document.fonts.load(fDisp(100)), document.fonts.load(fDisp(100, true)), document.fonts.load(fLeve(100)),
  document.fonts.load(fUI(30)), document.fonts.load(fUI(30, 500)),
]).then(() => window.seek(0));

// prévia: /?play toca em tempo real (só para olhar; o render usa seek)
if (location.search.includes('play')) {
  document.body.classList.add('play');
  const au = new Audio('/out/score.wav');
  let t0 = null;
  cv.addEventListener('click', () => { au.currentTime = 0; au.play(); t0 = performance.now(); });
  const loop = async () => { if (t0 !== null) await window.seek((performance.now() - t0) / 1000); requestAnimationFrame(loop); };
  loop();
}
})();
