// Análise de roteiro por IA: roda o Claude Code do próprio usuário em modo headless (`claude -p`, sem ferramentas,
// saída validada por JSON Schema) para transformar qualquer documento (roteiro, dossiê, briefing) num plano de
// produção ligado ao catálogo do Estúdio. Resultado guardado em estudio/analises/<hash>.json.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { ROOT, readMeta, scan } from './scan.mjs';
import { rodarClaude, jobClaude, ehChatGPT } from './claude.mjs';

const ANALISES = path.join(import.meta.dirname, 'analises');
const CLAUDE = [path.join(os.homedir(), '.local', 'bin', 'claude.exe'), path.join(os.homedir(), '.local', 'bin', 'claude')].find((p) => fs.existsSync(p)) || 'claude';
export const TRILHAS = ['eletronica', 'boombap', 'ambiente', 'piano', 'minha', 'sem'];

export const ASSET = {
  type: 'object', additionalProperties: false, required: ['descricao', 'acao'],
  properties: {
    descricao: { type: 'string' },
    acao: { type: 'string', enum: ['usar', 'criar', 'gravar', 'capturar', 'obter'] },
    caminho: { type: 'string', description: 'caminho exato de um asset da lista do Estúdio, só quando acao = usar' },
    busca: { type: 'string', description: 'termos em inglês para procurar em bancos livres (Openverse, Wikimedia, Pexels, Pixabay), quando acao = obter' },
  },
};
export const SCHEMA = {
  type: 'object', additionalProperties: false,
  required: ['titulo', 'resumo', 'idioma', 'duracao', 'falas', 'cenas', 'precisa', 'riscos', 'perguntas', 'estilo', 'trilha', 'sfx'],
  properties: {
    titulo: { type: 'string' },
    resumo: { type: 'string', description: 'gancho, mensagem e CTA em 2 a 4 frases' },
    idioma: { type: 'string' },
    duracao: { type: 'number', description: 'duração estimada em segundos' },
    falas: {
      type: 'array', description: 'o que o Pedro vai gravar, em PT-BR, na ordem',
      items: { type: 'object', additionalProperties: false, required: ['inicio', 'fim', 'texto'], properties: { inicio: { type: 'number' }, fim: { type: 'number' }, texto: { type: 'string' } } },
    },
    cenas: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false, required: ['inicio', 'fim', 'titulo', 'fala', 'naTela', 'efeitos', 'assets', 'transicao'],
        properties: {
          inicio: { type: 'number' }, fim: { type: 'number' }, titulo: { type: 'string' },
          fala: { type: 'string', description: 'trecho da fala que cobre esta cena' },
          naTela: { type: 'string', description: 'o que aparece e como se move' },
          efeitos: { type: 'array', items: { type: 'string' }, description: 'ids da biblioteca de efeitos' },
          assets: { type: 'array', items: ASSET },
          transicao: { type: 'string', description: 'como entra a próxima cena' },
        },
      },
    },
    precisa: {
      type: 'array', description: 'checklist do que falta para produzir',
      items: {
        type: 'object', additionalProperties: false, required: ['item', 'quem', 'tipo'],
        properties: { item: { type: 'string' }, quem: { type: 'string', enum: ['voce', 'claude'] }, tipo: { type: 'string', enum: ['gravar', 'criar', 'obter', 'capturar', 'decidir', 'verificar'] }, detalhe: { type: 'string' } },
      },
    },
    riscos: { type: 'array', items: { type: 'string' } },
    perguntas: { type: 'array', items: { type: 'string' } },
    estilo: { type: 'string', description: 'id de um estilo da lista ou vazio' },
    trilha: { type: 'string', enum: TRILHAS },
    sfx: { type: 'array', items: { type: 'string' }, description: 'ids de SFX da lista' },
  },
};

function contexto(ambiente) {
  const meta = readMeta();
  const c = scan();
  const amb = meta.ambientes?.[ambiente];
  const pecasAmb = new Set(c.pecas.filter((p) => !ambiente || p.ambiente === ambiente || p.ambiente === 'kit').map((p) => p.id));
  const assets = c.assets.filter((a) => pecasAmb.has(a.projeto) && ['imagem', 'vetor', 'video', 'audio', 'fonte'].includes(a.kind))
    .filter((a) => !/\/(check|sheet|frames|seq|beat|cand|probe|heads)\//.test(a.path))
    .sort((a, b) => b.mtime - a.mtime).slice(0, 220);
  const linha = (s, n = 150) => String(s || '').replace(/\s+/g, ' ').slice(0, n);
  return [
    `AMBIENTE: ${amb ? `${amb.nome} — ${amb.sub || ''}` : 'não definido'}`,
    '',
    'EFEITOS DA BIBLIOTECA (id · nome · categoria · situação · o que faz):',
    ...c.efeitos.map((e) => `- ${e.id} · ${e.nome} · ${e.cat} · ${e.status === 'referência' ? 'referência (ainda não feito)' : 'feito, código pronto'} · ${linha(e.faz || e.desc)}`),
    '',
    'ESTILOS (id · nome · categoria · já usado?):',
    ...c.estilos.map((e) => `- ${e.id} · ${e.nome} · ${e.cat}${e.usadoEm.length ? ' · já usado' : ''}`),
    '',
    'SFX (id · nome · tipo):',
    ...c.sons.map((s) => `- ${s.id} · ${s.nome}${s.cat ? ' · ' + s.cat : ''}`),
    '',
    `TRILHAS possíveis: ${TRILHAS.join(', ')}`,
    '',
    'ASSETS QUE JÁ EXISTEM NO ESTÚDIO (caminho · tipo · resolução/duração):',
    ...assets.map((a) => `- ${a.path} · ${a.kind}${a.w ? ` · ${a.w}x${a.h}` : ''}${a.dur ? ` · ${a.dur.toFixed(1)}s` : ''}`),
  ].join('\n');
}

function prompt({ texto, nome, ambiente, formato, observacao }) {
  return `Você é o produtor do Estúdio do Pedro Borela: vídeos curtos para Instagram feitos em código (HTML/canvas/three.js renderizados quadro a quadro),
trilha e SFX sintetizados ou da biblioteca, voz gravada pelo próprio Pedro. Organize a produção do vídeo descrito no documento abaixo.

Regras:
- "falas" é exatamente o que o Pedro vai gravar, em português do Brasil, natural e falado. Se o documento tiver EN e PT, use o PT (pode ajustar para soar falado).
  Se só houver outro idioma, traduza. Mantenha os tempos do documento quando houver; senão estime a ~150 palavras/min.
- Tom: direto, sem sensacionalismo nem promessas falsas. Afirmações de terceiros devem ser atribuídas à fonte (ex.: "segundo …").
- "cenas" segue o storyboard do documento quando existir. Em cada cena diga o que aparece na tela e como se move, que efeitos da lista servem
  (use SOMENTE ids da lista; prefira os "feito, código pronto"), e cada asset necessário: "usar" com o caminho exato quando já existir na lista,
  senão "criar" (o Claude desenha em código), "gravar" (o Pedro grava), "capturar" (gravar tela/site) ou "obter" (conseguir de fora, com licença).
  Para "obter", sugira em "busca" termos em inglês: o Estúdio procura em bancos sem royalties (Openverse, Wikimedia Commons, Pexels, Pixabay).
  Prefira "obter" de banco livre quando for foto/vídeo real genérico (cidade, mãos, natureza, escritório); nunca para marcas, logos ou gameplay de terceiros.
- "precisa" é o checklist para começar: o que o Pedro precisa fazer (quem = voce) e o que o Claude faz (quem = claude).
- "riscos": direitos de imagem/gameplay/marcas de terceiros, dados não verificados, créditos obrigatórios.
- "perguntas": só o que bloqueia a produção.
- Formato pedido: ${formato || '9:16'}.${observacao ? `\n- Observação do Pedro: ${observacao}` : ''}

=== CATÁLOGO DO ESTÚDIO ===
${contexto(ambiente)}

=== DOCUMENTO: ${nome || 'texto colado'} ===
${String(texto).slice(0, 60000)}
=== FIM DO DOCUMENTO ===

Responda apenas com o JSON do esquema.`;
}

const jobs = new Map();
// job do ChatGPT roda pelo rodarClaude; aqui ele aparece no formato do Criador (plano, segundos… no topo)
export const jobIA = (id) => {
  const j = jobs.get(id);
  if (!j?.ref) return j || null;
  const r = jobClaude(j.ref);
  if (!r) return null;
  return r.estado === 'pronto' ? { ...r.saida, id, estado: 'pronto' } : { id, estado: r.estado, erro: r.erro, inicio: r.inicio, modelo: r.modelo };
};

export function analisar(corpo) {
  const texto = String(corpo.texto || '');
  if (texto.trim().length < 20) throw new Error('documento vazio');
  const modelo = ['opus', 'sonnet', 'fable', 'haiku'].includes(corpo.modelo) || ehChatGPT(corpo.modelo) ? corpo.modelo : 'opus';
  const hash = crypto.createHash('sha1').update([texto, corpo.ambiente, corpo.formato, corpo.observacao, modelo].join('\u0000')).digest('hex').slice(0, 16);
  const cache = path.join(ANALISES, `${hash}.json`);
  const id = hash + Date.now().toString(36).slice(-4);
  const j = { id, estado: 'rodando', inicio: Date.now(), modelo, plano: null, erro: '' };
  jobs.set(id, j);
  if (!corpo.refazer && fs.existsSync(cache)) {
    Object.assign(j, { estado: 'pronto', ...JSON.parse(fs.readFileSync(cache, 'utf8')), doCache: true });
    return j;
  }
  if (ehChatGPT(modelo)) {
    const r = rodarClaude({ prompt: prompt(corpo), schema: SCHEMA, modelo, limiteMin: 8, aoTerminar: (plano) => {
      const res = { plano, nome: corpo.nome || '', criadoEm: new Date().toISOString(), modelo, segundos: Math.round((Date.now() - j.inicio) / 1000), custo: null };
      fs.mkdirSync(ANALISES, { recursive: true });
      fs.writeFileSync(cache, JSON.stringify(res, null, 2));
      return res;
    } });
    j.ref = r.id;
    return jobIA(id);
  }
  const args = ['-p', '--output-format', 'json', '--json-schema', JSON.stringify(SCHEMA), '--tools', '', '--no-session-persistence', '--strict-mcp-config', '--setting-sources', '', '--model', modelo];
  const p = spawn(CLAUDE, args, { cwd: ROOT, windowsHide: true, env: process.env });
  let out = '', err = '';
  p.stdout.on('data', (d) => { out += d; });
  p.stderr.on('data', (d) => { err += d; });
  p.on('error', (e) => { j.estado = 'erro'; j.erro = `Não consegui rodar o Claude Code (${CLAUDE}): ${e.message}`; });
  const limite = setTimeout(() => { p.kill(); j.estado = 'erro'; j.erro = 'A análise passou de 8 minutos e foi cancelada.'; }, 8 * 60e3);
  p.on('close', (code) => {
    clearTimeout(limite);
    if (j.estado === 'erro') return;
    try {
      const o = JSON.parse(out);
      if (o.is_error) throw new Error(o.result || 'erro do Claude Code');
      let plano = o.structured_output;
      if (!plano && typeof o.result === 'string') { const m = o.result.match(/\{[\s\S]*\}/); plano = m && JSON.parse(m[0]); }
      if (!plano) throw new Error('resposta sem plano');
      const res = { plano, nome: corpo.nome || '', criadoEm: new Date().toISOString(), modelo, segundos: Math.round((Date.now() - j.inicio) / 1000), custo: o.total_cost_usd ?? null };
      fs.mkdirSync(ANALISES, { recursive: true });
      fs.writeFileSync(cache, JSON.stringify(res, null, 2));
      Object.assign(j, { estado: 'pronto', ...res });
    } catch (e) {
      j.estado = 'erro';
      j.erro = `${e.message}${code ? ` (saída ${code})` : ''}${err ? ' · ' + err.slice(-400) : ''}`;
    }
  });
  p.stdin.end(prompt(corpo));
  return j;
}
