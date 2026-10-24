// node placas.mjs [1,3,...]  -> assets/placas/placaNN.png
// Pede ao Codex (conta ChatGPT do Pedro) a fotografia de cada quadro aprovado SEM texto, logo nem ornamentos,
// para a tipografia e a marca serem feitas em código por cima.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PEDIDO = path.join(ROOT, '..', 'estudio', 'pedidos', '2026-10-21-um-buque-a-partir-de-3-pistas');
const OUT = path.join(ROOT, 'assets', 'placas');
const JS = path.join(process.env.APPDATA || '', 'npm', 'node_modules', '@openai', 'codex', 'bin', 'codex.js');
const HOME = path.join(os.homedir(), '.codex');
fs.mkdirSync(OUT, { recursive: true });

const CENA = [
  'flores e folhagens separadas sobre uma bancada (rosas vermelhas, cosmos brancos, alstroemérias laranja, mosquitinho), tesoura de florista, luz quente de fim de tarde',
  'duas mãos escolhendo flores sobre a bancada para montar um único arranjo (lírio laranja, rosas, mosquitinho, margaridas)',
  'mãos cortando as hastes com uma tesoura de poda e reunindo um buquê compacto (lírio laranja, margaridas, alstroemérias)',
  'um arranjo com lírio laranja, margaridas e alstroemérias amarelas com poucas folhas verdes entrando entre as flores',
  'o mesmo buquê antes (só as flores amarradas) e depois de envolvido em papel liso creme e laranja com laço, lado a lado sobre a mesa de madeira',
  'buquês prontos para presente com as flores bem visíveis: rosas vermelhas em papel vermelho e lírios laranja em papel dourado',
];

const prompt = (i) => [
  'Edite a imagem anexa com a skill de geração de imagem. Gere UMA imagem vertical 4:5 (1080x1350).',
  'Mantenha a MESMA fotografia: mesmas flores, mãos, objetos, luz dourada, cores e enquadramento.',
  'Remova TODO texto, logotipo, ícones e ornamentos gráficos (os desenhos laranja e verde) e preencha esses lugares com a continuação natural da cena, com fundo calmo e levemente desfocado.',
  `A cena: ${CENA[i]}.`,
  'A imagem final não pode ter nenhuma letra, número, marca d\'água, moldura ou desenho gráfico. Só a foto.',
  'Não crie arquivos no diretório; só gere a imagem. No fim responda apenas OK.',
].join('\n');

function gerar(i) {
  const n = String(i + 1).padStart(2, '0');
  const anexo = path.join(PEDIDO, 'quadros', `slide${n}.png`);
  const tmp = path.join(os.tmpdir(), 'estudio-codex');
  fs.mkdirSync(tmp, { recursive: true });
  const args = [JS, 'exec', '--skip-git-repo-check', '-s', 'read-only', '--json', '-C', tmp, '-m', 'gpt-6-sol', '-i', anexo, '--', prompt(i)];
  return new Promise((ok) => {
    const p = spawn(process.execPath, args, { cwd: tmp, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    p.stdout.on('data', (d) => { out += d; });
    p.on('close', () => {
      const ev = out.split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
      const thread = ev.find((e) => e.type === 'thread.started')?.thread_id;
      const pasta = thread && path.join(HOME, 'generated_images', thread);
      const pngs = pasta && fs.existsSync(pasta) ? fs.readdirSync(pasta).filter((f) => /\.(png|jpe?g|webp)$/i.test(f)) : [];
      if (!pngs.length) { console.log(`placa ${n}: FALHOU`, out.slice(-400)); return ok(false); }
      fs.copyFileSync(path.join(pasta, pngs[0]), path.join(OUT, `placa${n}${path.extname(pngs[0])}`));
      console.log(`placa ${n}: ok`);
      ok(true);
    });
  });
}

const quais = process.argv[2] ? process.argv[2].split(',').map((s) => +s - 1) : [0, 1, 2, 3, 4, 5];
// 3 de cada vez para não estourar o limite da conta
for (let k = 0; k < quais.length; k += 3) await Promise.all(quais.slice(k, k + 3).map(gerar));
