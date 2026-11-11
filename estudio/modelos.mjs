// Modelos: filmes prontos em código que se editam por formulário. Cada um mora em estudio/modelos/<id>/ com
// index.html + film.js (o filme), tempos.js (duração e cortes, em batidas) e estudio.json (os controles).
// "Usar" copia o modelo para uma pasta de peça; dali em diante é um filme como qualquer outro do Estúdio:
// abre no Ensaio, os controles mudam textos, cores e tempos, e o render sai por trechos.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT, META_FILE } from './scan.mjs';
import * as Trilha from './trilha.mjs';
import { ffmpeg } from './montagem.mjs';

export const DIR = path.join(import.meta.dirname, 'modelos');
const BASE = path.join(DIR, '_base');
const invalido = (m) => new Error(`${m} (inválido)`);
const idOk = (s) => /^[a-z0-9][a-z0-9_-]{0,63}$/.test(String(s || ''));
const slug = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 48);
const lerJson = (f, v) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return v; } };
const valores = (c) => Object.fromEntries(Object.entries(c || {}).map(([k, v]) => [k, v?.valor]));

// roda o tempos.js de uma pasta (o mesmo arquivo que o filme carrega) com os controles dados
export function tempos(pasta, controles) {
  const caixa = {};
  vm.runInNewContext(fs.readFileSync(path.join(pasta, 'tempos.js'), 'utf8'), { globalThis: caixa });
  return caixa.TEMPOS(controles);
}

export function listar() {
  let nomes = [];
  try { nomes = fs.readdirSync(DIR, { withFileTypes: true }).filter((e) => e.isDirectory() && !e.name.startsWith('_')).map((e) => e.name); } catch { /* sem modelos */ }
  return nomes.map((id) => {
    const d = path.join(DIR, id), m = lerJson(path.join(d, 'modelo.json'), null), e = lerJson(path.join(d, 'estudio.json'), {});
    if (!m || !fs.existsSync(path.join(d, 'index.html'))) return null;
    const c = Object.values(e.controles || {});
    return { id, nome: m.nome || id, descricao: m.descricao || '', serve: m.serve || '', formato: m.formato || '9:16', quadro: m.quadro || 1, w: e.w, h: e.h, fps: e.fps, dur: tempos(d, valores(e.controles)).dur,
      controles: { textos: c.filter((x) => x.tipo === 'texto').length, cores: c.filter((x) => x.tipo === 'cor').length, tempos: c.filter((x) => x.tipo === 'numero').length } };
  }).filter(Boolean);
}

// arquivo de um modelo para a prévia da galeria; o que não está na pasta dele vem da base comum
export function arquivo(id, rel) {
  if (!idOk(id)) return null;
  for (const raiz of [path.join(DIR, id), BASE]) {
    const abs = path.resolve(raiz, rel);
    if (abs.startsWith(raiz + path.sep) && fs.existsSync(abs) && fs.statSync(abs).isFile()) return abs;
  }
  return null;
}

function copiar(de, para) {
  for (const e of fs.readdirSync(de, { withFileTypes: true })) {
    const a = path.join(de, e.name), b = path.join(para, e.name);
    if (e.isDirectory()) { fs.mkdirSync(b, { recursive: true }); copiar(a, b); } else if (e.name !== 'modelo.json') fs.copyFileSync(a, b);
  }
}

// refaz a duração do estudio.json e a trilha a partir dos controles atuais (os tempos são controles)
export function sincronizar(projeto, { raiz = ROOT } = {}) {
  const pasta = path.join(raiz, projeto);
  if (!idOk(projeto) || !fs.existsSync(path.join(pasta, 'tempos.js'))) return null;
  const arq = path.join(pasta, 'estudio.json'), e = lerJson(arq, {});
  const T = tempos(pasta, valores(e.controles));
  const mudou = e.dur !== T.dur;
  e.dur = T.dur; e.audio = 'audio/mix.wav';
  fs.writeFileSync(arq, JSON.stringify(e, null, 2) + '\n');
  const assinatura = JSON.stringify([T.bpm, T.dur, T.cortes]), marca = path.join(pasta, 'audio', '.trilha');
  let trilha = null;
  if (!fs.existsSync(path.join(pasta, 'audio', 'mix.wav')) || lerJson(marca, null) !== assinatura) {
    trilha = Trilha.gerar(pasta, { bpm: T.bpm, dur: T.dur, cortes: T.cortes }, ffmpeg());
    fs.writeFileSync(marca, JSON.stringify(assinatura));
  }
  return { dur: T.dur, mudouDuracao: mudou, trilha };
}

export function usar(id, { titulo, ambiente = '', cor = '', arroba = '', agendado = '', campanha = '', pilar = '' } = {}, { raiz = ROOT, metaArquivo = META_FILE } = {}) {
  const origem = path.join(DIR, String(id));
  if (!idOk(id) || !fs.existsSync(path.join(origem, 'modelo.json'))) throw new Error('modelo não existe');
  const nome = String(titulo || '').trim().slice(0, 120);
  if (!nome) throw invalido('dê um título ao vídeo');
  let pid = slug(nome) || 'video', n = 1;
  if (!idOk(pid) || pid === 'estudio') pid = 'video';
  const base = pid;
  while (fs.existsSync(path.join(raiz, pid))) pid = `${base}_${++n}`;
  const destino = path.join(raiz, pid);
  fs.mkdirSync(destino, { recursive: true });
  copiar(BASE, destino);
  copiar(origem, destino);
  // o que já dá para saber na criação entra nos controles
  const arq = path.join(destino, 'estudio.json'), e = lerJson(arq, {});
  if (/^#[0-9a-f]{6}$/i.test(cor) && e.controles?.cor) e.controles.cor.valor = cor;
  if (arroba && e.controles?.arroba) e.controles.arroba.valor = String(arroba).slice(0, 60);
  fs.writeFileSync(arq, JSON.stringify(e, null, 2) + '\n');
  const m = lerJson(path.join(origem, 'modelo.json'), {});
  fs.writeFileSync(path.join(destino, 'README.md'), `# ${nome}\n\nFeito a partir do modelo **${m.nome || id}** do Estúdio.\n\n- Textos, cores e tempos: aba Controles do Ensaio (ficam em \`estudio.json\`).\n- Render: Ensaio → Renderizar tudo, ou \`node render.mjs\` nesta pasta.\n- O filme é \`film.js\`; \`tempos.js\` decide a duração e os cortes, sempre em batidas inteiras.\n`);
  const s = sincronizar(pid, { raiz });
  if (metaArquivo) {
    const meta = JSON.parse(fs.readFileSync(metaArquivo, 'utf8'));
    meta.pecas[pid] = { titulo: nome, tipo: 'reel', status: 'producao', formato: m.formato || '9:16', descricao: `Feito a partir do modelo ${m.nome || id}.`, ...(ambiente ? { ambiente } : {}),
      ...(/^\d{4}-\d{2}-\d{2}$/.test(agendado) ? { agendado } : {}), ...(campanha ? { campanha: String(campanha).slice(0, 80) } : {}), ...(pilar ? { pilar: String(pilar).slice(0, 80) } : {}) };
    fs.writeFileSync(metaArquivo, JSON.stringify(meta, null, 2) + '\n');
  }
  return { id: pid, titulo: nome, modelo: id, dur: s?.dur };
}
