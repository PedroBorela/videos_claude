# Aulas de Yoga · Natureza em Cura (reel 86,6 s)

Reel vertical 1080×1920 a 60 fps, narrado pela Thaís (`voz/`), com trilha a 120 BPM em Sol maior sintetizada em `score.mjs`. Cada quadro é uma função pura do tempo (`window.seek(t)` em `film.js`). O roteiro está em `ROTEIRO_v3_ansiedade.md`.

A gravação original tem 91 s. `tools/editar_voz.py` limpa a voz e corta os silêncios: cada pausa de 0,25 s ou mais fica com 0,14 s. O resultado tem 86,6 s. Os cortes viram as âncoras de `tempo.json`, e o filme e a trilha marcam tudo em segundos da gravação original (`S(s)`), então as cenas seguem a fala depois de cada corte.

Cores: só a paleta da marca (roxos, lilás, o verde `#9DCD5A` e o azul `#8388F1` do logotipo), com amarelo só em detalhes. Não há rosa.

| tempo | cena |
|---|---|
| 0–11 s | Gancho: adulto ansioso, criança agitada, adolescente sem foco; os fios viram o nó ANSIEDADE |
| 11–17,9 s | O Brasil é o país mais ansioso do mundo (OMS, 9,3%) |
| 17,9–27,6 s | Quiz: musculação, aeróbico ou yoga? |
| 27,6–34,1 s | Pódio da meta-análise de 2026: o yoga na frente |
| 34,1–40,3 s | A virada: uma cabeça embolada se desfaz |
| 40,3–45,9 s | Colorir uma mandala por 20 minutos (Curry & Kasser, 2005) |
| 45,9–51,6 s | A arte acalma, desperta a criatividade, o tempo passa leve |
| 51,6–58,3 s | Natureza em Cura: cuidar do mal do século |
| 58,3–62,4 s | Thaís Campbell, professora |
| 62,4–69,8 s | Turmas: Kids · Adolescentes · Adultos · Mandala Yoga |
| 69,8–79,1 s | Valores |
| 79,1–82,4 s | Chamada: vem desatar esse nó |
| 82,4–86,6 s | Fecho |

## Rodar
`fotos` é um link para `../natureza_fotos`, que fica fora do git porque tem fotos de crianças. `node_modules` aponta para o da `colonia_ferias`.

- `node render.mjs`: trilha, batidas, loudness (-14 LUFS) e render completo em `out/yoga_aulas.mp4`.
- `node render.mjs --sheet`: folha de contato, com um quadro por batida.
- `node render.mjs --range=62-70 --noaudio`: renderiza só um trecho.

Os textos, preços, horários e cores ficam em `estudio.json`, em `controles`.

## Trocar a narração
Converta a gravação nova para `voz/voz_original.wav` (mono) e rode `python3 tools/editar_voz.py` (gera `voz/voz_edit.wav` e `tempo.json`). Se o texto mudar, refaça `voz/palavras.json` e ajuste os tempos `S(...)` das cenas. Depois rode `python3 -I tools/gerar_estudio.py` para atualizar `estudio.json`. Para revisar, rode `node render.mjs --sheet` e depois `python3 -I tools/folha.py`.
