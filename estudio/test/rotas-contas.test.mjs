import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { subir } from './servidor.mjs';

const S = await subir(4395);
test.after(() => S.parar());

test('cada ambiente tem os seus posts: o que entra numa conta não aparece na outra', async () => {
  const p = await S.api('/api/analytics/posts?amb=naturezaflores', 'POST', { formato: 'reel', data: '2026-11-01', legenda: 'Buquê', metricas: { alcance: 900 } });
  assert.equal(p.status, 200);
  assert.ok(fs.existsSync(path.join(S.dados, 'analytics', '_contas', 'naturezaflores', 'posts', p.corpo.id + '.json')));
  assert.equal((await S.api('/api/analytics/posts?amb=naturezaflores')).corpo.length, 1);
  assert.equal((await S.api('/api/analytics/posts')).corpo.length, 0);                    // a conta em foco continua vazia
  assert.equal((await S.api('/api/analytics/posts?amb=..%2F..')).corpo.length, 0);        // ambiente estranho cai na conta em foco
  const u = await S.api(`/api/analytics/posts/${p.corpo.id}?amb=naturezaflores`, 'PUT', { analiseVideo: 'Abc123' });
  assert.equal(u.corpo.analiseVideo, 'Abc123');
});

test('lista de contas: uma por ambiente, a do foco marcada, nenhuma conectada nos testes', async () => {
  const r = await S.api('/api/meta/contas');
  assert.equal(r.status, 200);
  assert.ok(r.corpo.length >= 2);
  assert.equal(r.corpo.filter((c) => c.padrao).length, 1);
  assert.ok(r.corpo.every((c) => c.conectado === false));
  assert.equal(r.corpo.find((c) => c.amb === 'naturezaflores').posts, 1);
  assert.equal((await S.api('/api/meta/status?amb=naturezaflores')).corpo.amb, 'naturezaflores');
  assert.equal((await S.api('/api/meta/sincronizar?amb=naturezaflores', 'POST')).status, 400);   // sem token
  assert.equal((await S.api('/api/meta/conectar?amb=naturezaflores', 'POST', { token: 'com espaço' })).status, 400);
});

test('diagnóstico pela API: visão por conta, vídeo de fora com números digitados, recusa sem amostra', async () => {
  const v = await S.api('/api/diagnostico?amb=naturezaflores');
  assert.equal(v.status, 200);
  assert.deepEqual([v.corpo.com.length, v.corpo.sem.length, v.corpo.conta.amb], [0, 1, 'naturezaflores']);
  const f = await S.api('/api/diagnostico/post?amb=ak', 'POST', { data: '2026-11-02', legenda: 'De fora', duracaoSeg: 30, metricas: { visualizacoes: '1.200', retencao3s: 0.6 }, analiseVideo: 'local-x-abc123' });
  assert.deepEqual([f.corpo.fonte, f.corpo.analiseVideo, f.corpo.metricas.visualizacoes], ['manual', 'local-x-abc123', 1200]);
  assert.equal((await S.api('/api/diagnostico?amb=ak')).corpo.sem.length, 1);              // a análise ainda não existe
  assert.equal((await S.api('/api/diagnostico?amb=ak', 'POST', {})).status, 400);
  const up = await S.api('/api/diagnostico/video?nome=teste.mp4', 'POST', new Uint8Array([1, 2, 3]));
  assert.equal(up.status, 200);
  assert.equal((await S.api('/api/diagnostico/video?nome=teste.txt', 'POST', new Uint8Array([1]))).status, 400);
});
