// Montagem: um vídeo feito à mão. Uma trilha principal de clipes em sequência (vídeo, imagem ou cartela de cor),
// camadas por cima (texto e imagem) e uma trilha de áudio (música, voz, efeitos).
// O projeto mora em <peça>/montagem.json. A exportação é um ffmpeg só: cada clipe é cortado, ajustado ao
// quadro e emendado; as camadas chegam como PNG desenhado pela própria prévia (o que se vê é o que sai);
// o som é mixado e normalizado. H.264 yuv420p CRF 16, -14 LUFS, como pede o CLAUDE.md.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { ROOT, META_FILE } from './scan.mjs';

export const FORMATOS = {
  '9:16': { w: 1080, h: 1920, nome: 'Reel / Story' }, '4:5': { w: 1080, h: 1350, nome: 'Feed' },
  '1:1': { w: 1080, h: 1080, nome: 'Quadrado' }, '16:9': { w: 1920, h: 1080, nome: 'Horizontal' },
};
const invalido = (m) => new Error(`${m} (inválido)`);
const num = (v, d, min, max) => { const n = Number(v); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : d; };
const cor = (v, d = '#000000') => (/^#[0-9a-f]{6}$/i.test(String(v || '')) ? String(v).toLowerCase() : d);
const idOk = (s) => /^[a-z0-9][a-z0-9_-]{0,63}$/.test(String(s || ''));
const dentro = (base, abs) => abs === base || abs.startsWith(base + path.sep);
const slug = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48);
const r3 = (v) => Math.round(v * 1000) / 1000;

// ── documento ───────────────────────────────────────────────────────────────
export function vazio({ formato = '9:16', fps = 30 } = {}) {
  const f = FORMATOS[formato] || FORMATOS['9:16'];
  return { versao: 1, formato: FORMATOS[formato] ? formato : '9:16', w: f.w, h: f.h, fps, fundo: '#000000', clipes: [], camadas: [], audios: [] };
}

// aceita só o que o editor sabe desenhar e o ffmpeg sabe montar
export function normalizar(d = {}) {
  const base = vazio({ formato: d.formato, fps: [24, 25, 30, 60].includes(+d.fps) ? +d.fps : 30 });
  const caminho = (a) => { const s = String(a || '').replace(/\\/g, '/'); return s && !s.startsWith('/') && !s.split('/').includes('..') ? s.slice(0, 400) : ''; };
  const usados = new Set();
  const id = (v) => { let x = idOk(v) ? v : Math.random().toString(36).slice(2, 9); while (usados.has(x)) x += 'x'; usados.add(x); return x; };
  base.fundo = cor(d.fundo);
  base.clipes = (Array.isArray(d.clipes) ? d.clipes : []).slice(0, 400).map((c) => {
    const tipo = ['video', 'imagem', 'cor'].includes(c.tipo) ? c.tipo : null;
    if (!tipo) return null;
    const arquivo = tipo === 'cor' ? '' : caminho(c.arquivo);
    if (tipo !== 'cor' && !arquivo) return null;
    const o = { id: id(c.id), tipo, arquivo, nome: String(c.nome || '').slice(0, 120), ajuste: c.ajuste === 'conter' ? 'conter' : 'cobrir',
      fadeIn: num(c.fadeIn, 0, 0, 5), fadeOut: num(c.fadeOut, 0, 0, 5) };
    if (tipo === 'video') {
      o.origDur = num(c.origDur, 0, 0, 36000);
      o.ini = num(c.ini, 0, 0, 36000);
      o.fim = num(c.fim, o.origDur || o.ini + 1, o.ini + 0.05, 36000);
      o.vel = num(c.vel, 1, 0.5, 4); o.volume = num(c.volume, 1, 0, 2); o.mudo = !!c.mudo;
    } else {
      o.dur = num(c.dur, 3, 0.1, 600);
      if (tipo === 'cor') o.cor = cor(c.cor, '#101412');
    }
    return o;
  }).filter(Boolean);
  base.camadas = (Array.isArray(d.camadas) ? d.camadas : []).slice(0, 400).map((c) => {
    if (!['texto', 'imagem'].includes(c.tipo)) return null;
    const ini = num(c.ini, 0, 0, 36000);
    const o = { id: id(c.id), tipo: c.tipo, ini, fim: num(c.fim, ini + 2, ini + 0.05, 36000), x: num(c.x, 0.5, 0, 1), y: num(c.y, 0.5, 0, 1), fade: !!c.fade };
    if (c.tipo === 'texto') Object.assign(o, { texto: String(c.texto ?? '').slice(0, 2000), fonte: String(c.fonte || 'Bahnschrift').slice(0, 60), peso: [400, 600, 700, 800].includes(+c.peso) ? +c.peso : 700,
      tam: num(c.tam, 6, 1, 30), cor: cor(c.cor, '#ffffff'), fundo: c.fundo === 'caixa' ? 'caixa' : 'nenhum', corFundo: cor(c.corFundo), alinhar: ['esquerda', 'direita'].includes(c.alinhar) ? c.alinhar : 'centro', caixaAlta: !!c.caixaAlta });
    else Object.assign(o, { arquivo: caminho(c.arquivo), larg: num(c.larg, 0.4, 0.02, 2) });
    return o;
  }).filter(Boolean);
  base.audios = (Array.isArray(d.audios) ? d.audios : []).slice(0, 200).map((a) => {
    const arquivo = caminho(a.arquivo);
    if (!arquivo) return null;
    return { id: id(a.id), arquivo, nome: String(a.nome || '').slice(0, 120), ini: num(a.ini, 0, 0, 36000), corte: num(a.corte, 0, 0, 36000), dur: num(a.dur, 1, 0.05, 36000),
      origDur: num(a.origDur, 0, 0, 36000), volume: num(a.volume, 1, 0, 2), fadeIn: num(a.fadeIn, 0, 0, 10), fadeOut: num(a.fadeOut, 0, 0, 10) };
  }).filter(Boolean);
  return base;
}

// onde cada clipe cai na linha do tempo; durações arredondadas para quadros inteiros
export function linhaDoTempo(doc) {
  const q = (s) => Math.max(1, Math.round(s * doc.fps)) / doc.fps;
  let t = 0;
  const clipes = doc.clipes.map((c) => {
    const d = q(c.tipo === 'video' ? (c.fim - c.ini) / (c.vel || 1) : c.dur);
    const o = { ...c, t0: r3(t), d: r3(d) };
    t += d;
    return o;
  });
  return { clipes, total: r3(t) };
}

// ── arquivos ────────────────────────────────────────────────────────────────
const arq = (id, raiz) => {
  if (!idOk(id) || id === 'estudio') throw invalido('montagem');
  return path.join(raiz, id, 'montagem.json');
};
export function ler(id, { raiz = ROOT } = {}) {
  const f = arq(id, raiz);
  if (!fs.existsSync(f)) throw new Error('montagem não existe');
  return { id, ...normalizar(JSON.parse(fs.readFileSync(f, 'utf8'))) };
}
export function salvar(id, doc, { raiz = ROOT } = {}) {
  const f = arq(id, raiz);
  if (!fs.existsSync(f)) throw new Error('montagem não existe');
  const limpo = normalizar(doc);
  fs.writeFileSync(f, JSON.stringify(limpo, null, 2) + '\n');
  return { id, ...limpo };
}
export function listar({ raiz = ROOT } = {}) {
  return fs.readdirSync(raiz, { withFileTypes: true }).filter((e) => e.isDirectory() && fs.existsSync(path.join(raiz, e.name, 'montagem.json'))).map((e) => {
    const f = path.join(raiz, e.name, 'montagem.json');
    let d = vazio(); try { d = normalizar(JSON.parse(fs.readFileSync(f, 'utf8'))); } catch { /* arquivo quebrado: aparece vazio */ }
    const saida = path.join(raiz, e.name, 'out', `${e.name}.mp4`);
    return { id: e.name, formato: d.formato, clipes: d.clipes.length, camadas: d.camadas.length, audios: d.audios.length, dur: linhaDoTempo(d).total, mexido: fs.statSync(f).mtimeMs,
      saida: fs.existsSync(saida) ? `${e.name}/out/${e.name}.mp4` : null };
  }).sort((a, b) => b.mexido - a.mexido);
}

// cria a pasta da peça com a montagem vazia e registra a peça no catálogo
export function criar({ titulo, formato = '9:16', ambiente = '', tipo = '', agendado = '', campanha = '', pilar = '' } = {}, { raiz = ROOT, metaArquivo = META_FILE } = {}) {
  const nome = String(titulo || '').trim().slice(0, 120);
  if (!nome) throw invalido('dê um título à montagem');
  if (!FORMATOS[formato]) throw invalido('formato');
  let id = slug(nome).replace(/-/g, '_') || 'montagem', n = 1;
  if (!idOk(id) || id === 'estudio') id = 'montagem';
  const livre = (x) => !fs.existsSync(path.join(raiz, x));
  const base = id;
  while (!livre(id)) id = `${base}_${++n}`;
  fs.mkdirSync(path.join(raiz, id, 'assets'), { recursive: true });
  fs.writeFileSync(path.join(raiz, id, 'montagem.json'), JSON.stringify(vazio({ formato }), null, 2) + '\n');
  if (metaArquivo) {
    const meta = JSON.parse(fs.readFileSync(metaArquivo, 'utf8'));
    const t = ['reel', 'video', 'destaque'].includes(tipo) ? tipo : formato === '16:9' ? 'video' : 'reel';
    meta.pecas[id] = { titulo: nome, tipo: t, status: 'producao', formato, descricao: 'Montagem feita no editor do Estúdio.', ...(ambiente ? { ambiente } : {}),
      ...(/^\d{4}-\d{2}-\d{2}$/.test(agendado) ? { agendado } : {}), ...(campanha ? { campanha: String(campanha).slice(0, 80) } : {}), ...(pilar ? { pilar: String(pilar).slice(0, 80) } : {}) };
    fs.writeFileSync(metaArquivo, JSON.stringify(meta, null, 2) + '\n');
  }
  return { id, titulo: nome, formato };
}

// ── ffmpeg ──────────────────────────────────────────────────────────────────
let FFMPEG = null;
export function ffmpeg() {
  if (FFMPEG) return FFMPEG;
  try {
    for (const d of fs.readdirSync(ROOT)) {
      const p = path.join(ROOT, d, 'node_modules', 'ffmpeg-static', process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg');
      if (fs.existsSync(p)) return (FFMPEG = p);
    }
  } catch { /* sem pasta */ }
  return (FFMPEG = 'ffmpeg');
}

// duração, tamanho e se tem som, lendo o que o próprio ffmpeg imprime (não depende de ffprobe)
const sondas = new Map();
export function sondar(abs) {
  let st; try { st = fs.statSync(abs); } catch { return Promise.reject(new Error('arquivo não existe')); }
  const k = `${abs}:${st.mtimeMs}`;
  if (!sondas.has(k)) sondas.set(k, new Promise((ok) => {
    const p = spawn(ffmpeg(), ['-hide_banner', '-i', abs], { windowsHide: true });
    let e = '';
    p.stderr.on('data', (d) => { e += d; });
    p.on('error', () => ok({ erro: 'ffmpeg não encontrado' }));
    p.on('close', () => {
      const d = /Duration: (\d+):(\d+):([\d.]+)/.exec(e), v = /Video: [^\n]*?(\d{2,5})x(\d{2,5})/.exec(e), f = /([\d.]+) fps/.exec(e);
      const giro = /rotation of (-?\d+)/.exec(e), deitado = giro && Math.abs(+giro[1]) % 180 === 90;
      ok({ dur: d ? +d[1] * 3600 + +d[2] * 60 + +d[3] : 0, w: v ? +v[deitado ? 2 : 1] : 0, h: v ? +v[deitado ? 1 : 2] : 0, fps: f ? +f[1] : 0, video: !!v, audio: /Audio: /.test(e) });
    });
  }));
  return sondas.get(k);
}

// Monta os argumentos do ffmpeg. Função pura: recebe o que cada arquivo tem (temAudio) e devolve a linha de comando.
// camadas: [{ id, png }] com caminhos de PNG do tamanho do quadro; temAudio: { 'peca/assets/a.mp4': true }
export function argsFfmpeg(doc, { raiz = ROOT, camadas = [], temAudio = {}, saida }) {
  const { clipes, total } = linhaDoTempo(doc);
  if (!clipes.length) throw invalido('a montagem não tem nenhum clipe');
  const { w, h, fps } = doc;
  const abs = (rel) => { const a = path.resolve(raiz, rel); if (!dentro(raiz, a)) throw invalido('caminho de mídia'); return a; };
  const args = ['-y', '-v', 'error', '-progress', 'pipe:1', '-nostats'];
  const fx = [];
  let n = 0;
  const hex = (c) => '0x' + c.slice(1);
  const pares = [];
  for (const c of clipes) {
    const k = n++, D = c.d;
    const quadro = (c.ajuste === 'conter'
      ? `scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2:color=${hex(doc.fundo)}`
      : `scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h}`) + ',setsar=1';
    const fades = (c.fadeIn ? `,fade=t=in:st=0:d=${Math.min(c.fadeIn, D / 2)}` : '') + (c.fadeOut ? `,fade=t=out:st=${r3(D - Math.min(c.fadeOut, D / 2))}:d=${Math.min(c.fadeOut, D / 2)}` : '');
    const afades = (c.fadeIn ? `,afade=t=in:st=0:d=${Math.min(c.fadeIn, D / 2)}` : '') + (c.fadeOut ? `,afade=t=out:st=${r3(D - Math.min(c.fadeOut, D / 2))}:d=${Math.min(c.fadeOut, D / 2)}` : '');
    let som = false;
    if (c.tipo === 'video') {
      args.push('-ss', String(c.ini), '-t', String(r3(c.fim - c.ini)), '-i', abs(c.arquivo));
      fx.push(`[${k}:v]${quadro},setpts=(PTS-STARTPTS)/${c.vel},fps=${fps},tpad=stop_mode=clone:stop_duration=2,trim=duration=${D},setpts=PTS-STARTPTS${fades},format=yuv420p[v${k}]`);
      som = !!temAudio[c.arquivo] && !c.mudo && c.volume > 0;
      if (som) fx.push(`[${k}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,asetpts=PTS-STARTPTS${c.vel !== 1 ? `,atempo=${c.vel}` : ''},volume=${c.volume},apad,atrim=duration=${D},asetpts=PTS-STARTPTS${afades}[a${k}]`);
    } else if (c.tipo === 'imagem') {
      args.push('-loop', '1', '-framerate', String(fps), '-t', String(D), '-i', abs(c.arquivo));
      fx.push(`[${k}:v]${quadro},trim=duration=${D},setpts=PTS-STARTPTS${fades},format=yuv420p[v${k}]`);
    } else {
      args.push('-f', 'lavfi', '-t', String(D), '-i', `color=c=${hex(c.cor)}:s=${w}x${h}:r=${fps}`);
      fx.push(`[${k}:v]trim=duration=${D},setpts=PTS-STARTPTS${fades},format=yuv420p[v${k}]`);
    }
    if (!som) fx.push(`anullsrc=r=48000:cl=stereo,atrim=duration=${D}[a${k}]`);
    pares.push(`[v${k}][a${k}]`);
  }
  fx.push(`${pares.join('')}concat=n=${clipes.length}:v=1:a=1[vb][ab]`);

  let v = 'vb';
  for (const cam of camadas) {
    const it = doc.camadas.find((x) => x.id === cam.id);
    if (!it) continue;
    const a = Math.max(0, it.ini), b = Math.min(total, it.fim);
    if (b <= a) continue;
    const k = n++;
    args.push('-loop', '1', '-framerate', String(fps), '-t', String(total), '-i', cam.png);
    const fd = it.fade ? Math.min(0.3, (b - a) / 3) : 0;
    fx.push(`[${k}:v]format=rgba${fd ? `,fade=t=in:st=${a}:d=${fd}:alpha=1,fade=t=out:st=${r3(b - fd)}:d=${fd}:alpha=1` : ''}[c${k}]`, `[${v}][c${k}]overlay=0:0:enable='between(t,${a},${b})'[o${k}]`);
    v = `o${k}`;
  }

  const mix = ['[ab]'];
  for (const s of doc.audios) {
    if (s.ini >= total) continue;
    const D = Math.min(s.dur, total - s.ini), k = n++, ms = Math.round(s.ini * 1000);
    args.push('-ss', String(s.corte), '-t', String(r3(D)), '-i', abs(s.arquivo));
    fx.push(`[${k}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,asetpts=PTS-STARTPTS,volume=${s.volume}${s.fadeIn ? `,afade=t=in:st=0:d=${Math.min(s.fadeIn, D / 2)}` : ''}${s.fadeOut ? `,afade=t=out:st=${r3(D - Math.min(s.fadeOut, D / 2))}:d=${Math.min(s.fadeOut, D / 2)}` : ''},adelay=${ms}:all=1[s${k}]`);
    mix.push(`[s${k}]`);
  }
  fx.push(`${mix.join('')}amix=inputs=${mix.length}:normalize=0:duration=first,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[aout]`);

  args.push('-filter_complex', fx.join(';'), '-map', `[${v}]`, '-map', '[aout]', '-r', String(fps),
    '-c:v', 'libx264', '-crf', '16', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-t', String(total), saida);
  return { args, total };
}

// ── exportação em segundo plano ─────────────────────────────────────────────
const jobs = new Map();
export const job = (id) => { const j = jobs.get(id); return j ? { ...j, proc: undefined, fim: undefined } : null; };
export function cancelar(id) { const j = jobs.get(id); if (j?.proc && j.estado === 'rodando') { j.estado = 'cancelado'; j.proc.kill(); } return { ok: !!j }; }

// corpo: { doc?, camadas: [{ id, png: dataURL }] }
export async function exportar(id, corpo = {}, { raiz = ROOT, metaArquivo = META_FILE } = {}) {
  const doc = corpo.doc ? salvar(id, corpo.doc, { raiz }) : ler(id, { raiz });
  if (!doc.clipes.length) throw invalido('a montagem não tem nenhum clipe');
  const faltando = [...doc.clipes, ...doc.audios].filter((c) => c.arquivo && !fs.existsSync(path.resolve(raiz, c.arquivo))).map((c) => c.arquivo);
  if (faltando.length) throw invalido(`mídia que não existe mais: ${faltando.slice(0, 3).join(', ')}`);
  const jid = Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const tmp = path.join(raiz, id, 'out', `.tmp_${jid}`);
  fs.mkdirSync(tmp, { recursive: true });
  const camadas = [];
  for (const c of corpo.camadas || []) {
    if (!idOk(c.id) || !/^data:image\/png;base64,/.test(String(c.png))) continue;
    const png = path.join(tmp, `${c.id}.png`);
    fs.writeFileSync(png, Buffer.from(String(c.png).split(',')[1], 'base64'));
    camadas.push({ id: c.id, png });
  }
  const temAudio = {};
  for (const c of doc.clipes.filter((x) => x.tipo === 'video')) temAudio[c.arquivo] ??= (await sondar(path.resolve(raiz, c.arquivo))).audio;
  const saida = path.join(raiz, id, 'out', `${id}.mp4`);
  const parcial = path.join(tmp, 'saida.mp4');
  const { args, total } = argsFfmpeg(doc, { raiz, camadas, temAudio, saida: parcial });
  const j = { id: jid, montagem: id, estado: 'rodando', progresso: 0, saida: path.relative(raiz, saida).split(path.sep).join('/'), dur: total, erro: '' };
  jobs.set(jid, j);
  const p = spawn(ffmpeg(), args, { windowsHide: true });
  j.proc = p;
  p.stdout.on('data', (d) => { const m = /out_time_us=(\d+)/.exec(String(d)); if (m) j.progresso = Math.min(0.99, Number(m[1]) / 1e6 / total); });
  let err = '';
  p.stderr.on('data', (d) => { err += d; });
  j.fim = new Promise((ok) => {
    p.on('error', (e) => { j.estado = 'erro'; j.erro = `não consegui rodar o ffmpeg: ${e.message}`; fs.rmSync(tmp, { recursive: true, force: true }); ok(j); });
    p.on('close', (code) => {
    if (j.estado === 'rodando') {
      if (code === 0) {
        // só troca o arquivo final quando a exportação inteira deu certo
        fs.renameSync(parcial, saida);
        j.estado = 'pronto'; j.progresso = 1;
        if (metaArquivo) try { const meta = JSON.parse(fs.readFileSync(metaArquivo, 'utf8')); (meta.pecas[id] ||= {}).principal = j.saida; fs.writeFileSync(metaArquivo, JSON.stringify(meta, null, 2) + '\n'); } catch { /* catálogo fica como estava */ }
      } else { j.estado = 'erro'; j.erro = err.slice(-1500) || `ffmpeg saiu com ${code}`; }
    }
    fs.rmSync(tmp, { recursive: true, force: true });
    ok(j);
  }); });
  return { ...j, proc: undefined, fim: undefined };
}
export const aguardar = (jid) => jobs.get(jid)?.fim;
