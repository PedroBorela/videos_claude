import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

test('Referências troca métricas por formato e enfileira vários carrosséis selecionados', async () => {
  const eventos = {}, root = {
    innerHTML: '', contains: () => true,
    querySelector: (s) => s === '.rf-main' ? { scrollTop: 0 } : null,
  };
  const car = (id, curtidas) => ({ codigo: id, url: `https://www.instagram.com/p/${id}/`, tipoPost: 'carrossel', slides: [{ n: 1 }, { n: 2 }, { n: 3 }], data: '2026-11-01', dono: 'fulano', gancho: id, legenda: id, capa: 'https://cdn/capa.jpg', curtidas, comentarios: 5 });
  const ref = { tipo: 'perfil', username: 'fulano', perfil: { username: 'fulano', nome: 'Fulano', seguidores: 1000, posts: 30 }, reels: [{ url: 'https://www.instagram.com/reel/R1/', data: '2026-11-01', gancho: 'reel', legenda: 'reel', views: 500, curtidas: 10, comentarios: 1, duracao: 15, vezesMediana: 1 }], medianaViews: 500, atualizadoEm: '2026-11-01', carrosseis: [car('C1', 100), car('C2', 300)], carrosseisEm: '2026-11-01' };
  const respostas = {
    '/api/ref/projetos': [], '/api/ref/status': { conectado: false },
    '/api/ref/lista': { perfis: [{ username: 'fulano', reels: 1, carrosseis: 2, seguidores: 1000, medianaViews: 500 }], hashtags: [] },
    '/api/ref/analises': [], '/api/ref/base-analise': { total: 1, assinatura: 'x' },
    '/api/ref/carrosseis/modelos': [], '/api/ref/carrosseis/analisados': ['C1', 'C2'],
    '/api/ref/perfil/fulano': ref,
  };
  let enfileirados;
  const ambiente = {
    window: { VideoIA: { enfileirar: async (itens) => { enfileirados = itens; return { itens: [] }; } } },
    S: { view: 'referencias', amb: 'naturezaflores' }, C: { ambientes: { naturezaflores: { nome: 'Natureza em Flores' } } },
    location: { hash: '#/referencias/perfil:fulano' },
    document: { addEventListener: (nome, fn) => (eventos[nome] ||= []).push(fn), querySelector: () => null },
    lembrar: (chave, padrao) => chave === 'ref.formato' ? 'carrosseis' : padrao,
    guardar() {}, topo() {}, projetoRef: () => 'naturezaflores', comProjeto: (x) => x,
    Graf: { compacto: String, colunas: () => '<grafico>', barras: () => '<grafico>' },
    esc: String, ico: () => '', seletorIA: () => '', toast() {},
    fetch: async (url) => ({ ok: true, json: async () => respostas[url] }),
  };
  vm.runInNewContext(fs.readFileSync(new URL('../public/referencias.js', import.meta.url), 'utf8'), ambiente);
  await ambiente.window.Referencias.montar(root, 'perfil:fulano');
  assert.match(root.innerHTML, /Mediana de curtidas/);
  assert.match(root.innerHTML, /Slides × curtidas/);
  assert.doesNotMatch(root.innerHTML, /Views por reel/);

  const clicar = async (rf, dados = {}) => eventos.click.at(-1)({ target: { closest: (s) => s === '[data-rf]' ? { dataset: { rf, ...dados } } : null } });
  await clicar('fmt', { v: 'reels' });
  assert.match(root.innerHTML, /Mediana de views/);
  assert.match(root.innerHTML, /Views por reel/);
  assert.doesNotMatch(root.innerHTML, /Slides × curtidas/);
  await clicar('fmt', { v: 'carrosseis' });
  for (const id of ['C1', 'C2']) eventos.change[0]({ target: { checked: true, dataset: { rfCarSel: id }, matches: (s) => s === '[data-rf-car-sel]' } });
  assert.match(root.innerHTML, /Enfileirar selecionados \(2\)/);
  assert.match(root.innerHTML, /Iniciar molde editável \(2\)/);
  assert.match(root.innerHTML, /Reconstruir com Claude/);
  await clicar('fila-car-lote');
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(enfileirados.map((i) => i.url), ['https://www.instagram.com/p/C1/', 'https://www.instagram.com/p/C2/']);
});
