// main.js: loads timing + assets, builds the film, exposes window.render(t) (a pure function of t) for render.mjs.
import { W, H, FPS, loadGameplay, loadCam } from './kit.js';
import { makePost } from './post.js';
import { makeFilm } from './film.js';

const Q = new URLSearchParams(location.search);
window.NOSUB = Q.has('nosub');
const TM = await (await fetch('/timing.json')).json();
const img = src => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = src; });
await Promise.all(['600 40px "General Sans"', '700 40px "General Sans"', '400 40px "JetBrains Mono"', '700 40px "JetBrains Mono"'].map(f => document.fonts.load(f)));
const [icon, cover] = await Promise.all([img('/assets/icone.png'), img('/assets/capa_guia.jpg'), loadGameplay()]);
const CAM = {};
if (TM.source === 'voice') {
  CAM.takes = await (await fetch('/voice/takes.json')).json();
  for (const sg of CAM.takes) if (sg.video) CAM['f' + (sg.fala + 1)] = await loadCam(sg.fala + 1, sg.fala === 0 ? Math.min(sg.frames, 150) : sg.frames);
}
const film = makeFilm(TM, { icon, cover }, CAM);

const out = document.getElementById('c'), o = out.getContext('2d');
const base = document.createElement('canvas'); base.width = W; base.height = H;
const g = base.getContext('2d');
const post = makePost(W, H);
window.render = async t => { film.draw(g, o, t, post, Math.round(t * FPS)); };
window.DUR = film.DUR; window.EV = film.EV; window.SUBS = film.SUBS; window.BPM = film.BPM; window.CUES = film.CUES;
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
