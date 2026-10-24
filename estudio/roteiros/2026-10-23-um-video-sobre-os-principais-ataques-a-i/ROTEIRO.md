# Black October: o que as manchetes dizem sobre Node.js, PHP e GitLab

Status: producao · ambiente: pedroborela · atualizado 2026-10-24T02:19:15.659Z

## Briefing

- **assunto:** um video sobre os principais ataques a infraestutura geral da internet como nodejs , php ,gitlab e outras em um mapa com uma narração e com prints tirados de noticias reais encontrados na internet falando sobre black october termo a ser referenciado tambem, quero uma pesquisa real de noticias e use ganchos e estruturas de video que retenha atenção de quem ve,
- **formato:** reel

## Gancho

> Tela: "27 ATAQUES EM 48 HORAS?" sobre o mapa, contador disparando de 1 a 27. Fala: "Disseram que a internet levou 27 ataques em 48 horas. Fui checar."

Fórmula IG9 · objetivo undefined. Abre com a afirmação viral real (post de 22/10) e promete a checagem; a resposta (24 casos reais em ~3 semanas, Lundy-Bryan) chega em 4 s.

## Roteiro

| # | Fala | Na tela | s |
|---|---|---|---|
| 1 | Disseram que a internet levou 27 ataques em 48 horas. Fui checar. | Mapa hairline já em movimento no frame 0. Contador 1→27, um marcador por número. Título "27 ATAQUES EM 48 HORAS?". (efeito: hairline) | 4 |
| 2 | Nas redes, virou Black October. Mas uma checagem achou 24 reais, em três semanas. | **"BLACK OCTOBER"** serifado gigante atrás do mapa. Print da 404 Media em card, termo marcado. Corte para o print da checagem ("24 are real, they span three weeks"). O contador cai de 27 para 24. "48 HORAS" é riscado à mão e vira "3 SEMANAS". (efeito: termo travado (17 manchetes reais, `black-october/efeitos/termo-travado`) · cover story · doodle boil (risco)) | 5 |
| 3 | O maior foi o PHP: falha crítica numa linguagem que roda em uns 70% dos sites. | Dolly zoom no mapa (o fundo estica, o card fica parado). Print da Al Jazeera/Reuters. "70%" grande. Acendem os 8 países que reagiram: EUA, Japão, Alemanha, França, Bélgica, Holanda, Finlândia e Tchéquia. (efeito: vertigo) | 5 |
| 4 | E chegou aqui: Anatel e tribunais federais suspenderam sistemas por causa dessa falha. | O contorno do Brasil é desenhado à mão, com o traço tremendo. Marcadores em Brasília (Anatel, TRF1), Porto Alegre (TRF4) e BH (TRF6). Print Folhapress/Jornal de Brasília. Etiqueta: "precaução, sem invasão confirmada". (efeito: doodle boil) | 5 |
| 5 | GitLab: falha nota 10, em versões desde 2014. | Print do The Register ("Max-severity GitLab bug… 12 years of releases"). "10.0" grande, linha do tempo 2014→2026. Sem marcador no mapa: a fonte não dá país. (efeito: hairline (linha do tempo)) | 3 |
| 6 | No npm, um worm roubando tokens. E o Node corrigiu dez falhas no mesmo dia. | Print StepSecurity ("…A Worm With a Hostage Token That Wipes Your Machine…"). Corte para o título oficial do nodejs.org ("October 21, 2026 Security Releases"). O contador anda. | 5 |
| 7 | Fora isso: IA usada pra invadir mais de 100 empresas, 11,7 milhões de contas da Capcom e, em setembro, R$ 53 milhões via PIX no BRB. | Três prints em sequência, um a cada 2 s: SecurityWeek (Cairn), Help Net Security (Capcom) e Convergência Digital (BRB). Marcadores no Japão (Capcom) e em Brasília/Bahia (BRB/TJBA). Cairn entra sem marcador. | 8 |
| 8 | Então: atualiza PHP, Node e GitLab, trava versões e troca tokens. Manda pra quem mexe com Node ou PHP. | Mapa cheio ao fundo. Card de vidro com checklist marcado no tempo da fala: "Atualizar PHP, Node e GitLab", "Travar versões no lockfile", "Trocar tokens". Último frame: "@pedroborela.dev" e "Manda pra quem mexe com Node ou PHP". (efeito: checklist) | 9 |

## Legenda

Disseram que a internet levou 27 ataques em 48 horas. Fui atrás das manchetes: uma checagem achou 24 casos reais, espalhados em umas três semanas.

O maior foi o PHP, linguagem que roda em uns 70% dos sites. Aqui, Anatel e tribunais federais suspenderam sistemas por causa dele, sem invasão confirmada.

GitLab teve falha nota 10, o Node corrigiu dez falhas no mesmo dia e no npm teve worm roubando token de verdade.

Se você programa: atualiza PHP, Node e GitLab, trava as versões no lockfile e troca seus tokens.

Fontes e datas aparecem em cada print do vídeo.

Manda pra quem mexe com Node ou PHP.

## CTA

Manda pra quem mexe com Node ou PHP.

## Hashtags

#supplychainsecurity (nicho) · #segurancaemdev (nicho) · #devbrasil (medio) · #cibersegurança (medio) · #nodejs (amplo)

## Auditoria (nota 8)

- Preservar a história real / não inventar detalhe: 'as manchetes' generaliza algo que só o print confirma. Também protege a regra de mostrar só o que está escrito.: “As manchetes juntaram isso sob um nome: Black October.” → “Parte da imprensa juntou isso sob um nome: Black October.”
- Ritmo/uniformidade: 'Primeiro... Segundo' lê como ordinal na fala e a mesma muleta 'Segundo [veículo]' se repete 3x, assinatura de template. Variei a atribuição por bloco.: “Primeiro, Node.js. Segundo [veículo], em [data]: ...” → “Primeiro, Node.js. Quem noticiou foi o [veículo], em [data]: ...”
- Ritmo/uniformidade: quebra a repetição literal entre blocos (sem forçar variação mecânica).: “Depois, PHP. Segundo [veículo], em [data]: ...” → “Depois, PHP. Conforme o [veículo], em [data]: ...”
- Ritmo/uniformidade: terceira atribuição com formulação diferente, mais falada.: “GitLab. Segundo [veículo], em [data]: ...” → “GitLab. Esse saiu no [veículo], em [data]: ...”
- Registro humano: troca frase de disclaimer jurídico por fala direta do Pedro.: “Não afirmo nada além do que está escrito.” → “O que não está no print, eu não afirmo.”
- Não afirmar além da fonte: 'ataque' presume o enquadramento antes de o print confirmar.: “cada ataque entra no mapa com o mesmo formato” → “cada caso entra no mapa com o mesmo formato”
- Instagram-format: set de 3-5 no fim, consistente com o plano.: “Hashtags da legenda (4) divergiam da lista de hashtags (5, com #segurancaemdev fora da legenda)” → “5 hashtags no fim da legenda, sincronizadas com a lista”
