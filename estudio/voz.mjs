// Para quem é o conteúdo de cada ambiente (projeto) do Estúdio.
// O Pedro na marca dele; num cliente, o público e o tom do cliente. Um ambiente pode trazer a própria voz em
// meta.json → ambientes.<id>.voz = { quem, fala, tom: [..], limites: [..], cta }, e aí ela vale em vez do tom genérico.
// O ambiente também pode trazer um método de conteúdo: ambientes.<id>.metodo = caminho (relativo à raiz do repositório)
// de um texto curto com as regras do método; ele entra no fim das regras, em todo pedido à IA.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readMeta } from './scan.mjs';
import { regrasVoz } from './skillsig.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function metodoDoAmbiente(a) {
  if (!a.metodo) return '';
  try { return fs.readFileSync(path.resolve(RAIZ, a.metodo), 'utf8').trim(); } catch { return ''; }
}

const CLIENTE_GENERICO = 'PT-BR, no tom da marca do cliente: próximo, direto, sem jargão de programação e sem falar do Pedro. Nada de promessas falsas. CTA variado e pelo objetivo (salvar, mandar para alguém, comentar uma opinião, chamar no direct para encomendar/orçar, link na bio); sem automação de direct: nunca "comenta PALAVRA que eu te mando".';

export function vozDoProjeto(projeto, meta = readMeta()) {
  const a = meta.ambientes?.[projeto] || {};
  const regras = regrasVoz();
  if (!projeto || projeto === 'pedroborela') return { quem: `o Pedro Borela (${a.nome || 'pedroborela.dev'}: ${a.sub || 'motion design feito em código'})`, fala: 'o Pedro', regras, proprio: true };
  const v = a.voz || {};
  const lista = (t, xs) => (xs?.length ? `\n${t}:\n${xs.map((x) => `- ${x}`).join('\n')}` : '');
  const texto = v.tom || v.limites
    ? `PT-BR, sem jargão de programação e sem falar do Pedro.${lista('Tom', v.tom)}${lista('Limites que não podem ser quebrados', v.limites)}${v.cta ? `\nCTA: ${v.cta}` : ''}\nSem automação de direct: nunca "comenta PALAVRA que eu te mando".`
    : CLIENTE_GENERICO;
  return {
    quem: v.quem || `o cliente ${a.nome || projeto} (${a.sub || 'cliente do Pedro'}); o Pedro produz o conteúdo, mas o post é da marca do cliente e fala com o público dele`,
    fala: v.fala || 'quem aparece no vídeo pela marca',
    regras: regras.replace(/=== VOZ DO PEDRO ===[\s\S]*$/, '') + '=== VOZ DO PROJETO ===\n' + texto + (a.paleta ? `\nIdentidade visual: ${a.paleta}` : '') + ((m) => (m ? `\n=== MÉTODO DE CONTEÚDO ===\n${m}` : ''))(metodoDoAmbiente(a)),
    proprio: false,
  };
}
