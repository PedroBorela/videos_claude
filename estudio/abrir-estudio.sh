#!/bin/sh
# Abre o Estúdio numa janela própria (macOS e Linux) e deixa o servidor rodando neste terminal.
cd "$(dirname "$0")" && exec node app.mjs "$@"
