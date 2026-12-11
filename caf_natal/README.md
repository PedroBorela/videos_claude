# CAF — "Prazer, eu sou o CAF!" (86 s, 1080×1920)

Vídeo de fim de ano do CAF, Centro de Apoio à Família (Bairro São Francisco de Assis, Manhuaçu, MG).
O próprio CAF se apresenta em primeira pessoa, agradece o ano e deseja Feliz Natal e um bom 2027.
Roteiro aprovado: "Roteiro C" (conversa de 11/12/2026).

## Rodar

```bash
npm install
python -I tools/voz.py          # narração (só gera as falas que faltam em assets/voz/)
node render.mjs --sheet         # folhas de contato, um quadro por batida, uma por cena → out/contact_<cena>.png
node render.mjs                 # trilha + voz + render completo → out/caf_natal.mp4
node render.mjs --range=38,48 --noaudio   # só um trecho (render por trechos)
node render.mjs --serve         # prévia no navegador: /?play e clique
```

O Chrome é procurado em `CHROME`, no caminho padrão do Windows e no Chromium do Playwright; o ffmpeg em `FFMPEG`, `ffmpeg-static` ou no PATH.

## Arquivos

| arquivo | o que é |
|---|---|
| `src/timeline.js` | fonte única de tempos: início de cada fala, cenas e deixas (com o efeito sonoro de cada uma). Lido pelo filme e pela trilha. |
| `src/film.js` | o filme: `window.seek(t)` pinta o quadro t (canvas 2D, sem estado entre quadros). |
| `src/desenhos.js` | ilustrações vetoriais no traço do logo (prato de cada refeição, violão, faixa de jiu-jitsu, yoga, ícones de saúde, pino, estrela) e o **logo do CAF redesenhado em vetor**. |
| `score.mjs` | trilha a 128 BPM (Dó maior, guizos + glockenspiel, shaker em semicolcheias, viradas e pratos na troca de cena), efeitos sonoros nas deixas, voz 1,12× (atempo) com ducking. |
| `beats.mjs` | mede a grade de batidas da trilha → `beats.json`. |
| `render.mjs` | loudnorm −14 LUFS, folhas de contato, quadros, trechos e render H.264 yuv420p CRF 16. |
| `tools/voz.py` | narração pelo gateway de TTS (`api.vibi.pro`, compatível com ElevenLabs): voz "Raquel" (jovem, PT-BR), modelo `eleven_v3`, com marcação de sotaque mineiro. |
| `estudio.json` | controles do Estúdio: textos, cores, legendas e os tempos do final. |

## Fontes e marca

- Display: Baloo 2 (800). Interface: Nunito (800). Instaladas via `@fontsource`.
- Paleta tirada do logo: verde `#3DAE49`, vermelho `#E8252B`, amarelo `#FFE11A`, preto `#161616`, fundo creme `#FFF8EC`.
- O logo foi redesenhado a partir do recorte do perfil do Instagram (só havia ~190 px). Quando chegar o arquivo oficial, comparar e trocar se for o caso.

## Mídia fora do Git

Como nos outros projetos, `assets/fotos/*.jpg`, `assets/voz/*.mp3` e `out/` ficam só na máquina. As 15 fotos são do Instagram @caf.manhuacu
(nomes em `src/film.js → FOTOS`, com o recorte que tira setas e pontinhos do carrossel). `assets/voz/falas.json` guarda a duração e as frases de cada fala.
