import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { conectar, status, desconectar, renovarSePreciso, sincronizar, tipoDe } from '../meta.mjs';
import { salvarPost, listarPosts, listarConta } from '../analytics.mjs';

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'meta-'));
const resp = (corpo, ok = true) => ({ ok, status: ok ? 200 : 400, json: async () => corpo });
const erroApi = (msg, code = 100) => resp({ error: { message: msg, code } }, false);

// Graph API falsa: responde por caminho; registra as chamadas
function grafo(rotas) {
  const chamadas = [];
  const fetchFn = async (url) => {
    const u = new URL(url); chamadas.push(u);
    for (const [re, f] of rotas) if (re.test(u.pathname + u.search)) return f(u);
    return erroApi('rota falsa não mapeada: ' + u.pathname);
  };
  return { fetchFn, chamadas };
}
const ME = [/\/me\?/, () => resp({ user_id: '17841', username: 'pedroborela.dev', followers_count: 1240, media_count: 2 })];

test('conectar valida o token no /me e guarda fora da resposta', async () => {
  const cfg = path.join(tmp(), 'instagram.json');
  const { fetchFn } = grafo([ME]);
  const s = await conectar('IGAAtokenfalso', { arquivo: cfg, fetchFn });
  assert.equal(s.username, 'pedroborela.dev');
  assert.equal(s.conectado, true);
  assert.equal(s.token, undefined);
  assert.equal(JSON.parse(fs.readFileSync(cfg, 'utf8')).token, 'IGAAtokenfalso');
  assert.equal(JSON.stringify(status({ arquivo: cfg })).includes('IGAAtokenfalso'), false);
});

test('token inválido: erro da API vira mensagem e nada é salvo', async () => {
  const cfg = path.join(tmp(), 'instagram.json');
  const { fetchFn } = grafo([[/\/me\?/, () => erroApi('Invalid OAuth access token - Cannot parse access token', 190)]]);
  await assert.rejects(conectar('ruim', { arquivo: cfg, fetchFn }), /Invalid OAuth.*Trocar token/);
  assert.equal(fs.existsSync(cfg), false);
});

test('app bloqueado pela Meta (API access blocked): explica que é do lado da Meta', async () => {
  const cfg = path.join(tmp(), 'instagram.json');
  fs.mkdirSync(path.dirname(cfg), { recursive: true });
  fs.writeFileSync(cfg, JSON.stringify({ token: 't', obtidoEm: new Date().toISOString(), expiraEm: new Date(Date.now() + 60e9).toISOString() }));
  const { fetchFn } = grafo([[/\/me\?/, () => erroApi('API access blocked.', 200)]]);
  await assert.rejects(sincronizar({ arquivo: cfg, dir: tmp(), fetchFn }), /API access blocked\..*bloqueou o acesso.*Trocar token/s);
});

test('desconectar apaga o token', async () => {
  const cfg = path.join(tmp(), 'instagram.json');
  await conectar('t', { arquivo: cfg, fetchFn: grafo([ME]).fetchFn });
  desconectar({ arquivo: cfg });
  assert.equal(status({ arquivo: cfg }).conectado, false);
});

test('renova quando tem mais de 24 h e vence em menos de 30 dias; não renova token novo', async () => {
  const cfg = path.join(tmp(), 'instagram.json');
  const dia = 864e5, agora = Date.now();
  fs.writeFileSync(cfg, JSON.stringify({ token: 'velho', obtidoEm: new Date(agora - 40 * dia).toISOString(), expiraEm: new Date(agora + 20 * dia).toISOString(), username: 'x' }));
  const g = grafo([[/refresh_access_token/, () => resp({ access_token: 'novo', token_type: 'bearer', expires_in: 5184000 })]]);
  assert.equal(await renovarSePreciso({ arquivo: cfg, fetchFn: g.fetchFn }), true);
  const salvo = JSON.parse(fs.readFileSync(cfg, 'utf8'));
  assert.equal(salvo.token, 'novo');
  assert.ok(new Date(salvo.expiraEm) - agora > 55 * dia);
  assert.equal(g.chamadas[0].searchParams.get('grant_type'), 'ig_refresh_token');
  const g2 = grafo([]);
  assert.equal(await renovarSePreciso({ arquivo: cfg, fetchFn: g2.fetchFn }), false);
  assert.equal(g2.chamadas.length, 0);
});

test('tipoDe: reel pela URL, carrossel e imagem pelo media_type', () => {
  assert.equal(tipoDe({ media_type: 'VIDEO', permalink: 'https://www.instagram.com/reel/ABC/' }), 'reel');
  assert.equal(tipoDe({ media_type: 'VIDEO', media_product_type: 'REELS' }), 'reel');
  assert.equal(tipoDe({ media_type: 'CAROUSEL_ALBUM' }), 'carrossel');
  assert.equal(tipoDe({ media_type: 'IMAGE' }), 'imagem');
});

test('sincronizar: mapeia métricas, cai para pedidos por métrica quando o lote falha, guarda a conta', async () => {
  const cfg = path.join(tmp(), 'instagram.json'), dados = tmp();
  fs.writeFileSync(cfg, JSON.stringify({ token: 't', obtidoEm: new Date().toISOString(), expiraEm: new Date(Date.now() + 50 * 864e5).toISOString(), username: 'pedroborela.dev' }));
  const reel = { id: 'm1', media_type: 'VIDEO', permalink: 'https://www.instagram.com/reel/AAA/', timestamp: '2026-10-03T15:00:00+0000', like_count: 640, comments_count: 38 };
  const carr = { id: 'm2', media_type: 'CAROUSEL_ALBUM', permalink: 'https://www.instagram.com/p/BBB/', timestamp: '2026-09-27T12:00:00+0000', like_count: 300, comments_count: 12 };
  const val = (name, value) => ({ name, period: 'lifetime', values: [{ value }] });
  const reelVals = { reach: 9310, views: 12480, likes: 640, comments: 38, saved: 211, shares: 152, ig_reels_avg_watch_time: 7400 };
  const g = grafo([
    ME,
    [/\/me\/media\?/, () => resp({ data: [reel, carr] })],
    [/\/m1\/insights\?/, (u) => {
      const ms = u.searchParams.get('metric').split(',');
      if (ms.length > 1) return erroApi('(#100) metric[5] must be one of the following values');   // lote recusado
      return reelVals[ms[0]] != null ? resp({ data: [val(ms[0], reelVals[ms[0]])] }) : erroApi('não suportada');
    }],
    [/\/m2\/insights\?/, () => resp({ data: [val('reach', 3900), val('views', 5100), val('likes', 300), val('comments', 12), val('saved', 260), val('shares', 40), val('follows', 21), val('profile_visits', 30)] })],
    [/\/me\/insights\?/, () => erroApi('sem insights de conta no teste')],
  ]);
  const r = await sincronizar({ arquivo: cfg, dir: dados, fetchFn: g.fetchFn });
  assert.equal(r.posts, 2);
  const ps = listarPosts(dados);
  const pr = ps.find((p) => p.mediaId === 'm1'), pc = ps.find((p) => p.mediaId === 'm2');
  assert.equal(pr.formato, 'reel'); assert.equal(pr.fonte, 'api'); assert.equal(pr.data, '2026-10-03');
  assert.equal(pr.metricas.alcance, 9310); assert.equal(pr.metricas.salvamentos, 211); assert.equal(pr.metricas.tempoMedioSeg, 7.4);
  assert.equal(pr.metricas.seguidoresGanhos, null);   // reels não têm "follows" na API: null, nunca 0
  assert.equal(pc.formato, 'carrossel'); assert.equal(pc.metricas.seguidoresGanhos, 21); assert.equal(pc.metricas.visitasPerfil, 30);
  assert.equal(pr.url, 'https://www.instagram.com/reel/AAA/');
  assert.equal(listarConta(dados).at(-1).seguidores, 1240);
});

test('sincronizar de novo atualiza o mesmo post e mantém a peça ligada; post manual com o mesmo link é absorvido', async () => {
  const cfg = path.join(tmp(), 'instagram.json'), dados = tmp();
  fs.writeFileSync(cfg, JSON.stringify({ token: 't', obtidoEm: new Date().toISOString(), expiraEm: new Date(Date.now() + 50 * 864e5).toISOString(), username: 'p' }));
  const manual = salvarPost({ fonte: 'print', data: '2026-10-03', formato: 'reel', url: 'https://www.instagram.com/reel/AAA/', peca: 'conceito_api', metricas: { alcance: 9000 } }, dados);
  let alcance = 9310;
  const g = grafo([
    ME,
    [/\/me\/media\?/, () => resp({ data: [{ id: 'm1', media_type: 'VIDEO', permalink: 'https://www.instagram.com/reel/AAA/', timestamp: '2026-10-03T15:00:00+0000' }] })],
    [/\/m1\/insights\?/, () => resp({ data: [{ name: 'reach', values: [{ value: alcance }] }] })],
    [/\/me\/insights\?/, () => erroApi('x')],
  ]);
  await sincronizar({ arquivo: cfg, dir: dados, fetchFn: g.fetchFn });
  alcance = 9999;
  await sincronizar({ arquivo: cfg, dir: dados, fetchFn: g.fetchFn });
  const ps = listarPosts(dados);
  assert.equal(ps.length, 1);
  assert.equal(ps[0].id, manual.id);
  assert.equal(ps[0].peca, 'conceito_api');
  assert.equal(ps[0].fonte, 'api');
  assert.equal(ps[0].metricas.alcance, 9999);
});

test('sincronizar sem conexão explica o que fazer', async () => {
  await assert.rejects(sincronizar({ arquivo: path.join(tmp(), 'nao.json'), dir: tmp(), fetchFn: grafo([]).fetchFn }), /conecte/i);
});

test('reel: skip rate vira retenção dos 3 s; seguidores digitados à mão sobrevivem à sincronização', async () => {
  const cfg = path.join(tmp(), 'instagram.json'), dados = tmp();
  fs.writeFileSync(cfg, JSON.stringify({ token: 't', obtidoEm: new Date().toISOString(), expiraEm: new Date(Date.now() + 50 * 864e5).toISOString(), username: 'p' }));
  const g = grafo([
    ME,
    [/\/me\/media\?/, () => resp({ data: [{ id: 'r9', media_type: 'VIDEO', media_product_type: 'REELS', permalink: 'https://www.instagram.com/reel/ZZZ/', timestamp: '2026-10-19T12:00:00+0000' }] })],
    [/\/r9\/insights\?/, (u) => {
      const v = { reach: 1328, views: 2499, likes: 61, comments: 10, saved: 0, shares: 13, ig_reels_avg_watch_time: 6708, reels_skip_rate: 80.3 };
      const ms = u.searchParams.get('metric').split(',');
      if (ms.some((m) => v[m] == null)) return erroApi('The Media Insights API does not support the follows metric for this media product type.');
      return resp({ data: ms.map((m) => ({ name: m, values: [{ value: v[m] }] })) });
    }],
    [/\/me\/insights\?/, () => resp({ data: [] })],
  ]);
  await sincronizar({ arquivo: cfg, dir: dados, fetchFn: g.fetchFn });
  const [p] = listarPosts(dados);
  assert.equal(p.metricas.retencao3s, 0.197);
  assert.equal(p.metricas.alcance, 1328);
  // o Pedro completa à mão o que a API não dá para reels
  salvarPost({ ...p, metricas: { ...p.metricas, seguidoresGanhos: 7, visitasPerfil: 40 } }, dados);
  await sincronizar({ arquivo: cfg, dir: dados, fetchFn: g.fetchFn });
  const [q] = listarPosts(dados);
  assert.equal(q.metricas.seguidoresGanhos, 7);
  assert.equal(q.metricas.visitasPerfil, 40);
  assert.equal(q.metricas.alcance, 1328);
});

test('sincronizar guarda extras, histórico (só quando muda) e a série diária de alcance da conta', async () => {
  const { listarSerieConta } = await import('../analytics.mjs');
  const cfg = path.join(tmp(), 'instagram.json'), dados = tmp();
  fs.writeFileSync(cfg, JSON.stringify({ token: 't', obtidoEm: new Date().toISOString(), expiraEm: new Date(Date.now() + 50 * 864e5).toISOString(), username: 'p' }));
  let alcance = 100;
  const g = grafo([
    ME,
    [/\/me\/media\?/, () => resp({ data: [{ id: 'h1', media_type: 'VIDEO', media_product_type: 'REELS', permalink: 'https://www.instagram.com/reel/H/', timestamp: '2026-10-19T12:00:00+0000' }] })],
    [/\/h1\/insights\?/, (u) => resp({ data: u.searchParams.get('metric').split(',').map((m) => ({ name: m, values: [{ value: { reach: alcance, views: 2 * alcance, total_interactions: 9, ig_reels_video_view_total_time: 120000, reels_skip_rate: 50 }[m] ?? 1 }] })) })],
    [/\/me\/insights\?.*metric_type=time_series/, () => resp({ data: [{ name: 'reach', values: [{ value: 6, end_time: '2026-10-18T07:00:00+0000' }, { value: 1169, end_time: '2026-10-19T07:00:00+0000' }] }] })],
    [/\/me\/insights\?/, () => resp({ data: [] })],
  ]);
  await sincronizar({ arquivo: cfg, dir: dados, fetchFn: g.fetchFn });
  await sincronizar({ arquivo: cfg, dir: dados, fetchFn: g.fetchFn });   // mesmos números: não duplica
  alcance = 150;
  await sincronizar({ arquivo: cfg, dir: dados, fetchFn: g.fetchFn });
  const [p] = listarPosts(dados);
  assert.equal(p.extras.interacoes, 9);
  assert.equal(p.extras.tempoTotalSeg, 120);
  assert.deepEqual(p.historico.map((h) => h.alcance), [100, 150]);
  assert.ok(p.historico.every((h) => h.em && h.visualizacoes));
  assert.deepEqual(listarSerieConta(dados).map((d) => [d.dia, d.alcance]), [['2026-10-18', 6], ['2026-10-19', 1169]]);
});

test('reposts saem das interações totais; conta guarda alcance de seguidores × não seguidores', async () => {
  const cfg = path.join(tmp(), 'instagram.json'), dados = tmp();
  fs.writeFileSync(cfg, JSON.stringify({ token: 't', obtidoEm: new Date().toISOString(), expiraEm: new Date(Date.now() + 50 * 864e5).toISOString(), username: 'p' }));
  const v = { reach: 1328, views: 2499, likes: 61, comments: 10, saved: 0, shares: 13, total_interactions: 93, reels_skip_rate: 80.5 };
  const g = grafo([
    ME,
    [/\/me\/media\?/, () => resp({ data: [{ id: 'k1', media_type: 'VIDEO', media_product_type: 'REELS', permalink: 'https://www.instagram.com/reel/K/', timestamp: '2026-10-19T11:00:00+0000' }] })],
    [/\/k1\/insights\?/, (u) => resp({ data: u.searchParams.get('metric').split(',').map((m) => ({ name: m, values: [{ value: v[m] ?? null }] })) })],
    [/\/me\/insights\?.*breakdown=follow_type/, () => resp({ data: [{ name: 'reach', total_value: { value: 1333, breakdowns: [{ dimension_keys: ['follow_type'], results: [{ dimension_values: ['FOLLOWER'], value: 90 }, { dimension_values: ['NON_FOLLOWER'], value: 1284 }] }] } }] })],
    [/\/me\/insights\?/, () => resp({ data: [] })],
  ]);
  await sincronizar({ arquivo: cfg, dir: dados, fetchFn: g.fetchFn });
  const [p] = listarPosts(dados);
  assert.equal(p.extras.reposts, 9);
  const c = listarConta(dados).at(-1);
  assert.equal(c.alcanceSeguidores, 90);
  assert.equal(c.alcanceNaoSeguidores, 1284);
});

test('post da API excluído fica oculto: a sincronização não traz de volta, até restaurar', async () => {
  const { excluirPost, restaurarOcultos } = await import('../analytics.mjs');
  const cfg = path.join(tmp(), 'instagram.json'), dados = tmp();
  fs.writeFileSync(cfg, JSON.stringify({ token: 't', obtidoEm: new Date().toISOString(), expiraEm: new Date(Date.now() + 50 * 864e5).toISOString(), username: 'p' }));
  const g = grafo([
    ME,
    [/\/me\/media\?/, () => resp({ data: [{ id: 'v1', media_type: 'VIDEO', media_product_type: 'REELS', permalink: 'https://www.instagram.com/reel/V1/', timestamp: '2023-05-18T12:00:00+0000' }, { id: 'v2', media_type: 'VIDEO', media_product_type: 'REELS', permalink: 'https://www.instagram.com/reel/V2/', timestamp: '2026-10-19T12:00:00+0000' }] })],
    [/\/v\d\/insights\?/, () => resp({ data: [{ name: 'reach', values: [{ value: 5 }] }] })],
    [/\/me\/insights\?/, () => resp({ data: [] })],
  ]);
  await sincronizar({ arquivo: cfg, dir: dados, fetchFn: g.fetchFn });
  const velho = listarPosts(dados).find((p) => p.mediaId === 'v1');
  excluirPost(velho.id, dados);
  const r = await sincronizar({ arquivo: cfg, dir: dados, fetchFn: g.fetchFn });
  assert.deepEqual(listarPosts(dados).map((p) => p.mediaId), ['v2']);
  assert.equal(r.ocultos, 1);
  assert.equal(restaurarOcultos(dados).restaurados, 1);
  await sincronizar({ arquivo: cfg, dir: dados, fetchFn: g.fetchFn });
  assert.equal(listarPosts(dados).length, 2);
});

test('comentários dos meus reels: curtidas reais, ordenados; sem permissão vira aviso, sem quebrar a sincronização', async () => {
  const cfg = path.join(tmp(), 'instagram.json'), dados = tmp();
  fs.writeFileSync(cfg, JSON.stringify({ token: 't', obtidoEm: new Date().toISOString(), expiraEm: new Date(Date.now() + 50 * 864e5).toISOString(), username: 'p' }));
  let modo = 'ok';
  const g = grafo([
    ME,
    [/\/me\/media\?/, () => resp({ data: [{ id: 'c1', media_type: 'VIDEO', media_product_type: 'REELS', permalink: 'https://www.instagram.com/reel/C1/', timestamp: '2026-10-19T11:00:00+0000', comments_count: 2 }] })],
    [/\/c1\/insights\?/, () => resp({ data: [{ name: 'reach', values: [{ value: 10 }] }] })],
    [/\/c1\/comments\?/, () => modo === 'ok'
      ? resp({ data: [{ id: 'k1', text: 'motion', username: 'a', like_count: 0, timestamp: '2026-10-20T10:00:00+0000' }, { id: 'k2', text: 'como faz?', username: 'b', like_count: 12, timestamp: '2026-10-19T12:00:00+0000' }] })
      : modo === 'escondidos' ? resp({ data: [], paging: { cursors: { before: 'x', after: 'y' } } })   // app em desenvolvimento: 200, lista vazia, com cursores
      : erroApi('(#10) Application does not have permission for this action', 10)],
    [/\/me\/insights\?/, () => resp({ data: [] })],
  ]);
  const r1 = await sincronizar({ arquivo: cfg, dir: dados, fetchFn: g.fetchFn });
  let [p] = listarPosts(dados);
  assert.deepEqual(p.comentarios.map((c) => [c.texto, c.curtidas]), [['como faz?', 12], ['motion', 0]]);
  assert.equal(r1.comentarios, 2);
  assert.equal(status({ arquivo: cfg }).comentarios, 'ok');
  modo = 'escondidos';
  const r2 = await sincronizar({ arquivo: cfg, dir: dados, fetchFn: g.fetchFn });
  [p] = listarPosts(dados);
  assert.equal(p.comentarios.length, 2);                       // mantém o que já tinha
  assert.equal(r2.comentarios, 0);
  assert.equal(r2.comentariosEscondidos, 1);
  assert.equal(status({ arquivo: cfg }).comentarios, 'escondidos');
  modo = 'sem-permissao';
  await sincronizar({ arquivo: cfg, dir: dados, fetchFn: g.fetchFn });
  assert.equal(listarPosts(dados)[0].comentarios.length, 2);
  assert.equal(status({ arquivo: cfg }).comentarios, 'sem-permissao');
});

test('comentários escondidos num post não impedem de ler os dos outros', async () => {
  const cfg = path.join(tmp(), 'instagram.json'), dados = tmp();
  fs.writeFileSync(cfg, JSON.stringify({ token: 't', obtidoEm: new Date().toISOString(), expiraEm: new Date(Date.now() + 50 * 864e5).toISOString(), username: 'p' }));
  const reel = (id, dia, n) => ({ id, media_type: 'VIDEO', media_product_type: 'REELS', permalink: `https://www.instagram.com/reel/${id}/`, timestamp: `2026-10-${dia}T11:00:00+0000`, comments_count: n });
  const g = grafo([
    ME,
    [/\/me\/media\?/, () => resp({ data: [reel('e1', '21', 9), reel('e2', '19', 1)] })],
    [/\/e\d\/insights\?/, () => resp({ data: [] })],
    [/\/e1\/comments\?/, () => resp({ data: [], paging: { cursors: { before: 'x', after: 'y' } } })],
    [/\/e2\/comments\?/, () => resp({ data: [{ id: 'k9', text: 'eu mesmo', username: 'pedroborela.dev', like_count: 1, timestamp: '2026-10-19T12:00:00+0000' }] })],
    [/\/me\/insights\?/, () => resp({ data: [] })],
  ]);
  const r = await sincronizar({ arquivo: cfg, dir: dados, fetchFn: g.fetchFn });
  assert.equal(r.comentarios, 1);
  assert.equal(r.comentariosEscondidos, 1);
  assert.deepEqual(listarPosts(dados).find((p) => p.mediaId === 'e2').comentarios.map((c) => c.texto), ['eu mesmo']);
  assert.equal(status({ arquivo: cfg }).comentarios, 'escondidos');
});
