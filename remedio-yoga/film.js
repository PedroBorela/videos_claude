// Remédio e yoga: corte da fala do professor com o rosto em cima ou embaixo e os gráficos na outra metade.
// Contrato do estúdio: window.seek(t) pinta o frame t, sem estado entre frames, ruído só com mulberry32.
import { roteiro } from './cenas.mjs';

const CTRL = window.CONTROLES || {};
const T = window.TIMING;
const R = roteiro(T, CTRL);
const DUR = R.dur;
window.DUR = DUR;
const C = (k, d) => (CTRL[k] === undefined || CTRL[k] === '' ? d : CTRL[k]);
const film = document.getElementById('film');
const root = document.documentElement.style;
root.setProperty('--papel', C('cor_papel', '#F1E8D8'));
root.setProperty('--tinta', C('cor_tinta', '#14261D'));
root.setProperty('--floresta', C('cor_floresta', '#0F2219'));
root.setProperty('--destaque', C('cor_destaque', '#F2A03D'));

// ---------- utilitários ----------
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, p) => a + (b - a) * p;
const P = (t, a, d) => cl((t - a) / d);
const oCub = (p) => 1 - (1 - p) ** 3;
const ioCub = (p) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2);
const oExp = (p) => (p >= 1 ? 1 : 1 - 2 ** (-10 * p));
const oBack = (p, s = 1.7) => 1 + (s + 1) * (p - 1) ** 3 + s * (p - 1) ** 2;
const inQ = (p) => p * p;
const mulberry32 = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hash = (n) => mulberry32(Math.floor(n * 1000) + 7)();
const shake = (t, t0, amp, d = 0.35) => { const p = P(t, t0, d); if (p <= 0 || p >= 1) return [0, 0]; const k = (1 - p) ** 2 * amp; return [(hash(t * 30) - 0.5) * 2 * k, (hash(t * 30 + 0.5) - 0.5) * 2 * k]; };
const el = (parent, html, css = '', cls = '') => { const d = document.createElement('div'); d.className = 'abs ' + cls; d.style.cssText = css; d.innerHTML = html; parent.appendChild(d); return d; };
const tf = (e, x = 0, y = 0, s = 1, r = 0, sy) => { e.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) rotate(${r.toFixed(2)}deg) scale(${s.toFixed(4)}${sy !== undefined ? ',' + sy.toFixed(4) : ''})`; };
const show = (e, v) => { e.style.visibility = v ? 'visible' : 'hidden'; };
const linhas = (s) => String(s).split('|');
// entrada em máscara: o texto sobe de dentro da linha
const maskIn = (inner, t, t0, d = 0.38) => { const p = oExp(P(t, t0, d)); inner.style.transform = `translateY(${((1 - p) * 112).toFixed(2)}%)`; };
// carimbo: entra grande e assenta, com tranco
const fit = (e) => {
  if (e._f) return; const c = e.firstElementChild; if (!c) return; const w = c.offsetWidth; if (!w) return;
  const max = e.parentElement.clientWidth - e.offsetLeft - 40;
  if (w > max) c.style.fontSize = (parseFloat(getComputedStyle(c).fontSize) * max / w).toFixed(1) + 'px';
  e._f = 1;
};
const stamp = (e, t, t0, x, y, r = 0, s0 = 1.9) => { if (t < t0) return show(e, false); show(e, true); fit(e); const p = oExp(P(t, t0, 0.22)); const [sx, sy] = shake(t, t0, 14); tf(e, x + sx, y + sy, lerp(s0, 1, p), r); };
// pop com mola
const pop = (e, t, t0, x, y, r = 0, d = 0.42) => { if (t < t0) return show(e, false); show(e, true); fit(e); tf(e, x, y, oBack(P(t, t0, d), 2.2), r); };
const dash = (path, p) => { const L = path.getTotalLength(); path.style.strokeDasharray = `${L} ${L}`; path.style.strokeDashoffset = `${(L * (1 - p)).toFixed(2)}`; };

// grão de papel (uma vez, semente fixa)
const grainURL = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), im = g.createImageData(256, 256), r = mulberry32(42); for (let i = 0; i < im.data.length; i += 4) { const v = r() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); return c.toDataURL(); })();
const grains = [];
const addGrain = (p) => { const g = el(p, '', `background-image:url(${grainURL})`, 'grain'); grains.push(g); };

// ---------- ícones (traço) ----------
const SW = 'fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"';
const ICON = {
  tapete: `<svg viewBox="0 0 100 100" width="100%" height="100%"><g ${SW}><rect x="12" y="34" width="62" height="40" rx="6"/><circle cx="80" cy="54" r="14"/><path d="M80 54h0"/></g></svg>`,
  ecg: `<svg viewBox="0 0 100 100" width="100%" height="100%"><path class="d" ${SW} d="M4 56h18l8-22 10 44 10-58 10 50 8-14h28"/></svg>`,
  dor: `<svg viewBox="0 0 100 100" width="100%" height="100%"><g ${SW}><circle cx="50" cy="20" r="11"/><path d="M50 32v36M50 68l-14 24M50 68l14 24M28 46l22-8 22 8"/></g><g fill="var(--destaque)"><circle cx="34" cy="44" r="7"/><circle cx="58" cy="60" r="6"/><circle cx="66" cy="42" r="5"/></g></svg>`,
  cadeado: `<svg viewBox="0 0 100 100" width="100%" height="100%"><g ${SW}><rect x="20" y="44" width="60" height="46" rx="8"/><path d="M32 44V30a18 18 0 0 1 36 0v14M50 62v10"/></g></svg>`,
  pilula: `<svg viewBox="0 0 100 100" width="100%" height="100%"><g transform="rotate(-35 50 50)"><rect x="14" y="34" width="72" height="32" rx="16" fill="var(--destaque)"/><path d="M50 34h20a16 16 0 0 1 0 32H50z" fill="currentColor"/><rect x="14" y="34" width="72" height="32" rx="16" ${SW}/></g></svg>`,
  lotus: `<svg viewBox="0 0 100 100" width="100%" height="100%"><g ${SW}><path d="M50 18c12 14 12 34 0 50-12-16-12-36 0-50z"/><path d="M50 68c-8-14-22-22-38-22 2 16 16 26 38 22z"/><path d="M50 68c8-14 22-22 38-22-2 16-16 26-38 22z"/><path d="M18 80h64"/></g></svg>`,
  conversa: `<svg viewBox="0 0 100 100" width="100%" height="100%"><g ${SW}><path d="M14 22h48a8 8 0 0 1 8 8v22a8 8 0 0 1-8 8H34l-14 12V60h-6a8 8 0 0 1-8-8V30a8 8 0 0 1 8-8z"/><path d="M76 40h10v34h-6v10l-12-10H44"/></g></svg>`,
  x: `<svg viewBox="0 0 100 100" width="100%" height="100%"><path fill="none" stroke="var(--destaque)" stroke-width="13" stroke-linecap="round" d="M18 18l64 64M82 18L18 82"/></svg>`,
  check: `<svg viewBox="0 0 100 100" width="100%" height="100%"><path fill="none" stroke="currentColor" stroke-width="13" stroke-linecap="round" stroke-linejoin="round" d="M16 54l22 22 46-50"/></svg>`,
  pin: `<svg viewBox="0 0 100 130" width="100%" height="100%"><path d="M50 126C50 126 8 74 8 46a42 42 0 0 1 84 0c0 28-42 80-42 80z" fill="var(--destaque)" stroke="currentColor" stroke-width="7"/><circle cx="50" cy="46" r="15" fill="var(--papel)" stroke="currentColor" stroke-width="7"/></svg>`,
  pessoa: `<svg viewBox="0 0 60 90" width="100%" height="100%"><circle cx="30" cy="18" r="13" fill="currentColor"/><path d="M8 88c0-30 8-50 22-50s22 20 22 50z" fill="currentColor"/></svg>`,
  rew: `<svg viewBox="0 0 120 60" width="100%" height="100%"><path d="M58 4L4 30l54 26zM116 4L62 30l54 26z" fill="currentColor"/></svg>`,
};

// ---------- estrutura ----------
const spk = document.createElement('canvas'); spk.id = 'spk'; spk.width = 1080; spk.height = 1920; film.appendChild(spk);
const g2 = spk.getContext('2d');
const layer = el(film, '', 'width:1080px;height:1920px');
const capEl = el(film, '', 'z-index:10', ''); capEl.id = 'cap';

const PANE = { full: { y: 0, h: 1920 }, top: { y: 0, h: 960 }, bottom: { y: 960, h: 960 }, none: { y: 1920, h: 0 } };
const PANEL = { top: { y: 960, h: 960, lado: 'baixo' }, bottom: { y: 0, h: 960, lado: 'cima' }, none: { y: 0, h: 1920, lado: 'cima' } };
const TR = 0.34;

// ---------- cenas ----------
const SC = {}, SCN_CLS = {};
const def = (id, f, cls = '') => { SC[id] = f; SCN_CLS[id] = cls; };
const kick = (p, txt, x, y, cor = 'currentColor') => el(p, `<span class="kick" style="color:${cor}">${txt}</span>`, `left:${x}px;top:${y}px`);

def('gancho', (o, m) => {
  const L = linhas(C('gancho', 'Ela parou o remédio|e parou o yoga.'));
  const l1 = el(o, `<span class="disp chip" style="font-size:96px;background:var(--tinta);color:var(--creme)">${L[0]}</span>`, 'left:60px;top:190px');
  const l2 = el(o, `<span class="disp chip it" style="font-size:96px;background:var(--destaque);color:var(--tinta)">${L[1] || ''}</span>`, 'left:60px;top:305px');
  const sC = el(o, `<span class="disp chip" style="font-size:104px;background:var(--tinta);color:var(--creme)">${C('carimbo_1', 'COMPLETAMENTE')}</span>`, 'left:50px;top:1270px;transform-origin:50% 50%');
  const sE = el(o, `<span class="disp chip" style="font-size:230px;background:var(--destaque);color:var(--tinta)">${C('carimbo_2', 'ERRADO')}</span>`, 'left:60px;top:1390px;transform-origin:50% 50%');
  return {
    zoom: (t) => (t < m.c ? 1.0 : t < m.e ? 1.12 : 1.24),
    up(t) {
      tf(l1, lerp(-1100, 0, oExp(P(t, 0, 0.45)))); tf(l2, lerp(-1100, 0, oExp(P(t, 0.12, 0.45))));
      stamp(sC, t, m.c, 0, 0, -3); stamp(sE, t, m.e, 0, 0, 2.5, 2.4);
    },
  };
});

const vhs = (o, m, t0) => {
  const bars = el(o, '', 'width:1080px;height:1920px;background:repeating-linear-gradient(0deg,rgba(0,0,0,.22) 0 3px,transparent 3px 7px)');
  const ic = el(o, ICON.rew, 'left:390px;top:780px;width:300px;height:150px;color:var(--creme)');
  const band = el(o, '', 'width:1080px;height:120px;background:rgba(255,248,236,.18)');
  return { filtro: 'saturate(.5) contrast(1.25) brightness(1.05)', vhs: true, zoom: () => 1.04,
    up(t) { const k = Math.floor(t * 30); show(ic, k % 4 < 3); tf(band, 0, (hash(k) * 1800) | 0); tf(bars, 0, (k % 2) * 3); } };
};
def('rew1', vhs);
def('rew2', (o, m) => {
  const v = vhs(o, m);
  const fita = el(o, `<span class="disp chip" style="font-size:110px;background:var(--tinta);color:var(--creme)">${C('fita', 'VOLTA A FITA')}</span>`, 'left:50px;top:1330px');
  return { ...v, up(t) { v.up(t); tf(fita, 0, 0, 1, -2); } };
});

def('intro', (o, m) => ({ zoom: (t) => (t < m.sit ? 1 : 1.1) + (t - o.t0) * 0.006, up() {} }));

def('aula', (p, m) => {
  // ruas ao fundo (desenho fixo, semente fixa)
  const r = mulberry32(7); let ruas = '';
  for (let i = 0; i < 9; i++) { const x = 380 + r() * 700, y = r() * 960, a = r() * Math.PI; ruas += `<path class="d" d="M${x - Math.cos(a) * 900} ${y - Math.sin(a) * 900}L${x + Math.cos(a) * 900} ${y + Math.sin(a) * 900}"/>`; }
  const map = el(p, `<svg width="1080" height="960"><g fill="none" stroke="var(--tinta)" stroke-opacity=".13" stroke-width="22" stroke-linecap="round">${ruas}</g></svg>`);
  const k = kick(p, C('aula_kicker', 'Aula de yoga · hoje'), 80, 70);
  const tl = linhas(C('local', 'Bairro|Lajinha'));
  const t1 = el(p, `<span class="mask"><span class="disp" style="font-size:128px">${tl[0]}</span></span>`, 'left:76px;top:130px');
  const t2 = el(p, `<span class="mask"><span class="disp it" style="font-size:128px">${tl[1] || ''}</span></span>`, 'left:76px;top:250px');
  const pin = el(p, ICON.pin, 'left:760px;top:150px;width:170px;height:221px;transform-origin:50% 100%');
  const bar = el(p, '', 'left:76px;top:392px;height:14px;width:520px;background:var(--destaque);transform-origin:0 50%');
  const N = +C('pessoas', 20);
  const num = el(p, `<span class="disp" style="font-size:230px"></span>`, 'left:70px;top:560px');
  const lbl = el(p, `<span class="kick">pessoas na aula</span>`, 'left:80px;top:800px');
  const ppl = [];
  for (let i = 0; i < N; i++) ppl.push(el(p, ICON.pessoa, `left:${400 + (i % 10) * 60}px;top:${600 + Math.floor(i / 10) * 110}px;width:50px;height:75px;color:${i % 4 === 1 ? 'var(--destaque)' : 'var(--tinta)'};transform-origin:50% 100%`));
  return {
    up(t) {
      map.querySelectorAll('.d').forEach((d, i) => dash(d, oCub(P(t, p.t0 + i * 0.07, 0.9))));
      show(k, t >= m.aula); tf(k, 0, lerp(30, 0, oExp(P(t, m.aula, 0.3))));
      maskIn(t1.firstChild.firstChild, t, m.local - 0.15); maskIn(t2.firstChild.firstChild, t, m.local);
      if (t < m.local - 0.2) show(pin, false); else { show(pin, true); const q = P(t, m.local - 0.2, 0.4); tf(pin, 0, lerp(-520, 0, inQ(cl(q * 1.4))), 1, 0, q < 0.72 ? 1 : 1 - Math.sin((q - 0.72) / 0.28 * Math.PI) * 0.18); }
      tf(bar, 0, 0, oExp(P(t, m.bacana, 0.4)), 0, 1);
      show(num, t >= m.n); num.firstChild.textContent = Math.round(N * oCub(P(t, m.n, 0.7)));
      show(lbl, t >= m.n + 0.2);
      ppl.forEach((e, i) => pop(e, t, m.n + i * 0.035, 0, 0));
    },
  };
}, 'papel');

def('aluna', (o, m) => {
  const q = el(o, `<span class="disp" style="font-size:520px;color:var(--destaque);line-height:1">“</span>`, 'left:40px;top:-40px');
  const tag = el(o, `<span class="disp chip" style="font-size:88px;background:var(--creme);color:var(--tinta)">${C('aluna_tag', 'a aluna')}</span>`, 'left:70px;top:330px');
  return {
    zoom: (t) => (t < m.aluna ? 1 : 1.12) + (t - o.t0) * 0.012,
    up(t) { stamp(tag, t, m.aluna, 0, 0, -3, 1.6); if (t < m.seg) show(q, false); else { show(q, true); tf(q, lerp(-500, 0, oExp(P(t, m.seg, 0.4))), 0); } },
  };
});

def('fala', (p, m) => {
  el(p, `<span class="disp" style="font-size:300px;color:var(--destaque);line-height:1">“</span>`, 'left:40px;top:-40px');
  el(p, `<span class="kick" style="opacity:.7">o que ela me disse</span>`, 'left:240px;top:96px');
  const itens = [
    [m.vir, ICON.tapete, C('fala_1', 'parei de vir'), true],
    [m.ans, ICON.ecg, C('fala_2', 'crise de ansiedade')],
    [m.dor, ICON.dor, C('fala_3', 'muita dor')],
    [m.trav, ICON.cadeado, C('fala_4', 'toda travada')],
    [m.rem, ICON.pilula, C('fala_5', 'parei o remédio'), true],
  ];
  const rows = itens.map(([t0, ic, txt, x], i) => {
    const r = el(p, `<div style="position:absolute;left:0;top:0;width:110px;height:110px;color:var(--creme)">${ic}</div>${x ? `<div style="position:absolute;left:52px;top:52px;width:62px;height:62px">${ICON.x}</div>` : ''}<div class="disp" style="position:absolute;left:150px;top:14px;font-size:80px;white-space:nowrap;color:${i === 4 ? 'var(--destaque)' : 'var(--creme)'}">${txt}</div>`, `left:80px;top:${200 + i * 148}px;width:900px;height:120px`);
    return [t0, r];
  });
  return {
    up(t) {
      rows.forEach(([t0, r], i) => {
        if (t < t0) return show(r, false);
        show(r, true); const q = oBack(P(t, t0, 0.4), 1.6); tf(r, lerp(-140, 0, q), 0); r.style.opacity = i < 4 && t > m.rem ? 0.55 : 1;
        const d = r.querySelector('.d'); if (d) dash(d, cl((t - t0) / 0.6) );
      });
    },
  };
}, 'escuro');

def('opa', (o, m) => {
  const ops = [[m.o1, 110, 380, -9, 150], [m.o2, 520, 600, 7, 185], [m.o3, 150, 860, -4, 225]].map(([t0, x, y, r, s]) =>
    [t0, el(o, `<span class="disp chip" style="font-size:${s}px;background:var(--destaque);color:var(--tinta)">${C('opa', 'OPA')}</span>`, `left:${x}px;top:${y}px;transform-origin:50% 50%`), r]);
  const fita = el(o, `<div style="display:flex;align-items:center;gap:26px"><div style="width:150px;height:75px;color:var(--creme)">${ICON.rew}</div><span class="disp chip" style="font-size:96px;background:var(--tinta);color:var(--creme)">${C('fita', 'VOLTA A FITA')}</span></div>`, 'left:50px;top:1330px;transform-origin:50% 50%');
  return {
    zoom: (t) => (t >= m.fita ? 1.0 : t >= m.o3 ? 1.42 : t >= m.o2 ? 1.27 : t >= m.o1 ? 1.13 : 1),
    up(t) { ops.forEach(([t0, e, r]) => { stamp(e, t, t0, 0, 0, r, 1.8); if (t >= m.fita) show(e, false); }); stamp(fita, t, m.fita, 0, 0, -2, 1.5); },
  };
});

def('como', (o, m) => {
  const L = linhas(C('como', 'COMO É|QUE É?!'));
  const a = el(o, `<span class="disp chip" style="font-size:150px;background:var(--creme);color:var(--tinta)">${L[0]}</span>`, 'left:70px;top:250px;transform-origin:50% 50%');
  const b = el(o, `<span class="disp chip it" style="font-size:150px;background:var(--destaque);color:var(--tinta)">${L[1] || ''}</span>`, 'left:150px;top:410px;transform-origin:50% 50%');
  return { zoom: (t) => 1.16 + (t - o.t0) * 0.03, up(t) { stamp(a, t, m.como, 0, 0, -3, 1.6); stamp(b, t, m.como + 0.32, 0, 0, 2, 1.6); } };
});

def('grafico', (p, m) => {
  kick(p, C('grafico_kicker', 'como ela estava'), 80, 64);
  const X0 = 110, X1 = 990, Y0 = 820, Y1 = 170;
  const pts = [[m.vindo, 0, 0.86], [m.beleza, 0.2, 0.9], [m.mas, 0.32, 0.84], [m.dor, 0.46, 0.66], [m.trav, 0.6, 0.52], [m.ans, 0.74, 0.38], [m.rem, 0.87, 0.18], [m.vir, 1, 0.04]];
  const xy = (q) => [lerp(X0, X1, q[1]), lerp(Y0, Y1, q[2])];
  const d = pts.map((q, i) => (i ? 'L' : 'M') + xy(q).join(' ')).join('');
  el(p, `<svg width="1080" height="960"><path d="M${X0} ${Y0}H${X1 + 20}M${X0} ${Y0}V${Y1 - 30}" stroke="var(--tinta)" stroke-opacity=".3" stroke-width="5" fill="none"/></svg>`);
  el(p, `<span class="kick" style="font-size:28px;opacity:.6">bem-estar</span>`, `left:${X0 + 16}px;top:${Y1 - 40}px`);
  const svg = el(p, `<svg width="1080" height="960"><path class="ln" d="${d}" fill="none" stroke="var(--tinta)" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/></svg>`);
  const ln = svg.querySelector('.ln');
  const segL = []; { const tmp = document.createElementNS('http://www.w3.org/2000/svg', 'path'); svg.firstChild.appendChild(tmp); for (let i = 0; i < pts.length; i++) { tmp.setAttribute('d', pts.slice(0, i + 1).map((q, j) => (j ? 'L' : 'M') + xy(q).join(' ')).join('') + (i ? '' : 'h0.01')); segL.push(tmp.getTotalLength()); } tmp.remove(); }
  const L = ln.getTotalLength();
  const lab = [
    [0, C('grafico_1', 'vindo ao yoga'), -10, -96, true], [3, C('grafico_2', 'muita dor'), 26, -86], [4, C('grafico_3', 'mais travada'), 26, -86],
    [5, C('grafico_4', 'crise de ansiedade'), -480, -110], [6, C('grafico_5', 'parou o remédio'), -560, -120, false, true], [7, C('grafico_6', 'parou o yoga'), -470, -20, false, true],
  ].map(([i, txt, dx, dy, ok, x]) => {
    const [px, py] = xy(pts[i]);
    const dot = el(p, `<div style="width:34px;height:34px;border-radius:50%;background:${x ? 'var(--destaque)' : 'var(--tinta)'}"></div>`, `left:${px - 17}px;top:${py - 17}px`);
    const chip = el(p, `<span class="chip" style="font-weight:800;font-size:46px;background:${x ? 'var(--tinta)' : 'var(--papel)'};color:${x ? 'var(--creme)' : 'var(--tinta)'};border:4px solid var(--tinta)">${ok ? '✓ ' : ''}${txt}</span>`, `left:${px + dx}px;top:${py + dy}px`);
    const xx = x ? el(p, ICON.x, `left:${px - 50}px;top:${py - 50}px;width:100px;height:100px`) : null;
    return [pts[i][0], dot, chip, xx];
  });
  return {
    up(t) {
      let len = 0;
      for (let i = 0; i < pts.length; i++) { if (t < pts[i][0]) break; const nx = i + 1 < pts.length ? pts[i + 1][0] : pts[i][0] + 1; len = lerp(segL[i], segL[i + 1] ?? segL[i], i + 1 < pts.length ? oCub(P(t, pts[i + 1][0] - Math.min(0.55, nx - pts[i][0]), Math.min(0.55, nx - pts[i][0]))) : 0); }
      ln.style.strokeDasharray = `${L} ${L}`; ln.style.strokeDashoffset = (L - len).toFixed(2);
      ln.setAttribute('stroke', t >= m.mas ? 'var(--tinta)' : 'var(--tinta)');
      lab.forEach(([t0, dot, chip, xx]) => { pop(dot, t, t0, 0, 0); pop(chip, t, t0 + 0.06, 0, 0); if (xx) stamp(xx, t, t0, 0, 0, 0, 2.2); });
    },
  };
}, 'papel');

def('errado', (o, m) => {
  const mk = (txt, s, bg, fg, x, y, it = '') => el(o, `<span class="disp chip ${it}" style="font-size:${s}px;background:${bg};color:${fg}">${txt}</span>`, `left:${x}px;top:${y}px;transform-origin:50% 50%`);
  const c1 = mk(C('carimbo_1', 'COMPLETAMENTE'), 104, 'var(--tinta)', 'var(--creme)', 50, 1250);
  const e1 = mk(C('carimbo_2', 'ERRADO'), 210, 'var(--destaque)', 'var(--tinta)', 80, 1380);
  const c2 = mk(C('carimbo_1', 'COMPLETAMENTE'), 126, 'var(--creme)', 'var(--tinta)', 40, 260);
  const e2 = mk(C('carimbo_2', 'ERRADO') + '.', 300, 'var(--destaque)', 'var(--tinta)', 40, 400);
  const j1 = mk('DE JEITO', 150, 'var(--tinta)', 'var(--creme)', 90, 1230, 'it');
  const j2 = mk('NENHUM', 230, 'var(--destaque)', 'var(--tinta)', 90, 1400);
  return {
    filtro: 'saturate(.7) contrast(1.08)',
    zoom: (t) => (t >= m.jeito ? 1.0 : t >= m.e2 ? 1.34 : t >= m.c2 ? 1.22 : t >= m.e1 ? 1.2 : t >= m.c1 ? 1.1 : 1),
    up(t) {
      stamp(c1, t, m.c1, 0, 0, -2); stamp(e1, t, m.e1, 0, 0, 3, 2.4);
      if (t >= m.c2) { tf(c1, 0, 0, 0.9, -2); c1.style.opacity = t >= m.jeito ? 0 : 0.4; tf(e1, 0, 0, 0.9, 3); e1.style.opacity = t >= m.jeito ? 0 : 0.4; }
      else { c1.style.opacity = 1; e1.style.opacity = 1; }
      stamp(c2, t, m.c2, 0, 0, 2); stamp(e2, t, m.e2, 0, 0, -3, 2.6);
      if (t >= m.jeito) { show(c2, false); show(e2, false); }
      stamp(j1, t, m.jeito, 0, 0, -3); stamp(j2, t, m.nenhum, 0, 0, 2, 2.4);
    },
  };
});

def('dado', (p, m) => {
  const card = el(p, '', 'left:60px;top:50px;width:960px;height:630px;overflow:hidden;background:var(--creme);border:5px solid var(--tinta);box-shadow:16px 16px 0 var(--tinta)');
  el(card, `<span class="kick" style="font-size:30px;white-space:nowrap">${C('dado_kicker', 'dado · Organização Mundial da Saúde')}</span>`, 'left:44px;top:36px');
  el(card, '', 'left:44px;top:92px;width:872px;height:5px;background:var(--tinta)');
  const num = el(card, `<span class="disp" style="font-size:250px;letter-spacing:-.03em"></span>`, 'left:34px;top:110px');
  const hl = el(card, '', 'left:44px;top:330px;width:560px;height:30px;background:var(--destaque);transform-origin:0 50%');
  const txt = el(card, `<div style="font-weight:800;font-size:46px;line-height:1.12;width:860px">${C('dado_texto', 'dos brasileiros têm transtorno de ansiedade.<br>A maior taxa do mundo.')}</div>`, 'left:44px;top:370px');
  el(card, `<span style="font-weight:600;font-size:28px;opacity:.65">${C('dado_fonte', 'Fonte: OMS, relatório de 2017')}</span>`, 'left:44px;top:570px');
  const alvo = String(C('dado_numero', '9,3%'));
  const val = parseFloat(alvo.replace(',', '.')), dec = (alvo.split(',')[1] || '').replace(/\D/g, '').length, suf = alvo.replace(/[\d.,]/g, '');
  const pills = [[m.ans, C('pilula_1', 'ansiedade')], [m.dep, C('pilula_2', 'depressão')], [m.psi, C('pilula_3', 'psicológico')]].map(([t0, txt], i) => [t0,
    el(p, `<div style="width:300px;height:110px;border-radius:55px;border:6px solid var(--tinta);overflow:hidden;display:flex"><div style="flex:1;background:var(--destaque)"></div><div style="flex:1;background:var(--tinta)"></div></div><div style="margin-top:14px;font-weight:800;font-size:40px;text-align:center;width:300px">${txt}</div>`, `left:${60 + i * 330}px;top:735px;transform-origin:50% 50%`)]);
  return {
    up(t) {
      const q = oExp(P(t, m.muita - 0.3, 0.5)); tf(card, 0, lerp(-700, 0, q), 1, lerp(-6, 0, q));
      const k = oCub(P(t, m.muita + 0.1, 0.9)); num.firstChild.textContent = (val * k).toFixed(dec).replace('.', ',') + suf;
      tf(hl, 0, 0, oExp(P(t, m.muita + 0.9, 0.4)), 0, 1); maskIn(txt.firstChild, t, m.muita + 0.4);
      pills.forEach(([t0, e], i) => { if (t < t0) return show(e, false); show(e, true); const q = oBack(P(t, t0, 0.45), 1.8); tf(e, lerp(500, 0, q), 0, 1, lerp(30, i % 2 ? 5 : -5, q)); });
    },
  };
}, 'papel');

def('veneno', (p, m) => {
  const vid = el(p, `<svg width="320" height="640" viewBox="0 0 320 640"><g stroke="var(--creme)" stroke-width="9" fill="none" stroke-linejoin="round"><rect x="90" y="20" width="140" height="80" rx="12"/><path d="M60 100h200v40c30 20 40 50 40 80v360a40 40 0 0 1-40 40H60a40 40 0 0 1-40-40V220c0-30 10-60 40-80z"/></g>
    <rect x="40" y="260" width="240" height="250" fill="var(--creme)"/><path d="M160 290l56 98H104z" fill="none" stroke="var(--tinta)" stroke-width="9" stroke-linejoin="round"/><path d="M160 326v30M160 370v2" stroke="var(--tinta)" stroke-width="9" stroke-linecap="round"/>
    <text x="160" y="470" text-anchor="middle" font-family="Fraunces" font-weight="900" font-size="50" fill="var(--tinta)">${C('veneno', 'VENENO?')}</text></svg>`, 'left:60px;top:150px;transform-origin:50% 100%');
  const bub = [[m.b1, C('balao_1', 'Não tem que tomar remédio, não!')], [m.b2, C('balao_2', 'Pelo amor de Deus!')], [m.b3, C('balao_3', 'Eu? Tomar remédio? Nunca!')]].map(([t0, txt], i) => [t0,
    el(p, `<div style="position:relative;background:var(--creme);color:var(--tinta);font-weight:800;font-size:50px;line-height:1.08;padding:22px 30px;border-radius:30px;width:590px">${txt}<div style="position:absolute;left:-26px;top:40px;width:0;height:0;border:22px solid transparent;border-right:30px solid var(--creme)"></div><div class="risco" style="position:absolute;left:18px;right:18px;top:50%;height:10px;background:var(--destaque);transform-origin:0 50%"></div></div>`, `left:${450 - (i % 2) * 20}px;top:${110 + i * 230}px;transform-origin:0 50%`)]);
  const ofen = el(p, `<span class="kick chip" style="background:var(--destaque);color:var(--tinta);font-size:32px">${C('ofendido', 'e ainda se ofende')}</span>`, 'left:640px;top:830px');
  const mito = el(p, `<span class="disp chip" style="font-size:190px;background:var(--destaque);color:var(--tinta)">${C('mito', 'MITO')}</span>`, 'left:40px;top:690px;transform-origin:50% 50%');
  return {
    up(t) {
      if (t < m.veneno) show(vid, false); else { show(vid, true); const q = oBack(P(t, m.veneno, 0.45), 2); tf(vid, 0, lerp(400, 0, q), 1, lerp(-14, -3, q)); }
      bub.forEach(([t0, e]) => { pop(e, t, t0, 0, 0, 0, 0.4); e.querySelector('.risco').style.transform = `scaleX(${oExp(P(t, m.mito + 0.12, 0.3)).toFixed(3)})`; });
      pop(ofen, t, m.ofen, 0, 0, -3);
      stamp(mito, t, m.mito, 0, 0, -9, 2.6);
    },
  };
}, 'escuro');

def('questao', (o, m) => {
  const q = el(o, `<svg width="420" height="640" viewBox="0 0 420 640"><path class="d" d="M70 170C70 70 150 20 220 20c90 0 150 60 150 140 0 120-150 130-150 250v40" fill="none" stroke="var(--destaque)" stroke-width="58" stroke-linecap="round"/><circle class="pt" cx="220" cy="575" r="42" fill="var(--destaque)"/></svg>`, 'left:600px;top:200px');
  const f = el(o, `<span class="disp chip" style="font-size:120px;background:var(--creme);color:var(--tinta)">${C('questao', 'O QUE FAZER?')}</span>`, 'left:60px;top:1240px;transform-origin:50% 50%');
  return {
    zoom: (t) => 1.02 + (t - o.t0) * 0.03,
    up(t) { show(q, t >= m.q); dash(q.querySelector('.d'), oCub(P(t, m.q, 0.7))); q.querySelector('.pt').style.opacity = t >= m.q + 0.6 ? 1 : 0; stamp(f, t, m.fazer, 0, 0, -2, 1.6); },
  };
});

// tripé remédio · yoga · terapia (aparece no plano e volta no resumo)
const tripe = (p, cy, escuro) => {
  const N = [[540, cy - 250], [250, cy + 150], [830, cy + 150]];
  const ed = el(p, `<svg width="1080" height="1920"><g stroke="${escuro ? 'var(--creme)' : 'var(--tinta)'}" stroke-width="8" stroke-linecap="round" fill="none">${[[0, 1], [1, 2], [2, 0]].map(([a, b]) => `<path class="d" d="M${N[a][0]} ${N[a][1]}L${N[b][0]} ${N[b][1]}"/>`).join('')}</g></svg>`);
  const names = [C('plano_1', 'remédio'), C('plano_2', 'yoga'), C('plano_3', 'terapia')];
  const icons = [ICON.pilula, ICON.lotus, ICON.conversa];
  const nodes = N.map(([x, y], i) => {
    const n = el(p, `<div class="c" style="width:210px;height:210px;border-radius:50%;border:8px solid ${escuro ? 'var(--creme)' : 'var(--tinta)'};background:${escuro ? 'var(--floresta)' : 'var(--papel)'};display:flex;align-items:center;justify-content:center;color:${escuro ? 'var(--creme)' : 'var(--tinta)'}"><div style="width:120px;height:120px">${icons[i]}</div></div>
      <div class="ok" style="position:absolute;right:-6px;top:-6px;width:74px;height:74px;border-radius:50%;background:var(--destaque);color:var(--tinta);padding:14px">${ICON.check}</div>
      <div class="disp" style="position:absolute;left:50%;top:224px;transform:translateX(-50%);font-size:64px;white-space:nowrap;color:${escuro ? 'var(--creme)' : 'var(--tinta)'}">${names[i]}</div>`, `left:${x - 105}px;top:${y - 105}px;width:210px;height:210px;transform-origin:50% 50%`);
    return n;
  });
  return { N, ed, nodes };
};

def('plano', (p, m) => {
  kick(p, C('plano_kicker', 'o plano'), 80, 60);
  const tp = tripe(p, 450, false);
  const nota = el(p, `<span class="chip" style="font-weight:800;font-size:36px;line-height:1.15;background:var(--tinta);color:var(--creme);white-space:normal;width:330px">${linhas(C('plano_nota', 'sem parar por|conta própria')).join('<br>')}</span>`, 'left:60px;top:150px;transform-origin:100% 50%');
  const nao = el(p, `<div style="position:relative;background:var(--creme);border:5px solid var(--tinta);font-weight:800;font-size:38px;padding:14px 24px;border-radius:24px">${C('plano_nao', '“não tô fazendo”')}<div class="risco" style="position:absolute;left:14px;right:14px;top:46%;height:9px;background:var(--destaque);transform-origin:0 50%"></div></div>`, 'left:670px;top:120px;transform-origin:50% 100%');
  const juntos = el(p, `<span class="disp it" style="display:block;font-size:70px;color:var(--tinta)">${C('juntos', 'juntos')}</span>`, 'left:0;top:450px;width:1080px;text-align:center;overflow:hidden');
  const marks = [[m.p1, m.p1ok], [m.p2, m.p2ok], [m.p3, m.proc]];
  return {
    up(t) {
      tp.nodes.forEach((n, i) => { pop(n, t, marks[i][0], 0, 0, 0, 0.5); const ok = n.querySelector('.ok'); if (t < marks[i][1]) ok.style.transform = 'scale(0)'; else ok.style.transform = `scale(${oBack(P(t, marks[i][1], 0.35), 2.4).toFixed(3)})`; });
      tp.ed.querySelectorAll('.d').forEach((d, i) => dash(d, oCub(P(t, m.tri + i * 0.18, 0.4))));
      if (t < m.p1sub) show(nota, false); else { show(nota, true); tf(nota, 0, 0, oBack(P(t, m.p1sub, 0.4), 1.8), -2); }
      if (t >= m.p3) show(nota, false);
      pop(nao, t, m.nao, 0, 0, 2); nao.querySelector('.risco').style.transform = `scaleX(${oExp(P(t, m.proc, 0.3)).toFixed(3)})`;
      if (t < m.tri + 0.3) show(juntos, false); else { show(juntos, true); maskIn(juntos.firstChild, t, m.tri + 0.3); }
    },
  };
}, 'papel');

def('crise', (o, m) => {
  const L = [[m.c, C('crise_1', 'em crise')], [m.trav, C('crise_2', 'travada')], [m.dor, C('crise_3', 'cheia de dor')], [m.chor, C('crise_4', 'chorando')]];
  const rows = L.map(([t0, txt], i) => [t0, el(o, `<span class="disp chip it" style="font-size:108px;background:${i === 3 ? 'var(--destaque)' : 'var(--tinta)'};color:${i === 3 ? 'var(--tinta)' : 'var(--creme)'}">${txt}</span>`, `left:${70 + (i % 2) * 90}px;top:${1130 + i * 132}px;transform-origin:50% 50%`)]);
  const sem = el(o, `<span class="disp chip" style="font-size:96px;background:var(--creme);color:var(--tinta)">${C('crise_5', 'sem parar')}</span>`, 'left:560px;top:230px;transform-origin:50% 50%');
  return {
    filtro: 'saturate(.2) brightness(.9) contrast(1.05)',
    zoom: (t) => 1.0 + (t - o.t0) * 0.022 + (t >= m.acont ? 0.12 : 0),
    up(t) {
      rows.forEach(([t0, e], i) => { if (t < t0) return show(e, false); show(e, true); const q = P(t, t0, 0.32); const y = q < 1 ? lerp(-260, 0, inQ(q)) : 0; const [sx, sy] = shake(t, t0 + 0.32, 10, 0.25); tf(e, sx, y + sy, 1, i % 2 ? 2 : -2); e.style.opacity = t >= m.sem - 0.05 ? 0 : 1; });
      stamp(sem, t, m.sem, 0, 0, 4, 1.6); if (t >= m.acont) show(sem, false);
    },
  };
});

def('urgente', (p, m) => {
  const card = el(p, '', 'left:90px;top:70px;width:900px;height:820px;background:var(--creme);color:var(--tinta);transform-origin:50% 50%');
  el(card, `<span class="disp" style="font-size:170px">℞</span>`, 'left:46px;top:20px');
  el(card, `<div style="font-weight:700;font-size:38px;line-height:1.5">${C('receita_paciente', 'Paciente: em crise, travada, com dor')}<br>Prescrição:</div>`, 'left:56px;top:230px');
  el(card, '', 'left:56px;top:216px;width:788px;height:4px;background:var(--tinta);opacity:.4');
  const yoga = el(card, `<span class="mask"><span class="disp" style="font-size:230px;letter-spacing:-.02em">${C('receita', 'YOGA')}</span></span>`, 'left:46px;top:350px');
  const urg = el(card, `<span class="disp" style="display:inline-block;font-size:110px;color:var(--destaque);border:10px solid var(--destaque);padding:4px 26px;border-radius:12px">${C('urgente', 'URGENTE')}</span>`, 'left:260px;top:600px;transform-origin:50% 50%');
  const ext = String(C('extravasar', 'EXTRAVASAR'));
  const word = el(p, [...ext].map((ch) => `<span class="disp l" style="display:inline-block;font-size:142px;color:var(--destaque)">${ch}</span>`).join(''), 'left:0;top:360px;width:1080px;text-align:center;white-space:nowrap');
  const ls = [...word.querySelectorAll('.l')];
  return {
    up(t) {
      const q = oExp(P(t, p.t0 + 0.15, 0.45)); const out = inQ(P(t, m.ext - 0.05, 0.3));
      tf(card, 0, lerp(900, 0, q) + out * 1000, 1, lerp(8, -2, q) + out * 10);
      maskIn(yoga.firstChild.firstChild, t, p.t0 + 0.4); stamp(urg, t, m.urg, 0, 0, -8, 2.4);
      if (t < m.ext) return show(word, false);
      show(word, true);
      // as letras saem do centro e se espalham até transbordar a tela
      const k = oExp(P(t, m.ext, 0.45)), sp = lerp(0.15, 1, k) + inQ(P(t, m.ext + 0.35, 0.5)) * 0.55;
      ls.forEach((e, i) => { const cx = e.offsetLeft + e.offsetWidth / 2 - 540; tf(e, cx * (sp - 1), (hash(i + 3) - 0.5) * 70 * (sp - 1), lerp(0.4, 1, k) * (1 + (sp - 1) * 0.6), (hash(i) - 0.5) * 30 * (sp - 1)); });
    },
  };
}, 'escuro');

def('carga', (p, m) => {
  kick(p, C('carga_kicker', 'botar pra fora'), 80, 60);
  const fig = el(p, `<svg width="300" height="300" viewBox="0 0 300 300"><g fill="none" stroke="var(--tinta)" stroke-width="12" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="150" cy="52" r="34"/><path d="M150 90v100"/><path class="b1" d="M150 120L92 176L120 204"/><path class="b2" d="M150 120L208 176L180 204"/><path d="M58 246c40-40 144-40 184 0M58 246h184"/></g></svg>`, 'left:390px;top:640px;width:300px;height:300px;transform-origin:50% 100%');
  const armsUp = ['M150 120L100 70L90 10', 'M150 120L200 70L210 10'], armsDn = ['M150 120L92 176L120 204', 'M150 120L208 176L180 204'];
  const blocks = [[m.emo, C('carga_1', 'EMOCIONAL'), 560, 0], [m.men, C('carga_2', 'MENTAL'), 470, 1], [m.cor, C('carga_3', 'CORPORAL'), 520, 2]].map(([t0, txt, w, i]) => [t0,
    el(p, `<div class="disp" style="width:${w}px;height:118px;background:var(--tinta);color:var(--creme);display:flex;align-items:center;justify-content:center;font-size:66px">${txt}</div>`, `left:${540 - w / 2 + (i - 1) * 24}px;top:${520 - i * 126}px;transform-origin:50% 100%`), i]);
  const leve = el(p, `<span class="disp it" style="font-size:90px;color:var(--tinta)">${C('carga_leve', 'leveza')}</span>`, 'left:80px;top:430px');
  return {
    up(t) {
      let press = 0;
      blocks.forEach(([t0, e, i]) => {
        if (t < t0 - 0.3) return show(e, false);
        show(e, true);
        const q = P(t, t0 - 0.3, 0.3), y = q < 1 ? lerp(-900, 0, inQ(q)) : 0;
        const fly = oCub(P(t, m.tirar + i * 0.1, 0.7));
        const [sx, sy] = shake(t, t0, 8, 0.25);
        tf(e, sx + fly * (i - 1) * 260, y + sy - fly * 1200, 1, (i - 1) * 3 + fly * (i - 1) * 30);
        if (t >= t0 && fly < 0.2) press += 1;
      });
      const up = oBack(P(t, m.tirar + 0.15, 0.5), 1.6);
      const sq = t < m.tirar ? 1 - press * 0.05 : lerp(1 - press * 0.05, 1.06, up);
      tf(fig, 0, 0, 1, 0, sq);
      fig.querySelector('.b1').setAttribute('d', up > 0.5 ? armsUp[0] : armsDn[0]);
      fig.querySelector('.b2').setAttribute('d', up > 0.5 ? armsUp[1] : armsDn[1]);
      if (t < m.tirar + 0.45) show(leve, false); else { show(leve, true); leve.style.overflow = 'hidden'; maskIn(leve.firstChild, t, m.tirar + 0.45); }
    },
  };
}, 'papel');

def('presa', (p, m) => {
  const r = mulberry32(11); let d = 'M300 380';
  for (let i = 0; i < 14; i++) { const a = r() * 6.28, b = r() * 6.28, R1 = 150 + r() * 210, R2 = 150 + r() * 210, R3 = 90 + r() * 190; d += `C${540 + Math.cos(a) * R1} ${380 + Math.sin(a) * R1 * 0.85} ${540 + Math.cos(b) * R2} ${380 + Math.sin(b) * R2 * 0.85} ${540 + Math.cos(a + b) * R3} ${380 + Math.sin(a + b) * R3 * 0.85}`; }
  const knot = el(p, `<svg width="1080" height="760"><path class="d" d="${d}" fill="none" stroke="var(--creme)" stroke-width="9" stroke-linecap="round"/></svg>`, 'width:1080px;height:760px;transform-origin:540px 380px');
  const lock = el(p, `<div style="width:200px;height:200px;border-radius:50%;background:var(--floresta);padding:26px;color:var(--destaque)">${ICON.cadeado}</div>`, 'left:440px;top:280px;transform-origin:50% 50%');
  const txt = el(p, `<span class="mask"><span class="disp it" style="font-size:110px;color:var(--creme)">${C('presa', 'emoção presa')}</span></span>`, 'left:0;top:760px;width:1080px;text-align:center');
  return {
    up(t) {
      const path = knot.querySelector('.d'); dash(path, oCub(P(t, p.t0, 1.6)));
      const tight = oCub(P(t, m.trav, 0.6)); const [sx, sy] = shake(t, m.ans, 16, 0.6);
      tf(knot, sx, sy, lerp(1.3, 1.02, tight)); path.setAttribute('stroke-width', (9 + tight * 7).toFixed(1));
      stamp(lock, t, m.presa - 0.15, 0, 0, -6, 2.4);
      maskIn(txt.firstChild.firstChild, t, m.presa);
    },
  };
}, 'escuro');

def('sessao', (p, m) => {
  kick(p, C('sessao_kicker', 'no psicólogo'), 80, 60);
  const cad = (flip) => `<svg width="230" height="230" viewBox="0 0 100 100" style="transform:scaleX(${flip})"><g fill="none" stroke="var(--tinta)" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"><path d="M22 30h40a6 6 0 0 1 6 6v26H22z"/><path d="M14 50h8v22h56V50h8v30H14z"/><path d="M22 80v12M78 80v12"/></g></svg>`;
  const c1 = el(p, cad(1), 'left:110px;top:330px;transform-origin:50% 100%');
  const c2 = el(p, cad(-1), 'left:740px;top:330px;transform-origin:50% 100%');
  const ps = [el(p, ICON.pessoa, 'left:190px;top:250px;width:80px;height:120px;color:var(--tinta)'), el(p, ICON.pessoa, 'left:810px;top:250px;width:80px;height:120px;color:var(--destaque)')];
  const bal = el(p, `<div style="position:relative;background:var(--creme);border:6px solid var(--tinta);border-radius:40px;width:300px;height:130px;display:flex;align-items:center;justify-content:center;gap:26px">${[0, 1, 2].map(() => '<div class="dt" style="width:30px;height:30px;border-radius:50%;background:var(--tinta)"></div>').join('')}</div>`, 'left:600px;top:90px;transform-origin:80% 100%');
  const barLbl = el(p, `<span class="kick" style="font-size:32px">${C('sessao_barra', 'aproveitamento da sessão')}</span>`, 'left:80px;top:686px');
  const barBox = el(p, '<div class="f" style="height:100%;width:100%;background:var(--destaque);transform-origin:0 50%"></div>', 'left:80px;top:740px;width:920px;height:70px;border:6px solid var(--tinta);overflow:hidden');
  const pct = el(p, '<span class="disp" style="font-size:90px"></span>', 'left:80px;top:830px');
  const qm = el(p, `<span class="disp chip" style="font-size:130px;background:var(--tinta);color:var(--creme)">?</span>`, 'left:860px;top:640px;transform-origin:50% 50%');
  const alvo = +C('sessao_pct', 15) / 100;
  return {
    up(t) {
      pop(c1, t, m.psi - 0.1, 0, 0); pop(c2, t, m.psi + 0.05, 0, 0); pop(ps[0], t, m.psi + 0.1, 0, 0); pop(ps[1], t, m.psi + 0.25, 0, 0);
      pop(bal, t, m.conv, 0, 0, 0, 0.4);
      bal.querySelectorAll('.dt').forEach((d, i) => { d.style.transform = `translateY(${(Math.sin((t - m.conv) * 7 - i * 0.9) * 10 * (t > m.conv ? 1 : 0)).toFixed(2)}px)`; });
      const show2 = t >= m.sess - 0.4; show(barBox, show2); show(pct, show2); show(barLbl, show2);
      const f = oCub(P(t, m.sess - 0.3, 1.1)) * alvo + (t > m.sess + 0.8 ? Math.sin((t - m.sess) * 9) * 0.006 : 0);
      barBox.firstChild.style.transform = `scaleX(${Math.max(0, f).toFixed(4)})`; pct.firstChild.textContent = Math.round(f * 100) + '%';
      stamp(qm, t, m.prov, 0, 0, 6, 2);
    },
  };
}, 'papel');

def('resumo', (p) => {
  const tp = tripe(p, 700, true);
  const L = linhas(C('resumo', 'Remédio, yoga e terapia.|Um não substitui o outro.'));
  const l1 = el(p, `<span class="mask"><span class="disp" style="font-size:78px;color:var(--creme)">${L[0]}</span></span>`, 'left:0;top:1240px;width:1080px;text-align:center');
  const l2 = el(p, `<span class="mask"><span class="disp it" style="font-size:78px;color:var(--destaque)">${L[1] || ''}</span></span>`, 'left:0;top:1340px;width:1080px;text-align:center');
  return {
    up(t) {
      const t0 = p.t0 + 0.2;
      tp.nodes.forEach((n, i) => { pop(n, t, t0 + i * 0.16, 0, 0, 0, 0.5); n.querySelector('.ok').style.transform = `scale(${oBack(P(t, t0 + 0.9 + i * 0.12, 0.35), 2.4).toFixed(3)})`; });
      tp.ed.querySelectorAll('.d').forEach((d, i) => dash(d, oCub(P(t, t0 + 0.5 + i * 0.12, 0.4))));
      maskIn(l1.firstChild.firstChild, t, t0 + 1.2); maskIn(l2.firstChild.firstChild, t, t0 + 1.7);
    },
  };
}, 'escuro cheio');

def('marca', (p) => {
  const lot = el(p, `<svg width="520" height="420" viewBox="0 0 100 80"><g fill="none" stroke="var(--tinta)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
    <path class="d" d="M50 6c10 12 10 30 0 46-10-16-10-34 0-46z"/><path class="d" d="M50 52c-6-12-18-20-32-20 2 14 14 22 32 20z"/><path class="d" d="M50 52c6-12 18-20 32-20-2 14-14 22-32 20z"/>
    <path class="d" d="M50 52C42 40 26 34 6 38c6 12 22 18 44 14z"/><path class="d" d="M50 52c8-12 24-18 44-14-6 12-22 18-44 14z"/><path class="d" d="M14 66c12-6 24-6 36 0s24 6 36 0"/></g></svg>`, 'left:280px;top:240px');
  const sol = el(p, '<div style="width:150px;height:150px;border-radius:50%;background:var(--destaque)"></div>', 'left:465px;top:150px;transform-origin:50% 50%');
  const nm = linhas(C('marca_nome', 'Natureza|em Cura'));
  const n1 = el(p, `<span class="mask" style="padding-bottom:.08em"><span class="disp" style="font-size:180px;color:var(--tinta)">${nm[0]}</span></span>`, 'left:0;top:720px;width:1080px;text-align:center');
  const n2 = el(p, `<span class="mask" style="padding-bottom:.12em"><span class="disp it" style="font-size:180px;color:var(--tinta)">${nm[1] || ''}</span></span>`, 'left:0;top:890px;width:1080px;text-align:center');
  const sw = el(p, `<svg width="620" height="60" viewBox="0 0 620 60"><path class="d" d="M10 40C150 10 330 8 610 30" fill="none" stroke="var(--destaque)" stroke-width="18" stroke-linecap="round"/></svg>`, 'left:230px;top:1075px');
  const sub = el(p, `<span class="mask"><span style="font-weight:700;font-size:50px;color:var(--tinta)">${C('marca_sub', 'Yoga & terapias complementares')}</span></span>`, 'left:0;top:1170px;width:1080px;text-align:center');
  const cta = el(p, `<span class="chip" style="font-weight:800;font-size:52px;background:var(--tinta);color:var(--creme);padding:.4em .8em;border-radius:60px">${C('cta', 'Venha praticar com a gente')}</span>`, 'left:0;top:1330px;width:1080px;text-align:center;transform-origin:50% 50%');
  const ct = C('contato', '');
  const cont = el(p, ct ? `<span style="font-weight:800;font-size:50px;color:var(--tinta)">${ct}</span>` : '', 'left:0;top:1490px;width:1080px;text-align:center');
  el(p, `<div style="font-weight:600;font-size:30px;line-height:1.3;color:var(--tinta);opacity:.62;width:880px;margin:0 auto;text-align:center">${C('aviso', 'Conteúdo informativo. Não interrompa nenhum tratamento sem orientação médica.')}</div>`, 'left:0;top:1740px;width:1080px');
  return {
    up(t) {
      const t0 = p.t0 + 0.3;
      lot.querySelectorAll('.d').forEach((d, i) => dash(d, oCub(P(t, t0 + i * 0.1, 0.9))));
      tf(sol, 0, lerp(160, 0, oCub(P(t, t0 + 0.3, 1.4))), oBack(P(t, t0 + 0.3, 0.6), 1.4));
      maskIn(n1.firstChild.firstChild, t, t0 + 0.7, 0.5); maskIn(n2.firstChild.firstChild, t, t0 + 0.95, 0.5);
      dash(sw.querySelector('.d'), oCub(P(t, t0 + 1.35, 0.5)));
      maskIn(sub.firstChild.firstChild, t, t0 + 1.6);
      pop(cta, t, t0 + 2.2, 0, 0, 0, 0.5); pop(cont, t, t0 + 2.5, 0, 0);
    },
  };
}, 'cheio');

// ---------- montagem das cenas ----------
const SCN = R.cenas.map((s, i) => {
  const f = SC[s.id];
  let host;
  if (s.layout === 'top' || s.layout === 'bottom' || s.layout === 'none') {
    host = el(layer, '', '', 'panel ' + (SCN_CLS[s.id] || ''));
    addGrain(host);
  } else host = el(layer, '', '', 'ov');
  host.t0 = s.t0; host.t1 = s.t1;
  const api = f ? f(host, s.m) : { up() {} };
  return { ...s, host, api, i, pan: !!PANEL[s.layout] };
});
const jumps = T.cuts.filter((c) => c.tipo === 'jump' || c.tipo === 'trecho').map((c) => c.t);

// ---------- legendas ----------
const DEST = new Set(String(C('destaques', 'remedio,ansiedade,dor,travada,errado,veneno,yoga,urgente,extravasar,carga,psicologico,crise,presa,proveitosa,depressao,chorando,fita,ofendido,tratamento')).split(',').map((s) => s.trim()));
const nrm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
const grupos = [];
{
  let g = [];
  const fecha = () => { if (g.length) grupos.push(g); g = []; };
  T.words.forEach((w, i) => {
    const prev = T.words[i - 1];
    if (g.length && (g.length >= 3 || /[.,?!]$/.test(prev.w) || w.s - prev.e > 0.45 || g.map((x) => x.w).join(' ').length + w.w.length > 20)) fecha();
    g.push(w);
  });
  fecha();
}
const capOn = String(C('legendas', true)) !== 'false';
const capSize = +C('tamanho_legenda', 70);
function legenda(t, paneH) {
  const nocap = R.nocap.some(([a, b]) => t >= a && t < b);
  let gi = -1;
  for (let i = 0; i < grupos.length; i++) { if (grupos[i][0].s <= t + 0.02) gi = i; else break; }
  const g = grupos[gi];
  if (!capOn || nocap || !g || t > g.at(-1).e + 0.6 || paneH === 0) { capEl.innerHTML = ''; return; }
  const key = gi + ':' + g.findIndex((w, k) => t >= w.s && (k + 1 >= g.length || t < g[k + 1].s));
  capEl.innerHTML = `<div class="g" style="font-size:${capSize}px">${g.map((w, k) => { const on = t >= w.s && (k + 1 >= g.length || t < g[k + 1].s); const n = nrm(w.w); return `<span class="w${on ? ' on' : ''}${DEST.has(n) ? ' k' : ''}">${w.w.replace(/[.,]$/, '')}</span>`; }).join('')}</div>`;
  const q = oBack(P(t, g[0].s, 0.16), 2);
  const y = paneH >= 1900 ? 1500 : 960 - capSize * 0.62;
  capEl.style.transform = `translate(0px,${y}px) scale(${lerp(0.86, 1, q).toFixed(3)})`;
  capEl.style.transformOrigin = '540px 40px';
}

// ---------- fala (vídeo) ----------
const img = new Image();
let imgIdx = -1;
async function frame(i) {
  if (i === imgIdx) return;
  img.src = `assets/frames/f${String(i).padStart(5, '0')}.jpg`;
  await img.decode();
  imgIdx = i;
}
function desenhaFala(t, pane, sc, filtro, vhsOn) {
  g2.clearRect(0, 0, 1080, 1920);
  if (pane.h <= 0 || pane.y >= 1920) return;
  const half = cl((1920 - pane.h) / 960);
  // zoom: base da cena + alternância a cada jump cut (esconde o pulo) + metade tem rosto maior
  let k = 0; for (const c of jumps) if (c <= t && c > sc.t0) k++;
  const z = (sc.api.zoom ? sc.api.zoom(t) : 1) * (k % 2 ? 1.07 : 1) * lerp(1, 1.1, half);
  const s = 1.5 * z, dw = 720 * s, dh = 1280 * s;
  const fy = lerp(0.5, 0.43, half), fx = 0.5;
  let dx = 540 - fx * dw, dy = pane.y + pane.h / 2 - fy * dh;
  dx = cl(dx, 1080 - dw, 0); dy = cl(dy, pane.y + pane.h - dh, pane.y);
  g2.save(); g2.beginPath(); g2.rect(0, pane.y, 1080, pane.h); g2.clip();
  g2.filter = filtro || 'none';
  if (vhsOn) {
    // faixas deslocadas, estilo fita rebobinando
    const n = 24, hh = dh / n, k2 = Math.floor(t * 30);
    for (let i = 0; i < n; i++) { const off = (hash(k2 * 31 + i) - 0.5) * 60 * (hash(i + k2) > 0.6 ? 1 : 0.2); g2.drawImage(img, 0, (i * 1280) / n, 720, 1280 / n, dx + off, dy + i * hh, dw, hh + 1); }
  } else g2.drawImage(img, dx, dy, dw, dh);
  g2.restore();
}

// ---------- seek ----------
function cenaEm(t) { let i = 0; while (i + 1 < SCN.length && SCN[i + 1].t0 <= t) i++; return i; }
const rectMix = (a, b, e) => ({ y: lerp(a.y, b.y, e), h: lerp(a.h, b.h, e) });
window.seek = async (t) => {
  t = cl(t, 0, DUR - 1e-4);
  const ci = cenaEm(t), sc = SCN[ci], pv = SCN[ci - 1];
  const e = pv ? ioCub(P(t, sc.t0, TR)) : 1;
  const paneA = pv ? PANE[pv.layout] : PANE[sc.layout], paneB = PANE[sc.layout];
  const pane = rectMix(paneA, paneB, e);
  // posição dos painéis: sempre encostados no rosto
  const lugar = (s, sendo) => {
    const pn = PANEL[s.layout];
    if (s.layout === 'none' && sendo === 'novo' && pv && pv.layout === 'none') return lerp(1920, 0, e);
    if (s.layout === 'none' && sendo === 'velho' && sc.layout === 'none') return 0;
    return pn.lado === 'cima' ? pane.y - pn.h : pane.y + pane.h;
  };
  for (const s of SCN) {
    const atual = s === sc, velho = s === pv && e < 1;
    const vis = atual || (velho && s.pan);
    s.host.style.display = vis ? 'block' : 'none';
    if (!vis) continue;
    if (s.pan) s.host.style.transform = `translateY(${lugar(s, atual ? 'novo' : 'velho').toFixed(2)}px)`;
    s.host.style.zIndex = atual ? 2 : 1;
    s.api.up(t);
  }
  for (const g of grains) g.style.backgroundPosition = `${(hash(Math.floor(t * 15)) * 256) | 0}px ${(hash(Math.floor(t * 15) + 0.3) * 256) | 0}px`;
  // fala: frame do corte (depois da fala, o último)
  const fi = Math.min(T.frames - 1, Math.floor(t * 30 + 1e-6));
  if (pane.h > 0 && pane.y < 1920) await frame(fi);
  desenhaFala(t, pane, sc, sc.api.filtro, sc.api.vhs);
  legenda(t, pane.y >= 1920 ? 0 : pane.h);
};

window.ready = (async () => {
  await Promise.all([['900', 'normal', 'Fraunces'], ['900', 'italic', 'Fraunces'], ['600', 'normal', 'Inter Tight'], ['700', 'normal', 'Inter Tight'], ['800', 'normal', 'Inter Tight'], ['900', 'normal', 'Inter Tight']]
    .map(([w, s, f]) => document.fonts.load(`${s} ${w} 80px "${f}"`, 'ÁÉáé℞“')));
  await document.fonts.ready;
  await window.seek(0);
})();

// prévia: /?play toca em tempo real (sem som)
if (location.search.includes('play')) {
  const t0 = performance.now();
  const loop = async () => { await window.seek(((performance.now() - t0) / 1000) % DUR); requestAnimationFrame(loop); };
  document.addEventListener('click', loop, { once: true });
}
