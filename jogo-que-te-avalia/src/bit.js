// bit.js: BIT, the narrator. An original character painted with the claude_animation_base tools (p5.brush paint/inkLine,
// boil seeds, beat-locked acting): one glowing block that escaped a puzzle board. Bevelled square body (8u), round eyes
// with pupils and brows, a small mouth, noodle arms with round hands, two thin legs with round feet.
// (x, y) = the ground point between the feet; the body spans x -4u..4u, y -10.4u..-2.4u.
const BIT_COL = { col: '#F2B33D', dk: '#B8721C', lt: '#FFE39A', face: '#F7C350' };
const BIT_TINT = { pale: '#F4E7C8', flush: '#E8653A', red: '#D9452F' };

function bitCols(o) {
  const tc = o.tint && (BIT_TINT[o.tint] || o.tint), k = clamp(o.tintK ?? 1);
  if (!tc || k <= 0) return BIT_COL;
  const m = (c, w) => mixCol(c, tc, w * k);
  return { col: m(BIT_COL.col, .5), dk: m(BIT_COL.dk, .4), lt: m(BIT_COL.lt, .3), face: m(BIT_COL.face, .5) };
}

// options: dx, dy (u), sq, rot, flip, aL, aR (0 = out, + up), walk, view ('front' | 'q'), eyes, mouth, brow (-1 sad .. 0 .. 1 angry),
// lookX, lookY, squint, blush, tint/tintK, emote/emoteK/emoteAge, armL(u, sw) / armR(u, sw) hooks at the hand, boilKey
let BIT_N = 0;
function bit(x, y, u, o = {}) {
  const id = o.boilKey ?? ++BIT_N, rs = part => boilSeed(`bit ${id} ${part}`);
  x += (o.dx || 0) * u;
  const dy = (o.dy || 0) * u, sq = o.sq || 0, sw = clamp(u / 15, .5, 2.6), J = u * .06;
  const C = bitCols(o), q = o.view === 'q' ? 1 : 0;
  rs('shadow');
  const f = 1 - Math.min(.5, Math.abs(o.dy || 0) * .06);
  paint(ellPts(x, y + u * .2, u * 4.6 * f, u * .8 * f, 20), { wash: '#0C0A12', washOp: 150, ink: null });

  push(); translate(x, y + dy); if (o.rot) rotate(o.rot);
  scale((o.flip ? -1 : 1) * (1 + sq * .6), 1 - sq);

  // legs: two thin ink legs and round feet; walk lifts them in turn
  [-1, 1].forEach((s, i) => {
    rs('leg' + i);
    const ph = o.walk != null ? Math.sin((o.walk + (i ? .5 : 0)) * TAU) : -1, lift = Math.max(0, ph) * .9 * u, sx = o.walk != null ? Math.cos((o.walk + (i ? .5 : 0)) * TAU) * .5 * u : 0;
    const fx = s * 1.9 * u + sx, fy = -lift;
    inkLine([[s * 1.8 * u, -2.6 * u], [s * 1.85 * u + sx * .5, -1.3 * u - lift * .5], [fx, fy - .45 * u]], sw * 1.6, '#2B2233', 'ink', .4);
    paint(ellPts(fx + s * .25 * u, fy - .35 * u, .9 * u, .5 * u, 14), { wash: C.dk, ink: '#2B2233', sw: sw * .8 });
  });

  const arm = (which, s) => {
    rs('arm' + which);
    const a = which === 'L' ? (o.aL ?? -.4) : (o.aR ?? -.4), hook = which === 'L' ? o.armL : o.armR;
    const px = s * 3.9 * u, py = -5.6 * u, len = 3.4 * u;
    const ex = px + s * Math.cos(a) * len, ey = py - Math.sin(a) * len;
    const mx = px + s * Math.cos(a * .6) * len * .55, my = py - Math.sin(a * .6) * len * .5 + .35 * u;
    paint(ribbon([[px, py], [mx, my], [ex, ey]], .85 * u, .6 * u), { wash: C.dk, ink: '#2B2233', sw: sw * .7 });
    paint(ellPts(ex, ey, .75 * u, .75 * u, 14), { wash: C.col, ink: '#2B2233', sw: sw * .7 });
    if (hook) { push(); translate(ex, ey); if (s < 0) scale(-1, 1); rotate(-a); hook(u, sw); pop(); }
  };
  if (q) arm('R', 1);   // 3/4: the far arm goes behind

  // body: the bevelled block
  rs('body');
  const L = -4 * u, T0 = -10.4 * u, S = 8 * u, b = 1.05 * u;
  const body = rrPts(L, T0, S, S, .7 * u, J);
  paint(body, { wash: C.col, ink: null });
  paint([[L + .2 * u, T0 + .2 * u], [L + S - .2 * u, T0 + .2 * u], [L + S - b, T0 + b], [L + b, T0 + b], [L + b, T0 + S - b], [L + .2 * u, T0 + S - .2 * u]], { wash: C.lt, ink: null });
  paint([[L + S - .2 * u, T0 + .2 * u], [L + S - .2 * u, T0 + S - .2 * u], [L + .2 * u, T0 + S - .2 * u], [L + b, T0 + S - b], [L + S - b, T0 + S - b], [L + S - b, T0 + b]], { wash: C.dk, ink: null });
  paint(rrPts(L + b, T0 + b, S - 2 * b, S - 2 * b, .3 * u, J * .5), { wash: C.face, ink: null });
  paint(rectPts(L + b + .5 * u, T0 + b + .4 * u, 1.2 * u, .5 * u, J * .3), { wash: '#FFF3C9', washOp: 200, ink: null });  // the glint
  paint(body, { ink: '#2B2233', sw });

  // face (3/4 shifts it toward the heading)
  rs('face');
  push(); translate(q * 1.1 * u, 0); scale(q ? .85 : 1, 1);
  if (o.blush) [-1, 1].forEach(s => paint(ellPts(s * 2.6 * u, -5.4 * u, .9 * u, .45 * u, 12), { wash: '#E8653A', washOp: 90 * o.blush, ink: null }));
  bitEyes(u, o, sw);
  bitMouth(u, o.mouth, sw);
  pop();
  if (!q) arm('R', 1);
  arm('L', -1);
  pop();

  rs('emote');
  if (o.emote) emote(o.emote, x + (o.flip ? -1 : 1) * 4.6 * u, y + dy - 11.2 * u * (1 - sq), u * .85, o.emoteK ?? 1, o.emoteAge ?? T);
  rs('after');
}

function bitEyes(u, o, sw) {
  const e = o.eyes || 'normal', sq = clamp(o.squint || 0), lx = clamp(o.lookX || 0, -1, 1), ly = clamp(o.lookY || 0, -1, 1);
  const ink = '#2B2233', brow = o.brow ?? 0;
  [-1, 1].forEach(s => {
    const cx = s * 1.75 * u, cy = -7.1 * u;
    let rx = 1.05 * u, ry = 1.3 * u, pr = .55 * u;
    if (e === 'wide') { rx = 1.25 * u; ry = 1.55 * u; pr = .38 * u; }
    if (e === 'scared') { rx = 1.2 * u; ry = 1.5 * u; pr = .26 * u; }
    if (e === 'happy') { inkLine([[cx - .9 * u, cy + .2 * u], [cx, cy - .7 * u], [cx + .9 * u, cy + .2 * u]], sw * 1.3, ink, 'ink', .5); }
    else if (e === 'closed' || sq > .92) { inkLine([[cx - .9 * u, cy], [cx, cy + .25 * u], [cx + .9 * u, cy]], sw * 1.2, ink, 'ink', .5); }
    else {
      const k = 1 - sq * .85, lid = e === 'narrow' ? .5 : e === 'determined' ? .3 : 0;
      paint(ellPts(cx, cy, rx, ry * k, 18), { wash: '#FFF6E0', ink, sw: sw * .8 });
      const px = cx + lx * (rx - pr) * .8, py = cy + ly * (ry * k - pr) * .7 + (lid ? .25 * u : 0);
      paint(ellPts(px, py, pr, pr * Math.min(1, k * 1.2), 12), { wash: ink, ink: null });
      paint(ellPts(px + pr * .35, py - pr * .4, pr * .3, pr * .3, 8), { wash: '#FFF6E0', ink: null });
      if (lid > 0) {   // a heavy upper lid in body colour, tilted for 'determined'
        const tilt = e === 'determined' ? s * .35 * u : 0;
        paint([[cx - rx * 1.1, cy - ry * k * 1.1 - tilt], [cx + rx * 1.1, cy - ry * k * 1.1 + tilt], [cx + rx * 1.1, cy - ry * k + 2 * ry * k * lid + tilt], [cx - rx * 1.1, cy - ry * k + 2 * ry * k * lid - tilt]], { wash: '#F7C350', ink: null });
        inkLine([[cx - rx * 1.05, cy - ry * k + 2 * ry * k * lid - tilt], [cx + rx * 1.05, cy - ry * k + 2 * ry * k * lid + tilt]], sw, ink, 'ink', 0);
      }
    }
    // brows carry the acting: + brow = angry/determined (inner end down), - brow = worried (inner end up)
    const by = cy - 1.95 * u - (e === 'wide' || e === 'scared' ? .35 * u : 0), inner = s * -.2 * u, outer = s * 1.1 * u;
    inkLine([[cx + inner, by + brow * .45 * u], [cx + outer, by - brow * .3 * u]], sw * 1.5, ink, 'ink', 0);
  });
}

function bitMouth(u, m, sw) {
  const ink = '#2B2233', y = -4.5 * u;
  if (!m) return;
  if (m === 'flat') inkLine([[-.8 * u, y], [.8 * u, y]], sw * 1.2, ink, 'ink', 0);
  else if (m === 'smile') inkLine([[-1.1 * u, y - .2 * u], [0, y + .45 * u], [1.1 * u, y - .2 * u]], sw * 1.2, ink, 'ink', .6);
  else if (m === 'frown') inkLine([[-.9 * u, y + .3 * u], [0, y - .25 * u], [.9 * u, y + .3 * u]], sw * 1.2, ink, 'ink', .6);
  else if (m === 'wobble') inkLine([[-1 * u, y], [-.5 * u, y - .2 * u], [0, y + .1 * u], [.5 * u, y - .2 * u], [1 * u, y]], sw * 1.1, ink, 'ink', .5);
  else if (m === 'smirk') inkLine([[-.8 * u, y + .1 * u], [.3 * u, y + .05 * u], [1 * u, y - .35 * u]], sw * 1.2, ink, 'ink', .5);
  else if (m === 'o') paint(ellPts(0, y, .4 * u, .45 * u, 12), { wash: '#4A1F2A', ink, sw: sw * .8 });
  else if (m === 'O') paint(ellPts(0, y + .1 * u, .7 * u, .9 * u, 14), { wash: '#4A1F2A', ink, sw: sw * .8 });
  else if (m === 'grin') { paint([[-1.2 * u, y - .2 * u], [1.2 * u, y - .2 * u], [.6 * u, y + .7 * u], [-.6 * u, y + .7 * u]], { wash: '#4A1F2A', ink, sw: sw * .8, curv: .4 }); paint(rectPts(-.9 * u, y - .18 * u, 1.8 * u, .3 * u), { wash: '#FFF6E0', ink: null }); }
  else if (m === 'talk') paint(ellPts(0, y + .1 * u, .65 * u, .55 * u, 12), { wash: '#4A1F2A', ink, sw: sw * .8 });
}

// ---------- acting: emotions as face + beat-locked motion (the kit's emotions() pattern, with Bit's own set) ----------
const _bb = t => { const bp = bpOf(t), s1 = Math.sin(bp * Math.PI); return { bp, s1, ab: Math.abs(s1), hit: pulse(t), s2: Math.sin(bp * TAU), f: frac(bp) }; };
const BIT_EMO = {
  neutral:    { eyes: 'normal', brow: 0, take: .3, body: t => { const b = _bb(t); return { dy: -.2 * b.ab, sq: .03 * b.hit, aL: -.5 + .06 * b.s1, aR: -.5 - .06 * b.s1 }; } },
  curious:    { eyes: 'normal', mouth: 'o', brow: -.3, take: .5, body: t => { const b = _bb(t); return { rot: .06, lookX: -.6, lookY: -.2, dy: -.25 * b.ab, aL: -.3, aR: .2 + .1 * b.s1 }; } },
  happy:      { eyes: 'happy', mouth: 'smile', blush: .5, brow: -.2, take: .6, body: t => { const b = _bb(t); return { dy: -1 * b.ab, sq: .1 * b.hit, aL: .2 + .4 * b.s1, aR: .2 - .4 * b.s1 }; } },
  presenting: { eyes: 'normal', mouth: 'smile', brow: -.1, take: .5, body: t => { const b = _bb(t); return { dy: -.35 * b.ab, sq: .05 * b.hit, aL: -.5, aR: .5 + .08 * b.s2, lookX: .2 }; } },
  thinking:   { eyes: 'normal', mouth: 'flat', brow: .2, emote: 'dots', take: .4, body: t => { const b = _bb(t); return { lookX: -.5, lookY: -.8, rot: -.04, aR: .9, aL: -.6, dy: -.1 * b.ab }; } },
  suspicious: { eyes: 'narrow', mouth: 'flat', brow: .55, take: .4, body: t => { const s = Math.sin(t * TAU * .3); return { lookX: -.6 + .3 * s, rot: .05 * s, dx: .2 * s, sq: .05, aL: -.7, aR: -.7 }; } },
  surprised:  { eyes: 'wide', mouth: 'O', brow: -.6, emote: '!', fade: true, take: 1.2, body: t => { const b = _bb(t); return { sq: -.1, dy: -.3 - .1 * b.ab, aL: 1, aR: 1 }; } },
  shocked:    { eyes: 'scared', mouth: 'O', brow: -.9, tint: 'pale', tintK: .7, emote: '!!', take: 1.4, body: t => ({ dx: .08 * Math.sin(t * TAU * 22), sq: -.12, aL: 1.3, aR: 1.25 }) },
  worried:    { eyes: 'normal', mouth: 'wobble', brow: -.8, emote: 'sweat', take: .5, body: t => { const b = _bb(t); return { lookY: .4, sq: .06, dx: .1 * b.s1, aL: -1, aR: -.95 }; } },
  determined: { eyes: 'determined', mouth: 'flat', brow: .8, take: .7, body: t => { const b = _bb(t); return { rot: -.04, sq: -.04 + .05 * b.hit, dy: -.25 * b.ab, aL: -.2, aR: -.2 }; } },
  smug:       { eyes: 'narrow', mouth: 'smirk', brow: .2, take: .4, body: t => { const b = _bb(t); return { lookX: .5, rot: -.05, dy: -.2 * b.ab, aL: -.6, aR: .3 + .08 * b.s1 }; } },
};
function bitFeel(name, t, over = {}) {
  const E = BIT_EMO[name] || BIT_EMO.neutral;
  return { eyes: E.eyes, mouth: E.mouth, brow: E.brow ?? 0, tint: E.tint, tintK: E.tintK ?? 1, blush: E.blush || 0, emote: E.emote, ...(E.body ? E.body(t) : {}), ...over };
}
// acted emotion changes: anticipation squint + squash, swap under the squint, a take sized to the new emotion, overshoot settle
function bitEmotions(t, keys, o = {}) {
  let i = 0; while (i + 1 < keys.length && t >= keys[i + 1][0]) i++;
  const [tc, name, over] = keys[i], age = t - tc, cur = bitFeel(name, t, over);
  const tn = i + 1 < keys.length ? keys[i + 1][0] : Infinity, E = BIT_EMO[name] || BIT_EMO.neutral;
  let squint = 0;
  if (tn - t < .1) squint = Math.max(squint, 1 - (tn - t) / .1);
  if (i > 0 && age < .14) squint = Math.max(squint, 1 - age / .14);
  const prev = i > 0 ? bitFeel(keys[i - 1][1], t, keys[i - 1][2]) : null;
  if (prev && age < .5) {
    const base = { dy: 0, sq: 0, aL: -.4, aR: -.4, rot: 0, dx: 0, lookX: 0, lookY: 0, brow: 0, blush: 0, tintK: 0 };
    const k = backOut(seg(age, 0, .4));
    for (const f in base) cur[f] = lerp(prev[f] ?? base[f], cur[f] ?? base[f], k);
    if (!cur.tint && prev.tint) { cur.tint = prev.tint; cur.tintK = (prev.tintK ?? 1) * (1 - ease(seg(age, 0, .35))); }
  }
  const t1 = prev ? take(t, tc, (E.take ?? .6) * (o.take ?? 1)) : { sq: 0, dy: 0 };
  const En = i + 1 < keys.length ? BIT_EMO[keys[i + 1][1]] || BIT_EMO.neutral : null, t2 = En ? take(t, tn, (En.take ?? .6) * (o.take ?? 1)) : { sq: 0, dy: 0 };
  cur.sq = (cur.sq || 0) + t1.sq + t2.sq; cur.dy = (cur.dy || 0) + t1.dy + t2.dy;
  cur.squint = Math.max(squint, blinkAt(t, o.seed || 0));
  const same = prev && prev.emote === cur.emote;
  cur.emoteK = same ? 1 : seg(age, .06, .32) * (E.fade ? 1 - seg(age, 1.4, 1.8) : 1);
  cur.emoteAge = age;
  return cur;
}
// a blink every 2.5–4.5 s (deterministic), 0.12 s long
function blinkAt(t, seed) { let s = .7 + hash(seed) * 1.5; while (s < t) { if (t - s < .12) return Math.sin((t - s) / .12 * Math.PI); s += 2.5 + 2 * hash(seed + s); } return 0; }
// talking: the mouth flaps on the syllables of the current line (from timing.json words), else the emotion's mouth
function talkMouth(t, base) {
  const v = (window.VO_NOW || (() => null))(t);
  if (!v) return base;
  const r = (t - v.t);
  for (const [, a, b] of v.words) if (r >= a && r < b) { const k = (r - a) / (b - a); return Math.sin(k * Math.PI * Math.max(1, Math.round((b - a) / .14))) > .15 ? 'talk' : (base === 'smile' ? 'smile' : 'flat'); }
  return base;
}
