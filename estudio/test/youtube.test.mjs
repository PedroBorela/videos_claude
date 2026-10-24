import test from 'node:test';
import assert from 'node:assert/strict';
import { idYoutube, codigoVideo, fonteYoutube, promptAnalise, temAudioNoLog } from '../videoia.mjs';

test('temAudioNoLog: reconhece um mp4 só com vídeo (reel DASH sem som)', () => {
  assert.equal(temAudioNoLog('  Stream #0:0[0x1](und): Video: vp9 (Profile 0), 1080x1920'), false);
  assert.equal(temAudioNoLog('  Stream #0:0[0x1](und): Video: h264\n  Stream #0:1[0x2](und): Audio: aac (LC), 44100 Hz'), true);
});

test('reconhece os links do YouTube (watch, youtu.be, shorts, live, embed) e não confunde com reel', () => {
  for (const u of ['https://www.youtube.com/watch?v=jNQXAC9IVRw', 'https://youtube.com/watch?feature=share&v=jNQXAC9IVRw&t=3', 'https://youtu.be/jNQXAC9IVRw?si=x', 'https://www.youtube.com/shorts/jNQXAC9IVRw', 'https://m.youtube.com/watch?v=jNQXAC9IVRw', 'https://www.youtube.com/live/jNQXAC9IVRw', 'https://www.youtube.com/embed/jNQXAC9IVRw']) assert.equal(idYoutube(u), 'jNQXAC9IVRw', u);
  assert.equal(idYoutube('https://www.instagram.com/reel/DeZgoKJP__H/'), null);
  assert.equal(codigoVideo('https://youtu.be/jNQXAC9IVRw'), 'yt-jNQXAC9IVRw');
  assert.equal(codigoVideo('https://www.instagram.com/reel/DeZgoKJP__H/'), 'DeZgoKJP__H');
});

test('fonteYoutube: data, números, @ do canal, tamanho do quadro e link de shorts', () => {
  const j = { id: 'abcdefghijk', title: 'Título', description: 'desc', upload_date: '20261021', view_count: 1500, like_count: 90, comment_count: null, uploader_id: '@canal', channel: 'Canal X', duration: 61, width: 1080, height: 1920 };
  const f = fonteYoutube(j, 'https://www.youtube.com/shorts/abcdefghijk');
  assert.deepEqual([f.id, f.tipo, f.data, f.views, f.curtidas, f.comentarios, f.dono, f.canal, f.largura, f.altura], ['yt-abcdefghijk', 'youtube', '2026-10-21', 1500, 90, null, 'canal', 'Canal X', 1080, 1920]);
  assert.equal(f.url, 'https://www.youtube.com/shorts/abcdefghijk');
  assert.equal(fonteYoutube({ ...j, uploader_id: '' }, 'https://youtu.be/abcdefghijk').dono, 'Canal X');
});

test('prompt de vídeo do YouTube fala em vídeo, título, canal e descrição', () => {
  const din = { dur: 10, cortes: 0, cortesPorMin: 0, planoMedio: 10, planoMaisLongo: 10, primeiroCorte: null, palavras: 0, palavrasPorMin: null, primeiraFala: null, fala: 0 };
  const p = promptAnalise({ meta: { tipo: 'youtube', titulo: 'Meu título', canal: 'Canal X', dono: 'canal', legenda: 'a descrição' }, din, cenas: [], segmentos: [] });
  assert.match(p, /vídeo do YouTube/);
  assert.match(p, /título: Meu título/);
  assert.match(p, /canal: Canal X/);
  assert.match(p, /descrição: a descrição/);
  assert.doesNotMatch(promptAnalise({ meta: { dono: 'x', legenda: 'l' }, din, cenas: [], segmentos: [] }), /YouTube/);
});
