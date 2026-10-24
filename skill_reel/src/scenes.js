// One function per scene; each adds its tweens to the paused master at absolute times on the 90 BPM grid.
// Motion personality: Energetic (entrances 0.15–0.30 s, expo.out / back.out). Exits are hard cuts.
import { CONFIG, PAL, BAR, BEAT } from './config.js';
import {
  el, place, cue, TEX, F, torn, label, labelIn, grunge, typeIn, extrude, textEl, marker, drawMarker, star, starIn, grid,
  screenPlain, screenPro, screenProPlay, skillFile, repoCard, terminal, termLine, typeLine, commentBox, brandLabel, measure,
} from './components.js';

const { WIDTH: W, HEIGHT: H, COPY: C, DUR } = CONFIG;
let M, LAYER;

// ---------- scaffolding ----------
function scene(t0, t1) {
  const root = el('div', LAYER, { position: 'absolute', left: '0', top: '0', width: `${W}px`, height: `${H}px` });
  gsap.set(root, { autoAlpha: 0 });
  M.set(root, { autoAlpha: 1 }, t0).set(root, { autoAlpha: 0 }, t1);
  // every scene: slow push ×1.00 → ×1.08 with a ±1.5° drift
  const r = ((t0 * 7.3) % 3) - 1.5;
  M.fromTo('#cam', { scale: 1, rotation: r }, { scale: 1.08, rotation: -r * 0.6, duration: t1 - t0, ease: 'power1.inOut', immediateRender: false }, t0);
  return root;
}
// full-stage group that can be moved/scaled as one (transform origin at a focus point)
function group(parent, ox = W / 2, oy = H / 2) { const g = el('div', parent, { position: 'absolute', left: '0', top: '0', width: `${W}px`, height: `${H}px`, transformOrigin: `${ox}px ${oy}px` }); return g; }
function hidden(e) { gsap.set(e, { autoAlpha: 0 }); return e; }
function show(e, t) { M.set(e, { autoAlpha: 1 }, t); }
function riseIn(e, t, { dy = 1100, dur = 0.3, ease = 'back.out(1.3)', rot = 0 } = {}) {
  hidden(e); show(e, t);
  M.fromTo(e, { y: dy, rotation: rot }, { y: 0, rotation: 0, duration: dur, ease, immediateRender: false }, t);
  cue('slap', t);
}
function slideIn(e, t, dx, { dur = 0.24, ease = 'expo.out' } = {}) {
  hidden(e); show(e, t);
  M.fromTo(e, { x: dx }, { x: 0, duration: dur, ease, immediateRender: false }, t);
  cue('rip', t);
}
function popIn(e, t, { from = 1.3, dur = 0.3 } = {}) {
  hidden(e); show(e, t);
  M.fromTo(e, { scale: from }, { scale: 1, duration: dur, ease: 'back.out(2)', immediateRender: false }, t);
  cue('stamp', t);
}
// ---------- flashes / camera hits ----------
function shake(t, amp = 8) { M.fromTo('#shake', { x: 0 }, { keyframes: { x: [0, amp, -amp, amp * 0.6, -amp * 0.6, 0] }, duration: 0.18, ease: 'none', immediateRender: false }, t); }
function white(t, frames = 3) { M.set('#white', { autoAlpha: 1 }, t).set('#white', { autoAlpha: 0 }, t + frames / 60); cue('flash', t); }
function invert(t, frames = 4) { M.set('#world', { filter: 'invert(1)' }, t).set('#world', { filter: 'none' }, t + frames / 60); shake(t, 12); cue('invert', t); }
function split(t) {
  M.fromTo('#splitL', { xPercent: -100, autoAlpha: 1 }, { xPercent: 0, duration: 6 / 60, ease: 'expo.in', immediateRender: false }, t)
    .fromTo('#splitR', { xPercent: 100, autoAlpha: 1 }, { xPercent: 0, duration: 6 / 60, ease: 'expo.in', immediateRender: false }, t)
    .set(['#splitL', '#splitR'], { autoAlpha: 0 }, t + 8 / 60);
  gsap.set(['#splitL', '#splitR'], { autoAlpha: 0 });
  shake(t + 6 / 60, 10); cue('split', t);
}
function punch(t, fx, fy, s = 1.5, hold = 0.35) {
  M.set('#punch', { transformOrigin: `${fx}px ${fy}px` }, t)
    .fromTo('#punch', { scale: 1 }, { scale: s, duration: 0.25, ease: 'expo.out', immediateRender: false }, t)
    .to('#punch', { scale: 1, duration: 0.3, ease: 'power2.inOut' }, t + 0.25 + hold);
  shake(t, 8); cue('punch', t);
}
// whip-pan: the outgoing group leaves with blur, the incoming arrives from the other side
function whip(t, outG, inG, dir = -1) {
  M.fromTo(outG, { x: 0, filter: 'blur(0px)' }, { x: dir * 1300, filter: 'blur(18px)', duration: 0.16, ease: 'power3.in', immediateRender: false }, t)
    .set(outG, { autoAlpha: 0 }, t + 0.16);
  hidden(inG); show(inG, t + 0.12);
  M.fromTo(inG, { x: -dir * 1300, filter: 'blur(18px)' }, { x: 0, filter: 'blur(0px)', duration: 0.26, ease: 'expo.out', immediateRender: false }, t + 0.12);
  cue('whoosh', t);
}
const tape = (parent, x, y, rot, w = 150) => { const t = torn(parent, w, 46, { color: 'rgba(235,230,222,.82)', tex: null, seed: Math.round(x + y), sides: 'lr', amp: [3, 8], shadow: false, fiber: false }); Object.assign(t.style, { left: `${x - w / 2}px`, top: `${y - 23}px`, transform: `rotate(${rot}deg)` }); return t; };

// =====================================================================================
// S1 · hook: same prompt, two screens — static vs animated
function s1(T) {
  const root = scene(T, T + BAR);
  const shardR = torn(root, 760, 520, { color: PAL.red, tex: TEX.redPaper, seed: 11 }); Object.assign(shardR.style, { left: '-260px', top: '1380px' });
  M.fromTo(shardR, { y: 500, rotation: -12 }, { y: 0, rotation: -4, duration: 0.35, ease: 'expo.out', immediateRender: false }, T);
  const shardK = torn(root, 620, 300, { color: PAL.ink, tex: TEX.rock, seed: 12 }); Object.assign(shardK.style, { left: '640px', top: '-120px' });
  M.fromTo(shardK, { y: -400, rotation: 10 }, { y: 0, rotation: 6, duration: 0.35, ease: 'expo.out', immediateRender: false }, T + 0.05);
  const same = label(root, C.same, { size: 108, x: 540, y: 300, rot: -2, seed: 21 }); labelIn(M, same, T + 0.05);
  const strip = group(root);
  const sp = torn(strip, 930, 92, { color: PAL.white, seed: 22, sides: 'lr' }); Object.assign(sp.style, { left: '75px', top: '395px', transform: 'rotate(1deg)' });
  const prompt = termLine(strip, C.prompt, 110, 418, { size: 36, color: PAL.body });
  slideIn(strip, T + 0.2, 1100); typeLine(M, prompt, T + 0.3, 46);
  const gL = group(root), gR = group(root);
  const L = screenPlain(gL, 288, 1010, { rot: -3 }), R = screenPro(gR, 792, 1010, { rot: 2.5 });
  tape(gL, 288, 600, -8); tape(gR, 792, 598, 6);
  riseIn(gL, T + 0.02); riseIn(gR, T + 0.1);
  screenProPlay(M, R, T + 0.35, BAR - 0.35);
  const off = label(root, C.off, { fg: PAL.ink, bg: PAL.white, size: 84, x: 288, y: 1500, rot: -3, seed: 23 }); labelIn(M, off, T + 0.55);
  const on = label(root, C.on, { fg: PAL.white, bg: PAL.red, font: F.round, size: 76, x: 792, y: 1500, rot: 3, seed: 24 }); labelIn(M, on, T + 0.7, 'right');
  const vs = star(root, 540, 1010, 92, { points: 8, color: PAL.ink, text: 'VS', textSize: 52 }); starIn(M, vs, T + 0.9);
  invert(T + 2 * BEAT);
  const m = marker(root, 792, 1010, 300, 520, { seed: 3, rot: 4 }); drawMarker(M, m, T + 1.55);
  white(T + BAR - 3 / 60);
}

// S2 · title
function s2(T) {
  const root = scene(T, T + BAR);
  grid(root, 540, 940, 5, 7, { seed: 4 });
  const band = torn(root, 1300, 560, { color: PAL.red, tex: TEX.redPaper, seed: 31 }); Object.assign(band.style, { left: '-110px', top: '1120px', transform: 'rotate(-5deg)' });
  riseIn(band, T, { dy: 700, ease: 'expo.out', rot: -6 });
  const l1 = label(root, C.title[0] + ' ' + C.title[1], { size: 150, x: 540, y: 470, rot: -3, seed: 32 }); labelIn(M, l1, T + 0.05);
  const g = grunge(root, C.title[2], { size: 230, splat: true, x: 540, y: 760 }); typeIn(M, g, T + 0.35, 0.04);
  const l2 = label(root, C.title[3], { fg: PAL.ink, bg: PAL.white, size: 104, x: 330, y: 1000, rot: 2, seed: 33 }); labelIn(M, l2, T + 0.85);
  const motion = label(root, 'MOTION', { fg: PAL.red, bg: PAL.white, font: F.round, size: 190, x: 540, y: 1240, rot: -3, seed: 34 });
  popIn(motion.el, T + 1.1);
  const des = label(root, 'DESIGNER', { fg: PAL.white, bg: PAL.ink, font: F.round, size: 150, x: 590, y: 1440, rot: 2, seed: 35 }); labelIn(M, des, T + 1.3, 'right');
  starIn(M, star(root, 900, 360, 80, { color: PAL.red }), T + 0.6);
  starIn(M, star(root, 150, 1640, 70, { points: 6, color: PAL.ink }), T + 0.95);
  drawMarker(M, marker(root, 560, 1340, 500, 230, { seed: 5, rot: -4 }), T + 1.6);
  punch(T + 2.0, 560, 1300, 1.22, 0.2);
  white(T + BAR - 3 / 60);
}

// S3 · the secret
function s3(T) {
  const root = scene(T, T + BAR);
  const l = label(root, C.secret[0], { size: 128, x: 540, y: 560, rot: -2, seed: 41 }); labelIn(M, l, T + 0.22);
  const g = grunge(root, C.secret[1], { size: 330, splat: true, x: 540, y: 900 }); typeIn(M, g, T + 0.55, 0.05);
  const l2 = label(root, 'QUE EU DEI PRA IA', { bg: PAL.red, size: 92, x: 580, y: 1170, rot: 2, seed: 42 }); labelIn(M, l2, T + 1.15, 'right');
  starIn(M, star(root, 170, 1360, 90, { color: PAL.white }), T + 1.35);
  starIn(M, star(root, 920, 1330, 70, { points: 6, color: PAL.red }), T + 1.45);
  punch(T + 1.75, 540, 900, 1.4, 0.3);
}

// S4 · what is a skill
function s4(T) {
  const root = scene(T, T + 2 * BAR);
  invert(T);
  const a = label(root, C.what[0], { fg: PAL.ink, bg: PAL.white, size: 110, x: 330, y: 330, rot: -3, seed: 51 }); labelIn(M, a, T + 0.05);
  const b = label(root, C.what[1], { bg: PAL.red, font: F.round, size: 104, x: 660, y: 475, rot: 2, seed: 52 }); labelIn(M, b, T + 0.25, 'right');
  const fg = group(root, 540, 1080);
  const f = skillFile(fg, C.skillFile, 540, 1080);
  riseIn(fg, T + 0.5, { ease: 'expo.out' });
  f.rows.forEach((r, i) => {
    gsap.set(r, { clipPath: 'inset(0 100% 0 0)' });
    const t = T + 0.8 + i * 0.16;
    M.fromTo(r, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.14, ease: 'none', immediateRender: false }, t);
    if (C.skillFile[i].trim()) cue('typeburst', t, { n: Math.min(8, C.skillFile[i].length / 3) });
  });
  const t1 = label(root, C.fileTags[0], { size: 74, x: 450, y: 1540, rot: -4, seed: 53 }); labelIn(M, t1, T + 2.5);
  const t2 = label(root, C.fileTags[1], { bg: PAL.red, size: 58, x: 560, y: 1650, rot: 2, seed: 54 }); labelIn(M, t2, T + 3.0, 'right');
  // the description line is what the AI reads to decide when to load the skill
  drawMarker(M, marker(fg, 520, 975, 430, 92, { seed: 6, rot: -2 }), T + 3.6);
  const t3 = label(root, `${C.fileTags[2]} ${C.fileTags[3]}`, { fg: PAL.ink, bg: PAL.white, size: 58, x: 560, y: 655, rot: 3, seed: 55 }); labelIn(M, t3, T + 3.85, 'right');
  starIn(M, star(root, 940, 1480, 64, { color: PAL.red }), T + 3.95);
  white(T + 2 * BAR - 3 / 60);
}

// S5 · knew code / didn't know beauty / what a skill teaches
function s5(T) {
  const root = scene(T, T + 2 * BAR);
  const A = group(root), Bg = group(root, 540, 960), Cg = group(root);
  const a1 = label(A, C.knew[0], { size: 120, x: 540, y: 660, rot: -2, seed: 61 }); labelIn(M, a1, T + 0.05);
  const a2 = grunge(A, C.knew[1], { size: 200, x: 540, y: 900 }); typeIn(M, a2, T + 0.35, 0.04);
  whip(T + BAR / 2, A, Bg, -1);
  const b1 = label(Bg, C.didnt[0], { fg: PAL.ink, bg: PAL.white, size: 110, x: 540, y: 560, rot: -3, seed: 62 }); labelIn(M, b1, T + BAR / 2 + 0.2);
  const b2 = label(Bg, C.didnt[1], { size: 88, x: 400, y: 720, rot: 2, seed: 63 }); labelIn(M, b2, T + BAR / 2 + 0.45);
  const b3 = textEl(Bg, C.didnt[2], { font: F.round, size: 230, color: PAL.red, x: 540, y: 960, rot: -3, shadow: extrude(PAL.redDeep, 12) });
  popIn(b3, T + BAR / 2 + 0.7);
  drawMarker(M, marker(Bg, 540, 960, 520, 200, { seed: 8, rot: -5 }), T + BAR / 2 + 0.95);
  starIn(M, star(Bg, 900, 1180, 70, { color: PAL.ink }), T + BAR / 2 + 1.0);
  // part C — what a skill teaches
  M.set(Bg, { autoAlpha: 0 }, T + BAR); hidden(Cg); show(Cg, T + BAR);
  invert(T + BAR);
  const c0 = label(Cg, 'A SKILL ENSINA:', { size: 110, x: 540, y: 420, rot: -2, seed: 64 }); labelIn(M, c0, T + BAR + 0.08);
  const notes = ['0.25s', 'expo.out', '0.035s'];
  C.teaches.forEach((w, i) => {
    const y = 720 + i * 300, fromLeft = i % 2 === 0;
    const g = group(Cg);
    const sh = torn(g, 820, 230, { color: PAL.ink, tex: TEX.rock, seed: 65 + i, sides: 'lr' }); Object.assign(sh.style, { left: `${fromLeft ? 60 : 200}px`, top: `${y - 115}px`, transform: `rotate(${fromLeft ? -2 : 2}deg)` });
    textEl(g, w, { font: F.stamp, size: 190, color: PAL.white, x: fromLeft ? 470 : 610, y, rot: fromLeft ? -2 : 2 });
    const n = textEl(g, notes[i], { font: F.mono, size: 46, color: PAL.red, x: fromLeft ? 820 : 260, y: y + 150, rot: fromLeft ? 4 : -4 });
    slideIn(g, T + BAR + 0.35 + i * 0.45, fromLeft ? -1100 : 1100);
    hidden(n); show(n, T + BAR + 0.55 + i * 0.45);
  });
  split(T + 2 * BAR - 6 / 60);
}

// S6 · where I got them (two open repos)
function s6(T) {
  const root = scene(T, T + 3 * BAR);
  const h = label(root, C.where[0], { size: 116, x: 520, y: 330, rot: -2, seed: 71 }); labelIn(M, h, T + 0.08);
  starIn(M, star(root, 150, 500, 105, { color: PAL.red, text: 'DE\nGRAÇA', textSize: 38 }), T + 0.55);
  const g1 = group(root, 540, 900), g2 = group(root, 540, 1000);
  const c1 = repoCard(g1, C.repos[0], 540, 900, { seed: 72 });
  riseIn(g1, T + 0.35);
  M.fromTo(c1.chips, { scale: 0, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.2, ease: 'back.out(2)', stagger: 0.05, immediateRender: false }, T + 0.75);
  const st1 = grunge(g1, C.repos[0].stamp, { size: 120, color: PAL.red, x: 820, y: 640, rot: 8 }); typeIn(M, st1, T + 1.05, 0.05);
  starIn(M, star(g1, 170, 1220, 125, { color: PAL.ink, text: '8\nSKILLS', textSize: 44 }), T + 1.35);
  // whip to the second repo
  const c2 = repoCard(g2, C.repos[1], 540, 1000, { rot: 2, seed: 73 });
  whip(T + BAR, g1, g2, -1);
  M.fromTo(c2.chips, { scale: 0, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.2, ease: 'back.out(2)', stagger: 0.05, immediateRender: false }, T + BAR + 0.4);
  const st2 = grunge(g2, C.repos[1].stamp, { size: 150, color: PAL.red, x: 850, y: 740, rot: -8 }); typeIn(M, st2, T + BAR + 0.7, 0.05);
  starIn(M, star(g2, 900, 1330, 125, { color: PAL.red, text: '10\nSKILLS', textSize: 44 }), T + BAR + 1.0);
  // final composition: both cards + OPEN SOURCE
  const t3 = T + 2 * BAR;
  invert(t3);
  M.set(g1, { autoAlpha: 1, x: 0, filter: 'blur(0px)' }, t3)
    .fromTo(g1, { scale: 1, y: 0, rotation: 0 }, { scale: 0.78, y: -170, rotation: -3, duration: 0.3, ease: 'expo.out', immediateRender: false }, t3)
    .fromTo(g2, { scale: 1, y: 0, rotation: 0 }, { scale: 0.78, y: 300, rotation: 2, duration: 0.3, ease: 'expo.out', immediateRender: false }, t3);
  const os = grunge(root, C.open, { size: 170, x: 540, y: 1560, rot: -2 }); typeIn(M, os, t3 + 0.4, 0.04);
  drawMarker(M, marker(root, 540, 1560, 500, 140, { seed: 9, rot: -3 }), t3 + 1.1);
  white(T + 3 * BAR - 3 / 60);
}

// S7 · how to install
function s7(T) {
  const root = scene(T, T + 3 * BAR);
  const a = label(root, C.install[0], { fg: PAL.ink, bg: PAL.white, size: 116, x: 500, y: 330, rot: -3, seed: 81 }); labelIn(M, a, T + 0.05);
  const b = label(root, C.install[1], { bg: PAL.red, font: F.round, size: 104, x: 660, y: 480, rot: 2, seed: 82 }); labelIn(M, b, T + 0.3, 'right');
  const tg = group(root, 540, 1060);
  const term = terminal(tg, 540, 1060);
  riseIn(tg, T + 0.5, { ease: 'expo.out' });
  const L = (txt, row, o = {}) => termLine(term.el, txt, 60, 120 + row * 74, { size: 50, ...o });
  let t = T + 0.95;
  [0, 1].forEach((k) => {
    const base = k * 4.4;
    const l1 = L('npx skills add', base, { prefix: '$ ' });
    const l2 = L(C.cmds[k].cmd.split(' ').pop(), base + 1, { prefix: '  ', weight: 700 });
    const ok = L(C.cmds[k].ok, base + 2.2, { color: PAL.marker, size: 46 });
    t = typeLine(M, l1, t, 24) + 0.1;
    t = typeLine(M, l2, t, 22) + 0.35;
    typeLine(M, ok, t, 70); cue('ok', t);
    t += 0.9;
  });
  const cm = L('# ficam em ~/.claude/skills/', 9.2, { color: '#8E8A93', size: 42 });
  typeLine(M, cm, T + 6.0, 40);
  const u = label(root, C.where2[2], { bg: PAL.red, font: F.round, size: 74, x: 540, y: 1585, rot: -2, seed: 83 }); labelIn(M, u, T + 6.6);
  drawMarker(M, marker(root, 540, 1585, 470, 105, { seed: 10, rot: -2 }), T + 7.0);
  split(T + 3 * BAR - 6 / 60);
}

// S8 · payoff + meta
function s8(T) {
  const root = scene(T, T + 2 * BAR);
  const sg = group(root, 540, 1060);
  const sc = screenPro(sg, 540, 1060, { scale: 1.42, rot: -2 });
  riseIn(sg, T + 0.02);
  screenProPlay(M, sc, T + 0.2, BAR - 0.2);
  const a = label(root, C.payoff[0], { size: 100, x: 500, y: 250, rot: -3, seed: 91 }); labelIn(M, a, T + 0.3);
  const b = label(root, C.payoff[1], { bg: PAL.red, font: F.round, size: 104, x: 600, y: 395, rot: 2, seed: 92 }); labelIn(M, b, T + 0.75, 'right');
  // meta: this very video
  const t2 = T + BAR;
  const mg = group(root); hidden(mg); show(mg, t2);
  M.set([sg, a.el, b.el], { autoAlpha: 0 }, t2);
  white(t2 - 3 / 60);
  grid(mg, 540, 980, 5, 6, { seed: 12 });
  const q = label(mg, C.meta[0], { size: 128, x: 540, y: 600, rot: -3, seed: 93 }); labelIn(M, q, t2 + 0.05);
  const tb = textEl(mg, C.meta[1], { font: F.round, size: 190, color: PAL.red, x: 540, y: 900, rot: -2, shadow: extrude(PAL.redDeep, 12) }); popIn(tb, t2 + 0.45);
  const n = label(mg, C.meta[2], { fg: PAL.ink, bg: PAL.white, font: F.mono, size: 44, x: 540, y: 1120, rot: 1.5, seed: 94 }); labelIn(M, n, t2 + 0.85, 'right');
  drawMarker(M, marker(mg, 540, 900, 480, 190, { seed: 11, rot: -4 }), t2 + 1.2);
  starIn(M, star(mg, 170, 1330, 80, { color: PAL.ink }), t2 + 1.3);
  starIn(M, star(mg, 910, 1290, 64, { points: 6, color: PAL.red }), t2 + 1.4);
  white(T + 2 * BAR - 3 / 60);
}

// S9 · CTA + brand
function s9(T) {
  const root = scene(T, DUR + 1);
  const top = torn(root, 1240, 300, { color: PAL.ink, tex: TEX.rock, seed: 101, sides: 'b' }); Object.assign(top.style, { left: '-80px', top: '-110px', transform: 'rotate(-2deg)' });
  const bot = torn(root, 1240, 300, { color: PAL.white, seed: 102, sides: 't' }); Object.assign(bot.style, { left: '-80px', top: '1760px', transform: 'rotate(1.5deg)' });
  grid(root, 540, 980, 5, 6, { seed: 13 });
  const a = label(root, C.cta[0], { size: 150, x: 540, y: 420, rot: -3, seed: 103 }); labelIn(M, a, T + 0.05);
  const g = grunge(root, C.cta[1], { size: 380, splat: true, x: 540, y: 750 }); typeIn(M, g, T + 0.35, 0.06);
  drawMarker(M, marker(root, 540, 750, 470, 220, { seed: 14, rot: -4 }), T + 0.9);
  const b = label(root, C.cta[2], { fg: PAL.ink, bg: PAL.white, size: 100, x: 480, y: 1040, rot: 2, seed: 104 }); labelIn(M, b, T + 1.1);
  const c = label(root, C.cta[3], { bg: PAL.red, font: F.round, size: 120, x: 640, y: 1190, rot: -2, seed: 105 }); labelIn(M, c, T + 1.35, 'right');
  const cg = group(root, 540, 1390);
  const box = commentBox(cg, 540, 1390, C.cta[1]);
  riseIn(cg, T + 1.8, { ease: 'expo.out' });
  const done = typeLine(M, box.line, T + 2.05, 9);
  M.fromTo(box.cur, { autoAlpha: 1 }, { autoAlpha: 0, duration: BEAT / 2, ease: 'steps(1)', repeat: 9, yoyo: true, immediateRender: false }, T + 2.05);
  // the caret walks with the typing (one set per keystroke on the timeline)
  const full = measure(C.cta[1], F.ui(64, 600));
  gsap.set(box.cur, { x: -full });
  [...C.cta[1]].forEach((ch, i) => M.set(box.cur, { x: -(full - measure(C.cta[1].slice(0, i + 1), F.ui(64, 600))) }, T + 2.05 + i / 9));
  M.fromTo(box.send, { scale: 1 }, { scale: 1.25, duration: 0.12, ease: 'power2.out', yoyo: true, repeat: 1, immediateRender: false }, done + 0.25);
  cue('send', done + 0.25);
  // brand lockup on the bar: tape strip, label wipes in, marker around it
  const tb = T + BAR;
  const brand = brandLabel(root, 540, 1570);
  const tp = tape(root, 300, 1515, -12, 190); hidden(tp); show(tp, tb);
  labelIn(M, brand, tb + 0.07); cue('squeak', tb + 0.07); cue('drop', tb);
  drawMarker(M, marker(root, 540, 1570, Math.round(brand.w / 2 + 30), 95, { seed: 15, rot: -3 }), tb + 1.4, 0.45);
  M.fromTo('#black', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5, ease: 'power1.in', immediateRender: false }, DUR - 0.5);
}

export function build(master, layer) {
  M = master; LAYER = layer;
  gsap.set(['#white', '#black'], { autoAlpha: 0 });
  white(0);
  s1(0); s2(BAR); s3(2 * BAR); s4(3 * BAR); s5(5 * BAR); s6(7 * BAR); s7(10 * BAR); s8(13 * BAR); s9(15 * BAR);
  // ambient: window-blind light drifts +40 px over the whole film, never removed
  M.fromTo('#blinds', { x: -20 }, { x: 20, duration: DUR, ease: 'none', immediateRender: false }, 0);
  M.set({}, {}, DUR);
}
