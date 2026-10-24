# Como escolher um buquê em 30 segundos — Natureza em Flores

Reel 9:16, 40 s, 30 fps. Pedido: `estudio/pedidos/2026-10-22-como-escolher-um-buque-em-30-segundos/`.
A atendente grava o roteiro inteiro nos clipes IMG_3503…3515 (um por fala): a voz dela é a narração.
IMG_3499–3505 são b-roll sem fala.

## Refazer do zero

```
python -I tools/words_raw.py     # palavras de cada clipe bruto (whisper medium) → work/<clip>_words.json
python -I prep.py                # HDR→SDR, cortes de pausa, quadros, máscaras, fundo p/ vertigo, contornos, adesivos
node timing.mjs                  # cenas + legendas → timing.json/js
python -I tools/controles.py     # estudio.json (mantém valores já editados)
node audio.mjs                   # voz tratada + trilha leve + SFX → out/mix.wav (-14 LUFS) e beats.json
node render.mjs --sheet          # folha de contato por beat → out/contact.png
node render.mjs                  # → out/buque_30s.mp4
```

`node render.mjs --stills=1.2,15` gera quadros soltos; `--frames=A-B` re-renderiza um trecho.

## Cenas (film.js)

1. **Cover story**: "buquê" gigante atrás da cabeça, sobre a parede da loja, e o selo "em 30 segundos".
2. **"3 detalhes"**: o 3 fica atrás dela e o checklist de vidro creme vai entrando com as palavras.
3. **01 ocasião**: tela dividida, encontro (papel + lisianto) × celebração (IMG_3505), com ela numa janela redonda.
4. **02 personalidade**: doodle boil em volta dela, corações, adesivo da mulher com flores e "quem vai receber".
5. **Discreta × marcante**: slider; lavado suave para "discreta"; para "marcante", vertigo (fundo com inpaint) e contraste.
6. **03 cor favorita**: tudo cinza menos a cor favorita (WebGL); depois a cor se espalha pelas flores e a paleta rola.
7. **Pronto**: o checklist marca 1, 2, 3 de 3, o marcador "salva" cai e entra o cartão com o logo.

Os textos, as cores, a cor favorita, a força do vertigo e a trilha (liga/desliga e volume) estão no `estudio.json`.
