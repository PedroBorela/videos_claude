import test from 'node:test';
import assert from 'node:assert/strict';
import { promptEtapa, aplicarEtapa, usaSlides, novoRoteiro } from '../roteiros.mjs';
import { slidesMd } from '../oficina.mjs';
import { promptQuadro } from '../codex.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const base = (formato) => ({ id: '2026-10-21-x', titulo: 'X', briefing: { assunto: 'cache', ...(formato ? { formato } : {}) }, ganchos: [{ texto: 'g', formula: 'IG1', porque: 'p', objetivo: 'saves' }], ganchoEscolhido: 0, blocos: [], slides: [], legenda: '', cta: '', hashtags: [], conversa: [] });

test('formato escolhido na criação: o briefing não pergunta de novo; sem formato, pergunta', () => {
  assert.match(promptEtapa('briefing', base('story'), {}), /formato já está decidido: story; NÃO pergunte/);
  assert.match(promptEtapa('briefing', base(), {}), /formato \(reel, carrossel, imagem, story\)/);
});

test('story e post são escritos em slides, cada um com a sua tarefa', () => {
  assert.ok(usaSlides(base('story')) && usaSlides(base('imagem')) && usaSlides(base('carrossel')) && !usaSlides(base('reel')));
  assert.match(promptEtapa('roteiro', base('story'), {}), /sequência de stories \(3 a 7 telas/);
  assert.match(promptEtapa('roteiro', base('imagem'), {}), /arte de UM post de imagem/);
  assert.match(promptEtapa('roteiro', base('reel'), {}), /blocos curtos/);
});

test('post de imagem aceita uma arte só; reel continua pedindo pelo menos 2 blocos', () => {
  const r = aplicarEtapa(base('imagem'), 'roteiro', { titulo: '', blocos: [], slides: [{ titulo: 'A', texto: 'b', nota: 'c' }], legenda: 'L', cta: '', hashtags: [], mensagem: '' }, {});
  assert.equal(r.slides.length, 1);
  assert.throws(() => aplicarEtapa(base('reel'), 'roteiro', { titulo: '', blocos: [{ fala: 'a', naTela: '', seg: 2 }], slides: [], legenda: 'L', cta: '', hashtags: [], mensagem: '' }, {}), /incompleta/);
});

test('novoRoteiro só aceita os quatro formatos', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fmt-'));
  assert.equal(novoRoteiro({ assunto: 'a', formato: 'story' }, dir).briefing.formato, 'story');
  assert.equal(novoRoteiro({ assunto: 'b', formato: 'x; rm' }, dir).briefing.formato, undefined);
});

test('pedido de imagens: cada slide com o texto e a decisão sobre a imagem do ChatGPT', () => {
  const md = slidesMd({ tipo: 'carrossel', slides: [{ titulo: 'Um', texto: 'apoio', nota: 'cozinha' }, { titulo: 'Dois', texto: '', nota: '' }, { titulo: 'Três', texto: '', nota: '' }],
    quadros: [{ cena: 0, escolha: 'final', copia: 'quadros/slide01.png', extra: '' }, { cena: 1, escolha: 'codigo', copia: 'quadros/slide02.png', extra: 'mais escuro' }] }).join('\n');
  assert.match(md, /## Slides/);
  assert.match(md, /### Slide 1: \*\*usar como final\*\* `quadros\/slide01.png`/);
  assert.match(md, /### Slide 2: \*\*Claude em código\*\*, baseado em `quadros\/slide02.png`/);
  assert.match(md, /### Slide 3: \*\*só com os assets\*\*/);
  assert.match(md, /Ajuste pedido: mais escuro/);
  assert.match(slidesMd({ tipo: 'story', slides: [{ titulo: 'a' }] }).join('\n'), /## Telas do story/);
});

test('prompt da imagem final leva o texto exato e o tamanho do formato', () => {
  const p = promptQuadro({ entrega: 'imagens', tipo: 'carrossel', formato: '4:5', n: 2, total: 6, cena: { titulo: 'Cache é a bancada', texto: 'o que sai toda hora fica perto', nota: 'cozinha vista de cima' } });
  assert.match(p, /imagem final \(formato 4:5, 1080×1350\)/);
  assert.match(p, /o slide 2 de 6/);
  assert.match(p, /"Cache é a bancada"/);
  assert.match(promptQuadro({ cena: { tela: 'x' }, n: 1 }), /quadro-chave da cena 1/);   // vídeo continua igual
});

test('prompt da imagem numera as referências anexas e leva o "como usar os assets"', () => {
  const p = promptQuadro({ entrega: 'imagens', tipo: 'story', formato: '9:16', n: 1, total: 3, cena: { titulo: 'Oi' }, refs: 2, refsNomes: ['foto-loja.jpg', 'logo.png'], usoAssets: 'foto 1 de fundo, logo 2 no canto' });
  assert.match(p, /na ordem: 1 = foto-loja\.jpg; 2 = logo\.png/);
  assert.match(p, /Como usar as imagens anexas \(pedido do Pedro, siga à risca\): foto 1 de fundo, logo 2 no canto/);
  assert.doesNotMatch(promptQuadro({ entrega: 'imagens', tipo: 'story', n: 1, cena: { titulo: 'Oi' }, refs: 0, usoAssets: 'x' }), /Como usar/);   // sem anexo, o pedido não entra
});
