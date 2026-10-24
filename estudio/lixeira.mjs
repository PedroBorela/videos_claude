// Lixeira do Estúdio: "excluir" move o arquivo ou pasta para videos_claude/.lixeira/<id>/ e registra a origem,
// para poder restaurar. Só "excluir de vez" (feito pelo usuário na vista Lixeira) apaga do disco.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './scan.mjs';

const LIXO = path.join(ROOT, '.lixeira');
const REGISTRO = path.join(LIXO, 'lixeira.json');
const rel = (abs) => path.relative(ROOT, abs).split(path.sep).join('/');

const ler = () => { try { return JSON.parse(fs.readFileSync(REGISTRO, 'utf8')); } catch { return []; } };
const gravar = (l) => { fs.mkdirSync(LIXO, { recursive: true }); fs.writeFileSync(REGISTRO, JSON.stringify(l, null, 2) + '\n'); };

function tamanho(abs) {
  const st = fs.statSync(abs);
  if (!st.isDirectory()) return st.size;
  return fs.readdirSync(abs).reduce((s, n) => s + tamanho(path.join(abs, n)), 0);
}

// Windows segura o arquivo enquanto um vídeo ainda está sendo lido: tenta de novo por ~2 s.
async function mover(de, para) {
  fs.mkdirSync(path.dirname(para), { recursive: true });
  for (let i = 0; ; i++) {
    try { fs.renameSync(de, para); return; } catch (e) {
      if (e.code === 'EXDEV') { fs.cpSync(de, para, { recursive: true }); fs.rmSync(de, { recursive: true, force: true }); return; }
      if (!['EBUSY', 'EPERM', 'EACCES'].includes(e.code) || i >= 10) throw e;
      await new Promise((ok) => setTimeout(ok, 200));
    }
  }
}

function validar(relPath) {
  const abs = path.resolve(ROOT, String(relPath || ''));
  const r = rel(abs);
  if (!r || r.startsWith('..') || path.isAbsolute(r)) throw new Error('fora do videos_claude');
  if (r.startsWith('.lixeira')) throw new Error('já está na lixeira');
  if (r === 'estudio' || (r.startsWith('estudio/') && !/^estudio\/(pedidos|rascunhos|baixados|roteiros|analytics|referencias|videoia)\//.test(r))) throw new Error('arquivos do próprio Estúdio não podem ser excluídos por aqui');
  if (!fs.existsSync(abs)) throw new Error('não existe mais');
  if (!r.includes('/') && fs.statSync(abs).isFile()) throw new Error('arquivos da raiz (ex.: CLAUDE.md) ficam protegidos');
  return { abs, r };
}

export async function paraLixeira(relPath) {
  const { abs, r } = validar(relPath);
  const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const item = { id, original: r, nome: path.basename(abs), pasta: fs.statSync(abs).isDirectory(), tamanho: tamanho(abs), data: new Date().toISOString() };
  await mover(abs, path.join(LIXO, id, item.nome));
  const l = ler(); l.push(item); gravar(l);
  return item;
}

export async function restaurar(id) {
  const l = ler();
  const item = l.find((x) => x.id === id);
  if (!item) throw new Error('item não está na lixeira');
  let alvo = path.join(ROOT, item.original);
  if (fs.existsSync(alvo)) {
    const { dir, name, ext } = path.parse(alvo);
    alvo = path.join(dir, `${name}_restaurado${ext}`);
  }
  await mover(path.join(LIXO, id, item.nome), alvo);
  fs.rmSync(path.join(LIXO, id), { recursive: true, force: true });
  gravar(l.filter((x) => x.id !== id));
  return { ...item, restauradoEm: rel(alvo) };
}

export function excluirDeVez(id) {
  const l = ler();
  if (!l.some((x) => x.id === id)) throw new Error('item não está na lixeira');
  fs.rmSync(path.join(LIXO, id), { recursive: true, force: true });
  gravar(l.filter((x) => x.id !== id));
  return { ok: true };
}

export const listarLixeira = () => ler().sort((a, b) => b.data.localeCompare(a.data)).map((x) => ({ ...x, caminho: `.lixeira/${x.id}/${x.nome}` }));
