# Remédio e yoga (Natureza em Cura)

Reel vertical de 2 min a partir de duas gravações de celular (fala contínua sobre a aluna que parou o remédio e o yoga).
O rosto fica em cima ou embaixo e a outra metade traz os gráficos de cada trecho; legenda palavra a palavra; trilha e SFX sintetizados; final com a marca Natureza em Cura.

## Pipeline

```
python -I tools/transcribe.py <models> entrada/a.16k.wav entrada/a.segs.json   # whisper turbo (sherpa-onnx), texto por trecho de VAD
python -I tools/parakeet.py  <models> entrada/a.16k.wav entrada/a.segs.json entrada/a.pk.json   # palavras com tempo (parakeet tdt v3)
python -I prep.py        # corte bruto → assets/speaker.mp4, assets/frames/, assets/voice.wav, timing.json/js
npm install
node audio.mjs           # trilha + SFX + voz → out/mix.wav (-14 LUFS), beats.json
node render.mjs --sheet  # contact sheet por batida → out/contact.png
node render.mjs          # render completo → out/remedio-yoga.mp4
node render.mjs --from=40 --to=52   # render por trechos
```

Modelos (GitHub releases do k2-fsa/sherpa-onnx): `sherpa-onnx-whisper-turbo`, `sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8`, `silero_vad.onnx`.
Os vídeos de entrada (`entrada/a.mp4`, `entrada/b.mp4`) e tudo em `assets/` e `out/` ficam fora do Git.

## Arquivos

| arquivo | o que é |
|---|---|
| `prep.py` | `TRECHOS` (o que entra do bruto, os dois "rebobinamentos" de fita) e correções de texto. Tira silêncios > 0,20 s. |
| `cenas.mjs` | roteiro: 22 cenas, layout (`full`, `top` = rosto em cima, `bottom` = rosto embaixo, `none`), clima da trilha e marcações ancoradas em frases da fala. Usado pela imagem e pelo som. |
| `film.js` | `window.seek(t)`: rosto (canvas), painéis de cada cena, legendas. |
| `audio.mjs` | 9 climas de trilha sobre o mapa de tempo (batidas fortes = cortes e carimbos), SFX, ducking, loudnorm. `--check` mostra trilha vs. voz por clima. |
| `estudio.json` | 76 controles: todos os textos, cores, número de pessoas, porcentagem da sessão, durações do final, contato. |

## Roteiro

| s | cena | layout | trilha |
|---|---|---|---|
| 0 | gancho "completamente errado" | cheio | tenso |
| 2 | fita volta | cheio | SFX de rebobinar |
| 3–16 | "olha só essa situação", aula no Bairro Lajinha, 20 pessoas | cheio → rosto em cima | curioso |
| 16–26 | o que a aluna disse, "opa, opa, opa, volta a fita" | rosto embaixo → cheio | tenso, corta seco no scratch |
| 27–37 | "como é que é?", gráfico do bem-estar caindo | rosto em cima | tenso |
| 37–43 | COMPLETAMENTE ERRADO / DE JEITO NENHUM | cheio | impactos |
| 43–59 | dado da OMS, "remédio é veneno?", MITO | embaixo → em cima | ironia |
| 59–79 | "o que fazer?", o plano: remédio · yoga · terapia | cheio → embaixo | virada → esperança |
| 79–90 | em crise, travada, cheia de dor, chorando; receita: yoga urgente | cheio → em cima | triste |
| 89–96 | EXTRAVASAR, a carga sai | embaixo | libertação |
| 96–110 | emoção presa, sessão no psicólogo | em cima → embaixo | reflexão |
| 110–121 | resumo + Natureza em Cura | só gráfico | final (taça tibetana, pássaros) |
