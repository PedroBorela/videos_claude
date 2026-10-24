// post.js: one WebGL pass over the composed picture = the VHS/CRT look (crt-vhs, after vj_reel/src/shaders.js CRT_FRAG).
// Chromatic aberration, block glitch (horizontal tears), aperture grille + scanlines, grain, vignette. Pure function of
// the uniforms: the seed is the frame number, never Math.random.
const VERT = `attribute vec2 p; varying vec2 vUv; void main(){ vUv = p * .5 + .5; vUv.y = 1. - vUv.y; gl_Position = vec4(p, 0., 1.); }`;
const FRAG = `precision highp float;
uniform sampler2D tSrc; uniform vec2 uOut; uniform float uFrame, uCA, uGlitch, uScan, uGrain, uVig;
varying vec2 vUv;
float h1(float x) { return fract(sin(x * 127.1) * 43758.5453); }
float h3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
void main() {
  vec2 uv = vUv;
  // block glitch: a few horizontal bands slide sideways, the band layout changes every 2 frames
  float fr = floor(uFrame / 2.);
  float band = floor(uv.y * (18. + 30. * h1(fr + 3.)));
  float hb = h1(band * 7.13 + fr * 1.7);
  float tear = step(1. - .35 * uGlitch, hb) * (h1(band + fr * 9.1) - .5) * .22 * uGlitch;
  uv.x += tear;
  float ca = (uCA + 14. * uGlitch * hb) / uOut.x;
  vec3 c = vec3(texture2D(tSrc, uv + vec2(ca, 0.)).r, texture2D(tSrc, uv).g, texture2D(tSrc, uv - vec2(ca, 0.)).b);
  vec2 f = floor(vUv * uOut);
  float k = mod(f.x, 3.); vec3 m = vec3(k < .5 ? 1. : 0., k > .5 && k < 1.5 ? 1. : 0., k > 1.5 ? 1. : 0.);
  c *= mix(vec3(1.), m * 2.2 + .25, .22 * uScan) * (1. + .06 * uScan);
  c *= 1. - .16 * uScan * step(1.5, mod(f.y, 3.));
  c += (h3(vec3(f, uFrame)) - .5) * uGrain;
  c *= 1. - uVig * pow(length(vUv - .5) * 1.35, 2.2);
  gl_FragColor = vec4(clamp(c, 0., 1.), 1.);
}`;

export function makePost(W, H) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const gl = cv.getContext('webgl', { preserveDrawingBuffer: true, premultipliedAlpha: false, antialias: false });
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); gl.useProgram(pr);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const U = n => gl.getUniformLocation(pr, n);
  gl.uniform2f(U('uOut'), W, H); gl.viewport(0, 0, W, H);
  return (src, frame, o) => {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.uniform1f(U('uFrame'), frame); gl.uniform1f(U('uCA'), o.ca ?? 1.5); gl.uniform1f(U('uGlitch'), o.glitch ?? 0);
    gl.uniform1f(U('uScan'), o.scan ?? .5); gl.uniform1f(U('uGrain'), o.grain ?? .05); gl.uniform1f(U('uVig'), o.vig ?? .3);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    return cv;
  };
}
