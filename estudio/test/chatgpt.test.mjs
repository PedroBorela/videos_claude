import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { EventEmitter } from 'node:events';
import { rodarClaude, jobClaude, schemaEstrito, ehChatGPT } from '../claude.mjs';

// imita o `codex exec ... --output-schema S -o SAIDA -`: lê o prompt do stdin e grava a resposta em SAIDA
function codexFalso(resposta, eventos = []) {
  const vistos = [];
  const fn = (bin, args) => {
    const p = new EventEmitter();
    p.stdout = new EventEmitter(); p.stderr = new EventEmitter(); p.kill = () => {};
    let prompt = '';
    p.stdin = { on() {}, end(t) { prompt = t; setImmediate(fim); } };
    const fim = () => {
      const saida = args[args.indexOf('-o') + 1], schema = JSON.parse(fs.readFileSync(args[args.indexOf('--output-schema') + 1], 'utf8'));
      vistos.push({ args, prompt, schema });
      if (resposta != null) fs.writeFileSync(saida, typeof resposta === 'string' ? resposta : JSON.stringify(resposta));
      p.stdout.emit('data', eventos.map((e) => JSON.stringify(e)).join('\n'));
      p.emit('close', 0);
    };
    return p;
  };
  return { fn, vistos };
}
const espera = async (j) => { while (jobClaude(j.id).estado === 'rodando') await new Promise((r) => setImmediate(r)); return jobClaude(j.id); };
const SCHEMA = { type: 'object', required: ['titulo'], properties: { titulo: { type: 'string' }, nota: { type: 'number' } } };

test('modelo gpt-… vai para o Codex com schema estrito e prompt pelo stdin; null de opcional some', async () => {
  const { fn, vistos } = codexFalso({ titulo: 'Gancho', nota: null });
  const j = await espera(rodarClaude({ prompt: 'faça X', schema: SCHEMA, modelo: 'gpt-6-sol', spawnFn: fn, aoTerminar: (s) => ({ ...s, ok: true }) }));
  assert.equal(j.estado, 'pronto');
  assert.deepEqual(j.saida, { titulo: 'Gancho', ok: true });
  assert.equal(j.custo, null);
  const v = vistos[0];
  assert.ok(v.args.includes('read-only') && v.args.includes('gpt-6-sol') && v.args.at(-1) === '-');
  assert.match(v.prompt, /^faça X/);
  assert.deepEqual(v.schema.required, ['titulo', 'nota']);
  assert.deepEqual(v.schema.properties.nota.type, ['number', 'null']);
  assert.equal(v.schema.additionalProperties, false);
});

test('ChatGPT sem resposta: erro legível da conta', async () => {
  const msg = JSON.stringify({ error: { message: 'The model is temporarily unavailable.' } });
  const { fn } = codexFalso(null, [{ type: 'turn.failed', error: { message: msg } }]);
  const j = await espera(rodarClaude({ prompt: 'x', schema: SCHEMA, modelo: 'gpt-x', spawnFn: fn }));
  assert.equal(j.estado, 'erro');
  assert.match(j.erro, /^ChatGPT: The model is temporarily unavailable/);
});

test('ehChatGPT e schemaEstrito em listas aninhadas', () => {
  assert.ok(ehChatGPT('gpt-6-sol') && !ehChatGPT('sonnet') && !ehChatGPT('gpt-6 --x'));
  const s = schemaEstrito({ type: 'object', properties: { l: { type: 'array', items: { type: 'object', required: ['a'], properties: { a: { type: 'string' }, b: { type: 'string' } } } } } });
  assert.deepEqual(s.properties.l.items.required, ['a', 'b']);
  assert.deepEqual(s.properties.l.type, ['array', 'null']);
});
