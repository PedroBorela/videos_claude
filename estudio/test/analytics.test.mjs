import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { taxas, salvarPost, listarPosts, resumo, analisar, salvarPrint, lerPrints, importarCsv, listarAnalises } from '../analytics.mjs';

const novo = () => fs.mkdtempSync(path.join(os.tmpdir(), 'analytics-'));
const pm = (alcance) => ({ metricas: { alcance } });

test('taxas com alcance 0 ou null dão null', () => {
  assert.equal(taxas({ metricas: { alcance: 0, salvamentos: 3, compartilhamentos: 1 } }).envioSalvo, null);
  assert.equal(taxas({ metricas: { alcance: null, salvamentos: 3, compartilhamentos: 1 } }).envioSalvo, null);
  assert.equal(taxas({ metricas: { alcance: 100, salvamentos: null, compartilhamentos: 1 } }).envioSalvo, null);
});

test('taxas normais', () => {
  const t = taxas({ metricas: { alcance: 1000, salvamentos: 30, compartilhamentos: 20, comentarios: 5, seguidoresGanhos: 4, visualizacoes: 3000 } }, 1500);
  assert.equal(t.envioSalvo, 0.05);
  assert.equal(t.comentario, 0.005);
  assert.equal(t.seguidor, 0.004);
  assert.equal(t.visualPorSeguidor, 2);
});

test('salvarPost troca métrica ausente por null, nunca 0', () => {
  const tmp = novo();
  const p = salvarPost({ fonte: 'print', data: '2026-10-01', formato: 'reel', metricas: { alcance: 900, curtidas: '12' } }, tmp);
  assert.equal(p.metricas.salvamentos, null);
  assert.equal(p.metricas.alcance, 900);
  assert.equal(p.metricas.curtidas, 12);
  assert.match(p.id, /^p-2026-10-01-[0-9a-f]{6}$/);
  assert.equal(listarPosts(tmp).length, 1);
});

test('resumo: mediana ignora null', () => assert.equal(resumo([pm(100), pm(null), pm(300)], []).medianas.alcance, 200));

test('analisar com 3 posts recusa dizendo quantos faltam', () => {
  const tmp = novo();
  for (let i = 0; i < 3; i++) salvarPost({ fonte: 'manual', data: '2026-10-0' + (i + 1), formato: 'reel', metricas: { alcance: 100 } }, tmp);
  assert.throws(() => analisar({ dir: tmp, rodar: () => ({}) }), /faltam 2/);
});

test('padrão com evidência de 1 post é descartado e a análise é salva', () => {
  const tmp = novo();
  const ids = [];
  for (let i = 0; i < 5; i++) ids.push(salvarPost({ fonte: 'manual', data: '2026-10-0' + (i + 1), formato: 'reel', metricas: { alcance: 100 * (i + 1) } }, tmp).id);
  let prompt = '';
  analisar({
    dir: tmp, pecaInfo: () => null,
    rodar: (o) => { prompt = o.prompt; return o.aoTerminar({ funcionando: [{ padrao: 'a', evidencia: [{ post: ids[0], numero: '1' }] }, { padrao: 'b', evidencia: [{ post: ids[0], numero: '1' }, { post: ids[1], numero: '2' }] }], melhorar: [], sugestoes: [], limites: [], resumo: 'ok' }); },
  });
  const [a] = listarAnalises(tmp);
  assert.deepEqual(a.funcionando.map((x) => x.padrao), ['b']);
  assert.equal(a.posts.length, 5);
  assert.match(prompt, /envioSalvo/);
});

test('salvarPrint recusa extensão que não é imagem', () => assert.throws(() => salvarPrint('x.exe', Buffer.from('a'), novo()), /imagem/));

test('salvarPrint guarda em prints/ com nome limpo', () => {
  const tmp = novo();
  const rel = salvarPrint('Meu Print (1).PNG', Buffer.from([1, 2]), tmp);
  assert.match(rel, /prints\/\d+-meu-print-1\.png$/);
});

test('prompt de lerPrints exige null para o que não aparece e libera só Read', () => {
  let o = null;
  lerPrints(['estudio/analytics/prints/a.png'], { rodar: (x) => { o = x; return {}; } });
  assert.match(o.prompt, /null/);
  assert.match(o.prompt, /estudio\/analytics\/prints\/a\.png/);
  assert.equal(o.ferramentas, 'Read');
});

test('importarCsv mapeia cabeçalhos PT e números com milhar', () => {
  const r = importarCsv('Horário de publicação;Alcance;Salvamentos;Coluna X\n2026-10-01 10:00;"9.310";211;a');
  assert.equal(r.posts[0].metricas.alcance, 9310);
  assert.equal(r.posts[0].metricas.salvamentos, 211);
  assert.equal(r.posts[0].metricas.curtidas, null);
  assert.equal(r.posts[0].data, '2026-10-01');
  assert.deepEqual(r.ignoradas, ['Coluna X']);
});

test('atualizarPost aceita completar seguidores e visitas (o que a API não dá para reels)', async () => {
  const { atualizarPost } = await import('../analytics.mjs');
  const tmp = novo();
  const p = salvarPost({ fonte: 'api', data: '2026-10-19', formato: 'reel', metricas: { alcance: 1328 } }, tmp);
  const u = atualizarPost(p.id, { seguidoresGanhos: '7', visitasPerfil: '', alcance: 5 }, tmp);
  assert.equal(u.metricas.seguidoresGanhos, 7);
  assert.equal(u.metricas.visitasPerfil, null);
  assert.equal(u.metricas.alcance, 1328);
});

test('dados do app (prints) completam o post sem sobrescrever o que a API deu', async () => {
  const { salvarApp } = await import('../analytics.mjs');
  const tmp = novo();
  const p = salvarPost({ fonte: 'api', data: '2026-10-19', formato: 'reel', metricas: { alcance: 1328, curtidas: 61 } }, tmp);
  const u = salvarApp(p.id, {
    contagens: { curtidas: 60, comentarios: 10, reposts: 9, compartilhamentos: 13, salvamentos: 0, visitasPerfil: 24, seguidores: 7, cliquesBio: 1 },
    retencao: [{ seg: 0, pct: 100 }, { seg: 3, pct: 35 }, { seg: 46, pct: 4 }],
    fontes: [{ nome: 'Stories', pct: 56 }, { nome: 'Feed', pct: 32.3 }],
    seguidoresPct: 37.1, idade: [{ faixa: '18-24', pct: 41.9 }], idiomas: [{ idioma: 'English', n: 89 }],
    taxasApp: { pulados: 80.5 }, duracaoSeg: 46, prints: ['x.png'],
  }, tmp);
  assert.equal(u.metricas.seguidoresGanhos, 7);
  assert.equal(u.metricas.visitasPerfil, 24);
  assert.equal(u.metricas.curtidas, 61);           // a API manda nos números que ela tem
  assert.equal(u.duracaoSeg, 46);
  assert.equal(u.app.retencao.length, 3);
  assert.equal(u.app.contagens.cliquesBio, 1);
  assert.ok(u.app.em);
});
