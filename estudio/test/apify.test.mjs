import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { conectar, status, desconectar, normalizarReel, buscarPerfil, buscarHashtag, listarReferencias, lerReferencia, excluirReferencia, prepararAnalise } from '../apify.mjs';

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'apify-'));
const resp = (corpo, status = 200) => ({ ok: status < 400, status, json: async () => corpo, text: async () => JSON.stringify(corpo) });
function falso(rotas) {
  const chamadas = [];
  const fetchFn = async (url, opts = {}) => {
    const u = new URL(url); chamadas.push({ u, opts, corpo: opts.body ? JSON.parse(opts.body) : null });
    for (const [re, f] of rotas) if (re.test(u.pathname)) return f(u, opts);
    return resp({ error: { message: 'rota falsa ' + u.pathname } }, 404);
  };
  return { fetchFn, chamadas };
}
const ME = [/\/v2\/users\/me$/, () => resp({ data: { username: 'pedro', plan: { id: 'FREE' } } })];
const LIMITES = [/\/v2\/users\/me\/limits$/, () => resp({ data: { current: { monthlyUsageUsd: 0.42 }, limits: { maxMonthlyUsageUsd: 5 } } })];
const reel = (i, views, extra = {}) => ({ id: 'r' + i, shortCode: 'S' + i, url: `https://www.instagram.com/reel/S${i}/`, timestamp: `2026-10-${String(10 + i).padStart(2, '0')}T12:00:00.000Z`, caption: 'gancho ' + i + '\nresto', likesCount: 10 * i, commentsCount: i, videoPlayCount: views, videoViewCount: Math.round(views / 2), videoDuration: 20 + i, ownerUsername: 'fulano', hashtags: ['motion'], musicInfo: { song_name: 'x', artist_name: 'y' }, ...extra });

test('conectar valida a chave no Apify, guarda fora da resposta e mostra o uso do mês', async () => {
  const arq = path.join(tmp(), 'apify.json');
  const { fetchFn, chamadas } = falso([LIMITES, ME]);
  const s = await conectar('apify_api_teste123', { arquivo: arq, fetchFn });
  assert.equal(s.conectado, true);
  assert.equal(s.usuario, 'pedro');
  assert.equal(s.usoMes, 0.42);
  assert.equal(s.limiteMes, 5);
  assert.equal(JSON.stringify(s).includes('apify_api_teste123'), false);
  assert.equal(chamadas[0].opts.headers.Authorization, 'Bearer apify_api_teste123');   // chave no cabeçalho, nunca na URL
  assert.equal(chamadas[0].u.searchParams.get('token'), null);
  desconectar({ arquivo: arq });
  assert.equal(status({ arquivo: arq }).conectado, false);
});

test('chave inválida não é salva', async () => {
  const arq = path.join(tmp(), 'apify.json');
  const { fetchFn } = falso([[/\/v2\/users\/me$/, () => resp({ error: { message: 'User was not found or authentication token is not valid' } }, 401)]]);
  await assert.rejects(conectar('ruim', { arquivo: arq, fetchFn }), /not valid/);
  assert.equal(fs.existsSync(arq), false);
});

test('normalizarReel: -1 vira null; views = plays (ou views); legenda e duração', () => {
  const r = normalizarReel(reel(1, 900, { likesCount: -1 }));
  assert.equal(r.curtidas, null);
  assert.equal(r.views, 900);
  assert.equal(r.duracao, 21);
  assert.equal(r.data, '2026-10-11');
  assert.equal(r.gancho, 'gancho 1');
  assert.equal(normalizarReel({ ...reel(2, 0), videoPlayCount: undefined, videoViewCount: 50 }).views, 50);
});

test('buscarPerfil junta perfil + reels, calcula vezes a mediana e guarda; segunda busca em < 12 h usa o cache', async () => {
  const dir = tmp(), arq = path.join(tmp(), 'apify.json');
  fs.writeFileSync(arq, JSON.stringify({ token: 't', usuario: 'p' }));
  const { fetchFn, chamadas } = falso([
    [/instagram-profile-scraper/, () => resp([{ username: 'fulano', fullName: 'Fulano', followersCount: 10000, postsCount: 200, biography: 'motion', isBusinessAccount: true, verified: false }])],
    [/instagram-reel-scraper/, () => resp([reel(1, 1000), reel(2, 1000), reel(3, 5000), reel(4, 1000)])],
  ]);
  const ref = await buscarPerfil('@Fulano', { dir, arquivo: arq, fetchFn, limite: 4 });
  assert.equal(ref.perfil.seguidores, 10000);
  assert.equal(ref.reels.length, 4);
  assert.equal(ref.medianaViews, 1000);
  assert.equal(ref.reels.find((r) => r.id === 'r3').vezesMediana, 5);
  assert.equal(ref.reels.find((r) => r.id === 'r3').viewsPorSeguidor, 0.5);
  const corpoReels = chamadas.find((c) => /reel-scraper/.test(c.u.pathname)).corpo;
  assert.deepEqual(corpoReels.username, ['fulano']);
  assert.equal(corpoReels.resultsLimit, 4);
  const n = chamadas.length;
  await buscarPerfil('fulano', { dir, arquivo: arq, fetchFn, limite: 4 });
  assert.equal(chamadas.length, n);   // cache: não gastou crédito de novo
  assert.equal(listarReferencias(dir).perfis[0].username, 'fulano');
  assert.equal(lerReferencia('perfil', 'fulano', dir).reels.length, 4);
});

test('buscarHashtag pede reels e ordena por views; perfil inválido é recusado', async () => {
  const dir = tmp(), arq = path.join(tmp(), 'apify.json');
  fs.writeFileSync(arq, JSON.stringify({ token: 't' }));
  const { fetchFn, chamadas } = falso([[/instagram-hashtag-scraper/, () => resp([reel(1, 300), reel(2, 9000, { ownerUsername: 'beltrano' })])]]);
  const ref = await buscarHashtag('#MotionDesign', { dir, arquivo: arq, fetchFn, limite: 20 });
  assert.equal(ref.tag, 'motiondesign');
  assert.equal(ref.reels[0].views, 9000);
  assert.equal(chamadas[0].corpo.resultsType, 'reels');
  await assert.rejects(buscarPerfil('../etc', { dir, arquivo: arq, fetchFn }), /inválid/);
  excluirReferencia('hashtag', 'motiondesign', dir);
  assert.equal(listarReferencias(dir).hashtags.length, 0);
});

test('erro do ator vira mensagem legível', async () => {
  const dir = tmp(), arq = path.join(tmp(), 'apify.json');
  fs.writeFileSync(arq, JSON.stringify({ token: 't' }));
  const { fetchFn } = falso([[/instagram-hashtag-scraper/, () => resp({ error: { type: 'not-enough-usage-to-run-paid-actor', message: 'By launching this job you will exceed the memory limit' } }, 402)]]);
  await assert.rejects(buscarHashtag('x', { dir, arquivo: arq, fetchFn }), /Apify: .*exceed/);
});

test('prepararAnalise junta os reels que se destacaram e exige amostra mínima', async () => {
  const dir = tmp(), arq = path.join(tmp(), 'apify.json');
  fs.writeFileSync(arq, JSON.stringify({ token: 't' }));
  const { fetchFn } = falso([
    [/instagram-profile-scraper/, () => resp([{ username: 'fulano', followersCount: 10000 }])],
    [/instagram-reel-scraper/, () => resp([reel(1, 1000), reel(2, 1000), reel(3, 5000), reel(4, 1000), reel(5, 800), reel(6, 3000)])],
  ]);
  await buscarPerfil('fulano', { dir, arquivo: arq, fetchFn });
  const t = prepararAnalise(dir);
  assert.equal(t.reels.length, 6);
  assert.equal(t.reels[0].vezesMediana, 5);   // ordenado pelo destaque
  assert.throws(() => prepararAnalise(tmp()), /pelo menos/);
});

test('chave colada com sujeira (espaços, quebra de linha, aspas, "Bearer") é limpa antes de validar', async () => {
  const arq = path.join(tmp(), 'apify.json');
  const { fetchFn, chamadas } = falso([LIMITES, ME]);
  await conectar('  "Bearer apify_api_ABC\n123"  ', { arquivo: arq, fetchFn });
  assert.equal(chamadas[0].opts.headers.Authorization, 'Bearer apify_api_ABC123');
  assert.equal(JSON.parse(fs.readFileSync(arq, 'utf8')).token, 'apify_api_ABC123');
});

test('repetições: agrupa variações, conta reels, acha a palavra do CTA e as palavras do público', async () => {
  const { agruparComentarios } = await import('../apify.mjs');
  const cs = [
    ...['Motion', 'motion!', 'MOTION 🔥', 'motion', 'Motion'].map((t, i) => ({ id: 'm' + i, texto: t, curtidas: null, reel: { codigo: 'R1' } })),
    { id: 'q1', texto: 'qual programa você usa?', curtidas: 50, reel: { codigo: 'R1' } },
    { id: 'q2', texto: 'Qual programa você usa', curtidas: 10, reel: { codigo: 'R2' } },
    { id: 'z', texto: 'top demais esse efeito de programa', curtidas: 3, reel: { codigo: 'R2' } },
  ];
  const g = agruparComentarios(cs);
  assert.equal(g.grupos[0].texto.toLowerCase(), 'motion');
  assert.equal(g.grupos[0].vezes, 5);
  const q = g.grupos.find((x) => x.chave === 'qual programa voce usa');
  assert.equal(q.vezes, 2);
  assert.equal(q.reels, 2);
  assert.equal(q.curtidas, 60);
  assert.deepEqual(g.ctas.map((x) => [x.reel, x.palavra]), [['R1', 'motion']]);
  assert.ok(g.palavras.some((p) => p.palavra === 'programa' && p.vezes === 3));
  assert.ok(!g.palavras.some((p) => p.palavra === 'voce'));   // palavra vazia fica de fora
});

test('comentários lidos no formato antigo (sem curtidas visíveis) aparecem como "—", não 0', async () => {
  const { rankingComentarios } = await import('../apify.mjs');
  const dir = tmp();
  fs.mkdirSync(path.join(dir, 'comentarios'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'comentarios', 'ANTIGO1.json'), JSON.stringify({ url: 'https://www.instagram.com/reel/ANTIGO1/', codigo: 'ANTIGO1', comentarios: [{ id: '1', texto: 'motion', autor: 'a', curtidas: 0, respostas: null, data: '2026-10-21' }], porReel: 30, atualizadoEm: new Date().toISOString() }));
  assert.equal(rankingComentarios(dir)[0].curtidas, null);
});

const lou = (id, texto, likes, extra = {}) => ({ pk: id, text: texto, comment_like_count: likes, created_at: 1760700000, user: { username: 'u' + id }, is_ranked_comment: true, ...extra });
const ROTA_LOU = /louisdeconinck~instagram-comments-scraper/;

test('comentários: um ator (curtidas reais em todos), ranking, cache por reel', async () => {
  const { buscarComentarios, rankingComentarios, prepararComentarios, normalizarComentario } = await import('../apify.mjs');
  const dir = tmp(), arq = path.join(tmp(), 'apify.json');
  fs.writeFileSync(arq, JSON.stringify({ token: 't' }));
  const p = falso([
    [/instagram-profile-scraper/, () => resp([{ username: 'fulano', followersCount: 10000 }])],
    [/instagram-reel-scraper/, () => resp([reel(1, 1000), reel(2, 5000)])],
  ]);
  await buscarPerfil('fulano', { dir, arquivo: arq, fetchFn: p.fetchFn });
  const c = falso([[ROTA_LOU, (u, o) => { const b = JSON.parse(o.body); return resp(b.urls[0].includes('S1') ? [lou('a', 'como faz isso?', 300), lou('b', 'incrível', 40), lou('x', 'Motion', 0)] : [lou('d', 'qual programa?', 900)]); }]]);
  const r = await buscarComentarios({ urls: ['https://www.instagram.com/reel/S1/', 'https://www.instagram.com/reel/S2/'], porReel: 30, dir, arquivo: arq, fetchFn: c.fetchFn });
  assert.equal(r.buscados, 2);
  assert.equal(r.comentarios, 4);
  assert.equal(c.chamadas.length, 2);
  assert.equal(c.chamadas[0].corpo.maxComments, 30);
  const rank = rankingComentarios(dir);
  assert.deepEqual(rank.map((x) => [x.texto, x.curtidas]), [['qual programa?', 900], ['como faz isso?', 300], ['incrível', 40], ['Motion', 0]]);
  assert.equal(rank[0].reel.dono, 'fulano');
  assert.equal(rank[0].data, '2025-10-17');
  await buscarComentarios({ urls: ['https://www.instagram.com/reel/S1/'], porReel: 30, dir, arquivo: arq, fetchFn: c.fetchFn });
  assert.equal(c.chamadas.length, 2);   // cache de 12 h
  assert.throws(() => prepararComentarios(dir), /pelo menos/);
  assert.equal(normalizarComentario({ message: 'oi', likeCount: 5, user: { username: 'z' }, createdAt: '2026-01-02T00:00:00Z' }).autor, 'z');
});

test('ator em modo demonstração ou com erro vira aviso por reel, sem derrubar os outros', async () => {
  const { buscarComentarios, rankingComentarios } = await import('../apify.mjs');
  const dir = tmp(), arq = path.join(tmp(), 'apify.json');
  fs.writeFileSync(arq, JSON.stringify({ token: 't' }));
  const c = falso([[ROTA_LOU, (u, o) => { const url = JSON.parse(o.body).urls[0]; if (url.includes('DEMO')) return resp([{ demo: true }, { demo: true }]); if (url.includes('ERRO')) return resp({ error: { message: 'Actor failed' } }, 500); return resp([lou('ok', 'valeu', 2)]); }]]);
  const r = await buscarComentarios({ urls: ['https://www.instagram.com/reel/DEMO1/', 'https://www.instagram.com/reel/ERRO1/', 'https://www.instagram.com/reel/BOM01/'], dir, arquivo: arq, fetchFn: c.fetchFn });
  assert.equal(r.buscados, 1);
  assert.equal(r.avisos.length, 2);
  assert.match(r.avisos.find((a) => a.url.includes('DEMO')).erro, /demonstração/);
  assert.match(r.avisos.find((a) => a.url.includes('ERRO')).erro, /Actor failed/);
  assert.equal(rankingComentarios(dir).length, 1);
});

test('filtro de comentários por perfil e por post vale para ranking, repetições e análise', async () => {
  const { buscarComentarios, rankingComentarios, repeticoesComentarios, prepararComentarios } = await import('../apify.mjs');
  const dir = tmp(), arq = path.join(tmp(), 'apify.json');
  fs.writeFileSync(arq, JSON.stringify({ token: 't' }));
  const perfil = (nome, ids) => falso([
    [/instagram-profile-scraper/, () => resp([{ username: nome, followersCount: 1000 }])],
    [/instagram-reel-scraper/, () => resp(ids.map((i) => reel(i, 1000 * i, { ownerUsername: nome })))],
  ]);
  await buscarPerfil('fulano', { dir, arquivo: arq, fetchFn: perfil('fulano', [1, 2]).fetchFn });
  await buscarPerfil('beltrano', { dir, arquivo: arq, fetchFn: perfil('beltrano', [3]).fetchFn });
  const c = falso([[ROTA_LOU, (u, o) => { const url = JSON.parse(o.body).urls[0]; const n = url.match(/S(\d)/)[1]; return resp(Array.from({ length: 12 }, (_, k) => lou(`${n}-${k}`, n === '3' ? 'qual programa?' : 'motion', k))); }]]);
  await buscarComentarios({ urls: [1, 2, 3].map((i) => `https://www.instagram.com/reel/S${i}/`), dir, arquivo: arq, fetchFn: c.fetchFn });
  assert.equal(rankingComentarios(dir).length, 36);
  assert.equal(rankingComentarios(dir, { dono: 'beltrano' }).length, 12);
  assert.ok(rankingComentarios(dir, { dono: 'fulano' }).every((x) => x.reel.dono === 'fulano'));
  assert.equal(rankingComentarios(dir, { reel: 'S2' }).length, 12);
  assert.equal(repeticoesComentarios(dir, { dono: 'beltrano' }).grupos[0].texto, 'qual programa?');
  assert.equal(repeticoesComentarios(dir, { dono: 'fulano' }).grupos[0].texto, 'motion');
  assert.equal(prepararComentarios(dir, { dono: 'fulano' }).total, 24);
  assert.throws(() => prepararComentarios(dir, { dono: 'beltrano' }), /faltam 8/);
});
