// main.js: the frame at time t = terminal (ASCII → CRT) + the painted room around the glass (when the camera is
// outside it) + the LOG strip. window.render(t) is async (p5 redraws); everything is a pure function of t.
import { W, H, initTerm } from './term.js';
import { makeCRT } from './crt.js';
import { makeFilm } from './scenes.js';

const Q = new URLSearchParams(location.search);
const TM = await (await fetch('/timing.json')).json();
await document.fonts.load('40px VT323');
await initTerm();
const film = await makeFilm(TM);
window.CUE = film.C; window.VO_NOW = film.VO_NOW;
window.ROOM_SHOTS = [
  { a: film.C.A0, b: film.C.D0, fn: roomA },
  { a: film.C.B0, b: film.C.B_in1, fn: roomB },
  { a: film.C.C0, b: 1e9, fn: roomC },
];
while (!window.ready) await new Promise(r => setTimeout(r, 30));      // p5 setup (kit core.js)

const out = document.getElementById('c'), ox = out.getContext('2d');
const scene = document.createElement('canvas'); scene.width = W; scene.height = H;
const g = scene.getContext('2d');
const crtC = document.createElement('canvas'); crtC.width = W; crtC.height = H;
const crt = makeCRT(crtC);
const SH = 150, stripScene = document.createElement('canvas'); stripScene.width = W; stripScene.height = SH;
const gs = stripScene.getContext('2d');
const stripC = document.createElement('canvas'); stripC.width = W; stripC.height = SH;
const crtS = makeCRT(stripC);
const STRIP_Y = 1372;

function begin(ctx, w, h) { ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h); ctx.globalCompositeOperation = 'lighter'; }

window.render = async t => {
  const f = Math.round(t * 24);
  begin(g, W, H);
  const o = film.drawTerm(g, t);
  crt.render(scene, f, o);
  ox.globalCompositeOperation = 'source-over'; ox.globalAlpha = 1;
  if (window.roomActive(t)) {
    const { canvas, grain } = await window.paintRoom(t);
    ox.drawImage(canvas, 0, 0, W, H);
    const r = window.roomScreenRect();
    if (r) ox.drawImage(crtC, r[0], r[1], r[2], r[3]);
    ox.globalCompositeOperation = 'multiply'; ox.drawImage(grain, 0, 0); ox.globalCompositeOperation = 'source-over';
  } else ox.drawImage(crtC, 0, 0);
  if (!Q.has('nosub')) {
    begin(gs, W, SH); film.strip(gs, t);
    crtS.render(stripScene, f, { curv: 0, bezelOn: 0, corner: .15, refl: 0, glow: .45, halo: .15, expo: 1 - Math.min(1, (o.off || 0) * 1.6) });
    ox.drawImage(stripC, 0, STRIP_Y);
  }
};
window.DUR = film.DUR; window.EV = film.EV; window.SUBS = film.SUBS; window.BPM = film.BPM; window.CUES = film.C;
// contact sheet in the page: times → one JPEG
window.renderSheet = async (times, cols = 6, w = 270) => {
  const h = Math.round(w * H / W), rows = Math.ceil(times.length / cols), sc = document.createElement('canvas');
  sc.width = cols * w; sc.height = rows * h; const c = sc.getContext('2d');
  for (let i = 0; i < times.length; i++) {
    await window.render(times[i]);
    const x = (i % cols) * w, y = Math.floor(i / cols) * h;
    c.drawImage(out, x, y, w, h); c.fillStyle = 'rgba(0,0,0,.7)'; c.fillRect(x, y, 74, 22); c.fillStyle = '#fff'; c.font = '14px sans-serif'; c.fillText(times[i].toFixed(2) + 's', x + 5, y + 16);
  }
  return sc.toDataURL('image/jpeg', .88);
};
await window.render(+(Q.get('t') || 0));
window.READY = true;
if (Q.has('play')) { const t0 = performance.now(); const tick = async () => { await window.render(((performance.now() - t0) / 1000) % window.DUR); requestAnimationFrame(tick); }; tick(); }
