// API — o cardápio · v2. Isometric Infographic, 1080×1920, 24 fps, 120 BPM.
// Pure function of t. Worlds: CITY (25 lots), REST (restaurant), WX (phone → API → weather service), CELLS, LEGEND.
// Green #22C55E is the request and nothing else; mustard = API; blue = who asks; graphite = who answers.
import { Iso, PAL, tri, clamp, lerp, seg, ss, eo, eio, back, pin, ring, cutLine, haloText, shape, C30, TAU } from './engine.js';

export const W = 1080, H = 1920, DUR = 40;
const BEAT = .5, E8 = .25, E16 = .125;
const hsh = (n) => { n = Math.sin(n * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n); };
const lerpLog = (a, b, t) => Math.exp(lerp(Math.log(a), Math.log(b), t));

// ---------------- palette (the world's legend) ----------------
const REQ = '#22C55E', T_REQ = tri(REQ, .25, .25);
const T_API = PAL.mustard, T_APIR = tri('#C98F2A');
const T_APP = PAL.blue, T_SRV2 = tri('#646B78'), T_DARK = tri('#2E323A');
const T_CREAM = PAL.cream, T_STONE = PAL.stone, T_RED = PAL.red, T_WOOD = tri('#B07E52'), T_PAPER = tri('#FBF8F2', .1, .12);
const T_TEAL = tri('#2A8C99'), T_MAP = tri('#8FB46A');
const INK = PAL.ink;

let G = null, I = null, LG = null;
const FONT_W = {};
export function measure(g) {
  G = g; I = new Iso(g, W, H); LG = new Iso(g, W, H);
  g.font = '800 100px Jost'; FONT_W.api = g.measureText('API').width;
  g.font = '700 100px Jost'; FONT_W.q = g.measureText('?°').width; FONT_W.n21 = g.measureText('21°').width;
}

// ======================================================================
// background: pale ground + isometric dot lattice that moves with the camera
function background(iso) {
  const g = iso.g; g.fillStyle = PAL.bg; g.fillRect(0, 0, W, H);
  const k = iso.cam.k; if (k > 70) return;
  const step = k < 14 ? 6 : 3; g.fillStyle = 'rgba(160,130,90,.17)';
  const cs = [iso.unP(0, 0, -6), iso.unP(W, H, -6), iso.unP(W, 0, -6), iso.unP(0, H, -6)];
  const xs = cs.map(c => c[0]), ys = cs.map(c => c[1]);
  const x0 = Math.floor(Math.min(...xs) / step) * step, x1 = Math.max(...xs), y0 = Math.floor(Math.min(...ys) / step) * step, y1 = Math.max(...ys);
  if ((x1 - x0) / step * (y1 - y0) / step > 30000) return;
  for (let x = x0; x <= x1; x += step) for (let y = y0; y <= y1; y += step) {
    const [sx, sy] = iso.P(x, y, -6); if (sx < -4 || sx > W + 4 || sy < -4 || sy > H + 4) continue; g.fillRect(sx - 1.3, sy - 1.3, 2.6, 2.6);
  }
}
// a floating board: cream top slab + a dark stratum with data cables + soft shadow
function board(iso, x, y, w, d, o = {}) {
  const g = iso.g, th = o.th ?? 1.2;
  iso.add(-1e6, () => {
    const c = [[x, y], [x + w, y], [x + w, y + d], [x, y + d]].map(p => iso.P(p[0] + 3, p[1] + 3, -th - 4));
    g.save(); g.filter = `blur(${Math.max(3, Math.min(60, iso.cam.k * 1.6)) | 0}px)`; iso.poly(c, 'rgba(120,92,60,0.22)'); g.restore();
  }, 0);
  iso.box(x, y, -th, w, d, th * .45, o.base || tri('#4C525E'), { layer: 0, cull: false, decal: o.cables ? cables(x, y, w, d, -th) : null });
  iso.box(x, y, -th * .55, w, d, th * .55, o.top || T_CREAM, { layer: 0, cull: false });
}
function cables(x, y, w, d, z0) {
  return (J) => {
    const cols = ['#E9BE5C', '#5A9BCB', '#8D93A0'];
    for (let i = 0; i < 3; i++) {
      const zz = z0 + .1 + i * .11;
      quad(J, [[x + w + .01, y, zz], [x + w + .01, y + d, zz], [x + w + .01, y + d, zz + .04], [x + w + .01, y, zz + .04]], J.col(cols[i], .85));
      quad(J, [[x, y + d + .01, zz], [x + w, y + d + .01, zz], [x + w, y + d + .01, zz + .04], [x, y + d + .01, zz + .04]], J.col(cols[i], .85));
    }
  };
}
function plate(iso, x, y, w, d, col = '#F6EEDD') {
  iso.flat([[x, y], [x + w, y], [x + w, y + d], [x, y + d]], .02, col, { layer: 0 });
  iso.add(-8.7e5, () => {
    const g = iso.g, pts = [[x, y], [x + w, y], [x + w, y + d], [x, y + d]].map(q => iso.L(q[0], q[1], .03));
    g.save(); g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath();
    g.strokeStyle = iso.col(INK, .45); g.lineWidth = 1.4; g.setLineDash([6, 5]); g.stroke(); g.restore();
  }, 0);
}
function quad(J, pts, c) { J.poly(pts.map(p => J.L(...p)), c); }

// ======================================================================
// MODELS (origin = footprint centre on the ground)
function laptop(iso, x, y, z = 0, t = 0, o = {}) {
  const base = T_SRV2;
  iso.box(x - 1.3, y - .85, z, 2.6, 1.7, .14, base, { decal: (J) => {
    for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) {
      const kx = x - 1.12 + c * .28, ky = y - .55 + r * .3, on = o.typing && hsh(c * 7 + r * 3 + Math.floor(t * 14)) > .8;
      quad(J, [[kx, ky, z + .145], [kx + .2, ky, z + .145], [kx + .2, ky + .2, z + .145], [kx, ky + .2, z + .145]], J.col(on ? '#E9BE5C' : '#3A3F49'));
    }
  } });
  iso.box(x - 1.3, y - .97, z + .14, 2.6, .12, 1.75, base, { decal: (J) => {
    const yf = y - .97 + .121, x0 = x - 1.18, x1 = x + 1.18, z0 = z + .26, z1 = z + .14 + 1.75 - .12;
    quad(J, [[x0, yf, z0], [x1, yf, z0], [x1, yf, z1], [x0, yf, z1]], J.col('#1E2A38'));
    for (let i = 0; i < 5; i++) {
      const zz = z1 - .22 - i * .25, w = .4 + hsh(i + 3 + (o.typing ? Math.floor(t * 3) : 0)) * 1.5;
      quad(J, [[x0 + .15, yf + .001, zz], [x0 + .15 + w, yf + .001, zz], [x0 + .15 + w, yf + .001, zz + .09], [x0 + .15, yf + .001, zz + .09]], J.col(i === 1 ? '#E9BE5C' : '#5A9BCB'));
    }
  } });
}
function rack(iso, x, y, z = 0, t = 0, o = {}) {
  const h = o.h ?? 3.4, w = o.w ?? 1.9;
  iso.box(x - w / 2, y - w / 2, z, w, w, h, T_DARK, { decal: (J) => {
    const yf = y + w / 2 + .01, n = Math.floor((h - .3) / .34);
    for (let i = 0; i < n; i++) {
      const zz = z + .2 + i * .34;
      quad(J, [[x - w / 2 + .12, yf, zz], [x + w / 2 - .12, yf, zz], [x + w / 2 - .12, yf, zz + .24], [x - w / 2 + .12, yf, zz + .24]], J.col('#41464F'));
      for (let l = 0; l < 3; l++) {
        const on = hsh(i * 13 + l * 5 + Math.floor(t * 8 + i)) > .45, c = l === 0 ? (on ? REQ : '#2C3A30') : (on ? '#E9BE5C' : '#4A4330');
        const lx = x + w / 2 - .5 + l * .13;
        quad(J, [[lx, yf + .001, zz + .08], [lx + .07, yf + .001, zz + .08], [lx + .07, yf + .001, zz + .15], [lx, yf + .001, zz + .15]], J.col(c));
      }
    }
  } });
}
function phone(iso, x, y, z = 0, t = 0, o = {}) {        // standing on a wedge stand, screen faces +y
  const s = o.s ?? 1, w = 1.3 * s, d = .16 * s, h = 2.5 * s;
  iso.prism([[x - w * .35, y - d - .5 * s], [x + w * .35, y - d - .5 * s], [x + w * .35, y - d / 2], [x - w * .35, y - d / 2]], z, .5 * s, T_STONE, { bias: o.bias || 0 });
  iso.box(x - w / 2, y - d / 2, z, w, d, h, T_DARK, { bias: (o.bias || 0) + .01, decal: (J) => {
    const yf = y + d / 2 + .002 * s, b = .07 * s;
    quad(J, [[x - w / 2 + b, yf, z + b * 2], [x + w / 2 - b, yf, z + b * 2], [x + w / 2 - b, yf, z + h - b * 2], [x - w / 2 + b, yf, z + h - b * 2]], J.col('#FBF8F2'));
    if (o.screen) o.screen(J, x - w / 2 + b, yf + .001 * s, z + h - b * 2, w - 2 * b, s);
  } });
}
function gate(iso, x, y, z = 0, t = 0, o = {}) {           // the API booth: counter, window, roof, sign
  const lit = clamp(o.lit ?? 0);
  iso.box(x - 1.2, y - .8, z, 2.4, 1.6, 1.25, T_API, { decal: (J) => {
    const yf = y + .8 + .01, xf = x + 1.2 + .01;
    quad(J, [[x - .7, yf, z + .45], [x + .7, yf, z + .45], [x + .7, yf, z + 1.05], [x - .7, yf, z + 1.05]], J.col(lit > 0 ? '#FFE7A6' : '#5B3F12'));
    quad(J, [[xf, y - .5, z + .45], [xf, y + .5, z + .45], [xf, y + .5, z + 1.05], [xf, y - .5, z + 1.05]], J.col('#4A3310'));
  } });
  iso.box(x - 1.45, y - 1.0, z + 1.25, 2.9, 2.0, .16, T_APIR);
  const sh = o.signH ?? .95, sw = o.signW ?? 2.4;
  iso.box(x - sw / 2, y - .06, z + 1.41, sw, .12, sh, T_PAPER, { bias: .05 });
  if (!o.noTitle) iso.text3('API', x - FONT_W.api * .9 / 200, y + .07, z + 1.41 + .24, { plane: 'xz', size: .9, tri: [INK, INK, INK], face: INK, weight: 800, bias: .2 });
  if (o.menu) o.menu(iso, x - sw / 2, y + .07, z + 1.41 + sh, sw);
}
function store(iso, x, y, z = 0) {
  iso.box(x - 1.2, y - 1, z, 2.4, 2, 1.7, T_CREAM, { decal: (J) => {
    const yf = y + 1.01; quad(J, [[x - .9, yf, z + .25], [x + .1, yf, z + .25], [x + .1, yf, z + 1.05], [x - .9, yf, z + 1.05]], J.col('#5A9BCB'));
    quad(J, [[x + .35, yf, z], [x + .9, yf, z], [x + .9, yf, z + 1.1], [x + .35, yf, z + 1.1]], J.col('#8A5B3A'));
  } });
  for (let i = 0; i < 6; i++) iso.box(x - 1.3 + i * .44, y + .9, z + 1.25, .44, .5, .12, i % 2 ? T_CREAM : T_RED, { bias: .1 });
}
function lockHouse(iso, x, y, z = 0) {
  iso.box(x - 1, y - 1, z, 2, 2, 2.2, tri('#7C89A3'), { decal: (J) => {
    for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) quad(J, [[x - .7 + c * .8, y + 1.01, z + .5 + r * .8], [x - .3 + c * .8, y + 1.01, z + .5 + r * .8], [x - .3 + c * .8, y + 1.01, z + .9 + r * .8], [x - .7 + c * .8, y + 1.01, z + .9 + r * .8]], J.col('#E6EEF7'));
  } });
  iso.box(x - .45, y - .2, z + 2.2, .9, .4, .7, T_API);                       // padlock body
  iso.cyl(x - .3, y, z + 2.9, .3, .6, T_STONE, { axis: 'x', n: 16 });          // shackle (a lying ring)
}
function mapTile(iso, x, y, z = 0, t = 0) {
  iso.box(x - 1.5, y - 1.5, z, 3, 3, .2, T_MAP, { decal: (J) => {
    const zz = z + .201;
    quad(J, [[x - 1.5, y - .15, zz], [x + 1.5, y - .15, zz], [x + 1.5, y + .15, zz], [x - 1.5, y + .15, zz]], J.col('#F2E6D0'));
    quad(J, [[x + .4, y - 1.5, zz], [x + .7, y - 1.5, zz], [x + .7, y + 1.5, zz], [x + .4, y + 1.5, zz]], J.col('#F2E6D0'));
    quad(J, [[x - 1.2, y + .5, zz], [x - .3, y + .5, zz], [x - .3, y + 1.2, zz], [x - 1.2, y + 1.2, zz]], J.col('#6E9A52'));
  } });
  const bob = Math.abs(Math.sin(t * Math.PI * 2)) * .25;
  iso.cone(x + .55, y + .6, z + .2 + bob, .22, .75, T_RED, { n: 12 });
  iso.sphere(x + .55, y + .6, z + 1.05 + bob, .38, T_RED);
}
function bubble(iso, x, y, z = 0) {
  const pts = []; for (let i = 0; i <= 22; i++) { const a = i / 22 * TAU; pts.push([Math.cos(a) * 1.05, -1.1 + Math.sin(a) * .8]); }
  pts.splice(16, 0, [-.45, -.35], [-.85, .3], [-.25, -.32]);
  iso.box(x - 1, y - .7, z, 2, 1.4, .5, T_SRV2);
  shape(iso, pts, [x, y - .2, z + .5 + .05], { color: T_TEAL, depth: .4, plane: 'xz' });
}
function datacenter(iso, x, y, z = 0, t = 0, o = {}) {
  const w = 4.2, d = 4.2, h = 2.8, open = o.open ?? 0;
  if (open <= 0) {
    iso.box(x - w / 2, y - d / 2, z, w, d, h, tri('#5A606C'), { decal: (J) => {
      for (let i = 0; i < 4; i++) for (let r = 0; r < 2; r++) {
        quad(J, [[x - 1.7 + i * .9, y + d / 2 + .01, z + .5 + r * 1.1], [x - 1.1 + i * .9, y + d / 2 + .01, z + .5 + r * 1.1], [x - 1.1 + i * .9, y + d / 2 + .01, z + 1.2 + r * 1.1], [x - 1.7 + i * .9, y + d / 2 + .01, z + 1.2 + r * 1.1]], J.col('#B9D2E6'));
        quad(J, [[x + w / 2 + .01, y - 1.7 + i * .9, z + .5 + r * 1.1], [x + w / 2 + .01, y - 1.1 + i * .9, z + .5 + r * 1.1], [x + w / 2 + .01, y - 1.1 + i * .9, z + 1.2 + r * 1.1], [x + w / 2 + .01, y - 1.7 + i * .9, z + 1.2 + r * 1.1]], J.col('#93B3CC'));
      }
    } });
    iso.cyl(x - .8, y - .6, z + h, .45, .5, T_STONE, { n: 16 });             // radar dish on the roof
    iso.sphere(x - .8, y - .6, z + h + 1.0, .62, T_PAPER);
    iso.cone(x + 1.1, y + .8, z + h, .1, 1.6, T_STONE, { n: 8 });             // antenna
    iso.sphere(x + 1.1, y + .8, z + h + 1.65, .14, T_RED);
  } else {
    // cutaway: floor + back walls + racks inside; the near skins slide out along their normals
    iso.box(x - w / 2, y - d / 2, z, w, d, .15, T_STONE, { bias: -3 });
    iso.box(x - w / 2, y - d / 2, z, w, .18, h, tri('#5A606C'), { bias: -3 });
    iso.box(x - w / 2, y - d / 2, z, .18, d, h, tri('#5A606C'), { bias: -3 });
    for (let i = 0; i < 3; i++) rack(iso, x - 1.2 + i * 1.1, y - .9 + i * .55, z + .15, t * 2, { h: 2.3, w: .95 });
    const sl = eo(open) * 3.2, a = 1 - ss(seg(open, .25, 1));
    if (a > 0) {
      iso.alpha = a;
      iso.box(x - w / 2, y + d / 2 - .18 + sl, z, w, .18, h, tri('#5A606C'));
      iso.box(x + w / 2 - .18 + sl, y - d / 2, z, .18, d, h, tri('#5A606C'));
      iso.alpha = 1;
    }
    if (open > .5) iso.add(1e3, () => {                                         // dashed section rim on the cut
      const r1 = [[x - w / 2, y + d / 2, z + h], [x + w / 2, y + d / 2, z + h], [x + w / 2, y - d / 2, z + h]];
      const g = iso.g; g.save(); g.globalAlpha = ss(seg(open, .5, 1)); g.strokeStyle = INK; g.lineWidth = 2.2; g.setLineDash([8, 6]);
      g.beginPath(); r1.forEach((p, i) => { const s = iso.P(...p); i ? g.lineTo(s[0], s[1]) : g.moveTo(s[0], s[1]); }); g.stroke(); g.restore();
    }, 1);
  }
}
// the request: a green cube with a contact shadow
function packet(iso, x, y, z, s = .5, o = {}) {
  iso.keep = true;
  iso.flat([[x - s * .55, y - s * .55], [x + s * .55, y - s * .55], [x + s * .55, y + s * .55], [x - s * .55, y + s * .55]], o.floor ?? .03, '#BFAF94', { layer: 1, bias: -1.2 });
  iso.box(x - s / 2, y - s / 2, z, s, s, s, T_REQ, { bias: o.bias ?? .6 });
  iso.keep = false;
}

// ======================================================================
// CITY: 5×5 lots, each a trio  A ── API ── B  along x−y (horizontal on screen)
const LOT = 14, SP = 3.3;
const A_KINDS = ['laptop', 'phone', 'store'], B_KINDS = ['rack', 'dc', 'lock', 'map', 'bubble'];
const LOTS = [];
for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
  const n = (i + 2) * 5 + (j + 2);
  LOTS.push({ i, j, x: i * LOT, y: j * LOT, a: A_KINDS[Math.floor(hsh(n * 3.7) * 3)], b: B_KINDS[Math.floor(hsh(n * 5.3 + 1) * 5)], off: hsh(n * 9.1) < .5 ? 0 : E8, d: Math.hypot(i, j) });
}
const lotAt = (i, j) => LOTS.find(L => L.i === i && L.j === j);
Object.assign(lotAt(0, 0), { a: 'laptop', b: 'rack' });
Object.assign(lotAt(-1, -1), { a: 'laptop', b: 'lock' });
Object.assign(lotAt(1, 1), { a: 'store', b: 'bubble' });
Object.assign(lotAt(1, -1), { a: 'phone', b: 'dc' });
Object.assign(lotAt(-1, 1), { a: 'phone', b: 'map' });
const trioA = L => [L.x - SP, L.y + SP], trioB = L => [L.x + SP, L.y - SP];
function drawA(iso, kind, x, y, t, o = {}) { if (kind === 'laptop') laptop(iso, x, y, 0, t, o); else if (kind === 'phone') phone(iso, x, y, 0, t, { s: .62 }); else store(iso, x, y); }
function drawB(iso, kind, x, y, t, o = {}) {
  if (kind === 'rack') rack(iso, x, y, 0, t); else if (kind === 'dc') datacenter(iso, x, y, 0, t, o); else if (kind === 'lock') lockHouse(iso, x, y);
  else if (kind === 'map') mapTile(iso, x, y, 0, t); else bubble(iso, x, y);
}
function ping(t, off, per = BEAT) { const u = (t - off) / per; const k = Math.floor(u), f = u - k; return ((k % 2) + 2) % 2 === 0 ? f : 1 - f; }
function lotPacket(iso, L, t, o = {}) {
  const u = o.u ?? ping(t, L.off, o.per), [ax, ay] = trioA(L), [bx, by] = trioB(L);
  packet(iso, lerp(ax + .9, bx - .9, u), lerp(ay - .9, by + .9, u), .25 + Math.sin(u * Math.PI) * .9, o.s ?? .6);
}
function drawLot(iso, L, t, o = {}) {
  if (o.keepAll) iso.keep = true;
  plate(iso, L.x - 6, L.y - 6, 12, 12);
  const [ax, ay] = trioA(L), [bx, by] = trioB(L);
  iso.line3([[ax, ay, .05], [bx, by, .05]], INK, 2, { dash: [6, 6], off: -t * 40, a: .5, layer: 0, depth: -8e5 });
  drawA(iso, o.a || L.a, ax, ay, t, o);
  gate(iso, L.x, L.y, 0, t, { lit: o.lit ?? 0, noTitle: o.noTitle });
  drawB(iso, o.b || L.b, bx, by, t, o);
  if (o.packet !== false) lotPacket(iso, L, t, o);
  iso.keep = false;
}
function cityTraffic(iso, t, n = 30) {
  for (let q = 0; q < n; q++) {
    const horiz = q % 2, lane = Math.floor(hsh(q * 2.1) * 6) - 2.5, dir = hsh(q * 7.7) < .5 ? -1 : 1, sp = 8 + hsh(q) * 7;
    const s = ((t * sp * dir + hsh(q * 3.3) * 70) % 70 + 70) % 70 - 35;
    const x = horiz ? s : lane * LOT, y = horiz ? lane * LOT : s;
    if (Math.abs(x) > 34 || Math.abs(y) > 34) continue;
    packet(iso, x, y, .05, .6, { bias: .2 });
  }
}
function drawCity(iso, t, o = {}) {
  board(iso, -36, -36, 72, 72, { th: 2.4, cables: true });
  for (const L of LOTS) {
    const rise = o.rise ? o.rise(L) : 1;
    if (rise <= 0 || rise > 2.5) continue;
    const opt = { lit: o.litAt ? o.litAt(L) : 0, ...(o.lotOpt ? o.lotOpt(L) : {}) };
    if (rise !== 1) { iso.push(0, 0, Math.abs(1 - rise) * 14); drawLot(iso, L, t, opt); iso.pop(); } else drawLot(iso, L, t, opt);
  }
  if (o.traffic !== false) cityTraffic(iso, t);
}

// ======================================================================
// SCENES 1–3: hook + spread (city world)
const HOOKCAM = [[0, 16, [3, -4]], [2.9, 27, [1, -1]], [4.0, 64, [0, 0]], [7.5, 69, [0, 0]]];
function camCity(t) {
  let i = 0; while (i < HOOKCAM.length - 2 && t > HOOKCAM[i + 1][0]) i++;
  const [t0, k0, c0] = HOOKCAM[i], [t1, k1, c1] = HOOKCAM[i + 1], u = clamp((t - t0) / (t1 - t0));
  const e = i === 1 ? eio(u) : i === 0 ? u * (2 - u) : u;
  return { x: lerp(c0[0], c1[0], e), y: lerp(c0[1], c1[1], e), z: lerp(1.2, -.9, eio(seg(t, 3.0, 4.0))), k: lerpLog(k0, k1, e) };
}
const QUOTES = [['“INTEGRA COM A API”', -1, -1, .5, 1, 120], ['“ME PASSA A CHAVE DA API”', 1, 0, .75, -1, 170], ['“TEM API DO WHATSAPP?”', -1, 1, 1.0, 1, 140]];
const F1 = { t: [6.26, 7.48], pause: [6.75, 6.95] };
function sceneHook(t) {
  const iso = I; iso.cam = camCity(t);
  background(iso);
  iso.desat = ss(seg(t, 2.6, 3.1));
  const L0 = lotAt(0, 0);
  drawCity(iso, t, {
    traffic: t < 3.6,
    rise: (L) => L === L0 ? 1 : 1 + 1.6 * Math.pow(eio(seg(t, 3.45 + L.d * .03, 4.05 + L.d * .03)), 1.5),
    lotOpt: (L) => L === L0 ? { packet: false, noTitle: true, typing: t > 5.4 && t < 6.3, keepAll: t > 3.9 } : { packet: t < 3.3 },
  });
  const [ax, ay] = trioA(L0), [bx, by] = trioB(L0);
  let u;
  if (t < 3.2) u = ping(t, 0); else if (t < 4) u = lerp(ping(3.2, 0), 0, eio(seg(t, 3.2, 3.9)));
  else if (t < F1.t[0]) u = 0; else if (t < F1.pause[0]) u = .5 * seg(t, F1.t[0], F1.pause[0]); else if (t < F1.pause[1]) u = .5; else u = .5 + .5 * seg(t, F1.pause[1], F1.t[1]);
  packet(iso, lerp(ax + .9, bx - .9, u), lerp(ay - .9, by + .9, u), .25 + Math.sin(u * Math.PI) * .9 * (t < 4 ? 1 : .6), .6);
  iso.keep = true; gate(iso, L0.x, L0.y, 0, t, { noTitle: true, lit: seg(t, 6.6, 6.75) - seg(t, 7.0, 7.2) }); iso.keep = false;
  // the title falls on the sign at 1.9 (squash bounce), then shrinks into it as we dive
  const land = 1.9, fall = seg(t, land - .45, land), z0 = 1.41 + .24;
  const size = lerp(10, .9, eio(seg(t, 2.9, 4.0)));
  const zz = t < land ? lerp(z0 + 26, z0, fall * fall) : z0 + Math.sin(seg(t, land, land + .3) * Math.PI) * .8 * (1 - seg(t, land, land + .3));
  if (t >= land - .45) {
    iso.keep = true;
    iso.text3('API', L0.x - FONT_W.api * size / 200, L0.y + .07, zz, { plane: 'xz', size, extrude: size * .12, tri: ['#F4CB6A', '#D9A53A', '#9C7322'], face: INK, weight: 800, bias: 60 });
    iso.keep = false;
  }
  iso.flush(); iso.desat = 0;
  if (t > 4.6) {
    const a = eo(seg(t, 4.6, 6.2));
    cutLine(G, [iso.P(ax + .9, ay - .9, .06), iso.P(lerp(ax + .9, bx - .9, a), lerp(ay - .9, by + .9, a), .06)], 1, { color: INK });
  }
  QUOTES.forEach(([s, i, j, t0, dir, up], q) => {
    const L = lotAt(i, j), [x, y] = trioA(L), a = seg(t, t0, t0 + .4) - seg(t, 2.55 + q * .06, 2.85 + q * .06);
    if (a > 0) pin(iso, x, y, 1.9, { title: s, dir, up, len: 40, a, ts: 32 });
  });
  if (t > 4.1) {
    pin(iso, ax, ay, 2.0, { title: 'PROGRAMA A', dir: 1, up: 330, len: 30, a: seg(t, 5.75, 6.2), ts: 36 });
    pin(iso, L0.x, L0.y, 2.6, { title: 'API', num: 'o jeito combinado', dir: 1, up: 210, len: 50, a: seg(t, 4.9, 5.5), ts: 36, ns: 36 });
    pin(iso, bx, by, 3.5, { title: 'PROGRAMA B', dir: -1, up: 230, len: 30, a: seg(t, 7.35, 7.8), ts: 36 });
  }
  if (t > 6.7 && t < 7.4) { const [sx, sy] = iso.P(L0.x, L0.y, 1.0); ring(G, sx, sy, 80, 1, t, null, { color: INK }); }
}

// ======================================================================
// SCENE 5: the restaurant (8–13.25)
const RT = { x: -6, y: -6 }, CT = { x: 0, y: 0 }, KT = { x: 5.5, y: 5.5 };
const RPHONE = { x: -6.3, y: -6.4, z: 1.09, s: .3 };
function camRest(t) {
  const push = eio(seg(t, 12.75, 13.25));
  const base = { x: .7 + .2 * seg(t, 8, 12.7), y: .7, z: -1.3, k: 70 + 5 * seg(t, 8, 12.7) };
  const tgt = { x: RPHONE.x, y: RPHONE.y, z: RPHONE.z + 1.25 * RPHONE.s, k: 300 / RPHONE.s };
  return { x: lerp(base.x, tgt.x, push), y: lerp(base.y, tgt.y, push), z: lerp(base.z, tgt.z, push), k: lerpLog(base.k, tgt.k, push) };
}
const MENU = ['01  PRATO DO DIA', '02  SUCO DE LARANJA', '03  PÃO DE QUEIJO'];
function person(g, o) {
  const h = o.h || 2.2, B = tri(o.body || PAL.blue[1]), sk = o.skin || '#C98B62';
  g.save(); g.scale(o.face || 1, 1);
  g.fillStyle = '#4A3A36'; g.fillRect(-.16 * h, -.26 * h, .12 * h, .26 * h); g.fillRect(.04 * h, -.26 * h, .12 * h, .26 * h);
  g.beginPath(); g.moveTo(-.26 * h, -.22 * h); g.lineTo(-.16 * h, -.66 * h); g.lineTo(.16 * h, -.66 * h); g.lineTo(.26 * h, -.22 * h); g.closePath(); g.fillStyle = B[1]; g.fill();
  g.beginPath(); g.moveTo(.02 * h, -.22 * h); g.lineTo(.02 * h, -.66 * h); g.lineTo(.16 * h, -.66 * h); g.lineTo(.26 * h, -.22 * h); g.closePath(); g.fillStyle = B[2]; g.fill();
  const arm = o.arm ?? .3; g.strokeStyle = B[2]; g.lineCap = 'round'; g.lineWidth = .09 * h;
  const ax = .12 * h, ay = -.6 * h, al = .34 * h, ex = ax + Math.sin(arm) * al, ey = ay + Math.cos(arm) * al;
  g.beginPath(); g.moveTo(ax, ay); g.lineTo(ex, ey); g.stroke(); g.beginPath(); g.arc(ex, ey, .05 * h, 0, TAU); g.fillStyle = sk; g.fill();
  g.beginPath(); g.arc(0, -.78 * h, .12 * h, 0, TAU); g.fillStyle = sk; g.fill();
  if (o.hat) { g.fillStyle = '#FBF8F2'; g.fillRect(-.11 * h, -1.0 * h, .22 * h, .14 * h); g.beginPath(); g.ellipse(0, -1.02 * h, .15 * h, .08 * h, 0, 0, TAU); g.fill(); }
  else if (o.hair) { g.beginPath(); g.arc(0, -.8 * h, .125 * h, Math.PI * 1.02, TAU * .99); g.fillStyle = o.hair; g.fill(); }
  g.restore();
}
function sceneRest(t, ox = 0) {
  const iso = I; iso.cam = camRest(t);
  G.save(); G.translate(ox, 0);
  background(iso);
  board(iso, -11, -11, 22.5, 22.5, { th: 1.4, base: tri('#8A5B3A'), top: tri('#EFE2C8') });
  // table, chair, you, your phone
  iso.box(RT.x - 1.5, RT.y - 1.1, .95, 3, 2.2, .14, T_WOOD);
  for (const [dx, dy] of [[-1.3, -.9], [1.2, -.9], [-1.3, .9], [1.2, .9]]) iso.box(RT.x + dx, RT.y + dy, 0, .12, .12, .95, T_WOOD);
  iso.box(RT.x - .6, RT.y + 1.5, 0, 1.2, 1.1, .6, T_WOOD); iso.box(RT.x - .6, RT.y + 2.45, .6, 1.2, .15, 1.2, T_WOOD);
  iso.bill(RT.x + .1, RT.y + 2.0, .6, (gg) => person(gg, { h: 2.0, body: '#3C7FB1', hair: '#3A2A22', arm: 1.2 }), { bias: .4 });
  phone(iso, RPHONE.x, RPHONE.y, RPHONE.z, t, { s: RPHONE.s, screen: phoneScreen(t), bias: 3 });
  const pl = seg(t, 11.96, 12.42);
  if (pl > 0) {                                     // the dish flies back and lands with a squash
    const sx = lerp(KT.x - 1.6, RT.x + .7, pl), sy = lerp(KT.y - 1.6, RT.y + .1, pl), sz = lerp(1.3, 1.09, pl) + Math.sin(pl * Math.PI) * 2.6;
    const sq = t > 12.42 ? 1 - .3 * Math.sin(seg(t, 12.42, 12.6) * Math.PI) : 1;
    iso.cyl(sx, sy, sz, .6, .08 * sq, T_PAPER, { n: 20 });
    iso.keep = true; iso.sphere(sx, sy, sz + .26 * sq, .3, T_REQ); iso.keep = false;
  }
  gate(iso, CT.x, CT.y, 0, t, { noTitle: true, signW: 4.2, signH: 1.85, lit: seg(t, 11.0, 11.25), menu: (J, x0, yf, ztop, sw) => {
    MENU.forEach((s, i) => {
      const zz = ztop - .5 - i * .5, p = seg(t, 8.6 + i * E16, 8.6 + i * E16 + E16);
      if (p <= 0) return;
      if (i === 0 && t > 11.05) { J.keep = true; J.box(x0 + .08, yf - .03, zz - .12, (sw - .16) * eo(seg(t, 11.05, 11.3)), .03, .46, T_REQ, { bias: 3 }); J.keep = false; }
      J.text3(s, x0 + .18, yf + .02, zz, { plane: 'xz', size: .33, tri: [INK, INK, INK], face: INK, weight: 600, bias: 4 });
    });
  } });
  // kitchen
  const K = KT, kw = 4.6;
  iso.box(K.x - kw / 2, K.y - kw / 2, 0, kw, kw, .12, tri('#E8D9C0'), { bias: -3 });
  iso.box(K.x - kw / 2, K.y - kw / 2, .12, kw, .2, 2.6, T_RED, { bias: -3 });
  iso.box(K.x - kw / 2, K.y - kw / 2, .12, .2, kw, 2.6, T_RED, { bias: -3 });
  iso.box(K.x + .3, K.y - 1.6, .12, 1.6, 1.2, 1.0, T_STONE); iso.cyl(K.x + 1.1, K.y - 1.0, 1.12, .4, .5, T_SRV2, { n: 16 });
  iso.bill(K.x - .5, K.y + .3, .12, (gg) => person(gg, { h: 2.0, body: '#FBF8F2', hat: 1, arm: -.6 + Math.sin(t * 6) * .3 }), { bias: .2 });
  const shut = eo(seg(t, 10.0, 10.35));
  if (shut > 0) {
    const off = (1 - shut) * 7;
    iso.box(K.x - kw / 2, K.y + kw / 2 - .2 + off, .12, kw, .2, 2.6, T_RED, { bias: 1, decal: (J) => {
      const yf = K.y + kw / 2 + off + .01; quad(J, [[K.x - 1.6, yf, .9], [K.x - .4, yf, .9], [K.x - .4, yf, 1.7], [K.x - 1.6, yf, 1.7]], J.col('#5B2018'));
    } });
    iso.box(K.x + kw / 2 - .2 + off, K.y - kw / 2, .12, .2, kw, 2.6, T_RED, { bias: 1 });
  }
  const tk = seg(t, 11.5, 11.9);
  if (tk > 0 && tk < 1) packet(iso, lerp(CT.x + .8, K.x - 1.6, tk), lerp(CT.y + .8, K.y - 1.6, tk), 1.1 + Math.sin(tk * Math.PI) * 1.2, .5);
  iso.flush();
  pin(iso, RT.x - 1.2, RT.y + 2.1, 2.2, { title: 'VOCÊ', dir: -1, up: 150, len: 40, a: seg(t, 8.0, 8.5), ts: 36 });
  pin(iso, CT.x + 1.7, CT.y - .2, 3.0, { title: 'CARDÁPIO', num: '= a API', dir: 1, up: 200, len: 40, a: seg(t, 8.6, 9.1), ts: 36, ns: 36 });
  pin(iso, K.x + 2.3, K.y - .5, 2.7, { title: 'COZINHA', num: t > 10.1 ? 'fechada' : '', dir: 1, up: 120, len: 40, a: seg(t, 9.9, 10.3), ts: 36, ns: 34 });
  G.restore();
}
// phone screen UI (text on the screen face, xz plane)
function phoneScreen(t) {
  return (J, x0, yf, ztop, w, s) => {
    J.text3Now('APP DO TEMPO', x0 + .1 * s, yf, ztop - .22 * s, { plane: 'xz', size: .13 * s, tri: [INK, INK, INK], face: INK, weight: 700, bias: 1 });
    J.text3Now('MANHUAÇU', x0 + .1 * s, yf, ztop - .38 * s, { plane: 'xz', size: .09 * s, tri: ['#7A6E66', '#7A6E66', '#7A6E66'], face: '#7A6E66', weight: 500, bias: 1 });
    const swap = t >= 21.5, str = swap ? '21°' : '?°', fw = swap ? FONT_W.n21 : FONT_W.q, size = .44 * s, col = swap ? INK : '#B8AE9F';
    J.text3Now(str, x0 + (w - fw * size / 100) / 2, yf, ztop - 1.2 * s, { plane: 'xz', size, tri: [col, col, col], face: col, weight: 700, bias: 1 });
    // a tiny forecast strip under the number
    for (let i = 0; i < 4; i++) {
      const bx = x0 + (.12 + i * .26) * s, bz = ztop - 1.7 * s, hh = (swap ? .12 + hsh(i + 9) * .2 : .06) * s;
      J.poly([[bx, yf, bz], [bx + .16 * s, yf, bz], [bx + .16 * s, yf, bz + hh], [bx, yf, bz + hh]].map(p => J.L(...p)), J.col(swap ? '#5A9BCB' : '#DDD3C3'));
    }
  };
}

// ======================================================================
// SCENES 6–8: phone → API → weather service (13.25–22.9)
const WP = { x: -4.6, y: -4.6 }, WG = { x: 0, y: 0 }, WD = { x: 5.4, y: 5.4 };
function camWX(t) {
  const phoneC = { x: WP.x, y: WP.y, z: 1.25, k: 300 }, wide = { x: .4, y: .4, z: -.2, k: 80 }, numC = { x: WP.x, y: WP.y + .1, z: 1.3, k: 1050 };
  if (t < 16.0) return { ...phoneC, k: 300 + 30 * seg(t, 13.25, 16) };
  if (t < 21.5) { const u = eio(seg(t, 16.0, 17.0)), dr = seg(t, 17, 21.5); return { x: lerp(phoneC.x, wide.x, u), y: lerp(phoneC.y, wide.y, u), z: lerp(phoneC.z, wide.z, u), k: lerpLog(330, wide.k + 4 * dr, u) }; }
  const u = eio(seg(t, 21.5, 22.0));
  return { x: lerp(wide.x, numC.x, u), y: lerp(wide.y, numC.y, u), z: lerp(wide.z, numC.z, u), k: lerpLog(70, numC.k + 40 * seg(t, 22, 22.9), u) };
}
const FQ = { t: [19.04, 20.44], pause: [19.65, 19.85] }, FR = { t: [20.88, 21.42] };
function routePt(u) {
  const A = [WP.x + .6, WP.y + .9], Gp = [WG.x, WG.y], B = [WD.x - 2.3, WD.y - 2.3];
  return u < .5 ? [lerp(A[0], Gp[0], u * 2), lerp(A[1], Gp[1], u * 2)] : [lerp(Gp[0], B[0], u * 2 - 1), lerp(Gp[1], B[1], u * 2 - 1)];
}
function sceneWX(t) {
  const iso = I; iso.cam = camWX(t);
  background(iso);
  board(iso, -8, -8, 17.5, 17.5, { th: 1.4, cables: true });
  plate(iso, WP.x - 1.8, WP.y - 1.8, 3.6, 3.6);
  phone(iso, WP.x, WP.y, 0, t, { s: 1, screen: phoneScreen(t) });
  if (t > 16.0) {
    gate(iso, WG.x, WG.y, 0, t, { lit: seg(t, 19.6, 19.8) - seg(t, 19.9, 20.1) + seg(t, 21.0, 21.1) - seg(t, 21.2, 21.3) });
    datacenter(iso, WD.x, WD.y, 0, t, { open: seg(t, 19.9, 20.4) - seg(t, 21.2, 21.5) });
  }
  if (t > 13.5 && t < 15.7) {                       // rain around the phone; the cut stops it
    for (let q = 0; q < 50; q++) {
      const born = 13.5 + hsh(q) * 1.7; if (born > 15.25) continue;
      const fall = (t - born) * 9; if (fall < 0) continue;
      const x = WP.x - 1.7 + hsh(q * 3.1) * 3.4, y = WP.y - 1.3 + hsh(q * 5.7) * 3.0, z = 3.4 - fall;
      if (z < 0) continue;
      iso.line3([[x, y, z], [x, y, z - .35]], '#5A9BCB', 3, { a: .9 });
    }
  }
  if (t > 17.0) {                                   // the route, drawn ahead of the request
    const lead = eo(seg(t, 17.0, 18.6)), steps = 24, pts = [];
    for (let i = 0; i <= steps * lead; i++) { const [x, y] = routePt(i / steps); pts.push([x, y, .06]); }
    if (pts.length > 1) iso.line3(pts, INK, 2.5, { dash: [10, 7], off: -t * 30, layer: 0, depth: -8e5 });
  }
  let pu = null;
  if (t >= 18.2 && t < FQ.t[0]) pu = 0;
  else if (t >= FQ.t[0] && t < FQ.t[1]) pu = t < FQ.pause[0] ? .5 * seg(t, FQ.t[0], FQ.pause[0]) : t < FQ.pause[1] ? .5 : .5 + .5 * seg(t, FQ.pause[1], FQ.t[1]);
  else if (t >= FR.t[0] && t < FR.t[1]) pu = 1 - seg(t, FR.t[0], FR.t[1]);
  if (pu != null) { const [x, y] = routePt(pu); packet(iso, x, y, .2 + Math.sin(pu * Math.PI * 2) ** 2 * .5, .65); }
  iso.flush();
  if (t > 16.4 && t < 21.6) {
    const out = seg(t, 21.4, 21.6);
    pin(iso, WD.x - 1.6, WD.y + 1.8, 2.2, { title: 'SERVIÇO DE', num: 'meteorologia', dir: -1, up: 90, len: 40, a: seg(t, 17.2, 17.7) - out, ts: 34, ns: 36 });
    pin(iso, WG.x + 1.3, WG.y - 1.0, 2.7, { title: 'API', dir: 1, up: 110, len: 40, a: seg(t, 16.9, 17.3) - seg(t, 18.9, 19.1), ts: 34 });
    if (pu != null && t < FQ.t[1]) { const [x, y] = routePt(pu); pin(iso, x, y, .9, { title: 'TEMPERATURA EM', num: 'manhuaçu?', dir: 1, up: 120, len: 40, a: seg(t, 19.04, 19.4), ts: 32, ns: 36 }); }
  }
  if (t > 20.4 && t < 21.05) { const [sx, sy] = iso.P(WD.x - .3, WD.y - .3, 1.6); ring(G, sx, sy, 120, seg(t, 20.4, 20.6), t, 'PROCESSANDO', { color: INK, ts: 30 }); }
  if (t > 22.15) haloText(G, 'AGORA EM MANHUAÇU · CHUVA ÀS 16 H', W / 2, 1440 + (1 - eo(seg(t, 22.15, 22.45))) * 20, { font: '600 36px Jost', align: 'center', track: 3, color: INK });
}

// ======================================================================
// SCENES 9–10: three cells, then the whole city
const CELLS = [
  { ts: 23.125, lot: [-1, -1], a: 'laptop', b: 'lock', la: 'SITE', lb: 'GOOGLE', n: 'quem é você?' },
  { ts: 24.0, lot: [0, 0], a: 'phone', b: 'map', la: 'APP DE DELIVERY', lb: 'MAPA', n: 'onde fica?' },
  { ts: 25.75, lot: [1, 1], a: 'store', b: 'bubble', la: 'LOJA', lb: 'WHATSAPP', n: 'envia a mensagem' },
];
const CELL_K = 64, WALL_K = 12.5;
const cellRect = i => [40, 250 + i * 400, 1000, 370];
const camWall = (t) => ({ x: 0, y: 0, z: 0, k: WALL_K * (1 + .05 * seg(t, 28.5, 31.25)) });
const cellTarget = (i) => {
  const L = lotAt(...CELLS[i].lot), k = WALL_K;
  const sx = W / 2 + (L.x - L.y) * C30 * k, sy = H / 2 + (L.x + L.y) * .5 * k;
  const w = 12 * 2 * C30 * k, h = 12 * k;
  return [sx - w / 2, sy - h / 2, w, h];
};
function sceneCells(t) {
  const shrink = eio(seg(t, 28.0, 28.5));
  for (let i = 0; i < 3; i++) {
    const c = CELLS[i]; if (t < c.ts - E8) continue;
    const L = lotAt(...c.lot), R = cellRect(i).map((v, j) => lerp(v, cellTarget(i)[j], shrink));
    const open = eo(seg(t, c.ts - E8, c.ts + E8)), k = lerpLog(CELL_K, WALL_K, shrink);
    const cx = R[0] + R[2] / 2, cy = R[1] + R[3] / 2;
    G.save();
    G.beginPath(); G.roundRect(R[0], R[1], R[2], R[3] * open, 14 * (1 - shrink)); G.clip();
    G.translate(cx - W / 2, 0);
    const iso = I; iso.cam = { x: L.x, y: L.y, z: lerp(1.3, 0, shrink) + (cy - H / 2) / k, k };
    background(iso);
    board(iso, L.x - 6.5, L.y - 6.5, 13, 13, { th: .8 });
    drawLot(iso, L, t, { a: c.a, b: c.b, packet: false });
    const g0 = c.ts + .3; let u;
    if (t < g0) u = 0; else if (t < g0 + .5) u = seg(t, g0, g0 + .5); else if (t < g0 + .6) u = 1; else if (t < g0 + 1.0) u = 1 - seg(t, g0 + .6, g0 + 1.0); else u = ping(t, g0 + 1.0 + (i * E8) % BEAT);
    lotPacket(iso, L, t, { u, s: .65 });
    iso.flush();
    if (shrink <= 0) {
      const [ax, ay] = trioA(L), [bx, by] = trioB(L);
      pin(iso, ax, ay, 2.0, { title: c.la, dir: 1, up: 50, len: 24, a: seg(t, c.ts + E16, c.ts + .5), ts: 30 });
      pin(iso, bx, by, 2.6, { title: c.lb, dir: -1, up: 40, len: 24, a: seg(t, c.ts + E8, c.ts + .6), ts: 30 });
      pin(iso, L.x, L.y, 2.7, { title: 'API', num: c.n, dir: 1, up: 40, len: 30, a: seg(t, c.ts + .375, c.ts + .9), ts: 28, ns: 32 });
    }
    G.restore();
    if (shrink < 1) {
      G.save(); G.strokeStyle = INK; G.lineWidth = 3 * (1 - shrink); G.beginPath(); G.roundRect(R[0], R[1], R[2], R[3] * open, 14 * (1 - shrink)); G.stroke();
      G.lineWidth = 1; G.setLineDash([3, 5]); G.globalAlpha = 1 - shrink; G.beginPath(); G.roundRect(R[0] - 8, R[1] - 8, R[2] + 16, R[3] * open + 16, 20); G.stroke(); G.restore();
    }
  }
}
const WPUSH = [1, -1];
function camDef(t) {
  const L = lotAt(...WPUSH), u = eio(seg(t, 31.25, 31.75)), w = camWall(31.25);
  const tgt = { x: L.x + .3, y: L.y + .3, z: 2.5, k: 250 + 12 * seg(t, 31.75, 34.5) };
  return { x: lerp(w.x, tgt.x, u), y: lerp(w.y, tgt.y, u), z: lerp(w.z, tgt.z, u), k: lerpLog(w.k, tgt.k, u) };
}
const DEF = ['TEMPERATURA AGORA', 'PREVISÃO DA SEMANA', 'ALERTA DE CHUVA'];
function sceneWall(t) {
  const iso = I; iso.cam = t < 31.25 ? camWall(t) : camDef(t);
  background(iso);
  const cellLots = CELLS.map(c => lotAt(...c.lot)), LW = lotAt(...WPUSH);
  const pulse = (L) => clamp(seg(t, 30.62 + L.d * .05, 30.75 + L.d * .05) - seg(t, 31.0 + L.d * .05, 31.15 + L.d * .05));
  iso.desat = .6 * (seg(t, 30.6, 30.8) - seg(t, 31.2, 31.4));
  drawCity(iso, t, {
    rise: (L) => cellLots.includes(L) ? 1 : back(seg(t, 28.45 + L.d * .14, 28.75 + L.d * .14), 1.3),
    litAt: pulse,
    lotOpt: (L) => {
      const ci = cellLots.indexOf(L), o = { per: L.d < 1.5 ? BEAT : E8 * 2 };
      if (ci >= 0) Object.assign(o, { a: CELLS[ci].a, b: CELLS[ci].b });
      if (L === LW && t > 31.0) { o.noTitle = true; o.packet = false; }
      return o;
    },
  });
  if (t > 31.0) {                                   // the weather lot's sign grows into its menu
    const grow = eo(seg(t, 31.75, 32.25));
    iso.keep = true;
    gate(iso, LW.x, LW.y, 0, t, { noTitle: true, signW: lerp(2.4, 3.6, grow), signH: lerp(.95, 2.7, grow), menu: (J, x0, yf, ztop, sw) => {
      J.text3('API', x0 + .2, yf + .02, ztop - .6, { plane: 'xz', size: .55, tri: [INK, INK, INK], face: INK, weight: 800, bias: 6 });
      if (t > 32.25) J.text3('O CARDÁPIO DO SERVIÇO DE METEOROLOGIA', x0 + .22, yf + .02, ztop - .82, { plane: 'xz', size: .1, tri: ['#7A6E66', '#7A6E66', '#7A6E66'], face: '#7A6E66', weight: 600, bias: 6 });
      DEF.forEach((s, i) => {
        if (t < 32.9 + i * E16) return;
        const zz = ztop - 1.26 - i * .44;
        J.box(x0 + .15, yf - .03, zz + .32, sw - .3, .02, .015, T_STONE, { bias: 5 });
        J.text3(s, x0 + .22, yf + .02, zz, { plane: 'xz', size: .21, tri: [INK, INK, INK], face: INK, weight: 600, bias: 6 });
        const a = 33.5 + i * E16, b = 34.0 + i * E16;   // other programs order from the menu
        if (t > a && t < b + .4) { const go = eo(seg(t, a, a + .375)), bk = seg(t, b, b + .375); J.box(x0 + sw + .7 - .45 * go + 1.4 * bk, yf + .02, zz - .02, .17, .17, .17, T_REQ, { bias: 7 }); }
      });
    } });
    iso.keep = false;
  }
  iso.flush(); iso.desat = 0;
  if (t > 30.6 && t < 31.3) for (const Lr of LOTS) { const a = pulse(Lr); if (a > 0) { const [sx, sy] = iso.P(Lr.x, Lr.y, 1.2); ring(G, sx, sy, 34, a, t, null, { color: INK, lw: 2 }); } }
  if (t > 28.6 && t < 30.2) pin(iso, -LOT * 2, -LOT * 2, 3, { title: 'É SEMPRE ASSIM', dir: 1, up: 130, len: 40, a: seg(t, 28.7, 29.2) - seg(t, 29.9, 30.15), ts: 36 });
}

// ======================================================================
// SCENE 12: the legend (34.75–40)
const NEXT = [['FRONT-END E BACK-END', 'fb'], ['BANCO DE DADOS', 'db'], ['DEPLOY', 'dp'], ['CACHE', 'ca'], ['WEBHOOK', 'wh']];
function sceneLegend(t) {
  const g = G, iso = LG; iso.cam = { x: 0, y: 0, z: 0, k: 58 };
  background(iso);
  const cIn = eo(seg(t, 34.75, 35.1));
  g.save(); g.fillStyle = 'rgba(251,244,230,.97)'; g.strokeStyle = INK; g.lineWidth = 2.5;
  g.beginPath(); g.roundRect(60, 230, 960, Math.max(1, 1260 * cIn), 18); g.fill(); g.stroke(); g.restore();
  if (cIn < 1) return;
  haloText(g, 'PRÓXIMO CONCEITO?', 110, 335, { font: '600 54px Jost', track: 6, color: INK, halo: false });
  g.fillStyle = INK; g.fillRect(110, 358, 860 * eo(seg(t, 35.0, 35.4)), 2);
  NEXT.forEach(([s, kind], i) => {
    const y = 500 + i * 162, a = seg(t, 35.25 + i * E16, 35.25 + i * E16 + .3); if (a <= 0) return;
    const [wx, wy] = iso.unP(190, y + 26, 0);
    iso.push(wx, wy, (1 - back(a, 1.6)) * 1.4); legendIcon(iso, kind); iso.pop(); iso.flush();
    g.save(); g.beginPath(); g.rect(280, y - 50, 760 * ss(seg(a, .2, 1)), 100); g.clip();
    haloText(g, s, 310, y + 18, { font: '600 52px Jost', track: 3, color: '#4E453F', halo: false }); g.restore();
    g.fillStyle = 'rgba(46,37,34,.16)'; g.fillRect(110, y + 76, 860, 1.5);
  });
  const y = 500 + 5 * 162, a = seg(t, 36.0, 36.35);
  if (a > 0) {                                      // the unanswered station
    const [wx, wy] = iso.unP(190, y + 26, 0);
    iso.push(wx, wy, 0); plateIcon(iso); iso.pop();
    const bob = t > 36.35 ? Math.abs(Math.sin((t - 36.35) * Math.PI * 2)) * .5 : (1 - back(a, 1.8)) * 3;
    packet(iso, wx, wy, .05 + bob, .8); iso.flush();
    haloText(g, '?', 310, y + 30, { font: '700 78px Jost', color: INK, halo: false });
    const h = seg(t, 37.0, 37.4);
    if (h > 0) { g.save(); g.beginPath(); g.rect(360, y - 50, 700 * ss(h), 100); g.clip(); haloText(g, '@PEDROBORELA.DEV', 380, y + 20, { font: '700 48px Jost', track: 3, color: INK, halo: false }); g.restore(); }
  }
}
function plateIcon(iso) {
  iso.flat([[-1.1, -1.1], [1.1, -1.1], [1.1, 1.1], [-1.1, 1.1]], .02, '#F6EEDD', { layer: 0 });
  iso.add(-8e5, () => { const g = iso.g, pts = [[-1.1, -1.1], [1.1, -1.1], [1.1, 1.1], [-1.1, 1.1]].map(q => iso.L(q[0], q[1], .03)); g.save(); g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.strokeStyle = INK; g.lineWidth = 1.8; g.setLineDash([6, 5]); g.stroke(); g.restore(); }, 0);
}
function legendIcon(iso, kind) {
  if (kind === 'fb') { iso.box(-1.2, -.1, 0, 1.2, .9, .08, T_SRV2); iso.box(-1.2, -.18, .08, 1.2, .07, .8, T_SRV2); iso.box(.35, -.6, 0, .8, .8, 1.6, T_DARK); }
  else if (kind === 'db') { for (let i = 0; i < 3; i++) iso.cyl(0, 0, i * .45, .75, .38, T_APP, { n: 20 }); }
  else if (kind === 'dp') { iso.box(-.6, -.6, 0, 1.2, 1.2, .55, T_CREAM); iso.box(-.15, -.15, .55, .3, .3, .7, T_API); iso.cone(0, 0, 1.25, .42, .6, T_API, { n: 4, rot: Math.PI / 4 }); }
  else if (kind === 'ca') { for (let i = 0; i < 3; i++) iso.box(-.7, -.7, i * .34, 1.4, 1.4, .27, i === 2 ? T_API : T_STONE); }
  else { iso.box(-.9, -.9, 0, 1.8, 1.8, .1, T_STONE); iso.cone(0, 0, .35, .75, 1.2, T_API, { n: 16 }); iso.sphere(0, 0, .3, .2, T_APIR); }
}

// ======================================================================
// SUBTITLES: a map-label card, bottom centre, words revealed as spoken
let LINES = [];
export function setLines(L) {
  LINES = L.map(l => ({ id: l.id, words: l.words, t0: l.words[0][1], end: l.end }));
  LINES.forEach((l, i) => {
    l.rule = Math.max(l.t0 + 1.8, l.end + .6);
    const nx = LINES[i + 1];
    l.bigEnd = nx ? Math.min(nx.t0, Math.max(l.rule, nx.t0 - 1.2 > l.rule ? l.rule + .6 : nx.t0)) : DUR;
    l.leadEnd = nx && l.rule > nx.t0 + .15 ? l.rule : null;
    if (nx && l.rule > nx.t0 && !l.leadEnd) l.bigEnd = l.rule;
  });
}
export const subs = () => LINES.map(l => ({ t0: l.t0, t1: Math.max(l.bigEnd, l.leadEnd ?? 0), text: l.words.map(w => w[0]).join(' ') }));
function cardLayout(words, size) {
  G.font = `500 ${size}px Jost`; G.letterSpacing = '0px';
  const sp = G.measureText(' ').width, maxW = 820, out = []; let x = 0, row = 0, wmax = 0;
  for (const [w] of words) { const ww = G.measureText(w).width; if (x > 0 && x + ww > maxW) { x = 0; row++; } out.push([x, row, ww]); x += ww + sp; wmax = Math.max(wmax, x - sp); }
  return { pos: out, rows: row + 1, w: wmax };
}
function card(l, t, yBottom, size, fade, small = false) {
  const L = cardLayout(l.words, size), lh = size * 1.3, pad = 26, chip = small ? 0 : 50;
  const w = L.w + pad * 2 + chip, h = L.rows * lh + pad * 1.3, x = W / 2 - w / 2, y = yBottom - h;
  const bw = eo(seg(t, l.t0 - .15, l.t0 + .15));
  G.save(); G.translate(0, (1 - ss(fade)) * 10); G.globalAlpha = ss(fade);
  G.beginPath(); G.roundRect(x, y, w, h, 12); G.fillStyle = 'rgba(251,244,230,.97)'; G.fill();
  G.save(); G.beginPath(); G.rect(x - 4, y - 4, (w + 8) * (small ? 1 : bw), h + 8); G.clip(); G.beginPath(); G.roundRect(x, y, w, h, 12); G.strokeStyle = INK; G.lineWidth = small ? 1.5 : 2.2; G.stroke(); G.restore();
  if (!small) {
    const ix = x + pad + 14, iy = y + pad * .65 + lh / 2, s = 13, P = (u, v, z) => [ix + (u - v) * C30 * s, iy + ((u + v) * .5 - z) * s];
    const f = (pts, c) => { G.beginPath(); pts.forEach((p, i) => { const q = P(...p); i ? G.lineTo(q[0], q[1]) : G.moveTo(q[0], q[1]); }); G.closePath(); G.fillStyle = c; G.fill(); };
    f([[-.5, .5, -.5], [.5, .5, -.5], [.5, .5, .5], [-.5, .5, .5]], T_REQ[1]); f([[.5, -.5, -.5], [.5, .5, -.5], [.5, .5, .5], [.5, -.5, .5]], T_REQ[2]); f([[-.5, -.5, .5], [.5, -.5, .5], [.5, .5, .5], [-.5, .5, .5]], T_REQ[0]);
  }
  G.font = `500 ${size}px Jost`; G.fillStyle = small ? '#6E625A' : INK; G.textBaseline = 'alphabetic';
  l.words.forEach(([wd, wt], i) => {
    const [px, row, ww] = L.pos[i], p = small ? 1 : ss(seg(t, wt, wt + E16));
    if (p <= 0) return;
    const tx = x + pad + chip + px, ty = y + pad * .65 + (row + 1) * lh - lh * .26;
    G.save(); G.beginPath(); G.rect(tx - 2, ty - size * 1.1, (ww + 6) * p, size * 1.5); G.clip(); G.fillText(wd, tx, ty); G.restore();
  });
  G.restore();
}
function drawSubs(t) {
  const YB = 1660;
  LINES.forEach((l, i) => {
    if (t >= l.t0 - .15 && t < l.bigEnd) card(l, t, YB, 40, Math.min(seg(t, l.t0 - .15, l.t0), l.leadEnd ? 1 : 1 - seg(t, l.bigEnd - .12, l.bigEnd)));
    if (l.leadEnd && t >= l.bigEnd - .02 && t < l.leadEnd) {
      const nx = LINES[i + 1], Ln = cardLayout(nx.words, 40), hn = Ln.rows * 40 * 1.3 + 26 * 1.3;
      card(l, t, YB - hn - 14, 28, 1 - seg(t, l.leadEnd - .12, l.leadEnd), true);
    }
  });
}

// ======================================================================
// knife (screen space): a line crosses, then the frame folds to its midline — the v1 transition
function knife(t, tc, y, draw) {
  const k = 1 - eio(seg(t, tc, tc + E8 * 1.2));
  if (k > 0) { G.save(); G.translate(0, y); G.scale(1, Math.max(k, .001)); G.translate(0, -y); draw(); G.restore(); }
  if (t > tc - E16 && t < tc + E8) { G.fillStyle = INK; G.fillRect(0, y - 1.5, W * seg(t, tc - E16, tc), 3); }
}
export function renderFilm(g, t, opt = {}) {
  G = g; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.filter = 'none';
  if (I) { I.items = []; I.desat = 0; I.keep = false; I.alpha = 1; } if (LG) LG.items = [];
  g.fillStyle = PAL.bg; g.fillRect(0, 0, W, H);
  if (t < 8.0) {
    const pan = eio(seg(t, 7.5, 8.0));
    if (pan < 1) { g.save(); g.translate(-W * pan, 0); sceneHook(t); g.restore(); }
    if (pan > 0) sceneRest(t, W * (1 - pan));
  } else if (t < 13.25) sceneRest(t);
  else if (t < 23.125) knife(t, 22.875, 960, () => sceneWX(t));
  else if (t < 28.5) { I.cam = { x: 0, y: 0, z: 0, k: 40 }; background(I); sceneCells(t); }
  else if (t < 34.75) knife(t, 34.5, 960, () => sceneWall(t));
  else sceneLegend(t);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
  if (!opt.nosub) drawSubs(t);
  return [];
}

// ======================================================================
// SOUND EVENTS
export function buildEvents() {
  const ev = [], add = (t, type, o = {}) => ev.push({ t: +t.toFixed(4), type, ...o });
  add(0, 'whoosh', { g: 1, d: .6 }); add(0, 'bed', { kind: 'city', t1: 3.6, g: 1 });
  for (let i = 0; i < 16; i++) add(i * E16 + .0625, 'blip', { g: .3, f: 900 + (i % 4) * 220 });
  QUOTES.forEach((q) => add(q[3] + .1, 'pop', { g: .7 }));
  add(1.45, 'fall', { g: .8, d: .45 }); add(1.9, 'drop', { g: 1.2 });
  add(2.6, 'down', { g: .8 }); add(3.2, 'whoosh', { g: .9, d: .8 });
  add(4.0, 'bed', { kind: 'machine', t1: 7.6, g: .7 });
  add(4.9, 'pop', { g: .6 }); add(5.75, 'pop', { g: .6 });
  for (let i = 0; i < 10; i++) add(5.4 + i * .09, 'key', { g: .5 });
  add(6.75, 'stamp', { g: 1 }); add(7.35, 'pop', { g: .6 });
  add(7.5, 'whoosh', { g: .8, d: .5 });
  add(7.6, 'bed', { kind: 'cafe', t1: 12.8, g: .8 });
  add(8.0, 'pop', { g: .6 }); add(8.6, 'pop', { g: .6 }); [0, 1, 2].forEach(i => add(8.6 + i * E16, 'tick', { g: .5 }));
  add(10.0, 'slidedoor', { g: 1 }); add(10.35, 'thump', { g: .9 }); add(10.1, 'pop', { g: .5 });
  add(11.05, 'tick', { g: .8 }); add(11.5, 'paper', { g: .7 });
  add(11.96, 'whoosh', { g: .5, d: .4 }); add(12.42, 'plink', { g: 1.1 });
  add(12.75, 'zoom', { g: 1, d: .5 });
  add(13.5, 'bed', { kind: 'rain', t1: 15.4, g: .9 });
  add(15.25, 'cut', { g: 1 });
  add(16.0, 'whoosh', { g: .8, d: 1.0 }); add(16.9, 'pop', { g: .5 }); add(17.2, 'pop', { g: .5 });
  add(16.4, 'bed', { kind: 'machine', t1: 21.5, g: .9 });
  add(17.0, 'pen', { g: .6, d: 1.6 });
  add(19.04, 'pop', { g: .6 }); add(19.65, 'stamp', { g: .8 });
  add(19.9, 'cut', { g: .8 }); add(20.0, 'slide', { g: .9 });
  for (let i = 0; i < 8; i++) add(20.4 + i * .0625, 'tick', { g: .35 });
  add(21.0, 'stamp', { g: .6 }); add(21.42, 'land', { g: 1 });
  add(21.5, 'zoom', { g: 1, d: .5 }); add(21.55, 'clackBig', { g: .9 }); add(22.0, 'thunk', { g: 1 }); add(22.15, 'pop', { g: .5 });
  add(22.875, 'knife', { g: 1 });
  CELLS.forEach(c => { add(c.ts, 'snap', { g: .9 }); add(c.ts + .2, 'pop', { g: .5 }); add(c.ts + .3, 'blip', { g: .5, f: 1100 }); add(c.ts + .6, 'blip', { g: .5, f: 760 }); });
  add(28.0, 'whoosh', { g: 1, d: .5 }); add(28.0, 'bed', { kind: 'city', t1: 31.3, g: .9 });
  for (const L of LOTS) add(28.45 + L.d * .14 + .3, 'drop', { g: .08 });
  add(30.62, 'stamp', { g: 1.1 }); for (let i = 0; i < 6; i++) add(30.66 + i * .05, 'tick', { g: .3 });
  add(31.25, 'zoom', { g: 1, d: .5 });
  add(31.75, 'thunk', { g: .8 }); [0, 1, 2].forEach(i => add(32.9 + i * E16, 'tick', { g: .5 }));
  [0, 1, 2].forEach(i => { add(33.5 + i * E16, 'blip', { g: .5, f: 900 }); add(34.0 + i * E16, 'blip', { g: .4, f: 700 }); });
  add(34.5, 'knife', { g: 1 }); add(34.75, 'paper', { g: .8 });
  NEXT.forEach((_, i) => add(35.25 + i * E16 + .2, 'drop', { g: .45 }));
  add(36.0, 'drop', { g: .7 }); add(37.0, 'pop', { g: .6 });
  const pf = (F) => (F.pause[0] - F.t[0]) / (F.t[1] - F.t[0] - (F.pause[1] - F.pause[0]));
  add(F1.t[0], 'glide', { d: F1.t[1] - F1.t[0], f0: 330, f1: 660, pause: F1.pause[1] - F1.pause[0], pf: pf(F1), g: .7 });
  add(11.5, 'glide', { d: .4, f0: 700, f1: 440, g: .6 }); add(11.96, 'glide', { d: .46, f0: 440, f1: 880, g: .7 });
  add(FQ.t[0], 'glide', { d: FQ.t[1] - FQ.t[0], f0: 440, f1: 330, pause: FQ.pause[1] - FQ.pause[0], pf: pf(FQ), g: .7 });
  add(FR.t[0], 'glide', { d: FR.t[1] - FR.t[0], f0: 330, f1: 880, g: .8 });
  return ev.sort((a, b) => a.t - b.t);
}
