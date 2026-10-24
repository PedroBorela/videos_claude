# Acervo do estúdio

Base de conhecimento para fazer os vídeos: sons, efeitos, skills, repositórios e fluxos de trabalho,
cada um com **o que é, onde está e quando usar**. Tudo que entra aqui também aparece no painel `/estudio`
(o `estudio/meta.json` é o catálogo curado que ele lê).

## O que tem

| área | onde | conteúdo |
|---|---|---|
| **Sons** | [`../sfx_lib/CATALOGO.md`](../sfx_lib/CATALOGO.md) | 62 SFX de 7 packs, por categoria (impacto, whoosh, riser, glitch, UI, textura, foley, sting), cada um com "onde usar" e `hit` para cair no beat. |
| **Efeitos de vídeo** | [`efeitos/EFEITOS_VIDEO.md`](efeitos/EFEITOS_VIDEO.md) | 17 efeitos de referência (orbit, frame break, vertigo, glass type…) com como montar na nossa stack. Os efeitos já feitos em código estão na aba Efeitos do `/estudio`. |
| **Repositórios** | [`repos/REPOS.md`](repos/REPOS.md) | anatomy, manimgx, whisperX, yt-dlp, playwright: o que fazem e o estado aqui. |
| **Fluxos** | [`workflows/edicao_reels_claude_code.md`](workflows/edicao_reels_claude_code.md) | Sistema de 7 etapas para editar reels com Claude Code (hook, rough cut por palavra, legendas, música, b-roll, transições, CTA). |
| **Referências** | `ref/<id>/` e `../sfx_lib/ref/<id>/` | Legenda de cada reel (`caption.txt`) e o áudio dos packs de som (`reel_audio.wav`). Os vídeos foram apagados depois da extração: o link do post está em cada documento. |
| **Ferramentas** | [`tools/`](tools) | `extract_reel.js` + `fetch_reel.sh`: baixar qualquer reel do Instagram sem login. |

## Skills

### Adicionadas pelo acervo (instaladas em 2026-10-18)

- **anatomy** (`~/.claude/skills/anatomy`, cópia completa do repo com kit e exemplos): figuras isométricas interativas que explicam uma ideia como máquina. Precisa de Node 20.10+ e Chrome (para as checagens). Atualizar: `git pull` dentro da pasta.
- **manimgx** (`~/.claude/skills/manimgx`, só o SKILL.md): animação matemática/3D. O pacote ainda não está instalado: `pip install manimgx` (Python 3.13+) na primeira vez que for usar.

### Já instaladas e úteis para vídeo

| skill | para quê |
|---|---|
| `hyperframes` (+ `-animation`, `-audio`, `-cli`, `-core`, `-creative`, `-keyframes`, `-registry`, `-studio`) | Composições de vídeo em HTML, ~400 blocos prontos no registry, render. |
| `media-use` | Resolver BGM/SFX/imagem/voz, TTS, transcrição, legendas, **remove-background** (máscara do sujeito). |
| `lemo-opuscar` | 43 estilos de filme em código (aquarela, ukiyo-e, whiteboard…). |
| `gsap-*`, `motion-design` | Timelines, easing e princípios de animação. |
| `threejs-*` | 3D, shaders, pós-processamento (vidro, glow, DOF). |
| `gbro-collage-broll` | B-roll de colagem em papel halftone a partir de uma frase. |
| `algorithmic-art`, `canvas-design` | Arte generativa e peças estáticas. |
| `google-flow-instagram` | Imagem/vídeo pelo Google Flow (evitar para luz/vidro abstrato: fazer em código). |

## Como adicionar algo novo

1. **Reel de referência:** abrir no navegador, rodar `tools/extract_reel.js`, depois `bash acervo/tools/fetch_reel.sh acervo/ref/<id> '<a>' '<v>'` (ou `sfx_lib/ref/<id>` se for pack de som). Salvar a legenda em `caption.txt`. Depois de extrair o que interessa, apagar os `.mp4` (nos packs de som, manter o `reel_audio.wav`).
2. **Sons:** seguir o README da `sfx_lib` (`segment.py`, depois `packs.json`, depois `split_all.py`).
3. **Efeito, skill ou repo:** adicionar uma linha no `.md` da área e a entrada correspondente no `estudio/meta.json` (`efeitos`, `skills` ou `libs`).
4. **Direitos:** anotar quem é o criador e o que ele diz da licença. Ripado do Instagram é referência; para cliente, sintetizar ou licenciar.
