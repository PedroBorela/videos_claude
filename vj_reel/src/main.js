// Renderer: look shader at 360×640 → nearest upscale to 1080×1920 → bloom → CRT/VHS. window.seek(t) paints frame t.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { BPM, BEAT, FPS, BEATS, DUR, DROP, OUT, INTERNAL, PHRASES, LOOKS, beatAt, phraseAt } from './plan.js';
import { drawFigure } from './figure.js';
import { VERT, LOOK_FRAG, UPSCALE_FRAG, CRT_FRAG } from './shaders.js';

THREE.ColorManagement.enabled = false;              // every colour here is already sRGB; no conversions anywhere
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, preserveDrawingBuffer: true, antialias: false });
renderer.setPixelRatio(1); renderer.setSize(OUT.w, OUT.h, false);
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const quad = new THREE.PlaneGeometry(2, 2);

// subject + words are 2D canvases uploaded as textures every frame
const subjCv = document.createElement('canvas'); subjCv.width = INTERNAL.w * 2; subjCv.height = INTERNAL.h * 2;
const subjCtx = subjCv.getContext('2d');
const textCv = document.createElement('canvas'); textCv.width = INTERNAL.w; textCv.height = INTERNAL.h;
const textCtx = textCv.getContext('2d');
const tex = (cv, filter) => { const t = new THREE.CanvasTexture(cv); t.minFilter = t.magFilter = filter; t.generateMipmaps = false; t.colorSpace = THREE.NoColorSpace; return t; };
const subjTex = tex(subjCv, THREE.LinearFilter), textTex = tex(textCv, THREE.NearestFilter);

const lookMat = new THREE.ShaderMaterial({
  vertexShader: VERT, fragmentShader: LOOK_FRAG,
  uniforms: { tSubj: { value: subjTex }, uLook: { value: 1 }, uFrame: { value: 0 }, uTime: { value: 0 }, uPunch: { value: 0 }, uRes: { value: new THREE.Vector2(INTERNAL.w, INTERNAL.h) } },
});
const lookScene = new THREE.Scene(); lookScene.add(new THREE.Mesh(quad, lookMat));
const rt = new THREE.WebGLRenderTarget(INTERNAL.w, INTERNAL.h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, depthBuffer: false });

const upMat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: UPSCALE_FRAG, uniforms: { tSrc: { value: rt.texture }, uOut: { value: new THREE.Vector2(OUT.w, OUT.h) } } });
const upScene = new THREE.Scene(); upScene.add(new THREE.Mesh(quad, upMat));
const composer = new EffectComposer(renderer);
composer.setPixelRatio(1); composer.setSize(OUT.w, OUT.h);
composer.addPass(new RenderPass(upScene, cam));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(OUT.w / 2, OUT.h / 2), 0.65, 0.5, 0.72));
const crt = new ShaderPass({ uniforms: { tDiffuse: { value: null }, tText: { value: textTex }, uTextRes: { value: new THREE.Vector2(INTERNAL.w, INTERNAL.h) }, uAcc: { value: new THREE.Color() }, uOut: { value: new THREE.Vector2(OUT.w, OUT.h) }, uFrame: { value: 0 } }, vertexShader: VERT, fragmentShader: CRT_FRAG });
// word shadow colour per look (L01…L15)
const ACC = ['#0a0a0a', '#f02060', '#101828', '#20f0e0', '#101010', '#f02060', '#f02020', '#4050ff', '#e01020', '#f020c0', '#401010', '#f02060', '#2010c0', '#3a1a14', '#8010f0'];
crt.uniforms.tText.value = textTex;                 // ShaderPass clones uniform textures; point back at the live one
composer.addPass(crt);

// ---------- words ----------
const FONT = (px) => `400 ${px}px Anton`;
function drawWords(t, b) {
  const g = textCtx, ph = phraseAt(b);
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, INTERNAL.w, INTERNAL.h);
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
  let y = 74;
  ph.lines.forEach(([txt, beat, accent], i) => {
    g.font = FONT(100); const size = Math.min(54, Math.floor(((accent ? 324 : 300) / g.measureText(txt.toUpperCase()).width) * 100));
    y += size * 0.98;
    const age = t - beat * BEAT;
    if (age < -1e-6) return;
    // slam in: 1.6× → 1× over 3 frames with a little x jitter
    const k = Math.min(1, age / (3 / FPS)), sc = 1.6 - 0.6 * (1 - Math.pow(1 - k, 3));
    const jx = k < 1 ? (Math.sin((beat + 1) * 91.7) * 6) * (1 - k) : 0;
    g.save(); g.translate(180 + jx, y - size * 0.35); g.scale(sc, sc);
    g.font = FONT(size);
    g.strokeStyle = '#000'; g.lineWidth = 5; g.strokeText(txt.toUpperCase(), 0, size * 0.35);
    g.fillStyle = accent ? '#FFE94A' : '#FFFFFF'; g.fillText(txt.toUpperCase(), 0, size * 0.35);
    g.restore();
  });
}

function render(t) {
  t = Math.min(Math.max(t, 0), DUR - 1e-4);
  const i = Math.round(t * FPS), b = Math.min(BEATS - 1, beatAt(t)), ph = phraseAt(b);
  drawFigure(subjCtx, ph.pose, t, t - ph.from * BEAT);
  drawWords(t, b);
  subjTex.needsUpdate = true; textTex.needsUpdate = true;
  const sinceCut = i - Math.round(b * BEAT * FPS);
  lookMat.uniforms.uLook.value = LOOKS[b];
  lookMat.uniforms.uFrame.value = i;
  lookMat.uniforms.uTime.value = t;
  lookMat.uniforms.uPunch.value = sinceCut < 3 ? 1 - sinceCut / 3 : 0;
  renderer.setRenderTarget(rt); renderer.render(lookScene, cam); renderer.setRenderTarget(null);
  crt.uniforms.uFrame.value = i;
  crt.uniforms.uAcc.value.set(ACC[LOOKS[b] - 1]);
  composer.render();
}

window.PLAN = { BPM, BEAT, FPS, BEATS, DUR, DROP, PHRASES, LOOKS };
window.ready = (async () => {
  await document.fonts.load('400 40px Anton'); await document.fonts.ready;
  render(0);
  return true;
})();
window.seek = render;
if (location.search.includes('play')) {
  let t0 = null; const audio = new Audio('audio/track.wav');
  document.body.onclick = () => { audio.currentTime = 0; audio.play(); t0 = performance.now(); };
  const loop = () => { if (t0 !== null) render(((performance.now() - t0) / 1000) % DUR); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
