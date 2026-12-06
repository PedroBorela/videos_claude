# Estilos de prompt para o ChatGPT (imagem)

Estruturas tiradas das referências, reescritas por nós. O código do carrossel desenha **todo o texto**;
o ChatGPT só pinta a arte. Peça sempre em separado: **fundo**, **herói** e **elementos da frente**.

## 1. Receita de estilo + conteúdo (thiagor.designer)
Um parágrafo fixo descreve o estilo e o assunto entra no final. Ordem do parágrafo:
1. o que é (técnica e estética);
2. linha, forma e proporção;
3. número de cores e de onde vêm;
4. luz e acabamento;
5. composição e respiro;
6. o que **não** pode (degradê, textura, realismo...);
7. `Aplique esse estilo ao seguinte conteúdo: [ASSUNTO]`.

Serve para a série não mudar de cara de um slide para o outro.

## 2. Referência anexada + o que manter (ericsobral_)
```
Use a imagem anexada como referência visual principal.
Transforme: [o que muda].
Mantenha: nível de realismo, luz, materiais, proporções, clima.
Não redesenhe, não simplifique, não troque a espécie/objeto.
Estilo: [render]. Câmera: [lente, enquadramento, profundidade de campo], vertical 4:5.
Em caso de dúvida, siga a referência.
```
Serve para repetir o mesmo herói em vários slides (no pipeline: `refs` do asset).

## 3. Ficha longa de um objeto (Recraft)
`[técnica + época] de [sujeito] com [3 a 5 detalhes concretos], [pose/inclinação]. [Proporções e silhueta].
Impresso em [cor 1] e [cor 2]. [Tipo de traço]. [Mistura de referências de estilo]. [Defeitos de impressão: grão, falhas, desgaste].`

Detalhe concreto rende mais que adjetivo.

## 4. Divisão em etapas (godofprompt)
Papel → perguntas antes de começar → roteiro travado → elenco e paleta → lista de planos → montagem.
Serve para o processo: **travar paleta e personagens antes de gerar**.

## Os três pedidos do nosso pipeline

**Fundo** (um por carrossel, às vezes claro e escuro):
```
Fundo vertical 4:5, sem nenhum objeto principal e sem texto: [cenário]. Horizonte em [altura].
Terço superior calmo para receber título. Luz [direção e temperatura]. Profundidade real:
perto desfocado, longe com névoa. Fotografia de alta definição, grão fino.
```
**Herói** (recortado do magenta):
```
Só o objeto: [sujeito com 3-5 detalhes], visto [ângulo]. Fotorrealista de estúdio, foco nítido,
luz principal de [lado] e recorte de luz atrás. Inteiro no quadro, nada cortado.
Fundo magenta puro #FF00FF, liso, sem sombra no chão, sem nuvens, sem gotas, sem magenta no objeto.
```
**Frente** (o molde desfoca e corta pelo canto):
```
Só um [flor/folha/inseto/estilhaço do tema], grande, fundo magenta puro #FF00FF liso.
```

Atenção: se o herói for rosa ou roxo, o recorte por magenta come a cor. Nesse caso peça fundo verde puro
(precisa de ajuste no `tools/recortar.py`) ou troque a cor do herói.
