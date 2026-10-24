# Other recent cyberattacks (late Sep to 23 Oct 2026), excluding PHP2Shell, Node.js/npm and GitLab

Scope note: verification status is given for each item. VERIFIED means I opened the article with WebFetch and the headline, author and date come from the page. SEARCH-ONLY means the details come from search-result titles or summaries only, because the page returned 403 or I did not fetch it. Treat SEARCH-ONLY items as UNVERIFIED.

## Which incidents got the widest mainstream coverage in this window, and which ones are best for the reel (clean headline plus a hard number)?

### Takeaway
The best reel material comes from five stories. Each has a clean headline and a big number. (1) The Cairn AI agent campaign hacked 100+ organizations, the AI angle, reported by Reuters and SecurityWeek. (2) The LiteLLM PyPI/Docker supply-chain backdoor hit a package with about 23 million weekly downloads. (3) The Capcom ID breach exposed 11.7 million accounts. (4) Ahold Delhaize took its websites and apps offline across the US and Europe. (5) The BRB/TJBA judicial-account theft took R$ 53.1 million through 520 Pix transfers, the strongest Brazil case.

The zero-days under active exploitation in Ivanti Connect Secure and Palo Alto GlobalProtect are the developer and infrastructure angle. Large breach counts (ETS students, the Pentagon DMDC, Zeabur, GMO Onamae) fill out the list.

### Cited Findings: ranked list

**1. AI agents hack over 100 organizations (Cairn platform). AI-assisted attack. VERIFIED**
- Outlet and author: SecurityWeek, Ionut Arghire. Published 20 Oct 2026, 8:47 AM ET.
- URL: https://www.securityweek.com/ai-platform-cairn-abused-to-hack-over-100-organizations/
- Headline (verbatim): "AI Platform Cairn Abused to Hack Over 100 Organizations"
- What happened: Threat actors used Cairn, an open-source engine that coordinates AI agents, together with Playwright browser automation to attack hundreds of websites worldwide. Reuters says more than 100 organizations were breached, including John Deere and SharkNinja. The AI security firm Norforge found the attackers' control panels exposed online.
- Numbers: more than 100 organizations breached; the largest cluster ran more than 1,100 attack projects across 14 dashboards; about 10% of attempts succeeded; about 11% of the leaked secrets were valid.
- Secondary reports put the cost at about $5,000 in tokens, or about $50 per hack. These are SEARCH-ONLY figures from tech-insider.org, wealthengine.blog and CPO Magazine. SecurityWeek itself gives no cost figure, and Norforge said the cost estimate "could be off by a clear margin."
- Map marker: none. The operator is described only as Chinese-speaking, and no location is given.
- Why it matters to devs: AI agents now automatically find exposed admin panels and leaked secrets in your web apps, cheaply and at scale.
— [SecurityWeek](https://www.securityweek.com/ai-platform-cairn-abused-to-hack-over-100-organizations/); cost figure SEARCH-ONLY from [CPO Magazine](https://cpomagazine.com/cyber-security/chinese-hacker-deploys-fully-automated-ai-agents-to-breach-100-companies-at-trivial-cost) and [tech-insider](https://tech-insider.org/ai-agent-hacker-breach-100-companies-2026/)

**2. LiteLLM backdoored on PyPI and Docker. Supply chain, AI tooling. VERIFIED**
- Outlet and author: Help Net Security, Sinisa Markovic. Published 22 Oct 2026.
- URL: https://www.helpnetsecurity.com/2026/10/22/litellm-compromised-supply-chain-attack-pypi-docker/
- Headline (verbatim): "LiteLLM hit by second supply chain attack this year, users urged to rotate credentials"
- What happened: A malicious v1.107.0 was published to PyPI on 21 Oct (live 11:39 to 13:23 UTC) and to the Docker tags latest, main-latest and main-stable (live 11:46 to 14:20 UTC).
  - It stole AWS, Azure, GCP, Kubernetes and Docker credentials, SSH and GPG keys, and browser logins.
  - It also took auth files for Codex, Claude, Gemini and Cursor.
  - The attacker used stolen GitHub CLI OAuth tokens from three LiteLLM engineers. The release workflow pointed to a lookalike repo, "Berri-AI/litellm".
- Numbers: about 23 million weekly downloads (Socket); 7 poisoned wheels; stolen AWS keys were being tested about 4.5 hours after exfiltration. Wiz estimated about 49,000 downloads of the bad version (SEARCH-ONLY).
- Map marker: none given.
- Why it matters to devs: one `pip install` or `docker pull :latest` of an AI gateway handed over every cloud and AI key on the machine. Pin versions and rotate secrets.
— [Help Net Security](https://www.helpnetsecurity.com/2026/10/22/litellm-compromised-supply-chain-attack-pypi-docker/); Wiz download estimate SEARCH-ONLY from the [Wiz blog](https://www.wiz.io/blog/litellm-compromised-steals-credentials)

**3. Capcom ID breach: 11.7 million accounts. VERIFIED**
- Outlet and author: Help Net Security, Sinisa Markovic. Published 23 Oct 2026.
- URL: https://www.helpnetsecurity.com/2026/10/23/capcom-id-data-breach-11-million-records-exposed/
- Headline (verbatim): "Capcom data breach exposes 11.7 million account records"
- What happened: The intrusion was detected and confirmed on 19 Oct. It exposed emails, account creation and login data, and last-login IP addresses. Capcom says passwords and cards were not affected, but 196 accounts had their passwords changed without authorization. The cause has not been disclosed.
- Number: 11,774,247 records.
- Map marker: Japan. The incident was reported to the Osaka Prefectural Police.
- Why it matters to devs: login telemetry alone (IPs, timestamps, emails) is enough to power targeted phishing. Capcom is already warning about fake Capcom emails.
— [Help Net Security](https://www.helpnetsecurity.com/2026/10/23/capcom-id-data-breach-11-million-records-exposed/)

**4. Ahold Delhaize cyberattack takes websites and apps offline in the US and Europe. Mainstream retail. VERIFIED**
- Outlet and author: The Register, Jessica Lyons. Published Mon 19 Oct 2026, 21:26 UTC.
- URL: https://www.theregister.com/security/2026/10/19/grocery-giant-ahold-delhaize-confirms-cyberattack-forced-us-and-european-systems-offline/5303970
- Headline (verbatim): "Grocery giant Ahold Delhaize confirms cyberattack forced US and European systems offline"
- What happened: The company disclosed the issue on 12 Oct and blamed "malicious actions of others." Websites and apps went offline for most brands, including Food Lion, Giant Food, Stop & Shop, Hannaford, Albert Heijn and Etos. Physical stores stayed open. No data theft has been confirmed, and no group has claimed the attack.
- Numbers: about 8 or more brands in 2 continents. The Register gives no store count. The previous 2024 breach affected more than 2.2 million people.
- Map marker: Netherlands (described as a "Dutch grocery giant") and the USA.
- Why it matters to devs: one incident took down every brand's e-commerce at once. Shared platforms are a single point of failure.
— [The Register](https://www.theregister.com/security/2026/10/19/grocery-giant-ahold-delhaize-confirms-cyberattack-forced-us-and-european-systems-offline/5303970); also covered by [BleepingComputer](https://www.bleepingcomputer.com/news/security/ahold-delhaize-cyberattack-affects-services-across-us-and-europe/) (SEARCH-ONLY)

**5. [BRAZIL] Hackers take R$ 53.1 million from judicial accounts through 520 Pix transfers (BRB / TJBA). VERIFIED**
- Outlet and author: Convergência Digital, Ana Paula Lobo. Published 1 Oct 2026.
- URL: https://convergenciadigital.com.br/seguranca/hackers-usaram-520-transferencias-pix-para-roubar-r-531-milhoes-no-brb/
- Headline (verbatim): "Hackers usaram 520 transferências PIX para roubar R$ 53,1 milhões no BRB"
- What happened: On 17 Sep, starting around 06:10, criminals made 520 unauthorized Pix transfers through BRBJUS, a system run by Banco de Brasília (BRB), draining judicial accounts of the Tribunal de Justiça da Bahia. The first estimate was R$ 43 million. BRB blames an external digital certificate, while the TJBA says the incident happened in BRB's environment. BRB promised full repayment and capped the system at R$ 1 million a day.
- Numbers: R$ 53.1 million, 520 Pix transfers, about 4 hours from start to block.
- Map marker: Brasília, DF (BRB headquarters) and Bahia (the court). The article does not name a city for the attack itself.
- Why it matters to devs: one compromised certificate or integration on a payments API turned into hundreds of instant, irreversible transfers. Rate limits and anomaly detection on Pix flows are not optional.
- The incident date (17 Sep) is just before the window, but the coverage with the final figure is dated 1 Oct. Another outlet ran it on 2 Oct (SEARCH-ONLY): "Hackers desviam R$ 53 milhões em 520 transferências Pix de contas judiciais".
— [Convergência Digital](https://convergenciadigital.com.br/seguranca/hackers-usaram-520-transferencias-pix-para-roubar-r-531-milhoes-no-brb/); [SITEPD](https://sitepd.org.br/2026/10/02/hackers-desviam-r-53-milhoes-em-520-transferencias-pix-de-contas-judiciais/)

**6. [BRAZIL] SLIM SPIDER, a Brazilian group, breaks into a bank's cloud in an attack linked to Pix. VERIFIED**
- Outlet and author: Olhar Digital, Valdir Antonelli. Published 15 Oct 2026, 10:54.
- URL: https://olhardigital.com.br/2026/10/15/seguranca/grupo-brasileiro-invade-sistema-bancario-em-ataque-ligado-ao-pix/
- Headline (verbatim): "Grupo brasileiro invade sistema bancário em ataque ligado ao Pix"
- What happened: According to CrowdStrike, at the end of March 2026 SLIM SPIDER broke into a Brazilian financial institution's cloud and stole temporary cloud credentials and at least 6 secrets. The group moved into the dev environment and dropped a file named "spi", possibly a reference to SPI, the system behind Pix (not confirmed). An exposed panel listed compromised banks and fintechs and had a feature to prepare mass Pix transfers.
- Numbers: CrowdStrike reports a 171% increase in crime targeting cloud environments; at least 6 secrets stolen. No losses have been confirmed.
- Map marker: Brazil, no city given.
- Why it matters to devs: the attackers went straight for the bank's CI/dev environment and cloud secrets, not Pix itself.
— [Olhar Digital](https://olhardigital.com.br/2026/10/15/seguranca/grupo-brasileiro-invade-sistema-bancario-em-ataque-ligado-ao-pix/)

**7. Ivanti Connect Secure VPN zero-day (CVE-2026-104935). Critical appliance zero-day. VERIFIED**
- Outlet and author: BleepingComputer, Sergiu Gatlan. Published 14 Oct 2026, 08:58 AM.
- URL: https://www.bleepingcomputer.com/news/security/cisa-warns-admins-to-immediately-fix-ivanti-flaw-exploited-as-zero-day/
- Headline (verbatim): "CISA warns admins to immediately fix Ivanti flaw exploited as zero-day"
- What happened: An authentication bypass leading to remote command execution has been exploited since at least 1 Oct. Volexity tracks the actor as UTA0576, which chained the flaw with two others to get root and steal Active Directory secrets, LAPS passwords and BitLocker recovery keys. The attack runs in memory, so Ivanti's integrity checker may miss it.
- Numbers: more than 5,600 internet-exposed hosts (Shadowserver); 36 Ivanti CVEs in CISA's KEV catalog since 2021, 12 of them used by ransomware.
- Map marker: none given.
- Why it matters to devs: the VPN that protects everything else became the entry point, and the usual integrity check cannot see in-memory implants.
— [BleepingComputer](https://www.bleepingcomputer.com/news/security/cisa-warns-admins-to-immediately-fix-ivanti-flaw-exploited-as-zero-day/)

**8. Ransomware gangs exploit Palo Alto GlobalProtect (CVE-2026-0257). VERIFIED**
- Outlet and author: Help Net Security, Sinisa Markovic. Published 21 Oct 2026.
- URL: https://helpnetsecurity.com/2026/10/21/ransomware-groups-exploit-palo-alto-globalprotect-cve-2026-0257
- Headline (verbatim): "Ransomware gangs have been exploiting Palo Alto GlobalProtect VPN flaw since June"
- What happened: The Qilin, Inc and Settra ransomware groups used a PAN-OS GlobalProtect authentication bypass to hit healthcare, education, government and energy targets. They chained it with a Veeam exploit. The flaw was patched 13 May and first rated only medium. Exploitation began 17 May.
- Numbers: 3 ransomware groups; about 5 months of exploitation. No victim count is given.
- Map marker: none given.
- Why it matters to devs: a "medium" bug that went unpatched for months turned into ransomware. Severity labels are not a reason to delay patching.
— [Help Net Security](https://helpnetsecurity.com/2026/10/21/ransomware-groups-exploit-palo-alto-globalprotect-cve-2026-0257)

**9. California student data breach at ETS (state testing contractor). VERIFIED**
- Outlet and author: CBS San Francisco, Tim Fang. Published 20 Oct 2026, 8:49 AM PDT.
- URL: https://www.cbsnews.com/sanfrancisco/news/california-state-testing-ets-data-breach-impact-millions-of-students-officials-say/
- Headline (verbatim): "California state testing data breach may impact millions of students, officials say"
- What happened: A compromised login gave hackers access to ETS's SFTP site, and they copied files between 22 May and 18 Sep. The files include names, birth dates, addresses, disability and 504 status, and test results. No SSNs were taken.
- Number: more than 5.7 million students were enrolled in 2025-26. This is a reference point, not an exact victim count.
- Map marker: California, USA.
- Why it matters to devs: an SFTP endpoint protected by one password was enough to leak a whole state's student records.
— [CBS San Francisco](https://www.cbsnews.com/sanfrancisco/news/california-state-testing-ets-data-breach-impact-millions-of-students-officials-say/)

**10. Zeabur, a developer and "vibe coding" hosting platform, shuts down after a second breach. SEARCH-ONLY (Cybernews returned 403)**
- Outlet: Cybernews. Author and exact date not verified. The search-result title is "Vibe coding platform Zeabur shutting down after two back-to-back breaches".
- URL: https://cybernews.com/news/zeabur-cloud-provider-shutdown-two-breaches-3-million-records/
- What happened: The figures below are corroborated by SecurityToday (VERIFIED fetch, 22 Oct) and Forças de Defesa (VERIFIED fetch, 22 Oct).
  - The 14–15 Oct breach took data from 321,810 accounts and about 3.2 million environment-variable records.
  - The cause was admin tokens that had not been rotated since January 2024.
  - It was the platform's second breach in two months, and Zeabur is shutting down.
  - Search summaries say the wind-down runs 1–31 Dec 2026 (SEARCH-ONLY).
- Numbers: 321,810 accounts; 3,218,965 env-var records.
- Map marker: not stated in any source I opened.
- Why it matters to devs: your `.env` secrets on a PaaS are only as safe as the PaaS's own admin tokens. This was the most "dev" breach of the month.
— [SecurityToday](https://www.securitytoday.de/en/2026/10/22/black-october-many-attacks-had-been-running-for-months/); [Forças de Defesa](https://www.forte.jor.br/2026/10/22/black-october-falhas-criticas-e-vazamentos-mobilizam-empresas-e-autoridades-de-ciberseguranca/); [Cybernews](https://cybernews.com/news/zeabur-cloud-provider-shutdown-two-breaches-3-million-records/) (SEARCH-ONLY)

**11. Pentagon (DMDC) breach exposes SSNs of millions. VERIFIED**
- Outlet and author: Malwarebytes Labs, Pieter Arntz. Published 1 Oct 2026.
- URL: https://www.malwarebytes.com/blog/privacy/2026/10/pentagon-breach-exposes-social-security-numbers-and-military-records-of-millions
- Headline (verbatim): "Pentagon breach exposes Social Security numbers and military records of millions"
- What happened: Attackers exploited a flaw in an unnamed file-sharing system and had access from Oct 2025 to Jul 2026. They reached unencrypted personal data (SSNs, dates of birth, race, service details) at the Defense Manpower Data Center.
- Numbers: 2.76 million living people plus 294,000 deceased.
- Map marker: USA.
- Why it matters to devs: unencrypted personal data sat on a file-sharing server, and attackers had nine months of access before anyone noticed.
— [Malwarebytes](https://www.malwarebytes.com/blog/privacy/2026/10/pentagon-breach-exposes-social-security-numbers-and-military-records-of-millions)

**12. GMO Onamae.com Desktop Cloud hacked, up to 26,739 servers affected. SEARCH-ONLY**
- Outlet: Mezha.net (aggregator). Author and date not verified. Search-result title: "Japan's Onamae Desktop Cloud hacked, up to 26,739 servers affected".
- URL: https://mezha.net/eng/news/mezha-cb4161f4bef2d1902df09bf9_japan-s_onamae_desktop/
- What happened: On 20 Oct, GMO Internet confirmed that an outside party had planted malware on some customer servers of its VPS service, which is used for automated FX trading. Staged shutdowns began on 21 Oct. SecurityToday confirms "up to 26,739 servers potentially affected; confirmed 20 Oct; staged shutdowns from 21 Oct" (VERIFIED fetch).
- Number: up to 26,739 servers. This is an upper bound, not a confirmed infection count.
- Map marker: Japan.
- Why it matters to devs: a breach at the hosting provider means every customer's server is suspect.
— [SecurityToday](https://www.securitytoday.de/en/2026/10/22/black-october-many-attacks-had-been-running-for-months/); [Mezha](https://mezha.net/eng/news/mezha-cb4161f4bef2d1902df09bf9_japan-s_onamae_desktop/) (SEARCH-ONLY)

**Brazil context stat. [BRAZIL] VERIFIED**
- Outlet and author: CNN Brasil, Vitória Gomez. Published 21 Oct 2026, 16:12.
- URL: https://www.cnnbrasil.com.br/economia/money/tecnologia/quase-500-mil-ataques-hackers-brasil-e-o-principal-alvo-na-america-latina/
- Headline (verbatim): "Quase 500 mil ataques hackers: Brasil é o principal alvo na América Latina"
- Numbers: According to NETSCOUT, Brazil had 487,000 DDoS attacks in H1 2026, out of 1.1 million in Latin America and more than 9.1 million worldwide. That is up 3.56% from the previous half. The average attack lasted 59.31 minutes. Wireless telecom was the most-hit sector, with more than 141,000 attacks.
- Map marker: Brazil.
- Why it matters to devs: Brazil is Latin America's number one DDoS target, so plan for rate limiting and a CDN.
— [CNN Brasil](https://www.cnnbrasil.com.br/economia/money/tecnologia/quase-500-mil-ataques-hackers-brasil-e-o-principal-alvo-na-america-latina/); same NETSCOUT data in [TI Inside, 19 Oct](https://tiinside.com.br/19/10/2026/brasil-registra-mais-de-487-mil-ataques-ddos-no-primeiro-semestre-de-2026/) (SEARCH-ONLY)

**Bench (shorter mentions, mostly SEARCH-ONLY or only from SecurityToday's list):**
- **Microsoft October 2026 Patch Tuesday.** BleepingComputer title (SEARCH-ONLY): "Microsoft October 2026 Patch Tuesday fixes 1,411 flaws, 3 zero-days". Senserva counts 1,771 CVEs, and one search summary says only one zero-day was actively exploited (Windows Shell CVE-2026-96951). The sources conflict, so do not use these numbers without opening the page. — [BleepingComputer](https://www.bleepingcomputer.com/news/microsoft/microsoft-october-2026-patch-tuesday-fixes-1-411-flaws-3-zero-days/)
- **Citrix NetScaler zero-days.** CISA alert dated 27 Sep 2026: "Critical Zero-Day Vulnerabilities Exploited in Citrix NetScaler ADC, Gateway". SEARCH-ONLY. — [CISA](https://www.cisa.gov/news-events/alerts/2026/09/27/critical-zero-day-vulnerabilities-exploited-citrix-netscaler-adc-gateway)
- **FortiMail zero-day CVE-2026-104286 (CVSS 9.8).** Disclosed 1 Oct and added to KEV mid-October. Source is an aggregator, SEARCH-ONLY. — [tech-insider](https://tech-insider.org/fortimail-zero-day-cve-2026-104286-cisa-kev-2026/)
- **Arista VeloCloud Orchestrator CVE-2026-114625 (CVSS 9.9 SQLi).** Reportedly added to KEV on 23 Oct. This appeared only in a search summary and is UNVERIFIED.
- **Tor exit relays intercepting SSH.** 333 relays (about 10% of exits) were used from 2 Oct, redirecting traffic to 12 interception servers, and were shut down by 5 Oct. — [SecurityToday](https://www.securitytoday.de/en/2026/10/22/black-october-many-attacks-had-been-running-for-months/)
- **OVHcloud CLI.** Versions 0.11.0–0.15.0 were backdoored and available on 19 Oct from 14:47 to 16:21. Railway env vars were possibly accessed and some decrypted on 21 Oct, and deployments were paused. — [SecurityToday](https://www.securitytoday.de/en/2026/10/22/black-october-many-attacks-had-been-running-for-months/)
- **UpdraftCentral (WordPress).** About 400,000 vulnerable sites; Patchstack counted 99 backdoor names; attacks over the 17–18 Oct weekend. — [SecurityToday](https://www.securitytoday.de/en/2026/10/22/black-october-many-attacks-had-been-running-for-months/)
- **SafePay ransomware.** At least 600 victims, cumulative since Aug 2024. A joint advisory was issued on 20 Oct. — [SecurityToday](https://www.securitytoday.de/en/2026/10/22/black-october-many-attacks-had-been-running-for-months/); [Forças de Defesa](https://www.forte.jor.br/2026/10/22/black-october-falhas-criticas-e-vazamentos-mobilizam-empresas-e-autoridades-de-ciberseguranca/)
- **eMudhra (India certificate authority).** Private keys for 8 intermediate certificates were exposed. — [Forças de Defesa](https://www.forte.jor.br/2026/10/22/black-october-falhas-criticas-e-vazamentos-mobilizam-empresas-e-autoridades-de-ciberseguranca/)
- **Nikkei.** 1.83 million records exposed through stolen cloud credentials, disclosed 16 Oct; this was its third breach in a month. The source is the Rescana blog, SEARCH-ONLY. — [Rescana](https://www.rescana.com/post/nikkei-inc-cloud-data-breach-analysis-credential-compromise-exposes-1-83-million-records-in-october-2026)
- **[BRAZIL] Cuiabá city hall website.** Taken offline preventively after a possible attack linked to PHP2Shell. This is excluded from scope because it is PHP2Shell, but it is a Brazilian hook for the other researcher. SEARCH-ONLY. — [Repórter MT](https://www.reportermt.com/cidades/site-da-prefeitura-de-cuiaba-fica-fora-do-ar-apos-possivel-ataque-hacker/245579)

### Inferences
- **Best hook, AI angle:** Cairn ("an AI hacked 100+ companies for about $50 each"). Use "100+" as the safe number. The $50 and $5,000 figures are second-hand and come with a caveat from Norforge itself.
- **Best for a developer audience:** LiteLLM (pip/Docker, AI keys stolen) and Zeabur (env vars leaked, platform shut down). Both map directly onto a Brazilian developer's daily stack.
- **Best Brazil card:** BRB/TJBA, with R$ 53.1 million, 520 Pix transfers and about 4 hours. It is concrete and visual. SLIM SPIDER is a good second Brazil card, but it has no confirmed losses, and the intrusion was in March even though the report came out in October.
- **Map markers available from the sources:**
  - Japan: Capcom (Osaka police), GMO
  - Netherlands and USA: Ahold Delhaize
  - California: ETS
  - USA: Pentagon
  - Brazil: Brasília and Bahia (BRB/TJBA), plus Brazil generally for SLIM SPIDER and the DDoS stat
  - Cairn, LiteLLM, Ivanti and Palo Alto have no location in the sources.
- **Health/hospital ransomware:** I found no major hospital case in this window. Palo Alto/Qilin is the closest, since it lists healthcare among the targeted sectors.

### Gaps
- I found no record-breaking DDoS in this window. The record is still 31.4 Tbps (Aisuru, late 2025, BleepingComputer/The Hacker News), which is outside the window.
- I found no confirmed telecom, cloud or CDN outage caused by an attack in this window, apart from the GMO, Railway and Ahold service shutdowns.
- I found no October 2026 ransomware attack on a big Brazilian company in Tecnoblog or g1 searches.
- The CNBC, Axios, exchange4media and Cybernews pages returned 403, so their headlines are search-result titles only.
- The Reuters original on Cairn was not opened. Claims that the attacker used DeepSeek or Claude Code appear only in one secondary source and are UNVERIFIED.
- I found no exact country for Zeabur in the sources I opened.

## Any article counting attacks in a time window, or using the term "Black October"?

### Takeaway
Yes, "Black October" is widely used, from mainstream (CNBC, Axios, Yahoo Finance video) to Brazilian outlets (Forças de Defesa, judit.io). It is framed as "the worst 48 hours in cybersecurity history" (19–22 Oct). The term traces to a viral X post by @AISafetyMemes on 22 Oct. No outlet I opened gives a hard count of the form "N attacks in M hours". SecurityToday lists about 23 incidents but stresses that the surge was in disclosures, and that many attacks had been running for months.

### Cited Findings
- SecurityToday.de, Alec Chizhik, 22 Oct 2026, headline "Black October: Many attacks had been running for months". It credits the AISafetyMemes X account, whose 22 Oct 03:42 UTC post called the previous 48 hours the worst in cybersecurity history and named it "Black October". The article does not establish that this account coined the term. It gives no total count, says the surge was mainly in disclosures between 19 and 22 Oct, and lists about 23 incidents, from ETS to Zeabur, LiteLLM, OVHcloud CLI, Tor relays and Ahold Delhaize. — [SecurityToday](https://www.securitytoday.de/en/2026/10/22/black-october-many-attacks-had-been-running-for-months/)
- Forças de Defesa (forte.jor.br), Redação, 22 Oct 2026, headline "'Black October': falhas críticas e vazamentos mobilizam empresas e autoridades de cibersegurança". It gives no overall count and notes that the "Black October" label does not appear as a conclusion in official alerts. It mentions no Brazilian incidents. — [Forças de Defesa](https://www.forte.jor.br/2026/10/22/black-october-falhas-criticas-e-vazamentos-mobilizam-empresas-e-autoridades-de-ciberseguranca/)
- CNBC, 23 Oct 2026, title "AI's 'Black October': Critical PHP flaws set off global security scramble". SEARCH-ONLY (403). — [CNBC](https://www.cnbc.com/2026/10/23/php-vulnerabilities-ai-cybersecurity.html)
- Axios, 22 Oct 2026, title "Black October: why bugs discovered by OpenAI tech are creating a cyber emergency". SEARCH-ONLY (403). — [Axios](https://www.axios.com/2026/10/22/php-vulnerability-security-update-websites)
- Yahoo Finance video, title "Black October: Widespread AI cyberattacks are sounding alarms around the world". SEARCH-ONLY, date not verified. — [Yahoo Finance](https://finance.yahoo.com/video/black-october-widespread-ai-cyberattacks-are-sounding-alarms-around-the-world-145059067.html)
- Exchange4media, title "'Black October' 2026: Is the Internet Under Attack as AI Hacking Sparks Global Fears?". SEARCH-ONLY (403). — [exchange4media](https://www.exchange4media.com/marketing-news/black-october-2026-is-the-internet-under-attack-as-ai-hacking-sparks-global-fears-159427.html)
- Root-Nation, title "Analysts Report an Unprecedented Wave of Cyberattacks". Its URL slug is "most-serious-48-hours-in-cybersecurity-history". SEARCH-ONLY. — [Root-Nation](https://root-nation.com/en/news-en/it-news-en/en-most-serious-48-hours-in-cybersecurity-history)
- Brazilian explainer: judit.io, "Black October: como proteger seus sistemas e credenciais". SEARCH-ONLY. — [judit.io](https://judit.io/blog/black-october-onda-global-de-ataques-o-que-revisar/)
- Other time-window stats:
  - Rapid7 reports an average of 3 days between disclosure and exploitation of severe vulnerabilities in Q3, and finds that 8% of threat reports cite AI as an operational component of attacks. — [SecurityToday](https://www.securitytoday.de/en/2026/10/22/black-october-many-attacks-had-been-running-for-months/)
  - Konbriefing's October 2026 tracker counts 34 affected countries, with the USA at 33 incidents and Germany at 22. SEARCH-ONLY and possibly incomplete. — [Konbriefing](https://konbriefing.com/en-topics/cyber-attacks.html)

### Inferences
- A safe on-screen line would be "48 horas que a internet chamou de 'Black October'", meaning "the 48 hours the internet called 'Black October'", credited to an X post or to CNBC/Axios. Avoid a precise "N ataques" number, because no verified source gives one.
- SecurityToday's list of about 23 items can support a visual "wall of incidents" montage.

### Gaps
- No verified article gives an "N attacks in M weeks" count for October 2026.
- I could not confirm who first coined "Black October", only that @AISafetyMemes popularized it on 22 Oct.
