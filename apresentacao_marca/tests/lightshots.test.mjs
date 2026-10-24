import { test } from 'node:test';
import assert from 'node:assert';
import { spawnSync } from 'node:child_process';
import ffmpeg from 'ffmpeg-static';

// Fração de pixels claros (luma > 170) numa região do still.
const brightFrac = (file, x, y, w, h) => {
  const r = spawnSync(ffmpeg, ['-hide_banner', '-i', file, '-vf', `crop=${w}:${h}:${x}:${y},format=gray`, '-f', 'rawvideo', '-'], { maxBuffer: 1 << 26 });
  let n = 0; for (const v of r.stdout) if (v > 170) n++; return n / r.stdout.length;
};

test('planos de luz feitos em código: fibras na ponte e whip no mosaico', () => {
  const r = spawnSync('node', ['render.mjs', '--stills=19.3,35.15'], { encoding: 'utf8', timeout: 300000 });
  assert.equal(r.status, 0, r.stderr);
  const fib = brightFrac('out/check/still_19.30.jpg', 0, 1260, 1080, 490);
  assert.ok(fib > 0.002, `fibras: ${(fib * 100).toFixed(3)}% claros abaixo do painel`);
  const whip = brightFrac('out/check/still_35.15.jpg', 0, 300, 60, 1200);
  assert.ok(whip > 0.005, `whip: ${(whip * 100).toFixed(3)}% claros na borda esquerda`);
});
