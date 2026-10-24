# Revisão: v2 (refeita do zero) · rodada 2

Pedido: Dois negócios iguais. Qual você chamaria? · 27,17 s · 1080×1920 · 30 fps · 815 quadros.
A v1 (30 s, rosa chapado) foi reprovada pelo Pedro e está em `v1/`.

## Folha de contato e loop

`out/contact.png`: 26 quadros, um por evento da voz (início de cena, palavras-gatilho). Duas voltas de correção antes do render:

| Critério | 1ª folha | Final |
|---|---:|---:|
| Gancho nos primeiros 2 s | 7 | 8 |
| Leitura no celular | 6 | 8 |
| Qualidade do movimento | 7 | 8 |
| Variedade | 8 | 9 |
| Fidelidade aos quadros / marca | 7 | 8,5 |
| Sincronia de som | 8 | 8 |

Correções da 1ª para a final: (1) papel preto saía cinza (padrão de pontos invertido); (2) fundos claros demais sob texto branco (gancho, Pedro, CTA, computador), paletas limitadas a rosa saturado; (3) etiquetas de preço chegavam no corte (agora no segundo "mesmo"); (4) papel branco sob a manchete da cena 5; (5) CTA reorganizado (Comenta → SITE em vidro dentro do anel lima → cartão); (6) marca d'água "designed by freepik" do fundo holográfico recortada; (7) início da cena 6 vazio (agora "Eu sou o" entra no corte, @ depois do nome).

Notas = avaliação editorial do agente. Sincronia de som foi checada pela grade de eventos (os SFX caem nas palavras da voz), não ouvida.

## Voz

- Take 6 = `voz_5-perguntas-para-definir-o-esc_021040.webm` (adendo, 0:07, apresentação do Pedro). O take 6 antigo e os outros dois do adendo estão na lixeira do Estúdio.
- `voz.py`: corte de silêncio por energia (10 ms) com limiar relativo, remoção de cliques < 60 ms e pausas internas > 0,17 s reduzidas a 0,11 s; respiros de 0,10–0,24 s entre falas. Takes: 27,7 s → 23,9 s de voz; nenhum vazio entre falas. Forma de onda conferida com as marcas das palavras.

## Verificação técnica

- `out/render-check.json`: sem erros; seek fora de ordem devolve os mesmos pixels.
- `out/delivery-check.json`: H.264 high, yuv420p, CRF 16, 30 fps, AAC; decode integral ok; −14,0 LUFS, pico −0,9 dBTP.
- `out/final-check.png` (8 quadros do MP4) e `out/motion-hook.png` (primeiros 2,4 s a 6 fps).

## Rodada 2 (pedidos do Pedro)

- Fechamento: o roteiro foi alterado no Criador ("não quero cta de comentar site, apresente minha marca"). Saiu o "Comenta SITE"; a cena 6 apresenta a marca: nome + @pedroborela.dev do início ao fim (inclusive sobre o b-roll do teclado), blob de vidro do site e a linha "dev full-stack · sites para negócios". Versão anterior guardada em `v1/v2a_comenta-site.mp4`.
- Modelos 3D refeitos (`models.js`): caixa de som em tecido tricotado com normal map, tampas de borracha com radiador passivo, botões em relevo e alça costurada; fachadas gêmeas com toldo listrado, vitrine iluminada com o produto, porta, letreiro e planta; notebook com tela viva. Câmera em perspectiva, sombras reais e reflexo de estúdio.
- Cena 2 sem o "=": um produto gira sozinho no pedestal, se divide em dois idênticos e as etiquetas de preço caem e balançam.
- Cenas 3 e 4: notebook com site bagunçado (pop-ups de newsletter, cookies e chat empilhando) e site limpo, de onde a caixa de som sai da tela.
- Export: 815 quadros, 27,17 s, decode integral ok, −14,0 LUFS, pico −1,0 dBTP. Render completo (o atalho de render parcial causou erro de timestamp e foi removido; use o Ensaio do Estúdio para trechos).
