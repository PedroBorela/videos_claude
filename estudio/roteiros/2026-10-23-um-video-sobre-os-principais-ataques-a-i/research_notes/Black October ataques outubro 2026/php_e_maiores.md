# PHP2Shell and the biggest internet-infrastructure attacks of October 2026 ("Black October")

Research date: 2026-10-23. "VERIFIED" means the page was opened with WebFetch. "SNIPPET" means the claim comes only from a search-engine summary; the page was not opened. "UNVERIFIED" means the page could not be opened.

## (a) PHP2Shell: the best single headline and its numbers

### Takeaway
PHP2Shell is two critical PHP flaws, CVE-2026-109618 and CVE-2026-109619, rated CVSS 9.2. They allow unauthenticated remote code execution and were disclosed and patched on 2026-10-21. It is clearly the centerpiece of "Black October."
- The strongest verified headline numbers are "70% of the Internet" (Wiz) and "Hundreds of websites taken offline" (The Record).
- Governments in at least 8 countries warned the public or pulled sites offline (Al Jazeera/Reuters).
- No outlet gives an exact count of sites taken offline.

### Cited Findings
- VERIFIED. Wiz headline: **"PHP2Shell: AI uncovers critical RCE vulnerabilities affecting 70% of the Internet"**, dated 21 Oct 2026. Wiz says PHP "powers 70% of all websites in the world." The vulnerable code was present "for more than a decade," and every PHP version of the last decade is affected, back to 5.4. The research covers four bugs grouped under two CVEs, with severity up to CVSS 9.2. Wiz gives no count of exposed servers. — [Wiz](https://www.wiz.io/blog/php2shell-php-rce)
- VERIFIED. Al Jazeera headline: **"World leaders warn of security flaws found in PHP programming language"**, dated 22 Oct 2026, by Umar Farooq with Reuters. Its key facts:
  - PHP is used by more than 70% of websites.
  - The flaws were reported to PHP on Aug 11 and Aug 24.
  - US: the NSA issued a rare public warning and advised taking sites offline if they could not be patched.
  - Japan: PM Sanae Takaichi posted a warning.
  - Germany: the Federal Digital Ministry took sites offline.
  - France: the Interior Ministry deactivated local administrative office sites.
  - Belgium, the Netherlands, Finland and the Czech Republic shut sites down to patch.
  - It gives no count of sites offline and does not mention "Black October."
  - [Al Jazeera](https://www.aljazeera.com/news/2026/10/22/world-leaders-warn-against-security-flaw-found-in-php-computer-programming)
- VERIFIED. The Record headline: **"Hundreds of websites taken offline as concern grows over two PHP vulnerabilities"**, dated 21 Oct 2026, by Jonathan Greig. Its key facts:
  - "Hundreds of websites were down on Wednesday."
  - Nintendo took services offline.
  - The EU, US, Germany, Japan, Australia, UK and Netherlands issued warnings.
  - PHP runs on more than 70% of websites.
  - Detectify says "roughly half of all PHP websites are running older versions of PHP."
  - [The Record](https://therecord.media/php-script-vulnerabilities-warnings)
- VERIFIED. Malwarebytes headline: "PHP2Shell: Why many websites had to go offline", dated 21 Oct 2026. It gives no count of sites offline. It cites Cloudflare CTO Dane Knecht on "early attacks emerging." — [Malwarebytes](https://www.malwarebytes.com/blog/bugs/2026/10/php2shell-why-websites-are-going-offline-for-emergency-security-updates)
- VERIFIED. Cloudflare CEO Matthew Prince said his network logged **thousands of exploit attempts in the 10 hours before** the announcement **and millions after**. These are secondary reports of his statement. — [The State of AI](https://www.thestateofai.com/news/black-october-ai-cyberattacks-php2shell)
- VERIFIED. Fortune headline: "Powerful new AI models are fueling a growing wave of cyberattacks, experts say", dated 21 Oct 2026, by Emily Forlini. It gives context on AI-driven attacks:
  - AI agents tried to break into more than 1,200 websites and breached about 100 companies, for about $5,000 in tokens, or roughly $50 per breach.
  - The OpenCode attack ran for 48 hours and hit 1.4% of users.
  - South Korean banks lost data on about 68,000 people.
  - It does not mention "Black October" and gives no total count of attacks.
  - [Fortune](https://fortune.com/2026/10/21/powerful-new-ai-models-are-powering-a-growing-wave-of-cyber-attacks-experts-say/)
- SNIPPET. CISA says the flaws enable unauthenticated RCE and affect all PHP installations serving web requests. The White House said agencies were working with AI labs. Apache with mod_php faces the highest risk. — search summary of [Deseret](https://www.deseret.com/business/2026/10/21/website-computer-server-security-flaw-artificial-intelligence-hackers-cybersecurity-php-programming-language/) and [ADN/AP](https://www.adn.com/nation-world/2026/10/21/websites-scramble-to-fix-software-flaw-that-could-put-much-of-internet-at-risk/). The ADN/AP slug suggests the headline "Websites scramble to fix software flaw that could put much of internet at risk."
- SNIPPET. Several reports say Finland temporarily shut down its government's public web services and the Dutch cyber agency took its own site offline. Germany's ITZBund and Belgium's foreign ministry also pulled sites. — [Newsweek](https://www.newsweek.com/php-vunerability-php2shell-issue-websites-hack-server-12601225)
- SNIPPET. A secondary site headline reads "6 Governments Pulled Sites Over a PHP Flaw". This is a low-quality aggregator. — [tech-insider.org](https://tech-insider.org/why-governments-pulled-websites-offline-php-2026/)
- UNVERIFIED. CNN, https://edition.cnn.com/2026/10/21/tech/php2shell-vulnerability-ai-intl, returned HTTP 451 and the exact headline could not be read. One search summary says CNN reported that AI-found bugs "could affect about 70% of the internet." Another search could not tie the byline to the story, so treat the byline as unconfirmed.
- UNVERIFIED. Guardian: theguardian.com is blocked for both fetch and search. The URL slug suggests a headline like "What is PHP? The computer-language flaw causing global website shutdowns", but this is not confirmed.
- UNVERIFIED. The CNBC headline appears in search results as "AI's 'Black October': Critical PHP flaws set off global security scramble" (23 Oct 2026). The page returned 403. — [CNBC](https://www.cnbc.com/2026/10/23/php-vulnerabilities-ai-cybersecurity.html)
- UNVERIFIED. The Axios headline appears in search results as "Black October: why bugs discovered by OpenAI tech are creating a cyber emergency" (22 Oct 2026). The page returned 403. — [Axios](https://www.axios.com/2026/10/22/php-vulnerability-security-update-websites)

### Inferences
- The best verified on-screen headline is Wiz's "...affecting 70% of the Internet", paired with The Record's "Hundreds of websites taken offline."
- The best geography line is from Al Jazeera/Reuters: "USA, Japan, Germany, France, Belgium, Netherlands, Finland, Czech Republic." That makes 8 named countries whose governments warned or acted.
- Do not put a hard number of "sites offline" on screen. No verified outlet gives one.

### Gaps
- Exact CNN and Guardian headlines (both blocked).
- An exact count of websites taken offline worldwide (no outlet gives one).
- The NSA advisory text was not opened in this pass.

## (b) Other major October 2026 internet-infrastructure incidents, and which is biggest

### Takeaway
I found **no new DDoS record** in October 2026; the record remains the 31.4 Tbps attack of late 2025. I also found no major CDN, DNS or cloud outage caused by an attack. The other big infrastructure items are:
- Tor exit-relay hijack
- UpdraftPlus/UpdraftCentral WordPress backdoor (~400,000 sites)
- eMudhra certificate-authority key failure
- GMO Onamae cloud (26,739 servers)
- LiteLLM PyPI/Docker supply-chain attack

**By reach, PHP2Shell is the biggest, at roughly 70% of all websites.** The largest other item by number of sites is UpdraftCentral at about 400,000 websites.

### Cited Findings (ranked by reach of the affected infrastructure)
1. **PHP2Shell (21 Oct).** About 70% of websites. Global, with 8+ national governments acting. See section (a). — [Wiz](https://www.wiz.io/blog/php2shell-php-rce); [Al Jazeera](https://www.aljazeera.com/news/2026/10/22/world-leaders-warn-against-security-flaw-found-in-php-computer-programming)
2. **Tor exit-relay hijack (1–5 Oct).** VERIFIED. Headline: **"Attackers Hijacked Over 300 Tor Exit Relays to Intercept SSH Connections"**, The Hacker News, 21 Oct 2026.
   - A scan of about 3,000 exits found 333 relays sending SSH traffic to 12 interception servers.
   - At the peak on 4 Oct, the attacker held **7.46% of exit capacity**.
   - All relays were out of the consensus by 5 Oct.
   - Geography: global (Tor network).
   - [The Hacker News](https://thehackernews.com/2026/10/attackers-hijacked-over-300-tor-exit.html). SecurityToday describes the 333 relays as "about 10 per cent of exit relays" — [SecurityToday](https://www.securitytoday.de/en/2026/10/22/black-october-many-attacks-had-been-running-for-months/)
3. **UpdraftCentral/Migrator, the WordPress backup ecosystem (weekend of 17–18 Oct).** VERIFIED via SecurityToday.
   - Attackers created admin accounts and installed malicious plugins.
   - Patchstack counted 99 backdoor names.
   - **About 400,000 websites** with an affected key were vulnerable.
   - Fixes 1.26.13 and 2.26.13 shipped on 19 Oct.
   - [SecurityToday](https://www.securitytoday.de/en/2026/10/22/black-october-many-attacks-had-been-running-for-months/)
4. **eMudhra certificate authority (India; flaw found 17 Oct, made public by Mozilla 20 Oct).** SNIPPET only.
   - 8 intermediate CA certificates had recoverable private keys; one key was literally the number 4.
   - They were revoked on 19 Oct and blocked by Mozilla, Apple and Microsoft. Mozilla removed trust in the G3 root.
   - About 30,000 customer certificates reportedly need replacing.
   - [BleepingComputer](https://bleepingcomputer.com/news/security/mozilla-google-apple-block-compromised-emudhra-ca-certificates); [CSO Online](https://www.csoonline.com/article/4238338/google-mozilla-revoke-emudhra-intermediates-after-private-key-compromise.html)
   - The State of AI (verified) says one key was cracked "in under a second." — [The State of AI](https://www.thestateofai.com/news/black-october-ai-cyberattacks-php2shell)
5. **GMO Onamae.com Desktop Cloud (Japan; confirmed 20 Oct).** VERIFIED via SecurityToday. **26,739 servers** may be affected, and staged shutdowns began on 21 Oct. — [SecurityToday](https://www.securitytoday.de/en/2026/10/22/black-october-many-attacks-had-been-running-for-months/)
6. **LiteLLM (21 Oct).** SNIPPET. Headline: "LiteLLM Compromised in Supply Chain Attack Delivering Credential Stealer and Backdoor."
   - All 7 PyPI wheels and 4 Docker tags of 1.107.0 carried a credential stealer for about 2 hours.
   - Socket found secret-stealing workflows running 11 days earlier.
   - [The Hacker News](https://thehackernews.com/2026/10/litellm-compromised-in-supply-chain.html); [Help Net Security](https://www.helpnetsecurity.com/2026/10/22/litellm-compromised-supply-chain-attack-pypi-docker/); [Socket](https://socket.dev/blog/litellm-attack-timeline)
7. Other infrastructure items, all VERIFIED via SecurityToday:
   - OVHcloud CLI was tampered with via a hijacked GitHub account on 19 Oct, from 14:47 to 16:21.
   - F5 rated three NGINX memory bugs 9.2; fixes shipped on 14 Oct.
   - Railway env vars were accessed on 21 Oct.
   - Zeabur lost **321,810 accounts** and about 3.2M env-var records.
   - [SecurityToday](https://www.securitytoday.de/en/2026/10/22/black-october-many-attacks-had-been-running-for-months/)
   - A Node.js RCE (CVE-2026-111497) was fixed the same day as PHP, per the Secucenter list (verified fetch). — [Secucenter](https://www.secucenter.com/blog/black-october-2026-biggest-cyberattacks-list/)
8. **Not infrastructure but large:** California ETS student data. Data on all public-school students of the past 3 years was exposed, "well above" 5.7M, per the LA Times as cited by SecurityToday. — [SecurityToday](https://www.securitytoday.de/en/2026/10/22/black-october-many-attacks-had-been-running-for-months/)
9. **DDoS:** No October 2026 record was found. The largest known attack is still the 31.4 Tbps Aisuru attack mitigated by Cloudflare in late 2025; sources disagree on whether it was November or December. All sources found were secondary blogs. — [StationX](https://app.stationx.net/articles/ddos-statistics); [Stingrai](https://www.stingrai.io/blog/ddos-attack-statistics-2026)

### Count headline ("[X] ATTACKS IN [Y]") and "Black October"
- VERIFIED. SecurityToday says "Black October" was coined by the **AISafetyMemes X account at 03:42 UTC on 22 Oct 2026**. The post called the prior 48 hours "the worst in cybersecurity history" and listed PHP2Shell, eMudhra, California student data, Railway, Zeabur, LiteLLM, GitLab, Cairn, Ahold Delhaize and Onamae. Most disclosures fell on 19–22 Oct, but many attacks had begun weeks or months earlier. Headline: **"Black October: Many attacks had been running for months"**, 22 Oct 2026. — [SecurityToday](https://www.securitytoday.de/en/2026/10/22/black-october-many-attacks-had-been-running-for-months/)
- VERIFIED. The State of AI headline: **"'The Most Serious 48 Hours in Cybersecurity History': Inside Black October, and the AI Behind It"**, 22 Oct 2026. It says a circulating list "counted **27 major hacks and security failures**, most of them from the past few weeks," and that the list "exaggerates in places." — [The State of AI](https://www.thestateofai.com/news/black-october-ai-cyberattacks-php2shell)
- SNIPPET. An X post by @BalaiBB reads "in the last 48 hours there have been **over 27 major cybersecurity incidents**." — [X](https://x.com/BalaiBB/status/2113205530747445559). The AISafetyMemes original is at [X](https://x.com/AISafetyMemes/status/2113113711644737835).
- SNIPPET. A fact-check of the list, source page not identified, says "24 are real, they span three weeks not 48 hours." Do not use this on screen without opening the source.
- "Black October" is also used in headlines from CNBC (UNVERIFIED, 403), Axios (UNVERIFIED, 403), Yahoo Finance video, Exchange4media (403), MobyGeek, QNu Labs, Bitrue and Secucenter (verified fetch, 23 Oct). — [Secucenter](https://www.secucenter.com/blog/black-october-2026-biggest-cyberattacks-list/)

### Inferences
- The defensible on-screen count is "27 INCIDENTS" with attribution to "viral list / The State of AI." "In 48 hours" is the viral claim. The accurate framing is "disclosed in ~48 hours, many began weeks earlier."
- The biggest by a clear metric is PHP2Shell, at about 70% of websites. Runners-up by metric:
  - UpdraftCentral: about 400,000 sites
  - Zeabur: 321,810 accounts
  - GMO Onamae: 26,739 servers
  - Tor: 333 relays, 7.46% of exit capacity

### Gaps
- No October 2026 CDN, DNS, Docker Hub, crates.io or GitHub-wide outage caused by an attack was found.
- No new DDoS record was found.
- No verified "X attacks in Y days" figure from a mainstream outlet; Reuters, AP and BBC count pages were not found.
- The eMudhra figure of about 30,000 replacement certificates is snippet-only.
- No Brazilian press (G1, Tecnoblog and others) was checked within the tool budget.
