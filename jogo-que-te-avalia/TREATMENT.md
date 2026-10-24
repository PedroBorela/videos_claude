# TREATMENT: ENGENHARIA REVERSA #01 (Block Blast)

Reels 9:16, 1080×1920, 24 fps, cerca de 58 s. Voz: Pedro (PT-BR, gravada a partir do ROTEIRO.md).
Mundo: ASCII / CRT Terminal, fósforo âmbar. Narrador: **Bit**, personagem original pintado com o rig do `claude_animation_base` (p5.brush), numa sala escura, sentado diante de um monitor CRT. Glitches e rasgos usam os shaders do `vj_reel`.

## 1. Três estruturas candidatas

1. **Dossiê de engenharia reversa.** Um "arquivo" é aberto por achado: APK descompactado → tabela de aparelhos → países → modelo → regra → partida. O narrador comenta de fora do vidro. É o formato de quadro e se repete em todos os episódios.
2. **Log de uma partida.** Uma sessão do jogo, da instalação ao game over, contada pelo log do servidor: cada linha revela um campo calculado sobre você. A tensão sobe até o "kill".
3. **Duas telas.** Em cima, o que o jogador vê (um tabuleiro bonito); embaixo, o que o código vê (planilha). As duas convergem até virar uma só.

**Escolha: 1, com o clímax da 2.** O dossiê dá a cara do quadro e uma estrutura reaproveitável para o episódio #02. O log da partida vira o clímax (cenas 6–7). A ideia da 3 fica para o final: o tabuleiro se revela planilha.

## 2. Logline e arco
Um bloquinho chamado Bit abre o código de um jogo de blocos e descobre que cada peça que cai foi calculada a partir de quanto o jogador vale.
- **Setup (0–15 s):** o hook e o achado do aparelho; Bit está curioso.
- **Escalada (15–29 s):** país e modelo de machine learning; Bit fica desconfiado.
- **Virada (29–46 s):** a regra "boost then kill" e a partida que é sabotada; Bit fica chocado.
- **Fim (46–58 s):** o tabuleiro era uma planilha. Bit se decide e digita o próximo alvo. Rima com a abertura: o mesmo tabuleiro, agora visto como números.

## 3. Benchmark
- **Os prints de terminal em documentários sobre hackers e a abertura de "Mr. Robot":** aprender o ritmo de digitação como suspense, o cursor como respiração e o corte seco por "clear screen". Não pegar interface, fontes, logos nem frases.
- **Explainers no estilo Kurzgesagt, em 9:16:** aprender que cada frase da narração tem uma imagem e que a câmera sempre se move com propósito. Não pegar personagens nem paleta.

## 4. Lista de planos
| # | Tempo* | Enquadramento | Câmera | Por quê |
|---|---|---|---|---|
| 1 | 0–3.0 | Tela cheia, tabuleiro ASCII de 40 colunas | Push na grade; rasgo VHS; os glifos caem e reorganizam em código | O hook visual: o jogo vira código diante do olho |
| 2 | 3.0–8.0 | A sala, plano médio: Bit + monitor | Pull-out para fora do vidro, depois uma leve deriva | Apresenta quem conta e o "quadro"; título no monitor |
| 3 | 8.0–15.0 | Tela cheia, terminal de 34 colunas | Push para dentro do monitor; scroll; esteira de celulares | Primeiro achado; cada carimbo de rank cai numa batida |
| 4 | 15.0–21.0 | Mapa ASCII de 150 colunas | Pull-out (contexto), depois push no Brasil | Escala mundial, depois a coisa pessoal |
| 5 | 21.0–29.0 | Terminal; árvores de decisão | Estático, depois push no contador | Máquina calculando: tempo de máquina |
| 6a | 29.0–31.5 | Sala, close no Bit | Push lento | A reação antes da revelação (respiro) |
| 6b | 31.5–38.0 | Nome da regra em ASCII gigante | Push no glifo; quebra em três palavras | A revelação; silêncio digital no "mata" |
| 7 | 38.0–46.0 | Tabuleiro ASCII de 40 colunas | Shake nos combos; peça vermelha desce | O clímax; a única cor extra |
| 8 | 46.0–52.0 | Tabuleiro → planilha | Push num bloco até ver os números, pull-out na planilha; volta à sala | O fim: o tabuleiro era número |
| 9 | 52.0–58.0 | Sala, Bit digitando; a tela no fim | Push lento até o monitor; CRT desliga num ponto | CTA e fecho |
*Os tempos são provisórios e serão re-sincronizados pelas palavras da sua gravação (faster-whisper).

## 5. Beat sheet
Segue o ROTEIRO.md, uma imagem por frase. Algo novo entra a cada 1,5–3 s: carimbo, linha, glitch, troca de grade.

## 6. Cue map
- 100 BPM (batida de 0,6 s, compasso de 2,4 s). As mudanças de seção caem nas barras; carimbos, quebras de palavra e combos caem nas batidas.
- **Seções:** intro (pulso de sub e arpejo nascendo) → achados (sequenciador de onda quadrada e baixo ladder) → regra (drone, depois **zero digital** no "mata") → partida (arpejo acelerado em semicolcheias, gated reverb nos combos) → planilha (acorde aberto, maior uma vez só) → CTA (o arpejo se desfaz e fica só o cursor).
- A música é abaixada cerca de 8 dB sob a voz; master a −14 LUFS.

## 7. Som
| Seção | Ambiência | Foley | Música |
|---|---|---|---|
| Hook | Zumbido do CRT, flyback baixo | Rasgo VHS, chuva de ticks | Sub + arpejo |
| Sala | Ventoinha, hum | Cadeira, toque de tecla, relé | Pad baixo |
| Achados | Hum | Teclas de mola, carimbo = thock grave, beep | Sequenciador |
| Mapa | Hum | Ticks ao acender cada país, roller | Sequenciador + filtro abrindo |
| Modelo | Hum | Fluxo de ticks, relé por galho, roller que trava | Arpejo |
| Regra | Silêncio quase total | Uma tecla por letra; **corte a zero** | Drone → nada |
| Partida | Hum | Explosões de linha, combo ding, erro BEL, game over | Arpejo rápido |
| Planilha | Hum | Scroll de impressora matricial | Acorde aberto |
| CTA | Hum | Digitação humana, degauss e desligar | Cauda |
Silêncios: antes da revelação da regra (6a→6b) e o corte no "mata". Transições por som: o hum da sala atravessa o push para dentro da tela (L-cut), e o rasgo VHS antecipa o corte (J-cut).

## 8. Legendas e títulos
- **LOG strip** no terço inferior (y entre 1330 e 1470, fora da UI do Instagram): separador fraco, tag inversa `VOZ`, prompt `>`, a fala em maiúsculas (VT323, cerca de 58 px), digitada palavra por palavra sincronizada com a voz. Cada linha fica pelo menos 1,2 s parada depois de digitada.
- **Títulos** são comandos ou cabeçalhos digitados (`$ ./engenharia_reversa --ep 01`).
- Uma fonte de display (VT323, OFL) para tudo o que é terminal. A sala e o Bit não têm texto.

## 9. Copyright
- O código mostrado é **recriado** (pseudocódigo), não print do vídeo do @ayoships. Os nomes que ele revelou (a regra, o arquivo do modelo) aparecem como fatos citados, com crédito.
- O tabuleiro é genérico (blocos em grade). Não aparecem logo, arte nem UI do Block Blast; o nome do jogo aparece só como texto citado.
- O Bit é um personagem original. Não aparecem Clawd, nem marcas da Anthropic ou de terceiros.
- Mapa-múndi: Natural Earth, de domínio público, via o pacote npm `world-atlas`.
