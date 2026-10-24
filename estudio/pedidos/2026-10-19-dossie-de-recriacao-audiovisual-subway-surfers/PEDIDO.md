# Pedido: Dossiê de recriação audiovisual — Subway Surfers

Criado no Estúdio em 19/10/2026, 00:10:25. Pasta: `estudio/pedidos/2026-10-19-dossie-de-recriacao-audiovisual-subway-surfers/`.

## Brief

Gancho: o jogo ainda fatura mais de 60 milhões de dólares por ano (segundo o narrador do reel original) porque muda conforme a forma de monetizar cada jogador. Mensagem: regras em JSON, até 158 informações do perfil e mais de 100 variantes em teste decidem preço, anúncios e melhorias; o exemplo do hoverboard (300 moedas com anúncio vs 1000 sem) mostra isso. CTA: perguntar nos comentários o que o público quer ver a seguir. Tudo atribuído à fonte original e com código reconstituído/fictício, nunca apresentado como extração literal.

## Formato

- Ambiente: pedroborela.dev
- Tipo: reel · 9:16 · duração livre (segue a voz/roteiro, estimativa ~113 s)
- Estilo base: livre


## Roteiro: Como o Subway Surfers decide quanto extrair de você

Fonte: Reel_01_Subway_Surfers_Dossie.docx · 6 falas · 230 palavras · ~113 s a 125 palavras/min.

| # | Tempo | Fala (VO) | Na tela |
|---|---|---|---|
| 1 | 0:00–0:11 | Eu fui atrás de entender como o Subway Surfers, mesmo 13 anos depois, ainda faz mais de 60 milhões de dólares por ano. Segundo uma análise de engenharia reversa, o motivo é que o próprio jogo muda de acordo com a forma de ganhar dinheiro com você. | Pedro em close vertical, corte seco para o título em tipografia bold e um número '$60M/ano' que sobe em contagem com microzoom; gameplay próprio ou fictício de corredor atrás, palavras-chave (13 anos, engenharia reversa) estouram no acento amarelo. Legendas grandes palavra por palavra. Novo elemento a cada 2 a 3 s. |
| 2 | 0:11–0:21 | Pelo que essa análise mostra, o jogo roda um mecanismo de regras em cima do perfil do jogador, com até 158 informações: se você já pagou, quanto gastou, quantas horas faz desde o último anúncio e até se tem outros jogos da empresa instalados. | Tela de código escura (#0B0D12) com o enum reconstituído legível por inteiro; dimmer atenua o resto, caixa de destaque (15–25% de opacidade, borda leve) percorre TotalGames, TotalIAPs, TotalIAPCurrencySpent, NumSessions, DaysPlayed, HoursSinceLastAdWatch; câmera virtual dá zoom progressivo a 105–160%. Contador '158' aparece no canto da região focal. Rótulo 'reconstituição ilustrativa'. · Novo bloco C# (requirements.cs): destaque desce por IsNonPayee, IsPayee, InPeriodOfGrace, PlatformIOS, PlatformAndroid, Region no ritmo da fala; linha ativa em amarelo, restante escurecido por máscara. Zoom suave acompanha a linha. |
| 3 | 0:21–0:30 | Essas regras definem o preço da loja, os anúncios, quais melhorias aparecem e quando, e até a velocidade máxima das corridas. E elas chegam como arquivos JSON, baixados do servidor. | Mockup de editor com abas adplacements.json, promotions.json, spawnchances.json. Código inteiro primeiro; retângulo luminoso recorta a regra adOffer_keys_promo e o zoom acompanha: type (HoursSinceLastAdWatch), depois operator (GreaterEqual) e value (168). · Alterna entre dois clipes de gameplay próprio (corrida lenta vs rápida, com indicador de velocidade) e runconfiguration.json com speedConfigId em foco. Lista de arquivos de servidor fictícia desliza e cada item acende; ícone de download. Sem URLs reais. |
| 4 | 0:30–0:40 | Isso pode ser alterado para qualquer jogador, a qualquer momento. Segundo o autor da análise, são 112 versões em teste agora, e cada anúncio que você vê é registrado com a receita e a variante do experimento. | Cortes de 1–2 s entre clipes A/B de gameplay com cartelas de rótulo (variante A, B, C) e contador 112 subindo; cronômetro curto. Atribuição visível 'segundo o autor da análise'. · JSON analytics.json ocupa o quadro; campos placement (RewardDoubler), ad_network (Unity) e revenue acendem um a um enquanto os demais reduzem; revenue ganha microzoom. Rótulo 'exemplo ilustrativo'. |
| 5 | 0:40–0:51 | Por exemplo: dependendo da variante, o mesmo hoverboard pode custar até três vezes mais moedas e ainda perder a opção de pagar assistindo anúncio. Ou seja, não é só o jogo que você conheceu. Ele foi ajustado por anos, com milhões de jogadores e mais de cem versões ao mesmo tempo. | Mockup fictício de loja com um hoverboard genérico. Split: variante A (300 moedas, alternativa Ads) e variante B (1000 moedas, sem anúncio) em dois blocos JSON; destaque em 300 e Ads, corte para 1000, seta e etiqueta '300 → 1000' com ×3 em acento. Fechamento da cena com 'milhões de jogadores, 100+ versões'. · Sequência de gameplay próprio acelerando, legendas grandes palavra por palavra, depois Pedro de volta em close para a pergunta; CTA 'O que você quer ver a seguir?' e marca @borelacoding. |
| 6 | 0:51–0:56 | Tudo para descobrir quanto o jogo consegue tirar de você. Me conta nos comentários o que você quer ver a seguir. | Sequência de gameplay próprio acelerando, legendas grandes palavra por palavra, depois Pedro de volta em close para a pergunta; CTA 'O que você quer ver a seguir?' e marca @borelacoding. |

## Plano de produção (análise IA · sonnet · Reel_01_Subway_Surfers_Dossie.docx)

Gancho: o jogo ainda fatura mais de 60 milhões de dólares por ano (segundo o narrador do reel original) porque muda conforme a forma de monetizar cada jogador. Mensagem: regras em JSON, até 158 informações do perfil e mais de 100 variantes em teste decidem preço, anúncios e melhorias; o exemplo do hoverboard (300 moedas com anúncio vs 1000 sem) mostra isso. CTA: perguntar nos comentários o que o público quer ver a seguir. Tudo atribuído à fonte original e com código reconstituído/fictício, nunca apresentado como extração literal.

### Checklist

- [x] **Pedro** · gravar: Gravar as falas em PT-BR (close vertical, voz limpa) — Seguir o texto de 'falas', mantendo as atribuições ('segundo…').
- [x] **Pedro** · decidir: Decidir se o Pedro aparece em vídeo ou só voz — O original tem close do apresentador; sem vídeo, o gancho vira tipografia + gameplay.
- [x] **Pedro** · verificar: Confirmar a fonte da análise e se pode citá-la — Nome/autor do reel original para o crédito na legenda e na descrição.
- [ ] **Claude** · criar: Gameplay de runner próprio ou fictício (3 momentos) — Corredor genérico em código, sem assets do Subway Surfers.
- [x] **Claude** · criar: Editor de código fictício com C# e JSON reconstituídos — Fundo #0B0D12, JetBrains Mono, destaque 15–25%, zoom 105–160%.
- [ ] **Claude** · criar: Mockup de loja, hoverboard genérico e variantes A/B — Sem logos nem arte do jogo.
- [x] **Claude** · criar: Alinhar legendas e cenas à voz gravada — Usar legendas-voz palavra por palavra e a tabela de cenas.
- [x] **Claude** · criar: Trilha sintetizada no beat e SFX da biblioteca — trilha-numpy em beats.json, -14 LUFS.
- [x] **Claude** · verificar: Contact sheet por batida e notas 1–10 antes do render final — Corrigir os 3 piores até tudo 8+; render com node render.mjs, H.264 yuv420p CRF 16, 1080x1920 a 30 fps.

### Cenas

| # | Tempo | Cena | Na tela | Efeitos | Assets | Transição |
|---|---|---|---|---|---|---|
| 1 | 0:00–0:11 | Gancho: 60 milhões por ano | Pedro em close vertical, corte seco para o título em tipografia bold e um número '$60M/ano' que sobe em contagem com microzoom; gameplay próprio ou fictício de corredor atrás, palavras-chave (13 anos, engenharia reversa) estouram no acento amarelo. Legendas grandes palavra por palavra. Novo elemento a cada 2 a 3 s. | `crt-vhs`, `legendas-voz`, `digital-zoom` | Pedro grava: Gravação do Pedro em vídeo vertical falando o gancho<br>criar em código: Gameplay de corrida de runner próprio/fictício (3 momentos distintos), sem usar imagens do jogo original<br>usar: Impacto no número de receita (`sfx_lib/sounds/cinematic_boom.wav`)<br>usar: Whoosh de corte entre close e título (`sfx_lib/sounds/woosh.wav`) | Corte rápido com glitch curto para a tela de código |
| 2 | 0:11–0:16 | Enum UserStatKind | Tela de código escura (#0B0D12) com o enum reconstituído legível por inteiro; dimmer atenua o resto, caixa de destaque (15–25% de opacidade, borda leve) percorre TotalGames, TotalIAPs, TotalIAPCurrencySpent, NumSessions, DaysPlayed, HoursSinceLastAdWatch; câmera virtual dá zoom progressivo a 105–160%. Contador '158' aparece no canto da região focal. Rótulo 'reconstituição ilustrativa'. | `hud-holograma`, `ascii-terminal` | criar em código: Editor de código fictício com user-stats.cs reconstituído (C#, JetBrains Mono), animado em canvas/HTML<br>usar: Digitação do código (`sfx_lib/sounds/typing_soft.wav`)<br>usar: Clique a cada item destacado (`sfx_lib/sounds/click.wav`) | Corte seco para novo bloco de código |
| 3 | 0:16–0:21 | Enum RequirementType | Novo bloco C# (requirements.cs): destaque desce por IsNonPayee, IsPayee, InPeriodOfGrace, PlatformIOS, PlatformAndroid, Region no ritmo da fala; linha ativa em amarelo, restante escurecido por máscara. Zoom suave acompanha a linha. | `hud-holograma` | criar em código: requirements.cs reconstituído como texto editável com realce de linha<br>usar: Tique de seleção por linha (`sfx_lib/sounds/select.wav`) | Push-in rápido para o JSON |
| 4 | 0:21–0:24 | JSON de regras | Mockup de editor com abas adplacements.json, promotions.json, spawnchances.json. Código inteiro primeiro; retângulo luminoso recorta a regra adOffer_keys_promo e o zoom acompanha: type (HoursSinceLastAdWatch), depois operator (GreaterEqual) e value (168). | `transicoes-v1`, `hud-holograma` | criar em código: JSON sintético de regra de anúncio em editor fictício<br>usar: Whoosh da transição de zoom (`sfx_lib/sounds/deep_whoosh.wav`) | Zoom-through para o gameplay |
| 5 | 0:24–0:30 | Velocidade e arquivos do servidor | Alterna entre dois clipes de gameplay próprio (corrida lenta vs rápida, com indicador de velocidade) e runconfiguration.json com speedConfigId em foco. Lista de arquivos de servidor fictícia desliza e cada item acende; ícone de download. Sem URLs reais. | `transicoes-v1`, `vj-15-looks` | criar em código: Dois clipes demonstrativos de velocidade (gameplay próprio/fictício)<br>criar em código: runconfiguration.json e lista de arquivos fictícia<br>usar: Carregamento de dados (`sfx_lib/sounds/data_loading.wav`) | Corte no beat para as variantes |
| 6 | 0:30–0:35 | 112 variantes em teste | Cortes de 1–2 s entre clipes A/B de gameplay com cartelas de rótulo (variante A, B, C) e contador 112 subindo; cronômetro curto. Atribuição visível 'segundo o autor da análise'. | `vj-15-looks`, `digital-zoom` | criar em código: Clipes A/B de gameplay próprio com cartelas<br>usar: Pop a cada troca de variante (`sfx_lib/sounds/ui_pop.wav`) | Corte seco para o JSON de analytics |
| 7 | 0:35–0:40 | Evento ad_impression | JSON analytics.json ocupa o quadro; campos placement (RewardDoubler), ad_network (Unity) e revenue acendem um a um enquanto os demais reduzem; revenue ganha microzoom. Rótulo 'exemplo ilustrativo'. | `hud-holograma`, `ascii-terminal` | criar em código: JSON ilustrativo de ad_impression com cursor/caixa de foco<br>usar: Notificação no campo de receita (`sfx_lib/sounds/notification.wav`) | Push-in para a loja |
| 8 | 0:40–0:50 | Hoverboard: 300 contra 1000 | Mockup fictício de loja com um hoverboard genérico. Split: variante A (300 moedas, alternativa Ads) e variante B (1000 moedas, sem anúncio) em dois blocos JSON; destaque em 300 e Ads, corte para 1000, seta e etiqueta '300 → 1000' com ×3 em acento. Fechamento da cena com 'milhões de jogadores, 100+ versões'. | `swiss-grid`, `hud-holograma` | criar em código: Mockup de loja e hoverboard fictício, etiquetas de preço, indicador de anúncio<br>criar em código: JSON das variantes A e B (products.json sintético)<br>usar: Impacto na revelação do 1000 (`sfx_lib/sounds/impact_ring.wav`) | Light sweep para o fechamento |
| 9 | 0:50–0:56 | Fechamento e CTA | Sequência de gameplay próprio acelerando, legendas grandes palavra por palavra, depois Pedro de volta em close para a pergunta; CTA 'O que você quer ver a seguir?' e marca @borelacoding. | `light-sweep`, `legendas-voz`, `glass-blob` | Pedro grava: Pedro em close com CTA<br>criar em código: Gameplay próprio final<br>usar: Assinatura final (`sfx_lib/sounds/logo_sting.wav`) | Fim com logo sting |

### Riscos

- Marca, nome, ícone e gameplay do Subway Surfers pertencem a terceiros: não usar imagens ou capturas do jogo; usar runner e loja fictícios.
- Os números (60 milhões por ano, 158 informações, 112 variantes, 3x no preço) vêm de uma análise de terceiros, não verificada; o dossiê diz que a transcrição é reconstruída e os tempos aproximados. Sempre dizer 'segundo a análise'.
- Código e JSON são reconstituições parciais, não o código-fonte original: rotular como ilustrativos e não apresentar como extração literal.
- Não reproduzir URLs privadas, credenciais ou arquivos reais de servidor.
- Crédito ao autor do reel original na legenda e na descrição; confirmar se a recriação exige autorização.
- Música de fundo licenciada do original não pode ser usada; usar trilha própria sintetizada.
- Tom: não insinuar manipulação ilegal; é teste A/B comum e o vídeo deve dizer isso com neutralidade.

### Perguntas em aberto

- Qual é o nome/autor do reel original para citar a fonte, e você tem autorização para recriá-lo?
- O Pedro aparece em vídeo (close) ou só voz com visuais em código?

## Efeitos escolhidos (na ordem)

1. **CRT / VHS** (`crt-vhs`) — vj_reel/src/shaders.js
2. **Alinhamento à voz** (`legendas-voz`) — jogo-que-te-avalia/timing.mjs
3. **Digital zoom** (`digital-zoom`) — acervo/efeitos/EFEITOS_VIDEO.md
4. **HUD holograma** (`hud-holograma`) — apresentacao_marca/src/hud.js
5. **Terminal ASCII âmbar** (`ascii-terminal`) — jogo-que-te-avalia/src/term.js
6. **Transições do API v1** (`transicoes-v1`) — api-cardapio/v1/film.js
7. **15 looks VJ** (`vj-15-looks`) — vj_ref/estilo-vj/timeline.json
8. **Grid suíço** (`swiss-grid`) — neue_musik_reel/src/engine.js
9. **Varredura de luz** (`light-sweep`) — apresentacao_marca/src/light.js
10. **Clawd em aquarela** (`clawd-aquarela`) — claude_animation_base/src/clawd.js
11. **Hairline** (`hairline`) — neue_musik_reel/hair.html

## Som

- Trilha: ambiente
- SFX: woosh
- SFX: cinematic_boom
- SFX: typing_soft
- SFX: click
- SFX: select
- SFX: deep_whoosh
- SFX: data_loading
- SFX: ui_pop
- SFX: notification
- SFX: impact_ring
- SFX: logo_sting
- SFX: scitech
- Voz: anexo

## Assets do Estúdio para usar

- `sfx_lib/sounds/cinematic_boom.wav`
- `sfx_lib/sounds/woosh.wav`
- `sfx_lib/sounds/typing_soft.wav`
- `sfx_lib/sounds/click.wav`
- `sfx_lib/sounds/select.wav`
- `sfx_lib/sounds/deep_whoosh.wav`
- `sfx_lib/sounds/data_loading.wav`
- `sfx_lib/sounds/ui_pop.wav`
- `sfx_lib/sounds/notification.wav`
- `sfx_lib/sounds/impact_ring.wav`
- `sfx_lib/sounds/logo_sting.wav`

## Arquivos enviados

- `arquivos/voz/take_Dossie-de-recriacao-audiovisua_000211.webm` — vídeo com câmera · fala 1 · 0:15
- `arquivos/voz/voz_Dossie-de-recriacao-audiovisua_000253.webm` — voz · fala 2 · 0:16
- `arquivos/voz/voz_Dossie-de-recriacao-audiovisua_000322.webm` — voz · fala 3 · 0:13
- `arquivos/voz/voz_Dossie-de-recriacao-audiovisua_000340.webm` — voz · fala 4 · 0:13
- `arquivos/voz/voz_Dossie-de-recriacao-audiovisua_000402.webm` — voz · fala 5 · 0:18
- `arquivos/voz/take_Dossie-de-recriacao-audiovisua_000533.webm` — vídeo com câmera · fala 6 · 0:08
- `arquivos/assets/Subway-surfers-SnapYT.App.mp4`
- `arquivos/assets/FirstAvatar.webp`
- `arquivos/assets/81OeYgXXBJS._UF1000,1000_QL80_.jpg`

Lista completa com tamanhos em `arquivos.json`.

## Para o Claude

Crie o vídeo seguindo CLAUDE.md (render contract, contact sheet por beat, notas 8+). Use os efeitos na ordem acima,
reaproveitando o código indicado em cada um. Cadastre a peça nova em estudio/meta.json com ambiente, tipo e `usa`.
