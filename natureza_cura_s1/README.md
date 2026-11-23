# Natureza em Cura · Reel da semana 1

"Água parada dá dengue, corpo parado dá dor." Reel apresentativo de 73 s, 1080×1920 a 60 fps, com narração gravada, trilha e efeitos sonoros sintetizados em código.

## Roteiro (90 BPM; os tempos seguem a narração)

| tempo | cena | na tela |
|---|---|---|
| 0–5,6 s | Gancho | ÁGUA PARADA DÁ DENGUE → ÁGUA cai na poça, vira CORPO PARADO DÁ **DOR.** |
| 5,6–17,3 s | Corrente no corpo | ninguém acorda com dor do nada; parado → não circula → encurta → trava → dor |
| 17,3–28,6 s | Pra fora do corpo | anéis sair / conversar / aprender se rompem → É SOFRIMENTO |
| 28,6–39,6 s | O que a pesquisa mostra | isolamento social ≈ 15 cigarros por dia (Holt-Lunstad, Smith & Layton, 2010). Os cigarros viram uma roda de 15 pessoas: vínculo não é luxo, é saúde |
| 39,6–53,9 s | O mínimo de hoje | de hora em hora · 3 alongamentos · 5 respirações · um copo d'água |
| 53,9–57,3 s | Água que corre | não cria larva |
| 57,3–73,1 s | Espaço + marca | fotos do estúdio, lótus desabrochando, "Desperte sua natureza em cura", chamada para comentar |

## Narração

1. Coloque a gravação em `voz/voz_original.wav` (`ffmpeg -i audio.ogg -ac 1 voz/voz_original.wav`).
2. `python3 tools/transcrever_palavras.py voz/voz16.wav voz/palavras.json medium` dá o tempo de cada palavra (faster-whisper; o wav de entrada é 16 kHz mono).
3. Em `tools/editar_voz.py`, ajuste os cortes, os respiros e as âncoras (batida de projeto → palavra) e rode `python3 -I tools/editar_voz.py`. Ele limpa a voz, monta `voz/voz_edit.wav` e escreve `tempo.json`.
4. `node render.mjs`: trilha, efeitos e filme leem `tempo.json`, então tudo cai junto com a fala, encaixado na grade de batidas.

## Rodar

```
npm install
node render.mjs            # trilha + render completo → out/natureza_s1.mp4
node render.mjs --sheet    # folha de contato, 1 quadro por batida
node render.mjs --range=12-20 --noaudio   # só um trecho
```

## Arquivos

- `film.js`: o filme, função pura do tempo (`window.seek(t)`).
- `score.mjs`: trilha e SFX (kalimba, taça tibetana, gota, mosquito, elos de corrente, tiques) e mixagem da voz, com a música abaixando sob a fala.
- `tempo.json`: mapa batida de projeto → segundo da narração.
- `logo.js`: a lótus vetorizada do cartão por `tools/vetorizar_logo.py` (uma camada por cor, para desabrochar).
- `estudio.json`: textos, cores e ajustes editáveis no Estúdio. Listas usam `|` como separador.
- `voz/`: os áudios ficam fora do Git; `palavras.json` (transcrição com tempos) fica versionado.
- `fotos/`: fora do Git. Coloque `estudio_logo.webp` (parede roxa com a placa) e `estudio_sala.webp` (poltronas e tapetes). Sem elas, os cartões mostram a lótus. Para regenerar a logo, use `cartao_natureza.png`.
