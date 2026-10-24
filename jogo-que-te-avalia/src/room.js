// room.js: the painted room outside the glass (claude_animation_base tools: paint, inkLine, glow, boil seeds, camera).
// A portrait CRT terminal on a desk, a night window, a shelf; Bit stands on the desk. main.js composites the CRT picture
// into SCR (world coordinates) through the same camera, so pushing into the glass is one continuous move.
const SCR = { x: 150, y: 190, w: 560, h: 560 * 16 / 9 };
const SCRC = [SCR.x + SCR.w / 2, SCR.y + SCR.h / 2];
const ZFILL = W / SCR.w;                       // camera zoom at which the screen fills the frame exactly
const GROUND = 1300, BITX = 860, BITU = 25;
const RP = { wall: '#1E1A2E', wallDk: '#16131F', wood: '#3A2A26', woodDk: '#231918', case: '#7A7065', caseDk: '#5A5249', caseLt: '#948A7E', bezel: '#2E2925', ink: '#141019' };

// which room shot is active at t (set by main.js from the timing): [{ a, b, fn }]
window.ROOM_SHOTS = window.ROOM_SHOTS || [];
window.roomActive = t => window.ROOM_SHOTS.some(s => t >= s.a && t < s.b);
window.roomScreenRect = () => {
  const c = LAST_CAM; if (!c) return null;
  const [x0, y0] = toScreen(SCR.x, SCR.y, c), [x1, y1] = toScreen(SCR.x + SCR.w, SCR.y + SCR.h, c);
  return [x0, y0, x1 - x0, y1 - y0];
};

function drawWorld(t) {
  push(); noStroke(); fill(RP.wall); rect(-60, -60, W + 120, H + 120); pop();   // flat backdrop under the paint
  const s = window.ROOM_SHOTS.find(s => t >= s.a && t < s.b);
  if (s) s.fn(t, t - s.a, s.b - s.a);
  flushLetters();
}

// the camera between "screen fills the frame" (k = 0) and a room framing (k = 1)
function camMix(k, cx, cy, z) {
  const zz = Math.exp(lerp(Math.log(ZFILL), Math.log(z), k));
  // keep the screen centre and the target centre on one zoom-consistent path (no swimming)
  const w = (1 / zz - 1 / ZFILL) / (1 / z - 1 / ZFILL || 1e-6);
  return [lerp(SCRC[0], cx, clamp(w)), lerp(SCRC[1], cy, clamp(w)), zz];
}

function room(t, o = {}) {
  const on = o.screenOn ?? 1, fl = 1 + .03 * Math.sin(t * 37) * Math.sin(t * 11);
  boilSeed('wall');
  push(); noStroke(); fill(RP.wall); rect(-400, -400, W + 800, GROUND + 500); fill(RP.woodDk); rect(-400, GROUND + 40, W + 800, 1200); pop();
  for (let i = 0; i < 9; i++) inkLine([[-200 + i * 180, -200], [-200 + i * 180 + 4, GROUND - 40]], .5, RP.wallDk, 'inkfine', 0);
  // night window
  boilSeed('window');
  paint(rrPts(790, 230, 250, 330, 14, 3), { wash: '#121836', ink: RP.ink, sw: 1.2 });
  paint(ellPts(950, 320, 34, 34, 20), { wash: '#E9DDB8', ink: null });
  for (let i = 0; i < 9; i++) paint(starPts(805 + hash(i) * 220, 245 + hash(i + 9) * 290, 3 + 2 * hash(i + 3), .4, 4), { wash: '#D8CFB0', washOp: 140 + 100 * Math.abs(Math.sin(t * 1.3 + i)), ink: null });
  inkLine([[915, 232], [915, 558]], 1.4, RP.ink, 'ink', 0); inkLine([[792, 395], [1038, 395]], 1.4, RP.ink, 'ink', 0);
  // shelf with a plant and books
  boilSeed('shelf');
  paint(rectPts(780, 760, 300, 22, 2), { wash: RP.wood, ink: RP.ink, sw: .9 });
  [[800, 30, 92, '#5B4A7A'], [834, 26, 78, '#3E5A6E'], [862, 34, 104, '#7A4A3E']].forEach(([x, w, h, c], i) => paint(rectPts(x, 760 - h, w, h, 2), { wash: c, ink: RP.ink, sw: .8 }));
  paint([[960, 700], [1010, 700], [1000, 760], [970, 760]], { wash: '#8A5A44', ink: RP.ink, sw: .9 });
  for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * .38 + .06 * Math.sin(t * 1.1 + i); paint(ribbon([[985, 702], [985 + Math.cos(a) * 40, 702 + Math.sin(a) * 40], [985 + Math.cos(a) * 78, 700 + Math.sin(a) * 82]], 16, 3), { wash: '#4E7A52', ink: RP.ink, sw: .6 }); }
  // the screen's light on the wall and desk
  if (on > .01) { glow(SCRC[0], SCRC[1], 980, '#FFA21E', .5 * on * fl); glow(SCRC[0], GROUND + 40, 640, '#FF8A10', .35 * on * fl); }
  // desk
  boilSeed('desk');
  paint(rectPts(-160, GROUND + 50, W + 320, 760, 3), { wash: RP.woodDk, ink: null });
  paint(rectPts(-160, GROUND - 14, W + 320, 66, 3), { wash: RP.wood, ink: RP.ink, sw: 1 });
  inkLine([[-300, GROUND - 12], [W + 300, GROUND - 12]], 1, '#5A4238', 'inkfine', 0);
  // monitor: casing, bezel, chin, stand
  boilSeed('monitor');
  paint(rectPts(SCRC[0] - 70, SCR.y + SCR.h + 60, 140, 70, 2), { wash: RP.caseDk, ink: RP.ink, sw: 1 });
  paint(rrPts(SCR.x - 48, SCR.y - 52, SCR.w + 96, SCR.h + 140, 38, 2), { wash: RP.case, ink: RP.ink, sw: 1.4 });
  paint(rrPts(SCR.x + SCR.w + 6, SCR.y - 40, 36, SCR.h + 120, 16, 2), { wash: RP.caseDk, ink: null });
  paint(rrPts(SCR.x - 40, SCR.y - 46, SCR.w + 40, 18, 8, 1), { wash: RP.caseLt, ink: null });
  paint(rrPts(SCR.x - 16, SCR.y - 16, SCR.w + 32, SCR.h + 32, 22, 1), { wash: RP.bezel, ink: RP.ink, sw: 1 });
  for (let i = 0; i < 6; i++) inkLine([[SCR.x + 20 + i * 16, SCR.y + SCR.h + 46], [SCR.x + 20 + i * 16, SCR.y + SCR.h + 70]], .8, RP.caseDk, 'inkfine', 0);
  paint(ellPts(SCR.x + SCR.w - 20, SCR.y + SCR.h + 56, 7, 7, 12), { wash: on > .5 ? '#FFB43A' : '#5A3A1A', ink: null });
  if (on > .5) glow(SCR.x + SCR.w - 20, SCR.y + SCR.h + 56, 26, '#FFB43A', .8);
  paint(rectPts(SCR.x, SCR.y, SCR.w, SCR.h), { wash: '#050404', ink: null });   // the glass (main.js puts the CRT here)
  // keyboard and mug
  boilSeed('keyboard');
  paint(rrPts(200, GROUND - 46, 460, 42, 8, 2), { wash: '#6B6258', ink: RP.ink, sw: 1 });
  for (let r = 0; r < 2; r++) for (let k = 0; k < 13; k++) {
    const press = o.keys ? o.keys(r * 13 + k) : 0;
    paint(rectPts(214 + k * 34 + r * 10, GROUND - 40 + r * 17 + press * 3, 28, 13, 1), { wash: press ? '#A89C8E' : '#857A6E', ink: null });
  }
  paint(rrPts(700, GROUND - 92, 64, 82, 10, 2), { wash: '#C9562F', ink: RP.ink, sw: 1 });
  paint(ribbon([[764, GROUND - 76], [790, GROUND - 60], [764, GROUND - 34]], 12, 10), { wash: '#C9562F', ink: RP.ink, sw: .8 });
  inkLine([[SCRC[0] + 40, SCR.y + SCR.h + 130], [SCRC[0] + 180, GROUND - 4], [W + 100, GROUND - 6]], 1.1, RP.ink, 'ink', .6);
}

const eio2 = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
// ---------- the three room shots; times come from CUE (main.js) ----------
function roomA(t, lt, dur) {           // title + credit: out of the glass, Bit presents, turns to us, then back in
  const C = window.CUE, pull = ease(seg(lt, 0, 1.5)), back = easeIn(seg(t, C.A_in0, C.A_in1));
  const [cx, cy, z] = camMix(pull * (1 - back), 650, 880, 1.12);
  camBegin(cx + 6 * Math.sin(lt * .5), cy, z * (1 + .01 * lt));
  room(t);
  const mood = bitEmotions(t, [[C.a0, 'presenting', { lookX: -.8 }], [C.cred1 - .1, 'happy', { lookX: .2 }], [C.cred2, 'smug', { lookX: .3 }], [C.A_in0 - .35, 'curious', { lookX: -1 }]], { seed: 3 });
  const wave = t > C.cred1 && t < C.cred2 ? Math.sin((t - C.cred1) * TAU * 2.2) * .35 : 0;
  bit(BITX, GROUND, BITU, { ...mood, mouth: talkMouth(t, mood.mouth), aL: t < C.cred1 ? 1.15 + .08 * Math.sin(t * 3) : mood.aL, aR: t > C.cred1 && t < C.cred2 ? 1.1 + wave : mood.aR, view: t > C.A_in0 - .35 || t < C.cred1 ? 'q' : 'front', flip: t > C.A_in0 - .35 || t < C.cred1 });
  camEnd();
}
function roomB(t, lt, dur) {           // "o pulo do gato": a close look at Bit, then a whip back into the glass
  const C = window.CUE, out = easeOut(seg(lt, 0, .7)), whip = easeIn(seg(t, C.B_in0, C.B_in1));
  let [cx, cy, z] = camMix(out, BITX - 120, GROUND - 210, 2.3);
  if (whip > 0) { cx = lerp(cx, SCRC[0], whip); cy = lerp(cy, SCRC[1], whip); z = Math.exp(lerp(Math.log(z), Math.log(ZFILL), whip)); }
  const lean = ease(seg(t, C.rule1 + .5, C.rule1 + 1.2));
  camBegin(cx, cy + 20 * (1 - out), z * (1 + .03 * lean));
  room(t);
  const mood = bitEmotions(t, [[C.b0, 'thinking'], [C.rule1 + .35, 'suspicious', { lookX: -1 }], [C.rule2 + .2, 'curious', { lookX: -1, lookY: -.3 }]], { seed: 5 });
  bit(BITX, GROUND, BITU, { ...mood, mouth: talkMouth(t, mood.mouth), view: 'q', flip: true, rot: (mood.rot || 0) - .12 * lean, dx: (mood.dx || 0) - .8 * lean, smear: whip > .1 && whip < .9 ? .6 : 0 });
  camEnd();
}
function roomC(t, lt, dur) {           // the ending: out of the glass, worried, types the next target, turns to us; power off
  const C = window.CUE, pull = ease(seg(lt, 0, 1.6));
  const [cx, cy, z] = camMix(pull, 650, 880, 1.12);
  camBegin(cx + 4 * Math.sin(lt * .4), cy, z * (1 + .008 * lt));
  const offK = seg(t, C.off0, C.off0 + .6);
  const typing = t > C.type0 && t < C.type1;
  room(t, { screenOn: 1 - offK, keys: i => typing && hash(i * 7 + Math.floor(t * 9)) > .9 ? 1 : 0 });
  const walk = stroll(t, C.cta1 - .1, C.cta1 + .6, BITX, 740, BITU), back = stroll(t, C.type1, C.type1 + .55, 740, 820, BITU);
  const x = t < C.type1 ? walk.x : back.x;
  const mood = bitEmotions(t, [[C.c0, 'worried', { lookX: -1 }], [C.cta1 - .15, 'determined', { lookX: -1, lookY: .4 }], [C.type1, 'presenting', { lookX: .2 }], [C.cta2, 'happy']], { seed: 9 });
  const tap = typing ? Math.abs(Math.sin(t * TAU * 4.5)) : 0;
  const wave = t > C.cta2 ? Math.sin((t - C.cta2) * TAU * 2.4) * .4 : 0;
  bit(x, GROUND, BITU, { ...mood, mouth: talkMouth(t, mood.mouth), view: 'q', flip: t < C.type1 + .2,
    aL: typing ? -.7 + .35 * tap : t > C.type1 && t < C.cta2 ? 1.0 : mood.aL, aR: typing ? -.9 + .3 * (1 - tap) : t > C.cta2 ? 1.15 + wave : mood.aR,
    walk: (t < C.type1 ? walk.walk : back.walk), dy: (mood.dy || 0) + (t < C.type1 ? walk.dy : back.dy) });
  camEnd();
  if (offK > .5) paint(rectPts(-60, -60, W + 120, H + 120), { wash: '#06050A', washOp: 255 * ease(seg(t, C.off0 + .5, C.off0 + 1.3)), ink: null });
}
