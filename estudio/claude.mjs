// Roda o Claude Code do próprio usuário em modo headless (`claude -p`) como um job assíncrono com saída validada
// por JSON Schema. Usado por Roteiros e Analytics (o ia.mjs do Criador tem o seu próprio, mais antigo).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { StringDecoder } from 'node:string_decoder';
import { ROOT } from './scan.mjs';
import { anotarRecusa } from './codex.mjs';

export const CLAUDE = [path.join(os.homedir(), '.local', 'bin', 'claude.exe'), path.join(os.homedir(), '.local', 'bin', 'claude')].find((p) => fs.existsSync(p)) || 'claude';
export const MODELOS = ['opus', 'sonnet', 'haiku', 'fable'];

export function lerSaida(stdout) {
  let o;
  try { o = JSON.parse(stdout); } catch { throw new Error('resposta do Claude Code ilegível'); }
  if (o.is_error) {
    const msg = o.result || 'erro do Claude Code';
    // login do Claude Code vencido: o conserto é do usuário (rodar `claude` e /login), então a mensagem diz isso
    throw new Error(/Failed to authenticate|OAuth session expired/i.test(msg) ? `${msg}. A sessão do Claude Code expirou: abra um terminal, rode "claude", digite /login e tente de novo.` : msg);
  }
  let saida = o.structured_output;
  if (!saida && typeof o.result === 'string') { const m = o.result.match(/\{[\s\S]*\}/); try { saida = m && JSON.parse(m[0]); } catch { saida = null; } }
  if (!saida || typeof saida !== 'object') throw new Error('resposta do Claude Code sem o JSON esperado');
  return { saida, custo: o.total_cost_usd ?? null };
}

const jobs = new Map();
export const jobClaude = (id) => jobs.get(id) || null;

// ── ChatGPT pelo Codex CLI (login do ChatGPT do usuário, sem API key): modelo "gpt-…" em qualquer chatbot ──
export const ehChatGPT = (m) => /^gpt-[\w.-]+$/.test(String(m || ''));
const CODEX_JS = path.join(process.env.APPDATA || '', 'npm', 'node_modules', '@openai', 'codex', 'bin', 'codex.js');
// o modo estrito da OpenAI quer todo campo em "required": o que era opcional vira "pode ser null"
export function schemaEstrito(s) {
  if (Array.isArray(s)) return s.map(schemaEstrito);
  if (!s || typeof s !== 'object') return s;
  const o = Object.fromEntries(Object.entries(s).map(([k, v]) => [k, k === 'properties' ? Object.fromEntries(Object.entries(v).map(([pk, pv]) => [pk, schemaEstrito(pv)])) : schemaEstrito(v)]));
  if (o.type === 'object' && o.properties) {
    const req = new Set(o.required || []);
    for (const [k, v] of Object.entries(o.properties)) if (!req.has(k) && v.type && !(Array.isArray(v.type) && v.type.includes('null'))) o.properties[k] = { ...v, type: [].concat(v.type, 'null') };
    o.required = Object.keys(o.properties);
    o.additionalProperties = false;
  }
  return o;
}
// e na volta, null de campo opcional some (o resto do código espera "ausente")
const semNulos = (v) => (Array.isArray(v) ? v.map(semNulos) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([, x]) => x !== null).map(([k, x]) => [k, semNulos(x)])) : v);

function rodarChatGPT({ prompt, schema, modelo, limiteMin, aoTerminar, spawnFn, imagens = [] }) {
  const id = crypto.randomBytes(6).toString('hex');
  const j = { id, estado: 'rodando', inicio: Date.now(), modelo, saida: null, erro: '' };
  jobs.set(id, j);
  const tmp = path.join(os.tmpdir(), 'estudio-codex', id);
  fs.mkdirSync(tmp, { recursive: true });
  const arqSchema = path.join(tmp, 'schema.json'), arqSaida = path.join(tmp, 'saida.json');
  fs.writeFileSync(arqSchema, JSON.stringify(schemaEstrito(schema)));
  const args = ['exec', '--skip-git-repo-check', '-s', 'read-only', '--json', '-C', ROOT, '-m', modelo, '--output-schema', arqSchema, '-o', arqSaida, ...imagens.flatMap((a) => ['-i', a]), '--', '-'];
  const [bin, a2] = fs.existsSync(CODEX_JS) ? [process.execPath, [CODEX_JS, ...args]] : ['codex', args];
  let p;
  try { p = spawnFn(bin, a2, { cwd: ROOT, windowsHide: true, env: process.env }); } catch (e) { Object.assign(j, { estado: 'erro', erro: `Não consegui rodar o Codex: ${e.message}` }); return j; }
  let out = '', err = '';
  const dOut = new StringDecoder('utf8'), dErr = new StringDecoder('utf8');
  p.stdout.on('data', (d) => { out += typeof d === 'string' ? d : dOut.write(d); });
  p.stderr.on('data', (d) => { err += typeof d === 'string' ? d : dErr.write(d); });
  p.stdin.on?.('error', (e) => { if (j.estado === 'rodando') { j.estado = 'erro'; j.erro = `O Codex fechou antes de ler o pedido (${e.message})`; } });
  p.on('error', (e) => { j.estado = 'erro'; j.erro = `Não consegui rodar o Codex: ${e.message}`; });
  const limite = setTimeout(() => { p.kill(); j.estado = 'erro'; j.erro = `Passou de ${limiteMin} minutos e foi cancelado.`; }, limiteMin * 60e3);
  p.on('close', () => {
    clearTimeout(limite);
    if (j.estado === 'erro') return;
    try {
      let texto = '';
      try { texto = fs.readFileSync(arqSaida, 'utf8'); } catch { /* sem saída: erro abaixo */ }
      if (!texto.trim()) {
        const falha = out.split('\n').map((l) => { try { return JSON.parse(l); } catch { return null; } }).find((e) => e?.type === 'turn.failed' || e?.type === 'error');
        let msg = falha?.error?.message || falha?.message || '';
        try { msg = JSON.parse(msg).error?.message || msg; } catch { /* já é texto */ }
        anotarRecusa(modelo, msg);
        throw new Error(msg ? `ChatGPT: ${msg}` : `o ChatGPT não respondeu${err ? ' · ' + err.slice(-200) : ''}`);
      }
      let saida;
      try { saida = semNulos(JSON.parse(texto)); } catch { const m = texto.match(/\{[\s\S]*\}/); saida = m && semNulos(JSON.parse(m[0])); }
      if (!saida || typeof saida !== 'object') throw new Error('resposta do ChatGPT sem o JSON esperado');
      const r = aoTerminar ? aoTerminar(saida) : undefined;
      // custo null: roda na assinatura do ChatGPT, não cobra por chamada
      Object.assign(j, { estado: 'pronto', saida: r === undefined ? saida : r, custo: null, segundos: Math.round((Date.now() - j.inicio) / 1000) });
    } catch (e) { j.estado = 'erro'; j.erro = e.message; }
    fs.rm(tmp, { recursive: true, force: true }, () => {});
  });
  p.stdin.end(`${prompt}\n\n(Você roda em modo só leitura: pode ler arquivos do projeto citados acima, mas não crie nem altere nada. A resposta final é só o JSON do esquema.)`);
  return j;
}

export function rodarClaude({ prompt, schema, modelo = 'sonnet', ferramentas = '', limiteMin = 8, aoTerminar, spawnFn = spawn, imagens = [] }) {
  if (ehChatGPT(modelo)) return rodarChatGPT({ prompt, schema, modelo, limiteMin, aoTerminar, spawnFn, imagens });
  if (imagens.length) { ferramentas = [...new Set([...ferramentas.split(',').filter(Boolean), 'Read'])].join(','); prompt += `\n\nImagens (abra com Read, na ordem):\n${imagens.map((a, i) => `${i + 1}. ${a}`).join('\n')}`; }
  const m = MODELOS.includes(modelo) ? modelo : 'sonnet';
  const id = crypto.randomBytes(6).toString('hex');
  const j = { id, estado: 'rodando', inicio: Date.now(), modelo: m, saida: null, erro: '' };
  jobs.set(id, j);
  const args = ['-p', '--output-format', 'json', '--json-schema', JSON.stringify(schema), '--tools', ferramentas, '--no-session-persistence', '--strict-mcp-config', '--setting-sources', '', '--model', m];
  let p;
  try { p = spawnFn(CLAUDE, args, { cwd: ROOT, windowsHide: true, env: process.env }); } catch (e) { Object.assign(j, { estado: 'erro', erro: `Não consegui rodar o Claude Code (${CLAUDE}): ${e.message}` }); return j; }
  let out = '', err = '';
  // decodifica como fluxo: um acento cortado entre dois pedaços não vira "��"
  const dOut = new StringDecoder('utf8'), dErr = new StringDecoder('utf8');
  p.stdout.on('data', (d) => { out += typeof d === 'string' ? d : dOut.write(d); });
  p.stderr.on('data', (d) => { err += typeof d === 'string' ? d : dErr.write(d); });
  // o CLI pode sair antes de ler o prompt (EPIPE): sem este ouvinte o erro derrubaria o servidor
  p.stdin.on?.('error', (e) => { err += ` · stdin: ${e.message}`; if (j.estado === 'rodando') { j.estado = 'erro'; j.erro = `O Claude Code fechou antes de ler o pedido (${e.message})`; } });
  p.on('error', (e) => { j.estado = 'erro'; j.erro = `Não consegui rodar o Claude Code (${CLAUDE}): ${e.message}`; });
  const limite = setTimeout(() => { p.kill(); j.estado = 'erro'; j.erro = `Passou de ${limiteMin} minutos e foi cancelado.`; }, limiteMin * 60e3);
  p.on('close', (code) => {
    clearTimeout(limite);
    if (j.estado === 'erro') return;
    try {
      const { saida, custo } = lerSaida(out);
      const r = aoTerminar ? aoTerminar(saida) : undefined;
      Object.assign(j, { estado: 'pronto', saida: r === undefined ? saida : r, custo, segundos: Math.round((Date.now() - j.inicio) / 1000) });
    } catch (e) {
      j.estado = 'erro';
      j.erro = `${e.message}${code ? ` (saída ${code})` : ''}${err ? ' · ' + err.slice(-300) : ''}`;
    }
  });
  p.stdin.end(prompt);
  return j;
}
