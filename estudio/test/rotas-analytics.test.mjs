import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { subir } from './servidor.mjs';

const S = await subir(4398);
test.after(() => S.parar());
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

test('upload de print grava em analytics/prints', async () => {
  const r = await S.api('/api/analytics/print?nome=insights.png', 'POST', PNG);
  assert.equal(r.status, 200);
  assert.match(r.corpo.arquivo, /prints\/\d+-insights\.png$/);
  assert.equal(fs.readdirSync(path.join(S.dados, 'analytics', 'prints')).length, 1);
});

test('upload que não é imagem → 400', async () => assert.equal((await S.api('/api/analytics/print?nome=a.txt', 'POST', PNG)).status, 400));

test('post salvo aparece no resumo com taxas', async () => {
  const p = await S.api('/api/analytics/posts', 'POST', { fonte: 'manual', data: '2026-10-01', formato: 'reel', metricas: { alcance: 1000, salvamentos: 30, compartilhamentos: 20 } });
  assert.equal(p.status, 200);
  const r = await S.api('/api/analytics/resumo');
  assert.equal(r.corpo.resumo.n, 1);
  assert.equal(r.corpo.posts[0].taxas.envioSalvo, 0.05);
});

test('analisar com 1 post → 400 dizendo quantos faltam', async () => {
  const r = await S.api('/api/analytics/analisar', 'POST', {});
  assert.equal(r.status, 400);
  assert.match(r.corpo.erro, /faltam 4/);
});

test('CSV vira rascunhos de post', async () => {
  const r = await fetch('http://127.0.0.1:4398/api/analytics/csv', { method: 'POST', body: 'Data;Alcance\n01/10/2026;1.200' });
  const j = await r.json();
  assert.equal(j.posts[0].data, '2026-10-01');
  assert.equal(j.posts[0].metricas.alcance, 1200);
});

test('excluir post', async () => {
  const p = await S.api('/api/analytics/posts', 'POST', { fonte: 'manual', data: '2026-10-02', metricas: {} });
  assert.equal((await S.api('/api/analytics/posts/' + p.corpo.id, 'DELETE')).status, 200);
  assert.equal((await S.api('/api/analytics/posts/p-x', 'DELETE')).status, 400);
});

test('conta salva e listada', async () => {
  await S.api('/api/analytics/conta', 'POST', { data: '2026-10-05', seguidores: 812 });
  const c = await S.api('/api/analytics/conta');
  assert.equal(c.corpo[0].seguidores, 812);
});

test('lista de análises vazia', async () => assert.deepEqual((await S.api('/api/analytics/analises')).corpo, []));
