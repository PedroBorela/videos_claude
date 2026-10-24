import { test } from 'node:test';
import assert from 'node:assert';
import { spawnSync } from 'node:child_process';

// glyphString é a mesma função que glyphText usa para desenhar.
test('glifos resolvem no texto exato ao fim da montagem e são estáveis', () => {
  const r = spawnSync('node', ['render.mjs', '--test=hud'], { encoding: 'utf8', timeout: 300000 });
  assert.equal(r.status, 0, r.stderr);
  const o = JSON.parse(r.stdout.trim().split('\n').at(-1));
  assert.equal(o.end, 'Agenda aberta para novos projetos');
  assert.notEqual(o.mid, o.end);
  assert.equal(o.mid.length, o.end.length);
  assert.equal(o.mid, o.mid2, 'mesmo t tem de dar a mesma string');
  assert.equal(o.before, '');
});
