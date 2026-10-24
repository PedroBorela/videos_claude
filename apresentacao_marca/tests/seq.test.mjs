import { test } from 'node:test';
import assert from 'node:assert';
import { spawnSync } from 'node:child_process';
import ffmpeg from 'ffmpeg-static';

// Luminância média de uma região do still (0..255).
const meanLuma = (file, x, y, w, h) => {
  const r = spawnSync(ffmpeg, ['-hide_banner', '-i', file, '-vf', `crop=${w}:${h}:${x}:${y},format=gray,scale=64:-1`, '-f', 'rawvideo', '-'], { maxBuffer: 1 << 24 });
  let s = 0; for (const v of r.stdout) s += v; return s / r.stdout.length;
};

// Primeiro seek do processo já em t=12: a textura do painel tem de estar decodificada, não preta.
test('painel do site aparece no primeiro seek (sem pré-carga)', () => {
  const r = spawnSync('node', ['render.mjs', '--stills=12'], { encoding: 'utf8', timeout: 300000 });
  assert.equal(r.status, 0, r.stderr);
  assert.doesNotMatch(r.stderr, /BLOCKED external/);
  const l = meanLuma('out/check/still_12.00.jpg', 240, 760, 600, 400);
  assert.ok(l > 25, `centro do painel escuro demais: ${l.toFixed(1)}`);
});
