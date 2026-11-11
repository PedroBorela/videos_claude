import test from 'node:test';
import assert from 'node:assert/strict';
import { subir } from './servidor.mjs';

const S = await subir(4397);
test.after(() => S.parar());

// o status agora diz de que ambiente é a conta (uma conta por ambiente); sem ?amb vale a do ambiente em foco
test('status sem conexão', async () => assert.deepEqual((await S.api('/api/meta/status')).corpo, { conectado: false, amb: 'pedroborela' }));
test('conectar com token vazio → 400', async () => assert.equal((await S.api('/api/meta/conectar', 'POST', { token: '' })).status, 400));
test('sincronizar sem conexão → 400 com a explicação', async () => {
  const r = await S.api('/api/meta/sincronizar', 'POST', {});
  assert.equal(r.status, 400);
  assert.match(r.corpo.erro, /conecte/i);
});
test('ligar um post a uma peça (e só os campos permitidos)', async () => {
  const p = await S.api('/api/analytics/posts', 'POST', { fonte: 'api', data: '2026-10-01', metricas: { alcance: 10 } });
  const u = await S.api('/api/analytics/posts/' + p.corpo.id, 'PUT', { peca: 'showreel', metricas: { alcance: 999999 }, fonte: 'manual' });
  assert.equal(u.status, 200);
  assert.equal(u.corpo.peca, 'showreel');
  assert.equal(u.corpo.metricas.alcance, 10);
  assert.equal(u.corpo.fonte, 'api');
});
