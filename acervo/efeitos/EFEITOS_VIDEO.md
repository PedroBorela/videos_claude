# 17 efeitos de vídeo (referência @tenfoldmarc)

Fonte: [reel Def9pj5TWtA](https://www.instagram.com/reel/Def9pj5TWtA/), "17 video effects claude can create" (2026-10-14).
O criador não publicou código: ele promete lançar 26 efeitos como produto ("comment STUDIO" para a lista de espera).
Aqui ficam o que cada efeito faz, quando usar e como montar na nossa stack.
Os previews (um frame de cada efeito) ficam em [`previews/`](previews); para ver em movimento, abra o link do reel.

![17 efeitos](previews_sheet.jpg)

## Peça comum: a máscara do sujeito

Quase metade dos efeitos (01, 02, 04, 08, 10, 12, 13, 14, 16, 17) coloca algo **atrás da pessoa**.
Todos dependem de uma máscara (matte) por frame do sujeito:

1. Gerar a máscara uma vez por clipe: `remove-background` do HyperFrames (skill `media-use`), que gera um vídeo/sequência com alfa.
2. Montar em 3 camadas: fundo original, depois o elemento gráfico, depois o sujeito recortado por cima.
3. Para respeitar o contrato de render (`window.seek(t)`), a máscara é uma sequência de PNGs indexada pelo frame, nunca segmentação ao vivo.

## Os 17

| # | efeito | o que é | quando usar | como fazer aqui |
|---|---|---|---|---|
| 01 | **orbit** | Cards de prints e vídeos orbitando o sujeito em 3D; os de trás passam atrás dele. Texto serifado itálico com brilho ("cool girl"). | Hook, "veja tudo que dá pra fazer", portfólio. | Three.js com planos em órbita elíptica e câmera fixa; ordem de profundidade pelo ângulo; máscara por cima dos cards de trás. |
| 02 | **couch wall** | Parede atrás do sujeito coberta de prints, posts e cards colados. | Prova social, "todo mundo está falando disso". | Cards em grid levemente rotacionados entrando em stagger, sombra suave, máscara por cima. Combina com `colagem-papel`. |
| 03 | **ui world** | Metade da tela vira uma interface (chat do Claude); os clipes "caem" na UI, "/video-" é digitado. | Tutorial de ferramenta, "olha como é simples". | HTML/CSS da UI no topo e vídeo na metade de baixo; digitação com `macbook_keyboard`/`typing_soft`; drag com `deep_whoosh` + `button_1`. |
| 04 | **frame break** | O vídeo vira a tela de um celular (UI de reel) e o sujeito sai da moldura (mãos e corpo por cima da borda). | Quebra da quarta parede, transição de "conteúdo" para "pessoa". | Moldura de celular em SVG, vídeo clipado na tela, sujeito com máscara desenhado por cima da moldura. |
| 05 | **digital zoom** | Punch-in em 2 estágios no rosto sincronizado com as palavras, legenda bold com uma palavra no acento. | Ênfase, palavra-chave, punchline. | `hyperframes-keyframes` (punch-in) ou scale no seek; marcar as palavras com word timestamps do `faster-whisper`. |
| 06 | **phone mockup** | Um celular flutuando ao lado do sujeito, com o app animando (tela de aprovação). | Demonstrar app ou automação no celular. | Moldura SVG + tela em HTML com animação própria; leve parallax e sombra; `ui_pop` na entrada, `success_ui` na aprovação. |
| 07 | **checklist** | Painel de vidro "All you need to do" cujos itens marcam conforme a fala (0 de 3, depois 1 de 3). | Passo a passo, "só precisa de 3 coisas". | Card glass (blur + borda fina, sem glow), check em SVG desenhado no tempo da palavra; `crispy_click` ou `confirm` em cada check. |
| 08 | **headline wall** | Manchetes, tweets e posts de papel aparecendo na parede atrás do sujeito. | Notícia, tendência, "a internet está dizendo". | Igual ao 02, mas com recortes de papel e rotação; um a cada beat; `notification` e `modern_shutter`. |
| 09 | **zoom-through cut** | A câmera mergulha num ponto escuro do frame e sai na próxima cena; tracking aberto no texto. | Transição entre ideias ou locais. | Scale exponencial até ~8x com blur radial no último terço e cut no pico; `reverse_suck_hit` ou `alienated_warps` com o hit no corte. |
| 10 | **chart grow** | Gráfico (dias da semana) crescendo atrás do sujeito, com a etiqueta "SCALE ↗" seguindo a ponta. | Crescimento, resultado, métrica. | Path SVG com `stroke-dashoffset` no seek, etiqueta presa ao ponto final; `ui_riser` ou `stutter_riser` subindo junto. |
| 11 | **pull-back reveal** | Começa com o vídeo em tela cheia e afasta até revelar que ele está dentro de um app (editor com checklist e barra de render). | "Isso aqui foi feito por...", bastidores, meta. | Scale de 1 para ~0,55 com a UI em volta já montada; itens da lista marcando; `data_loading` na barra. |
| 12 | **green screen** | Sujeito recortado na frente de uma UI gigante (timer "49:57", tarefas), gradiente roxo embaixo. | Falar "dentro" do produto ou da tela. | Máscara + UI em HTML como fundo; o sujeito ocupa o terço de baixo. |
| 13 | **paper cut** | Colagem: sujeito recortado com borda branca de papel, rabiscos, letras de recorte ("100%"). | Estatística com personalidade, tom manual/zine. | Contorno = máscara dilatada + preenchimento branco + sombra; letras em cards rotacionados; `crack_flash` ou `ui_pop` por letra. Já temos `colagem-papel`. |
| 14 | **doodle boil** | Doodles à mão (contorno do sujeito, coração, claquete) com linha "fervendo" (tremor quadro a quadro). | Leveza, humor, destacar o sujeito. | Contorno da máscara simplificado em path, com ruído mulberry32 por frame a 12 fps (boil); p5.brush para o traço. |
| 15 | **vertigo** | Dolly zoom: o fundo estica ou encolhe enquanto o sujeito fica do mesmo tamanho. Legenda com uma palavra no acento. | Revelação, choque, "espera aí". | Fundo e sujeito separados pela máscara; fundo com scale oposto ao zoom do sujeito. Precisa de inpaint do fundo atrás da pessoa: usar um frame limpo ou inpaint estático. |
| 16 | **cover story** | Capa de revista: título serifado gigante ("EDIT") atrás da cabeça do sujeito. | Abertura, tema do vídeo, tom editorial. | Texto entre o fundo e a máscara, tracking abrindo na entrada; `gleam` passando no título. |
| 17 | **glass type** | Texto 3D de vidro ("DESIGN") atrás do sujeito, refratando o fundo. | Palavra-tema premium, marca. | Three.js com `MeshPhysicalMaterial` (transmission) num TextGeometry, usando o frame de fundo como textura de ambiente; reaproveitar o `glass-blob`; `glass` como SFX. |

## Efeitos próprios

| # | efeito | o que é | quando usar | como fazer aqui |
|---|---|---|---|---|
| 18 | **termo travado** | Um termo ("Black October") fica parado no centro sob um marcador fixo, enquanto prints reais de páginas que o citam trocam um pelo outro no mesmo lugar, em corte seco e cada vez mais rápido (zoom afastado, página inteira em volta); fecha com "N veículos usaram o termo". | Provar que um nome, tendência ou bordão está em toda parte; abrir uma notícia. | `black-october/prints/termo.mjs` captura faixas reais (tema claro, idioma original) e mede o retângulo exato do termo via DOM Range, sem OCR; `black-october/efeitos/termo-travado/` escala cada faixa para o termo ter a mesma largura e alinha no centro; `crispy_click` em cada corte. |

## Atenção ao CLAUDE.md

- **"Glow on UI chrome" é proibido:** nos efeitos 06, 07, 11 e 12, use borda fina e sombra, sem brilho em volta.
- **"Everything fading in" é proibido:** cada efeito tem que entrar com um movimento próprio (órbita, stagger, desenho do traço, scale), nunca com um fade genérico.
- **Ritmo:** um efeito novo a cada 2 a 4 segundos dá exatamente o ritmo do reel de referência (17 efeitos em ~17 s é rápido demais para conteúdo real; ele usou como vitrine).
