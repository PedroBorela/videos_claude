# Brasil + Anatel: ataques e incidentes cibernéticos, set–23 out 2026

Researcher notes for the 9:16 reel "Black October". Every item was checked against the page it came from, unless it is marked UNVERIFIED. The "Headline" lines quote the page verbatim. Research date: 2026-10-23.

## O que aconteceu com a Anatel neste período?

### Takeaway
The Anatel was not hacked. On 21 Oct 2026 it took its SEI (Sistema Eletrônico de Informações) offline as a precaution because of the two critical PHP flaws (the "PHP2Shell" wave). SEI was back up by the morning of 22 Oct. Anatel's official note says the problem is in PHP, not in SEI. I found no attack, data leak or new cyber regulation from Anatel in Sep–Oct 2026.

### Cited Findings
- **Primary press coverage, with Anatel's note.** Canaltech, Marcelo Fischer, 21/10/2026 15:48. Headline: "Falhas no PHP chegam ao Brasil e fazem Anatel e tribunais suspenderem sistemas"
  - Anatel's note: "O caso não se trata de uma falha ou vulnerabilidade inerente ao SEI." The agency also said Moodle and Joomla could be affected, and it gave no date for restoring service.
  - The article lists the two flaws as CVE-2026-109618 and CVE-2026-109619, both rated 9.2/10. The patched PHP versions are 8.2.35, 8.3.36, 8.4.27 and 8.5.12.
  - [Canaltech](https://canaltech.com.br/seguranca/falhas-no-php-chegam-ao-brasil-e-fazem-anatel-e-tribunais-suspenderem-sistemas/)
- **Convergência Digital**, Ana Paula Lobo, 21/10/2026. Headline: "Sites de governos e empresas saem do ar por brecha na linguagem PHP"
  - Official line: "Oficialmente a agência informou que o acesso foi suspenso por conta da vulnerabilidade identificada na linguagem PHP."
  - Anatel also suspended other, unnamed services.
  - [Convergência Digital](https://convergenciadigital.com.br/mercado/sites-de-governos-e-empresas-saem-do-ar-por-brecha-na-linguagem-php/)
- **Second Anatel quote**, carried by Folhapress through Jornal de Brasília on 22/10/2026 14h39: "A indisponibilidade temporária do serviço está relacionada a uma vulnerabilidade recente identificada no próprio PHP." — [Jornal de Brasília / Folhapress](https://jornaldebrasilia.com.br/noticias/tecnologia-e-inovacao/falha-faz-governos-e-tribunais-no-brasil-suspenderem-sistemas-em-meio-a-milhoes-de-tentativas-de-invasao/)
- **SEI back up.** Tudo Rádio, Carlos Massaro, 22/10/2026 12:21. Headline: "Falhas de segurança no PHP levam Anatel a suspender serviços digitais; SEI já opera normalmente nesta quinta-feira". The Anatel SEI was working normally on the morning of Thursday 22/10. — [Tudo Rádio](https://tudoradio.com/noticias/ver/35630-falhas-de-seguranca-no-php-levam-anatel-a-suspender-servicos-digitais-sei-ja-opera-normalmente-nesta-quinta-feira)
- **Exact downtime.** Anatel's SEI was reportedly down from 12h15 to 22h05 on 21/10, about 10 hours. This figure is "per information given to CNN Brasil". I saw it only in search-result summaries and could not open the CNN Brasil article itself, so treat it as UNVERIFIED. Barelândia, which credits "Com informações da CNN Brasil", confirms the suspension but not the times. — [Barelândia](https://barelandia.com.br/brasil/anatel-e-tribunais-bloqueiam-acesso-ao-sei-para-proteger-dados-contra-hackers/)
- **Older Anatel item, outside the window (June 2026).** The Defesa Civil Alerta platform was hijacked and sent "misantropia" messages to phones. Anatel said the alerts were not official. — [O Tempo, 20/06/2026](https://www.otempo.com.br/brasil/2026/6/20/anatel-pede-tranquilidade-apos-hacker-enviar-misantropia-e-internautas-reagem-invasao-alienigena)
- **Regulation context.** Anatel's 2025–26 regulatory agenda includes revising its cybersecurity rules for telecom (Res. 740/2020), per Resolução Interna nº 523 of 27/02/2026. This is older than the window, not a new act in Sep–Oct. — [Anatel](https://informacoes.anatel.gov.br/legislacao/component/content/article/149-resolucoes-internas/2125-resolucao-interna-523)

### Inferences
- For the reel, the Anatel beat is "the telecom regulator unplugged its own system for about 10 hours because of a PHP flaw". It should not be framed as "Anatel was hacked". No source reports an intrusion.
- The best on-screen number for Anatel is about 10 h offline, which is UNVERIFIED (CNN Brasil, secondhand). The safe alternative is "nota 9,2/10" for the flaw's severity.

### Gaps
- I did not find Anatel's own note on gov.br/anatel. Every quote comes from press coverage (Canaltech, Folhapress).
- I found no attack on, or incident at, Vivo, Claro, TIM or Oi in Sep–Oct 2026.
- I found no new Anatel alert or regulation about attacks on telecom operators in the window.
- The CVE numbers come from Canaltech only. I did not check them against PHP/NVD.

## Ranked list: Brazilian incidents, Sep–23 Oct 2026

### Takeaway
The dominant Brazilian story is the PHP2Shell spillover around 21–23 Oct: Anatel, TRF1, TRF4 and TRF6, the Acre state government and Cuiabá all took systems offline. Around it is a cluster of court outages (TJTO, TJMS), the Smart Sampa camera-credential leak in São Paulo, and Ticketmaster Brasil's leak notice. I found no PIX or bank theft in the window.

### Cited Findings

**1. PHP2Shell takes federal systems offline (Anatel SEI + TRF1/TRF4/TRF6)**
- **Source:** Folhapress via Jornal de Brasília, 22/10/2026, byline "Redação Jornal de Brasília". Headline: "Falha faz governos e tribunais no Brasil suspenderem sistemas em meio a milhões de tentativas de invasão"
- **What happened:**
  - TRF1 suspended external access to SEI on 21/10 with no return date.
  - TRF4 suspended access on 21/10.
  - TRF6 blocked access and suspended court business on 21/10, then resumed on 22/10.
- **Number:** "milhões" of exploit attempts worldwide, per Cloudflare CEO Matthew Prince. This is a global count, not a Brazilian one.
- **Official notes:**
  - The Ministério da Gestão said federal government sites and Gov.BR were not affected.
  - The Centro Integrado de Segurança Cibernética do Governo Digital and CTIR Gov both issued alerts on 21/10 to update PHP or restrict access.
  - [Jornal de Brasília](https://jornaldebrasilia.com.br/noticias/tecnologia-e-inovacao/falha-faz-governos-e-tribunais-no-brasil-suspenderem-sistemas-em-meio-a-milhoes-de-tentativas-de-invasao/)
- **Detail from Canaltech:** The Justiça Federal da 4ª Região cut external access from 11h. The affected systems were eproc, SEI, Moodle, the portal and the intranet. — [Canaltech](https://canaltech.com.br/seguranca/falhas-no-php-chegam-ao-brasil-e-fazem-anatel-e-tribunais-suspenderem-sistemas/)
- **Map:** Brasília (TRF1 / Anatel HQ). That location is inferred and not stated in the sources. TRF6 is in Minas Gerais, per Canaltech.
- **Also affected, UNVERIFIED:** ANM, Susep and UFCG are reported to have restricted systems. This appears only in a search summary and was not confirmed on a page.

**2. Smart Sampa (Prefeitura de São Paulo): credentials exposed for 11 months**
- **Source:** Times Brasil (CNBC licensee), Allan Ravagnani, 21/10/2026 11:00. Headline: "Vazamento do Smart Sampa ficou 11 meses no ar e prefeitura culpa servidor, mas especialistas veem falha de controle"
- **What happened:**
  - A public online repository exposed 181 user credentials and data on more than 6,000 security agents of the city's facial-recognition camera system.
  - With them, reporters reached live feeds, including 2,243 cameras at schools, health units and hospitals.
  - The platform has 58,000 cameras in total, and the contract is worth about R$ 588 mi over 5 years.
- **Who revealed it:** UOL broke the story on 20/10. I did not open the UOL article, so it is UNVERIFIED.
- **Official note:** The prefeitura blames a civil servant, who has been removed from duty, and denies any platform failure. It also disputes that the file contained passwords.
- **Map:** São Paulo/SP.
- [Times Brasil](https://timesbrasil.com.br/brasil/vazamento-smart-sampa-credenciais-cameras/)
- **Context:** On 5/10, a court had already ordered an independent audit of the system. This appears only in a search summary. — [CNN Brasil](https://www.cnnbrasil.com.br/nacional/sudeste/sp/smart-sampa-deve-passar-por-pericia-independente-apos-vazamento-de-dados/)

**3. Tribunal de Justiça do Tocantins (TJTO): suspected cyberattack halts the court**
- **Source:** ac24horas, Terezinha Moreira, 21/10/2026 06:54. Headline: "Suspeita de ataque hacker paralisa sistemas do Tribunal de Justiça do Tocantins"
- **What happened:** On 20/10 the TJTO detected "atividade atípica". It suspended external access to its systems and paused procedural deadlines. There was no confirmation of an intrusion or a leak.
- **Number:** A search summary of other outlets reports Decreto Judiciário nº 772, which suspended deadlines from 20 to 23 Oct, so 4 days. I did not open that page, so this is UNVERIFIED.
- **Map:** Tocantins (state only; no city given).
- [ac24horas](https://ac24horas.com/2026/10/21/suspeita-de-ataque-hacker-paralisa-sistemas-do-tribunal-de-justica-do-tocantins/)

**4. Tribunal de Justiça de Mato Grosso do Sul (TJMS): two days of instability, hacker "Azael" claims it**
- **Source:** Campo Grande News, Anahi Zurutuza, 22/10/2026 16:35. Headline: "Sistemas do TJ falham pelo 2º dia e prorrogam prazos judiciais"
- **What happened:** The e-SAJ and eproc platforms were unstable on 21 and 22 Oct, so deadlines were extended. A hacker called "Azael" claimed responsibility in an email to OAB-MS.
- **Official note:** The TJMS confirmed the outage but denied any invasion, calling it a "technical incident" that required an urgent system update.
- **Number:** 2 days.
- **Map:** Mato Grosso do Sul (Campo Grande News; the city is not stated for the incident).
- The paper says there is no confirmed link to the PHP flaw.
- [Campo Grande News](https://campograndenews.com.br/brasil/cidades/sistemas-do-tj-falham-pelo-2o-dia-e-prorrogam-prazos-judiciais)

**5. Ticketmaster Brasil confirms a customer data leak**
- **Source:** Olhar Digital, Ana Luiza Figueiredo, 15/10/2026 16:45. Headline: "Vazamento expõe dados de clientes da Ticketmaster no Brasil"
- **What leaked:** name, gender, age or birth date, CPF, phone, email, city/state/neighbourhood, payment method and the last 4 card digits.
- **What did not leak, per the company:** full card numbers, bank data or logins.
- **Number:** Not disclosed. No count of affected people was given.
- **Official note:** "A Ticketmaster Brasil confirma que notificou recentemente fãs afetados por um incidente de segurança." The ANPD was notified.
- **Cause (search summary only):** a third-party analytics tool, affecting buyers from 2025.
- [Olhar Digital](https://olhardigital.com.br/2026/10/15/seguranca/vazamento-expoe-dados-de-clientes-da-ticketmaster-no-brasil/)

**6. Prefeitura de Cuiabá takes its site down because of PHP2Shell**
- **Source:** Pagina1mt, credited to Vanessa Moreno / ReporterMT, 23/10/2026 09:55. Headline: "Possível ataque hacker tira site da Prefeitura de Cuiabá do ar"
- **Official note:** the site was "temporariamente retirado do ar, de forma preventiva" over the PHP2Shell vulnerability.
- **Map:** Cuiabá/MT.
- [Pagina1mt](https://www.pagina1.com.br/noticia/possivel-ataque-hacker-tira-site-da-prefeitura-de-cuiaba-do-ar)

**7. Prefeitura de Mozarlândia (GO): almost R$ 4 million gone — UNVERIFIED**
- I could not open either page; both returned 403.
- **Source per search summary:** Mais Goiás, 21/10/2026. Almost R$ 4 mi left the city's accounts through unauthorized transfers. Banco do Brasil blocked part of it, and the Polícia Civil is investigating. — [Mais Goiás](https://www.maisgoias.com.br/cidades/hacker-desvia-quase-r-4-milhoes-de-contas-da-prefeitura-de-mozarlandia/)
- **Also covered by O Popular.** Search-result title: "Sob suspeita de ataque hacker, quase R$ 4 milhões somem da Prefeitura em Mozarlândia; vídeo" — [O Popular](https://opopular.com.br/cidades/sob-suspeita-de-ataque-hacker-quase-r-4-milh-es-somem-da-prefeitura-em-mozarlandia-video-1.3471075)
- **Map:** Mozarlândia/GO.
- Verify before using. This is the only R$ number in the window.

**8. Governo do Acre suspends external access to SEI — headline UNVERIFIED**
- I took this from the search title and summary only; I did not open the page.
- **Source:** ac24horas, 22/10/2026. Search title: "Governo do Acre suspende acesso externo ao SEI por medida preventiva de segurança". The summary cites CISC GOV.BR rating the flaws 9.2/10.
- **Map:** Acre.
- [ac24horas](https://ac24horas.com/2026/10/22/governo-do-acre-suspende-acesso-externo-ao-sei-por-medida-preventiva-de-seguranca)

**9. TSE, 1st round of the 2026 elections: about 40,000 attack attempts — PARTIALLY VERIFIED**
- **Source:** TopMídiaNews, Brenda Souza, 21/10/2026 15:12. Headline: "Hacker que teria atacado TJMS já teve STF, STJ e TSE como alvos"
- **What it says:** Citing Veja (October 2026), the article reports that Justiça Eleitoral counted about 40,000 attack attempts, mostly DDoS, during the first round. The roughly 50-minute slowdown in the results system was attributed to heavy data traffic, not an attack.
- [TopMídiaNews](https://www.topmidianews.com.br/policia/hacker-que-teria-atacado-tjms-ja-teve-stf-stj-e-tse-como-alvos/247958/)
- I could not find the original Veja article or an official TSE note.
- The vote was in early October; the exact date is not in the source.

**10. Context number: ransomware up in Brazil in September**
- **Source:** Inforchannel, byline Redação, 09/10/2026. Headline: "Na contramão global, ataques de ransomware cresceram em setembro no Brasil"
- **Number:** 31 victims in September, up from 27 in August (+14.8%). Brazil rose from 6th to 3rd in the world while the global total fell 27.3%.
- **Data:** Ransomware.live, via Cohesity.
- [Inforchannel](https://inforchannel.com.br/2026/10/09/na-contramao-global-ataques-de-ransomware-cresceram-em-setembro-no-brasil/)

**Cost of a breach — not opened, use with care**
- IBM Cost of a Data Breach puts the average cost of a breach in Brazil at R$ 7.44 mi, up from R$ 7.19 mi, in coverage around 15–16/10. This appears in search results only. — [Sindpd](https://sindpd.org.br/2026/10/16/vazamento-de-dados-7-44-brasil/)

**PIX, banks and fintechs**
- I found no PIX or bank theft in Sep–Oct 2026.
- The latest is BTG Pactual, about R$ 100 mi, in **March 2026**, which is outside the window. — [Agência Brasil](https://agenciabrasil.ebc.com.br/economia/noticia/2026-03/btg-pactual-retoma-pix-apos-ataque-hacker-que-desviou-r-100-milhoes)
- C&M Software (about R$ 710 mi) and Sinqia (about R$ 670 mi) are from **2025**.

### Inferences
- **Widest coverage:** The PHP/SEI story had the most pickup in my searches: Canaltech, Convergência Digital, Folhapress, CNN Brasil (secondhand), SBT News and dozens of regional sites. Smart Sampa had UOL, CNN Brasil, Metrópoles, Tecnoblog and Times Brasil.
- **Suggested reel order by impact and how solid the source is:**
  1. PHP2Shell / Anatel / TRFs
  2. Smart Sampa
  3. TJTO
  4. TJMS / Azael
  5. Ticketmaster
  6. Cuiabá
  7. TSE 40 mil
  8. Mozarlândia (only if verified)
- **Map markers** stated in the sources: São Paulo/SP, Cuiabá/MT, Mozarlândia/GO, Tocantins, Mato Grosso do Sul, Acre, Minas Gerais (TRF6).

### Gaps
- I did not search for or find coverage in G1, Estadão, Valor, Tecnoblog, TecMundo, Teletime, TeleSíntese, Mobile Time, The Hack or CISO Advisor. Coverage by those outlets is unknown.
- I did not open the CNN Brasil and UOL originals.
- I found no hospital or university incident confirmed in a fetched page for the window. A search summary from the eagora.io tracker mentions ransomware at Universidade de Passo Fundo with 1,800+ credentials, which is UNVERIFIED.
- I found nothing on INSS, Receita Federal, Ministério da Saúde/SUS, Siafi or the Banco Central in the window.
- The TJPE/TST attacks of 4 Oct claimed by Azael are mentioned only in passing by Campo Grande News. I did not check them separately.

## Contagem oficial (CTIR Gov, ANPD, GSI) e uso de "Black October / Outubro Negro"

### Takeaway
I found no official Brazilian count for the window. CTIR Gov and the Centro Integrado de Segurança Cibernética do Governo Digital issued PHP alerts on 21/10 but no incident tally. Two Brazilian-hosted outlets used the label: Forças Terrestres ("Black October") and Times Brasil ("Outubro Negro"). Both cover international events, and both say the label comes from social media, not from official alerts.

### Cited Findings
- **CTIR Gov alert (21/10):** identify PHP systems, check their versions and apply the updates. The Centro Integrado de Segurança Cibernética do Governo Digital recommended updating or restricting access. — [Jornal de Brasília / Folhapress](https://jornaldebrasilia.com.br/noticias/tecnologia-e-inovacao/falha-faz-governos-e-tribunais-no-brasil-suspenderem-sistemas-em-meio-a-milhoes-de-tentativas-de-invasao/); [Canaltech](https://canaltech.com.br/seguranca/falhas-no-php-chegam-ao-brasil-e-fazem-anatel-e-tribunais-suspenderem-sistemas/)
- **"Black October" — Forças Terrestres (forte.jor.br)**, "Redação Forças de Defesa", 22/10/2026. Headline: "'Black October': falhas críticas e vazamentos mobilizam empresas e autoridades de cibersegurança". It covers only international incidents, and it says official alerts did not use the term. — [Forças Terrestres](https://www.forte.jor.br/2026/10/22/black-october-falhas-criticas-e-vazamentos-mobilizam-empresas-e-autoridades-de-ciberseguranca/)
- **"Outubro Negro" — Times Brasil**, "Redação CNBC", 23/10/2026 15:25. Headline: "'Outubro Negro' da IA: Falhas críticas no PHP desencadeiam corrida global pela segurança". It is a translated CNBC piece with no Brazil-specific facts. — [Times Brasil](https://timesbrasil.com.br/empresas-e-negocios/tecnologia-e-inovacao/outubro-negro-da-ia-falhas-criticas-no-php-desencadeiam-corrida-global-pela-seguranca/)
- **Portuguese, not Brazilian:** OvarNews (Portugal) used "Outubro Negro de 2026". — [OvarNews](https://www.ovarnews.pt/outubro-negro-de-2026-a-semana-que-expos-a-nova-era-da-ciberseguranca/)

### Inferences
- "Outubro Negro" can be cited as a term the Brazilian press used (Times Brasil / CNBC), but not as an official name.

### Gaps
- The CTIR Gov statistics PDF (gov.br/ctir "em números 2026") returned 404, so I have no monthly official count.
- I found no ANPD statement on the number of breach notifications in the window.
- I could not find the CTIR Gov alert page itself. Its content comes only from press reports.
