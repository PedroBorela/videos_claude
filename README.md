# Vídeos Claude

Código, documentos e roteiros dos projetos de animação e das ferramentas locais de produção de Pedro Borela. Os materiais de apoio do Black October também estão incluídos.

## Estrutura

- `estudio/`: interface e ferramentas do estúdio local.
- Pastas como `black-october/`, `showreel/`, `borela_promo/` e `engenharia-reversa-02/`: projetos individuais, com código, roteiros e assets.
- `black-october-prints/entrega/`: capturas jornalísticas e tabela das fontes.
- `sfx_lib/`: código e documentação da biblioteca de efeitos sonoros.
- `claude_animation_base/`: arquivos locais da base de animação, originalmente de [JohnHeibel/ClaudeAnimationBase](https://github.com/JohnHeibel/ClaudeAnimationBase). Seu histórico Git separado permanece intacto no computador; os arquivos são incluídos neste repositório.
- `CLAUDE.md`: convenções de produção do estúdio.

## Uso

Cada projeto tem sua própria estrutura. Nas pastas com `package.json`, instale as dependências com `npm install` e consulte o README e o renderizador local antes de executar. Muitos projetos usam Node.js e Puppeteer; scripts Python podem exigir dependências próprias.

## Arquivos locais

Este repositório versiona código, documentos e roteiros. Imagens, áudios e fontes dos outros projetos permanecem no computador. Os assets de `black-october/` e as capturas finais em `black-october-prints/entrega/` estão incluídos por fazerem parte do roteiro em construção.

Dependências instaladas, ambientes Python, credenciais, logs, lixo, downloads e saídas de renderização ficam fora do Git. Vídeos (`mp4`, `mov`, `webm`, `avi`), ZIPs e pastas de intermediários (`out`, `capture`, `frames`, `work`, `checkpoints`) permanecem no computador.

Os arquivos excluídos podem precisar ser recriados ou fornecidos localmente para reproduzir determinados projetos.
