// Conexão com a API do Instagram (Instagram API with Instagram Login, graph.instagram.com): o Pedro cola o token
// gerado no painel do app da Meta; o Estúdio guarda FORA das pastas servidas (~/.estudio/instagram.json), renova
// sozinho antes de vencer e sincroniza os posts + métricas para o Analytics como `fonte: 'api'`.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { salvarPost, listarPosts, salvarConta, salvarSerieConta, listarOcultos } from './analytics.mjs';

export const VERSAO = 'v26.0';
const GRAFO = `https://graph.instagram.com/${VERSAO}`;
const ARQUIVO = path.join(os.homedir(), '.estudio', 'instagram.json');
const DIA = 864e5;

// métricas pedidas por tipo (as que a API documenta para cada um; "follows"/"profile_visits" não existem para reels)
const METRICAS = {
  reel: ['reach', 'views', 'likes', 'comments', 'saved', 'shares', 'total_interactions', 'ig_reels_avg_watch_time', 'ig_reels_video_view_total_time', 'reels_skip_rate'],
  feed: ['reach', 'views', 'likes', 'comments', 'saved', 'shares', 'total_interactions', 'follows', 'profile_visits'],
};
const PARA_ESTUDIO = { reach: 'alcance', views: 'visualizacoes', likes: 'curtidas', comments: 'comentarios', saved: 'salvamentos', shares: 'compartilhamentos', follows: 'seguidoresGanhos', profile_visits: 'visitasPerfil' };

const ler = (arquivo) => { try { return JSON.parse(fs.readFileSync(arquivo, 'utf8')); } catch { return null; } };
const gravar = (arquivo, c) => { fs.mkdirSync(path.dirname(arquivo), { recursive: true }); fs.writeFileSync(arquivo, JSON.stringify(c, null, 2), { mode: 0o600 }); };

// a mensagem da Meta continua no começo (é o que o diagnóstico mostra); a explicação em português vem depois
function dicaDoErro(code, msg) {
  if (code === 190) return ' O token expirou ou foi revogado: em Analytics, clique em Trocar token e cole um novo.';
  if (code === 200 && /blocked/i.test(msg)) return ' A Meta bloqueou o acesso deste app à conta (o problema está do lado da Meta, não no Estúdio). Gere um token novo no painel do app e use Trocar token; se continuar, confira se o app ainda está autorizado em Apps e sites na conta do Instagram.';
  return '';
}
async function chamar(url, fetchFn) {
  const r = await fetchFn(url);
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) {
    const msg = j.error?.message || `Instagram respondeu ${r.status}`;
    const e = new Error(msg + dicaDoErro(j.error?.code, msg)); e.code = j.error?.code; throw e;
  }
  return j;
}
const url = (caminho, params) => { const u = new URL(GRAFO + caminho); for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v); return u.toString(); };

// arquivo de vídeo de um post da própria conta (media_url expira em horas: pedir na hora de baixar)
export async function midiaDoPost(mediaId, { arquivo = ARQUIVO, fetchFn = fetch } = {}) {
  const c = ler(arquivo);
  if (!c?.token) throw new Error('Instagram não conectado');
  if (!/^\d+$/.test(String(mediaId || ''))) throw new Error('post inválido');
  const m = await chamar(url('/' + mediaId, { fields: 'media_url,media_type,permalink,caption,timestamp', access_token: c.token }), fetchFn);
  if (!m.media_url || m.media_type !== 'VIDEO') throw new Error('esse post não é um vídeo');
  return { videoUrl: m.media_url, url: m.permalink, legenda: m.caption || '', data: String(m.timestamp || '').slice(0, 10) };
}

export function status({ arquivo = ARQUIVO } = {}) {
  const c = ler(arquivo);
  if (!c?.token) return { conectado: false };
  return { conectado: true, comentarios: c.comentarios || null, username: c.username, userId: c.userId, seguidores: c.seguidores ?? null, obtidoEm: c.obtidoEm, expiraEm: c.expiraEm, ultimaSync: c.ultimaSync || null, diasRestantes: Math.floor((new Date(c.expiraEm) - Date.now()) / DIA) };
}

export async function conectar(token, { arquivo = ARQUIVO, fetchFn = fetch } = {}) {
  const t = String(token || '').trim();
  if (!t || /\s/.test(t)) throw new Error('token inválido (cole o token inteiro gerado no painel da Meta, sem espaços)');
  const me = await chamar(url('/me', { fields: 'user_id,username,followers_count,media_count', access_token: t }), fetchFn);
  const agora = new Date();
  gravar(arquivo, { token: t, obtidoEm: agora.toISOString(), expiraEm: new Date(+agora + 60 * DIA).toISOString(), userId: me.user_id || me.id, username: me.username, seguidores: me.followers_count ?? null });
  return status({ arquivo });
}

export function desconectar({ arquivo = ARQUIVO } = {}) { try { fs.unlinkSync(arquivo); } catch { /* já não estava */ } return { conectado: false }; }

// a Meta só renova tokens com 24 h ou mais e ainda válidos; renovamos quando faltam menos de 30 dias
export async function renovarSePreciso({ arquivo = ARQUIVO, fetchFn = fetch } = {}) {
  const c = ler(arquivo);
  if (!c?.token) return false;
  const agora = Date.now();
  if (agora - new Date(c.obtidoEm) < DIA || new Date(c.expiraEm) - agora > 30 * DIA || new Date(c.expiraEm) <= agora) return false;
  const u = new URL('https://graph.instagram.com/refresh_access_token');
  u.searchParams.set('grant_type', 'ig_refresh_token'); u.searchParams.set('access_token', c.token);
  const j = await chamar(u.toString(), fetchFn);
  gravar(arquivo, { ...c, token: j.access_token, obtidoEm: new Date(agora).toISOString(), expiraEm: new Date(agora + (Number(j.expires_in) || 60 * 86400) * 1000).toISOString() });
  return true;
}

export function tipoDe(m) {
  if (m.media_product_type === 'REELS' || /\/reels?\//.test(m.permalink || '')) return 'reel';
  if (m.media_product_type === 'STORY') return 'story';
  if (m.media_type === 'CAROUSEL_ALBUM') return 'carrossel';
  if (m.media_type === 'VIDEO') return 'reel';
  return 'imagem';
}

const valorDe = (d) => d?.values?.[0]?.value ?? d?.total_value?.value ?? null;
async function insightsDe(m, token, fetchFn) {
  const lista = METRICAS[tipoDe(m) === 'reel' ? 'reel' : 'feed'];
  const out = {};
  try {
    const j = await chamar(url(`/${m.id}/insights`, { metric: lista.join(','), access_token: token }), fetchFn);
    for (const d of j.data || []) out[d.name] = valorDe(d);
  } catch {
    // o lote inteiro falha se UMA métrica não serve para este post: pede uma por uma e fica com as que vierem
    for (const met of lista) {
      try { const j = await chamar(url(`/${m.id}/insights`, { metric: met, access_token: token }), fetchFn); out[met] = valorDe(j.data?.[0]); } catch { out[met] = null; }
    }
  }
  return out;
}

// comentários de uma mídia minha (precisa da permissão instagram_business_manage_comments no app). Sem a permissão
// a Meta dá erro (#10/#200); com o app em modo de desenvolvimento ela responde 200 com `data: []` mesmo com
// comments_count > 0: esconde os comentários de quem não tem função no app (testado com @pedroborela.dev em 2026-10-22)
async function comentariosDe(id, token, fetchFn, limite = 200) {
  const out = [];
  let j = await chamar(url(`/${id}/comments`, { fields: 'id,text,username,like_count,timestamp', limit: 50, access_token: token }), fetchFn);
  for (;;) {
    for (const c of j.data || []) out.push({ id: c.id, texto: String(c.text || '').slice(0, 1000), autor: c.username || '', curtidas: Number.isFinite(c.like_count) ? c.like_count : null, data: String(c.timestamp || '').slice(0, 10) });
    if (!j.paging?.next || out.length >= limite) break;
    j = await chamar(j.paging.next, fetchFn);
  }
  return out.sort((a, b) => (b.curtidas ?? -1) - (a.curtidas ?? -1)).slice(0, limite);
}
const semPermissao = (e) => e.code === 10 || e.code === 200 || /permission/i.test(e.message);

const semBarra = (u) => String(u || '').replace(/\/+$/, '');
const idDe = (data, mediaId) => `p-${data}-${crypto.createHash('sha1').update(String(mediaId)).digest('hex').slice(0, 6)}`;

async function listarMidias(token, limite, fetchFn) {
  const completos = 'id,caption,media_type,media_product_type,permalink,timestamp,like_count,comments_count';   // comments_count: para saber se a lista de comentários veio escondida
  const basicos = 'id,media_type,permalink,timestamp,like_count,comments_count';
  let j;
  try { j = await chamar(url('/me/media', { fields: completos, limit: Math.min(limite, 50), access_token: token }), fetchFn); }
  catch { j = await chamar(url('/me/media', { fields: basicos, limit: Math.min(limite, 50), access_token: token }), fetchFn); }   // caption/media_product_type podem não existir neste login
  const midias = [...(j.data || [])];
  while (j.paging?.next && midias.length < limite) { j = await chamar(j.paging.next, fetchFn); midias.push(...(j.data || [])); }
  return midias.slice(0, limite);
}

export async function sincronizar({ arquivo = ARQUIVO, dir, fetchFn = fetch, limite = 50, progresso = () => {} } = {}) {
  await renovarSePreciso({ arquivo, fetchFn }).catch(() => false);
  const c = ler(arquivo);
  if (!c?.token) throw new Error('Instagram não conectado: conecte a conta no Analytics primeiro');
  const me = await chamar(url('/me', { fields: 'user_id,username,followers_count,media_count', access_token: c.token }), fetchFn);
  const hoje = new Date().toISOString().slice(0, 10);
  // alcance e contas engajadas dos últimos 30 dias (se a API negar, o resumo vai só com seguidores)
  let alcance30d = null, contasEngajadas = null;
  try {
    const ate = Math.floor(Date.now() / 1000), desde = ate - 30 * 86400;
    const j = await chamar(url('/me/insights', { metric: 'reach,accounts_engaged', period: 'day', metric_type: 'total_value', since: desde, until: ate, access_token: c.token }), fetchFn);
    for (const d of j.data || []) { if (d.name === 'reach') alcance30d = valorDe(d); if (d.name === 'accounts_engaged') contasEngajadas = valorDe(d); }
  } catch { /* sem insights de conta */ }
  try {
    const ate = Math.floor(Date.now() / 1000), desde = ate - 29 * 86400;
    const j = await chamar(url('/me/insights', { metric: 'reach', period: 'day', metric_type: 'time_series', since: desde, until: ate, access_token: c.token }), fetchFn);
    salvarSerieConta((j.data?.[0]?.values || []).map((v) => ({ dia: String(v.end_time || '').slice(0, 10), alcance: v.value })), ...(dir ? [dir] : []));
  } catch { /* sem série diária */ }
  // alcance da conta separado em seguidores × não seguidores (últimos 30 dias)
  let alcanceSeguidores = null, alcanceNaoSeguidores = null;
  try {
    const ate = Math.floor(Date.now() / 1000), desde = ate - 29 * 86400;
    const j = await chamar(url('/me/insights', { metric: 'reach', period: 'day', metric_type: 'total_value', breakdown: 'follow_type', since: desde, until: ate, access_token: c.token }), fetchFn);
    for (const r of j.data?.[0]?.total_value?.breakdowns?.[0]?.results || []) {
      if (r.dimension_values?.[0] === 'FOLLOWER') alcanceSeguidores = r.value;
      if (r.dimension_values?.[0] === 'NON_FOLLOWER') alcanceNaoSeguidores = r.value;
    }
  } catch { /* sem a quebra por seguidor */ }
  salvarConta({ data: hoje, seguidores: me.followers_count ?? null, alcance30d, contasEngajadas, alcanceSeguidores, alcanceNaoSeguidores }, ...(dir ? [dir] : []));

  const ocultos = new Set(listarOcultos(...(dir ? [dir] : [])));
  const todas = await listarMidias(c.token, limite, fetchFn);
  const midias = todas.filter((x) => !ocultos.has(x.id));
  const existentes = listarPosts(...(dir ? [dir] : []));
  let feitos = 0, totalComentarios = 0, escondidos = 0, estadoComentarios = 'ok';
  for (const m of midias) {
    progresso(feitos, midias.length);
    const ins = await insightsDe(m, c.token, fetchFn);
    const data = String(m.timestamp || '').slice(0, 10) || hoje;
    const antigo = existentes.find((p) => p.mediaId === m.id) || existentes.find((p) => !p.mediaId && p.url && semBarra(p.url) === semBarra(m.permalink));
    // o que a API não deu (ex.: seguidores e visitas em reels) fica com o valor que o Pedro trouxe de print/à mão
    const metricas = Object.fromEntries(Object.entries(PARA_ESTUDIO).map(([api, est]) => [est, ins[api] ?? antigo?.metricas?.[est] ?? null]));
    metricas.curtidas ??= m.like_count ?? null;
    metricas.comentarios ??= m.comments_count ?? null;
    metricas.tempoMedioSeg = ins.ig_reels_avg_watch_time != null ? Math.round(ins.ig_reels_avg_watch_time / 100) / 10 : (antigo?.metricas?.tempoMedioSeg ?? null);
    // reels_skip_rate = % que pulou nos 3 primeiros segundos → retenção dos 3 s
    metricas.retencao3s = ins.reels_skip_rate != null ? Math.round(1000 - ins.reels_skip_rate * 10) / 1000 : (antigo?.metricas?.retencao3s ?? null);
    const extras = {
      interacoes: ins.total_interactions ?? null,
      tempoTotalSeg: ins.ig_reels_video_view_total_time != null ? Math.round(ins.ig_reels_video_view_total_time / 1000) : null,
      skipRate: ins.reels_skip_rate ?? null,
    };
    // a API não dá "reposts" de reels, mas total_interactions = curtidas + comentários + compartilhamentos + salvos + reposts
    const somados = [ins.likes, ins.comments, ins.shares, ins.saved];
    if (ins.total_interactions != null && somados.every((v) => v != null)) { const r = ins.total_interactions - somados.reduce((a, b) => a + b, 0); extras.reposts = r >= 0 ? r : null; }
    // histórico: uma foto por sincronização, só quando algum número mudou
    const CAMPOS = ['visualizacoes', 'alcance', 'curtidas', 'comentarios', 'salvamentos', 'compartilhamentos'];
    const historico = [...(antigo?.historico || [])];
    const foto = { em: new Date().toISOString(), ...Object.fromEntries(CAMPOS.map((k) => [k, metricas[k] ?? null])) };
    const ultima = historico.at(-1);
    if (!ultima || CAMPOS.some((k) => ultima[k] !== foto[k])) historico.push(foto);
    let comentarios = antigo?.comentarios || [];
    if (estadoComentarios !== 'sem-permissao') {
      try {
        const lidos = await comentariosDe(m.id, c.token, fetchFn);
        // lista vazia com comments_count > 0: a Meta escondeu (app em desenvolvimento); mantém o que já tinha e segue tentando os outros posts
        if (!lidos.length && m.comments_count > 0) escondidos++;
        else { comentarios = lidos; totalComentarios += lidos.length; }
      }
      catch (e) { if (semPermissao(e)) estadoComentarios = 'sem-permissao'; }   // sem a permissão: mantém o que já tinha e avisa
    }
    salvarPost({
      extras, historico, comentarios,
      id: antigo?.id || idDe(data, m.id), mediaId: m.id, fonte: 'api', data, formato: tipoDe(m), url: m.permalink || antigo?.url || '',
      legenda: m.caption || antigo?.legenda || '', duracaoSeg: antigo?.duracaoSeg ?? null, metricas,
      prints: antigo?.prints || [], analiseVideo: antigo?.analiseVideo || null, peca: antigo?.peca || null, roteiro: antigo?.roteiro || null, app: antigo?.app || null,
    }, ...(dir ? [dir] : []));
    feitos++;
  }
  progresso(feitos, midias.length);
  if (estadoComentarios === 'ok' && escondidos) estadoComentarios = 'escondidos';
  gravar(arquivo, { ...ler(arquivo), username: me.username, seguidores: me.followers_count ?? null, ultimaSync: new Date().toISOString(), comentarios: estadoComentarios });
  return { comentarios: totalComentarios, comentariosEscondidos: escondidos, posts: feitos, ocultos: todas.length - midias.length, seguidores: me.followers_count ?? null, username: me.username };
}
