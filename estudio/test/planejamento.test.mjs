import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import * as P from '../planejamento.mjs';

const arq = () => path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'plano-')), 'planejamento.json');
const peca = (o) => ({ ambiente: 'marca', tipo: 'reel', status: 'producao', agendado: '', publicado: '', ...o });

test('a semana começa na segunda, em qualquer dia', () => {
  assert.equal(P.segundaDe('2026-11-11'), '2026-11-09');   // quarta
  assert.equal(P.segundaDe('2026-11-15'), '2026-11-09');   // domingo
  assert.equal(P.segundaDe('2026-11-09'), '2026-11-09');
  assert.equal(P.somarDias('2026-12-30', 3), '2027-01-02');
});

test('rotina gera as vagas da semana e casa com a peça agendada do mesmo formato', () => {
  const a = arq();
  const r = P.salvarRotina('marca', { vagas: [{ dia: 1, formato: 'reel' }, { dia: 3, formato: 'carrossel', hora: '18:00' }, { dia: 5, formato: 'reel' }] }, a);
  assert.equal(r.vagas.length, 3);
  const pecas = [peca({ id: 'r1', titulo: 'Reel de segunda', status: 'agendado', agendado: '2026-11-09' }), peca({ id: 'c1', titulo: 'Reel na quarta', agendado: '2026-11-11' })];
  const v = P.visao({ ambiente: 'marca', de: '2026-11-11', semanas: 1, pecas, hoje: '2026-11-10' }, a);
  const [seg, qua, sex] = v.semanas[0].vagas;
  assert.deepEqual([seg.dia, seg.estado, seg.peca.id], ['2026-11-09', 'pronta', 'r1']);
  assert.equal(seg.atrasada, true);                         // já passou e não foi publicada
  assert.equal(qua.estado, 'vazia');                        // o reel da quarta não ocupa vaga de carrossel
  assert.equal(sex.estado, 'vazia');
  assert.deepEqual(v.semanas[0].extras.map((e) => e.peca.id), ['c1']);
  assert.deepEqual(v.semanas[0].resumo.porFormato, { carrossel: 1, reel: 1 });
  assert.equal(v.semanas[0].resumo.faltam, 2);
});

test('vaga marcada à mão: peça escolhida, ideia anotada, pulada e limpa', () => {
  const a = arq();
  const { vagas } = P.salvarRotina('marca', { vagas: [{ dia: 1, formato: 'reel' }, { dia: 2, formato: 'reel' }, { dia: 4, formato: 'reel' }] }, a);
  const pecas = [peca({ id: 'x', titulo: 'Carrossel pronto', tipo: 'carrossel', status: 'pronto' })];
  P.marcarVaga({ ambiente: 'marca', dia: '2026-11-09', vaga: vagas[0].id, peca: 'x' }, a);
  P.marcarVaga({ ambiente: 'marca', dia: '2026-11-10', vaga: vagas[1].id, titulo: 'ideia: bastidores' }, a);
  P.marcarVaga({ ambiente: 'marca', dia: '2026-11-12', vaga: vagas[2].id, pulada: true }, a);
  let s = P.visao({ ambiente: 'marca', de: '2026-11-09', semanas: 1, pecas, hoje: '2026-11-08' }, a).semanas[0];
  assert.deepEqual(s.vagas.map((v) => v.estado), ['pronta', 'ideia', 'pulada']);
  assert.equal(s.vagas[1].titulo, 'ideia: bastidores');
  assert.equal(s.resumo.total, 2);                          // a pulada não conta
  P.marcarVaga({ ambiente: 'marca', dia: '2026-11-12', vaga: vagas[2].id }, a);
  s = P.visao({ ambiente: 'marca', de: '2026-11-09', semanas: 1, pecas, hoje: '2026-11-08' }, a).semanas[0];
  assert.equal(s.vagas[2].estado, 'vazia');
});

test('rotina recusa dia e formato fora do combinado', () => {
  const a = arq();
  assert.throws(() => P.salvarRotina('marca', { vagas: [{ dia: 7, formato: 'reel' }] }, a), /inválido/);
  assert.throws(() => P.salvarRotina('marca', { vagas: [{ dia: 1, formato: 'tiktok' }] }, a), /inválido/);
  assert.throws(() => P.salvarRotina('../x', { vagas: [] }, a), /inválido/);
});

test('campanha: valida período, ordena fases, diz o momento e conta peças e capacidade', () => {
  const a = arq();
  assert.throws(() => P.criarCampanha({ nome: 'X', inicio: '2026-11-20', fim: '2026-11-01' }, a), /inválido/);
  assert.throws(() => P.criarCampanha({ nome: ' ', inicio: '2026-11-01', fim: '2026-11-20' }, a), /inválido/);
  P.salvarRotina('marca', { vagas: [{ dia: 1, formato: 'reel' }, { dia: 4, formato: 'reel' }] }, a);
  const c = P.criarCampanha({ nome: 'Black Friday', ambiente: 'marca', objetivo: 'vendas', inicio: '2026-11-09', fim: '2026-11-29',
    fases: [{ nome: 'Oferta', inicio: '2026-11-23', fim: '2026-11-29' }, { nome: 'Aquecimento', inicio: '2026-11-09', fim: '2026-11-22' }] }, a);
  assert.match(c.id, /^black-friday-/);
  assert.deepEqual(c.fases.map((f) => f.nome), ['Aquecimento', 'Oferta']);
  assert.equal(P.momento(c, '2026-11-01').estado, 'planejada');
  assert.equal(P.momento(c, '2026-11-24').fase.nome, 'Oferta');
  assert.equal(P.momento(c, '2026-12-01').estado, 'encerrada');
  const pecas = [peca({ id: 'a', campanha: c.id, status: 'publicado', publicado: '2026-11-09' }), peca({ id: 'b', campanha: c.id }), peca({ id: 'z' })];
  const v = P.visao({ ambiente: 'marca', de: '2026-11-09', pecas, hoje: '2026-11-10' }, a);
  const r = v.campanhas[0].retrato;
  assert.deepEqual([r.estado, r.fase.nome, r.publicadas, r.produzindo, r.capacidade, r.dias], ['ativa', 'Aquecimento', 1, 1, 6, 21]);
  const u = P.atualizarCampanha(c.id, { nome: 'Black Friday 2026' }, a);
  assert.equal(u.id, c.id); assert.equal(u.fases.length, 2); assert.equal(u.objetivo, 'vendas');
  P.excluirCampanha(c.id, a);
  assert.throws(() => P.excluirCampanha(c.id, a), /não existe/);
});

test('estratégia: pilares ganham id estável e o equilíbrio compara combinado × publicado', () => {
  const a = arq();
  const e = P.salvarEstrategia('marca', { objetivo: 'virar referência', pilares: [{ nome: 'Educação', peso: 60 }, { nome: 'Bastidores', peso: 40 }, { nome: '' }], funil: { topo: 60, meio: 30, fundo: 10 } }, a);
  assert.deepEqual(e.pilares.map((p) => p.id), ['educacao', 'bastidores']);
  const pecas = [peca({ id: '1', pilar: 'educacao', publicado: '2026-11-01' }), peca({ id: '2', pilar: 'educacao', agendado: '2026-11-12' }), peca({ id: '3', pilar: 'bastidores', publicado: '2026-11-05' }), peca({ id: '4', pilar: 'educacao', publicado: '2026-01-01' })];
  const eq = P.equilibrioPilares(e, pecas, { ambiente: 'marca', hoje: '2026-11-10' });
  assert.deepEqual(eq.map((x) => [x.id, x.alvo, x.real, x.pecas]), [['educacao', 60, 67, 2], ['bastidores', 40, 33, 1]]);
  assert.deepEqual(P.base(a).pilares.marca.map((p) => p.nome), ['Educação', 'Bastidores']);
});
