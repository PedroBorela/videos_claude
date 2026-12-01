# Natureza Em Flores · como comprar pelo site

Vídeo vertical (1080×1920, 48 s, 60 fps) em português que demonstra a compra em
[naturezaemflores.com.br](https://naturezaemflores.com.br/) com telas reais do site, de ponta a ponta:
escolher o produto → escrever o cartão → sacola → entrega → pagamento → chamada final.

Produto de exemplo: **Buquê de 3 Girassóis e 3 Rosas (R$ 179,90)**.

## Pipeline

```bash
npm run capture        # Playwright captura o site (celular 390 px, 3x) → assets/cap, depois fatia em assets/pg
node render.mjs --sheet   # folha de contato, 1 quadro por batida → out/contact.png
node render.mjs           # trilha + render completo → out/natureza_como_comprar.mp4
node render.mjs --range=16,22 --noaudio   # renderiza só um trecho
```

- `timeline.js`: o roteiro em batidas (120 BPM). O filme e a trilha leem daqui, então imagem e som não se desalinham.
- `film.js`: o filme em canvas, função pura do tempo (`window.seek(t)`).
- `score.mjs`: trilha e efeitos sintetizados em código; `render.mjs` normaliza para -14 LUFS.
- `estudio.json`: textos, cores e trechos editáveis no Estúdio.
- `tools/capture.cjs`: nunca finaliza pedido; para no formulário do checkout. Os dados no formulário são fictícios.

Capturas, fontes e o vídeo ficam fora do Git (ver `.gitignore` da raiz); rode `npm run capture` para recriar.
A captura move o card do exemplo para o início do carrossel Imperdíveis e repinta a data no formato brasileiro.
