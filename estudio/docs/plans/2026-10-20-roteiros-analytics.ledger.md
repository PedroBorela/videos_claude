# SDD ledger — plan: estudio/docs/plans/2026-10-20-roteiros-analytics.md

Spec: estudio/docs/2026-10-20-roteiros-analytics-design.md (lido).
Ruling: sem git (videos_claude não é repositório) — sem worktree, sem commits, sem scripts task-start/task-done; o registro é este arquivo e os testes `node --test estudio/test/` — custo se errado: sem histórico para reverter; o Pedro não pediu git.
Pre-flight: T3 consome rodarClaude/trecho/regrasVoz de T1/T2 (nomes batem); T4 consome T3+jobClaude (bate); T5 consome rodarClaude/trecho('insights') (bate); T7 consome rotas T4 e produz Roteiros.novo usado por T8 (bate); T8 consome rotas T6 (bate).
Ruling: comando da suíte é `node --test "test/*.test.mjs"` (de dentro de estudio/) — `node --test estudio/test/` falha no Windows tratando a pasta como arquivo — custo se errado: nenhum.
Task 1: complete (tests: node --test test/skillsig.test.mjs → 5/5 pass)
Task 2: complete (tests: node --test "test/*.test.mjs" → 11/11 pass). Ruling: rodarClaude guarda em j.saida o retorno de aoTerminar quando não é undefined (para planejarSemana devolver os ids criados) — custo se errado: nenhum, documentado no módulo.
Task 3: Ruling: schema de ajuste usa campos fixos {alvo, texto, bloco, slide, mensagem} em vez de valor anyOf — structured output do CLI lida melhor com objeto fixo — custo se errado: nenhum (só formato interno).
Task 3: complete (tests: node --test "test/*.test.mjs" → 19/19 pass)
Task 4: Ruling: env ESTUDIO_DADOS no server.mjs troca a pasta-base de roteiros/ e analytics/ (para os testes de rota não sujarem estudio/) — custo se errado: nenhum em produção (sem a env usa o padrão).
Task 4: Ruling: helper falhou() mapeia mensagens de validação para 400 e "skills não encontradas" para 503 só nas rotas novas; rotas antigas seguem com 500 — custo se errado: nenhum.
Task 4: complete (tests: node --test "test/*.test.mjs" → 25/25 pass)
Task 5: Ruling: lerPrints devolve {leituras:[…]} (uma por imagem) em vez de um objeto único — permite soltar vários prints numa chamada — custo se errado: nenhum (front lê o array).
Task 5: complete (tests: node --test test/analytics.test.mjs → 10/10 pass)
Task 6: complete (tests: node --test "test/*.test.mjs" → suíte toda verde)
Task 6: Ruling: post.peca guarda a pasta da peça (campo `pasta` do scan), não `path` — peças do catálogo não têm `path` — custo se errado: nenhum.
Ruling (fora do plano): rodarClaude e ia.mjs passam --strict-mcp-config --setting-sources '' — sem isso cada chamada carregava ~280 mil tokens de MCPs/plugins (US$ 1,16 → 0,008 num 'diga oi') — custo se errado: a IA headless deixa de ver CLAUDE.md/memória do projeto (não usava: os prompts levam tudo que precisam).
Task 7: complete (verificado no navegador: criar → briefing → ganchos → roteiro; levar para Criar vídeo com 7 falas; rodar encadeado corrigido). Task 8: complete (print mock lido com todos os números certos e null onde devia; 5 posts; análise Opus salva; sugestão → roteiro com origem; inspetor mostra desempenho). Ruling: carrossel vai para o Criador como tipo carrossel (slides viram falas) em vez de rascunho no editor de imagem — o editor só edita imagens já renderizadas — custo se errado: o Pedro monta os slides pelo pedido.
Final review: revisor opus (feature-dev:code-reviewer), 3 Important + 3 Minor.
Final: fixed Analytics apagava correções dos outros cartões ao redesenhar — anotar() grava cada campo em x.leitura/x.peca — verificado no navegador (cartão 2 manteve alcance 4321 e peça após salvar o 1).
Final: fixed auditoria/ajuste sobrescreviam edições feitas durante a etapa — revisão `rev` no roteiro + aoTerminar recusa se mudou — test "rodarEtapa falha se o roteiro mudou…" RED→GREEN; UI trava os campos (readonly) e descarrega o debounce antes de cada etapa (verificado no navegador).
Final: fixed job único travava outro roteiro — job.rid + meu(); fim do job redesenha a tela aberta e inicia o briefing pendente — verificado no navegador.
Final: fixed (re-graduado de Minor: grava texto corrompido) UTF-8 cortado entre chunks — StringDecoder no claude.mjs, Buffer.concat no corpo() — tests "stdout em pedaços…" e "corpo grande com acentos…" RED→GREEN.
Final: fixed (re-graduado: derrubaria o servidor) EPIPE no stdin — ouvinte de erro — test "erro no stdin…" RED→GREEN.
Final: fixed (re-graduado: tira o Pedro do Estúdio e perde o que digitava) soltar arquivo no Roteiros — preventDefault + vira fonte de texto na tela de novo roteiro.
Final: minor (deferred): versão das skills com layout diferente devolve trechos vazios em vez de 503.
Final: minor (deferred): CSV — coluna repetida sobrescreve; datas US invertidas (o Pedro confere antes de salvar).
Final: minor (deferred): datas padrão em UTC (depois das 21h vira o dia seguinte); um JSON corrompido esvazia a lista; roteiro restaurado com sufixo _restaurado não aparece.
Suíte final: node --test "test/*.test.mjs" → 47/47. Dados de teste (roteiros/ e analytics/) apagados.
