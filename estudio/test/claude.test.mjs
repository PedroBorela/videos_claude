import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { lerSaida, rodarClaude, jobClaude } from '../claude.mjs';

// processo falso: quando recebe o prompt no stdin, devolve `saida` no stdout e fecha
function falso(saida, registro = {}) {
  return (bin, args) => {
    const p = new EventEmitter();
    p.stdout = new EventEmitter(); p.stderr = new EventEmitter();
    p.kill = () => {};
    p.stdin = { end: (txt) => { registro.args = args; registro.prompt = txt; setImmediate(() => { p.stdout.emit('data', saida); p.emit('close', 0); }); } };
    return p;
  };
}
const espera = async (j) => { for (let i = 0; i < 100 && j.estado === 'rodando'; i++) await new Promise((r) => setTimeout(r, 5)); return j; };

test('lerSaida usa structured_output', () => assert.deepEqual(lerSaida(JSON.stringify({ structured_output: { a: 1 }, total_cost_usd: 0.02 })), { saida: { a: 1 }, custo: 0.02 }));
test('lerSaida cai para o JSON dentro de result', () => assert.deepEqual(lerSaida(JSON.stringify({ result: 'ok {"b":2} fim' })).saida, { b: 2 }));
test('lerSaida com is_error lança a mensagem', () => assert.throws(() => lerSaida(JSON.stringify({ is_error: true, result: 'limite' })), /limite/));
test('lerSaida com lixo lança', () => assert.throws(() => lerSaida('<<html>>'), /resposta/));
test('login do Claude Code vencido: explica como renovar', () => assert.throws(() => lerSaida(JSON.stringify({ is_error: true, result: 'Failed to authenticate: OAuth session expired and could not be refreshed' })), /Failed to authenticate.*\/login/s));

test('rodarClaude com spawn falso termina pronto e chama aoTerminar', async () => {
  const reg = {}; let visto = null;
  const j = await espera(rodarClaude({ prompt: 'oi', schema: { type: 'object' }, ferramentas: 'Read', aoTerminar: (s) => { visto = s; return { extra: 1 }; }, spawnFn: falso(JSON.stringify({ structured_output: { x: 1 }, total_cost_usd: 0.1 }), reg) }));
  assert.equal(j.estado, 'pronto');
  assert.deepEqual(visto, { x: 1 });
  assert.deepEqual(j.saida, { extra: 1 });
  assert.equal(reg.prompt, 'oi');
  assert.equal(reg.args[reg.args.indexOf('--tools') + 1], 'Read');
  // sem MCPs/plugins/configurações do usuário: o contexto cai de ~280 mil tokens para ~2 mil (US$ 1,16 → 0,01 por chamada)
  assert.ok(reg.args.includes('--strict-mcp-config'));
  assert.equal(reg.args[reg.args.indexOf('--setting-sources') + 1], '');
  assert.equal(jobClaude(j.id), j);
});

test('aoTerminar que lança vira erro', async () => {
  const j = await espera(rodarClaude({ prompt: 'x', schema: {}, aoTerminar: () => { throw new Error('resposta da IA incompleta'); }, spawnFn: falso(JSON.stringify({ structured_output: {} })) }));
  assert.equal(j.estado, 'erro');
  assert.match(j.erro, /incompleta/);
});

test('stdout em pedaços que cortam um acento é decodificado inteiro', async () => {
  const json = Buffer.from(JSON.stringify({ structured_output: { t: 'ação é' } }));
  const corte = json.indexOf(Buffer.from('ç')) + 1;   // no meio do ç
  const spawnFn = () => {
    const p = new EventEmitter(); p.stdout = new EventEmitter(); p.stderr = new EventEmitter(); p.kill = () => {};
    p.stdin = Object.assign(new EventEmitter(), { end: () => setImmediate(() => { p.stdout.emit('data', json.subarray(0, corte)); p.stdout.emit('data', json.subarray(corte)); p.emit('close', 0); }) });
    return p;
  };
  const j = await espera(rodarClaude({ prompt: 'x', schema: {}, spawnFn }));
  assert.equal(j.saida.t, 'ação é');
});

test('erro no stdin (CLI saiu antes de ler) vira erro do job, sem derrubar o processo', async () => {
  const spawnFn = () => {
    const p = new EventEmitter(); p.stdout = new EventEmitter(); p.stderr = new EventEmitter(); p.kill = () => {};
    p.stdin = Object.assign(new EventEmitter(), { end: () => setImmediate(() => { p.stdin.emit('error', Object.assign(new Error('write EPIPE'), { code: 'EPIPE' })); p.emit('close', 1); }) });
    return p;
  };
  const j = await espera(rodarClaude({ prompt: 'x', schema: {}, spawnFn }));
  assert.equal(j.estado, 'erro');
});
