# Pedido: A IA Salvou a Internet

Criado no Estúdio em 23/10/2026, 01:46:00. Pasta: `estudio/pedidos/2026-10-23-a-ia-salvou-a-internet/`.

## Brief

Duas falhas críticas no PHP levaram equipes a atualizar sistemas e alguns sites a sair do ar por precaução. O vídeo explica o risco, o papel da IA na pesquisa e o que administradores de sites precisam fazer. CTA: acompanhe para mais notícias de tecnologia.

## Formato

- Ambiente: pedroborela.dev
- Tipo: reel · 9:16 · duração livre (segue a voz/roteiro, estimativa ~82 s)
- Estilo base: dark-keynote (lemo-opuscar)


## Roteiro: Falhas críticas no PHP: onde a IA entrou nessa história

Fonte: texto colado · 8 falas · 197 palavras · ~82 s a 150 palavras/min.

| # | Tempo | Fala (VO) | Na tela |
|---|---|---|---|
| 1 | 0:00–0:03 | A IA ajudou a evitar um problema enorme na internet? | Em 9:16, a pergunta surge em três linhas sobre uma malha de sites desenhada em código. Um ponto luminoso percorre a malha e para sobre as letras PHP. |
| 2 | 0:03–0:16 | Em 21 de outubro, duas falhas críticas no PHP colocaram sites em alerta. Órgãos de segurança recomendaram atualização imediata. Alguns serviços saíram do ar por precaução enquanto corrigiam o problema. | Linha do tempo marca 21 OUT 2026. Dois avisos entram lado a lado; ícones de sites ficam cinza, com rótulo “fora do ar por precaução”. Rodapé identifica as fontes: PHP e NSA. |
| 3 | 0:16–0:23 | O PHP é uma linguagem usada em grande parte dos sites da internet, por isso o alcance potencial era grande. | Um servidor isométrico envia páginas a uma grade de navegadores. A legenda distingue “sites que usam PHP” de “sites efetivamente afetados”. |
| 4 | 0:23–0:39 | Segundo a equipe do PHP, as falhas podiam permitir a execução de código no servidor sem login. Dependendo do sistema afetado, isso poderia expor dados. É um risco sério, mas não significa que todos esses sites foram invadidos. | Diagrama simplificado mostra uma requisição chegando ao servidor e uma área de memória instável. Surge “execução de código sem autenticação”. Em seguida, a tela separa “vulnerável” de “invadido”. Nenhum código de exploração aparece. |
| 5 | 0:39–0:53 | A orientação da equipe do PHP é atualizar a versão instalada. A agência de segurança dos Estados Unidos também recomendou tirar sistemas afetados do ar quando a atualização imediata não fosse possível. | Checklist de duas etapas: “Atualizar PHP” e “Se não for possível, considerar retirar o sistema afetado do ar”. Datas e versões ficam reservadas para conferência no aviso oficial antes da renderização. |
| 6 | 0:53–0:59 | Foi o que alguns órgãos fizeram, incluindo sites do governo holandês. | Cartão editorial cita o comunicado do governo dos Países Baixos; um ícone de site apaga e retorna com a palavra “precaução”. |
| 7 | 0:59–1:11 | E a IA? Ela ajudou pesquisadores a encontrar ou analisar essas falhas e a testar as correções. Só que ferramentas parecidas também podem acelerar a busca por falhas por quem quer explorá-las. | Dois fluxos abstratos partem de uma mesma ferramenta: pesquisa defensiva e busca por falhas. O lado defensivo termina em um patch; o outro termina em um ponto de interrogação, sem sugerir um ataque confirmado. |
| 8 | 1:11–1:18 | Se você administra um site em PHP, confira a versão e o aviso oficial de segurança. Me acompanha para mais notícias de tecnologia. | Cartão final com “Confira sua versão do PHP”, referência a php.net e @borelacoding. A legenda acompanha a voz sem cobrir o endereço. |

## Plano de produção (análise IA · gpt-6-sol · texto colado)

Duas falhas críticas no PHP levaram equipes a atualizar sistemas e alguns sites a sair do ar por precaução. O vídeo explica o risco, o papel da IA na pesquisa e o que administradores de sites precisam fazer. CTA: acompanhe para mais notícias de tecnologia.

### Checklist

- [ ] **Pedro** · gravar: Gravar as falas em português — Gravar em ambiente silencioso, seguindo os blocos de tempo; o alinhamento final das legendas será feito pela voz.
- [ ] **Claude** · verificar: Conferir avisos oficiais imediatamente antes de publicar — Checar https://www.php.net/archive/2026.php, https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4630238/nsa-advisory-php-updates/ e https://www.rijksoverheid.nl/actueel/nieuws/2026/10/21/aantal-websites-rijksoverheid-preventief-offline-na-kwetsbaarheden-php.
- [ ] **Claude** · criar: Criar a animação vertical — Compor em código a 1080 × 1920, gerar trilha ambiente discreta, aplicar SFX pontuais e alinhar legendas à gravação.
- [ ] **Pedro** · verificar: Revisar a narração e o corte final — Confirmar clareza técnica, pronúncia e leitura das fontes na tela antes da publicação.

### Cenas

| # | Tempo | Cena | Na tela | Efeitos | Assets | Transição |
|---|---|---|---|---|---|---|
| 1 | 0:00–0:03 | Pergunta de abertura | Em 9:16, a pergunta surge em três linhas sobre uma malha de sites desenhada em código. Um ponto luminoso percorre a malha e para sobre as letras PHP. | `swiss-grid`, `light-sweep`, `legendas-voz` | criar em código: Malha de sites e tipografia animadas | Corte no acento de “internet”. |
| 2 | 0:03–0:16 | O alerta | Linha do tempo marca 21 OUT 2026. Dois avisos entram lado a lado; ícones de sites ficam cinza, com rótulo “fora do ar por precaução”. Rodapé identifica as fontes: PHP e NSA. | `hud-holograma`, `hairline`, `legendas-voz` | criar em código: Linha do tempo, avisos e ícones de sites genéricos | A linha do tempo se expande até preencher a tela. |
| 3 | 0:16–0:23 | Por que o PHP importa | Um servidor isométrico envia páginas a uma grade de navegadores. A legenda distingue “sites que usam PHP” de “sites efetivamente afetados”. | `iso-engine`, `legendas-voz` | criar em código: Servidor e navegadores genéricos em código | A câmera aproxima um dos servidores. |
| 4 | 0:23–0:39 | O risco técnico | Diagrama simplificado mostra uma requisição chegando ao servidor e uma área de memória instável. Surge “execução de código sem autenticação”. Em seguida, a tela separa “vulnerável” de “invadido”. Nenhum código de exploração aparece. | `ascii-terminal`, `hud-holograma`, `legendas-voz` | criar em código: Diagrama didático do servidor e da memória | Corte seco para o aviso de atualização. |
| 5 | 0:39–0:53 | O que fazer | Checklist de duas etapas: “Atualizar PHP” e “Se não for possível, considerar retirar o sistema afetado do ar”. Datas e versões ficam reservadas para conferência no aviso oficial antes da renderização. | `checklist`, `swiss-grid`, `legendas-voz` | criar em código: Checklist e cartões de orientação | O segundo item vira um cartão de site temporariamente indisponível. |
| 6 | 0:53–0:59 | Exemplo confirmado | Cartão editorial cita o comunicado do governo dos Países Baixos; um ícone de site apaga e retorna com a palavra “precaução”. | `swiss-grid`, `legendas-voz` | criar em código: Cartão com texto atribuído ao comunicado oficial, sem copiar identidade visual do órgão | O cartão se recolhe e revela o fluxo de pesquisa. |
| 7 | 0:59–1:11 | O papel da IA | Dois fluxos abstratos partem de uma mesma ferramenta: pesquisa defensiva e busca por falhas. O lado defensivo termina em um patch; o outro termina em um ponto de interrogação, sem sugerir um ataque confirmado. | `thinking-orbs`, `hairline`, `legendas-voz` | criar em código: Fluxos abstratos e ícones de patch desenhados em código | Os fluxos convergem em um cartão final. |
| 8 | 1:11–1:18 | Fecho | Cartão final com “Confira sua versão do PHP”, referência a php.net e @borelacoding. A legenda acompanha a voz sem cobrir o endereço. | `swiss-grid`, `legendas-voz`, `folha-contato` | criar em código: Cartão final e tipografia da marca pessoal<br>Pedro grava: Voz final do Pedro | Encerramento em corte seco. |

### Riscos

- O documento mistura risco potencial com dano confirmado: não afirmar que milhões de sites foram invadidos ou ficaram fora do ar.
- A afirmação de que uma falha ficou oculta por exatamente 14 anos requer confirmação específica antes de entrar no vídeo.
- A lista de países do documento precisa de comprovação individual; o roteiro usa apenas o caso dos Países Baixos respaldado por comunicado oficial.
- O papel da IA variou entre as equipes de pesquisa; atribuir descobertas, análise e testes às respectivas fontes ao detalhar esse ponto.
- A observação do Pedro descreve outro assunto, Railway. Este plano segue o documento sobre PHP.
- Evitar capturas, marcas e logos de terceiros sem necessidade; caso sejam usados, conferir licença, contexto e crédito exigido.

## Efeitos escolhidos (na ordem)

1. **Grid suíço** (`swiss-grid`) — neue_musik_reel/src/engine.js
2. **Varredura de luz** (`light-sweep`) — apresentacao_marca/src/light.js
3. **Alinhamento à voz** (`legendas-voz`) — jogo-que-te-avalia/timing.mjs
4. **Hairline** (`hairline`) — neue_musik_reel/hair.html
5. **Checklist** (`checklist`) — acervo/efeitos/EFEITOS_VIDEO.md
6. **Folha de contato** (`folha-contato`) — showreel/out/contact.png
7. **Motor isométrico** (`iso-engine`) — api-cardapio/engine.js

## Som

- Trilha: sem
- SFX: ui_triple_beep
- SFX: typing_short
- SFX: negative_glitch_1
- SFX: snap_click
- SFX: logo_sting
- Voz: anexo

## Como usar os assets (pedido do Pedro)

logo da natureza em flores e icones tambem

## Arquivos enviados

- `arquivos/assets/378341ad-35f4-441c-a0c5-40d52524f8ea.jpg`
- `arquivos/assets/a5409152-262a-4d56-ae07-a9c0b0f50da2.jpg`
- `arquivos/assets/d08e36ad-f1af-4734-a1c4-d4d151a45d98.jpg`
- `arquivos/assets/82bb22bd-a6f5-409f-9cfb-bf000f575298.jpg`
- `arquivos/assets/7dc449bc-12ac-4d4a-a117-992e42cad9fb.jpg`
- `arquivos/assets/e3eb2086-b334-41aa-8332-c8b6a2c74b57.jpg`
- `arquivos/assets/2386f100-fc17-48d9-9989-0b3cc902ab59.jpg`
- `arquivos/assets/781bc29c-aa8c-4649-9717-1acaa98ef56e.jpg`
- `arquivos/assets/7d9c63ae-0c86-403e-ab1a-806685de7488.jpg`
- `arquivos/assets/d9dcc890-4e89-4e4a-b605-d46721876523.jpg`
- `arquivos/assets/ac8022c1-78e7-484f-97d1-f8f6f2c14e4b.jpg`
- `arquivos/assets/5cec70fb-8006-4525-b7ab-f218f7ddf5c6.jpg`
- `arquivos/assets/8859f7df9237faa5fcb8b6f2aebdf8f3.jpg`
- `arquivos/assets/9d752d8dbee0dce69d0a2401ee5605e1.jpg`
- `arquivos/assets/249383cf7c5179e133ad5b17646bb130.jpg`
- `arquivos/assets/0_AEL1TcsaeSFxxKU8.webp`
- `arquivos/assets/2025-06-27T201913Z_1013863546_RC2U7AAXG5T5_RTRMADP_3_META-PLATFORMS-AI.webp`
- `arquivos/assets/channels4_profile.jpg`
- `arquivos/assets/fortune-logo-2016-840x485.webp`
- `arquivos/assets/images.png`
- `arquivos/assets/PHP2Shell [jBJS5rzJwXg].mp4`
- `arquivos/voz/voz_A-IA-Salvou-a-Internet_013715.webm` · voz fala 1 — voz · fala 1 · 0:03
- `arquivos/voz/voz_A-IA-Salvou-a-Internet_014036.webm` · voz falas 2–3 — voz · falas 2–3 · 0:16
- `arquivos/voz/voz_A-IA-Salvou-a-Internet_014046.webm` · voz fala 3 — voz · fala 3 · 0:07
- `arquivos/voz/voz_A-IA-Salvou-a-Internet_014131.webm` · voz falas 3–4 — voz · falas 3–4 · 0:10
- `arquivos/voz/voz_A-IA-Salvou-a-Internet_014145.webm` · voz fala 4 — voz · fala 4 · 0:08
- `arquivos/voz/voz_A-IA-Salvou-a-Internet_014154.webm` · voz fala 4 — voz · fala 4 · 0:04
- `arquivos/voz/voz_A-IA-Salvou-a-Internet_014216.webm` · voz falas 4–5 — voz · falas 4–5 · 0:16
- `arquivos/voz/voz_A-IA-Salvou-a-Internet_014232.webm` · voz fala 5 — voz · fala 5 · 0:09
- `arquivos/voz/voz_A-IA-Salvou-a-Internet_014238.webm` · voz fala 5 — voz · fala 5 · 0:03
- `arquivos/voz/voz_A-IA-Salvou-a-Internet_014256.webm` · voz fala 5 — voz · fala 5 · 0:10
- `arquivos/voz/voz_A-IA-Salvou-a-Internet_014312.webm` · voz fala 5 — voz · fala 5 · 0:10
- `arquivos/assets/Forbes-2000x1333.webp`

Se aparecer um `ADENDOS.md` nesta pasta, são arquivos mandados depois (takes regravados, assets extras).

Lista completa com tamanhos em `arquivos.json`.

## Para o Claude

Crie o vídeo seguindo CLAUDE.md (render contract, contact sheet por beat, notas 8+). Use os efeitos na ordem acima,
reaproveitando o código indicado em cada um. Cadastre a peça nova em estudio/meta.json com ambiente, tipo e `usa`.
