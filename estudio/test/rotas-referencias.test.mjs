import test from 'node:test';
import assert from 'node:assert/strict';
import { subir } from './servidor.mjs';

const S = await subir(4396);
test.after(() => S.parar());

test('status sem chave', async () => assert.equal((await S.api('/api/ref/status')).corpo.conectado, false));
test('lista vazia', async () => assert.deepEqual((await S.api('/api/ref/lista')).corpo, { perfis: [], hashtags: [] }));
test('buscar com nome inválido → 400', async () => assert.equal((await S.api('/api/ref/buscar', 'POST', { tipo: 'perfil', nome: '../x' })).status, 400));
test('buscar sem chave → 400 explicando', async () => {
  const r = await S.api('/api/ref/buscar', 'POST', { tipo: 'hashtag', nome: 'motiondesign' });
  assert.equal(r.status, 400);
  assert.match(r.corpo.erro, /não conectado/);
});
test('analisar sem reels → 400 com quantos faltam', async () => {
  const r = await S.api('/api/ref/analisar', 'POST', {});
  assert.equal(r.status, 400);
  assert.match(r.corpo.erro, /faltam 6/);
});
test('comentários: lista vazia, link inválido → 400, análise sem comentários → 400', async () => {
  const v = (await S.api('/api/ref/comentarios')).corpo;
  assert.deepEqual([v.ranking, v.reels, v.grupos, v.ctas], [[], [], [], []]);
  assert.equal((await S.api('/api/ref/comentarios/buscar', 'POST', { urls: ['https://exemplo.com/x'] })).status, 400);
  const r = await S.api('/api/ref/comentarios/analisar', 'POST', {});
  assert.equal(r.status, 400);
  assert.match(r.corpo.erro, /faltam 20/);
});

test('cada projeto (ambiente) tem a sua pasta de referências; ambiente desconhecido cai no pedroborela', async () => {
  const fs = await import('node:fs'), path = await import('node:path');
  const grava = (amb, nome) => { const d = path.join(S.dados, 'referencias', amb, 'perfis'); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, nome + '.json'), JSON.stringify({ tipo: 'perfil', username: nome, perfil: {}, reels: [], medianaViews: null, atualizadoEm: new Date().toISOString() })); };
  grava('naturezaflores', 'floricultura');
  grava('pedroborela', 'motion');
  const nomes = async (q) => (await S.api('/api/ref/lista' + q)).corpo.perfis.map((p) => p.username);
  assert.deepEqual(await nomes('?amb=naturezaflores'), ['floricultura']);
  assert.deepEqual(await nomes('?amb=pedroborela'), ['motion']);
  assert.deepEqual(await nomes('?amb=..%2F..%2Fetc'), ['motion']);
  const proj = (await S.api('/api/ref/projetos')).corpo;
  assert.equal(proj.find((p) => p.id === 'naturezaflores').perfis, 1);
  assert.ok(!proj.some((p) => p.id === 'kit'));
});
