# Build: "VJ Glitch Couple" — vídeo vertical gerado 100% por código

Construa um gerador programático de vídeo vertical (720×1280, 23.976 fps, 6.7 s, 161 frames). O mesmo motivo — um casal se beijando, recortado — reaparece em **15 looks visuais diferentes, um por batida** (corte seco a cada ~10–11 frames, ≈134 BPM). Cada look é um shader de fundo + um tratamento do sujeito + overlays; por cima de tudo vai um pós-processamento CRT/VHS global.

Arquivos que acompanham este prompt:
- `timeline.json` — **fonte da verdade**: frames de cada look, cores hex, parâmetros de cada efeito, pós-processamento, áudio. O código deve LER este arquivo, não duplicar valores.
- `ref/L01.jpg … L15.jpg` — um frame de referência de cada look em resolução cheia (para comparar na QA).
- `reference-board.jpg` — os 15 looks lado a lado.

Recrie o *estilo e a estrutura*; não copie personagens ou frames do original.

## 0. Skills a carregar antes de codar
Use a ferramenta Skill, nesta ordem:
1. `threejs-fundamentals` → `threejs-shaders` → `threejs-postprocessing` → `threejs-textures` (render offscreen com ShaderMaterial em quad de tela cheia, EffectComposer para o pós).
2. `motion-design` — só para as micro-animações dentro de cada look (pulso, drift, strobo). Personalidade: **Energetic**. Cortes são secos, sem transição.
Se alguma skill não existir, siga este documento.

## 1. Arquitetura
```
vj-couple/
  timeline.json                 # (fornecido) — fonte da verdade
  ref/                          # (fornecido) — stills de referência
  assets/subjects/A.png … K.png # casais recortados RGBA (ver §3)
  assets/audio/track.mp3        # opcional
  src/
    main.js          # carrega timeline.json, monta renderer, expõe window.__renderFrame(i)
    lib/noise.glsl   # hash(seed,frame), value/fbm, ridged fbm, voronoi, bayer4/8
    lib/subject.glsl # tratamentos do sujeito (§4)
    backgrounds/*.glsl  # um arquivo por background.type (§5)
    overlays/*.glsl     # um arquivo por overlay.type (§5)
    looks.js         # registry: look.id → { bgShader, subjectFn, overlays[], uniforms(frame) }
    post.js          # EffectComposer: pixel-upscale → bloom → chroma → CRT grille → scanlines → noise → vignette
  tools/
    cutout.py              # recorta casais de fotos/frames com rembg → assets/subjects/*.png
    fallback_silhouettes.js# gera PNG de silhueta vetorial genérica por pose se faltar arquivo
    beats.py               # (cutMode "beats") detecta batidas no áudio e reescreve os frames dos looks
    make_audio.py          # fallback de áudio sintetizado
  render.mjs        # Playwright + Chromium headless (WebGL) → frames → ffmpeg
  out/vj-couple.mp4
  out/check/        # stills de QA
```
Instalação: `npm i three@0.169.0 playwright@1.47.2` e `pip install rembg==2.0.59 librosa==0.10.2 numpy --break-system-packages`.

**Pipeline de render por frame `i`:**
1. Descobre o look ativo pelo intervalo `frames` no JSON.
2. Render em **360×640** (metade da resolução — o original é claramente low-res ampliado): background → overlays "atrás" → sujeito tratado → overlays "na frente".
3. Upscale para 720×1280 com `NearestFilter` + blur de 0.6 px.
4. Pós global (`timeline.post`, na ordem listada).
5. `uniform float uFrame = i; uniform float uTime = i / (24000/1001)`; todo random = `hash(seed, i, ...)`. Nada de `Math.random`, nada de `requestAnimationFrame`: o render é 100% determinístico e re-renderizável.

**Camadas do look** (`layers` no JSON define a ordem quando existe; senão: background → overlay → subject).

## 2. Cortes e ritmo
- `cutMode: "fixed"` → usa os intervalos do JSON (11/10 frames alternados, ≈0.447 s).
- `cutMode: "beats"` → `tools/beats.py` roda `librosa.beat.beat_track` no áudio, converte batidas em frames e redistribui os 15 looks na ordem (um por batida; se houver mais batidas, cicla a partir de L03). Escreve `timeline.generated.json`.
- Nenhum fade, nenhum crossfade. O primeiro frame de cada look tem +8% de brilho (punch de corte), decaindo em 3 frames.

## 3. Sujeito (casais)
- Coloque PNGs RGBA em `assets/subjects/` com o nome da pose (`A`…`K`, descritas em `timeline.subjects.poses`). Use fotos/frames próprios ou de banco com licença.
- `tools/cutout.py <pasta_entrada>`: roda `rembg` (modelo `u2net_human_seg`), recorta, faz trim no bounding box, salva 1024 px de altura.
- Se faltar alguma pose, `fallback_silhouettes.js` desenha em canvas uma silhueta genérica do casal naquela pose (formas simples: duas cabeças se tocando, torsos, saia/casaco, pernas), em escala de cinza com 3 tons de detalhe — suficiente para todos os tratamentos funcionarem.
- Posicionamento: `subjects.placement` (ancorado embaixo-centro, 78% da altura).
- Textura do sujeito vai pro shader com alpha pré-multiplicado; a máscara `alpha > 0.5` é usada em sombra longa, glitter, outline etc.

## 4. Tratamentos do sujeito (`lib/subject.glsl`, um por `subject.treatment`)
| treatment | Implementação |
|---|---|
| `posterize` | luminância → `levels` degraus → mapeia em `palette` |
| `grayscalePosterize` | cinza + posterize; opcional `blurPx`, `verticalSmearPx` (média em coluna), `pixelatePx`, `rgbSplitPx` |
| `silhouette` | alpha → `fill` chapado |
| `silhouetteWithDetail` | `fill` + 3 tons de detalhe da luminância original (`detailColors`); `edgeHighlight` = gradiente do alpha |
| `glitterFill` (modificador) | dentro de `region`, `hash(px, frame) > 1-density` → ponto branco 1 px; re-sorteia todo frame |
| `outerGlow` (modificador) | dilata alpha `px` (blur gaussiano do alpha) e pinta cor atrás |
| `longShadow` (modificador) | para k em 1..N: amostra alpha em `uv - dir*k*step` (dir pelo `angleDeg`), acumula; cor chapada; `softEnd` = fade no fim |
| `ghostCopies` | desenha o alpha N vezes com `dx/dy` em fração da largura; `fill` ou `outline` (alpha − erode) |
| `dither` | Bayer 4×4 na luminância → índice da `palette`; `dataDrips` = linhas verticais de 1–2 px saindo da borda superior do alpha, crescendo por frame |
| `halftoneGlow` | grade de pontos (`cellPx`), raio ∝ luminância, cor `dotColor`, highlights brancos + bloom local |
| `duotone` | mix(shadow, highlight, lum); `accent` = cor sobre uma região (metade esquerda do bbox) |
| `flatPosterize` | 3 tons chapados; cores vêm da paleta ativa de `paletteCycle` (corpo = `body`, metade inferior do bbox = `legs`) |
| `original` | cor original com `desaturate` e `contrast` |

## 5. Backgrounds e overlays (um shader por `type`)
| type | Receita |
|---|---|
| `solid` | cor + `radialGlow` opcional centrado no sujeito |
| `tvStatic` | ruído cinza por bloco de `grainPx`, re-sorteado por frame, entre `range` |
| `rgbNoise` | ruído por pixel em torno de `mean` ± `jitter` ou sorteando de `palette`; `accentSpeckles` |
| `testCardCircle` | círculo de `diameterPct` da largura, dividido em faixas horizontais `rows` (blocos, barras de cor, régua, grades de listras com várias frequências, faixa colorida inferior); padrão de teste **genérico**, sem logo ou texto |
| `lightning` | N caminhos de raio: polilinha de topo a base com deslocamento ridged-fbm + ramificações; núcleo branco + glow; muda a cada `reseedEveryFrames` |
| `marble` | `fbm(p + fbm(p + fbm(p)))` com tempo, mapeado em gradiente cíclico pela `palette` |
| `glitchBlocks` | faixas horizontais aleatórias: deslocam o próprio frame em x e/ou pintam de cor sólida |
| `retroWindowStairs` | sequência de retângulos tipo janela de SO antigo (corpo bege, barra de título azul, borda 1 px escura, 2 botõezinhos) em escada diagonal na faixa `region`; sem texto legível |
| `bokehBubbles` | círculos com preenchimento + aro brilhante, deriva para cima, pulsar ±8%, wrap vertical |
| `matrixRain` | colunas de glifos (katakana/latino aleatório por hash) caindo 1 glifo/frame, cabeça clara, cauda decaindo |
| `blob` | disco com borda deformada por ruído 1D angular |
| `shatteredGlass` | arestas de Voronoi irradiando de `origin` (pontos distribuídos em espiral), linha branca + glow |
| `neonGrid` | grade com `cellPx`, linhas `line`, preenchimento `base`; `cornerTiles` = algumas células preenchidas |
| `ovalMask` | elipse centrada; dentro dela `fill` (`plasma` = soma de senos com tempo em paleta quente; `snow` = pontos + faixa branca borrada horizontal) |
| `opArtRings` | anéis concêntricos listrados de centro fora do painel, `warp` com seno, retícula de pontos fina |
| `speedStreaks` | faixas horizontais de altura aleatória com cor da `palette`, rolando `scrollPxPerFrame`; com `strobe`, re-sorteia cores todo frame |
| `diagonalStreaks` | traços finos inclinados (`angleDeg`) de comprimentos aleatórios, rolando na direção do ângulo |
| `particles` | pontos circulares brilhantes espalhados por hash |

## 6. Pós-processamento global (`timeline.post`)
Cadeia no `EffectComposer`: saturação 1.2 → UnrealBloom (threshold 0.72, strength 0.65, radius 0.5) → aberração cromática horizontal 1.5 px → **grade de abertura CRT** (listras verticais R|G|B de 1 px multiplicando a imagem, força 0.28 — é a assinatura do estilo, visível em close) → scanlines a cada 2 px (0.08) → ruído de filme 4% re-sorteado por frame → vinheta 0.25.

## 7. Áudio
- Com `assets/audio/track.*`: aplicar o filtro de `timeline.audio.processing` (low-pass duplo em 1.3 kHz + grave + eco curto = som "abafado/debaixo d'água" do original), cortar 6.715 s a partir do primeiro downbeat.
- Sem faixa: `tools/make_audio.py` (numpy) sintetiza sub 808 sustentado (F1 → C2), kick em cada início de look, pad abafado, e passa no mesmo filtro.
- Mux final: `ffmpeg -framerate 24000/1001 -i frames/%04d.png -i audio.wav -c:v libx264 -crf 16 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest out/vj-couple.mp4`.

## 8. render.mjs
- Chromium headless com WebGL (`--use-gl=angle --use-angle=swiftshader` se não houver GPU).
- Viewport 720×1280, `deviceScaleFactor: 1`; espera `window.__ready` (texturas carregadas).
- Para cada frame: `await page.evaluate(i => window.__renderFrame(i), i)`; captura com `canvas.toDataURL('image/png')` ou `page.screenshot`; grava `frames/%04d.png`.
- Flags: `--from`/`--to` (renderizar só um look), `--preview` (360×640, sem bloom).

## 9. QA antes de terminar
1. Renderize o frame do meio de cada look (5, 16, 26, 37, 48, 59, 70, 80, 91, 102, 113, 124, 134, 145, 153) em `out/check/` e coloque lado a lado com `ref/L01…L15.jpg`. Compare paleta, composição, densidade de ruído e a grade CRT. Ajuste os parâmetros no JSON (não no código) até bater.
2. `ffprobe`: 720×1280, 24000/1001 fps, 161 frames, áudio AAC.
3. Determinismo: renderize o frame 80 duas vezes e compare os bytes (iguais).
4. Os cortes caem exatamente nos frames do JSON (diferença média entre frames consecutivos alta só nas fronteiras de look, exceto em L08, L13 e L15, que animam internamente).
5. Nenhum logo, texto legível ou personagem reconhecível no resultado.
