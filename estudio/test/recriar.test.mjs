import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { falaPorCena, promptRecriar, normalizarRecriacao, aplicarEdicao, agruparCenas, paraCriador, recriar, salvarRecriacao, recriacaoParaCriador, catalogoTexto, SCHEMA_RECRIAR } from '../recriar.mjs';
import { lerAnaliseVideo } from '../videoia.mjs';
import { schemaEstrito } from '../claude.mjs';

const cena = (n, inicio, fim, extra = {}) => ({ n, inicio, fim, corte: true, quadro: (inicio + fim) / 2, arquivo: `estudio/videoia/XYZ123/quadros/c0${n}.jpg`, titulo: `C${n}`, naTela: `tela ${n}`, textoNaTela: '', funcao: '', tecnica: `técnica ${n}`, ...extra });
const analise = () => ({
  id: 'XYZ123', projeto: 'pedroborela', dur: 8, fonte: { dono: 'fulano', url: 'https://www.instagram.com/reel/XYZ123/', views: 1000 },
  dinamica: { cortes: 3, cortesPorMin: 22.5 },
  transcricao: { idioma: 'en', segmentos: [{ inicio: 0, fim: 3.5, texto: 'I never opened my saved folders.' }, { inicio: 4.2, fim: 6, texto: 'So I fixed it.' }] },
  cenas: [cena(1, 0, 2, { textoNaTela: 'saved' }), cena(2, 2, 4), cena(3, 4, 6), cena(4, 6, 8)],
  ia: { resumo: 'r', estrutura: [{ parte: 'Gancho', de: 0, ate: 4, oQueFaz: 'a' }, { parte: 'Virada', de: 4, ate: 8, oQueFaz: 'b' }] },
});
const cat = { efeitos: [{ id: 'kinetic-type' }, { id: 'crt-vhs' }], libs: [{ id: 'gsap' }], familias: [{ id: 'threejs' }], estilos: [{ id: 'swiss-motion' }], sons: [{ id: 'whoosh-1' }], assets: [{ path: 'marca/logo.png' }] };
const resposta = () => ({
  titulo: 'Minhas pastas salvas', resumo: 'Abri as 40 pastas.', legenda: 'L', cta: 'Salve', riscos: ['marca Muse'], perguntas: [], estilo: 'swiss-motion', trilha: 'boombap', sfx: ['whoosh-1', 'nao-existe'],
  precisa: [{ item: 'gravar a fala', quem: 'voce', tipo: 'gravar' }],
  cenas: [
    { n: 1, titulo: 'Gancho', fala: 'Eu nunca abri as minhas pastas salvas.', textoNaTela: 'salvos', naTela: 'cartões', transicao: 'corte',
      codigo: [{ tecnica: 'tipografia cinética', tipo: 'efeito', id: 'kinetic-type', comoFazer: 'x' }, { tecnica: 'timeline', tipo: 'lib', id: 'gsap', comoFazer: 'y' }, { tecnica: 'blur', tipo: 'efeito', id: 'inventado', comoFazer: 'z' }],
      assets: [{ descricao: 'logo', acao: 'usar', caminho: 'marca/logo.png' }, { descricao: 'foto', acao: 'usar', caminho: 'nao/existe.png' }, { descricao: 'eu falando', acao: 'gravar' }] },
    { n: 2, titulo: 'Cont.', fala: '', textoNaTela: '', naTela: 'perfil', transicao: '', codigo: [], assets: [] },
    { n: 3, titulo: 'Virada', fala: 'Então eu resolvi.', textoNaTela: '', naTela: 'app', transicao: '', codigo: [{ tecnica: 'glitch', tipo: 'efeito', id: 'crt-vhs', comoFazer: '' }, { tecnica: 'blob', tipo: 'criar', id: 'algo', comoFazer: 'do zero' }], assets: [{ descricao: 'print do app', acao: 'capturar' }] },
  ],
});

test('falaPorCena: cada frase fica uma vez só, na cena em que começa', () => {
  const a = analise();
  assert.deepEqual(falaPorCena(a.cenas, a.transcricao.segmentos), ['I never opened my saved folders.', '', 'So I fixed it.', '']);
});

test('prompt pede tradução quando a fala não é em português e leva cenas, fala original e catálogo', () => {
  const a = analise();
  const p = promptRecriar(a, { voz: { quem: 'o Pedro', regras: 'VOZ' }, catalogo: catalogoTexto({ ...cat, efeitos: [{ id: 'kinetic-type', nome: 'K', cat: 'texto', pronto: true, faz: 'f' }], libs: [], familias: [], estilos: [], sons: [], assets: [] }), observacao: 'trocar o app por um genérico' });
  assert.match(p, /idioma "en"|em "en"/);
  assert.match(p, /traduza para português do Brasil/);
  assert.match(p, /cena 1: 0\.0–2\.0 s · C1 .* fala original: "I never opened my saved folders\."/);
  assert.match(p, /cena 2: .*\(nenhuma frase começa aqui\)/);
  assert.match(p, /kinetic-type · K · texto · feito, código pronto/);
  assert.match(p, /Observação do Pedro: trocar o app/);
  const pt = promptRecriar({ ...a, transcricao: { ...a.transcricao, idioma: 'pt' } }, { voz: { quem: 'o Pedro', regras: '' } });
  assert.doesNotMatch(pt, /traduza/);
  // o esquema passa no modo estrito da OpenAI sem objeto livre
  const livres = [];
  (function w(o) { if (!o || typeof o !== 'object') return; if (o.type === 'object' && !o.properties) livres.push(o); Object.values(o).forEach(w); })(schemaEstrito(SCHEMA_RECRIAR));
  assert.equal(livres.length, 0);
});

test('normalizar: tempos da análise, ids fora do catálogo viram "criar", "usar" sem caminho vira "obter", cena esquecida volta', () => {
  const r = normalizarRecriacao(analise(), resposta(), cat);
  assert.equal(r.cenas.length, 4);
  assert.deepEqual(r.cenas.map((c) => [c.n, c.inicio, c.fim]), [[1, 0, 2], [2, 2, 4], [3, 4, 6], [4, 6, 8]]);
  assert.equal(r.cenas[0].quadro, 'estudio/videoia/XYZ123/quadros/c01.jpg');
  assert.equal(r.cenas[0].original.fala, 'I never opened my saved folders.');
  assert.deepEqual(r.cenas[0].codigo.map((x) => [x.tipo, x.id]), [['efeito', 'kinetic-type'], ['lib', 'gsap'], ['criar', '']]);
  assert.equal(r.cenas[0].codigo[2].sugerido, 'efeito:inventado');
  assert.deepEqual(r.cenas[0].assets.map((x) => [x.acao, x.caminho]), [['usar', 'marca/logo.png'], ['obter', undefined], ['gravar', undefined]]);
  assert.deepEqual(r.cenas[2].codigo.map((x) => [x.tipo, x.id]), [['efeito', 'crt-vhs'], ['criar', '']]);
  // a IA não mandou a cena 4: volta com a fala original e marcada
  assert.equal(r.cenas[3].semIA, true);
  assert.equal(r.cenas[3].naTela, 'tela 4');
  assert.equal(r.traduzido, true);
  assert.deepEqual(r.sfx, ['whoosh-1']);
  assert.equal(r.estilo, 'swiss-motion');
  assert.equal(r.trilha, 'boombap');
});

test('editar: muda texto e ações, mantém os tempos e só tira técnicas (não inventa)', () => {
  const r = normalizarRecriacao(analise(), resposta(), cat);
  const e = aplicarEdicao(r, { titulo: 'Novo', cenas: [{ n: 1, fala: 'Fala nova', inicio: 99, codigo: [r.cenas[0].codigo[1], { tecnica: 'x', tipo: 'efeito', id: 'crt-vhs' }], assets: [{ descricao: 'logo', acao: 'usar' }, { descricao: 'foto', acao: 'gravar' }] }] });
  assert.equal(e.titulo, 'Novo');
  assert.equal(e.cenas[0].fala, 'Fala nova');
  assert.equal(e.cenas[0].inicio, 0);
  assert.deepEqual(e.cenas[0].codigo.map((x) => x.id), ['gsap']);
  assert.deepEqual(e.cenas[0].assets.map((x) => x.acao), ['criar', 'gravar']);   // "usar" sem caminho não passa
  assert.equal(e.cenas[1], r.cenas[1]);
});

test('agruparCenas: pelas partes da estrutura quando cabem, senão em grupos iguais', () => {
  const a = analise();
  assert.deepEqual(agruparCenas(a.cenas, 10, a.ia.estrutura).map((g) => [g.parte, g.cenas.map((c) => c.n)]), [['Gancho', [1, 2]], ['Virada', [3, 4]]]);
  assert.deepEqual(agruparCenas(a.cenas, 2, []).map((g) => g.cenas.map((c) => c.n)), [[1, 2], [3, 4]]);
  const muitas = Array.from({ length: 23 }, (_, i) => cena(i + 1, i, i + 1));
  const g = agruparCenas(muitas, 10, []);
  assert.equal(g.length, 10);
  assert.equal(g.flatMap((x) => x.cenas).length, 23);
});

test('para o Criador como reel: uma fala por cena com os tempos, efeitos e assets do catálogo e o plano no formato do Criador', () => {
  const a = analise(), rec = { id: 'r1', modelo: 'gpt-6-sol', ...normalizarRecriacao(a, resposta(), cat) };
  const k = paraCriador(rec, a, { tipo: 'reel' });
  assert.equal(k.entrega, 'video');
  assert.equal(k.formato, '9:16');
  assert.equal(k.duracao, 8);
  assert.deepEqual(k.roteiro.blocos.map((b) => [b.tempo, b.fala]), [['0:00–0:02', 'Eu nunca abri as minhas pastas salvas.'], ['0:02–0:04', ''], ['0:04–0:06', 'Então eu resolvi.'], ['0:06–0:08', '']]);
  assert.match(k.roteiro.blocos[0].tela, /“salvos” · cartões/);
  assert.equal(k.roteiro.palavras, 10);
  assert.deepEqual(k.efeitos, ['kinetic-type', 'crt-vhs']);
  assert.deepEqual(k.assets, ['marca/logo.png']);
  assert.deepEqual(k.sons, ['whoosh-1']);
  const P = k.plano.plano;
  assert.deepEqual(P.falas.map((f) => [f.inicio, f.fim]), [[0, 2], [4, 6]]);
  assert.equal(P.cenas.length, 4);
  assert.deepEqual(P.cenas[0].efeitos, ['kinetic-type']);
  assert.match(P.cenas[0].naTela, /lib gsap: timeline/);
  assert.match(P.cenas[2].naTela, /criar: blob — do zero/);
  assert.equal(P.cenas[0].assets[2].acao, 'gravar');
  assert.match(k.brief, /Recriação de @fulano/);
  assert.match(k.brief, /estudio\/videoia\/XYZ123\/analise\.json/);
  assert.deepEqual(k.origem, { videoia: 'XYZ123', recriacao: 'r1' });
  assert.equal(paraCriador(rec, a, { tipo: 'story' }).entrega, 'video');
});

test('para o Criador como carrossel ou post: cenas viram slides', () => {
  const a = analise(), rec = normalizarRecriacao(a, resposta(), cat);
  const c = paraCriador(rec, a, { tipo: 'carrossel' });
  assert.equal(c.entrega, 'imagens');
  assert.equal(c.formato, '4:5');
  assert.equal(c.plano, null);
  assert.equal(c.slides.length, 2);   // as duas partes da estrutura
  assert.equal(c.slides[0].titulo, 'salvos');
  assert.equal(c.slides[0].texto, 'Eu nunca abri as minhas pastas salvas.');
  assert.match(c.slides[0].nota, /cartões · perfil/);
  assert.match(c.slides[0].nota, /Assets: usar: logo \(marca\/logo\.png\)/);
  assert.equal(c.slides[1].titulo, 'Então eu resolvi.');
  assert.match(c.brief, /Precisa:\n- Pedro · gravar: gravar a fala/);
  const p = paraCriador(rec, a, { tipo: 'post' });
  assert.equal(p.slides.length, 1);
  assert.equal(p.slides[0].titulo, 'salvos');
  assert.equal(p.slides[0].texto, 'Abri as 40 pastas.');
});

test('recriar: grava o plano na análise; editar e converter usam o plano guardado', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rc-'));
  fs.mkdirSync(path.join(dir, 'XYZ123'));
  fs.writeFileSync(path.join(dir, 'XYZ123', 'analise.json'), JSON.stringify(analise()));
  let pedido = null;
  const j = recriar('XYZ123', { dir, cat, rodar: (o) => { pedido = o; return { estado: 'pronto', saida: o.aoTerminar(resposta()) }; } });
  assert.equal(pedido.imagens.length, 4);
  assert.match(pedido.prompt, /RECRIAR/);
  const salvo = lerAnaliseVideo('XYZ123', dir);
  assert.equal(salvo.recriacoes.length, 1);
  assert.equal(salvo.recriacoes[0].id, j.saida.id);
  salvarRecriacao('XYZ123', j.saida.id, { cta: 'Comenta', cenas: [{ n: 3, fala: 'Aí eu resolvi.' }] }, { dir });
  const k = recriacaoParaCriador('XYZ123', j.saida.id, { tipo: 'reel', dir });
  assert.equal(k.roteiro.blocos[2].fala, 'Aí eu resolvi.');
  assert.match(k.brief, /CTA: Comenta/);
  assert.throws(() => recriacaoParaCriador('XYZ123', 'nao', { dir }), /não existe/);
  assert.throws(() => recriar('XYZ123', { dir, cat, rodar: (o) => ({ saida: o.aoTerminar({ cenas: [] }) }) }), /incompleta/);
});
