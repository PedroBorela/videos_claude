import {
  C, mulberry32, sprite, penLoop, penArrow, penUnder, zigzag, brush, inkBlob, sparkle, selBox, slashes, dots, thermal, smooth as smoothPath,
} from './lib.js';

// Estúdio controls (estudio.json -> window.CONTROLES); the in-code values are the defaults,
// so the carousel renders the same with or without them.
const CTRL = window.CONTROLES || {};
const K = (k, d) => (CTRL[k] ?? d);
if (CTRL.corDestaque) { C.red = CTRL.corDestaque; document.documentElement.style.setProperty('--red', CTRL.corDestaque); }
const FILM = !!window.__FILM;

// ---------- small builders ----------
const at = (x, y, html, extra = '', attrs = '') => `<div ${attrs} style="left:${x}px;top:${y}px;${extra}">${html}</div>`;
const rot = (x, y, deg, html, extra = '', attrs = '') => at(x, y, html, `transform:rotate(${deg}deg);${extra}`, `${attrs} data-r="${deg}"`);
const hud = (lit) =>
  `<div class="hud">${[0, 1, 2].map((i) => sprite('coin', 4, { dim: i >= lit })).join('')}<span class="lbl">efeito ${lit} de 3</span></div>`;
const finish = () => `<svg class="fiber"><rect width="100%" height="100%" filter="url(#fiberF)"/></svg><div class="vig"></div><svg class="grain"><rect width="100%" height="100%" filter="url(#grainF)"/></svg>`;
const ov = (id) => `<svg class="ov" id="${id}" viewBox="0 0 1080 1350"></svg>`;
// one mask per line, so film.js can raise each line out of its own box
const lines = (arr, id) => arr.map((t, i) => `<span class="lm"><span class="li" id="${id}${i}">${t}</span></span>`).join('');
// overlay group the film can draw / pop on its own
const G = (id, s, attrs = '') => `<g id="${id}" ${attrs}>${s}</g>`;
// pen-drawn reveal for strokes that are filled or dashed (brush, dotted path): a solid mask stroke traced in film mode
const maskTrace = (id, d, w) => (FILM ? `<mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="1080" height="1350"><path class="trace" d="${d}" fill="none" stroke="#fff" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/></mask>` : '');
const masked = (id) => (FILM ? `mask="url(#${id})"` : '');

// minimal JS highlighter; ⟨id:...⟩ wraps a span we can find later for pen marks
function hl(src) {
  const tok = /("[^"]*")|((?<![\w$])\d*\.?\d+)|(\b(?:const|let)\b)|([A-Za-z_$][\w$]*)(?=\s*:(?!:))|([A-Za-z_$][\w$]*)(?=\()|(=>)|([{}()[\];,.:=*/+-]+)|(\s+)|([A-Za-z_$][\w$]*)/g;
  const paint = (s) => s.replace(tok, (m, str, num, kw, key, fn, arr, p, ws, id) => {
    if (str) return `<span class="s">${m}</span>`;
    if (num) return `<span class="n">${m}</span>`;
    if (kw || arr) return `<span class="kw">${m}</span>`;
    if (key) return `<span class="key">${m}</span>`;
    if (fn) return `<span class="fn">${m}</span>`;
    if (p) return `<span class="p">${m}</span>`;
    return m;
  });
  return src.split('\n').map((line, i) => {
    const parts = line.split(/(⟨\w+:|⟩)/);
    const out = parts.map((pt) => (pt.startsWith('⟨') ? `<span id="${pt.slice(1, -1)}">` : pt === '⟩' ? '</span>' : paint(pt))).join('');
    const n = parts.filter((pt) => !pt.startsWith('⟨') && pt !== '⟩').join('').length;
    return `<span class="cl" data-n="${n}"><span class="ln">${i + 1}</span>${out}</span>`;
  }).join('');
}

function codeCard(id, src, { left = 48, top = 420, width = 984, fs = 30, lh = 1.78, tilt = -0.5, padX = 40, padY = 34 } = {}) {
  const lines = src.split('\n').length;
  const h = Math.round(lines * fs * lh + padY * 2);
  return {
    h,
    html:
      rot(left, top, tilt, `<div class="code" style="font-size:${fs}px;line-height:${lh};padding:${padY}px ${padX}px">${hl(src)}</div><i class="caret" id="${id}c" style="font-size:${fs}px"></i>`,
        `width:${width}px;height:${h}px`, `class="card" id="${id}" data-fs="${fs}" data-lh="${lh}" data-px="${padX}" data-py="${padY}"`) +
      rot(left - 30, top - 22, -9, '', 'width:170px;height:46px', `class="tape" id="${id}t1"`) +
      rot(left + width - 140, top - 20, 7, '', 'width:170px;height:46px', `class="tape" id="${id}t2"`),
  };
}

const letters = (word, seed, amp = 5, lift = 9) => {
  const R = mulberry32(seed);
  return [...word].map((ch) => {
    const y = ((R() - 0.5) * lift * 2).toFixed(1), r = ((R() - 0.5) * amp * 2).toFixed(1);
    return `<span class="lt" data-y="${y}" data-r="${r}" style="display:inline-block;transform:translateY(${y}px) rotate(${r}deg)">${ch}</span>`;
  }).join('');
};

// ---------- slides ----------
export const S = [];

// 1 — hook: the cover
S.push({
  cls: 'paper',
  html: `
  <h1 class="hero" id="hero1" style="left:58px;top:92px">${lines([K('capaLinha1', 'seu site'), K('capaLinha2', 'parece'), `<span id="w1">${K('capaLinha3', 'barato.')}<i class="bl" id="b1"></i></span>`], 'h1l')}</h1>
  ${rot(708, 300, -11, `<div style="position:relative">${sprite('tag', 9)}<span class="mono" style="position:absolute;left:84px;top:15px;font-size:36px;font-weight:700;color:${C.red}">${K('capaPreco', 'R$9,90')}</span></div>`, '', 'id="tag1"')}
  ${rot(840, 276, 14, '', 'width:110px;height:34px;background:rgba(214,201,160,.7)', 'id="tape1"')}
  <div class="body" style="left:64px;top:648px;font-weight:600;font-size:50px;color:var(--brown)" id="cause">${K('capaCausa', 'por causa disso:')}</div>

  <div id="lblAntes" style="left:64px;top:742px;font-weight:700;font-size:38px;color:rgba(18,16,19,.45);letter-spacing:-.02em">${K('capaAntes', 'antes')}</div>
  <div id="lblDepois" style="left:564px;top:742px;font-weight:700;font-size:38px;color:var(--red);letter-spacing:-.02em">${K('capaDepois', 'depois')}</div>

  <div class="board" id="before" style="left:64px;top:800px;width:452px;height:470px;background:#ECEBEE;box-shadow:inset 0 0 0 2px rgba(18,16,19,.12)">
    <div class="mono" style="position:absolute;left:24px;top:22px;font-size:17px;color:#9C9AA2">meu-portfolio</div>
    <div style="position:absolute;right:24px;top:28px;display:flex;gap:10px">${'<i style="width:34px;height:8px;background:#C9C7CD;display:block"></i>'.repeat(3)}</div>
    <div id="bf1" style="position:absolute;left:24px;top:70px;font-weight:700;font-size:46px;line-height:1;letter-spacing:-.03em;color:#8E8C94">Olá, eu crio<br>sites.</div>
    <svg id="bf2" style="position:absolute;left:24px;top:182px" width="404" height="170"><rect width="404" height="170" fill="#D6D5D9"/><path d="M0,0L404,170M404,0L0,170" stroke="#BDBBC2" stroke-width="2"/></svg>
    <div id="bf3" style="position:absolute;left:24px;top:378px;width:170px;height:56px;border-radius:28px;background:#CAC9CE;color:#77757C;font-weight:600;font-size:22px;display:grid;place-items:center">contato</div>
  </div>

  <div class="board" id="after" style="left:564px;top:800px;width:452px;height:470px;background:#121013">
    <div class="mono" style="position:absolute;left:24px;top:22px;font-size:17px;color:rgba(242,240,240,.45)">meu-portfolio</div>
    <div style="position:absolute;right:24px;top:28px;display:flex;gap:10px">${'<i style="width:34px;height:8px;background:rgba(242,240,240,.25);display:block"></i>'.repeat(3)}</div>
    <div class="mask" style="position:absolute;left:24px;top:70px;height:46px;width:404px"><div id="af1" style="font-weight:700;font-size:46px;line-height:1;letter-spacing:-.03em;color:#F2F0F0">Olá, eu crio</div></div>
    <div class="mask" id="m1" style="position:absolute;left:24px;top:116px;height:50px;width:150px">
      <div id="m1g2" style="position:absolute;top:44px;font-weight:700;font-size:46px;line-height:1;letter-spacing:-.03em;color:rgba(242,240,240,.12)">sites.</div>
      <div id="m1g1" style="position:absolute;top:30px;font-weight:700;font-size:46px;line-height:1;letter-spacing:-.03em;color:rgba(242,240,240,.25)">sites.</div>
      <div id="m1t" style="position:absolute;top:14px;font-weight:700;font-size:46px;line-height:1;letter-spacing:-.03em;color:#F2F0F0">sites.</div>
    </div>
    <div id="img1" style="position:absolute;left:62px;top:200px;width:328px;height:134px;overflow:hidden">
      <div id="img1i" style="position:absolute;left:-38px;top:-18px;width:404px;height:170px">${thermal('c1', { vb: '-150 40 760 320' })}</div>
    </div>
    <div id="ghost1" style="position:absolute;left:24px;top:378px;width:170px;height:56px;border-radius:28px;border:2px dashed rgba(242,240,240,.35)"></div>
    <div id="trail1" style="position:absolute;left:56px;top:372px;width:170px;height:56px;border-radius:28px;background:rgba(242,240,240,.18)"></div>
    <div id="btn1" style="position:absolute;left:84px;top:366px;width:170px;height:56px;border-radius:28px;background:#F2F0F0;color:#121013;font-weight:600;font-size:22px;display:grid;place-items:center">contato</div>
    <div id="hand1" style="position:absolute;left:222px;top:384px">${sprite('hand', 3)}</div>
  </div>
  ${rot(952, 760, 16, sprite('coin', 6), '', 'id="coin1"')}
  ${ov('o1')}`,
  draw(R) {
    const w = R('#w1'), b = R('#b1'), s = 198;
    const base = b.y, xh = base - s * 0.47, cap = base - s * 0.70;
    let o = '';
    o += G('a1_guides', [[base, 0.75], [xh, 0.55], [cap, 0.35]].map(([y, a]) =>
      `<line x1="0" x2="1080" y1="${y}" y2="${y}" stroke="#8A3A2A" stroke-opacity="${a}" stroke-width="2" stroke-dasharray="12 9"/>`).join(''));
    o += G('a1_sel', selBox({ x: w.x + 2, y: base - s * 0.76, w: w.w - 4, h: s * 0.76 + 8 }, { color: C.ink, handle: C.paper, pad: 12 }));
    const c = R('#cause');
    o += G('a1_arrow', penArrow(c.x + c.w + 18, c.y + c.h / 2 + 4, 780, 730, 4, { bend: -0.35 }));
    const ld = R('#lblDepois');
    o += G('a1_loop', penLoop(ld, 9, { pad: 16, w: 4 }));
    // mask outline + reveal frame inside the "after" board
    const m = R('#m1');
    const af = R('#after');
    o += G('a1_board',
      G('a1_mask', `<rect x="${m.x}" y="${m.y}" width="${m.w}" height="${m.h}" fill="none" stroke="${C.pen}" stroke-width="2" stroke-dasharray="7 5"/>`) +
      G('a1_frame', `<rect x="${af.x + 24}" y="${af.y + 182}" width="404" height="170" fill="none" stroke="rgba(242,240,240,.4)" stroke-width="2" stroke-dasharray="7 6"/>`) +
      G('a1_spark', sparkle(af.x + 410, af.y + 200, 22, C.gold)) +
      G('a1_sl', slashes(af.x + 74, af.y + 384, 3, 30, 180, 14, 3, { color: 'rgba(242,240,240,.5)', w: 3 })));
    o += G('a1_blob', inkBlob(1010, 1300, 26, 5, { splats: 4 }));
    return o;
  },
});

// 2 — effect 1: split lines from mask
S.push({
  cls: 'dark',
  html: `
  ${hud(1)}
  <h2 class="ttl" style="left:66px;top:168px">${lines([K('e1Titulo1', 'texto que sobe'), `${K('e1Titulo2', 'da máscara.')}<span class="cur"></span>`], 't2l')}</h2>
  ${[[K('e1Linha1', 'eu faço'), 0, 0], [K('e1Linha2', 'sites que'), 1, 0.15], [K('e1Linha3', 'vendem.'), 2, 0.42]].map(([t, i, p]) => {
    const H = 192, line = (id, dy, a, op = '') => `<div class="big" id="${id}" data-dy="${dy}" style="position:absolute;left:0;top:${(dy * H - 6).toFixed(0)}px;font-weight:900;font-size:172px;line-height:1.1;letter-spacing:-.035em;color:rgba(242,240,240,${a});white-space:nowrap;${op}">${t}</div>`;
    const hide = p > 0 ? '' : 'opacity:0';
    return `<div class="mask" id="mk${i}" style="left:66px;top:${420 + i * 206}px;height:${H}px;width:${[600, 720, 690][i]}px">
      ${line(`mk${i}g2`, p + 0.3, 0.08, hide)}${line(`mk${i}g1`, p + 0.15, 0.2, hide)}${line(`mk${i}t`, p, 1)}</div>`;
  }).join('')}
  ${['0.00s', '+0.08s', '+0.16s'].map((t, i) => `<div class="mono" id="tm${i}" style="left:${[700, 820, 790][i]}px;top:${426 + i * 206}px;font-size:30px;color:${C.pen};font-weight:700">${t}</div>`).join('')}
  <div class="body" id="b2" style="left:66px;top:1090px;width:620px">${K('e1Texto', 'Cada linha sobe de dentro da própria máscara, uma logo atrás da outra. Parece abertura de filme.')}</div>
  <div class="mono" id="e2" style="left:780px;top:1250px;font-size:24px;color:rgba(242,240,240,.6)">ease: expo.out</div>
  <div class="mono" id="slow2" style="left:780px;top:1036px;font-size:24px;font-weight:700;color:${C.pen};display:none">câmera lenta 0.3×</div>
  ${ov('o2')}`,
  draw(R) {
    let o = `<defs><radialGradient id="warm2"><stop offset="0" stop-color="#DD4415" stop-opacity=".35"/><stop offset="1" stop-color="#DD4415" stop-opacity="0"/></radialGradient></defs>`;
    o = o + `<ellipse id="a2_warm" cx="400" cy="760" rx="560" ry="260" fill="url(#warm2)" style="mix-blend-mode:screen"/>`;
    for (let i = 0; i < 3; i++) {
      const m = R('#mk' + i);
      o += G('a2_sel' + i, selBox(m, { color: C.pen, handle: C.ink, pad: 0, dash: '10 8' }));
    }
    // speed ticks under the rising lines
    const m2 = R('#mk2');
    o += G('a2_sl', slashes(m2.x + 80, m2.y + m2.h + 52, 6, 40, -90, 100, 8, { color: 'rgba(242,240,240,.5)', w: 4 }));
    // expo.out curve
    const gx = 780, gy = 1080, gw = 230, gh = 150;
    o += G('a2_ax', `<path d="M${gx},${gy}V${gy + gh}H${gx + gw}" fill="none" stroke="rgba(242,240,240,.35)" stroke-width="2"/>`);
    const pts = [];
    for (let i = 0; i <= 40; i++) { const t = i / 40; const e = t === 1 ? 1 : 1 - Math.pow(2, -10 * t); pts.push(`${(gx + t * gw).toFixed(1)},${(gy + gh - e * gh).toFixed(1)}`); }
    o += G('a2_cv', `<polyline points="${pts.join(' ')}" fill="none" stroke="${C.pen}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`);
    o += `<circle id="a2_dot" cx="${gx + gw * 0.18}" cy="${gy + gh - (1 - Math.pow(2, -1.8)) * gh}" r="9" fill="#F2F0F0" data-gx="${gx}" data-gy="${gy}" data-gw="${gw}" data-gh="${gh}"/>`;
    o += G('a2_sp1', sparkle(1000, 210, 46, C.pen, { k: 0.1 }));
    o += G('a2_sp2', sparkle(940, 300, 18, '#F2F0F0', { k: 0.12 }));
    return o;
  },
});

// 3 — code 1
const code1 = `gsap.registerPlugin(SplitText);
SplitText.create(".titulo", {
  type: "lines", ⟨k1:mask: "lines"⟩,
  onSplit: (self) => gsap.from(self.lines, {
    yPercent: 110, duration: 1,
    ease: "expo.out", ⟨k2:stagger: 0.08⟩,
  }),
});`;
const cc1 = codeCard('card3', code1, { top: 448, fs: 33 });
S.push({
  cls: 'paper',
  html: `
  ${hud(1)}
  <h2 class="ttl" id="tt3" style="left:66px;top:168px">o código.<span class="cur"></span></h2
  ><div class="body" style="left:66px;top:300px;width:900px;font-size:38px">${lines([K('c1Texto1', 'O SplitText ficou grátis no GSAP 3.13.'), K('c1Texto2', 'Cola, troca o seletor e pronto.')], 'b3l')}</div>
  ${cc1.html}
  <div class="note" id="n1" style="left:120px;top:1060px;width:420px">${K('c1Nota1', 'uma máscara<br>por linha')}</div>
  <div class="note" id="n2" style="left:620px;top:1130px;width:380px">${K('c1Nota2', 'atraso entre<br>as linhas')}</div>
  ${rot(900, 1210, 12, sprite('key', 7), '', 'id="prop3"')}
  ${ov('o3')}`,
  draw(R) {
    const k1 = R('#k1'), k2 = R('#k2'), n1 = R('#n1'), n2 = R('#n2');
    let o = G('a3_l1', penLoop(k1, 21, { pad: 14 })) + G('a3_l2', penLoop(k2, 22, { pad: 14, tilt: 3 }));
    o += G('a3_a1', penArrow(k1.x + 40, k1.y + k1.h + 30, n1.x + 60, n1.y - 14, 5, { bend: 0.25 }));
    o += G('a3_a2', penArrow(k2.x + k2.w / 2, k2.y + k2.h + 26, n2.x + 80, n2.y - 14, 6, { bend: -0.2 }));
    o += G('a3_blob', inkBlob(80, 1290, 20, 13, { splats: 5 }));
    return o;
  },
});

// 4 — effect 2: clip-path reveal on scroll
S.push({
  cls: 'mauve',
  html: `
  ${hud(2)}
  <h2 class="ttl" style="left:66px;top:168px">${lines([K('e2Titulo1', 'imagem que abre'), `${K('e2Titulo2', 'no scroll.')}<span class="cur"></span>`], 't4l')}</h2>
  <div id="frame4" style="left:140px;top:470px;width:600px;height:600px"></div>
  <div id="clip4" style="left:206px;top:546px;width:468px;height:448px;overflow:hidden;box-shadow:0 30px 60px -20px rgba(18,16,19,.6)">
    <div id="clip4i" style="position:absolute;left:-66px;top:-76px;width:600px;height:600px">${thermal('c4', { vb: '-60 40 600 600' })}</div>
  </div>
  <div id="start4" style="left:320px;top:740px;width:240px;height:60px"></div>
  <div class="mono" id="fim4" style="left:150px;top:1086px;font-size:24px;color:rgba(18,16,19,.65)">fim: inset(0%)</div>
  <div class="mono" id="lbl4" style="left:322px;top:810px;font-size:22px;font-weight:700;color:#F2F0F0">início</div>
  <div class="mono" id="st4" style="left:812px;top:556px;font-size:24px;font-weight:700;color:${C.red}">start</div>
  <div class="mono" id="en4" style="left:812px;top:956px;font-size:24px;font-weight:700;color:${C.red}">end</div>
  <div class="body" id="b4" style="left:66px;top:1150px;width:900px">${K('e2Texto', 'A foto nasce de uma fresta e abre enquanto a pessoa rola a página.')}</div>
  ${ov('o4')}`,
  draw(R) {
    const f = R('#frame4'), cl = R('#clip4'), st = R('#start4');
    let o = `<defs><linearGradient id="sp4" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${C.cyan}"/><stop offset="1" stop-color="${C.blue}"/></linearGradient></defs>`;
    o += G('a4_sp', sparkle(1080, 300, 190, 'url(#sp4)', { k: 0.085, rot: 10 }));
    o += G('a4_sel', selBox(f, { color: C.ink, handle: '#CFCAD0', pad: 0, dash: '12 9' }));
    o += `<rect id="a4_st" x="${st.x}" y="${st.y}" width="${st.w}" height="${st.h}" fill="none" stroke="${C.pen}" stroke-width="3" stroke-dasharray="9 6"/>`;
    const corners = [[cl.x - 8, cl.y - 8, f.x + 14, f.y + 14], [cl.x + cl.w + 8, cl.y - 8, f.x + f.w - 14, f.y + 14], [cl.x - 8, cl.y + cl.h + 8, f.x + 14, f.y + f.h - 14], [cl.x + cl.w + 8, cl.y + cl.h + 8, f.x + f.w - 14, f.y + f.h - 14]];
    corners.forEach(([a, b, c, d], i) => { o += G('a4_c' + i, penArrow(a, b, c, d, 40 + i, { bend: 0.05, w: 4, head: 18 })); });
    // scroll track with ScrollTrigger-style markers
    const tx = 860;
    o += G('a4_tr', `<line x1="${tx}" x2="${tx}" y1="470" y2="1070" stroke="rgba(18,16,19,.3)" stroke-width="6" stroke-linecap="round"/>`);
    o += `<rect id="a4_th" x="${tx - 9}" y="700" width="18" height="150" rx="9" fill="${C.ink}"/>`;
    o += G('a4_mk', [590, 990].map((y) => `<line x1="${tx - 30}" x2="1040" y1="${y}" y2="${y}" stroke="${C.red}" stroke-width="3"/>`).join(''));
    o += G('a4_ta', penArrow(tx + 60, 650, tx + 60, 930, 77, { bend: 0.0, w: 4 }));
    return o + `<g id="a4_cur" transform="translate(${tx + 2} 760)">${spriteInline('arrow', 5)}</g>`;
  },
});

// 5 — code 2
const code2 = `gsap.registerPlugin(ScrollTrigger);
gsap.fromTo(".foto",
  { clipPath: ⟨k3:"inset(45% 30%)"⟩, scale: 1.3 },
  { clipPath: "inset(0% 0%)", scale: 1,
    ease: "none", scrollTrigger: {
      trigger: ".foto", ⟨k4:scrub: 1⟩,
      start: "top 85%", end: "top 20%" } }
);`;
const cc2 = codeCard('card5', code2, { top: 448, fs: 31, tilt: 0.45 });
S.push({
  cls: 'paper',
  html: `
  ${hud(2)}
  <h2 class="ttl" id="tt5" style="left:66px;top:168px">o código.<span class="cur"></span></h2>
  <div class="body" style="left:66px;top:300px;width:900px;font-size:38px">${lines([K('c2Texto1', 'O ScrollTrigger liga o progresso da'), K('c2Texto2', 'animação à posição do scroll.')], 'b5l')}</div>
  ${cc2.html}
  <div class="note" id="n3" style="left:110px;top:1080px;width:360px">${K('c2Nota1', 'a fresta<br>inicial')}</div>
  <div class="note" id="n4" style="left:560px;top:1120px;width:440px">${K('c2Nota2', 'segue o dedo, com<br>1s de suavidade')}</div>
  ${rot(70, 1230, -10, sprite('photo', 6), '', 'id="prop5"')}
  ${ov('o5')}`,
  draw(R) {
    const k3 = R('#k3'), k4 = R('#k4'), n3 = R('#n3'), n4 = R('#n4');
    let o = G('a5_l1', penLoop(k3, 31, { pad: 14 })) + G('a5_l2', penLoop(k4, 32, { pad: 14, tilt: 4 }));
    o += G('a5_a1', penArrow(k3.x + 60, k3.y + k3.h + 26, n3.x + 50, n3.y - 16, 7, { bend: 0.2 }));
    o += G('a5_a2', penArrow(k4.x + k4.w / 2, k4.y + k4.h + 26, n4.x + 120, n4.y - 16, 8, { bend: -0.25 }));
    o += G('a5_blob', inkBlob(1020, 1290, 22, 17, { splats: 6 }));
    return o;
  },
});

// 6 — effect 3: magnetic button
S.push({
  cls: 'red',
  html: `
  ${hud(3)}
  <h2 class="ttl" style="left:66px;top:168px">${lines([K('e3Titulo1', 'botão que puxa'), `${K('e3Titulo2', 'o cursor.')}<span class="cur"></span>`], 't6l')}</h2>
  <div id="ghost6" style="left:150px;top:690px;width:470px;height:150px;border-radius:75px;border:4px dashed rgba(242,240,240,.6)"></div>
  <div id="tr6b" style="left:205px;top:658px;width:470px;height:150px;border-radius:75px;background:rgba(242,240,240,.16)"></div>
  <div id="tr6a" style="left:255px;top:630px;width:470px;height:150px;border-radius:75px;background:rgba(242,240,240,.28)"></div>
  <div id="btn6" style="left:300px;top:606px;width:470px;height:150px;border-radius:75px;background:#F2F0F0;color:#121013;font-weight:700;font-size:54px;letter-spacing:-.025em;display:grid;place-items:center;box-shadow:0 24px 40px -14px rgba(60,4,2,.6)">${K('e3Botao', 'vamos conversar')}</div>
  <div id="hand6" style="left:700px;top:700px">${sprite('hand', 9)}</div>
  ${rot(840, 380, 18, sprite('magnet', 8), '', 'id="mag6"')}
  <div class="mono" id="f6" style="left:360px;top:880px;font-size:30px;font-weight:700;color:#F2F0F0">força × ${K('forcaIma', 0.4)}</div>
  <div class="body" id="b6" style="left:66px;top:1100px;width:900px">${K('e3Texto', 'Quando o mouse chega perto, o botão vai atrás. Quando sai, ele volta pro lugar.')}</div>
  ${ov('o6')}`,
  draw(R) {
    const g = R('#ghost6'), b = R('#btn6');
    let o = '';
    // field lines around the cursor tip
    const cx = 760, cy = 712;
    let f = '';
    for (let i = 1; i <= 4; i++) f += `<ellipse cx="${cx}" cy="${cy}" rx="${70 * i + 40}" ry="${56 * i + 30}" fill="none" stroke="rgba(242,240,240,${0.42 - i * 0.07})" stroke-width="3" stroke-dasharray="10 12"/>`;
    o += G('a6_field', f);
    o += G('a6_sl', slashes(110, 640, 4, 70, -18, 46, 5, { color: 'rgba(242,240,240,.7)', w: 5 }));
    o += G('a6_deco',
      G('a6_sp1', sparkle(b.x + b.w - 30, b.y - 10, 58, C.gold, { k: 0.1 })) +
      G('a6_sp2', sparkle(b.x + b.w + 40, b.y + 40, 20, C.gold, { k: 0.12 })) +
      G('a6_zz', zigzag(b.x + b.w - 160, b.y - 64, 150, 26, 7, 4, { w: 6 })));
    // offset dimension: ghost centre -> button centre
    const gx = g.x + g.w / 2, gy = g.y + g.h / 2, bx = b.x + b.w / 2, by = b.y + b.h / 2;
    o += G('a6_dim', `<circle cx="${gx}" cy="${gy}" r="8" fill="#F2F0F0"/>` + G('a6_dimA', penArrow(gx, gy + 110, bx, by + 120, 61, { color: '#F2F0F0', bend: -0.18, w: 4 })));
    o += G('a6_blob', inkBlob(1000, 1280, 30, 23, { splats: 5 }));
    return o;
  },
});

// 7 — code 3
const code3 = `const b = document.querySelector(".btn");
const x = gsap.⟨k5:quickTo⟩(b, "x", { ease: "power3" });
const y = gsap.quickTo(b, "y", { ease: "power3" });
b.onmousemove = (e) => {
  const r = b.getBoundingClientRect();
  x((e.clientX - r.left - r.width / 2) * ⟨k6:0.4⟩);
  y((e.clientY - r.top - r.height / 2) * 0.4); };
b.⟨k7:onmouseleave⟩ = () => { x(0); y(0); };`;
const cc3 = codeCard('card7', code3, { top: 448, fs: 28, tilt: -0.35, padX: 34 });
S.push({
  cls: 'dark',
  html: `
  ${hud(3)}
  <h2 class="ttl" id="tt7" style="left:66px;top:168px">o código.<span class="cur"></span></h2>
  <div class="body" style="left:66px;top:300px;width:940px;font-size:38px">${lines([K('c3Texto1', 'O quickTo cria a animação uma vez e só'), K('c3Texto2', 'troca o destino. Leve até em celular fraco.')], 'b7l')}</div>
  ${cc3.html}
    <div class="note" id="n6" style="left:650px;top:1090px;width:380px">${K('c3Nota1', 'força do ímã<br>(0 a 1)')}</div>
  <div class="note" id="n7" style="left:110px;top:1110px;width:440px">${K('c3Nota2', 'quando sai, volta<br>pro centro')}</div>
  ${ov('o7')}`,
  draw(R) {
    const k6 = R('#k6'), k7 = R('#k7'), n6 = R('#n6'), n7 = R('#n7');
    const pc = '#FF5A44';
    let o = G('a7_l1', penLoop(k6, 52, { pad: 16, color: pc })) + G('a7_l2', penLoop(k7, 53, { pad: 12, color: pc, tilt: 2 }));
    o += G('a7_a1', penArrow(k6.x + k6.w / 2, k6.y + k6.h + 22, n6.x + 90, n6.y - 12, 10, { color: pc, bend: -0.2 }));
    o += G('a7_a2', penArrow(k7.x + k7.w / 2, k7.y + k7.h + 22, n7.x + 60, n7.y - 14, 11, { color: pc, bend: 0.25 }));
    o += G('a7_sp', sparkle(1010, 214, 40, '#FF5A44', { k: 0.1 }));
    return o;
  },
});

// 8 — CTA
S.push({
  cls: 'paper',
  html: `
  <div class="ttl" style="left:70px;top:150px;font-weight:700;font-size:78px;color:var(--brown)">${lines([K('ctaLinha1', 'manda pra quem'), K('ctaLinha2', 'tá fazendo o')], 't8l')}</div>
  <div class="hero" id="knot" style="left:58px;top:372px;font-size:192px;line-height:.98">${letters(K('ctaPalavra1', 'primeiro'), 81)}<br>${letters(K('ctaPalavra2', 'portfólio.'), 82)}<span class="cur"></span></div>
  ${rot(860, 110, 14, sprite('coin', 7), '', 'id="coin8"')}
  ${rot(780, 860, -10, sprite('plane', 11), '', 'id="plane8"')}
  ${rot(84, 880, -16, sprite('heart', 7), '', 'id="heart8"')}
  ${rot(236, 920, 6, sprite('cat', 5), '', 'id="cat8"')}
  ${rot(600, 70, -8, sprite('photo', 5), '', 'id="photo8"')}
  <div id="h8" style="left:70px;top:1110px;font-weight:800;font-size:66px;letter-spacing:-.035em;color:var(--ink)">${K('arroba', '@pedroborela.dev')}</div>
  <div class="body" style="left:72px;top:1196px;font-size:38px">${lines([K('ctaTexto', 'salva pra testar no seu próximo projeto.')], 's8l')}</div>
  ${ov('o8')}`,
  draw(R) {
    const k = R('#knot');
    let o = '';
    const b1 = [[k.x + k.w - 140, k.y + 40], [k.x + k.w - 40, k.y - 50], [k.x + k.w + 20, k.y - 10], [k.x + k.w - 30, k.y + 50], [k.x + k.w - 100, k.y + 10]];
    const b2 = [[k.x + 10, k.y + k.h - 20], [k.x - 30, k.y + k.h + 40], [k.x + 60, k.y + k.h + 80], [k.x + 200, k.y + k.h + 60]];
    o += maskTrace('mb8a', smoothPath(b1), 44) + G('a8_b1', brush(b1, 16, 3), masked('mb8a'));
    o += maskTrace('mb8b', smoothPath(b2), 48) + G('a8_b2', brush(b2, 18, 4), masked('mb8b'));
    o += G('a8_loop', penLoop({ x: k.x + 10, y: k.y + 30, w: k.w - 40, h: k.h - 40 }, 81, { pad: 42, turns: 1.08, tilt: -3 }));
    o += G('a8_d1', dots(320, 800, 640, 260, 5, 8, { rmin: 3, rmax: 6 })) + G('a8_d2', dots(700, 300, 300, 80, 2, 9, { rmin: 3, rmax: 5 }));
    // paper-plane flight path
    const pts = [[380, 1060], [520, 1040], [600, 960], [540, 900], [480, 960], [600, 1010], [760, 960]];
    o += maskTrace('mp8', smoothPath(pts), 14) + G('a8_path', `<path d="${smoothPath(pts)}" fill="none" stroke="${C.pen}" stroke-width="4" stroke-dasharray="2 14" stroke-linecap="round"/>`, masked('mp8'));
    o += G('a8_sp1', sparkle(1000, 560, 34, C.pen, { k: 0.1 }));
    o += G('a8_sp2', sparkle(560, 1080, 20, C.ink, { k: 0.12 }));
    return o;
  },
});

function spriteInline(name, px) { return sprite(name, px).replace('<svg class="px"', '<svg'); }

// ---------- mount ----------
// film.js mounts the same slides on one stage and animates them; the static carousel mounts here.
export async function mount() {
  document.body.innerHTML += S.map((s, i) => `<section class="slide ${s.cls}" id="s${i + 1}">${s.html}${finish()}</section>`).join('');
  await document.fonts.ready;
  S.forEach((s, i) => {
    const el = document.getElementById(`s${i + 1}`);
    const base = el.getBoundingClientRect();
    const R = (sel) => { const r = el.querySelector(sel).getBoundingClientRect(); return { x: r.left - base.left, y: r.top - base.top, w: r.width, h: r.height }; };
    el.querySelector('.ov').innerHTML = s.draw(R);
  });
}

if (!FILM) {
  if (location.search.includes('sheet')) document.body.classList.add('sheet');
  await mount();
  window.__ready = true;
}
