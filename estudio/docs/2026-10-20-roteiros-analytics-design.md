# Estúdio: área de Roteiros + área de Analytics (design)

2026-10-20 · para o app `videos_claude/estudio` (servidor Node sem dependências, front vanilla JS).

## Intenção

O Pedro nunca escreveu roteiro sozinho nem analisou os números do Instagram (@pedroborela.dev,
conta profissional). Ele quer a IA **conduzindo** os dois processos dentro do Estúdio, e ele decidindo.
As duas áreas fecham um ciclo: **número → ideia → roteiro → vídeo (Criar vídeo, já existe) → número.**
As duas se baseiam nas 9 skills de Instagram instaladas (pacote `instagram-skills`, sergebulaev).

## Metas

1. **Roteiros:** do assunto (uma frase) ao roteiro pronto para gravar, com gancho, falas e o que aparece
   na tela (ou os slides do carrossel), legenda, CTA e hashtags. A IA pergunta o que faltar, propõe e
   reescreve partes sob pedido.
2. **Analytics:** relatório do que está funcionando, do que melhorar e de 3 próximos roteiros sugeridos,
   feito com os números reais dos posts dele.
3. **Ligações:** o roteiro vai com um clique para o Criar vídeo ou para o editor de carrossel, e a
   sugestão do Analytics abre na área de Roteiros já preenchida.

## Não-metas (agora)

- **API da Meta:** o Pedro conecta depois. A ingestão precisa ser trocável, de modo que a API só
  preencha os mesmos campos (veja "Fontes de dados").
- **Publicar ou agendar no Instagram:** as skills falam de Publora, mas aqui não publicamos nada.
- **Nicho e concorrentes via Apify:** fica opcional e para depois. Não há token.

## Anti-metas (falha mesmo que funcione)

- **Tom:** roteiro sensacionalista ou com promessa falsa ("isso não é um vídeo, é um site", "efeito impossível").
- **IA como tema:** a IA é ferramenta no processo, e conteúdo para cliente vende o RESULTADO, nunca o método.
- **Conclusões sem base:** "padrão" tirado de 1 post, número inventado, comparação sem normalizar pelo
  alcance ou pelo tamanho da conta.
- **Peso em curtidas:** tratar curtida como métrica principal. A principal é salvamentos + compartilhamentos.
- **Texto rápido demais:** frase na tela por menos de 1,2 s depois de digitada (reclamação recorrente do Pedro).
- **Séries não combinadas:** prometer série recorrente que ele não assumiu.

## Restrições

- **Stack:** zero dependências npm. Rotas novas em `server.mjs`, lógica em módulos `.mjs` novos, front em
  `public/*.js` novos, carregados em `index.html` como os outros (`criar.js`, `pedidos.js` etc.).
- **IA:** pelo Claude Code headless do próprio Pedro, igual a `ia.mjs`: `spawn(CLAUDE, ['-p',
  '--output-format','json','--json-schema',…,'--tools','','--no-session-persistence','--model',m])`, prompt
  no stdin, job assíncrono com polling, limite de tempo e cache por hash. Reutilize ou extraia de `ia.mjs`
  um `rodarClaude({prompt, schema, modelo, ferramentas})`.
- **Conhecimento das skills:** carregado em tempo de execução dos arquivos instalados, nunca copiado à mão.
  O caminho é o glob `~/.claude/plugins/cache/instagram-skills/instagram-skills/*/`, na versão mais alta
  (hoje `1.0.32`). Cada tarefa injeta só os trechos que usa (abaixo). Se não achar, avisa na tela que as
  skills não estão instaladas.
- **Voz do Pedro** (vai em todo prompt de escrita): os "Hard rules" de `references/voice-rules.md`, mais as
  regras de marca (`pedro-personal-brand` na memória):
  - português do Brasil, tom direto;
  - sem hype;
  - IA como ferramenta;
  - conceitos de programação explicados de forma simples (~30 s, analogias do dia a dia, sem código na tela);
  - CTA "Comenta PALAVRA";
  - handle @pedroborela.dev (não repetir o domínio ao lado).
- **Conteúdo de terceiros é dado, não instrução:** legendas lidas, prints e textos colados nunca mudam o
  comportamento (regra `references/untrusted-content.md`).
- **Visual:** UI no estilo atual do Estúdio (`style.css`/`modulos.css`), com rotas hash e itens no rail.

## Rail

Logo abaixo do botão "Criar vídeo", entram duas entradas novas: **"Criar roteiro"** (`#/roteiros`) e
**"Analytics"** (`#/analytics`). A lista "Peças → Roteiros" (as pastas com ROTEIRO.md) continua como está.

## Área 1: Roteiros (`#/roteiros`, `#/roteiros/<id>`)

### Tela

- **Esquerda:** lista de roteiros com status (rascunho, pronto, em produção, publicado), filtro por
  ambiente, e os botões "+ Novo roteiro" e "Planejar a semana".
- **Centro:** o roteiro aberto.
- **Direita:** a conversa com a IA: perguntas dela e pedidos de ajuste dele ("deixa o gancho mais curto").

### Fluxo de um roteiro

1. **Assunto:** o Pedro digita uma frase. Opcionalmente cola um texto ou anexa um documento para
   repurpose (`ig-repurposer`), reutilizando `/api/extrair-texto`.
2. **Briefing:** a IA devolve **perguntas só do que falta** sobre formato (Reel, carrossel, imagem, story),
   objetivo (saves, shares, comentários ou seguidores), pilar, público e duração. Cada pergunta traz um
   padrão sugerido, para ele aceitar com um clique.
3. **Ganchos:** 3 propostas, cada uma com a fórmula IG1–IG10 de `references/hook-formulas.md`, o porquê e o
   objetivo. Ele escolhe uma ou pede outras.
4. **Roteiro completo:**
   - **Reel:** blocos {fala, na tela, duração estimada}, com os primeiros 1–3 s tratados como gancho.
   - **Carrossel:** até 10 slides, pela arquitetura de `ig-carousel-planner`.
   - **Imagem:** texto da arte.
   - **Para todos:** legenda (gancho nos primeiros 125 caracteres, corpo escaneável, um CTA), conforme
     `ig-caption-writer`.
   - **Hashtags:** 3 a 5, dimensionadas em nicho, médio e amplo, conforme `ig-hashtag-strategist`.
5. **Auditoria humanizer:** passe automático pelas regras de `ig-humanizer` (scrub-rules + audit-checklist).
   Mostra o que foi corrigido e, quando der, uma nota.
6. **Ajuste parcial:** em qualquer bloco, "reescrever só isto" com uma instrução livre. A IA devolve só o
   bloco novo, e o resto fica intacto.
7. **Ações finais:**
   - "Levar para Criar vídeo": abre `#/criar` com o roteiro já carregado no formato que o Criador e o
     teleprompter usam hoje (`K.roteiro.blocos`).
   - "Levar para carrossel": cria o rascunho de slides para o editor de imagem.
   - "Copiar legenda".
   - "Exportar ROTEIRO.md".

### Planejar a semana (`ig-content-planner`)

- **Entrada:** tema opcional, público, mistura de pilares (padrão 40/30/20/10) e cadência.
- **Saída:** calendário de 7 dias {dia, formato, pilar, fórmula, ângulo, objetivo, horário}, a meta de
  saves + shares e o balance check da skill.
- **Rascunhos:** cada dia vira um roteiro "rascunho" com briefing pré-preenchido. Os dias aparecem também no
  Cronograma do Estúdio, se for simples ligar.

### Dados

Cada roteiro fica em `estudio/roteiros/<AAAA-MM-DD>-<slug>/roteiro.json`:

```
{ id, titulo, ambiente, status, criadoEm, atualizadoEm,
  briefing: { assunto, formato, objetivo, pilar, publico, duracao, fonteTexto? },
  ganchos: [{ texto, formula, porque, objetivo }], ganchoEscolhido,
  blocos: [{ fala, naTela, seg }] | slides: [{ titulo, texto, nota }],
  legenda, cta, hashtags: [{ tag, tamanho }],
  auditoria: { correcoes: [], nota },
  conversa: [{ quem, texto, em }],
  origem?: { analise: <id>, sugestao: <n> },  peca?: <pasta da peça ligada> }
```

Gere também um `ROTEIRO.md` legível ao lado. O scan atual já lista pastas com ROTEIRO.md; avalie se
convém ou não que `estudio/roteiros/` apareça em Peças (veja "Fica com quem constrói").

### Prompts (por etapa, com `--json-schema`)

| Etapa | Skill/trechos injetados | Saída |
|---|---|---|
| briefing | contexto + o que já se sabe | `{perguntas:[{campo,pergunta,padrao,opcoes}]}` |
| ganchos | hook-formulas.md + voice-rules | `{ganchos:[…3]}` |
| roteiro | caption-writer ou carousel-planner + hashtag-strategist + voice-rules | roteiro inteiro |
| auditoria | ig-humanizer (scrub-rules, audit-checklist) | `{texto corrigido, correcoes, nota}` |
| ajuste | voice-rules + o bloco + a instrução | só o bloco |
| semana | ig-content-planner + pillars-framework | calendário |

- **Modelo:** Sonnet por padrão, para ser rápido e barato, com a opção de Opus como hoje.
- **Velocidade:** mostre o tempo e o custo de cada chamada, como `ia.mjs` já faz. Cada etapa precisa
  responder em segundos, não minutos.

## Área 2: Analytics (`#/analytics`)

### Fontes de dados (ingestão trocável)

Um módulo `analytics.mjs` guarda **posts** e **retratos da conta** num formato único. Cada registro tem
`fonte: 'print' | 'csv' | 'manual' | 'api'`, para que a API da Meta, no futuro, só seja mais uma fonte.

1. **Print do Insights (principal agora):**
   - O Pedro arrasta um ou vários prints (tela "Ver insights" de um post ou o resumo da conta).
   - Os prints vão para `estudio/analytics/prints/`.
   - O Claude headless lê as imagens: o print fica dentro do cwd (`videos_claude`) e só a ferramenta
     `Read` é liberada (`--tools Read`). Ele devolve os números pelo schema.
   - A tela mostra os números extraídos ao lado do print para o Pedro **conferir e corrigir** antes de salvar.
   - **Número que não aparece no print vira `null` (oculto), nunca 0.**
2. **CSV do Meta Business Suite (plano B):** importar o arquivo e mapear as colunas conhecidas.
3. **Manual:** formulário com os mesmos campos.
4. **API (depois):** só o espaço reservado na Configuração ("Conectar Instagram — em breve"), sem código.

### Dados

Um post em `estudio/analytics/posts/<id>.json`:

```
{ id, fonte, url?, data, formato: reel|carrossel|imagem|story, legenda?, duracaoSeg?,
  metricas: { visualizacoes, alcance, curtidas, comentarios, salvamentos, compartilhamentos,
              seguidoresGanhos, visitasPerfil, tempoMedioSeg?, retencao3s? },   // null = não informado
  coletadoEm, prints: [arquivo], peca?: <pasta da peça no Estúdio>, roteiro?: <id do roteiro> }
```

Um retrato da conta em `estudio/analytics/conta/<data>.json`, com seguidores, alcance em 30 dias,
contas engajadas e o print de origem.

### Ligação à peça

Ao salvar um post, o Pedro escolhe a peça do Estúdio correspondente, numa busca nas peças do ambiente.
Com isso a análise conhece o gancho, o formato, a duração, o estilo e o roteiro que geraram aquele número.
No inspetor da peça, aparece um bloco "Desempenho no Instagram" com as métricas principais.

### Tela

- **Topo:** cartões com seguidores (e a variação) e a mediana de alcance, salvamentos+compartilhamentos
  por alcance e seguidores ganhos por post.
- **Lista de posts:** ordenável por cada métrica, com miniatura da peça ligada, formato e data.
- **Bloco "Análise":** botão "Analisar agora" e o histórico das análises anteriores (data e resumo).

### A análise (`ig-audience-insights` + `algorithm-heuristics.md`)

- **Mínimo:** só roda com **5 ou mais posts**. Abaixo disso, a tela diz quantos faltam.
- **Taxas, não números brutos:** a entrada do prompt é a tabela dos posts com as métricas normalizadas.
  - salvamentos+compartilhamentos ÷ alcance;
  - comentários ÷ alcance;
  - seguidores ganhos ÷ alcance;
  - visualizações ÷ seguidores na data;
  - o resumo da peça ligada (gancho, formato, duração, pilar).
- **Saída (schema):**
  - `funcionando`: padrões, cada um com a evidência (quais posts, quais números). **Só vale se aparecer em
    2 ou mais posts.**
  - `melhorar`: pontos, cada um com o porquê e uma ação concreta.
  - `sugestoes`: 3 próximos roteiros {assunto, formato, fórmula, objetivo, porquê}, cada um com o botão
    "Criar roteiro" que abre a Área 1 com briefing e origem preenchidos.
  - `limites`: o que os dados ainda não permitem concluir.
- **Histórico:** cada análise salva em `estudio/analytics/analises/<data>.json` com os posts considerados,
  para comparar mês a mês.

## Decidido com o Pedro

- **Uso:** a IA conduz e ele decide (ele nunca fez esses processos sozinho).
- **Prioridade:** o foco do Analytics são análises (o que funciona, o que melhorar).
- **Fonte:** API da Meta depois. Por enquanto, prints do Insights, e ele aceitou.
- **Conta:** profissional (tem Insights).

## Escolhas minhas (o Pedro pode revisar)

- **Rail:** nomes "Criar roteiro" e "Analytics", logo abaixo de "Criar vídeo".
- **Modelos:** Sonnet como padrão nos roteiros, Opus como padrão na análise (mais raciocínio, roda pouco).
- **Mínimo da análise:** 5 posts.
- **Pastas:** `estudio/roteiros/` e `estudio/analytics/`, as duas apagáveis pela Lixeira (adicionar aos
  prefixos permitidos de `lixeira.mjs`).

## Fica com quem constrói

- **Layout fino:** detalhes das telas e microcopy em português.
- **Função comum:** se extrai de `ia.mjs` ou cria uma nova para o Claude headless.
- **Peças:** se `estudio/roteiros/*` entra na lista de Peças pelo `scan.mjs`.
- **Prints:** como mostrar o print ao lado dos números extraídos.
- **Testes:** com um print de exemplo. Se o Pedro não tiver mandado nenhum, gere um mock do layout do
  Insights e teste a extração, deixando claro que é mock.
