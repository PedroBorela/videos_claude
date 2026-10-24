// Palco three.js: dot grid, faixa de luz (sweep), painéis de vidro com as gravações dos sites e a bolha de vidro.
// Unidades: 1 unidade = 100 px no plano z = 0 (o quadro 1080×1920 vale 10,8 × 19,2).
import * as THREE from 'three';

export const W = 1080, H = 1920, FOV = 30;
export const CAM_Z = (H / 200) / Math.tan((FOV * Math.PI) / 360); // distância em que z=0 enche a tela

const PANEL_FRAG = /* glsl */ `
  uniform sampler2D map; uniform vec2 size; uniform float radius, alpha, sweep, dim; uniform vec4 crop;
  varying vec2 vUv;
  float sdRound(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
  void main() {
    vec2 p = (vUv - 0.5) * size;
    float d = sdRound(p, size * 0.5, radius);
    float aa = fwidth(d);
    float mask = 1.0 - smoothstep(-aa, aa, d);
    if (mask <= 0.0) discard;
    vec3 c = texture2D(map, crop.xy + vUv * crop.zw).rgb * dim;
    // vidro: borda de 1 px clara e highlight interno no topo
    float rim = 1.0 - smoothstep(0.0, 0.025, abs(d + 0.012));
    c = mix(c, vec3(1.0), rim * 0.22);
    c += vec3(1.0) * smoothstep(0.06, 0.0, abs(p.y - size.y * 0.5 + 0.03)) * 0.05;
    // reflexo da faixa de luz: banda diagonal que corre com o sweep
    float band = exp(-pow((p.x + p.y * 0.35 - sweep) * 1.6, 2.0));
    c += vec3(0.85, 0.87, 0.95) * band * 0.10;
    gl_FragColor = vec4(c, mask * alpha);
  }`;
const PANEL_VERT = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

const BG_FRAG = /* glsl */ `
  uniform vec2 res; uniform float gridAlpha, sweep, sweepAmt; uniform vec2 offset;
  varying vec2 vUv;
  void main() {
    vec2 px = vUv * res + offset;
    vec3 c = vec3(0.004, 0.004, 0.012);                       // #010103
    vec2 g = mod(px, 24.0) - 12.0;
    float dotm = 1.0 - smoothstep(0.6, 1.4, length(g));
    c = mix(c, vec3(0.11, 0.11, 0.13), dotm * gridAlpha);    // #1C1C21
    float x = vUv.x * res.x;
    float band = exp(-pow((x + (vUv.y * res.y) * 0.18 - sweep) / 140.0, 2.0));
    c += vec3(0.84, 0.85, 0.91) * band * 0.06 * sweepAmt;
    gl_FragColor = vec4(c, 1.0);
  }`;

export class Stage {
  constructor(canvas) {
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }));
    r.setPixelRatio(1); r.setSize(W, H, false);
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.0;
    this.scene = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera(FOV, W / H, 0.1, 200);
    this.cam.position.set(0, 0, CAM_Z);

    // fundo: grid de pontos + faixa de luz, preso à câmera (parallax via offset)
    this.bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      uniforms: { res: { value: new THREE.Vector2(W, H) }, gridAlpha: { value: 0 }, sweep: { value: -400 }, sweepAmt: { value: 1 }, offset: { value: new THREE.Vector2() } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.9999, 1.0); }`,
      fragmentShader: BG_FRAG, depthWrite: false, depthTest: false,
    }));
    this.bg.frustumCulled = false; this.bg.renderOrder = -10;
    this.scene.add(this.bg);

    // ambiente de estúdio para o vidro da bolha
    // estúdio de faixas de luz (glass-product): 3 tiras emissivas finas num preto total, sem HDRI
    const pm = new THREE.PMREMGenerator(r), studio = new THREE.Scene();
    studio.background = new THREE.Color(0x000000);
    const strip = (w, h, x, y, z, ry, c = 1) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c, c, c * 1.04), side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.y = ry; studio.add(m); };
    strip(0.35, 9, -4, 0, -2, 0.9, 3.0);   // faixa alta à esquerda, atrás
    strip(0.25, 9, 4.5, 0.5, -1, -0.8, 2.2); // faixa alta à direita
    strip(8, 0.2, 0, 4, 1, 0, 1.4);        // régua de luz no topo
    this.scene.environment = pm.fromScene(studio, 0.01).texture;

    this.panels = [];
    this.blob = this.#makeBlob();
    this.refract = this.#makePanel(); // plano atrás da bolha (o hero do pedroborela.dev)
    this.refract.mesh.renderOrder = -5;
    this.scene.add(this.refract.mesh, this.blob);
  }

  #makePanel() {
    const tex = new THREE.Texture(); tex.colorSpace = THREE.SRGBColorSpace; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false;
    const mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: tex }, size: { value: new THREE.Vector2(1, 1) }, radius: { value: 0.08 }, alpha: { value: 1 }, sweep: { value: -20 }, dim: { value: 1 }, crop: { value: new THREE.Vector4(0, 0, 1, 1) } },
      vertexShader: PANEL_VERT, fragmentShader: PANEL_FRAG, transparent: true, depthWrite: false, toneMapped: false,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
    mesh.visible = false;
    return { mesh, mat, tex, img: null };
  }

  #makeBlob() {
    const geo = new THREE.IcosahedronGeometry(1, 48);
    const mat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0, transmission: 1, thickness: 0.9, ior: 1.5, dispersion: 0.5, iridescence: 0.1, envMapIntensity: 1.0, specularIntensity: 0.7 });
    const u = (this.blobU = { amp: { value: 0.12 }, phase: { value: 0 } });
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { uAmp: u.amp, uPhase: u.phase });
      const fn = `uniform float uAmp, uPhase;
        float dsp(vec3 p) { return uAmp * sin(3.0 * p.x + uPhase) * sin(2.0 * p.y + uPhase * 0.7) + uAmp * 0.5 * sin(2.5 * p.z + uPhase * 1.3); }
        vec3 dpos(vec3 p) { return p + normalize(p) * dsp(normalize(p)); }`;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + fn)
        .replace('#include <beginnormal_vertex>', `
          vec3 n0 = normalize(position);
          vec3 tA = normalize(cross(n0, abs(n0.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
          vec3 tB = cross(n0, tA);
          vec3 P = dpos(n0), PA = dpos(normalize(n0 + tA * 0.01)), PB = dpos(normalize(n0 + tB * 0.01));
          vec3 objectNormal = normalize(cross(PA - P, PB - P));
          #ifdef USE_TANGENT
            vec3 objectTangent = vec3(tangent.xyz);
          #endif`)
        .replace('#include <begin_vertex>', 'vec3 transformed = dpos(normalize(position));');
    };
    const m = new THREE.Mesh(geo, mat);
    m.visible = false;
    return m;
  }

  // Lista de painéis desta frame: [{img, x, y, z, w, h, rotX, rotY, rotZ, alpha, radius, crop:[x,y,w,h], dim}]
  // x/y/w/h em px de tela no plano z=0 (centro do quadro = 540, 960).
  setPanels(list) {
    while (this.panels.length < list.length) { const p = this.#makePanel(); this.panels.push(p); this.scene.add(p.mesh); }
    this.panels.forEach((p, i) => {
      const s = list[i];
      p.mesh.visible = !!s;
      if (s) this.#place(p, s, i);
    });
  }
  #place(p, s, order) {
    if (p.img !== s.img) {
      // WebGL2 aloca textura imutável (texStorage2D): se o tamanho muda, a antiga tem de ser descartada.
      if (p.img && (p.img.naturalWidth !== s.img.naturalWidth || p.img.naturalHeight !== s.img.naturalHeight)) p.tex.dispose();
      p.tex.image = s.img; p.tex.needsUpdate = true; p.img = s.img;
    }
    const w = s.w / 100, h = s.h / 100;
    p.mesh.scale.set(w, h, 1);
    p.mesh.position.set((s.x - W / 2) / 100, (H / 2 - s.y) / 100, s.z ?? 0);
    p.mesh.rotation.set(s.rotX ?? 0, s.rotY ?? 0, s.rotZ ?? 0);
    p.mesh.renderOrder = order;
    const U = p.mat.uniforms;
    // opaco quando alpha = 1: a transmissão da bolha só refrata objetos opacos
    p.mat.transparent = (s.alpha ?? 1) < 1;
    U.size.value.set(w, h); U.radius.value = (s.radius ?? 8) / 100; U.alpha.value = s.alpha ?? 1; U.dim.value = s.dim ?? 1;
    const c = s.crop || [0, 0, 1, 1];
    // UV do three tem v para cima; a imagem tem y para baixo.
    U.crop.value.set(c[0], 1 - c[1] - c[3], c[2], c[3]);
  }

  setBlob({ visible, x = 540, y = 960, z = 0, scale = 300, amp = 0.12, phase = 0, rotY = 0 }) {
    this.blob.visible = visible;
    if (!visible) return;
    this.blob.position.set((x - W / 2) / 100, (H / 2 - y) / 100, z);
    this.blob.scale.setScalar(scale / 100);
    this.blob.rotation.set(0.3, rotY, 0);
    this.blobU.amp.value = amp; this.blobU.phase.value = phase;
  }
  // Imagem refratada pela bolha (fica atrás dela).
  setRefract(s) { this.refract.mesh.visible = !!s; if (s) this.#place(this.refract, s, -5); }

  setCam({ x = 0, y = 0, z = CAM_Z, rotZ = 0 } = {}) { this.cam.position.set(x, y, z); this.cam.rotation.set(0, 0, rotZ); }
  setGrid({ alpha = 0, offset = [0, 0] } = {}) { const U = this.bg.material.uniforms; U.gridAlpha.value = alpha; U.offset.value.set(offset[0], offset[1]); }
  // k: posição da faixa de luz de -0.2 (fora à esquerda) a 1.2 (fora à direita)
  setSweep({ k = -1, amt = 1 } = {}) {
    const U = this.bg.material.uniforms; U.sweep.value = -300 + k * (W + 600); U.sweepAmt.value = amt;
    this.sweepWorld = (-3 + k * 12);
  }
  // Estado padrão de toda frame: nada herdado da frame anterior.
  reset() {
    this.setPanels([]); this.setRefract(null); this.setBlob({ visible: false });
    this.setCam(); this.setGrid(); this.setSweep();
  }

  // Ponto (u, v) de um painel (0..1, v para baixo, já no espaço do crop) → px de tela.
  toScreen(s, u, v) {
    const o = this._probe || (this._probe = new THREE.Object3D());
    o.position.set((s.x - W / 2) / 100, (H / 2 - s.y) / 100, s.z ?? 0);
    o.rotation.set(s.rotX ?? 0, s.rotY ?? 0, s.rotZ ?? 0);
    o.updateMatrixWorld(true); this.cam.updateMatrixWorld(true);
    const p = new THREE.Vector3((u - 0.5) * s.w / 100, (0.5 - v) * s.h / 100, 0).applyMatrix4(o.matrixWorld).project(this.cam);
    return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H];
  }
  // Retângulo-alvo em fração da imagem [fx, fy, fw, fh] → caixa de tela {x, y, w, h} (envoltória dos 4 cantos), ou null fora do crop.
  rectOnPanel(s, r) {
    if (!r) return null;
    const c = s.crop || [0, 0, 1, 1];
    const u0 = (r[0] - c[0]) / c[2], v0 = (r[1] - c[1]) / c[3], u1 = u0 + r[2] / c[2], v1 = v0 + r[3] / c[3];
    if (u1 < 0 || v1 < 0 || u0 > 1 || v0 > 1) return null;
    const pts = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => this.toScreen(s, Math.min(1, Math.max(0, u)), Math.min(1, Math.max(0, v))));
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
  }

  render() {
    // o reflexo do sweep é aplicado aqui, depois de toda a frame configurada (nada herdado da frame anterior)
    for (const p of [...this.panels, this.refract]) p.mat.uniforms.sweep.value = this.sweepWorld ?? -20;
    this.renderer.render(this.scene, this.cam);
  }
}
