# Como eu revisaria minhas chaves depois do incidente na Railway

Status: producao · ambiente: pedroborela · atualizado 2026-10-23T03:44:26.487Z

## Briefing

- **assunto:** Railway foi invadida. O que fazer agora? (recriação de @quickfinesse: https://www.instagram.com/p/Dex0V23RIDQ/)

1. [0:00–0:02] Notícia urgente: a Railway, hospedagem usada por mais de 2 milhões de desenvolvedores, | tela: URGENTE
Railway
Mais de 2 milhões de devs
2. [0:02–0:04] foi invadida e passou horas sem contar isso a ninguém. | tela: Foi invadida
Horas sem aviso
3. [0:04–0:07] (sem fala) | tela: INCIDENTE ABERTO
3:24
AVISO DE SEGURANÇA
17:51
4. [0:07–0:10] Tudo começou pouco depois das três da manhã, no horário do leste dos EUA, com um incidente na página de status. | tela: 21 OUT · 3:24
Indisponibilidade da plataforma
5. [0:10–0:13] Por volta das cinco e meia, painel, API e linha de comando já estavam fora do ar, | tela: INVESTIGANDO · 3:24
Analisando o problema
6. [0:13–0:16] com builds pausados em todas as regiões. | tela: 21 OUT · 5:28
PAINEL: FORA
API: FORA
CLI: FORA
7. [0:16–0:19] No resto do dia, as atualizações só diziam que a equipe continuava trabalhando. Nada sobre segurança. | tela: 7:33 · Builds pausados
9:40 · Sem mudança
13:45 · Sem novidade
14:15 · Sem informação
14:45 · Sem informação
8. [0:19–0:25] Pouco depois das cinco, o fundador da Postiz disse que desligaria o aplicativo para todos os clientes. | tela: 21 OUT · 17:11
Um terceiro dá o alerta
9. [0:25–0:28] Anthropic e Stripe tinham avisado que as chaves dele estavam comprometidas. | tela: “Vamos desligar a Postiz para todos”
Alertas de Anthropic e Stripe
10. [0:28–0:31] Cerca de 40 minutos depois, a Railway confirmou: alguém entrou no sistema que guardava | tela: 21 OUT · 17:51
Aviso urgente da Railway
11. [0:31–0:34] as variáveis de ambiente dos clientes e levou valores descriptografados de algumas contas. | tela: Sistemas que armazenam
variáveis de ambiente
12. [0:34–0:37] (sem fala) | tela: Conteúdo descriptografado
13. [0:37–0:40] Nesse ponto, desenvolvedores já diziam que chaves usadas apenas na Railway | tela: Relatos da comunidade
“Segredos usados por terceiros”
14. [0:40–0:42] já estavam acumulando uso indevido. | tela: Chaves exclusivas da Railway
já geravam uso
15. [0:42–0:48] Criptografia em repouso não resolve isso, porque a plataforma precisa descriptografar os segredos para colocá-los nos containers durante a inicialização. | tela: COFRE DE VARIÁVEIS
CONTAINER · INICIALIZAÇÃO
16. [0:48–0:50] Até variáveis seladas são descriptografadas em cada deploy. | tela: DESCRIPTOGRAFAR
DEPLOY
SELADO ≠ ILEGÍVEL
17. [0:50–0:53] Credenciais de registries privados também estavam lá. Isso significa que qualquer item no seu registry privado | tela: REGISTRY PRIVADO
api:latest
web:latest
worker:latest
18. [0:53–0:56] deve ser tratado como legível. E aí aparece o problema: a Railway orienta todo mundo a rotacionar as variáveis de ambiente. | tela: TRATE COMO LEGÍVEL
19. [0:56–0:59] (sem fala) | tela: CHAVE ANTIGA
API
PAGAMENTOS
BANCO
20. [0:59–1:02] A recomendação faz sentido, mas as chaves novas precisam de um novo deploy, | tela: CHAVE ANTIGA → CHAVE NOVA
21. [1:02–1:05] enquanto os builds continuam pausados. | tela: DEPLOY INDISPONÍVEL
Builds continuam pausados
22. [1:05–1:08] A Railway afirma que isso faz parte de uma campanha maior contra empresas de plataforma, | tela: UMA CAMPANHA MAIOR
23. [1:08–1:14] em que o alvo real seriam provedores de inferência de IA. A Fireworks AI sofreu um incidente em 6 de outubro, quando credenciais internas foram usadas para extrair | tela: Alvo: provedores de inferência
6 OUT · Fireworks AI
24. [1:14–1:17] variáveis de ambiente de uma tarefa de avaliação de cliente. | tela: Incidente de segurança
Fireworks · outubro de 2026
Credenciais internas
Variáveis, chaves e tokens
25. [1:17–1:20] Depois veio o OpenCode, no dia 16: chaves de provedores armazenadas no console vazaram, | tela: OpenCode
Chaves vazaram do console
26. [1:20–1:23] e um usuário relatou US$ 1.700 em cobranças. | tela: US$ 1.700
em cobranças
27. [1:23–1:26] Se eu ainda estivesse na Railway, revogaria todas as chaves diretamente em cada provedor. | tela: AINDA USA RAILWAY?
28. [1:26–1:29] Também tentaria remover essas chaves da própria Railway e definir um limite rígido de gastos | tela: 1. REVOGUE NO PROVEDOR
29. [1:29–1:32] em todos os serviços de terceiros. | tela: 1. REVOGUE NO PROVEDOR
2. REMOVA DA RAILWAY
3. LIMITE OS GASTOS
30. [1:32–1:38] Se isso pode evitar uma cobrança inesperada depois, salva este vídeo para consultar o checklist. | tela: Se você usa Railway:
Revogue no provedor
Remova da plataforma
Defina limites
SALVE PARA CONSULTAR

LEGENDA: A Railway confirmou que um invasor acessou variáveis de ambiente descriptografadas de algumas contas.

O ponto mais importante é prático: se uma credencial passou pela plataforma, trate como potencialmente exposta. Revogue no provedor, remova a versão antiga da Railway e defina limites de gastos onde isso for possível.

salva para consultar esse checklist se você usa a plataforma.

#Railway #Cibersegurança #WebDev #Programação #Cloud
CTA: Salve este vídeo para consultar o checklist se você usa a Railway.
- **formato:** reel

## Gancho

> Como eu revisaria minhas chaves depois do incidente na Railway: provedor, plataforma e limite de gastos.

Fórmula IG10 · objetivo saves. Apresenta uma sequência aplicável, em primeira pessoa, que o público pode guardar e seguir.

## Roteiro

| # | Fala | Na tela | s |
|---|---|---|---|
| 1 | Depois do incidente na Railway, eu revisaria minhas chaves em três etapas: provedor, plataforma e limite de gastos. | Pedro em quadro dividido. Desde o início, aparecem três etapas: PROVEDOR → PLATAFORMA → GASTOS. | 4.5 |
| 2 | A Railway confirmou acesso a variáveis de ambiente descriptografadas de algumas contas. Se você guardou credenciais lá, vale revisar. | Card de aviso da Railway. Permanecem destacados: “variáveis de ambiente” e “algumas contas”. | 4.5 |
| 3 | O segredo fica guardado no cofre, mas o aplicativo precisa usá-lo ao iniciar. É como tirar a chave do armário para abrir a porta. | Diagrama único, visível durante o bloco: cofre → chave → aplicativo iniciando. O movimento acompanha a analogia. | 5 |
| 4 | Primeiro, revogaria as credenciais no serviço que as emitiu, incluindo tokens e credenciais do registry privado. | 1. REVOGUE NO PROVEDOR. A chave antiga recebe a marca “REVOGADA”. TOKEN e REGISTRY PRIVADO aparecem juntos e permanecem visíveis. | 5 |
| 5 | Depois, removeria a chave antiga da Railway. Trocar a variável lá não revoga a credencial original. | 2. REMOVA DA RAILWAY. A variável desaparece da plataforma; no provedor, a chave permanece ativa até ser revogada. | 5 |
| 6 | Por fim, colocaria limites e alertas de gastos onde houver essa opção. Salva este checklist para fazer a revisão. | Desde o início do bloco, o checklist permanece visível: REVOGUE NO PROVEDOR; REMOVA DA RAILWAY; LIMITE OS GASTOS. Na segunda metade, aparece “SALVE PARA CONSULTAR” e fica até o fim. | 6 |

## Legenda

Como eu revisaria minhas chaves depois do incidente na Railway: revogação no provedor, remoção da plataforma e limite de gastos.

A Railway confirmou acesso a variáveis de ambiente descriptografadas de algumas contas. Se você guardou credenciais lá, vale revisar cada uma.

Comece pelo serviço que emitiu a chave ou o token: revogue a credencial antiga e crie outra. Inclua as credenciais do registry privado na revisão.

Depois, remova a versão antiga da Railway. Trocar a variável na plataforma, por si só, não revoga a chave no provedor.

Onde houver essa opção, configure limites e alertas de gastos.

Salva este vídeo para consultar o checklist durante a revisão.

#RailwayApp #SegurancaDeAPIs #DevSecOpsBrasil #Ciberseguranca #WebDev

## CTA

Salva este vídeo para consultar o checklist durante a revisão.

## Hashtags

#RailwayApp (nicho) · #SegurancaDeAPIs (nicho) · #DevSecOpsBrasil (nicho) · #Ciberseguranca (medio) · #WebDev (amplo)

## Auditoria (nota 9)

- Precisão: gastos é uma etapa da revisão, não um lugar.: “eu revisaria minhas chaves em 3 lugares: provedor, plataforma e gastos” → “eu revisaria minhas chaves em três etapas: provedor, plataforma e limite de gastos”
- Evitar pressupor como cada conta foi avisada; manter o conselho ligado ao caso do espectador.: “Mesmo sem aviso individual, vale revisar.” → “Se você guardou credenciais lá, vale revisar.”
- Completar a analogia cotidiana para explicar por que o aplicativo precisa acessar o segredo.: “Como uma chave de casa.” → “É como tirar a chave do armário para abrir a porta.”
- Dar tempo de leitura às frases na tela dentro dos 6 segundos do bloco.: “No fechamento, entram em sequência e permanecem visíveis: REVOGUE NO PROVEDOR; REMOVA DA RAILWAY; LIMITE OS GASTOS. Por último: SALVE PARA CONSULTAR.” → “O checklist aparece junto no início do bloco; “SALVE PARA CONSULTAR” entra na segunda metade e permanece até o fim.”
