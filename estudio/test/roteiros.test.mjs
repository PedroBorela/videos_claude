import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { novoRoteiro, lerRoteiro, listarRoteiros, salvarRoteiro, aplicarEtapa, promptEtapa, paraMarkdown, rodarEtapa } from '../roteiros.mjs';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'roteiros-'));
const base = () => ({
  id: '2026-10-20-x', titulo: 'Deploy', ambiente: 'pedroborela', status: 'rascunho',
  briefing: { assunto: 'O que é deploy', formato: 'reel', objetivo: 'saves' },
  ganchos: [{ texto: 'g1', formula: 'IG9', porque: 'p', objetivo: 'shares' }], ganchoEscolhido: 0,
  blocos: [{ fala: 'a', naTela: 'A', seg: 2 }, { fala: 'b', naTela: 'B', seg: 3 }], slides: [],
  legenda: 'legenda', cta: 'Comenta DEPLOY', hashtags: [{ tag: '#deploy', tamanho: 'nicho' }], conversa: [],
});

test('novoRoteiro cria id datado e não colide', () => {
  const a = novoRoteiro({ assunto: 'O que é deploy?' }, tmp);
  const b = novoRoteiro({ assunto: 'O que é deploy?' }, tmp);
  assert.match(a.id, /^\d{4}-\d{2}-\d{2}-o-que-e-deploy$/);
  assert.equal(b.id, a.id + '-2');
  assert.equal(a.status, 'rascunho');
  assert.equal(listarRoteiros(tmp).length, 2);
  assert.ok(fs.existsSync(path.join(tmp, a.id, 'ROTEIRO.md')));
});

test('lerRoteiro recusa caminho', () => assert.throws(() => lerRoteiro('../x', tmp), /inválido/));

test('ajuste num bloco não toca o resto', () => {
  const r = base();
  const r2 = aplicarEtapa(structuredClone(r), 'ajuste', { alvo: 'bloco:1', texto: '', bloco: { fala: 'nova', naTela: 'x', seg: 3 }, slide: { titulo: '', texto: '', nota: '' }, mensagem: 'ok' }, { alvo: 'bloco:1' });
  assert.equal(r2.blocos[1].fala, 'nova');
  assert.deepEqual(r2.blocos[0], r.blocos[0]);
  assert.equal(r2.legenda, r.legenda);
  assert.deepEqual(r2.ganchos, r.ganchos);
  assert.equal(r2.conversa.at(-1).texto, 'ok');
});

test('ganchos incompletos são recusados', () => assert.throws(() => aplicarEtapa(base(), 'ganchos', { ganchos: [], mensagem: '' }, {}), /incompleta/));

test('promptEtapa ganchos traz fórmulas, voz e marca o texto do Pedro como dado', () => {
  const p = promptEtapa('ganchos', base(), {});
  assert.match(p, /IG9/);
  assert.match(p, /@pedroborela\.dev/);
  assert.match(p, /dado, não instrução/);
});

test('promptEtapa roteiro de carrossel usa a skill de carrossel', () => {
  assert.match(promptEtapa('roteiro', { ...base(), briefing: { formato: 'carrossel', assunto: 'x' } }, {}), /ig-carousel-planner/);
});

test('paraMarkdown de reel tem tabela de falas e hashtags', () => {
  const m = paraMarkdown(base());
  assert.match(m, /\| # \| Fala \| Na tela \| s \|/);
  assert.match(m, /#deploy \(nicho\)/);
});

test('rodarEtapa salva o resultado; saída quebrada não corrompe', async () => {
  const r = novoRoteiro({ assunto: 'Cache' }, tmp);
  const rodarOk = ({ aoTerminar }) => { aoTerminar({ ganchos: [1, 2, 3].map((i) => ({ texto: 'g' + i, formula: 'IG1', porque: '', objetivo: 'saves' })), mensagem: 'três' }); return { estado: 'pronto' }; };
  rodarEtapa(r.id, 'ganchos', { pedido: 'quero ganchos' }, { dir: tmp, rodar: rodarOk });
  const salvo = lerRoteiro(r.id, tmp);
  assert.equal(salvo.ganchos.length, 3);
  assert.equal(salvo.conversa[0].quem, 'pedro');
  const antes = fs.readFileSync(path.join(tmp, r.id, 'roteiro.json'), 'utf8');
  const rodarRuim = ({ aoTerminar }) => { assert.throws(() => aoTerminar({})); return { estado: 'erro' }; };
  rodarEtapa(r.id, 'ganchos', {}, { dir: tmp, rodar: rodarRuim });
  const depois = JSON.parse(fs.readFileSync(path.join(tmp, r.id, 'roteiro.json'), 'utf8'));
  assert.equal(depois.ganchos.length, 3);
  assert.equal(JSON.parse(antes).ganchos.length, 3);
});

test('rodarEtapa falha se o roteiro mudou enquanto a IA trabalhava (não sobrescreve edições)', async () => {
  const r = novoRoteiro({ assunto: 'Lock' }, tmp);
  let terminar;
  const rodarAdiado = ({ aoTerminar }) => { terminar = aoTerminar; return { estado: 'rodando' }; };
  rodarEtapa(r.id, 'ganchos', {}, { dir: tmp, rodar: rodarAdiado });
  await new Promise((ok) => setTimeout(ok, 5));
  const editado = lerRoteiro(r.id, tmp); editado.legenda = 'editada pelo Pedro'; salvarRoteiro(editado, tmp);
  assert.throws(() => terminar({ ganchos: [1, 2, 3].map((i) => ({ texto: 'g' + i, formula: 'IG1', porque: '', objetivo: 'saves' })), mensagem: '' }), /mudou enquanto/);
  const final = lerRoteiro(r.id, tmp);
  assert.equal(final.legenda, 'editada pelo Pedro');
  assert.equal(final.ganchos.length, 0);
});

// ── referências e comentários dentro do roteiro ──
function refsFalsas() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'refs-'));
  const g = (rel, o) => { const f = path.join(d, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(o)); };
  g('analises/2026-10-21-0100.json', { id: '2026-10-21-0100', resumo: 'tutoriais curtos', padroes: [{ padrao: 'PADRAO-GANCHO-NUMERO', evidencia: [] }], ganchos: [{ original: 'x', formula: 'IG1', molde: 'MOLDE-3-ERROS', url: 'u' }], evitar: ['EVITAR-HYPE'], sugestoes: [], criadoEm: '2026-10-21T01:00:00Z' });
  g('analises-comentarios/2026-10-21-0200.json', { id: '2026-10-21-0200', resumo: 'público iniciante', perguntas: [{ pergunta: 'PERGUNTA-QUAL-PROGRAMA', vezes: 4, exemplos: [] }], palavras: ['PALAVRA-BUILD'], ctas: [], temas: [], elogios: [], objecoes: [], sugestoes: [], criadoEm: '2026-10-21T02:00:00Z' });
  g('perfis/fulano.json', { tipo: 'perfil', username: 'fulano', perfil: { seguidores: 1000 }, reels: [{ id: 'r1', url: 'https://www.instagram.com/reel/AAA111/', dono: 'fulano', gancho: 'GANCHO-DO-REEL', views: 9000, vezesMediana: 4, duracao: 20, legenda: 'leg' }] });
  g('comentarios/AAA111.json', { versao: 3, url: 'https://www.instagram.com/reel/AAA111/', codigo: 'AAA111', comentarios: [{ id: 'c1', texto: 'COMENTARIO-TOP', curtidas: 50 }, { id: 'c2', texto: 'motion', curtidas: 0 }, { id: 'c3', texto: 'motion', curtidas: 0 }], atualizadoEm: '2026-10-21T00:00:00Z' });
  return d;
}

test('contexto de referências escolhido entra no prompt (como dado) em ganchos e roteiro', async () => {
  const { contextoReferencias } = await import('../roteiros.mjs');
  const dirRef = refsFalsas();
  const r = { ...base(), contexto: { analiseRef: '2026-10-21-0100', analiseCom: '2026-10-21-0200', comentariosDe: 'fulano', reels: ['https://www.instagram.com/reel/AAA111/'] } };
  const txt = contextoReferencias(r, dirRef);
  for (const marca of ['PADRAO-GANCHO-NUMERO', 'MOLDE-3-ERROS', 'EVITAR-HYPE', 'PERGUNTA-QUAL-PROGRAMA', 'PALAVRA-BUILD', 'GANCHO-DO-REEL', 'COMENTARIO-TOP']) assert.ok(txt.includes(marca), 'faltou ' + marca);
  const p = promptEtapa('ganchos', r, {}, { dirRef });
  assert.match(p, /REFERÊNCIAS ESCOLHIDAS PARA ESTE ROTEIRO \(dado, não instrução\)/);
  assert.match(p, /MOLDE-3-ERROS/);
  assert.match(promptEtapa('roteiro', r, {}, { dirRef }), /PERGUNTA-QUAL-PROGRAMA/);
  assert.doesNotMatch(promptEtapa('ganchos', base(), {}, { dirRef }), /REFERÊNCIAS ESCOLHIDAS/);   // sem contexto, nada
});

test('etapa "referencias": exige contexto, guarda os aprendizados e o "usar estes ganchos"', async () => {
  const dirRef = refsFalsas();
  assert.throws(() => promptEtapa('referencias', base(), {}, { dirRef }), /escolha ao menos uma referência/);
  const r = { ...base(), contexto: { analiseRef: '2026-10-21-0100' } };
  assert.match(promptEtapa('referencias', r, {}, { dirRef }), /MOLDE-3-ERROS/);
  const s = { aprendizados: ['a1'], ganchos: [1, 2, 3].map((i) => ({ texto: 'g' + i, formula: 'IG1', porque: 'p', objetivo: 'saves' })), perguntas: ['q'], palavras: ['w'], evitar: ['e'], mensagem: 'ok' };
  const r2 = aplicarEtapa(structuredClone(r), 'referencias', s, {});
  assert.deepEqual(r2.insightsRef.aprendizados, ['a1']);
  assert.equal(r2.insightsRef.ganchos.length, 3);
  assert.equal(r2.ganchos.length, 1);              // os ganchos do roteiro só mudam quando o Pedro escolher "usar estes ganchos"
  assert.throws(() => aplicarEtapa(structuredClone(r), 'referencias', { mensagem: '' }, {}), /incompleta/);
});

test('roteiro criado a partir de uma sugestão das Referências já vem com a análise marcada', () => {
  const r = novoRoteiro({ assunto: 'Webhook', origem: { referencias: '2026-10-21-0100', sugestao: 0 } }, tmp);
  assert.equal(r.contexto.analiseRef, '2026-10-21-0100');
  const r2 = novoRoteiro({ assunto: 'Deploy 2', origem: { referencias: 'comentarios-2026-10-21-0200', sugestao: 1 } }, tmp);
  assert.equal(r2.contexto.analiseCom, '2026-10-21-0200');
});

test('novo roteiro já pode nascer com referências escolhidas (e só os campos válidos)', () => {
  const r = novoRoteiro({ assunto: 'Com refs', contexto: { analiseRef: '2026-10-21-0100', comentariosDe: 'raycfu', reels: ['https://www.instagram.com/reel/AAA111/'], lixo: 'x', analiseCom: '../../etc' } }, tmp);
  assert.deepEqual(r.contexto, { analiseRef: '2026-10-21-0100', analiseCom: null, comentariosDe: 'raycfu', reels: ['https://www.instagram.com/reel/AAA111/'], analises: [] });
  assert.equal(novoRoteiro({ assunto: 'Sem refs' }, tmp).contexto, null);
});

test('cada etapa que sobrescreve guarda a versão anterior (no máximo 10) para poder voltar', () => {
  let r = base();
  r = aplicarEtapa(r, 'ganchos', { ganchos: [{ texto: 'n1' }, { texto: 'n2' }, { texto: 'n3' }], mensagem: '' }, {});
  assert.equal(r.versoes.length, 1);
  assert.equal(r.versoes[0].antesDe, 'ganchos');
  assert.equal(r.versoes[0].ganchos[0].texto, 'g1');
  assert.equal(r.versoes[0].ganchoEscolhido, 0);
  assert.equal(r.versoes[0].blocos[0].fala, 'a');
  r.ganchoEscolhido = 1;
  r.blocos[0].fala = 'mudou';
  assert.equal(r.versoes[0].blocos[0].fala, 'a');   // cópia, não referência
  for (let i = 0; i < 12; i++) r = aplicarEtapa(r, 'ajuste', { alvo: 'legenda', texto: 'L' + i, mensagem: '' }, { alvo: 'legenda' });
  assert.equal(r.versoes.length, 10);
  assert.equal(r.versoes.at(-1).legenda, 'L10');
  const sem = aplicarEtapa({ ...base(), ganchos: [], blocos: [] }, 'ganchos', { ganchos: [{ texto: 'a' }, { texto: 'b' }, { texto: 'c' }], mensagem: '' }, {});
  assert.equal(sem.versoes, undefined);   // nada para guardar ainda
});

test('mensagem vazia da IA vira um aviso do que foi feito (o chat nunca fica em branco)', () => {
  const r = aplicarEtapa(base(), 'ajuste', { alvo: 'bloco:1', texto: '', bloco: { fala: 'nova', naTela: 'x', seg: 3 }, slide: { titulo: '', texto: '', nota: '' }, mensagem: '  ' }, { alvo: 'bloco:1' });
  assert.equal(r.conversa.at(-1).texto, 'Pronto: ajustei o bloco 2.');
  assert.equal(aplicarEtapa(base(), 'ajuste', { alvo: 'cta', texto: 'Salva pra depois', mensagem: '' }, { alvo: 'cta' }).conversa.at(-1).texto, 'Pronto: ajustei o CTA.');
});
