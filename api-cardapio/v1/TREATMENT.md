# API — o cardápio (Swiss Motion Graphics, 1080×1920, 24 fps, 40 s)

Narração: a voz do Pedro (`audio/voz.wav`, 37,6 s), sem TTS. Legendas em português, em layout (Swiss §4), palavra por
palavra no tempo do whisper. Formato vertical para Reels: a grade de 12 colunas vira 6 colunas × módulos quadrados.

Regras do projeto (CLAUDE.md) que mudam o estilo: nada de notas técnicas nos cantos nem moldura (as notas viram
"caption rows" dentro do layout), uma família só (Inter), um acento só (o verde).

## 1. Três estruturas candidatas

1. **O espalhamento (spread) vertical.** Página de cima = um programa, página de baixo = outro, e entre as duas uma
   faixa fina: a API. O pedido é o único elemento verde e viaja entre as páginas. Cada exemplo da narração reaproveita
   o mesmo sistema com outros rótulos. É um "programme" suíço: uma regra, muitas saídas.
2. **O verbete.** "API" como entrada de dicionário: a definição se monta palavra por palavra, os exemplos viram notas
   de rodapé numeradas e o cardápio é uma ilustração tipográfica. É claro, mas estático: a energia de showreel morre.
3. **Do ponto ao sistema.** Um ponto verde na página, a grade cresce a partir dele, e o ponto vira o pedido que vai e
   volta cada vez mais rápido até a parede de sistemas. Tem energia, mas o cardápio (o coração da explicação) fica sem
   lugar.

**Escolha: 1, aberta com o ponto de 3.** O sistema "dois blocos + faixa + pedido verde" é a explicação inteira em
forma gráfica, e repetir a regra com rótulos diferentes é o que torna "API" compreensível. O ponto verde do início
já é o pedido, e o filme termina numa parede de sistemas e no cardápio de novo (eco do começo).

## 2. Logline e arco

Um ponto verde aprende o caminho de um programa até outro e, no fim, a gente vê que todo app que usamos é feito desse
mesmo caminho.

- Setup (0–8 s): "API" é uma palavra que todo mundo diz. O que é? Um jeito combinado de pedir.
- Desenvolvimento (8–22 s): o cardápio (pedido → prato) e o app do tempo (pergunta → 21°).
- Virada (22–31 s): os mesmos pedidos em três apps conhecidos, e depois em todos: a parede.
- Fim (31–40 s): API = cardápio, enunciado gigante; o próximo conceito fica em aberto para o comentário.

## 3. Referência (benchmark)

- **Identidades em movimento de estúdios suíços/holandeses contemporâneos (sistemas tipográficos animados, snaps no
  tempo da música).** Aprender: módulos que "mordem" no beat, escala extrema (um número gigante ao lado de notas de
  19 px), cortes com faca. Não tirar: layouts específicos, cores, marcas.
- **Manual de sinalização de aeroporto/metrô dos anos 70.** Aprender: setas e faixas como linguagem, uma informação
  por linha, leitura instantânea no celular. Não tirar: pictogramas ou tipografia proprietária.

## 4. Lista de planos

Grade: 1080×1920, margens 72 px, 6 colunas de 136 px, calha 24 px, módulo = 160 px. Página `#ECEAE4`, papel `#FFFFFF`,
tinta `#111111`, cinzas `#D4D2CC/#B9B7B1/#8E8C87`, sinal `#22C55E` (o verde do pedroborela.dev).

| # | Tempo | Enquadramento | Movimento | O quê | Por quê |
|---|-------|---------------|-----------|-------|---------|
| 1 | 0,0–4,0 | inserto → geral | grade cresce do ponto; "API" gigante sobe módulo a módulo | ponto verde no beat 0, linhas da grade correm, "API" ocupa a largura; três falas citadas entram como caption rows ("integra com a API", "chave da API", "API do WhatsApp") e são cortadas com faca em "o que é isso?" | gancho em 0 s, escala extrema, a palavra que todos ouvem |
| 2 | 4,0–8,0 | geral | pull-out de "API" até o spread | bloco "programa A" em cima, "programa B" embaixo, a faixa da API no meio; o pedido verde atravessa a faixa (linear) em "pedir alguma coisa" | a regra do filme dita em forma |
| 3 | 8,0–13,0 | geral | pan seco de uma página | o spread vira restaurante: "você" em cima, cozinha (bloco preto fechado) embaixo, e a faixa vira um cardápio de 3 linhas; a linha 01 fica verde, desce para a cozinha e volta como disco (o prato) | a analogia tem que ser vista, não só ouvida |
| 4 | 13,0–16,4 | médio | push-in na página de cima | a página de cima vira um celular (retângulo alto + "app do tempo"); a chuva são linhas verticais desenhadas; "não mede a chuva" → faca corta as linhas | o app como programa A |
| 5 | 16,4–22,6 | geral → inserto | o pedido desce; silêncio de meio compasso; "21°" sobe em degraus | caption row "temperatura em Manhuaçu?", o pedido vai ao bloco "serviço de meteorologia" e volta; "21°" gigante enche a tela do celular em "resposta pronta" | plano assinatura: escala extrema + a primeira resposta |
| 6 | 22,6–28,0 | três células | split em 3 células iguais | uma célula por exemplo, cada uma com seu mini-spread e seu pedido verde: "login com Google", "mapa no app de delivery", "mensagem automática no WhatsApp" (só texto, sem logos) | ritmo de catálogo, pace ladder |
| 7 | 28,0–31,6 | parede | pull-out até uma parede de 4×6 sistemas | todos os pedidos andando ao mesmo tempo; em "por uma API" todas as faixas ficam pretas no mesmo beat | escala: é sempre assim |
| 8 | 31,6–34,6 | geral | push-in num módulo da parede até o cardápio | o cardápio do plano 3 volta, grande; o enunciado "API é o cardápio que um sistema oferece pros outros" monta palavra por palavra | eco do meio do filme, a definição final |
| 9 | 34,6–40,0 | geral | re-flow | os elementos são cortados com faca; a grade fica vazia e se enche com os próximos conceitos em cinza (front-end, banco de dados, deploy, cache, webhook) + uma linha vazia com o ponto verde piscando; "comenta aí" e "@borelacoding" alinhados à esquerda | fim: a pergunta para o público |

## 5. Beat sheet (120 BPM, 1 beat = 0,5 s, compasso = 2 s)

| s | o que acontece |
|---|----------------|
| 0,0 | ponto verde (beat 0), hairlines da grade correm |
| 0,5–1,9 | "API" sobe em 3 degraus (beats 1, 2, 3) |
| 2,0 | "API" assenta (a voz diz "API" em 1,9) |
| 2,5 / 3,0 / 3,5 | três caption rows citadas entram |
| 3,5–4,0 | faca corta as três ("o que é isso?") |
| 4,0 | pull-out: spread (A, faixa, B) |
| 5,5–7,0 | pedido verde desce de A até B (linear) |
| 8,0 | pan de página → restaurante |
| 9,5 | cozinha fecha (bloco preto) em "não entra na cozinha" |
| 11,0 | linha 01 do cardápio fica verde em "escolhe … cardápio" |
| 11,5–12,0 | o pedido desce; volta como disco em "recebe o prato" (12,5) |
| 13,0 | push-in: celular, app do tempo, chuva desenhando |
| 15,0 | faca na chuva ("não mede a chuva") |
| 16,5 | caption "pergunta pra um serviço de meteorologia" |
| 17,0–18,5 | pedido desce até "serviço de meteorologia" |
| 19,0 | caption row "temperatura em Manhuaçu?" |
| 20,5–21,0 | meio compasso sem bateria |
| 21,0–21,5 | pedido volta; 21,5 "21°" bate (thunk) e sobe em degraus |
| 22,5 | split em 3 células |
| 23,0 / 24,0 / 26,0 | cada célula acende na palavra (Google / mapa / WhatsApp) |
| 28,0 | pull-out para a parede 4×6 |
| 30,5 | todas as faixas pretas ("por uma API") |
| 31,5 | push-in até o cardápio |
| 32,0–34,0 | enunciado monta palavra por palavra |
| 34,5 | faca: tudo sai; os próximos conceitos entram em cascata |
| 36,5 | "comenta aí" |
| 37,5–40,0 | segura; o ponto verde pisca na linha vazia; parada seca de tudo em 39,5 |

## 6. Cue map

- Tempo único 120 BPM, 20 compassos de 4/4. Snaps começam uma colcheia antes (0,25 s) e chegam no beat.
- Instrumentação: motorik/minimal techno sintetizado em numpy: bumbo, chimbal fechado em colcheias, baixo em
  semicolcheias (pedal), marimba sintética (FM) com um ostinato de 4 notas; um instrumento entra por "regra" nova.
  - 0–8: só chimbal + marimba (grade sendo desenhada) → bumbo entra em 4,0 (o spread).
  - 8–13: + baixo. 13–22: igual, mais leve sob a voz; 20,5–21,0 bateria e baixo mudos.
  - 22,5–31,5: banda inteira (o ritmo de catálogo); 28,0 sobe uma oitava no ostinato (a parede).
  - 31,5–34,5: só marimba e baixo (a definição precisa ser ouvida). 34,5–39,5: volta o motorik, parada seca em 39,5.
- O pedido verde é o único elemento que "canta": um seno que desliza com a posição dele (grave em cima → agudo
  embaixo, e de volta).
- Todos os onsets visuais caem em frames inteiros; `beats.json` guarda a grade; `cuecheck` compara.

## 7. Som

| Seção | Ambiência | Foley | Música |
|-------|-----------|-------|--------|
| 1 abertura | papel (ruído rosa bem baixo) | carimbo no ponto, "clack" de tipo móvel em cada degrau do API, guilhotina na faca | chimbal + marimba |
| 2 spread | papel | papel deslizando no pull-out, bloco "snap" em A e B | + bumbo |
| 3 cardápio | papel | papel no pan, "thump" de feltro na cozinha fechando, seno do pedido, "clack" no prato | + baixo |
| 4–5 app do tempo | papel | linha da pena "tss" na chuva, guilhotina, seno, silêncio, "thunk" de numeral no 21° | mais leve, mudo antes do 21° |
| 6–7 exemplos/parede | papel | snap por célula, 3 senos em acorde na parede, carimbo nas faixas pretas | banda inteira, oitava acima |
| 8 definição | papel | clack por palavra-chave | marimba + baixo |
| 9 fim | papel | guilhotina, cascata de "clack" leves, um tique por piscada | motorik, parada seca |

Mix: voz comprimida, ≥ 6 dB acima da música; música abaixa ~10 dB sob a voz; −14 LUFS no master; sem grão.

Duas quase-silêncios: 20,5–21,0 (antes do 21°) e 39,5–40,0 (fim). Som como transição: o papel do pan começa antes do
corte em 8,0 (J-cut) e o seno do pedido atravessa o corte de 22,5 (L-cut).

## 8. Legenda e tipografia

- Inter 400/500/700/900 (OFL), só ela. Títulos em caixa baixa, tracking −2 % acima de 90 px, alinhados à esquerda.
- A legenda é parte do layout: um lead-in pequeno em cinza + a frase em bold grande, sempre na coluna 1, na zona
  inferior livre do layout, revelada palavra por palavra no tempo da voz e mantida ≥ max(1,8 s, fala + 0,6 s).
- Caption rows: 22 px, 500, regra de 1 px acima. Nenhum texto em cantos, nenhuma moldura.
- Marcas (Google, WhatsApp) aparecem só como palavras na legenda, nunca como logo.

## 9. O que mudou na produção

- 21°: em vez de subir em degraus em coordenadas de tela, o número troca dentro do celular ("?°" → "21°") e o
  push-in amplia o próprio celular até o número encher a tela (mais legível, sem cortar o numeral no meio do zoom).
- O push-in final cai em 31,75 (não 32,0), para a definição começar já sobre o preto.
- Legendas: a linha anterior vira o lead-in cinza acima da atual quando o tempo mínimo dela ainda não acabou.
- Música abaixa ~14 dB sob a voz (a gravação de WhatsApp é comprimida; com −10 dB duas palavras se perdiam).
- Master: `master.sh` (loudnorm em duas passagens, −14 LUFS, CRF 16) no lugar do `mux.sh` da biblioteca, cuja
  checagem de duração lê errado a janela de 3 s do loudnorm no Windows.
