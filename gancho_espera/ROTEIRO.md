# Roteiro: "Você ficou 7 segundos olhando um site que não existe" (Reel 9:16, ~30 s)

Mesma estrutura do reel do balão da FYD Studios: espera sem fala, revelação de que a espera era o argumento, espelho
do espectador, aplicação pra quem contrata, assinatura e CTA de uma palavra.

## O gancho: troca do balão e da agulha

A regra do original é **uma ação prestes a acontecer + um número que conta até ela**. O objeto precisa ser entendido em
meio segundo, sem texto, e o desfecho tem que ser satisfatório (o estouro). Para pedroborela.dev o objeto deve ser algo
de site/código, pra revelação depois amarrar com o serviço.

| # | Objeto (no lugar do balão) | "Agulha" | Contador | Por que funciona pra você |
|---|---|---|---|---|
| **A (recomendado)** | Torre de Jenga feita de blocos `<div>`, `<nav>`, `<footer>` | Cursor puxando um bloco da base, devagar | `MS ATÉ O LAYOUT QUEBRAR` 2400 → 0 | Jenga já é tensão pura e todo mundo conhece. "Layout quebrado" é dor real de cliente. |
| B | Barra de carregamento travada em 99% | Cursor girando, a barra sobe 0,1% por vez | `PIXELS PRA CARREGAR` 184 → 1 | Todo mundo já esperou isso. Liga direto com velocidade de site. |
| C | A bolha de vidro do seu portfólio (GlassBlob) | Cursor-alfinete descendo até a superfície, que afunda | `FRAMES PRA ESTOURAR` 184 → 029 | Mais fiel ao original e usa sua assinatura visual real. Perde um pouco de surpresa por ser parecido demais com o balão. |
| D | Copo de vidro na beira de uma mesa | Cursor de mouse empurrando ele aos poucos (estilo gato) | `PX ATÉ A BORDA` 120 → 3 | Universal e engraçado; o cursor é a ponte com o mundo web. |
| E | Botão "COMPRAR" gigante | Cursor parado em cima, tremendo, prestes a clicar | `MS PRO CLIQUE` 900 → 12 | É literalmente o que o cliente quer do site; a revelação fica fácil. |

Fico com **A**: tem tensão física (o balão), contador (frames to impact) e a quebra que nunca vem, e ainda entrega a
metáfora do serviço (estrutura bem feita não cai). **B** é a reserva se quiser algo mais simples de produzir.

## Roteiro (versão A, Jenga de tags)

| # | Tempo | NARRAÇÃO | NA TELA |
|---|-------|----------|---------|
| 1 | 0–1,8 s | *(sem fala; só som de madeira rangendo)* | Fundo preto. Torre de blocos com tags em mono (`<header>`, `<div>`, `<section>`...), um verde #22C55E. Cursor encosta no bloco da base. Contador grande: `MS ATÉ O LAYOUT QUEBRAR · 2400`. |
| 2 | 1,8–7,2 s | *(sem fala)* | **Corte** pra close. O bloco sai 1 px por vez; a torre balança, um bloco do topo escorrega. O contador cai rápido até `0290`. Contador pequeno `watching: 00:05` sobe no canto da fala. Algo novo a cada ~2 s: rachadura, bloco escorrega, poeira de pixels. |
| 3 | 7,2–13,9 s | **"Você ficou sete segundos olhando uma torre cair. Uma torre que nem existe. É só código."** | Câmera abre devagar; a torre vira wireframe por um instante e mostra as linhas de código que a desenham. O contador congela em `0029`. |
| 4 | 13,9–16 s | **"E você ainda tá esperando ela cair."** | O cursor dá mais um puxão mínimo. Contador `0028`. |
| 5 | 16–21,7 s | **"Agora imagina que essa torre fosse o seu site. É isso que eu faço: sites que ninguém consegue passar reto."** | **Corte**: a torre aparece dentro de um celular, no meio de um feed/navegador, com o domínio `seumarca.com.br` na barra. O dedo rola o feed e para nela. |
| 6 | 21,7–26,4 s | *(trilha sobe, sem fala, ou)* **"E que não quebram."** | **Corte** de volta ao cursor. Ele solta o bloco; em vez de cair, a torre se reorganiza e os blocos se encaixam formando `pedroborela.dev`. O contador vira `0`. |
| 7 | 26,4–30 s | **"Comenta SITE que eu te mando uma ideia de animação pro seu site, de graça."** | `comenta SITE` grande, `@pedroborela.dev` embaixo. A torre/logo respira de leve. |

**Texto corrido (pra gravar):**

> Você ficou sete segundos olhando uma torre cair. Uma torre que nem existe. É só código.
> E você ainda tá esperando ela cair.
> Agora imagina que essa torre fosse o seu site. É isso que eu faço: sites que ninguém consegue passar reto.
> E que não quebram.
> Comenta SITE que eu te mando uma ideia de animação pro seu site, de graça.

São cerca de 50 palavras, perto das 49 do original. Fala só a partir de 7,2 s.

### Se usar a versão B (carregamento em 99%)
Troque as falas 3, 4 e 6:
- 3: "Você ficou sete segundos esperando uma barra carregar. Ela não carrega nada."
- 4: "E você ainda tá esperando chegar em cem."
- 6: a barra chega em 100% e "abre" o logo `pedroborela.dev`.

## O que foi mantido do original
- Os primeiros 7 s sem fala, com um objeto, uma ameaça e um número.
- Poucos cortes (3), um plano longo que muda por dentro (balanço, close, wireframe).
- A revelação "isso não existe" como prova do que você vende.
- O "você ainda tá esperando" falado enquanto a pessoa ainda espera.
- CTA de uma palavra, dizendo exatamente o que a pessoa recebe.

## Legenda (pronta)
> Você esperou essa torre cair. Ela nem existe: é código.
> Atenção é o que faz alguém ficar no seu site. Comenta SITE que eu te mando uma ideia de animação pro seu, de graça.
> #webdesign #threejs #creativecoding #desenvolvimentoweb

## Visual e som
- Fundo #0E0E10, texto #D6D9E9, General Sans + mono nas tags, verde #22C55E como único acento (mesmo padrão da série).
- Contador em mono, grande, sem brilho.
- Som sintetizado: rangido de madeira grave que aumenta, tique a cada número do contador e um baixo
  segurando a tensão; no bloco 6 um "encaixe" seco no beat em vez do desabamento.

## Antes de postar
- [ ] Resposta automática para "SITE".
- [ ] Decidir quanto tempo leva preparar a "ideia grátis", pra não prometer o que não dá pra entregar na fila.
