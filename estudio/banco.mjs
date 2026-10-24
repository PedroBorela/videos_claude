// Busca de mídia livre de royalties para usar nos vídeos: Openverse (imagens e áudio CC, sem chave),
// Wikimedia Commons (imagens, vídeos e áudio livres, sem chave), Pexels e Pixabay (fotos e vídeos, chave grátis).
// Só traz licenças que permitem uso comercial e modificação. O download grava o arquivo e os créditos
// (CREDITOS.json + CREDITOS.md) ao lado, porque CC BY e CC BY-SA exigem atribuição na legenda do post.
import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { ROOT } from './scan.mjs';

const CONFIG = path.join(import.meta.dirname, 'config.json');
const BAIXADOS = path.join(import.meta.dirname, 'baixados');
const UA = 'EstudioVideosClaude/1.0 (uso local)';
const rel = (abs) => path.relative(ROOT, abs).split(path.sep).join('/');

const lerConfig = () => { try { return JSON.parse(fs.readFileSync(CONFIG, 'utf8')); } catch { return {}; } };
export function config() { const c = lerConfig(); return { pexels: !!c.pexels, pixabay: !!c.pixabay }; }
export function salvarConfig(b) {
  const c = lerConfig();
  for (const k of ['pexels', 'pixabay']) if (typeof b[k] === 'string') { if (b[k].trim()) c[k] = b[k].trim(); else delete c[k]; }
  fs.writeFileSync(CONFIG, JSON.stringify(c, null, 2));
  return config();
}

const semHtml = (s) => String(s || '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#039;/g, "'").replace(/\s+/g, ' ').trim();
async function getJson(url, headers = {}) {
  const r = await fetch(url, { headers: { 'User-Agent': UA, ...headers }, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`${new URL(url).host} respondeu ${r.status}`);
  return r.json();
}

// ── provedores ──────────────────────────────────────────────────────────────
async function openverse(q, tipo, n) {
  if (tipo === 'video') return [];
  const ep = tipo === 'audio' ? 'audio' : 'images';
  const j = await getJson(`https://api.openverse.org/v1/${ep}/?q=${encodeURIComponent(q)}&license_type=commercial,modification&page_size=${Math.min(20, n)}&mature=false`);
  return j.results.map((x) => {
    const livre = ['cc0', 'pdm'].includes(x.license);
    return {
      id: 'ov-' + x.id, fonte: 'Openverse', origem: x.provider || x.source, tipo, titulo: x.title || '(sem título)',
      thumb: tipo === 'audio' ? null : x.thumbnail || x.url, url: x.url, pagina: x.foreign_landing_url,
      autor: x.creator || '', licenca: `${x.license === 'pdm' ? 'Domínio público' : 'CC ' + x.license.toUpperCase()} ${x.license_version || ''}`.trim(),
      licencaUrl: x.license_url, atribuicao: !livre, compartilha: /sa/.test(x.license), w: x.width, h: x.height, dur: x.duration ? x.duration / 1000 : null,
    };
  });
}

async function wikimedia(q, tipo, n) {
  const filtro = tipo === 'video' ? 'filetype:video' : tipo === 'audio' ? 'filetype:audio' : 'filetype:bitmap|drawing';
  const j = await getJson(`https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(filtro + ' ' + q)}&gsrnamespace=6&gsrlimit=${n}&prop=imageinfo&iiprop=url|mime|size|extmetadata&iiurlwidth=480&format=json`);
  const pags = Object.values(j.query?.pages || {}).sort((a, b) => a.index - b.index);
  return pags.map((p) => {
    const ii = p.imageinfo?.[0]; if (!ii) return null;
    const m = ii.extmetadata || {};
    if (m.NonFree?.value === 'true') return null;
    const lic = semHtml(m.LicenseShortName?.value) || 'licença livre';
    if (/\bnc\b|nd\b|non-?commercial|no ?deriv/i.test(lic)) return null;
    return {
      id: 'wm-' + p.pageid, fonte: 'Wikimedia', origem: 'Commons', tipo, titulo: p.title.replace(/^File:/, '').replace(/\.[a-z0-9]+$/i, ''),
      thumb: ii.thumburl || (tipo === 'imagem' ? ii.url : null), url: ii.url, pagina: ii.descriptionurl,
      autor: semHtml(m.Artist?.value).slice(0, 120), licenca: lic, licencaUrl: m.LicenseUrl?.value || '',
      atribuicao: m.AttributionRequired?.value !== 'false' && !/public domain|cc0|pd/i.test(lic), compartilha: /sa/i.test(lic),
      w: ii.width, h: ii.height, dur: ii.duration || null, tamanho: ii.size,
    };
  }).filter(Boolean);
}

async function pexels(q, tipo, n, chave) {
  if (!chave || tipo === 'audio') return [];
  const base = { fonte: 'Pexels', origem: 'Pexels', licenca: 'Licença Pexels', licencaUrl: 'https://www.pexels.com/license/', atribuicao: false, compartilha: false };
  if (tipo === 'video') {
    const j = await getJson(`https://api.pexels.com/videos/search?query=${encodeURIComponent(q)}&per_page=${n}`, { Authorization: chave });
    return j.videos.map((v) => {
      const arq = [...v.video_files].filter((x) => x.file_type === 'video/mp4').sort((a, b) => Math.abs((a.height || 0) - 1920) - Math.abs((b.height || 0) - 1920))[0];
      return arq && { ...base, id: 'px-v' + v.id, tipo, titulo: v.url.split('/').filter(Boolean).pop().replace(/-\d+$/, '').replace(/-/g, ' '), thumb: v.image, url: arq.link, previa: v.video_files.find((x) => (x.width || 0) <= 640)?.link, pagina: v.url, autor: v.user?.name || '', w: arq.width, h: arq.height, dur: v.duration };
    }).filter(Boolean);
  }
  const j = await getJson(`https://api.pexels.com/v1/search?query=${encodeURIComponent(q)}&per_page=${n}`, { Authorization: chave });
  return j.photos.map((p) => ({ ...base, id: 'px-' + p.id, tipo, titulo: p.alt || 'foto', thumb: p.src.medium, url: p.src.original, pagina: p.url, autor: p.photographer, w: p.width, h: p.height }));
}

async function pixabay(q, tipo, n, chave) {
  if (!chave || tipo === 'audio') return [];
  const base = { fonte: 'Pixabay', origem: 'Pixabay', licenca: 'Licença Pixabay', licencaUrl: 'https://pixabay.com/service/license-summary/', atribuicao: false, compartilha: false };
  if (tipo === 'video') {
    const j = await getJson(`https://pixabay.com/api/videos/?key=${encodeURIComponent(chave)}&q=${encodeURIComponent(q)}&per_page=${Math.max(3, n)}&safesearch=true`);
    return j.hits.map((h) => {
      const v = h.videos.large?.url ? h.videos.large : h.videos.medium;
      return { ...base, id: 'pb-v' + h.id, tipo, titulo: h.tags, thumb: h.videos.medium?.thumbnail || h.videos.small?.thumbnail, url: v.url, previa: h.videos.tiny?.url, pagina: h.pageURL, autor: h.user, w: v.width, h: v.height, dur: h.duration };
    });
  }
  const j = await getJson(`https://pixabay.com/api/?key=${encodeURIComponent(chave)}&q=${encodeURIComponent(q)}&per_page=${Math.max(3, n)}&safesearch=true`);
  return j.hits.map((h) => ({ ...base, id: 'pb-' + h.id, tipo, titulo: h.tags, thumb: h.webformatURL, url: h.largeImageURL, pagina: h.pageURL, autor: h.user, w: h.imageWidth, h: h.imageHeight }));
}

export async function buscar({ q, tipo = 'imagem', fontes }) {
  q = String(q || '').trim().slice(0, 200);
  if (!q) throw new Error('digite o que procurar');
  if (!['imagem', 'video', 'audio'].includes(tipo)) tipo = 'imagem';
  const c = lerConfig();
  const todos = { openverse, wikimedia, pexels, pixabay };
  const usar = (fontes?.length ? fontes : Object.keys(todos)).filter((f) => todos[f]);
  const avisos = [];
  const lotes = await Promise.all(usar.map(async (f) => {
    if ((f === 'pexels' || f === 'pixabay') && !c[f]) return [];
    try { return await todos[f](q, tipo, 24, c[f]); } catch (e) { avisos.push(`${f}: ${e.message}`); return []; }
  }));
  // intercala as fontes para a primeira tela não ser só de uma
  const out = [];
  for (let i = 0; lotes.some((l) => l[i]); i++) for (const l of lotes) if (l[i]) out.push(l[i]);
  return { resultados: out, avisos, chaves: config() };
}

// ── download com créditos ──────────────────────────────────────────────────
const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/svg+xml': 'svg', 'image/tiff': 'tif',
  'video/mp4': 'mp4', 'video/webm': 'webm', 'video/ogg': 'ogv', 'video/quicktime': 'mov', 'audio/mpeg': 'mp3', 'audio/ogg': 'ogg', 'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/flac': 'flac', 'audio/mp4': 'm4a' };
const slug = (s) => String(s || 'midia').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'midia';

function gravarCreditos(pasta, item) {
  const jf = path.join(pasta, 'CREDITOS.json');
  let l = []; try { l = JSON.parse(fs.readFileSync(jf, 'utf8')); } catch { /* novo */ }
  l.push(item);
  fs.writeFileSync(jf, JSON.stringify(l, null, 2));
  const md = ['# Créditos das mídias baixadas', '', 'Copie para a legenda do post o que tiver “crédito obrigatório”.', '',
    ...l.map((x) => `- **${x.arquivo.split('/').pop()}** · ${x.titulo}${x.autor ? ` · por ${x.autor}` : ''} · ${x.licenca}${x.atribuicao ? ' · **crédito obrigatório**' : ''}${x.compartilha ? ' · compartilhar pela mesma licença' : ''} · ${x.fonte} · ${x.pagina || x.url}`)];
  fs.writeFileSync(path.join(pasta, 'CREDITOS.md'), md.join('\n') + '\n');
}

export async function baixar({ item, projeto }) {
  if (!item?.url || !/^https:\/\//i.test(item.url)) throw new Error('link inválido');
  let pasta;
  if (projeto) {
    const abs = path.join(ROOT, projeto);
    if (projeto.includes('/') || projeto.includes('\\') || !fs.existsSync(abs) || projeto === 'estudio') throw new Error('projeto inválido');
    pasta = path.join(abs, 'assets', 'web');
  } else pasta = BAIXADOS;
  fs.mkdirSync(pasta, { recursive: true });
  const r = await fetch(item.url, { headers: { 'User-Agent': UA }, redirect: 'follow', signal: AbortSignal.timeout(180000) });
  if (!r.ok) throw new Error(`download falhou (${r.status})`);
  const ct = (r.headers.get('content-type') || '').split(';')[0].trim();
  if (!/^(image|video|audio)\//.test(ct)) throw new Error(`não é mídia (${ct || 'sem tipo'})`);
  const tam = +r.headers.get('content-length') || 0;
  if (tam > 400e6) throw new Error('arquivo maior que 400 MB');
  const ext = EXT[ct] || (new URL(r.url).pathname.split('.').pop() || 'bin').toLowerCase().slice(0, 5);
  let alvo = path.join(pasta, `${slug(item.titulo)}_${slug(item.fonte)}.${ext}`);
  for (let i = 2; fs.existsSync(alvo); i++) alvo = path.join(pasta, `${slug(item.titulo)}_${slug(item.fonte)}_${i}.${ext}`);
  await pipeline(Readable.fromWeb(r.body), fs.createWriteStream(alvo));
  const reg = {
    arquivo: rel(alvo), titulo: item.titulo, autor: item.autor, licenca: item.licenca, licencaUrl: item.licencaUrl, atribuicao: !!item.atribuicao,
    compartilha: !!item.compartilha, fonte: `${item.fonte}${item.origem && item.origem !== item.fonte ? ' / ' + item.origem : ''}`, pagina: item.pagina, url: item.url,
    tipo: item.tipo, tamanho: fs.statSync(alvo).size, baixadoEm: new Date().toISOString(),
  };
  gravarCreditos(pasta, reg);
  if (projeto) {
    const ej = path.join(ROOT, projeto, 'entrada', 'entrada.json');
    let l = []; try { l = JSON.parse(fs.readFileSync(ej, 'utf8')); } catch { /* novo */ }
    l.push({ arquivo: reg.arquivo, nome: path.basename(alvo), nota: `da internet: ${reg.licenca}${reg.atribuicao ? ', crédito obrigatório' : ''} (${reg.fonte})`, destino: 'assets/web', tamanho: reg.tamanho, data: reg.baixadoEm });
    fs.mkdirSync(path.dirname(ej), { recursive: true });
    fs.writeFileSync(ej, JSON.stringify(l, null, 2) + '\n');
  }
  return reg;
}

// copia os baixados escolhidos no Criador para dentro do pedido, com os créditos
export function anexarAoPedido(base, web) {
  const pasta = path.join(base, 'arquivos', 'web');
  for (const w of web || []) {
    const src = path.resolve(ROOT, w.arquivo || '');
    if (!src.startsWith(BAIXADOS + path.sep) || !fs.existsSync(src)) continue;
    fs.mkdirSync(pasta, { recursive: true });
    const alvo = path.join(pasta, path.basename(src));
    fs.copyFileSync(src, alvo);
    gravarCreditos(pasta, { ...w, arquivo: rel(alvo) });
  }
}
