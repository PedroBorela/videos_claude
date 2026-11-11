import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import * as M from '../montagem.mjs';

const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'montagem-'));
const metaArquivo = path.join(raiz, 'meta.json');
fs.writeFileSync(metaArquivo, JSON.stringify({ pecas: {} }));
const o = { raiz, metaArquivo };
const temFfmpeg = spawnSync(M.ffmpeg(), ['-version']).status === 0;
test.after(() => fs.rmSync(raiz, { recursive: true, force: true }));

test('criar faz a pasta, a montagem vazia e registra a peça com a vaga do planejamento', () => {
  const a = M.criar({ titulo: 'Bastidores do Reel!', formato: '9:16', ambiente: 'marca', agendado: '2026-11-13', campanha: 'bf', pilar: 'bastidores' }, o);
  assert.equal(a.id, 'bastidores_do_reel');
  assert.deepEqual([M.ler(a.id, o).w, M.ler(a.id, o).h], [1080, 1920]);
  const m = JSON.parse(fs.readFileSync(metaArquivo, 'utf8')).pecas[a.id];
  assert.deepEqual([m.tipo, m.status, m.ambiente, m.agendado, m.campanha, m.pilar], ['reel', 'producao', 'marca', '2026-11-13', 'bf', 'bastidores']);
  assert.equal(M.criar({ titulo: 'Bastidores do reel', formato: '16:9' }, o).id, 'bastidores_do_reel_2');   // não sobrescreve
  assert.throws(() => M.criar({ titulo: ' ' }, o), /inválido/);
  assert.throws(() => M.criar({ titulo: 'x', formato: '3:2' }, o), /inválido/);
  assert.throws(() => M.ler('../fora', o), /inválido/);
});

test('normalizar descarta o que não conhece, prende os limites e não deixa sair da pasta', () => {
  const d = M.normalizar({ formato: '4:5', fps: 999, clipes: [
    { tipo: 'video', arquivo: 'p/a.mp4', ini: 2, fim: 1, vel: 9, volume: -3 }, { tipo: 'video', arquivo: '../../etc/passwd', ini: 0, fim: 1 },
    { tipo: 'gif', arquivo: 'p/x.gif' }, { tipo: 'cor', cor: 'vermelho', dur: 0 }, { id: 'a', tipo: 'imagem', arquivo: 'p/i.png' }, { id: 'a', tipo: 'imagem', arquivo: 'p/j.png' }],
    camadas: [{ tipo: 'texto', texto: 'Oi', ini: 1, fim: 0 }, { tipo: 'forma' }], audios: [{ arquivo: 'p/m.mp3', volume: 5 }, { arquivo: '/abs/m.mp3' }] });
  assert.deepEqual([d.w, d.h, d.fps], [1080, 1350, 30]);
  assert.deepEqual(d.clipes.map((c) => c.tipo), ['video', 'cor', 'imagem', 'imagem']);
  assert.ok(d.clipes[0].fim > d.clipes[0].ini);
  assert.deepEqual([d.clipes[0].vel, d.clipes[0].volume, d.clipes[1].cor, d.clipes[1].dur], [4, 0, '#101412', 0.1]);
  assert.notEqual(d.clipes[2].id, d.clipes[3].id);
  assert.equal(d.camadas.length, 1); assert.ok(d.camadas[0].fim > d.camadas[0].ini);
  assert.deepEqual(d.audios.map((a) => [a.arquivo, a.volume]), [['p/m.mp3', 2]]);
});

test('linha do tempo: clipes em sequência, velocidade encurta, tudo em quadros inteiros', () => {
  const d = M.normalizar({ fps: 30, clipes: [{ tipo: 'video', arquivo: 'p/a.mp4', ini: 1, fim: 3, vel: 2 }, { tipo: 'cor', dur: 1.51 }, { tipo: 'imagem', arquivo: 'p/i.png', dur: 2 }] });
  const L = M.linhaDoTempo(d);
  assert.deepEqual(L.clipes.map((c) => [c.t0, c.d]), [[0, 1], [1, 1.5], [2.5, 2]]);
  assert.equal(L.total, 4.5);
});

test('argsFfmpeg: corta, ajusta ao quadro, emenda, sobrepõe camadas e mixa em -14 LUFS', () => {
  const d = M.normalizar({ formato: '9:16', clipes: [{ id: 'c1', tipo: 'video', arquivo: 'p/a.mp4', ini: 1, fim: 3, fadeIn: 0.5 }, { id: 'c2', tipo: 'video', arquivo: 'p/mudo.mp4', ini: 0, fim: 2, ajuste: 'conter' }, { id: 'c3', tipo: 'cor', cor: '#112233', dur: 1 }],
    camadas: [{ id: 't1', tipo: 'texto', texto: 'Oi', ini: 0.5, fim: 2, fade: true }, { id: 't2', tipo: 'texto', texto: 'fora', ini: 50, fim: 60 }], audios: [{ id: 'm', arquivo: 'p/m.wav', ini: 1, corte: 2, dur: 30, fadeOut: 1 }] });
  const { args, total } = M.argsFfmpeg(d, { raiz, camadas: [{ id: 't1', png: '/tmp/t1.png' }, { id: 't2', png: '/tmp/t2.png' }], temAudio: { 'p/a.mp4': true }, saida: '/tmp/s.mp4' });
  assert.equal(total, 5);
  const fx = args[args.indexOf('-filter_complex') + 1];
  assert.match(fx, /\[0:v\]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920/);
  assert.match(fx, /\[0:a\]aresample/);                                     // o primeiro tem som
  assert.match(fx, /pad=1080:1920.*\[v1\];anullsrc[^;]*\[a1\]/);            // o segundo não: silêncio no lugar
  assert.match(fx, /concat=n=3:v=1:a=1\[vb\]\[ab\]/);
  assert.match(fx, /overlay=0:0:enable='between\(t,0.5,2\)'/);
  assert.ok(!fx.includes('between(t,50'));                                  // camada depois do fim não entra
  assert.match(fx, /adelay=1000:all=1/);
  assert.match(fx, /amix=inputs=2:normalize=0:duration=first,loudnorm=I=-14/);
  assert.deepEqual(args.slice(args.indexOf('-crf'), args.indexOf('-crf') + 2), ['-crf', '16']);
  assert.ok(args.includes('yuv420p'));
  assert.equal(args[args.indexOf(path.join(raiz, 'p/m.wav')) - 2], '4');     // a trilha é aparada no fim do vídeo (5 − 1)
  assert.throws(() => M.argsFfmpeg(M.normalizar({}), { raiz, saida: 'x' }), /nenhum clipe/);
});

test('exporta um MP4 de verdade com dois clipes, uma cartela, texto e trilha', { skip: !temFfmpeg && 'sem ffmpeg nesta máquina' }, async () => {
  const { id } = M.criar({ titulo: 'Exporta', formato: '9:16' }, o);
  const dir = path.join(raiz, id, 'assets');
  const gera = (...a) => assert.equal(spawnSync(M.ffmpeg(), ['-y', '-v', 'error', ...a]).status, 0);
  gera('-f', 'lavfi', '-i', 'testsrc2=s=640x360:r=30:d=3', '-f', 'lavfi', '-i', 'sine=f=440:d=3', '-shortest', '-pix_fmt', 'yuv420p', path.join(dir, 'a.mp4'));
  gera('-f', 'lavfi', '-i', 'testsrc=s=360x640:r=25:d=2', '-pix_fmt', 'yuv420p', path.join(dir, 'mudo.mp4'));
  gera('-f', 'lavfi', '-i', 'sine=f=220:d=10', path.join(dir, 'm.wav'));
  gera('-f', 'lavfi', '-i', 'color=c=red@0.5:s=270x480,format=rgba', '-frames:v', '1', path.join(dir, 'camada.png'));
  const s = await M.sondar(path.join(dir, 'a.mp4'));
  assert.deepEqual([Math.round(s.dur), s.w, s.h, s.audio], [3, 640, 360, true]);
  assert.equal((await M.sondar(path.join(dir, 'mudo.mp4'))).audio, false);
  const doc = { formato: '9:16', clipes: [{ tipo: 'video', arquivo: `${id}/assets/a.mp4`, ini: 0.5, fim: 2.5, fadeIn: 0.3 }, { tipo: 'video', arquivo: `${id}/assets/mudo.mp4`, ini: 0, fim: 2, vel: 2, ajuste: 'conter' }, { tipo: 'cor', cor: '#203040', dur: 1, fadeOut: 0.5 }],
    camadas: [{ id: 'txt', tipo: 'texto', texto: 'Oi', ini: 0.5, fim: 3, fade: true }], audios: [{ arquivo: `${id}/assets/m.wav`, ini: 0.5, corte: 1, dur: 8, volume: 0.5, fadeOut: 1 }] };
  const png = 'data:image/png;base64,' + fs.readFileSync(path.join(dir, 'camada.png')).toString('base64');
  const j = await M.exportar(id, { doc, camadas: [{ id: 'txt', png }] }, o);
  assert.equal(j.estado, 'rodando');
  const fim = await M.aguardar(j.id);
  assert.equal(fim.estado, 'pronto', fim.erro);
  const out = await M.sondar(path.join(raiz, fim.saida));
  assert.deepEqual([out.w, out.h, out.audio], [270 * 4, 480 * 4, true]);
  assert.ok(Math.abs(out.dur - 4) < 0.15, `duração ${out.dur}`);
  assert.equal(JSON.parse(fs.readFileSync(metaArquivo, 'utf8')).pecas[id].principal, `${id}/out/${id}.mp4`);
  assert.deepEqual(fs.readdirSync(path.join(raiz, id, 'out')), [`${id}.mp4`]);   // sem sobras temporárias
  assert.equal(M.listar(o).find((x) => x.id === id).saida, `${id}/out/${id}.mp4`);
});

test('exportar recusa montagem vazia e mídia que sumiu', async () => {
  const { id } = M.criar({ titulo: 'Vazia' }, o);
  await assert.rejects(M.exportar(id, {}, o), /nenhum clipe/);
  await assert.rejects(M.exportar(id, { doc: { clipes: [{ tipo: 'video', arquivo: `${id}/assets/sumiu.mp4`, ini: 0, fim: 1 }] } }, o), /não existe mais/);
});
