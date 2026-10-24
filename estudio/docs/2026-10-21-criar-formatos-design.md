# Criar: formato × entrega (design, 2026-10-21)

Pedido do Pedro: poder escolher, ao criar, o **formato** (reel, carrossel, story, post) e a **entrega** (roteiro, vídeo, imagens). Hoje só existe o fluxo de vídeo.

## Decisão do Pedro
Imagens: **os dois, escolhe por slide**. O ChatGPT (Codex) gera uma imagem por slide no painel. Para cada slide há três opções:
- usar a imagem do ChatGPT como final;
- o Claude faz em código baseado nela;
- só com os assets.

## Desenho
- O botão **Criar** abre com o passo 0, "O que criar": formato (Reel · Carrossel · Story · Post) × entrega (Roteiro · Vídeo · Imagens).
- Combinações válidas:
  - Reel: roteiro, vídeo, imagem (capa).
  - Carrossel: roteiro, imagens (2–10 slides, 1080×1350).
  - Story: roteiro, vídeo (9:16, partes ≤ 15 s), imagens (telas 1080×1920).
  - Post: roteiro (texto da arte + legenda), imagem.
- **Roteiro**: cria o roteiro em Roteiros com `briefing.formato` já definido. Em `roteiros.mjs` falta o prompt e o schema de story (sequência de telas com texto, sticker e CTA) e de imagem/post (texto da arte + legenda); hoje só existem `blocos` (vídeo) e `slides` (carrossel).
- **Vídeo**: o fluxo atual do Criador, com o tamanho e a duração presets pelo formato.
- **Imagens**: fluxo novo no Criador.
  - Esconde voz, trilha, SFX, duração e efeitos de movimento.
  - Mostra: número de slides/telas; o texto de cada um (importável dos `slides` de um roteiro); estilo/paleta; assets/refs.
  - Reaproveita os quadros-chave (codex.mjs `gerarQuadro`) por slide, com a escolha das três opções acima.
  - No PEDIDO.md entra uma seção por slide:
    - `final` copia o PNG do ChatGPT como entrega;
    - `codigo` vai como referência para o Claude fazer em código;
    - `assets` não leva imagem.
- Atualizar a seção "Criar vídeo" de `public/docs.js` quando implementar.
