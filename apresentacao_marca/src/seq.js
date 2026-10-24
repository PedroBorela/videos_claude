// Sequência de frames pré-capturada (capture/<id>/ ou flow/<id>/), indexada por tempo local.
// at() só resolve depois de a imagem estar decodificada: o primeiro seek nunca pinta um frame vazio.
const LRU = 120;
const cache = new Map(); // url -> Promise<HTMLImageElement>

const load = (url) => {
  if (cache.has(url)) { const p = cache.get(url); cache.delete(url); cache.set(url, p); return p; }
  const img = new Image();
  img.src = url;
  const p = img.decode().then(() => img);
  cache.set(url, p);
  if (cache.size > LRU) cache.delete(cache.keys().next().value);
  return p;
};

export class FrameSeq {
  constructor(dir) { this.dir = dir; this.meta = null; }
  async load() {
    this.meta = await (await fetch(`${this.dir}/meta.json`)).json();
    this.frames = this.meta.frames; this.fps = this.meta.fps || 30; this.dur = this.frames / this.fps;
    return this;
  }
  index(tLocal) { return Math.min(this.frames - 1, Math.max(0, Math.round(tLocal * this.fps))); }
  at(tLocal) { return load(`${this.dir}/f${String(this.index(tLocal)).padStart(4, '0')}.jpg`); }
  // Retângulo de um alvo do HUD no frame de tLocal, em fração da imagem [x, y, w, h] (0..1) ou null.
  target(key, tLocal) {
    const r = this.meta.targets?.[key]?.[this.index(tLocal)];
    if (!r) return null;
    const { vw, vh } = this.meta;
    return [r[0] / vw, r[1] / vh, r[2] / vw, r[3] / vh];
  }
}
