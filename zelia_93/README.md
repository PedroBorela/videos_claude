# Zélia, 93 · envelhecer e cuidar

Reel de 74 s, 1080×1920 a 30 fps, com a narração gravada pelo filho, a caminhada da Zélia em câmera lenta e uma trilha de piano sintetizada em código.

Segue as observações do roteiro: voz natural; a caminhada começa **ao longe** e a imagem se **aproxima** cena a cena até a tela cheia; alguns segundos de caminhada **sem narração** no fim; música instrumental suave que abaixa sob a voz; duração entre 60 e 75 s.

## Roteiro (os tempos seguem a fala editada)

| tempo | cena | na tela |
|---|---|---|
| 0–3,9 s | Gancho | janela pequena, ao longe, abre como porta · “O envelhecimento também nos ensina sobre a *vida.*” |
| 3,9–7,8 s | Esta é minha mãe | a janela se aproxima · **Zélia** / Ferreira Borela, traço mostarda |
| 7,8–9,7 s | 93 anos | odômetro 93 atrás da janela |
| 9,7–17,8 s | A família | um boneco por pessoa: 12 filhos, 20 netos, 9 bisnetos, 2 trinetos |
| 17,8–26,6 s | Uma mulher | rolo guerreira → trabalhadeira → companheira · princípios e valores |
| 26,6–36,0 s | 15 e 10 anos | régua da vida (um traço por ano): 15 anos viúva, 10 anos com demência |
| 36,0–45,9 s | O cuidado que volta | círculo dela e anel “nós”, arcos de ida e volta; trocam de lugar em “mudança de lugar” |
| 45,9–52,6 s | O processo | mobiliza, emociona, faz pensar · a régua corre sob “a passagem do tempo” |
| 52,6–58,6 s | A pergunta | caminhada na metade de cima, pergunta embaixo |
| 58,6–69,3 s | Tela cheia | “Afinal…” e a pergunta para quem tem pais idosos |
| 69,3–74,4 s | Caminhada | sem narração · assinatura “Zélia, 93 anos” · Curte, Comenta, Compartilha |

## Edição da narração (93 s → 69 s de fala)

A gravação não tinha erros de fala: o “É um… mobiliza” que a transcrição mostrou é “É um processo que nos mobiliza”. A edição tirou:

- o silêncio inicial e as pausas longas (frase: até 0,62 s; vírgula: até 0,30 s), sem acelerar a voz;
- “Foi a partir do diagnóstico da minha mãe que meu interesse para o envelhecimento se tornou ainda mais profundo. Comecei a me perguntar,” → a pergunta entra direto depois de “a passagem do tempo.”;
- “Como cuidar de nós mesmos, preservar nossos vínculos, nossa autonomia e encontrar mais sentido para continuar vivendo?”.

Os dois cortes de conteúdo existem só para caber em 75 s com a caminhada final. Para devolver um, apague a linha dele em `CORTES` (`tools/editar_voz.py`) e rode o passo 3 abaixo; tudo (texto, efeitos, música) se move junto, mas a duração passa de 75 s.

## Rodar

```
npm install
python3 -I tools/editar_voz.py      # voz/voz_original.wav → voz/voz_edit.wav + tempo.json
node render.mjs --frames            # (uma vez) caminhada em câmera lenta → video/frames/
node render.mjs                     # trilha + render completo → out/zelia_93.mp4
node render.mjs --sheet             # folha de contato, 1 quadro por batida
node render.mjs --range=36-46 --noaudio   # só um trecho
```

## Arquivos

- `film.js`: o filme, função pura do tempo (`window.seek(t)`); lê o quadro da caminhada correspondente e pinta tudo por cima.
- `score.mjs`: piano de feltro + cordas (72 BPM, Fá maior), tiques e plumas nos mesmos instantes do filme, voz com a música abaixando sob ela; `-14 LUFS`.
- `tempo.json`: cada palavra da fala editada com início e fim; filme e trilha se ancoram nele.
- `tools/editar_voz.py`: limpeza (ruído, de-esser, compressão), cortes, pausas e `tempo.json`.
- `tools/transcrever_palavras.py`: transcrição com tempo por palavra (faster-whisper, modelo medium).
- `estudio.json` / `estudio-cenas.json`: textos, cores e ajustes editáveis no Estúdio e o mapa das cenas.
- Fora do Git: `voz/*.wav`, `voz/narracao_original.mp4`, `video/*.mp4`, `video/frames/`, `out/`, `poster.jpg`. Para reproduzir, coloque a narração em `voz/narracao_original.mp4` (`ffmpeg -i voz/narracao_original.mp4 -vn -ac 1 voz/voz_original.wav`) e a caminhada em `video/caminhada.mp4`.
