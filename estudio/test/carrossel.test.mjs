import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { normalizarCarrossel, buscarCarrosseis, buscarPerfil, buscarCarrossel, listarReferencias } from '../apify.mjs';
import { promptCarrossel, metricasCarrossel, densidadeDe, carrosseisDasReferencias, listarAnalisesVideo, bancoGanchos, SCHEMA_CARROSSEL } from '../videoia.mjs';
import { schemaEstrito } from '../claude.mjs';

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'carrossel-'));
const resp = (corpo, status = 200) => ({ ok: status < 400, status, json: async () => corpo });
function falso(rotas) {
  const chamadas = [];
  const fetchFn = async (url, opts = {}) => {
    const u = new URL(url); chamadas.push({ u, corpo: opts.body ? JSON.parse(opts.body) : null });
    for (const [re, f] of rotas) if (re.test(u.pathname)) return f(u, opts);
    return resp({ error: { message: 'rota falsa ' + u.pathname } }, 404);
  };
  return { fetchFn, chamadas };
}
const filho = (i, extra = {}) => ({ type: 'Image', displayUrl: `https://cdn/s${i}.jpg`, alt: `slide ${i}`, ...extra });
const sidecar = (i, curtidas, n = 3) => ({ id: 'c' + i, type: 'Sidecar', shortCode: 'C' + i, url: `https://www.instagram.com/p/C${i}/`, timestamp: `2026-10-${10 + i}T12:00:00.000Z`, caption: `gancho ${i}\nresto`, likesCount: curtidas, commentsCount: 2, ownerUsername: 'fulano', displayUrl: 'https://cdn/capa.jpg', childPosts: Array.from({ length: n }, (_, k) => filho(k + 1)) });
const video = (i) => ({ id: 'v' + i, type: 'Video', shortCode: 'V' + i, likesCount: 5000, ownerUsername: 'fulano' });

test('normalizarCarrossel: slides em ordem, vídeo marcado com duração, alt e -1 vira null', () => {
  const c = normalizarCarrossel({ ...sidecar(1, -1), childPosts: [filho(1), filho(2, { type: 'Video', videoDuration: 5.16 })] });
  assert.equal(c.curtidas, null);
  assert.equal(c.codigo, 'C1');
  assert.equal(c.gancho, 'gancho 1');
  assert.deepEqual(c.slides.map((s) => [s.n, s.tipo, s.imagem]), [[1, 'imagem', 'https://cdn/s1.jpg'], [2, 'video', 'https://cdn/s2.jpg']]);
  assert.equal(c.slides[1].duracao, 5.2);
  assert.equal(c.slides[0].alt, 'slide 1');
  // sem childPosts: usa a lista de imagens
  assert.equal(normalizarCarrossel({ ...sidecar(2, 1), childPosts: [], images: ['a', 'b'] }).slides.length, 2);
});

test('buscarCarrosseis: só os Sidecar, destaque por curtidas, não apaga os reels e cache de 12 h', async () => {
  const dir = tmp(), arq = path.join(tmp(), 'apify.json');
  fs.writeFileSync(arq, JSON.stringify({ token: 't' }));
  const { fetchFn, chamadas } = falso([
    [/instagram-profile-scraper/, () => resp([{ username: 'fulano', fullName: 'Fulano', followersCount: 900 }])],
    [/instagram-reel-scraper/, () => resp([{ id: 'r1', shortCode: 'R1', videoPlayCount: 100, ownerUsername: 'fulano', timestamp: '2026-10-01' }])],
    [/apify~instagram-scraper/, () => resp([sidecar(1, 100), video(1), sidecar(2, 300), sidecar(3, 100), sidecar(4, 50, 1)])],
  ]);
  const ref = await buscarCarrosseis('perfil', '@Fulano', { dir, arquivo: arq, fetchFn, limite: 5 });
  assert.equal(ref.perfil.seguidores, 900);   // perfil novo: pediu os dados do perfil também
  assert.deepEqual(ref.carrosseis.map((c) => c.codigo), ['C3', 'C2', 'C1']);   // C4 tem 1 slide só: não é carrossel
  assert.equal(ref.medianaCurtidas, 100);
  assert.equal(ref.carrosseis.find((c) => c.codigo === 'C2').vezesMediana, 3);
  const pedido = chamadas.find((c) => /instagram-scraper/.test(c.u.pathname) && !/profile|reel/.test(c.u.pathname)).corpo;
  assert.equal(pedido.resultsLimit, 10);
  assert.deepEqual(pedido.directUrls, ['https://www.instagram.com/fulano/']);
  assert.equal(ref.limite, 0);   // reels ainda não buscados: a busca de reels não sai do cache
  await buscarPerfil('fulano', { dir, arquivo: arq, fetchFn, limite: 5 });
  const l = listarReferencias(dir).perfis[0];
  assert.deepEqual([l.reels, l.carrosseis], [1, 3]);   // reels e carrosséis lado a lado no mesmo arquivo
  const n = chamadas.length;
  await buscarCarrosseis('perfil', 'fulano', { dir, arquivo: arq, fetchFn, limite: 5 });
  assert.equal(chamadas.length, n);
});

test('buscarCarrossel por link recusa reel e post de uma imagem', async () => {
  const arq = path.join(tmp(), 'apify.json');
  fs.writeFileSync(arq, JSON.stringify({ token: 't' }));
  const ok = falso([[/instagram-scraper/, () => resp([sidecar(7, 10)])]]);
  assert.equal((await buscarCarrossel('https://www.instagram.com/p/C7/?img_index=1', { arquivo: arq, fetchFn: ok.fetchFn })).slides.length, 3);
  const reel = falso([[/instagram-scraper/, () => resp([{ ...video(1), shortCode: 'V1' }])]]);
  await assert.rejects(buscarCarrossel('https://www.instagram.com/reel/V1/', { arquivo: arq, fetchFn: reel.fetchFn }), /reel/);
});

test('métricas medidas a partir do texto transcrito e densidade por slide', () => {
  const m = metricasCarrossel([{ n: 1, texto: 'Pare de fazer isso', tipo: 'imagem' }, { n: 2, texto: '', tipo: 'video' }, { n: 3, texto: 'um dois três quatro cinco seis sete oito', tipo: 'imagem' }], 'legenda curta #motion #code');
  assert.deepEqual([m.slides, m.videos, m.palavras, m.palavrasPorSlide, m.slideMaisDenso, m.semTexto, m.hashtags], [3, 1, 12, 4, 3, 1, 2]);
  assert.deepEqual([densidadeDe(5), densidadeDe(20), densidadeDe(80)], ['baixa', 'media', 'alta']);
});

test('prompt do carrossel leva a legenda, a ordem das imagens, o alt e marca slide de vídeo', () => {
  const p = promptCarrossel({ meta: { dono: 'fulano', curtidas: 300, legenda: 'LEGENDA X' }, slides: [{ n: 1, tipo: 'imagem', alt: 'texto lido' }, { n: 2, tipo: 'video', duracao: 5 }] });
  assert.match(p, /LEGENDA X/);
  assert.match(p, /slide 1 → imagem 1 · alt: texto lido/);
  assert.match(p, /slide 2 \(vídeo de 5 s: a imagem é a capa\) → imagem 2/);
  // o esquema passa no modo estrito do ChatGPT (todo campo obrigatório)
  const e = schemaEstrito(SCHEMA_CARROSSEL);
  assert.deepEqual(e.required.sort(), Object.keys(SCHEMA_CARROSSEL.properties).sort());
});

test('carrosséis das Referências e a lista de analisados com formato, capa e gancho do slide 1', () => {
  const refDir = tmp(), dir = tmp();
  fs.mkdirSync(path.join(refDir, 'perfis'));
  fs.writeFileSync(path.join(refDir, 'perfis', 'fulano.json'), JSON.stringify({ tipo: 'perfil', username: 'fulano', perfil: {}, reels: [], carrosseis: [normalizarCarrossel(sidecar(1, 10)), { ...normalizarCarrossel(sidecar(2, 90)), vezesMediana: 9 }] }));
  fs.mkdirSync(path.join(dir, 'C2'));
  fs.writeFileSync(path.join(dir, 'C2', 'analise.json'), JSON.stringify({ id: 'C2', formato: 'carrossel', fonte: { dono: 'fulano', curtidas: 90 }, slides: [{ n: 1, arquivo: 'x/s01.jpg' }], ia: { gancho: { slide: 1, texto: 'Pare de fazer isso', formula: 'erro comum', porQueFunciona: 'p' } }, criadoEm: new Date().toISOString() }));
  const g = carrosseisDasReferencias(dir, refDir);
  assert.deepEqual(g[0].carrosseis.map((c) => [c.codigo, c.analisado, c.slides]), [['C2', true, 3], ['C1', false, 3]]);
  const [a] = listarAnalisesVideo(dir);
  assert.deepEqual([a.formato, a.capa, a.gancho, a.slides], ['carrossel', 'x/s01.jpg', 'Pare de fazer isso', 1]);
  assert.deepEqual(bancoGanchos(dir).map((x) => [x.texto, x.formato]), [['Pare de fazer isso', 'carrossel']]);
});
