// timing.mjs: WHEN everything happens, read from Pedro's trimmed voice (prep.py -> voice/words.json).
//   node timing.mjs -> timing.json + timing.js (window.TIMING)
// Each scene starts on an anchor word (searched in order through the transcript); captions are chunked from the spoken words.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = import.meta.dirname;
const V = JSON.parse(fs.readFileSync(path.join(ROOT, 'voice/words.json'), 'utf8'));
const W = V.words.map((x) => ({ ...x }));
// whisper spelling -> what Pedro said / what the screen should read
const fix = { 'tenham': 'têm', 'corria': 'corrigia', 'estas': 'essas', 'desta': 'dessa', 'as': 'às' };
W.forEach((x, i) => {
  const bare = x.w.replace(/[,.?:!]+$/, '');
  if (bare === 'as' && W[i + 1]?.w.startsWith('informa')) x.w = 'às';
  else if (bare !== 'as' && fix[bare]) x.w = fix[bare] + x.w.slice(bare.length);
});
// "70 %" -> one word "70%"
for (let i = 0; i < W.length - 1; i++) if (W[i].w === '70' && W[i + 1].w.startsWith('%')) { W[i].w = '70%'; W[i].t1 = W[i + 1].t1; W.splice(i + 1, 1); }

const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9%]/g, '');
let cursor = 0;
const find = (phrase) => {
  const p = phrase.split(' ').map(norm);
  for (let i = cursor; i < W.length; i++) if (p.every((q, k) => W[i + k] && norm(W[i + k].w) === q)) { cursor = i + 1; return i; }
  throw Error('anchor not found: ' + phrase);
};
// scene id -> anchor phrase (first words of the stretch it covers)
const PLAN = [
  [1, 'hook', 'a ia acabou'],
  [2, 'cnn', 'no dia 21'],
  [3, 'forbes', 'no que especialistas'],
  [4, 'bbc', 'gerando ate'],
  [5, 'php', 'veja bem'],
  [6, 'reuters', 'uma linguagem'],
  [7, 'falhas', 'mas no dia'],
  [8, 'servidor', 'que poderiam'],
  [9, 'guardian', 'e uma vez'],
  [10, 'meta', 'vale lembrar'],
  [11, 'aljazeera', 'e tao grave'],
  [12, 'versoes', 'com o pacote'],
  [13, 'tirar', 'precisariam'],
  [14, 'paises', 'e muitos'],
  [15, 'louca', 'mas aqui'],
  [16, 'fortune', 'uma dessas'],
  [17, 'wiz', 'e so foi'],
  [18, 'hacker', 'o unico'],
  [19, 'manchete', 'e podem ser'],
];
const starts = PLAN.map(([, , p]) => find(p));
const TAIL = 3.2;   // end card after the last word (follow CTA from the brief)
const DUR = +(V.vodur + TAIL).toFixed(3);
const scenes = PLAN.map(([id, key], i) => ({ id, key, w0: starts[i], t: i ? +(W[starts[i]].t0 - .06).toFixed(3) : 0 }));
scenes.forEach((s, i) => { s.end = i < scenes.length - 1 ? scenes[i + 1].t : +(V.vodur + .25).toFixed(3); s.w1 = i < scenes.length - 1 ? scenes[i + 1].w0 : W.length; });
scenes.push({ id: 20, key: 'fim', w0: W.length, w1: W.length, t: scenes[scenes.length - 1].end, end: DUR });

const STOP = new Set(['o', 'a', 'os', 'as', 'de', 'do', 'da', 'um', 'uma', 'ao', 'aos', 'em', 'no', 'na', 'nos', 'nas', 'e', 'ou', 'que', 'se', 'com', 'seus', 'por', 'para', 'das', 'dos', 'é', 'às']);
// captions: <=3 words / <=18 chars, break after punctuation, never across a scene cut
const chunks = [];
for (const s of scenes) {
  let cur = [];
  const flush = () => { if (cur.length) chunks.push({ scene: s.id, words: cur }); cur = []; };
  for (let i = s.w0; i < s.w1; i++) {
    const w = W[i], len = cur.reduce((n, x) => n + x.w.length + 1, 0) + w.w.length;
    if (cur.length && (cur.length >= 3 || len > 18)) {
      const carry = []; while (cur.length > 1 && STOP.has(cur[cur.length - 1].w.toLowerCase())) carry.unshift(cur.pop());
      if (cur.every((x) => STOP.has(x.w.toLowerCase()))) { cur.push(...carry); carry.length = 0; }
      flush(); cur = carry;
    }
    cur.push(w);
    if (/[,.?:!]$/.test(w.w)) flush();
  }
  flush();
}
chunks.forEach((c, i) => {
  const s = scenes[c.scene - 1], nx = chunks[i + 1];
  c.t = Math.max(s.t, +(c.words[0].t0 - .05).toFixed(3));
  c.end = nx && nx.scene === c.scene ? +(nx.words[0].t0 - .05).toFixed(3) : Math.min(s.end, +(c.words[c.words.length - 1].t1 + .5).toFixed(3));
  c.text = c.words.map((x) => x.w.replace(/[,.:!]+$/, '')).join(' ');
  c.words = c.words.map((x) => [x.w.replace(/[,.:!]+$/, ''), x.t0, x.t1]);
});

const out = { source: 'voice/words.json (prep.py: 11 takes trimmed, x' + V.speed + ')', dur: DUR, vodur: V.vodur, words: W.map((x) => [x.w, x.t0, x.t1]), scenes, chunks };
fs.writeFileSync(path.join(ROOT, 'timing.json'), JSON.stringify(out, null, 1));
fs.writeFileSync(path.join(ROOT, 'timing.js'), 'window.TIMING=' + JSON.stringify(out) + ';\n');
console.log(`timing: ${scenes.length} scenes, ${chunks.length} captions, ${DUR} s`);
scenes.forEach((s) => console.log(String(s.id).padStart(2), s.key.padEnd(10), s.t.toFixed(2), (s.end - s.t).toFixed(2), W.slice(s.w0, s.w1).map((x) => x.w).join(' ')));
