import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { subir } from './servidor.mjs';

const S = await subir(4396);
test.after(() => S.parar());

test('rotina, campanha e estratégia pela API, gravando nos dados de teste', async () => {
  const r = await S.api('/api/plano/rotina/pedroborela', 'PUT', { vagas: [{ dia: 2, formato: 'reel', hora: '19:00' }] });
  assert.equal(r.status, 200);
  const c = await S.api('/api/plano/campanhas', 'POST', { nome: 'Lançamento', ambiente: 'pedroborela', inicio: '2026-11-01', fim: '2026-11-30' });
  assert.equal(c.status, 200);
  await S.api('/api/plano/estrategia/pedroborela', 'PUT', { pilares: [{ nome: 'Educação', peso: 100 }] });
  assert.ok(fs.existsSync(path.join(S.dados, 'planejamento.json')));
  const v = await S.api('/api/plano?amb=pedroborela&de=2026-11-11&semanas=2');
  assert.equal(v.status, 200);
  assert.equal(v.corpo.semanas.length, 2);
  assert.equal(v.corpo.semanas[0].vagas[0].dia, '2026-11-10');
  assert.equal(v.corpo.campanhas[0].nome, 'Lançamento');
  const m = await S.api('/api/plano/vaga', 'PUT', { ambiente: 'pedroborela', dia: '2026-11-10', vaga: r.corpo.vagas[0].id, titulo: 'Ideia' });
  assert.equal(m.status, 200);
  assert.equal((await S.api('/api/plano/base')).corpo.pilares.pedroborela[0].id, 'educacao');
  assert.equal((await S.api('/api/plano/campanhas/' + c.corpo.id, 'DELETE')).status, 200);
});

test('entradas ruins viram 400', async () => {
  assert.equal((await S.api('/api/plano?amb=..%2Fx')).status, 400);
  assert.equal((await S.api('/api/plano/campanhas', 'POST', { nome: 'X', inicio: 'ontem', fim: 'amanhã' })).status, 400);
  assert.equal((await S.api('/api/plano/campanhas/nao-existe', 'PUT', { nome: 'Y' })).status, 400);
  assert.equal((await S.api('/api/plano/rotina/pedroborela', 'PUT', { vagas: [{ dia: 9, formato: 'reel' }] })).status, 400);
});

test('montagem pela API: cria, salva, lê e lista', async () => {
  const c = await S.api('/api/montagem', 'POST', { titulo: 'Teste de rota', formato: '4:5' });
  assert.equal(c.status, 200);
  assert.ok(fs.existsSync(path.join(S.dados, 'montagens', c.corpo.id, 'montagem.json')));
  const u = await S.api('/api/montagem/' + c.corpo.id, 'PUT', { formato: '4:5', clipes: [{ tipo: 'cor', cor: '#ff0000', dur: 2 }], lixo: 1 });
  assert.equal(u.corpo.clipes.length, 1);
  assert.equal(u.corpo.lixo, undefined);
  assert.equal((await S.api('/api/montagem/' + c.corpo.id)).corpo.h, 1350);
  assert.equal((await S.api('/api/montagem')).corpo[0].dur, 2);
  assert.equal((await S.api('/api/montagem', 'POST', { titulo: '' })).status, 400);
  assert.equal((await S.api('/api/montagem/nao_existe')).status, 400);
  assert.equal((await S.api('/api/montagem/job/abc')).corpo.estado, 'sumiu');
});
