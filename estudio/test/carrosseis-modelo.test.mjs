import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { carrosseisAnalisados, criarModeloCarrosselLocal, criarVisualLocal, duplicarModeloCarrossel, gerarModeloCarrossel, gerarVisualModeloExistente, guardarAssetModelo, listarModelosCarrossel, salvarModeloVisual, SCHEMA_MODELO_CARROSSEL } from '../carrosseis-modelo.mjs';
import { schemaEstrito } from '../claude.mjs';

function dados() {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'molde-car-'));
  const refDir = path.join(raiz, 'referencias', 'naturezaflores'), dirVideo = path.join(raiz, 'videoia');
  const gravar = (f, v) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(v)); };
  const carrosseis = ['C1', 'C2', 'C3'].map((id) => ({ codigo: id, url: `https://www.instagram.com/p/${id}/`, slides: [{ n: 1 }, { n: 2 }, { n: 3 }], curtidas: 100 }));
  gravar(path.join(refDir, 'perfis', 'fulano.json'), { tipo: 'perfil', username: 'fulano', perfil: {}, reels: [], carrosseis });
  for (const c of carrosseis) gravar(path.join(dirVideo, c.codigo, 'analise.json'), {
    id: c.codigo, formato: 'carrossel', projeto: 'naturezaflores', fonte: { url: c.url, curtidas: 100 },
    slides: [{ n: 1, arquivo: `estudio/videoia/${c.codigo}/slides/s01.jpg`, papel: 'gancho', texto: 'Pergunta', layout: 'texto no topo', composicao: { fundo: 'azul', textos: [{ conteudo: 'Pergunta', posicao: 'topo', estilo: 'grande' }], midias: [], hierarquia: 'texto primeiro' } },
      { n: 2, arquivo: `estudio/videoia/${c.codigo}/slides/s02.jpg`, papel: 'desenvolvimento', texto: 'Resposta', layout: 'foto no centro' }, { n: 3, arquivo: `estudio/videoia/${c.codigo}/slides/s03.jpg`, papel: 'cta', texto: 'Salve' }],
    ia: { formato: 'tutorial', arco: [], padroes: [] },
  });
  return { refDir, dirVideo, projeto: 'naturezaflores', gravar };
}

test('molde usa apenas carrosséis analisados do projeto e grava estrutura reutilizável', () => {
  const d = dados();
  let prompt;
  const visual = { slides: [1, 2, 3].map((n) => ({ n, papel: 'desenvolvimento', fundo: { cor: '#111111', gradiente: '#222222', luz: '#ffffff', imagem: n === 1 }, elementos: [
    { tipo: 'forma', rotulo: 'Cartão', x: 40, y: 600, w: 1000, h: 650, preencher: '#000000', raio: 35, sombra: { cor: '#000000', blur: 20, x: 0, y: 10 } },
    { tipo: 'texto', rotulo: 'Título', x: 90, y: 700, w: 900, h: 200, texto: 'Pergunta', cor: '#ffffff', fonte: 'Impact', tamanho: 90, peso: 700 },
  ] })) };
  const saida = { resumo: 'Dois tutoriais', estruturas: [{ nome: 'Tutorial', quandoUsar: 'Ensinar', fontes: ['C1', 'C2'], slides: [
    { etapa: 'Capa', papel: 'gancho', fundo: 'cor sólida', texto: '[Pergunta]', midia: 'nenhuma', posicao: 'topo', ligacao: 'abre dúvida' },
    { etapa: 'Resposta', papel: 'payoff', fundo: 'cor sólida', texto: '[Solução]', midia: 'foto', posicao: 'centro', ligacao: 'CTA' },
  ], variacoes: ['Trocar a foto'] }], limites: ['Sem salvamentos públicos'], visual };
  const rodar = (o) => { prompt = o.prompt; return { estado: 'pronto', saida: o.aoTerminar(saida) }; };
  const j = gerarModeloCarrossel({ ...d, codigos: ['C1', 'C2'], rodar });
  assert.deepEqual(carrosseisAnalisados(d), ['C1', 'C2', 'C3']);
  assert.match(prompt, /"composicao"/);
  assert.match(prompt, /"C1"/);
  assert.equal(j.saida.estruturas[0].slides[0].fundo, 'cor sólida');
  assert.equal(j.saida.visual.slides[0].elementos[1].rotulo, 'Título');
  assert.equal(j.saida.visual.slides[0].referencia, 'estudio/videoia/C1/slides/s01.jpg');
  assert.equal(j.saida.visual.slides[0].fundo.arquivo, '');
  assert.deepEqual(listarModelosCarrossel(d.refDir).map((m) => m.id), [j.saida.id]);
  assert.deepEqual(schemaEstrito(SCHEMA_MODELO_CARROSSEL).required.sort(), ['estruturas', 'limites', 'resumo', 'visual']);
  const upload = guardarAssetModelo(d.refDir, j.saida.id, Buffer.from([0xff, 0xd8, 0xff, 0, 0]));
  assert.match(upload.arquivo, /\.jpg$/);
  const editado = structuredClone(j.saida.visual);
  editado.slides[0].fundo.arquivo = upload.arquivo;
  editado.slides[0].elementos[1].texto = 'Outro assunto';
  const salvo = salvarModeloVisual(d.refDir, j.saida.id, editado);
  assert.equal(salvo.visual.slides[0].elementos[1].texto, 'Outro assunto');
  assert.equal(salvo.visual.slides[0].fundo.arquivo, upload.arquivo);
  const copia = duplicarModeloCarrossel(d.refDir, j.saida.id);
  assert.notEqual(copia.id, j.saida.id);
  assert.equal(copia.visual.slides[0].fundo.arquivo, upload.arquivo);
  assert.equal(salvarModeloVisual(d.refDir, copia.id, copia.visual).visual.slides[0].fundo.arquivo, upload.arquivo);
});

test('molde recusa uma seleção insuficiente, outra referência e análise de outro projeto', () => {
  const d = dados(), rodar = () => { throw new Error('não deveria chamar a IA'); };
  assert.throws(() => gerarModeloCarrossel({ ...d, codigos: [], rodar }), /1 a 8/);
  assert.throws(() => gerarModeloCarrossel({ ...d, codigos: ['C1', 'X'], rodar }), /não pertence/);
  const f = path.join(d.dirVideo, 'C2', 'analise.json'), a = JSON.parse(fs.readFileSync(f));
  d.gravar(f, { ...a, projeto: 'outro' });
  assert.deepEqual(carrosseisAnalisados(d), ['C1', 'C3']);
  assert.throws(() => gerarModeloCarrossel({ ...d, codigos: ['C1', 'C2'], rodar }), /neste projeto/);
});

test('molde descritivo antigo pode ganhar camadas visuais sem perder suas notas', () => {
  const d = dados(), id = 'molde-antigo';
  d.gravar(path.join(d.refDir, 'modelos-carrossel', id + '.json'), { id, projeto: d.projeto, codigos: ['C1'], resumo: 'Notas existentes', estruturas: [] });
  const visual = { slides: [1, 2, 3].map((n) => ({ n, papel: 'contexto', fundo: { cor: '#111111', gradiente: '#111111', luz: '#000000', imagem: false }, elementos: [] })) };
  const j = gerarVisualModeloExistente({ ...d, id, rodar: (o) => ({ estado: 'pronto', saida: o.aoTerminar(visual) }) });
  assert.equal(j.saida.resumo, 'Notas existentes');
  assert.equal(j.saida.visual.slides.length, 3);
  assert.equal(listarModelosCarrossel(d.refDir)[0].visual.slides.length, 3);
});

test('edição visual local inicia os slides sem enviar arquivos a um modelo externo', () => {
  const d = dados();
  const m = criarModeloCarrosselLocal({ ...d, codigos: ['C1', 'C2'] });
  assert.equal(m.modelo, 'local');
  assert.deepEqual(m.codigos, ['C1', 'C2']);
  assert.equal(m.visual.slides.length, 3);
  assert.equal(m.visual.slides[0].referencia, 'estudio/videoia/C1/slides/s01.jpg');
  assert.equal(m.visual.slides[0].fundo.imagem, true);
  assert.ok(m.visual.slides[0].elementos.some((e) => e.tipo === 'texto'));
  assert.throws(() => criarModeloCarrosselLocal({ ...d, codigos: ['X'] }), /não pertence/);
  const id = 'molde-manual';
  d.gravar(path.join(d.refDir, 'modelos-carrossel', id + '.json'), { id, projeto: d.projeto, codigos: ['C1'], resumo: 'Nota salva', estruturas: [] });
  const convertido = criarVisualLocal({ ...d, id });
  assert.equal(convertido.resumo, 'Nota salva');
  assert.equal(convertido.visual.slides.length, 3);
});
