# Apresentação da marca — Pedro Borela (reel 9:16, ~40 s)

Spec aprovada em conversa em 2026-10-14 (abordagem A, "Uma tela, quatro mundos").

## 1. Objetivo

Reel de apresentação da marca pedroborela.dev para o Instagram @borelacoding, para atrair clientes.
Quem assiste precisa sair sabendo três coisas: **quem é o Pedro, que tipo de coisa ele constrói, e que a agenda está aberta**.

**Sucesso:**
- Hook já em movimento no frame 0.
- Cada site é reconhecível e legível no celular.
- Cada texto fica ≥ 1,2 s parado na tela.
- O filme termina em "pedroborela.dev · Agenda aberta para novos projetos".
- Notas 8+ em todos os critérios do loop do CLAUDE.md.

## 2. Restrições

- **Vender o resultado, não o método.** Não citar IA, código, ferramentas nem câmera. Nada de hype ("parece impossível", "parece caro") e nenhuma afirmação falsa como gancho.
- **Carol Santosha não aparece** (site desativado). **Consulta em Massa TTS não aparece** (sistema interno).
- **Constrular, ContMinas e Trilha Fashion** entram só como tiles no mosaico, sem nome em destaque.
- **Render contract do CLAUDE.md:** `window.seek(t)` puro; nada de CSS transitions, setTimeout ou rAF no render; ruído só com mulberry32; render com `node render.mjs`; H.264 yuv420p, CRF 16 (e uma cópia CRF 20 para upload).
- **Banidos:** título centralizado em gradiente, tudo entrando em fade, labels de canto/bordas de quadro, glow em UI chrome, explosões genéricas de partículas.
- **Ritmo:** algo novo a cada 2–4 s.

## 3. Identidade (Pedro Borela Design System, tokens `--pf-`)

Fonte: `ak_proposta/assets/prototipo/_ds/pedro-borela-design-system-*/tokens/portfolio.css`.

- **Palco:**
  - pf-black #010103 como fundo, pf-surface #0E0E10 e pf-border #1C1C21.
  - Texto: #AFB0B6 / #E4E4E6, e silver #D6D9E9.
  - Títulos com o gradiente prata de corte seco: `#BEC1CF 60% | #D5D8EA`.
- **Único acento:** pf-green #22C55E (ping #4ADE80). Só aparece no estado "no ar / disponível": o ponto do status, o lock confirmado do HUD e o cartão final. As cores vêm dos próprios sites.
- **Display:** General Sans 600/700 (woff do DS).
- **UI do HUD:** JetBrains Mono (fontsource, já em `neue_musik_reel/node_modules`).
- **Glass do painel:** rgba(255,255,255,.035), borda 1px rgba(255,255,255,.08), inset highlight, raio 8px.
- **Assinatura:** a bolha de vidro do hero (GlassBlob: esfera de 128 segmentos com deformação senoidal e transmissão), recriada em three.js puro com MeshPhysicalMaterial transmission.

## 4. Estilo

Base **opuscar `dark-keynote`**:
- palco escuro, grid hairline que só aparece quando é útil, sweeps de luz suave;
- UI com precisão de snap-grid, cortes no tempo;
- um número que rola a partir de glifos.

Camada **`hologram-hud`**:
- target boxes travando em detalhes;
- leaders que puxam um rótulo;
- texto que resolve de glifos para o valor real;
- 3 camadas de profundidade (dot grid ao fundo, painel no meio, réguas do HUD na frente, com parallax).
- Fica sem scanlines, para não brigar com o dark-keynote.

**Hairline:** objetos em linha fina, usados nas pontes (a página do próximo site desenhada em linhas antes de acender).

**Google Flow:** 3 planos de luz e vidro que fazem a ponte entre o mundo filmado e o desenhado (seção 7).

## 5. Roteiro de batidas (120 BPM → 1 compasso = 2,0 s; total 20 compassos = 40 s)

A VO real do Pedro reajusta os tempos (timing.mjs alinha as falas à voz, como em `jogo-que-te-avalia`).

| # | Tempo | Compassos | Cena | Visual | Texto na tela | VO |
|---|---|---|---|---|---|---|
| 0 | 0,0–1,5 | ¾ | **Hook (Flow F1)** | Macro: uma faixa de luz varre a aresta de um vidro no escuro e já está andando no frame 0. Match-cut para a bolha de código, no mesmo ângulo de luz. | — | "Eu sou o Pedro," |
| 1 | 1,5–5,0 | 1¾ | **Bolha → nome** | A bolha deforma e, dentro dela, refratado, aparece o hero do pedroborela.dev. A câmera atravessa o vidro. O nome monta em prata (letras resolvem de glifos, uma por semicolcheia), alinhado à esquerda no grid e sobre preto chapado, nunca centralizado sobre gradiente. | **Pedro Borela** / Desenvolvimento full-stack · Manhuaçu, MG | "desenvolvedor em Manhuaçu. Eu faço sites e sistemas sob medida." |
| 2 | 5,0–11,0 | 3 | **Natureza em Cura** | Painel de vidro em 3/4, com a gravação real em scroll. Push-in. O HUD trava em 2 pontos (seção 6). | Natureza em Cura / Yoga, meditação e terapias | "Pro Natureza em Cura, um site onde o paciente já encontra o atendimento e agenda." |
| 3 | 11,0–16,0 | 2½ | **André Português** | Whip-pan dentro do painel. Desktop e um celular lado a lado; o HUD trava no botão VLibras e na agenda. | André Português / Campanha · acessível em Libras | "Pra campanha do André Português: propostas, agenda, e acessibilidade em Libras." |
| 4 | 16,0–18,0 | 1 | **Ponte (Flow F2)** | Luz correndo dentro de fibras de vidro, graduada para prata. Hairline desenha o wireframe da vitrine do FloriEntregas por cima. | — | (respiro, só música + sfx) |
| 5 | 18,0–26,0 | 4 | **FloriEntregas** | O painel se divide em 4 células na batida (split cells): vitrine → pedido → produção (QR da florista) → rastreio. Cada célula acende no tempo e o HUD segue o pedido de célula em célula. | FloriEntregas / Do pedido à entrega | "Pra uma floricultura, um sistema inteiro: a loja, os pedidos, a produção e a entrega, tudo no mesmo lugar." |
| 6 | 26,0–31,0 | 2½ | **GSAP Motion Lab** | Gravação dos flips 3D de palavras do site. Os rótulos do HUD também giram, no mesmo eixo. | Animação sob medida | "E quando a marca pede movimento, a animação nasce junto com o site." |
| 7 | 31,0–35,0 | 2 | **Mosaico (Flow F3 como whip)** | Pull-out: o painel vira 1 de 7 tiles. LisoControl, Memória Sineira, CoffeaWiki, Constrular, ContMinas e Trilha Fashion encaixam no grid em uma batida. Número rola de glifos. | Landing pages · catálogos · acervos · painéis | "Landing pages, catálogos, acervos, painéis." |
| 8 | 35,0–40,0 | 2½ | **Fecho** | O grid colapsa num ponto de luz, que vira a bolha outra vez (bookend do sweep de abertura). | **pedroborela.dev** / ● Agenda aberta para novos projetos (o ponto verde pulsa no tempo) | "A agenda tá aberta. pedroborela.dev." |

**Número do mosaico:** só entra se for verdadeiro e verificável. Um "10 projetos no ar" exigiria contar exatamente os que aparecem; se houver dúvida, o número sai e fica só a lista.

## 6. Detalhes do HUD por site (a verificar na captura; nada vai ao ar sem existir no site)

- **Natureza em Cura:** a seção de atendimentos/terapias e o CTA de agendamento/WhatsApp. O HTML é renderizado no cliente, então vou confirmar o texto exato na captura.
- **André Português:** o widget VLibras (confirmado no HTML) e a seção Agenda/Propostas (confirmados).
- **FloriEntregas:** rodado em localhost com o seed do projeto. Telas: vitrine, novo pedido, produção, rastreio. Nenhum dado real de cliente aparece.
- **GSAP Motion Lab:** o título animado do hero e o bento tilt.

## 7. Planos do Google Flow (skill `google-flow-instagram`, Claude in Chrome)

- **Formato:** 9:16. **Rascunho:** Omni 1.1 Flash x2. **Final:** Veo 3.1 Quality, só com o ok explícito do Pedro.
- "Confirmar antes de gerar" fica em **Sempre**.
- **Regras para todos os planos:** sem texto, sem logos, sem pessoas, fundo preto, luz fria. Tudo graduado em pós para os tons do `--pf-`.

| ID | Uso | Prompt (rascunho) |
|---|---|---|
| F1 | Hook 0–1,5 s | Extreme macro of the curved edge of a clear glass object in a pitch-black studio; a thin strip of cold white light sweeps slowly across it, revealing faint rainbow dispersion along the rim; slow dolly-in; shallow depth of field; motion already underway at the first frame; no text, no people, vertical 9:16. |
| F2 | Ponte 16–18 s | Macro of pulses of white light travelling through bundled clear glass fibres in total darkness, camera gliding along the bundle, crisp highlights, cool silver tone; no text, vertical 9:16. |
| F3 | Whip para o mosaico 31 s | Fast lateral whip past a thin sheet of glass catching a single studio strip light, motion-blurred streak of white light against black, ends on darkness; no text, vertical 9:16. |
| F4 (opcional) | Fundo do fecho | Slow orbit around a softly deforming liquid-glass sphere floating in black, single strip light behind it; no text, vertical 9:16. Se a bolha de código já resolver o fecho, F4 não é gerado. |

Os downloads dos clipes pedem a sua confirmação (nome e tamanho) antes de baixar. Depois de baixados, viram sequências de frames em `flow/`.

## 8. Som

- **Trilha:** sintetizada em numpy, 120 BPM, minimal eletrônico em fase/pulso (dark-keynote: tudo da mesma família sonora).
  - Pulso de sub e um padrão de semicolcheias que se desloca em fase.
  - Ganha camada em cada site.
  - Silêncio digital de 1 batida antes do mosaico.
  - Drop no encaixe do grid (31 s).
- **SFX salvos (`sfx_lib`, via `sfx.py hit()`):**

| Som | Onde |
|---|---|
| cinestrike | Match-cut do hook |
| cyber_shift | Whip-pan Natureza → André |
| ripple_textures | Entrada da ponte F2 |
| basscrack | Divisão das 4 células do FloriEntregas |
| alienated_warps | Transição para o GSAP Lab |
| distortion_glitch | Whip F3 para o mosaico (curto, filtrado) |
| ripple_textures_2 | Colapso do grid no fecho |

- **SFX sintetizados (a mais):**
  - Ticks de lock do HUD (bip senoidal curto + clique).
  - Glifos rolando (ruído granular).
  - Sweep de luz (ruído rosa filtrado com filtro passa-banda varrendo).
  - "Ping" do ponto verde, no tom da trilha.
- **Licença:** os SFX da `sfx_lib` vêm de um pack do @ediitsan, então os direitos são do criador. Para a sua própria marca, o Pedro decide. Fica anotado.
- **Mix:**
  - A VO lidera, com ducking da trilha por baixo dela.
  - Todos os hits caem no grid medido (`beats.json`).
  - Loudness em -14 LUFS (two-pass loudnorm, como no `api-cardapio/master.sh`).

## 9. Pipeline (pasta `videos_claude/apresentacao_marca/`)

```
capture/capture.mjs   puppeteer-core: cada site → sequência JPEG (scroll e interações roteirizados, frame a frame)
capture/flori.md      como subir o floriEntregas local com o seed
flow/                 clipes do Flow + frames extraídos
audio/make_audio.py   trilha + sfx_lib + sintetizados + VO → mix.wav ; beats.json
timing.mjs            alinha as falas da VO (faster-whisper) aos tempos das cenas
index.html, film.js   palco three.js (bolha, painéis, grid) + camada 2D do HUD; window.seek(t)
render.mjs            puppeteer → frames → ffmpeg-static (CRF 16 + CRF 20)
contact.mjs           1 frame por batida → contact.png, para o loop de qualidade
```

- **Captura determinística:**
  - Cada site é aberto em 1440×900 a DPR 1,5 (desktop) e em 390×844 a DPR 3 (celular, onde fizer sentido).
  - Os frames são gravados com scrollY definido por frame, e o filme só lê esses frames indexados por t.
  - Animações dos sites que dependem do relógio ficam congeladas na captura via virtual time (CDP `Emulation.setVirtualTimePolicy`); se o site não aceitar, gravo em tempo real e congelo a sequência resultante.

## 10. Loop de qualidade (CLAUDE.md)

1. Contact sheet com 1 frame por batida (80 frames).
2. Notas de 1 a 10 em: hook nos 2 s, legibilidade no celular, qualidade de movimento, variedade, fidelidade à marca, sync do som.
3. Corrigir os 3 piores pontos e repetir até tudo ficar 8+.
4. Só então vem o render completo e a entrega.

## 11. Ordem de construção e dependências

1. **Agora:** o Pedro grava a VO (ROTEIRO.md), enquanto eu faço a captura dos sites e o palco/bolha.
2. **Flow:** F1–F3 em rascunho, com o Pedro aprovando antes de gastar créditos na versão Quality.
3. Animatic com a VO, contact sheet e loop de qualidade.
4. Render final.

## 12. Riscos

- **Natureza em Cura:** o agendamento pode ser um link para WhatsApp, e não um sistema. Nesse caso a fala vira "…encontra o atendimento e marca pelo WhatsApp".
- **FloriEntregas:** o seed local pode não cobrir todas as 4 telas. Fallback: redesenhar a tela que faltar com os tokens `--fe-`.
- **Flow:** se os clipes não casarem com a paleta mesmo depois da gradação, F2/F3 viram pontes 100% em código (sweep + Hairline) e o Flow fica só no hook.
