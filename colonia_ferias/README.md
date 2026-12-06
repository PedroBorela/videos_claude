# Natureza em Cura · Colônia de Férias com a Tia Tatá

Reel de 73,75 s com a narração da Thaís (59 s sem voz), 1080×1920 a 60 fps, 120 BPM. Trilha (ukulele, metalofone, palmas, baixo) e efeitos sintetizados em código. Os tempos da tabela abaixo são os da versão sem voz; com a voz, as cenas seguem `tempo.json`.

## Cenas (batidas de projeto → segundos)

| batidas | tempo | cena |
|---|---|---|
| 0–9 | 0–4,5 s | Gancho: "Não deixe seu filho se perder nas telas", o tempo de tela sobe até 6h47, chegam notificações, o fio de lã enrola o celular e ele vira uma mandala "olho de Deus" |
| 9–16 | 4,5–8 s | Virada: foto real das mandalas e "…mas vai lembrar da 1ª mandala que fez com as próprias mãos.", com círculo à mão na mandala da menina |
| 16–26 | 8–13 s | Título no estilo da arte: logo, COLÔNIA DE FÉRIAS, "com a Tia Tatá", sol, aviãozinho e a foto da Thaís |
| 26–56 | 13–28 s | Primeiras vezes: carimbo 1ª VEZ #1 a #5 (árvore, plantinha, obra de arte, bolo, amigos novos), cada uma com seu efeito |
| 56–60 | 28–30 s | Álbum com as 5 figurinhas |
| 60–70 | 30–35 s | Vivências criativas: a foto troca a cada batida, junto com a pílula |
| 70–84 | 35–42 s | Quando: calendário de dezembro (7 a 11 e 14 a 18), 13h às 17h30, a partir de 4 anos |
| 84–100 | 42–50 s | Planos e investimento: 4 etiquetas no varal de lã (R$ 260 · R$ 230 · R$ 520 as 2 semanas · R$ 60) |
| 100–110 | 50–55 s | Garanta a vaga: WhatsApp, Instagram e endereço |
| 110–118 | 55–59 s | Lótus, "Esperamos vocês!" e o manuscrito |

## Rodar

```
npm install
node render.mjs                         # trilha + render completo → out/colonia_ferias.mp4
node render.mjs --sheet                 # um quadro por batida → out/sheet/
node render.mjs --noaudio --range=21-28 # só um trecho
node render.mjs --serve                 # prévia: abra /?play e clique
```

Precisa de `ffmpeg` no PATH (ou `FFMPEG=...`).

## Fotos

`fotos/` aponta para `../natureza_fotos/`, que fica **fora do Git** (o repositório é público e as fotos têm crianças). Nomes esperados: veja `FOTOS` no fim de `film.js`. Sem as fotos, as molduras aparecem em roxo liso.

## Narração (quando a Thaís gravar)

Mesmo fluxo de `natureza_cura_s1`. O áudio original fica em `voz/voz_original.wav` (fora do git). `python3 -I tools/editar_voz.py` limpa a voz, grava `voz/voz_edit.wav` e ancora as batidas de projeto na fala em `tempo.json`. A transcrição por palavra está em `voz/palavras.json`. A trilha abaixa sozinha sob a voz (`score.mjs`), e filme e efeitos seguem as âncoras.

## Arquivos

- `film.js`: o filme, função pura do tempo (`window.seek(t)`).
- `score.mjs`: trilha, efeitos e mixagem.
- `estudio.json`: 61 controles (textos, preços, cores, fotos) com o trecho de cada um.
- `tempo.json`: mapa batida de projeto → segundo (hoje 1:1 com a grade de 120 BPM).
- `logo.js`: a lótus vetorizada (de `natureza_cura_s1`).
