import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { vozDoProjeto, promptBrainstorm, brainstorm, lerAnaliseVideo } from '../videoia.mjs';

const analise = { id: 'AAA111', fonte: { dono: 'floricultura', views: 1000 }, dur: 20, dinamica: { cortesPorMin: 30, palavrasPorMin: 160 },
  ia: { resumo: 'buquê montado em 20 s', formato: 'tutorial', gancho: { fala: 'Bora desmontar esse buquê?', formula: 'convite', porQueFunciona: 'curiosidade' }, hooks: [{ inicio: 12, trecho: 'a flor que dura mais' }], estrutura: [{ parte: 'Gancho', oQueFaz: 'convida' }], padroes: [{ padrao: 'mostrar o processo', comoAplicar: 'passo a passo' }] },
  cenas: [], transcricao: { segmentos: [] } };

test('voz do projeto: o Pedro na marca dele; num cliente, o público e o tom do cliente', () => {
  const pb = vozDoProjeto('pedroborela'), nf = vozDoProjeto('naturezaflores');
  assert.match(pb.regras, /VOZ DO PEDRO/);
  // sem ManyChat: CTA variado, nunca 'comenta PALAVRA que eu te mando' (nem no Pedro, nem nos clientes)
  assert.match(pb.regras, /sem ManyChat/);
  assert.match(pb.regras, /salvar para usar depois/);
  assert.match(nf.regras, /sem automação de direct/);
  assert.match(nf.quem, /Natureza em Flores/);
  assert.doesNotMatch(nf.regras, /VOZ DO PEDRO/);
  assert.match(nf.regras, /sem jargão de programação/);
});

test('prompt do brainstorm leva o vídeo, o foco, o público e os temas já usados', () => {
  const p = promptBrainstorm(analise, { foco: 'Dia das Mães', quantidade: 6, projeto: 'naturezaflores', publico: 'O que o público pergunta: quanto dura?', usados: ['Rosas no inverno'] });
  assert.match(p, /6 ideias de tema/);
  assert.match(p, /FOCO PEDIDO PELO PEDRO: Dia das Mães/);
  assert.match(p, /Bora desmontar esse buquê/);
  assert.match(p, /quanto dura\?/);
  assert.match(p, /não repita\): Rosas no inverno/);
  assert.match(p, /cliente Natureza em Flores/);
});

test('brainstorm: ordena pelo potencial, prende o formato e o potencial e grava na análise', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bs-'));
  fs.mkdirSync(path.join(dir, 'AAA111'));
  fs.writeFileSync(path.join(dir, 'AAA111', 'analise.json'), JSON.stringify(analise));
  let pedido = null;
  const j = brainstorm('AAA111', { dir, projeto: 'naturezaflores', quantidade: 50, rodar: (o) => { pedido = o; return { estado: 'pronto', saida: o.aoTerminar({ mensagem: 'ok', ideias: [
    { tema: 'B', angulo: '', gancho: '', formato: 'reel', objetivo: 'saves', porque: '', baseadoEm: '', potencial: 4 },
    { tema: 'A', angulo: '', gancho: '', formato: 'tiktok', objetivo: 'saves', porque: '', baseadoEm: '', potencial: 42 },
  ] }) }; } });
  assert.match(pedido.prompt, /12 ideias/);   // quantidade presa entre 4 e 12
  assert.deepEqual(j.saida.ideias.map((x) => [x.tema, x.potencial, x.formato]), [['A', 10, 'reel'], ['B', 4, 'reel']]);
  const salvo = lerAnaliseVideo('AAA111', dir);
  assert.equal(salvo.brainstorms.length, 1);
  assert.equal(salvo.brainstorms[0].projeto, 'naturezaflores');
});

test('ambientes com voz própria: Natureza em Cura e Natureza Psi falam com o tom e os limites deles', () => {
  const nc = vozDoProjeto('naturezaemcura'), np = vozDoProjeto('naturezapsi');
  assert.match(nc.quem, /Natureza em Cura/);
  assert.match(nc.fala, /Allan ou a Thaís/);
  assert.match(nc.quem, /nenhum dos dois fala como psicólogo/);
  assert.match(nc.regras, /nunca usar o título de psicólogo/);
  assert.match(np.quem, /Thaís Aguiar, psicóloga/);
  assert.match(nc.regras, /nenhuma promessa de cura/);
  assert.match(nc.regras, /indígena/);
  assert.match(nc.regras, /#AC62EA/);
  assert.match(np.quem, /Allan Borela/);
  assert.match(np.regras, /CVV 188/);
  assert.match(np.regras, /sem roxo, lótus, folha ou mandala/);
  assert.match(nc.regras, /=== MÉTODO DE CONTEÚDO ===[\s\S]*fase da mandala/);
  assert.match(nc.regras, /premissas, não promessas/);
  assert.match(np.regras, /Funil ético: sem preço como chamariz/);
  assert.match(np.regras, /não substitui psicoterapia/);
  assert.match(nc.regras, /Foco no yoga/);
  assert.match(np.quem, /crianças, adolescentes e adultos/);
  for (const v of [nc, np]) { assert.doesNotMatch(v.regras, /VOZ DO PEDRO/); assert.match(v.regras, /nunca "comenta PALAVRA/); assert.equal(v.proprio, false); }
});
