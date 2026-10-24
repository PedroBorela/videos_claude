# SDD ledger — plan: apresentacao_marca/PLANO.md
Setup: Ruling: no git repo in videos_claude — ledger here + `out/checkpoints/<n>/` copies instead of commits — cost if wrong: no diff history for final review (review reads files directly)
Pre-flight: T2←transcript.json (exists, 9 segs, ok). T5/T7←capture meta.json (bbox fields added by T3 for HUD targets; T7 Step3 needs them → T3 must record bboxes). T9←cues.json exported from T2. No conflicts.
Task 1: complete (checkpoint out/checkpoints/1, tests: npm test → 1/1 pass)
Task 2: Ruling: bridge = floor(fim fala André/beat) → 19.0–20.0 (1,0 s; plano previa ~1 s, fórmula "+0.5" daria 0,5 s) — cost if wrong: ponte curta demais p/ F2 (ajustável)
Task 2: Ruling: itens do mosaico entram a cada 0,35 s a partir de "Land…" (não um por palavra) — último item teria hold < 1,2 s — cost if wrong: leve dessincronia texto×fala
Task 2: complete (checkpoint 2, tests: npm test → 6/6 pass)
Task 3: Ruling: André tem pop-up promocional — fechado pelo próprio botão "Fechar pop-up" (não é consentimento) — cost if wrong: nenhum
Task 3: Ruling: andre_m verify = /Acessibilidade/ (botão VLibras mobile não tem texto); prompt "coletar dados" do widget VLibras fica fora do crop no filme (botão "Não aceitar" fica dentro do widget, inalcançável) — cost if wrong: prompt aparece se crop errar
Task 3: Ruling: pedroborela.dev só o hero — seção Projetos mostra cards Carol/Consulta TTS — cost if wrong: n/a
Task 3: note: GSAP Lab é recriação da landing "Zentry" (marca de terceiro no nav/heading "BEM VINDO AO ZENTRY") — enquadrar só títulos REDEFINE/GAMING; avisar o Pedro
Task 3: complete (checkpoint 3, tests: npm test → 17/17 pass)
Task 4: Ruling: loja dev-jardim-secreto existe mas é placeholder ("Floricultura Dev dos Sonhos!!!", 1 foto) — usei a vitrine PÚBLICA natureza-em-flores (catálogo público, sem dados de cliente), só hero→categorias→novidades; depoimentos excluídos por forbid — cost if wrong: Pedro pode preferir não mostrar a loja real
Task 4: Ruling: telas ERP em 390×844 (célula 2×2 do 9:16) servidas por http local (módulos ES não rodam em file://), relógio zerado no freeze via window.__animStart — cost if wrong: n/a
Task 4: complete (checkpoint 4, tests: npm test → 21/21 pass)
Task 5: Ruling: painel = ShaderMaterial próprio (SDF de cantos, borda/realce de vidro, reflexo do sweep, crop) em vez de RoundedBox + placa transmission — mais controle e sem custo de 2ª transmissão — cost if wrong: menos "profundidade" física do vidro
Task 5: Ruling: painel opaco quando alpha=1 (transmission do three só refrata opacos) — cost if wrong: n/a
Task 5: Ruling: bolha usa RoomEnvironment (PMREM) em vez de cena de 3 faixas — mais rápido de acertar; faixas ficam p/ loop de qualidade se o vidro parecer genérico
Task 5: fix: sweepWorld vazava entre frames (setPanels antes de setSweep) — pego pelo teste de determinismo; uniform agora aplicado em render(). Regra p/ Task 7: paint() chama stage.reset() no início de cada frame.
Task 5: complete (checkpoint 5, tests: npm test → 22/22 pass)
Task 6: Ruling: verificação visual do HUD movida p/ Task 7 Step 3 (primeira cena com HUD) — cost if wrong: retrabalho de estilo em T7
Task 6: complete (checkpoint 6, tests: npm test → 23/23 pass)
Task 7: Ruling: rótulos do HUD viram "readouts" numa coluna abaixo do painel (hologram-hud dock), não presos ao alvo — alvos saem da tela com o scroll e o rótulo ficaria < 1,2 s — cost if wrong: leitura menos "colada" ao elemento
Task 7: Ruling: textos fecho invertidos p/ seguir a VO: "Agenda aberta…" em 40,0 (fala 40,0) e "pedroborela.dev" em 41,5 (fala 41,6)
Task 7: fix: textura imutável (texStorage2D) não troca de tamanho → painéis mostravam a imagem anterior — dispose() ao mudar tamanho; teste 'frame independe do que foi pintado antes' RED→GREEN
Task 7: fix: canvas não dispara carregamento de fonte → 1º texto saía em serif num processo novo — document.fonts.load() de todas as faces antes de __ready; mesmo teste + 'seek é puro' RED→GREEN
Task 7: Ruling: hero do pedroborela.dev atrás da bolha virou cartão 980×612 (crop do hero) em vez de fundo cheio — disputava com o texto do fecho — cost if wrong: menos "o site dentro do vidro"
Task 7: complete (checkpoint 7, tests: npm test → 24/24 pass; contact sheet olhado)
Ruling: ordem Task 9 (áudio) antes da Task 8 (Flow) — Flow exige ok do Pedro p/ gastar créditos; áudio é independente — cost if wrong: n/a
Task 9: Ruling: locks do HUD quantizados ao grid (8.5, 12.0, 15.5, 16.5, 17.5); confirmações/células seguem a palavra (hits grid:false) — cost if wrong: confirmações fora do grid (intencional, sync com voz)
Task 9: Ruling: teste de ducking passou a comparar trilha com×sem duck nos mesmos instantes — a versão do plano media densidade de arranjo (pausas caem em trechos vazios) e não o ducking — cost if wrong: n/a
Task 9: fix: VO estava no mesmo nível da cama (-0,2 dB) — teste 'VO >= 10 dB acima' RED→GREEN com trilha ×0,26 e SFX -8 dB sob a voz
Task 9: fix: true peak -1,4 > -1,5 da spec — teste apertado RED→GREEN com loudnorm TP=-2
Task 9: complete (checkpoint 9, tests: npm test → 28/28 pass; espectrograma olhado)
Task 8: Pedro aprovou 90 créditos (6 gerações Omni Flash 9:16); achou os vídeos "muito ruins" → descartados, nada baixado. Ruling (do Pedro): F1/F2/F3 feitos em código — F1 = macro na borda da bolha recuando; F2 = feixe de fibras com pulsos de luz → Hairline; F3 = whip de faixas de luz horizontais
Task 8: complete (planos em código; checkpoint 8, tests: npm test → 29/29 pass; stills olhados)
Task 10: Ruling: passo "mostrar sheet antes do render" fundido na entrega — CLAUDE.md manda mostrar só depois do loop e o render é reversível — cost if wrong: um render a mais
Task 10: complete (2 ciclos, todas as notas 8+; out/scores.md; tests 29/29)
Task 11: complete (out/reel.mp4 CRF16 42,6 MB + out/reel_upload.mp4 CRF20 26,6 MB; 1080×1920 30fps yuv420p 46,0 s; -14,2 LUFS / -1,8 dBTP no mp4; 4 frames do mp4 olhados)
Final review: self-review (no subagent — o Pedro não pediu agentes); Review Focus 1–5 cobertos por testes; forbid Carol/Consulta/Zentry ok
Final: Ruling: "Hairline" = desenho em linha fina feito à mão na ponte (wireframe da vitrine), não a lib @lucasmarkes/hairline — cost if wrong: Pedro esperava os objetos/terreno da lib
Final: Ruling: workspace .superpowers mantido — sem git, o ledger é o único registro — cost if wrong: n/a
Final: minor (deferred): scenes.js tem `cellRect` morto no flori e hud.js `leader()` não é mais usado
Final: minor (deferred): flow/ vazio e menções a Flow no SPEC.md §7 ficaram desatualizadas
