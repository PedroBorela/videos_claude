# Vídeos Claude

Código, documentos e roteiros dos projetos de animação e das ferramentas locais de produção de Pedro Borela. Os materiais de apoio do Black October também estão incluídos.

## Estrutura

- `estudio/`: interface e ferramentas do estúdio local.
- Pastas como `black-october/`, `showreel/`, `borela_promo/` e `engenharia-reversa-02/`: projetos individuais, com código, roteiros e assets.
- `black-october-prints/entrega/`: capturas jornalísticas e tabela das fontes.
- `sfx_lib/`: código e documentação da biblioteca de efeitos sonoros.
- `claude_animation_base/`: arquivos locais da base de animação, originalmente de [JohnHeibel/ClaudeAnimationBase](https://github.com/JohnHeibel/ClaudeAnimationBase). Seu histórico Git separado permanece intacto no computador; os arquivos são incluídos neste repositório.
- `CLAUDE.md`: convenções de produção do estúdio.

## Estúdio

O Estúdio é o aplicativo local que planeja, cria, monta e renderiza os vídeos. Passo a passo de instalação: [COMO-RODAR.md](COMO-RODAR.md).

```bash
npm start
```

Abre numa janela própria (Chrome, Edge ou Chromium em modo aplicativo) em `http://127.0.0.1:4321`. No Windows também dá para usar `estudio/abrir-estudio.cmd`; no macOS e Linux, `estudio/abrir-estudio.sh`. Pelo navegador, o botão de instalar da barra de endereço põe o Estúdio como aplicativo no sistema.

O servidor não tem dependências. `npm install` só é preciso para renderizar filmes em código pelo Ensaio (instala o `puppeteer-core`); o `ffmpeg` precisa estar no PATH ou em algum `node_modules/ffmpeg-static`.

- **Planejamento**: estratégia de cada ambiente (público, pilares, funil, metas), campanhas com fases e a rotina semanal. As vagas da semana saem da rotina e se preenchem com as peças agendadas.
- **Montagem**: editor de vídeo manual. Clipes em sequência, corte, divisão, texto e imagem por cima, trilha de áudio e exportação em MP4.
- **Modelos**: filmes prontos em código (`estudio/modelos/`). Textos, cores e tempos se trocam por formulário no Ensaio.
- **Analytics e Diagnóstico**: uma conta do Instagram por ambiente. O Diagnóstico cruza a estrutura de cada vídeo com os números dele (inclusive de vídeos feitos fora do Estúdio) e aponta o que segura e onde a retenção cai.
- **Roteiro, Pedir para a IA, Ensaio**: o fluxo com IA que já existia.

Testes: `npm test`.

## Uso

Cada projeto tem sua própria estrutura. Nas pastas com `package.json`, instale as dependências com `npm install` e consulte o README e o renderizador local antes de executar. Muitos projetos usam Node.js e Puppeteer; scripts Python podem exigir dependências próprias.

## Arquivos locais

Este repositório versiona código, documentos e roteiros. Imagens, áudios e fontes dos outros projetos permanecem no computador. Os assets de `black-october/` e as capturas finais em `black-october-prints/entrega/` estão incluídos por fazerem parte do roteiro em construção.

Dependências instaladas, ambientes Python, credenciais, logs, lixo, downloads e saídas de renderização ficam fora do Git. Vídeos (`mp4`, `mov`, `webm`, `avi`), ZIPs e pastas de intermediários (`out`, `capture`, `frames`, `work`, `checkpoints`) permanecem no computador.

Os arquivos excluídos podem precisar ser recriados ou fornecidos localmente para reproduzir determinados projetos.
