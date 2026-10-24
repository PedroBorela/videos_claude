# Dylan Page — textos em português, cena a cena

Tradução dos textos visíveis no vídeo de `dylanpage.ning` (Dezqp2BhUou, 01:19,85). Tempos aproximados, com tolerância de cerca de 1 segundo nas transições. Marcas, nomes de produtos, versões, códigos e comandos foram preservados. As afirmações abaixo são traduções do conteúdo do vídeo. Trechos ocultos ou ilegíveis continuam sinalizados.

## Cena 01 · 00:00–00:04 · Apresentador e tarja branca

“A IA salvou a internet 😳🚨”

## Cena 02 · 00:04–00:07 · Card CNN

**CNN**

“Sites saem do ar no mundo todo após IA encontrar falha de cibersegurança que afeta 70% da internet.”

## Cena 03 · 00:07–00:11 · Card Forbes

**Forbes**

“A OpenAI afirma que a IA encontrou uma das maiores vulnerabilidades da web de todos os tempos.”

“Pesquisadores afirmam que as descobertas da IA estão ‘entre as vulnerabilidades mais graves já descobertas no PHP e, possivelmente, na história do software’.”

Destaque vermelho: “uma das maiores vulnerabilidades da web de todos os tempos”.

## Cena 04 · 00:11–00:17 · Card BBC

**BBC**

“Alerta da NSA: correções críticas recomendadas para vulnerabilidades no PHP.”

“Ollie Whitehouse, diretor de tecnologia do Centro Nacional de Segurança Cibernética do Reino Unido (NCSC), afirma que a ‘dimensão disso é sem precedentes’.”

Destaques azuis: “Alerta da NSA” e “Centro Nacional de Segurança Cibernética do Reino Unido”.

## Cena 05 · 00:17–00:20 · Logo PHP

**php** — nome preservado.

## Cena 06 · 00:20–00:24 · Card Reuters

**Reuters**

“O PHP é usado em quase 70% de todos os sites cuja linguagem de programação pode ser identificada, segundo o serviço de monitoramento de tecnologias da web W3Techs. Ele é a base do WordPress, o software que sustenta cerca de 40% de todos os sites, como blogs, páginas de pequenas empresas, portais governamentais, lojas virtuais e sites de notícias.”

Destaque azul: “O PHP é usado em quase 70% de todos os sites”.

## Cena 07 · 00:24–00:27 · Card técnico PHP2Shell com ícone S

“PHP2Shell: execução remota de código no PHP (CVE-2026-109618, CVE-2026-109619).”

Destaque azul: identificadores das duas vulnerabilidades. PHP2Shell e os códigos permanecem como no vídeo.

## Cena 08 · 00:27–00:33 · Gravação de terminal PHP2SHELL

**PHP2SHELL**

“Exploit por WizResearch · v1.5.13 / descoberta automática de alvos e execução de comandos.”

Tradução das mensagens legíveis, consolidando as linhas que aparecem ao longo da inserção:

```text
[cortado]agi@wiz-research:~/poc$ ./php2shell rce http://drupal/
PHP2SHELL
Exploit por WizResearch · v1.5.13 / descoberta automática de alvos e execução de comandos
CADEIA 01/01 Detecção automática do alvo / identificação e prova com comando fixo
remoto=http://10.254.253.2:80/
00:00.00 01 DESCOBRIR identificar a aplicação remota
00:00.18 OK DETECTADO Drupal em 10.254.253.2:80
00:00.18 02 PRÉ-VERIFICAÇÃO validar o alvo e a política de execução
00:00.18 endereço de retorno tcp://10.254.253.1:33341
00:00.18 endereço de escuta de retorno tcp://0.0.0.0:33341
00:00.18 estado do processo de trabalho nova geração de processo padrão
00:00.18 INFO HTTP pré-verificação intencionalmente omitida; a sequência de verificação deve ser [cortado]
00:00.27 OK ADAPTADOR adaptador de execução local verificado para o ambiente de execução PHP detectado
00:00.27 INFO ASSINATURAS par de manipuladores = libphp+0x7528c6 / libphp+0x7528ce
00:00.27 INFO PLANO DE ESCRITA comprimento do zval em cache em map+0x24c432; valor em map+0x24c440
00:00.27 INFO DERIVAÇÃO heap = leaked_string-0x68180; HashTable obsoleta = heap+0x3150
00:00.27 INFO PLANO DE CHAMADA modo = map+0x2010d0; alvo da chamada = libphp+0x18bbc0 (popen@plt)
00:00.27 INFO FLUXO DE CONTROLE sem cadeia ROP; manipulador de HashTable forjado direciona diretamente para popen@[cortado]
00:02.83 03 EXECUTAR executar sequência de requisições sem autenticação
32% alternando o processo de trabalho fixado do alvo
18.22s BASE DO MAPEAMENTO OPcache = 0x412f7000
18.23s ESCRITA controle do OPcache = 0x412f70f7
18.86s SOBRESCRITA alvo do comprimento do zval = 0x41543432
19.67s SOBRESCRITA alvo do valor do zval = 0x41543440
68% alternando o processo de trabalho fixado do alvo
23.91s BASE DO HEAP heap=0x7b61c7800000 · HT obsoleta=0x7b61c7803150
23.91s BASE DA IMAGEM libphp=0x7b61c4200000 · assinatura +0x611460
23.91s ALVO DA CHAMADA popen@plt=0x7b61c438bbc0 · modo=0x414f80d0
00:28.75 OK SAÍDA uid=33(www-data) gid=33(www-data) groups=33(www-data)
98% saída de verificação recebida
```

Os percentuais são amostras da barra animada. Os comandos, endereços e identificadores técnicos foram preservados; esta tradução serve para leitura, não como código executável.

## Cena 09 · 00:33–00:39 · Card The Guardian

**The Guardian**

“As vulnerabilidades funcionam corrompendo a memória de um site por meio de uma requisição que pode então ser usada para iniciar um ataque e podem ‘fornecer um caminho direto para o sistema de arquivos ou o banco de dados do servidor’, segundo a Agência de Segurança Nacional dos Estados Unidos.”

Destaques azuis: “Agência de Segurança Nacional dos Estados Unidos” e, em seguida, “fornecer um caminho direto para o sistema de arquivos ou o banco de dados do servidor”.

## Cena 10 · 00:39–00:40 · Apresentador em tela inteira

Sem nova inserção de texto. Reaparecem as inscrições do cenário e do figurino, listadas ao final.

## Cena 11 · 00:40–00:43 · Foto de Mark Zuckerberg diante de telão

**Meta AI** — marca preservada.

“com Llama 3.2 multimodal”

## Cena 12 · 00:43–00:49 · Card Al Jazeera

**ALJAZEERA / الجزيرة** — marca preservada.

“Na quarta-feira, vulnerabilidades na linguagem de programação PHP levaram a um raro alerta público da Agência de Segurança Nacional dos Estados Unidos (NSA), que recomendou tirar os sites do ar caso não pudessem ser atualizados imediatamente.”

Destaque azul inicialmente em “caso não pudessem ser atualizados imediatamente”.

## Cena 13 · 00:49–00:51 · Lista de versões sobre o card Al Jazeera

“Versões corrigidas do PHP”

- 8.2.35
- 8.3.36
- 8.4.27
- 8.5.12

Ao fundo permanece o mesmo parágrafo da cena 12, desfocado.

## Cena 14 · 00:51–00:54 · Retorno ao card Al Jazeera

Retorna o texto completo da cena 12.

Destaque azul ampliado: “que recomendou tirar os sites do ar caso não pudessem ser atualizados imediatamente”.

## Cena 15 · 00:54–01:00 · Lista de países e serviços afetados

Os finais de várias linhas estão ocultos por uma vinheta escura. A tradução abaixo mantém as lacunas e a separação dos fragmentos legíveis:

**Países Baixos**

“O [órgão] nacional de ciber[ilegível/cortado] do país”

“como precaução. Outros serviços afetados incluíam [ilegível/cortado]”

“a associação de futebol KNVB, sites de importantes [ilegível/cortado]”

**Finlândia**

“A prestadora estatal de serviços de TI Valtori temporariamente [ilegível/cortado]”

“As autoridades disseram que a medida era preventiva e [ilegível/cortado]”

**França**

“O Ministério do Interior colocou sites de [ilegível/cortado]”

“atualizações de segurança eram preparadas.”

**Alemanha**

“A prestadora federal de serviços de TI ITZBund temporariamente [ilegível/cortado]”

“um porta-voz do ministério disse que a ação era preven[ilegível/cortado]”

“haviam ocorrido.”

**Bélgica**

“O Ministério das Relações Exteriores temporariamente [ilegível/cortado]”

“o centro de cibersegurança do país disse que não havia [ilegível/cortado]”

**Dinamarca**

“A empresa municipal de TI Kombit desligou [ilegível/cortado]”

“plataforma de comunicação.”

**República Tcheca**

“O governo temporariamente [ilegível/cortado]”

“correções.”

**Wikimedia e Internet Archive**

“A Wikime[ilegível/cortado]”

“fora do ar como precaução até que pudessem receber correções [ilegível/cortado]”

“para resolver o problema.”

Os destaques azuis percorrem os nomes Finlândia, França, Alemanha, Bélgica, Dinamarca e República Tcheca. A fonte da lista não aparece claramente identificada.

## Cena 16 · 01:00–01:01 · Apresentador em tela inteira

Sem nova inserção de texto; apenas as inscrições recorrentes.

## Cena 17 · 01:01–01:07 · Card Fortune

**FORTUNE**

“A equipe da Calif ‘não esperava encontrar nada crítico’, já que o PHP é examinado minuciosamente pela comunidade de cibersegurança há anos. Na verdade, a falha que acabaram encontrando estava ‘presente no PHP havia 14 anos’, destacou Brockman, da OpenAI, em sua publicação. ‘Uma versão limitada dela havia sido descoberta em 2024 e não foi considerada significativa na época.’ Mas agora que os modelos de IA conseguem executar sequências de ataque de forma autônoma, quase nenhuma vulnerabilidade é difícil demais de explorar.”

Destaque azul: “presente no PHP havia 14 anos”.

## Cena 18 · 01:07–01:11 · Card Wiz

**WIZ**

“Usamos Wiz Atlas, Gemini 4 Argon e GPT-5.6 Sol ao longo desta pesquisa. Em particular, o Gemini 4 Argon deu uma contribuição inestimável para encontrar a vulnerabilidade, desenvolver o exploit, detectar ataques e validar a correção.”

“Wiz Atlas” aparece em amarelo. Destaques azuis: “Gemini 4 Argon e GPT-5.6 Sol” e “ao longo”. Os nomes seguem o texto exibido no vídeo.

## Cena 19 · 01:11–01:14 · Apresentador em tela inteira

Sem nova inserção de texto; apenas as inscrições recorrentes.

## Cena 20 · 01:14–01:19,85 · Card Fortune com manchete

**FORTUNE**

“IA · CIBERSEGURANÇA”

“Novos e poderosos modelos de IA estão alimentando uma onda crescente de ataques cibernéticos, dizem especialistas.”

## Inscrições recorrentes — cenário, figurino e objetos

- Letreiro “News DADDY”: tradução literal aproximada, “Papai das notícias”; funciona como identidade do apresentador.
- Boné “Northern Flight”: literalmente “Voo do Norte”; emblema “NF” preservado. Letras menores ilegíveis.
- Microfone: RØDE, marca preservada.
- Moletom: inscrição estilizada ilegível com segurança.
- Adesivo no laptop: “SPINE TOUR”, leitura provável; tradução literal “Turnê da coluna vertebral”. A inscrição é estilizada e parcialmente cortada, portanto a leitura e a tradução são incertas.

## Referências de conferência

Original em inglês: `textos_por_cena.md`.

Quadros de referência: pasta `revisao/`, com `indice.jpg` e imagens de `f000.jpg` a `f079.jpg`.
