// Symbol generators. Every mark is drawn in a 1000×1000 box centred on (0,0) and
// returns SVG inner markup; `c` carries the palette so one mark serves dark and light grounds.
export const DARK = { bg: '#141413', ink: '#F0EEE6', ac: '#D97757' };
export const LIGHT = { bg: '#F0EEE6', ink: '#141413', ac: '#D97757' };

const f = (n) => +n.toFixed(2);
const rot = (deg, s) => `<g transform="rotate(${f(deg)})">${s}</g>`;

// almond petal lying on +x, from r0 to r1, half-width w
export function petal(r0, r1, w) {
  const L = r1 - r0;
  return `M${r0},0 C${f(r0 + L * 0.22)},${-w} ${f(r0 + L * 0.72)},${f(-w * 0.92)} ${r1},0 C${f(r0 + L * 0.72)},${f(w * 0.92)} ${f(r0 + L * 0.22)},${w} ${r0},0 Z`;
}

// ---------- direction 1: a flower that is one petal over time ----------

// 1a: 8 frames of one turning petal, older frames fade (onion skin), the current frame is orange
export function trail(c, { n = 8, r0 = 60, r1 = 470, w = 112, floor = 0.16, dot = 0 } = {}) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const lead = i === n - 1, k = i / (n - 1);
    const op = lead ? 1 : floor + (1 - floor) * k ** 1.35;
    s += rot(-90 + i * (360 / n), `<path d="${petal(r0, r1, w)}" fill="${lead ? c.ac : c.ink}" opacity="${f(op)}"/>`);
  }
  if (dot) s += `<circle r="${dot}" fill="${c.bg}"/>`;
  return s;
}

// 1b: overlapping outline petals, the current frame filled
export function outline(c, { n = 8, r0 = 40, r1 = 470, w = 150, sw = 22 } = {}) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const lead = i === n - 1;
    s += rot(-90 + i * (360 / n), lead
      ? `<path d="${petal(r0, r1, w)}" fill="${c.ac}"/>`
      : `<path d="${petal(r0, r1, w)}" fill="none" stroke="${c.ink}" stroke-width="${sw}"/>`);
  }
  return s;
}

// 1c: the spacing between frames follows an ease-in-out curve — the motion designer's signature
export function eased(c, { n = 10, sweep = 315, r0 = 60, r1 = 470, w = 100 } = {}) {
  const e = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
  let s = '';
  for (let i = 0; i < n; i++) {
    const lead = i === n - 1;
    s += rot(-90 - sweep / 2 + 22 + sweep * e(i / (n - 1)), `<path d="${petal(r0, r1, w)}" fill="${lead ? c.ac : c.ink}" opacity="${lead ? 1 : 0.9}"/>`);
  }
  return s;
}

// ---------- direction 3: a flower made of code ----------

// "<>" petal on +x: inner "<" and outer ">" chevrons with a gap, so the brackets stay legible
function tagPetal(r0, r1, w, gap) {
  const m = (r0 + r1) / 2;
  return `M${f(m - gap)},${-w} L${r0},0 L${f(m - gap)},${w} M${f(m + gap)},${-w} L${r1},0 L${f(m + gap)},${w}`;
}

// 3a: six "<>" petals around an orange core
export function tags(c, { n = 6, r0 = 120, r1 = 470, w = 118, gap = 26, sw = 44, dot = 78 } = {}) {
  let s = '';
  for (let i = 0; i < n; i++) s += rot(-90 + i * (360 / n), `<path d="${tagPetal(r0, r1, w, gap)}" fill="none" stroke="${c.ink}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`);
  return s + `<circle r="${dot}" fill="${c.ac}"/>`;
}

// "}" lying tangent at radius R, nub pointing outward (+x), half-height a, depth d
function brace(R, a, d) {
  const x0 = R - d / 2, xm = x0 + d * 0.5, xn = x0 + d;
  return `M${f(x0)},${-a} Q${f(xm)},${-a} ${f(xm)},${f(-a * 0.62)} L${f(xm)},${f(-a * 0.3)} Q${f(xm)},0 ${f(xn)},0 Q${f(xm)},0 ${f(xm)},${f(a * 0.3)} L${f(xm)},${f(a * 0.62)} Q${f(xm)},${a} ${f(x0)},${a}`;
}

// 3b: a ring of braces = a scalloped bloom
export function braces(c, { n = 8, R = 300, a = 104, d = 120, sw = 40, dot = 120 } = {}) {
  let s = '';
  for (let i = 0; i < n; i++) s += rot(i * (360 / n), `<path d="${brace(R, a, d)}" fill="none" stroke="${c.ink}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`);
  return s + `<circle r="${dot}" fill="${c.ac}"/>`;
}

// 3c: "</>" — the slash is the stem and blooms at the top
export function stem(c, { sw = 44, petals = 5 } = {}) {
  const stroke = `fill="none" stroke="${c.ink}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"`;
  const k = (sw / 44) ** 0.7; // heavier strokes get fuller petals so the bloom keeps up with the brackets
  const head = Array.from({ length: petals }, (_, i) => rot(-90 + i * (360 / petals), `<path d="${petal(30, 210 + 20 * (k - 1), 62 * k)}" fill="${i === 0 ? c.ac : c.ink}"/>`)).join('');
  return `<path d="M-250,-100 L-450,95 L-250,290" ${stroke}/>
    <path d="M250,-100 L450,95 L250,290" ${stroke}/>
    <path d="M-95,410 Q-20,160 58,-70" ${stroke}/>
    <path d="M-48,250 Q-150,190 -170,95 Q-70,110 -48,250 Z" fill="${c.ink}"/>
    <g transform="translate(66 -235)">${head}<circle r="34" fill="${c.bg}"/></g>`;
}

export const MARKS = {
  '1b': (c) => outline(c),
  '1b·aberto': (c) => outline(c, { r0: 80, w: 140, sw: 26 }),
  '1b·6': (c) => outline(c, { n: 6, r0: 70, w: 175, sw: 28 }),
  '3a·5': (c) => tags(c, { n: 5, r0: 110, r1: 470, w: 112, gap: 24, sw: 44, dot: 74 }),
  '3a·5 longo': (c) => tags(c, { n: 5, r0: 100, r1: 480, w: 92, gap: 30, sw: 42, dot: 70 }),
  '3c': (c) => stem(c),
};

export const svg = (inner, c, size = 1000, bg = true) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="-500 -500 1000 1000">${bg ? `<rect x="-500" y="-500" width="1000" height="1000" fill="${c.bg}"/>` : ''}${inner}</svg>`;
