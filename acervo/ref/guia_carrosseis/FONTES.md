# Estrutura de fontes

## O que as referências fazem
| Papel | Como aparece | Tamanho no slide de 1080 px |
|---|---|---|
| Manchete | condensada pesada, caixa alta, brilho suave, atrás do herói | 300–470 px |
| Ênfase | 1 palavra ou expressão em script ou serif itálica, cor quente | 100–160 px |
| Apoio | sans geométrica leve, 1–2 linhas | 44–66 px |
| Texto corrido | a mesma sans, regular, até 2–3 linhas | 34–40 px |
| Detalhes | contador, etiqueta, manuscrito pequeno | 28–32 px |

Variações: capitular script gigante grudada na condensada (capa do "post no Claude");
itálica pesada + itálica larga fina (olivar.dsgn); sans fina + serif itálica, sem condensada (minimalista).

As 5 condensadas grátis citadas pelo @agenciasetup: Bebas Neue, Oswald, League Gothic, Big Shoulders, Antonio.

## Combinação em uso (02/12/2026): a do Calango
Conferida palavra por palavra contra a referência (`fontes_teste/comparar*.html`):
Sofia Pro 300/700 · IvyPresto Headline itálica · Obviously Compressed 800 · Great Vibes (capitular, com traço) ·
Style Script · Nothing You Could Do. Detalhes de uso em `../carrossel_estilo_campo/ESTILO.md`.
Capa aguardando aprovação do Pedro.

## Pares reprovados (`fontes_teste/prancha.png`, 02/12/2026)
Pedro achou **os seis horríveis** e pediu para seguir o estilo da referência. Não repropor como estão.
Lição: partir das fontes reais da referência e mostrar numa capa montada, não numa prancha de amostras.

| | Manchete | Ênfase | Apoio | Clima |
|---|---|---|---|---|
| A | Anton | Fraunces itálica | General Sans | o de hoje (comparação) |
| B | Dharma Gothic E 800 | Sloop Script Pro 500 | Neulis Sans | elegante com caligrafia |
| C | IvyOra Display 300 | IvyOra itálica 300 | Urbane 200/300 | minimalista, revista |
| D | Obviously Compressed 900 itálica | Obviously Wide 200 itálica | Obviously Wide 300 | esportivo, textura |
| E | League Gothic | Lust Script Display | Co Text | revista com ênfase cheia |
| F | Dharma Gothic E 900 + capitular Bickham Script Pro 600 | Moret itálica 300 | Co Text | o mais próximo da capa do Calango |

## Como carregar no molde
```html
<link rel="stylesheet" href="https://use.typekit.net/pwv8rqd.css">
```
Kit do Adobe Fonts criado por `get_fontkit_embed_url`. Nomes CSS: `dharma-gothic-e`, `sloop-script-pro`,
`neulis-sans`, `ivyora-display`, `urbane`, `obviously-compressed`, `obviously-wide`, `league-gothic`,
`lust-script-display`, `bickham-script-pro-3`, `moret`, `co-text`, `instrument-serif`.

Testado em 02/12: carrega no Chrome headless abrindo por `file://` (conferido pelo estado `loaded` de cada
face, não só pelo print). Precisa de internet na hora de montar. Para esperar as fontes usar
`--virtual-time-budget=15000`; o `carrossel-codex.mjs` já usa 15000.

Não existem no Adobe Fonts (consultado em 02/12): Tusker Grotesk, Druk Condensed, Gilroy, Urbanist, Editorial New.
Para fonte desktop (Photoshop etc.) é `font_activate`, que mexe na conta: só com o OK do Pedro.
