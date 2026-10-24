// scenes.js: the reel, scene by scene. Times are video seconds (VO already shifted by VO_SHIFT).
// Styles: TECH HUD (dark, mono, rulers) · SWISS / Neue Musik (paper, grid, bars, one orange) · GLITCH/VHS/ASCII ·
// HAIRLINE figures (terrain, phone, dish) · CLAUDE ANIMATION BASE (Clawd painted with p5.brush, always on paper).

const DARK = '#0B0B0E';
const words = (t, list) => list.filter(([, w0]) => t >= w0).length; // how many timed items have started

// ---------- shared drawing bits ----------
function phone(x, y, w, h, c = 'rgba(242,240,236,.75)') {
  G.strokeStyle = c; G.lineWidth = 3; G.beginPath(); G.roundRect(x, y, w, h, 64); G.stroke();
  G.beginPath(); G.roundRect(x + w / 2 - 70, y + 22, 140, 30, 15); G.fillStyle = c; G.fill();
}
function feed(x, y, w, h, scroll, o = {}) {
  G.save(); G.beginPath(); G.roundRect(x, y, w, h, 56); G.clip();
  gRect(x, y, w, h, o.bg || '#151518');
  const ph = w * 1.22, gap = 26, step = ph + gap, first = Math.floor(scroll / step);
  for (let k = first - 1; k < first + h / step + 2; k++) {
    const py = y + k * step - scroll + 70;
    const tones = ['#55534F', '#5E5B56', '#4F4D4A'];
    post(x + 24, py, w - 48, ph, { card: '#2A292C', tone: tones[((k % 3) + 3) % 3], dark: '#7A7670', badgeC: '#6A6762' });
  }
  if (o.blur) { // motion streaks
    G.globalAlpha = .18;
    for (let k = 1; k <= 3; k++) G.drawImage($bg, x, y, w, h, x, y - k * o.blur, w, h);
    G.globalAlpha = 1;
  }
  G.restore();
}
function brackets(x, y, w, h, l, c, lw = 4) {
  G.strokeStyle = c; G.lineWidth = lw; G.beginPath();
  G.moveTo(x, y + l); G.lineTo(x, y); G.lineTo(x + l, y); G.moveTo(x + w - l, y); G.lineTo(x + w, y); G.lineTo(x + w, y + l);
  G.moveTo(x + w, y + h - l); G.lineTo(x + w, y + h); G.lineTo(x + w - l, y + h); G.moveTo(x + l, y + h); G.lineTo(x, y + h); G.lineTo(x, y + h - l); G.stroke();
}
function hudRing(cx, cy, r, t, c = 'rgba(242,240,236,.35)') {
  gArc(cx, cy, r, t * .8, t * .8 + 4.2, c, 2);
  gArc(cx, cy, r + 18, -t * 1.3, -t * 1.3 + 1.4, c, 6);
  for (let i = 0; i < 48; i++) { const a = i / 48 * TAU + t * .2, l = i % 4 ? 8 : 18; gLine(cx + Math.cos(a) * (r - 30), cy + Math.sin(a) * (r - 30), cx + Math.cos(a) * (r - 30 - l), cy + Math.sin(a) * (r - 30 - l), c, 2); }
}
function star(cx, cy, r, c) {
  G.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .42 : r; G.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } G.closePath(); G.fillStyle = c; G.fill();
}
function planeIcon(cx, cy, s, rot, c) {
  G.save(); G.translate(cx, cy); G.rotate(rot); G.strokeStyle = c; G.lineWidth = 6; G.lineJoin = 'round';
  G.beginPath(); G.moveTo(-s, -s * .1); G.lineTo(s, -s * .7); G.lineTo(s * .35, s * .8); G.lineTo(-.05 * s, s * .1); G.closePath(); G.stroke();
  G.beginPath(); G.moveTo(-.05 * s, s * .1); G.lineTo(s, -s * .7); G.stroke(); G.restore();
}
const lumPost = (u, v) => { // luminance of the generic post, for ASCII
  const dx = (u - .5) / .5, dy = (v - .36) / .32;
  if (dx * dx + dy * dy < .28) return .9;
  if (v > .12 && v < .66 && u > .06 && u < .94) return .38;
  if (v > .72 && v < .76 && u > .06 && u < .68) return .75;
  if (v > .8 && v < .83 && u > .06 && u < .5) return .5;
  if (v > .86 && v < .93 && u > .62 && u < .94) return .65;
  return .06;
};
const lumPerson = (u, v) => { // head + shoulders silhouette
  const hx = (u - .5) / .2, hy = (v - .34) / .2, sh = (u - .5) / .46, sy = (v - .98) / .36;
  if (hx * hx + hy * hy < 1) return .85 - hy * .15;
  if (sh * sh + sy * sy < 1 && v > .6) return .7;
  return .05;
};
// painted panels (p5 layer)
const paperFull = () => image(paperG, 0, 0);
const paperRect = (x, y, w, h) => image(paperG, x, y, w, h, x, y, w, h);

// =====================================================================================
// 1 · FEED (tech HUD) — "Seu cliente passa pelo seu post em menos de um segundo."
scene(0, 4.45, 'feed', {
  draw({ t }) {
    fillBg(DARK);
    const px = 250, py = 470, pw = 580, phh = 1060;
    const v = 2600 + 900 * Math.sin(t * 1.7) ** 2, scroll = t * 3400;
    feed(px + 8, py + 8, pw - 16, phh - 16, scroll, { blur: 34 });
    phone(px, py, pw, phh);
    // HUD: ruler on the right that runs with the scroll
    const rx = 905;
    gLine(rx, py, rx, py + phh, 'rgba(242,240,236,.3)', 2);
    for (let k = 0; k < 40; k++) { const yy = py + ((k * 40 - scroll * .35) % phh + phh) % phh; gLine(rx, yy, rx + (k % 5 ? 14 : 34), yy, 'rgba(242,240,236,.45)', 2); }
    gtext(`${Math.round(v)} px/s`, rx - 10, py - 24, 26, 'rgba(242,240,236,.7)', { align: 'left' });
    // HUD: per-post dwell log on the left
    const n = Math.floor(scroll / 700);
    for (let i = 0; i < 9; i++) {
      const id = n - i, d = (0.4 + hash(id * 3.1) * 0.5).toFixed(1).replace('.', ',');
      gtext(`post ${String(200 + id).padStart(4, '0')}`, 60, py + 40 + i * 44, 22, `rgba(242,240,236,${.75 - i * .07})`);
      gtext(`${d}s`, 60 + 150, py + 40 + i * 44, 22, `rgba(242,240,236,${.75 - i * .07})`);
    }
    brackets(px - 30, py - 30, pw + 60, phh + 60, 50, 'rgba(242,240,236,.5)', 3);
    hudRing(px + pw / 2, py + phh / 2, 330, t, 'rgba(242,240,236,.12)');
    if (t > 4.05) glitch(seg(t, 4.05, 4.45) * 1.2, Math.floor(t * 30));
    scanlines(.08);
    riseWords('seu cliente passa pelo seu post', 64, 210, t, -0.2, { size: 92, color: OFFW, width: 950, wght: 850, stag: .07, dur: .16 });
    fxFlash(1 - seg(t, 0, .15), '#fff');
    if (t > 2.8) {
      dBox(0, 1200, W, 330, `background:${DARK};opacity:${snap(seg(t, 2.8, 3.0))}`);
      tx('em menos de', 64, 1215, { size: 96, wght: 700, color: 'rgba(242,240,236,.7)', rise: seg(t, 2.84, 3.1) });
      tx('1 segundo.', 58, 1300, { size: 230, wght: 900, wdth: 72, color: OFFW, rise: seg(t, 3.3, 3.6) });
    }
  },
});

// 2 · PRODUTO (swiss) — "E não é porque seu produto é ruim."
scene(4.45, 6.40, 'produto', {
  draw({ t, lt }) {
    fillBg(PAPER);
    swissGrid(6, 12, 60, seg(lt, 0, .6));
    riseWords('não é porque', 64, 230, t, 4.62, { size: 84, wght: 600, color: INK, stag: .12 });
    riseWords('seu produto', 64, 330, t, 5.10, { size: 170, wght: 900, wdth: 80, color: INK, stag: .14 });
    // "é ruim" gets knifed and collapses to its midline
    if (t > 5.5) {
      const cut = seg(t, 5.95, 5.95 + S16), col = seg(t, 5.95 + S16, 5.95 + S16 + S8);
      const el = tx('é ruim?', 64, 520, { size: 170, wght: 900, wdth: 80, color: INK, rise: seg(t, 5.55, 5.8) });
      el.style.transformOrigin = '0 55%'; el.style.transform = `scaleY(${1 - snap(col)})`;
      if (cut > 0) dBox(40, 610, 760 * snap(cut), 8, `background:${ACC};opacity:${1 - col}`);
    }
    // the product is good: five stars snap in on sixteenths
    for (let i = 0; i < 5; i++) {
      const k = snap(seg(t, 4.9 + i * S16, 4.9 + i * S16 + S16));
      if (k > 0) star(140 + i * 190, 1080, 80 * k, INK);
    }
    gRect(64, 1200, 950 * snap(seg(t, 5.1, 5.6)), 4, INK);
    gtext('4,9', 64, 1390, 170, INK, { font: 'a', wght: 900 });
    gtext('312 avaliações', 380, 1360, 40, INK);
    gtext('o problema não é o produto', 380, 1310, 26, 'rgba(18,16,19,.55)');
  },
});

// 3 · IGUAL (swiss grid of clones) — "É porque seu post é igual ao de todo mundo."
scene(6.40, 9.00, 'igual', {
  draw({ t, lt }) {
    fillBg(PAPER);
    const lv = [1, 2, 3, 4, 6, 8][clamp(Math.floor(lt / S8) - 1, 0, 5)];
    const gx = 60, gy = 640, gw = 960, gh = 960, cw = gw / lv, rows = Math.ceil(gh / (cw * 1.25));
    for (let j = 0; j < rows; j++) for (let i = 0; i < lv; i++) {
      const pad = Math.max(4, cw * .05);
      post(gx + i * cw + pad, gy + j * cw * 1.25 + pad, cw - 2 * pad, cw * 1.25 - 2 * pad, { badge: lv < 6 });
    }
    gRect(0, gy + gh, W, H - gy - gh, PAPER);
    gLine(60, gy - 20, 1020, gy - 20, INK, 4);
    gtext(`${lv * rows} posts`, 60, gy - 40, 26, INK);
    gtext('mesmo layout', 1020, gy - 40, 26, INK, { align: 'right' });
    riseWords('é porque seu post é', 64, 220, t, 6.5, { size: 78, wght: 600, color: INK, stag: .1 });
    riseWords('igual ao de', 60, 320, t, 7.76, { size: 150, wght: 900, wdth: 70, color: INK, stag: .1 });
    riseWords('todo mundo.', 60, 455, t, 8.14, { size: 150, wght: 900, wdth: 70, color: INK, stag: .12 });
  },
});

// 4 · MESMA (glitch / VHS / ASCII) — "Mesma foto, mesmo texto, mesma promoção."
scene(9.00, 12.30, 'mesma', {
  draw({ t, lt }) {
    fillBg('#101012');
    const hits = [9.14, 10.24, 11.28], n = words(t, hits.map((h) => [0, h]));
    const copies = [1, 1, 4, 9][n];
    const side = Math.sqrt(copies), area = 720, cw = area / side;
    for (let j = 0; j < side; j++) for (let i = 0; i < side; i++)
      ascii(180 + i * cw, 640 + j * cw * 1.2, cw * .94, cw * 1.12, Math.max(10, 18 / Math.sqrt(side)), lumPost, 'rgba(242,240,236,.8)', 7 + i + j * 3 + Math.floor(t * 12));
    // VHS chrome
    gtext('▶ PLAY', 64, 600, 34, OFFW, { wght: 700 });
    const fr = Math.floor(t * 30) % 30;
    gtext(`00:00:${String(Math.floor(t)).padStart(2, '0')}:${String(fr).padStart(2, '0')}`, 1016, 600, 30, OFFW, { align: 'right' });
    if (n >= 2) gtext('CTRL+C  CTRL+V', 64, 1600, 30, 'rgba(242,240,236,.7)', { wght: 700 });
    // tracking band rolling down
    const by = ((t * 600) % (H + 200)) - 100;
    G.globalAlpha = .1; gRect(0, by, W, 60, '#fff'); G.globalAlpha = 1;
    const spike = Math.max(...hits.map((h) => Math.exp(-Math.max(0, t - h) * 14) * (t >= h ? 1 : 0)));
    glitch(.25 + spike * 1.1, Math.floor(t * 30) + 3);
    if (t > 12.0) { const k = seg(t, 12.0, 12.3); gRect(0, 0, W, H * k * .5, '#000'); gRect(0, H - H * k * .5, W, H * k * .5, '#000'); }
    scanlines(.16);
    const lines = ['mesma foto.', 'mesmo texto.', 'mesma promoção.'];
    lines.forEach((s, i) => {
      if (t < hits[i]) return;
      const age = t - hits[i], jit2 = age < .2 ? (hash(Math.floor(t * 30) + i) - .5) * 30 : 0;
      tx(s, 64 + jit2, 190 + i * 128, { size: 132, wght: 900, wdth: 68, color: OFFW, css: `text-shadow:${-6 * (1 - seg(age, 0, .3))}px 0 rgba(255,40,40,.8),${6 * (1 - seg(age, 0, .3))}px 0 rgba(40,220,255,.8);` });
    });
  },
});

// 5 · REPARA (hairline terrain) — "Agora repara: pra onde seu olho foi?"
const P5 = (t) => {
  if (t < 12.5) return null;
  const e = ease(seg(t, 12.5, 12.9)), wx = lerp(-60, 540 + 330 * Math.sin(1.7 * t), e), wy = 1000 + 110 * Math.cos(2.3 * t);
  const k = ease(seg(t, 13.95, 14.4));
  return [lerp(wx, 560, k) + Math.sin(t * 7) * 6 * k, lerp(wy, 1010, k)];
};
scene(12.30, 15.484, 'repara', {
  draw({ t }) {
    fillBg(DARK);
    swissGrid(6, 12, 60, 1, 'rgba(242,240,236,.06)');
    riseWords('agora repara:', 64, 230, t, 12.68, { size: 120, wght: 900, wdth: 78, color: OFFW, stag: .12, outAt: 15.2 });
    riseWords('pra onde seu', 64, 1290, t, 13.96, { size: 92, wght: 700, color: 'rgba(242,240,236,.75)', stag: .1, outAt: 15.2 });
    riseWords('olho foi?', 64, 1385, t, 14.40, { size: 170, wght: 900, wdth: 72, color: OFFW, stag: .1, hl: [0], outAt: 15.25 });
    const p = P5(t);
    if (p) { // HUD reticle on the pointer
      FXC.strokeStyle = ACC; FXC.lineWidth = 3; FXC.beginPath(); FXC.arc(p[0], p[1], 34, 0, TAU); FXC.stroke();
      FXC.beginPath(); FXC.moveTo(p[0] - 60, p[1]); FXC.lineTo(p[0] - 40, p[1]); FXC.moveTo(p[0] + 40, p[1]); FXC.lineTo(p[0] + 60, p[1]); FXC.moveTo(p[0], p[1] - 60); FXC.lineTo(p[0], p[1] - 40); FXC.stroke();
      FXC.font = '700 22px JB'; FXC.fillStyle = ACC; FXC.fillText(`olhar ${Math.round(p[0])},${Math.round(p[1])}`, p[0] + 50, p[1] - 44);
    }
    if (t > 15.3) fxFlash(seg(t, 15.3, 15.484), '#000');
  },
  hair: { fig: 'terrain', x: -150, y: 470, w: 1380, intensity: 1, vars: { '--hairline-plate': DARK, '--hairline-stroke': 2.2, '--hairline-edge': '#ECE8E1', '--hairline-mid': '#8C887F' }, pointer: P5, opacity: (t) => 1 - seg(t, 15.25, 15.45) },
});

// 6 · DROP — "Pra única coisa diferente."
scene(15.484, 17.42, 'drop', {
  draw({ t, lt }) {
    const k8 = Math.floor(lt / S8);
    if (lt < S8 * 4) {
      const looks = [[ACC, INK, 'a única'], [INK, PAPER, 'coisa'], [PAPER, INK, 'coisa'], [ACC, INK, 'diferente.']];
      const [bgc, fg, w] = looks[k8];
      fillBg(bgc);
      const pk = 1 - seg(lt % S8, 0, S8);
      if (k8 === 1) gCirc(540, 960, 380 + 60 * pk, ACC); // the square/circle that moves
      if (k8 === 2) { for (let i = 0; i < 7; i++) gRect(60 + i * 140, 300 + hash(i) * 600, 100, 1300 - hash(i) * 600, i === 4 ? ACC : INK); }
      tx(w, 540, 760, { size: w.length > 8 ? 200 : 250, wght: 900, wdth: 62 + 50 * pk, color: k8 === 2 ? PAPER : fg, align: 'c', css: k8 === 2 ? `-webkit-text-stroke:4px ${INK};` : '' });
      if (k8 === 0) fxFlash(1 - seg(lt, 0, .12), '#fff');
    } else {
      fillBg(INK);
      tx('diferente.', 540, 1420, { size: 210, wght: 900, wdth: 70, color: ACC, align: 'c', rise: seg(lt, S8 * 4, S8 * 4 + S8) });
    }
  },
  paint({ t, lt }) {
    if (lt < S8 * 4) return;
    const r = 420 * backOut(seg(lt, S8 * 4, S8 * 4 + .35));
    if (r < 5) return;
    paint(ellPts(540, 900, r, r, 40, 3), { wash: PAL.paper, ink: PAL.ink, sw: 1.4 });
    clawd(540, 1080, 30, { ...emotions(t, [[16.4, 'surprised'], [16.75, 'starstruck']]), noShadow: true });
  },
});

// 7 · POSTER (Swiss / Neue Musik) — "É isso que eu faço com a sua marca."
scene(17.42, 19.52, 'poster', {
  draw({ t, lt }) {
    fillBg(PAPER);
    const m = 60, cw = (W - 2 * m) / 7;
    for (let i = 0; i <= 7; i++) { const k = snap(seg(lt, i * S16 * .5, i * S16 * .5 + S8)); gLine(m + i * cw, m, m + i * cw, m + k * (H - 2 * m), 'rgba(18,16,19,.16)', 1.5); }
    const heights = [5, 9, 3, 12, 7, 10, 4];
    heights.forEach((hgt, i) => {
      const k = snap(seg(lt, .25 + i * S16, .25 + i * S16 + S16)), y0 = 620;
      gRect(m + i * cw + cw * .18, y0 - hgt * 34 * k, cw * .64, hgt * 34 * k, INK);
    });
    // the exception: an orange circle that ignores the grid, moving linearly
    const ck = seg(t, 18.2, 19.3);
    if (ck > 0) gCirc(lerp(1180, 760, ck), lerp(260, 470, ck), 210, ACC);
    gtext('neue marke', m + 6, 690, 26, INK, { wght: 700 });
    gtext('124 bpm  ·  col 7  ·  row 16', W - m - 6, 690, 22, 'rgba(18,16,19,.6)', { align: 'right' });
    if (ck > 0) gtext(`col ${(5 + ck * 1.37).toFixed(2)}  row ${(-1.2 + ck * 2.6).toFixed(2)}  fora do grid`, W - m - 6, 1640, 22, ACC, { align: 'right', wght: 700 });
    riseWords('é isso que eu faço', 64, 760, t, 17.40, { size: 64, wght: 600, color: INK, stag: .1 });
    riseWords('com a', 64, 860, t, 18.32, { size: 120, wght: 900, wdth: 70, color: INK });
    riseWords('sua', 58, 980, t, 18.50, { size: 330, wght: 900, wdth: 62, color: INK, lh: .82 });
    riseWords('marca.', 58, 1250, t, 18.64, { size: 330, wght: 900, wdth: 62, color: INK, lh: .82 });
  },
});

// 8 · PARAR (hairline phone) — "Vídeos e anúncios que fazem a pessoa parar."
const STOP = 21.36;
const P8 = (t) => { const tt = Math.min(t, STOP); if (tt < 19.6) return null; const k = ease(seg(tt, 19.6, 21.2)); return [lerp(160, 900, k), lerp(900, 1180, k)]; };
scene(19.52, 22.10, 'parar', {
  draw({ t }) {
    fillBg(DARK);
    const tt = Math.min(t, STOP);
    for (let i = 0; i < 26; i++) { // scroll streaks that freeze on "parar"
      const x = 40 + hash(i * 7.7) * 1000, l = 80 + hash(i) * 260, y = ((hash(i * 3) * H + tt * 2400 * (.6 + hash(i * 5))) % (H + 400)) - 200;
      gLine(x, y, x, y + l, `rgba(242,240,236,${t < STOP ? .12 : .05})`, 3);
    }
    riseWords('vídeos e anúncios', 64, 230, t, 19.70, { size: 116, wght: 900, wdth: 74, color: OFFW, stag: .14 });
    riseWords('que fazem a pessoa', 64, 365, t, 20.62, { size: 72, wght: 600, color: 'rgba(242,240,236,.7)', stag: .1 });
    if (t >= STOP) {
      const k = seg(t, STOP, STOP + .12);
      const el = tx('parar.', 70, 1300, { size: 250, wght: 900, wdth: 70, color: INK, bg: ACC, pad: '0 .12em', rot: -3 });
      el.style.transform += ` scale(${lerp(1.35, 1, snap(k))})`;
      gtext('■ pausado', 64, 1250, 30, ACC, { wght: 700 });
      fxFlash(1 - seg(t, STOP, STOP + .1), ACC);
    }
  },
  hair: { fig: 'phone', x: -20, y: 430, w: 1120, intensity: 1, vars: { '--hairline-plate': DARK, '--hairline-stroke': 2.2, '--hairline-edge': '#ECE8E1', '--hairline-mid': '#8C887F' }, pointer: P8, t1: 22.10 },
});

// 9 · LEMBRAR (Claude Animation Base) — "lembrar de você"
scene(22.10, 23.30, 'lembrar', {
  draw({ t }) {
    G.clearRect(0, 0, W, H);
    riseWords('lembrar', 64, 220, t, 22.34, { size: 170, wght: 900, wdth: 70, color: INK, stag: .1 });
    riseWords('de você.', 64, 380, t, 22.66, { size: 170, wght: 900, wdth: 70, color: INK, stag: .12 });
  },
  paint({ t, lt }) {
    paperFull();
    // thought bubble with the brand inside
    const k = backOut(seg(t, 22.45, 22.85));
    if (k > .02) {
      paint(ellPts(380, 1050, 18 * k, 18 * k, 14, 1), { wash: PAL.cream, ink: PAL.ink, sw: 1 });
      paint(ellPts(330, 980, 30 * k, 30 * k, 16, 1.5), { wash: PAL.cream, ink: PAL.ink, sw: 1 });
      paint(ellPts(560, 790, 290 * k, 190 * k, 30, 4), { wash: PAL.cream, ink: PAL.ink, sw: 1.3 });
      const s = 120 * k * (1 + .08 * pulse(t));
      paint(rrPts(560 - s, 790 - s, 2 * s, 2 * s, 28 * k, 2), { wash: ACC, ink: PAL.ink, sw: 1.2 });
      paint(ellPts(560, 790, s * .38, s * .38, 20, 1), { wash: PAL.cream, ink: null });
    }
    clawd(560, 1560, 34, { ...emotions(t, [[22.1, 'thinking'], [22.8, 'idea'], [23.05, 'love']]), lookX: -.2, lookY: -.8 });
    if (lt < .3) brushWipe(.5 + lt / .6);
  },
});

// 10 · DIRECT (tech HUD) — "e chamar no direct."
scene(23.30, 24.66, 'direct', {
  draw({ t }) {
    fillBg(DARK);
    hudRing(820, 1000, 170, t * 2, 'rgba(242,240,236,.25)');
    const msgs = ['oi! vi seu vídeo', 'quanto custa?', 'entrega amanhã?', 'quero dois', 'tem horário sábado?', 'me chama!'];
    const n = clamp(Math.floor((t - 23.32) / S16) + 1, 0, msgs.length);
    for (let i = 0; i < n; i++) {
      const age = t - (23.32 + i * S16), y = 1520 - (n - 1 - i) * 118 - 80 * (1 - snap(seg(age, 0, S16)));
      dBox(64, y, 0, 0, '');
      tx(msgs[i], 64, y, { size: 42, wght: 600, color: INK, bg: OFFW, pad: '.42em .7em', css: 'border-radius:34px 34px 34px 8px;', font: 'a', opacity: snap(seg(age, 0, S16)) });
    }
    const count = n === 0 ? 0 : [1, 3, 8, 14, 21, 27][n - 1];
    gCirc(820, 1000, 120 * (1 + .12 * pulse(t, 8)), ACC);
    gtext(String(count), 820, 1035, 110, INK, { font: 'a', wght: 900, align: 'center' });
    gtext('mensagens novas', 820, 1180, 26, 'rgba(242,240,236,.7)', { align: 'center' });
    riseWords('chamar', 64, 230, t, 23.26, { size: 170, wght: 900, wdth: 70, color: OFFW });
    riseWords('no direct.', 64, 390, t, 23.62, { size: 170, wght: 900, wdth: 70, color: OFFW });
    if (t < 23.4) glitch(1 - seg(t, 23.3, 23.4), 51);
  },
});

// 11 · GRAVAR (VHS viewfinder + ASCII) — "Você não precisa gravar nem aparecer."
scene(24.66, 27.06, 'gravar', {
  draw({ t }) {
    fillBg('#0E0E10');
    const vx = 90, vy = 560, vw = 900, vh = 900;
    const gone = seg(t, 25.98, 26.6);
    ascii(vx + 120, vy + 80, vw - 240, vh - 80, 20, (u, v) => lumPerson(u, v) * (1 - gone) + (hash(Math.floor(u * 50) + Math.floor(v * 40) * 77 + Math.floor(t * 12)) < gone * .25 ? .3 : 0), 'rgba(242,240,236,.85)', Math.floor(t * 12));
    brackets(vx, vy, vw, vh, 90, OFFW, 5);
    gLine(540 - 30, 1010, 540 + 30, 1010, 'rgba(242,240,236,.6)', 2); gLine(540, 980, 540, 1040, 'rgba(242,240,236,.6)', 2);
    const recCut = seg(t, 25.36, 25.36 + S8);
    G.save(); G.translate(vx + 40, vy + 70); G.scale(1, 1 - snap(seg(t, 25.36 + S16, 25.36 + S8 + S16)));
    if (Math.floor(t * 4) % 2 === 0 || t > 25.36) gCirc(20, -12, 18, ACC);
    gtext('REC', 52, 0, 40, OFFW, { wght: 700 }); G.restore();
    if (recCut > 0) gLine(vx + 20, vy + 58, vx + 20 + 180 * snap(recCut), vy + 58, ACC, 5);
    gtext(`00:00:${String(Math.floor(t)).padStart(2, '0')}:${String(Math.floor(t * 30) % 30).padStart(2, '0')}`, vx + vw - 30, vy + 70, 32, OFFW, { align: 'right' });
    gtext('bateria ▮▮▮▯', vx + vw - 30, vy + vh - 30, 26, 'rgba(242,240,236,.7)', { align: 'right' });
    gtext('sem câmera', vx + 30, vy + vh - 30, 26, 'rgba(242,240,236,.7)');
    if (t > 25.98 && t < 26.35) glitch(.8, Math.floor(t * 30));
    scanlines(.14);
    riseWords('você não precisa', 64, 230, t, 24.70, { size: 84, wght: 600, color: 'rgba(242,240,236,.75)', stag: .1 });
    if (t > 25.3) {
      tx('gravar', 64, 330, { size: 170, wght: 900, wdth: 70, color: OFFW, rise: seg(t, 25.36, 25.55) });
      dBox(56, 430, 470 * snap(seg(t, 25.6, 25.6 + S8)), 16, `background:${ACC}`);
    }
    if (t > 25.8) tx('nem aparecer.', 64, 1500, { size: 140, wght: 900, wdth: 70, color: OFFW, rise: seg(t, 25.84, 26.05) });
  },
});

// 12 · NEGÓCIO (painted top / hairline dish bottom) — "Cuida do seu negócio, que a atenção fica comigo."
const P12 = (t) => { if (t < 27.3) return null; const k = seg(t, 27.3, 29.6); return [610 + Math.sin(k * 5.2) * 250, 1215 + Math.cos(k * 3.1) * 25]; };
scene(27.06, 29.96, 'negocio', {
  draw({ t }) {
    fillBg(DARK);
    gRect(0, 990, W, 10, ACC);
    riseWords('cuida do seu negócio,', 64, 200, t, 27.08, { size: 88, wght: 900, wdth: 78, color: INK, stag: .12, z: 3 });
    riseWords('que a atenção', 64, 1030, t, 28.44, { size: 100, wght: 700, color: 'rgba(242,240,236,.8)', stag: .1 });
    riseWords('fica comigo.', 64, 1135, t, 28.88, { size: 170, wght: 900, wdth: 70, color: OFFW, stag: .12, hl: [1] });
    const p = P12(t);
    if (p) { // the dish's line of sight, drawn up to the shop
      G.setLineDash([10, 14]); gLine(610, 1330, 610 + (p[0] - 610) * 1.6, 760, 'rgba(232,98,44,.7)', 3); G.setLineDash([]);
    }
  },
  paint({ t }) {
    paperRect(0, 0, W, 990);
    paint(rectPts(140, 760, 800, 230, 3), { wash: PAL.ochre, ink: PAL.ink, sw: 1.2 }); // counter
    paint(rectPts(140, 730, 800, 40, 2), { wash: PAL.clayDk, ink: PAL.ink, sw: 1 });
    paint(rrPts(700, 640, 90, 100, 18, 2), { wash: PAL.cream, ink: PAL.ink, sw: 1 }); // cup
    for (let i = 0; i < 3; i++) inkLine([[720 + i * 22, 620 - wob(t, 1.3, i) * 6], [730 + i * 22, 590], [722 + i * 22, 560]], .7, PAL.ink, 'inkfine');
    paint(ellPts(250, 640, 60, 80, 16, 3), { wash: PAL.sap, ink: PAL.ink, sw: 1 }); // plant
    paint(rectPts(220, 680, 60, 60, 2), { wash: PAL.clay, ink: PAL.ink, sw: 1 });
    clawd(500, 760, 22, { ...move('sway', t), ...feel('happy', t), hat: 'band', aR: .9 + .4 * wob(t, 2), noShadow: true });
  },
  hair: { fig: 'dish', x: 330, y: 1180, w: 560, intensity: 1, vars: { '--hairline-plate': DARK, '--hairline-stroke': 2.2, '--hairline-edge': '#ECE8E1', '--hairline-mid': '#8C887F' }, pointer: (t) => P12(t) },
});

// 13 · COMENTA (swiss poster, reflowing) — "Comenta MARCA que eu te mostro como a sua ficaria."
scene(29.96, 33.20, 'comenta', {
  draw({ t, lt }) {
    const v = t < 31.96 ? 0 : 1 + (Math.floor((t - 31.96) / BEAT) % 3);
    const bgc = [PAPER, ACC, INK, PAPER][v], fg = [INK, INK, OFFW, INK][v];
    fillBg(bgc);
    swissGrid(6, 12, 60, 1, v === 2 ? 'rgba(242,240,236,.1)' : 'rgba(18,16,19,.1)');
    if (v === 0 || v === 3) gCirc(860, 640, 150, ACC);
    if (v === 2) gCirc(220, 1250, 200, ACC);
    if (v === 1) for (let i = 0; i < 5; i++) gRect(700 + i * 64, 300, 40, 560, INK);
    riseWords('comenta', 64, 230, t, 30.02, { size: 140, wght: 900, wdth: 74, color: fg });
    const al = [0, 0, 1, 2][v];
    tx('MARCA', [58, 58, 540, 1022][al], 400, { size: 330, wght: 900, wdth: 62, color: fg, align: ['l', 'l', 'c', 'r'][al], rise: seg(t, 30.5, 30.75), lh: .86 });
    // comment box typing MARCA
    const typed = 'MARCA'.slice(0, clamp(Math.floor((t - 30.56) / (S16 * .8)) + 1, 0, 5));
    dBox(64, 820, 952, 110, `background:${v === 2 ? '#1E1C21' : '#fff'};border-radius:55px;border:2px solid ${v === 2 ? '#333' : 'rgba(18,16,19,.15)'}`);
    tx(typed || 'adicione um comentário…', 110, 852, { font: 'm', size: 40, wght: 700, color: typed ? (v === 2 ? OFFW : INK) : 'rgba(18,16,19,.4)' });
    if (typed.length === 5) dBox(916, 836, 78, 78, `background:${ACC};border-radius:39px;transform:scale(${1 + .15 * pulse(t, 8)})`);
    riseWords('que eu te mostro como', 64, 1080, t, 30.94, { size: 72, wght: 600, color: fg, stag: .08 });
    riseWords('a sua ficaria.', 64, 1170, t, 31.82, { size: 150, wght: 900, wdth: 70, color: fg, stag: .12 });
  },
});

// 14 · MANDA (feed callback) — "E manda pra quem tem um negócio bom que ninguém tá vendo."
scene(33.20, 36.20, 'manda', {
  draw({ t, lt }) {
    fillBg(DARK);
    const cols = 3, cw = 300, gx = 90, gy = 560;
    for (let j = 0; j < 3; j++) for (let i = 0; i < cols; i++) {
      const x = gx + i * (cw + 15), y = gy + j * (cw * 1.25 + 15);
      if (i === 1 && j === 1) {
        const p = pulse(t, 5), r = .04 * Math.sin(t * 6);
        G.save(); G.translate(x + cw / 2, y + cw * .62); G.rotate(r); G.scale(1 + .06 * p, 1 + .06 * p);
        gRect(-cw / 2, -cw * .62, cw, cw * 1.25, ACC); gCirc(0, -cw * .1, cw * .22, INK); gRect(-cw * .38, cw * .28, cw * .55, 14, INK); G.restore();
      } else post(x, y, cw, cw * 1.25, { card: '#2A292C', tone: '#4D4B48', dark: '#6A6762', badgeC: '#5E5B57' });
    }
    // paper plane leaves the orange post on "manda"
    const k = seg(t, 33.32, 34.6);
    if (k > 0) {
      const p0 = [540, 960], p1 = [1000, 380], pt = arcPt(p0, p1, -160, easeOut(k));
      G.setLineDash([4, 16]); G.strokeStyle = 'rgba(232,98,44,.8)'; G.lineWidth = 5; G.beginPath();
      for (let i = 0; i <= 30; i++) { const q = arcPt(p0, p1, -160, easeOut(k) * i / 30); i ? G.lineTo(q[0], q[1]) : G.moveTo(q[0], q[1]); } G.stroke(); G.setLineDash([]);
      planeIcon(pt[0], pt[1], 46, -.5, OFFW);
    }
    riseWords('manda pra quem tem', 64, 220, t, 33.32, { size: 84, wght: 600, color: 'rgba(242,240,236,.8)', stag: .1 });
    riseWords('um negócio bom', 64, 320, t, 34.08, { size: 140, wght: 900, wdth: 72, color: OFFW, stag: .12 });
    dBox(0, 1440, W, 160, `background:${DARK};opacity:${snap(seg(t, 34.6, 34.8))}`);
    riseWords('que ninguém tá vendo.', 64, 1462, t, 34.72, { size: 92, wght: 800, color: OFFW, stag: .14, hl: [1] });
  },
});

// 15 · END CARD (painted) — CTA hold
scene(36.20, 99, 'end', {
  draw({ t, lt }) {
    G.clearRect(0, 0, W, H);
    tx('comenta', 64, 520, { size: 120, wght: 700, color: INK, rise: seg(t, 36.25, 36.5) });
    tx('MARCA', 52, 640, { size: 360, wght: 900, wdth: 62, color: INK, rise: seg(t, 36.35, 36.65), lh: .84 });
    dBox(64, 965, 920 * snap(seg(t, 36.77, 37.0)), 22, `background:${ACC}`);
    tx('@pedroborela.dev', 64, 1080, { size: 76, wght: 800, color: INK, rise: seg(t, 36.9, 37.15) });
  },
  paint({ t }) {
    paperFull();
    const j = jump(t, 36.45, 36.77, 9);
    clawd(800, 652, 20, { ...emotions(t, [[36.2, 'excited'], [37.1, 'happy']]), dy: j.dy, sq: j.sq, aR: t > 37.2 ? 1.2 + .3 * wob(t, 2) : 0, noShadow: true });
  },
});
