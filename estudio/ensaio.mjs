// Ensaio e render por trechos. Qualquer filme do estúdio segue o contrato `window.seek(t)` (ou `render(t)`)
// pinta o quadro t. Aqui:
//  - hospedar(): serve a pasta do projeto num servidor próprio (as páginas usam caminhos absolutos como
//    /node_modules/…), injetando window.CONTROLES (valores ajustáveis) e, no ensaio, uma ponte postMessage.
//  - renderizar(): fotografa só os quadros de um trecho para o cache <projeto>/out/estudio/quadros/.
//  - montar(): codifica em blocos de 2 s só os blocos cujos quadros mudaram e junta tudo sem recodificar
//    (concat -c copy), mais o áudio do projeto. H.264 yuv420p CRF 16, como pede o CLAUDE.md.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { ROOT } from './scan.mjs';
import { navegadores } from './sistema.mjs';

const PONTE = path.join(import.meta.dirname, 'public', 'ponte.js');
const BLOCO_S = 2;
const MIME = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json',
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml', gif: 'image/gif', mp4: 'video/mp4', webm: 'video/webm',
  wav: 'audio/wav', mp3: 'audio/mpeg', ogg: 'audio/ogg', woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf', otf: 'font/otf', glsl: 'text/plain', txt: 'text/plain', wasm: 'application/wasm' };

const projetoDir = (p) => {
  if (!p || /[\\/]|^\./.test(p) || p === 'estudio') throw new Error('projeto inválido');
  const d = path.join(ROOT, p);
  if (!fs.existsSync(path.join(d, 'index.html'))) throw new Error('esse projeto não tem index.html (não é um filme em código)');
  return d;
};
const dirCache = (p) => path.join(ROOT, p, 'out', 'estudio');
const lerJson = (f, v) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return v; } };

// ── configuração (estudio.json no projeto; o que faltar é deduzido) ─────────
export function config(projeto, dica = {}) {
  const d = projetoDir(projeto);
  const salvo = lerJson(path.join(d, 'estudio.json'), {});
  let w = 1080, h = 1920, fps = 30, dur = 0, pagina = 'index.html';
  try {
    const r = fs.readFileSync(path.join(d, 'render.mjs'), 'utf8');
    const m = r.match(/W\s*=\s*(\d+),\s*H\s*=\s*(\d+)/); if (m) { w = +m[1]; h = +m[2]; }
    const fp = r.match(/FPS\s*=\s*(\d+)/); if (fp) fps = +fp[1];
    const du = r.match(/DUR\s*=\s*([\d.]+)\s*[,;]/); if (du) dur = +du[1];
    if (/index\.html\?render/.test(r)) pagina = 'index.html?render';
  } catch { /* sem render.mjs */ }
  const audios = ['audio/mix.wav', 'out/mix.wav', 'audio.wav', 'out/score.wav', 'audio/track.wav', 'track.wav', 'out/audio.wav'];
  const audio = audios.find((a) => fs.existsSync(path.join(d, a))) || '';
  return { w, h, fps: +dica.fps || fps, dur: +dica.dur || dur, pagina, audio, seletor: '', controles: {}, ...salvo, projeto };
}
export function salvarConfig(projeto, c) {
  const d = projetoDir(projeto);
  const atual = lerJson(path.join(d, 'estudio.json'), {});
  const novo = { ...atual };
  for (const k of ['w', 'h', 'fps', 'dur', 'pagina', 'audio', 'seletor']) if (k in c) novo[k] = c[k];
  if (c.controles) {
    novo.controles = { ...(atual.controles || {}) };
    for (const [k, v] of Object.entries(c.controles)) if (novo.controles[k]) novo.controles[k] = { ...novo.controles[k], valor: v };
  }
  fs.writeFileSync(path.join(d, 'estudio.json'), JSON.stringify(novo, null, 2) + '\n');
  return config(projeto);
}
const valoresControles = (c) => Object.fromEntries(Object.entries(c.controles || {}).map(([k, v]) => [k, v?.valor]));

// ── hospedagem do filme ──────────────────────────────────────────────────────
const hosts = new Map();
export function hospedar(projeto) {
  if (hosts.has(projeto)) return Promise.resolve(hosts.get(projeto).porta);
  const d = projetoDir(projeto);
  const srv = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x');
    let rel = decodeURIComponent(u.pathname);
    if (rel === '/__estudio__/ponte.js') { res.writeHead(200, { 'Content-Type': MIME.js, 'Cache-Control': 'no-store' }); return fs.createReadStream(PONTE).pipe(res); }
    if (rel.endsWith('/')) rel += 'index.html';
    // os renders do estúdio servem as fontes do Windows em /sysfonts/ (Bahnschrift, Consolas…)
    const sys = rel.startsWith('/sysfonts/') ? path.join(process.env.WINDIR || 'C:/Windows', 'Fonts', path.basename(rel)) : null;
    const abs = sys || path.resolve(d, '.' + rel);
    if ((!sys && !abs.startsWith(d)) || !fs.existsSync(abs) || !fs.statSync(abs).isFile()) { res.writeHead(404); return res.end(); }
    const ext = path.extname(abs).slice(1).toLowerCase();
    const head = { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' };
    if (ext === 'html') {
      // valores dos controles antes de qualquer script do filme; a ponte só no ensaio (no render a página fica pura)
      const c = config(projeto);
      let html = fs.readFileSync(abs, 'utf8');
      const inj = `<script>window.CONTROLES=${JSON.stringify(valoresControles(c)).replace(/</g, '\\u003c')};</script>${u.searchParams.has('__ensaio') ? '<script src="/__estudio__/ponte.js"></script>' : ''}`;
      html = /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, (m) => m + inj) : inj + html;
      res.writeHead(200, head); return res.end(html);
    }
    const st = fs.statSync(abs);
    const rg = req.headers.range && /bytes=(\d*)-(\d*)/.exec(req.headers.range);
    if (rg) {
      const a = rg[1] ? +rg[1] : 0, b = rg[2] ? +rg[2] : st.size - 1;
      res.writeHead(206, { ...head, 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${a}-${b}/${st.size}`, 'Content-Length': b - a + 1 });
      return fs.createReadStream(abs, { start: a, end: b }).pipe(res);
    }
    res.writeHead(200, { ...head, 'Content-Length': st.size }); fs.createReadStream(abs).pipe(res);
  });
  return new Promise((ok, falha) => {
    srv.on('error', falha);
    srv.listen(0, '127.0.0.1', () => { const porta = srv.address().port; hosts.set(projeto, { srv, porta }); ok(porta); });
  });
}

// ── cache de quadros e blocos ────────────────────────────────────────────────
const nomeQ = (i) => `f${String(i).padStart(5, '0')}.jpg`;
export function estado(projeto, dica = {}) {
  const c = config(projeto, dica);
  const total = Math.max(0, Math.round(c.dur * c.fps));
  const qd = path.join(dirCache(projeto), 'quadros'), bd = path.join(dirCache(projeto), 'blocos');
  const tem = new Uint8Array(total);
  let mt = new Float64Array(total);
  try { for (const n of fs.readdirSync(qd)) { const m = /^f(\d{5})\.jpg$/.exec(n); if (m && +m[1] < total) { tem[+m[1]] = 1; mt[+m[1]] = fs.statSync(path.join(qd, n)).mtimeMs; } } } catch { /* vazio */ }
  const porBloco = BLOCO_S * c.fps, nb = Math.ceil(total / porBloco);
  const blocos = [];
  for (let b = 0; b < nb; b++) {
    const a = b * porBloco, z = Math.min(total, a + porBloco);
    let completos = 0, ultimo = 0;
    for (let i = a; i < z; i++) { completos += tem[i]; ultimo = Math.max(ultimo, mt[i]); }
    let enc = 0; try { enc = fs.statSync(path.join(bd, `b${String(b).padStart(4, '0')}.mp4`)).mtimeMs; } catch { /* sem bloco */ }
    blocos.push({ i: b, de: a / c.fps, ate: z / c.fps, quadros: z - a, completos, codificado: enc > 0, sujo: !enc || ultimo > enc });
  }
  const saida = path.join(dirCache(projeto), `${projeto}.mp4`);
  return {
    config: c, total, renderizados: tem.reduce((s, x) => s + x, 0), blocos, bloco_s: BLOCO_S,
    saida: fs.existsSync(saida) ? { arquivo: path.relative(ROOT, saida).split(path.sep).join('/'), mtime: fs.statSync(saida).mtimeMs } : null,
  };
}

// ── jobs ─────────────────────────────────────────────────────────────────────
const jobs = new Map();
export const job = (id) => jobs.get(id) || null;
let fila = Promise.resolve();   // um render por vez (o Chrome headless é pesado)

function puppeteerDe(projeto) {
  const tentativas = [path.join(ROOT, projeto), ROOT, ...fs.readdirSync(ROOT).map((x) => path.join(ROOT, x))];
  for (const d of tentativas) {
    try { return createRequire(path.join(d, 'package.json')).resolve('puppeteer-core'); } catch { /* tenta o próximo */ }
  }
  throw new Error('puppeteer-core não encontrado: rode `npm install` na pasta do Estúdio');
}
// CHROME no ambiente tem a palavra final; depois, os navegadores que o sistema costuma ter
const CHROMES = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', ...navegadores()].filter(Boolean);
function ffmpegExe() {
  const exe = process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg';
  for (const x of fs.readdirSync(ROOT)) { const p = path.join(ROOT, x, 'node_modules', 'ffmpeg-static', exe); if (fs.existsSync(p)) return p; }
  return 'ffmpeg';
}
const rodar = (args, j) => new Promise((ok, falha) => {
  const p = spawn(ffmpegExe(), ['-hide_banner', '-loglevel', 'error', '-y', ...args], { windowsHide: true });
  let err = ''; p.stderr.on('data', (d) => { err += d; });
  p.on('close', (c) => (c === 0 ? ok() : falha(new Error(err.slice(-800) || 'ffmpeg falhou'))));
  if (j) j.proc = p;
});

export function iniciar(projeto, { de = 0, ate = null, montar = true, tudo = false, dica = {} } = {}) {
  projetoDir(projeto);
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const j = { id, projeto, estado: 'na fila', fase: '', feitos: 0, total: 0, msg: '', erro: '', inicio: Date.now(), saida: null };
  jobs.set(id, j);
  fila = fila.then(() => executar(j, { de, ate, montar, tudo, dica })).catch((e) => { j.estado = 'erro'; j.erro = String(e.message || e); });
  return j;
}

async function executar(j, { de, ate, montar: deveMontar, tudo, dica }) {
  if (j.cancelar) { j.estado = 'cancelado'; return; }
  j.estado = 'rodando';
  const c = config(j.projeto, dica);
  if (!c.dur) {
    // descobre a duração pela própria página
    const w = await abrirTrabalhador(j, c);
    try { c.dur = await w.pg.evaluate(() => window.DUR || 0); } finally { await w.fechar(); }
    if (!c.dur) throw new Error('não sei a duração: defina "dur" na configuração');
    salvarConfig(j.projeto, { dur: c.dur });
  }
  const total = Math.round(c.dur * c.fps);
  const f0 = tudo ? 0 : Math.max(0, Math.floor(de * c.fps)), f1 = tudo ? total : Math.min(total, Math.ceil((ate ?? c.dur) * c.fps));
  if (f1 > f0) {
    j.fase = 'quadros'; j.total = f1 - f0; j.feitos = 0;
    j.de = f0 / c.fps; j.ate = f1 / c.fps; j.atual = j.de;   // para a agulha do render no Ensaio
    const qd = path.join(dirCache(j.projeto), 'quadros'); fs.mkdirSync(qd, { recursive: true });
    // um Chrome por trabalhador: duas abas no mesmo navegador travam (só a aba da frente é pintada)
    const n = Math.min(Math.max(1, +c.trabalhadores || 2), f1 - f0);
    let prox = f0;
    await Promise.all(Array.from({ length: n }, async () => {
      let w = await abrirTrabalhador(j, c);
      try {
        while (prox < f1 && !j.cancelar) {
          const f = prox++;
          let img;
          for (let tentativa = 0; !img; tentativa++) {
            try { img = await comLimite(foto(w.pg, c, f / c.fps), 90000, `quadro ${f} passou de 90 s`); }
            catch (e) {
              if (j.cancelar) return;
              if (tentativa >= 1) throw e;
              await w.fechar(); w = await abrirTrabalhador(j, c);   // reabre o Chrome e tenta o quadro de novo
            }
          }
          fs.writeFileSync(path.join(qd, nomeQ(f)), img);
          j.feitos++;
          j.atual = Math.max(j.atual, (f + 1) / c.fps);
        }
      } finally { await w.fechar(); }
    }));
    if (j.cancelar) { j.estado = 'cancelado'; return; }
  }
  if (deveMontar) await montar(j, c, total);
  j.estado = 'pronto'; j.fase = '';
}

const comLimite = (p, ms, msg) => Promise.race([p, new Promise((_, falha) => setTimeout(() => falha(new Error(msg)), ms))]);

async function abrirTrabalhador(j, c) {
  const puppeteer = (await import(pathToFileURL(puppeteerDe(j.projeto)).href)).default;
  const exe = CHROMES.find((p) => fs.existsSync(p));
  if (!exe) throw new Error('Chrome não encontrado');
  const porta = await hospedar(j.projeto);
  const browser = await puppeteer.launch({ executablePath: exe, headless: true, protocolTimeout: 0,
    args: ['--hide-scrollbars', '--force-color-profile=srgb', '--font-render-hinting=none', ...(process.platform === 'win32' ? ['--use-angle=d3d11', '--enable-gpu-rasterization', '--ignore-gpu-blocklist'] : ['--no-sandbox']), '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
  (j.navegadores ||= new Set()).add(browser);
  const fechar = async () => { j.navegadores.delete(browser); await browser.close().catch(() => {}); };
  try {
    const pg = (await browser.pages())[0] || await browser.newPage();
    await pg.setViewport({ width: c.w, height: c.h, deviceScaleFactor: 1 });
    await pg.goto(`http://127.0.0.1:${porta}/${c.pagina}`, { waitUntil: 'load', timeout: 120000 });
    await comLimite(pg.evaluate(async () => {
      const dorme = (ms) => new Promise((r) => setTimeout(r, ms));
      for (let i = 0; i < 3000 && !(window.render || window.seek); i++) await dorme(30);
      if (window.ready && typeof window.ready.then === 'function') await window.ready;
      for (let i = 0; i < 3000 && window.ready === false; i++) await dorme(30);
      if ('__ready' in window) for (let i = 0; i < 3000 && !window.__ready; i++) await dorme(30);
      if ('READY' in window) for (let i = 0; i < 3000 && window.READY !== true; i++) await dorme(30);
      if (document.fonts) await document.fonts.ready;
    }), 150000, 'a página do filme não ficou pronta em 150 s');
    return { pg, fechar };
  } catch (e) { await fechar(); throw e; }
}
async function foto(pg, c, t) {
  const err = await pg.evaluate(async (t) => { try { const f = window.render || window.seek; await f(t); return null; } catch (e) { return String(e && e.stack || e); } }, t);
  if (err) throw new Error(err);
  if (c.seletor) { const el = await pg.$(c.seletor); return el.screenshot({ type: 'jpeg', quality: 95 }); }
  return pg.screenshot({ type: 'jpeg', quality: 95, clip: { x: 0, y: 0, width: c.w, height: c.h } });
}

// recodifica só os blocos sujos e junta tudo
async function montar(j, c, total) {
  const base = dirCache(j.projeto), qd = path.join(base, 'quadros'), bd = path.join(base, 'blocos');
  fs.mkdirSync(bd, { recursive: true });
  const st = estado(j.projeto, c);
  const faltam = st.blocos.filter((b) => b.completos < b.quadros);
  if (faltam.length) throw new Error(`faltam quadros em ${faltam.length} bloco(s) (ex.: ${faltam[0].de.toFixed(1)}–${faltam[0].ate.toFixed(1)} s). Rode "Renderizar tudo" uma vez para encher o cache.`);
  const sujos = st.blocos.filter((b) => b.sujo);
  j.fase = 'blocos'; j.total = sujos.length; j.feitos = 0;
  if (sujos.length) { j.de = sujos[0].de; j.ate = sujos.at(-1).ate; j.atual = j.de; }
  const porBloco = BLOCO_S * c.fps;
  for (const b of sujos) {
    if (j.cancelar) return;
    await rodar(['-framerate', String(c.fps), '-start_number', String(b.i * porBloco), '-i', path.join(qd, 'f%05d.jpg'), '-frames:v', String(b.quadros),
      '-vf', 'scale=out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p',
      '-x264-params', `keyint=${porBloco}:min-keyint=${porBloco}:scenecut=0`, '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
      path.join(bd, `b${String(b.i).padStart(4, '0')}.mp4`)], j);
    j.feitos++;
    j.atual = b.ate;
  }
  j.fase = 'juntando';
  const lista = path.join(base, 'blocos.txt');
  fs.writeFileSync(lista, st.blocos.map((b) => `file '${path.join(bd, `b${String(b.i).padStart(4, '0')}.mp4`).replace(/\\/g, '/')}'`).join('\n') + '\n');
  const soVideo = path.join(base, '_video.mp4');
  await rodar(['-f', 'concat', '-safe', '0', '-i', lista, '-c', 'copy', soVideo], j);
  const saida = path.join(base, `${j.projeto}.mp4`);
  const audio = c.audio && path.join(ROOT, j.projeto, c.audio);
  if (audio && fs.existsSync(audio)) await rodar(['-i', soVideo, '-i', audio, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-t', String(total / c.fps), '-movflags', '+faststart', saida], j);
  else await rodar(['-i', soVideo, '-c', 'copy', '-movflags', '+faststart', saida], j);
  fs.rmSync(soVideo, { force: true });
  j.saida = path.relative(ROOT, saida).split(path.sep).join('/');
}

export function cancelar(id) {
  const j = jobs.get(id);
  if (j) { j.cancelar = true; j.proc?.kill(); for (const b of j.navegadores || []) b.close().catch(() => {}); if (j.estado === 'na fila') j.estado = 'cancelado'; }
  return j;
}
