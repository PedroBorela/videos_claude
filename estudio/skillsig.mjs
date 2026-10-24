// Skills de Instagram (pacote instagram-skills instalado no Claude Code): lê, em tempo de execução, os trechos que
// cada etapa de Roteiros/Analytics injeta no prompt. Nada é copiado para cá; muda junto com a versão instalada.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const BASE = path.join(os.homedir(), '.claude', 'plugins', 'cache', 'instagram-skills', 'instagram-skills');

export const TRECHOS = {
  ganchos: ['references/hook-formulas.md'],
  voz: ['references/voice-rules.md'],
  legenda: ['skills/ig-caption-writer/SKILL.md', 'skills/ig-caption-writer/references/caption-checklist.md'],
  carrossel: ['skills/ig-carousel-planner/SKILL.md', 'skills/ig-carousel-planner/references/slide-architecture.md'],
  hashtags: ['skills/ig-hashtag-strategist/SKILL.md'],
  humanizer: ['skills/ig-humanizer/references/scrub-rules.md', 'skills/ig-humanizer/references/audit-checklist.md'],
  semana: ['skills/ig-content-planner/SKILL.md', 'skills/ig-content-planner/references/pillars-framework.md'],
  repurpose: ['skills/ig-repurposer/SKILL.md'],
  insights: ['skills/ig-audience-insights/SKILL.md', 'references/algorithm-heuristics.md'],
  naoConfiavel: ['references/untrusted-content.md'],
};

export const VOZ_PEDRO = `Escreva em português do Brasil, direto, sem sensacionalismo nem promessas falsas (nada de "isso não é um vídeo, é um site", "efeito impossível", "parece caro").
IA é ferramenta no processo, não o tema. Para cliente, venda o resultado (atenção, ser lembrado, mensagens), nunca o método.
Conceitos de programação: simples, ~30 s, analogia do dia a dia, sem código na tela.
Toda frase na tela fica ≥ 1,2 s depois de terminar de aparecer (regra de produção: respeite nos tempos, não escreva isso no roteiro).
CTA: um só, escolhido pelo objetivo do post, e diferente de um post para outro. NÃO há automação de direct (sem ManyChat): nunca "Comenta PALAVRA que eu te mando…" nem qualquer promessa de enviar algo por DM em troca de comentário. Varie entre: salvar para usar depois (saves); mandar para alguém específico ("manda pra quem…") (shares); responder uma pergunta concreta ou dar a opinião nos comentários (comments); seguir para ver os próximos vídeos (follows); link na bio; chamar no direct para conversar sobre um projeto (conversa manual, sem palavra-chave). Handle: @pedroborela.dev (não repetir o domínio pedroborela.dev ao lado).
Não prometa séries recorrentes.`;

const versao = (s) => s.split('.').map(Number);
const maior = (a, b) => { const x = versao(a), y = versao(b); for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; } return 0; };

export function pastaSkills(base = BASE) {
  let nomes;
  try { nomes = fs.readdirSync(base, { withFileTypes: true }).filter((d) => d.isDirectory() && /^\d+(\.\d+)*$/.test(d.name)).map((d) => d.name); } catch { return null; }
  if (!nomes.length) return null;
  nomes.sort(maior);
  return path.join(base, nomes.at(-1));
}

const ler = (dir, rel) => { try { return fs.readFileSync(path.join(dir, rel), 'utf8').replace(/\r\n/g, '\n'); } catch { return null; } };

export function trecho(nome, base = BASE) {
  const dir = pastaSkills(base);
  if (!dir) throw new Error('skills de Instagram não encontradas (instale o plugin instagram-skills no Claude Code)');
  return (TRECHOS[nome] || []).map((rel) => { const t = ler(dir, rel); return t == null ? '' : `=== ${rel} ===\n${t.trim()}\n`; }).filter(Boolean).join('\n');
}

export function regrasVoz(base = BASE) {
  const dir = pastaSkills(base);
  if (!dir) throw new Error('skills de Instagram não encontradas (instale o plugin instagram-skills no Claude Code)');
  const voz = ler(dir, 'references/voice-rules.md') || '';
  const hard = (voz.match(/## Hard rules\n([\s\S]*?)(?=\n## |$)/) || [, ''])[1].trim();
  const nc = (ler(dir, 'references/untrusted-content.md') || '').split(/\n\s*\n/).map((p) => p.trim()).find((p) => p && !p.startsWith('#')) || '';
  return `=== REGRAS DE VOZ (instagram-skills) ===\n${hard}\n\n=== CONTEÚDO DE TERCEIROS ===\n${nc}\n\n=== VOZ DO PEDRO ===\n${VOZ_PEDRO}\n`;
}
