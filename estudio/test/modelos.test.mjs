import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import * as M from '../modelos.mjs';
import { sintetizar } from '../trilha.mjs';

const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'modelos-'));
test.after(() => fs.rmSync(raiz, { recursive: true, force: true }));

test('todo modelo instalado tem filme, tempos e controles que batem com o padrão do código', () => {
  const L = M.listar();
  assert.ok(L.length >= 1);
  for (const m of L) {
    const d = path.join(M.DIR, m.id);
    for (const f of ['index.html', 'film.js', 'tempos.js', 'estudio.json', 'modelo.json']) assert.ok(fs.existsSync(path.join(d, f)), `${m.id}/${f}`);
    const e = JSON.parse(fs.readFileSync(path.join(d, 'estudio.json'), 'utf8'));
    const comControles = M.tempos(d, Object.fromEntries(Object.entries(e.controles).map(([k, v]) => [k, v.valor])));
    // renderiza igual com ou sem os controles: os valores do estudio.json são os mesmos do código
    assert.equal(JSON.stringify(comControles), JSON.stringify(M.tempos(d, {})), `${m.id}: estudio.json difere do padrão em tempos.js`);
    assert.equal(e.dur, comControles.dur);
    for (const c of Object.values(e.controles)) { assert.ok(['texto', 'numero', 'cor', 'booleano', 'escolha'].includes(c.tipo)); assert.ok(c.rotulo && c.trecho); }
    const film = fs.readFileSync(path.join(d, 'film.js'), 'utf8');
    assert.ok(!/Math\.random|setTimeout|requestAnimationFrame|transition/.test(film), `${m.id}: o filme tem que ser função pura do tempo`);
  }
});

test('todo corte cai numa batida inteira, qualquer que seja o tempo pedido', () => {
  for (const m of M.listar()) for (const bpm of ['100', '128', '140']) {
    const T = M.tempos(path.join(M.DIR, m.id), { bpm, segGancho: 2.3, segPonto: 3.1, segFecho: 2.9 });
    for (const c of [...T.cortes, T.dur]) assert.ok(Math.abs(c - Math.round(c / T.batida) * T.batida) < 0.001, `${m.id} @${bpm}: corte ${c}`);   // a duração é guardada em milissegundos
  }
});

test('lista: ponto sem título some e o filme encurta', () => {
  const d = path.join(M.DIR, 'lista');
  const a = M.tempos(d, {}), b = M.tempos(d, { p3Titulo: ' ' }), c = M.tempos(d, { p4Titulo: 'Mais um', p5Titulo: 'E outro' });
  assert.deepEqual([a.pontos.length, b.pontos.length, c.pontos.length], [3, 2, 5]);
  assert.ok(b.dur < a.dur && a.dur < c.dur);
});

test('a trilha é determinística, sem estouro e do tamanho do filme', () => {
  const a = sintetizar({ bpm: 120, dur: 6, cortes: [2, 4] }), b = sintetizar({ bpm: 120, dur: 6, cortes: [2, 4] });
  assert.equal(a.length, 6 * 48000);
  assert.deepEqual(Buffer.from(a.buffer, a.byteOffset, 4000), Buffer.from(b.buffer, b.byteOffset, 4000));
  let pico = 0; for (const v of a) { assert.ok(Number.isFinite(v)); pico = Math.max(pico, Math.abs(v)); }
  assert.ok(pico > 0.3 && pico <= 1);
});

test('usar copia o modelo com a base, aplica cor e perfil, gera a trilha e acompanha a mudança de controles', () => {
  const r = M.usar('lista', { titulo: 'Três erros!', cor: '#f08d1c', arroba: '@loja' }, { raiz, metaArquivo: null });
  assert.equal(r.id, 'tres_erros');
  const d = path.join(raiz, r.id);
  for (const f of ['index.html', 'film.js', 'tempos.js', 'base.js', 'render.mjs', 'estudio.json', 'fonts/GeneralSans-600.woff2', 'audio/mix.wav', 'beats.json', 'README.md']) assert.ok(fs.existsSync(path.join(d, f)), f);
  assert.ok(!fs.existsSync(path.join(d, 'modelo.json')));
  const e = JSON.parse(fs.readFileSync(path.join(d, 'estudio.json'), 'utf8'));
  assert.deepEqual([e.controles.cor.valor, e.controles.arroba.valor, e.audio], ['#f08d1c', '@loja', 'audio/mix.wav']);
  e.controles.p3Titulo.valor = ''; e.controles.bpm.valor = '100';
  fs.writeFileSync(path.join(d, 'estudio.json'), JSON.stringify(e));
  const s = M.sincronizar(r.id, { raiz });
  assert.equal(s.mudouDuracao, true);
  assert.equal(JSON.parse(fs.readFileSync(path.join(d, 'estudio.json'), 'utf8')).dur, s.dur);
  assert.equal(JSON.parse(fs.readFileSync(path.join(d, 'beats.json'), 'utf8')).bpm, 100);
  assert.equal(M.sincronizar(r.id, { raiz }).trilha, null);                 // nada mudou: não refaz a trilha
  assert.equal(M.usar('lista', { titulo: 'Três erros' }, { raiz, metaArquivo: null }).id, 'tres_erros_2');
  assert.throws(() => M.usar('lista', { titulo: '' }, { raiz, metaArquivo: null }), /inválido/);
  assert.throws(() => M.usar('../x', { titulo: 'a' }, { raiz, metaArquivo: null }), /não existe/);
  assert.equal(M.arquivo('lista', '../../server.mjs'), null);
  assert.ok(M.arquivo('lista', 'base.js').endsWith(path.join('_base', 'base.js')));
});
