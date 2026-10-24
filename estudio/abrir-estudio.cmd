@echo off
rem Abre o Estudio no navegador e deixa o servidor rodando nesta janela.
cd /d "%~dp0"
node server.mjs --abrir
