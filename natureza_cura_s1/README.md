# Natureza em Cura · Reel da semana 1

"Água parada dá dengue, corpo parado dá dor." Reel apresentativo de 48 s, 1080×1920 a 60 fps, com trilha e efeitos sonoros sintetizados em código.

## Roteiro (90 BPM, 1 batida = 0,667 s)

| tempo | cena | na tela |
|---|---|---|
| 0–4 s | Gancho | ÁGUA PARADA DÁ DENGUE → ÁGUA cai na poça, vira CORPO PARADO DÁ **DOR.** |
| 4–13 s | Corrente no corpo | parado → não circula → encurta → trava → dor, um elo por vez |
| 13–21 s | Pra fora do corpo | anéis sair / conversar / aprender se rompem → É SOFRIMENTO |
| 21–29 s | O que a pesquisa mostra | isolamento social ≈ 15 cigarros por dia (Holt-Lunstad, Smith & Layton, 2010). Os cigarros viram uma roda de 15 pessoas: vínculo não é luxo, é saúde |
| 29–38 s | O mínimo de hoje | de hora em hora · 3 alongamentos · 5 respirações · um copo d'água |
| 38–41 s | Água que corre | não cria larva |
| 41–48 s | Espaço + marca | fotos do estúdio, lótus desabrochando, "Desperte sua natureza em cura", chamada para comentar |

## Rodar

```
npm install
node render.mjs            # trilha + render completo → out/natureza_s1.mp4
node render.mjs --sheet    # folha de contato, 1 quadro por batida
node render.mjs --range=12-20 --noaudio   # só um trecho
```

## Arquivos

- `film.js`: o filme, função pura do tempo (`window.seek(t)`).
- `score.mjs`: trilha e SFX (kalimba, taça tibetana, gota, mosquito, elos de corrente, tiques).
- `logo.js`: a lótus vetorizada do cartão por `tools/vetorizar_logo.py` (uma camada por cor, para desabrochar).
- `estudio.json`: textos, cores e ajustes editáveis no Estúdio. Listas usam `|` como separador.
- `fotos/`: fora do Git. Coloque `estudio_logo.webp` (parede roxa com a placa) e `estudio_sala.webp` (poltronas e tapetes). Sem elas, os cartões mostram a lótus. Para regenerar a logo, use `cartao_natureza.png`.
