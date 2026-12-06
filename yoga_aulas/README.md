# Aulas de Yoga · Natureza em Cura (reel 79 s)

Reel vertical 1080×1920 a 60 fps, 120 BPM, em Sol maior (G · D · Em · C). A trilha e os efeitos são sintetizados em `score.mjs`. Cada quadro é uma função pura do tempo (`window.seek(t)` em `film.js`). O roteiro e o texto da narração estão em `ROTEIRO.md`.

| batidas | tempo | cena |
|---|---|---|
| 0–12 | 0–6 s | Gancho: quanto pesa sua cabeça (5 → 27 kg) |
| 12–22 | 6–11 s | O dia: mais de 9 h por dia na internet |
| 22–31 | 11–15,5 s | Ansiedade: o Brasil é o país mais ansioso (OMS) |
| 31–43 | 15,5–21,5 s | E as crianças? (SBP: tela · OMS: movimento) |
| 43–62 | 21,5–31 s | A pausa: levanta a cabeça e respira |
| 62–74 | 31–37 s | A professora |
| 74–94 | 37–47 s | Yoga Adultos · Yoga Kids |
| 94–102 | 47–51 s | Adolescentes: o celular vira tapete |
| 102–118 | 51–59 s | Mandala Yoga: a mandala tecida ao vivo |
| 118–128 | 59–64 s | Onde: mapa do Coqueiro e a sala silenciosa |
| 128–140 | 64–70 s | Valores |
| 140–150 | 70–75 s | Chamada |
| 150–158 | 75–79 s | Fecho |

## Rodar
`fotos` é um link para `../natureza_fotos`, que fica fora do git porque tem fotos de crianças. `node_modules` aponta para o da `colonia_ferias`.

- `node render.mjs`: trilha, batidas, loudness (-14 LUFS) e render completo em `out/yoga_aulas.mp4`.
- `node render.mjs --sheet`: folha de contato, com um quadro por batida.
- `node render.mjs --range=37-47 --noaudio`: renderiza só um trecho.

Os textos, preços, horários e cores ficam em `estudio.json`, em `controles`.

## Quando a narração chegar
Coloque a voz editada em `voz/voz_edit.wav` e ajuste as âncoras de `tempo.json` para que as batidas de cada cena caiam nas palavras certas. O mesmo processo foi usado em `natureza_cura_s1` (`tools/`).
