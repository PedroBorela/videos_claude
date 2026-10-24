// GLSL for the 15 looks (one shader, uLook selects) and the CRT/VHS post. Ported from estilo-vj/timeline.json:
// colours and parameters match its looks; every random value is hash(pixel, frame) → fully deterministic.
export const VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const LIB = /* glsl */ `
float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float h3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * vn(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
float ridged(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * (1.0 - abs(vn(p) * 2.0 - 1.0)); p = p * 2.1 + 9.3; a *= 0.5; } return s; }
float bayer4(vec2 p) { ivec2 q = ivec2(mod(p, 4.0)); int i = q.x + q.y * 4;
  int m[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5); return (float(m[i]) + 0.5) / 16.0; }
float lum(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
vec3 hex(float r, float g, float b) { return vec3(r, g, b) / 255.0; }
`;

export const LOOK_FRAG = /* glsl */ `
uniform sampler2D tSubj, tText;
uniform int uLook;
uniform float uFrame, uTime, uPunch;
uniform vec2 uRes;
varying vec2 vUv;
${LIB}
vec2 PX;                                   // one internal pixel in uv
vec4 S(vec2 uv) { return texture2D(tSubj, uv); }
float A(vec2 uv) { return texture2D(tSubj, uv).a; }
vec2 pixq(vec2 uv, float p) { return (floor(uv * uRes / p) + 0.5) * p / uRes; }
float blurA(vec2 uv, float r) { float s = 0.0; for (int i = 0; i < 12; i++) { float a = float(i) * 0.5236; s += A(uv + vec2(cos(a), sin(a)) * r * PX); } return s / 12.0; }
float erodeA(vec2 uv, float r) { return min(min(A(uv + vec2(r, 0) * PX), A(uv - vec2(r, 0) * PX)), min(A(uv + vec2(0, r) * PX), A(uv - vec2(0, r) * PX))); }
vec3 over(vec3 c, vec3 s, float a) { return mix(c, s, clamp(a, 0.0, 1.0)); }
float grain(vec2 px, float g) { return h3(vec3(floor(px / g), uFrame)); }
vec3 tvStatic(vec2 px) { return mix(hex(48.,48.,48.), hex(240.,240.,240.), pow(grain(px, 2.0), 1.3)); }
vec3 detail3(float l, vec3 a, vec3 b, vec3 c) { return l < 0.22 ? a : (l < 0.48 ? b : c); }

// ---- backgrounds that need more than a line ----
vec3 testCard(vec2 uv, vec3 base) {
  vec2 c = vec2(0.5, 0.53); float r = 0.46; vec2 d = (uv - c) * vec2(1.0, uRes.y / uRes.x);
  if (length(d) > r) return base;
  float x = d.x / (2.0 * r) + 0.5, y = d.y / (2.0 * r) + 0.5;
  vec3 bars[7] = vec3[7](hex(240.,240.,240.), hex(240.,240.,40.), hex(40.,220.,240.), hex(40.,220.,60.), hex(230.,40.,230.), hex(240.,40.,40.), hex(40.,40.,240.));
  if (y > 0.82) return mod(floor(x * 12.0), 2.0) < 1.0 ? hex(20.,20.,20.) : hex(235.,235.,235.);
  if (y > 0.64) return bars[int(clamp(floor(x * 7.0), 0.0, 6.0))];
  if (y > 0.5) return vec3(floor(x * 6.0) / 5.0);
  if (y > 0.34) { float f = x < 0.25 ? 2.0 : (x < 0.5 ? 3.0 : (x < 0.75 ? 4.0 : 6.0)); return vec3(step(0.5, fract(uv.x * uRes.x / f))); }
  if (y > 0.2) return mod(floor(x * 7.0), 2.0) < 1.0 ? bars[int(6.0 - floor(x * 7.0))] : hex(15.,15.,15.);
  if (y > 0.1) return abs(x - 0.5) < 0.004 || mod(floor(x * 40.0), 2.0) < 1.0 && y > 0.17 ? vec3(0.92) : hex(15.,15.,15.);
  return x < 0.5 ? hex(40.,210.,80.) : hex(230.,40.,60.);
}
vec3 marble(vec2 uv) {
  vec2 p = uv * vec2(2.2, 3.6); float t = uTime * 0.6;
  vec2 q = vec2(fbm(p + t * 0.1), fbm(p + vec2(5.2, 1.3)));
  vec2 r = vec2(fbm(p + 4.0 * q + vec2(1.7, 9.2) + t * 0.15), fbm(p + 4.0 * q + vec2(8.3, 2.8)));
  float v = fract(fbm(p + 4.0 * r) * 2.4 + t * 0.08) * 5.0;
  vec3 P[5] = vec3[5](hex(48.,16.,80.), hex(32.,64.,240.), hex(240.,16.,80.), hex(32.,192.,64.), hex(176.,16.,240.));
  int i = int(floor(v)); return mix(P[i], P[int(mod(float(i + 1), 5.0))], smoothstep(0.0, 1.0, fract(v)));
}
vec3 windows(vec2 uv, vec3 base) {
  vec3 c = base;
  for (int i = 0; i < 9; i++) {
    vec2 o = vec2(-0.05 + float(i) * 0.085, 0.03 + float(i) * 0.055), s = vec2(0.34, 0.15);
    vec2 q = (uv - o) * uRes;
    vec2 sz = s * uRes;
    if (q.x > 0.0 && q.y > 0.0 && q.x < sz.x && q.y < sz.y) {
      c = hex(216.,207.,184.);
      if (q.y > sz.y - 13.0) { c = hex(24.,56.,160.); if (q.x > sz.x - 26.0 && mod(q.x, 12.0) < 9.0 && q.y < sz.y - 3.0 && q.y > sz.y - 11.0) c = hex(200.,200.,200.); }
      else if (mod(q.y, 9.0) < 1.0 && q.x > 6.0 && q.x < sz.x * (0.4 + 0.5 * h1(vec2(float(i), floor(q.y / 9.0))))) c = hex(150.,145.,130.);
      if (q.x < 1.0 || q.y < 1.0 || q.x > sz.x - 1.0 || q.y > sz.y - 1.0) c = hex(20.,20.,30.);
    }
  }
  return c;
}
vec3 bubbles(vec2 px, vec3 c) {
  for (int L = 0; L < 2; L++) {
    float cs = L == 0 ? 46.0 : 28.0; vec2 p = px + vec2(0.0, -uTime * (L == 0 ? 26.0 : 40.0));
    vec2 id = floor(p / cs), f = p - id * cs;
    float hh = h1(id + float(L) * 13.0); if (hh > 0.55) continue;
    vec2 ce = vec2(0.25 + 0.5 * h1(id + 3.1), 0.25 + 0.5 * h1(id + 7.7)) * cs;
    float r = (L == 0 ? 9.0 + 9.0 * hh : 4.0 + 5.0 * hh) * (1.0 + 0.08 * sin(uTime * 6.0 + hh * 30.0));
    float d = length(f - ce);
    if (d < r) c = mix(c, hex(32.,48.,176.), 0.75);
    if (abs(d - r) < 1.4) c = hex(110.,128.,255.);
  }
  return c;
}
vec3 matrix(vec2 px) {
  vec2 cell = vec2(8.0, 11.0), id = floor(px / cell), f = fract(px / cell);
  float sp = 1.0 + floor(h1(vec2(id.x, 1.0)) * 3.0), head = mod(floor(uFrame * sp) + h1(vec2(id.x, 2.0)) * 99.0, 70.0);
  float dist = mod(head - (70.0 - id.y), 70.0); if (dist > 22.0) return vec3(0.0);
  vec2 g = floor(f * vec2(3.0, 5.0)); float on = step(0.45, h3(vec3(id, floor(uFrame / 3.0)) + vec3(g * 0.37, 0.0)));
  float edge = step(0.12, f.x) * step(f.x, 0.88) * step(0.1, f.y) * step(f.y, 0.92);
  return on * edge * (dist < 1.0 ? hex(200.,255.,210.) : hex(40.,220.,90.) * (1.0 - dist / 22.0));
}
float cracks(vec2 uv) {
  vec2 o = vec2(0.32, 0.6); vec2 d = (uv - o) * vec2(1.0, 1.78); float a = atan(d.y, d.x), r = length(d);
  vec2 p = vec2(a * 3.2, log(r + 0.02) * 3.0);
  vec2 i = floor(p), f = fract(p); float m1 = 9.0, m2 = 9.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), q = g + vec2(h1(i + g), h1(i + g + 5.0)) - f; float dd = dot(q, q); if (dd < m1) { m2 = m1; m1 = dd; } else if (dd < m2) m2 = dd; }
  return 1.0 - smoothstep(0.0, 0.06, sqrt(m2) - sqrt(m1));
}
vec3 neonGrid(vec2 px, vec3 base, vec3 line, vec3 tile, float cell) {
  vec2 id = floor(px / cell), f = mod(px, cell);
  vec3 c = h1(id + 4.0) < 0.1 ? tile : base;
  if (f.x < 2.5 || f.y < 2.5) c = line;
  return c;
}
vec3 plasma(vec2 uv) {
  float t = uTime * 1.6, v = sin(uv.x * 9.0 + t) + sin(uv.y * 11.0 - t * 1.3) + sin((uv.x + uv.y) * 7.0 + t * 0.7) + sin(length(uv - 0.5) * 18.0 - t);
  v = v * 0.25 + 0.5;
  return mix(mix(hex(240.,80.,32.), hex(240.,208.,64.), smoothstep(0.2, 0.6, v)), hex(240.,96.,128.), smoothstep(0.65, 1.0, v));
}
vec3 opArt(vec2 uv) {
  vec2 p = (uv - vec2(-0.35, 0.5)) * vec2(1.0, 1.78);
  float d = length(p) + 0.025 * sin(p.y * 14.0 + uTime * 2.0);
  float rings = step(0.5, fract(d * 26.0 - uTime * 0.6));
  float dots = step(0.35, length(fract(uv * uRes / 3.0) - 0.5));
  return vec3(mix(0.06, 0.92, rings) * mix(0.75, 1.0, dots));
}
vec3 streaks(vec2 px) {
  float row = floor(px.y / 5.0); float grp = floor(row / (1.0 + floor(h1(vec2(row, 3.0)) * 7.0)));
  vec3 P[6] = vec3[6](hex(16.,240.,240.), hex(80.,16.,240.), hex(240.,32.,224.), hex(240.,240.,64.), hex(48.,240.,96.), hex(48.,48.,240.));
  float k = h1(vec2(grp, floor(uFrame / 2.0)));
  vec3 c = P[int(floor(k * 6.0))];
  float seg = fract((px.x + uFrame * (20.0 + 40.0 * h1(vec2(grp, 9.0)))) / (60.0 + 140.0 * h1(vec2(grp, 4.0))));
  return c * (seg < 0.7 ? 1.0 : 0.65);
}
vec3 diagRain(vec2 px) {
  float an = radians(60.0); mat2 R = mat2(cos(an), -sin(an), sin(an), cos(an)); vec2 p = R * px;
  float row = floor(p.y / 3.0); float len = 20.0 + 100.0 * h1(vec2(row, 1.0));
  float s = fract((p.x - uFrame * 18.0 + h1(vec2(row, 2.0)) * 500.0) / (len * 2.2));
  vec3 P[4] = vec3[4](hex(240.,112.,48.), hex(240.,144.,80.), hex(240.,176.,112.), hex(240.,96.,96.));
  return s < 0.45 ? P[int(floor(h1(vec2(row, 3.0)) * 4.0))] : hex(232.,104.,64.);
}

void main() {
  PX = 1.0 / uRes;
  vec2 uv = vUv, px = uv * uRes;
  vec3 col = vec3(0.0);
  vec4 s = S(uv); float a = s.a, l = lum(s.rgb);
  vec2 sc = vec2(0.5, 0.42);                                   // subject centre
  int L = uLook;

  if (L == 1) {               // red glitter
    col = hex(240.,16.,46.); col = mix(col, hex(255.,90.,90.), 0.25 * exp(-length((uv - sc) * vec2(1.0, 1.6)) * 3.0));
    col = over(col, hex(255.,170.,170.), blurA(uv, 7.0) * 0.55);
    vec3 sub = l < 0.42 ? hex(16.,16.,16.) : hex(240.,240.,240.);
    if (l < 0.42 && h3(vec3(floor(px), uFrame)) > 0.65) sub = vec3(1.0);
    col = over(col, sub, step(0.5, a));
  } else if (L == 2) {        // test card + static
    col = testCard(uv, tvStatic(px));
    vec2 q = pixq(uv, 6.0); float o = 3.0 * PX.x;
    vec3 sub = vec3(floor(lum(S(q + vec2(o, 0)).rgb) * 4.0) / 3.0, floor(lum(S(q).rgb) * 4.0) / 3.0, floor(lum(S(q - vec2(o, 0)).rgb) * 4.0) / 3.0);
    float aa = max(A(q), max(A(q + vec2(o, 0)), A(q - vec2(o, 0))));
    col = mix(col, col * (sub * 0.9 + 0.05), step(0.5, aa) * 0.9);
  } else if (L == 3) {        // cyan lightning
    col = hex(46.,192.,240.);
    float r = ridged(uv * vec2(3.0, 5.0) + floor(uFrame / 3.0) * 7.31);
    col = mix(col, vec3(1.0), pow(r, 9.0) * 1.4 + pow(r, 4.0) * 0.25);
    vec2 q = pixq(uv, 4.0); float l4 = lum(S(q).rgb);
    col = over(col, detail3(l4, hex(16.,24.,40.), hex(48.,58.,88.), hex(136.,144.,168.)), step(0.5, A(q)));
  } else if (L == 4) {        // marble + RGB ghosts
    col = marble(uv);
    col = over(col, hex(224.,32.,240.), step(0.5, A(uv + vec2(0.17, 0.0))) * 0.95);
    col = over(col, hex(240.,16.,80.), step(0.5, a));
    vec2 u3 = uv - vec2(0.05, 0.0); float ol = step(0.5, A(u3)) - step(0.5, erodeA(u3, 2.0));
    col = over(col, hex(48.,224.,64.), ol);
  } else if (L == 5) {        // rgb noise + long shadow
    vec3 n = vec3(h3(vec3(px, uFrame)), h3(vec3(px, uFrame + 0.3)), h3(vec3(px, uFrame + 0.6))) - 0.5;
    col = clamp(hex(176.,112.,144.) + n * 0.7, 0.0, 1.0);
    if (h3(vec3(px, uFrame + 0.9)) < 0.08) col = hex(64.,224.,128.);
    vec2 d = vec2(0.5, -0.866) * 7.0 * PX; float sh = 0.0;
    for (int k = 1; k <= 40; k++) sh = max(sh, step(0.5, A(uv - d * float(k))) * (1.0 - float(k) / 46.0));
    col = over(col, hex(16.,16.,16.), sh * 0.92);
    col = over(col, hex(16.,16.,16.), step(0.5, a));
  } else if (L == 6) {        // static + thermal grey smear
    col = tvStatic(px);
    vec2 q = pixq(uv, 8.0); float v = 0.0, aa = 0.0;
    for (int k = -2; k <= 2; k++) { vec2 o = vec2(0.0, float(k) * 5.0) * PX; v += lum(S(q + o).rgb); aa += A(q + o); }
    v = floor(clamp(v / 5.0 * 1.4 + 0.1, 0.0, 1.0) * 5.0) / 4.0; aa /= 5.0;
    col = over(col, vec3(v), smoothstep(0.3, 0.7, aa));
  } else if (L == 7) {        // blue desktop stairs + dither + data drips
    col = windows(uv, hex(16.,16.,240.));
    float b = bayer4(px), idx = clamp(floor(l * 3.0 * 1.4 + (b - 0.5)), 0.0, 2.0);
    vec3 sub = idx < 0.5 ? hex(16.,16.,16.) : (idx < 1.5 ? hex(240.,32.,32.) : hex(240.,240.,240.));
    col = over(col, sub, step(0.5, a));
    float hx = h1(vec2(floor(px.x), 7.0));
    if (a < 0.5 && hx < 0.12) {
      float len = (10.0 + 50.0 * h1(vec2(floor(px.x), 9.0))) * fract((uFrame + hx * 40.0) / 11.0);
      for (int k = 1; k <= 15; k++) { if (float(k) * 4.0 > len) break; if (A(uv - vec2(0.0, float(k) * 4.0) * PX) > 0.5) { col = hx < 0.06 ? hex(240.,32.,32.) : vec3(1.0); break; } }
    }
  } else if (L == 8) {        // neon bubbles + halftone glow
    col = bubbles(px, hex(16.,16.,48.));
    col += hex(48.,64.,255.) * blurA(uv, 9.0) * 0.7;
    vec2 cell = floor(px / 3.0), ce = (cell + 0.5) * 3.0 / uRes; float lc = lum(S(ce).rgb), ac = A(ce);
    float r = 0.35 + lc * 1.9, d = length(px - (cell + 0.5) * 3.0);
    if (ac > 0.5 && d < r) col = lc > 0.62 ? hex(224.,232.,255.) : hex(64.,80.,255.);
  } else if (L == 9) {        // shatter + matrix + red blob
    col = matrix(px) * 0.9;
    vec2 d = (uv - vec2(0.5, 0.46)) * vec2(1.0, 1.78); float ang = atan(d.y, d.x);
    float rr = 0.36 + 0.05 * sin(ang * 3.0 + uTime) + 0.03 * vn(vec2(ang * 3.0, uTime * 2.0));
    if (length(d) < rr) col = hex(224.,16.,32.);
    float cr = cracks(uv); col = mix(col, vec3(1.0), cr); col += vec3(0.6, 0.8, 1.0) * cr * 0.3;
    col = over(col, l < 0.42 ? hex(10.,10.,10.) : hex(240.,240.,240.), step(0.5, a));
  } else if (L == 10) {       // synthwave grid + plasma oval + duotone
    col = neonGrid(px, hex(80.,16.,240.), hex(240.,32.,192.), hex(32.,192.,224.), 32.0);
    vec2 e = (uv - vec2(0.5, 0.45)) / vec2(0.43, 0.34); float ed = length(e);
    if (ed < 1.0) col = plasma(uv); if (abs(ed - 1.0) < 0.012) col = hex(255.,120.,220.);
    vec3 sub = mix(hex(48.,16.,240.), hex(160.,112.,255.), smoothstep(0.1, 0.6, l));
    if (uv.x < 0.49 && l > 0.3) sub = hex(64.,224.,240.);
    col = over(col, sub, step(0.5, a));
  } else if (L == 11) {       // warm noise + original colours
    vec3 P[5] = vec3[5](hex(240.,112.,80.), hex(240.,144.,112.), hex(240.,176.,112.), hex(240.,112.,112.), hex(240.,208.,144.));
    col = P[int(floor(grain(px, 2.0) * 5.0))];
    vec3 o = mix(vec3(l), s.rgb, 0.7); o = (o - 0.5) * 1.15 + 0.5;
    col = over(col, o, step(0.5, a));
  } else if (L == 12) {       // op-art panel
    col = hex(10.,10.,10.);
    if (uv.x > 0.07 && uv.x < 0.93 && uv.y > 0.1 && uv.y < 0.88) col = opArt(uv);
    col *= 1.0 - 0.6 * pow(length((uv - 0.5) * vec2(1.0, 0.8)) * 1.3, 2.0);
    col = over(col, detail3(l, hex(26.,26.,26.), hex(58.,58.,58.), hex(112.,112.,112.)), step(0.5, a));
  } else if (L == 13) {       // rainbow speed streaks
    col = streaks(px);
    float edge = step(0.5, a) - step(0.5, erodeA(uv, 3.0));
    col = over(col, detail3(l, hex(32.,16.,192.), hex(56.,40.,220.), hex(110.,100.,255.)), step(0.5, a));
    col = over(col, hex(64.,240.,64.), edge);
  } else if (L == 14) {       // orange diagonal rain + glitter silhouette
    col = diagRain(px);
    vec3 sub = hex(58.,26.,20.); if (h3(vec3(floor(px), uFrame)) > 0.8) sub = vec3(1.0);
    col = over(col, sub, step(0.5, a));
  } else {                    // 15: palette-cycle grid + snow oval + flat posterize
    float pc = floor(uFrame / 2.0);
    vec3 G[3] = vec3[3](hex(240.,40.,192.), hex(240.,240.,64.), hex(64.,224.,240.));
    col = neonGrid(px, G[int(mod(pc, 3.0))] * 0.95, G[int(mod(pc + 1.0, 3.0))], vec3(1.0), 26.0);
    vec2 e = (uv - vec2(0.5, 0.42)) / vec2(0.46, 0.38);
    if (length(e) < 1.0) { col = vec3(0.04); if (h3(vec3(floor(px / 2.0), uFrame)) > 0.82) col = vec3(1.0); col = mix(col, vec3(1.0), exp(-pow((uv.y - 0.5) * 9.0, 2.0)) * 0.85); }
    vec3 body = l < 0.25 ? hex(128.,16.,96.) : hex(240.,16.,176.), legs = l < 0.25 ? hex(140.,140.,20.) : hex(240.,240.,32.);
    col = over(col, uv.y < 0.25 ? legs : body, step(0.5, a));
  }

  col *= 1.0 + uPunch * 0.08;
  gl_FragColor = vec4(col, 1.0);
}`;

// full-res: nearest upscale (+0.6 px soften) and saturation
export const UPSCALE_FRAG = /* glsl */ `
uniform sampler2D tSrc; uniform vec2 uOut;
varying vec2 vUv;
void main() {
  vec2 o = 0.6 / uOut;
  vec3 c = (texture2D(tSrc, vUv + vec2(o.x, o.y)).rgb + texture2D(tSrc, vUv + vec2(-o.x, o.y)).rgb + texture2D(tSrc, vUv + vec2(o.x, -o.y)).rgb + texture2D(tSrc, vUv - o).rgb) * 0.25;
  float g = dot(c, vec3(0.299, 0.587, 0.114)); c = clamp(mix(vec3(g), c, 1.2), 0.0, 1.0);
  gl_FragColor = vec4(c, 1.0);
}`;

// chromatic aberration → CRT aperture grille → scanlines → film noise → vignette
export const CRT_FRAG = /* glsl */ `
uniform sampler2D tDiffuse, tText; uniform vec2 uOut, uTextRes; uniform float uFrame; uniform vec3 uAcc;
varying vec2 vUv;
float h3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
void main() {
  float ca = 2.25 / uOut.x;
  vec3 c = vec3(texture2D(tDiffuse, vUv + vec2(ca, 0.0)).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - vec2(ca, 0.0)).b);
  // words sit after the bloom (so they stay readable) but before the CRT: hard accent shadow + RGB fringe
  vec2 tp = 1.0 / uTextRes;
  float sh = texture2D(tText, vUv + vec2(-4.0, 4.0) * tp).a;
  c = mix(c, uAcc, sh * 0.95);
  vec4 t = texture2D(tText, vUv);
  float tr = texture2D(tText, vUv + vec2(ca, 0.0)).a, tb = texture2D(tText, vUv - vec2(ca, 0.0)).a;
  vec3 tc = t.rgb * 0.96;
  c = vec3(mix(c.r, tc.r, tr), mix(c.g, tc.g, t.a), mix(c.b, tc.b, tb));
  vec2 f = floor(vUv * uOut);
  float k = mod(f.x, 3.0); vec3 m = vec3(k < 0.5 ? 1.0 : 0.0, k > 0.5 && k < 1.5 ? 1.0 : 0.0, k > 1.5 ? 1.0 : 0.0);
  c *= mix(vec3(1.0), m * 2.2 + 0.25, 0.28) * 1.08;
  c *= 1.0 - 0.08 * step(1.5, mod(f.y, 3.0));
  c += (h3(vec3(f, uFrame)) - 0.5) * 0.08;
  c *= 1.0 - 0.25 * pow(length(vUv - 0.5) * 1.35, 2.2);
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;
