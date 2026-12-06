// Estúdio: servidor local do visualizador. `node estudio/server.mjs` → http://127.0.0.1:4321
// Sem dependências. Serve a interface (public/), o catálogo (/api/catalogo), os arquivos do videos_claude (/f/…)
// com Range para vídeo, e grava edições de status/agenda em meta.json.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { scan, readMeta, META_FILE, ROOT, OPUSCAR } from './scan.mjs';
import { analisar, jobIA } from './ia.mjs';
import * as Ensaio from './ensaio.mjs';
import * as Rot from './roteiros.mjs';
import * as An from './analytics.mjs';
import * as Meta from './meta.mjs';
import * as Ref from './apify.mjs';
import * as Cenas from './cenas.mjs';
import * as Codex from './codex.mjs';
import * as CC from './carrossel-codex.mjs';
import * as Video from './videoia.mjs';
import * as Recriar from './recriar.mjs';
import * as Assistente from './assistente.mjs';
import * as Plano from './planejamento.mjs';
import * as Mont from './montagem.mjs';
import * as Modelos from './modelos.mjs';
import * as Diag from './diagnostico.mjs';
import { jobClaude } from './claude.mjs';
import { buscar, baixar, config, salvarConfig } from './banco.mjs';
import { comandoAbrir } from './sistema.mjs';
import { paraLixeira, restaurar, excluirDeVez, listarLixeira } from './lixeira.mjs';
import { receberArquivo, listarArquivos, listarFrames, beatsDe, lerEdicao, salvarEdicao, exportarNotas, lerEdicaoImg, salvarEdicaoImg, salvarImagemEditada, exportar, job, criarPedido, extrairTexto } from './oficina.mjs';

const PORT = Number(process.env.PORT) || 4321;
// ESTUDIO_DADOS (testes): pasta-base alternativa para roteiros/ e analytics/
const DADOS = process.env.ESTUDIO_DADOS || null;
const DIR_ROT = DADOS ? path.join(DADOS, 'roteiros') : undefined;
const DIR_AN = DADOS ? path.join(DADOS, 'analytics') : undefined;
const ARQ_PLANO = DADOS ? path.join(DADOS, 'planejamento.json') : undefined;
// nos testes as montagens vão para a pasta temporária e não mexem no catálogo
const MONT = DADOS ? { raiz: path.join(DADOS, 'montagens'), metaArquivo: null } : {};
if (DADOS) fs.mkdirSync(MONT.raiz, { recursive: true });
const META = { arquivo: process.env.ESTUDIO_META || undefined };
const REF = { arquivo: process.env.ESTUDIO_APIFY || undefined, dir: DADOS ? path.join(DADOS, 'referencias') : undefined };
const jobsRef = new Map();
// busca no Apify em segundo plano (um ator leva de 20 s a 2 min)
// referências separadas por projeto = ambiente do Estúdio: referencias/<ambiente>/{perfis,hashtags,comentarios,analises,…}
const REF_RAIZ = REF.dir || path.join(import.meta.dirname, 'referencias');
const ambientesRef = () => Object.keys(readMeta().ambientes || {}).filter((k) => k !== 'kit');
function refDir(amb) {
  const ok = ambientesRef();
  return path.join(REF_RAIZ, ok.includes(amb) ? amb : ok.includes('pedroborela') ? 'pedroborela' : ok[0] || 'geral');
}
function projetosRef() {
  const meta = readMeta();
  return ambientesRef().map((id) => {
    const d = path.join(REF_RAIZ, id), l = Ref.listarReferencias(d);
    return { id, nome: meta.ambientes[id]?.nome || id, cor: meta.ambientes[id]?.cor || '', perfis: l.perfis.length, hashtags: l.hashtags.length, analises: Ref.listarAnalisesRef(d).length };
  });
}
function buscarRef(b, dirRef) {
  const tipo = b.tipo === 'perfil' ? 'perfil' : 'hashtag';
  const nome = tipo === 'perfil' ? Ref.nomePerfil(b.nome) : Ref.nomeTag(b.nome);
  if (!Ref.status(REF).conectado) throw new Error('Apify não conectado: cole a chave em Referências primeiro (inválido)');
  const limite = Math.min(100, Math.max(5, Number(b.limite) || (tipo === 'perfil' ? 20 : 30)));
  const carrosseis = b.formato === 'carrosseis';
  const j = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), estado: 'rodando', tipo, nome, formato: carrosseis ? 'carrosseis' : 'reels', inicio: Date.now() };
  jobsRef.set(j.id, j);
  (carrosseis ? (n, o) => Ref.buscarCarrosseis(tipo, n, o) : tipo === 'perfil' ? Ref.buscarPerfil : Ref.buscarHashtag)(nome, { ...REF, dir: dirRef, limite, forcar: !!b.forcar })
    .then(async (r) => { Object.assign(j, { estado: 'pronto', doCache: !!r.doCache, reels: r.reels.length, carrosseis: r.carrosseis?.length || 0, custoEstimado: carrosseis ? r.custoCarrosseis : r.custoEstimado, segundos: Math.round((Date.now() - j.inicio) / 1000) }); if (!r.doCache) await Ref.atualizarUso(REF).catch(() => {}); })
    .catch((e) => Object.assign(j, { estado: 'erro', erro: e.message }));
  return j;
}
// ── uma conta do Instagram por ambiente ──
// A conta do ambiente em foco continua onde sempre esteve (~/.estudio/instagram.json e estudio/analytics/);
// cada outro ambiente tem o seu token em ~/.estudio/instagram/<ambiente>.json e os seus dados em
// estudio/analytics/_contas/<ambiente>/. Assim nada do que já existe muda de lugar.
const RAIZ_AN = DIR_AN || path.join(import.meta.dirname, 'analytics');
const TOKEN_PADRAO = process.env.ESTUDIO_META || path.join(os.homedir(), '.estudio', 'instagram.json');
const ambPadrao = () => { const A = readMeta().ambientes || {}; return Object.entries(A).find(([k, a]) => a.foco && k !== 'kit')?.[0] || ambientesRef()[0] || 'geral'; };
function conta(amb) {
  const padrao = ambPadrao(), id = ambientesRef().includes(amb) ? amb : padrao;
  if (id === padrao) return { amb: id, padrao: true, arquivo: META.arquivo, dir: DIR_AN };
  return { amb: id, padrao: false, arquivo: path.join(path.dirname(TOKEN_PADRAO), process.env.ESTUDIO_META ? `instagram-${id}.json` : path.join('instagram', `${id}.json`)), dir: path.join(RAIZ_AN, '_contas', id) };
}
const contas = () => { const A = readMeta().ambientes || {}; return ambientesRef().map((id) => { const K = conta(id); return { amb: id, nome: A[id]?.nome || id, cor: A[id]?.cor || '', padrao: K.padrao, ...Meta.status(K), posts: An.listarPosts(K.dir).length }; }); };
const jobsMeta = new Map();
// sincroniza em segundo plano, com progresso (cada post são 1 a 8 pedidos à API)
function sincronizarMeta(K = conta()) {
  if (!Meta.status(K).conectado) throw new Error('Instagram não conectado: conecte a conta (inválido)');
  const corrente = [...jobsMeta.values()].find((j) => j.estado === 'rodando' && j.amb === K.amb);
  if (corrente) return corrente;
  const j = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), amb: K.amb, estado: 'rodando', feitos: 0, total: 0, inicio: Date.now() };
  jobsMeta.set(j.id, j);
  Meta.sincronizar({ arquivo: K.arquivo, dir: K.dir, progresso: (f, t) => { j.feitos = f; j.total = t; } })
    .then((r) => Object.assign(j, { estado: 'pronto', ...r, segundos: Math.round((Date.now() - j.inicio) / 1000) }))
    .catch((e) => Object.assign(j, { estado: 'erro', erro: e.message }));
  return j;
}
async function bruto(req, limite) {
  const partes = []; let n = 0;
  for await (const c of req) { n += c.length; if (n > limite) throw new Error('arquivo grande demais (inválido)'); partes.push(c); }
  return Buffer.concat(partes);
}
// o que a análise sabe da peça do Estúdio ligada a um post
function pecaInfo(rel) {
  const pc = scan().pecas.find((x) => x.pasta === rel || x.id === rel);
  if (!pc) return null;
  let roteiro = '';
  try { roteiro = fs.readFileSync(path.join(ROOT, pc.pasta, 'ROTEIRO.md'), 'utf8').slice(0, 600); } catch { /* sem roteiro */ }
  return { titulo: pc.titulo, tipo: pc.tipo, dur: pc.dur || null, roteiro };
}
// erros de validação e de skills ausentes viram 400/503 em vez de 500
const ERRO_400 = /inválid|não existe|diga o assunto|precisa de pelo menos|imagem|vazio|cole o link|escreva o tema|não conectado|não é um vídeo|não devolveu/;
function falhou(res, e) {
  const m = String(e.message || e);
  if (/skills de Instagram não encontradas/.test(m)) return json(res, 503, { erro: m });
  if (ERRO_400.test(m)) return json(res, 400, { erro: m });
  console.error(e); return json(res, 500, { erro: m });
}
const PUBLIC = path.join(import.meta.dirname, 'public');
const EDITAVEIS = ['status', 'agendado', 'publicado', 'link', 'notas', 'titulo', 'marca', 'tipo', 'serie', 'ambiente', 'campanha', 'pilar'];
const MIME = {
  html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8',
  json: 'application/json; charset=utf-8', md: 'text/plain; charset=utf-8', srt: 'text/plain; charset=utf-8', txt: 'text/plain; charset=utf-8',
  mp4: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm',
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml',
  wav: 'audio/wav', mp3: 'audio/mpeg', ogg: 'audio/ogg', m4a: 'audio/mp4', flac: 'audio/flac',
  webmanifest: 'application/manifest+json; charset=utf-8',
  pdf: 'application/pdf', woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf', otf: 'font/otf',
};

// "@opuscar/…" aponta para a biblioteca lemo-opuscar; o resto é relativo ao videos_claude.
function resolver(rel) {
  const [base, sub] = rel.startsWith('@opuscar/') ? [OPUSCAR, rel.slice(9)] : [ROOT, rel];
  const abs = path.resolve(base, sub);
  return abs === base || abs.startsWith(base + path.sep) ? abs : null;
}

function enviarArquivo(req, res, abs) {
  let st;
  try { st = fs.statSync(abs); } catch { res.writeHead(404).end('não encontrado'); return; }
  if (!st.isFile()) { res.writeHead(404).end('não é arquivo'); return; }
  const type = MIME[path.extname(abs).slice(1).toLowerCase()] || 'application/octet-stream';
  const range = req.headers.range && /bytes=(\d*)-(\d*)/.exec(req.headers.range);
  if (range) {
    const start = range[1] ? Number(range[1]) : st.size - Number(range[2]);
    const end = range[1] && range[2] ? Math.min(Number(range[2]), st.size - 1) : st.size - 1;
    if (start >= st.size || start > end) { res.writeHead(416, { 'Content-Range': `bytes */${st.size}` }).end(); return; }
    res.writeHead(206, { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${start}-${end}/${st.size}`, 'Content-Length': end - start + 1, 'Cache-Control': 'no-cache' });
    fs.createReadStream(abs, { start, end }).pipe(res);
    return;
  }
  res.writeHead(200, { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Content-Length': st.size, 'Cache-Control': 'no-cache' });
  if (req.method === 'HEAD') { res.end(); return; }
  fs.createReadStream(abs).pipe(res);
}

function json(res, code, obj) {
  res.writeHead(code, { 'Content-Type': MIME.json, 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}

function corpo(req, limite = 1e6) {
  return new Promise((ok, err) => {
    // junta os bytes e decodifica uma vez só (decodificar pedaço a pedaço corrompe acentos cortados no meio)
    const partes = []; let n = 0, estourou = false;
    req.on('data', (c) => { n += c.length; if (n > limite) { estourou = true; req.pause(); return err(new Error('pedido grande demais (inválido)')); } partes.push(c); });
    req.on('end', () => { if (estourou) return; try { ok(JSON.parse(Buffer.concat(partes).toString('utf8') || '{}')); } catch (e) { err(e); } });
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const p = decodeURIComponent(url.pathname);
  try {
    if (p === '/api/saude') return json(res, 200, { ok: true, app: 'estudio' });
    if (p === '/api/catalogo') return json(res, 200, scan());

    if (p.startsWith('/api/peca/') && req.method === 'PUT') {
      const id = p.slice('/api/peca/'.length);
      const body = await corpo(req);
      const meta = readMeta();
      const item = meta.pecas[id] || (meta.pecas[id] = {});
      for (const k of EDITAVEIS) if (k in body) {
        const v = typeof body[k] === 'string' ? body[k].trim() : body[k];
        if (v === '' || v == null) delete item[k]; else item[k] = v;
      }
      fs.writeFileSync(META_FILE, JSON.stringify(meta, null, 2) + '\n');
      return json(res, 200, { ok: true, item });
    }

    if (p === '/api/upload' && req.method === 'POST') return json(res, 200, await receberArquivo(req, url));
    if (p === '/api/arquivos') return json(res, 200, listarArquivos(url.searchParams));
    if (p === '/api/pedido-info') { const slug = url.searchParams.get('pedido') || ''; if (!/^[a-z0-9][a-z0-9_-]*$/.test(slug)) return json(res, 400, { erro: 'pedido inválido' }); const f2 = path.join(import.meta.dirname, 'pedidos', slug, 'pedido.json'); return json(res, fs.existsSync(f2) ? 200 : 404, fs.existsSync(f2) ? { slug, ...JSON.parse(fs.readFileSync(f2, 'utf8')) } : { erro: 'não existe' }); }
    if (p === '/api/lista') return json(res, 200, listarFrames(url.searchParams.get('dir')));
    if (p === '/api/beats') return json(res, 200, beatsDe(url.searchParams.get('projeto'), Number(url.searchParams.get('dur')) || 180));
    if (p === '/api/edicao' && req.method === 'GET') return json(res, 200, lerEdicao(url.searchParams.get('video')));
    // ensaio ao vivo + render por trechos
    if (p === '/api/ensaio' && req.method === 'GET') {
      const q = url.searchParams, projeto = q.get('projeto'), dica = { fps: q.get('fps'), dur: q.get('dur') };
      return json(res, 200, { ...Ensaio.estado(projeto, dica), porta: await Ensaio.hospedar(projeto) });
    }
    if (p === '/api/ensaio/config' && req.method === 'PUT') {
      const b = await corpo(req);
      Ensaio.salvarConfig(b.projeto, b.config || {});
      // filme feito de modelo: os tempos são controles, então a duração e a trilha acompanham
      try { Modelos.sincronizar(b.projeto); } catch (e) { console.warn(`[modelos] ${b.projeto}: ${e.message}`); }
      return json(res, 200, Ensaio.config(b.projeto));
    }
    if (p === '/api/ensaio/render' && req.method === 'POST') { const b = await corpo(req); return json(res, 200, Ensaio.iniciar(b.projeto, b)); }
    if (p.startsWith('/api/ensaio/job/')) { const j = Ensaio.job(p.slice(16)); return json(res, 200, j ? { ...j, proc: undefined } : { estado: 'sumiu' }); }
    if (p.startsWith('/api/ensaio/cancelar/')) { const j = Ensaio.cancelar(p.slice(21)); return json(res, 200, { ok: !!j }); }
    if (p === '/api/notas' && req.method === 'POST') { const b = await corpo(req, 5e6); return json(res, 200, exportarNotas(b.video, b.edicao, +b.dur || 0)); }
    if (p === '/api/edicao' && req.method === 'PUT') {
      const b = await corpo(req);
      return json(res, 200, { ok: true, arquivo: salvarEdicao(b.video, b.edicao) });
    }
    if (p === '/api/edicao-img' && req.method === 'GET') return json(res, 200, lerEdicaoImg(url.searchParams.get('imagem')));
    if (p === '/api/edicao-img' && req.method === 'PUT') { const b = await corpo(req); return json(res, 200, { ok: true, arquivo: salvarEdicaoImg(b.imagem, b.edicao) }); }
    if (p === '/api/salvar-imagem' && req.method === 'POST') return json(res, 200, salvarImagemEditada(await corpo(req, 120e6)));
    if (p === '/api/exportar' && req.method === 'POST') return json(res, 200, exportar(await corpo(req, 200e6)));
    if (p.startsWith('/api/job/')) return json(res, 200, job(p.slice(9)) || { estado: 'sumiu' });
    if (p === '/api/lixeira' && req.method === 'GET') return json(res, 200, listarLixeira());
    if (p === '/api/lixeira' && req.method === 'POST') return json(res, 200, await paraLixeira((await corpo(req)).caminho));
    if (p === '/api/restaurar' && req.method === 'POST') return json(res, 200, await restaurar((await corpo(req)).id));
    if (p === '/api/excluir-de-vez' && req.method === 'POST') return json(res, 200, excluirDeVez((await corpo(req)).id));
    if (p === '/api/buscar' && req.method === 'POST') return json(res, 200, await buscar(await corpo(req)));
    if (p === '/api/baixar' && req.method === 'POST') return json(res, 200, await baixar(await corpo(req)));
    if (p === '/api/config' && req.method === 'GET') return json(res, 200, config());
    if (p === '/api/config' && req.method === 'PUT') return json(res, 200, salvarConfig(await corpo(req)));
    if (p === '/api/analisar' && req.method === 'POST') return json(res, 200, analisar(await corpo(req, 5e6)));
    if (p.startsWith('/api/analise/')) return json(res, 200, jobIA(p.slice(13)) || { estado: 'sumiu' });
    if (p === '/api/extrair-texto' && req.method === 'POST') {
      const partes = []; for await (const c of req) partes.push(c);
      return json(res, 200, { texto: extrairTexto(url.searchParams.get('nome'), Buffer.concat(partes)) });
    }
    if (p === '/api/pedido' && req.method === 'POST') return json(res, 200, criarPedido(await corpo(req)));

    // ── Criar roteiro ──
    if (p === '/api/roteiros' || p.startsWith('/api/roteiros/') || p === '/api/roteiros-semana' || p.startsWith('/api/ia-job/')) {
      try {
        if (p.startsWith('/api/ia-job/')) { const j = jobClaude(p.slice(12)); return json(res, 200, j || { estado: 'sumiu' }); }
        if (p === '/api/roteiros' && req.method === 'GET') return json(res, 200, Rot.listarRoteiros(DIR_ROT));
        if (p === '/api/roteiros' && req.method === 'POST') return json(res, 200, Rot.novoRoteiro(await corpo(req, 2e6), DIR_ROT));
        if (p === '/api/roteiros-semana' && req.method === 'POST') { const b = await corpo(req); return json(res, 200, Rot.planejarSemana(b, { modelo: b.modelo, dir: DIR_ROT })); }
        const [id, acao, ...resto] = p.slice('/api/roteiros/'.length).split('/');
        if (!id || resto.length || (acao && acao !== 'etapa')) return json(res, 400, { erro: 'roteiro inválido' });
        if (!acao && req.method === 'GET') return json(res, 200, Rot.lerRoteiro(id, DIR_ROT));
        if (!acao && req.method === 'PUT') { const b = await corpo(req, 2e6); return json(res, 200, Rot.salvarRoteiro({ ...Rot.lerRoteiro(id, DIR_ROT), ...b, id }, DIR_ROT)); }
        if (acao === 'etapa' && req.method === 'POST') { const b = await corpo(req, 2e6); return json(res, 200, Rot.rodarEtapa(id, b.etapa, { pedido: b.pedido, alvo: b.alvo }, { modelo: b.modelo, dir: DIR_ROT, dirRef: REF_RAIZ })); }
        return json(res, 404, { erro: 'rota de roteiro desconhecida' });
      } catch (e) { return falhou(res, e); }
    }

    // ── Diagnóstico: estrutura do vídeo × números, por conta ──
    if (p === '/api/diagnostico' || p.startsWith('/api/diagnostico/')) {
      try {
        const m = req.method, K = conta(url.searchParams.get('amb')), o = { dir: K.dir, dirVideo: DADOS ? path.join(DADOS, 'videoia') : undefined };
        if (p === '/api/diagnostico' && m === 'GET') return json(res, 200, { ...Diag.visao(o), conta: { amb: K.amb, ...Meta.status(K) } });
        if (p === '/api/diagnostico' && m === 'POST') { const b = await corpo(req); return json(res, 200, Diag.diagnosticar({ ...o, modelo: b.modelo, perfil: Meta.status(K).username || '', projeto: K.amb })); }
        // vídeo de fora: o arquivo fica em estudio/videoia/_envios/ e o post nasce com os números digitados
        if (p === '/api/diagnostico/video' && m === 'POST') { const abs = Diag.guardarVideo(url.searchParams.get('nome'), await bruto(req, 600e6), o.dirVideo); return json(res, 200, { arquivo: path.relative(ROOT, abs).split(path.sep).join('/') }); }
        if (p === '/api/diagnostico/post' && m === 'POST') { const b = await corpo(req); return json(res, 200, An.salvarPost({ fonte: 'manual', formato: 'reel', data: b.data, url: b.url || '', legenda: b.legenda || '', duracaoSeg: b.duracaoSeg, metricas: b.metricas || {}, analiseVideo: b.analiseVideo || null }, K.dir)); }
        return json(res, 404, { erro: 'rota de diagnóstico desconhecida' });
      } catch (e) { return falhou(res, e); }
    }

    // ── Modelos: filmes prontos em código, editáveis por formulário ──
    if (p === '/api/modelos' || p.startsWith('/api/modelos/')) {
      try {
        if (p === '/api/modelos' && req.method === 'GET') return json(res, 200, Modelos.listar());
        const [, , , id, acao] = p.split('/');
        if (acao === 'usar' && req.method === 'POST') return json(res, 200, Modelos.usar(id, await corpo(req), DADOS ? { raiz: MONT.raiz, metaArquivo: null } : {}));
        return json(res, 404, { erro: 'rota de modelos desconhecida' });
      } catch (e) { return falhou(res, e); }
    }
    if (p.startsWith('/modelo/')) {
      const [, , id, ...resto] = p.split('/');
      const abs = Modelos.arquivo(id, resto.join('/') || 'index.html');
      if (!abs) { res.writeHead(404).end(); return; }
      return enviarArquivo(req, res, abs);
    }

    // ── Montagem: o editor de vídeo manual ──
    if (p === '/api/montagem' || p.startsWith('/api/montagem/') || p === '/api/sonda') {
      try {
        const m = req.method;
        if (p === '/api/sonda') { const abs = resolver(url.searchParams.get('arquivo') || ''); if (!abs) throw new Error('arquivo inválido'); return json(res, 200, await Mont.sondar(abs)); }
        if (p === '/api/montagem' && m === 'GET') return json(res, 200, Mont.listar(MONT));
        if (p === '/api/montagem' && m === 'POST') return json(res, 200, Mont.criar(await corpo(req), MONT));
        const [, , , id, acao, extra] = p.split('/');
        if (id === 'job' && acao && extra === 'cancelar' && m === 'POST') return json(res, 200, Mont.cancelar(acao));
        if (id === 'job' && acao) return json(res, 200, Mont.job(acao) || { estado: 'sumiu' });
        if (!acao && m === 'GET') return json(res, 200, Mont.ler(id, MONT));
        if (!acao && m === 'PUT') return json(res, 200, Mont.salvar(id, await corpo(req, 5e6), MONT));
        if (acao === 'exportar' && m === 'POST') return json(res, 200, await Mont.exportar(id, await corpo(req, 400e6), MONT));
        return json(res, 404, { erro: 'rota de montagem desconhecida' });
      } catch (e) { return falhou(res, e); }
    }

    // ── Planejamento: estratégia, campanhas e rotina semanal ──
    if (p === '/api/plano' || p.startsWith('/api/plano/')) {
      try {
        const r = p.slice('/api/plano/'.length), m = req.method, q = url.searchParams;
        if (p === '/api/plano' && m === 'GET') return json(res, 200, Plano.visao({ ambiente: q.get('amb'), de: q.get('de'), semanas: q.get('semanas'), pecas: scan().pecas }, ARQ_PLANO));
        if (r === 'base') return json(res, 200, Plano.base(ARQ_PLANO));
        if (r.startsWith('estrategia/') && m === 'PUT') return json(res, 200, Plano.salvarEstrategia(r.slice(11), await corpo(req), ARQ_PLANO));
        if (r.startsWith('rotina/') && m === 'PUT') return json(res, 200, Plano.salvarRotina(r.slice(7), await corpo(req), ARQ_PLANO));
        if (r === 'vaga' && m === 'PUT') return json(res, 200, Plano.marcarVaga(await corpo(req), ARQ_PLANO));
        if (r === 'campanhas' && m === 'POST') return json(res, 200, Plano.criarCampanha(await corpo(req), ARQ_PLANO));
        if (r.startsWith('campanhas/') && m === 'PUT') return json(res, 200, Plano.atualizarCampanha(r.slice(10), await corpo(req), ARQ_PLANO));
        if (r.startsWith('campanhas/') && m === 'DELETE') return json(res, 200, Plano.excluirCampanha(r.slice(10), ARQ_PLANO));
        return json(res, 404, { erro: 'rota de planejamento desconhecida' });
      } catch (e) { return falhou(res, e); }
    }

    // ── Assistente flutuante: responde em qualquer tela com o contexto dela ──
    if (p === '/api/assistente' && req.method === 'POST') {
      try { const b = await corpo(req, 1e6); return json(res, 200, Assistente.responder({ mensagens: b.mensagens, contexto: b.contexto, modelo: b.modelo })); } catch (e) { return falhou(res, e); }
    }

    // ── Analisar vídeo (ChatGPT): transcrição, cena por cena, ganchos, ritmo, transpor para um vídeo do Pedro ──
    if (p === '/api/videoia' || p.startsWith('/api/videoia/')) {
      try {
        // só a lista das análises (o painel de referências do roteiro não precisa do resto)
        if (p === '/api/videoia' && req.method === 'GET' && url.searchParams.get('so') === 'analises') return json(res, 200, Video.listarAnalisesVideo(undefined, { refRaiz: REF_RAIZ }));
        if (p === '/api/videoia' && req.method === 'GET') {
          const meus = An.listarPosts(conta(url.searchParams.get('amb')).dir).filter((x) => x.mediaId && x.formato === 'reel').slice(0, 30).map((x) => ({ mediaId: x.mediaId, url: x.url, data: x.data, legenda: String(x.legenda || '').split(String.fromCharCode(10))[0].slice(0, 90), views: x.metricas?.visualizacoes ?? null }));
          return json(res, 200, { analises: Video.listarAnalisesVideo(undefined, { refRaiz: REF_RAIZ }), banco: Video.bancoGanchos(undefined, REF_RAIZ), refs: Video.reelsDasReferencias(undefined, refDir(url.searchParams.get('amb'))), carrosseis: Video.carrosseisDasReferencias(undefined, refDir(url.searchParams.get('amb'))), roteiros: Rot.listarRoteiros(), meus, apify: Ref.status().conectado, codex: Codex.status() });
        }
        if (p === '/api/videoia' && req.method === 'POST') { const b = await corpo(req); if (b.formato === 'carrossel') return json(res, 200, Video.analisarCarrossel({ url: b.url, modelo: b.modelo, projeto: path.basename(refDir(b.amb)), refDir: refDir(b.amb) })); return json(res, 200, Video.analisarVideo({ url: b.url, mediaId: b.mediaId, arquivo: b.arquivo, modelo: b.modelo, whisper: b.whisper, projeto: path.basename(refDir(b.amb)), conta: conta(b.amb) })); }
        if (p.startsWith('/api/videoia/job/')) return json(res, 200, Video.jobVideo(p.slice(17)) || { estado: 'sumiu' });
        const [, , , id, acao, rid] = p.split('/');
        if (!acao && req.method === 'GET') return json(res, 200, Video.lerAnaliseVideo(decodeURIComponent(id)));
        // mover para outro projeto: GET mostra o que vai junto, POST move
        if (acao === 'mover' && req.method === 'GET') return json(res, 200, Video.planoMover(decodeURIComponent(id), { refRaiz: REF_RAIZ }));
        if (acao === 'mover' && req.method === 'POST') {
          const b = await corpo(req);
          if (!ambientesRef().includes(b.projeto)) return json(res, 400, { erro: 'projeto desconhecido' });
          return json(res, 200, Video.moverAnalise(decodeURIComponent(id), b.projeto, { perfil: !!b.perfil, refRaiz: REF_RAIZ }));
        }
        if (acao === 'brainstorm' && req.method === 'POST') { const b = await corpo(req); return json(res, 200, Video.brainstorm(decodeURIComponent(id), { foco: b.foco, quantidade: b.quantidade, modelo: b.modelo, projeto: path.basename(refDir(b.amb)), refDir: refDir(b.amb) })); }
        // recriar este vídeo: o plano (roteiro em PT-BR, código e assets por cena), a revisão e a ida para o Criador
        if (acao === 'recriar' && !rid && req.method === 'POST') { const b = await corpo(req); return json(res, 200, Recriar.recriar(decodeURIComponent(id), { modelo: b.modelo, observacao: b.observacao, projeto: path.basename(refDir(b.amb)) })); }
        if (acao === 'recriar' && rid && req.method === 'PUT') { const b = await corpo(req, 2e6); return json(res, 200, Recriar.salvarRecriacao(decodeURIComponent(id), decodeURIComponent(rid), b)); }
        if (acao === 'criador' && rid && req.method === 'GET') return json(res, 200, Recriar.recriacaoParaCriador(decodeURIComponent(id), decodeURIComponent(rid), { tipo: url.searchParams.get('tipo') || 'reel' }));
        if (acao === 'transpor' && req.method === 'POST') { const b = await corpo(req); return json(res, 200, Video.transpor(decodeURIComponent(id), { alvo: b.alvo || {}, modelo: b.modelo, refDir: refDir(b.amb) })); }
        return json(res, 404, { erro: 'rota de vídeo desconhecida' });
      } catch (e) { return falhou(res, e); }
    }

    // ── Quadros-chave por imagem: Codex CLI com o login do ChatGPT ──
    if (p.startsWith('/api/codex/')) {
      try {
        if (p === '/api/codex/status') return json(res, 200, Codex.status({ forcar: url.searchParams.has('forcar') }));
        if (p.startsWith('/api/codex/job/')) return json(res, 200, Codex.jobCodex(p.slice(15)) || { estado: 'sumiu' });
        // ── Carrossel por imagem (Codex): estilos em acervo/ref/*/estilo.json, projetos em carrosseis-ia/ ──
        if (p === '/api/codex/carrosseis' && req.method === 'GET') return json(res, 200, { estilos: CC.listarEstilos().map(({ id, nome, descricao, capa, campos }) => ({ id, nome, descricao, capa, campos })), projetos: CC.listar(), codex: Codex.status() });
        if (p === '/api/codex/carrosseis' && req.method === 'POST') return json(res, 200, CC.criar(await corpo(req)));
        if (p.startsWith('/api/codex/carrosseis/job/')) { const jid = p.split('/').pop(); return json(res, 200, CC.job(jid) || CC.jobRoteiro(jid) || { estado: 'sumiu' }); }
        const mc = p.match(/^\/api\/codex\/carrosseis\/([a-z0-9-]+)(?:\/(salvar|roteiro|gerar|compor))?$/);
        if (mc) {
          const [, cid, acao] = mc;
          if (!acao) return json(res, 200, CC.abrir(cid));
          const b = await corpo(req);
          if (acao === 'salvar') return json(res, 200, CC.salvar(cid, b));
          if (acao === 'roteiro') return json(res, 200, CC.gerarRoteiro(cid, { modelo: b.modelo || 'opus', pedido: b.pedido || '' }));
          if (acao === 'gerar') return json(res, 200, CC.gerar(cid, { ids: Array.isArray(b.ids) && b.ids.length ? b.ids.map(String) : null, refazer: !!b.refazer }));
          if (acao === 'compor') return json(res, 200, await CC.compor(cid, { so: Array.isArray(b.so) ? b.so.map(Number) : null }));
        }
        if (p === '/api/codex/quadro' && req.method === 'POST') {
          const b = await corpo(req);
          const refs = (Array.isArray(b.refs) ? b.refs : []).map(String);
          const prompt = Codex.promptQuadro({ cena: b.bloco || {}, n: (Number(b.cena) || 0) + 1, total: b.total, titulo: b.titulo, formato: b.formato, estilo: b.estilo, paleta: b.paleta, extra: b.extra, refs: Math.min(refs.length, 8), refsNomes: refs.slice(0, 8).map((r) => path.basename(r)), usoAssets: b.usoAssets, entrega: b.entrega, tipo: b.tipo });
          return json(res, 200, Codex.gerarQuadro({ rascunho: b.rascunho, cena: Number(b.cena) || 0, prompt, refs, modelo: b.modelo || Codex.status().padrao }));
        }
        return json(res, 404, { erro: 'rota do Codex desconhecida' });
      } catch (e) { return falhou(res, e); }
    }

    // ── Estrutura de cenas de um vídeo ──
    if (p === '/api/cenas' || p === '/api/cenas/gerar') {
      try {
        const b = req.method === 'POST' ? await corpo(req) : {};
        const nome = b.peca || url.searchParams.get('peca') || '';
        const pc = scan().pecas.find((x) => x.id === nome || x.pasta === nome);
        if (!pc) throw new Error('peça não existe');
        const video = pc.principal && /\.(mp4|webm|mov)$/i.test(pc.principal) ? pc.principal : null;
        if (p === '/api/cenas') return json(res, 200, { peca: pc.pasta, titulo: pc.titulo, video, dur: pc.dur, estrutura: Cenas.lerCenas(pc.pasta), quadros: Cenas.previaQuadros(pc.pasta, { dur: pc.dur }) });
        if (!video) throw new Error('esta peça não tem vídeo principal (inválido)');
        return json(res, 200, Cenas.gerarCenas(pc.pasta, { dur: pc.dur, video, modelo: b.modelo }));
      } catch (e) { return falhou(res, e); }
    }

    // ── Referências (Apify) ──
    if (p.startsWith('/api/ref/')) {
      try {
        const r = p.slice('/api/ref/'.length), m = req.method;
        const DR = refDir(url.searchParams.get('amb'));   // pasta do projeto (ambiente)
        if (r === 'projetos') return json(res, 200, projetosRef());
        if (r === 'status') return json(res, 200, Ref.status(REF));
        if (r === 'uso') return json(res, 200, await Ref.atualizarUso(REF));
        if (r === 'conectar' && m === 'POST') return json(res, 200, await Ref.conectar((await corpo(req)).token, REF));
        if (r === 'desconectar' && m === 'POST') return json(res, 200, Ref.desconectar(REF));
        if (r === 'lista') return json(res, 200, Ref.listarReferencias(DR));
        if (r === 'buscar' && m === 'POST') return json(res, 200, buscarRef(await corpo(req), DR));
        if (r.startsWith('job/')) return json(res, 200, jobsRef.get(r.slice(4)) || { estado: 'sumiu' });
        if (r === 'analisar' && m === 'POST') { const b = await corpo(req); return json(res, 200, Ref.analisarReferencias({ modelo: b.modelo, dir: DR })); }
        if (r === 'analises') return json(res, 200, Ref.listarAnalisesRef(DR));
        // comentários
        if (r === 'comentarios' && m === 'GET') { const filtro = { reel: url.searchParams.get('reel') || null, dono: url.searchParams.get('dono') || null }; return json(res, 200, { ranking: Ref.rankingComentarios(DR, filtro).slice(0, 400), reels: Ref.resumoComentarios(DR), ...Ref.repeticoesComentarios(DR, filtro), filtro }); }
        if (r === 'comentarios/buscar' && m === 'POST') {
          const b = await corpo(req);
          if (!Ref.status(REF).conectado) throw new Error('Apify não conectado: cole a chave em Referências primeiro (inválido)');
          const urls = (Array.isArray(b.urls) ? b.urls : []).slice(0, 20);
          urls.forEach(Ref.codigoReel);   // valida antes de gastar
          const porReel = Math.min(200, Math.max(5, Number(b.porReel) || 30));
          const j = { id: 'c' + Date.now().toString(36), estado: 'rodando', tipo: 'comentarios', reels: urls.length, inicio: Date.now() };
          jobsRef.set(j.id, j);
          Ref.buscarComentarios({ urls, porReel, forcar: !!b.forcar, ...REF, dir: DR })
            .then(async (x) => { Object.assign(j, { estado: 'pronto', ...x, segundos: Math.round((Date.now() - j.inicio) / 1000) }); if (x.buscados) await Ref.atualizarUso(REF).catch(() => {}); })
            .catch((e) => Object.assign(j, { estado: 'erro', erro: e.message }));
          return json(res, 200, j);
        }
        if (r === 'comentarios/analisar' && m === 'POST') { const b = await corpo(req); return json(res, 200, Ref.analisarComentarios({ modelo: b.modelo, dir: DR, filtro: { reel: b.reel || null, dono: b.dono || null } })); }
        if (r === 'comentarios/analises') return json(res, 200, Ref.listarAnalisesComentarios(DR));
        if (r.startsWith('comentarios/') && m === 'DELETE') return json(res, 200, Ref.excluirComentarios(r.slice(12), DR));
        const [tipo, nome] = r.split('/');
        if ((tipo === 'perfil' || tipo === 'hashtag') && nome && m === 'GET') return json(res, 200, Ref.lerReferencia(tipo, nome, DR));
        if ((tipo === 'perfil' || tipo === 'hashtag') && nome && m === 'DELETE') return json(res, 200, Ref.excluirReferencia(tipo, nome, DR));
        return json(res, 404, { erro: 'rota de referências desconhecida' });
      } catch (e) {
        console.warn(`[referências] ${p}: ${e.message}`);   // o motivo no log (a chave nunca entra na mensagem)
        return /^Apify: /.test(e.message) ? json(res, 400, { erro: e.message }) : falhou(res, e);
      }
    }

    // ── Instagram (API da Meta) ──
    if (p.startsWith('/api/meta/')) {
      try {
        const r = p.slice('/api/meta/'.length), m = req.method, K = conta(url.searchParams.get('amb'));
        if (r === 'contas') return json(res, 200, contas());
        if (r === 'status') return json(res, 200, { ...Meta.status(K), amb: K.amb });
        if (r === 'conectar' && m === 'POST') return json(res, 200, await Meta.conectar((await corpo(req)).token, K));
        if (r === 'desconectar' && m === 'POST') return json(res, 200, Meta.desconectar(K));
        if (r === 'sincronizar' && m === 'POST') return json(res, 200, sincronizarMeta(K));
        if (r.startsWith('job/')) return json(res, 200, jobsMeta.get(r.slice(4)) || { estado: 'sumiu' });
        return json(res, 404, { erro: 'rota da Meta desconhecida' });
      } catch (e) { return e.code ? json(res, 400, { erro: 'Instagram: ' + e.message }) : falhou(res, e); }   // erro da API da Meta (token, permissão…)
    }

    // ── Analytics ──
    if (p.startsWith('/api/analytics/')) {
      try {
        const r = p.slice('/api/analytics/'.length), m = req.method, K = conta(url.searchParams.get('amb')), DA = K.dir;
        if (r === 'print' && m === 'POST') return json(res, 200, { arquivo: An.salvarPrint(url.searchParams.get('nome') || 'print.png', await bruto(req, 25e6), DA) });
        if (r === 'ler' && m === 'POST') { const b = await corpo(req); return json(res, 200, An.lerPrints(b.arquivos, { modelo: b.modelo })); }
        if (r === 'ler-app' && m === 'POST') { const b = await corpo(req); return json(res, 200, An.lerPrintsApp(b.arquivos, { modelo: b.modelo })); }
        if (r.startsWith('app/') && m === 'PUT') return json(res, 200, An.salvarApp(r.slice(4), await corpo(req, 2e6), DA));
        if (r === 'csv' && m === 'POST') return json(res, 200, An.importarCsv(String(await bruto(req, 10e6))));
        if (r === 'posts' && m === 'GET') return json(res, 200, An.listarPosts(DA));
        if (r === 'posts' && m === 'POST') return json(res, 200, An.salvarPost(await corpo(req), DA));
        if (r.startsWith('posts/') && m === 'PUT') return json(res, 200, An.atualizarPost(r.slice(6), await corpo(req), DA));
        if (r.startsWith('posts/') && m === 'DELETE') return json(res, 200, An.excluirPost(r.slice(6), DA));
        if (r === 'ocultos' && m === 'GET') return json(res, 200, An.listarOcultos(DA));
        if (r === 'ocultos' && m === 'DELETE') return json(res, 200, An.restaurarOcultos(DA));
        if (r === 'conta' && m === 'GET') return json(res, 200, An.listarConta(DA));
        if (r === 'conta' && m === 'POST') return json(res, 200, An.salvarConta(await corpo(req), DA));
        if (r === 'resumo') { const ps = An.listarPosts(DA), cs = An.listarConta(DA); return json(res, 200, { resumo: An.resumo(ps, cs), posts: An.comTaxas(ps, cs), minimo: An.MINIMO, serie: An.listarSerieConta(DA) }); }
        if (r === 'analisar' && m === 'POST') { const b = await corpo(req); return json(res, 200, An.analisar({ modelo: b.modelo, dir: DA, pecaInfo, perfil: Meta.status(K).username || '', projeto: K.amb })); }
        if (r === 'analises') return json(res, 200, An.listarAnalises(DA));
        if (r.startsWith('analises/')) return json(res, 200, An.lerAnalise(r.slice(9), DA));
        return json(res, 404, { erro: 'rota de analytics desconhecida' });
      } catch (e) { return falhou(res, e); }
    }

    if (p === '/api/abrir' && req.method === 'POST') {
      const { caminho } = await corpo(req);
      const abs = caminho && (path.isAbsolute(caminho) ? path.resolve(caminho) : resolver(caminho));
      if (!abs || !fs.existsSync(abs)) return json(res, 404, { ok: false });
      const pasta = fs.statSync(abs).isDirectory();
      // Windows e macOS sabem revelar o arquivo na pasta; nos outros, abre a pasta que o contém
      if (process.platform === 'win32') spawn('explorer.exe', [pasta ? abs : `/select,"${abs}"`], { windowsVerbatimArguments: !pasta, detached: true, stdio: 'ignore' }).unref();
      else if (process.platform === 'darwin') spawn('open', pasta ? [abs] : ['-R', abs], { detached: true, stdio: 'ignore' }).unref();
      else { const [c, a] = comandoAbrir(pasta ? abs : path.dirname(abs)); spawn(c, a, { detached: true, stdio: 'ignore' }).on('error', () => {}).unref(); }
      return json(res, 200, { ok: true });
    }

    if (p.startsWith('/f/')) {
      const abs = resolver(p.slice(3));
      if (!abs) { res.writeHead(403).end(); return; }
      return enviarArquivo(req, res, abs);
    }

    const estatico = path.resolve(PUBLIC, '.' + (p === '/' ? '/index.html' : p));
    if (estatico.startsWith(PUBLIC + path.sep)) return enviarArquivo(req, res, estatico);
    res.writeHead(404).end();
  } catch (e) {
    console.error(e);
    json(res, 500, { erro: String(e.message || e) });
  }
});

// token do Instagram: renova antes de vencer e sincroniza ao subir e a cada 12 h (só se estiver conectado)
function manterInstagram() {
  if (DADOS) return;
  for (const id of ambientesRef()) {
    const K = conta(id);
    if (!Meta.status(K).conectado) continue;
    Meta.renovarSePreciso(K).catch((e) => console.error(`Instagram (${id}): renovação do token falhou —`, e.message));
    try { sincronizarMeta(K); } catch { /* sem conexão */ }
  }
}
setTimeout(manterInstagram, 5000);
setInterval(manterInstagram, 12 * 3600e3).unref();

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Estúdio no ar: http://127.0.0.1:${PORT}`);
  if (process.argv.includes('--abrir')) { const [c, a] = comandoAbrir(`http://127.0.0.1:${PORT}`); spawn(c, a, { detached: true, stdio: 'ignore' }).on('error', () => {}).unref(); }
});
