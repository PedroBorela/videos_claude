// Natureza Digital symbol candidates. 1000×1000 box centred on (0,0); `c` = { bg, ink, ac }.
const f = (n) => +n.toFixed(2);

// almond leaf on the u axis from 0 to L, half-width W; returns half-width at u
const leafW = (u, L, W) => (u <= 0 || u >= L ? 0 : W * Math.sin(Math.PI * u / L) ** 0.85);

// polyline outline of one side (+1 / -1) of a leaf in local coords, mapped by `to`
function leafSide(L, W, side, to, n = 48) {
  const pts = [];
  for (let i = 0; i <= n; i++) { const u = (L * i) / n; pts.push(to(u, side * leafW(u, L, W))); }
  return pts;
}
const poly = (pts) => 'M' + pts.map(([x, y]) => `${f(x)},${f(y)}`).join(' L') + ' Z';

// fill the cells of a grid whose centre passes `inside`
function pixels(inside, x0, y0, x1, y1, cell, fill, gap = 0) {
  let s = '';
  for (let y = y0; y < y1; y += cell) for (let x = x0; x < x1; x += cell)
    if (inside(x + cell / 2, y + cell / 2)) s += `<rect x="${f(x + gap / 2)}" y="${f(y + gap / 2)}" width="${f(cell - gap)}" height="${f(cell - gap)}" fill="${fill}"/>`;
  return s;
}

// a frame rotated by `ang` (deg) with origin at (ox, oy): u along the axis, v across
const frame = (ox, oy, ang) => {
  const a = (ang * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  return { to: (u, v) => [ox + u * c - v * s, oy + u * s + v * c], from: (x, y) => [(x - ox) * c + (y - oy) * s, -(x - ox) * s + (y - oy) * c] };
};

// A: one leaf, the smooth half in ink, the other half resolved into pixels
export function halfLeaf(c, { L = 860, W = 300, cell = 62 } = {}) {
  const fr = frame(-300, 300, -45);
  const smooth = leafSide(L, W, -1, fr.to);
  const axis = [fr.to(0, 0), fr.to(L, 0)];
  const smoothPath = poly([...smooth, ...axis.slice().reverse()]);
  const inside = (x, y) => { const [u, v] = fr.from(x, y); return v > 0 && v < leafW(u, L, W); };
  return `<path d="${smoothPath}" fill="${c.ink}"/>${pixels(inside, -500, -500, 500, 500, cell, c.ac, 6)}`;
}

// B: a text caret that sprouts two leaves
export function caret(c) {
  const lf = (ang, L, W) => { const fr = frame(0, -150, ang); return `<path d="${poly([...leafSide(L, W, 1, fr.to), ...leafSide(L, W, -1, fr.to).reverse()])}" fill="${c.ac}"/>`; };
  return `<rect x="-46" y="-150" width="92" height="560" rx="16" fill="${c.ink}"/>
    ${lf(-38, 380, 120)}${lf(-142, 330, 108)}
    <path d="M-250,-40 L-400,90 L-250,220" fill="none" stroke="${c.ink}" stroke-width="70" stroke-linecap="square" opacity="0"/>`;
}

// D: a leaf drawn with the vector pen: fill, tip anchors, handles
export function bezierLeaf(c) {
  const P0 = [-330, 330], P1 = [330, -330];
  const C1 = [-330, -120], C2 = [120, -330]; // upper edge handles
  const C3 = [330, 120 - 0], C4 = [-120, 330]; // lower edge
  const d = `M${P0} C${C1} ${C2} ${P1} C${C3} ${C4} ${P0} Z`;
  const sq = ([x, y]) => `<rect x="${x - 34}" y="${y - 34}" width="68" height="68" fill="${c.bg}" stroke="${c.ink}" stroke-width="16"/>`;
  const knob = ([x, y]) => `<circle cx="${x}" cy="${y}" r="30" fill="${c.ink}"/>`;
  return `<path d="${d}" fill="${c.ac}"/>
    <path d="M${P0} L${P1}" stroke="${c.bg}" stroke-width="18" opacity=".5"/>
    <path d="M${P0} L${C1} M${P1} L${C2}" stroke="${c.ink}" stroke-width="14"/>
    ${knob(C1)}${knob(C2)}${sq(P0)}${sq(P1)}`;
}

// E: a four-petal flower; one petal is pixels
export function fourPetal(c, { L = 430, W = 165, r0 = 40, cell = 54 } = {}) {
  let s = '';
  [-135, -45, 45].forEach((ang) => {
    const fr = frame(0, 0, ang);
    s += `<path d="${poly([...leafSide(L, W, 1, (u, v) => fr.to(u + r0, v)), ...leafSide(L, W, -1, (u, v) => fr.to(u + r0, v)).reverse()])}" fill="${c.ink}"/>`;
  });
  const fr = frame(0, 0, 135);
  const inside = (x, y) => { const [u, v] = fr.from(x, y); return Math.abs(v) < leafW(u - r0, L, W); };
  return s + pixels(inside, -500, -500, 500, 500, cell, c.ac, 6);
}

// F: a pixel seed germinates: square seed, curved stem, two leaves
export function seed(c) {
  const lf = (ox, oy, ang, L, W, fill) => { const fr = frame(ox, oy, ang); return `<path d="${poly([...leafSide(L, W, 1, fr.to), ...leafSide(L, W, -1, fr.to).reverse()])}" fill="${fill}"/>`; };
  return `<rect x="-110" y="250" width="220" height="220" fill="${c.ac}"/>
    <path d="M0,250 C0,120 -20,20 30,-120" fill="none" stroke="${c.ink}" stroke-width="64" stroke-linecap="round"/>
    ${lf(20, -90, -48, 400, 140, c.ink)}${lf(10, 40, -150, 340, 120, c.ink)}`;
}

// G: leaf made entirely of pixels, the midrib a clean line
export function pixelLeaf(c, { L = 880, W = 300, cell = 56 } = {}) {
  const fr = frame(-310, 310, -45);
  const inside = (x, y) => { const [u, v] = fr.from(x, y); return Math.abs(v) < leafW(u, L, W); };
  const [a, b] = [fr.to(-40, 0), fr.to(L * 0.82, 0)];
  return pixels(inside, -500, -500, 500, 500, cell, c.ac, 6) + `<path d="M${f(a[0])},${f(a[1])} L${f(b[0])},${f(b[1])}" stroke="${c.ink}" stroke-width="40" stroke-linecap="round"/>`;
}



// ---------- refinements ----------
const leafW2 = (u, L, W, p = 1.15) => (u <= 0 || u >= L ? 0 : W * Math.sin(Math.PI * (u / L) ** 0.92) ** p);

// A2: slimmer leaf with a short stem; smooth half ink, pixel half green
export function halfLeaf2(c, { L = 820, W = 250, cell = 50, stemLen = 150, flip = false } = {}) {
  const fr = frame(-250, 250, -45);
  const side = (s) => { const pts = []; for (let i = 0; i <= 64; i++) { const u = (L * i) / 64; pts.push(fr.to(u, s * leafW2(u, L, W))); } return pts; };
  const smooth = poly([...side(-1), fr.to(L, 0), fr.to(0, 0)]);
  const inside = (x, y) => { const [u, v] = fr.from(x, y); return v > 0 && v < leafW2(u, L, W); };
  const [s0, s1] = [fr.to(-stemLen, 0), fr.to(30, 0)];
  return `<path d="M${f(s0[0])},${f(s0[1])} L${f(s1[0])},${f(s1[1])}" stroke="${c.ink}" stroke-width="44" stroke-linecap="round"/>
    <path d="${smooth}" fill="${flip ? c.ac : c.ink}"/>${pixels(inside, -520, -520, 520, 520, cell, flip ? c.ink : c.ac, 5)}`;
}

// D2: bezier leaf with both handle pairs, anchors as squares
export function bezierLeaf2(c) {
  const P0 = [-300, 300], P1 = [300, -300], C1 = [-330, -60], C2 = [60, -330], C3 = [330, 60], C4 = [-60, 330];
  const d = `M${P0} C${C1} ${C2} ${P1} C${C3} ${C4} ${P0} Z`;
  const sq = ([x, y]) => `<rect x="${x - 40}" y="${y - 40}" width="80" height="80" fill="${c.bg}" stroke="${c.ink}" stroke-width="20"/>`;
  const knob = ([x, y]) => `<circle cx="${x}" cy="${y}" r="34" fill="${c.ink}"/>`;
  return `<path d="${d}" fill="${c.ac}"/>
    <path d="M${P0} L${P1}" stroke="${c.bg}" stroke-width="22" stroke-linecap="round"/>
    <path d="M${P0} L${C1} M${P1} L${C2}" stroke="${c.ink}" stroke-width="16"/>
    ${knob(C1)}${knob(C2)}${sq(P0)}${sq(P1)}`;
}



// ---------- A3: refined pixel leaf ----------
// Leaf on the diagonal y = -x (base bottom-left, tip top-right). The pixel grid has a corner at (0,0),
// so the midrib runs exactly through cell corners and the staircase is clean.
// profile: half-width along the leaf, t∈[0,1]; base and tip taper, belly sits a little below the middle
const prof = (t, { p = 1.25, skew = 0.88 } = {}) => (t <= 0 || t >= 1 ? 0 : Math.sin(Math.PI * t ** skew) ** p);

export function pixelLeaf3(c, o = {}) {
  const { L = 880, W = 255, cell = 70, gapW = 7, p = 1.25, skew = 0.88, seam = 'clean', stemLen = 190, stemCurve = 40, stemW = [40, 20] } = o;
  const k = Math.SQRT1_2, base = -L / 2 + 30;
  // leaf frame: u along (1,-1)/√2 from the base point, v across (+v = upper-left side? pick so +v is lower-right)
  const B = [base * k, -base * k];
  const to = (u, v) => [B[0] + u * k + v * k, B[1] - u * k + v * k];
  const from = (x, y) => { const dx = x - B[0], dy = y - B[1]; return [(dx - dy) * k, (dx + dy) * k]; };
  const hw = (u) => W * prof(u / L, { p, skew });
  // smooth half (upper-left, v<0): outline + midrib
  const N = 96, upper = [];
  for (let i = 0; i <= N; i++) { const u = (L * i) / N; upper.push(to(u, -hw(u))); }
  const smooth = 'M' + upper.map(([x, y]) => `${f(x)},${f(y)}`).join(' L') + ' Z';
  // pixel half (lower-right, v>0): cells whose centre is inside; cells cut by the midrib are kept too,
  // so the green covers the seam and the boundary reads as one clean staircase
  const cells = [];
  const n = Math.ceil(520 / cell);
  for (let gy = -n; gy < n; gy++) for (let gx = -n; gx < n; gx++) {
    const x = gx * cell, y = gy * cell, [u, v] = from(x + cell / 2, y + cell / 2);
    const onSeam = Math.abs(v) < 1e-6;
    if ((v > 0 || onSeam) && u > 0 && v < hw(u) + (onSeam ? 1 : 0) && (v > 0 ? true : hw(u) > cell * 0.35)) cells.push([x, y]);
  }
  const g = seam === 'clean' ? gapW : gapW;
  const px = cells.map(([x, y]) => `<rect x="${f(x + g / 2)}" y="${f(y + g / 2)}" width="${f(cell - g)}" height="${f(cell - g)}" fill="${c.ac}"/>`).join('');
  // under the seam cells, a solid green underlay so no ink peeks through the gaps along the staircase
  const under = seam === 'clean' ? cells.filter(([x, y]) => Math.abs(from(x + cell / 2, y + cell / 2)[1]) < 1e-6)
    .map(([x, y]) => `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" fill="${c.bg}"/>`).join('') : '';
  // tapered, slightly curved stem from the base outwards
  const s0 = to(0, 0), s1 = to(-stemLen, 0), ctrl = to(-stemLen * 0.5, stemCurve);
  const nrm = (ax, ay) => { const l = Math.hypot(ax, ay); return [-ay / l, ax / l]; };
  const q = (t) => [(1 - t) ** 2 * s0[0] + 2 * (1 - t) * t * ctrl[0] + t * t * s1[0], (1 - t) ** 2 * s0[1] + 2 * (1 - t) * t * ctrl[1] + t * t * s1[1]];
  const left = [], right = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24, [x, y] = q(t), [x2, y2] = q(Math.min(1, t + 0.01)), [x1, y1] = q(Math.max(0, t - 0.01));
    const [nx, ny] = nrm(x2 - x1, y2 - y1), w = (stemW[0] + (stemW[1] - stemW[0]) * t) / 2;
    left.push([x + nx * w, y + ny * w]); right.push([x - nx * w, y - ny * w]);
  }
  const [ex, ey] = q(1), endR = stemW[1] / 2;
  const stem = 'M' + left.map(([x, y]) => `${f(x)},${f(y)}`).join(' L') + ` A${endR},${endR} 0 0 1 ${f(right[24][0])},${f(right[24][1])} L` + right.reverse().map(([x, y]) => `${f(x)},${f(y)}`).join(' L') + ' Z';
  return `<path d="${stem}" fill="${c.ink}"/><path d="${smooth}" fill="${c.ink}"/>${under}${px}`;
}



// ---------- A4: base and tip on grid corners, seam cells trimmed by the curve ----------
let clipSeq = 0;
export function pixelLeaf4(c, o = {}) {
  const { cell = 70, a = 4, b = 5, W = 250, p = 1.0, skew = 0.95, gapW = 7, stemLen = 180, stemW = 40 } = o;
  const k = Math.SQRT1_2;
  const B = [-a * cell, a * cell], T = [b * cell, -b * cell], L = (a + b) * cell * Math.SQRT2;
  const to = (u, v) => [B[0] + u * k + v * k, B[1] - u * k + v * k];
  const from = (x, y) => { const dx = x - B[0], dy = y - B[1]; return [(dx - dy) * k, (dx + dy) * k]; };
  const hw = o.pf ? (u) => W * o.pf(u / L) : (u) => W * prof(u / L, { p, skew });
  const P = (pts) => 'M' + pts.map(([x, y]) => `${f(x)},${f(y)}`).join(' L') + ' Z';
  const N = 120, upper = [];
  for (let i = 0; i <= N; i++) { const u = (L * i) / N; upper.push(to(u, -hw(u))); }
  // pixels: every cell on the midrib (bisected) between base and tip, plus cells inside the lower half
  const cells = [], n = Math.ceil(560 / cell);
  for (let gy = -n; gy < n; gy++) for (let gx = -n; gx < n; gx++) {
    const x = gx * cell, y = gy * cell, [u, v] = from(x + cell / 2, y + cell / 2);
    if (u <= 0 || u >= L) continue;
    // seam cells only where the leaf is wide enough to hold them, so no clipped slivers at base and tip
    if ((Math.abs(v) < 1e-6 && hw(u) > cell * (o.seamMin ?? 0.55)) || (v > 0 && v < hw(u))) cells.push([x, y]);
  }
  // clip: everything on the pixel side of the smooth outline, so seam cells never poke past the curve
  const id = `ndclip${clipSeq++}`;
  const clip = P([...upper, to(L + 900, 0), to(L + 900, 1800), to(-900, 1800), to(-900, 0)]);
  const g = gapW / 2;
  const px = cells.map(([x, y]) => `<rect x="${f(x + g)}" y="${f(y + g)}" width="${f(cell - gapW)}" height="${f(cell - gapW)}"/>`).join('');
  // seam cells sit on a full background square, so the line between cream and green is the same gap as the grid
  const under = cells.filter(([x, y]) => Math.abs(from(x + cell / 2, y + cell / 2)[1]) < 1e-6)
    .map(([x, y]) => `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" fill="${c.bg}"/>`).join('');
  const [s0, s1] = [to(30, 0), to(-stemLen, 0)];
  return `<defs><clipPath id="${id}"><path d="${clip}"/></clipPath></defs>
    <path d="M${f(s0[0])},${f(s0[1])} L${f(s1[0])},${f(s1[1])}" stroke="${c.ink}" stroke-width="${stemW}" stroke-linecap="round"/>
    <path d="${P([...upper, to(L, 0), to(0, 0)])}" fill="${c.ink}"/>
    <g clip-path="url(#${id})">${under}<g fill="${c.ac}">${px}</g></g>`;
}



// leaf profiles (t: 0 base → 1 tip), each returns half-width as a fraction of W
export const PROFILES = {
  atual: (t) => prof(t, { p: 1.0, skew: 0.95 }),
  // round belly at ~40%, tip drawn out with a soft concave curve
  organica: (t) => (t <= 0 || t >= 1 ? 0 : Math.sin(Math.PI * t ** 0.78) ** 1.35),
  // fuller, more classic oval leaf
  oval: (t) => (t <= 0 || t >= 1 ? 0 : Math.sin(Math.PI * t ** 0.9) ** 0.75),
  // slender willow-like leaf with a long elegant tip
  lanceolada: (t) => (t <= 0 || t >= 1 ? 0 : Math.sin(Math.PI * t ** 0.7) ** 1.6),
};

export const ND_MARKS = {
  'anterior': (c) => pixelLeaf4(c),
  'nova': (c) => leafFinal(c),
  'nova · pequena': (c) => leafSmall(c),
};

// final symbol: organic curve, medium stem; the small version uses bigger pixels for ≤40 px
export const leafFinal = (c) => pixelLeaf4(c, { pf: PROFILES.organica, W: 285, stemLen: 130 });
export const leafSmall = (c) => pixelLeaf4(c, { pf: PROFILES.organica, cell: 80, a: 3, b: 4, W: 300, gapW: 8, stemLen: 120, stemW: 46 });
