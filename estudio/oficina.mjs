// Rotas de trabalho do Estúdio: envio de arquivos, listas de frames, edições na timeline,
// exportação com ffmpeg e pedidos de vídeo do Criador.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import zlib from 'node:zlib';
import { anexarAoPedido } from './banco.mjs';
import { ROOT, PEDIDOS, readMeta } from './scan.mjs';
const RASCUNHOS = path.join(import.meta.dirname, 'rascunhos');

const DESTINOS = new Set(['entrada', 'assets', 'audio', 'ref', 'voz', 'roteiro']);
const MIDIA = /\.(png|jpe?g|webp|gif|svg)$/i;

export const rel = (abs) => path.relative(ROOT, abs).split(path.sep).join('/');
const dentro = (base, abs) => abs === base || abs.startsWith(base + path.sep);
const limpaNome = (n) => String(n || 'arquivo').normalize('NFC').replace(/[\\/:*?"<>|\x00-\x1f]/g, '_').replace(/^\.+/, '').slice(0, 140) || 'arquivo';
export const slugify = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'pedido';

function projetoValido(id) {
  if (!id || id.includes('/') || id.includes('\\') || id.startsWith('.')) return null;
  const abs = path.join(ROOT, id);
  return fs.existsSync(abs) && fs.statSync(abs).isDirectory() && id !== 'estudio' ? abs : null;
}

function semColisao(abs) {
  if (!fs.existsSync(abs)) return abs;
  const { dir, name, ext } = path.parse(abs);
  for (let i = 2; ; i++) { const p = path.join(dir, `${name}_${i}${ext}`); if (!fs.existsSync(p)) return p; }
}

function lerJson(abs, vazio) { try { return JSON.parse(fs.readFileSync(abs, 'utf8')); } catch { return vazio; } }
function gravarJson(abs, obj) { fs.mkdirSync(path.dirname(abs), { recursive: true }); fs.writeFileSync(abs, JSON.stringify(obj, null, 2) + '\n'); }

// ── envio de arquivos ───────────────────────────────────────────────────────
// POST /api/upload?projeto=<pasta>|pedido=<slug>&destino=entrada&nome=x.png&nota=…  (corpo = bytes do arquivo)
export function receberArquivo(req, url) {
  return new Promise((ok, falha) => {
    const q = url.searchParams;
    const nome = limpaNome(q.get('nome'));
    const nota = (q.get('nota') || '').slice(0, 2000);
    let pasta, registro, adendo = null;
    let meta = null;
    try { meta = q.get('meta') ? JSON.parse(q.get('meta')) : null; } catch { /* ignora */ }
    if (q.get('rascunho')) {
      // rascunho do Criador: cada take/arquivo é salvo na hora, antes de existir pedido
      const id = String(q.get('rascunho'));
      if (!/^[a-z0-9]{6,40}$/.test(id)) return falha(new Error('rascunho inválido'));
      const destino = DESTINOS.has(q.get('destino')) ? q.get('destino') : 'assets';
      pasta = path.join(RASCUNHOS, id, destino);
      registro = path.join(RASCUNHOS, id, 'arquivos.json');
    } else if (q.get('pedido')) {
      // o slug já é o nome da pasta (data + título, pode passar de 48 chars): valida, não re-slugifica
      const slug = String(q.get('pedido'));
      if (!/^[a-z0-9][a-z0-9_-]*$/.test(slug)) return falha(new Error('pedido inválido'));
      const base = path.join(PEDIDOS, slug);
      if (!fs.existsSync(base)) return falha(new Error('pedido não existe'));
      const destino = DESTINOS.has(q.get('destino')) ? q.get('destino') : 'ref';
      pasta = path.join(base, 'arquivos', destino);
      registro = path.join(base, 'arquivos.json');
      if (q.get('adendo') === '1') adendo = path.join(base, 'ADENDOS.md');
    } else {
      const proj = projetoValido(q.get('projeto'));
      if (!proj) return falha(new Error('projeto inválido'));
      const destino = DESTINOS.has(q.get('destino')) ? q.get('destino') : 'entrada';
      pasta = path.join(proj, destino);
      registro = path.join(proj, 'entrada', 'entrada.json');
    }
    fs.mkdirSync(pasta, { recursive: true });
    const alvo = semColisao(path.join(pasta, nome));
    const ws = fs.createWriteStream(alvo);
    let bytes = 0;
    req.on('data', (c) => { bytes += c.length; });
    req.pipe(ws);
    ws.on('error', falha);
    ws.on('finish', () => {
      const lista = lerJson(registro, []);
      const item = { arquivo: rel(alvo), nome: path.basename(alvo), nota, destino: path.basename(pasta), tamanho: bytes, data: new Date().toISOString(), ...(meta ? { meta } : {}), ...(adendo ? { adendo: true } : {}) };
      lista.push(item);
      gravarJson(registro, lista);
      if (adendo) registrarAdendo(adendo, item);
      ok(item);
    });
  });
}

// complemento de um pedido já enviado: não mexe no PEDIDO.md, só acrescenta ao ADENDOS.md
function registrarAdendo(arq, item) {
  const novo = !fs.existsSync(arq);
  const m = item.meta?.take;
  const faixa = m ? (m.de === m.ate ? `fala ${m.de + 1}` : `falas ${m.de + 1}–${m.ate + 1}`) : '';
  const linha = `- ${new Date(item.data).toLocaleString('pt-BR')} · \`arquivos/${item.destino}/${item.nome}\`${faixa ? ` · ${faixa}` : ''}${item.nota ? ` — ${item.nota}` : ''}\n`;
  fs.appendFileSync(arq, (novo ? '# Adendos do pedido\n\nArquivos enviados depois que o pedido foi criado. O PEDIDO.md original não foi alterado.\n\n' : '') + linha);
}

// GET /api/arquivos?pedido=<slug>|rascunho=<id> → o que está salvo (só o que ainda existe no disco)
export function listarArquivos(q) {
  let reg;
  if (q.get('rascunho') && /^[a-z0-9]{6,40}$/.test(q.get('rascunho'))) reg = path.join(RASCUNHOS, q.get('rascunho'), 'arquivos.json');
  else if (q.get('pedido') && /^[a-z0-9][a-z0-9_-]*$/.test(q.get('pedido'))) reg = path.join(PEDIDOS, q.get('pedido'), 'arquivos.json');
  else return [];
  return lerJson(reg, []).filter((x) => fs.existsSync(path.join(ROOT, x.arquivo)));
}

// GET /api/lista?dir=<rel>  → imagens de uma pasta (para a sequência no visualizador)
export function listarFrames(dirRel) {
  const abs = path.resolve(ROOT, dirRel || '');
  if (!dentro(ROOT, abs)) return [];
  try {
    return fs.readdirSync(abs).filter((n) => MIDIA.test(n)).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).map((n) => `${rel(abs)}/${n}`);
  } catch { return []; }
}

// ── beats do projeto ────────────────────────────────────────────────────────
export function beatsDe(projeto, dur = 120) {
  const proj = projetoValido(projeto);
  if (!proj) return [];
  const b = lerJson(path.join(proj, 'beats.json'), null);
  if (!b) return [];
  if (Array.isArray(b.beats)) return b.beats.filter((t) => typeof t === 'number');
  const per = b.period || b.beat || (b.bpm ? 60 / b.bpm : 0);
  if (!per) return [];
  const off = b.offset || 0, out = [];
  for (let t = off - Math.floor(off / per) * per; t <= dur; t += per) out.push(Math.round(t * 1000) / 1000);
  return out;
}

// ── edições (timeline de adições) ──────────────────────────────────────────
function caminhoEdicao(videoRel) {
  const abs = path.resolve(ROOT, videoRel);
  if (!dentro(ROOT, abs) || !fs.existsSync(abs)) return null;
  const projeto = rel(abs).split('/')[0];
  return { abs, projeto, json: path.join(ROOT, projeto, 'edicoes', path.parse(abs).name + '.json') };
}
export function lerEdicao(videoRel) {
  const c = caminhoEdicao(videoRel);
  return c ? lerJson(c.json, null) : null;
}
export function salvarEdicao(videoRel, ed) {
  const c = caminhoEdicao(videoRel);
  if (!c) throw new Error('vídeo não encontrado');
  gravarJson(c.json, { ...ed, video: videoRel, salvoEm: new Date().toISOString() });
  return rel(c.json);
}

// ── notas da timeline → NOTAS.md para o Claude aplicar no código do vídeo ──
// cada nota vira uma linha com o tempo (no vídeo original e no corte), mais o que já existe naquele trecho
export function exportarNotas(videoRel, ed, dur = 0) {
  const c = caminhoEdicao(videoRel);
  if (!c) throw new Error('vídeo não encontrado');
  if (ed) salvarEdicao(videoRel, ed);
  ed = lerEdicao(videoRel) || { itens: [] };
  const t = (s) => { s = Math.max(0, +s || 0); return `${Math.floor(s / 60)}:${(s % 60).toFixed(2).padStart(5, '0')}`; };
  const ini = +ed.entrada || 0;
  const itens = ed.itens || [];
  const notas = itens.filter((x) => x.tipo === 'nota').sort((a, b) => a.ini - b.ini);
  const noTrecho = (n) => itens.filter((x) => x !== n && x.tipo !== 'nota' && x.ini < n.fim + 0.01 && (x.tipo === 'som' ? x.ini + (x.dur || 1) : x.fim) > n.ini - 0.01);
  const desc = (x) => x.tipo === 'texto' ? `texto “${String(x.texto || '').replace(/\n/g, ' / ')}”` : x.tipo === 'imagem' ? `imagem ${x.arquivo}` : x.tipo === 'som' ? `som ${x.nome || x.arquivo} em ${t(x.ini)}` : x.tipo;
  const nome = path.parse(c.abs).name;
  const linhas = [
    `# Notas de alteração · ${path.basename(c.abs)}`, '',
    `Vídeo: \`${videoRel}\` · exportado do Estúdio em ${new Date().toLocaleString('pt-BR')}.`,
    `Edição completa (textos, sons, corte) em \`${c.projeto}/edicoes/${nome}.json\`.`, '',
    ...(ini > 0.01 || (dur && ed.saida && ed.saida < dur - 0.05) ? [`Corte na timeline: de ${t(ini)} a ${t(ed.saida)}. Os tempos abaixo são do vídeo original; entre parênteses, no vídeo cortado.`, ''] : []),
    notas.length ? '## O que mudar' : '## O que mudar', '',
    ...(notas.length ? notas.flatMap((n, i) => {
      const extra = noTrecho(n);
      return [`${i + 1}. **${t(n.ini)} → ${t(n.fim)}**${ini ? ` (${t(n.ini - ini)} → ${t(n.fim - ini)} no corte)` : ''} — ${String(n.texto || '(sem texto)').trim()}${extra.length ? ` *(neste trecho a timeline também tem: ${extra.map(desc).join('; ')})*` : ''}`];
    }) : ['_(nenhuma nota na timeline)_']),
    '',
    ...(itens.some((x) => x.tipo !== 'nota') ? ['## Adições feitas na timeline (para manter ou levar para o código)', '',
      ...itens.filter((x) => x.tipo !== 'nota').sort((a, b) => a.ini - b.ini).map((x) => `- ${t(x.ini)}${x.tipo !== 'som' ? `–${t(x.fim)}` : ''} · ${desc(x)}`), ''] : []),
    '## Para o Claude', '',
    'Aplique as notas no código-fonte da peça (não por cima do MP4), re-renderize seguindo o CLAUDE.md e mostre a folha de contato dos trechos alterados.',
  ];
  const arq = path.join(ROOT, c.projeto, 'edicoes', `${nome}_NOTAS.md`);
  fs.mkdirSync(path.dirname(arq), { recursive: true });
  fs.writeFileSync(arq, linhas.join('\n') + '\n');
  return { arquivo: rel(arq), notas: notas.length };
}

// ── edições de imagem (editor de imagem / carrossel) ───────────────────────
// <projeto>/edicoes/<nome>.<ext>.json — a extensão no nome evita colidir com a edição de um vídeo homônimo
function caminhoEdicaoImg(imgRel) {
  const abs = path.resolve(ROOT, String(imgRel || ''));
  if (!dentro(ROOT, abs) || !fs.existsSync(abs) || !/\.(png|jpe?g|webp|gif|svg)$/i.test(abs)) return null;
  const projeto = rel(abs).split('/')[0];
  return { abs, projeto, json: path.join(ROOT, projeto, 'edicoes', path.basename(abs) + '.json') };
}
export function lerEdicaoImg(imgRel) { const c = caminhoEdicaoImg(imgRel); return c ? lerJson(c.json, null) : null; }
export function salvarEdicaoImg(imgRel, ed) {
  const c = caminhoEdicaoImg(imgRel);
  if (!c) throw new Error('imagem não encontrada');
  gravarJson(c.json, { ...ed, imagem: imgRel, salvoEm: new Date().toISOString() });
  return rel(c.json);
}
// grava o PNG exportado ao lado do original como <nome>_editado.png (o original nunca é sobrescrito)
export function salvarImagemEditada({ imagem, png }) {
  const c = caminhoEdicaoImg(imagem);
  if (!c) throw new Error('imagem não encontrada');
  if (!/^data:image\/png;base64,/.test(String(png))) throw new Error('PNG inválido');
  const { dir, name } = path.parse(c.abs);
  const alvo = path.join(dir, `${name.replace(/_editado$/, '')}_editado.png`);
  fs.writeFileSync(alvo, Buffer.from(String(png).split(',')[1], 'base64'));
  return { arquivo: rel(alvo) };
}

// ── exportação ──────────────────────────────────────────────────────────────
let FFMPEG = null;
function ffmpeg() {
  if (FFMPEG) return FFMPEG;
  for (const d of fs.readdirSync(ROOT)) {
    const p = path.join(ROOT, d, 'node_modules', 'ffmpeg-static', process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg');
    if (fs.existsSync(p)) return (FFMPEG = p);
  }
  return 'ffmpeg';
}

const jobs = new Map();
export const job = (id) => jobs.get(id) || null;

// corpo: { video, edicao: {entrada, saida, volume, itens:[…]}, camadas: [{id, png: dataURL}], info: {w,h,fps,audio} }
export function exportar(corpo) {
  const c = caminhoEdicao(corpo.video);
  if (!c) throw new Error('vídeo não encontrado');
  const ed = corpo.edicao || {};
  const info = corpo.info || {};
  const ini = Math.max(0, +ed.entrada || 0);
  const fim = Math.max(ini + 0.1, +ed.saida || info.dur || 0);
  const D = fim - ini;
  const fps = info.fps || 30;
  const id = Date.now().toString(36);
  const tmp = path.join(ROOT, c.projeto, 'edicoes', `.tmp_${id}`);
  fs.mkdirSync(tmp, { recursive: true });

  const args = ['-y', '-v', 'error', '-progress', 'pipe:1', '-nostats', '-i', c.abs];
  const fv = [`[0:v]trim=start=${ini}:end=${fim},setpts=PTS-STARTPTS,format=yuv420p[v0]`];
  let vAtual = 'v0', n = 1;
  const itens = ed.itens || [];
  for (const cam of corpo.camadas || []) {
    const it = itens.find((x) => x.id === cam.id);
    if (!it) continue;
    const png = path.join(tmp, `${cam.id}.png`);
    fs.writeFileSync(png, Buffer.from(String(cam.png).split(',')[1], 'base64'));
    const a = Math.max(0, it.ini - ini), b = Math.min(D, it.fim - ini);
    if (b <= a) continue;
    args.push('-loop', '1', '-framerate', String(fps), '-t', String(D), '-i', png);
    let cadeia = `[${n}:v]format=rgba`;
    const fd = it.fade ? Math.min(0.3, (b - a) / 3) : 0;
    if (fd) cadeia += `,fade=t=in:st=${a}:d=${fd}:alpha=1,fade=t=out:st=${b - fd}:d=${fd}:alpha=1`;
    fv.push(`${cadeia}[c${n}]`, `[${vAtual}][c${n}]overlay=0:0:enable='between(t,${a},${b})'[v${n}]`);
    vAtual = `v${n}`; n++;
  }

  const fa = [];
  if (info.audio) fa.push(`[0:a]atrim=start=${ini}:end=${fim},asetpts=PTS-STARTPTS,volume=${ed.volume ?? 1}[a0]`);
  else fa.push(`anullsrc=r=48000:cl=stereo,atrim=0:${D}[a0]`);
  const mix = ['[a0]'];
  for (const it of itens.filter((x) => x.tipo === 'som')) {
    const src = path.resolve(ROOT, it.arquivo || '');
    if (!dentro(ROOT, src) || !fs.existsSync(src)) continue;
    const t = it.ini - ini;
    if (t < 0 || t >= D) continue;
    args.push('-i', src);
    const ms = Math.round(t * 1000);
    fa.push(`[${n}:a]aresample=48000,adelay=${ms}|${ms},volume=${it.volume ?? 1}[s${n}]`);
    mix.push(`[s${n}]`); n++;
  }
  fa.push(`${mix.join('')}amix=inputs=${mix.length}:normalize=0:duration=first,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[aout]`);

  const saida = path.join(path.dirname(c.abs), `${path.parse(c.abs).name}_editado.mp4`);
  args.push('-filter_complex', [...fv, ...fa].join(';'), '-map', `[${vAtual}]`, '-map', '[aout]',
    '-c:v', 'libx264', '-crf', '16', '-preset', 'medium', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-t', String(D), saida);

  const j = { id, estado: 'rodando', progresso: 0, saida: rel(saida), erro: '' };
  jobs.set(id, j);
  salvarEdicao(corpo.video, ed);
  const p = spawn(ffmpeg(), args, { windowsHide: true });
  p.stdout.on('data', (d) => {
    const m = /out_time_us=(\d+)/.exec(String(d));
    if (m) j.progresso = Math.min(0.99, Number(m[1]) / 1e6 / D);
  });
  let err = '';
  p.stderr.on('data', (d) => { err += d; });
  p.on('close', (code) => {
    fs.rmSync(tmp, { recursive: true, force: true });
    if (code === 0) { j.estado = 'pronto'; j.progresso = 1; } else { j.estado = 'erro'; j.erro = err.slice(-1500) || `ffmpeg saiu com ${code}`; }
  });
  return j;
}

// ── texto de roteiro ────────────────────────────────────────────────────────
// .md/.txt/.srt chegam como texto; .docx é um zip: lê word/document.xml e devolve parágrafos e
// tabelas no formato "| célula | célula |" para o Criador achar as colunas de fala e de tela.
function lerZip(buf, alvo) {
  let fim = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) if (buf.readUInt32LE(i) === 0x06054b50) { fim = i; break; }
  if (fim < 0) throw new Error('arquivo .docx inválido');
  let p = buf.readUInt32LE(fim + 16);
  const n = buf.readUInt16LE(fim + 10);
  for (let k = 0; k < n; k++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) break;
    const metodo = buf.readUInt16LE(p + 10), tam = buf.readUInt32LE(p + 20);
    const ln = buf.readUInt16LE(p + 28), le = buf.readUInt16LE(p + 30), lc = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const nome = buf.toString('utf8', p + 46, p + 46 + ln);
    if (nome === alvo) {
      const ini = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
      const dado = buf.subarray(ini, ini + tam);
      return metodo === 8 ? zlib.inflateRawSync(dado) : dado;
    }
    p += 46 + ln + le + lc;
  }
  throw new Error(`${alvo} não encontrado no arquivo`);
}
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const desescapar = (t) => t.replace(/&(amp|lt|gt|quot|apos);/g, (_, e) => ENT[e]).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n));
function docxParaTexto(buf) {
  let x = lerZip(buf, 'word/document.xml').toString('utf8');
  x = x.replace(/<w:tc[ >][\s\S]*?<\/w:tc>/g, (tc) => tc.replace(/<\/w:p>/g, ' ').replace(/<w:br\/>/g, ' ') + '\u0001');
  x = x.replace(/<w:tr[ >]/g, '\u0002<w:tr ').replace(/<\/w:tr>/g, '\u0003');
  x = x.replace(/<w:tab\/>/g, '\t').replace(/<w:br\/>/g, '\n').replace(/<\/w:p>/g, '\n');
  x = x.replace(/<[^>]+>/g, '');
  x = x.replace(/\u0002/g, '\n| ').replace(/\u0001/g, ' | ').replace(/\u0003/g, '\n');
  return desescapar(x).replace(/[ \t]+\n/g, '\n').replace(/\|\n\s*\n(?=\|)/g, '|\n').replace(/\n{3,}/g, '\n\n').trim();
}
export function extrairTexto(nome, buf) {
  const ext = path.extname(String(nome || '')).toLowerCase();
  if (ext === '.docx') return docxParaTexto(buf);
  if (['.md', '.txt', '.srt', '.markdown', '.fountain', '.csv'].includes(ext) || !ext) return buf.toString('utf8');
  throw new Error(`não sei ler ${ext}: use .md, .txt, .srt ou .docx (ou cole o texto)`);
}

// plano de produção vindo da análise por IA (ia.mjs) em Markdown
function planoMd({ plano: P, modelo, nome }) {
  const t = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
  const cel = (s) => String(s || '').replace(/\|/g, '/').replace(/\n/g, ' ');
  const ACAO = { usar: 'usar', criar: 'criar em código', gravar: 'Pedro grava', capturar: 'capturar tela', obter: 'obter (licença)' };
  return [
    '', `## Plano de produção (análise IA · ${modelo || ''}${nome ? ' · ' + nome : ''})`, '',
    P.resumo, '',
    '### Checklist', '',
    ...P.precisa.map((x) => `- [${x.feito ? 'x' : ' '}] **${x.quem === 'voce' ? 'Pedro' : 'Claude'}** · ${x.tipo}: ${x.item}${x.detalhe ? ` — ${x.detalhe}` : ''}`),
    '', '### Cenas', '',
    '| # | Tempo | Cena | Na tela | Efeitos | Assets | Transição |', '|---|---|---|---|---|---|---|',
    ...P.cenas.map((c, i) => `| ${i + 1} | ${t(c.inicio)}–${t(c.fim)} | ${cel(c.titulo)} | ${cel(c.naTela)} | ${c.efeitos.map((e) => '`' + e + '`').join(', ')} | ${c.assets.map((a) => `${ACAO[a.acao] || a.acao}: ${cel(a.descricao)}${a.caminho ? ' (`' + a.caminho + '`)' : ''}`).join('<br>')} | ${cel(c.transicao)} |`),
    ...(P.riscos.length ? ['', '### Riscos', '', ...P.riscos.map((r) => `- ${r}`)] : []),
    ...(P.perguntas.length ? ['', '### Perguntas em aberto', '', ...P.perguntas.map((r) => `- ${r}`)] : []),
  ];
}

// ── pedidos do Criador ──────────────────────────────────────────────────────
// passa os arquivos do rascunho para arquivos/<tipo>/ do pedido (aplicando nota/tipo editados no Criador)
function moverRascunho(id, base, ajustes) {
  if (!id || !/^[a-z0-9]{6,40}$/.test(id)) return [];
  const dir = path.join(RASCUNHOS, id);
  const lista = lerJson(path.join(dir, 'arquivos.json'), []);
  const out = [];
  for (const x of lista) {
    const src = path.join(ROOT, x.arquivo);
    if (!fs.existsSync(src)) continue;
    const aj = ajustes.find((a) => a.arquivo === x.arquivo) || {};
    const tipo = DESTINOS.has(aj.tipo) ? aj.tipo : x.destino;
    const alvo = semColisao(path.join(base, 'arquivos', tipo, x.nome));
    fs.mkdirSync(path.dirname(alvo), { recursive: true });
    fs.renameSync(src, alvo);
    out.push({ ...x, arquivo: rel(alvo), nome: path.basename(alvo), destino: tipo, nota: aj.nota ?? x.nota });
  }
  if (out.length) gravarJson(path.join(base, 'arquivos.json'), [...lerJson(path.join(base, 'arquivos.json'), []), ...out]);
  fs.rmSync(dir, { recursive: true, force: true });
  return out;
}

// só quadros que estão no próprio rascunho; os escolhidos vão para <pedido>/quadros/cenaNN.png
const ESCOLHAS_COM_IMAGEM = ['quadro', 'final', 'codigo'];
function copiarQuadros(lista, rascunho, base, imagens = false) {
  if (!Array.isArray(lista) || !/^[a-z0-9]{6,40}$/.test(String(rascunho || ''))) return [];
  const dir = path.join(RASCUNHOS, rascunho, 'quadros');
  return lista.filter((q) => Number.isInteger(q?.cena)).slice(0, 40).map((q) => {
    const src = q.arquivo ? path.resolve(ROOT, String(q.arquivo)) : '';
    let copia = null;
    if (ESCOLHAS_COM_IMAGEM.includes(q.escolha) && src.startsWith(dir + path.sep) && fs.existsSync(src)) {
      const alvo = path.join(base, 'quadros', `${imagens ? 'slide' : 'cena'}${String(q.cena + 1).padStart(2, '0')}${path.extname(src)}`);
      fs.mkdirSync(path.dirname(alvo), { recursive: true });
      fs.copyFileSync(src, alvo);
      copia = `quadros/${path.basename(alvo)}`;
    }
    return { cena: q.cena, tempo: String(q.tempo || '').slice(0, 30), escolha: copia ? q.escolha : 'assets', copia, extra: String(q.extra || '').slice(0, 500) };
  });
}

const TAMANHO = { '9:16': '1080×1920', '4:5': '1080×1350', '1:1': '1080×1080', '16:9': '1920×1080' };
const NOME_TIPO = { reel: 'reel', carrossel: 'carrossel', story: 'story', post: 'post de imagem', video: 'vídeo' };
const ROTULO_SLIDES = { carrossel: ['Slides', 'Slide'], story: ['Telas do story', 'Tela'], post: ['Arte do post', 'Arte'], reel: ['Capa do reel', 'Capa'] };
// cada slide/tela com o texto e a decisão do Pedro sobre a imagem do ChatGPT
export function slidesMd(p) {
  const [titulo, um] = ROTULO_SLIDES[p.tipo] || ['Imagens', 'Imagem'];
  const sl = Array.isArray(p.slides) ? p.slides : [];
  if (!sl.length) return ['', `## ${titulo}`, '', '_(sem texto: o Claude escreve a partir do brief)_'];
  const dec = (i) => {
    const q = (p.quadros || []).find((x) => x.cena === i);
    if (q?.copia && q.escolha === 'final') return `**usar como final** \`${q.copia}\``;
    if (q?.copia && q.escolha === 'codigo') return `**Claude em código**, baseado em \`${q.copia}\``;
    return '**só com os assets**';
  };
  return ['', `## ${titulo}`, '', 'Imagens geradas no ChatGPT (Codex) e a decisão do Pedro para cada uma.', '',
    ...sl.flatMap((x, i) => {
      const q = (p.quadros || []).find((y) => y.cena === i);
      return [`### ${um} ${i + 1}: ${dec(i)}`, x.titulo ? `- Texto principal: ${x.titulo}` : null, x.texto ? `- Texto de apoio: ${x.texto}` : null, x.nota ? `- Imagem/composição: ${x.nota}` : null, q?.extra ? `- Ajuste pedido: ${q.extra.replace(/\n/g, ' ')}` : null, ''].filter((l) => l !== null);
    })];
}

export function criarPedido(p) {
  const meta = readMeta();
  const titulo = String(p.titulo || 'Novo vídeo').slice(0, 120);
  const data = new Date();
  const slug = `${data.toLocaleDateString('sv-SE')}-${slugify(titulo)}`;
  const base = semColisao(path.join(PEDIDOS, slug));
  const img = p.entrega === 'imagens';
  p.quadros = copiarQuadros(p.quadros, p.rascunho, base, img);
  const pedido = { ...p, titulo, criadoEm: data.toISOString(), status: 'novo' };
  gravarJson(path.join(base, 'pedido.json'), pedido);
  anexarAoPedido(base, p.web);
  const movidos = moverRascunho(p.rascunho, base, p.arquivosMeta || []);
  if (movidos.length) { pedido.anexos = movidos.map((x) => ({ nome: x.nome, tipo: x.destino, nota: x.nota, tamanho: x.tamanho, take: x.meta?.take })); gravarJson(path.join(base, 'pedido.json'), pedido); }
  p.anexos = pedido.anexos;

  const nomeDe = (lista, id) => lista?.[id]?.nome || id;
  const amb = meta.ambientes?.[p.ambiente];
  const linhas = [
    `# Pedido: ${titulo}`, '',
    `Criado no Estúdio em ${data.toLocaleString('pt-BR')}. Pasta: \`estudio/pedidos/${path.basename(base)}/\`.`, '',
    '## Brief', '', p.brief || '_(sem texto)_', '',
    '## Formato', '',
    `- Ambiente: ${amb ? amb.nome : p.ambiente || '—'}`,
    img ? `- Entrega: **imagens** · ${NOME_TIPO[p.tipo] || p.tipo} · ${p.formato || '4:5'} (${TAMANHO[p.formato] || p.formato})` : null,
    img ? null : `- Tipo: ${NOME_TIPO[p.tipo] || p.tipo || 'reel'} · ${p.formato || '9:16'} · ${p.duracaoLivre ? `duração livre (segue a voz/roteiro${p.roteiro?.durEstimada ? `, estimativa ~${p.roteiro.durEstimada} s` : ''})` : `~${p.duracao || 30} s`}`,
    !img && p.tipo === 'story' ? '- Story: 9:16, dividido em partes de até 15 s (cada parte é um story); a primeira segura, a última tem o CTA.' : null,
    p.estilo ? `- Estilo base: ${p.estilo} (lemo-opuscar)` : '- Estilo base: livre',
    p.paleta ? `- Paleta/marca: ${p.paleta}` : '',
    ...(p.roteiro?.blocos?.length ? [
      '', `## Roteiro${p.roteiro.titulo ? ': ' + p.roteiro.titulo : ''}`, '',
      `Fonte: ${p.roteiro.fonte || 'texto colado'} · ${p.roteiro.blocos.length} falas · ${p.roteiro.palavras} palavras · ~${p.roteiro.durEstimada} s a ${p.roteiro.wpm} palavras/min.`, '',
      '| # | Tempo | Fala (VO) | Na tela |', '|---|---|---|---|',
      ...p.roteiro.blocos.map((b, i) => `| ${i + 1} | ${(b.tempo || '').replace(/\|/g, '/')} | ${(b.fala || '').replace(/\|/g, '/').replace(/\n/g, ' ')} | ${(b.tela || '').replace(/\|/g, '/').replace(/\n/g, ' ')} |`),
    ] : []),
    ...(img ? slidesMd(p) : []),
    ...(!img && p.quadros?.length ? [
      '', '## Quadros-chave (gerados no ChatGPT pelo Codex)', '',
      'Decisão do Pedro por cena. "Basear no quadro" = seguir a composição, o enquadramento e as cores da imagem, recriando tudo em código (a imagem não entra no vídeo). "Só os assets" = ignorar o quadro e montar a cena com os assets e referências.', '',
      ...p.quadros.map((q) => `- Cena ${q.cena + 1}${q.tempo ? ` (${q.tempo})` : ''}: ${q.escolha === 'quadro' && q.copia ? `**basear no quadro** \`${q.copia}\`` : '**só os assets**'}${q.extra ? ` · ajuste pedido: ${q.extra.replace(/\n/g, ' ')}` : ''}`),
    ] : []),
    ...(p.plano?.plano ? planoMd(p.plano) : []),
    ...(img ? [] : [
      '', '## Efeitos escolhidos (na ordem)', '',
      ...(p.efeitos?.length ? p.efeitos.map((id, i) => `${i + 1}. **${nomeDe(meta.efeitos, id)}** (\`${id}\`) — ${meta.efeitos?.[id]?.arquivo || ''}`) : ['_(nenhum escolhido: fica a critério do Claude, dentro do estilo)_']),
      '', '## Som', '',
      `- Trilha: ${p.trilha || 'sintetizada, no beat'}`,
      ...(p.sons || []).map((s) => `- SFX: ${s}`),
      `- Voz: ${p.voz || 'sem voz'}`,
    ]),
    ...(p.assets?.length ? ['', '## Assets do Estúdio para usar', '', ...p.assets.map((a) => `- \`${a}\``)] : []),
    ...(String(p.usoAssets || '').trim() ? ['', '## Como usar os assets (pedido do Pedro)', '', String(p.usoAssets).trim().slice(0, 1500)] : []),
    ...(p.web?.length ? ['', '## Mídias da internet (sem royalties)', '', 'Em `arquivos/web/`, créditos em `arquivos/web/CREDITOS.md`.', '', ...p.web.map((w) => `- \`${w.arquivo.split('/').pop()}\` · ${w.titulo} · ${w.licenca}${w.atribuicao ? ' · **crédito obrigatório na legenda**' : ''} · ${w.fonte} · ${w.pagina || ''}`)] : []),
    '', '## Arquivos enviados', '',
    ...(p.anexos?.length ? p.anexos.map((a) => `- \`arquivos/${a.tipo}/${a.nome}\`${a.take ? ` · ${a.take.video ? 'vídeo com câmera' : 'voz'} ${a.take.de === a.take.ate ? `fala ${a.take.de + 1}` : `falas ${a.take.de + 1}–${a.take.ate + 1}`}` : ''}${a.nota ? ' — ' + a.nota : ''}`) : ['_(nenhum)_']),
    '', 'Se aparecer um `ADENDOS.md` nesta pasta, são arquivos mandados depois (takes regravados, assets extras).',
    '', 'Lista completa com tamanhos em `arquivos.json`.', '',
    '## Para o Claude', '',
    ...(img ? [
      `Crie as imagens seguindo o CLAUDE.md (Look: uma fonte de display e uma de interface, uma cor de destaque, texto legível no celular). Um PNG ${TAMANHO[p.formato] || p.formato} por item da lista acima, na ordem, em \`<pasta da peça>/out/slides/01.png, 02.png…\`.`,
      '"Usar como final": entregue a imagem do ChatGPT indicada (só redimensione para o tamanho); se o texto dela estiver errado, refaça em código. "Claude em código": recrie em código seguindo a composição e as cores da imagem, com o texto exato. "Só com os assets": faça em código com os assets.',
      'Antes de mostrar, monte uma folha de contato com todas as imagens e dê nota (gancho, leitura no celular, marca, variedade) até tudo 8+. Cadastre a peça nova em estudio/meta.json com ambiente, tipo e `usa`.',
    ] : [
      'Crie o vídeo seguindo CLAUDE.md (render contract, contact sheet por beat, notas 8+). Use os efeitos na ordem acima,',
      'reaproveitando o código indicado em cada um. Cadastre a peça nova em estudio/meta.json com ambiente, tipo e `usa`.',
    ]),
  ].filter((l) => l !== null);
  fs.writeFileSync(path.join(base, 'PEDIDO.md'), linhas.join('\n') + '\n');
  return { slug: path.basename(base), pasta: rel(base) };
}
