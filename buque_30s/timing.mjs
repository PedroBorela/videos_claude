// timing.mjs: WHEN everything happens, read from the attendant's trimmed takes (prep.py -> voice/clips.json, tools/words.py -> voice/words.json).
//   node timing.mjs -> timing.json + timing.js (window.TIMING)
// One scene per talking clip (each clip is one script beat); captions are chunked from the spoken words.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = import.meta.dirname;
const CL = JSON.parse(fs.readFileSync(path.join(ROOT, 'voice/clips.json'), 'utf8'));
const V = JSON.parse(fs.readFileSync(path.join(ROOT, 'voice/words.json'), 'utf8'));

// whisper spelling -> on-screen spelling
const FIX = { bokeh: 'buquê', buque: 'buquê', 'buquê,': 'buquê,', ponta: 'ponto', '30': '30' };
const W = V.words.map((x) => {
  const bare = x.w.replace(/[,.?:!]+$/, ''), k = bare.toLowerCase();
  return { ...x, w: FIX[k] ? FIX[k] + x.w.slice(bare.length) : x.w };
});

const vodur = CL.frames / CL.fps;
const END_CARD = 1.6;                 // logo card after the last word
const DUR = +(vodur + END_CARD).toFixed(3);
const scenes = CL.clips.map((c, i) => ({ id: i + 1, clip: c.id, t: c.t0, end: i < CL.clips.length - 1 ? CL.clips[i + 1].t0 : DUR, f0: c.f0, n: c.n,
  jumps: c.jumps.map((j) => +(c.t0 + j).toFixed(3)) }));
// words belong to the clip their middle falls in
for (const s of scenes) {
  const cEnd = s.t + s.n / CL.fps;
  const idx = W.map((w, i) => [i, (w.t0 + w.t1) / 2]).filter(([, m]) => m >= s.t && m < cEnd).map(([i]) => i);
  s.w0 = idx.length ? idx[0] : 0; s.w1 = idx.length ? idx[idx.length - 1] + 1 : 0;
}

const STOP = new Set(['o', 'a', 'os', 'as', 'de', 'do', 'da', 'um', 'uma', 'ao', 'em', 'no', 'na', 'e', 'ou', 'que', 'se', 'com', 'por', 'para', 'é', 'mais', 'algo', 'pede', 'dela', 'pra']);
const chunks = [];
for (const s of scenes) {
  let cur = [];
  const flush = () => { if (cur.length) chunks.push({ scene: s.id, words: cur }); cur = []; };
  for (let i = s.w0; i < s.w1; i++) {
    const w = W[i], len = cur.reduce((n, x) => n + x.w.length + 1, 0) + w.w.length;
    if (cur.length && (cur.length >= 3 || len > 18)) {
      const carry = []; while (cur.length > 1 && STOP.has(cur[cur.length - 1].w.toLowerCase())) carry.unshift(cur.pop());
      flush(); cur = carry;
    }
    cur.push(w);
    if (/[,.?:!]$/.test(w.w)) flush();
  }
  flush();
}
chunks.forEach((c, i) => {
  const s = scenes[c.scene - 1], nx = chunks[i + 1];
  c.t = Math.max(s.t, +(c.words[0].t0 - .04).toFixed(3));
  c.end = nx && nx.scene === c.scene ? +(nx.words[0].t0 - .04).toFixed(3) : Math.min(s.end, c.words[c.words.length - 1].t1 + .5);
  c.text = c.words.map((x) => x.w.replace(/[,.:!?]+$/, '')).join(' ');
  c.words = c.words.map((x) => [x.w.replace(/[,.:!?]+$/, ''), x.t0, x.t1]);
});

const out = { source: 'voice/clips.json + voice/words.json (x' + CL.speed + ')', dur: DUR, vodur: +vodur.toFixed(3), faceFrames: CL.frames, broll: CL.broll,
  words: W.map((x) => [x.w, x.t0, x.t1]), scenes, chunks };
fs.writeFileSync(path.join(ROOT, 'timing.json'), JSON.stringify(out, null, 1));
fs.writeFileSync(path.join(ROOT, 'timing.js'), 'window.TIMING=' + JSON.stringify(out) + ';\n');
console.log(`timing: ${scenes.length} scenes, ${chunks.length} captions, ${DUR} s`);
scenes.forEach((s) => console.log(s.id, s.clip, s.t.toFixed(2), (s.end - s.t).toFixed(2), 'jumps', s.jumps.join(','), '|', W.slice(s.w0, s.w1).map((x) => `${x.w}@${x.t0.toFixed(2)}`).join(' ')));
