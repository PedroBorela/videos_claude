// "Designer: só uma animaçãozinha. O dev, 3 semanas depois:" — 20 s showreel for pedroborela.dev.
// Every frame is a pure function of time: window.seek(t) paints frame t. No timers, no carried state,
// seeded noise only (mulberry32). Three.js scene → bloom → output → final pass (UI layer, CA, whip blur,
// colour swap, grain). Scene map in beats (132 BPM): 0 hook · 4 caption · 8 star · 12 globe · 16 bear ·
// 20 fire · 24 cube · 28 wall · 32 point cloud · 36 composite · 40 end card.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

const W = 1080, H = 1920, FPS = 60, DUR = 20;
// Controles do Estúdio (estudio.json → window.CONTROLES). Sem controle, vale o padrão.
const CTRL = window.CONTROLES || {};
const cv_ = (k, d) => (CTRL[k] === undefined || CTRL[k] === null || CTRL[k] === '' ? d : CTRL[k]);
const cb_ = (k, d) => (typeof CTRL[k] === 'boolean' ? CTRL[k] : d);
const lista_ = (k, d) => { const v = cv_(k, null); return v ? String(v).split(',').map((x) => x.trim()).filter(Boolean) : d; };
const BG = cv_('corFundo', '#030504'), AC = cv_('corDestaque', '#2EF56B'), SWAP = cv_('corTroca', '#FF4FB8');
const INK = '#F2F3F7', BRAND_DOT = cv_('corStatus', '#22C55E');
const TXT = {
  designer: cv_('nomeDesigner', 'Designer'),
  pedido: cv_('falaDesigner', 'faz só uma animaçãozinha?'),
  cap: [cv_('legenda1', 'O DEV,'), cv_('legenda2', '3 SEMANAS'), cv_('legenda3', 'DEPOIS:')],
  anel: cv_('anelEstrela', 'MOTION · 3D · WEB · DADOS · '),
  globo: cv_('anelGlobo', 'DO WEBHOOK AO PAINEL · '),
  fogo: [cv_('fogo1', 'FULL'), cv_('fogo2', 'STACK')],
  cubo: lista_('cubo', ['SITES', '3D', 'DADOS', 'MOTION']),
  fim: cv_('fimTitulo', 'pedroborela.dev'),
  fimLinha: cv_('fimLinha', 'Agenda aberta para novos projetos'),
  final: cv_('falaFinal', 'amei! só muda a cor?'),
};
const TROCA = cb_('trocaCor', true);

const BEATS = window.BEATS || { offset: 0, period: 60 / 132 };
const P = BEATS.period;
const B = (i) => BEATS.offset + i * P;
const TAU = Math.PI * 2;

// ---------- math ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, u) => a + (b - a) * u;
const ramp = (t, a, b) => clamp((t - a) / (b - a));
const E = {
  outExpo: (u) => (u >= 1 ? 1 : 1 - Math.pow(2, -10 * u)),
  inExpo: (u) => (u <= 0 ? 0 : Math.pow(2, 10 * u - 10)),
  outCubic: (u) => 1 - Math.pow(1 - u, 3),
  inCubic: (u) => u * u * u,
  inQuad: (u) => u * u,
  inOutCubic: (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2),
  inOutQuint: (u) => (u < 0.5 ? 16 * u ** 5 : 1 - Math.pow(-2 * u + 2, 5) / 2),
  outBack: (u, s = 1.70158) => 1 + (s + 1) * Math.pow(u - 1, 3) + s * Math.pow(u - 1, 2),
  inOutSine: (u) => -(Math.cos(Math.PI * u) - 1) / 2,
};
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = (n, s = 1) => mulberry32(Math.imul(n | 0, 2654435761) ^ Math.imul(s, 40503))();
const pulse = (t, at, k = 10) => (t >= at ? Math.exp(-(t - at) * k) : 0);
// damped spring settling from 1 to 0 after `at`
const spring = (t, at, f = 3.2, d = 7) => (t >= at ? Math.exp(-(t - at) * d) * Math.cos((t - at) * f * TAU) : 0);
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- renderer ----------
THREE.ColorManagement.enabled = true;
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.toneMapping = THREE.NoToneMapping;
const scene = new THREE.Scene();
scene.background = new THREE.Color(BG);
const camera = new THREE.PerspectiveCamera(40, W / H, 0.05, 500);
const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, rt);
composer.setPixelRatio(1);
composer.setSize(W, H);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.55, 0.38, 0.92);
composer.addPass(bloom);
composer.addPass(new OutputPass());

const srgb3 = (hex) => { const n = parseInt(String(hex).replace('#', ''), 16); return new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); };
const ui = document.createElement('canvas'); ui.width = W; ui.height = H;
const uctx = ui.getContext('2d');
const uiTex = new THREE.CanvasTexture(ui);
uiTex.minFilter = THREE.LinearFilter; uiTex.generateMipmaps = false;
const FIN = new ShaderPass({
  uniforms: {
    tDiffuse: { value: null }, tUI: { value: uiTex }, uCA: { value: 0 }, uFlash: { value: 0 }, uSwap: { value: 0 },
    uSwapCol: { value: srgb3(SWAP) }, uFrame: { value: 0 }, uGrain: { value: 0.07 }, uVig: { value: 0.55 }, uBlur: { value: new THREE.Vector2() },
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse, tUI; uniform float uCA, uFlash, uSwap, uFrame, uGrain, uVig; uniform vec2 uBlur; uniform vec3 uSwapCol;
    varying vec2 vUv;
    float hash(vec2 p){ p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
    vec3 rgb2hsv(vec3 c){ vec4 K = vec4(0., -1./3., 2./3., -1.); vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g));
      vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r)); float d = q.x - min(q.w, q.y); float e = 1.0e-10;
      return vec3(abs(q.z + (q.w - q.y) / (6. * d + e)), d / (q.x + e), q.x); }
    vec3 hsv2rgb(vec3 c){ vec4 K = vec4(1., 2./3., 1./3., 3.); vec3 p = abs(fract(c.xxx + K.xyz) * 6. - K.www); return c.z * mix(K.xxx, clamp(p - K.xxx, 0., 1.), c.y); }
    vec3 samp(vec2 uv){ vec2 d = (uv - 0.5) * uCA; return vec3(texture2D(tDiffuse, uv + d).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - d).b); }
    void main(){
      vec3 col;
      if (length(uBlur) > 0.0005) { col = vec3(0.); for (int i = 0; i < 16; i++) { float f = float(i) / 15. - 0.5; col += samp(vUv + uBlur * f); } col /= 16.; }
      else col = samp(vUv);
      vec4 u = texture2D(tUI, vUv);
      col = mix(col, u.rgb, u.a);
      if (uSwap > 0.) {
        vec3 h = rgb2hsv(col);
        float g = smoothstep(0.17, 0.24, h.x) * (1. - smoothstep(0.50, 0.58, h.x)) * smoothstep(0.10, 0.28, h.y);
        vec3 hs = rgb2hsv(uSwapCol);
        col = mix(col, hsv2rgb(vec3(hs.x, max(h.y, hs.y * 0.9), h.z)), g * uSwap);
      }
      col += uFlash;
      col += (hash(vUv * vec2(1080., 1920.) + fract(uFrame * 0.6180339) * 97.) - 0.5) * uGrain;
      float v = smoothstep(1.2, 0.3, length((vUv - 0.5) * vec2(0.9, 1.0)));
      col *= mix(1.0, v, uVig);
      gl_FragColor = vec4(col, 1.0);
    }`,
});
composer.addPass(FIN);
FIN.uniforms.tUI.value = uiTex; // ShaderPass clones uniforms: re-attach the live canvas texture

// ---------- environment for chrome ----------
function makeEnv() {
  const s = new THREE.Scene();
  s.background = new THREE.Color(0x000000);
  const panel = (w, h, pos, col, k) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 0, 0); s.add(m);
  };
  panel(7, 2.2, [0, 7, 2], '#ffffff', 9);
  panel(1.2, 9, [-7, 0, 1], '#ffffff', 5);
  panel(1.2, 9, [7, 1, -1], '#e8fff0', 4);
  panel(10, 3, [0, -7, 0], AC, 2.4);
  panel(4, 4, [0, 0, -8], '#ffffff', 2.5);
  panel(2.2, 2.2, [3.5, 3.5, 7], '#ffffff', 10);
  panel(6, 1, [-3, -2, 7], AC, 3);
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(s, 0.015).texture;
  pm.dispose();
  return tex;
}
const ENV = makeEnv();

// ---------- canvas helpers ----------
const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const font = (c, w, px, fam = 'GS') => { c.font = `${w} ${px}px ${fam}`; };
function fitPx(c, s, w, fam, maxW, maxPx, ls = 0) {
  font(c, w, 100, fam); c.letterSpacing = `${ls * 100}px`;
  const px = Math.min(maxPx, (100 * maxW) / c.measureText(s).width);
  c.letterSpacing = '0px';
  return px;
}
function canvasTex(c, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
function roundRect(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
// wrap text into ≤ maxLines lines that fit maxW, returning the largest font size that works
function wrapFit(c, text, w, fam, maxW, maxPx, minPx, maxLines) {
  const words = String(text).split(/\s+/);
  for (let px = maxPx; px >= minPx; px -= 2) {
    font(c, w, px, fam);
    const lines = []; let cur = '';
    for (const wd of words) {
      const tryS = cur ? cur + ' ' + wd : wd;
      if (c.measureText(tryS).width <= maxW) cur = tryS; else { if (cur) lines.push(cur); cur = wd; }
    }
    if (cur) lines.push(cur);
    if (lines.length <= maxLines && lines.every((l) => c.measureText(l).width <= maxW)) return { px, lines };
  }
  font(c, w, minPx, fam);
  return { px: minPx, lines: [text] };
}

// band texture: text repeated so it wraps seamlessly around a cylinder
function bandTex(text, reps, col, hpx = 256) {
  const c = mkCanvas(4096, hpx), x = c.getContext('2d');
  const s = String(text).repeat(reps);
  const px = Math.min(hpx * 0.78, fitPx(x, s, 700, 'GS', 4096, 1000, -0.01));
  font(x, 700, px, 'GS'); x.letterSpacing = `${-px * 0.01}px`;
  const sw = x.measureText(s).width;
  x.save(); x.scale(4096 / sw, 1);
  x.fillStyle = col; x.textBaseline = 'middle';
  x.fillText(s, 0, hpx * 0.54);
  x.restore();
  const t = canvasTex(c); t.wrapS = THREE.RepeatWrapping;
  return t;
}
function wordTex(word, col = INK, hpx = 400, w = 700) {
  const m = mkCanvas(10, 10).getContext('2d'); font(m, w, hpx, 'GS'); m.letterSpacing = `${-hpx * 0.03}px`;
  const tw = Math.ceil(m.measureText(word).width + hpx * 0.2);
  const c = mkCanvas(tw, Math.ceil(hpx * 1.05)), x = c.getContext('2d');
  font(x, w, hpx, 'GS'); x.letterSpacing = `${-hpx * 0.03}px`; x.fillStyle = col; x.textBaseline = 'alphabetic';
  x.fillText(word, hpx * 0.1, hpx * 0.86);
  return { tex: canvasTex(c), aspect: c.width / c.height };
}

// ---------- assets ----------
const loader = new THREE.TextureLoader();
const IMG = {};
async function loadAll() {
  const names = ['bear', 'star_chrome', 'char', 'bear_sky', 'globe_px', 'flame', 'star_flat', 'mood_0', 'mood_1', 'mood_2', 'mood_3', 'mood_4', 'mood_5'];
  await Promise.all(names.map(async (n) => {
    const t = await loader.loadAsync(`assets/${n}.png`);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    IMG[n] = t;
  }));
}
function pixels(img, w, h) {
  const c = mkCanvas(w, h), x = c.getContext('2d');
  x.drawImage(img, 0, 0, w, h);
  return x.getImageData(0, 0, w, h).data;
}

// =====================================================================================
// OBJECTS
// =====================================================================================
const root = {};
const S = (name, o) => { root[name] = o; scene.add(o); o.visible = false; return o; };

// --- star dust (global, gives every camera move parallax) ---
const DUST_VS = /* glsl */`
  attribute float aSize; attribute float aSeed; attribute vec3 aCol;
  uniform float uT, uScale; varying vec3 vCol; varying float vA;
  void main(){
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    float tw = 0.55 + 0.45 * sin(uT * (1.5 + aSeed * 4.0) + aSeed * 40.0);
    gl_PointSize = clamp(aSize * uScale / -mv.z, 1.0, 9.0);
    vCol = aCol * tw; vA = tw;
    gl_Position = projectionMatrix * mv;
  }`;
const DUST_FS = /* glsl */`
  varying vec3 vCol; varying float vA;
  void main(){ vec2 d = gl_PointCoord - 0.5; float r = length(d); if (r > 0.5) discard; gl_FragColor = vec4(vCol * smoothstep(0.5, 0.1, r), 1.0); }`;
function dustCloud(n, seed, rmin, rmax, cols, sizeK, flat = 1) {
  const rng = mulberry32(seed);
  const pos = new Float32Array(n * 3), size = new Float32Array(n), sd = new Float32Array(n), col = new Float32Array(n * 3);
  const C = cols.map((c) => new THREE.Color(c));
  for (let i = 0; i < n; i++) {
    const u = rng() * 2 - 1, th = rng() * TAU, r = rmin + (rmax - rmin) * Math.pow(rng(), 0.7);
    const s = Math.sqrt(1 - u * u);
    pos.set([r * s * Math.cos(th), r * u * flat, r * s * Math.sin(th)], i * 3);
    size[i] = sizeK * (0.4 + Math.pow(rng(), 3) * 2.2);
    sd[i] = rng();
    const c = C[Math.floor(rng() * C.length)], k = 0.35 + rng() * 0.9;
    col.set([c.r * k, c.g * k, c.b * k], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  g.setAttribute('aSeed', new THREE.BufferAttribute(sd, 1));
  g.setAttribute('aCol', new THREE.BufferAttribute(col, 3));
  const m = new THREE.ShaderMaterial({ vertexShader: DUST_VS, fragmentShader: DUST_FS, uniforms: { uT: { value: 0 }, uScale: { value: 60 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  return new THREE.Points(g, m);
}

// --- chrome star: param surface that morphs sphere (k=0) → 4-point star (k=1) ---
const SU = 192, SV = 96;
function starGeometry() {
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array((SU + 1) * (SV + 1) * 3);
  const idx = [];
  for (let j = 0; j < SV; j++) for (let i = 0; i < SU; i++) {
    const a = j * (SU + 1) + i, b = a + 1, c = a + SU + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  g.setIndex(idx);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.userData.k = -1;
  return g;
}
function setStar(g, k) {
  k = clamp(k);
  if (Math.abs(g.userData.k - k) < 1e-4) return;
  g.userData.k = k;
  const pos = g.attributes.position.array;
  const e = 2.5, AX = 1.45, AY = 2.15, T = 0.52, R0 = 0.9;
  for (let j = 0; j <= SV; j++) {
    const v = -Math.PI / 2 + (Math.PI * j) / SV, cv = Math.cos(v), sv = Math.sin(v);
    for (let i = 0; i <= SU; i++) {
      const u = (TAU * i) / SU, cu = Math.cos(u), su = Math.sin(u);
      const ax = Math.sign(cu) * Math.pow(Math.abs(cu), e), ay = Math.sign(su) * Math.pow(Math.abs(su), e);
      const tx = AX * ax, ty = AY * ay;
      const r = Math.hypot(tx / AX, ty / AY);
      const wz = 1 - 0.93 * Math.pow(clamp(r), 1.3);
      const px = tx * cv, py = ty * cv, pz = T * sv * (wz + (1 - wz) * sv * sv);
      const o = (j * (SU + 1) + i) * 3;
      pos[o] = lerp(R0 * cv * cu, px, k); pos[o + 1] = lerp(R0 * cv * su, py, k); pos[o + 2] = lerp(R0 * sv, pz, k);
    }
  }
  g.attributes.position.needsUpdate = true;
  g.computeVertexNormals();
  g.computeBoundingSphere();
}
const chromeMat = () => new THREE.MeshPhysicalMaterial({ color: new THREE.Color(AC), metalness: 1, roughness: 0.13, envMap: ENV, envMapIntensity: 1.15, clearcoat: 1, clearcoatRoughness: 0.06, iridescence: 0.35, iridescenceIOR: 1.6 });
const STAR_COL = new THREE.Color(AC), GREY = new THREE.Color('#8d8f9a');
function makeStar() {
  const g = starGeometry(); setStar(g, 1);
  const m = new THREE.Mesh(g, chromeMat());
  const grp = new THREE.Group(); grp.add(m); grp.userData.mesh = m;
  return grp;
}
function styleStar(st, k, chrome) {
  setStar(st.userData.mesh.geometry, k);
  const m = st.userData.mesh.material;
  m.color.copy(GREY).lerp(STAR_COL, chrome);
  m.metalness = lerp(0.0, 1, chrome); m.roughness = lerp(0.85, 0.13, chrome);
  m.clearcoat = chrome; m.iridescence = 0.35 * chrome; m.envMapIntensity = lerp(0.6, 1.15, chrome);
}

// --- glowing tube rings with draw-on (index ordered along the ring so drawRange = arc) ---
function ringGeo(R, r, seg, rs = 6) {
  const pos = [], nor = [], idx = [];
  for (let i = 0; i <= seg; i++) {
    const a = (i / seg) * TAU, cx = Math.cos(a), sz = Math.sin(a);
    for (let j = 0; j < rs; j++) {
      const b = (j / rs) * TAU, nx = Math.cos(b) * cx, ny = Math.sin(b), nz = Math.cos(b) * sz;
      pos.push(cx * R + nx * r, ny * r, sz * R + nz * r); nor.push(nx, ny, nz);
    }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < rs; j++) {
    const a = i * rs + j, b = i * rs + ((j + 1) % rs), c = a + rs, d = b + rs;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  g.userData.n = idx.length;
  return g;
}
const LINE_VS = /* glsl */`
  varying vec3 vW; varying vec3 vN;
  void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const LINE_FS = /* glsl */`
  uniform vec3 uCol, uC; uniform float uI;
  varying vec3 vW;
  void main(){
    vec3 n = normalize(vW - uC), v = normalize(cameraPosition - vW);
    float f = mix(0.22, 1.0, smoothstep(-0.25, 0.35, dot(n, v)));
    gl_FragColor = vec4(uCol * uI * f, 1.0);
  }`;
const lineMat = (col, I) => new THREE.ShaderMaterial({ vertexShader: LINE_VS, fragmentShader: LINE_FS, uniforms: { uCol: { value: new THREE.Color(col) }, uC: { value: new THREE.Vector3() }, uI: { value: I } } });

// --- comet: head + trail along a ring in the parent's local XZ plane ---
function makeComet(n = 180, col = '#d8ffe4') {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const size = new Float32Array(n), sd = new Float32Array(n), cc = new Float32Array(n * 3);
  const c = new THREE.Color(col), a = new THREE.Color(AC);
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1); size[i] = lerp(60, 8, Math.pow(u, 0.5)); sd[i] = 0.5;
    const k = lerp(1.6, 0.12, u); const m = c.clone().lerp(a, Math.min(1, u * 2.5));
    cc.set([m.r * k, m.g * k, m.b * k], i * 3);
  }
  g.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  g.setAttribute('aSeed', new THREE.BufferAttribute(sd, 1));
  g.setAttribute('aCol', new THREE.BufferAttribute(cc, 3));
  const m = new THREE.ShaderMaterial({ vertexShader: DUST_VS.replace('clamp(aSize * uScale / -mv.z, 1.0, 9.0)', 'clamp(aSize * uScale / -mv.z, 1.0, 60.0)').replace('0.55 + 0.45 * sin', '1.0 + 0.0 * sin'), fragmentShader: DUST_FS, uniforms: { uT: { value: 0 }, uScale: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const p = new THREE.Points(g, m); p.frustumCulled = false;
  return p;
}
function placeComet(cm, R, th, span = 1.1, y = 0) {
  const a = cm.geometry.attributes.position.array, n = a.length / 3;
  for (let i = 0; i < n; i++) { const q = th - (i / (n - 1)) * span; a.set([Math.cos(q) * R, y, Math.sin(q) * R], i * 3); }
  cm.geometry.attributes.position.needsUpdate = true;
}

// --- text band around a cylinder (front bright, back dim) ---
function makeBand(text, reps, R, h, col = INK) {
  const tex = bandTex(text, reps, col);
  const grp = new THREE.Group();
  const geo = new THREE.CylinderGeometry(R, R, h, 160, 1, true);
  const front = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.FrontSide, depthWrite: false }));
  const backTex = tex.clone(); backTex.needsUpdate = true;
  const back = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: backTex, transparent: true, side: THREE.BackSide, depthWrite: false, opacity: 0.28, color: new THREE.Color(AC) }));
  back.renderOrder = -1;
  grp.add(back, front);
  grp.userData = { tex, backTex };
  return grp;
}
const scrollBand = (b, x) => { b.userData.tex.offset.x = x; b.userData.backTex.offset.x = x; };

// --- the bear: cut-out stacked into a slab so it shows thickness when it turns ---
function makeBear(h = 3.6) {
  const t = IMG.bear, asp = t.image.width / t.image.height;
  const grp = new THREE.Group(), inner = new THREE.Group();
  const geo = new THREE.PlaneGeometry(h * asp, h); geo.translate(0, h / 2, 0);
  const L = 12;
  for (let i = 0; i < L; i++) {
    const front = i === L - 1;
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide, color: front ? new THREE.Color(0.93, 0.93, 0.93) : new THREE.Color(0.2 + i * 0.012, 0.21 + i * 0.012, 0.22 + i * 0.012) }));
    m.position.z = (i - L + 1) * 0.014;
    inner.add(m);
  }
  grp.add(inner); grp.userData.inner = inner;
  return grp;
}

// --- flames: keyed riso flame on wobbling cards ---
const FLAME_VS = /* glsl */`
  uniform float uT, uRise, uSeed; varying vec2 vUv;
  void main(){
    vUv = uv; vec3 p = position;
    float y = uv.y;
    p.x += sin(y * 5.0 + uT * 7.0 + uSeed * 10.0) * 0.14 * y + sin(y * 11.0 - uT * 11.0 + uSeed) * 0.05 * y;
    p.y *= uRise; p.x *= mix(0.6, 1.0, uRise);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }`;
const FLAME_FS = /* glsl */`
  uniform sampler2D map; uniform float uI; varying vec2 vUv;
  void main(){ vec4 c = texture2D(map, vUv); if (c.a < 0.08) discard; gl_FragColor = vec4(c.rgb * uI, c.a); }`;
function makeFlame(h, seed) {
  const t = IMG.flame, asp = t.image.width / t.image.height;
  const geo = new THREE.PlaneGeometry(h * asp, h, 8, 24); geo.translate(0, h / 2, 0);
  const m = new THREE.ShaderMaterial({ vertexShader: FLAME_VS, fragmentShader: FLAME_FS, uniforms: { map: { value: t }, uT: { value: 0 }, uRise: { value: 1 }, uSeed: { value: seed }, uI: { value: 1 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  return new THREE.Mesh(geo, m);
}

// --- dev panels for the wall (do webhook ao painel) ---
function devPanel(kind) {
  const c = mkCanvas(640, 840), x = c.getContext('2d');
  x.fillStyle = '#0B0E0C'; x.fillRect(0, 0, 640, 840);
  x.strokeStyle = 'rgba(242,243,247,0.14)'; x.lineWidth = 2; x.strokeRect(24, 24, 592, 792);
  const mono = (s, px, y, col = INK, xx = 56, w = 400) => { font(x, w, px, 'JB'); x.fillStyle = col; x.fillText(s, xx, y); };
  const rng = mulberry32(kind.length * 31);
  if (kind === 'painel') {
    mono('vendas · hoje', 30, 100, 'rgba(242,243,247,0.6)');
    font(x, 700, 96, 'GS'); x.fillStyle = INK; x.fillText('R$ 12.480', 52, 210);
    mono('+18% vs ontem', 30, 258, AC);
    x.strokeStyle = AC; x.lineWidth = 7; x.lineJoin = 'round'; x.beginPath();
    let v = 0.3; for (let i = 0; i <= 12; i++) { v = clamp(v + (rng() - 0.35) * 0.22, 0.05, 0.95); const px = 56 + i * 44, py = 560 - v * 240; i ? x.lineTo(px, py) : x.moveTo(px, py); }
    x.stroke();
    for (let i = 0; i < 8; i++) { const hh = 40 + rng() * 120; x.fillStyle = i === 5 ? AC : 'rgba(242,243,247,0.22)'; x.fillRect(56 + i * 66, 780 - hh, 44, hh); }
  } else if (kind === 'webhook') {
    const L = [['POST /api/webhook', INK], ['{', 'rgba(242,243,247,0.5)'], ['  "pedido": 3051,', INK], ['  "status": "pago",', INK], ['  "total": 219.90', INK], ['}', 'rgba(242,243,247,0.5)'], ['', INK], ['→ 200 OK  12ms', AC], ['→ fila: notificar', 'rgba(242,243,247,0.6)'], ['→ painel atualizado', 'rgba(242,243,247,0.6)']];
    L.forEach(([s, col], i) => mono(s, 34, 110 + i * 62, col, 56, i === 0 ? 500 : 400));
  } else if (kind === 'banco') {
    mono('select * from pedidos', 30, 100, AC, 56, 500);
    const rows = [['id', 'cliente', 'total'], ['3051', 'ana', '219,90'], ['3050', 'joão', '84,00'], ['3049', 'lia', '312,40'], ['3048', 'rui', '57,50'], ['3047', 'bia', '140,00'], ['3046', 'téo', '96,30']];
    rows.forEach((r, i) => { const y = 190 + i * 88; if (i) { x.fillStyle = 'rgba(242,243,247,0.06)'; x.fillRect(48, y - 54, 544, 76); } r.forEach((s, j) => mono(s, 32, y, i ? INK : 'rgba(242,243,247,0.5)', 64 + j * 180)); });
  } else {
    x.fillStyle = '#0E0E10'; x.fillRect(24, 24, 592, 792);
    x.fillStyle = 'rgba(214,217,233,0.12)'; x.fillRect(24, 24, 592, 56);
    [0, 1, 2].forEach((i) => { x.fillStyle = 'rgba(214,217,233,0.35)'; x.beginPath(); x.arc(56 + i * 28, 52, 8, 0, TAU); x.fill(); });
    mono('pedroborela.dev', 24, 60, 'rgba(214,217,233,0.7)', 150);
    const gr = x.createRadialGradient(400, 330, 20, 330, 360, 210);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.35, '#b9c2ff'); gr.addColorStop(0.7, '#3b3f63'); gr.addColorStop(1, 'rgba(14,14,16,0)');
    x.fillStyle = gr; x.beginPath(); x.arc(330, 360, 210, 0, TAU); x.fill();
    font(x, 600, 50, 'GS'); x.fillStyle = '#D6D9E9';
    ['Do banco de dados', 'à última', 'micro-interação'].forEach((s, i) => x.fillText(s, 56, 640 + i * 58));
    x.fillStyle = BRAND_DOT; x.beginPath(); x.arc(64, 800 - 22, 9, 0, TAU); x.fill();
  }
  return canvasTex(c);
}

// --- cube face ---
function cubeFace(word, i, n, rot = 0) {
  const c = mkCanvas(1024, 1024), x = c.getContext('2d');
  x.translate(512, 512); x.rotate(rot); x.translate(-512, -512);
  x.fillStyle = '#060807'; x.fillRect(0, 0, 1024, 1024);
  x.strokeStyle = AC; x.lineWidth = 22; x.strokeRect(11, 11, 1002, 1002);
  const px = fitPx(x, word, 700, 'GS', 820, 420, -0.03);
  font(x, 700, px, 'GS'); x.letterSpacing = `${-px * 0.03}px`; x.fillStyle = INK; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(word, 512, 530);
  x.letterSpacing = '0px'; font(x, 500, 40, 'JB'); x.fillStyle = AC; x.textAlign = 'left';
  x.fillText(`0${i + 1}/0${n}`, 70, 940);
  return canvasTex(c);
}

// =====================================================================================
let ART, artTex, artCtx, PIVOT, STAR, RING, RING_COMETS, BAND1, GLOBE, PARALLELS = [], MERIDIANS = [], EQ_BAND, EQ_COMET, GDUST, BEAR, FLAMES = [], FULL, STACK, SPARKS = [], CUBE, WALL, PANELS = [], CLOUD, DUST, ENDSTAR;
const G = v3(0, 0.6, -1.5), GR = 3;
const BEAR_POS = v3(0, -1.75, 1.6), BEAR_H = 3.6;
const FLAME_SPOTS = [[-1.9, 0.1, 4.4, -0.2], [1.85, -0.1, 4.8, 0.15], [-0.85, 2.3, 3.2, 0.1], [0.95, 2.5, 3.4, -0.1], [0.05, -0.9, 5.8, 0], [-2.9, -1.6, 4.0, 0.2], [3.0, -1.7, 3.8, -0.2]];

function build() {
  DUST = dustCloud(5200, 7, 9, 80, ['#ffffff', '#dfffe8', AC, AC], 2.2);
  DUST.frustumCulled = false; scene.add(DUST);

  // hook artboard (2D canvas painted every frame of the hook)
  const ac = mkCanvas(1080, 1920); artCtx = ac.getContext('2d'); artTex = canvasTex(ac);
  ART = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 8), new THREE.MeshBasicMaterial({ map: artTex, color: new THREE.Color(0.86, 0.86, 0.86) }));
  ART.position.y = 4;
  PIVOT = S('pivot', new THREE.Group()); PIVOT.add(ART); PIVOT.position.y = -4;

  STAR = S('star', makeStar());
  RING = S('ring', new THREE.Group());
  const ringMesh = new THREE.Mesh(ringGeo(2.75, 0.026, 360, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(AC).multiplyScalar(1.5) }));
  const ringMesh2 = new THREE.Mesh(ringGeo(2.92, 0.008, 360, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(AC).multiplyScalar(1.2) }));
  RING.add(ringMesh, ringMesh2);
  RING_COMETS = [0, 1, 2].map(() => { const c = makeComet(); RING.add(c); return c; });
  BAND1 = S('band1', makeBand(TXT.anel, 2, 2.15, 0.42));

  GLOBE = S('globe', new THREE.Group());
  GLOBE.position.copy(G);
  const gl = new THREE.Group(); GLOBE.add(gl); GLOBE.userData.lines = gl;
  for (let i = -3; i <= 3; i++) {
    const lat = (i * Math.PI) / 8, m = new THREE.Mesh(ringGeo(GR * Math.cos(lat), 0.014, 220, 5), lineMat(AC, i === 0 ? 2.2 : 1.35));
    m.position.y = GR * Math.sin(lat); gl.add(m); PARALLELS.push(m);
  }
  for (let j = 0; j < 8; j++) {
    const m = new THREE.Mesh(ringGeo(GR, 0.014, 260, 5), lineMat(AC, 1.35));
    m.rotation.x = Math.PI / 2; const piv = new THREE.Group(); piv.rotation.y = (j * Math.PI) / 8; piv.add(m); gl.add(piv); MERIDIANS.push(m);
  }
  EQ_COMET = makeComet(220); GLOBE.add(EQ_COMET);
  EQ_BAND = makeBand(TXT.globo, 2, GR + 0.5, 0.62); GLOBE.add(EQ_BAND);
  GDUST = dustCloud(2600, 21, GR * 0.98, GR * 1.5, [AC, AC, '#ffffff', '#b8ffc9'], 1.0);
  GDUST.material.uniforms.uScale.value = 26; GLOBE.add(GDUST);

  BEAR = S('bear', makeBear(BEAR_H));
  const fl = S('flames', new THREE.Group());
  FLAME_SPOTS.forEach(([x, z, h, rz], i) => { const f = makeFlame(h, i * 1.7); f.position.set(x, BEAR_POS.y - 0.9, BEAR_POS.z + z - 0.6); f.rotation.z = rz; f.renderOrder = z < 0 ? -2 : 2; fl.add(f); FLAMES.push(f); });
  // pink sparkles (4-point)
  const sc = mkCanvas(256, 256), sx = sc.getContext('2d');
  sx.translate(128, 128); sx.fillStyle = '#ffb3e6';
  sx.beginPath(); for (let k = 0; k < 4; k++) { const a = (k * TAU) / 4; sx.quadraticCurveTo(0, 0, Math.cos(a) * 120, Math.sin(a) * 120); sx.quadraticCurveTo(0, 0, Math.cos(a + TAU / 8) * 0, Math.sin(a + TAU / 8) * 0); }
  sx.fill();
  sx.beginPath(); for (let k = 0; k < 4; k++) { const a = (k * TAU) / 4, b = a + TAU / 4; sx.lineTo(Math.cos(a) * 124, Math.sin(a) * 124); sx.lineTo(Math.cos((a + b) / 2) * 14, Math.sin((a + b) / 2) * 14); } sx.closePath(); sx.fill();
  const sparkTex = canvasTex(sc);
  for (let i = 0; i < 14; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex, color: new THREE.Color(1.6, 1.25, 1.5), depthWrite: false }));
    fl.add(sp); SPARKS.push(sp);
  }
  const wf = wordTex(TXT.fogo[0], INK), ws = wordTex(TXT.fogo[1], AC);
  FULL = S('full', new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2 / wf.aspect), new THREE.MeshBasicMaterial({ map: wf.tex, transparent: true, depthWrite: false })));
  STACK = S('stack', new THREE.Mesh(new THREE.PlaneGeometry(2.5, 2.5 / ws.aspect), new THREE.MeshBasicMaterial({ map: ws.tex, transparent: true, depthWrite: false })));
  FULL.renderOrder = -3; STACK.renderOrder = 5;

  // cube: face order px, nx, py, ny, pz, nz — the 4 words land on pz, py, px, nz (see cubeQ)
  const words = TXT.cubo.slice(0, 4); while (words.length < 4) words.push('');
  const faceMats = new Array(6).fill(0).map(() => new THREE.MeshBasicMaterial({ color: '#060807' }));
  [4, 2, 0, 5].forEach((fi, k) => { faceMats[fi] = new THREE.MeshBasicMaterial({ map: cubeFace(words[k], k, 4, k >= 2 ? Math.PI / 2 : 0) }); });
  CUBE = S('cube', new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.2, 3.2), faceMats));
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(CUBE.geometry), new THREE.LineBasicMaterial({ color: new THREE.Color(AC).multiplyScalar(2) }));
  CUBE.add(edges);

  // wall: inward cylinder of panels, each a two-sided card that flips
  WALL = S('wall', new THREE.Group());
  const cover = (tex, asp) => { const t = tex.clone(); t.needsUpdate = true; const ia = tex.image.width / tex.image.height; if (ia > asp) { t.repeat.set(asp / ia, 1); t.offset.set((1 - asp / ia) / 2, 0); } else { t.repeat.set(1, ia / asp); t.offset.set(0, (1 - ia / asp) / 2); } return t; };
  const PW = 3.25, PH = 4.3, asp = PW / PH;
  const pool = ['mood_0', 'char', 'mood_2', 'bear_sky', 'mood_4', 'mood_1', 'globe_px', 'mood_3', 'mood_5', 'star_chrome'].map((n) => cover(IMG[n], asp));
  ['painel', 'webhook', 'banco', 'site'].forEach((k) => pool.push(devPanel(k)));
  const geo = new THREE.PlaneGeometry(PW, PH);
  for (let r = 0; r < 3; r++) for (let cI = 0; cI < 12; cI++) {
    const a = (cI / 12) * TAU, y = (r - 1) * (PH + 0.3);
    const piv = new THREE.Group(); piv.position.set(Math.sin(a) * 7, y, Math.cos(a) * 7);
    const ia = (r * 5 + cI * 3) % pool.length, ib = (r * 7 + cI * 5 + 3) % pool.length;
    const f = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: pool[ia], color: new THREE.Color(0.9, 0.9, 0.9) }));
    const b = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: pool[ib], color: new THREE.Color(0.9, 0.9, 0.9) })); b.rotation.y = Math.PI;
    piv.add(f, b); WALL.add(piv); PANELS.push({ piv, r, c: cI, y });
  }

  // point cloud: character relief → bear → end title
  CLOUD = S('cloud', buildCloud());
  ENDSTAR = S('endstar', makeStar());
}

const CLOUD_N = 26000;
const CLOUD_VS = /* glsl */`
  attribute vec3 aB; attribute vec3 aC; attribute vec3 cA; attribute vec3 cB; attribute float aSeed;
  uniform float uAB, uC, uSize, uT, uScatter; uniform vec3 uColC;
  varying vec3 vCol;
  void main(){
    float d = clamp(uAB * 1.5 - aSeed * 0.5, 0., 1.); float m = d * d * (3. - 2. * d);
    vec3 p = mix(position, aB, m); vec3 col = mix(cA, cB, m);
    float sc = sin(3.14159 * m) + uScatter;
    p += vec3(sin(aSeed * 91.7 + uT * 1.3), cos(aSeed * 53.1 + uT * 1.7), sin(aSeed * 27.3 + uT)) * 1.9 * sc;
    float dc = clamp(uC * 1.6 - aSeed * 0.6, 0., 1.); float mc = 1. - pow(1. - dc, 4.);
    p = mix(p, aC, mc); col = mix(col, uColC, mc);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = clamp(uSize / -mv.z, 1.0, 14.0);
    vCol = col; gl_Position = projectionMatrix * mv;
  }`;
const CLOUD_FS = /* glsl */`varying vec3 vCol; void main(){ gl_FragColor = vec4(vCol, 1.0); }`;
function buildCloud() {
  const rng = mulberry32(4242);
  const lin = (c) => Math.pow(c / 255, 2.2);
  // character: square image → relief by luminance
  const cw = 200, cp = pixels(IMG.char.image, cw, cw);
  const A = [], CA = [];
  while (A.length < CLOUD_N * 3) {
    const x = rng() * cw, y = rng() * cw, i = ((y | 0) * cw + (x | 0)) * 4;
    const r = cp[i], g = cp[i + 1], b = cp[i + 2], l = (0.3 * r + 0.59 * g + 0.11 * b) / 255;
    A.push((x / cw - 0.5) * 5.2, (0.5 - y / cw) * 5.2, (l - 0.4) * 1.3 + (rng() - 0.5) * 0.05);
    CA.push(lin(r) * 1.1, lin(g) * 1.1, lin(b) * 1.1);
  }
  // bear: inside the alpha mask, depth from shading
  const bimg = IMG.bear.image, bw = 180, bh = Math.round((180 * bimg.height) / bimg.width), bp = pixels(bimg, bw, bh);
  const Bp = [], CB = [], bs = 5.4 / bh;
  while (Bp.length < CLOUD_N * 3) {
    const x = rng() * bw, y = rng() * bh, i = ((y | 0) * bw + (x | 0)) * 4;
    if (bp[i + 3] < 128) continue;
    const l = (bp[i] + bp[i + 1] + bp[i + 2]) / 765;
    Bp.push((x - bw / 2) * bs, (bh / 2 - y) * bs, (l - 0.5) * 1.2 + (rng() - 0.5) * 0.3);
    const k = l < 0.3 ? 0.03 : 0.62 * l + 0.06, ac = new THREE.Color(AC);
    const green = rng() < 0.12;
    CB.push(green ? ac.r : k, green ? ac.g : k, green ? ac.b : k);
  }
  // end title: pixels of the title text on the z=0 plane of the end-card camera
  const tc = mkCanvas(W, 400), tx = tc.getContext('2d');
  const px = fitPx(tx, TXT.fim, 700, 'GS', 940, 190, -0.02);
  font(tx, 700, px, 'GS'); tx.letterSpacing = `${-px * 0.02}px`; tx.fillStyle = '#fff'; tx.textAlign = 'center'; tx.textBaseline = 'middle';
  tx.fillText(TXT.fim, W / 2, 200);
  const td = tx.getImageData(0, 0, W, 400).data, Cp = [];
  const vw = 0.7279 * 11 * (W / H); // visible width at z=0 from z=11, fov 40
  while (Cp.length < CLOUD_N * 3) {
    const x = rng() * W, y = rng() * 400; if (td[((y | 0) * W + (x | 0)) * 4 + 3] < 128) continue;
    Cp.push((x / W - 0.5) * vw, END_TITLE_Y + (200 - y) * (vw / W), 0);
  }
  const sd = new Float32Array(CLOUD_N); for (let i = 0; i < CLOUD_N; i++) sd[i] = rng();
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(A, 3));
  g.setAttribute('aB', new THREE.Float32BufferAttribute(Bp, 3));
  g.setAttribute('aC', new THREE.Float32BufferAttribute(Cp, 3));
  g.setAttribute('cA', new THREE.Float32BufferAttribute(CA, 3));
  g.setAttribute('cB', new THREE.Float32BufferAttribute(CB, 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(sd, 1));
  const c = new THREE.Color(INK);
  const m = new THREE.ShaderMaterial({ vertexShader: CLOUD_VS, fragmentShader: CLOUD_FS, uniforms: { uAB: { value: 0 }, uC: { value: 0 }, uSize: { value: 50 }, uT: { value: 0 }, uScatter: { value: 0 }, uColC: { value: new THREE.Vector3(c.r, c.g, c.b) } } });
  const p = new THREE.Points(g, m); p.frustumCulled = false;
  return p;
}
const END_TITLE_Y = -0.05; // world y of the end title on the end-card plane (≈ screen y 975)
const worldToScreenY = (y) => (0.5 - y / (0.7279 * 11)) * H;

// =====================================================================================
// HOOK ARTBOARD + UI (2D)
// =====================================================================================
const FRAME = { x: 110, y: 820, w: 860, h: 860 };
const BALL_R = 46;
// the designer's "animaçãozinha": a grey ball, linear ping-pong, one wall per beat
function ballX(t) {
  const b = (t - BEATS.offset) / P, k = ((b % 2) + 2) % 2, u = k < 1 ? k : 2 - k;
  return FRAME.x + BALL_R + 40 + u * (FRAME.w - 2 * BALL_R - 80);
}
const BALL_Y = FRAME.y + FRAME.h / 2 + 60;
function bubble(c, x, y, w, name, text, s, maxPx = 92) {
  c.save();
  c.translate(x + 60, y + 200); c.scale(s, s); c.translate(-(x + 60), -(y + 200));
  const fit = wrapFit(c, text, 600, 'GS', w - 96, maxPx, 52, 2);
  const h = 150 + fit.lines.length * fit.px * 1.12;
  c.shadowColor = 'rgba(0,0,0,0.18)'; c.shadowBlur = 40; c.shadowOffsetY = 14;
  c.fillStyle = '#FFFFFF';
  roundRect(c, x, y, w, h, 44); c.fill();
  c.beginPath(); c.moveTo(x + 70, y + h - 2); c.lineTo(x + 40, y + h + 54); c.lineTo(x + 140, y + h - 2); c.closePath(); c.fill();
  c.shadowColor = 'transparent';
  c.fillStyle = '#2B2D35'; c.beginPath(); c.arc(x + 82, y + 82, 38, 0, TAU); c.fill();
  font(c, 600, 40, 'GS'); c.fillStyle = '#FFFFFF'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(name)[0] || 'D', x + 82, y + 84);
  c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  font(c, 600, 38, 'GS'); c.fillStyle = '#1A1B20'; c.fillText(name, x + 140, y + 76);
  font(c, 400, 30, 'JB'); c.fillStyle = '#8A8D99'; c.fillText('agora', x + 140, y + 116);
  font(c, 600, fit.px, 'GS'); c.fillStyle = '#121318';
  fit.lines.forEach((l, i) => c.fillText(l, x + 52, y + 150 + (i + 0.8) * fit.px * 1.1));
  c.restore();
  return h;
}
function paintArtboard(t) {
  const c = artCtx;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = '#E8E9EF'; c.fillRect(0, 0, 1080, 1920);
  c.fillStyle = '#C9CBD6';
  for (let y = 20; y < 1920; y += 40) for (let x = 20; x < 1080; x += 40) c.fillRect(x - 1.5, y - 1.5, 3, 3);
  font(c, 500, 30, 'JB'); c.fillStyle = '#7C7F8C'; c.fillText('Frame 1', FRAME.x, FRAME.y - 22);
  c.shadowColor = 'rgba(0,0,0,0.08)'; c.shadowBlur = 30; c.shadowOffsetY = 8;
  c.fillStyle = '#FFFFFF'; c.fillRect(FRAME.x, FRAME.y, FRAME.w, FRAME.h); c.shadowColor = 'transparent';
  if (t < B(4)) {
    c.fillStyle = '#8D8F9A'; c.beginPath(); c.arc(ballX(t), BALL_Y, BALL_R, 0, TAU); c.fill();
  } else {
    // the ball left the board: only its dashed outline remains
    c.setLineDash([10, 10]); c.strokeStyle = '#B5B8C4'; c.lineWidth = 3; c.beginPath(); c.arc(ballX(B(4)), BALL_Y, BALL_R, 0, TAU); c.stroke(); c.setLineDash([]);
  }
  // timeline strip under the frame: 1 keyframe, linear
  c.fillStyle = '#D5D7E0'; c.fillRect(FRAME.x, FRAME.y + FRAME.h + 70, FRAME.w, 6);
  font(c, 400, 28, 'JB'); c.fillStyle = '#7C7F8C'; c.fillText('ease: linear  ·  duração: 0,4 s', FRAME.x, FRAME.y + FRAME.h + 130);
  c.fillStyle = '#8D8F9A';
  [0, 1].forEach((k) => { const x = FRAME.x + k * FRAME.w; c.save(); c.translate(x, FRAME.y + FRAME.h + 73); c.rotate(Math.PI / 4); c.fillRect(-11, -11, 22, 22); c.restore(); });
  // the request
  const s = E.outBack(ramp(t, -0.18, 0.22), 2.2);
  bubble(c, 70, 170, 940, TXT.designer, TXT.pedido, Math.max(0.001, s));
  // multiplayer cursor near the frame
  const cx = 760 + Math.sin(t * 3.1) * 30, cy = 760 + Math.cos(t * 2.3) * 18;
  c.save(); c.translate(cx, cy); c.fillStyle = '#2B2D35';
  c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 44); c.lineTo(12, 33); c.lineTo(22, 54); c.lineTo(30, 50); c.lineTo(20, 30); c.lineTo(36, 30); c.closePath(); c.fill();
  roundRect(c, 30, 52, 150, 44, 12); c.fill(); font(c, 600, 26, 'GS'); c.fillStyle = '#fff'; c.fillText(TXT.designer, 44, 82);
  c.restore();
  artTex.needsUpdate = true;
}

let CAPL = null;
function capLayout() {
  if (CAPL) return CAPL;
  const px = Math.min(...TXT.cap.map((s) => fitPx(uctx, s, 700, 'GS', 940, 210, -0.03)));
  CAPL = { px };
  return CAPL;
}
function paintUI(t) {
  const c = uctx;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, W, H);
  // S1 caption: three slams, left aligned
  if (t >= B(4) && t < B(8)) {
    const { px } = capLayout();
    const at = [B(4), B(4.5), B(5)];
    TXT.cap.forEach((s, i) => {
      if (t < at[i]) return;
      const u = ramp(t, at[i], at[i] + 0.16), sc = lerp(1.45, 1, E.outExpo(u));
      const y = 250 + (i + 1) * px * 0.98;
      c.save(); c.translate(70, y); c.scale(sc, sc);
      font(c, 700, px, 'GS'); c.letterSpacing = `${-px * 0.03}px`;
      c.fillStyle = i === 1 ? AC : INK; c.fillText(s, 0, 0);
      c.restore();
    });
    c.letterSpacing = '0px';
  }
  // end card: crisp title, status line, designer's last word
  if (t >= B(40)) {
    const sy = worldToScreenY(END_TITLE_Y);
    if (t >= B(40.75)) {
      const px = fitPx(c, TXT.fim, 700, 'GS', 940, 190, -0.02);
      font(c, 700, px, 'GS'); c.letterSpacing = `${-px * 0.02}px`; c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(TXT.fim, W / 2, sy);
      c.letterSpacing = '0px';
    }
    const u = ramp(t, B(40.5), B(41.25));
    if (u > 0) {
      const line = TXT.fimLinha, n = Math.floor(line.length * u);
      const lpx = fitPx(c, line, 500, 'JB', 860, 40);
      font(c, 500, lpx, 'JB'); c.textAlign = 'left'; c.textBaseline = 'middle';
      const lw = c.measureText(line).width + 44, x0 = (W - lw) / 2;
      const dotA = 0.65 + 0.35 * Math.cos((t - B(40.5)) * TAU * (1 / (2 * P)));
      c.fillStyle = BRAND_DOT; c.globalAlpha = dotA; c.beginPath(); c.arc(x0 + 12, sy + 130, 12, 0, TAU); c.fill(); c.globalAlpha = 1;
      c.fillStyle = 'rgba(242,243,247,0.82)'; c.fillText(line.slice(0, n), x0 + 44, sy + 132);
    }
    if (t >= B(41)) {
      const s = E.outBack(ramp(t, B(41), B(41) + 0.32), 2.4);
      bubble(c, 70, 1380, 940, TXT.designer, TXT.final, Math.max(0.001, s), 84);
    }
    c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  }
  uiTex.needsUpdate = true;
}

// =====================================================================================
// TIMELINE
// =====================================================================================
const hideAll = () => { for (const k in root) root[k].visible = false; };
function look(pos, target, fov = 40, roll = 0) {
  camera.position.copy(pos); camera.up.set(Math.sin(roll), Math.cos(roll), 0); camera.lookAt(target);
  if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
}
const shake = (t, amt) => v3((rnd(Math.floor(t * 60), 3) - 0.5) * amt, (rnd(Math.floor(t * 60), 5) - 0.5) * amt, 0);
// beat-stepped advance: each beat adds `step` with a fast ease, plus slow drift
const stepped = (t, b0, n, step, dur = 0.55, drift = 0) => { let s = drift * Math.max(0, t - B(b0)); for (let k = 0; k < n; k++) s += step * E.outExpo(ramp(t, B(b0 + k), B(b0 + k) + dur * P)); return s; };

function render(t) {
  t = clamp(t, 0, DUR - 1e-4);
  const b = (t - BEATS.offset) / P;
  hideAll();
  DUST.material.uniforms.uT.value = t;
  GDUST.material.uniforms.uT.value = t;
  let ca = 0.0015, flash = 0, blur = [0, 0], swap = 0, bloomS = 0.55;

  // kick-driven CA and whips at scene changes
  if (b >= 8 && b < 36) { const ph = b - Math.floor(b); ca += 0.004 * Math.exp(-ph * 6); }
  const whip = (at, dx, dy, w = 0.07) => { const d = (t - B(at)) / w; const k = Math.exp(-d * d); blur[0] += dx * k; blur[1] += dy * k; };
  whip(12, 0.09, 0); whip(20, 0, 0.1); whip(24, -0.1, 0.02); whip(28, 0.08, 0); whip(32, 0, -0.09); whip(36, 0.06, 0.06);

  if (b < 8) {
    // ---------- S0/S1 hook: the artboard, then it falls away and the ball becomes the star ----------
    root.pivot.visible = true;
    paintArtboard(t);
    const fall = E.inOutCubic(ramp(t, B(4), B(5.25)));
    PIVOT.rotation.x = -1.38 * fall;
    PIVOT.position.set(0, -4 - 2.5 * fall, -5.5 * fall);
    bloomS = 0.55 * ramp(t, B(4), B(5));
    const push = 0.25 * E.inOutSine(ramp(t, 0, B(4)));
    const camPos = v3(0, 1.4 * E.inOutCubic(ramp(t, B(4), B(6))), 10.99 - push - 1.4 * E.inOutCubic(ramp(t, B(4), B(6.5))));
    const tgt = v3(0, -0.8 * E.inOutCubic(ramp(t, B(4), B(6))), 0);
    if (t >= B(4)) {
      // the ball lifts off the board and is followed to centre stage
      root.star.visible = true;
      const bx = (ballX(B(4)) / 1080 - 0.5) * 4.5, by = (0.5 - BALL_Y / 1920) * 8;
      const u = E.inOutCubic(ramp(t, B(4), B(6.25)));
      const p0 = v3(bx, by, 0.25), p1 = v3(0, -1.75, 2.4);
      const arc = Math.sin(Math.PI * u) * 1.4;
      STAR.position.set(lerp(p0.x, p1.x, u), lerp(p0.y, p1.y, u) + arc * 0.5, lerp(p0.z, p1.z, u) + arc);
      const k = E.inOutCubic(ramp(t, B(6), B(7.75)));
      const chrome = E.inOutCubic(ramp(t, B(5), B(7)));
      styleStar(STAR, k, chrome);
      const sc = lerp(0.19 / 0.9, 0.62, E.outCubic(ramp(t, B(4), B(6.5)))) * (1 + 0.15 * spring(t, B(7.75), 3, 8));
      STAR.scale.setScalar(sc);
      STAR.rotation.set(0.25 * k, (t - B(4)) * (1.5 + 5 * k), -0.35 * k);
      tgt.lerp(STAR.position, 0.35 * u);
      camPos.add(shake(t, 0.05 * (pulse(t, B(4), 9) + pulse(t, B(4.5), 9) + pulse(t, B(5), 9))));
      ca += 0.01 * (pulse(t, B(4), 8) + pulse(t, B(4.5), 8) + pulse(t, B(5), 8));
    }
    look(camPos, tgt, 40);
    flash = 0.9 * pulse(t, B(4) - 0.02, 30) + 0.55 * pulse(t, B(7.95), 14);
  } else if (b < 12) {
    // ---------- S2 chrome star drop: orbit cam steps 45° on every beat ----------
    root.star.visible = root.ring.visible = root.band1.visible = true;
    styleStar(STAR, 1, 1);
    STAR.position.set(0, 0, 0); STAR.scale.setScalar(1 + 0.06 * pulse(t, B(Math.floor(b)), 9));
    STAR.rotation.set(0.32, (t - B(8)) * 1.3 + stepped(t, 8, 4, 0.6), -0.42);
    RING.rotation.set(1.18 + 0.1 * Math.sin(t * 1.3), 0.2, 0.32);
    RING.scale.setScalar(lerp(0.15, 1, E.outBack(ramp(t, B(8), B(8.6)), 1.6)));
    RING_COMETS.forEach((cm, i) => placeComet(cm, 2.75, t * 2.4 + (i * TAU) / 3, 1.3));
    BAND1.rotation.set(0.28, -t * 0.6, -0.2);
    BAND1.scale.set(1, E.outBack(ramp(t, B(9), B(9.5)), 2), 1);
    scrollBand(BAND1, 0);
    const yaw = -0.5 + stepped(t, 8, 4, Math.PI / 4, 0.6, 0.12);
    const r = lerp(4.2, 9.2, E.outExpo(ramp(t, B(8), B(9.2))));
    const pitch = 0.16 + 0.12 * Math.sin(t * 0.9);
    const pos = v3(Math.sin(yaw) * r * Math.cos(pitch), Math.sin(pitch) * r, Math.cos(yaw) * r * Math.cos(pitch)).add(shake(t, 0.12 * pulse(t, B(8), 6)));
    look(pos, v3(0, 0, 0), 40, 0.06 * Math.sin(t * 1.7));
    flash = 0.7 * pulse(t, B(8), 12);
    ca += 0.02 * pulse(t, B(8), 7);
  } else if (b < 16) {
    // ---------- S3 globe: ride the comet along the equator while the lines draw on, then pull wide ----------
    root.globe.visible = true; root.star.visible = true;
    globeState(t, 12);
    const th = 0.9 + (t - B(12)) * 1.25;
    placeComet(EQ_COMET, GR + 0.02, th + 0.45, 1.6);
    EQ_COMET.visible = true;
    const L = GLOBE.matrixWorld;
    const ride = v3(Math.cos(th) * (GR + 0.85), 0.75, Math.sin(th) * (GR + 0.85)).applyMatrix4(L);
    const rideT = v3(Math.cos(th + 0.8) * GR * 0.45, 0.2, Math.sin(th + 0.8) * GR * 0.45).applyMatrix4(L);
    const wide = v3(1.2, 1.6, G.z + 12.8), wideT = G.clone().add(v3(0, -0.2, 0));
    const w = E.inOutCubic(ramp(t, B(14), B(15.3)));
    look(ride.lerp(wide, w), rideT.lerp(wideT, w), lerp(58, 42, w), lerp(-0.25, 0, w));
    // the star parks on the orbit, top right (moodboard pose)
    styleStar(STAR, 1, 1);
    STAR.position.copy(G).add(v3(2.3, 2.7, 0.9)); STAR.scale.setScalar(0.42 * E.outBack(ramp(t, B(14.5), B(15.2)), 2));
    STAR.rotation.set(0.3, t * 2.2, -0.5);
  } else if (b < 24) {
    // ---------- S4 bear drops in (follow cam), then dolly zoom · S5 fire ----------
    root.globe.visible = root.bear.visible = true;
    globeState(t, 12, true);
    EQ_COMET.visible = true; placeComet(EQ_COMET, GR + 0.02, 0.9 + (t - B(12)) * 1.25 + 0.45, 1.6);
    const land = B(17);
    const fallY = (tt) => (tt < B(16) ? 12 : tt < land ? lerp(12, 0, E.inQuad(ramp(tt, B(16), land))) : 0);
    const bx = BEAR_POS.x, by = BEAR_POS.y + fallY(t), bz = BEAR_POS.z;
    BEAR.position.set(bx, by, bz);
    const sq = spring(t, land, 2.6, 6.5);
    const sY = 1 - 0.24 * sq + (t < land ? 0.12 * ramp(t, B(16), land) : 0), sX = 1 + 0.2 * sq;
    BEAR.userData.inner.scale.set(sX, sY, 1);
    // head-bob on every beat after landing
    const ph = b - Math.floor(b), bob = t > land ? Math.sin(Math.PI * ph) : 0;
    BEAR.userData.inner.position.y = 0.07 * bob;
    BEAR.rotation.set(0, b < 20 ? lerp(-0.42, 0.38, E.inOutSine(ramp(t, B(16), B(20)))) : 0.28 * Math.sin((t - B(20)) * 1.4), 0.05 * Math.sin(b * Math.PI) * (t > land ? 1 : 0));
    styleStar(STAR, 1, 1); root.star.visible = true;
    STAR.position.copy(G).add(v3(2.3, 2.7, 0.9)); STAR.scale.setScalar(0.42); STAR.rotation.set(0.3, t * 2.2, -0.5);
    const center = v3(bx, BEAR_POS.y + BEAR_H * 0.5, bz);
    if (b < 20) {
      const lagY = BEAR_POS.y + BEAR_H * 0.5 + fallY(t - 0.07) * 0.92 - 0.35 * spring(t, land + 0.07, 1.6, 5);
      const Hf = 2 * 30 * Math.tan((6 * Math.PI) / 180);
      const d = lerp(30, 4.4, E.inOutCubic(ramp(t, B(18), B(19.9))));
      const fov = (2 * Math.atan(Hf / (2 * d)) * 180) / Math.PI;
      const pos = v3(bx + 0.4 * (d / 30), lagY + 0.35 - 0.9 * (1 - d / 30), bz + d).add(shake(t, 0.25 * pulse(t, land, 7)));
      look(pos, v3(bx, lagY, bz), fov);
      flash = 0.35 * pulse(t, land, 14);
      ca += 0.02 * pulse(t, land, 8);
    } else {
      root.flames.visible = root.full.visible = root.stack.visible = true;
      FLAMES.forEach((f, i) => {
        const at = B(20) + (i % 4) * 0.125 * P + Math.floor(i / 4) * 0.06;
        f.material.uniforms.uRise.value = Math.max(0.001, E.outBack(ramp(t, at, at + 0.5 * P), 1.4)) * (1 + 0.06 * Math.sin(t * 9 + i));
        f.material.uniforms.uT.value = t; f.material.uniforms.uI.value = 1.05 + 0.25 * pulse(t, B(Math.floor(b)), 7);
      });
      SPARKS.forEach((sp, i) => {
        const at = B(20.5) + i * 0.25 * P, life = ramp(t, at, at + 0.9 * P);
        const s = life > 0 && life < 1 ? Math.sin(Math.PI * life) * (0.35 + 0.35 * rnd(i, 9)) : 0.0001;
        sp.scale.setScalar(s);
        sp.position.set((rnd(i, 1) - 0.5) * 6.4, BEAR_POS.y + 0.3 + rnd(i, 2) * 4.8, BEAR_POS.z + (rnd(i, 4) - 0.3) * 3);
        sp.material.rotation = life * 1.2;
      });
      const pf = E.outExpo(ramp(t, B(20.5), B(20.5) + 0.2)), ps = E.outExpo(ramp(t, B(21), B(21) + 0.2));
      FULL.position.set(0, 3.05, G.z - 1.6); FULL.scale.setScalar(Math.max(0.001, lerp(1.4, 1, pf)) * (pf > 0 ? 1 : 0.0001));
      STACK.position.set(0.05, BEAR_POS.y + 0.15, BEAR_POS.z + 0.9); STACK.scale.setScalar(Math.max(0.001, lerp(1.5, 1, ps)) * (ps > 0 ? 1 : 0.0001));
      const u = ramp(t, B(20), B(24));
      const az = lerp(-0.22, 0.2, E.inOutSine(u)), el = lerp(-0.12, 0.16, E.inOutSine(u)), r = lerp(10.5, 8.6, E.outCubic(u));
      const tgt = v3(0, 0.25, 0.9);
      const pos = v3(tgt.x + Math.sin(az) * r * Math.cos(el), tgt.y + Math.sin(el) * r, tgt.z + Math.cos(az) * r * Math.cos(el)).add(shake(t, 0.08 * pulse(t, B(20), 6)));
      FULL.lookAt(pos.x, FULL.position.y, pos.z); STACK.lookAt(pos.x, STACK.position.y, pos.z);
      look(pos, tgt, 46);
      flash = 0.25 * pulse(t, B(20), 12);
    }
  } else if (b < 28) {
    // ---------- S6 type cube: flies in, then tips 90° on every beat ----------
    root.cube.visible = true;
    const q = cubeQ(t);
    CUBE.quaternion.copy(q);
    const fly = E.outExpo(ramp(t, B(24), B(24.7)));
    CUBE.position.set(0, 0.2, lerp(-40, 0, fly));
    CUBE.scale.setScalar(1 + 0.05 * pulse(t, B(Math.floor(b)) + 0.1 * P, 8));
    const yaw = 0.42 + 0.1 * Math.sin(t * 0.8), r = 8.2;
    const pos = v3(Math.sin(yaw) * r, -2.6 + 0.3 * Math.sin(t), Math.cos(yaw) * r).add(shake(t, 0.06 * pulse(t, B(Math.floor(b)) + 0.12 * P, 9)));
    look(pos, v3(0, 0.25, 0), 50, -0.08);
  } else if (b < 32) {
    // ---------- S7 wall: inside a drum of screens, cam steps 30°/beat, cards flip in a wave; then out through it ----------
    root.wall.visible = true;
    PANELS.forEach((p) => {
      const at = B(28) + ((p.c * 3 + p.r * 5) % 16) * 0.25 * P;
      const f = E.outBack(ramp(t, at, at + 0.35), 1.3);
      p.piv.position.y = p.y;
      p.piv.lookAt(0, p.y, 0); p.piv.rotateY(Math.PI * f);
    });
    WALL.rotation.y = 0;
    const yaw = Math.PI + stepped(t, 28, 3, -Math.PI / 6, 0.5, -0.1);
    const out = E.inOutQuint(ramp(t, B(31), B(32)));
    const pos = v3(Math.sin(yaw) * lerp(0, 22, out), lerp(0, 2.5, out), Math.cos(yaw) * lerp(0, 22, out));
    const dir = v3(Math.sin(yaw), 0, Math.cos(yaw));
    const tgt = out < 0.001 ? pos.clone().add(dir.multiplyScalar(-1)) : pos.clone().add(dir.multiplyScalar(-1)).lerp(v3(0, 0, 0), out);
    look(pos, tgt, lerp(76, 44, out), 0.05 * Math.sin(t * 2));
  } else if (b < 36) {
    // ---------- S8 point cloud: the character as a relief, then it re-forms into the bear ----------
    root.cloud.visible = true;
    const U = CLOUD.material.uniforms;
    U.uT.value = t; U.uAB.value = E.inOutCubic(ramp(t, B(33.5), B(35.6))); U.uC.value = 0; U.uScatter.value = 0;
    U.uSize.value = 70;
    CLOUD.position.set(0, 0, 0);
    CLOUD.rotation.set(0, 0, 0);
    const yaw = lerp(-0.5, 0.6, E.inOutSine(ramp(t, B(32), B(36)))), r = lerp(7.0, 8.4, ramp(t, B(32), B(36)));
    look(v3(Math.sin(yaw) * r, 0.4 + 0.6 * Math.sin(t * 0.7), Math.cos(yaw) * r), v3(0, 0, 0), 44);
    flash = 0.3 * pulse(t, B(32), 12);
  } else if (b < 40) {
    // ---------- S9 composite (moodboard pose): spiral out from the sunglasses ----------
    root.globe.visible = root.bear.visible = root.flames.visible = root.star.visible = true;
    globeState(t, 12, true);
    EQ_COMET.visible = true; placeComet(EQ_COMET, GR + 0.02, 0.9 + (t - B(12)) * 1.25 + 0.45, 1.6);
    BEAR.position.copy(BEAR_POS); BEAR.userData.inner.scale.set(1, 1, 1); BEAR.userData.inner.position.y = 0;
    BEAR.rotation.set(0, 0.12, 0);
    FLAMES.forEach((f, i) => { f.material.uniforms.uRise.value = 0.85 + 0.1 * Math.sin(t * 6 + i) + 0.25 * E.outBack(ramp(t, B(38 + (i % 2)), B(38.6 + (i % 2)))); f.material.uniforms.uT.value = t; f.material.uniforms.uI.value = 1.0; });
    SPARKS.forEach((sp) => sp.scale.setScalar(0.0001));
    styleStar(STAR, 1, 1);
    STAR.position.copy(G).add(v3(2.2, 2.9, 0.9)); STAR.scale.setScalar(0.5); STAR.rotation.set(0.3, t * 2.2, -0.5);
    const head = v3(BEAR_POS.x - 0.02, BEAR_POS.y + BEAR_H * 0.79, BEAR_POS.z);
    const u = ramp(t, B(36), B(39.8));
    const r = lerp(1.9, 15.5, E.inOutCubic(u)), az = lerp(-0.15, 0.55, E.inOutCubic(u)), el = lerp(0.02, 0.1, u);
    const tgt = head.clone().lerp(v3(0.4, 0.5, -0.2), E.inOutCubic(u));
    const pos = v3(tgt.x + Math.sin(az) * r * Math.cos(el), tgt.y + Math.sin(el) * r, tgt.z + Math.cos(az) * r * Math.cos(el));
    look(pos, tgt, 40, lerp(0.12, 0, E.inOutCubic(u)));
    bloomS = 0.55 + 0.25 * ramp(t, B(38), B(40));
  } else {
    // ---------- S10 end card: the dust assembles the title; the designer has one note ----------
    root.cloud.visible = t < B(40.75); root.endstar.visible = true;
    const U = CLOUD.material.uniforms;
    U.uT.value = t; U.uAB.value = 1; U.uScatter.value = 1.6 * (1 - E.outExpo(ramp(t, B(40), B(40.7))));
    U.uC.value = E.outCubic(ramp(t, B(40), B(40.7))); U.uSize.value = 34;
    CLOUD.position.set(0, 0, 0); CLOUD.rotation.set(0, 0, 0);
    styleStar(ENDSTAR, 1, 1);
    ENDSTAR.position.set(0, 2.15, 0); ENDSTAR.scale.setScalar(0.5 * E.outBack(ramp(t, B(40.25), B(40.9)), 2));
    ENDSTAR.rotation.set(0.3, (t - B(40)) * 2.4, -0.42);
    look(v3(0, 0, 11).add(shake(t, 0.1 * pulse(t, B(40), 7) + (TROCA ? 0.12 * pulse(t, B(42.5), 9) : 0))), v3(0, 0, 0), 40);
    flash = 0.6 * pulse(t, B(40), 10) + (TROCA ? 0.5 * pulse(t, B(42.5), 16) : 0);
    swap = TROCA && t >= B(42.5) ? 1 : 0;
    bloomS = 0.32;
    ca += TROCA ? 0.02 * pulse(t, B(42.5), 8) : 0;
  }

  paintUI(t);
  bloom.strength = bloomS;
  const U = FIN.uniforms;
  U.uCA.value = ca; U.uFlash.value = flash; U.uBlur.value.set(blur[0], blur[1]); U.uSwap.value = swap; U.uFrame.value = Math.round(t * FPS);
  composer.render();
}

// globe: tilted, spinning, lines drawing on from `b0`
function globeState(t, b0, done = false) {
  GLOBE.position.copy(G);
  GLOBE.rotation.set(0.12, 0, 0.32);
  GLOBE.updateMatrixWorld(true);
  const gl = GLOBE.userData.lines;
  gl.rotation.y = t * 0.35;
  PARALLELS.forEach((m, i) => {
    const at = B(b0) + Math.abs(i - 3) * 0.16 * P - (i === 3 ? 1 : 0), u = done ? 1 : E.outCubic(ramp(t, at, at + 1.3 * P));
    m.geometry.setDrawRange(0, Math.floor((u * m.geometry.userData.n) / 3) * 3); m.visible = u > 0;
    m.material.uniforms.uC.value.copy(G);
  });
  MERIDIANS.forEach((m, j) => {
    const at = B(b0 + 0.35) + j * 0.12 * P, u = done ? 1 : E.outCubic(ramp(t, at, at + 1.5 * P));
    m.geometry.setDrawRange(0, Math.floor((u * m.geometry.userData.n) / 3) * 3); m.visible = u > 0;
    m.material.uniforms.uC.value.copy(G);
  });
  EQ_BAND.visible = done || t >= B(b0 + 2.4);
  EQ_BAND.scale.set(1, done ? 1 : E.outBack(ramp(t, B(b0 + 2.4), B(b0 + 2.9)), 2), 1);
  EQ_BAND.rotation.y = 0;
  scrollBand(EQ_BAND, -t * 0.045);
  GDUST.rotation.y = -t * 0.12;
}

// cube orientation: identity shows pz; each beat tips it 90° about a world axis
const QX = new THREE.Quaternion().setFromAxisAngle(v3(1, 0, 0), Math.PI / 2);
const QY = new THREE.Quaternion().setFromAxisAngle(v3(0, 1, 0), -Math.PI / 2);
const STEPS = [QX, QY, QX];
function cubeQ(t) {
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.0, 0.0, 0));
  const spinIn = 1 - E.outExpo(ramp(t, B(24), B(24.7)));
  for (let k = 0; k < 3; k++) {
    const u = E.outBack(ramp(t, B(25 + k), B(25 + k) + 0.42 * P), 1.9);
    const axis = k === 1 ? v3(0, 1, 0) : v3(1, 0, 0), ang = (k === 1 ? -1 : 1) * (Math.PI / 2) * u;
    q.premultiply(new THREE.Quaternion().setFromAxisAngle(axis, ang));
  }
  q.premultiply(new THREE.Quaternion().setFromAxisAngle(v3(0.3, 1, 0.2).normalize(), spinIn * 2.6));
  return q;
}

// =====================================================================================
window.ready = (async () => {
  await Promise.all([['500', 'GS'], ['600', 'GS'], ['700', 'GS'], ['400', 'JB'], ['500', 'JB']].map(([w, f]) => document.fonts.load(`${w} 40px ${f}`)));
  await document.fonts.ready;
  await loadAll();
  build();
  // fix cube face orientation: each word must read upright when its face is presented
  render(0);
  return true;
})();
window.seek = (t) => render(t);
window.DUR = DUR; window.FPS = FPS;

const qs = new URLSearchParams(location.search);
if (qs.has('t')) window.ready.then(() => render(+qs.get('t')));
if (qs.has('play')) {
  document.body.classList.add('play');
  window.ready.then(() => {
    let t0 = null;
    const loop = (now) => { if (t0 === null) t0 = now; render(((now - t0) / 1000) % DUR); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  });
}
