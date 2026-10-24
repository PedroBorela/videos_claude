import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { paraLixeira } from '../estudio/lixeira.mjs';

const root = fs.realpathSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'));
const folder = path.join(root, 'manutencao');
const plan = JSON.parse(fs.readFileSync(path.join(folder, 'plano-limpeza-assets.json'), 'utf8'));
const resultPath = path.join(folder, 'resultado-limpeza-assets.json');
const result = fs.existsSync(resultPath)
  ? JSON.parse(fs.readFileSync(resultPath, 'utf8'))
  : { data: new Date().toISOString(), modo: 'Lixeira restauravel do Estudio', movidos: [], erros: [], verificacao: [] };
function inside(base, target) {
  const rel = path.relative(base, target);
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) throw new Error(`Caminho fora do escopo: ${target}`);
}
async function digest(file) {
  const hash = crypto.createHash('sha256');
  for await (const block of fs.createReadStream(file)) hash.update(block);
  return hash.digest('hex');
}
const trash = path.resolve(root, '.lixeira');
inside(root, trash);
if (fs.existsSync(trash) && fs.realpathSync(trash) !== trash) throw new Error('Lixeira redirecionada.');
const protectedSet = new Set(plan.catalogo_preservado.map(x => x.arquivo));
const trashRegistry = JSON.parse(fs.readFileSync(path.join(trash, 'lixeira.json'), 'utf8'));
for (const item of plan.candidatos) {
  const absolute = path.resolve(root, item.arquivo);
  inside(root, absolute);
  if (!fs.existsSync(absolute)) {
    const moved = [...trashRegistry].reverse().find(x => x.original === item.arquivo);
    if (!moved) throw new Error(`Arquivo ausente sem registro na Lixeira: ${item.arquivo}`);
    const stored = path.resolve(trash, moved.id, moved.nome);
    inside(trash, stored);
    if (!fs.existsSync(stored) || await digest(stored) !== item.sha256) throw new Error(`Copia na Lixeira divergente: ${item.arquivo}`);
    if (!result.movidos.some(x => x.arquivo === item.arquivo)) result.movidos.push({ ...item, idLixeira: moved.id, restaurarEm: item.arquivo });
    continue;
  }
  if (fs.realpathSync(absolute) !== absolute) throw new Error(`Link ou caminho divergente: ${item.arquivo}`);
  const parts = item.arquivo.split('/');
  if (parts.some(x => ['.git', '.lixeira', 'node_modules', 'ref', 'referencias', 'ref_dev', 'acervo', 'entrega'].includes(x))) {
    throw new Error(`Area protegida: ${item.arquivo}`);
  }
  if (protectedSet.has(item.arquivo)) throw new Error(`Arquivo do catalogo: ${item.arquivo}`);
  if (fs.statSync(absolute).size !== item.bytes || await digest(absolute) !== item.sha256) {
    throw new Error(`Arquivo mudou depois da auditoria: ${item.arquivo}`);
  }
}

const save = async () => {
  for (let attempt = 0; ; attempt++) {
    try {
      fs.writeFileSync(resultPath + '.tmp', JSON.stringify(result, null, 2) + '\n');
      fs.renameSync(resultPath + '.tmp', resultPath);
      return;
    } catch (error) {
      if (attempt >= 20) throw error;
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }
};
result.erros = [];
result.verificacao = [];
await save();
for (const item of plan.candidatos) {
  if (result.movidos.some(x => x.arquivo === item.arquivo)) continue;
  try {
    const moved = await paraLixeira(item.arquivo);
    const stored = path.resolve(trash, moved.id, moved.nome);
    inside(trash, stored);
    if (!fs.existsSync(stored) || fs.existsSync(path.join(root, item.arquivo))) throw new Error('Movimentacao nao confirmada.');
    result.movidos.push({ ...item, idLixeira: moved.id, restaurarEm: item.arquivo });
  } catch (error) {
    result.erros.push({ arquivo: item.arquivo, erro: error.message });
  }
  await save();
}
for (const item of plan.catalogo_preservado) {
  const absolute = path.resolve(root, item.arquivo);
  const intacto = fs.existsSync(absolute) && fs.statSync(absolute).size === item.bytes && await digest(absolute) === item.sha256;
  result.verificacao.push({ arquivo: item.arquivo, intacto });
}
await save();
const bytes = result.movidos.reduce((n, x) => n + x.bytes, 0);
const groups = {};
for (const item of result.movidos) {
  const project = item.arquivo.split('/')[0];
  groups[project] ??= { arquivos: 0, bytes: 0 };
  groups[project].arquivos++;
  groups[project].bytes += item.bytes;
}
const failedChecks = result.verificacao.filter(x => !x.intacto);
const md = [
  '# Limpeza de assets — 24/10/2026', '',
  `Foram retirados das pastas ativas ${result.movidos.length} arquivos intermediarios ou de versoes anteriores (${(bytes/1048576).toFixed(1)} MiB).`, '',
  'Os arquivos foram movidos para a **Lixeira do Estudio**, com origem registrada para restauracao. Nao houve exclusao definitiva nem liberacao equivalente de espaco em disco.', '',
  'Preservados: entregas finais e variantes de exportacao, referencias, anexos originais, capturas jornalisticas originais, capturas finais do Black October, codigo, fontes, bibliotecas, assets ativos e previews utilizados pelo Estudio.', '',
  `Verificacao: ${result.verificacao.length} arquivos existentes referenciados pelo catalogo comparados por SHA-256; ${failedChecks.length} divergencias. ${result.erros.length} erros de movimentacao.`, '',
  '| Projeto | Arquivos retirados | MiB |', '|---|---:|---:|',
  ...Object.entries(groups).sort().map(([k,v]) => `| ${k} | ${v.arquivos} | ${(v.bytes/1048576).toFixed(1)} |`), '',
  '## Detalhes e restauracao', '',
  '- `plano-limpeza-assets.json`: selecao, motivos e arquivos protegidos.',
  '- `resultado-limpeza-assets.json`: arquivos movidos e IDs na Lixeira.',
  '- Para restaurar, abra a Lixeira no Estudio e use Restaurar no item correspondente.', '',
  'A limpeza foi conservadora: assets de uso incerto e pastas de capturas/frames consumidas pelos renderizadores foram mantidos.',
];
fs.writeFileSync(path.join(folder, 'LIMPEZA-ASSETS.md'), md.join('\n') + '\n');
console.log(JSON.stringify({ movidos: result.movidos.length, MiB: +(bytes/1048576).toFixed(1), erros: result.erros.length, catalogoVerificado: result.verificacao.length, divergencias: failedChecks.length }));
if (result.erros.length || failedChecks.length) process.exitCode = 1;
