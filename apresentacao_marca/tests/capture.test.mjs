import { test } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import ffmpeg from 'ffmpeg-static';
import { PLANS } from '../capture/plans.mjs';

const FPS = 30;
// Desvio padrão de luminância de um frame: ~0 = frame chapado (branco/preto/carregando).
const lumaStd = (file) => {
  const r = spawnSync(ffmpeg, ['-hide_banner', '-i', file, '-vf', 'format=gray,scale=160:-1', '-f', 'rawvideo', '-'], { maxBuffer: 1 << 26 });
  const px = r.stdout; let s = 0, s2 = 0;
  for (const v of px) { s += v; s2 += v * v; }
  const m = s / px.length; return Math.sqrt(s2 / px.length - m * m);
};

for (const p of PLANS) {
  test(`captura ${p.id}`, () => {
    const dir = `capture/${p.id}`;
    assert.ok(fs.existsSync(`${dir}/meta.json`), `${dir}/meta.json não existe`);
    const meta = JSON.parse(fs.readFileSync(`${dir}/meta.json`, 'utf8'));
    assert.equal(meta.frames, Math.round(p.dur * FPS));
    assert.equal(fs.readdirSync(dir).filter((f) => f.endsWith('.jpg')).length, meta.frames);
    for (const k of [0, 0.25, 0.5, 0.75, 0.999]) {
      const f = `${dir}/f${String(Math.floor(k * meta.frames)).padStart(4, '0')}.jpg`;
      assert.ok(lumaStd(f) > 20, `${f} parece chapado`);
    }
    for (const re of p.verify) assert.ok(meta.found.includes(String(re)), `${p.id}: não achou ${re}`);
    assert.equal(meta.forbidden, false, `${p.id}: texto proibido visível na captura`);
    for (const k of Object.keys(p.targets)) assert.equal(meta.targets[k]?.length, meta.frames, `${p.id}: alvo ${k}`);
  });
}
