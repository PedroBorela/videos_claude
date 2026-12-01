// "Como comprar na Natureza Em Flores" — site demo, 1080×1920, 48 s.
// Pure function of time: window.seek(t) paints frame t. Timing comes from timeline.js (shared with score.mjs),
// screens are real captures of naturezaemflores.com.br (tools/capture.cjs → tools/prep.py → assets/pages.js).
(() => {
  const CTRL = window.CONTROLES || {};
  const C = (k, d) => (CTRL[k] === undefined || CTRL[k] === '' ? d : CTRL[k]);
  const TL = window.TL, PG = window.PAGES;
  const W = 1080, H = 1920, BAND = 560; // title band height: the phone never rises above it
  const cv = document.getElementById('c');
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');

  // ---------- look ----------
  const BG = C('corFundo', '#F6F1E7'), INK = C('corTexto', '#23291F'), ACC = C('corDestaque', '#F29A02');
  const GREEN = '#21C03B', PAPER = '#FFFDF8', BODY = '#181C16', MUTED = '#6B6F64', LINE = '#E4DCCB';
  const DISP = 'Disp', UI = 'UIF';
  const font = (w, px, fam = UI) => `${w} ${px}px ${fam}`;

  // ---------- time ----------
  const BEAT = 60 / TL.bpm, DUR = TL.beats * BEAT;
  const bt = (t) => t / BEAT; // seconds → beats
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, u) => a + (b - a) * u;
  const seg = (b, b0, b1) => clamp((b - b0) / (b1 - b0));
  const E = {
    lin: (u) => u,
    out3: (u) => 1 - Math.pow(1 - u, 3),
    in3: (u) => u * u * u,
    io3: (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2),
    outX: (u) => (u >= 1 ? 1 : 1 - Math.pow(2, -10 * u)),
    inX: (u) => (u <= 0 ? 0 : Math.pow(2, 10 * u - 10)),
    ioX: (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u < 0.5 ? Math.pow(2, 20 * u - 10) / 2 : (2 - Math.pow(2, -20 * u + 10)) / 2),
    back: (u, s = 1.7) => 1 + (s + 1) * Math.pow(u - 1, 3) + s * Math.pow(u - 1, 2),
    spring: (u) => (u >= 1 ? 1 : 1 - Math.exp(-6.5 * u) * Math.cos(11 * u)),
  };
  const typed = (key, b) => { const [b0, txt, cps] = TL.types[key]; const n = clamp(Math.floor((b - b0) * BEAT * cps + 1e-6), 0, txt.length); return { txt, n, s: txt.slice(0, n), done: n >= txt.length, on: b >= b0 }; };
  const typeTxt = (key, txt, b) => { const [b0, , cps] = TL.types[key]; const n = clamp(Math.floor((b - b0) * BEAT * cps + 1e-6), 0, txt.length); return txt.slice(0, n); };

  // ---------- assets ----------
  const imgs = {};
  const loadImg = (src) => imgs[src] || (imgs[src] = new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; }).then((i) => (imgs[src] = i)));
  const all = [];
  for (const p of Object.values(PG.pages)) for (const t of p.tiles) all.push(loadImg(t[2]));
  window.ready = Promise.all([...all, document.fonts.load(font(400, 100, DISP)), document.fonts.load(font(500, 40)), document.fonts.load(font(600, 40)), document.fonts.load(font(400, 40))]).then(() => document.fonts.ready);

  const DPR = PG.dpr, SW = PG.cssW, SH = 844, CH = 54, VH = SH - CH; // screen css size, browser-chrome height
  const box = (page, k) => PG.pages[page].boxes[k];
  // draw page region (css px) into dest rect
  function pageRegion(page, sx, sy, sw, sh, dx, dy, dw, dh) {
    const P = PG.pages[page], k = dw / sw;
    for (const [ty, th, src] of P.tiles) {
      const im = imgs[src]; if (!im || !im.width) continue;
      const y0 = Math.max(sy * DPR, ty), y1 = Math.min((sy + sh) * DPR, ty + th);
      if (y1 <= y0) continue;
      ctx.drawImage(im, sx * DPR, y0 - ty, sw * DPR, y1 - y0, dx, dy + (y0 / DPR - sy) * k, dw, ((y1 - y0) / DPR) * k);
    }
  }

  // ---------- drawing helpers ----------
  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
  function shadowed(fn, blur = 50, oy = 24, a = 0.22) {
    ctx.save(); ctx.shadowColor = `rgba(24,28,22,${a})`; ctx.shadowBlur = blur; ctx.shadowOffsetY = oy; fn(); ctx.restore();
  }
  function text(str, x, y, f, col, align = 'left', ls = 0) {
    ctx.font = f; ctx.fillStyle = col; ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.letterSpacing = ls + 'px';
    ctx.fillText(str, x, y); ctx.letterSpacing = '0px';
  }
  function wrap(str, f, maxW) {
    ctx.font = f; const out = []; let line = '';
    for (const w of str.split(' ')) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; }
    if (line) out.push(line); return out;
  }
  // a line of type rising out of a mask (never a plain fade)
  function riseLine(str, x, y, f, col, u, { align = 'left', lh = 1.1, size = 100, ls = 0 } = {}) {
    if (u <= 0) return;
    ctx.save();
    ctx.font = f; ctx.letterSpacing = ls + 'px';
    const w = ctx.measureText(str).width + 40;
    const x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x - 20;
    ctx.beginPath(); ctx.rect(x0, y - size * 1.05, w, size * (lh + 0.32)); ctx.clip();
    const e = E.outX(u);
    text(str, x, y + (1 - e) * size * 1.25, f, col, align, ls);
    ctx.restore();
  }
  // leave: line drops back into its mask
  function riseOut(u0, u1) { return u0 - E.in3(u1); }
  function pop(u, fn, cx, cy) {
    if (u <= 0) return;
    const s = E.back(clamp(u), 2.2);
    ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s); ctx.translate(-cx, -cy); fn(); ctx.restore();
  }
  function chip(str, cx, cy, { f = font(500, 38), bg = PAPER, col = INK, icon = null, padX = 34, h = 86, dot = null } = {}) {
    ctx.font = f; const tw = ctx.measureText(str).width + (icon ? 56 : 0) + (dot ? 34 : 0);
    const w = tw + padX * 2;
    shadowed(() => { rr(cx - w / 2, cy - h / 2, w, h, h / 2); ctx.fillStyle = bg; ctx.fill(); }, 30, 12, 0.16);
    let x = cx - w / 2 + padX;
    if (dot) { ctx.beginPath(); ctx.arc(x + 9, cy, 9, 0, 7); ctx.fillStyle = dot; ctx.fill(); x += 34; }
    if (icon) { icon(x + 20, cy, 40, col); x += 56; }
    text(str, x, cy + 13, f, col);
    return w;
  }

  // ---------- icons (line, 2.5px at 24 → scaled) ----------
  function ico(fn) { return (cx, cy, s, col, lw = 2.2) => { ctx.save(); ctx.translate(cx, cy); ctx.scale(s / 24, s / 24); ctx.translate(-12, -12); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); fn(); ctx.restore(); }; }
  const IC = {
    truck: ico(() => { ctx.rect(2, 6, 12, 10); ctx.moveTo(14, 9); ctx.lineTo(18, 9); ctx.lineTo(22, 13); ctx.lineTo(22, 16); ctx.lineTo(14, 16); ctx.stroke(); ctx.beginPath(); ctx.arc(7, 17.5, 2, 0, 7); ctx.moveTo(19, 17.5); ctx.arc(17, 17.5, 2, 0, 7); ctx.fillStyle = PAPER; ctx.fill(); ctx.stroke(); }),
    lock: ico(() => { ctx.roundRect(5, 11, 14, 10, 2); ctx.moveTo(8, 11); ctx.lineTo(8, 8); ctx.arc(12, 8, 4, Math.PI, 0); ctx.lineTo(16, 11); ctx.stroke(); }),
    gift: ico(() => { ctx.rect(3, 8, 18, 4); ctx.rect(5, 12, 14, 9); ctx.moveTo(12, 8); ctx.lineTo(12, 21); ctx.moveTo(12, 8); ctx.bezierCurveTo(9, 2, 4, 5, 8, 8); ctx.moveTo(12, 8); ctx.bezierCurveTo(15, 2, 20, 5, 16, 8); ctx.stroke(); }),
    check: ico(() => { ctx.moveTo(5, 12.5); ctx.lineTo(10, 17.5); ctx.lineTo(19, 7); ctx.stroke(); }),
    card: ico(() => { ctx.roundRect(2.5, 5, 19, 14, 2.5); ctx.moveTo(2.5, 9.5); ctx.lineTo(21.5, 9.5); ctx.moveTo(6, 15); ctx.lineTo(10, 15); ctx.stroke(); }),
    bag: ico(() => { ctx.moveTo(5, 8); ctx.lineTo(19, 8); ctx.lineTo(18, 21); ctx.lineTo(6, 21); ctx.closePath(); ctx.moveTo(9, 8); ctx.lineTo(9, 6); ctx.arc(12, 6, 3, Math.PI, 0); ctx.lineTo(15, 8); ctx.stroke(); }),
    clock: ico(() => { ctx.arc(12, 12, 9, 0, 7); ctx.moveTo(12, 7); ctx.lineTo(12, 12); ctx.lineTo(15.5, 14); ctx.stroke(); }),
    store: ico(() => { ctx.moveTo(3, 9); ctx.lineTo(5, 4); ctx.lineTo(19, 4); ctx.lineTo(21, 9); ctx.closePath(); ctx.moveTo(4.5, 9); ctx.lineTo(4.5, 20); ctx.lineTo(19.5, 20); ctx.lineTo(19.5, 9); ctx.moveTo(10, 20); ctx.lineTo(10, 14); ctx.lineTo(14, 14); ctx.lineTo(14, 20); ctx.stroke(); }),
    user: ico(() => { ctx.arc(12, 8, 4, 0, 7); ctx.moveTo(4, 21); ctx.bezierCurveTo(4, 15, 20, 15, 20, 21); ctx.stroke(); }),
    whats: ico(() => { ctx.moveTo(4, 20); ctx.lineTo(5.3, 16.2); ctx.arc(12, 12, 8.4, 2.6, 2.6 + Math.PI * 1.93); ctx.closePath(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(9, 8.6); ctx.bezierCurveTo(8.4, 11.5, 11.8, 15.4, 15.2, 15); ctx.stroke(); }),
    star: ico(() => { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 4.4 : 10; ctx.lineTo(12 + Math.cos(a) * r, 12.5 + Math.sin(a) * r); } ctx.closePath(); ctx.fill(); }),
    arrow: ico(() => { ctx.moveTo(4, 12); ctx.lineTo(20, 12); ctx.moveTo(14, 6); ctx.lineTo(20, 12); ctx.lineTo(14, 18); ctx.stroke(); }),
  };

  // ---------- phone + camera ----------
  // camera key: screen point (fx,fy) [css] lands on video point (vx,vy) at scale s (video px per css px), rotation r
  const P0 = { fx: SW / 2, fy: SH / 2, vx: 540, vy: 1250, s: 1.5, r: 0 };
  const K = (b, o, ease = 'io3') => [b, { ...P0, ...o }, ease];
  const CAM = [
    K(0, { vy: 3200, r: 0.08 }), K(8, { vy: 3200, r: 0.08 }),
    K(9.2, { fy: 26, vy: 720, s: 2.75 }, 'outX'), K(11.3, { fy: 26, vy: 720, s: 2.75 }),
    K(12.3, {}, 'outX'), K(19.6, {}),
    K(20.4, { s: 1.32, vy: 1330 }, 'outX'), K(23, { s: 1.32, vy: 1330 }), K(24, {}, 'io3'),
    K(25.2, {}), K(26.3, { fy: 470, vy: 1080, s: 2.35 }, 'outX'), K(28.6, { fy: 470, vy: 1080, s: 2.35 }), K(29.6, {}, 'io3'),
    K(32.7, {}), K(33.6, { fy: 470, vy: 1030, s: 2.6 }, 'outX'), K(43.4, { fy: 470, vy: 1030, s: 2.6 }),
    K(44.4, { fy: 560, vy: 1180, s: 1.95 }, 'outX'), K(47.4, { fy: 560, vy: 1180, s: 1.95 }),
    K(48.2, {}, 'outX'), K(51.6, {}), K(52.4, { fy: 700, fx: 250, vx: 560, vy: 1130, s: 2.4 }, 'outX'), K(53.4, { fy: 700, fx: 250, vx: 560, vy: 1130, s: 2.4 }), K(54.2, { fy: 700, vy: 1150, s: 1.9 }),
    K(56.6, { fy: 400, vy: 1120, s: 2.4 }, 'outX'), K(60, { fy: 400, vy: 1120, s: 2.4 }), K(60.8, { fy: 420, vy: 1150, s: 2.1 }, 'io3'),
    K(63.4, { fy: 420, vy: 1150, s: 2.1 }), K(64.2, { fy: 430, vy: 1130, s: 2.3 }, 'io3'), K(66.4, { fy: 430, vy: 1130, s: 2.3 }), K(67, { fy: 520, vy: 1150, s: 1.9 }),
    K(68.2, { vx: -900, vy: 1250, s: 1.5, r: -0.12 }, 'inX'), K(96, { vx: -900, r: -0.12 }),
  ];
  function camAt(b) {
    let i = 0; while (i < CAM.length - 1 && CAM[i + 1][0] <= b) i++;
    if (i >= CAM.length - 1) return CAM[CAM.length - 1][1];
    const [b0, a] = CAM[i], [b1, c, ease] = CAM[i + 1];
    const u = E[ease](seg(b, b0, b1));
    const o = {}; for (const k in a) o[k] = lerp(a[k], c[k], u); return o;
  }
  const toWorld = (st, x, y) => { const dx = (x - st.fx) * st.s, dy = (y - st.fy) * st.s, c = Math.cos(st.r), s = Math.sin(st.r); return [st.vx + dx * c - dy * s, st.vy + dx * s + dy * c]; };
  function withScreen(st, fn) {
    ctx.save(); ctx.translate(st.vx, st.vy); ctx.rotate(st.r); ctx.scale(st.s, st.s); ctx.translate(-st.fx, -st.fy); fn(); ctx.restore();
  }
  function phone(st, drawScreen) {
    withScreen(st, () => {
      const bz = 13;
      shadowed(() => { rr(-bz, -bz, SW + bz * 2, SH + bz * 2, 58); ctx.fillStyle = BODY; ctx.fill(); }, 60, 30, 0.3);
      rr(-bz + 2, -bz + 2, SW + bz * 2 - 4, SH + bz * 2 - 4, 56); ctx.strokeStyle = '#3a4036'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.save(); rr(0, 0, SW, SH, 46); ctx.clip();
      ctx.fillStyle = BG; ctx.fillRect(0, 0, SW, SH);
      drawScreen();
      ctx.restore();
    });
  }
  // browser chrome: status row + URL pill
  function chrome(urlStr, caret, b, loadU = -1) {
    ctx.fillStyle = '#FBF8F1'; ctx.fillRect(0, 0, SW, CH);
    text('9:41', 30, 20, font(600, 12.5), INK);
    ctx.fillStyle = INK; for (let i = 0; i < 4; i++) ctx.fillRect(323 + i * 4, 17 - i * 2.2, 2.6, 3 + i * 2.2);
    rr(343, 9, 22, 11, 3); ctx.lineWidth = 1; ctx.strokeStyle = INK; ctx.stroke(); ctx.fillRect(345, 11, 15, 7);
    rr(16, 25, SW - 32, 24, 12); ctx.fillStyle = '#ECE6D9'; ctx.fill();
    IC.lock(30, 37, 11, MUTED, 2.4);
    text(urlStr, 40, 41.5, font(500, 12.5), INK);
    if (caret) { ctx.font = font(500, 12.5); const w = ctx.measureText(urlStr).width; if (Math.floor(b * 2) % 2 === 0 || !caret.blink) { ctx.fillStyle = ACC; ctx.fillRect(41 + w, 30, 1.6, 15); } }
    if (loadU >= 0 && loadU < 1) { ctx.fillStyle = ACC; ctx.fillRect(16, 51, (SW - 32) * E.out3(loadU), 2.5); }
    ctx.fillStyle = LINE; ctx.fillRect(0, CH - 0.5, SW, 0.5);
  }
  // page viewport with fixed header (header was captured at page top)
  function viewport(page, scroll, { header = true, x = 0 } = {}) {
    ctx.save(); ctx.beginPath(); ctx.rect(0, CH, SW, VH); ctx.clip();
    pageRegion(page, 0, scroll, SW, VH, x, CH, SW, VH);
    if (header && scroll > 1) {
      const hh = box('home', 'header')[3];
      shadowed(() => { ctx.fillStyle = BG; ctx.fillRect(x, CH, SW, hh); }, 14, 3, 0.08);
      pageRegion(page, 0, 0, SW, hh, x, CH, SW, hh);
    }
    ctx.restore();
  }
  const scr = (page, k, scroll) => { const r = box(page, k); return [r[0], r[1] - scroll + CH, r[2], r[3]]; }; // page box → screen css
  // finger tap: dot comes in, presses, orange ring ripples
  function finger(b, tb, x, y, from = [60, 90]) {
    const u = (b - tb);
    if (u < -0.55 || u > 0.7) return;
    const inU = E.out3(seg(u, -0.55, -0.05));
    const px = lerp(x + from[0], x, inU), py = lerp(y + from[1], y, inU);
    const press = u > -0.05 && u < 0.18 ? 0.82 : 1;
    const outA = 1 - seg(u, 0.35, 0.7);
    if (u > 0) {
      const ru = E.out3(seg(u, 0, 0.6));
      ctx.beginPath(); ctx.arc(x, y, 10 + ru * 34, 0, 7); ctx.strokeStyle = `rgba(242,154,2,${(1 - ru) * 0.9})`; ctx.lineWidth = 3.5 * (1 - ru) + 0.5; ctx.stroke();
    }
    ctx.save(); ctx.globalAlpha = outA * clamp(inU * 3);
    ctx.beginPath(); ctx.arc(px, py, 17 * press, 0, 7); ctx.fillStyle = 'rgba(35,41,31,0.28)'; ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(255,253,248,0.95)'; ctx.stroke();
    ctx.restore();
  }
  // reveal typed text: draw the EMPTY capture over the field right of the caret
  // typing inside a captured field: before the first key the EMPTY capture (placeholder) shows;
  // once typing, everything right of the caret is plain field colour (placeholders vanish on the first key)
  const FIELD = '#F7F2E8';
  function typingPatch(pageEmpty, pageFull, k, scroll, typedStr, fullStr, { padX = 13, fs = 15, lines = null, lh = 21, top = 0 } = {}) {
    const [x, y, bw, bh] = box(pageFull, k), sy = y - scroll + CH;
    if (typedStr.length >= fullStr.length) return;
    ctx.save(); ctx.beginPath(); ctx.rect(x + 2, sy + 2, bw - 4, bh - 4); ctx.clip();
    if (!typedStr.length) { pageRegion(pageEmpty, 0, y, SW, bh, 0, sy, SW, bh); ctx.restore(); return; }
    ctx.font = font(400, fs);
    const L = lines || [fullStr];
    let left = typedStr.length, caret = null;
    L.forEach((ln, i) => {
      const n = clamp(left, 0, ln.length); left -= ln.length + (lines ? 1 : 0);
      const rx = x + padX + ctx.measureText(ln.slice(0, n)).width;
      const rowY = lines ? sy + top + i * lh : sy + 3, rowH = lines ? lh : bh - 6;
      ctx.fillStyle = FIELD; ctx.fillRect(n ? rx + 1 : x + 3, rowY, x + bw - rx, rowH);
      if (!caret && n < ln.length) caret = [rx, rowY + (lines ? 3 : bh * 0.25), lines ? lh - 6 : bh * 0.44];
    });
    ctx.restore();
    if (caret) { ctx.fillStyle = ACC; ctx.fillRect(caret[0] + 1, caret[1], 1.6, caret[2]); }
  }
  // the capture browser rendered dates US-style; repaint them the Brazilian way
  function datePatch(px, py, w, h, str, base, col, fs = 16) {
    ctx.fillStyle = FIELD; ctx.fillRect(px, py, w, h);
    text(str, px + 2, base, font(400, fs), col);
  }
  function coverField(pageEmpty, pageFull, k, scroll, inset = 0) {
    const [x, y, bw, bh] = box(pageFull, k), sy = y - scroll + CH;
    ctx.save(); ctx.beginPath(); ctx.rect(x - inset, sy - inset, bw + inset * 2, bh + inset * 2); ctx.clip();
    pageRegion(pageEmpty, 0, y, SW, bh + inset, 0, sy, SW, bh + inset); ctx.restore();
  }

  // ---------- step header (progress bar + kicker + title) ----------
  const STEP_T = [C('passo1', 'Escolha o presente'), C('passo2', 'Escreva o cartão'), C('passo3', 'Adicione à sacola'), C('passo4', 'Diga onde e quando'), C('passo5', 'Pague com Pix ou cartão')];
  const STEP_K = ['Escolha', 'Cartão', 'Sacola', 'Entrega', 'Pagamento'];
  function stepHeader(b) {
    if (b < 15.6 || b >= 76.5) return;
    let cur = 0; for (const [sb, n] of TL.steps) if (b >= sb) cur = n;
    // segmented progress — 5 steps
    const x0 = 72, w = 936, gap = 14, sw = (w - gap * 4) / 5, y = 104;
    const enter = E.outX(seg(b, 15.6, 16.6)), leave = E.in3(seg(b, 75.5, 76.4));
    ctx.save(); ctx.translate(0, -leave * 300);
    for (let i = 0; i < 5; i++) {
      const ui = E.outX(seg(b, 15.6 + i * 0.12, 16.4 + i * 0.12));
      const sx = x0 + i * (sw + gap);
      rr(sx, y, sw * ui, 10, 5); ctx.fillStyle = '#E2D9C6'; ctx.fill();
      const sb = TL.steps[i][0], fu = E.out3(seg(b, sb, sb + 0.8));
      if (fu > 0) { rr(sx, y, sw * fu, 10, 5); ctx.fillStyle = ACC; ctx.fill(); }
      const lu = seg(b, 15.8 + i * 0.12, 16.8 + i * 0.12);
      if (lu > 0) riseLine(STEP_K[i], sx, y + 46, font(i + 1 === cur ? 600 : 500, 25), i + 1 <= cur ? INK : '#A39C8C', lu, { size: 25 });
    }
    ctx.restore();
    // kicker + title for the current step (enters on its beat, leaves just before the next)
    TL.steps.forEach(([sb, n], j) => {
      const end = j === 0 ? 24.2 : j < 4 ? TL.steps[j + 1][0] : 76;
      if (b < sb - 0.1 || b > end) return;
      const out = E.in3(seg(b, end - 0.55, end - 0.05));
      const kick = `PASSO ${n} DE 5`;
      ctx.save(); ctx.translate(0, -out * 40);
      ctx.beginPath(); ctx.rect(0, 150, W, 380); ctx.clip();
      riseLine(kick, 72, 222, font(600, 30), ACC, seg(b, sb, sb + 0.9) - out * 2, { size: 30, ls: 5 });
      const lines = wrap(STEP_T[n - 1], font(400, 104, DISP), 936);
      lines.forEach((ln, i) => riseLine(ln, 68, 338 + i * 112, font(400, 104, DISP), INK, seg(b, sb + 0.15 + i * 0.25, sb + 1.2 + i * 0.25) - out * 2, { size: 104 }));
      ctx.restore();
    });
  }

  // ---------- scenes ----------
  const PHOTO = box('prod', 'photo'); // product photo card on the product page
  function photoCard(cx, cy, w, rot, sc = 1, radius = 44) {
    const h = (w * PHOTO[3]) / PHOTO[2];
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.scale(sc, sc);
    shadowed(() => { rr(-w / 2, -h / 2, w, h, radius); ctx.fillStyle = '#F2EDE2'; ctx.fill(); }, 70, 34, 0.25);
    rr(-w / 2, -h / 2, w, h, radius); ctx.save(); ctx.clip();
    pageRegion('prod', PHOTO[0], PHOTO[1], PHOTO[2], PHOTO[3], -w / 2, -h / 2, w, h);
    ctx.restore(); ctx.restore();
    return h;
  }
  function priceTag(cx, cy, u, str = C('preco', 'R$ 179,90'), rot = -0.08) {
    pop(u, () => {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
      ctx.font = font(600, 46); const w = ctx.measureText(str).width + 70;
      shadowed(() => { rr(-w / 2, -48, w, 96, 48); ctx.fillStyle = ACC; ctx.fill(); }, 30, 12, 0.22);
      text(str, 0, 16, font(600, 46), INK, 'center');
      ctx.restore();
    }, cx, cy);
  }

  // S1 · hook
  function sHook(b) {
    if (b >= 8.6) return;
    const out = E.inX(seg(b, 7.4, 8.3));
    // photo card rises, rotates into place
    const pu = E.spring(seg(b, 0, 1.6));
    const px = 735, py = lerp(1750, 1270, pu) - out * 1500, rot = lerp(0.3, 0.06, pu) - out * 0.15;
    photoCard(px, py, 600, rot);
    // headline
    ctx.save(); ctx.translate(0, -out * 700);
    riseLine(C('gancho1', 'Presente'), 66, 330, font(400, 176, DISP), INK, seg(b, 0.45, 1.5), { size: 176 });
    riseLine(C('gancho2', 'pra hoje?'), 66, 520, font(400, 176, DISP), ACC, seg(b, 1.45, 2.5), { size: 176 });
    // underline swash under "hoje?"
    const su = E.out3(seg(b, 2.6, 3.6));
    if (su > 0) {
      ctx.font = font(400, 176, DISP); const x1 = 66 + ctx.measureText('pra ').width, x2 = 66 + ctx.measureText(C('gancho2', 'pra hoje?')).width;
      ctx.beginPath(); ctx.moveTo(x1, 566); ctx.bezierCurveTo(x1 + (x2 - x1) * 0.3, 548, x1 + (x2 - x1) * 0.7, 586, x2 + 10, 552);
      ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.setLineDash([2000]); ctx.lineDashOffset = 2000 * (1 - su); ctx.stroke(); ctx.setLineDash([]);
    }
    ctx.restore();
    // delivery chip
    ctx.save(); ctx.translate(-out * 900, 0);
    pop(seg(b, 4, 4.7), () => chip(C('ganchoChip', 'Entrega a partir de hoje'), 72 + 300, 690, { icon: IC.truck, f: font(500, 40), h: 92 }), 372, 690);
    ctx.restore();
    // the 5 steps, one per half beat
    ctx.save(); ctx.translate(-out * 900, 0);
    riseLine(C('ganchoLista', 'Como comprar:'), 72, 880, font(600, 34), MUTED, seg(b, 4.6, 5.4), { size: 34, ls: 2 });
    STEP_K.forEach((k, i) => {
      const u = seg(b, 5 + i * 0.5, 5.6 + i * 0.5);
      const y = 975 + i * 130;
      pop(u, () => {
        ctx.beginPath(); ctx.arc(110, y, 38, 0, 7); ctx.fillStyle = i === 0 ? ACC : PAPER; ctx.fill();
        if (i) { ctx.lineWidth = 2.5; ctx.strokeStyle = LINE; ctx.stroke(); }
        text(String(i + 1), 110, y + 14, font(600, 38), INK, 'center');
      }, 110, y);
      riseLine(k, 168, y + 15, font(500, 44), INK, seg(b, 5.1 + i * 0.5, 5.8 + i * 0.5), { size: 44 });
    });
    ctx.restore();
    priceTag(560, 1820 - out * 1500, seg(b, 6.2, 6.9));
  }

  // S2 · site loads on the phone
  const CATS = [['Cestas', 53], ['Importadas', 142], ['Orquídea', 230], ['Buquê Rosas', 318]];
  function sSiteText(b) {
    if (b < 8.5 || b > 16.2) return;
    const out = E.in3(seg(b, 15.2, 15.9));
    ctx.save(); ctx.beginPath(); ctx.rect(0, 100, W, 420); ctx.clip(); ctx.translate(0, -out * 30);
    riseLine(C('siteKicker', 'NO SEU CELULAR'), 72, 200, font(600, 30), ACC, seg(b, 8.6, 9.5) - out * 2, { size: 30, ls: 5 });
    riseLine(C('site1', 'Flores, buquês'), 68, 320, font(400, 104, DISP), INK, seg(b, 12.2, 13.2) - out * 2, { size: 104 });
    riseLine(C('site2', 'e presentes.'), 68, 432, font(400, 104, DISP), INK, seg(b, 12.5, 13.5) - out * 2, { size: 104 });
    ctx.restore();
    // URL big echo while typing (readable at phone size)
    if (b < 12.4) {
      const ty = typed('url', b);
      const u = seg(b, 8.6, 9.4), o = E.in3(seg(b, 11.4, 12.2));
      ctx.save(); ctx.beginPath(); ctx.rect(0, 230, W, 150); ctx.clip();
      const y = 330 + (1 - E.outX(u)) * 140 + o * 140;
      ctx.font = font(600, 64); const w = ctx.measureText(ty.txt).width;
      text(ty.s, 540 - w / 2, y, font(600, 64), INK);
      if (!ty.done || Math.floor(b * 2) % 2 === 0) { ctx.fillStyle = ACC; ctx.fillRect(540 - w / 2 + ctx.measureText(ty.s).width + 6, y - 52, 5, 64); }
      ctx.restore();
    }
  }
  function screenSite(b) {
    const ty = typed('url', b);
    const loadU = seg(b, 11.35, 12.1);
    if (b >= 11.6) {
      const sc = lerp(0, 230, E.io3(seg(b, 12.4, 15.2)));
      // page draws downward from under the URL bar
      const rev = E.outX(seg(b, 11.6, 12.4));
      ctx.save(); ctx.beginPath(); ctx.rect(0, CH, SW, VH * rev); ctx.clip();
      viewport('home', sc);
      ctx.restore();
    }
    chrome(b < 11.4 ? ty.s : C('url', 'naturezaemflores.com.br'), b < 11.4 ? { blink: ty.done } : null, b, loadU);
    finger(b, 11.25, 352, 37);
  }
  function siteStickers(b, st) {
    if (b < 11.9 || b > 16.3) return;
    const sc = lerp(0, 230, E.io3(seg(b, 12.4, 15.2)));
    const dest = [[150, 760], [930, 880], [150, 1500], [930, 1640]];
    CATS.forEach(([name, cx], i) => {
      const t0 = 12 + i * 0.5, u = seg(b, t0, t0 + 0.9);
      if (u <= 0) return;
      const out = E.inX(seg(b, 15.3 + i * 0.1, 16 + i * 0.1));
      const [sx, sy] = toWorld(st, cx, 655 - sc + CH);
      const e = E.back(u, 1.6);
      const x = lerp(sx, dest[i][0], e) + (i % 2 ? 1 : -1) * out * 500, y = lerp(sy, dest[i][1], e);
      const r = lerp(36 * st.s, 108, E.out3(u));
      ctx.save();
      shadowed(() => { ctx.beginPath(); ctx.arc(x, y, r + 8, 0, 7); ctx.fillStyle = PAPER; ctx.fill(); }, 34, 14, 0.2);
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.clip();
      pageRegion('home', cx - 37, 655 - 37, 74, 74, x - r, y - r, r * 2, r * 2);
      ctx.restore();
      if (u > 0.3) pop(seg(b, t0 + 0.2, t0 + 0.8), () => chip(name, x, y + r + 50, { f: font(500, 32), h: 68, padX: 24 }), x, y + r + 50);
    });
  }

  // S3/S4 · home → product
  const IMP_SCROLL = 2880;
  function homeScroll(b) {
    if (b < 16.4) return lerp(0, 230, E.io3(seg(b, 12.4, 15.2)));
    return lerp(230, IMP_SCROLL, E.io3(seg(b, 16.4, 19.4)));
  }
  const CARD = box('home', 'card');
  function screenHome(b) {
    viewport('home', homeScroll(b));
    chrome(C('url', 'naturezaemflores.com.br'), null, b);
    const [x, y, w, h] = scr('home', 'card', IMP_SCROLL);
    finger(b, 20, x + w * 0.5, y + h * 0.35);
    // dim the phone while the card is lifted
    const d = seg(b, 20.2, 20.8) * (1 - seg(b, 23, 23.8));
    if (d > 0) { ctx.fillStyle = `rgba(24,28,22,${0.35 * d})`; ctx.fillRect(0, 0, SW, SH); }
  }
  function liftedCard(b, st) {
    if (b < 20.15 || b >= 24) return;
    const [x, y, w, h] = scr('home', 'card', IMP_SCROLL);
    const [sx, sy] = toWorld(st, x + w / 2, y + h / 2);
    const u = E.back(seg(b, 20.15, 21), 1.3);
    // to the product photo slot on the product page (lands as the page swaps)
    const v = E.io3(seg(b, 22.9, 24));
    const P = scr('prod', 'photo', 0), stP = camAt(24);
    const [tx, ty] = toWorld(stP, P[0] + P[2] / 2, P[1] + P[3] / 2);
    const bigW = 660;
    const cw = lerp(lerp(w * st.s, bigW, u), P[2] * stP.s, v);
    const cx = lerp(lerp(sx, 540, u), tx, v), cy = lerp(lerp(sy, 1180, u), ty, v);
    const rot = lerp(lerp(0, -0.04, u), 0, v);
    // at v the card crops from home-card to just the photo
    const ch = (cw * h) / w;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
    shadowed(() => { rr(-cw / 2, -ch / 2, cw, ch, 26 * cw / w / 2); ctx.fillStyle = BG; ctx.fill(); }, 60, 28, 0.28 * (1 - v));
    rr(-cw / 2, -ch / 2, cw, ch, (18 * cw) / w); ctx.save(); ctx.clip();
    ctx.fillStyle = BG; ctx.fillRect(-cw / 2, -ch / 2, cw, ch);
    pageRegion('home', CARD[0], CARD[1], CARD[2], CARD[3], -cw / 2, -ch / 2, cw, ch);
    ctx.restore(); ctx.restore();
    priceTag(cx + cw * 0.3, cy - ch * 0.36, seg(b, 21, 21.7) - E.in3(seg(b, 22.4, 22.9)) * 2);
  }

  // product page scroll track (prod / prod_gift / prod_gift_filled share the top)
  const GIFT_SCROLL = 1110 - 184, ADD_SCROLL = 1110;
  function prodScroll(b) {
    if (b < 29.6) return lerp(0, 560, E.io3(seg(b, 24.6, 25.8)));
    if (b < 43.5) return lerp(560, GIFT_SCROLL, E.io3(seg(b, 29.4, 31.6)));
    return lerp(GIFT_SCROLL, ADD_SCROLL, E.io3(seg(b, 43.5, 44.5)));
  }
  function screenProduct(b) {
    const sc = prodScroll(b);
    if (b < 32.55) viewport('prod', sc);
    else {
      // gift panel opens: lower part of the closed page slides down to make room
      const g = box('prod', 'gift'), cut = g[1] + g[3], dh = PG.pages.prod_gift.h / DPR - PG.pages.prod.h / DPR;
      const ou = E.out3(seg(b, 32.55, 33.2));
      const filled = 'prod_gift_filled';
      viewport(filled, sc);
      // fields not filled yet: show the empty panel under them
      const T = TL.types;
      const cover = (k, until) => { if (b < until) coverField('prod_gift', filled, k, sc, 1); };
      cover('date', 34.1); cover('period', 34.85);
      { const dy = -sc + CH; b < 34.1 ? datePatch(47, 1287 + dy, 76, 20, 'dd/mm/aaaa', 1303.3 + dy, '#8B8F84') : datePatch(47, 1287 + dy, 76, 20, C('dataBR', '01/12/2026'), 1303.3 + dy, INK); }
      ctx.save(); ctx.beginPath(); ctx.rect(0, CH, SW, VH); ctx.clip();
      if (b < T.de[0] + 3) typingPatch('prod_gift', filled, 'de', sc, typed('de', b).s, 'Lucas');
      if (b < T.para[0] + 3) typingPatch('prod_gift', filled, 'para', sc, typed('para', b).s, 'Mariana');
      typingPatch('prod_gift', filled, 'msg', sc, typed('msg', b).s, T.msg[1], { lines: ['Feliz aniversário, Mari! Que seu dia seja tão', 'iluminado quanto esses girassóis.'], top: 10, lh: 20 });
      ctx.restore();
      if (ou < 1) {
        ctx.save(); ctx.beginPath(); ctx.rect(0, CH + cut - sc, SW, VH); ctx.clip();
        const yOff = dh * ou;
        ctx.fillStyle = BG; ctx.fillRect(0, CH + cut - sc, SW, VH);
        pageRegion('prod', 0, cut, SW, VH, 0, CH + cut - sc + yOff, SW, VH);
        ctx.restore();
      }
      const hh = box('home', 'header')[3];
      if (sc > 1) { ctx.fillStyle = BG; ctx.fillRect(0, CH, SW, hh); pageRegion('prod', 0, 0, SW, hh, 0, CH, SW, hh); }
    }
    // badge on the bag icon once the item lands
    const cb = box('prod', 'cartBtn');
    const bu = seg(b, 46, 46.5);
    if (bu > 0 && b < 48.4) pop(bu, () => { ctx.beginPath(); ctx.arc(cb[0] + cb[2] - 4, CH + cb[1] + 6, 9, 0, 7); ctx.fillStyle = ACC; ctx.fill(); text('1', cb[0] + cb[2] - 4, CH + cb[1] + 10.5, font(600, 12), INK, 'center'); }, cb[0] + cb[2] - 4, CH + cb[1] + 6);
    chrome(C('url', 'naturezaemflores.com.br') + '/produto', null, b);
    // taps
    const gb = scr('prod', 'gift', GIFT_SCROLL);
    finger(b, 32.5, gb[0] + gb[2] * 0.7, gb[1] + gb[3] / 2);
    const db = scr('prod_gift', 'date', GIFT_SCROLL), pb = scr('prod_gift', 'period', GIFT_SCROLL);
    finger(b, 34, db[0] + db[2] * 0.5, db[1] + db[3] / 2, [30, 60]);
    finger(b, 34.75, pb[0] + pb[2] * 0.5, pb[1] + pb[3] / 2, [-40, 50]);
    const ab = scr('prod_gift', 'addBtn', ADD_SCROLL);
    finger(b, 45, ab[0] + ab[2] * 0.5, ab[1] + ab[3] / 2);
    // button squash on tap
    const sq = seg(b, 44.95, 45.35);
    if (sq > 0 && sq < 1) {
      const k = 1 - 0.06 * Math.sin(sq * Math.PI);
      ctx.save(); ctx.translate(ab[0] + ab[2] / 2, ab[1] + ab[3] / 2); ctx.scale(k, k);
      ctx.fillStyle = BG; ctx.fillRect(-ab[2] / 2 / k, -ab[3] / 2 / k, ab[2] / k, ab[3] / k);
      pageRegion('prod_gift_filled', ab[0], box('prod_gift', 'addBtn')[1], ab[2], ab[3], -ab[2] / 2, -ab[3] / 2, ab[2], ab[3]);
      ctx.restore();
    }
  }
  function productCallouts(b, st) {
    // chips around the zoomed title/price
    const items = [[26, '3 girassóis naturais', 300, 1500], [27, '3 rosas naturais', 760, 1640], [28, 'Montado à mão pela loja', 470, 1780]];
    items.forEach(([tb, str, x, y], i) => {
      const out = E.inX(seg(b, 28.9, 29.5));
      pop(seg(b, tb, tb + 0.7), () => chip(C('chipProduto' + (i + 1), str), x, y + out * 700, { dot: i === 2 ? null : (i ? '#C8202F' : ACC), icon: i === 2 ? IC.gift : null }), x, y);
    });
  }
  function productText(b) {
    if (b < 24.3 || b > 32.1) return;
    const out = E.in3(seg(b, 31.2, 31.9));
    ctx.save(); ctx.beginPath(); ctx.rect(0, 100, W, 440); ctx.clip();
    riseLine(C('produtoKicker', 'PASSO 1 · ESCOLHA'), 72, 222, font(600, 30), ACC, seg(b, 24.3, 25) - out * 2, { size: 30, ls: 5 });
    riseLine(C('produto1', 'Foto, detalhes'), 68, 338, font(400, 104, DISP), INK, seg(b, 24.5, 25.4) - out * 2, { size: 104 });
    riseLine(C('produto2', 'e preço claro.'), 68, 450, font(400, 104, DISP), INK, seg(b, 24.8, 25.7) - out * 2, { size: 104 });
    ctx.restore();
  }

  // S5 · the printed card the shop sends with the flowers
  function giftCard(b) {
    if (b < 38.4 || b > 44.6) return;
    const u = seg(b, 38.4, 39.3), out = E.inX(seg(b, 43.4, 44.3));
    const cx = 540 + out * 200, cy = 1560 - out * 1900, rot = -0.035 + out * 0.4;
    pop(u, () => {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
      const w = 880, h = 470;
      shadowed(() => { rr(-w / 2, -h / 2, w, h, 18); ctx.fillStyle = PAPER; ctx.fill(); }, 60, 26, 0.28);
      ctx.fillStyle = ACC; ctx.fillRect(-w / 2, -h / 2, 16, h);
      rr(-w / 2 + 40, -h / 2 + 28, w - 76, h - 56, 10); ctx.strokeStyle = LINE; ctx.lineWidth = 2; ctx.stroke();
      text('Para Mariana', -w / 2 + 80, -h / 2 + 108, font(400, 54, DISP), INK);
      const msg = typed('msg', b).s;
      const lines = wrap(TL.types.msg[1], font(400, 40, DISP), w - 170);
      let left = msg.length;
      lines.forEach((ln, i) => { const n = clamp(left, 0, ln.length); left -= ln.length + 1; text(ln.slice(0, n), -w / 2 + 80, -h / 2 + 190 + i * 56, font(400, 40, DISP), '#3B4234'); });
      text('— Lucas', w / 2 - 80, h / 2 - 62, font(500, 34), MUTED, 'right');
      ctx.restore();
    }, cx, cy);
    pop(seg(b, 41, 41.6), () => chip(C('cartaoChip', 'A loja imprime e entrega junto'), 540, 1872 - out * 1900, { icon: IC.gift, f: font(500, 34), h: 80 }), 540, 1872);
  }

  // S6 · item flies into the bag
  function flyToBag(b, st) {
    const u = seg(b, 45.15, 46);
    if (u <= 0 || u >= 1) return;
    const ab = scr('prod_gift', 'addBtn', ADD_SCROLL), cb = box('prod', 'cartBtn');
    const [x0, y0] = toWorld(st, ab[0] + ab[2] / 2, ab[1]);
    const [x1, y1] = toWorld(st, cb[0] + cb[2] / 2, CH + cb[1] + cb[3] / 2);
    const e = E.io3(u);
    const x = lerp(x0, x1, e), y = lerp(y0, y1, e) - Math.sin(e * Math.PI) * 420;
    const s = lerp(240, 40, E.in3(u));
    ctx.save(); ctx.translate(x, y); ctx.rotate(e * 0.6);
    ctx.beginPath(); ctx.arc(0, 0, s / 2, 0, 7); ctx.fillStyle = PAPER; ctx.fill(); ctx.clip();
    const c = 0.62; pageRegion('prod', PHOTO[0] + PHOTO[2] * (1 - c) / 2, PHOTO[1] + PHOTO[3] * 0.2, PHOTO[2] * c, PHOTO[2] * c, -s / 2, -s / 2, s, s);
    ctx.restore();
  }
  function addText(b) {
    // second line under the step title during "sacola"
    if (b < 49.6 || b > 56) return;
    const out = E.in3(seg(b, 55.2, 55.9));
    ctx.save(); ctx.beginPath(); ctx.rect(0, 420, W, 120); ctx.clip();
    riseLine(C('sacolaLinha', '+ um mimo, se quiser.'), 72, 500, font(500, 48), MUTED, seg(b, 49.6, 50.5) - out * 2, { size: 48 });
    ctx.restore();
  }

  // S7 · drawer
  const DR = { plus: [334, 454], fin: [195, 760], ferrero: [24, 255, 342, 90], sub: [210, 668, 160, 40] };
  function screenBag(b) {
    // product page stays underneath
    viewport('prod_gift_filled', ADD_SCROLL);
    chrome(C('url', 'naturezaemflores.com.br') + '/produto', null, b);
    const u = E.outX(seg(b, 48, 48.8));
    const pg = b < 51.1 ? 'drawer' : 'drawer2';
    ctx.fillStyle = `rgba(24,28,22,${0.3 * u})`; ctx.fillRect(0, CH, SW, VH);
    ctx.save(); ctx.beginPath(); ctx.rect(0, CH, SW, VH); ctx.clip();
    pageRegion(pg, 0, 0, SW, SH, SW * (1 - u), CH, SW, SH);
    ctx.restore();
    finger(b, 51, DR.plus[0], CH + DR.plus[1]);
    finger(b, 54, DR.fin[0], CH + DR.fin[1]);
  }
  function bagCallouts(b, st) {
    // Ferrero lifts out of the list
    const u = seg(b, 51.3, 52), out = E.inX(seg(b, 53.4, 54));
    if (u > 0 && b < 54.2) {
      const [fx, fy, fw, fh] = DR.ferrero;
      const [sx, sy] = toWorld(st, fx + fw / 2, CH + fy + fh / 2);
      const e = E.back(u, 1.5);
      const x = lerp(sx, 470, e) - out * 1200, y = lerp(sy, 1730, e);
      const w = lerp(fw * st.s, 700, e), h = (w * fh) / fw;
      ctx.save(); ctx.translate(x, y); ctx.rotate(-0.04 * e);
      shadowed(() => { rr(-w / 2, -h / 2, w, h, 26); ctx.fillStyle = PAPER; ctx.fill(); }, 50, 22, 0.25);
      rr(-w / 2, -h / 2, w, h, 26); ctx.clip();
      pageRegion('drawer2', fx, fy, fw, fh, -w / 2, -h / 2, w, h);
      ctx.restore();
      pop(seg(b, 51.5, 52.1), () => chip('+ R$ 7,90', x + 300, y - 120, { bg: ACC, f: font(600, 40) }), x + 310, y - 110);
    }
  }

  // S8 · checkout
  function coScroll(b) {
    if (b < 60.2) return 0;
    if (b < 63.6) return lerp(0, 640, E.io3(seg(b, 59.8, 60.8)));
    if (b < 66.6) return lerp(640, 1880, E.io3(seg(b, 63.4, 64.3)));
    return lerp(1880, 3420, E.io3(seg(b, 66.1, 66.9)));
  }
  function screenCheckout(b) {
    const sc = coScroll(b), F = 'checkout_filled', X = 'checkout';
    const wipe = E.outX(seg(b, 55.4, 56.2));
    if (b < 56.2) { screenBag(b); ctx.save(); ctx.beginPath(); ctx.rect(0, CH + VH * (1 - wipe), SW, VH * wipe); ctx.clip(); }
    viewport(F, sc);
    ctx.save(); ctx.beginPath(); ctx.rect(0, CH, SW, VH); ctx.clip();
    typingPatch(X, F, 'nome', sc, typed('nome', b).s, TL.types.nome[1]);
    typingPatch(X, F, 'zap', sc, typed('zap', b).s, TL.types.zap[1]);
    if (b < 61.5) coverField(X, F, 'email', sc);
    typingPatch(X, F, 'cep', sc, typed('cep', b).s, TL.types.cep[1]);
    // the rest of the address fills once the CEP is in
    const cep = box(F, 'cep'), addrTop = cep[1] + cep[3] + 6;
    const au = seg(b, 62.75, 63.3);
    if (au < 1) { ctx.save(); ctx.beginPath(); ctx.rect(40, addrTop - sc + CH + (330 * E.out3(au)), 310, 330 * (1 - E.out3(au))); ctx.clip(); pageRegion(X, 0, addrTop, SW, 330, 0, addrTop - sc + CH, SW, 330); ctx.restore(); }
    datePatch(54, 2232 - sc + CH, 90, 20, 'dd/mm/aaaa', 2247 - sc + CH, '#4A4E44', 15.5);
    if (b < 64.5) coverField(X, F, 'hoje', sc, 2);
    if (b < 65.5) coverField(X, F, 'tarde', sc, 2);
    ctx.restore();
    if (sc > 1) { const hh = box('home', 'header')[3]; ctx.fillStyle = BG; ctx.fillRect(0, CH, SW, hh); pageRegion(F, 0, 0, SW, hh, 0, CH, SW, hh); }
    chrome(C('url', 'naturezaemflores.com.br') + '/checkout', null, b);
    if (b < 56.2) ctx.restore();
    const S = (k, s) => scr(F, k, s);
    let r = S('entrega', 640); finger(b, 60.5, r[0] + 60, r[1] + r[3] / 2);
    r = S('hoje', 1880); finger(b, 64.5, r[0] + r[2] / 2, r[1] + r[3] / 2);
    r = S('tarde', 1880); finger(b, 65.5, r[0] + r[2] / 2, r[1] + r[3] / 2);
    r = S('salvar', 3420); finger(b, 67, r[0] + r[2] / 2, r[1] + r[3] / 2);
  }
  function checkoutCallouts(b) {
    const out1 = E.inX(seg(b, 63.2, 63.8));
    pop(seg(b, 61, 61.6), () => chip(C('chipRetirada', 'Ou retire na loja, sem taxa'), 540 + out1 * 1000, 1800, { icon: IC.store, f: font(500, 36), h: 84 }), 540, 1800);
    const out2 = E.inX(seg(b, 67, 67.6));
    pop(seg(b, 66, 66.6), () => chip(C('chipPreparo', 'Preparo em 2 a 3 horas'), 540 - out2 * 1000, 1800, { icon: IC.clock, f: font(500, 36), h: 84 }), 540, 1800);
  }

  // S9 · payment (motion graphics, real copy from the checkout)
  function sPay(b) {
    if (b < 68 || b > 76.8) return;
    const out = E.inX(seg(b, 75.6, 76.5));
    ctx.save(); ctx.translate(0, -out * 1900);
    // two method tiles
    const tile = (tb, x, label, sub, icon) => {
      const u = seg(b, tb, tb + 0.8);
      pop(u, () => {
        ctx.save(); ctx.translate(x, 790); ctx.rotate((x < 540 ? -1 : 1) * 0.03 * (1 - E.out3(u)));
        shadowed(() => { rr(-220, -190, 440, 380, 40); ctx.fillStyle = PAPER; ctx.fill(); }, 50, 22, 0.18);
        icon(0, -64, 110, INK, 1.8);
        text(label, 0, 80, font(400, 76, DISP), INK, 'center');
        text(sub, 0, 136, font(500, 30), MUTED, 'center');
        ctx.restore();
      }, x, 790);
    };
    tile(69, 300, 'Pix', 'na hora', (x, y, s, c) => { ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4); const k = s * 0.5; rr(-k / 2, -k / 2, k, k, k * 0.18); ctx.lineWidth = 7; ctx.strokeStyle = ACC; ctx.stroke(); rr(-k / 5, -k / 5, k / 2.5, k / 2.5, 6); ctx.fillStyle = ACC; ctx.fill(); ctx.restore(); });
    tile(70, 780, 'Cartão', 'crédito', IC.card);
    pop(seg(b, 71, 71.6), () => chip(C('chipSeguro', 'Pagamento seguro pelo Mercado Pago'), 540, 1080, { icon: IC.lock, f: font(500, 34), h: 84 }), 540, 1080);
    // what happens next
    const rows = [[72.5, C('pago1', 'Pedido confirmado'), ACC], [73.5, C('pago2', 'O preparo começa na aprovação'), INK], [74.5, C('pago3', 'Acompanhe em Minha conta'), INK]];
    rows.forEach(([tb, str], i) => {
      const y = 1300 + i * 150, u = seg(b, tb, tb + 0.7);
      pop(u, () => { ctx.beginPath(); ctx.arc(130, y, 42, 0, 7); ctx.fillStyle = i === 0 ? ACC : PAPER; ctx.fill(); if (i) { ctx.lineWidth = 3; ctx.strokeStyle = LINE; ctx.stroke(); } IC.check(130, y, 44, INK, 2.8); }, 130, y);
      if (i < 2) { const lu = E.out3(seg(b, tb + 0.4, tb + 1)); ctx.fillStyle = LINE; ctx.fillRect(128, y + 46, 4, 58 * lu); }
      riseLine(str, 200, y + 16, font(500, 46), INK, seg(b, tb + 0.1, tb + 0.9), { size: 46 });
    });
    ctx.restore();
  }

  // S10 · reviews (verbatim from the site's "Quem recebeu, conta")
  const REVIEWS = [
    ['“Eu ameiii adoreiiii é minha namorada chorou de emoção”', 'Hevelyn V.', 'Buquê Minimalista de Crisântemos'],
    ['“Fiz o pedido de Vitória (ES) para ser entregue em Manhuaçu. Super atenciosos.”', 'Evandro L.', 'Arranjo Especial'],
    ['“Atendimento nota 1000! Flores lindas”', 'Otaviano R.', 'Buquê de 12 Rosas Importadas'],
  ];
  function sProof(b) {
    if (b < 75.8 || b > 84.6) return;
    const out = E.inX(seg(b, 83.3, 84.1));
    ctx.save(); ctx.beginPath(); ctx.rect(0, 100, W, 460); ctx.clip();
    riseLine(C('provaKicker', 'DEPOIMENTOS'), 72, 222, font(600, 30), ACC, seg(b, 76, 76.8) - out * 2, { size: 30, ls: 5 });
    riseLine(C('prova1', 'Quem recebeu,'), 68, 338, font(400, 104, DISP), INK, seg(b, 76.2, 77.1) - out * 2, { size: 104 });
    riseLine(C('prova2', 'conta.'), 68, 450, font(400, 104, DISP), INK, seg(b, 76.45, 77.35) - out * 2, { size: 104 });
    ctx.restore();
    REVIEWS.forEach(([q, who, about], i) => {
      const tb = TL.proofCards[i], u = seg(b, tb, tb + 0.9);
      if (u <= 0) return;
      const side = i % 2 ? 1 : -1;
      const x = 540 + (1 - E.back(u, 1.25)) * side * 1150 + out * side * -1250;
      const y = [800, 1185, 1570][i];
      const rot = [-0.025, 0.02, -0.012][i] + side * 0.06 * (1 - E.out3(u));
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
      const w = 920, lines = wrap(q, font(400, 48, DISP), w - 140), h = 210 + lines.length * 60;
      shadowed(() => { rr(-w / 2, -h / 2, w, h, 36); ctx.fillStyle = PAPER; ctx.fill(); }, 50, 22, 0.2);
      for (let s = 0; s < 5; s++) IC.star(-w / 2 + 84 + s * 42, -h / 2 + 62, 36, GREEN);
      lines.forEach((ln, j) => text(ln, -w / 2 + 66, -h / 2 + 146 + j * 60, font(400, 48, DISP), INK));
      text(who, -w / 2 + 66, h / 2 - 34, font(600, 32), INK);
      ctx.font = font(600, 32); const ww = ctx.measureText(who + '  ').width;
      text('sobre ' + about, -w / 2 + 66 + ww, h / 2 - 34, font(400, 28), MUTED);
      ctx.restore();
    });
  }

  // S11 · CTA
  function sCta(b) {
    if (b < 83.6) return;
    // orange floods up from the bottom edge, diagonal
    const u = E.ioX(seg(b, 83.6, 84.4));
    ctx.save();
    ctx.beginPath(); ctx.moveTo(0, H + 300 - u * (H + 700)); ctx.lineTo(W, H + 50 - u * (H + 700)); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
    ctx.fillStyle = ACC; ctx.fill(); ctx.clip();
    riseLine(C('cta1', 'Peça agora'), 66, 330, font(400, 190, DISP), INK, seg(b, 84.2, 85.1), { size: 190 });
    riseLine(C('cta2', 'pelo site.'), 66, 530, font(400, 190, DISP), INK, seg(b, 84.5, 85.4), { size: 190 });
    // the URL bar
    const bu = seg(b, 85, 85.8);
    pop(bu, () => {
      shadowed(() => { rr(60, 640, 960, 150, 75); ctx.fillStyle = PAPER; ctx.fill(); }, 40, 16, 0.22);
      IC.lock(130, 715, 46, MUTED, 2.4);
      const s = typeTxt('ctaUrl', C('url', 'naturezaemflores.com.br'), b);
      ctx.font = font(600, 56); const fw = ctx.measureText(C('url', 'naturezaemflores.com.br')).width;
      const scale = Math.min(1, 700 / fw);
      ctx.save(); ctx.translate(176, 735); ctx.scale(scale, scale); text(s, 0, 0, font(600, 56), INK);
      if (s.length < C('url', 'naturezaemflores.com.br').length || Math.floor(b * 2) % 2 === 0) { ctx.fillStyle = ACC; ctx.fillRect(ctx.measureText(s).width + 6, -46, 5, 56); }
      ctx.restore();
      // go button
      const gp = b > 87.9 && b < 88.3 ? 0.9 : 1;
      ctx.save(); ctx.translate(942, 715); ctx.scale(gp, gp);
      ctx.beginPath(); ctx.arc(0, 0, 54, 0, 7); ctx.fillStyle = INK; ctx.fill(); IC.arrow(0, 0, 50, PAPER, 2.6);
      ctx.restore();
    }, 540, 715);
    // finger presses go
    if (b > 87.4 && b < 89) {
      const fu = b - 88, inU = E.out3(seg(fu, -0.6, -0.05)), x = lerp(1010, 942, inU), y = lerp(860, 715, inU);
      if (fu > 0) { const ru = E.out3(seg(fu, 0, 0.6)); ctx.beginPath(); ctx.arc(942, 715, 54 + ru * 90, 0, 7); ctx.strokeStyle = `rgba(255,253,248,${1 - ru})`; ctx.lineWidth = 6 * (1 - ru) + 1; ctx.stroke(); }
      ctx.save(); ctx.globalAlpha = 1 - seg(fu, 0.3, 0.8); ctx.beginPath(); ctx.arc(x, y, fu > -0.05 && fu < 0.18 ? 36 : 42, 0, 7); ctx.fillStyle = 'rgba(35,41,31,0.3)'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = PAPER; ctx.stroke(); ctx.restore();
    }
    // WhatsApp + hours
    pop(seg(b, 89, 89.6), () => {
      shadowed(() => { rr(60, 850, 960, 130, 65); ctx.fillStyle = INK; ctx.fill(); }, 30, 12, 0.2);
      ctx.beginPath(); ctx.arc(140, 915, 44, 0, 7); ctx.fillStyle = GREEN; ctx.fill(); IC.whats(140, 915, 52, PAPER, 2.4);
      text(C('ctaWhats', 'Ou peça no WhatsApp'), 208, 905, font(500, 34), '#CFC8B8');
      text(C('whats', '(33) 98438-4617'), 208, 950, font(600, 44), PAPER);
    }, 540, 915);
    pop(seg(b, 90, 90.6), () => chip(C('horario', 'Seg a sex 8h30–19h30 · Sáb 8h30–15h30'), 540, 1050, { icon: IC.clock, f: font(500, 32), h: 78, bg: '#FFF4DF' }), 540, 1050);
    // product + logo plate
    const pu = E.spring(seg(b, 89.6, 91.2));
    photoCard(700, lerp(2600, 1400, pu), 420, lerp(0.25, 0.05, pu));
    pop(seg(b, 91, 91.7), () => {
      ctx.save(); ctx.translate(290, 1430); ctx.rotate(-0.05);
      shadowed(() => { rr(-230, -110, 460, 220, 36); ctx.fillStyle = BG; ctx.fill(); }, 40, 16, 0.22);
      const lw = 360, lh = lw * (167 - 48) / (341 - 48);
      pageRegion('home', 48 / DPR, 48 / DPR, (341 - 48) / DPR, (167 - 48) / DPR, -lw / 2, -lh / 2, lw, lh);
      ctx.restore();
    }, 290, 1430);
    // final line
    riseLine(C('ctaFinal', 'Entrega a partir de hoje.'), 540, 1830, font(500, 50), INK, seg(b, 92, 92.8), { size: 50, align: 'center' });
    ctx.restore();
  }

  // ---------- frame ----------
  function paint(t) {
    const b = bt(t);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
    const st = camAt(b);

    sHook(b);
    if (b >= 8 && b < 69) {
      ctx.save(); ctx.beginPath(); ctx.rect(0, BAND, W, H - BAND); ctx.clip();
      phone(st, () => {
        if (b < 16) screenSite(b);
        else if (b < 24) screenHome(b);
        else if (b < 48) screenProduct(b);
        else if (b < 55.4) screenBag(b);
        else screenCheckout(b);
      });
      ctx.restore();
      // soft edge where the screen slides under the title band
      const g = ctx.createLinearGradient(0, BAND, 0, BAND + 26); g.addColorStop(0, 'rgba(24,28,22,0.10)'); g.addColorStop(1, 'rgba(24,28,22,0)');
      ctx.fillStyle = g; ctx.fillRect(0, BAND, W, 26);
    }
    sSiteText(b); siteStickers(b, st);
    stepHeader(b);
    liftedCard(b, st);
    productText(b); productCallouts(b, st);
    giftCard(b);
    flyToBag(b, st);
    addText(b); bagCallouts(b, st);
    checkoutCallouts(b);
    sPay(b);
    sProof(b);
    sCta(b);
  }

  let MB = 1;
  window.setMB = (n) => { MB = Math.max(1, n | 0); };
  window.seek = (t) => { paint(clamp(t, 0, DUR - 1e-4)); };
  window.DUR = DUR;

  // preview: /?play
  if (location.search.includes('play')) {
    document.body.classList.add('play');
    window.ready.then(() => {
      const au = new Audio('out/score.wav'); let t0 = null;
      const loop = (now) => { if (t0 !== null) window.seek(((now - t0) / 1000) % DUR); requestAnimationFrame(loop); };
      cv.onclick = () => { t0 = performance.now(); au.currentTime = 0; au.play(); };
      window.seek(0); requestAnimationFrame(loop);
    });
  } else window.ready.then(() => window.seek(0));
})();
