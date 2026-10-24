// API — o cardápio. Swiss Motion Graphics, 1080×1920, 24 fps, 120 BPM.
// Every value is a pure function of t. Two curves only: the precise ease E (snaps) and linear (lines, the request).
// The green request is the one exception: linear, unsnapped, it pauses for an eighth inside the API band.

export const W = 1080, H = 1920, DUR = 40;
const BEAT = .5, E8 = .25, E16 = .125;

// ---------------- maths ----------------
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const seg = (t, a, b) => clamp((t - a) / (b - a));
function cubicBezier(x1, y1, x2, y2) {
  const bx = u => 3 * (1 - u) * (1 - u) * u * x1 + 3 * (1 - u) * u * u * x2 + u * u * u;
  const by = u => 3 * (1 - u) * (1 - u) * u * y1 + 3 * (1 - u) * u * u * y2 + u * u * u;
  return t => {
    if (t <= 0) return 0; if (t >= 1) return 1;
    let lo = 0, hi = 1, u = t;
    for (let i = 0; i < 30; i++) { const x = bx(u); if (Math.abs(x - t) < 1e-6) break; if (x < t) lo = u; else hi = u; u = (lo + hi) / 2; }
    return by(u);
  };
}
const E = cubicBezier(.7, 0, .2, 1);
const snap = (t, t1, d = E8) => E(seg(t, t1 - d, t1));          // lands on t1, starts d early
const lin = (t, a, b) => seg(t, a, b);
function steps(t, a, b, n) {                                      // n eased steps, "one module at a time"
  const p = seg(t, a, b) * n, i = Math.floor(p);
  return i >= n ? 1 : (i + E(p - i)) / n;
}
function hash(i) { let x = (i + 1) * 2654435761 >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; x ^= x >>> 13; return (x >>> 0) / 4294967296; }

// ---------------- palette & type ----------------
export const C = { page: '#ECEAE4', paper: '#FFFFFF', ink: '#111111', grid: '#DCDAD3', g2: '#B5B3AC', mute: '#74726C', rule: '#4A4A48', sig: '#22C55E' };
let G = null;                       // canvas context (set by render)
function font(w, s) { G.font = `${w} ${s}px Inter`; G.letterSpacing = s >= 90 ? `${(-s * .02).toFixed(1)}px` : '0px'; }
const tw = s => G.measureText(s).width;

// text registry for readcheck (stage texts only)
let TX = null;
function note(id, text, x, y, size) { if (TX) TX.push({ id, text, x0: x, y0: y - size, x1: x + tw(text), y1: y + size * .25 }); }

// clip-reveal: rises out of a clip box from below the baseline (p 0→1); leaves upward (q 0→1)
function reveal(s, x, y, size, p, q = 0, id = null) {
  if (p <= 0 || q >= 1) return;
  const w = tw(s) + size * .15;
  G.save(); G.beginPath(); G.rect(x - 4, y - size * 1.02, w + 8, size * 1.32); G.clip();
  G.fillText(s, x, y + (1 - p) * size * 1.08 - q * size * 1.32);
  G.restore();
  if (id && p >= 1 && q <= 0) note(id, s, x, y, size);
}
// knife: a 2 px line crosses (lin over E16 before tc), then the thing collapses to its midline (snap over E8 after tc)
const collapse = (t, tc) => 1 - snap(t, tc + E8, E8);
function knifeLine(t, tc, y, x0 = 0, x1 = W, col = C.ink) {
  if (t < tc - E16 || t > tc + E8) return;
  G.fillStyle = col; G.fillRect(x0, y - 1, (x1 - x0) * lin(t, tc - E16, tc), 2);
}
function squash(k, my, fn) {        // draw fn() collapsed vertically around my by factor k
  if (k <= 0) return;
  G.save(); G.translate(0, my); G.scale(1, Math.max(k, .001)); G.translate(0, -my); fn(); G.restore();
}
function rect(x, y, w, h, col) { G.fillStyle = col; G.fillRect(x, y, w, h); }
function wipeDown(x, y, w, h, p, col) { if (p > 0) rect(x, y, w, h * p, col); }
function hline(x0, x1, y, p, col = C.ink, th = 1) { if (p > 0) rect(x0, y - th / 2, (x1 - x0) * p, th, col); }
function vline(x, y0, y1, p, col = C.ink, th = 1) { if (p > 0) rect(x - th / 2, y0, th, (y1 - y0) * p, col); }
function sq(cx, cy, s, col = C.sig) { if (s > 0) rect(cx - s / 2, cy - s / 2, s, s, col); }
function disc(cx, cy, d, col = C.sig) { if (d > 0) { G.fillStyle = col; G.beginPath(); G.arc(cx, cy, d / 2, 0, Math.PI * 2); G.fill(); } }

// ---------------- the request (the exception) ----------------
// flight: linear from a to b between t0 and t1, with an optional eighth-note pause at fraction pf of the path
function fly(F, t) {
  const [t0, t1] = F.t, pf = F.pf ?? .5, ps = F.pause ?? 0;
  if (t <= t0) return F.a; if (t >= t1) return F.b;
  const move = (t1 - t0) - ps, ta = t0 + move * pf;
  let u;
  if (t < ta) u = (t - t0) / move;
  else if (t < ta + ps) u = pf;
  else u = pf + (t - ta - ps) / move;
  return [lerp(F.a[0], F.b[0], u), lerp(F.a[1], F.b[1], u)];
}
const FL = [];                                                     // every flight, for the sine glide in the mix
const flight = (o) => (FL.push(o), o);

// ======================================================================
// 1  HOOK 0–4: the green dot, the grid, "API" climbing, what everybody says
const XS = [72, 232, 392, 552, 712, 872, 1008];
const YS = Array.from({ length: 12 }, (_, k) => 140 + k * 160);
let API = null;                                                    // measured once
export function measure(g) {
  G = g; font(900, 460); API = { fs: 460, w: tw('API'), base: 880 };
  API.ds = Math.round(API.fs * .17);
  API.dot = [72 + API.w + API.fs * .07 + API.ds / 2, API.base - API.ds / 2];
  font(900, NUM.fs); const nw = tw('21°');
  NUM.c = [SCR[0] + 20 + nw / 2, SCR[1] + 300 - NUM.fs * .36];
  NUM.zoom = 920 / nw;
}
function drawGrid(t) {
  const [cx, cy] = API.dot;
  G.fillStyle = C.grid;
  for (const x of XS) {
    const d = Math.abs(x - cx) / W * .6, p = lin(t, d, d + .7);
    if (p > 0) { const h0 = lerp(cy, 0, p), h1 = lerp(cy, H, p); G.fillRect(x - .5, h0, 1, h1 - h0); }
  }
  for (const y of YS) {
    const d = Math.abs(y - cy) / H * .6, p = lin(t, d, d + .7);
    if (p > 0) { const w0 = lerp(cx, 0, p), w1 = lerp(cx, W, p); G.fillRect(w0, y - .5, w1 - w0, 1); }
  }
}
const QUOTES = [['“integra com a api”', .75], ['“me passa a chave da api”', 1.0], ['“tem api do whatsapp?”', 1.25]];
function shotHook(t) {
  if (t > 4.3) return;
  // pull: 3.5 → 4.0, the giant word becomes the label of the API band
  const pull = snap(t, 4.0, BEAT);
  const fs = lerp(API.fs, 44, pull), base = lerp(API.base, 766, pull);
  font(900, fs); G.fillStyle = C.ink;
  const climb = steps(t, -.5, 2.0, 5);
  G.save(); G.beginPath(); G.rect(60, base - fs * .9, W, fs * .9 + 4); G.clip();
  G.fillText('API', 72, base + (1 - climb) * fs * .8);
  G.restore();
  if (climb >= 1 && pull <= 0) note('api', 'API', 72, base, fs * .73);
  // the dot: present from frame 0, then flies (linear) into programa a
  const p = lin(t, 3.5, 4.0), ds = lerp(API.ds, 48, p);
  sq(lerp(API.dot[0], 540, p), lerp(API.dot[1], 552, p), ds);
  // what everybody says: caption rows, knifed at 3.5
  const k = collapse(t, 3.5);
  squash(k, 1070, () => {
    QUOTES.forEach(([s, t0], i) => {
      const y = 1010 + i * 60;
      font(500, 30); G.fillStyle = C.ink;
      hline(72, 72 + 520, y - 36, lin(t, t0 - E8, t0));
      reveal(s, 72, y, 30, snap(t, t0 + E16, E16), 0, k >= 1 ? 'q' + i : null);
    });
  });
  knifeLine(t, 3.5, 1070, 0, W);
}

// ======================================================================
// 2  SPREAD 3.5–8: programa a / API / programa b; the first request
const A = [72, 300, 936, 300], B = [72, 900, 936, 300];
const F1 = flight({ t: [6.26, 7.48], a: [540, 552], b: [540, 948], pause: E8 / 2, pf: .5 });
function shotSpread(t, ox) {
  if (t < 3.5 || t > 8.05) return;
  G.save(); G.translate(ox, 0);
  wipeDown(...A, snap(t, 4.0, E8), C.paper);
  wipeDown(...B, snap(t, 4.25, E8), C.ink);
  hline(72, 1008, 690, lin(t, 3.75, 4.25)); hline(72, 1008, 810, lin(t, 3.875, 4.375));
  if (t >= 4.0) { font(900, 44); G.fillStyle = C.ink; G.fillText('API', 72, 766); note('bandA', 'API', 72, 766, 44); }
  font(900, 44); const lx = 72 + tw('API') + 24;
  font(500, 36); G.fillStyle = C.mute; reveal('o jeito combinado', lx, 766, 36, snap(t, 5.125, E16), 0, 'combo');
  font(700, 64); G.fillStyle = C.ink; reveal('programa a', 104, 400, 64, snap(t, 6.0, E16), 0, 'pa');
  G.fillStyle = C.paper; reveal('programa b', 104, 1000, 64, snap(t, 7.5, E16), 0, 'pb');
  if (t >= 4.0) { const [x, y] = fly(F1, t); sq(x, y, 48); }
  G.restore();
}

// ======================================================================
// 3  MENU 7.5–13: você / cardápio / cozinha
const MENU = ['prato do dia', 'suco de laranja', 'pão de queijo'];
const F2 = flight({ t: [11.5, 11.9], a: [930, 685], b: [930, 948] });
const F3 = flight({ t: [11.96, 12.42], a: [930, 960], b: [930, 552], disc: true });
function shotMenu(t, ox) {
  if (t < 7.5 || t > 13.05) return;
  G.save(); G.translate(ox, 0);
  const kOut = collapse(t, 12.75);                                    // band and kitchen are knifed at 12.75
  if (t < 12.75) rect(...A, C.paper);
  const kv = collapse(t, 12.625);
  squash(kv, 400, () => { font(700, 64); G.fillStyle = C.ink; G.fillText('você', 104, 400); });
  if (kv >= 1) note('voce', 'você', 104, 400, 64);
  squash(kOut, 1050, () => {
    rect(...B, C.paper);
    const ink = snap(t, 10.125, E8);
    font(700, 64); G.fillStyle = C.ink; G.fillText('cozinha', 104, 1000);
    if (ink > 0) {
      rect(B[0], B[1], B[2], B[3] * ink, C.ink);
      G.save(); G.beginPath(); G.rect(B[0], B[1], B[2], B[3] * ink); G.clip();
      G.fillStyle = C.paper; G.fillText('cozinha', 104, 1000); G.restore();
    }
    note('coz', 'cozinha', 104, 1000, 64);
    font(500, 32); G.fillStyle = C.mute; reveal('fechada', 104, 1050, 32, snap(t, 10.25, E16), 0, 'fech');
  });
  squash(kOut, 750, () => {
    const ex = snap(t, 8.5, E8), y0 = lerp(690, 640, ex), y1 = lerp(810, 890, ex);
    hline(72, 1008, y0, 1); hline(72, 1008, y1, 1);
    if (ex < 1) { font(900, 44); G.fillStyle = C.ink; reveal('API', 72, 766, 44, 1, snap(t, 8.5, E16)); }
    font(500, 30); G.fillStyle = C.mute; reveal('cardápio', 72, 632, 30, snap(t, 8.625, E16), 0, 'card');
    const hi = snap(t, 11.25, E8);
    if (hi > 0) rect(72, 645, 936 * hi, 80, C.sig);
    MENU.forEach((s, i) => {
      const top = 645 + i * 80, p = snap(t, 8.75 + i * E16 + E16, E16);
      if (i) hline(72, 1008, top, lin(t, 8.625 + i * E16, 8.75 + i * E16), C.g2);
      font(500, 28); G.fillStyle = i === 0 && hi > .5 ? C.ink : C.mute; reveal('0' + (i + 1), 72, top + 54, 28, p, 0, 'n' + i);
      font(700, 44); G.fillStyle = C.ink; reveal(s, 152, top + 54, 44, p, 0, 'm' + i);
    });
  });
  knifeLine(t, 12.75, 750, 0, W);
  if (t >= 11.5 && t < 11.96) { const [x, y] = fly(F2, t); sq(x, y, 40); }
  if (t >= 11.96) { const [x, y] = fly(F3, t); disc(x, y, 64 * kv); }
  G.restore();
}

// ======================================================================
// 4–5  THE WEATHER APP 12.75–23: phone, rain knifed, the question, 21°
const SCR = [344, 274, 392, 872];
const NUM = { fs: 160, c: [540, 510], zoom: 3.4 };                                  // phone screen in base coordinates
const FQ = flight({ t: [19.04, 20.44], a: [540, 824], b: [540, 1076], pause: E8 / 2, pf: .58 });
const FR = flight({ t: [20.88, 21.42], a: [540, 1076], b: [540, 824] });
function phoneMatrix(t) {                                          // base coords → screen
  const m1 = snap(t, 16.5, BEAT), m2 = snap(t, 22.0, BEAT);
  let s = lerp(1, .7, m1), ax = 540, ay = 260, tx = 540, ty = lerp(260, 230, m1);   // anchor: phone top centre
  if (m2 > 0) {                                                     // push-in: the numeral's centre goes to the frame centre
    const [nx, ny] = NUM.c, sc = Math.exp(lerp(Math.log(s), Math.log(NUM.zoom), m2));
    return [sc, nx, ny, lerp(tx + (nx - ax) * s, 540, m2), lerp(ty + (ny - ay) * s, 880, m2)];
  }
  return [s, ax, ay, tx, ty];
}
const mp = (M, x, y) => [M[3] + (x - M[1]) * M[0], M[4] + (y - M[2]) * M[0]];
function shotPhone(t) {
  if (t < 12.75 || t > 23.2) return;
  const morph = snap(t, 13.25, BEAT);
  const kEnd = collapse(t, 22.875);
  // service, band and question live under the phone
  squash(collapse(t, 21.5), 1000, () => {
    hline(0, W, 930, lin(t, 16.25, 16.75)); hline(0, W, 1010, lin(t, 16.375, 16.875));
    font(900, 40); G.fillStyle = C.ink; reveal('API', 72, 984, 40, snap(t, 16.75, E16), 0, 'band2');
    font(500, 34); reveal('temperatura em manhuaçu?', 590, 982, 34, snap(t, 19.375, E16), 0, 'quest');
    wipeDown(72, 1060, 936, 180, snap(t, 17.25, E8), C.ink);
    font(700, 44); G.fillStyle = C.paper; reveal('serviço de meteorologia', 104, 1166, 44, snap(t, 17.5, E16), 0, 'serv');
    if (t >= 19.04 && t < 20.88) { const [x, y] = fly(FQ, t); sq(x, y, 44); }
  });
  squash(kEnd, 900, () => {
    const M = phoneMatrix(t);
    // body + screen, morphing out of programa a
    const scr = [lerp(A[0], SCR[0], morph), lerp(A[1], SCR[1], morph), lerp(A[2], SCR[2], morph), lerp(A[3], SCR[3], morph)];
    const bw = 14 * morph;
    const [bx0, by0] = mp(M, scr[0] - bw, scr[1] - bw), [bx1, by1] = mp(M, scr[0] + scr[2] + bw, scr[1] + scr[3] + bw);
    if (bw > 0) rect(bx0, by0, bx1 - bx0, by1 - by0, C.ink);
    const [sx0, sy0] = mp(M, scr[0], scr[1]), [sx1, sy1] = mp(M, scr[0] + scr[2], scr[1] + scr[3]);
    rect(sx0, sy0, sx1 - sx0, sy1 - sy0, C.paper);
    // screen content in base coords
    G.save(); G.beginPath(); G.rect(sx0, sy0, sx1 - sx0, sy1 - sy0); G.clip();
    G.translate(M[3], M[4]); G.scale(M[0], M[0]); G.translate(-M[1], -M[2]);
    const X = SCR[0] + 24, Y = SCR[1];
    const swap = snap(t, 21.5, E16);
    font(700, 42); G.fillStyle = C.ink; reveal('app do tempo', X, Y + 62, 42, snap(t, 13.625, E16));
    font(500, 32); G.fillStyle = C.mute; reveal('manhuaçu', X, Y + 104, 32, snap(t, 13.75, E16));
    font(900, NUM.fs); G.fillStyle = C.g2; reveal('?°', X - 4, Y + 300, NUM.fs, snap(t, 14.0, E16), swap);
    G.fillStyle = C.ink; reveal('21°', X - 4, Y + 300, NUM.fs, snap(t, 21.5 + E16, E16));
    const kr = collapse(t, 15.25);
    squash(kr, Y + 600, () => {
      for (let i = 0; i < 7; i++) {
        const s0 = 14.125 + i * E16 * .5, x = SCR[0] + 40 + i * 52;
        G.fillStyle = C.g2; const p = lin(t, s0, s0 + .5);
        if (p > 0) G.fillRect(x - 1, Y + 380, 2, 440 * p);
      }
    });
    if (t > 15.0 && t < 15.5) { G.fillStyle = C.ink; G.fillRect(SCR[0], Y + 599, SCR[2] * lin(t, 15.125, 15.25), 2); }
    G.restore();
    if (t < 22.0 - BEAT) { note('app', 'app do tempo', ...mp(M, X, Y + 62), 42 * M[0]); }
    // the request waits at the bottom of the screen, then the reply comes home
    const home = mp(M, 540, SCR[1] + SCR[3] - 38);
    if (t >= 16.5 && t < 19.04) sq(home[0], home[1], 44 * snap(t, 16.625, E16));
    if (t >= 20.88 && t < 21.5) { const [x, y] = fly(FR, t); sq(x, y, 44); }
    // 21°: after the push the numeral fills the frame; one note under it
    if (t >= 22.0) {
      const [, by] = mp(M, 0, Y + 300);
      note('21', '21°', 72, by, 400);
      hline(72, 620, by + 64, lin(t, 22.0, 22.25));
      font(500, 38); G.fillStyle = C.mute; reveal('agora em manhuaçu · chuva às 16 h', 72, by + 118, 38, snap(t, 22.25, E16), 0, 'agora');
    }
  });
  knifeLine(t, 22.875, 900, 0, W);
}

// ======================================================================
// 6  THREE APPS 23–28.5, then 7 THE WALL 28–32, then the push into one band
const CELLS = [
  { ts: 23.125, l: 'site', r: 'google', n: 'quem é você?' },
  { ts: 24.0, l: 'app de delivery', r: 'mapa', n: 'onde fica?' },
  { ts: 25.75, l: 'loja', r: 'whatsapp', n: 'envia a mensagem' },
];
CELLS.forEach((c, i) => {
  const g0 = c.ts + .3, y = 165;
  c.go = flight({ t: [g0, g0 + .5], a: [262, y], b: [700, y], pause: E8 / 2, cell: i });
  c.back = flight({ t: [g0 + .6, g0 + 1.0], a: [700, y], b: [262, y], cell: i });
});
// beat-locked ping-pong once a cell is "running": depart on a beat, arrive on the next
function pingPong(t, t0, off) {
  const u = (t - t0 - off) / BEAT;
  if (u < 0) return 0;
  const k = Math.floor(u), f = u - k;
  return k % 2 === 0 ? f : 1 - f;
}
const LPOOL = ['app', 'site', 'loja', 'banco', 'jogo', 'agenda', 'chat', 'clima', 'música', 'frete', 'pix', 'feed'];
const RPOOL = ['servidor', 'login', 'estoque', 'previsão', 'mensagem', 'rota', 'arquivo', 'pagamento', 'busca', 'fotos', 'cep', 'nota'];
// one cell in cell coords: 936×290, origin top-left
function drawCell(t, c, opt) {
  const p = opt.in ?? 1;
  wipeDown(0, 0, 300, 290, snap(t, c.ts, E8) * p, C.paper);
  wipeDown(636, 0, 300, 290, snap(t, c.ts + E16, E8) * p, C.ink);
  vline(320, 0, 290, lin(t, c.ts - E8, c.ts + E8)); vline(616, 0, 290, lin(t, c.ts - E16, c.ts + E8 + E16));
  if (opt.bandInk > 0) rect(320, 290 * (1 - opt.bandInk) / 2, 296, 290 * opt.bandInk, C.ink);
  font(900, 30); G.fillStyle = opt.bandInk > .5 ? C.paper : C.ink; reveal('API', 336, 44, 30, snap(t, c.ts + E8, E16));
  font(700, 40); G.fillStyle = C.ink; wrapReveal(c.l, 24, 70, 40, 260, snap(t, c.ts + E16 + E16, E16), opt.id && opt.id + 'l');
  G.fillStyle = C.paper; wrapReveal(c.r, 660, 70, 40, 260, snap(t, c.ts + E8 + E16, E16), opt.id && opt.id + 'r');
  if (c.n) { font(500, 30); G.fillStyle = opt.bandInk > .5 ? C.paper : C.ink; wrapReveal(c.n, 336, 236, 30, 270, snap(t, c.ts + .375, E16), opt.id && opt.id + 'n'); }
  // the request
  let x, y = 165;
  if (opt.loop != null) x = lerp(262, 700, pingPong(t, opt.loop, opt.off || 0));
  else if (t < c.go.t[0]) x = 262; else if (t < c.back.t[0]) x = fly(c.go, t)[0]; else x = fly(c.back, t)[0];
  if (t >= c.ts + E8) sq(x, y, 40);
}
function wrapReveal(s, x, y, size, maxW, p, id) {
  const words = s.split(' '); let line = '', ly = y;
  for (const w of words) {
    const tryL = line ? line + ' ' + w : w;
    if (tw(tryL) > maxW && line) { reveal(line, x, ly, size, p, 0, id); ly += size * 1.1; line = w; } else line = tryL;
  }
  reveal(line, x, ly, size, p, 0, id);
}
const TILE = { s: 296 / 936, w: 296, h: 290 * 296 / 936, colX: c => 72 + c * 320, rowY: r => 300 + r * 98 };
const TILES = [];
for (let r = 0; r < 9; r++) for (let c = 0; c < 3; c++) {
  if (c === 0 && r >= 3 && r <= 5) continue;                       // the three real cells land here
  const j = TILES.length;
  TILES.push({ c, r, d: Math.hypot(c - 0, r - 4), l: LPOOL[Math.floor(hash(j) * LPOOL.length)], rr: RPOOL[Math.floor(hash(j + 50) * RPOOL.length)], off: hash(j + 99) < .5 ? 0 : E8 });
}
const order = TILES.map((x, i) => [i, x.d]).sort((a, b) => a[1] - b[1]);
order.forEach(([i], rank) => { TILES[i].tin = 28.5 + Math.floor(rank / 2) * E16; });
const PUSH = { c: 1, r: 4 };                                       // the tile we push into at 31.5
function shotCells(t) {
  if (t < 22.75 || t > 31.8) return;
  const pull = snap(t, 28.5, BEAT);
  const ks = lerp(1, TILE.s, pull);
  // camera for the push-in: zoom into the band of tile PUSH, log-space
  const pz = snap(t, 31.75, BEAT), Z = Math.exp(Math.log(H / (290 * TILE.s) * 1.04) * pz);
  const bandC = [TILE.colX(PUSH.c) + (320 + 148) * TILE.s, TILE.rowY(PUSH.r) + 145 * TILE.s];
  G.save();
  // the band centre travels to the frame centre while the zoom grows
  G.setTransform(Z, 0, 0, Z, lerp(bandC[0], 540, pz) - bandC[0] * Z, lerp(bandC[1], 960, pz) - bandC[1] * Z);
  const bandInkAt = (cx, cy) => snap(t, 30.625 + Math.hypot(cx - 1, cy - 4) * E16 * .5, E8);
  // the three cells (they shrink into column 0, rows 3–5)
  CELLS.forEach((c, i) => {
    if (t < c.ts - E8) return;
    const y0 = lerp(300 + i * 310, TILE.rowY(3 + i), pull);
    G.save(); G.translate(72, y0); G.scale(ks, ks);
    drawCell(t, c, { loop: t > 27.5 ? 27.5 : null, off: i * E8 % BEAT, bandInk: bandInkAt(0, 3 + i), id: pull <= 0 && pz <= 0 ? 'c' + i : null });
    G.restore();
  });
  // the rest of the wall
  if (t > 28.4) for (const T of TILES) {
    if (t < T.tin - E8) continue;
    G.save(); G.translate(TILE.colX(T.c), TILE.rowY(T.r)); G.scale(TILE.s, TILE.s);
    drawCell(t, { ts: T.tin, l: T.l, r: T.rr }, { loop: T.tin, off: T.off, bandInk: bandInkAt(T.c, T.r) });
    G.restore();
  }
  G.restore();
}

// ======================================================================
// 8  DEFINITION 32–34.75 (inside the ink band): what the system offers
const DEF = ['temperatura agora', 'previsão da semana', 'alerta de chuva'];
function shotDef(t) {
  if (t < 31.75 || t > 34.8) return;
  const k = collapse(t, 34.5);
  squash(k, 960, () => {
    rect(0, 0, W, H, C.ink);
    font(900, 220); G.fillStyle = C.paper;
    G.save(); G.beginPath(); G.rect(0, 560 - 220 * .76, W, 220 * .76 + 4); G.clip();
    G.fillText('api', 66, 560 + (1 - steps(t, 31.75, 32.25, 2)) * 220 * .8); G.restore();
    if (t >= 32.25) note('defapi', 'api', 66, 560, 160);
    hline(72, 1008, 600, lin(t, 32.25, 32.5), C.rule);
    font(500, 34); G.fillStyle = C.g2; reveal('o cardápio do serviço de meteorologia', 72, 648, 34, snap(t, 32.5, E16), 0, 'defsub');
    DEF.forEach((s, i) => {
      const top = 700 + i * 130, p = snap(t, 33.0 + i * E16, E16);
      hline(72, 1008, top, lin(t, 32.75 + i * E16, 33.0 + i * E16), C.rule);
      font(500, 28); G.fillStyle = C.g2; reveal('0' + (i + 1), 72, top + 80, 28, p);
      font(700, 52); G.fillStyle = C.paper; reveal(s, 152, top + 80, 52, p, 0, 'def' + i);
      // other programs order from the menu
      const a = 33.5 + i * E16, b = 34.0 + i * E16;
      if (t > a && t < b + .4) {
        const go = lin(t, a, a + .375), back = lin(t, b, b + .375);
        sq(lerp(1130, 960, go) + (1130 - 960) * back, top + 64, 40);
      }
    });
  });
  knifeLine(t, 34.5, 960, 0, W, C.paper);
}

// ======================================================================
// 9  END 34.75–40: the next concepts, the cursor, the handle
const NEXT = ['front-end e back-end', 'banco de dados', 'deploy', 'cache', 'webhook'];
function shotEnd(t) {
  if (t < 34.75) return;
  NEXT.forEach((s, i) => {
    const y = 340 + i * 130;
    hline(72, 1008, y, lin(t, 35.0 + i * E16, 35.25 + i * E16));
    font(700, 60); G.fillStyle = C.mute; reveal(s, 72, y + 82, 60, snap(t, 35.25 + i * E16, E16), 0, 'nx' + i);
  });
  hline(72, 1008, 990, lin(t, 35.625, 35.875));
  sq(72 + 32, 1040, 64 * snap(t, 36.0, E16));
  font(700, 60); G.fillStyle = C.ink; reveal('@borelacoding', 168, 1062, 60, snap(t, 37.0, E16), 0, 'handle');
}

// ======================================================================
// SUBTITLES — part of the layout: current line big at column 1, the previous line becomes the grey lead-in
let LINES = [];
export function setLines(L) {
  LINES = L.map(l => ({ id: l.id, words: l.words, t0: l.words[0][1], end: l.end }));
  LINES.forEach((l, i) => {
    l.rule = Math.max(l.t0 + 1.8, l.end + .6);
    const nx = LINES[i + 1];
    l.bigEnd = nx ? Math.min(nx.t0, Math.max(l.rule, nx.t0 - 1.2 > l.rule ? l.rule + .6 : nx.t0)) : DUR;
    l.leadEnd = nx && l.rule > nx.t0 + .15 ? l.rule : null;
    if (nx && l.rule > nx.t0 && !l.leadEnd) l.bigEnd = l.rule;          // a few ms over: just hold it
  });
}
export const subs = () => LINES.map(l => ({ t0: l.t0, t1: Math.max(l.bigEnd, l.leadEnd ?? 0), text: l.words.map(w => w[0]).join(' ') }));
function layout(words, size, maxW) {
  font(700, size); const out = []; let x = 0, row = 0;
  const sp = tw(' ');
  for (const [w] of words) { const ww = tw(w); if (x > 0 && x + ww > maxW) { x = 0; row++; } out.push([x, row]); x += ww + sp; }
  return { pos: out, rows: row + 1 };
}
function drawSubs(t) {
  const onInk = t >= 31.625 && t < 34.625;
  const cBig = onInk ? C.paper : C.ink, cLead = onInk ? C.g2 : C.mute;
  for (const l of LINES) {
    // big
    if (t >= l.t0 - .1 && t < l.bigEnd) {
      let size = 54, L = layout(l.words, size, 900);
      if (L.rows > 3) { size = 48; L = layout(l.words, size, 900); }
      const q = snap(t, l.bigEnd, E16);
      font(700, size); G.fillStyle = cBig;
      l.words.forEach(([w, wt], i) => reveal(w, 72 + L.pos[i][0], 1386 + L.pos[i][1] * size * 1.22, size, snap(t, wt + E16, E16), l.leadEnd ? 0 : q));
    }
    // lead-in
    if (l.leadEnd && t >= l.bigEnd - .05 && t < l.leadEnd + E8) {
      const L = layout(l.words, 28, 900);
      font(500, 28); G.fillStyle = cLead;
      const q = snap(t, l.leadEnd + E8, E8), p = snap(t, l.bigEnd + E16, E16);
      l.words.forEach(([w], i) => reveal(w, 72 + L.pos[i][0], 1318 - (L.rows - 1 - L.pos[i][1]) * 36, 28, p, q));
    }
  }
}

// ======================================================================
export function renderFilm(g, t, opt = {}) {
  G = g; TX = opt.collect ? [] : null;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = C.page; g.fillRect(0, 0, W, H);
  g.textBaseline = 'alphabetic';
  drawGrid(t);
  shotHook(t);
  const pan = snap(t, 8.0, BEAT);
  shotSpread(t, -W * pan);
  shotMenu(t, W * (1 - pan));
  shotPhone(t);
  shotCells(t);
  shotDef(t);
  shotEnd(t);
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (!opt.nosub) drawSubs(t);
  return TX;
}

// ======================================================================
// SOUND EVENTS (foley + the request's sine glide), exported by events.mjs for mix.py
export function buildEvents() {
  const ev = [], add = (t, type, o = {}) => ev.push({ t: +t.toFixed(4), type, ...o });
  add(0, 'stamp', { g: 1 });
  for (let i = 0; i < XS.length; i++) add(Math.abs(XS[i] - API.dot[0]) / W * .6 + .05, 'rule', { g: .35 });
  [0, .5, 1.0, 1.5, 2.0].forEach((t, i) => add(t, 'thunk', { g: .5 + .15 * (i === 4) }));
  QUOTES.forEach(([, t0]) => add(t0 + E16, 'clack', { g: .55 }));
  add(3.5, 'knife', { g: .9 });
  add(3.75, 'slide', { g: .8 });
  add(4.0, 'paper', { g: .9 }); add(4.25, 'block', { g: .9 });
  add(5.125, 'clack', { g: .5 }); add(6.0, 'clackBig', { g: .7 }); add(7.5, 'clackBig', { g: .7 });
  add(7.5, 'slide', { g: 1, d: .5 });
  add(8.5, 'block', { g: .7 }); [0, 1, 2].forEach(i => add(8.875 + i * E16, 'clack', { g: .5 }));
  add(10.125, 'thump', { g: .8 });
  add(11.25, 'rule', { g: .8 });
  add(12.42, 'land', { g: 1 });
  add(12.75, 'knife', { g: .9 }); add(13.25, 'paper', { g: .8 });
  add(13.625, 'clack', { g: .5 });
  for (let i = 0; i < 7; i++) add(14.125 + i * E16 * .5, 'rule', { g: .4 });
  add(15.25, 'knife', { g: .8 });
  add(16.5, 'slide', { g: .7 }); add(16.75, 'clack', { g: .5 }); add(17.25, 'block', { g: .9 });
  add(19.375, 'clack', { g: .5 });
  add(21.42, 'land', { g: .9 });
  add(21.625, 'clackBig', { g: .9 });
  add(21.5, 'swish', { g: .9, d: .5 }); add(22.0, 'thunk', { g: 1 });
  add(22.25, 'clack', { g: .5 });
  add(22.875, 'knife', { g: 1 });
  CELLS.forEach(c => { add(c.ts, 'block', { g: .8 }); add(c.ts + E8, 'clack', { g: .45 }); });
  add(28.5, 'swish', { g: .8, d: .5 });
  TILES.forEach(T => add(T.tin, 'snap', { g: .22 }));
  add(30.625, 'stamp', { g: .9 });
  add(31.75, 'swish', { g: 1, d: .5 });
  add(32.25, 'thunk', { g: .8 });
  [0, 1, 2].forEach(i => add(33.0 + i * E16, 'clack', { g: .5 }));
  add(34.5, 'knife', { g: 1 });
  NEXT.forEach((_, i) => add(35.25 + i * E16, 'clack', { g: .4 }));
  add(36.0, 'block', { g: .8 }); add(37.0, 'clackBig', { g: .6 });
  // the singing request: one glide per flight (vertical: higher = higher pitch; horizontal cells: left = low)
  const fy = y => 880 * Math.pow(2, -(y - 550) / 500), fx = x => 330 * Math.pow(2, (x - 262) / 438);
  for (const F of FL) {
    const horiz = F.a[1] === F.b[1];
    add(F.t[0], 'glide', { d: F.t[1] - F.t[0], f0: horiz ? fx(F.a[0]) : fy(F.a[1]), f1: horiz ? fx(F.b[0]) : fy(F.b[1]), pause: F.pause || 0, pf: F.pf ?? .5, g: F.disc ? .9 : .7 });
  }
  return ev.sort((a, b) => a.t - b.t);
}
