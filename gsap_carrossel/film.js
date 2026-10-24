// Animated carousel: the same 8 slides from slides.js on one 1080x1350 stage, each one a pure function of time.
// window.seek(t) paints frame t of the whole run (slides back to back); render.mjs cuts it into one looping MP4 per slide.
import { S, mount } from './slides.js';
import { T, BEAT, START, DUR, FPS } from './tempo.js';
import { penArrow } from './lib.js';

const CTRL = window.CONTROLES || {};
const num = (k, d) => (CTRL[k] === undefined || CTRL[k] === '' || !Number.isFinite(+CTRL[k]) ? d : +CTRL[k]);
const FORCA = num('forcaIma', 0.4), STAG = num('atrasoLinhas', 0.08), LENTO = num('cameraLenta', 0.3);

// ---------- easing + time ----------
const cl = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const mix = (a, b, p) => a + (b - a) * p;
const sstep = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const E = {
  lin: (x) => x,
  expo: (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x)),
  p2i: (x) => x * x,
  p2o: (x) => 1 - (1 - x) * (1 - x),
  p3o: (x) => 1 - Math.pow(1 - x, 3),
  p3io: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
  back: (x) => { const c1 = 1.9, c3 = c1 + 1; return x <= 0 ? 0 : 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); },
};
const P = (b, a, d, e = E.p3o) => e(cl((b - a) / d)); // progress over beats
const Ps = (u, a, d, e = E.p3o) => e(cl((u - a * BEAT) / d)); // start in beats, duration in seconds
const bump = (b, a, d) => { const x = (b - a) / d; return x <= 0 || x >= 1 ? 0 : Math.sin(Math.PI * x); };
const bumps = (b, list, d) => Math.max(0, ...list.map((a) => bump(b, a, d)));

// time-keyed smooth path (Hermite through [beat, x, y] keys)
function track(keys, b) {
  if (b <= keys[0][0]) return [keys[0][1], keys[0][2]];
  const n = keys.length - 1;
  if (b >= keys[n][0]) return [keys[n][1], keys[n][2]];
  let i = 0; while (keys[i + 1][0] < b) i++;
  const k0 = keys[i], k1 = keys[i + 1], h = k1[0] - k0[0], s = (b - k0[0]) / h;
  const tan = (j, c) => (j <= 0 || j >= n ? 0 : (keys[j + 1][c] - keys[j - 1][c]) / (keys[j + 1][0] - keys[j - 1][0]));
  const h00 = 2 * s ** 3 - 3 * s * s + 1, h10 = s ** 3 - 2 * s * s + s, h01 = -2 * s ** 3 + 3 * s * s, h11 = s ** 3 - s * s;
  return [1, 2].map((c) => h00 * k0[c] + h10 * h * tan(i, c) + h01 * k1[c] + h11 * h * tan(i + 1, c));
}

// damped spring chasing target(u), integrated from 0 every call (pure: depends only on u)
function spring(target, u, { k = 170, c = 15, dt = 1 / 240 } = {}) {
  let x = 0, y = 0, vx = 0, vy = 0;
  const hist = [[0, 0]], n = Math.ceil(u / dt);
  for (let i = 1; i <= n; i++) {
    const [tx, ty] = target(i * dt);
    vx += (k * (tx - x) - c * vx) * dt; vy += (k * (ty - y) - c * vy) * dt;
    x += vx * dt; y += vy * dt; hist.push([x, y]);
  }
  return (t) => hist[Math.round(cl(t / dt, 0, n))];
}

// ---------- element ops (every call sets everything it touches, so frames never depend on each other) ----------
const vis = (n, on) => { n.style.visibility = on ? '' : 'hidden'; };
const tf = (n, s) => { n.style.transform = s; };
const box = (n) => { n.style.transformBox = 'fill-box'; n.style.transformOrigin = 'center'; };
function pop(n, p, { from = 0, spin = 0, svg = false, base = '' } = {}) {
  if (svg) box(n);
  vis(n, p > 0);
  tf(n, `${base} scale(${mix(from, 1, p)}) rotate(${spin * (1 - p)}deg)`);
}
function dash(n, p) {
  const L = n.__L || 1;
  n.style.strokeDasharray = `${L} ${L + 40}`; n.style.strokeDashoffset = `${L * (1 - p)}`; vis(n, p > 0);
}
// pen() strokes come in pairs (ink + thin wet edge); pairs are drawn one after another by length
function pen(g, p) {
  const ps = g.__ps; let tot = 0, acc = 0;
  for (let i = 0; i < ps.length; i += 2) tot += ps[i].__L;
  for (let i = 0; i < ps.length; i += 2) { const L = ps[i].__L, q = cl((p * tot - acc) / L); dash(ps[i], q); if (ps[i + 1]) dash(ps[i + 1], q); acc += L; }
}
function strokes(g, p, overlap = 0.6) {
  const ps = g.__ps, span = 1 / (1 + (ps.length - 1) * (1 - overlap));
  ps.forEach((s, i) => dash(s, cl((p - i * (1 - overlap) * span) / span)));
}
function selPop(g, p) {
  const r = g.__r;
  box(r[0]); vis(r[0], p > 0); tf(r[0], `scale(${mix(0.9, 1, E.back(cl(p * 1.8)))})`);
  for (let i = 1; i < r.length; i++) { const q = E.back(cl((p - 0.12 - i * 0.06) / 0.4)); box(r[i]); vis(r[i], q > 0); tf(r[i], `scale(${q})`); }
}
const liRise = (n, e) => tf(n, `translateY(${((1 - e) * 120).toFixed(2)}%)`);
function rise(n, e, h, base = '') {
  const d = (1 - e) * h;
  vis(n, e > 0); tf(n, `${base} translateY(${d.toFixed(1)}px)`);
  n.style.clipPath = e >= 1 ? '' : `inset(-60px -60px ${d.toFixed(1)}px -60px)`;
}
function reveal(n, e) {
  vis(n, e > 0); tf(n, `translateY(${((1 - e) * 26).toFixed(1)}px)`);
  n.style.clipPath = e >= 1 ? '' : `inset(-20px -20px ${((1 - e) * 100).toFixed(1)}% -20px)`;
}
// handwriting: first line left→right, then the second
function wipe2(n, p) {
  vis(n, p > 0);
  if (p >= 1) { n.style.clipPath = ''; return; }
  const a = cl(p * 2) * 104 - 2, b = cl(p * 2 - 1) * 104 - 2;
  n.style.clipPath = `polygon(-4% -30%, ${a}% -30%, ${a}% 50%, ${b}% 50%, ${b}% 130%, -4% 130%)`;
}
function type(n, p) {
  const k = Math.round(n.__txt.length * cl(p));
  n.__tn.nodeValue = n.__txt.slice(0, k); vis(n, k > 0);
}
const flash = (n, k) => {
  n.style.background = k > 0.01 ? `rgba(209,58,30,${(0.24 * k).toFixed(3)})` : '';
  n.style.borderRadius = '6px'; n.style.boxShadow = k > 0.01 ? `0 0 0 4px rgba(209,58,30,${(0.24 * k).toFixed(3)})` : '';
};
const twinkle = (g, b, a, { amp = 0.14, per = 2, spin = 0, k = 0 } = {}) => {
  const p = P(b, a, 0.75, E.back);
  box(g); vis(g, p > 0);
  tf(g, `scale(${(p * (1 + k + amp * Math.sin((2 * Math.PI * (b - a)) / per))).toFixed(3)}) rotate(${(spin * (b - a) + (1 - p) * -60).toFixed(2)}deg)`);
};
const thump = (g, k, s = 0.07) => { box(g); tf(g, `scale(${1 + s * k})`); };
const blink = (sec, b, solid = -1) => sec.querySelectorAll('.cur').forEach((c) => { c.style.opacity = b < solid || b % 1 < 0.5 ? '1' : '0'; });
function hudIn(sec, b, a = 0) {
  const h = sec.querySelector('.hud'), kids = [...h.children];
  kids.slice(0, 3).forEach((c, i) => pop(c, P(b, a + i * 0.25, 0.6, E.back), { spin: -90 }));
  type(kids[3], P(b, a + 0.75, 1, E.lin));
}
const titleLines = (sec, id, u, a = 0) => sec.querySelectorAll(`[id^="${id}"]`).forEach((li, i) => liRise(li, Ps(u - i * STAG, a, 0.9, E.expo)));

// ---------- code cards ----------
function card(sec, id, b, { drop, tape }) {
  const c = sec.querySelector('#' + id);
  vis(c, b > drop);
  tf(c, `translateY(${((1 - P(b, drop, 1.3, E.back)) * 110).toFixed(1)}px) rotate(${(+c.dataset.r + (1 - P(b, drop, 1.3, E.p3o)) * 3).toFixed(2)}deg)`);
  c.style.clipPath = '';
  [1, 2].forEach((k) => {
    const t = sec.querySelector(`#${id}t${k}`), p = P(b, tape + (k - 1) * 0.5, 0.5, E.p3o);
    vis(t, p > 0); tf(t, `rotate(${t.dataset.r}deg) scale(${mix(1.7, 1, p).toFixed(3)})`);
  });
  return c.__c;
}
function codeType(cc, p) {
  const chw = cc.fs * 0.6; const k = Math.floor(cc.N * cl(p)); let acc = 0, cur = -1, curX = 0;
  cc.L.forEach((ln, i) => {
    const n = +ln.dataset.n, sh = cl(k - acc, 0, n);
    tf(ln, '');
    if (p <= 0 || k < acc) { vis(ln, false); ln.style.clipPath = ''; }
    else {
      vis(ln, true);
      ln.style.clipPath = sh >= n ? '' : `inset(-8px calc(100% - ${((3.2 + sh) * chw).toFixed(1)}px) -8px -8px)`;
      if (sh < n && cur < 0) { cur = i; curX = (3.2 + sh) * chw; }
    }
    acc += n;
  });
  caretAt(cc, p > 0 && p < 1 && cur >= 0, cur, curX, 0.56);
}
function codeRise(cc, p) {
  const nL = cc.L.length, H = cc.fs * cc.lh;
  cc.L.forEach((ln, i) => {
    const q = E.expo(cl((p - (i / nL) * 0.86) / 0.22)), d = (1 - q) * H;
    vis(ln, q > 0); tf(ln, `translateY(${d.toFixed(1)}px)`); ln.style.clipPath = q >= 1 ? '' : `inset(-8px -8px ${d.toFixed(1)}px -8px)`;
  });
  caretAt(cc, false);
}
function codeScan(cc, p) {
  const nL = cc.L.length, chw = cc.fs * 0.6; let cur = -1, curX = 0;
  cc.L.forEach((ln, i) => {
    const q = E.p2o(cl(p * nL - i)), w = (3.2 + +ln.dataset.n) * chw;
    tf(ln, ''); vis(ln, q > 0);
    ln.style.clipPath = q >= 1 ? '' : `inset(-8px calc(100% - ${(w * q).toFixed(1)}px) -8px -8px)`;
    if (q > 0 && q < 1) { cur = i; curX = w * q; }
  });
  caretAt(cc, cur >= 0, cur, curX, 0.3);
}
function caretAt(cc, on, line, x, w) {
  const c = cc.caret;
  c.style.display = on ? 'block' : 'none';
  if (!on) return;
  c.style.width = `${w}em`;
  c.style.left = `${(cc.px + x).toFixed(1)}px`;
  c.style.top = `${(cc.py + line * cc.fs * cc.lh + (cc.fs * cc.lh - 1.05 * cc.fs) / 2).toFixed(1)}px`;
}

// ---------- the slides ----------
const A = [];

// 1 — cover: the hero is there from frame 0; the proof builds around it
A[0] = (sec, b, u, q) => {
  const t = T[0];
  q.guides.__ps.forEach((ln, i) => { const p = P(b, t.guides + i * 0.3, 1.6, E.p3o); ln.setAttribute('x2', (1080 * p).toFixed(1)); vis(ln, p > 0); });
  selPop(q.sel, P(b, t.sel, 1.2));
  // price tag swings in on its string hole and settles
  const s = (b - t.tag) * BEAT, tg = q.tag1;
  vis(tg, s > 0); tg.style.transformOrigin = '14% 52%';
  tf(tg, `translateY(${((1 - Ps(u, t.tag, 0.35, E.back)) * -120).toFixed(1)}px) rotate(${(-11 + (s > 0 ? 34 * Math.exp(-4.2 * s) * Math.cos(9.5 * s) : 0)).toFixed(2)}deg)`);
  const pt = Ps(u, t.tape, 0.22); vis(q.tape1, pt > 0); tf(q.tape1, `rotate(14deg) scale(${mix(1.8, 1, pt).toFixed(3)})`);
  type(q.cause, P(b, t.cause, t.causeEnd - t.cause, E.lin));
  pen(q.arrow, P(b, t.arrow, 1.1, E.p3io));
  // "antes": cheap, stepped motion on purpose
  const pa = Math.floor(P(b, t.antes, 1, E.lin) * 4) / 4;
  [q.lblAntes, q.before].forEach((n) => { vis(n, pa > 0); tf(n, `translateY(${((1 - pa) * 70).toFixed(0)}px)`); });
  // "depois": smooth, from its own mask
  rise(q.lblDepois, Ps(u, t.depois, 0.7, E.expo), 46);
  pen(q.loop, P(b, t.depois + 0.4, 1.1, E.p3io));
  rise(q.after, Ps(u, t.depois, 0.9, E.expo), 470);
  vis(q.board, b >= t.ola);
  pop(q.mask, P(b, t.ola, 0.6, E.back), { from: 0.6, svg: true });
  pop(q.frame, P(b, t.ola + 0.5, 0.6, E.back), { from: 0.8, svg: true });
  // inside the board: the three effects, live
  const so = u - t.ola * BEAT;
  tf(q.af1, `translateY(${((1 - E.expo(cl(so / 1))) * 110).toFixed(1)}%)`);
  const pos = (x) => 48 * (1 - E.expo(cl((x - STAG) / 1))) + 2;
  tf(q.m1t, `translateY(${(pos(so) - 14).toFixed(1)}px)`);
  [[q.m1g1, 0.04, 30], [q.m1g2, 0.08, 44]].forEach(([n, lag, y0]) => {
    const yy = pos(so - lag); tf(n, `translateY(${(yy - y0).toFixed(1)}px)`); n.style.opacity = cl((yy - pos(so)) / 5).toFixed(3);
  });
  const pi = P(b, t.img, t.imgEnd - t.img, E.p3io), w = mix(161.6, 404, pi), h = mix(17, 170, pi);
  const x = 226 - w / 2, y = 267 - h / 2;
  vis(q.img1, b >= t.ola + 0.5);
  Object.assign(q.img1.style, { left: `${x.toFixed(1)}px`, top: `${y.toFixed(1)}px`, width: `${w.toFixed(1)}px`, height: `${h.toFixed(1)}px` });
  Object.assign(q.img1i.style, { left: `${(24 - x).toFixed(1)}px`, top: `${(182 - y).toFixed(1)}px`, transformOrigin: '202px 85px', transform: `scale(${mix(1.3, 1, pi).toFixed(4)})` });
  twinkle(q.spark, b, t.imgEnd, { spin: 6 });
  // magnetic button: the hand (board coords) pulls it, a spring follows
  const keys = [[0, 470, 520], [t.hand, 470, 520], [t.hand + 1, 250, 425], [t.hand + 2, 214, 410], [t.press, 212, 408], [t.leave, 222, 414], [t.leave + 1.2, 470, 540], [16, 470, 540]];
  const tip = (sec) => { const [hx, hy] = track(keys, sec / BEAT); return [hx + 15, hy]; };
  const target = (sec) => { const [hx, hy] = tip(sec - 0.08), dx = hx - 109, dy = hy - 406, wgt = 1 - sstep(150, 260, Math.hypot(dx, dy)); return [FORCA * wgt * dx, FORCA * wgt * dy]; };
  const off = spring(target, u), [ox, oy] = off(u), [tx1, ty1] = off(u - 0.07);
  const press = bump(b, t.press, 0.6);
  tf(q.btn1, `translate(${(ox - 60).toFixed(1)}px, ${(oy + 12).toFixed(1)}px) scale(${(1 - 0.07 * press).toFixed(3)})`);
  tf(q.trail1, `translate(${(tx1 - 32).toFixed(1)}px, ${(ty1 + 6).toFixed(1)}px)`);
  const speed = Math.hypot(ox - tx1, oy - ty1);
  q.trail1.style.opacity = cl(speed / 6).toFixed(3);
  const [hx, hy] = track(keys, b);
  tf(q.hand1, `translate(${(hx - 222).toFixed(1)}px, ${(hy - 384).toFixed(1)}px) scale(${(1 - 0.12 * press).toFixed(3)})`);
  q.sl.style.opacity = cl(speed / 5).toFixed(3); q.sl.setAttribute('transform', `translate(${(ox - 60).toFixed(1)} ${(oy + 12).toFixed(1)})`);
  // the coin pops in, then flips on the beat
  const pc = P(b, t.coin, 0.8, E.back), flip = Math.cos(Math.PI * 4 * (P(b, t.flip, 1, E.p3io) + P(b, t.spin, 1, E.p3io)));
  vis(q.coin1, pc > 0); tf(q.coin1, `rotate(16deg) scale(${pc.toFixed(3)}) scaleX(${flip.toFixed(3)})`);
  pop(q.blob, P(b, t.blob, 0.5, E.back), { svg: true });
};

// 2 — effect 1: lines rising from their masks, then the same thing in slow motion
A[1] = (sec, b, u, q) => {
  const t = T[1];
  hudIn(sec, b); titleLines(sec, 't2l', u); blink(sec, b, 2);
  [0, 1, 2].forEach((i) => selPop(q['sel' + i], P(b, t.sel + i * 0.25, 1)));
  const H = 192, tR = t.rise * BEAT, tD = t.drop * BEAT, tS = t.slow * BEAT, dS = 1 / LENTO;
  const pos = (i, x) => {
    const r = tR + i * STAG, d = tD + i * 0.06, s = tS + i * STAG / LENTO;
    if (x < r) return 1.1;
    if (x < d) return 1.1 * (1 - E.expo((x - r) / 1));
    if (x < s) return 1.1 * E.p2i(cl((x - d) / 0.32));
    return 1.1 * (1 - E.expo((x - s) / dS));
  };
  const lagK = u > tS ? 1 / LENTO : 1;
  [0, 1, 2].forEach((i) => {
    const p0 = [0, 0.15, 0.42][i], y = pos(i, u);
    tf(q[`mk${i}t`], `translateY(${((y - p0) * H).toFixed(1)}px)`);
    [[q[`mk${i}g1`], 0.03, p0 + 0.15], [q[`mk${i}g2`], 0.06, p0 + 0.3]].forEach(([n, lag, y0]) => {
      const yy = pos(i, u - lag * lagK);
      tf(n, `translateY(${((yy - y0) * H).toFixed(1)}px)`); n.style.opacity = cl(Math.abs(yy - y) * 7).toFixed(3);
    });
    const starts = [tR + i * STAG, tS + i * STAG / LENTO];
    const pl = Math.max(...starts.map((s) => (u >= s ? 1 : 0)));
    const k = Math.max(...starts.map((s) => bump(u, s, 0.35)));
    vis(q['tm' + i], pl > 0); tf(q['tm' + i], `scale(${1 + 0.25 * k})`); q['tm' + i].style.transformOrigin = 'left center';
  });
  const sp = Math.abs(pos(2, u) - pos(2, u - 0.05));
  q.sl.style.opacity = cl(sp * 9).toFixed(3); q.sl.setAttribute('transform', `translate(0 ${(sp * -60).toFixed(1)})`);
  reveal(q.b2, P(b, t.body, 1.2, E.p3o));
  strokes(q.ax, P(b, t.curve, 0.6)); dash(q.cv.__ps[0], P(b, t.curve + 0.3, 1.2, E.p3io));
  type(q.e2, P(b, t.curve, 1, E.lin));
  // the dot rides the curve with the first line
  const d = q.dot, gx = +d.dataset.gx, gy = +d.dataset.gy, gw = +d.dataset.gw, gh = +d.dataset.gh;
  const ph = u >= tS ? cl((u - tS) / dS) : u >= tD ? 0 : cl((u - tR) / 1);
  d.setAttribute('cx', (gx + ph * gw).toFixed(1)); d.setAttribute('cy', (gy + gh - E.expo(ph) * gh).toFixed(1));
  vis(d, b >= t.curve + 1);
  q.slow2.style.display = b >= t.drop + 0.5 ? 'block' : 'none'; type(q.slow2, P(b, t.drop + 0.5, 1, E.lin));
  twinkle(q.sp1, b, 0.5, { spin: 4, k: 0.3 * bump(b, t.spark, 1) }); twinkle(q.sp2, b, 1, { per: 1, amp: 0.3 });
};

// code slides share one shape: title types, body rises, card drops, code arrives, pen marks, then the marks pulse
function codeSlide(i, mode, ids) {
  return (sec, b, u, q) => {
    const t = T[i];
    hudIn(sec, b);
    type(q[ids.title], P(b, t.title, 1, E.lin)); blink(sec, b, 1.2);
    sec.querySelectorAll(`[id^="${ids.body}"]`).forEach((li, j) => liRise(li, Ps(u, t.body + j * 0.25, 0.8, E.expo)));
    const cc = card(sec, ids.card, b, { drop: t.card, tape: t.tape });
    const pc = P(b, t.code, t.codeEnd - t.code, E.lin);
    if (mode === 'type') codeType(cc, pc); else if (mode === 'rise') codeRise(cc, pc); else codeScan(cc, pc);
    const ag = t.again;
    pen(q.l1, P(b, t.loop1, 1, E.p3io)); thump(q.l1, bumps(b, [ag[0], ag[2]], 0.6));
    pen(q.a1, P(b, t.loop1 + 0.75, 0.8, E.p3io));
    wipe2(q[ids.n1], P(b, t.note1, 1.1, E.lin));
    pen(q.l2, P(b, t.loop2, 1, E.p3io)); thump(q.l2, bumps(b, [ag[1], ag[2] + 0.5], 0.6));
    pen(q.a2, P(b, t.loop2 + 0.75, 0.8, E.p3io));
    wipe2(q[ids.n2], P(b, t.note2, 1.1, E.lin));
    flash(q[ids.k1], Math.max(P(b, t.loop1, 0.5) * (1 - P(b, t.loop1 + 1.5, 1)), bumps(b, [ag[0], ag[2]], 1)));
    flash(q[ids.k2], Math.max(P(b, t.loop2, 0.5) * (1 - P(b, t.loop2 + 1.5, 1)), bumps(b, [ag[1], ag[2] + 0.5], 1)));
    [ids.n1, ids.n2].forEach((n, j) => { q[n].style.transformOrigin = 'left center'; q[n].style.transform = `rotate(${(2.5 * bumps(b, j ? [ag[1]] : [ag[0]], 0.6)).toFixed(2)}deg)`; });
    return t;
  };
}
const c3 = codeSlide(2, 'type', { title: 'tt3', body: 'b3l', card: 'card3', n1: 'n1', n2: 'n2', k1: 'k1', k2: 'k2' });
A[2] = (sec, b, u, q) => {
  const t = c3(sec, b, u, q);
  const p = P(b, t.prop, 0.8, E.back), wig = bump(b, t.again[3], 1);
  vis(q.prop3, p > 0); tf(q.prop3, `rotate(${(12 + (1 - p) * -100 + 14 * wig * Math.sin(b * 12)).toFixed(2)}deg) scale(${p.toFixed(3)})`);
  pop(q.blob, P(b, t.blob, 0.5, E.back), { svg: true });
};

// 4 — effect 2: the scroll thumb drives the clip; the photo follows with scrub lag
A[3] = (sec, b, u, q) => {
  const t = T[3];
  hudIn(sec, b); titleLines(sec, 't4l', u); blink(sec, b, 2);
  twinkle(q.sp, b, 0.5, { amp: 0.04, per: 4, spin: 3 });
  selPop(q.sel, P(b, t.frame, 1.2));
  q.mk.__ps.forEach((ln, i) => { const p = P(b, t.frame + i * 0.25, 1); ln.setAttribute('x2', mix(830, 1040, p).toFixed(1)); vis(ln, p > 0); });
  type(q.st4, P(b, t.frame + 0.25, 0.6, E.lin)); type(q.en4, P(b, t.frame + 0.5, 0.6, E.lin));
  strokes(q.tr, P(b, t.frame - 0.5, 1));
  const scroll = (x) => P(x, t.open1, t.open1End - t.open1, E.p3io) - P(x, t.close1, t.close1End - t.close1, E.p3io)
    + P(x, t.open2, t.open2End - t.open2, E.p3io) - P(x, t.close2, 16 - t.close2, E.p3io);
  const pT = scroll(b), pI = scroll(b - 0.35); // scrub: 1 → the photo trails the finger
  const th = q.th; th.setAttribute('y', (590 + 250 * pT).toFixed(1)); vis(th, b >= t.frame - 0.5);
  q.cur.setAttribute('transform', `translate(862 ${(650 + 250 * pT).toFixed(1)})`); vis(q.cur, b >= t.frame - 0.5);
  pop(q.st, P(b, t.slit, 0.6, E.back), { from: 0.7, svg: true });
  const w = mix(240, 600, pI), h = mix(60, 600, pI), x = 440 - w / 2, y = 770 - h / 2;
  vis(q.clip4, b >= t.slit);
  Object.assign(q.clip4.style, { left: `${x.toFixed(1)}px`, top: `${y.toFixed(1)}px`, width: `${w.toFixed(1)}px`, height: `${h.toFixed(1)}px` });
  Object.assign(q.clip4i.style, { left: `${(140 - x).toFixed(1)}px`, top: `${(470 - y).toFixed(1)}px`, transformOrigin: '300px 300px', transform: `scale(${mix(1.3, 1, pI).toFixed(4)})` });
  const closed = 1 - sstep(0.04, 0.2, pI);
  vis(q.lbl4, b >= t.slit && closed > 0); tf(q.lbl4, `translateY(${((1 - closed) * 30).toFixed(1)}px)`); q.lbl4.style.opacity = closed.toFixed(3);
  vis(q.fim4, b >= t.frame); q.fim4.__tn.nodeValue = `clipPath: inset(${Math.round(45 * (1 - pI))}% ${Math.round(30 * (1 - pI))}%)`;
  [0, 1, 2, 3].forEach((i) => pen(q['c' + i], P(b, t.open1 + i * 0.15, 0.9, E.p3o)));
  pen(q.ta, P(b, t.open1, 1, E.p3io));
  reveal(q.b4, P(b, t.body, 1.2));
};

const c5 = codeSlide(4, 'rise', { title: 'tt5', body: 'b5l', card: 'card5', n1: 'n3', n2: 'n4', k1: 'k3', k2: 'k4' });
A[4] = (sec, b, u, q) => {
  const t = c5(sec, b, u, q);
  const p = P(b, t.prop, 0.7, E.back), wig = bump(b, t.again[3], 1);
  vis(q.prop5, p > 0); tf(q.prop5, `rotate(${(-10 + (1 - p) * 40 + 12 * wig * Math.sin(b * 10)).toFixed(2)}deg) translateY(${((1 - p) * 80).toFixed(1)}px) scale(${mix(0.4, 1, p).toFixed(3)})`);
  pop(q.blob, P(b, t.blob, 0.5, E.back), { svg: true });
};

// 6 — effect 3: a hand drives the cursor, the button chases it on a spring and snaps home when it leaves
A[5] = (sec, b, u, q) => {
  const t = T[5];
  hudIn(sec, b); titleLines(sec, 't6l', u); blink(sec, b, 2);
  const pm = P(b, t.magnet, 0.8, E.back);
  const ka = [[0, 1180, 1320], [t.enter, 1180, 1320], [t.engage, 700, 760], [4, 630, 845], [5, 520, 870], [6, 660, 820], [7, 610, 850], [8.5, 1180, 1260]];
  const kb = [[t.enter2, -160, 420], [10.5, 470, 880], [12, 600, 845], [t.press, 596, 838], [13.5, 600, 842], [t.leave2 + 0.5, 1180, 1320], [16, 1180, 1320]];
  const tip = (x) => track(x < t.enter2 ? ka : kb, x);
  const rc = [385, 765];
  const target = (s) => { const [hx, hy] = tip((s - 0.1) / BEAT), dx = hx - rc[0], dy = hy - rc[1], wgt = 1 - sstep(330, 540, Math.hypot(dx, dy)); return [FORCA * wgt * dx, FORCA * wgt * dy]; };
  const off = spring(target, u), [ox, oy] = off(u), [ax, ay] = off(u - 0.05), [bx2, by2] = off(u - 0.1);
  const [hx, hy] = tip(b), dist = Math.hypot(hx - rc[0], hy - rc[1]), wNow = 1 - sstep(330, 540, dist);
  const press = bump(b, t.press, 0.6), pb = P(b, t.ghost, 0.8, E.back);
  pop(q.ghost6, P(b, t.ghost, 0.6, E.back), { from: 0.85 });
  vis(q.btn6, pb > 0);
  tf(q.btn6, `translate(${(ox - 150).toFixed(1)}px, ${(oy + 84).toFixed(1)}px) scale(${(mix(0.6, 1, pb) * (1 - 0.05 * press)).toFixed(3)})`);
  const speed = Math.hypot(ox - bx2, oy - by2);
  [[q.tr6a, ax, ay, -105, 60], [q.tr6b, bx2, by2, -55, 32]].forEach(([n, x, y, dx, dy]) => {
    tf(n, `translate(${(x + dx).toFixed(1)}px, ${(y + dy).toFixed(1)}px)`); n.style.opacity = (pb >= 1 ? cl(speed / 14) : 0).toFixed(3);
  });
  tf(q.hand6, `translate(${(hx - 745).toFixed(1)}px, ${(hy - 700).toFixed(1)}px) scale(${(1 - 0.14 * press).toFixed(3)})`);
  q.hand6.style.transformOrigin = '30% 0%';
  q.field.setAttribute('transform', `translate(${(hx - 760).toFixed(1)} ${(hy - 712).toFixed(1)})`);
  q.field.style.opacity = (b > t.enter ? 0.3 + 0.7 * wNow : 0).toFixed(3);
  q.field.querySelectorAll('ellipse').forEach((e, i) => { e.style.strokeDashoffset = (-b * 14 * (i + 1)).toFixed(1); });
  vis(q.mag6, pm > 0);
  tf(q.mag6, `translateY(${((1 - pm) * -260).toFixed(1)}px) rotate(${(18 + 9 * wNow * Math.sin(u * 38)).toFixed(2)}deg)`);
  type(q.f6, P(b, t.label, 1, E.lin));
  reveal(q.b6, P(b, t.body, 1.2));
  q.sl.style.opacity = cl(speed / 10).toFixed(3);
  q.deco.setAttribute('transform', `translate(${(ox - 150).toFixed(1)} ${(oy + 84).toFixed(1)})`);
  twinkle(q.sp1, b, t.engage, { spin: 5, k: 0.5 * press }); twinkle(q.sp2, b, t.engage + 0.5, { per: 1, amp: 0.3 });
  const pz = P(b, t.press, 0.6, E.back); vis(q.zz, pz > 0); box(q.zz); tf(q.zz, `scale(${pz.toFixed(3)}) translateY(${(-14 * press).toFixed(1)}px)`);
  const om = Math.hypot(ox, oy);
  vis(q.dim, om > 28 && pb >= 1);
  if (om > 28) q.dimA.innerHTML = penArrow(rc[0], rc[1] + 110, rc[0] + ox, rc[1] + oy + 120, 61, { color: '#F2F0F0', bend: -0.18, w: 4 });
  pop(q.blob, P(b, 15, 0.5, E.back), { svg: true });
};

const c7 = codeSlide(6, 'scan', { title: 'tt7', body: 'b7l', card: 'card7', n1: 'n6', n2: 'n7', k1: 'k6', k2: 'k7' });
A[6] = (sec, b, u, q) => {
  const t = c7(sec, b, u, q);
  twinkle(q.sp, b, t.spark, { spin: 8, k: 0.4 * bump(b, t.again[3], 1) });
};

// 8 — CTA: letters drop into their tilts, the pen knots them, the plane flies its route
A[7] = (sec, b, u, q) => {
  const t = T[7];
  titleLines(sec, 't8l', u);
  q.letters.forEach((n, j) => {
    const p = Ps(u - j * 0.07, t.letters, 0.5, E.back);
    vis(n, p > 0);
    tf(n, `translateY(${(+n.dataset.y + (1 - p) * -170).toFixed(1)}px) rotate(${(+n.dataset.r + (1 - p) * -28).toFixed(2)}deg)`);
  });
  const done = t.letters + (q.letters.length * 0.07 + 0.5) / BEAT;
  sec.querySelectorAll('.cur').forEach((c) => { c.style.opacity = b > done && b % 1 < 0.5 ? '1' : '0'; });
  pen(q.loop, P(b, t.loop, 1.5, E.p3io));
  dash(q.trB1, P(b, t.brush, 0.8, E.p3o)); dash(q.trB2, P(b, t.brush + 0.5, 0.8, E.p3o));
  [['coin8', 0], ['photo8', 0.5], ['heart8', 1], ['cat8', 1.5]].forEach(([id, d]) => {
    const n = q[id], p = P(b, t.props + d, 0.8, E.back);
    vis(n, p > 0); tf(n, `rotate(${(+n.dataset.r + (1 - p) * 30).toFixed(2)}deg) scale(${p.toFixed(3)})`);
  });
  const hb = b >= t.beat ? bump(b % 1, 0, 0.45) : 0, spin = Math.cos(Math.PI * 4 * P(b, t.spin, 1, E.p3io));
  tf(q.heart8, `${q.heart8.style.transform} scale(${(1 + 0.14 * hb).toFixed(3)})`);
  tf(q.coin8, `${q.coin8.style.transform} scaleX(${spin.toFixed(3)})`);
  // flight: the dotted route draws behind the plane
  const pf = P(b, t.plane, t.planeEnd - t.plane, E.p3io), L = q.trP.__L;
  dash(q.trP, pf);
  const at = q.trP.getPointAtLength(L * pf), end = q.trP.getPointAtLength(L), ah = q.trP.getPointAtLength(Math.min(L, L * pf + 4)), ab = q.trP.getPointAtLength(Math.max(0, L * pf - 4));
  const ang = (Math.atan2(ah.y - ab.y, ah.x - ab.x) * 180) / Math.PI;
  vis(q.plane8, b >= t.plane - 0.5);
  tf(q.plane8, `translate(${(at.x - end.x).toFixed(1)}px, ${(at.y - end.y).toFixed(1)}px) rotate(${(-10 + (pf < 1 ? (ang + 17) * 0.35 * (1 - pf) : 0)).toFixed(2)}deg)`);
  type(q.h8, P(b, t.handle, t.handleEnd - t.handle, E.lin));
  q.s8.forEach((li) => liRise(li, Ps(u, t.sub, 0.8, E.expo)));
  [...q.d1.children, ...q.d2.children].forEach((c, j) => pop(c, P(b, t.dots + j * 0.18, 0.5, E.back), { svg: true }));
  twinkle(q.sp1, b, t.dots, { spin: 6 }); twinkle(q.sp2, b, t.dots + 1, { per: 1, amp: 0.35 });
};

// ---------- stage ----------
const KEYS = [
  ['tag1', 'tape1', 'cause', 'lblAntes', 'lblDepois', 'before', 'after', 'af1', 'm1t', 'm1g1', 'm1g2', 'img1', 'img1i', 'trail1', 'btn1', 'hand1', 'coin1',
    ['guides', 'a1_guides'], ['sel', 'a1_sel'], ['arrow', 'a1_arrow'], ['loop', 'a1_loop'], ['board', 'a1_board'], ['mask', 'a1_mask'], ['frame', 'a1_frame'], ['spark', 'a1_spark'], ['sl', 'a1_sl'], ['blob', 'a1_blob']],
  ['mk0t', 'mk1t', 'mk2t', 'mk0g1', 'mk1g1', 'mk2g1', 'mk0g2', 'mk1g2', 'mk2g2', 'tm0', 'tm1', 'tm2', 'b2', 'e2', 'slow2',
    ['sel0', 'a2_sel0'], ['sel1', 'a2_sel1'], ['sel2', 'a2_sel2'], ['sl', 'a2_sl'], ['ax', 'a2_ax'], ['cv', 'a2_cv'], ['dot', 'a2_dot'], ['sp1', 'a2_sp1'], ['sp2', 'a2_sp2']],
  ['tt3', 'n1', 'n2', 'k1', 'k2', 'prop3', ['l1', 'a3_l1'], ['l2', 'a3_l2'], ['a1', 'a3_a1'], ['a2', 'a3_a2'], ['blob', 'a3_blob']],
  ['clip4', 'clip4i', 'fim4', 'lbl4', 'st4', 'en4', 'b4', ['sp', 'a4_sp'], ['sel', 'a4_sel'], ['st', 'a4_st'], ['c0', 'a4_c0'], ['c1', 'a4_c1'], ['c2', 'a4_c2'], ['c3', 'a4_c3'],
    ['tr', 'a4_tr'], ['th', 'a4_th'], ['mk', 'a4_mk'], ['ta', 'a4_ta'], ['cur', 'a4_cur']],
  ['tt5', 'n3', 'n4', 'k3', 'k4', 'prop5', ['l1', 'a5_l1'], ['l2', 'a5_l2'], ['a1', 'a5_a1'], ['a2', 'a5_a2'], ['blob', 'a5_blob']],
  ['ghost6', 'tr6a', 'tr6b', 'btn6', 'hand6', 'mag6', 'f6', 'b6', ['field', 'a6_field'], ['sl', 'a6_sl'], ['deco', 'a6_deco'], ['sp1', 'a6_sp1'], ['sp2', 'a6_sp2'], ['zz', 'a6_zz'],
    ['dim', 'a6_dim'], ['dimA', 'a6_dimA'], ['blob', 'a6_blob']],
  ['tt7', 'n6', 'n7', 'k6', 'k7', ['l1', 'a7_l1'], ['l2', 'a7_l2'], ['a1', 'a7_a1'], ['a2', 'a7_a2'], ['sp', 'a7_sp']],
  ['coin8', 'plane8', 'heart8', 'cat8', 'photo8', 'h8', ['loop', 'a8_loop'], ['d1', 'a8_d1'], ['d2', 'a8_d2'], ['sp1', 'a8_sp1'], ['sp2', 'a8_sp2']],
];

const ready = (async () => {
  await mount();
  const secs = [...document.querySelectorAll('.slide')];
  const Q = secs.map((sec, i) => {
    const q = {};
    for (const k of KEYS[i]) { const [name, id] = Array.isArray(k) ? k : [k, k]; q[name] = sec.querySelector('#' + id); if (!q[name]) throw new Error(`slide ${i + 1}: #${id} missing`); }
    // stroke lengths and text sources, measured once
    sec.querySelectorAll('.ov path, .ov line, .ov polyline, .ov ellipse').forEach((n) => { n.__L = n.getTotalLength(); });
    sec.querySelectorAll('.ov g').forEach((g) => { g.__ps = [...g.querySelectorAll('path, line, polyline')]; g.__r = [...g.querySelectorAll('rect')]; });
    sec.querySelectorAll('.hud .lbl, .mono, .ttl, #cause, #h8').forEach((n) => {
      const tn = [...n.childNodes].find((c) => c.nodeType === 3 && c.nodeValue.trim());
      if (tn) { n.__tn = tn; n.__txt = tn.nodeValue; }
    });
    sec.querySelectorAll('.card').forEach((c) => {
      const cc = { L: [...c.querySelectorAll('.cl')], fs: +c.dataset.fs, lh: +c.dataset.lh, px: +c.dataset.px, py: +c.dataset.py, caret: c.querySelector('.caret') };
      cc.N = cc.L.reduce((a, l) => a + +l.dataset.n, 0); c.__c = cc;
    });
    return q;
  });
  Object.assign(Q[7], { letters: [...secs[7].querySelectorAll('#knot .lt')], s8: [...secs[7].querySelectorAll('[id^="s8l"]')] });
  Q[7].trB1 = secs[7].querySelector('#mb8a .trace'); Q[7].trB2 = secs[7].querySelector('#mb8b .trace'); Q[7].trP = secs[7].querySelector('#mp8 .trace');
  [Q[7].trB1, Q[7].trB2, Q[7].trP].forEach((n) => { n.__L = n.getTotalLength(); });
  const turb = document.querySelector('#grainF feTurbulence');

  window.seek = (time) => {
    const t = cl(time, 0, DUR - 1e-6);
    let i = START.length - 1; while (i > 0 && t < START[i] - 1e-9) i--;
    const u = t - START[i];
    secs.forEach((s, j) => { s.style.display = j === i ? '' : 'none'; });
    turb.setAttribute('seed', String(7 + (Math.floor(t * 12) % 7))); // paper grain boils at 12 fps
    A[i](secs[i], u / BEAT, u, Q[i]);
  };
  window.seek(0);
  window.__ready = true;
})();
window.ready = ready;

// preview only (?play): wall-clock playback; renders never take this path
if (location.search.includes('play')) {
  ready.then(() => {
    const from = +(new URLSearchParams(location.search).get('t') || 0), t0 = performance.now();
    const loop = () => { window.seek((from + (performance.now() - t0) / 1000) % DUR); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  });
}
export { DUR, FPS, START };
