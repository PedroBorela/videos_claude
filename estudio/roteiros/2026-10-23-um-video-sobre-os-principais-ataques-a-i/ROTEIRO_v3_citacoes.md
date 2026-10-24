# Black October: eu fui checar (v3, retenção + citações)

Reel 9:16 · ~70 s inteiro / ~60 s sem os blocos marcados "cortável" · @pedroborela.dev · voz: Pedro grava · objetivo: envios
Base: v2 (`ROTEIRO_v2_pesquisado.md`) e `reports/Black October ataques outubro 2026.md`. Todas as citações abaixo são VERIFICADAS no relatório.

## O que muda em relação à v2

- **Citações literais viram o motor do vídeo.** Cada bloco tem uma frase tirada da matéria, com print, marca-texto e crédito. Em inglês: o print mostra o original, você fala a tradução e a legenda diz "tradução livre".
- **Loop aberto no segundo 4, pago no segundo 42.** O worm que apaga a máquina é prometido no começo e só aparece no final. Segura quem quer saber "que vírus é esse".
- **Re-ganchos com pergunta ou "mas".** Aos 15 s ("Por que pareceu tudo junto?") e aos 31 s ("Mas a nota da Anatel…").
- **CTA útil e surpreendente.** A ordem certa (remover o malware antes de trocar os tokens) é recomendação da StepSecurity e fecha o loop do worm.

## Ganchos (escolha um)

| | Fala | Tela | Por que segura |
|---|---|---|---|
| **A (recomendado)** | "'As 48 horas mais graves da história da cibersegurança.' Isso virou manchete." | Print da The State of AI (22/10), "The Most Serious 48 Hours in Cybersecurity History" marcado em amarelo. | Autoridade + exagero. A pessoa fica para saber se é verdade. |
| B | "Tem um vírus que apaga o seu computador se você tentar se defender. E ele é só um dos 24." | Print da StepSecurity, "Wipes Your Machine If You Revoke It" marcado. | Medo concreto e pessoal. Funciona melhor para quem é dev. |
| C | "A Anatel tirou o sistema do ar. E não foi invadida." | Print do Canaltech (21/10) + carimbo "NÃO FOI INVASÃO". | Brasil + contradição. Melhor para público geral. |

Com o gancho B, o bloco 9 vira retomada ("lembra do vírus?") em vez de revelação.

## Roteiro (gancho A)

| # | Tempo | Fala (VO) | Citação na tela (literal · fonte · data) | Retenção |
|---|---|---|---|---|
| 1 | 0–4 s | "**'As 48 horas mais graves da história da cibersegurança.'** Isso virou manchete." | "The Most Serious 48 Hours in Cybersecurity History" · The State of AI · 22/10 | Gancho: frame 0 já com o print e o marca-texto correndo. |
| 2 | 4–8 s | "Fui checar uma por uma. E no final tem um vírus que apaga seu computador se você tentar se defender." | — (contador 1→27 disparando no mapa) | **Loop aberto.** Promete o final. |
| 3 | 8–15 s | "O post viral falava em 27 ataques. Um analista checou todos. Nas palavras dele: **'vinte e quatro são reais, e se espalham por três semanas, não 48 horas.'**" | "I checked all 27: 24 are real, they span three weeks not 48 hours" · Lawrence Lundy-Bryan, State of the Future · 23/10 | Contador cai de 27 para 24; "48 HORAS" riscado à mão vira "3 SEMANAS". Primeira resposta, rápida. |
| 4 | 15–20 s | "Por que pareceu tudo junto? A Forkast resumiu: **'o rótulo esconde o relógio.'** PHP, Node e GitLab corrigiram falhas no mesmo dia." | "Black October Is a Disclosure Wave. The Label Hides the Clock." · Forkast (Yahoo Tech) · 23/10 | **Re-gancho com pergunta.** Três logos caem num calendário em "21 OUT". |
| 5 | 20–27 s | "O centro é o PHP. A Wiz, que achou a falha, escreveu: **'afeta 70% da internet'.** E quem encontrou foi uma IA. Oito governos reagiram." | "PHP2Shell: AI uncovers critical RCE vulnerabilities affecting 70% of the Internet" · Wiz · 21/10 | "70%" gigante; "AI uncovers" marcado; acendem EUA, Japão, Alemanha, França, Bélgica, Holanda, Finlândia e Tchéquia (Al Jazeera/Reuters, 22/10). |
| 6 *(cortável)* | 27–31 s | "A The Record contou: **'centenas de sites caíram na quarta-feira.'**" | "Hundreds of websites were down on Wednesday." · The Record · 21/10 | Mosaico de sites apagando, um por batida. |
| 7 | 31–38 s | "Aqui, a Anatel e três tribunais federais tiraram sistemas do ar. **Mas** a nota da Anatel é clara: **'O caso não se trata de uma falha ou vulnerabilidade inerente ao SEI.'** Foi precaução." | "O caso não se trata de uma falha ou vulnerabilidade inerente ao SEI." · nota da Anatel via Canaltech · 21/10 | **Virada com "mas".** Contorno do Brasil desenhado à mão; etiqueta "precaução, sem invasão". |
| 8 *(cortável)* | 38–42 s | "No GitLab, falha nota máxima, **'em 12 anos de versões'.**" | "Max-severity GitLab bug allows remote code execution over 12 years of releases" · The Register · 22/10 | "10.0" grande, linha do tempo 2014→2026. |
| 9 | 42–51 s | "E o vírus que eu prometi. No npm, a StepSecurity achou um worm com **'um token refém que apaga sua máquina se você revogá-lo'.** Revogou o token, ele apaga sua pasta pessoal." | "A Worm With a Hostage Token That Wipes Your Machine If You Revoke It" · StepSecurity · 08/10 | **Paga o loop.** Terminal na tela digitando `rm -rf ~/`, corte seco antes do Enter. |
| 10 | 51–58 s | "Por isso a ordem importa: primeiro remove o malware, depois troca os tokens. E atualiza PHP, Node e GitLab. Manda pra quem mexe com Node ou PHP." | Checklist: "1. Remover o malware (gh-token-monitor)" → "2. Trocar tokens" → "3. Atualizar PHP, Node, GitLab" · StepSecurity · 08/10 | Cada item marcado no tempo da fala; último frame com @pedroborela.dev. |

Cerca de 215 palavras com tudo e 195 sem os cortáveis. Falando a 170 palavras/min, como em reel, dá cerca de 76 s e 69 s; com corte de silêncios fica perto de 70 s e 60 s.

## Como ler as citações na gravação

- **Mude o tom ao entrar na aspa:** pausa curta antes, voz um pouco mais lenta e firme, pausa depois. A pausa é o que faz o público perceber que é citação.
- **Diga de quem é antes de citar** ("Nas palavras dele", "A Wiz escreveu", "a nota da Anatel"). Isso dá autoridade e evita parecer opinião sua.
- **Grave cada citação como take separado.** Assim dá para regravar só a aspa se tropeçar.
- **Não arredonde:** são 24, não "uns 25"; 70%, não "quase tudo".

## Regras de precisão (não mudar na edição)

- O 24/27 é a avaliação de um analista, não um número oficial. Sempre diga "um analista checou".
- GitLab e Node são **falhas corrigidas**, não ataques. O ataque real no ecossistema JS é o worm do npm (Tensorlake, 08/10).
- Anatel e TRFs: **precaução, sem invasão.**
- "@AISafetyMemes popularizou o termo", nunca "criou".
- Os prints em inglês levam a legenda "tradução livre".

## Prints necessários

| Bloco | Veículo | Link |
|---|---|---|
| 1 | The State of AI | https://www.thestateofai.com/news/black-october-ai-cyberattacks-php2shell |
| 3 | State of the Future | https://stateofthefuture.substack.com/p/black-october |
| 4 | Forkast / Yahoo Tech | https://tech.yahoo.com/cybersecurity/articles/black-october-disclosure-wave-label-023233848.html |
| 5 | Wiz | https://www.wiz.io/blog/php2shell-php-rce |
| 5 | Al Jazeera (países) | https://www.aljazeera.com/news/2026/10/22/world-leaders-warn-against-security-flaw-found-in-php-computer-programming |
| 6 | The Record | https://therecord.media/php-script-vulnerabilities-warnings |
| 7 | Canaltech | https://canaltech.com.br/seguranca/falhas-no-php-chegam-ao-brasil-e-fazem-anatel-e-tribunais-suspenderem-sistemas/ |
| 8 | The Register | https://www.theregister.com/security/2026/10/22/max-severity-gitlab-bug-allows-remote-code-execution-over-12-years-of-releases/5304854 |
| 9–10 | StepSecurity | https://www.stepsecurity.io/blog/tensorlake-npm-compromised-hostage-token-worm |

Já existem prints de 404 Media, State of the Future, Al Jazeera, Jornal de Brasília e Canaltech em `black-october/efeitos/termo-travado/fonts/`. Faltam capturar The State of AI, Forkast, Wiz, The Record, The Register e StepSecurity.
