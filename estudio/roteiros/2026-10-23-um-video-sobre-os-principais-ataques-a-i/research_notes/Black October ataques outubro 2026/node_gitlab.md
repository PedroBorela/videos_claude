# Node.js / npm and GitLab: security incidents in October 2026

Research date: 2026-10-23. "VERIFIED" means the page was opened with WebFetch and the facts below were read from it. "UNVERIFIED" means the headline/URL came from search results only; the page returned 403 or was not opened.

## Node.js / npm: what happened in October 2026, and who reported it first?

### Takeaway
There are two distinct October 2026 Node.js-ecosystem stories:
1. **npm supply-chain attack (Oct 8): the Tensorlake SDK was compromised.** The malicious `tensorlake@0.5.144` carried the ChainDrop / Shai-Hulud credential-stealing worm, with a "hostage token" that wipes the machine if the stolen GitHub token is revoked. Socket's scanner flagged it about 11 minutes after it was published, and StepSecurity published an analysis the same day.
2. **Node.js core security release (Oct 21): 10 CVEs fixed in 22.x, 24.x and 26.x.** The headline bug is a Brotli decoder out-of-bounds write that permits RCE (CVE-2026-111497), found by OpenAI Codex Security. The same release also blocks compromised eMudhra CA keys.

Of the two, the Oct 21 core release is the one that ties into the "Black October" narrative (AI-found bugs, same day as the PHP patches). Tensorlake is the more visual "attack" story.

### Cited Findings

**A. Tensorlake npm compromise (Oct 7–8, 2026)**

Headline candidates, ranked:
1. **The Register, VERIFIED.** "Shai-Hulud worm makes jump to AI infrastructure with Tensorlake compromise". Brandon Vigliarolo, Thu 8 Oct 2026, 17:54 UTC. https://www.theregister.com/security/2026/10/08/shai-hulud-worm-makes-jump-to-ai-infrastructure-with-tensorlake-compromise/5302054 — [The Register](https://www.theregister.com/security/2026/10/08/shai-hulud-worm-makes-jump-to-ai-infrastructure-with-tensorlake-compromise/5302054)
2. **StepSecurity (primary research), VERIFIED.** "Tensorlake npm Package Compromised: A Worm With a Hostage Token That Wipes Your Machine If You Revoke It". Ashish Kurmi, October 8, 2026. https://www.stepsecurity.io/blog/tensorlake-npm-compromised-hostage-token-worm — [StepSecurity](https://www.stepsecurity.io/blog/tensorlake-npm-compromised-hostage-token-worm)
3. **The Hacker News, UNVERIFIED (403).** "Tensorlake npm Package Compromised to Deliver Shai-Hulud Credential-Stealing Worm". https://thehackernews.com/2026/10/tensorlake-npm-package-compromised-to.html. Author and exact date not confirmed.
4. **Also in search results, not opened:**
   - Socket, "TensorLake npm SDK Compromised in ChainDrop Shai-Hulud Credential-Stealing Attack": https://socket.dev/blog/tensorlake-compromise (403)
   - Aikido, "tensorlake NPM package compromised with Shai Hulud worm": https://www.aikido.dev/blog/tensorlake-npm-package-compromised

Facts:
- **What happened:** The malicious version is `tensorlake@0.5.144`, the npm SDK for Tensorlake's AI agent infrastructure. It has about 12,000 weekly downloads, and the GitHub repo has more than 1,000 stars. — [The Register](https://www.theregister.com/security/2026/10/08/shai-hulud-worm-makes-jump-to-ai-infrastructure-with-tensorlake-compromise/5302054)
- **Timeline (UTC):**
  - Oct 7, 01:20: the first malicious commit landed on `main` under a maintainer's name. Seven more commits followed, none through a pull request, including one that added a preinstall hook.
  - Oct 8, 01:12: the release workflow published 0.5.144 with a valid provenance attestation.

  — [StepSecurity](https://www.stepsecurity.io/blog/tensorlake-npm-compromised-hostage-token-worm)
- **Who reported first:** The Register says multiple researchers reported it, naming Socket and SafeDep, and credits Socket's engine with flagging the version 11 minutes after publication. It does not say definitively who was first. — [The Register](https://www.theregister.com/security/2026/10/08/shai-hulud-worm-makes-jump-to-ai-infrastructure-with-tensorlake-compromise/5302054)
  - StepSecurity's AI Package Analyst flagged it independently and opened GitHub issue #1014 for the maintainers. — [StepSecurity](https://www.stepsecurity.io/blog/tensorlake-npm-compromised-hostage-token-worm)
  - Per search snippets of Socket's post (UNVERIFIED): published 01:12:07 UTC, flagged 01:23:10 UTC.
- **What it steals:**
  - GitHub and npm tokens, cloud keys, Kubernetes and Vault secrets, SSH keys, saved browser logins.
  - Config files for AI tools such as Claude, Cursor and Windsurf.
  - Data is encrypted and sent to a public GitHub repo the malware creates in the victim's account, or to `iseekaigogo.com`.

  — [StepSecurity](https://www.stepsecurity.io/blog/tensorlake-npm-compromised-hostage-token-worm)
- **Hostage-token wipe:** The malware installs a `gh-token-monitor` service that checks the stolen GitHub token every 60 seconds, for up to 24 hours. If the token is revoked, it runs `rm -rf ~/` on Linux and macOS, or deletes the user profile via PowerShell on Windows. — [StepSecurity](https://www.stepsecurity.io/blog/tensorlake-npm-compromised-hostage-token-worm)
- **Worm behavior:**
  - With a stolen npm token, it republishes the victim's packages with the worm added.
  - With a stolen GitHub token, it commits `.claude` and `.vscode` files to the victim's repos under the fake author `claude@users.noreply.github.com`.
  - The repo description it creates reads "Shai-Hulud: Here We Go Again".

  — [StepSecurity](https://www.stepsecurity.io/blog/tensorlake-npm-compromised-hostage-token-worm)
- **Lineage and response:** The Register says the malware resembles the "ChainDrop" Shai-Hulud variant used in August against keyv and flat-cache. npm removed 0.5.144, and Tensorlake released 0.5.145. — [The Register](https://www.theregister.com/security/2026/10/08/shai-hulud-worm-makes-jump-to-ai-infrastructure-with-tensorlake-compromise/5302054)
- **Attribution and geography:** Neither StepSecurity nor The Register names a threat actor or a location. — [StepSecurity](https://www.stepsecurity.io/blog/tensorlake-npm-compromised-hostage-token-worm); [The Register](https://www.theregister.com/security/2026/10/08/shai-hulud-worm-makes-jump-to-ai-infrastructure-with-tensorlake-compromise/5302054)
- **Defensive advice (StepSecurity):**
  1. Check lockfiles for `tensorlake@0.5.144`.
  2. Pin to 0.5.143, delete `node_modules`, clear the npm cache, and consider `ignore-scripts=true` in `.npmrc`.
  3. Stop and remove `gh-token-monitor` **before** revoking tokens.
  4. Rotate npm, cloud, SSH, Kubernetes, Vault, `.env` and AI-tool keys and browser passwords.
  5. Hunt for unexpected `.claude` and `.vscode` files.
  6. Reinstall the machine if you cannot be sure it is clean.

  — [StepSecurity](https://www.stepsecurity.io/blog/tensorlake-npm-compromised-hostage-token-worm)
  - The Register adds two points: isolate SDK installs from machines that hold deployment secrets, and rebuild affected systems before restoring access to secrets. — [The Register](https://www.theregister.com/security/2026/10/08/shai-hulud-worm-makes-jump-to-ai-infrastructure-with-tensorlake-compromise/5302054)
- **Campaign context (UNVERIFIED secondary sources, from search snippets only):**
  - brco.dev lists another October hit, `@subql/common` 5.8.3 on Oct 5, and says npm v12 disabled install scripts by default on July 8, 2026. — [brco.dev](https://brco.dev/insights/updates/npm-supply-chain-attacks-2026/)
  - Singapore CSA advisory AD-2026-009 says ChainDrop compromised more than 1,300 package versions, with about 2 billion monthly downloads. That figure is campaign-wide and mostly from August, not October. — [CSA Singapore](https://www.csa.gov.sg/alerts-and-advisories/advisories/ad-2026-009/)

**B. Node.js core security release (Oct 21, 2026)**

Headline candidates, ranked:
1. **Official, VERIFIED.** "Wednesday, October 21, 2026 Security Releases". The Node.js Project, Oct 21, 2026. https://nodejs.org/en/blog/vulnerability/october-2026-security-releases — [nodejs.org](https://nodejs.org/en/blog/vulnerability/october-2026-security-releases)
2. **The Hacker News, UNVERIFIED (403).** "Node.js Brotli Decoder Bug Could Allow Remote Code Execution in All Supported Versions". https://thehackernews.com/2026/10/nodejs-brotli-decoder-bug-could-allow.html
3. **The Hacker News, UNVERIFIED (search title only).** Follow-up: "Researchers Demonstrate Node2Shell RCE Exploit on Node.js Build Using Crafted Brotli Data". https://thehackernews.com/2026/10/researchers-demonstrate-node2shell-rce.html. Per search snippets: a PoC published Oct 22 worked only on a weakened build, and Imperva later got code execution on the official Node.js 24.22.0 linux-arm64 image. No in-the-wild exploitation as of Oct 22.

Facts:
- **Patched versions:** v22.23.4, v24.22.1 and v26.12.1. The release fixes 10 CVEs: 4 High, 3 Medium and 3 Low. — [nodejs.org](https://nodejs.org/en/blog/vulnerability/october-2026-security-releases)
- **High-severity CVEs:**
  - CVE-2026-111497: "Node.js Brotli decoder out-of-bounds write permits remote code execution". Affects 26.x, 24.x and 22.x. Reported by OpenAI Codex Security (Khai Tran and Sylvie Mayer).
  - CVE-2026-105482: dns.resolve truncates names that contain a NUL character.
  - CVE-2026-105483: TLS hostname bypass with fullwidth-digit IPs. A regression of the CVE-2026-48618 fix.
  - CVE-2026-106069: TLS hostname bypass when a host loosely resolves to an IP.

  — [nodejs.org](https://nodejs.org/en/blog/vulnerability/october-2026-security-releases)
- **Dependency updates:** c-ares, ca-cert ("eMudhra Intermediate CA Compromise"), OpenSSL, SQLite and Undici. EOL versions (20.x and earlier) are always affected, so the advice is to move to a supported line. — [nodejs.org](https://nodejs.org/en/blog/vulnerability/october-2026-security-releases)
- **Geography: UNVERIFIED.** eMudhra is described in search snippets as an Indian certificate authority. The Hacker News headline "Eight eMudhra CA Keys Compromised, Triggering Emergency Fixes Across Browsers and Software" (https://thehackernews.com/2026/10/eight-emudhra-ca-keys-compromised.html) was not opened. If confirmed, India would be the only map marker for the Node.js story.

### Inferences
- For a short video, the **Tensorlake hostage-token worm** gives the best visual hook (it wipes your machine if you revoke the token). The **Node.js Brotli RCE found by an AI (OpenAI Codex Security)** fits the "Black October" AI-found-bugs theme best.
- "Who reported first" for Tensorlake is best phrased as: flagged by Socket within about 11 minutes, with StepSecurity and SafeDep close behind. No outlet establishes a single first reporter.

### Gaps
- The Hacker News, Socket and Aikido pages were not opened (403 or not fetched), so their authors and exact times are unverified.
- No Brazilian press coverage of Tensorlake or the Node.js release turned up. A search of Tecnoblog, Olhar Digital, Canaltech, TecMundo and CISO Advisor returned only older npm stories.
- No source gives attacker attribution or geography for Tensorlake.

## GitLab: was there a critical CVE, breach or mass exploitation in October 2026?

### Takeaway
GitLab shipped **two CVSS 10.0 critical patch releases in October**. Both fix integer overflows in its regular-expression compiler, and the same researcher, "joaxcar" (named by The Register as Johan Carlsson), reported both.
- **Oct 12:** CVE-2026-97229, a CI/CD regex RCE.
- **Oct 21:** CVE-2026-110264, a pre-auth RCE affecting every release back to GitLab 7.0 (2014).

No in-the-wild exploitation was reported for either as of Oct 22. There was no breach of GitLab itself. The actively exploited GitLab bug, CVE-2026-85706, dates from September.

### Cited Findings

**A. CVE-2026-110264 (Oct 21, 2026): main headline**

Headline candidates, ranked:
1. **The Register, VERIFIED.** "Max-severity GitLab bug allows remote code execution over 12 years of releases". Jessica Lyons, Thu 22 Oct 2026, 18:36 UTC. https://www.theregister.com/security/2026/10/22/max-severity-gitlab-bug-allows-remote-code-execution-over-12-years-of-releases/5304854 — [The Register](https://www.theregister.com/security/2026/10/22/max-severity-gitlab-bug-allows-remote-code-execution-over-12-years-of-releases/5304854)
2. **BleepingComputer, VERIFIED.** "GitLab warns of new max severity code execution vulnerability". Sergiu Gatlan, October 22, 2026, 07:41 AM. https://www.bleepingcomputer.com/news/security/gitlab-warns-of-new-max-severity-code-execution-vulnerability/ — [BleepingComputer](https://www.bleepingcomputer.com/news/security/gitlab-warns-of-new-max-severity-code-execution-vulnerability/)
3. **The Hacker News, UNVERIFIED (403).** "Critical GitLab Flaw (CVSS 10.0) Could Allow Unauthenticated RCE Across 12 Years of Releases". https://thehackernews.com/2026/10/critical-gitlab-flaw-cvss-100-could.html
4. **Official, VERIFIED.** "GitLab Critical Patch Release: 19.5.1, 19.4.3, 19.3.6, 19.2.9, 19.1.9, 19.0.10, 18.11.13". Oct 21, 2026, no author listed. https://docs.gitlab.com/releases/patches/patch-release-gitlab-19-5-1-released/ — [GitLab docs](https://docs.gitlab.com/releases/patches/patch-release-gitlab-19-5-1-released/)

Facts:
- **The bug:** CVE-2026-110264, "Integer Overflow issue in Regular Expression Compiler impacts GitLab CE/EE". Critical, CVSS 10.0.
- **Affected:** CE/EE 7.0 through 18.11.12, plus 19.0.9, 19.1.8, 19.2.8, 19.3.5, 19.4.2 and 19.5.0. Reported by joaxcar via HackerOne.
- **Fixed in:** 19.5.1, 19.4.3, 19.3.6, 19.2.9, 19.1.9, 19.0.10 and 18.11.13.
- **Release scope:** 12 CVEs in total: 1 critical, 2 high (8.2 and 7.5), 5 medium and 4 low.
- **Hosted services:** GitLab.com is already patched. Dedicated tenants on 19.3.5-internal0 or 19.4.2-internal0 and later are covered.
- **Detections:** GitLab published two threat detections, "Onigmo native worker crash" and "Org mode render error burst".

  — [GitLab docs](https://docs.gitlab.com/releases/patches/patch-release-gitlab-19-5-1-released/)
- **Who is exposed:** Self-managed servers back to GitLab 7.0 (June 2014). No in-the-wild exploitation at publication, though the author expects scanning to start soon. Researcher named as Johan Carlsson. — [The Register](https://www.theregister.com/security/2026/10/22/max-severity-gitlab-bug-allows-remote-code-execution-over-12-years-of-releases/5304854)
- **Exposure count:** Shadowserver tracks more than 2,700 internet-exposed GitLab CE instances. No country breakdown is given. — [BleepingComputer](https://www.bleepingcomputer.com/news/security/gitlab-warns-of-new-max-severity-code-execution-vulnerability/)
- **CISA history:** CISA has flagged five GitLab flaws since November 2021, one of them used in ransomware attacks. — [BleepingComputer](https://www.bleepingcomputer.com/news/security/gitlab-warns-of-new-max-severity-code-execution-vulnerability/)
- **Patched-but-still-exposed:** Servers patched on Oct 12 (19.4.2, 19.3.5, 19.2.8) are still vulnerable to CVE-2026-110264. This follows from the affected list above. — [GitLab docs](https://docs.gitlab.com/releases/patches/patch-release-gitlab-19-5-1-released/)

**B. CVE-2026-97229 (Oct 12, 2026): first critical release of the month**
- **Official, VERIFIED.** "GitLab Critical Patch Release: 19.4.2, 19.3.5, 19.2.8", Oct 12, 2026. https://docs.gitlab.com/releases/patches/patch-release-gitlab-19-4-2-released/ — [GitLab docs](https://docs.gitlab.com/releases/patches/patch-release-gitlab-19-4-2-released/)
  - The headline bug is CVE-2026-97229, an integer overflow in the CI/CD regex compiler. Critical, CVSS 10.0, reported by joaxcar.
  - The release fixes 24 CVEs, including an LLM prompt-injection flaw in the Duo Agent Platform (CVE-2026-96893, 7.3).
  - GitLab published six threat detections.
- **Help Net Security, VERIFIED.** "GitLab admins urged to patch critical RCE flaw (CVE-2026-97229)". Sinisa Markovic, October 13, 2026. https://www.helpnetsecurity.com/2026/10/13/gitlab-ci-cd-regular-expression-compiler-vulnerability-cve-2026-97229/ — [Help Net Security](https://www.helpnetsecurity.com/2026/10/13/gitlab-ci-cd-regular-expression-compiler-vulnerability-cve-2026-97229/)
  - Rapid7 reproduced RCE on CE 19.4.1, and the same input failed on 19.4.2.
  - The precondition is committing a malicious `.gitlab-ci.yml` and a UTF-8 repository path to a branch in a public project. An ordinary account can meet that on instances that allow public project creation.
  - No confirmed in-the-wild exploitation.
- **Also in search results, not opened:**
  - BleepingComputer, "GitLab warns of max severity code execution vulnerability": https://www.bleepingcomputer.com/news/security/gitlab-warns-of-max-severity-rce-flaw-in-regex-compiler-engine/
  - The Hacker News, "GitLab Patches CVSS 10.0 Flaw That Could Let Unauthenticated Users Run Server Code": https://thehackernews.com/2026/10/gitlab-patches-cvss-100-flaw-that-could.html
  - eSecurityPlanet, "GitLab Patches Second 10.0 RCE Flaw in October, Forcing Another Security Update" (403)
- **"Fourth regex RCE in a month" (UNVERIFIED):** Search snippets say this is the fourth regex-engine code-execution flaw joaxcar has reported in a month. A September 23 critical release (19.4.1, CVE-2026-89078, a double free in the regex parser) fits that pattern. — [GitLab docs 19.4.1](https://docs.gitlab.com/releases/patches/patch-release-gitlab-19-4-1-released/) (search snippet only)

**C. Actually exploited, but from September**
- CVE-2026-85706 is a CVSS 10 GitLab path-traversal and unauthenticated file-read flaw. CISA added it to KEV around Sept 11, 2026. This is September, not October, though BleepingComputer's Oct 22 article recaps it. — [Wiz vuln DB](https://www.wiz.io/vulnerability-database/cve/cve-2026-85706) (search snippet); [BleepingComputer](https://www.bleepingcomputer.com/news/security/gitlab-warns-of-new-max-severity-code-execution-vulnerability/)

**Defensive advice**
- Upgrade self-managed installs to the latest patch for your line "as soon as possible". There is no interim workaround. Note that the upgrade includes database migrations, and single-node instances will have downtime. — [GitLab docs](https://docs.gitlab.com/releases/patches/patch-release-gitlab-19-5-1-released/)
- Treat public project creation as a risk factor, and patch outside normal cycles (Rapid7). — [Help Net Security](https://www.helpnetsecurity.com/2026/10/13/gitlab-ci-cd-regular-expression-compiler-vulnerability-cve-2026-97229/)

### Inferences
- The best visual headline is The Register's "Max-severity GitLab bug allows remote code execution over 12 years of releases". The "12 years" plus "10.0" pairing is strong on screen.
- The "two perfect-10s in 9 days" angle is well supported by the official pages.
- There is no GitLab breach and no mass exploitation in October, so call it a critical vulnerability, not an attack.

### Gaps
- No source gives the geography of exposed GitLab instances or the researcher's country. GitLab HQ is not stated in any source read. If a map marker is needed, Shadowserver's dashboard would have to be checked directly.
- The Hacker News and eSecurityPlanet pages returned 403.
- No Brazilian press coverage found.

## Does any article use "Black October"?

### Takeaway
None of the Node.js, npm or GitLab articles I opened use the term. That covers The Register (both), BleepingComputer, Help Net Security, StepSecurity, nodejs.org and GitLab docs. The term belongs to the PHP-centred coverage from roughly Oct 19–23. The Register's GitLab piece mentions the "ongoing PHP2Shell chaos" instead.

### Cited Findings
- **The Register:** the GitLab article does not use "Black October" and refers to "PHP2Shell chaos". — [The Register](https://www.theregister.com/security/2026/10/22/max-severity-gitlab-bug-allows-remote-code-execution-over-12-years-of-releases/5304854)
- **StepSecurity:** "Black October" does not appear in the Tensorlake article. — [StepSecurity](https://www.stepsecurity.io/blog/tensorlake-npm-compromised-hostage-token-worm)
- **BleepingComputer:** the GitLab article does not mention it. — [BleepingComputer](https://www.bleepingcomputer.com/news/security/gitlab-warns-of-new-max-severity-code-execution-vulnerability/)
- **"Black October" headlines, all UNVERIFIED (403 or not opened, titles from search only):**
  - CNBC, "AI's 'Black October': Critical PHP flaws set off global security scramble", 2026-10-23: https://www.cnbc.com/2026/10/23/php-vulnerabilities-ai-cybersecurity.html
  - Axios, "Black October: why bugs discovered by OpenAI tech are creating a cyber emergency", 2026-10-22: https://www.axios.com/2026/10/22/php-vulnerability-security-update-websites
  - SecurityToday, "Black October: Many attacks had been running for months": https://www.securitytoday.de/en/2026/10/22/black-october-many-attacks-had-been-running-for-months/
  - A search-engine summary of these sources said "Black October" round-ups include the Node.js release with four high-severity flaws and the eMudhra CA exit. Which specific article says this is unconfirmed.

### Inferences
- If the video groups Node.js and GitLab under "Black October", that framing is editorial. Only the Node.js release has a plausible link through the round-up coverage (same week, AI-found Brotli bug, eMudhra). GitLab's regex RCEs fall in the same week, but no source I read ties them to the label.

### Gaps
- I could not open CNBC or Axios (403) to confirm whether they mention Node.js or GitLab.
