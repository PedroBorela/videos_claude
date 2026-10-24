// Subtitle cues from the same rules the picture uses (film.js) → out/subs.json, and the hold-time assertion.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { setLines, subs } from './film.js';
const HERE = dirname(fileURLToPath(import.meta.url));
const lines = JSON.parse(readFileSync(join(HERE, 'lines.json'), 'utf8'));
setLines(lines);
const cues = subs();
cues.forEach((c, i) => {
  const L = lines[i], speech = L.end - L.words[0][1];
  if (c.t1 - c.t0 < Math.max(1.8, speech + .6) - 1e-6) throw new Error(`${L.id} on screen ${(c.t1 - c.t0).toFixed(2)} s, needs ${Math.max(1.8, speech + .6).toFixed(2)} s`);
});
mkdirSync(join(HERE, 'out'), { recursive: true });
writeFileSync(join(HERE, 'out', 'subs.json'), JSON.stringify(cues, null, 1));
console.log(cues.length, 'cues ok');
