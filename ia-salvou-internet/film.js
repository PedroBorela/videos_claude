// "A IA salvou a internet 😳🚨" — 1080x1920, pure function of time: window.seek(t) paints frame t.
// News-reel grammar built on the REAL article prints Pedro captured (estudio/videoia/Dezqp2BhUou/prints_materias,
// with their source links in FONTES_E_PRINTS.md): each print gets an animated marker over the exact words he says
// (boxes from Windows OCR, tools/destaques.py), a pixel cursor doing the selecting, and a camera that follows it.
// Scenes live in cenas.js; this file is the engine. Timing from Pedro's voice (timing.js <- timing.mjs <- prep.py).
(() => {
  const CTRL = window.CONTROLES || {};
  const C = (k, d) => (CTRL[k] === undefined || CTRL[k] === '' ? d : CTRL[k]);
  const T = window.TIMING, W = 1080, H = 1920, FPS = 30;
  const DUR = T.dur;
  window.DUR = DUR;

  // ---------- look ----------
  const LOOK = {
    BG: '#08090A', INK: '#F2F4F1', DIM: '#9AA19C',
    ACC: C('cor_destaque', '#3DDC84'),          // the one accent: green (capa, legendas, checks)
    BLUE: C('cor_marcador_azul', '#2563FF'),    // article markers, as in the reference reel
    RED: C('cor_marcador_vermelho', '#E5162B'),
    YEL: '#FFD60A',
    SANS: '"General Sans"', MONO: '"JetBrains Mono"', EMOJI: '"Segoe UI Emoji"',
  };
  const CAP_SIZE = +C('tamanho_legenda', 68), CAP_Y = +C('legenda_y', 1540);

  // ---------- math ----------
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, p) => a + (b - a) * p;
  const pr = (t, a, d) => clamp((t - a) / d);
  const outCubic = (p) => 1 - Math.pow(1 - p, 3);
  const outExpo = (p) => (p >= 1 ? 1 : 1 - Math.pow(2, -10 * p));
  const inOut = (p) => (p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
  const outBack = (p) => { const c = 1.7; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); };
  function mulberry32(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const rnd = (seed) => mulberry32(seed)();
  const noise = (seed, t) => { const i = Math.floor(t), f = t - i, a = rnd(seed * 7919 + i), b = rnd(seed * 7919 + i + 1); return lerp(a, b, f * f * (3 - 2 * f)) * 2 - 1; };
  const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9%]/g, '');

  // ---------- timing lookups ----------
  const S = T.scenes, SK = Object.fromEntries(S.map((s) => [s.key, s]));
  const sceneAt = (t) => S.find((s) => t >= s.t && t < s.end) || S[S.length - 1];
  // time of the n-th word starting with `w` inside scene `key`
  function wt(key, w, n = 0) {
    const s = SK[key]; let k = -1;
    for (let i = s.w0; i < s.w1; i++) if (norm(T.words[i][0]).startsWith(norm(w)) && ++k === n) return T.words[i][1];
    throw Error(`word ${w} in scene ${key}`);
  }

  // ---------- assets ----------
  const cache = new Map();
  function load(src) {
    if (cache.has(src)) return cache.get(src);
    const p = new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(Error('img ' + src)); im.src = src; });
    const e = { p, im: null }; p.then((im) => (e.im = im)); cache.set(src, e);
    return e;
  }
  const get = (src) => cache.get(src)?.im;
  const IMG = ['php.png', 'nsa.png', 'wiz.png', 'fortune.png', 'reuters.jpg', 'guardian.jpg', 'bbc.jpg', 'forbes.jpg', 'aljazeera.jpg', 'computador.png', 'laptop.jpg',
    'ic_cd.png', 'ic_monitor.png', 'ic_pasta.png', 'ic_ampulheta.png', 'ic_cursor.png', 'ic_mao.png', 'ic_lixeira.png', 'ic_globo.png',
    'glitch.png', 'blocos_azuis.png', 'bg_grade.jpg', 'bg_aurora.jpg', 'bg_onda.jpg', 'bg_papel.jpg', 'meta.jpg', 'hacker.png'];
  const PRINTS = ['01_forbes_completo_pt', '03_guardian_trecho_pt', '04_wiz_trecho_pt', '05_cnn_titulo_pt', '06_fortune_yahoo_trecho_pt',
    '07_fortune_manchete_pt', '08_reuters_trecho_pt', '09_aljazeera_trecho_pt', '10_bbc_whitehouse_pt'];
  const img = (n) => get('assets/img/' + n);
  const prt = (n) => get('assets/prints/' + n + '.jpg');
  let HLBOX = null;

  // ---------- canvases ----------
  const cv = document.getElementById('film'), X = cv.getContext('2d');
  const mk = (w = W, h = H) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const bufA = mk(), A = bufA.getContext('2d'), bufB = mk(), B = bufB.getContext('2d');
  const tmpC = mk(), TMP = tmpC.getContext('2d'); const mkTmp = () => { TMP.setTransform(1, 0, 0, 1, 0, 0); return TMP; };
  let grains = [];

  // ---------- drawing helpers ----------
  function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
  function font(c, size, w = 700, fam = LOOK.SANS) { c.font = `${w} ${size}px ${fam}`; }
  function cover(c, im, x, y, w, h, fx = .5, fy = .5, z = 1) {
    const s = Math.max(w / im.width, h / im.height) * z, iw = im.width * s, ih = im.height * s;
    c.drawImage(im, x + (w - iw) * fx, y + (h - ih) * fy, iw, ih);
  }

  // ---------- background shader (the uploaded images, flowing) ----------
  let GL;
  const BGS = ['bg_grade.jpg', 'bg_aurora.jpg', 'bg_onda.jpg', 'bg_papel.jpg'];
  function initGL() {
    const cnv = mk(540, 960), g = cnv.getContext('webgl', { preserveDrawingBuffer: true, antialias: false });
    const sh = (type, src) => { const o = g.createShader(type); g.shaderSource(o, src); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(o)); return o; };
    const pg = g.createProgram();
    g.attachShader(pg, sh(g.VERTEX_SHADER, 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;v.y=1.-v.y;gl_Position=vec4(p,0,1);}'));
    g.attachShader(pg, sh(g.FRAGMENT_SHADER, `precision highp float;
      uniform sampler2D img;uniform float t,seed,warp,dim,zoom,sat;uniform vec2 res,asp;varying vec2 v;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p*=2.03;a*=.5;}return s;}
      void main(){
        vec2 uv=(v-.5)/zoom*asp+.5;vec2 a=vec2(v.x,v.y*1.78);
        vec2 q=vec2(fbm(a*1.5+vec2(seed,t*.08)),fbm(a*1.5+vec2(5.2+seed,1.3)-t*.07));
        vec2 r=vec2(fbm(a*2.2+q*2.+vec2(1.7,9.2)+t*.05),fbm(a*2.2+q*2.+vec2(8.3,2.8)-t*.045));
        vec3 im=texture2D(img,clamp(uv+(r-.5)*warp,.002,.998)).rgb;
        float l=dot(im,vec3(.3,.59,.11));im=mix(vec3(l),im,sat);
        im*=1.-dim;
        im*=.55+.45*smoothstep(1.2,.2,length((v-vec2(.5,.45))*vec2(1.,1.25)));
        im+=(h(floor(v*res)+fract(t*7.)*91.)-.5)*.035;
        gl_FragColor=vec4(im,1);
      }`));
    g.linkProgram(pg); g.useProgram(pg);
    const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW);
    const loc = g.getAttribLocation(pg, 'p'); g.enableVertexAttribArray(loc); g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0);
    const tex = BGS.map((n) => {
      const tx = g.createTexture(); g.bindTexture(g.TEXTURE_2D, tx);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
      g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, img(n));
      const im = img(n), fa = (9 / 16) / (im.width / im.height);   // cover-fit: crop the longer side
      return { tx, asp: fa < 1 ? [fa, 1] : [1, 1 / fa] };
    });
    const u = (k) => g.getUniformLocation(pg, k);
    GL = { cnv, g, tex, u: { t: u('t'), seed: u('seed'), res: u('res'), warp: u('warp'), dim: u('dim'), zoom: u('zoom'), sat: u('sat'), asp: u('asp') } };
    g.uniform2f(GL.u.res, 540, 960);
  }
  // bg(c, t, 'grade'|'aurora'|'onda'|'papel', {warp, dim, zoom, sat, seed})
  function bg(c, t, which, o = {}) {
    const { g, u, cnv, tex } = GL, k = BGS.indexOf('bg_' + which + '.jpg');
    g.viewport(0, 0, 540, 960); g.bindTexture(g.TEXTURE_2D, tex[k].tx);
    g.uniform1f(u.t, t); g.uniform1f(u.seed, k * 3.7 + (o.seed || 0)); g.uniform1f(u.warp, o.warp ?? .12); g.uniform1f(u.dim, o.dim ?? .45);
    g.uniform1f(u.zoom, o.zoom ?? 1); g.uniform1f(u.sat, o.sat ?? 1); g.uniform2f(u.asp, ...tex[k].asp);
    g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
    c.drawImage(cnv, 0, 0, W, H);
  }

  // ---------- site tiles (the internet as tiny browser windows) ----------
  const FAV = ['#3DDC84', '#4CC9F0', '#9D7CFF', '#FFD166', '#FF7A59', '#E8ECEF'];
  // o: {off: time the switch-off cascade starts, span, rot, scale, scroll, alpha}
  function tiles(c, t, o = {}) {
    const tw = 168, th = 124, gap = 24, cols = 9, rows = 16;
    c.save(); c.globalAlpha = o.alpha ?? 1;
    c.translate(W / 2, H / 2); c.rotate(o.rot ?? -.16); c.scale(o.scale ?? 1, o.scale ?? 1);
    const oy = -((t * (o.scroll ?? 26)) % (th + gap));
    const sweep = ((t * .55) % 1.6) - .3;   // light sweep across the wall
    for (let r = -1; r < rows; r++) for (let q = 0; q < cols; q++) {
      const i = (r + 20) * 31 + q, x = (q - cols / 2) * (tw + gap), y = (r - rows / 2) * (th + gap) + oy;
      const R = mulberry32(i * 97 + 5), fav = FAV[Math.floor(R() * FAV.length)], l1 = .4 + R() * .5, l2 = .3 + R() * .5, ord = R();
      const offT = o.off === undefined ? Infinity : o.off + ord * (o.span ?? 1);
      const off = clamp((t - offT) / .12), flick = off > 0 && off < 1 ? Math.floor(t * 30) % 2 : 0;
      const d = Math.abs((x + y * .3) / 1400 + .5 - sweep), lit = Math.max(0, 1 - d * 5) * (1 - off);
      c.fillStyle = off >= 1 || flick ? '#121315' : `rgba(${lerp(22, 44, lit)},${lerp(27, 60, lit)},${lerp(30, 50, lit)},.94)`;
      rr(c, x, y, tw, th, 12); c.fill();
      c.fillStyle = off >= 1 ? '#1D1F22' : '#2A3036'; rr(c, x, y, tw, 22, [12, 12, 0, 0]); c.fill();
      for (let k = 0; k < 3; k++) { c.fillStyle = off >= 1 ? '#34373B' : ['#FF5F57', '#FEBC2E', '#28C840'][k]; c.beginPath(); c.arc(x + 14 + k * 13, y + 11, 4, 0, 7); c.fill(); }
      if (off >= 1) {
        c.fillStyle = LOOK.RED; c.beginPath(); c.moveTo(x + tw / 2, y + 42); c.lineTo(x + tw / 2 + 26, y + 94); c.lineTo(x + tw / 2 - 26, y + 94); c.closePath(); c.fill();
        c.fillStyle = '#121315'; c.fillRect(x + tw / 2 - 3, y + 58, 6, 20); c.fillRect(x + tw / 2 - 3, y + 82, 6, 6);
      } else {
        c.fillStyle = fav; rr(c, x + 14, y + 38, 26, 26, 6); c.fill();
        c.fillStyle = `rgba(230,236,240,${.32 + lit * .4})`; rr(c, x + 50, y + 42, (tw - 64) * l1, 8, 4); c.fill(); rr(c, x + 14, y + 78, (tw - 28) * l2, 8, 4); c.fill(); rr(c, x + 14, y + 96, (tw - 28) * l1 * .7, 8, 4); c.fill();
      }
    }
    c.restore();
  }

  // ---------- real article prints with animated markers ----------
  const MARK = { blue: () => [LOOK.BLUE, 'screen'], red: () => [LOOK.RED, 'screen'], yellow: () => [LOOK.YEL, 'multiply'], green: () => [LOOK.ACC, 'multiply'] };
  // spec: {print, crop:[y0,y1] (0-1 of the image), w (card width at zoom 1), x, y (top-left at zoom 1), dark,
  //        hl:[{k, t, col, end, z}], zoom (default camera zoom on a highlight), tab:{logo, label}, credit}
  // returns the screen position of the sweep head (for SFX/cursor) via the cursor drawing
  function printCard(c, t, spec, pose = {}) {
    const im = prt(spec.print), box = HLBOX[spec.print];
    const [c0, c1] = spec.crop || [0, 1];
    const w = 1016, s = w / im.width, sy0 = c0 * im.height, sh = (c1 - c0) * im.height, h = sh * s;
    const x0 = spec.x ?? (W - w) / 2, y0 = spec.y ?? 860 - h / 2;
    // highlights in card coords
    const hls = (spec.hl || []).map((q) => {
      const rects = box[q.k].rects.map(([rx, ry, rw, rh]) => ({ x: rx * im.width * s - 7, y: (ry * im.height - sy0) * s - 5, w: rw * im.width * s + 14, h: rh * im.height * s + 10 }));
      const L = rects.reduce((a, r) => a + r.w, 0);
      return { ...q, rects, L, dur: q.dur ?? clamp(L / 1400, .3, .9) };
    });
    const cov = (q) => (q.end !== undefined && t >= q.end ? -1 : outCubic(pr(t, q.t, q.dur)) * q.L);
    const headOf = (q) => {
      let left = Math.max(0, cov(q));
      for (const r of q.rects) { if (left <= r.w) return [r.x + left, r.y + r.h / 2]; left -= r.w; }
      const r = q.rects[q.rects.length - 1]; return [r.x + r.w, r.y + r.h / 2];
    };
    // v2 (Pedro: "a notícia não ficar se movendo… estática e aí fica destacando o texto"): the print stays put,
    // full width; only a slow breath and float so it isn't dead. The marker and the cursor do the moving.
    const fx = w / 2, fy = h / 2;
    const zz = (1 + .012 * Math.sin(t * .55)) * (pose.s ?? 1);
    const Px = x0 + fx, Py = y0 + fy + Math.sin(t * .7) * 5;
    c.save();
    c.translate(Px + (pose.dx || 0), Py + (pose.dy || 0)); if (pose.rot) c.rotate(pose.rot); c.scale(zz, zz); c.translate(-fx, -fy);
    if (pose.alpha !== undefined) c.globalAlpha = pose.alpha;
    // source tab above the print (logo + where it was read)
    if (spec.tab) {
      const lg = spec.tab.logo && img(spec.tab.logo);
      font(c, 24, 600); const lw = c.measureText(spec.tab.label).width, lh2 = 46, iw = lg ? lh2 * .9 * lg.width / lg.height : 0;
      c.fillStyle = '#101214'; rr(c, 0, -lh2 - 16, iw + lw + 46, lh2 + 16 + 20, [14, 14, 0, 0]); c.fill();
      if (lg) c.drawImage(lg, 14, -lh2 - 16 + (lh2 + 16 - lh2 * .9) / 2, iw, lh2 * .9);
      c.fillStyle = LOOK.DIM; c.textBaseline = 'middle'; c.fillText(spec.tab.label, iw + 28, -lh2 / 2 - 8);
    }
    c.fillStyle = 'rgba(0,0,0,.5)'; c.filter = 'blur(24px)'; rr(c, 10, 26, w - 6, h, 18); c.fill(); c.filter = 'none';
    c.save(); rr(c, 0, 0, w, h, 14); c.clip();
    c.drawImage(im, 0, sy0, im.width, sh, 0, 0, w, h);
    // markers: solid colour, then the print blended back in so text turns white on blue/red, stays dark on yellow
    for (const q of hls) {
      let left = cov(q); if (left <= 0) continue;
      const [col, op] = MARK[q.col || 'blue']();
      c.save(); c.beginPath();
      for (const r of q.rects) { if (left <= 0) break; c.roundRect(r.x, r.y, Math.min(r.w, left), r.h, 6); left -= r.w; }
      c.clip(); c.fillStyle = col; c.fillRect(0, 0, w, h);
      c.globalCompositeOperation = op;
      c.filter = op === 'screen' ? (spec.dark ? 'grayscale(1) contrast(1.6) brightness(.9)' : 'grayscale(1) invert(1) contrast(1.8)') : 'grayscale(1) contrast(1.5)';
      c.drawImage(im, 0, sy0, im.width, sh, 0, 0, w, h); c.filter = 'none';
      c.restore();
    }
    c.restore();
    c.restore();
    // cursor on the newest active highlight (screen coords)
    const act = hls.filter((q) => q.cursor !== false && t >= q.t - .35 && (q.end === undefined || t < q.end)).pop();
    if (act) {
      const [hx, hy] = t < act.t ? [act.rects[0].x, act.rects[0].y + act.rects[0].h / 2] : headOf(act);
      let sx = Px + (pose.dx || 0) + (hx - fx) * zz, sy = Py + (pose.dy || 0) + (hy - fy) * zz;
      if (t < act.t) { const p = outCubic(pr(t, act.t - .35, .35)); sx = lerp(sx + 240, sx, p); sy = lerp(sy + 220, sy, p); }
      const a = pr(t, act.t - .35, .1) * (1 - pr(t, act.t + act.dur + .8, .25));
      cursor(c, sx, sy, t >= act.t && t < act.t + .1 ? .85 : 1, a);
    }
    if (spec.credit) credit(c, spec.credit, pr(t, spec.creditAt ?? -1, .3));
    return { x0, y0, w, h };
  }
  function credit(c, text, a = 1) {
    if (a <= 0) return;
    c.save(); c.globalAlpha *= a; font(c, 26, 500); c.textBaseline = 'middle';
    const tw = c.measureText(text).width;
    c.fillStyle = 'rgba(8,9,10,.72)'; rr(c, 58, 1392, tw + 64, 50, 25); c.fill();
    c.fillStyle = LOOK.ACC; c.fillRect(80, 1412, 10, 10);
    c.fillStyle = '#C9CFCB'; c.fillText(text, 104, 1418);
    c.restore();
  }
  function cursor(c, x, y, s = 1, a = 1, which = 'ic_cursor.png') {
    const im = img(which); if (!im || a <= 0) return;
    const h = 76 * s, w = h * im.width / im.height;
    c.save(); c.globalAlpha *= clamp(a); c.imageSmoothingEnabled = false;
    c.drawImage(im, x - (which === 'ic_mao.png' ? w * .28 : 3), y - 4, w, h); c.restore();
  }

  // ---------- chips & stickers ----------
  function chip(c, x, y, text, p, o = {}) {
    if (p <= 0) return;
    const size = o.size || 38; font(c, size, o.w || 600, o.fam || LOOK.SANS);
    const tw = c.measureText(text).width, ph = size * 1.7, pw = tw + size * 1.3;
    const s = outBack(clamp(p)), a = clamp(p * 3);
    c.save(); c.translate(x, y); c.rotate(o.rot || 0); c.scale(s, s); c.globalAlpha *= a;
    c.fillStyle = o.bg || '#111316'; rr(c, -pw / 2, -ph / 2, pw, ph, o.r ?? ph / 2); c.fill();
    if (o.line) { c.strokeStyle = o.line; c.lineWidth = 3; c.stroke(); }
    c.fillStyle = o.col || LOOK.INK; c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillText(text, 0, size * .04);
    c.restore();
    return pw;
  }
  function sticker(c, name, x, y, w, p, rot = 0, pixel = false) {
    const im = img(name); if (!im || p <= 0) return;
    const s = outBack(clamp(p)), h = w * im.height / im.width;
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); c.globalAlpha *= clamp(p * 3);
    if (pixel) c.imageSmoothingEnabled = false;
    c.drawImage(im, -w / 2, -h / 2, w, h); c.restore();
  }

  // ---------- captions (legendas-voz) ----------
  const HL = new Set(String(C('destaques', 'ia,internet,milhoes,sites,maior,ameaca,alertas,php,70%,21,duas,falhas,hackers,controle,senha,nsa,arquivos,clientes,facebook,grave,governo,imediatamente,tirar,belgica,holanda,finlandia,republica,tcheca,louca,14,anos,catastrofe,ferramentas,maos,futuro')).split(',').map((x) => norm(x.trim())).filter(Boolean));
  const NOCAP = new Set(['hook', 'louca', 'fim']);
  function caption(c, t) {
    if (C('legendas', true) === false) return;
    const ch = T.chunks.find((k) => t >= k.t && t < k.end);
    if (!ch || NOCAP.has(S[ch.scene - 1].key)) return;
    const p = outBack(pr(t, ch.t, .14)), s = lerp(.88, 1, p), size = CAP_SIZE;
    font(c, size, 700);
    const words = ch.words.map(([w, t0]) => ({ w: w.toUpperCase(), hl: HL.has(norm(w)), on: t >= t0 - .04 }));
    const sp = size * .36, maxW = 960, lines = [[]]; let lw = 0;
    for (const o of words) {
      o.m = c.measureText(o.w).width;
      if (lines[lines.length - 1].length && lw + sp + o.m > maxW) { lines.push([]); lw = 0; }
      lines[lines.length - 1].push(o); lw += (lw ? sp : 0) + o.m;
    }
    c.save(); c.translate(W / 2, CAP_Y); c.scale(s, s); c.textBaseline = 'middle'; c.lineJoin = 'round';
    lines.forEach((ln, i) => {
      const tw = ln.reduce((a, o, j) => a + o.m + (j ? sp : 0), 0);
      let x = -tw / 2; const yy = (i - (lines.length - 1) / 2) * size * 1.02;
      for (const o of ln) {
        c.lineWidth = size * .2; c.strokeStyle = 'rgba(5,6,6,.92)'; c.strokeText(o.w, x, yy);
        c.fillStyle = o.hl ? LOOK.ACC : o.on ? '#FFFFFF' : 'rgba(255,255,255,.62)'; c.fillText(o.w, x, yy); x += o.m + sp;
      }
    });
    c.restore();
  }

  // ---------- transitions ----------
  // per incoming scene key: [type, duration]; the pair is centred on the cut
  const TR = { cnn: ['push', .4], forbes: ['push', .4], bbc: ['push', .4], php: ['glitch', .26], reuters: ['none'], falhas: ['glitch', .26], servidor: ['zoom', .32],
    guardian: ['whip', .3], meta: ['glitch', .26], aljazeera: ['push', .4], versoes: ['none'], tirar: ['none'], paises: ['whip', .3], louca: ['glitch', .24],
    fortune: ['zoom', .32], wiz: ['push', .4], hacker: ['glitch', .26], manchete: ['none'], fim: ['wipe', .45] };
  function drawScene(c, sc, t, part = 'all') {
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
    if (part !== 'fg') SC[sc.key].bg(c, t, sc);
    if (part !== 'bg') SC[sc.key].fg(c, t, sc);
    c.restore();
  }
  function glitchOver(c, t, t0, d, seed) {
    const p = pr(t, t0, d); if (p <= 0 || p >= 1) return;
    const R = mulberry32(seed + Math.floor(t * 30));
    // slice displacement of what is already on the canvas
    A.setTransform(1, 0, 0, 1, 0, 0); A.clearRect(0, 0, W, H); A.drawImage(c.canvas, 0, 0);
    for (let i = 0; i < 9; i++) { const y = R() * H, h = 20 + R() * 140, dx = (R() - .5) * 220 * (1 - p); c.drawImage(bufA, 0, y, W, h, dx, y, W, h); }
    const g = img('glitch.png'), bl = img('blocos_azuis.png');
    c.save(); c.globalAlpha = .85 * (1 - p);
    c.drawImage(g, (R() - .5) * 200, R() * 600, W, W * g.height / g.width);
    c.globalCompositeOperation = 'screen'; c.globalAlpha = .5 * (1 - p); c.drawImage(bl, R() * 300 - 150, R() * 900, W * .8, W * .8 * bl.height / bl.width);
    c.restore();
  }

  // ---------- the frame ----------
  let SC = null;
  function paint(t) {
    const s = sceneAt(t), i = S.indexOf(s);
    X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over'; X.filter = 'none';
    X.fillStyle = LOOK.BG; X.fillRect(0, 0, W, H);
    // which cut are we near (incoming = the scene after the cut)
    let cut = null;
    for (const j of [i, i + 1]) {
      const nx = S[j]; if (!nx || j === 0) continue;
      const [type, d = 0] = TR[nx.key] || ['none']; if (type === 'none') continue;
      if (t >= nx.t - d / 2 && t < nx.t + d / 2) cut = { prev: S[j - 1], next: nx, type, d, p: (t - (nx.t - d / 2)) / d };
    }
    if (!cut) drawScene(X, s, t);
    else {
      const { prev, next, type, p } = cut;
      if (type === 'push') {
        const e = inOut(p);
        drawScene(X, p < .5 ? prev : next, t, 'bg');
        X.save(); X.translate(0, -H * e); drawScene(X, prev, t, 'fg'); X.restore();
        X.save(); X.translate(0, H * (1 - e)); drawScene(X, next, t, 'fg'); X.restore();
      } else if (type === 'whip') {
        const e = inOut(p);
        A.setTransform(1, 0, 0, 1, 0, 0); drawScene(A, prev, t); B.setTransform(1, 0, 0, 1, 0, 0); drawScene(B, next, t);
        for (let k = 0; k < 4; k++) { X.globalAlpha = k ? .3 : 1; X.drawImage(bufA, -W * e - k * 40, 0); X.drawImage(bufB, W * (1 - e) - k * 40, 0); }
        X.globalAlpha = 1;
      } else if (type === 'zoom') {
        A.setTransform(1, 0, 0, 1, 0, 0); drawScene(A, prev, t); B.setTransform(1, 0, 0, 1, 0, 0); drawScene(B, next, t);
        const e = inOut(p);
        X.save(); X.translate(W / 2, H * .45); X.scale(lerp(1, 3.2, e), lerp(1, 3.2, e)); X.translate(-W / 2, -H * .45); X.globalAlpha = 1 - pr(p, .45, .3); X.drawImage(bufA, 0, 0); X.restore();
        X.save(); X.globalAlpha = pr(p, .4, .35); X.translate(W / 2, H * .45); X.scale(lerp(.6, 1, e), lerp(.6, 1, e)); X.translate(-W / 2, -H * .45); X.drawImage(bufB, 0, 0); X.restore();
      } else if (type === 'wipe') {
        drawScene(X, prev, t);
        const e = inOut(p); B.setTransform(1, 0, 0, 1, 0, 0); drawScene(B, next, t);
        X.save(); X.beginPath(); X.rect(0, H * (1 - e), W, H * e); X.clip(); X.drawImage(bufB, 0, 0); X.restore();
      } else {   // glitch: hard cut in the middle, slices + glitch strips around it
        drawScene(X, p < .5 ? prev : next, t);
        glitchOver(X, t, next.t - cut.d / 2, cut.d, next.id * 131);
      }
    }
    caption(X, t);
    // film grain (seeded, cycles every 3 frames)
    X.save(); X.globalAlpha = .07; X.globalCompositeOperation = 'overlay'; X.drawImage(grains[Math.floor(t * FPS) % grains.length], 0, 0, W, H); X.restore();
  }

  async function seek(t) {
    t = clamp(+t || 0, 0, DUR - 1e-4);
    await ready;
    paint(t);
  }

  const ready = (async () => {
    const faces = [['General Sans', 'fonts/GeneralSans-500.woff2', 500], ['General Sans', 'fonts/GeneralSans-600.woff2', 600], ['General Sans', 'fonts/GeneralSans-700.woff2', 700],
      ['JetBrains Mono', 'fonts/jetbrains-mono-latin-400-normal.woff2', 400], ['JetBrains Mono', 'fonts/jetbrains-mono-latin-500-normal.woff2', 500]];
    await Promise.all(faces.map(async ([f, u, w]) => { const ff = new FontFace(f, `url(${u})`, { weight: String(w) }); await ff.load(); document.fonts.add(ff); }));
    await document.fonts.load('80px "Segoe UI Emoji"', '😳🚨');
    await Promise.all([...IMG.map((n) => load('assets/img/' + n).p), ...PRINTS.map((n) => load('assets/prints/' + n + '.jpg').p)]);
    HLBOX = await (await fetch('assets/prints/destaques.json')).json();
    initGL();
    grains = [0, 1, 2].map((k) => {
      const g = mk(540, 960), x = g.getContext('2d'), d = x.createImageData(540, 960), r = mulberry32(77 + k);
      for (let i = 0; i < d.data.length; i += 4) { const v = r() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
      x.putImageData(d, 0, 0); return g;
    });
    SC = Object.assign({}, ...window.CENAS.map((f) => f({ C, LOOK, W, H, T, S, SK, wt, clamp, lerp, pr, outCubic, outExpo, inOut, outBack, mulberry32, rnd, noise, norm,
      img, prt, rr, font, cover, bg, tiles, printCard, credit, cursor, chip, sticker, mkTmp })));
  })();

  window.ready = ready;
  window.seek = seek;
  window.render = seek;

  // live preview: ?play runs the clock from the page (not used by the renderer)
  if (location.search.includes('play')) {
    const au = new Audio('out/mix.wav');
    addEventListener('click', () => { au.currentTime = 0; au.play(); const t0 = performance.now(); const loop = async () => { const t = (performance.now() - t0) / 1000; if (t < DUR) { await seek(t); requestAnimationFrame(loop); } }; loop(); }, { once: true });
    ready.then(() => seek(0));
  } else ready.then(() => seek(+(new URLSearchParams(location.search).get('t') || 0)));
})();
