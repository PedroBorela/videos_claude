// Generic, anonymous figure drawn from a skeleton (no photos, no real person). Every pose is a pure function of
// time. Hands that touch something (keyboard, chin, head, hip, crossed arms, the orb) are placed with two-bone IK,
// so contacts are exact; free limbs use joint angles. Drawn at 2× the internal render size with clothing tones,
// key light and rim light, so every subject treatment (posterize, dither, halftone, duotone…) has detail to use.
import { BEAT } from './plan.js';

const S = 2;                       // canvas scale over the 360×640 internal frame
const U = 47;                      // one "head unit" in internal px; the figure is ≈ 8 U tall
const GROUND = 616;
const D2R = Math.PI / 180;
const dir = (a) => [Math.sin(a * D2R), Math.cos(a * D2R)];          // 0° = down, +° turns toward screen right
const up = (a) => [Math.sin(a * D2R), -Math.cos(a * D2R)];
const add = (p, v, k = 1) => [p[0] + v[0] * k, p[1] + v[1] * k];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const len = (v) => Math.hypot(v[0], v[1]);
const norm = (v) => { const l = len(v) || 1; return [v[0] / l, v[1] / l]; };
const lerp = (a, b, u) => a + (b - a) * u;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const outBack = (u) => 1 + 2.4 * Math.pow(u - 1, 3) + 1.4 * Math.pow(u - 1, 2);
const outCubic = (u) => 1 - Math.pow(1 - u, 3);
const h1 = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const angOf = (v) => Math.atan2(v[0], v[1]) / D2R;                   // inverse of dir()

const L_UP = 1.4 * U, L_FORE = 1.25 * U, L_THIGH = 1.85 * U, L_SHIN = 1.8 * U;
const COL = {
  hood: '#2e2e38', hoodDark: '#1b1b22', hoodLight: '#46465a', pocket: '#3a3a48', string: '#dcdce2', pants: '#29334f', pantsLight: '#3a4669',
  shoe: '#f0f0f2', sole: '#5c5c66', lace: '#9a9aa6', skin: '#c99a7c', skinDark: '#a9785e', hair: '#16141a',
  laptop: '#b8bcc6', laptopDark: '#7c8090', screen: '#e8f5ff', stool: '#3b3b44', stoolTop: '#55555f',
};
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.min(255, Math.round(v * k))); return `rgb(${c.join(',')})`; };

// two-bone IK: shoulder s → wrist at target t; bend = +1 / −1 picks the elbow side
function ik(s, t, bend, l1 = L_UP, l2 = L_FORE) {
  const v = sub(t, s); let d = clamp(len(v), Math.abs(l1 - l2) + 0.5, l1 + l2 - 0.5);
  const base = Math.atan2(v[1], v[0]), a = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  const e = [s[0] + Math.cos(base + bend * a) * l1, s[1] + Math.sin(base + bend * a) * l1];
  const w = add(e, norm(sub(t, e)), l2);
  return { s, e, w };
}
const fk = (s, a1, a2) => { const e = add(s, dir(a1), L_UP); return { s, e, w: add(e, dir(a2), L_FORE) }; };

// =====================================================================================
// poses: (t, tb = seconds since the phrase started) → parameters; arms may be functions of the skeleton (IK)
const POSES = {
  // hand on the chin, other arm propping the elbow
  think: (t) => ({ facing: 'front', lean: 1.2 * Math.sin(t * 1.4), tilt: -8 + 2 * Math.sin(t * 2.1),
    legs: { a: [-4, -1], b: [5, 2] },
    arms: (J) => { const chin = add(J.head, dir(J.L + J.tilt), 0.55 * U); const a = ik(J.sh.a, add(chin, [0, 2 * Math.sin(t * 6)]), 1);
      const b = ik(J.sh.b, add(a.e, [0.15 * U, 0.12 * U]), -1); return { order: ['b', 'a'], a: { ...a, hand: 'fist' }, b: { ...b, hand: 'fist' } }; } }),
  // sitting on a stool, laptop on the lap, typing key by key
  laptop: (t) => {
    const pause = (t % 2.6) > 2.15;                                        // now and then: lean back and read
    return { facing: 'right', seat: true, lean: pause ? 6 : 15, tilt: pause ? 4 : 13, legs: { a: [80, 6], b: [84, -2] }, laptop: true,
      arms: (J) => {
        const kb = J.keyboard, key = (hand) => {
          const slot = Math.floor(t / 0.085 + hand * 0.5), ph = (t / 0.085 + hand * 0.5) - slot;
          const x = lerp(0.18, 0.62, h1(slot, hand + 1)), press = !pause && ph < 0.4 ? 1.6 : 0;
          return add(add(kb.p0, kb.d, x * kb.len), [0, -2.2 - (pause ? 5 : 0) + press]);
        };
        return { order: ['a', 'b'], a: { ...ik(J.sh.a, add(key(0), [-0.12 * U, -1]), 1), hand: 'type' }, b: { ...ik(J.sh.b, key(1), 1), hand: 'type' } };
      } };
  },
  // hands on the head, shaking it on the beat
  facepalm: (t, tb) => {
    const kick = Math.exp(-((tb % (2 * BEAT)) * 7));
    return { facing: 'front', lean: 0, tilt: 12 + 7 * Math.sin(t * 22) * kick, dx: 3 * Math.sin(t * 30) * kick, breath: 2,
      legs: { a: [-5, -1], b: [6, 2] },
      arms: (J) => { const perp = J.perp;
        return { order: ['a', 'b'], a: { ...ik(J.sh.a, add(add(J.head, perp, -0.36 * U), up(J.L), 0.12 * U), -1), hand: 'open' }, b: { ...ik(J.sh.b, add(add(J.head, perp, 0.36 * U), up(J.L), 0.12 * U), 1), hand: 'open' } }; } };
  },
  // side-view walk cycle: one step per beat; knee flexes in swing, foot rolls off in stance
  walk: (t) => {
    const ph = (2 * Math.PI * t) / (2 * BEAT);
    const leg = (p) => { const th = 24 * Math.sin(p), swing = Math.max(0, Math.cos(p + 0.35)) ** 1.6 * 58, stance = Math.cos(p) < 0 ? 6 : 0;
      return [th, th - swing - stance, Math.cos(p) < 0 ? Math.max(0, -th - 6) * 1.3 : -6 * Math.max(0, Math.cos(p))]; };
    const arm = (p) => { const a = -18 * Math.sin(p); return [a, a + 16 + 12 * Math.max(0, -Math.sin(p))]; };
    return { facing: 'right', lean: 6, tilt: -3 + 1.5 * Math.sin(2 * ph), legs: { a: leg(ph + Math.PI), b: leg(ph) }, arms: { a: arm(ph), b: arm(ph + Math.PI) }, hands: { a: 'fist', b: 'fist' } };
  },
  // arms crossed, weight shifting
  stand: (t) => ({ facing: 'front', lean: 0.8 * Math.sin(t * 1.8), tilt: -4, breath: 1, legs: { a: [-8, -2], b: [8, 2] },
    arms: (J) => { const dn = dir(J.L);
      return { order: ['a', 'b'], a: { ...ik(J.sh.a, add(add(J.sc, J.perp, 0.62 * U), dn, 1.18 * U), 1), hand: 'fist' }, b: { ...ik(J.sh.b, add(add(J.sc, J.perp, -0.62 * U), dn, 1.05 * U), -1), hand: 'fist' } }; } }),
  // reaching for a floating orb, up on the toes
  reach: (t, tb) => {
    const r = outCubic(clamp(tb / 0.45));
    return { facing: 'front', lean: 2 + 3 * r, tilt: 10 * r, toes: 22 * r, air: 3 * r, legs: { a: [-6, -1], b: [6, 1] }, orb: true,
      arms: (J) => { J.orbAt = add(add(J.sc, [1.45 * U, -2.0 * U]), [0, -4 * Math.sin(t * 3.4)]);
        const tgt = add(J.orbAt, norm(sub(J.sh.b, J.orbAt)), lerp(2.6, 0.62, r) * U);
        return { order: ['a', 'b'], a: { ...fk(J.sh.a, -9, -4), hand: 'open' }, b: { ...ik(J.sh.b, tgt, 1), hand: 'open' } }; } };
  },
  // presenting: one hand on the hip, the other sweeps open
  present: (t, tb) => {
    const r = outBack(clamp(tb / 0.5));
    return { facing: 'front', lean: -2 + 1.2 * Math.sin(t * 2), tilt: 6, legs: { a: [-7, -1], b: [9, 3] },
      arms: (J) => ({ order: ['a', 'b'],
        a: { ...ik(J.sh.a, add(add(J.hp.a, J.perp, -0.42 * U), up(J.L), 0.4 * U), 1), hand: 'fist' },
        b: { ...fk(J.sh.b, lerp(10, 84, r) + 3 * Math.sin(t * 3), lerp(4, 90, r) + 5 * Math.sin(t * 3 + 1)), hand: 'open' } }) };
  },
  // jump per beat: crouch (anticipation) → star jump → land and absorb
  jump: (t) => {
    const u = (t / BEAT) % 1;
    let air = 0, crouch = 0, s = 0;
    if (u < 0.18) crouch = Math.sin((u / 0.18) * Math.PI * 0.5);
    else if (u < 0.82) { const v = (u - 0.18) / 0.64; air = 48 * Math.sin(Math.PI * v); s = Math.sin(Math.PI * v); crouch = Math.max(0, 1 - v * 4); }
    else crouch = Math.sin(((u - 0.82) / 0.18) * Math.PI) * 0.8;
    const armUp = clamp((u - 0.12) / 0.2) * (u < 0.86 ? 1 : 1 - (u - 0.86) / 0.14);
    return { facing: 'front', lean: 0, tilt: -6 * s, air,
      legs: { a: [-6 - 18 * s - 14 * crouch, -4 - 20 * s + 22 * crouch], b: [6 + 18 * s + 14 * crouch, 4 + 20 * s - 22 * crouch] },
      arms: { a: [lerp(-20, 200 - 18 * s, armUp), lerp(-30, 196 - 8 * s, armUp)], b: [lerp(20, 160 + 18 * s, armUp), lerp(30, 164 + 8 * s, armUp)] }, hands: { a: 'open', b: 'open' } };
  },
  // arm swings up into a point at the handle above, jabbing on each beat
  point: (t, tb) => {
    const r = outBack(clamp(tb / 0.38)), jab = 5 * Math.exp(-((t % BEAT) * 10));
    return { facing: 'front', lean: -2, tilt: -10 * r, legs: { a: [-6, -2], b: [7, 2] },
      arms: { a: [-8, -4], b: [lerp(8, 166 + jab, r), lerp(4, 174 + jab, r)] }, hands: { a: 'fist', b: 'point' } };
  },
  // waving goodbye, body swaying with it
  wave: (t, tb) => {
    const r = outBack(clamp(tb / 0.35));
    return { facing: 'front', lean: 2 * Math.sin(t * 3), tilt: -5 + 3 * Math.sin(t * 3), legs: { a: [-6, -2], b: [6, 2] },
      arms: { a: [-8, -4], b: [lerp(8, 140, r), lerp(4, 172 + 26 * Math.sin(t * 13), r)] }, hands: { a: 'fist', b: 'open' } };
  },
};

// =====================================================================================
function skeleton(p, t) {
  const front = p.facing === 'front', L = p.lean;
  const breath = 1 + 0.01 * (p.breath || 1) * Math.sin(t * 2.6);
  const hip = [(front ? 180 : 168) + (p.dx || 0), 0];
  const perp = [Math.cos(L * D2R), Math.sin(L * D2R)];
  const neck = add(hip, up(L), 2.95 * U * breath), sc = add(hip, up(L), 2.68 * U * breath);
  const shW = front ? 0.84 * U : 0.18 * U, hpW = front ? 0.5 * U : 0.1 * U;
  const J = { p, front, L, tilt: p.tilt, perp, hip, neck, sc,
    sh: { a: add(sc, perp, -shW), b: add(sc, perp, shW) }, hp: { a: add(hip, perp, -hpW), b: add(hip, perp, hpW) } };
  J.head = add(neck, up(L + p.tilt), 0.72 * U);
  const leg = (k) => { const [b1, b2, pitch = 0] = p.legs[k]; const kn = add(J.hp[k], dir(b1), L_THIGH), an = add(kn, dir(b2), L_SHIN); return { h: J.hp[k], k: kn, a: an, pitch: pitch + (p.toes || 0), b1, b2 }; };
  J.legs = { a: leg('a'), b: leg('b') };
  if (p.seat) J.legs = { a: { ...J.legs.a, k: add(J.hp.a, dir(p.legs.a[0]), L_THIGH) }, b: { ...J.legs.b, k: add(J.hp.b, dir(p.legs.b[0]), L_THIGH) } };
  if (p.seat) for (const k of ['a', 'b']) J.legs[k].a = add(J.legs[k].k, dir(p.legs[k][1]), L_SHIN);
  if (p.laptop) {                                                         // laptop sits on the thighs, keyboard toward the body
    const th = norm(sub(J.legs.b.k, J.legs.b.h));
    const p0 = add(add(J.legs.b.h, th, 0.42 * U), [th[1], -th[0]], 0.34 * U);
    J.keyboard = { p0, d: th, len: 1.3 * U };
  }
  const arms = typeof p.arms === 'function' ? p.arms(J) : { order: ['a', 'b'], a: { ...fk(J.sh.a, ...p.arms.a), hand: p.hands?.a || 'fist' }, b: { ...fk(J.sh.b, ...p.arms.b), hand: p.hands?.b || 'fist' } };
  J.arms = arms;
  return J;
}

// ---------- drawing primitives ----------
function capsule(g, p0, p1, w0, w1, col) {
  const v = sub(p1, p0), l = len(v) || 1, n = [-v[1] / l, v[0] / l];
  g.fillStyle = col; g.beginPath();
  g.moveTo(...add(p0, n, w0 / 2)); g.lineTo(...add(p1, n, w1 / 2)); g.lineTo(...add(p1, n, -w1 / 2)); g.lineTo(...add(p0, n, -w0 / 2)); g.closePath(); g.fill();
  g.beginPath(); g.arc(p0[0], p0[1], w0 / 2, 0, 7); g.arc(p1[0], p1[1], w1 / 2, 0, 7); g.fill();
}
const disc = (g, p, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(p[0], p[1], r, 0, 7); g.fill(); };
const ellipse = (g, p, rx, ry, rot, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(p[0], p[1], rx, ry, rot, 0, 7); g.fill(); };

function drawHand(g, w, d, kind, k = 1, side = 1) {
  const skin = shade(COL.skin, k), dark = shade(COL.skinDark, k), rot = Math.atan2(d[1], d[0]), n = [-d[1], d[0]];
  const palm = add(w, d, 0.2 * U);
  if (kind === 'type') {                                   // curled over the keys
    ellipse(g, add(palm, d, 0.02 * U), 0.2 * U, 0.14 * U, rot, skin);
    for (let f = 0; f < 3; f++) disc(g, add(add(palm, d, 0.16 * U), n, (f - 1) * 0.08 * U), 0.055 * U, dark);
    return;
  }
  ellipse(g, palm, 0.22 * U, 0.16 * U, rot, skin);
  if (kind === 'open') {
    for (let f = 0; f < 4; f++) { const a = (f - 1.5) * 0.22, fd = [d[0] * Math.cos(a) - d[1] * Math.sin(a), d[0] * Math.sin(a) + d[1] * Math.cos(a)];
      capsule(g, add(palm, fd, 0.14 * U), add(palm, fd, 0.36 * U + (f === 1 || f === 2 ? 0.04 * U : 0)), 0.07 * U, 0.06 * U, skin); }
    capsule(g, add(palm, n, 0.12 * U * side), add(add(palm, n, 0.26 * U * side), d, 0.06 * U), 0.07 * U, 0.06 * U, skin);
  } else if (kind === 'point') {
    capsule(g, add(palm, d, 0.12 * U), add(palm, d, 0.48 * U), 0.075 * U, 0.065 * U, skin);
    ellipse(g, add(palm, d, 0.08 * U), 0.14 * U, 0.12 * U, rot, dark);
    capsule(g, add(palm, n, 0.1 * U * side), add(palm, n, 0.2 * U * side), 0.07 * U, 0.06 * U, skin);
  } else {
    ellipse(g, add(palm, d, 0.1 * U), 0.15 * U, 0.14 * U, rot, dark);
    capsule(g, add(palm, n, 0.1 * U * side), add(palm, n, 0.18 * U * side), 0.07 * U, 0.06 * U, skin);
  }
}
function drawArm(g, A, k = 1, side = 1) {
  capsule(g, A.s, A.e, 0.46 * U, 0.38 * U, shade(COL.hood, k));
  const fd = norm(sub(A.w, A.e));
  capsule(g, A.e, A.w, 0.38 * U, 0.32 * U, shade(COL.hood, k * 1.06));
  capsule(g, add(A.w, fd, -0.14 * U), A.w, 0.33 * U, 0.31 * U, shade(COL.hoodDark, k));        // cuff
  capsule(g, add(A.e, fd, -0.08 * U), add(A.e, fd, 0.06 * U), 0.06 * U, 0.06 * U, shade(COL.hoodLight, k)); // elbow crease
  drawHand(g, A.w, fd, A.hand, k, side);
}
function drawShoe(g, Lg, facing, k) {
  if (facing === 'front') {
    ellipse(g, add(Lg.a, [0, 1], 0.14 * U), 0.3 * U, 0.19 * U, 0, shade(COL.shoe, k));
    ellipse(g, add(Lg.a, [0, 1], 0.29 * U), 0.31 * U, 0.06 * U, 0, shade(COL.sole, k));
    capsule(g, add(Lg.a, [-0.1 * U, 0.06 * U]), add(Lg.a, [0.1 * U, 0.06 * U]), 0.03 * U, 0.03 * U, shade(COL.lace, k));
    return;
  }
  g.save(); g.translate(...Lg.a); g.rotate(-(Lg.pitch || 0) * D2R);
  g.fillStyle = shade(COL.shoe, k); g.beginPath();
  g.moveTo(-0.2 * U, -0.06 * U); g.lineTo(0.2 * U, -0.02 * U); g.quadraticCurveTo(0.6 * U, 0.04 * U, 0.6 * U, 0.2 * U); g.lineTo(-0.24 * U, 0.22 * U); g.closePath(); g.fill();
  g.fillStyle = shade(COL.sole, k); g.fillRect(-0.24 * U, 0.17 * U, 0.84 * U, 0.08 * U);
  g.fillStyle = shade(COL.lace, k); g.fillRect(0.05 * U, 0.0, 0.22 * U, 0.03 * U);
  g.restore();
}
function drawLeg(g, Lg, facing, k = 1) {
  capsule(g, Lg.h, Lg.k, 0.64 * U, 0.5 * U, shade(COL.pants, k));
  capsule(g, Lg.k, Lg.a, 0.5 * U, 0.4 * U, shade(COL.pants, k * 1.08));
  disc(g, add(Lg.k, norm(sub(Lg.a, Lg.k)), 0.04 * U), 0.17 * U, shade(COL.pantsLight, k));       // knee highlight
  capsule(g, add(Lg.a, norm(sub(Lg.k, Lg.a)), 0.12 * U), Lg.a, 0.42 * U, 0.42 * U, shade(COL.hoodDark, k * 1.2)); // hem
  drawShoe(g, Lg, facing, k);
}
function drawTorso(g, J) {
  const { sh, hp, perp, L, front } = J, dn = dir(L);
  g.fillStyle = COL.hood; g.beginPath();
  if (front) {
    const chestA = add(add(sh.a, dn, 0.9 * U), perp, -0.06 * U), chestB = add(add(sh.b, dn, 0.9 * U), perp, 0.06 * U);
    const hemA = add(hp.a, perp, -0.3 * U), hemB = add(hp.b, perp, 0.3 * U);
    g.moveTo(...add(sh.a, perp, -0.16 * U)); g.quadraticCurveTo(...add(J.sc, dn, 0.12 * U), ...add(sh.b, perp, 0.16 * U));
    g.quadraticCurveTo(...chestB, ...hemB); g.lineTo(...hemA); g.quadraticCurveTo(...chestA, ...add(sh.a, perp, -0.16 * U));
  } else {
    const back = add(J.sc, perp, -0.36 * U), chest = add(add(J.sc, perp, 0.42 * U), dn, 0.55 * U);
    g.moveTo(...add(J.neck, perp, -0.25 * U)); g.quadraticCurveTo(...back, ...add(J.hip, perp, -0.4 * U));
    g.lineTo(...add(J.hip, perp, 0.42 * U)); g.quadraticCurveTo(...chest, ...add(J.neck, perp, 0.2 * U));
  }
  g.closePath(); g.fill();
  disc(g, sh.a, 0.27 * U, COL.hood); disc(g, sh.b, 0.27 * U, COL.hood);
  // hem band
  capsule(g, add(J.hip, perp, (front ? -0.72 : -0.4) * U), add(J.hip, perp, (front ? 0.72 : 0.42) * U), 0.2 * U, 0.2 * U, COL.hoodDark);
  if (front) {
    const pc = add(J.hip, up(L), 0.62 * U);                                   // kangaroo pocket
    g.fillStyle = COL.pocket; g.beginPath();
    g.moveTo(...add(add(pc, perp, -0.5 * U), up(L), 0.34 * U)); g.lineTo(...add(add(pc, perp, 0.5 * U), up(L), 0.34 * U));
    g.lineTo(...add(add(pc, perp, 0.68 * U), up(L), -0.28 * U)); g.lineTo(...add(add(pc, perp, -0.68 * U), up(L), -0.28 * U)); g.closePath(); g.fill();
    // fold shadows
    capsule(g, add(add(J.sc, perp, -0.45 * U), dn, 0.6 * U), add(add(J.sc, perp, -0.35 * U), dn, 1.4 * U), 0.05 * U, 0.03 * U, COL.hoodDark);
    capsule(g, add(add(J.sc, perp, 0.5 * U), dn, 0.7 * U), add(add(J.sc, perp, 0.38 * U), dn, 1.3 * U), 0.05 * U, 0.03 * U, COL.hoodLight);
  }
}
function drawHoodAndHead(g, J, glow) {
  const r = (J.L + J.tilt) * D2R, perp = J.perp;
  if (J.front) {
    ellipse(g, add(J.neck, up(J.L), -0.02 * U), 0.5 * U, 0.26 * U, J.L * D2R, COL.hoodDark);           // hood around the neck
    ellipse(g, add(J.neck, up(J.L), 0.08 * U), 0.42 * U, 0.18 * U, J.L * D2R, COL.hood);
  } else {
    ellipse(g, add(add(J.neck, perp, -0.26 * U), up(J.L), 0.02 * U), 0.26 * U, 0.3 * U, J.L * D2R + 0.4, COL.hood); // hood at the back
  }
  capsule(g, J.neck, add(J.neck, up(J.L), 0.3 * U), 0.3 * U, 0.3 * U, COL.skinDark);
  if (J.front) for (const s of [-0.16, 0.16]) capsule(g, add(J.neck, perp, s * U), add(add(J.neck, perp, s * 1.3 * U), dir(J.L), 0.75 * U), 0.045 * U, 0.04 * U, COL.string);
  g.save(); g.translate(...J.head); g.rotate(r);
  if (J.front) {
    ellipse(g, [-0.38 * U, 0.06 * U], 0.08 * U, 0.12 * U, 0, COL.skinDark); ellipse(g, [0.38 * U, 0.06 * U], 0.08 * U, 0.12 * U, 0, COL.skinDark);
    g.fillStyle = COL.skin; g.beginPath(); g.ellipse(0, 0, 0.38 * U, 0.5 * U, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(0,0,0,0.12)'; g.beginPath(); g.ellipse(0.12 * U, 0.18 * U, 0.22 * U, 0.3 * U, 0, 0, 7); g.fill();   // jaw shade
    g.fillStyle = COL.hair; g.beginPath(); g.ellipse(0, -0.14 * U, 0.43 * U, 0.42 * U, 0, Math.PI, 0); g.fill();
    g.beginPath(); g.moveTo(-0.42 * U, -0.14 * U);                                   // fringe
    for (let k = 0; k <= 6; k++) g.lineTo((-0.42 + k * 0.14) * U, (k % 2 ? 0.02 : -0.12) * U);
    g.lineTo(0.43 * U, -0.14 * U); g.closePath(); g.fill();
  } else {
    g.fillStyle = COL.skin; g.beginPath(); g.ellipse(0.02 * U, 0, 0.4 * U, 0.5 * U, 0, 0, 7); g.fill();
    ellipse(g, [0.38 * U, 0.04 * U], 0.08 * U, 0.1 * U, 0, COL.skin);                // nose
    ellipse(g, [-0.06 * U, 0.04 * U], 0.08 * U, 0.12 * U, 0, COL.skinDark);           // ear
    g.fillStyle = COL.hair; g.beginPath(); g.ellipse(-0.06 * U, -0.12 * U, 0.44 * U, 0.42 * U, 0, Math.PI * 0.95, Math.PI * 2.05); g.fill();
    g.beginPath(); g.ellipse(-0.3 * U, 0.02 * U, 0.16 * U, 0.3 * U, 0, 0, 7); g.fill();
    if (glow) { const gl = g.createRadialGradient(0.42 * U, 0.1 * U, 0, 0.42 * U, 0.1 * U, 0.42 * U); gl.addColorStop(0, 'rgba(190,225,255,0.4)'); gl.addColorStop(1, 'rgba(190,225,255,0)'); g.fillStyle = gl; g.beginPath(); g.ellipse(0.02 * U, 0, 0.4 * U, 0.5 * U, 0, 0, 7); g.fill(); }
  }
  g.restore();
}
function drawStool(g, J, ground) {
  const top = J.hip[1] + 0.3 * U, x = J.hip[0] - 0.7 * U, w = 1.35 * U;
  g.fillStyle = COL.stool;
  g.fillRect(x + 0.1 * U, top, 0.13 * U, ground - top); g.fillRect(x + w - 0.23 * U, top, 0.13 * U, ground - top);
  g.fillRect(x + 0.1 * U, top + (ground - top) * 0.6, w - 0.2 * U, 0.08 * U);
  g.fillStyle = COL.stoolTop; g.fillRect(x, top - 0.05 * U, w, 0.16 * U);
}
function drawLaptop(g, J) {
  const kb = J.keyboard, n = [kb.d[1], -kb.d[0]], end = add(kb.p0, kb.d, kb.len);
  // base
  g.fillStyle = COL.laptop; g.beginPath();
  g.moveTo(...kb.p0); g.lineTo(...end); g.lineTo(...add(end, n, -0.1 * U)); g.lineTo(...add(kb.p0, n, -0.1 * U)); g.closePath(); g.fill();
  // lid hinged at the far end, opened ~108°, lit face toward the person
  // lid rises from the far edge and leans back, ~105° from the keyboard
  const a = -75 * D2R, lid = [kb.d[0] * Math.cos(a) - kb.d[1] * Math.sin(a), kb.d[0] * Math.sin(a) + kb.d[1] * Math.cos(a)];
  const top = add(end, lid, 1.15 * U), ln = [lid[1], -lid[0]];                 // ln points at the person
  capsule(g, end, top, 0.11 * U, 0.11 * U, COL.laptopDark);
  capsule(g, add(add(end, lid, 0.1 * U), ln, 0.07 * U), add(top, ln, 0.06 * U), 0.07 * U, 0.06 * U, COL.screen);
  // keyboard deck highlight
  capsule(g, add(kb.p0, kb.d, 0.08 * U), add(end, kb.d, -0.1 * U), 0.04 * U, 0.04 * U, COL.laptopDark);
}
function drawOrb(g, c, t) {
  const R = 0.5 * U * (1 + 0.05 * Math.sin(t * 7));
  const gr = g.createRadialGradient(c[0] - R * 0.3, c[1] - R * 0.3, R * 0.1, c[0], c[1], R);
  gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.45, '#bfefff'); gr.addColorStop(1, '#3a7fd0');
  g.fillStyle = gr; g.beginPath(); g.arc(c[0], c[1], R, 0, 7); g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 1.6;
  for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(c[0], c[1], R * 1.7, R * 0.42, t * 0.9 + k * 1.05, 0, 7); g.stroke(); }
  for (let k = 0; k < 6; k++) { const a = t * 2.3 + k * 1.05, rr = R * (1.9 + 0.3 * Math.sin(t * 3 + k)); disc(g, [c[0] + Math.cos(a) * rr, c[1] + Math.sin(a) * rr * 0.6], 1.6, '#ffffff'); }
}

// ---------- full figure ----------
const fig = document.createElement('canvas'); fig.width = 360 * S; fig.height = 640 * S;
const fg = fig.getContext('2d');
const rim = document.createElement('canvas'); rim.width = fig.width; rim.height = fig.height;
const rg = rim.getContext('2d');

export function drawFigure(out, poseName, t, tb) {
  const p = POSES[poseName](t, tb);
  const J = skeleton(p, t);
  // ground: the lowest foot point sits on GROUND (minus jump height)
  const low = Math.max(J.legs.a.a[1], J.legs.b.a[1]) + 0.3 * U;
  const oy = GROUND - low - (p.air || 0);
  const g = fg;
  g.setTransform(S, 0, 0, S, 0, 0); g.clearRect(0, 0, 360, 640);
  g.translate(0, oy);
  const order = J.arms.order;
  if (J.front) {
    drawLeg(g, J.legs.a, 'front'); drawLeg(g, J.legs.b, 'front');
    drawTorso(g, J); drawHoodAndHead(g, J);
    for (const k of order) drawArm(g, J.arms[k], 1, k === 'a' ? 1 : -1);
  } else {
    if (p.seat) drawStool(g, J, low);
    drawArm(g, J.arms.a, 0.7); drawLeg(g, J.legs.a, 'right', 0.7);
    drawTorso(g, J); drawLeg(g, J.legs.b, 'right');
    if (p.laptop) drawLaptop(g, J);
    drawHoodAndHead(g, J, p.laptop);
    drawArm(g, J.arms.b);
  }
  if (p.orb) drawOrb(g, J.orbAt, t);
  // key light from the upper left, shadow toward the lower right
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  const lg = g.createLinearGradient(0, 0, fig.width, fig.height * 0.9);
  lg.addColorStop(0.25, 'rgba(255,255,255,0.22)'); lg.addColorStop(0.55, 'rgba(255,255,255,0)'); lg.addColorStop(0.8, 'rgba(0,0,0,0.38)');
  g.fillStyle = lg; g.fillRect(0, 0, fig.width, fig.height);
  g.globalCompositeOperation = 'source-over';
  // rim light: a pale copy offset up-left peeks out behind the figure
  rg.globalCompositeOperation = 'copy'; rg.drawImage(fig, 0, 0);
  rg.globalCompositeOperation = 'source-in'; rg.fillStyle = '#f4f8ff'; rg.fillRect(0, 0, rim.width, rim.height);
  rg.globalCompositeOperation = 'source-over';
  out.clearRect(0, 0, out.canvas.width, out.canvas.height);
  out.drawImage(rim, -5, -4);
  out.drawImage(fig, 0, 0);
}
export { POSES };
