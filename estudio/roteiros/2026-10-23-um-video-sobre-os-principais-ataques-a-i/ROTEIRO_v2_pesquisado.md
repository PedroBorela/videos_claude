# Black October: o que as manchetes dizem (v2, com pesquisa real)

Reel 9:16 · ~44 s · @pedroborela.dev · voz: Pedro grava · objetivo: envios (shares)
Pesquisa feita em 23/10/2026. Relatório completo com todas as fontes:
`reports/Black October ataques outubro 2026.md` (notas brutas em `research_notes/`).

## O que mudou em relação à v1

- Os placeholders [X], [Y], [veículo] e [data] foram preenchidos com manchetes reais.
- **O gancho virou checagem.** O post viral falava em "27 ataques em 48 horas". Uma checagem (Lawrence Lundy-Bryan, State of the Future, 23/10) achou 24 reais, espalhados em cerca de 3 semanas. O vídeo abre com a afirmação viral e corrige na tela. Fica mais forte que inventar um número, e mais honesto.
- **Ordem nova: PHP vem antes.** É o maior caso (cerca de 70% dos sites) e é o que liga ao Brasil.
- **Cena nova: Brasil.** A Anatel e TRFs suspenderam sistemas por causa da falha do PHP. Não houve invasão confirmada, e o vídeo diz isso.
- **"Ataque" só onde houve ataque.** GitLab e Node são falhas corrigidas, sem exploração confirmada até 22/10. O ataque de verdade no ecossistema JS foi o worm no npm (tensorlake).
- **CTA trocou "ativar 2FA" por "trocar tokens"**, que é o que as fontes recomendam (StepSecurity, LiteLLM, GitLab).

## Gancho (fórmula IG9, pattern interrupt)

Tela (0,0 s): mapa escuro em linhas finas (hairline), o contador dispara de 1 a 27 em 1,5 s e os marcadores estouram pelo mapa. Título: **"27 ATAQUES EM 48 HORAS?"**
Fala: "Disseram que a internet levou 27 ataques em 48 horas. Fui checar."
O loop fica aberto: "e aí, é verdade?". A resposta vem 4 s depois.

## Roteiro

| # | Tempo | Fala (VO) | Na tela | Efeito |
|---|---|---|---|---|
| 1 | 0–4 s | Disseram que a internet levou 27 ataques em 48 horas. Fui checar. | Mapa hairline já em movimento no frame 0. Contador 1→27, um marcador por número. Título "27 ATAQUES EM 48 HORAS?". | hairline |
| 2 | 4–9 s | Nas redes, virou Black October. Mas uma checagem achou 24 reais, em três semanas. | **"BLACK OCTOBER"** serifado gigante atrás do mapa. Print da 404 Media em card, termo marcado. Corte para o print da checagem ("24 are real, they span three weeks"). O contador cai de 27 para 24. "48 HORAS" é riscado à mão e vira "3 SEMANAS". | termo travado (17 manchetes reais, `black-october/efeitos/termo-travado`) · cover story · doodle boil (risco) |
| 3 | 9–14 s | O maior foi o PHP: falha crítica numa linguagem que roda em uns 70% dos sites. | Dolly zoom no mapa (o fundo estica, o card fica parado). Print da Al Jazeera/Reuters. "70%" grande. Acendem os 8 países que reagiram: EUA, Japão, Alemanha, França, Bélgica, Holanda, Finlândia e Tchéquia. | vertigo |
| 4 | 14–19 s | E chegou aqui: Anatel e tribunais federais suspenderam sistemas por causa dessa falha. | O contorno do Brasil é desenhado à mão, com o traço tremendo. Marcadores em Brasília (Anatel, TRF1), Porto Alegre (TRF4) e BH (TRF6). Print Folhapress/Jornal de Brasília. Etiqueta: "precaução, sem invasão confirmada". | doodle boil |
| 5 | 19–22 s | GitLab: falha nota 10, em versões desde 2014. | Print do The Register ("Max-severity GitLab bug… 12 years of releases"). "10.0" grande, linha do tempo 2014→2026. Sem marcador no mapa: a fonte não dá país. | hairline (linha do tempo) |
| 6 | 22–27 s | No npm, um worm roubando tokens. E o Node corrigiu dez falhas no mesmo dia. | Print StepSecurity ("…A Worm With a Hostage Token That Wipes Your Machine…"). Corte para o título oficial do nodejs.org ("October 21, 2026 Security Releases"). O contador anda. | — |
| 7 | 27–35 s | Fora isso: IA usada pra invadir mais de 100 empresas, 11,7 milhões de contas da Capcom e, em setembro, R$ 53 milhões via PIX no BRB. | Três prints em sequência, um a cada 2 s: SecurityWeek (Cairn), Help Net Security (Capcom) e Convergência Digital (BRB). Marcadores no Japão (Capcom) e em Brasília/Bahia (BRB/TJBA). Cairn entra sem marcador. | — |
| 8 | 35–44 s | Então: atualiza PHP, Node e GitLab, trava versões e troca tokens. Manda pra quem mexe com Node ou PHP. | Mapa cheio ao fundo. Card de vidro com checklist marcado no tempo da fala: "Atualizar PHP, Node e GitLab", "Travar versões no lockfile", "Trocar tokens". Último frame: "@pedroborela.dev" e "Manda pra quem mexe com Node ou PHP". | checklist |

123 palavras. A 150 palavras/min dá cerca de 49 s; com corte de silêncios e no máximo 1,10x fica perto de 44 s.

Algo novo entra a cada 2–4 s: contador, termo, risco, zoom, contorno do Brasil, linha do tempo, prints em sequência, checks. Pelo feedback dos reels anteriores, todo print fica **estático** (no máximo uma flutuação leve) enquanto o marcador passa. Cada texto marcado ganha um clique de SFX, e cada print traz o crédito "Fonte: … · data", com "· tradução automática" quando o print for traduzido.

## Prints a capturar (manchete exata e link)

| Cena | Veículo · data | Manchete (literal) | Link | Status |
|---|---|---|---|---|
| 2 termo | 404 Media · 22/10 · Jason Koebler | subtítulo: "'Black October:' The PHP vulnerabilities and a series of other hacks and bugs have cybersecurity experts freaking out" | https://www.404media.co/php2shell-black-october-ai-is-changing-everything-about-hacking-no-one-knows-what-happens-next/ | verificada |
| 2 termo (alt. PT) | Times Brasil (tradução da CNBC) · 23/10 | "'Outubro Negro' da IA: Falhas críticas no PHP desencadeiam corrida global pela segurança" | buscar no site da Times Brasil | conferir na captura |
| 2 checagem | State of the Future (Substack) · 23/10 · Lawrence Lundy-Bryan | trecho: "I checked all 27: 24 are real, they span three weeks not 48 hours…" | https://stateofthefuture.substack.com/p/black-october | verificada |
| 3 PHP | Al Jazeera (Reuters) · 22/10 | "World leaders warn of security flaws found in PHP programming language" | https://www.aljazeera.com/news/2026/10/22/world-leaders-warn-against-security-flaw-found-in-php-computer-programming | verificada (já existe print traduzido em `estudio/videoia/Dezqp2BhUou/prints_materias/recortes/09_aljazeera_trecho_pt.jpg`) |
| 3 PHP (alt.) | Wiz · 21/10 | "PHP2Shell: AI uncovers critical RCE vulnerabilities affecting 70% of the Internet" | https://www.wiz.io/blog/php2shell-php-rce | verificada (print `04_wiz_trecho_pt.jpg`) |
| 4 Brasil | Folhapress via Jornal de Brasília · 22/10 | "Falha faz governos e tribunais no Brasil suspenderem sistemas em meio a milhões de tentativas de invasão" | ver `brasil_anatel.md` | verificada |
| 4 Anatel | Canaltech · 21/10 · Marcelo Fischer | nota da Anatel: "O caso não se trata de uma falha ou vulnerabilidade inerente ao SEI." | ver `brasil_anatel.md` | verificada |
| 5 GitLab | The Register · 22/10 · Jessica Lyons | "Max-severity GitLab bug allows remote code execution over 12 years of releases" | https://www.theregister.com/security/2026/10/22/max-severity-gitlab-bug-allows-remote-code-execution-over-12-years-of-releases/5304854 | verificada |
| 6 npm | StepSecurity · 08/10 · Ashish Kurmi | "Tensorlake npm Package Compromised: A Worm With a Hostage Token That Wipes Your Machine If You Revoke It" | https://www.stepsecurity.io/blog/tensorlake-npm-compromised-hostage-token-worm | verificada |
| 6 Node | nodejs.org · 21/10 | "Wednesday, October 21, 2026 Security Releases" | https://nodejs.org/en/blog/vulnerability/october-2026-security-releases | verificada (oficial) |
| 7 IA | SecurityWeek · 20/10 · Ionut Arghire | "AI Platform Cairn Abused to Hack Over 100 Organizations" | ver `outros_ataques_recentes.md` | verificada |
| 7 Capcom | Help Net Security · 23/10 | "Capcom data breach exposes 11.7 million account records" | ver `outros_ataques_recentes.md` | verificada |
| 7 BRB | Convergência Digital · 01/10 · Ana Paula Lobo | "Hackers usaram 520 transferências PIX para roubar R$ 53,1 milhões no BRB" | ver `outros_ataques_recentes.md` | verificada |

## Reservas (se precisar trocar algum caso)

- **LiteLLM** (Help Net Security, 22/10): versão 1.107.0 com ladrão de credenciais, incluindo chaves de Claude, Codex e Cursor. O pacote tem cerca de 23 milhões de downloads por semana. É muito próximo do público dev e pode entrar no lugar da Capcom.
- **Smart Sampa** (Times Brasil, 21/10): credenciais vazadas por 11 meses e 2.243 câmeras acessadas em escolas e unidades de saúde. É um caso brasileiro alternativo ao BRB e é de outubro.
- **CNN Brasil** (21/10): "Quase 500 mil ataques hackers: Brasil é o principal alvo na América Latina" (487 mil DDoS no 1º semestre, NETSCOUT). Serve como número de contexto na cena 4.

## Cuidados para não afirmar além do print

- Não dizer quem criou o termo "Black October". As fontes só dizem que ele surgiu nas redes, e a própria Forkast não achou a origem.
- Não dizer que a Anatel foi invadida. Ela suspendeu o SEI por precaução, e a nota diz que a falha não é do SEI.
- Não chamar GitLab e Node de "ataque". São falhas críticas corrigidas, sem exploração confirmada até 22/10.
- Não pôr número de sites derrubados pelo PHP: nenhuma fonte dá esse total.
- O caso BRB é de setembro (o roubo foi em 17/09 e o valor final saiu em 01/10). A fala diz "em setembro".

## Legenda

Disseram que a internet levou 27 ataques em 48 horas. Fui atrás das manchetes: uma checagem achou 24 casos reais, espalhados em umas três semanas.

O maior foi o PHP, linguagem que roda em uns 70% dos sites. Aqui, Anatel e tribunais federais suspenderam sistemas por causa dele, sem invasão confirmada.

GitLab teve falha nota 10, o Node corrigiu dez falhas no mesmo dia e no npm teve worm roubando token de verdade.

Se você programa: atualiza PHP, Node e GitLab, trava as versões no lockfile e troca seus tokens.

Fontes e datas aparecem em cada print do vídeo.

Manda pra quem mexe com Node ou PHP.

#supplychainsecurity #segurancaemdev #devbrasil #cibersegurança #nodejs
