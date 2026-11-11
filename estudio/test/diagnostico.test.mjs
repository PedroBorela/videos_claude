import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import * as D from '../diagnostico.mjs';
import * as An from '../analytics.mjs';

const base = fs.mkdtempSync(path.join(os.tmpdir(), 'diag-'));
const dir = path.join(base, 'analytics'), dirVideo = path.join(base, 'videoia');
test.after(() => fs.rmSync(base, { recursive: true, force: true }));

// uma análise de estrutura mínima, como a que o Analisar vídeo grava
function analise(id, { dur = 30, ate = 3, primeiroCorte = 1, cortesPorMin = 20, url = '' } = {}) {
  const a = { id, fonte: { tipo: 'meu', url, titulo: id }, dur, dinamica: { primeiroCorte, cortesPorMin, planoMedio: 60 / cortesPorMin, palavrasPorMin: 180, primeiraFala: 0 },
    cenas: [{ n: 1, inicio: 0, fim: ate, titulo: 'Gancho', funcao: 'promete', fala: 'abre', textoNaTela: 'OI' }, { n: 2, inicio: ate, fim: 12, titulo: 'Contexto', funcao: 'explica', fala: 'meio' }, { n: 3, inicio: 12, fim: dur, titulo: 'Fecho', funcao: 'chama', fala: 'fim' }],
    ia: { formato: 'talking head', gancho: { ate, fala: 'abre', formula: 'número' }, estrutura: [{ parte: 'Gancho', de: 0, ate }] } };
  fs.mkdirSync(path.join(dirVideo, id), { recursive: true });
  fs.writeFileSync(path.join(dirVideo, id, 'analise.json'), JSON.stringify(a));
  return a;
}
const post = (cod, m, extra = {}) => An.salvarPost({ fonte: 'api', formato: 'reel', data: '2026-11-0' + (1 + (cod.charCodeAt(1) % 8)), url: `https://www.instagram.com/reel/${cod}/`, legenda: 'Vídeo ' + cod, metricas: { alcance: 1000, ...m }, ...extra }, dir);

test('o link do post acha a análise do mesmo vídeo, no Instagram e no YouTube', () => {
  assert.equal(D.codigoDoLink('https://www.instagram.com/reel/DeQ5k57R21Z/?x=1'), 'DeQ5k57R21Z');
  assert.equal(D.codigoDoLink('https://www.instagram.com/pedro/p/Abc-_12/'), 'Abc-_12');
  assert.equal(D.codigoDoLink('https://youtube.com/shorts/wajoP_5Cpw8'), 'yt-wajoP_5Cpw8');
  assert.equal(D.codigoDoLink('nada'), null);
});

test('quedas: acha onde a curva perde mais gente por segundo e diz a cena', () => {
  const a = analise('Queda01');
  const q = D.quedas([{ seg: 0, pct: 100 }, { seg: 3, pct: 60 }, { seg: 12, pct: 51 }, { seg: 15, pct: 30 }, { seg: 30, pct: 24 }], a, 2);
  assert.deepEqual(q.map((x) => [x.de, x.ate, x.perda, x.cena.titulo]), [[0, 3, 40, 'Gancho'], [12, 15, 21, 'Fecho']]);
  assert.deepEqual(D.quedas([], a), []);
});

test('linhas separa os reels com estrutura dos que ainda faltam analisar; ligação à mão vale', () => {
  analise('AAAA1', { url: 'https://www.instagram.com/reel/AAAA1/' });
  post('AAAA1', { retencao3s: 0.8, tempoMedioSeg: 15, salvamentos: 30, compartilhamentos: 20 });
  post('SEMAN', { retencao3s: 0.5 });
  analise('local-fora-abc123');
  const fora = An.salvarPost({ fonte: 'manual', formato: 'reel', data: '2026-11-05', legenda: 'De fora', metricas: { retencao3s: 0.4, tempoMedioSeg: 6 }, analiseVideo: 'local-fora-abc123' }, dir);
  An.salvarPost({ fonte: 'api', formato: 'carrossel', data: '2026-11-05', url: 'https://www.instagram.com/p/CARR1/' }, dir);
  const { com, sem } = D.linhas({ dir, dirVideo });
  assert.deepEqual(com.map((x) => x.analise).sort(), ['AAAA1', 'local-fora-abc123']);
  assert.equal(sem.length, 1);                                  // o carrossel nem entra
  const l = com.find((x) => x.analise === 'AAAA1');
  assert.deepEqual([l.numeros.pctAssistido, l.numeros.envioSalvo, l.saidaMedia.titulo, l.estrutura.gancho.ate], [0.5, 0.05, 'Fecho', 3]);
  assert.equal(com.find((x) => x.post === fora.id).numeros.envioSalvo, null);   // sem alcance não inventa taxa
  // completar os números de um vídeo de fora
  const u = An.atualizarPost(fora.id, { metricas: { alcance: 500, salvamentos: 10, compartilhamentos: 5 } }, dir);
  assert.equal(u.metricas.retencao3s, 0.4); assert.equal(u.metricas.alcance, 500);
});

test('levantamento compara melhores × piores e só mostra fator com diferença de verdade', () => {
  for (const [cod, r, pc] of [['BBBB1', 0.82, 0.8], ['BBBB2', 0.78, 1.0], ['BBBB3', 0.45, 3.5], ['BBBB4', 0.4, 4]]) { analise(cod, { url: `https://www.instagram.com/reel/${cod}/`, primeiroCorte: pc }); post(cod, { retencao3s: r }); }
  const lev = D.levantamento(D.linhas({ dir, dirVideo }).com);
  const ret = lev.find((x) => x.medida === 'retencao3s');
  assert.ok(ret.n >= 4);
  const f = ret.fatores.find((x) => x.fator === 'primeiroCorte');
  assert.ok(f && f.melhores < f.piores && f.diferenca < 0);
  assert.ok(!ret.fatores.some((x) => x.fator === 'palavrasPorMin'));   // igual em todos: não aparece
  assert.equal(lev.find((x) => x.medida === 'envioSalvo').fatores.length, 0);
});

test('diagnosticar: manda estrutura e números à IA, descarta padrão sem dois vídeos e grava', () => {
  let visto = null;
  const com = D.linhas({ dir, dirVideo }).com, [a, b] = com;
  const rodar = ({ prompt, schema, aoTerminar }) => {
    visto = { prompt, schema };
    return aoTerminar({ resumo: 'r', funciona: [{ padrao: 'corte cedo', porque: 'p', evidencia: [{ video: a.post, numero: '82%' }, { video: b.post, numero: '78%' }] }, { padrao: 'um só', porque: 'p', evidencia: [{ video: a.post, numero: '1' }, { video: 'inventado', numero: '2' }] }],
      naoFunciona: [], retencao: [{ momento: '0 a 3 s', oQueAcontece: 'x', causaProvavel: 'y', correcao: 'z', evidencia: [{ video: b.post, numero: '-40 pp' }] }, { momento: 'meio', oQueAcontece: 'x', causaProvavel: 'y', correcao: 'z', evidencia: [{ video: 'inventado', numero: '?' }] }],
      regras: [{ regra: 'primeiro corte antes de 1,5 s', onde: 'ritmo' }], testes: [], limites: ['amostra pequena'] });
  };
  const doc = D.diagnosticar({ dir, dirVideo, rodar, perfil: 'loja', projeto: 'cliente' });
  assert.match(visto.prompt, /@loja/); assert.match(visto.prompt, /LEVANTAMENTO AUTOMÁTICO/); assert.match(visto.prompt, /"primeiroCorte"/);
  assert.deepEqual(doc.funciona.map((x) => x.padrao), ['corte cedo']);
  assert.equal(doc.descartados, 1);
  assert.equal(doc.retencao.length, 1);
  assert.equal(D.listar(dir)[0].id, doc.id);
  assert.equal(D.visao({ dir, dirVideo }).diagnosticos.length, 1);
});

test('com menos de três vídeos completos, recusa dizendo quantos faltam', () => {
  const vazio = path.join(base, 'vazio');
  assert.throws(() => D.diagnosticar({ dir: vazio, dirVideo, rodar: () => {} }), /faltam 3/);
});

test('guardarVideo aceita só vídeo e não sobrescreve', () => {
  const f = D.guardarVideo('Meu vídeo (1).MP4', Buffer.from('x'), dirVideo);
  assert.match(f, /_envios[\\/]Meu-video-1\.mp4$/);
  assert.match(D.guardarVideo('Meu vídeo (1).MP4', Buffer.from('y'), dirVideo), /Meu-video-1-2\.mp4$/);
  assert.throws(() => D.guardarVideo('x.exe', Buffer.from('x'), dirVideo), /inválido/);
  assert.throws(() => D.guardarVideo('x.mp4', Buffer.alloc(0), dirVideo), /vazio/);
});
