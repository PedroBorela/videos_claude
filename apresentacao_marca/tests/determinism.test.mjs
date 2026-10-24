import { test } from 'node:test';
import assert from 'node:assert';
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';

// Repetir um t depois de outros seeks tem de dar exatamente os mesmos pixels.
test('seek é puro e independente da ordem', () => {
  const r = spawnSync('node', ['render.mjs', '--stills=10,2,10,0,45.9'], { encoding: 'utf8', timeout: 300000 });
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const h = (n) => crypto.createHash('md5').update(fs.readFileSync(`out/check/still_${n}.jpg`)).digest('hex');
  assert.equal(h('10.00'), h('10.00_b'));
  assert.notEqual(h('10.00'), h('2.00'));
});

// Painéis reaproveitados entre cenas com imagens de tamanhos diferentes (desktop × celular) e fontes
// carregadas por demanda: a frame tem de sair igual num processo novo e depois de outras cenas.
test('frame independe do que foi pintado antes (texturas e fontes)', () => {
  const a = spawnSync('node', ['render.mjs', '--stills=25,17.8'], { encoding: 'utf8', timeout: 300000 });
  assert.equal(a.status, 0, a.stderr);
  const fresh25 = fs.readFileSync('out/check/still_25.00.jpg'), fresh178 = fs.readFileSync('out/check/still_17.80.jpg');
  const b = spawnSync('node', ['render.mjs', '--stills=12,17.8,25'], { encoding: 'utf8', timeout: 300000 });
  assert.equal(b.status, 0, b.stderr);
  const md5 = (x) => crypto.createHash('md5').update(x).digest('hex');
  assert.equal(md5(fs.readFileSync('out/check/still_25.00.jpg')), md5(fresh25), 't=25 mudou depois de pintar t=12');
  assert.equal(md5(fs.readFileSync('out/check/still_17.80.jpg')), md5(fresh178), 't=17.8 mudou depois de pintar t=12');
});
