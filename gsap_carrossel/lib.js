// Drawing kit: seeded noise, 16-bit sprites, pen strokes, ink, sparkles, thermal imagery.
// Everything is deterministic (mulberry32), so every render paints the same pixels.

export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const C = {
  paper: '#DFDFE2', ink: '#121013', brown: '#2B1A17', red: '#CC1D11', pen: '#D13A1E',
  off: '#F2F0F0', gold: '#F2C014', cyan: '#31A1AE', blue: '#1C3AC0',
};

// ---------- sprites ----------
const PAL = {
  k: '#1A1414', w: '#F2F0F0', g: '#B9B9C0', d: '#7A7A85', r: '#D11111', R: '#8E120B', o: '#F07A2A',
  y: '#F2C014', Y: '#B9820C', l: '#FBE38A', n: '#4F9A2E', N: '#2F6A1A', t: '#E4CF9E',
  c: '#31A1AE', b: '#1C3AC0', B: '#13206E', p: '#A9A3D9', s: '#FFE7A8',
};

export const SPRITES = {
  coin: [
    '....kkkkkk....',
    '..kkyyyyyykk..',
    '.kyylllyyyyYk.',
    '.kylyyyyyyyYk.',
    'kyylyyykyyyyYk',
    'kylyyyykyyyyYk',
    'kylyyyykyyyyYk',
    'kyyyyyykyyyyYk',
    'kyyyyyykyyyyYk',
    'kyyyyyykyyyYYk',
    '.kyyyyyyyyYYk.',
    '.kYyyyyyyYYYk.',
    '..kkYYYYYYkk..',
    '....kkkkkk....',
  ],
  hand: [
    '.....kk.........',
    '....kwwk........',
    '....kwwk........',
    '....kwwk........',
    '....kwwk........',
    '....kwwkkk......',
    '....kwwkwwkkk...',
    '....kwwkwwkwwkk.',
    '.kk.kwwkwwkwwkwk',
    'kwwkkwwwwwwwwkwk',
    'kwwwkwwwwwwwwwwk',
    '.kwwwwwwwwwwwwwk',
    '..kwwwwwwwwwwwwk',
    '..kwwwwwwwwwwwgk',
    '...kwwwwwwwwwwgk',
    '...kwwwwwwwwwgk.',
    '....kwwwwwwwwgk.',
    '....kwwwwwwwggk.',
    '....kkkkkkkkkkk.',
  ],
  arrow: [
    'k...........',
    'kk..........',
    'kwk.........',
    'kwwk........',
    'kwwwk.......',
    'kwwwwk......',
    'kwwwwwk.....',
    'kwwwwwwk....',
    'kwwwwwwwk...',
    'kwwwwwwwwk..',
    'kwwwwwkkkkk.',
    'kwwkwwk.....',
    'kwk.kwwk....',
    'kk..kwwk....',
    'k....kwwk...',
    '.....kwwk...',
    '......kk....',
  ],
  magnet: [
    '....kkkkkkkk....',
    '..kkrrrrrrrrkk..',
    '.krrorrrrrrrrRk.',
    'krrorrRkkRrrrrRk',
    'krorrRk..kRrrrRk',
    'krrrRk....kRrrRk',
    'krrrRk....kRrrRk',
    'krrrRk....kRrrRk',
    'kkkkkk....kkkkkk',
    'kwwwgk....kwwwgk',
    'kwwwgk....kwwwgk',
    'kgggdk....kgggdk',
    'kkkkkk....kkkkkk',
  ],
  tag: (() => {
    const W = 26, H = 9, rows = [];
    for (let y = 0; y < H; y++) {
      const ind = Math.abs(y - 4);
      let r = '.'.repeat(ind) + 'k' + (y === 0 || y === H - 1 ? 'k' : 's').repeat(W - ind - 2) + 'k';
      if (y >= 3 && y <= 5) r = r.slice(0, 4) + (y === 4 ? 'k.k' : 'kkk') + r.slice(7);
      rows.push(r);
    }
    return rows;
  })(),
  gem: [
    '...kkkkkkkkkk...',
    '..kwcwccwcccck..',
    '.kwccwcccwccbck.',
    'kkkkkkkkkkkkkkkk',
    '.kccwcccccccbbk.',
    '..kcwccccccbbk..',
    '...kccccccbbk...',
    '....kccccbbk....',
    '.....kccbbk.....',
    '......kbbk......',
    '.......kk.......',
  ],
  cash: [
    '.kkkkkkkkkkkkkkkk.',
    'kNnnnnnkttknnnnnNk',
    'knnnwnnkttknnwnnnk',
    'kNnnnnnkttknnnnnNk',
    'kkkkkkkkkkkkkkkkkk',
    'kNnnnnnkttknnnnnNk',
    'knnnwnnkttknnwnnnk',
    'kNnnnnnkttknnnnnNk',
    '.kkkkkkkkkkkkkkkk.',
  ],
  photo: [
    'kkkkkkkkkkkkkkkk',
    'kwwwwwwwwwwwwwwk',
    'kwbbbbbbbbbbbbwk',
    'kwbbbbbbbbyybbwk',
    'kwbbbbbbbbyybbwk',
    'kwbbbkbbbbbbbbwk',
    'kwbbkNkbbbbbbbwk',
    'kwbkNnNkbbkbbbwk',
    'kwkNnnnNkkNkbbwk',
    'kwNnnnnnNNnNkbwk',
    'kwnnnnnnnnnnnNwk',
    'kwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwk',
    'kkkkkkkkkkkkkkkk',
  ],
  key: [
    '.kkkkkkkkkkkk.',
    'kwwwwwwwwwwwgk',
    'kwwwwkkwwwwwgk',
    'kwwwkwwkwwwwgk',
    'kwwwkwwkwwwwgk',
    'kwwwkkkkwwwwgk',
    'kwwwkwwkwwwwgk',
    'kwwwkwwkwwwwgk',
    'kwwwwwwwwwwwgk',
    'kgggggggggggdk',
    'kddddddddddddk',
    '.kkkkkkkkkkkk.',
  ],
  heart: [
    '..kkk...kkk..',
    '.krrrk.krrrk.',
    'krwrrrkrrrrrk',
    'krwrrrrrrrrRk',
    'kroorrrrrrrRk',
    '.krrrrrrrrRk.',
    '..krrrrrrRk..',
    '...krrrrRk...',
    '....krrRk....',
    '.....kRk.....',
    '......k......',
  ],
  plane: [
    '..............kk',
    '...........kkkwk',
    '........kkkwwwk.',
    '.....kkkwwwwwk..',
    '..kkkwwwwwwwgk..',
    'kkwwwwwwwwwgk...',
    '.kkkkwwwwwgk....',
    '.....kgwwgk.....',
    '......kgwgk.....',
    '.......kggk.....',
    '........kk......',
  ],
  cat: [
    'k.....k.....',
    'kk...kk.....',
    'kkkkkkk.....',
    'kykkkyk.....',
    'kkkkkkk....k',
    '.kkkkk....kk',
    '.kkkkkkk..k.',
    'kkkkkkkkkkk.',
    'kkkkkkkkkk..',
    'kkkkkkkkkk..',
    'k.k..k.k....',
  ],
};

export function sprite(name, px, { dim = false } = {}) {
  const rows = SPRITES[name];
  const h = rows.length, w = Math.max(...rows.map((r) => r.length));
  let rects = '';
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') { x++; continue; }
      let run = 1;
      while (row[x + run] === ch) run++;
      let fill = PAL[ch];
      if (dim) fill = ch === 'k' ? '#1A1414' : '#8C8A91';
      rects += `<rect x="${x}" y="${y}" width="${run}" height="1" fill="${fill}"/>`;
      x += run;
    }
  });
  return `<svg class="px" width="${w * px}" height="${h * px}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges">${rects}</svg>`;
}

// ---------- geometry helpers ----------
export function smooth(pts, closed = false) {
  // Catmull-Rom -> cubic Bezier
  if (pts.length < 2) return '';
  const p = closed ? [pts[pts.length - 1], ...pts, pts[0], pts[1]] : [pts[0], ...pts, pts[pts.length - 1]];
  let d = `M${p[1][0].toFixed(1)},${p[1][1].toFixed(1)}`;
  for (let i = 1; i < p.length - 2; i++) {
    const [x0, y0] = p[i - 1], [x1, y1] = p[i], [x2, y2] = p[i + 1], [x3, y3] = p[i + 2];
    d += `C${(x1 + (x2 - x0) / 6).toFixed(1)},${(y1 + (y2 - y0) / 6).toFixed(1)} ${(x2 - (x3 - x1) / 6).toFixed(1)},${(y2 - (y3 - y1) / 6).toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`;
  }
  return closed ? d + 'Z' : d;
}

const pen = (d, color, w) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>` +
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${(w * 0.45).toFixed(1)}" stroke-linecap="round" opacity=".55" transform="translate(1.2 -0.8)"/>`;

// Hand-drawn loop around a box: overshoots past its own start like a real pen circle.
export function penLoop(r, seed, { color = C.pen, w = 4.5, pad = 20, turns = 1.16, tilt = -4 } = {}) {
  const R = mulberry32(seed);
  const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
  const rx = r.w / 2 + pad, ry = r.h / 2 + pad * 0.85;
  const start = -Math.PI * 0.62 + R() * 0.5, ph = R() * 6.28;
  const pts = [];
  const N = 64;
  for (let i = 0; i <= N; i++) {
    const t = i / N, th = start + t * turns * Math.PI * 2;
    const k = 1 + 0.035 * Math.sin(th * 2 + ph) + (t - 0.5) * 0.09 + (R() - 0.5) * 0.012;
    pts.push([Math.cos(th) * rx * k, Math.sin(th) * ry * k]);
  }
  const a = (tilt * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a);
  const tp = pts.map(([x, y]) => [cx + x * ca - y * sa, cy + x * sa + y * ca]);
  return pen(smooth(tp), color, w);
}

export function penArrow(x1, y1, x2, y2, seed, { color = C.pen, w = 4, bend = 0.25, head = 24 } = {}) {
  const R = mulberry32(seed);
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1;
  const cx = mx - dy * bend, cy = my + dx * bend;
  const pts = [];
  for (let i = 0; i <= 18; i++) {
    const t = i / 18, u = 1 - t;
    const j = i > 0 && i < 18 ? (R() - 0.5) * 2.2 : 0;
    pts.push([u * u * x1 + 2 * u * t * cx + t * t * x2 + j, u * u * y1 + 2 * u * t * cy + t * t * y2 + j]);
  }
  const [ax, ay] = pts[pts.length - 3];
  const ang = Math.atan2(y2 - ay, x2 - ax);
  const h1 = [x2 - Math.cos(ang - 0.5) * head, y2 - Math.sin(ang - 0.5) * head];
  const h2 = [x2 - Math.cos(ang + 0.42) * head * 0.9, y2 - Math.sin(ang + 0.42) * head * 0.9];
  return pen(smooth(pts), color, w) + pen(`M${h1[0]},${h1[1]} L${x2},${y2} L${h2[0]},${h2[1]}`, color, w);
}

export function penUnder(x1, x2, y, seed, { color = C.pen, w = 4.5, double = false } = {}) {
  const R = mulberry32(seed);
  const line = (yy, lift) => {
    const pts = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      pts.push([x1 + (x2 - x1) * t + (R() - 0.5) * 3, yy + Math.sin(t * 3.1 + R()) * 3 - t * lift]);
    }
    return pen(smooth(pts), color, w);
  };
  return line(y, 6) + (double ? line(y + 14, -4) : '');
}

export function zigzag(x, y, wdt, hgt, n, seed, { color = C.off, w = 5 } = {}) {
  const R = mulberry32(seed);
  const pts = [];
  for (let i = 0; i <= n; i++) pts.push([x + (wdt * i) / n + (R() - 0.5) * 6, y + (i % 2 ? hgt : 0) + (R() - 0.5) * 6]);
  return `<polyline points="${pts.map((p) => p.join(',')).join(' ')}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
}

// Tapered brush stroke along a smooth path (ink-brush S-strokes).
export function brush(pts, wMax, seed, { color = C.ink, opacity = 1 } = {}) {
  const R = mulberry32(seed);
  // densify via Catmull-Rom sampling
  const dense = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let s = 0; s < 12; s++) {
      const t = s / 12, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      dense.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  dense.push(pts[pts.length - 1]);
  const L = [], Rr = [];
  dense.forEach((p, i) => {
    const q = dense[Math.min(dense.length - 1, i + 1)], o = dense[Math.max(0, i - 1)];
    const dx = q[0] - o[0], dy = q[1] - o[1], len = Math.hypot(dx, dy) || 1;
    const t = i / (dense.length - 1);
    const wv = wMax * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.15)), 0.6) * (0.85 + R() * 0.3);
    const nx = -dy / len, ny = dx / len;
    L.push([p[0] + nx * wv / 2, p[1] + ny * wv / 2]);
    Rr.push([p[0] - nx * wv / 2, p[1] - ny * wv / 2]);
  });
  const poly = [...L, ...Rr.reverse()];
  return `<path d="${smooth(poly, true)}" fill="${color}" opacity="${opacity}"/>`;
}

export function inkBlob(cx, cy, r, seed, { color = C.ink, splats = 5 } = {}) {
  const R = mulberry32(seed);
  const pts = [], n = 14, ph = R() * 6;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = 1 + 0.16 * Math.sin(a * 3 + ph) + (R() - 0.5) * 0.22;
    pts.push([cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k * 0.92]);
  }
  let s = `<path d="${smooth(pts, true)}" fill="${color}"/>`;
  for (let i = 0; i < splats; i++) {
    const a = R() * 6.28, d = r * (1.35 + R() * 0.9), rr = r * (0.05 + R() * 0.12);
    s += `<circle cx="${(cx + Math.cos(a) * d).toFixed(1)}" cy="${(cy + Math.sin(a) * d).toFixed(1)}" r="${rr.toFixed(1)}" fill="${color}"/>`;
  }
  return s;
}

export function sparkle(cx, cy, s, fill, { k = 0.11, rot = 0 } = {}) {
  const a = s * k;
  return `<path transform="translate(${cx} ${cy}) rotate(${rot})" d="M0,${-s} C${a},${-a} ${a},${-a} ${s},0 C${a},${a} ${a},${a} 0,${s} C${-a},${a} ${-a},${a} ${-s},0 C${-a},${-a} ${-a},${-a} 0,${-s}Z" fill="${fill}"/>`;
}

export function selBox(r, { color = C.ink, handle = '#F4F3F1', dash = '9 7', pad = 10, w = 2 } = {}) {
  const x = r.x - pad, y = r.y - pad, W = r.w + pad * 2, H = r.h + pad * 2, hs = 13;
  let s = `<rect x="${x}" y="${y}" width="${W}" height="${H}" fill="none" stroke="${color}" stroke-width="${w}" stroke-dasharray="${dash}"/>`;
  for (const [hx, hy] of [[x, y], [x + W, y], [x, y + H], [x + W, y + H], [x + W / 2, y], [x + W / 2, y + H], [x, y + H / 2], [x + W, y + H / 2]])
    s += `<rect x="${hx - hs / 2}" y="${hy - hs / 2}" width="${hs}" height="${hs}" fill="${handle}" stroke="${color}" stroke-width="2"/>`;
  return s;
}

export function slashes(x, y, n, len, ang, gap, seed, { color = C.off, w = 4 } = {}) {
  const R = mulberry32(seed);
  const a = (ang * Math.PI) / 180, px = -Math.sin(a), py = Math.cos(a);
  let s = '';
  for (let i = 0; i < n; i++) {
    const L = len * (0.5 + R() * 0.7), sh = (R() - 0.5) * len * 0.6;
    const ox = x + i * gap * px + Math.cos(a) * sh, oy = y + i * gap * py + Math.sin(a) * sh;
    s += `<line x1="${ox.toFixed(1)}" y1="${oy.toFixed(1)}" x2="${(ox + Math.cos(a) * L).toFixed(1)}" y2="${(oy + Math.sin(a) * L).toFixed(1)}" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>`;
  }
  return s;
}

export function dots(x, y, w, h, n, seed, { color = C.ink, rmin = 2, rmax = 6 } = {}) {
  const R = mulberry32(seed);
  let s = '';
  for (let i = 0; i < n; i++) s += `<circle cx="${(x + R() * w).toFixed(1)}" cy="${(y + R() * h).toFixed(1)}" r="${(rmin + R() * (rmax - rmin)).toFixed(1)}" fill="${color}"/>`;
  return s;
}

// ---------- thermal portrait ----------
const PROFILE =
  'M262,34 C192,26 138,58 124,112 C117,138 113,157 109,176 C107,187 113,193 115,199 C110,216 97,233 81,252 C76,258 82,265 93,267 C99,268 101,271 100,277 C98,283 92,288 94,293 C97,297 103,299 103,303 C101,307 95,311 97,317 C99,323 107,327 107,333 C105,345 99,357 105,371 C113,387 141,393 176,391 C196,390 206,396 209,411 L213,470 C201,520 141,545 81,570 C41,588 11,620 1,700 L479,700 C469,620 441,560 391,530 C351,505 336,470 339,430 C343,395 353,365 361,330 C373,280 376,230 366,170 C351,90 321,42 262,34 Z';

export function thermal(id, { bg = C.ink, bokeh = true, seed = 3, vb = '0 0 480 700' } = {}) {
  const R = mulberry32(seed);
  const tbl = {
    r: '0.10 0.42 0.80 0.87 0.86 0.88 1',
    g: '0.03 0.05 0.12 0.27 0.51 0.65 0.97',
    b: '0.12 0.16 0.10 0.08 0.07 0.20 0.86',
  };
  let bok = '';
  if (bokeh) for (let i = 0; i < 9; i++) {
    const x = R() * 480, y = R() * 700, r = 14 + R() * 40;
    bok += `<circle cx="${x}" cy="${y}" r="${r}" fill="#DC8212" opacity="${(0.08 + R() * 0.22).toFixed(2)}"/>`;
  }
  return `<svg viewBox="${vb}" preserveAspectRatio="xMidYMid slice" width="100%" height="100%">
  <defs>
    <clipPath id="cp${id}"><path d="${PROFILE}"/></clipPath>
    <filter id="th${id}" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">
      <feGaussianBlur stdDeviation="16"/>
      <feColorMatrix type="matrix" values=".33 .33 .33 0 0  .33 .33 .33 0 0  .33 .33 .33 0 0  0 0 0 1 0"/>
      <feComponentTransfer>
        <feFuncR type="table" tableValues="${tbl.r}"/><feFuncG type="table" tableValues="${tbl.g}"/><feFuncB type="table" tableValues="${tbl.b}"/>
      </feComponentTransfer>
    </filter>
    <filter id="bk${id}"><feGaussianBlur stdDeviation="9"/></filter>
  </defs>
  <rect x="-600" y="-600" width="1700" height="1900" fill="${bg}"/>
  <g filter="url(#bk${id})">${bok}</g>
  <g clip-path="url(#cp${id})"><g filter="url(#th${id})">
    <rect x="-40" y="-40" width="560" height="780" fill="#5A5A5A"/>
    <ellipse cx="240" cy="180" rx="130" ry="150" fill="#6E6E6E"/>
    <ellipse cx="330" cy="180" rx="60" ry="120" fill="#3E3E3E"/>
    <ellipse cx="170" cy="250" rx="70" ry="80" fill="#B4B4B4"/>
    <ellipse cx="210" cy="330" rx="60" ry="50" fill="#9A9A9A"/>
    <ellipse cx="270" cy="440" rx="62" ry="70" fill="#E6E6E6"/>
    <ellipse cx="240" cy="640" rx="170" ry="90" fill="#FFFFFF"/>
    <ellipse cx="105" cy="250" rx="22" ry="16" fill="#777"/>
    <path d="${PROFILE}" fill="none" stroke="#262626" stroke-width="44"/>
  </g></g>
</svg>`;
}
