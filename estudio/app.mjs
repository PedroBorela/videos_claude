#!/usr/bin/env node
// Estúdio como aplicativo: sobe o servidor (se ainda não estiver no ar) e abre numa janela própria,
// sem barra de navegador (Chrome/Edge/Chromium em modo --app). Sem navegador compatível, abre no padrão.
// `npm start` · `node estudio/app.mjs [--porta 4321] [--sem-janela]`
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { navegadores, comandoAbrir } from './sistema.mjs';

const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const PORTA = Number(arg('--porta') || process.env.PORT) || 4321;
const URL_APP = `http://127.0.0.1:${PORTA}`;

async function noAr() {
  try { const r = await fetch(URL_APP + '/api/saude', { signal: AbortSignal.timeout(800) }); return r.ok; } catch { return false; }
}

function abrirJanela() {
  const solto = { detached: true, stdio: 'ignore' };
  const exe = navegadores().find((p) => fs.existsSync(p));
  const [cmd, args] = exe ? [exe, [`--app=${URL_APP}`, '--window-size=1480,940']] : comandoAbrir(URL_APP);
  const p = spawn(cmd, args, solto);
  p.on('error', () => console.log(`Abra no navegador: ${URL_APP}`));
  p.unref();
}

if (await noAr()) console.log(`Estúdio já estava no ar: ${URL_APP}`);
else { process.env.PORT = String(PORTA); await import('./server.mjs'); }
if (!process.argv.includes('--sem-janela')) abrirJanela();
