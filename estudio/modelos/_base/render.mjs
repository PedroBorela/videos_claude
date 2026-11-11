// Render completo deste filme pelo mesmo caminho do Ensaio do Estúdio (mesmos controles, mesmos quadros),
// para o resultado ser idêntico ao que se vê lá. H.264 yuv420p CRF 16.
//   node render.mjs            → out/estudio/<pasta>.mp4
//   node render.mjs --de 3 --ate 7   → refaz só o trecho e remonta
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const pasta = import.meta.dirname, projeto = path.basename(pasta);
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? Number(process.argv[i + 1]) : null; };
const estudio = (m) => import(pathToFileURL(path.join(pasta, '..', 'estudio', m)).href);
const Ensaio = await estudio('ensaio.mjs'), Modelos = await estudio('modelos.mjs');

Modelos.sincronizar(projeto);
const de = arg('--de'), ate = arg('--ate');
const j = Ensaio.iniciar(projeto, de != null || ate != null ? { de: de ?? 0, ate, montar: true } : { tudo: true, montar: true });
let ultima = '';
while (true) {
  const s = Ensaio.job(j.id);
  const linha = `${s.estado} ${s.fase} ${s.feitos}/${s.total}`;
  if (linha !== ultima) { process.stdout.write(`\r${linha}        `); ultima = linha; }
  if (s.estado === 'pronto') { console.log(`\nvídeo → ${s.saida}`); break; }
  if (s.estado === 'erro' || s.estado === 'cancelado') { console.error(`\n${s.estado}: ${s.erro}`); process.exitCode = 1; break; }
  await new Promise((r) => setTimeout(r, 400));
}
process.exit();
