// node monoline.mjs → out/naturezadigital/monoline/variacoes.png + <v>.svg
// Open monoline leaf with an "e" loop and a fishhook end. Strokes are drawn as filled outlines so each
// one can swell in the middle and taper to a needle point at its ends (calligraphic, sharp).
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';
import { ROOT, b64Font } from './nd_lib.mjs';

const OUT = path.join(ROOT, 'out/naturezadigital/monoline');
fs.mkdirSync(OUT, { recursive: true });
const f = (n) => +n.toFixed(2);

// cubic chain: [[p0,c1,c2,p1],[p1,c1,c2,p2],...] → dense points
function sample(chain, per = 60) {
  const pts = [];
  chain.forEach(([a, b, c, d], k) => {
    for (let i = k ? 1 : 0; i <= per; i++) {
      const t = i / per, u = 1 - t;
      pts.push([u ** 3 * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t ** 3 * d[0], u ** 3 * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t ** 3 * d[1]]);
    }
  });
  return pts;
}
// variable-width stroke: width(s) with s = arc-length fraction 0..1
function stroke(chain, width, fill) {
  const p = sample(chain);
  const len = [0];
  for (let i = 1; i < p.length; i++) len.push(len[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const L = len[len.length - 1], A = [], B = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1;
    const w = width(len[i] / L) / 2, nx = -dy / n, ny = dx / n;
    A.push([p[i][0] + nx * w, p[i][1] + ny * w]); B.push([p[i][0] - nx * w, p[i][1] - ny * w]);
  }
  const pts = [...A, ...B.reverse()];
  return `<path d="M${pts.map(([x, y]) => `${f(x)},${f(y)}`).join(' L')} Z" fill="${fill}"/>`;
}
// width profiles
const taper = (wMax, inPow = 0.5, outPow = 0.5, wMin = 0) => (s) => wMin + (wMax - wMin) * Math.min(1, (s / 0.18)) ** inPow * Math.min(1, ((1 - s) / 0.22)) ** outPow;
const even = (w) => (s) => w * Math.min(1, s / 0.04 + 0.3) * Math.min(1, (1 - s) / 0.04 + 0.3);

const T = [0, -400]; // leaf tip
// right side of the leaf, tip → bottom
const RIGHT = [[T, [30, -270], [290, -120], [290, 90]], [[290, 90], [290, 250], [170, 370], [10, 385]]];
// left side, tip → bottom-left
const LEFT = [[T, [-30, -270], [-290, -120], [-290, 90]], [[-290, 90], [-290, 220], [-215, 320], [-120, 362]]];
// bottom → "e" loop → fishhook rising inside, ending in a sharp barb pointing up-right
const E_HOOK = [
  [[-120, 362], [-60, 385], [20, 380], [60, 330]],      // along the bottom
  [[60, 330], [110, 250], [40, 170], [-40, 210]],        // up into the e bowl
  [[-40, 210], [-120, 255], [-110, 360], [-20, 345]],    // around the e
  [[-20, 345], [40, 335], [70, 280], [60, 230]],         // e crossbar sweeps out
  [[60, 230], [45, 130], [120, 60], [150, 120]],         // the hook climbs and curls
];
const HOOK_ONLY = [ // a fishhook without the e: J that curls up with a barb
  [[-120, 362], [-40, 390], [60, 370], [80, 300]],
  [[80, 300], [100, 220], [40, 150], [-10, 190]],
];
// outer tail that leaves the leaf at the bottom and flicks out to the right (ref 1)
const TAIL = [[[-120, 362], [-30, 400], [150, 400], [300, 300]]];

// ---------- round 2: one continuous line — e → bottom → sharp domed tip → down → fishhook ----------
// sharp tip: the sides curve inward near the top (onion dome), like the generated favourite
const sideR = (w = 290) => [[[w, 110], [w, 0], [240, -70], [150, -170]], [[150, -170], [60, -270], [5, -330], T]];
const sideL = (w = 290) => [[T, [-5, -330], [-60, -270], [-150, -170]], [[-150, -170], [-240, -70], [-w, 0], [-w, 110]]];
const eLoop = (cx, cy, k = 1) => { // cursive e: crossbar left→right, loop over the top, exit bottom-right
  const P = ([x, y]) => [cx + x * k, cy + y * k];
  return [
    [P([-70, 20]), P([-25, 17]), P([30, 13]), P([70, 8])],
    [P([70, 8]), P([77, -55]), P([30, -80]), P([-2, -77])],
    [P([-2, -77]), P([-65, -72]), P([-82, -13]), P([-72, 27])],
    [P([-72, 27]), P([-62, 73]), P([-14, 91]), P([36, 83])],
  ];
};
const ROUND2 = (o = {}) => {
  const { ex = 70, ey = 275, ek = 1, w = 290, hook = 'in' } = o;
  const e = eLoop(ex, ey, ek), out = e[e.length - 1][3];
  const toRight = [[out, [out[0] + 90, out[1] - 10], [w, 260], [w, 110]]];
  // fishhook: the left side drops into a J that rises inside to a needle point
  const hookEnd = hook === 'in'
    ? [[[-w, 110], [-w, 280], [-215, 382], [-140, 380]], [[-140, 380], [-55, 378], [-45, 255], [-95, o.hookTop ?? 150]]]
    : [[[-w, 110], [-w, 260], [-230, 350], [-170, 380]], [[-170, 380], [-110, 405], [-300, 420], [-360, 330]]];
  return [...e, ...toRight, ...sideR(w), ...sideL(w), ...hookEnd];
};
// small barb near the hook point, angled back like a real fishhook
const barb = (c, x = -95, y = 150, k = 1) => stroke([[[x + 2, y + 6], [x + 12 * k, y + 30 * k], [x + 28 * k, y + 52 * k], [x + 44 * k, y + 60 * k]]], taper(14 * k, 0.2, 1.4), c.ink);
const VAR = {
  'v11 (anterior)': (c) => stroke(ROUND2({ ex: 105, ey: 265 }), taper(22, 0.6, 1.1, 5), c.ink) + barb(c),
  'v15_ponta-agulha-farpa': (c) => leafE(c),
  'v16_sem-farpa': (c) => leafE(c, { barbOn: false }),
  'v17_fino': (c) => leafE(c, { wMax: 15 }),
  'v18_estreita': (c) => leafE(c, { w: 255, ex: 88, ek: 0.92 }),
};

const C = { bg: '#10240F', ink: '#F1F3EA' };
const CL = { bg: '#E9EDE0', ink: '#1D3615' };
const svg = (inner, c, s, bg = true) => `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="-500 -500 1000 1000">${bg ? `<rect x="-500" y="-500" width="1000" height="1000" fill="${c.bg}"/>` : ''}${inner}</svg>`;
for (const [k, fn] of Object.entries(VAR)) fs.writeFileSync(path.join(OUT, `${k}.svg`), svg(fn(C), C, 1000));

const css = `@font-face{font-family:GS;src:url(data:font/woff2;base64,${b64Font('GeneralSans-600.woff2')});font-weight:600} body{margin:0;background:#0B0D0B;font-family:GS;color:#E6EBE2}`;
const cards = Object.entries(VAR).map(([k, fn]) => `<div style="width:330px"><div style="border-radius:16px;overflow:hidden">${svg(fn(C), C, 330)}</div>
  <div style="border-radius:16px;overflow:hidden;margin-top:10px">${svg(fn(CL), CL, 330)}</div>
  <div style="font-size:19px;margin-top:10px">${k.replace(/_/g, ' · ')}</div>
  <div style="display:flex;gap:10px;margin-top:8px;align-items:center">${[64, 32].map((s) => `<div style="width:${s}px;height:${s}px;border-radius:50%;overflow:hidden">${svg(fn(C), C, s)}</div>`).join('')}</div></div>`).join('');
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const p = await b.newPage(); await p.setViewport({ width: 1830, height: 600 });
await p.setContent(`<html><head><style>${css}</style></head><body><div style="padding:36px;display:flex;gap:24px">${cards}</div></body></html>`, { waitUntil: 'load' });
await p.evaluate(() => document.fonts.ready);
await p.screenshot({ path: path.join(OUT, 'variacoes.png'), fullPage: true }); await b.close();
console.log('ok');

// ---------- round 3: the tip is two strokes meeting at a needle point; clean filled barb ----------
export function leafE(c, o = {}) {
  const { ex = 105, ey = 265, w = 290, wMax = 22, barbOn = true, hookTop = 150 } = o;
  const e = eLoop(ex, ey, o.ek ?? 1), out = e[e.length - 1][3];
  const A = [...e, [out, [out[0] + 90, out[1] - 10], [w, 260], [w, 110]], ...sideR(w)];           // e → right side → tip
  const B = [...sideL(w), [[-w, 110], [-w, 280], [-215, 382], [-140, 380]], [[-140, 380], [-55, 378], [-45, 255], [-95, hookTop]]]; // tip → left → hook
  const wA = (s) => 5 + (wMax - 5) * Math.min(1, s / 0.12) ** 0.6 * Math.min(1, (1 - s) / 0.16) ** 0.9 + (s > 0.97 ? 0 : 0);
  const wB = (s) => (wMax) * Math.min(1, s / 0.16) ** 0.9 * Math.min(1, (1 - s) / 0.2) ** 1.1;
  // barb: a curved spike on the inner side of the hook point, pointing back down
  const bx = -95, by = hookTop;
  const barb = barbOn ? `<path d="M${bx - 1},${by + 2} Q${bx - 4},${by + 26} ${bx - 34},${by + 52} Q${bx - 10},${by + 46} ${bx + 9},${by + 34} Z" fill="${c.ink}"/>` : '';
  return stroke(A, wA, c.ink) + stroke(B, wB, c.ink) + barb;
}
