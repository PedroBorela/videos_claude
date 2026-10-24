# Pedro Borela Design System

A multi-brand design system covering the products that **Pedro Borela Andrade** (full-stack developer, Manhuaçu – MG, Brazil; pedroborela.dev) designs and builds. The products don't share one visual identity. Each has its own palette, type and motion. This system puts them side by side, gives each one its own tokens, components and UI kit, and records the working habits they have in common.

**Rule #1: pick one product, then use only its tokens and components.** Token prefixes: `--pf-` Portfolio · `--ml-` Mindloop · `--gs-` GSAP Motion Lab · `--fe-` FloriEntregas · `--cp-` Campanha 100. Shared scale tokens (`--space-*`, `--radius-*`, `--text-*`, `--shadow-*`, `--ease-*`, `--dur-*`) are unprefixed.

## Sources
The system was built by reading the source code of these GitHub repos. It does not assume you can access them, but if you can, look through them to get more detail when designing:
- https://github.com/PedroBorela/portfolio-ThreeJS (branch `master`): personal portfolio, React + Three.js + Tailwind
- https://github.com/PedroBorela/mindloop (branch `main`): Mindloop newsletter landing, React 19 + Tailwind 4 + framer-motion
- https://github.com/PedroBorela/curso_Gsap (branch `triggerAnimation`): GSAP course project ("GSAP Motion Lab", a Zentry-style study)
- https://github.com/PedroBorela/floriEntregas (branch `main`, private): FloriEntregas SaaS ERP + shop for the flower shop *Natureza em Flores*, Next.js + Supabase. Contains `design.md` (its own design guide).
- https://github.com/PedroBorela/andreportugues (branch `main`): Astro landing page for the "Marcelo Crivella para Senador – 100" campaign

## Products
| Product | What it is | Surface |
|---|---|---|
| **Portfolio** (pedroborela.dev) | One-page dev portfolio with 3D hero, bento About, project carousel, contact form | Dark marketing site |
| **Mindloop** | Newsletter/content-platform landing ("Onde a curiosidade encontra a clareza") | Black, video-led marketing site |
| **GSAP Motion Lab** | Animation course build that recreates a gaming landing ("Zentry") | Experimental marketing site |
| **FloriEntregas** | SaaS for florists: orders, till, production (florist QR), delivery (driver QR), customer tracking, and the storefront "vitrine" | Web app (ERP) + e-commerce |
| **Campanha 100** | Senate campaign landing: proposals, news, agenda, materials, WhatsApp community | Civic marketing site |

---

## CONTENT FUNDAMENTALS
- **Language:** always Brazilian Portuguese (`lang="pt-BR"`). Brazilian formats: `R$ 189,90`, `24/09 — 14h`, `(33) 99912-3456`.
- **Voice by product:**
  - *Portfolio*: first person and plain. "Olá, eu sou o Pedro 🤘", "Atuo presencialmente em Manhuaçu e de forma remota…", "Não consegui enviar sua mensagem. Tente de novo…". Factual and not boastful. Sentence case. CTAs: "Ver projetos", "Entrar em contato", "Enviar mensagem".
  - *Mindloop*: aspirational editorial copy that speaks to the reader as "você". "A busca mudou. E você?", "Comece sua Jornada". Headlines put one word in *italic serif* for emphasis ("Inspire-se *Conosco*", "conteúdo *significativo*"). Eyebrows are ALL CAPS ("SOLUÇÃO"). The hero CTA is uppercase ("INSCREVER-SE"), secondary CTAs use Title Case ("Inscreva-se Agora").
  - *GSAP Lab*: short, punchy all-caps display ("REDEFINE", "GAMING", "MAIS EM BREVE!"). Small uppercase labels ("Bem vindo ao Zentry"). Loose placeholder copy is acceptable.
  - *FloriEntregas*: operational and terse. Labels name the task directly: "Iniciar Preparo", "Pedido Pronto", "Confirmar saída para entrega", "Caixa Diário", "Novo Pedido". Status names are short ("Saiu p/ entrega"). Tagline: "Flores para todas as ocasiões, Emoções para toda vida". The shop uses warmer retail copy: "Disponível para entrega **amanhã**", "a partir de R$ 129,90", "SAVE R$ 20,00 · + chocolates grátis".
  - *Campanha*: loud and populist. The hero headline and eyebrows are ALL CAPS ("LÁ EM CASA TODO MUNDO VOTA!", "O SENADOR DA GENTE", "PRIORIDADES"). Body text is formal third person. Section titles use Title Case ("As Principais Bandeiras"). CTAs: "Quero Doar", "Conhecer Mais Sobre", "Baixar material".
- **Emoji:** used rarely. Only the portfolio hero uses one (🤘, waving). Repo READMEs use emoji, but the UIs don't. FloriEntregas uses the unicode glyphs ✓ ✕ ! ⚠ as small status icons.
- **Numbers as graphics:** Campanha material cards use "01"–"04" as big accent numerals.

## VISUAL FOUNDATIONS
- **Colour.**
  - Portfolio: near-black layers (#010103 → #0E0E10 → #1C1C21) with a grey text ramp and one green "beam" dot. Headings use a hard-stop silver gradient text (#BEC1CF→#D5D8EA at 60%).
  - Mindloop: pure black/white HSL greys plus one desaturated teal accent (170 15% 45%).
  - GSAP: lavender paper (#DFDFF0), black, electric violet #5724FF and acid yellow #EDFF66.
  - Flori: forest green #1B5E20 / green-900 on warm ivory #F5F5F0 (it avoids pure white pages). Status colours are Tailwind 100/800 pairs. The logo uses orange #F08E1E plus green.
  - Campanha: the flag trio blue #1443CB, green #00A551 and yellow #FFC400 on warm sand #F3EFE6, with ink #3A3F4B.
- **Type.**
  - Portfolio: General Sans, used from 900 (hero) down to 400.
  - Mindloop: Inter 500 at big sizes with −2px tracking, plus Instrument Serif italic for single accent words.
  - GSAP: *Zentry* display (all caps, 0.8 line-height, `<b>` letters switch to ss01 alternates), *General* for 10–12px uppercase UI, *Circular Web* and *Robert* for body.
  - Flori ERP: Quicksand. Flori shop: Outfit titles (−0.02em) + Plus Jakarta Sans body, with uppercase 800-weight product names.
  - Campanha: Plus Jakarta Sans, almost entirely weight 800, eyebrows tracked 0.18em.
- **Backgrounds.**
  - Full-bleed looping video (Mindloop hero/CTA, GSAP hero) with a bottom-to-black protection gradient (Mindloop `h-64 from-background`).
  - Campanha: photo under a blue 78→48% overlay, with a diagonal clip-path at the bottom (`polygon(0 0,100% 0,100% 93%,0 100%)`). Blurred colour blobs (`blur-3xl`, green/yellow at 20–30%) and thick ring outlines (18–28px borders) are decorations. The footer has a diagonal hairline pattern.
  - Portfolio: flat near-black with a terminal image behind the contact form.
  - Flori: flat ivory.
- **Imagery.** Portfolio: dark, cool 3D renders. GSAP: saturated fantasy art. Flori: lush, warm florals. Campanha: bright daylight photos of people. No grain filters.
- **Corner radii** are consistent within each product:
  - Portfolio: 6px buttons, 8px cards.
  - Mindloop: pills (9999px) plus 16px/12px media frames.
  - GSAP: pill buttons, 6px bento tiles, 24px about image.
  - Flori ERP: 8px controls, 12px cards. Flori shop: **0 radius everywhere** (explicitly `rounded-none`).
  - Campanha: pills plus 16px cards.
- **Cards.**
  - Portfolio: 1px #1C1C21 border, #0E0E10 fill, no shadow.
  - Flori: white, 1px gray-100 border, `shadow-sm`, rising to `shadow-md` on hover.
  - Campanha: 16px radius. On hover they lift −6px and get a blue-tinted shadow `0 18px 40px rgb(20 67 203/.12)`.
  - Mindloop: liquid-glass frames instead of cards.
  - Nothing uses left-border accent cards.
- **Transparency and blur.**
  - Mindloop *liquid glass*: 1% white, 4px backdrop blur, inset 1px highlight, and a 1.4px gradient rim built with a mask-composite border.
  - Campanha nav: `bg-blue/95` + `backdrop-blur-md`.
  - Portfolio tech logos: frosted 10% white.
  - Flori shop badges: `bg-white/95 backdrop-blur-xs`.
- **Shadows** are used sparingly. Coloured glows mark CTAs: yellow `0 12px 30px rgb(255 196 0/.22)`, green, and Mindloop's white glow `0 0 15–20px rgba(255,255,255,.1–.15)`.
- **Hover states:**
  - Portfolio: text goes from neutral-400 to white.
  - Mindloop: scale 1.05, press 0.95.
  - Campanha: translateY −2px plus a coloured glow. The material card flips from blue to yellow.
  - Flori: green-900 → green-800. Secondary buttons get a gray-50 fill.
  - GSAP: the underline wipes in from the left and out to the right (`cubic-bezier(.65,.05,.36,1)`). Bento tiles tilt ±2.5°.
- **Press states:** scale 0.95 (portfolio `.btn`, Mindloop).
- **Animation:**
  - Mindloop: reveal on view (fade + y20, 600ms easeOut, 100ms stagger) and a word-by-word opacity reveal tied to scroll.
  - Campanha: `.reveal` y22 over 700ms, plus a floating hero photo (6s, 9px).
  - Flori: `fade-in-up` with `cubic-bezier(.16,1,.3,1)`, a pulse ring on the current tracking step, a leaf sway, and a slow 20–25s float of blurred blobs.
  - GSAP: 3D word flips (rotateY 60 / rotateX −40, 20ms stagger), clip-path morphs on scroll, and a three-body loader.
  - Always honour `prefers-reduced-motion` (Campanha does).
- **Layout:**
  - Content max-width is 1280px (`max-w-7xl`) on marketing sites. The Flori ERP main column is only 768px (`max-w-3xl`) and its navbar 1024px.
  - Side padding: 20/40px (portfolio), 32/112px (Mindloop), 24/32px (Campanha).
  - Section rhythm: 80–176px vertical.
  - Fixed/sticky navs everywhere. Mindloop's uses `mix-blend-difference`, and the GSAP nav hides on scroll-down.

## ICONOGRAPHY
- **Lucide** is the common set (Mindloop, FloriEntregas and Campanha all use `lucide-react` / `@lucide/astro`). It's a 24px grid with a 2px stroke. Campanha uses `stroke-width 2.5`, 16–18px.
  - Kits load it from CDN (`unpkg.com/lucide@0.460.0`) and render it through `ui_kits/_shared/lucide-icon.js` (`<LIcon name="arrow-right" size={18}/>`).
- **Portfolio** uses its own small PNG/SVG set, copied to `assets/portfolio/`: arrows, copy/tick, menu/close, star, GitHub/Instagram/X, plus tech logos.
- **GSAP Lab** uses `react-icons` (TiLocationArrow, Fa*). **Substituted with Lucide `navigation` + brand icons. This is flagged.**
- **Campanha** social icons are raster `.webp` files forced to white with `filter: brightness(0) invert(1)`, in `assets/campanha/`.
- **Flori** uses Lucide for UI and unicode ✓ ✕ ! ⚠ in toasts and chips. The shop has custom flower SVG icons (`Icones.tsx`, not copied).
- Emoji aren't used as icons.

## Index
- `styles.css`: entry point (imports only) → `tokens/fonts.css`, `base.css`, `portfolio.css`, `mindloop.css`, `gsap.css`, `flori.css`, `campanha.css`
- `fonts/`: Zentry, General, Circular Web, Robert (woff2, from curso_Gsap). Google Fonts are loaded remotely: Inter, Instrument Serif, Quicksand, Plus Jakarta Sans, Outfit. General Sans comes from cdnfonts.
- `assets/<product>/`: logos, icons, imagery
- `guidelines/`: foundation specimen cards (Colors, Type, Spacing, Brand)
- `components/<product>/`: primitives (+ `.d.ts`, `.prompt.md`, one `*.card.html` per folder)
- `ui_kits/<product>/`: click-through recreations (`index.html` + JSX + README)
- `SKILL.md`, `github.md`, `thumbnail.html`

### Components
- **Portfolio:** PfButton, PfGridCard, PfArrowButton, PfTechLogo, PfField, PfFieldButton, PfSocialIcon
- **Mindloop:** MlGlass, MlButton, MlLogo, MlEmailCapture, MlEyebrow
- **GSAP Motion Lab:** GsButton, GsAnimatedTitle, GsBentoTilt, GsBentoCard, GsLoader, GsNavLink, GsAudioIndicator
- **FloriEntregas:** FeButton, FeStatusBadge, FeToast, FeModal, FeField, FeSectionCard, FeOrderCard, FeProductCard, FeTimeline
- **Campanha 100:** CpButton, CpSectionHeading, CpMaterialCard, CpProposalCard, CpSocialLink, CpNavLink

### Intentional additions
- `MlEyebrow`, `MlLogo`, `GsAudioIndicator`, `FeTimeline`: inline patterns in the source, pulled out as components so they can be reused.
- `LIcon` (ui_kits/_shared): renders Lucide icons safely inside React.

### UI kits
`ui_kits/portfolio`, `ui_kits/mindloop`, `ui_kits/gsap`, `ui_kits/flori-erp`, `ui_kits/flori-shop`, `ui_kits/campanha`

### Logos
Copied as-is: Natureza em Flores (full lockup, orange symbol, icon), the campaign nav/footer logos + party logo, and the GSAP-lab logo. **Mindloop's mark is CSS-only** (two concentric rings, see `MlLogo`). **The portfolio has no logo**: "Pedro Borela" is set in plain bold type.
