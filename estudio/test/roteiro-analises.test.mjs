import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { limparContexto, contextoReferencias, resumoAnaliseVideo, novoRoteiro, promptEtapa } from '../roteiros.mjs';

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'rot-an-'));
const VIDEO = { id: 'DeZgoKJP__H', fonte: { tipo: 'referencia', dono: 'fulano', views: 9000 }, dur: 30, dinamica: { cortesPorMin: 40.8, planoMedio: 1.5, palavrasPorMin: 180 },
  ia: { formato: 'talking head', resumo: 'Resumo do vídeo', gancho: { ate: 2, fala: 'Pare de fazer isso', naTela: 'PARE', formula: 'contradição', porQueFunciona: 'choque' }, hooks: [{ inicio: 10, fim: 12, trecho: 'o segredo é', porque: 'p', comoUsar: 'c' }],
    estrutura: [{ parte: 'gancho', de: 0, ate: 2, oQueFaz: 'para o dedo' }, { parte: 'payoff', de: 20, ate: 30, oQueFaz: 'entrega' }], ritmo: { leitura: 'cortes rápidos' }, cta: 'comenta X', padroes: [{ padrao: 'mostrar antes', comoAplicar: 'abrir com o resultado' }] } };
const CARROSSEL = { id: 'DelH7yKDp1C', formato: 'carrossel', fonte: { dono: 'kallaway', curtidas: 700, vezesMediana: 1.7 }, metricas: { palavrasPorSlide: 26, slideMaisDenso: 3 },
  slides: [{ n: 1, papel: 'gancho', texto: 'HOW TO TELL A STORY', layout: 'título grande' }, { n: 2, papel: 'cta', texto: 'Comment LAUNCH', layout: 'texto central' }],
  ia: { formato: 'tutorial', resumo: 'Resumo do carrossel', gancho: { slide: 1, texto: 'HOW TO TELL A STORY', formula: 'promessa', porQueFunciona: 'curiosidade' }, loop: { abertura: 'qual arco funciona?', fechaEm: 6, comoSegura: 'gráfico em partes' },
    arco: [{ parte: 'gancho', de: 1, ate: 1, oQueFaz: 'promete' }], densidade: { leitura: 'leve' }, progressao: { leitura: 'mesmo gráfico' }, cta: { texto: 'Comment LAUNCH', slide: 7 }, legenda: { papel: 'complementa' }, padroes: [{ padrao: 'gráfico que se completa', comoAplicar: 'revelar aos poucos' }] } };
function pastaVideos() {
  const d = tmp();
  for (const a of [VIDEO, CARROSSEL]) { fs.mkdirSync(path.join(d, a.id)); fs.writeFileSync(path.join(d, a.id, 'analise.json'), JSON.stringify(a)); }
  return d;
}

test('limparContexto aceita análises de vídeo/carrossel (ids válidos, sem repetir, no máximo 8)', () => {
  const c = limparContexto({ analises: ['DeZgoKJP__H', 'DeZgoKJP__H', '../fora', 'yt-jNQXAC9IVRw', ...Array.from({ length: 10 }, (_, i) => 'x' + i)] });
  assert.deepEqual(c.analises.slice(0, 3), ['DeZgoKJP__H', 'yt-jNQXAC9IVRw', 'x0']);
  assert.equal(c.analises.length, 8);
  assert.equal(limparContexto({ analises: [] }), null);
});

test('resumo da análise: vídeo leva gancho, trechos, estrutura e ritmo; carrossel leva loop, arco e slides', () => {
  const v = resumoAnaliseVideo(VIDEO);
  assert.match(v, /ANÁLISE DE VÍDEO @fulano · 9000 views/);
  assert.match(v, /fala “Pare de fazer isso”/);
  assert.match(v, /\[10–12 s\] “o segredo é”/);
  assert.match(v, /40.8 cortes\/min/);
  const c = resumoAnaliseVideo(CARROSSEL);
  assert.match(c, /ANÁLISE DE CARROSSEL @kallaway · 700 curtidas \(1.7× a mediana\) · 2 slides/);
  assert.match(c, /abertura de loop: qual arco funciona\? \(fecha no slide 6\)/);
  assert.match(c, /1 \[gancho\] “HOW TO TELL A STORY”/);
  assert.match(c, /CTA: “Comment LAUNCH” \(slide 7\)/);
});

test('as análises escolhidas entram no contexto e no prompt de todas as etapas (menos a auditoria)', () => {
  const dirVideo = pastaVideos(), dirRef = tmp();
  const r = { titulo: 't', ambiente: 'pedroborela', briefing: { assunto: 'APIs' }, contexto: { analises: ['DelH7yKDp1C', 'DeZgoKJP__H', 'naoexiste'] } };
  const txt = contextoReferencias(r, dirRef, dirVideo);
  assert.match(txt, /ANÁLISES DE VÍDEOS E CARROSSÉIS ESCOLHIDAS COMO MODELO/);
  assert.match(txt, /ANÁLISE DE CARROSSEL @kallaway/);
  assert.match(txt, /ANÁLISE DE VÍDEO @fulano/);
  assert.match(promptEtapa('ganchos', r, {}, { dirRef, dirVideo }), /ANÁLISE DE CARROSSEL @kallaway/);
  assert.match(promptEtapa('referencias', r, {}, { dirRef, dirVideo }), /análises de vídeo\/carrossel/);
  assert.doesNotMatch(promptEtapa('auditoria', r, {}, { dirRef, dirVideo }), /ANÁLISE DE VÍDEO/);
  assert.throws(() => promptEtapa('referencias', { ...r, contexto: { analises: ['naoexiste'] } }, {}, { dirRef, dirVideo }), /escolha ao menos uma referência/);
});

test('roteiro criado de dentro de uma análise já nasce com ela marcada', () => {
  const r = novoRoteiro({ assunto: 'teste', origem: { videoia: 'DelH7yKDp1C' } }, tmp());
  assert.deepEqual(r.contexto.analises, ['DelH7yKDp1C']);
});
