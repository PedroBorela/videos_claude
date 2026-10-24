import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { quadrosChave, validarCenas, gerarCenas, lerCenas, fontesDoFilme } from '../cenas.mjs';

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'cenas-'));
const escreve = (base, rel, conteudo = 'x') => { const f = path.join(base, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, conteudo); };

test('quadros-chave: usa sheet/bNN (tempo pelas batidas), stills e só extrai do vídeo o que falta', () => {
  const p = tmp();
  escreve(p, 'beats.json', JSON.stringify({ offset: 0, period: 0.5 }));
  ['b00.png', 'b02.png', 'b04.png'].forEach((n) => escreve(p, 'out/sheet/' + n));
  escreve(p, 'out/still_3.20.png');
  const extraidos = [];
  const q = quadrosChave(p, { dur: 6, raiz: p, extrair: (tempos) => { extraidos.push(...tempos); return tempos.map((t) => ({ t, arquivo: `out/estudio/cenas/q_${t}.jpg`, fonte: 'video' })); } });
  const deFonte = (f) => q.filter((x) => x.fonte === f).map((x) => x.t);
  assert.deepEqual(deFonte('sheet'), [0, 1, 2]);
  assert.deepEqual(deFonte('still'), [3.2]);
  assert.ok(extraidos.length > 0 && extraidos.every((t) => t >= 0 && t < 6));
  assert.ok(extraidos.every((t) => ![0, 1, 2, 3.2].some((u) => Math.abs(u - t) < 0.6)));   // não repete quadro que já existe
  assert.deepEqual(q.map((x) => x.t), [...q.map((x) => x.t)].sort((a, b) => a - b));
});

test('quadros-chave: com o cache do Ensaio, amostra cerca de 1 por segundo', () => {
  const p = tmp();
  escreve(p, 'estudio.json', JSON.stringify({ fps: 30 }));
  for (let i = 0; i < 150; i++) escreve(p, `out/estudio/quadros/f${String(i).padStart(5, '0')}.jpg`);
  const q = quadrosChave(p, { dur: 5, raiz: p, extrair: () => { throw new Error('não devia extrair'); } });
  assert.ok(q.length >= 5 && q.length <= 6);
  assert.equal(q[1].fonte, 'ensaio');
  assert.equal(q[1].t, 1);
});

test('validarCenas: ordena, prende ao tempo do vídeo, acerta sobreposição e recusa resposta vazia', () => {
  const c = validarCenas([
    { inicio: 4, fim: 9, titulo: 'C', oQueFaz: 'c', como: '', efeitos: [], som: '', quadro: 5 },
    { inicio: 0, fim: 2.5, titulo: 'A', oQueFaz: 'a', como: '', efeitos: [], som: '', quadro: 1 },
    { inicio: 2, fim: 4, titulo: 'B', oQueFaz: 'b', como: '', efeitos: [], som: '', quadro: 3 },
  ], 8);
  assert.deepEqual(c.map((x) => [x.titulo, x.inicio, x.fim]), [['A', 0, 2], ['B', 2, 4], ['C', 4, 8]]);
  assert.throws(() => validarCenas([], 8), /incompleta/);
});

test('fontes do filme: roteiro e scripts locais do index.html, sem node_modules nem CDN', () => {
  const p = tmp();
  escreve(p, 'index.html', '<script src="out/beats.js"></script><script src="film.js"></script><script src="https://cdn.x/lib.js"></script>');
  escreve(p, 'film.js', 'cena()');
  escreve(p, 'ROTEIRO.md', '# roteiro');
  const f = fontesDoFilme(p);
  assert.ok(f.includes('ROTEIRO.md') && f.includes('film.js'));
  assert.ok(!f.some((x) => /cdn|beats\.js/.test(x)));
});

test('gerarCenas: chama a IA com os quadros e o código, salva a estrutura validada no projeto', async () => {
  const raiz = tmp(), p = path.join(raiz, 'meu_reel');
  escreve(p, 'index.html', '<script src="film.js"></script>');
  escreve(p, 'film.js', 'x');
  escreve(p, 'out/still_1.00.png'); escreve(p, 'out/still_4.00.png');
  let pedido = null;
  const j = gerarCenas('meu_reel', {
    raiz, dur: 6, video: 'meu_reel/out/reel.mp4', extrair: (ts) => ts.map((t) => ({ t, arquivo: `meu_reel/q_${t}.jpg`, fonte: 'video' })),
    rodar: (o) => { pedido = o; return { estado: 'pronto', saida: o.aoTerminar({ resumo: 'r', cenas: [{ inicio: 0, fim: 3, titulo: 'Gancho', oQueFaz: 'abre', como: 'texto cinético', efeitos: ['kinetic'], som: 'hit no 0,5 s', quadro: 1 }, { inicio: 3, fim: 6, titulo: 'Fim', oQueFaz: 'CTA', como: '', efeitos: [], som: '', quadro: 4 }] }) }; },
  });
  assert.equal(j.estado, 'pronto');
  assert.equal(pedido.ferramentas, 'Read');
  assert.match(pedido.prompt, /meu_reel\/out\/still_1\.00\.png/);
  assert.match(pedido.prompt, /meu_reel\/film\.js/);
  const salvo = lerCenas('meu_reel', { raiz });
  assert.equal(salvo.cenas.length, 2);
  assert.equal(salvo.cenas[0].titulo, 'Gancho');
  assert.ok(salvo.quadros.length >= 2);
  assert.ok(fs.existsSync(path.join(p, 'estudio-cenas.json')));
});
