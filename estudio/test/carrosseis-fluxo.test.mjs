import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { gerarCopy, gerarImagem, lerNoticiasRss, pesquisarNoticias, SCHEMA_COPY } from '../carrosseis.mjs';
import { listarModelosCarrossel, criarCarrosselDoModelo, guardarAssetModelo, definirImagemCarrossel, salvarModeloVisual } from '../carrosseis-modelo.mjs';
import { schemaEstrito } from '../claude.mjs';

function base() {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'car-fluxo-'));
  const dir = path.join(raiz, 'pedroborela');
  const arq = path.join(dir, 'modelos-carrossel', 'modelo-base.json');
  fs.mkdirSync(path.dirname(arq), { recursive: true });
  fs.writeFileSync(arq, JSON.stringify({ id: 'modelo-base', projeto: 'pedroborela', criadoEm: '2026-01-01', resumo: 'Teste', visual: {
    largura: 1080, altura: 1350, slides: [1, 2].map((n) => ({ n, papel: n === 1 ? 'capa' : 'explicação', referencia: '',
      fundo: { cor: '#111111', gradiente: '#111111', luz: '#000000', imagem: n === 1, arquivo: '' }, elementos: [
        { id: 'titulo', tipo: 'texto', rotulo: 'Título', x: 20, y: 100, w: 800, h: 200, texto: 'Antigo', cor: '#ffffff' },
        { id: 'marca', tipo: 'texto', rotulo: 'Nome da conta', x: 20, y: 20, w: 300, h: 50, texto: 'Minha marca', cor: '#ffffff' },
      ] })) } }));
  return dir;
}

test('copy cria carrossel sem mudar o modelo, preserva marca e guarda fontes', () => {
  const dir = base();
  const resposta = { titulo: 'Assunto novo', slides: [1, 2].map((n) => ({ n, textos: [
    { id: 'titulo', texto: 'Novo ' + n }, { id: 'marca', texto: 'Marca inventada' },
  ], promptImagem: n === 1 ? 'Foto editorial' : '' })) };
  const rodar = (o) => ({ estado: 'pronto', saida: o.aoTerminar(resposta) });
  const j = gerarCopy({ dir, id: 'modelo-base', assunto: 'Teste', noticias: [{ titulo: 'Fonte', url: 'https://example.org/a', data: '2026-11-17' }], rodar });
  assert.equal(j.saida.tipo, 'carrossel');
  assert.equal(j.saida.visual.slides[0].elementos[0].texto, 'Novo 1');
  assert.equal(j.saida.visual.slides[0].elementos[1].texto, 'Minha marca');
  assert.equal(j.saida.promptImagens[0], 'Foto editorial');
  assert.equal(j.saida.fontesConteudo[0].url, 'https://example.org/a');
  assert.equal(listarModelosCarrossel(dir).find((m) => m.id === 'modelo-base').visual.slides[0].elementos[0].texto, 'Antigo');
  assert.deepEqual(schemaEstrito(SCHEMA_COPY).required.sort(), ['slides', 'titulo']);
});

test('copy pode reescrever um carrossel existente e detecta edição simultânea', () => {
  const dir = base(), copia = criarCarrosselDoModelo(dir, 'modelo-base');
  const resposta = { titulo: 'Revisão', slides: [1, 2].map((n) => ({ n, textos: [{ id: 'titulo', texto: 'Revisado' }, { id: 'marca', texto: 'Minha marca' }], promptImagem: '' })) };
  const rodar = (o) => ({ estado: 'pronto', saida: o.aoTerminar(resposta) });
  assert.equal(gerarCopy({ dir, id: copia.id, instrucao: 'Atualize', rodar }).saida.id, copia.id);
  assert.throws(() => gerarCopy({ dir, id: copia.id, instrucao: 'Atualize', rodar: (o) => {
    const f = path.join(dir, 'modelos-carrossel', copia.id + '.json'), m = JSON.parse(fs.readFileSync(f));
    m.visual.slides[0].elementos[0].texto = 'Edição manual'; fs.writeFileSync(f, JSON.stringify(m));
    return o.aoTerminar(resposta);
  } }), /enquanto a IA trabalhava/);
});

test('análise de vídeo fornece falas e cenas para a adaptação', () => {
  const dir = base(), dirVideo = path.join(path.dirname(dir), 'videoia'), p = path.join(dirVideo, 'VIDEO1', 'analise.json');
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, JSON.stringify({ id: 'VIDEO1', projeto: 'pedroborela', formato: 'reel', fonte: { legenda: 'Legenda original' },
    cenas: [{ fala: 'Uma explicação importante', funcao: 'contexto', textoNaTela: 'Dado' }],
    transcricao: { segmentos: [{ texto: 'Uma explicação importante' }] }, ia: { resumo: 'Resumo' } }));
  let prompt = '';
  gerarCopy({ dir, id: 'modelo-base', analise: 'VIDEO1', dirVideo, rodar: (o) => { prompt = o.prompt; return { estado: 'rodando' }; } });
  assert.match(prompt, /Uma explicação importante/);
  assert.match(prompt, /Legenda original/);
});

test('pesquisa retorna fontes selecionáveis e valida tema', async () => {
  const agora = Date.parse('2026-11-18T12:00:00Z');
  const rss = `<rss><channel><item><title>Not&#237;cia sobre tecnologia</title><link>https://example.org/noticia</link><description>Resumo &amp; contexto</description><pubDate>Tue, 17 Nov 2026 18:08:00 GMT</pubDate><source>Exemplo</source></item></channel></rss>`;
  const urls = [];
  const buscar = async (u) => { urls.push(String(u)); return String(u).includes('bing.com') ? { ok: false, status: 429 } : { ok: true, text: async () => rss }; };
  const r = await pesquisarNoticias('inteligência artificial', { buscar, agora });
  assert.ok(urls.some((u) => u.includes('bing.com')) && urls.some((u) => u.includes('news.google.com')));
  assert.equal(r.length, 1);
  assert.equal(r[0].url, 'https://example.org/noticia');
  assert.equal(r[0].titulo, 'Notícia sobre tecnologia');
  assert.equal(r[0].resumo, 'Resumo & contexto');
  await assert.rejects(() => pesquisarNoticias('a', { buscar }), /escreva o tema/);
  await assert.rejects(() => pesquisarNoticias('tecnologia', { buscar: async () => ({ ok: false, status: 429 }), agora }), /indisponíveis/);
});

test('feed do Bing usa link direto da notícia e ignora item antigo', () => {
  const agora = Date.parse('2026-11-18T12:00:00Z');
  const rss = `<rss><channel><item><title>Ataques hackers seguir&#227;o em alta</title><link>http://www.bing.com/news/apiclick.aspx?url=https%3A%2F%2Fvalor.globo.com%2Fnoticia&amp;x=1</link><description>Especialistas avaliam os riscos.</description><pubDate>Tue, 17 Nov 2026 18:08:00 GMT</pubDate><News:Source>Valor Econ&#244;mico</News:Source></item><item><title>Antiga</title><link>https://example.org/antiga</link><pubDate>Tue, 01 Jan 2020 12:00:00 GMT</pubDate></item></channel></rss>`;
  const r = lerNoticiasRss(rss, 'Bing', agora);
  assert.equal(r.length, 1);
  assert.equal(r[0].url, 'https://valor.globo.com/noticia');
  assert.equal(r[0].fonte, 'Valor Econômico');
});

test('imagem gerada ou escolhida entra na cópia e mantém zoom e foco editáveis', () => {
  const dir = base(), copia = criarCarrosselDoModelo(dir, 'modelo-base');
  const asset = guardarAssetModelo(dir, copia.id, Buffer.from([0xff, 0xd8, 0xff, 0, 0]));
  const comImagem = definirImagemCarrossel(dir, copia.id, 0, 'fundo', asset.arquivo);
  assert.equal(comImagem.visual.slides[0].fundo.arquivo, asset.arquivo);
  const visual = structuredClone(comImagem.visual);
  Object.assign(visual.slides[0].fundo, { zoom: 1.6, focoX: .2, focoY: .8 });
  const salvo = salvarModeloVisual(dir, copia.id, visual);
  assert.equal(salvo.visual.slides[0].fundo.zoom, 1.6);
  assert.equal(salvo.visual.slides[0].fundo.focoX, .2);
  assert.equal(salvo.visual.slides[0].fundo.focoY, .8);
  assert.equal(listarModelosCarrossel(dir).find((m) => m.id === 'modelo-base').visual.slides[0].fundo.arquivo, '');
});

test('pipeline de geração guarda a imagem no slide sem escrever texto na arte', () => {
  const dir = base(), copia = criarCarrosselDoModelo(dir, 'modelo-base');
  const f = path.join(path.dirname(dir), 'gerada.jpg'); fs.writeFileSync(f, Buffer.from([0xff, 0xd8, 0xff, 0, 0]));
  let prompt = '';
  const j = gerarImagem({ dir, id: copia.id, slide: 0, alvo: 'fundo', refs: ['logo.png'], modeloIA: 'gpt-6-sol', gerarQuadroFn: (o) => {
    prompt = o.prompt; return { estado: 'pronto', saida: o.aoGerar(f) };
  } });
  assert.match(prompt, /Não inclua nenhuma palavra/);
  assert.equal(j.saida.visual, undefined);
  assert.match(j.saida.carrossel.visual.slides[0].fundo.arquivo, /\.jpg$/);
  assert.equal(j.saida.carrossel.visual.slides[0].elementos[0].texto, 'Antigo');
});
