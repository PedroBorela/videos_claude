import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { subir } from './servidor.mjs';

const S = await subir(4413);
test.after(() => S.parar());

test('aba lista modelos do projeto e cria cópia editável sem alterar o modelo', async () => {
  const pasta = path.join(S.dados, 'referencias', 'pedroborela', 'modelos-carrossel');
  fs.mkdirSync(pasta, { recursive: true });
  const m = { id: 'modelo123', projeto: 'pedroborela', codigos: [], criadoEm: new Date().toISOString(), visual: {
    largura: 1080, altura: 1350, slides: [1, 2].map((n) => ({ n, papel: 'slide', referencia: '', fundo: { cor: '#111111', gradiente: '#111111', luz: '#000000', imagem: false, arquivo: '' }, elementos: [] })),
  } };
  fs.writeFileSync(path.join(pasta, 'modelo123.json'), JSON.stringify(m));
  const lista = await S.api('/api/carrosseis?amb=pedroborela');
  assert.equal(lista.status, 200);
  assert.equal(lista.corpo[0].id, m.id);
  const copia = await S.api('/api/carrosseis/criar?amb=pedroborela', 'POST', { modelo: m.id, titulo: 'Meu carrossel' });
  assert.equal(copia.status, 200);
  assert.equal(copia.corpo.tipo, 'carrossel');
  assert.equal(copia.corpo.origemMolde, m.id);
  assert.equal(copia.corpo.titulo, 'Meu carrossel');
  assert.equal((await S.api('/api/carrosseis?amb=pedroborela')).corpo.length, 2);
  assert.equal(JSON.parse(fs.readFileSync(path.join(pasta, 'modelo123.json'))).tipo, undefined);
  assert.equal((await S.api('/api/carrosseis/asset?amb=pedroborela', 'POST', { id: copia.corpo.id, slide: 0, alvo: 'fundo', arquivo: '../fora.png' })).status, 400);
});
