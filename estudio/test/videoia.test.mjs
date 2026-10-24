import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { duracaoDe, cortesDe, montarCenas, dinamica, promptAnalise, bancoGanchos, listarAnalisesVideo, SCHEMA_ANALISE } from '../videoia.mjs';
import { schemaEstrito } from '../claude.mjs';

test('lê duração e cortes do log do ffmpeg', () => {
  const log = 'Duration: 00:00:31.53, start: 0.000000\n[Parsed_showinfo_1] n:0 pts:123 pts_time:2.4 duration\n[Parsed_showinfo_1] n:1 pts:456 pts_time:5.05 duration';
  assert.equal(duracaoDe(log), 31.53);
  assert.deepEqual(cortesDe(log), [2.4, 5.05]);
  assert.equal(duracaoDe('nada'), null);
});

test('montarCenas: junta cortes colados, divide plano longo e limita a quantidade', () => {
  const c = montarCenas([1, 1.1, 3, 3.2, 3.3], 4);
  assert.deepEqual(c.map((x) => [x.inicio, x.fim]), [[0, 1], [1, 3], [3, 4]]);
  assert.ok(c.every((x, i) => x.n === i + 1 && x.quadro > x.inicio && x.quadro < x.fim));
  const longo = montarCenas([], 12);
  assert.equal(longo.length, 4);   // plano-sequência: uma cena a cada ~3 s
  assert.ok(longo.slice(1).every((x) => !x.corte));
  const muitos = montarCenas(Array.from({ length: 100 }, (_, i) => 0.5 + i * 0.5), 51, { max: 30 });
  assert.equal(muitos.length, 30);
  assert.equal(muitos[0].inicio, 0);
  assert.equal(muitos.at(-1).fim, 51);
});

test('dinamica: cortes por minuto, plano médio e palavras por minuto falado', () => {
  const d = dinamica({ cortes: [2, 4, 6], dur: 8, segmentos: [{ inicio: 0.5, fim: 2.5, texto: 'isso aqui é um teste' }, { inicio: 3, fim: 4, texto: 'de ritmo' }] });
  assert.equal(d.cortes, 3);
  assert.equal(d.cortesPorMin, 22.5);
  assert.equal(d.planoMedio, 2);
  assert.equal(d.primeiroCorte, 2);
  assert.equal(d.palavras, 7);
  assert.equal(d.palavrasPorMin, 140);
  assert.equal(d.primeiraFala, 0.5);
  assert.equal(d.fala, 38);
});

test('prompt leva os números medidos, a transcrição com tempos e a ordem das imagens', () => {
  const cenas = montarCenas([2], 4), din = dinamica({ cortes: [2], dur: 4, segmentos: [] });
  const p = promptAnalise({ meta: { dono: 'fulano', views: 1000 }, din, cenas, segmentos: [{ inicio: 0, fim: 1.5, texto: 'olha isso' }] });
  assert.match(p, /@fulano/);
  assert.match(p, /\[0\.0–1\.5 s\] olha isso/);
  assert.match(p, /cena 2: 2\.0–4\.0 s → imagem 2/);
  assert.match(p, /1 cortes \(15\/min\)/);
  // o esquema passa no modo estrito da OpenAI sem objeto livre
  const livres = [];
  (function w(o) { if (!o || typeof o !== 'object') return; if (o.type === 'object' && !o.properties) livres.push(o); Object.values(o).forEach(w); })(schemaEstrito(SCHEMA_ANALISE));
  assert.equal(livres.length, 0);
});

test('banco de ganchos junta aberturas e trechos de todos os vídeos, mais vistos primeiro', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'videoia-'));
  const grava = (id, views, gancho, hooks) => { fs.mkdirSync(path.join(dir, id)); fs.writeFileSync(path.join(dir, id, 'analise.json'), JSON.stringify({ id, fonte: { dono: id, views }, dur: 10, cenas: [], criadoEm: new Date().toISOString(), ia: { gancho: { ate: 2, fala: gancho, naTela: '', formula: 'F', porQueFunciona: 'p' }, hooks } })); };
  grava('aaa', 100, 'abre A', []);
  grava('bbb', 5000, 'abre B', [{ inicio: 5, fim: 7, trecho: 'trecho B', porque: 'p', comoUsar: 'c' }]);
  const b = bancoGanchos(dir);
  assert.deepEqual(b.map((x) => x.texto), ['abre B', 'trecho B', 'abre A']);
  assert.equal(b[1].tipo, 'trecho');
  assert.equal(listarAnalisesVideo(dir).length, 2);
});

test('reels das Referências: por perfil, os que mais passaram da mediana primeiro, marcando os já analisados', async () => {
  const { reelsDasReferencias } = await import('../videoia.mjs');
  const refDir = fs.mkdtempSync(path.join(os.tmpdir(), 'refs-')), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vi-'));
  fs.mkdirSync(path.join(refDir, 'perfis'));
  fs.writeFileSync(path.join(refDir, 'perfis', 'fulano.json'), JSON.stringify({ tipo: 'perfil', username: 'fulano', perfil: {}, reels: [
    { url: 'https://www.instagram.com/p/AAA111/', dono: 'fulano', views: 10, vezesMediana: 1 },
    { url: 'https://www.instagram.com/reel/BBB222/', dono: 'fulano', views: 900, vezesMediana: 9 },
  ] }));
  fs.mkdirSync(path.join(dir, 'BBB222')); fs.writeFileSync(path.join(dir, 'BBB222', 'analise.json'), '{}');
  const g = reelsDasReferencias(dir, refDir);
  assert.equal(g.length, 1);
  assert.equal(g[0].rotulo, '@fulano');
  assert.deepEqual(g[0].reels.map((r) => [r.codigo, r.analisado]), [['BBB222', true], ['AAA111', false]]);
});

test('moverAnalise: leva a análise, brainstorms, roteiros nascidos dela e comentários; o perfil só se pedir', async () => {
  const { moverAnalise, planoMover } = await import('../videoia.mjs');
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'mover-'));
  const dir = path.join(raiz, 'videoia'), refRaiz = path.join(raiz, 'ref'), dirRoteiros = path.join(raiz, 'roteiros');
  const w = (f, o) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(o)); };
  w(path.join(dir, 'ABC123', 'analise.json'), { id: 'ABC123', formato: 'carrossel', projeto: 'naturezaflores', fonte: { dono: 'fulano' }, slides: [{}], ia: { gancho: { texto: 'abre' } }, brainstorms: [{ projeto: 'naturezaflores', ideias: [] }] });
  w(path.join(dirRoteiros, '2026-10-22-um', 'roteiro.json'), { id: '2026-10-22-um', titulo: 'R1', ambiente: 'naturezaflores', origem: { videoia: 'ABC123' } });
  w(path.join(dirRoteiros, '2026-10-22-dois', 'roteiro.json'), { id: '2026-10-22-dois', titulo: 'R2', ambiente: 'naturezaflores' });
  w(path.join(refRaiz, 'naturezaflores', 'comentarios', 'ABC123.json'), {});
  w(path.join(refRaiz, 'naturezaflores', 'perfis', 'fulano.json'), {});
  const p = planoMover('ABC123', { dir, refRaiz, dirRoteiros });
  assert.equal(p.de, 'naturezaflores');
  assert.equal(p.ganchos, 1);
  assert.deepEqual(p.roteiros.map((r) => r.id), ['2026-10-22-um']);
  assert.ok(p.comentarios && p.perfil);
  const r = moverAnalise('ABC123', 'pedroborela', { dir, refRaiz, dirRoteiros });
  assert.deepEqual(r.roteiros, ['2026-10-22-um']);
  const a = JSON.parse(fs.readFileSync(path.join(dir, 'ABC123', 'analise.json'), 'utf8'));
  assert.equal(a.projeto, 'pedroborela');
  assert.equal(a.brainstorms[0].projeto, 'pedroborela');
  assert.equal(JSON.parse(fs.readFileSync(path.join(dirRoteiros, '2026-10-22-um', 'roteiro.json'), 'utf8')).ambiente, 'pedroborela');
  assert.equal(JSON.parse(fs.readFileSync(path.join(dirRoteiros, '2026-10-22-dois', 'roteiro.json'), 'utf8')).ambiente, 'naturezaflores');
  assert.ok(fs.existsSync(path.join(refRaiz, 'pedroborela', 'comentarios', 'ABC123.json')));
  assert.ok(fs.existsSync(path.join(refRaiz, 'naturezaflores', 'perfis', 'fulano.json')));   // perfil fica
  assert.equal(bancoGanchos(dir).find((g) => g.video === 'ABC123').projeto, 'pedroborela');
  assert.throws(() => moverAnalise('ABC123', 'pedroborela', { dir, refRaiz, dirRoteiros }), /já está/);
});
