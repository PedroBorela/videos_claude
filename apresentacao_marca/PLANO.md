# Apresentação da marca — Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reel 9:16 de ~46 s apresentando pedroborela.dev e 4 projetos em destaque, sincronizado à VO do Pedro.

**Architecture:**
- Um `index.html` expõe `window.seek(t)`, que pinta o frame t.
- A cena tem duas camadas:
  - **three.js** (`#stage`): a bolha de vidro, o painel de vidro com as gravações dos sites como textura, e o dot grid.
  - **2D** (`#hud`, canvas 2D): HUD, tipografia e mosaico.
- As gravações dos sites e os planos do Flow são pré-capturados como sequências JPEG. O filme só os indexa por t.
- O áudio é um mixer numpy que gera `audio/mix.wav` a -14 LUFS.

**Tech Stack:**
- Node 22, puppeteer-core (Chrome do sistema), ffmpeg-static, three@0.169.
- Python 3.13 com numpy e faster-whisper.
- General Sans (fontes do DS) e JetBrains Mono (fontsource).

**Spec:** `apresentacao_marca/SPEC.md` (esta pasta). Os executores leem os dois.

## Global Constraints

- **Saída:** 1080×1920, 30 fps, H.264 yuv420p, CRF 16 (`out/reel.mp4`) + CRF 20 (`out/reel_upload.mp4`), AAC 256k 48 kHz.
- **Render contract:**
  - `window.seek(t)` é puro: chamar seek(a), seek(b), seek(a) dá pixels idênticos aos de seek(a).
  - Nenhum CSS transition/animation, setTimeout ou requestAnimationFrame em `?render`.
  - Aleatoriedade só via `mulberry32(seed)`; `Math.random` é proibido.
- **Paleta (`--pf-`):** #010103, #0E0E10, #1C1C21, #3A3A49, #62646C, #AFB0B6, #E4E4E6, #D6D9E9. Gradiente de título `#BEC1CF 60% | #D5D8EA`.
- **Acento único:** #22C55E (ping #4ADE80), só para estados "no ar / disponível / lock confirmado".
- **Fontes:** display General Sans 600/700; UI do HUD JetBrains Mono 400/500. Nenhuma outra face. A exceção são as próprias gravações dos sites.
- **Banidos:** título centralizado sobre gradiente, fade-in genérico, labels de canto/bordas de quadro, glow em UI chrome, explosão de partículas.
- **Texto legível:** cada linha fica ≥ 1,2 s parada depois de terminar de montar. Tamanho mínimo 38 px para texto lido no celular.
- **Copy:** pt-BR, primeira pessoa, sem citar IA/código/ferramentas, sem hype.
- **Fora do filme:** Carol Santosha e Consulta TTS em lugar nenhum.
- **Constrular, ContMinas e Trilha Fashion:** só como tiles do mosaico, sem nome em destaque.
- **FloriEntregas:** nenhum dado real de cliente. Os `.env.local` de `floriEntregas/apps/{erp,shop}` apontam para o Supabase **remoto** (`dxwr…`). Proibido logar no ERP real ou gravar pedidos reais. A vitrine vem da loja de dev `dev-jardim-secreto` (seed); as telas de pedido, produção e rastreio são redesenhadas com tokens `--fe-` e dados fictícios.
- **Google Flow:** "Confirmar antes de gerar = Sempre". Nenhuma geração e nenhum download sem o ok do Pedro no chat.
- **SFX:** os 7 da `sfx_lib` são liberados pelo Pedro (2026-10-14); sintetizados a mais são bem-vindos.
- **Loudness:** -14 LUFS integrado (±0,5), true peak ≤ -1,5 dBTP.
- **Sem git nesta pasta:** onde o template diz "commit", fazemos um checkpoint (`cp -r` da pasta `src/` para `out/checkpoints/<n>/`).

## Review Focus

1. **Seek fora de ordem / repetido** (o render pula de frame, o contact sheet salta batidas). A sequência seek(10)→seek(2)→seek(10) tem de dar os mesmos pixels. O teste fica na Task 1.
2. **Frame de sequência ausente ou ainda carregando** (a textura do painel fica preta ou mostra o frame anterior). O `seek` precisa aguardar a imagem decodificada: `await img.decode()` antes de pintar. A Task 4 testa um t sem pré-carga.
3. **Site que muda ou cai entre a captura e o render.** A captura é congelada em disco, e o render nunca acessa a rede. A Task 3 verifica que nenhuma request externa sai em `?render`.
4. **Texto que pisca rápido demais** (reclamação recorrente do Pedro). A Task 2 valida, para cada linha da tela, hold ≥ 1,2 s.
5. **Hits do SFX fora do grid / VO atropelada** (a trilha mascara a voz). A Task 9 verifica hits a ≤ 10 ms do grid e ducking ≥ 8 dB sob a VO.

---

## Estrutura de arquivos

```
apresentacao_marca/
  package.json            deps: puppeteer-core, ffmpeg-static, three, @fontsource/jetbrains-mono
  render.mjs              harness: --stills, --sheet, --strip, --audio, --test, full render
  cues.mjs                VO transcript → tempos das cenas e das linhas de texto (dados puros)
  capture/capture.mjs     sites ao vivo → capture/<site>/f####.jpg + meta.json
  capture/plans.mjs       roteiro de scroll/interação por site
  flori/                  telas FloriEntregas redesenhadas (HTML estático, tokens --fe-)
  flow/                   clipes do Flow (mp4) + frames graduados flow/<id>/f####.jpg
  index.html              monta #stage (WebGL) e #hud (2D); expõe window.seek
  src/rng.js              mulberry32, easing, clamp, lerp
  src/seq.js              FrameSeq: indexa JPEGs por t, decode garantido
  src/stage.js            three.js: câmera, bolha, painel de vidro, dot grid, sweep
  src/hud.js              target box, leader, glyph-resolve, réguas, rótulos
  src/scenes.js           coreografia das 9 cenas (lê cues.mjs)
  src/mosaic.js           grid de tiles e o snap
  audio/make_audio.py     trilha + sfx_lib + sfx sintetizados + VO → mix_raw.wav
  audio/transcript.json   (pronto) palavras com tempos
  tests/*.mjs             testes node (node --test)
```

## Tempos da VO (medidos em audio/transcript.json, 43,73 s)

| Linha | Início | Fim | Cena |
|---|---|---|---|
| Eu sou o Pedro, desenvolvedor em Manhuaçu. Eu faço sites e sistemas sob medida. | 0,00 | 6,76 | 0 Hook + 1 Nome |
| Pro Natureza em Cura, um site onde o paciente já encontra o atendimento e agenda. | 7,54 | 12,76 | 2 |
| Pra campanha do André Português: propostas, agenda e acessibilidade em Libras. | 13,46 | 19,10 | 3 |
| (respiro) | 19,10 | 20,38 | 4 Ponte F2 |
| Pra uma floricultura, um sistema inteiro… tudo no mesmo lugar. | 20,38 | 29,06 | 5 |
| E quando a marca pede movimento, a animação nasce junto com o site. | 30,06 | 34,20 | 6 |
| Landing pages, catálogos, acervos, painéis. | 35,64 | 39,02 | 7 Mosaico |
| A agenda tá aberta. pedroborela.dev. | 39,82 | 43,04 | 8 Fecho |

**Duração do filme:** 46,0 s (23 compassos a 120 BPM). O cartão final fica ≥ 2,9 s depois da última palavra.

**Regra de corte:** cada cena começa na batida (0,5 s) imediatamente anterior a `início da fala − 0,25 s`. A cena 0 começa em 0.

---

### Task 1: Harness de render e determinismo

**Files:**
- Create: `package.json`, `render.mjs`, `index.html`, `src/rng.js`, `tests/determinism.test.mjs`

**Interfaces:**
- Produces:
  - `window.seek(t:number): Promise<void>`, `window.__ready: boolean`, `window.DUR`.
  - `render.mjs` flags `--stills=a,b`, `--sheet`, `--strip=a:b`, `--audio`, `--test`.
  - `src/rng.js` exporta `mulberry32(seed)→()=>number`, `ease = {outCubic,inOutCubic,outExpo,outBack}`, `clamp`, `lerp`, `seg(t,a,b)→0..1`.

- [ ] **Step 1: Copiar o harness do neue_musik_reel** (`render.mjs`, linhas 1–100: server, launch e as funções shot/tile/sheet/strip/full).
  - `W=1080, H=1920, FPS=30, BPM=120, BEAT=0.5, DUR=46`. O contact sheet usa tile 10×10, porque são 92 batidas.
  - Remover o log de GPU que depende de `#paint`; trocar por `#stage canvas`.
- [ ] **Step 2: Escrever o teste que falha** (`tests/determinism.test.mjs`):

```js
import { test } from 'node:test';
import assert from 'node:assert';
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
test('seek é puro e independente da ordem', () => {
  const r = spawnSync('node', ['render.mjs', '--stills=10,2,10,0,45.9'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const h = (t) => crypto.createHash('md5').update(fs.readFileSync(`out/check/still_${t}.jpg`)).digest('hex');
  // render.mjs --stills grava cada chamada; a 3ª (10 de novo) sai como still_10.00_b.jpg
  assert.equal(h('10.00'), h('10.00_b'));
});
```

- [ ] **Step 3: Rodar e confirmar que falha.** Rodar `node --test tests/`. Esperado: FAIL, porque `index.html` ainda não existe e o `__ready` dá timeout.
- [ ] **Step 4: Implementação mínima.**
  - `--stills` grava um nome repetido com o sufixo `_b`.
  - `index.html` com `#stage` (canvas WebGL de 1080×1920) e `#hud` (canvas 2D por cima).
  - `seek(t)` pinta fundo #010103 e um retângulo em `x = t*20` px. `window.__ready = true`.
  - `src/rng.js`:

```js
export const mulberry32 = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const ease = { outCubic: (k) => 1 - (1 - k) ** 3, inOutCubic: (k) => k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2, outExpo: (k) => k >= 1 ? 1 : 1 - 2 ** (-10 * k), outBack: (k) => 1 + 2.70158 * (k - 1) ** 3 + 1.70158 * (k - 1) ** 2 };
```

- [ ] **Step 5: Rodar `node --test tests/`.** Esperado: PASS.
- [ ] **Step 6: Checkpoint.**

### Task 2: Cues — tempos das cenas e das linhas a partir da VO

**Files:**
- Create: `cues.mjs`, `tests/cues.test.mjs`

**Interfaces:**
- Consumes: `audio/transcript.json` (`[{s,e,text,words:[{w,s,e}]}]`).
- Produces: `export const SCENES = [{id, t0, t1}]` (ids `hook,name,cura,andre,bridge,flori,gsap,mosaic,close`) e `export const LINES = [{scene, text, t0, t1, hold}]`. Aqui `t0` é o início da montagem, `t1` a saída e `hold = t1 − (t0 + buildDur)`.

- [ ] **Step 1: Teste que falha:**

```js
import { test } from 'node:test'; import assert from 'node:assert';
import { SCENES, LINES, DUR } from '../cues.mjs';
test('cenas cobrem 0..DUR sem buracos e cortam na batida', () => {
  assert.equal(SCENES[0].t0, 0); assert.equal(SCENES.at(-1).t1, DUR);
  for (let i = 1; i < SCENES.length; i++) { assert.equal(SCENES[i].t0, SCENES[i - 1].t1); assert.equal((SCENES[i].t0 * 2) % 1, 0, SCENES[i].id); }
});
test('toda linha de texto fica >= 1.2 s parada', () => { for (const l of LINES) assert.ok(l.hold >= 1.2, `${l.text} hold=${l.hold}`); });
test('nada da Carol nem da Consulta TTS', () => { for (const l of LINES) assert.doesNotMatch(l.text, /santosha|consulta/i); });
```

- [ ] **Step 2: Rodar.** Esperado: FAIL (módulo não existe).
- [ ] **Step 3: Implementar `cues.mjs`.**
  - Ler `transcript.json` e localizar a primeira palavra de cada fala por âncora: `Natureza|naturas`, `André`, `flor`, `quando`, `Land`, `agenda` (a última ocorrência).
  - Corte = `Math.floor((s - 0.25) / 0.5) * 0.5`. A ponte começa em `floor(fim André / 0.5) * 0.5 + 0.5`. `DUR = 46`.
  - Linhas da tela (cena → texto, buildDur = 0,1 s × caracteres, limitado a 0,9 s; saída 0,3 s antes do corte):
    - name: "Pedro Borela" / "Desenvolvimento full-stack · Manhuaçu, MG"
    - cura: "Natureza em Cura" / "Yoga, meditação e terapias"
    - andre: "André Português" / "Campanha · acessível em Libras"
    - flori: "FloriEntregas" / "Do pedido à entrega"
    - gsap: "Animação sob medida"
    - mosaic: "Landing pages · catálogos · acervos · painéis"
    - close: "pedroborela.dev" / "Agenda aberta para novos projetos"
- [ ] **Step 4: Rodar.** Esperado: PASS. Imprimir a tabela (`node -e "import('./cues.mjs').then(m=>console.table(m.SCENES))"`) e conferir com a tabela de tempos acima.
- [ ] **Step 5: Checkpoint.**

### Task 3: Captura dos sites ao vivo

**Files:**
- Create: `capture/plans.mjs`, `capture/capture.mjs`, `tests/capture.test.mjs`

**Interfaces:**
- Produces: `capture/<id>/f0000.jpg…` + `capture/<id>/meta.json` `{id, fps:30, frames, w, h, dpr, notes:[strings verificadas]}`. Ids: `pedro, cura, andre, andre_m, gsap, liso, sineira, coffea, constrular, contminas, trilha, flori_shop`.

- [ ] **Step 1: `plans.mjs`.** Para cada id: `{url, vw, vh, dpr, dur, steps:[{at, scrollTo|click|hover, ease}], verify:[regex]}`.

| id | URL | Viewport | Duração | O que fazer | Verificar |
|---|---|---|---|---|---|
| cura | https://www.naturezaemcura.com.br | 1440×900 @1,5 | 6 s | hero → seção de terapias → CTA de agendamento | `/agend|whatsapp/i` (registrar qual dos dois aparece em `notes`; isso decide a fala na tela) |
| andre | https://andreportugues.org | 1440×900 | 5 s | hero → Propostas → Agenda | `/VLibras/`, `/Agenda/`, `/Propostas/i` |
| andre_m | https://andreportugues.org | 390×844 @3 | 3 s | abre o widget VLibras com um click no botão `[vw-access-button]` | botão presente |
| gsap | https://curso-gsap.vercel.app/ | 1440×900 | 5 s | hero (título animado) → bento | — |
| pedro | https://pedroborela.dev | 1440×900 | 3 s | hero parado (bolha) | `/Pedro Borela/` |
| liso, sineira, coffea, constrular, contminas, trilha | URLs do `portfolio.js` | 1440×900 | 1,5 s | só o hero | — |
| flori_shop | `http://localhost:<porta>/dev-jardim-secreto` | 1440×900 | 4 s | vitrine com scroll | loja de dev visível; se 404 → usar `flori/vitrine.html` (Task 4) |

- [ ] **Step 2: Teste que falha.** Para cada `meta.json`: `frames === Math.round(dur*30)`; para 5 frames amostrados, a variância de luminância é maior que 20, ou seja, não estão em branco/preto (lida com `ffmpeg -vf signalstats`); e todos os `verify` constam em `notes`.
- [ ] **Step 3: Rodar.** Esperado: FAIL.
- [ ] **Step 4: Implementar `capture.mjs`.**
  - puppeteer-core com o Chrome do sistema e virtual time:
    - `const cdp = await page.createCDPSession()`;
    - para cada frame: `await cdp.send('Emulation.setVirtualTimePolicy', {policy:'advance', budget:1000/30})`, esperar o evento `Emulation.virtualTimeBudgetExpired`, aplicar o `scrollTo` interpolado por `ease.inOutCubic` e `page.screenshot({type:'jpeg', quality:90})`.
  - Antes da 1ª captura: `networkidle0`, depois aceitar/fechar banners de cookie com a opção mais privada (procurar botões "Rejeitar", "Recusar" ou "Fechar"; nunca "Aceitar todos").
  - Fallback se o virtual time travar (timeout de 5 s): tempo real com `page.screenshot` em laço, registrando `notes.push('realtime')`.
  - Gravar `meta.json` com os textos encontrados (via `page.evaluate(() => document.body.innerText)` + regex).
- [ ] **Step 5: Rodar `node capture/capture.mjs all`, depois `node --test tests/capture.test.mjs`.** Esperado: PASS. Abrir 1 frame de cada site e OLHAR (Read na imagem).
- [ ] **Step 6: Ajustar a fala da tela da cena `cura`** se `notes` disser WhatsApp em vez de agendamento.
- [ ] **Step 7: Checkpoint.**

### Task 4: FloriEntregas — vitrine de dev + telas redesenhadas

**Files:**
- Create: `flori/vitrine.html` (só se a loja de dev der 404), `flori/pedido.html`, `flori/producao.html`, `flori/rastreio.html`, `flori/flori.css`
- Modify: `capture/plans.mjs` (ids `flori_pedido`, `flori_producao`, `flori_rastreio` apontando para `file://…/flori/*.html`)

**Interfaces:**
- Consumes: tokens de `_ds/…/tokens/flori.css` e `design.md` do floriEntregas: Quicksand no ERP, verde #1B5E20 sobre marfim #F5F5F0, cards de 12 px, status em pares 100/800.
- Produces: 3 sequências `capture/flori_*/` no mesmo formato da Task 3.

- [ ] **Step 1: Subir só a loja** (`npm run dev:shop` em `floriEntregas`) e abrir `/dev-jardim-secreto`.
  - Se carregar, entra na captura como `flori_shop`.
  - Se der 404, o seed não foi aplicado no remoto, e não vamos aplicá-lo. Nesse caso criar `flori/vitrine.html`.
- [ ] **Step 2: Telas fictícias:**
  - `pedido.html`: card "Novo Pedido #0142, Buquê Girassol, R$ 189,90, entrega 24/09 — 14h, cliente "Ana L."".
  - `producao.html`: QR da florista, botão "Iniciar Preparo" → "Pedido Pronto".
  - `rastreio.html`: timeline com o passo atual pulsando.
  - Cada tela tem uma animação própria controlada por `?t=` (a captura passa t no hash, e ela é pura: nada de relógio).
- [ ] **Step 3: Teste.** Reusar `tests/capture.test.mjs` (agora inclui os ids `flori_*`) e adicionar uma checagem de que nenhum texto capturado contém `@` ou um padrão de telefone real `/\(\d{2}\) 9\d{4}-\d{4}/`, exceto o fictício `(33) 99912-3456`.
- [ ] **Step 4: Rodar.** Esperado: PASS. OLHAR um frame de cada tela.
- [ ] **Step 5: Checkpoint.**

### Task 5: Palco three.js — bolha, painel de vidro, grid, sweep

**Files:**
- Create: `src/stage.js`, `src/seq.js`, `tests/seq.test.mjs`

**Interfaces:**
- Produces:
  - `FrameSeq(id)`, com `.load()`, `.at(tLocal): Promise<HTMLImageElement>` (já decodificada) e `.dur`.
  - `Stage`, com:
    - `.setPanel({seq, tLocal, rotY, rotX, z, scale, crop:{x,y,w,h}})` e `.setPanels(list)` (até 7, usado no mosaico);
    - `.setBlob({visible, amp, phase, scale, refractSeq})`;
    - `.setCam({z, x, y, fov})`, `.setSweep({k})` (0..1 posição da faixa de luz) e `.setGrid({alpha, offset})`;
    - `.render()`.

- [ ] **Step 1: Teste que falha** (`seq.test.mjs`): via render.mjs `--stills=12.0` sem nenhum seek anterior, o painel da cena `cura` NÃO é preto. Ou seja, a luminância média do crop do painel é maior que 25.
- [ ] **Step 2: Rodar.** Esperado: FAIL.
- [ ] **Step 3: Implementar `seq.js`.**
  - `at()` calcula `f = clamp(round(tLocal*30), 0, frames-1)`, cria/reaproveita `Image`, faz `await img.decode()` e mantém um cache LRU de 90 imagens.
- [ ] **Step 4: Implementar `stage.js`.**
  - **Bolha:** `IcosahedronGeometry(1, 64)`, com deformação senoidal no vertex shader: `pos += normal * amp * sin(3.0*pos.x + phase) * sin(2.0*pos.y + phase*0.7)`.
  - **Material da bolha:** `MeshPhysicalMaterial({transmission:1, thickness:1.2, roughness:0.05, ior:1.45, dispersion:0.4, iridescence:0.2})`.
  - **Ambiente:** uma cena de faixas de luz (3 planos emissivos brancos e finos, como manda o glass-product) via `PMREMGenerator.fromScene`. Nada de HDRI.
  - **Painel:** `RoundedBox` fino (raio 8 px no espaço da tela) com face frontal `MeshBasicMaterial` texturizada pelo frame da seq (`CanvasTexture`, reatribuída a cada seek) e uma placa de vidro por cima (transmission 1, roughness 0.15).
  - **Grid:** `Points` em grade de 24 px, cor #1C1C21, com parallax de 0,3×.
  - **Sweep:** um plano emissivo extra que corre em x conforme `k`.
  - `renderer.setPixelRatio(1)`, `antialias:true`, `preserveDrawingBuffer:true`.
- [ ] **Step 5: Rodar o teste.** Esperado: PASS. Depois rodar `--stills=0,3,12` e OLHAR. A bolha precisa ler como vidro (borda clara, fundo refratado), não como cromo.
- [ ] **Step 6: Checkpoint.**

### Task 6: HUD 2D

**Files:**
- Create: `src/hud.js`, `tests/hud.test.mjs`

**Interfaces:**
- Produces (todas desenham num `CanvasRenderingContext2D`, são puras e recebem `t` em segundos):
  - `glyphText(ctx, {text, x, y, size, font:'display'|'ui', t0, perChar:0.05, color, gradient:boolean, seed})`: cada caractere rola por glifos `"#%&*+<>/\\|0123456789ABCDEF"` (escolhidos com mulberry32(seed+i)) até resolver, um por `perChar`.
  - `lockBox(ctx, {x,y,w,h, t0, confirmAt})`: 4 cantos que convergem de 1,6× para 1× em 0,25 s (outExpo); em `confirmAt`, os cantos ficam #22C55E e um tick de 2 px aparece.
  - `leader(ctx, {from:[x,y], to:[x,y], t0, label, sub})`: linha em L de 1 px #AFB0B6 que desenha em 0,3 s; o label em glyphText UI de 30 px.
  - `rulers(ctx, {t, offset})`: régua vertical à esquerda com ticks a cada 24 px e timecode `00:12.4`. Fica na camada da frente, com parallax de 1,4×. Não encostar nas bordas: margem de 64 px, para não virar "frame border".
  - `statusDot(ctx, {x,y,t,beat})`: ponto #22C55E de 14 px com ping #4ADE80 a cada beat.

- [ ] **Step 1: Teste que falha.** Renderizar `glyphText` num `OffscreenCanvas` dentro da página via `render.mjs --test=hud` (expõe `window.__testHud()`). Em `t0 + perChar*len + 0.01`, o texto desenhado precisa ser exatamente `text`: o teste devolve `resolvedString` calculado pela mesma função.
- [ ] **Step 2: Rodar.** Esperado: FAIL.
- [ ] **Step 3: Implementar `hud.js`.** Fontes via `@font-face` em `index.html` (General Sans dos woff do DS, copiados para `fonts/`; JetBrains Mono do fontsource), com `await document.fonts.ready` antes de `__ready`.
- [ ] **Step 4: Rodar.** Esperado: PASS. OLHAR um still com lockBox + leader + glyphText.
- [ ] **Step 5: Checkpoint.**

### Task 7: Coreografia das cenas

**Files:**
- Create: `src/scenes.js`, `src/mosaic.js`
- Modify: `index.html` (`seek` chama `paint(t)` de `scenes.js`)

**Interfaces:**
- Consumes: `SCENES`, `LINES` (Task 2); `Stage`, `FrameSeq` (Task 5); funções do HUD (Task 6); seqs de `capture/*` e `flow/*`.
- Produces: `export async function paint(t, {stage, hud})`.

Cada cena é uma função `(t, k, ctx)` em que `k = seg(t, t0, t1)`. Movimentos (câmera sempre em movimento; nunca parada mais de 1 s):

- [ ] **Step 1: hook (0 → corte name).**
  - Se F1 existir (Task 8): os frames de `flow/f1` ocupam a tela inteira de 0 a 1,2 s.
  - Em 1,2 s, match-cut para a bolha de código com `setSweep` na mesma posição x da faixa de luz do F1 (anotada em `flow/f1/meta.json.sweepX`).
  - Sem F1: abre direto na bolha, com o sweep já em `k = 0.35` no frame 0.
- [ ] **Step 2: name.**
  - A bolha refrata `capture/pedro`; a câmera faz `z` 4 → 1,2 (inOutCubic) e atravessa o vidro.
  - Ao atravessar, o dot grid aparece e o nome monta com `glyphText` display de 132 px, gradiente prata, alinhado à esquerda em x = 96, y = 860. O subtítulo vem em UI de 34 px, #AFB0B6.
- [ ] **Step 3: cura.**
  - Painel em `rotY` −18° → −8°, push-in `z` 1,0 → 0,8, com `capture/cura`.
  - Dois `lockBox` + `leader` sobre o elemento verificado na Task 3 (coordenadas em `meta.json`, via `getBoundingClientRect` na captura): (1) terapias, (2) CTA de agendamento/WhatsApp. O confirm do segundo é verde.
  - Título "Natureza em Cura" com `glyphText` display de 88 px, abaixo do painel.
- [ ] **Step 4: andre.**
  - Whip-pan: o painel desliza em x −1080 → 0 com motion blur, feito com 6 amostras de x deslocado somadas a 1/6 de alpha, só durante 0,2 s.
  - Desktop à esquerda, `andre_m` (celular, raio 40 px) à direita sobreposto em z + 0,1.
  - Locks: no botão VLibras (celular) e em "Agenda" (desktop).
- [ ] **Step 5: bridge.**
  - `flow/f2` em tela cheia, ou, se não existir, um sweep sobre preto.
  - O wireframe da vitrine é desenhado por Hairline: retângulos de 1 px #D6D9E9 que se desenham nas linhas da `flori_shop`, extraídas como caixas dos elementos na captura.
  - No corte, o wireframe acende na gravação real.
- [ ] **Step 6: flori.**
  - Painel cheio com `flori_shop`; na batida 2, divide em 4 células (2×2, gap 12 px, cada célula um painel), e a divisão cai no hit `basscrack`.
  - Células na ordem shop → pedido → produção → rastreio; cada uma acende (alpha 0,25 → 1) na fala correspondente ("a loja", "os pedidos", "a produção", "a entrega", tempos das palavras no transcript).
  - Um único `lockBox` segue o pedido de célula em célula. Em "tudo no mesmo lugar", as 4 se juntam de volta num painel só.
- [ ] **Step 7: gsap.**
  - `capture/gsap` no painel. Os rótulos do HUD giram em `rotateY` no mesmo eixo dos flips do site (canvas 2D com scale-x = cos θ).
  - Título "Animação sob medida".
- [ ] **Step 8: mosaic (src/mosaic.js).**
  - `flow/f3` como whip de 0,3 s.
  - Pull-out: o painel atual vira 1 de 7 tiles (grid 2 col × 4 lin, menos 1 vazio onde entra o texto).
  - Os outros 6 (liso, sineira, coffea, constrular, contminas, trilha) chegam de fora e encaixam na mesma batida, com outBack e stagger 0.
  - Os tiles mostram só o hero; nenhum nome escrito.
  - Linha "Landing pages · catálogos · acervos · painéis" em UI de 40 px, cada item resolvendo no tempo da palavra falada.
- [ ] **Step 9: close.**
  - Os tiles colapsam para o centro num ponto de luz em 0,4 s, e o ponto vira a bolha (scale 0 → 1, outBack). É o mesmo sweep da abertura (bookend).
  - "pedroborela.dev" em display de 104 px, à esquerda em x = 96; `statusDot` + "Agenda aberta para novos projetos" em UI de 36 px.
  - Fica parado (só a bolha respira e o ponto pulsa) até 46 s.
- [ ] **Step 10: Rodar `--sheet` e OLHAR o contact sheet inteiro.** Conferir também `node --test tests/` (determinismo, cues, capture, hud). Esperado: PASS.
- [ ] **Step 11: Checkpoint.**

### Task 8: Planos do Google Flow (skill google-flow-instagram)

**Files:**
- Create: `flow/f1.mp4`, `flow/f2.mp4`, `flow/f3.mp4` (baixados com ok), `flow/grade.mjs`, `flow/<id>/f####.jpg`, `flow/<id>/meta.json`

**Interfaces:**
- Produces: seqs `flow/f1`, `flow/f2`, `flow/f3` (30 fps, 1080×1920, graduadas) + `meta.json {dur, sweepX}`.

- [ ] **Step 1: Seguir a skill `google-flow-instagram`.**
  - Claude in Chrome → flow.google.com → projeto novo "Apresentação Pedro Borela".
  - Configurar o agente: vídeo 9:16, x2, Omni 1.1 Flash; "Confirmar antes de gerar = Sempre". Salvar e verificar.
- [ ] **Step 2: Pedir F1, F2 e F3 com os prompts da SPEC §7.** Quando o Flow pedir confirmação, MOSTRAR ao Pedro (modelo, formato, quantidade e créditos se aparecerem) e só confirmar com o ok dele.
- [ ] **Step 3: Revisar as prévias** com screenshots. Escolher a melhor de cada par e, se o Pedro aprovar, regerar a escolhida em Veo 3.1 Quality (outra confirmação).
- [ ] **Step 4: Download.** Pedir ok no chat com nome, origem e tamanho. Salvar em `flow/`.
- [ ] **Step 5: `flow/grade.mjs`.**
  - ffmpeg: `scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=30,eq=saturation=0.15:contrast=1.08,colorlevels=rimax=0.92:gimax=0.93:bimax=1.0` (prata frio), para JPEG q2.
  - Medir `sweepX` do F1 no frame 36 (coluna de maior luminância).
- [ ] **Step 6: Teste.** `meta.json` existe e os frames estão dentro da paleta: saturação média abaixo de 0,12 (signalstats SATAVG/255).
- [ ] **Step 7: Checkpoint.** Se o Flow falhar ou não casar com a paleta, as cenas caem no fallback de código, que já está nos Steps 1, 5 e 8 da Task 7.

### Task 9: Áudio

**Files:**
- Create: `audio/make_audio.py`, `beats.json`, `tests/audio.test.mjs`

**Interfaces:**
- Consumes: `audio/narracao.wav` (48 kHz mono), `../sfx_lib/sfx.py` (`load(name)→(2,n)`, `hit(name)→s`), `cues.mjs` exportado em `audio/cues.json` por `node -e`.
- Produces: `audio/mix_raw.wav`, `audio/hits.json [{name,t}]`, `beats.json {bpm:120, beats:[0,0.5,…]}`; `render.mjs --audio` gera `audio/mix.wav` (loudnorm two-pass, já no harness).

- [ ] **Step 1: Teste que falha** (`tests/audio.test.mjs`):
  - `mix.wav` mede -14 ± 0,5 LUFS e true peak ≤ -1,5 (ebur128 via ffmpeg);
  - cada `hits.json[i].t` está a ≤ 10 ms de um beat;
  - a energia da música (stem) durante a VO fica ≥ 8 dB abaixo da energia fora da VO.
- [ ] **Step 2: Rodar.** Esperado: FAIL.
- [ ] **Step 3: `make_audio.py` (numpy, sr 48000, DUR 46).**
  - **Sub:** seno de 55 Hz com envelope por batida (attack 5 ms, decay 300 ms).
  - **Pulso:** padrão de semicolcheias com bip de 880 Hz e decay de 40 ms, numa 2ª voz com período de 15/16 (phasing à la Reich), panorâmica ±0,3.
  - **Camadas:** cada cena de site adiciona uma (pad filtrado, hats de ruído, arpejo em lá menor pentatônico).
  - **Silêncio:** 1 batida de silêncio digital antes do encaixe do mosaico, e o drop no encaixe.
  - **SFX salvos**, posicionados com `sfx.hit()` de modo que o transiente caia na batida do corte: cinestrike (hook→bolha), cyber_shift (cura→andre), ripple_textures (→bridge), basscrack (divisão flori), alienated_warps (→gsap), distortion_glitch (whip mosaico, passa-alta de 300 Hz e −6 dB), ripple_textures_2 (colapso do fecho).
  - **SFX sintetizados:** tick de lock (seno de 2,4 kHz por 30 ms + clique), glifos (ruído granular em grãos de 8 ms, −24 dB), sweep (ruído rosa com passa-banda de 400 → 6000 Hz) e ping do ponto verde (lá de 880 Hz, decay de 0,6 s, no tempo).
  - **Ducking:** envelope RMS da VO (janela de 50 ms) aplica −10 dB na música/pad, com attack 30 ms e release 250 ms. Os SFX não sofrem ducking, mas ficam −4 dB sob a VO.
  - Gravar os stems `audio/stem_music.wav` e `audio/stem_vo.wav` para o teste.
- [ ] **Step 4: Rodar `node render.mjs --audio` e `node --test tests/audio.test.mjs`.** Esperado: PASS. OUVIR não dá; em vez disso, gerar o espectrograma (`ffmpeg -lavfi showspectrumpic`) e OLHAR.
- [ ] **Step 5: Checkpoint.**

### Task 10: Loop de qualidade

- [ ] **Step 1:** `node render.mjs --sheet`, depois OLHAR `out/contact.png` (92 batidas).
- [ ] **Step 2:** Dar notas de 1 a 10 por escrito em `out/scores.md`:
  - hook nos 2 s;
  - legibilidade no celular (olhar o sheet a 25%);
  - qualidade de movimento (usar `--strip` nos cortes);
  - variedade (algo novo a cada 2–4 s);
  - fidelidade à marca (paleta e fontes);
  - sync do som (`hits.json` × cortes).
- [ ] **Step 3:** Corrigir os 3 piores, repetir os Steps 1–2 e só sair com tudo 8+.
- [ ] **Step 4:** Mostrar ao Pedro o contact sheet + 3 stills, antes do render completo.

### Task 11: Render final e entrega

- [ ] **Step 1:** `node render.mjs` gera `out/reel.mp4` (CRF 16) e `out/reel_upload.mp4` (CRF 20).
- [ ] **Step 2:** ffprobe: 1080×1920, 30 fps, yuv420p, duração 46,0 s ± 1 frame, áudio de 48 kHz. ebur128 do mp4 em -14 ± 0,5.
- [ ] **Step 3:** Extrair 4 frames do mp4 final e OLHAR. Entregar ao Pedro com o caminho e uma legenda sugerida.
- [ ] **Step 4:** Atualizar a memória do projeto (`apresentacao-marca.md`) com os gotchas encontrados.
