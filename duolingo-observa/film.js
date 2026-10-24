// "O que o Duolingo observa para tentar trazer você de volta" — 1080x1920, pure function of time: window.seek(t) paints frame t.
// Living screencast after @ayoships: Pedro's face (digital zoom), Duolingo UI, recreated code with blue selections.
// Everything is timed from Pedro's voice (timing.js <- timing.mjs <- prep.py). Editable values come from estudio.json.
(() => {
  const CTRL = window.CONTROLES || {};
  const C = (k, d) => (CTRL[k] === undefined || CTRL[k] === '' ? d : CTRL[k]);
  const T = window.TIMING, W = 1080, H = 1920, FPS = 30;
  const DUR = T.dur;
  window.DUR = DUR;

  // ---------- look ----------
  const BG = C('cor_fundo', '#0E0E10');
  const INK = '#D6D9E9';            // Pedro's lilac-white
  const ACC = C('cor_destaque', '#9D6BFF');   // caption accent (purple, as briefed)
  const SEL = C('cor_selecao', '#2F6BFF');    // editor selection blue
  const COM = C('cor_comentario', '#22C55E'); // code comments (Pedro's green)
  const DIM = '#80859C';
  const DISPLAY = '"General Sans"', MONO = '"JetBrains Mono"';
  const CAP_SIZE = +C('tamanho_legenda', 76), CAP_Y = +C('legenda_y', 1450);
  const Z1 = +C('zoom_1', 1.12), Z2 = +C('zoom_2', 1.22);

  // ---------- math ----------
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, p) => a + (b - a) * p;
  const pr = (t, a, d) => clamp((t - a) / d);
  const outCubic = (p) => 1 - Math.pow(1 - p, 3);
  const outExpo = (p) => (p >= 1 ? 1 : 1 - Math.pow(2, -10 * p));
  const inOut = (p) => (p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
  const outBack = (p) => { const c = 1.6; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); };
  function mulberry32(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const noise = (seed, t) => { const i = Math.floor(t), f = t - i, a = mulberry32(seed * 7919 + i)(), b = mulberry32(seed * 7919 + i + 1)(); return lerp(a, b, f * f * (3 - 2 * f)) * 2 - 1; };
  const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

  // ---------- timing lookups ----------
  const S = T.scenes;
  const sceneAt = (t) => S.find((s) => t >= s.t && t < s.end) || S[S.length - 1];
  // time of the n-th word starting with `w` inside scene `id`
  function wt(id, w, n = 0) {
    const s = S[id - 1]; let k = -1;
    for (let i = s.w0; i < s.w1; i++) if (norm(T.words[i][0]).startsWith(norm(w)) && ++k === n) return T.words[i][1];
    throw Error(`word ${w} in scene ${id}`);
  }

  // ---------- assets ----------
  const cache = new Map();
  function load(src) {
    if (cache.has(src)) return cache.get(src);
    const p = new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(Error('img ' + src)); im.src = src; });
    const e = { p, im: null }; p.then((im) => (e.im = im)); cache.set(src, e);
    if (cache.size > 900) { for (const k of cache.keys()) { if (k.startsWith('assets/face') || k.startsWith('assets/mask')) { cache.delete(k); break; } } }
    return e;
  }
  const get = (src) => cache.get(src)?.im;
  const pad = (n, l) => String(n).padStart(l, '0');
  const FACE_N = T.faceFrames;
  const faceIdx = (t) => clamp(Math.round(t * FPS), 0, FACE_N - 1) + 1;
  const facePath = (t) => `assets/face/f${pad(faceIdx(t), 4)}.jpg`;
  const maskPath = (t) => `assets/mask/f${pad(faceIdx(t), 4)}.png`;
  const TELA = { s04: 48, s07: 39, s10: 60 };
  const telaPath = (k, i) => `assets/tela/${k}/f${pad(clamp(i, 0, TELA[k] - 1) + 1, 3)}.jpg`;
  const IMG = ['duo_crowd.jpg', 'streak400.jpg', 'duo_icon.png', 'duo_fly.png', 'ghosh.jpg', 'clouds.jpg', 'paper.jpg', 'grain.jpg', 'duo3d.jpg'];
  const img = (n) => get('assets/img/' + n);

  // ---------- canvases ----------
  const cv = document.getElementById('film'), X = cv.getContext('2d');
  const mk = (w = W, h = H) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const buf = mk(), B = buf.getContext('2d');           // scene buffer (for zoom-through)
  const lay = mk(), L = lay.getContext('2d');           // person / dim layer
  const lay2 = mk(), L2 = lay2.getContext('2d');
  let skyBg, darkBg;                                    // pre-rendered backgrounds

  // ---------- drawing helpers ----------
  function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
  function coverRect(iw, ih, w, h) { const s = Math.max(w / iw, h / ih); return [iw * s, ih * s]; }
  function font(c, size, w = 700, fam = DISPLAY) { c.font = `${w} ${size}px ${fam}`; }

  // Pedro's frame cover-fitted into rect, zoomed `z` about focus (fx,fy in frame units), room dimmed through the matte.
  // mode: 'all' (face + dim), 'person' (cut-out only, into L)
  function face(c, t, rx, ry, rw, rh, z = 1, fx = .58, fy = .4, opt = {}) {
    const im = get(facePath(t)), mk_ = get(maskPath(t));
    if (!im) return;
    const [cw, ch] = coverRect(720, 1280, rw, rh);
    // at z=1 the frame covers the rect with the focus as central as the cover allows; zoom happens about the focus
    const x1 = clamp(rx + rw / 2 - cw * fx, rx + rw - cw, rx), y1 = clamp(ry + rh / 2 - ch * fy, ry + rh - ch, ry);
    const Px = x1 + cw * fx, Py = y1 + ch * fy, w = cw * z, h = ch * z;
    const x = clamp(Px - w * fx, rx + rw - w, rx), y = clamp(Py - h * fy, ry + rh - h, ry);
    c.save(); c.beginPath(); c.rect(rx, ry, rw, rh); c.clip();
    const grade = 'contrast(1.06) saturate(.9) brightness(1.02)';
    if (!mk_) { c.filter = grade; c.drawImage(im, x, y, w, h); c.filter = 'none'; c.restore(); return; }
    // portrait look: the room blurred and darkened, Pedro sharp on top (his cut-out stays in `lay` for frame-break)
    const dim = +C('escurecer_fundo', .45);
    c.filter = `blur(${(9 * w / 1080).toFixed(1)}px) brightness(${1 - dim}) saturate(.7)`; c.drawImage(im, x, y, w, h); c.filter = 'none';
    if (opt.under) opt.under(c);
    L.setTransform(1, 0, 0, 1, 0, 0); L.clearRect(0, 0, W, H); L.globalCompositeOperation = 'source-over';
    L.filter = grade; L.drawImage(im, x, y, w, h); L.filter = 'none';
    L.globalCompositeOperation = 'destination-in'; L.drawImage(mk_, x, y, w, h); L.globalCompositeOperation = 'source-over';
    c.drawImage(lay, 0, 0);
    // soft vignette (no glow, just falloff)
    const g = c.createRadialGradient(rx + rw / 2, ry + rh * .42, rh * .25, rx + rw / 2, ry + rh * .5, rh * .75);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.4)'); c.fillStyle = g; c.fillRect(rx, ry, rw, rh);
    c.restore();
  }
  // Pedro's cut-out from the last face() call drawn over c (same coordinates)
  const personOver = (c) => c.drawImage(lay, 0, 0);

  // two-stage punch-in (digital zoom): keys = [[time, scale], ...]; snaps in 0.16 s
  function punch(t, keys, base = 1) {
    let z = base;
    for (const [k, s] of keys) z = lerp(z, s, outExpo(pr(t, k - .03, .16)));
    return z;
  }

  // ---------- captions (legendas-voz) ----------
  const HL = new Set(String(C('destaques', 'duolingo,50,milhoes,churn,calculam,numero,voltar,amanha,reune,sinais,notificacao,widget,icone,licoes,errou,falhou,so,importa,agir,hora,certa,wifi,redes,dias,casa,antes,silencioso,normal,vibracao,desliga,ligue,importantes,amigo,ranking,sequencia,planejada,analise,comenta')).split(',').map((x) => norm(x.trim())).filter(Boolean));
  function caption(c, t, y = CAP_Y) {
    if (C('legendas', true) === false) return;
    const ch = T.chunks.find((k) => t >= k.t && t < k.end);
    if (!ch) return;
    const p = outBack(pr(t, ch.t, .14)), s = lerp(.9, 1, p);
    const size = CAP_SIZE;
    font(c, size, 700);
    const words = ch.words.map(([w]) => ({ w: w.toUpperCase(), hl: HL.has(norm(w)) }));
    const sp = size * .42, maxW = 960;
    const lines = [[]]; let lw = 0;
    for (const o of words) {
      o.m = c.measureText(o.w).width;
      if (lines[lines.length - 1].length && lw + sp + o.m > maxW) { lines.push([]); lw = 0; }
      lines[lines.length - 1].push(o); lw += (lw ? sp : 0) + o.m;
    }
    const lh = size * 1.0;
    c.save(); c.translate(W / 2, y); c.scale(s, s);
    c.textBaseline = 'middle'; c.lineJoin = 'round';
    lines.forEach((ln, i) => {
      const tw = ln.reduce((a, o, j) => a + o.m + (j ? sp : 0), 0);
      let x = -tw / 2; const yy = (i - (lines.length - 1) / 2) * lh;
      for (const o of ln) {
        c.lineWidth = size * .2; c.strokeStyle = 'rgba(6,6,10,.92)'; c.strokeText(o.w, x, yy);
        c.fillStyle = o.hl ? ACC : '#FFFFFF'; c.fillText(o.w, x, yy); x += o.m + sp;
      }
    });
    c.restore();
  }

  // ---------- code editor (recreated snippets) ----------
  const KW = /\b(if|else|return|List|str|new)\b/g;
  function tokens(line) {
    // [{s, col}] — comments green, strings ink, keywords dim
    const tr = line.trimStart();
    if (tr.startsWith('//') || tr.startsWith('<!--')) return [{ s: line, col: COM }];
    const out = []; let i = 0;
    const re = /("[^"]*"|\b(?:if|else|return|List|str)\b)/g; let m;
    while ((m = re.exec(line))) {
      if (m.index > i) out.push({ s: line.slice(i, m.index), col: INK });
      out.push({ s: m[0], col: m[0][0] === '"' ? '#C9CDE0' : DIM }); i = m.index + m[0].length;
    }
    if (i < line.length) out.push({ s: line.slice(i), col: INK });
    return out;
  }
  // one glyph per cell: canvas can't switch off JetBrains Mono's ligatures (== would become ≡)
  const mono = (c, s, x, y, cw) => { for (let i = 0; i < s.length; i++) if (s[i] !== ' ') c.fillText(s[i], x + i * cw, y); };
  // spec: {lines, size, x, y, hl:[{find, line?, t, n?}], reveal}
  function code(c, t, s0, spec) {
    const size = spec.size || 42, lh = size * 1.52;
    font(c, size, 500, MONO);
    const cw = c.measureText('M').width;
    const x0 = spec.x ?? 84, y0 = spec.y ?? 560;
    const lt = t - s0;
    // where each highlight sits
    const boxes = spec.hl.map((h) => {
      let li = h.line ?? spec.lines.findIndex((l) => l.includes(h.find));
      const col = spec.lines[li].indexOf(h.find, h.from || 0);
      return { ...h, li, x: x0 + col * cw - 6, y: y0 + li * lh - size * .78, w: h.find.length * cw + 12, h: size * 1.18 };
    });
    // camera: drift toward the newest highlight
    let fx = W / 2, fy = y0 + spec.lines.length * lh / 2, z = 1 + .02 * pr(t, s0, 4);
    for (const b of boxes) { const p = inOut(pr(t, b.t, .45)); fx = lerp(fx, b.x + b.w / 2, p * .35); fy = lerp(fy, b.y + b.h / 2, p * .35); z = lerp(z, (spec.zoom || 1.06), p * .6); }
    c.save();
    c.translate(W / 2, fy); c.scale(z, z); c.translate(-fx, -fy);
    // editor window over the animated background (no border, no glow: a darker pane)
    const maxLen = Math.max(...spec.lines.map((l) => l.length)), pw = maxLen * cw + 96, ph = spec.lines.length * lh + 70;
    const pp = outExpo(pr(lt, 0, .22));
    c.fillStyle = `rgba(9,9,13,${.82 * pp})`; rr(c, x0 - 48, y0 - lh - 6 + (1 - pp) * 30, pw, ph, 30); c.fill();
    // selections
    for (const b of boxes) {
      const p = outExpo(pr(t, b.t, .14)); if (p <= 0 || (b.end && t > b.end)) continue;
      c.fillStyle = SEL; rr(c, b.x, b.y, b.w * p, b.h, 4); c.fill();
    }
    c.textBaseline = 'alphabetic';
    spec.lines.forEach((line, i) => {
      const rv = spec.reveal === false ? 1 : outCubic(pr(lt, .02 + i * .035, .16));
      if (rv <= 0) return;
      c.save(); c.beginPath(); c.rect(x0 - 10, y0 + i * lh - lh, (line.length * cw + 30) * rv, lh * 1.3); c.clip();
      let x = x0;
      for (const tk of tokens(line)) { c.fillStyle = tk.col; mono(c, tk.s, x, y0 + i * lh, cw); x += tk.s.length * cw; }
      c.restore();
    });
    // selected text turns white on blue
    for (const b of boxes) {
      const p = outExpo(pr(t, b.t, .14)); if (p <= 0 || (b.end && t > b.end)) continue;
      c.save(); c.beginPath(); c.rect(b.x, b.y, b.w * p, b.h); c.clip(); c.fillStyle = '#FFFFFF';
      mono(c, b.find, b.x + 6, y0 + b.li * lh, cw); c.restore();
    }
    // caret after the last revealed line
    const last = spec.lines.length - 1, blink = Math.floor(t * 2.2) % 2 === 0;
    if (blink && !spec.noCaret) { c.fillStyle = INK; c.fillRect(x0 + spec.lines[last].length * cw + 6, y0 + last * lh - size * .8, size * .5, size * 1.0); }
    c.restore();
    return { boxes, z, fx, fy, cw, lh };
  }
  // map a point drawn inside code()'s camera to screen space
  const camPt = (r, x, y) => [W / 2 + (x - r.fx) * r.z, r.fy + (y - r.fy) * r.z];

  // animated background: Pedro's uploaded gradient-grain image, domain-warped and gradient-mapped per scene (WebGL)
  const PAL = {
    3: ['#07070A', '#123018', '#3D7A1C', '#7FD13B'],    // churn: Duolingo green
    6: ['#07070A', '#1A1440', '#3B2A8C', '#5B7CFF'],    // entry point: violet-blue
    8: ['#07070A', '#2A0F2E', '#6B2A6E', '#C25BD6'],    // crash: magenta
    11: ['#05090A', '#0A2A2C', '#14615E', '#2FC4B2'],   // Wi-Fi: teal
    12: ['#05090A', '#0B2238', '#1B4F86', '#3F8CFF'],   // fingerprint: blue
    14: ['#08070A', '#2A1530', '#5E2A63', '#9D6BFF'],   // ringer: purple
    15: ['#07070A', '#15122E', '#2E2670', '#5B4BD6'],   // frame break
    16: ['#07070A', '#2E1A08', '#7A4310', '#F0A030'],   // streak orange
    18: ['#07070A', '#301A06', '#8A4A0C', '#FFB03A'],   // streak card
    19: ['#06070A', '#10183A', '#22357A', '#3F6BFF'],   // dashboard
  };
  PAL[17] = PAL[16];
  const hex3 = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  let GL;
  function initGL() {
    const cnv = mk(540, 960), g = cnv.getContext('webgl', { preserveDrawingBuffer: true, antialias: false });
    const sh = (type, src) => { const o = g.createShader(type); g.shaderSource(o, src); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(o)); return o; };
    const pg = g.createProgram();
    g.attachShader(pg, sh(g.VERTEX_SHADER, 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;v.y=1.-v.y;gl_Position=vec4(p,0,1);}'));
    g.attachShader(pg, sh(g.FRAGMENT_SHADER, `precision highp float;
      uniform sampler2D img;uniform float t,seed;uniform vec3 c0,c1,c2,c3;uniform vec2 res;varying vec2 v;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p*=2.03;a*=.5;}return s;}
      void main(){
        vec2 uv=v;vec2 a=vec2(uv.x,uv.y*1.78);
        vec2 q=vec2(fbm(a*1.6+vec2(seed,t*.07)),fbm(a*1.6+vec2(5.2+seed,1.3)-t*.06));
        vec2 r=vec2(fbm(a*2.4+q*2.2+vec2(1.7,9.2)+t*.05),fbm(a*2.4+q*2.2+vec2(8.3,2.8)-t*.045));
        vec3 im=texture2D(img,uv*.75+.125+(r-.5)*.42).rgb;
        float l=dot(im,vec3(.3,.59,.11))*.7+fbm(a*1.2+r*1.5+t*.04)*.55-.18;
        l=clamp(l,0.,1.);
        vec3 g=l<.4?mix(c0,c1,l/.4):l<.75?mix(c1,c2,(l-.4)/.35):mix(c2,c3,(l-.75)/.25);
        g*=.45+.55*smoothstep(1.15,.15,length((uv-vec2(.5,.42))*vec2(1.,1.3)));
        g+=(h(floor(uv*res)+fract(t*7.)*91.)-.5)*.04;
        gl_FragColor=vec4(g,1);
      }`));
    g.linkProgram(pg); g.useProgram(pg);
    const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW);
    const loc = g.getAttribLocation(pg, 'p'); g.enableVertexAttribArray(loc); g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0);
    const tex = g.createTexture(); g.bindTexture(g.TEXTURE_2D, tex);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, img('grain.jpg'));
    const u = (k) => g.getUniformLocation(pg, k);
    GL = { cnv, g, u: { t: u('t'), seed: u('seed'), res: u('res'), c: [u('c0'), u('c1'), u('c2'), u('c3')] } };
    g.uniform2f(GL.u.res, 540, 960);
  }
  function dark(c, t, id = 6) {
    const { g, u, cnv } = GL, pal = PAL[id] || PAL[6];
    g.viewport(0, 0, 540, 960); g.uniform1f(u.t, t); g.uniform1f(u.seed, id * 3.7);
    pal.forEach((h, i) => g.uniform3fv(u.c[i], hex3(h)));
    g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
    c.drawImage(cnv, 0, 0, W, H);
  }
  function sky(c, t) {
    // clouds drift and breathe so the light scenes move too
    const z = 1.1 + .03 * Math.sin(t * .35), dx = noise(41, t * .25) * 40 + (t % 20) * -3, dy = noise(43, t * .2) * 30;
    c.save(); c.translate(W / 2 + dx, H / 2 + dy); c.scale(z, z); c.translate(-W / 2, -H / 2); c.drawImage(skyBg, 0, 0); c.restore();
  }
  // phone mockup with a frame of Pedro's screen recording
  function phone(c, frame, cx, cy, w, rot = 0, extra) {
    const h = w * 832 / 384, bez = w * .035;
    c.save(); c.translate(cx, cy); c.rotate(rot);
    c.fillStyle = 'rgba(10,20,40,.28)'; c.filter = 'blur(30px)'; rr(c, -w / 2 - bez + 20, -h / 2 - bez + 50, w + bez * 2, h + bez * 2, w * .14); c.fill(); c.filter = 'none';
    c.fillStyle = '#0B0B0E'; rr(c, -w / 2 - bez, -h / 2 - bez, w + bez * 2, h + bez * 2, w * .14); c.fill();
    c.save(); rr(c, -w / 2, -h / 2, w, h, w * .11); c.clip();
    if (frame) c.drawImage(frame, -w / 2, -h / 2, w, h);
    if (extra) extra(c, w, h);
    c.restore();
    c.restore();
  }
  // push banner (drawn in phone-local coords)
  function banner(c, w, p, title, body) {
    const bw = w * .92, bh = w * .27, y = lerp(-w * 1.15 - bh - 40, -w * 1.08 + 12, outExpo(p));
    c.save(); c.translate(0, y + (w * 832 / 384) / 2 - w * 1.08);
    c.fillStyle = 'rgba(248,248,250,.97)'; rr(c, -bw / 2, 0, bw, bh, bh * .26); c.fill();
    const ic = bh * .46; const icon = img('duo_fly.png');
    c.fillStyle = '#58CC02'; rr(c, -bw / 2 + bh * .2, bh * .27, ic, ic, ic * .25); c.fill();
    if (icon) c.drawImage(icon, -bw / 2 + bh * .2 + ic * .08, bh * .27 + ic * .08, ic * .84, ic * .84);
    const tx = -bw / 2 + bh * .2 + ic + bh * .16;
    font(c, bh * .15, 600); c.fillStyle = '#6B6E7C'; c.textBaseline = 'top'; c.fillText('DUOLINGO · agora', tx, bh * .2);
    font(c, bh * .17, 600); c.fillStyle = '#16161A'; c.fillText(title, tx, bh * .42);
    font(c, bh * .15, 500); c.fillStyle = '#3B3D48'; c.fillText(body, tx, bh * .66);
    c.restore();
  }
  function chip(c, x, y, text, p, opt = {}) {
    if (p <= 0) return;
    const size = opt.size || 34; font(c, size, 500, MONO);
    const w = c.measureText(text).width + size * 1.1, h = size * 1.7, s = lerp(.6, 1, outBack(p));
    c.save(); c.translate(x, y); c.rotate(opt.rot || 0); c.scale(s, s);
    c.fillStyle = opt.bg || SEL; rr(c, -w / 2, -h / 2, w, h, 10); c.fill();
    c.fillStyle = opt.fg || '#FFFFFF'; c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillText(text, 0, 2); c.textAlign = 'left';
    c.restore();
  }
  function sticker(c, im, x, y, w, p, rot = 0, crop) {
    if (!im || p <= 0) return;
    const [sx, sy, sw, sh] = crop || [0, 0, im.width, im.height];
    const h = w * sh / sw, s = lerp(.5, 1, outBack(p));
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
    c.fillStyle = 'rgba(0,0,0,.3)'; c.filter = 'blur(18px)'; c.fillRect(-w / 2 + 10, -h / 2 + 24, w, h); c.filter = 'none';
    c.save(); rr(c, -w / 2, -h / 2, w, h, 18); c.clip(); c.drawImage(im, sx, sy, sw, sh, -w / 2, -h / 2, w, h); c.restore();
    c.restore();
  }

  // ---------- code snippets (as shown by @ayoships; recreated, not his screenshots) ----------
  const CODE = {
    churn: ['// data/churn/a.java', 'List c = bi3.q(', '  "latest_tomorrow_prob",', '  "latest_record_date",', '  "previous_tomorrow_prob",', '  "previous_record_date");'],
    open: ['// app open', 'if (booleanExtra3) {', '  str = "shortcut";', '} else if (booleanExtra2) {', '  str = "widget";', '} else {', '  str = booleanExtra', '    ? "notification"', '    : "launcher";', '}', 'a("entry_point", str);', '', '// session_end event', '"num_sessions_completed_today"'],
    session: ['// session_end event', '"num_sessions_completed_today"', '"num_challenges_incorrect"', '', '// app_open event', '"crashed_since_last_open"'],
    wifi: ['// Wi-Fi reminder worker', 'qgt("type", "practice"),', '…', 'TriggerType.WIFI'],
    net: ['// network fingerprint', 'yz0.w("v2|gw=", gw,', '  "|dns=", dns,', '  "|net=", net);', 'getInstance("SHA-256");', '', '// NetworkSightingRecord', 'firstSeenEpochDay', 'lastSeenEpochDay', 'daysSeen'],
    ringer: ['// notification tracking', 'if (ringerMode == 0) {', '  str = "silent";', '} else if (ringerMode != 1) {', '  str = "normal";', '} else {', '  str = "vibrate";', '}', 'qgt("ringer_mode", str)'],
    types: ['// notifications/b.java', 'if (i == 0)', '  return FRIEND_STREAK;', 'if (i == 1)', '  return STREAK_FREEZE;', 'if (i == 2)', '  return STREAK_EXTENDED;', 'if (i == 3)', '  return LEADERBOARD;', '…', 'Global((i + 1) % 4, …)'],
    // the reminder texts in the Portuguese the app itself uses (Pedro asked for this one in PT-BR)
    strings: ['<!-- strings.xml (pt-BR) -->', 'Não perca os lembretes da', '  Ofensiva de amigo com {name}!', '', 'Receba lembretes para ficar', '  no topo do ranking!', '', 'Deixe o Duo avisar quando seus', '  Bloqueios de ofensiva acabarem!'],
  };

  // ---------- scenes ----------
  const SC = {};
  // 1 hook: face, punch-in on DUOLINGO, the app icon lands beside the line
  SC[1] = (c, t, s) => {
    // frame 0 is already moving: the camera lands on Pedro (1.3 -> 1.03), then the two-stage punch-in
    const z = punch(t, [[wt(1, 'duolingo'), Z1], [wt(1, 'mantem'), Z2]], lerp(1.3, 1.03, outExpo(pr(t, 0, .4))));
    face(c, t, 0, 0, W, H, z);
    sticker(c, img('duo_icon.png'), 860, 1180, 190, pr(t, wt(1, 'duolingo'), .22), .14);
    caption(c, t);
  };
  // 2 UI world: the Duolingo crowd drops in on top, Pedro below, counter climbs
  SC[2] = (c, t, s) => {
    const lt = t - s.t, top = 900;
    face(c, t, 0, top, W, H - top, punch(t, [[wt(2, 'pessoas'), 1.08]], 1.0), .58, .36);
    const drop = outExpo(pr(lt, 0, .3));
    c.save(); c.translate(0, -top * (1 - drop));
    c.save(); c.beginPath(); c.rect(0, 0, W, top); c.clip();
    const im = img('duo_crowd.jpg'), kz = 1.02 + .05 * pr(lt, 0, 2);
    if (im) { const [w, h] = coverRect(im.width, im.height, W, top - 150); c.save(); c.translate(W * .52, (top - 150) / 2); c.scale(kz, kz); c.drawImage(im, -w * .52, -h / 2, w, h); c.restore(); }
    c.fillStyle = BG; c.fillRect(0, top - 150, W, 150);
    font(c, 30, 500, MONO); c.fillStyle = COM; c.textBaseline = 'alphabetic'; c.fillText(C('contador_rotulo', '// pessoas usando o app'), 64, top - 98);
    const target = C('contador', '50.000.000'), digits = target.replace(/\D/g, ''), p = outCubic(pr(t, wt(2, '50') - .05, .55));
    font(c, 74, 700); c.fillStyle = '#FFFFFF'; c.fillText(p >= 1 ? target : Math.round(+digits * p).toLocaleString('pt-BR'), 64, top - 22);
    c.restore(); c.restore();
    caption(c, t, 1560);
  };
  // 3 churn folder: fields type in, the tomorrow-probability is computed, a week of daily runs ticks, zoom-through the decimal point
  SC[3] = (c, t, s) => {
    dark(c, t, 3);
    const r = code(c, t, s.t, { lines: CODE.churn, size: 44, y: 470, hl: [{ find: '"latest_tomorrow_prob"', t: wt(3, 'calculam') - .1 }] });
    const pc = pr(t, wt(3, 'calculam') + .05, .2);
    if (pc > 0) {
      const y = 1000, p = outExpo(pc);
      c.save(); c.translate(0, (1 - p) * 60);
      c.fillStyle = '#17171D'; rr(c, 84, y, 912, 330, 22); c.fill();
      font(c, 32, 500, MONO); c.fillStyle = DIM; c.textBaseline = 'alphabetic'; c.fillText('tomorrow_prob(você)', 124, y + 70);
      const val = C('prob_valor', '0.73'), lock = pr(t, wt(3, 'numero') + .1, .01) >= 1;
      const rnd = mulberry32(Math.floor(t * 20));
      const shown = lock ? val : '0.' + String(Math.floor(rnd() * 90 + 10));
      font(c, 190, 700); c.fillStyle = '#FFFFFF'; c.fillText(shown, 118, y + 270);
      // a week of daily runs
      const days = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'], d0 = wt(3, 'todo');
      days.forEach((d, i) => {
        const on = pr(t, d0 + i * .07, .08), x = 640 + i * 50, yy = y + 150;
        c.fillStyle = on > 0 ? SEL : '#2A2A33'; rr(c, x, yy, 38, 38 + 40 * on * 0, 6); c.fill();
        font(c, 24, 500, MONO); c.fillStyle = on > 0 ? '#fff' : DIM; c.fillText(d, x + 11, yy + 28);
      });
      font(c, 26, 500, MONO); c.fillStyle = DIM; c.fillText('todo dia', 640, y + 120);
      c.restore();
    }
    caption(c, t);
    font(c, 190, 700); return { through: [118 + c.measureText('0').width + c.measureText('.').width / 2, 1000 + 270 - 22] }; // the "." of 0.73
  };
  // 4 tomorrow: the streak screen on a phone in the sky; "DO YOU WISH TO GO BACK?" pops beside it
  SC[4] = (c, t, s) => {
    const lt = t - s.t; sky(c, t);
    phone(c, get(telaPath('s04', Math.min(14, Math.floor(lt * FPS)))), 400, 900, 560 * lerp(1, 1.04, pr(lt, 0, 1.4)), -.035);
    const g = img('ghosh.jpg');
    sticker(c, g, 790, 520, 520, pr(lt, .3, .2), .06, [118, 528, 300, 168]);
    caption(c, t);
  };
  // 5 face: "o Duolingo reúne estes sinais" — signal chips appear BEHIND Pedro
  SC[5] = (c, t, s) => {
    const z = punch(t, [[wt(5, 'duolingo'), Z1], [wt(5, 'sinais'), Z2]], 1.02);
    const sig = ['entry_point', 'lessons_today', 'incorrect', 'crashed', 'wifi', 'ringer_mode'], t0 = wt(5, 'reune');
    face(c, t, 0, 0, W, H, z, .58, .4, { under: (c) => sig.forEach((n, i) => {
      const a = (i / sig.length) * Math.PI * 2 - Math.PI / 2 + .3, x = 540 + Math.cos(a) * 330 + noise(i + 3, t) * 8, y = 640 + Math.sin(a) * 440;
      chip(c, x, y, n, pr(t, t0 + i * .1, .16), { size: 32, rot: noise(i, 1) * .08 });
    }) });
    caption(c, t);
  };
  // 6 entry point: notification / widget / icon selected as he says them, then lessons today
  SC[6] = (c, t, s) => {
    dark(c, t, 6);
    code(c, t, s.t, { lines: CODE.open, size: 40, y: 330, hl: [
      { find: '"notification"', t: wt(6, 'notificacao') }, { find: '"widget"', t: wt(6, 'widget') }, { find: '"launcher"', t: wt(6, 'icone') },
      { find: '"num_sessions_completed_today"', t: wt(6, 'licoes') }] });
    caption(c, t);
  };
  // 7 wrong answer in the app (Pedro's own recording), the counter ticks
  SC[7] = (c, t, s) => {
    const lt = t - s.t; sky(c, t);
    phone(c, get(telaPath('s07', 8 + Math.floor(lt * FPS))), 430, 900, 560, .03);
    chip(c, 760, 560, 'incorrect += 1', pr(lt, .62, .16), { size: 36, rot: -.05 });
    caption(c, t);
  };
  // 8 session + crash fields
  SC[8] = (c, t, s) => {
    dark(c, t, 8);
    code(c, t, s.t, { lines: CODE.session, size: 42, y: 560, hl: [
      { find: '"num_challenges_incorrect"', t: s.t + .05 }, { find: '"crashed_since_last_open"', t: wt(8, 'falhou') }] });
    caption(c, t);
  };
  // 9 turn: only matters if they act — the composition breathes
  SC[9] = (c, t, s) => {
    const z = punch(t, [[wt(9, 'so'), Z1], [wt(9, 'agir'), Z2]], 1.0);
    face(c, t, 0, 0, W, H, z);
    caption(c, t);
  };
  // 10 the right moment: calendar of the streak, the reminder drops in
  SC[10] = (c, t, s) => {
    const lt = t - s.t; sky(c, t);
    const tb = wt(10, 'hora') - .1;
    phone(c, get(telaPath('s10', Math.floor(lt * FPS))), 540, 930, 600 * lerp(1, 1.05, pr(lt, 0, 1.7)), 0, (cc, w) =>
      banner(cc, w, pr(t, tb, .3), C('notif_titulo', 'Hora da lição!'), C('notif_texto', 'Só 5 minutinhos mantêm a ofensiva.')));
    caption(c, t);
  };
  // 11 Wi-Fi trigger; networks get logged; zoom-through the selection
  SC[11] = (c, t, s) => {
    dark(c, t, 11);
    const r = code(c, t, s.t, { lines: CODE.wifi, size: 46, y: 560, hl: [{ find: 'TriggerType.WIFI', t: wt(11, 'wi-fi') }] });
    const t0 = wt(11, 'registros'), nets = ['wifi_a91f…e2', 'wifi_7c04…b8', 'wifi_d3e9…41'];
    font(c, 38, 500, MONO); c.textBaseline = 'alphabetic';
    nets.forEach((n, i) => {
      const p = pr(t, t0 + i * .16, .1); if (p <= 0) return;
      const y = 1010 + i * 78; c.fillStyle = '#17171D'; rr(c, 84, y - 50, 620 * outExpo(p), 66, 10); c.fill();
      c.save(); c.beginPath(); c.rect(84, y - 50, 620 * outExpo(p), 66); c.clip();
      c.fillStyle = COM; c.fillText('+', 108, y); c.fillStyle = INK; c.fillText(n, 150, y); c.restore();
    });
    caption(c, t);
    const b = r.boxes[0]; return { through: camPt(r, b.x + b.w * .5, b.y + b.h / 2) };
  };
  // 12 network fingerprint: days seen climbs
  SC[12] = (c, t, s) => {
    dark(c, t, 12);
    const r = code(c, t, s.t, { lines: CODE.net, size: 42, y: 380, hl: [
      { find: '"v2|gw="', t: s.t + .1 }, { find: '"SHA-256"', t: wt(12, 'quantos') }, { find: 'daysSeen', t: wt(12, 'dias') },
      { find: 'firstSeenEpochDay', t: wt(12, 'apareceu') }, { find: 'lastSeenEpochDay', t: wt(12, 'apareceu') + .12 }] });
    const p = pr(t, wt(12, 'isso'), .9);
    if (p > 0) {
      const b = r.boxes[2], [x, y] = camPt(r, b.x + b.w + 30, b.y + b.h / 2);
      font(c, 46 * r.z, 700, MONO); c.fillStyle = INK; c.textBaseline = 'middle'; c.fillText('= ' + Math.max(1, Math.round(23 * outCubic(p))), x, y + 4);
    }
    caption(c, t);
  };
  // 13 face: at home, before the reminder — a trigger chip behind him
  SC[13] = (c, t, s) => {
    const z = punch(t, [[wt(13, 'casa'), Z1], [wt(13, 'antes'), Z2]], 1.02);
    face(c, t, 0, 0, W, H, z, .58, .4, { under: (c) => {
      chip(c, 270, 230, 'wifi == casa', pr(t, wt(13, 'casa'), .16), { size: 36, rot: -.06 });
      chip(c, 800, 330, 'lembrete →', pr(t, wt(13, 'antes'), .16), { size: 36, rot: .05 });
    } });
    caption(c, t);
  };
  // 14 ringer mode; a notification lands while the phone is silent
  SC[14] = (c, t, s) => {
    dark(c, t, 14);
    const tn = wt(14, 'chega');
    code(c, t, s.t, { lines: CODE.ringer, size: 42, y: 600, hl: [
      { find: '"silent"', t: wt(14, 'silencioso') }, { find: '"normal"', t: wt(14, 'normal') }, { find: '"vibrate"', t: wt(14, 'vibracao') },
      { find: 'qgt("ringer_mode", str)', t: wt(14, 'notificacao') }] });
    const p = pr(t, tn - .05, .3);
    if (p > 0) {
      c.save(); c.translate(W / 2, 0); const bw = 900, bh = 200, y = lerp(-bh - 20, 150, outExpo(p));
      c.fillStyle = 'rgba(32,32,40,.96)'; rr(c, -bw / 2, y, bw, bh, 44); c.fill();
      const ic = 104, icon = img('duo_fly.png');
      c.fillStyle = '#58CC02'; rr(c, -bw / 2 + 40, y + 48, ic, ic, 26); c.fill(); if (icon) c.drawImage(icon, -bw / 2 + 48, y + 56, ic - 16, ic - 16);
      c.textBaseline = 'top'; font(c, 30, 600); c.fillStyle = '#9A9DAE'; c.fillText('DUOLINGO · agora · silencioso', -bw / 2 + 172, y + 44);
      font(c, 38, 600); c.fillStyle = '#FFFFFF'; c.fillText(C('notif2_titulo', 'Sua ofensiva está em risco!'), -bw / 2 + 172, y + 92);
      font(c, 32, 500); c.fillStyle = '#C9CDE0'; c.fillText(C('notif2_texto', 'Faça uma lição antes da meia-noite.'), -bw / 2 + 172, y + 140);
      c.restore();
    }
    caption(c, t);
  };
  // 15 frame break: Pedro becomes the phone screen, notifications switch off, his head breaks out of the frame
  SC[15] = (c, t, s) => {
    const lt = t - s.t; dark(c, t, 15);
    const sw = 620, sh = sw * 16 / 9, cx = 540, cy = 1090 + 20 * (1 - outExpo(pr(lt, 0, .4)));
    const k = lerp(1.6, 1, outExpo(pr(lt, 0, .38)));
    c.save(); c.translate(cx, cy); c.scale(k, k); c.translate(-cx, -cy);
    const x = cx - sw / 2, y = cy - sh / 2, bez = 22;
    c.fillStyle = '#26262E'; rr(c, x - bez, y - bez, sw + bez * 2, sh + bez * 2, 70); c.fill(); c.fillStyle = '#0B0B0E'; rr(c, x - bez + 6, y - bez + 6, sw + bez * 2 - 12, sh + bez * 2 - 12, 64); c.fill();
    c.save(); rr(c, x, y, sw, sh, 52); c.clip();
    // Pedro sits a bit high in the screen so his head crosses the top bezel
    const fr = { x: x - sw * .15, y: y - sh * .46, w: sw * 1.3, h: sh * 1.3 };
    face(c, t, fr.x, fr.y, fr.w, fr.h, 1, .58, .4);
    // settings card with the toggle
    const off = outExpo(pr(t, wt(15, 'desliga') + .05, .18));
    const cy2 = y + sh - 230, shake = Math.sin(lt * 70) * 6 * (1 - pr(t, wt(15, 'desliga') + .05, .25)) * (off > 0 ? 1 : 0);
    c.fillStyle = 'rgba(24,24,30,.94)'; rr(c, x + 30 + shake, cy2, sw - 60, 150, 30); c.fill();
    font(c, 38, 600); c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.fillText('Notificações', x + 70 + shake, cy2 + 56);
    font(c, 26, 500); c.fillStyle = DIM; c.fillText(off > .5 ? 'desativadas' : 'Duolingo', x + 70 + shake, cy2 + 104);
    const tx = x + sw - 190 + shake, ty = cy2 + 50;
    c.fillStyle = off > .5 ? '#3A3A44' : '#58CC02'; rr(c, tx, ty, 116, 66, 33); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(tx + lerp(83, 33, off), ty + 33, 27, 0, Math.PI * 2); c.fill();
    c.restore();
    // break out: the cut-out of Pedro drawn again, only outside the screen
    c.save(); c.beginPath(); c.rect(0, 0, W, y + 30); c.clip(); personOver(c); c.restore();
    c.restore();
    caption(c, t, 1790);
  };
  // 16–17 notification categories: same shot, the selection moves on
  const types = (c, t, s, first) => {
    dark(c, t, first ? 16 : 17);
    code(c, t, S[15].t, { lines: CODE.types, size: 42, y: 420, zoom: first ? 1.05 : 1.1, reveal: first ? undefined : false, hl: [
      { find: 'FRIEND_STREAK', t: wt(16, 'pode') }, { find: 'STREAK_FREEZE', t: wt(16, 'ligue') },
      { find: 'STREAK_EXTENDED', t: wt(17, 'importantes') }, { find: 'LEADERBOARD', t: wt(17, 'progresso') }, { find: '(i + 1) % 4', t: wt(17, 'amigo') }] });
    caption(c, t);
  };
  SC[16] = (c, t, s) => types(c, t, s, true);
  SC[17] = (c, t, s) => types(c, t, s, false);
  // 18 the reminder texts; the streak card lands on "sequência"
  SC[18] = (c, t, s) => {
    dark(c, t, 18);
    code(c, t, s.t, { lines: CODE.strings, size: 40, y: 420, hl: [
      { find: 'Ofensiva de amigo', t: s.t + .05 }, { find: 'ranking', line: 5, t: wt(18, 'ranking') }, { find: 'Bloqueios de ofensiva', t: wt(18, 'sequencia') }] });
    sticker(c, img('streak400.jpg'), 800, 1215, 400, pr(t, wt(18, 'sequencia') + .05, .2), .07);
    caption(c, t);
  };
  // 19 pull-back reveal: Pedro full frame, then the shot pulls back into a dashboard of everything the app watches
  SC[19] = (c, t, s) => {
    const tp = wt(19, 'planejada'), p = inOut(pr(t, tp - .05, .7));
    const sig = String(C('painel_sinais', 'chance de voltar amanhã|origem da abertura|lições hoje|respostas erradas|falha do app|Wi-Fi de casa|modo do celular|tema do lembrete')).split('|');
    // dashboard (already built around him)
    dark(c, t, 19);
    const vx = 60, vy = 230, vw = 520, vh = vw * 16 / 9;
    c.save(); c.globalAlpha = 1;
    // header
    const ic = img('duo_icon.png'); if (ic) { c.save(); rr(c, 60, 92, 84, 84, 20); c.clip(); c.drawImage(ic, 60, 92, 84, 84); c.restore(); }
    font(c, 44, 600); c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.fillText(C('painel_titulo', 'Duolingo · sinais de retorno'), 168, 120);
    font(c, 28, 500, MONO); c.fillStyle = DIM; c.fillText(C('assinatura', 'análise: @pedroborela.dev'), 168, 160);
    // checklist
    const t0 = tp + .45;
    sig.forEach((n, i) => {
      const y = vy + 18 + i * 118, on = pr(t, t0 + i * .11, .12);
      c.fillStyle = '#16161C'; rr(c, 620, y, 400, 96, 18); c.fill();
      c.fillStyle = on > 0 ? SEL : '#2A2A33'; rr(c, 644, y + 26, 44, 44, 10); c.fill();
      if (on > 0) { c.strokeStyle = '#fff'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); const q = outCubic(on);
        c.moveTo(654, y + 49); c.lineTo(654 + 9 * Math.min(1, q * 2), y + 49 + 9 * Math.min(1, q * 2)); if (q > .5) c.lineTo(663 + 16 * (q - .5) * 2, y + 58 - 22 * (q - .5) * 2); c.stroke(); }
      font(c, 29, 600); c.fillStyle = on > 0 ? '#fff' : DIM; c.fillText(n, 708, y + 50);
    });
    // reminder bar
    const tb = t0 + sig.length * .11 + .1, pb = pr(t, tb, 1.3);
    c.fillStyle = '#16161C'; rr(c, 60, 1290, 960, 128, 22); c.fill();
    font(c, 30, 500, MONO); c.fillStyle = COM; c.fillText('// lembrete agendado', 96, 1336);
    c.fillStyle = '#2A2A33'; rr(c, 96, 1370, 700, 18, 9); c.fill(); c.fillStyle = SEL; rr(c, 96, 1370, 700 * outCubic(pb), 18, 9); c.fill();
    font(c, 34, 600); c.fillStyle = '#fff'; c.fillText(pb >= 1 ? 'enviar 19:00' : Math.round(pb * 100) + '%', 830, 1381);
    font(c, 24, 500, MONO); c.fillStyle = DIM; c.fillText(C('credito', 'trechos mostrados por @ayoships'), 60, 1860);
    c.restore();
    // Pedro: full frame -> panel
    const z = punch(t, [[wt(19, 'atencao'), 1.08]], 1.0);
    const rx = lerp(0, vx, p), ry = lerp(0, vy, p), rw = lerp(W, vw, p), rh = lerp(H, vh, p);
    c.save(); rr(c, rx, ry, rw, rh, 28 * p); c.clip();
    face(c, t, rx, ry, rw, rh, lerp(z, 1.05, p));
    c.restore();
    caption(c, t, lerp(CAP_Y, 1590, p));
  };

  // ---------- transitions ----------
  // zoom-through cut: the outgoing scene dives (~8x, radial smear) into a point, the next one lands from 2x
  const THROUGH = { 3: true, 11: true };
  function smear(c, src, cx, cy, z, amt) {
    const n = amt > .02 ? 6 : 1;
    for (let k = n - 1; k >= 0; k--) {
      const zz = z * (1 + k * .045 * amt);
      c.globalAlpha = k === 0 ? 1 : .22;
      c.save(); c.translate(cx, cy); c.scale(zz, zz); c.translate(-cx, -cy); c.drawImage(src, 0, 0); c.restore();
    }
    c.globalAlpha = 1;
  }

  function paint(t) {
    const s = sceneAt(t);
    X.setTransform(1, 0, 0, 1, 0, 0);
    X.fillStyle = BG; X.fillRect(0, 0, W, H);
    const TD = .34;
    if (THROUGH[s.id] && t > s.end - TD) {
      B.setTransform(1, 0, 0, 1, 0, 0); B.fillStyle = BG; B.fillRect(0, 0, W, H);
      const r = SC[s.id](B, t, s) || {}; const [cx, cy] = r.through || [W / 2, H / 2];
      const p = pr(t, s.end - TD, TD), z = Math.exp(Math.log(8) * p * p);
      smear(X, buf, cx, cy, z, pr(p, .55, .45));
      return;
    }
    const prev = S[s.id - 2];
    if (prev && THROUGH[prev.id] && t < s.t + .26) {
      B.setTransform(1, 0, 0, 1, 0, 0); B.fillStyle = BG; B.fillRect(0, 0, W, H);
      SC[s.id](B, t, s);
      const p = outExpo(pr(t, s.t, .26)), z = lerp(2.2, 1, p);
      smear(X, buf, W / 2, H / 2, z, 1 - p);
      return;
    }
    SC[s.id](X, t, s);
  }

  // what a frame needs loaded
  function needs(t) {
    const s = sceneAt(t), lt = t - s.t, list = [];
    if ([1, 2, 5, 9, 13, 15, 19].includes(s.id)) list.push(facePath(t), maskPath(t));
    if (s.id === 4) list.push(telaPath('s04', Math.min(14, Math.floor(lt * FPS))));
    if (s.id === 7) list.push(telaPath('s07', 8 + Math.floor(lt * FPS)));
    if (s.id === 10) list.push(telaPath('s10', Math.floor(lt * FPS)));
    return list;
  }

  async function seek(t) {
    t = clamp(+t || 0, 0, DUR - 1e-4);
    await ready;
    await Promise.all(needs(t).map((p) => load(p).p));
    paint(t);
  }

  const ready = (async () => {
    const faces = [['General Sans', 'fonts/GeneralSans-500.woff2', 500], ['General Sans', 'fonts/GeneralSans-600.woff2', 600], ['General Sans', 'fonts/GeneralSans-700.woff2', 700],
      ['JetBrains Mono', 'fonts/jetbrains-mono-latin-400-normal.woff2', 400], ['JetBrains Mono', 'fonts/jetbrains-mono-latin-500-normal.woff2', 500]];
    await Promise.all(faces.map(async ([f, u, w]) => { const ff = new FontFace(f, `url(${u})`, { weight: String(w) }); await ff.load(); document.fonts.add(ff); }));
    await Promise.all(IMG.map((n) => load('assets/img/' + n).p));
    // sky: the clouds, softened, with the paper texture multiplied in
    skyBg = mk(); const k = skyBg.getContext('2d'), cl = img('clouds.jpg');
    const [w, h] = coverRect(cl.width, cl.height, W, H); k.filter = 'blur(5px) saturate(.85)'; k.drawImage(cl, (W - w) / 2, (H - h) / 2, w, h); k.filter = 'none';
    k.globalCompositeOperation = 'multiply'; k.globalAlpha = .35; k.drawImage(img('paper.jpg'), 0, 0, W, H); k.globalAlpha = 1; k.globalCompositeOperation = 'source-over';
    k.fillStyle = 'rgba(14,14,16,.12)'; k.fillRect(0, 0, W, H);
    initGL();
    // dark: Pedro's black with the uploaded gradient-grain image barely glowing through
    darkBg = mk(W + 80, H + 120); const d = darkBg.getContext('2d');
    d.fillStyle = BG; d.fillRect(0, 0, W + 80, H + 120);
    d.globalAlpha = .13; d.filter = 'blur(40px) saturate(.6)'; d.drawImage(img('grain.jpg'), -200, 200, W + 480, H + 200); d.filter = 'none'; d.globalAlpha = 1;
  })();

  window.ready = ready;
  window.seek = seek;
  window.render = seek;

  // live preview: ?play runs the clock from the page (not used by the renderer)
  if (location.search.includes('play')) {
    const au = new Audio('out/mix.wav');
    addEventListener('click', () => { au.currentTime = 0; au.play(); const t0 = performance.now(); const loop = async () => { const t = (performance.now() - t0) / 1000; if (t < DUR) { await seek(t); requestAnimationFrame(loop); } }; loop(); }, { once: true });
    ready.then(() => seek(1.2));
  } else ready.then(() => seek(0));
})();
