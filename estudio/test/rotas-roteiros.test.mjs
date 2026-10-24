import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { subir } from './servidor.mjs';

const S = await subir(4399);
test.after(() => S.parar());

test('POST cria e GET lista, nos dados de teste', async () => {
  const c = await S.api('/api/roteiros', 'POST', { assunto: 'O que é cache' });
  assert.equal(c.status, 200);
  assert.match(c.corpo.id, /o-que-e-cache$/);
  assert.ok(fs.existsSync(path.join(S.dados, 'roteiros', c.corpo.id, 'roteiro.json')));
  const l = await S.api('/api/roteiros');
  assert.equal(l.corpo.length, 1);
  const g = await S.api('/api/roteiros/' + c.corpo.id);
  assert.equal(g.corpo.briefing.assunto, 'O que é cache');
});

test('PUT edita campos sem trocar o id', async () => {
  const c = await S.api('/api/roteiros', 'POST', { assunto: 'API' });
  const u = await S.api('/api/roteiros/' + c.corpo.id, 'PUT', { status: 'pronto', id: 'outro', legenda: 'oi' });
  assert.equal(u.corpo.id, c.corpo.id);
  assert.equal(u.corpo.status, 'pronto');
  assert.equal(u.corpo.legenda, 'oi');
});

test('id com caminho → 400', async () => assert.equal((await S.api('/api/roteiros/..%2Fx')).status, 400));
test('assunto vazio → 400', async () => assert.equal((await S.api('/api/roteiros', 'POST', { assunto: ' ' })).status, 400));
test('etapa desconhecida → 400', async () => {
  const c = await S.api('/api/roteiros', 'POST', { assunto: 'DNS' });
  assert.equal((await S.api(`/api/roteiros/${c.corpo.id}/etapa`, 'POST', { etapa: 'xyz' })).status, 400);
});
test('job inexistente → sumiu', async () => assert.equal((await S.api('/api/ia-job/abc')).corpo.estado, 'sumiu'));

test('corpo grande com acentos não corrompe (chunks cortando UTF-8)', async () => {
  const fonteTexto = '€'.repeat(39000);   // 117 kB de caracteres de 3 bytes: algum corte de chunk cai no meio de um
  const c = await S.api('/api/roteiros', 'POST', { assunto: 'Acentos', fonteTexto });
  assert.equal(c.status, 200);
  assert.ok(!c.corpo.briefing.fonteTexto.includes('�'));
});
