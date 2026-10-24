// Sobe o servidor do Estúdio numa porta de teste, com os dados de Roteiros/Analytics numa pasta temporária.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export async function subir(porta) {
  const dados = fs.mkdtempSync(path.join(os.tmpdir(), 'estudio-dados-'));
  const p = spawn(process.execPath, [path.join(import.meta.dirname, '..', 'server.mjs')], { env: { ...process.env, PORT: String(porta), ESTUDIO_DADOS: dados, ESTUDIO_META: path.join(dados, 'instagram.json'), ESTUDIO_APIFY: path.join(dados, 'apify.json') }, stdio: ['ignore', 'pipe', 'pipe'] });
  await new Promise((ok, falha) => { p.stdout.on('data', (d) => { if (String(d).includes('no ar')) ok(); }); p.on('exit', () => falha(new Error('servidor saiu'))); setTimeout(() => falha(new Error('servidor não subiu')), 8000); });
  const base = `http://127.0.0.1:${porta}`;
  const api = async (rota, metodo = 'GET', corpo) => {
    const r = await fetch(base + rota, { method: metodo, headers: corpo && !(corpo instanceof Uint8Array) ? { 'Content-Type': 'application/json' } : {}, body: corpo == null ? undefined : corpo instanceof Uint8Array ? corpo : JSON.stringify(corpo) });
    return { status: r.status, corpo: await r.json().catch(() => null) };
  };
  return { api, dados, parar: () => p.kill() };
}
