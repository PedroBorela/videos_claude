import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { EventEmitter } from 'node:events';
import { gerarQuadro, jobCodex, promptQuadro } from '../codex.mjs';

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'codex-'));
// imita o `codex exec --json`: emite os eventos e, se pedido, grava a imagem onde o Codex grava
function falso({ thread = 't1', home, imagem = true, eventos }) {
  const chamadas = [];
  const fn = (bin, args) => {
    chamadas.push(args);
    const p = new EventEmitter();
    p.stdout = new EventEmitter(); p.stderr = new EventEmitter(); p.kill = () => {};
    setImmediate(() => {
      if (imagem) { const d = path.join(home, 'generated_images', thread); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'exec-x.png'), 'png'); }
      p.stdout.emit('data', (eventos || [{ type: 'thread.started', thread_id: thread }, { type: 'turn.completed' }]).map((e) => JSON.stringify(e)).join('\n') + '\n');
      p.emit('close', 0);
    });
    return p;
  };
  return { fn, chamadas };
}
const espera = async (j) => { while (jobCodex(j.id).estado === 'rodando') await new Promise((r) => setImmediate(r)); return jobCodex(j.id); };

test('gerarQuadro: anexa só imagens de dentro da raiz e copia a imagem gerada para o rascunho', async () => {
  const raiz = tmp(), home = tmp();
  fs.mkdirSync(path.join(raiz, 'proj'), { recursive: true });
  fs.writeFileSync(path.join(raiz, 'proj', 'logo.png'), 'x');
  fs.writeFileSync(path.join(raiz, 'proj', 'trilha.mp3'), 'x');
  const { fn, chamadas } = falso({ home });
  const j = await espera(gerarQuadro({ rascunho: 'abc123', cena: 1, prompt: 'p', refs: ['proj/logo.png', 'proj/trilha.mp3', '../fora.png'], modelo: 'gpt-6-sol', spawnFn: fn, home, raiz, dirRascunhos: path.join(raiz, 'estudio', 'rascunhos') }));
  assert.equal(j.estado, 'pronto');
  assert.match(j.saida.arquivo, /^estudio\/rascunhos\/abc123\/quadros\/cena02_.+\.png$/);
  assert.ok(fs.existsSync(path.join(raiz, j.saida.arquivo)));
  const args = chamadas[0];
  assert.equal(args.filter((a) => a === '-i').length, 1);
  assert.ok(args.includes('read-only') && args.includes('gpt-6-sol'));
  assert.equal(args.at(-1), 'p');
});

test('gerarQuadro: sem imagem gerada, devolve o erro do Codex legível', async () => {
  const raiz = tmp(), home = tmp();
  const msg = JSON.stringify({ error: { message: "The 'x' model is not supported when using Codex with a ChatGPT account." } });
  const { fn } = falso({ home, imagem: false, eventos: [{ type: 'thread.started', thread_id: 't2' }, { type: 'turn.failed', error: { message: msg } }] });
  const j = await espera(gerarQuadro({ rascunho: 'abc123', prompt: 'p', spawnFn: fn, home, raiz, dirRascunhos: path.join(raiz, 'r') }));
  assert.equal(j.estado, 'erro');
  assert.match(j.erro, /not supported/);
});

test('gerarQuadro: recusa rascunho com caminho', () => {
  assert.throws(() => gerarQuadro({ rascunho: '../x', prompt: 'p' }), /inválido/);
});

test('promptQuadro: leva a tela, a fala como contexto e avisa das referências anexas', () => {
  const p = promptQuadro({ cena: { tela: 'bola laranja cai', fala: 'oi' }, n: 2, total: 5, formato: '9:16', refs: 2, paleta: '#e8734a' });
  assert.match(p, /cena 2 de 5/);
  assert.match(p, /bola laranja cai/);
  assert.match(p, /2 imagens anexas/);
  assert.match(p, /não escreva na imagem/);
});

test('gerarQuadro: até 8 imagens de referência anexadas', async () => {
  const raiz = tmp(), home = tmp();
  fs.mkdirSync(path.join(raiz, 'proj'), { recursive: true });
  const refs = Array.from({ length: 10 }, (_, i) => { fs.writeFileSync(path.join(raiz, 'proj', 'a' + i + '.png'), 'x'); return 'proj/a' + i + '.png'; });
  const { fn, chamadas } = falso({ home, thread: 't9' });
  await espera(gerarQuadro({ rascunho: 'abc123', prompt: 'p', refs, spawnFn: fn, home, raiz, dirRascunhos: path.join(raiz, 'r') }));
  assert.equal(chamadas[0].filter((a) => a === '-i').length, 8);
});
