import { test } from 'node:test';
import assert from 'node:assert';
import { SCENES, LINES, DUR } from '../cues.mjs';

test('cenas cobrem 0..DUR sem buracos e cortam na batida', () => {
  assert.equal(SCENES[0].t0, 0);
  assert.equal(SCENES.at(-1).t1, DUR);
  for (let i = 1; i < SCENES.length; i++) {
    assert.equal(SCENES[i].t0, SCENES[i - 1].t1);
    assert.equal((SCENES[i].t0 * 2) % 1, 0, `${SCENES[i].id} t0=${SCENES[i].t0} fora da batida`);
  }
});
test('ordem das cenas é a do roteiro', () => {
  assert.deepEqual(SCENES.map((s) => s.id), ['hook', 'name', 'cura', 'andre', 'bridge', 'flori', 'gsap', 'mosaic', 'close']);
});
test('cada fala começa depois do corte da sua cena', () => {
  for (const s of SCENES) if (s.speechAt != null) assert.ok(s.speechAt >= s.t0 + 0.2, `${s.id}: fala ${s.speechAt} vs corte ${s.t0}`);
});
test('toda linha de texto fica >= 1.2 s parada', () => {
  assert.ok(LINES.length >= 12);
  for (const l of LINES) assert.ok(l.hold >= 1.2, `${l.text} hold=${l.hold.toFixed(2)}`);
});
test('nada da Carol nem da Consulta TTS', () => {
  for (const l of LINES) assert.doesNotMatch(l.text, /santosha|consulta/i);
});
