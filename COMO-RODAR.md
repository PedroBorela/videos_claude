# Como rodar o Estúdio no seu computador

## 1. Instalar o que falta (uma vez)

| O quê | Para quê | Como (Windows) |
|---|---|---|
| Node.js 20 ou mais novo | rodar o Estúdio | baixar o LTS em nodejs.org |
| Google Chrome ou Edge | a janela do app e o render | já vem no Windows (Edge) |
| ffmpeg | exportar montagens, render e trilha | `winget install Gyan.FFmpeg` |
| Git | baixar e atualizar o código | `winget install Git.Git` |

Depois de instalar o ffmpeg, feche e abra o terminal.

## 2. Baixar o código

```bash
git clone https://github.com/PedroBorela/videos_claude.git
```

```bash
cd videos_claude
```

Se a pasta já existe no computador, só atualize:

```bash
git pull
```

## 3. Instalar a dependência de render (uma vez)

```bash
npm install
```

## 4. Abrir

```bash
npm start
```

O Estúdio abre numa janela própria. Deixe o terminal aberto enquanto usa; para fechar, `Ctrl+C` nele.
No Windows também funciona dar dois cliques em `estudio\abrir-estudio.cmd`.

Se a janela não abrir sozinha, acesse `http://127.0.0.1:4321` no navegador.

## 5. Deixar como aplicativo (opcional)

Com o Estúdio aberto no Chrome ou Edge: ícone de instalar na barra de endereço → Instalar.
Ele passa a aparecer no menu Iniciar. O `npm start` continua sendo necessário para ligar o servidor.

## O que cada parte precisa a mais

| Recurso | Precisa de |
|---|---|
| Planejamento, Montagem, Cronograma, Peças | nada além dos passos acima |
| Modelos e Ensaio (render) | passo 3 e ffmpeg |
| Analytics pela API | token do Instagram de cada ambiente (o passo a passo está na própria tela) |
| Roteiro, Pedir para a IA, Diagnóstico da IA | Claude Code instalado e logado (`claude`) |
| Analisar a estrutura de um vídeo | Python com `pip install faster-whisper numpy`, mais Claude Code ou Codex logado |
| Vídeo do YouTube | `pip install -U "yt-dlp[default]"` |
| Buscar perfis e reels de outros | chave do Apify (tela Referências) |

## Problemas comuns

- **"porta em uso"**: o Estúdio já está aberto em outro terminal. Use o que está aberto ou feche-o.
- **Exportar ou renderizar falha com "ffmpeg"**: o ffmpeg não está no PATH. Confira com `ffmpeg -version`.
- **Render diz "Chrome não encontrado"**: defina o caminho antes de abrir, por exemplo `set CHROME=C:\Program Files\Google\Chrome\Application\chrome.exe`.
- **Mudou de computador**: tokens do Instagram ficam em `C:\Users\<você>\.estudio\` e não vão junto com o Git; conecte de novo.
