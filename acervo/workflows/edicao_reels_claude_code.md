# Sistema de edição de reels com Claude Code (referência @aidendjohnston)

Fonte: [reel DegOQG6Tydw](https://www.instagram.com/reel/DegOQG6Tydw/), "how I edit reels with Claude Code" (2026-10-14, dia 80 de uma série diária).
Ele mostra o sistema todo em 60 segundos, em 7 etapas.

## As 7 etapas

| # | etapa | o que ele faz | ferramenta | o que temos aqui |
|---|---|---|---|---|
| 1 | **Hook** | Um documento com 255 hooks virais comprovados (`docs/content/hooks.md`, padrões tipo "Here's exactly how I [resultado] : [solução]"). O Claude escolhe o hook pelo tema do vídeo e compara com os vídeos dele que mais performaram (960K, 454K, 227K views). | Markdown + histórico de views | Não temos o banco de hooks. **A criar:** `acervo/hooks/hooks.md` com padrões e os nossos melhores reels. |
| 2 | **Rough cut** | Transcreve com timestamps por palavra, corta pausas (>0,10 s), muletas e repetições. "Se eu falo uma linha duas vezes, ele escolhe a melhor take." Exemplo: 3,264 s de silêncio caíram para 0,121 s. | [WhisperX](https://github.com/m-bain/whisperX) (`words.raw.json` e depois `words.cut.json`) | `faster-whisper` já instalado (é a base do WhisperX; `word_timestamps=True` dá o mesmo JSON). O corte é um script ffmpeg em cima dos intervalos. |
| 3 | **Legendas** | Mesmo transcript, 2 a 3 palavras por vez, gerando arquivo `.ass` (`captions.py`: `MAX_WORDS = 3`, `GAP_LEAD = 0.02`, `MAX_HOLD = 2.0`). | Python + ASS | Efeito `legendas-voz` no estúdio. Usar os mesmos 3 parâmetros. |
| 4 | **Música** | Baixa trilhas com yt-dlp e mantém uma `music-library.md` organizada por sensação (Hype, Uplifting, Emotional, Tense/Dark, Cool/Fun) com nota de vibe. O Claude escolhe pela emoção do vídeo e pelo que está em alta (trilhas de Plants vs. Zombies e de anime). | [yt-dlp](https://github.com/yt-dlp/yt-dlp) | Aqui a trilha é sintetizada em código (CLAUDE.md). **A criar:** biblioteca de trilhas por sensação, nos moldes do `sfx_lib/packs.json`. |
| 5 | **B-roll** | Joga os arquivos numa pasta e o Claude classifica (`marketing/assets/b-roll/<categoria>/`, regra: "reutilizável em outro reel? vai para b-roll/categoria; só serve para este? vai para reel-source/slug"). Usa o Playwright para tirar prints de sites e um iPhone Simulator num Mac mini para gravar o app sendo usado (o Claude toca nas telas). | [Playwright](https://github.com/microsoft/playwright), Xcode iOS Simulator | Efeito `captura-sites` (Puppeteer com relógio virtual) faz o papel do Playwright. Sem Mac: o simulador fica de fora. |
| 6 | **Transições** | Cortes secos ("hard cuts"), com algo mudando a cada 3 segundos por causa da retenção. | Edição | É a regra do CLAUDE.md ("a cada 2 a 4 s algo novo"). SFX de corte na `sfx_lib`. |
| 7 | **CTA** | "Comente REEL" e o ManyChat manda o link por DM. | [ManyChat](https://manychat.com) (pago, Pro US$ 39/mês) | Todos os reels de SFX desta pesquisa usam o mesmo truque ("comente SFX"). |

E no fim: cola o link do Instagram no Claude Code e pede para fazer um igual.

## O que vale copiar

- **Corte por palavra, não por forma de onda:** o JSON de palavras resolve corte, legenda e posição dos SFX de uma vez só.
- **Bibliotecas em Markdown que o Claude lê:** hooks, músicas e b-roll, cada uma com tags. É o mesmo princípio do `sfx_lib/packs.json`.
- **Regra de arquivamento de b-roll em uma linha:** reutilizável vai para a categoria, específico vai para a pasta da peça.
