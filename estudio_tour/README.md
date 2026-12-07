# O Estúdio · Natureza em Cura (reel 50,6 s)

Reel vertical 1080×1920 a 60 fps, narrado pela Thaís (`voz/`), sobre o vídeo da sala (`fotos/tour_estudio.mp4`). A trilha é a 120 BPM e os efeitos sonoros (rua, notificações, porta, ar-condicionado, café, teclado, carimbo) são sintetizados em `score.mjs`. Cada quadro é uma função pura do tempo (`window.seek(t)` em `film.js`). O roteiro está em `ROTEIRO.md` (ideia A, "Lá fora / Aqui dentro").

A gravação tem 52 s. `tools/editar_voz.py` limpa a voz e encurta as pausas para 0,2 s, mas mantém inteira a pausa antes do "mas aqui dentro", que é onde a porta abre. Os cortes viram as âncoras de `tempo.json`. O filme e a trilha marcam tudo em segundos da gravação original (`S(s)`, com as palavras em `voz/palavras.json`).

O vídeo da sala vira quadros de 928×1664 (`tools/quadros.sh`, com redução de ruído, nitidez e cor). O filme carrega cada quadro na hora em que precisa dele, por isso `window.seek` é assíncrono. Os detalhes em alta resolução (tapete, almofada, ukulele, sinos de vento) são recortes das fotos da Thaís mostrados em lupas.

| tempo | cena |
|---|---|
| 0–2,6 s | Lá fora o mundo não para: cidade à noite, notificações caindo, a porta fecha |
| 2,6–9,6 s | Aqui dentro ele para: a porta abre para o céu estrelado; a marca; o mapa com o alfinete no Coqueiro |
| 9,6–15,7 s | Aconchegante, silencioso, climatizado; o velocímetro desce até a lótus: desacelerar |
| 15,7–24 s | O que tem aqui: tapete e almofada, céu estrelado no relaxamento, instrumentos; nas nuvens |
| 24–28,6 s | Cantinho do café |
| 28,6–34,5 s | Thaís Campbell; cada detalhe com carinho; você e sua família |
| 34,5–41,1 s | Turmas: Kids · Adolescentes · Adultos · Mandala Yoga |
| 41,1–46,5 s | Vem conhecer de perto: WhatsApp e vaga garantida |
| 46,5–50,6 s | Desperte sua natureza em cura |

## Rodar
`fotos` é um link para `../natureza_fotos`, que fica fora do git porque tem fotos de crianças. `node_modules` aponta para o da `colonia_ferias`. Antes do primeiro render, gere os quadros com `sh tools/quadros.sh`.

- `node render.mjs`: trilha, batidas, loudness (-14 LUFS) e render completo em `out/estudio_tour.mp4`.
- `node render.mjs --sheet` e depois `python3 -I tools/folha.py`: folha de contato, com um quadro por batida.
- `node render.mjs --range=24-29 --noaudio`: renderiza só um trecho.

Os textos, horários e cores ficam em `estudio.json`, em `controles`. Depois de mudar o film.js, rode `python3 -I tools/gerar_estudio.py` para atualizar o arquivo.
