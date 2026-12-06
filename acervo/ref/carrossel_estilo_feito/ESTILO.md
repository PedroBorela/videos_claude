# Bastidores (id `feito`)

Carrossel de conteúdo próprio do Pedro: como um design é feito com o Claude, com dicas. Visual do `campo`
(aprovado) e do post do Calango (instagram.com/p/DgayhbfHCJ0). Primeiro projeto:
`estudio/carrosseis-ia/feito-claude-4b7e1c` (capas alternativas em `feito-capas-4b7e1c`).

## Regras que o Pedro cobrou (02-03/12/2026)
- Tema é o trabalho dele (design, vídeo, IA, processo). **Nada de analogia** (o carrossel do polvo foi recusado).
- **Herói grande**, nítido, na frente do título. Objeto fino ou pequeno = reprovado.
- Palavra gigante sem esticar: mesmas proporções da capa "VALOR" (alt. 392, largura ~646).
- Gosta das **notas manuscritas com riscos desenhados** (Nothing You Could Do + pincel em código).
- A palavra tem que se ler de primeira: capa: C em Alex Brush; fecho: M em Great Vibes. Conferir que o herói não tapa letra inteira.

## Honestidade
O Claude dirige, escreve, monta e revisa; o ChatGPT pinta as imagens. Dizer isso num slide e na legenda.
Método é só intenção ("segue pra ver nascer"): não anunciar curso, preço nem data. Nunca "comenta PALAVRA".

## Slides (`tipo`)
`capa` · `camadas` (6 quadros na posição real) · `quem` · `heroi` (antes/depois) · `letras` · `pedido` (pedido
real, trechos marcados com […]) · `leque` (outros carrosséis) · `fecho`.
Miniaturas são assets `"tipo": "capa"` em `arte/` (`mini_depois` = cópia do slide 1; refazer se a capa mudar).

## Cuidados
Não rodar `compor` enquanto um `gerar` do mesmo projeto não terminou: os dois usam o mesmo perfil do Chrome e
um falha. Imagens dentro de HTML precisam de `decoding="sync"`.

## Capa do celular (`feed`)
Pedro preferiu a capa do celular (2026-12-03) e pediu o post maior dentro do mock.
- `feed: true` + `telaImg`: a tela vira um feed (cabeçalho, post na largura toda, botões sem números). `telaImg` é a
  capa A sem a moldura preta (corte 34,34,1046,1316). `mini_depois` continua sendo a capa do próprio projeto.
- Aparelho grande: `heroiW 860, heroiY 562, heroiX -10`, título mais curto (`gigante [236, 332]`) para o celular
  começar abaixo das letras. Mais alto que isso cobre o pé do L e CLAUDE vira "CIAUDE".
- Flores nítidas atrás do aparelho e pílula curta "arrasta", para nada cobrir o post.
- O Chrome headless às vezes deixa um bloco sem pintar: conferir se a moldura de 30 px está preta em todos os slides.

## Textos editáveis no Estúdio (2026-12-03)
Pedro aprovou o visual e quis escrever a copy ele mesmo. `estilo.json > campos` lista cada texto por tipo de slide
(a tela Carrossel IA monta o formulário; estilos sem `campos` ficam como antes). Texto novo no molde = acrescentar
o campo ali. Encaixes (título encolhe, convite sobe) só agem quando não cabe. `slides[0].telaPost` gera o post de
dentro do celular a partir dos textos do próprio projeto; `slides[0].capaEmMini` leva a capa pronta aos slides 4 e 7.
Cada versão (A busto, B celular) tem seus textos separados.
