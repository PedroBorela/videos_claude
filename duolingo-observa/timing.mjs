// timing.mjs: WHEN everything happens, read from Pedro's trimmed voice (prep.py -> voice/words_vo.json).
//   node timing.mjs -> timing.json + timing.js (window.TIMING)
// Scenes start on the first word of each of the 19 script beats; captions are chunked from the spoken words.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = import.meta.dirname;
const V = JSON.parse(fs.readFileSync(path.join(ROOT, 'voice/words_vo.json'), 'utf8'));

// whisper spelling -> on-screen spelling (merge "Wi" "-Fi,"); MAP[i] = index in W of whisper word i
const W = [], MAP = [];
for (const x of V.words) {
  if (x.w.startsWith('-') && W.length) { const p = W[W.length - 1]; p.w += x.w; p.t1 = x.t1; MAP.push(W.length - 1); continue; }
  MAP.push(W.length); W.push({ ...x });
}
const fix = { 'prevê': 'prever', 'Comente': 'Comenta', 'Há': 'A' };   // the re-recorded line 4 says "A chance"; whisper hears "Há"
W.forEach((x) => { const bare = x.w.replace(/[,.?:!]+$/, ''); if (fix[bare]) x.w = fix[bare] + x.w.slice(bare.length); });

// first whisper word of each of the 19 script beats (the reference's cuts), checked against voice/idx.txt
// from scene 5 on, shifted by the word-count difference of the re-recorded line 4 (prep.py `splice`)
const ANCHOR = [0, 9, 16, 31, 36, 44, 56, 59, 71, 81, 89, 104, 116, 125, 142, 148, 160, 169, 178].map((i, k) => (k >= 4 ? i + (V.splice || 0) : i));
const starts = ANCHOR.map((i) => MAP[i]);
const DUR = +(V.vodur + .8).toFixed(3);
const scenes = starts.map((k, i) => ({ id: i + 1, w0: k, t: i ? +(W[k].t0 - .04).toFixed(3) : 0 }));
scenes.forEach((s, i) => { s.end = i < scenes.length - 1 ? scenes[i + 1].t : DUR; s.w1 = i < scenes.length - 1 ? scenes[i + 1].w0 : W.length; });

const STOP = new Set(['o', 'a', 'os', 'as', 'de', 'do', 'da', 'um', 'uma', 'ao', 'em', 'no', 'na', 'e', 'ou', 'que', 'se', 'com', 'sua', 'por', 'para', 'das', 'dos', 'numa', 'é']);
// captions: ≤3 words / ≤20 chars, break after punctuation, never across a scene cut
const chunks = [];
for (const s of scenes) {
  let cur = [];
  const flush = () => { if (cur.length) chunks.push({ scene: s.id, words: cur }); cur = []; };
  for (let i = s.w0; i < s.w1; i++) {
    const w = W[i], len = cur.reduce((n, x) => n + x.w.length + 1, 0) + w.w.length;
    if (cur.length && (cur.length >= 3 || len > 20)) {
      // never end a caption on a little word ("pessoas usando o / app"): carry it to the next one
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
  if (c === chunks.find((x) => x.scene === c.scene)) c.t = s.t;
  c.end = nx && nx.scene === c.scene ? +(nx.words[0].t0 - .05).toFixed(3) : s.end;
  c.text = c.words.map((x) => x.w.replace(/[,.:!]+$/, '')).join(' ');
  c.words = c.words.map((x) => [x.w.replace(/[,.:!]+$/, ''), x.t0, x.t1]);
});

const out = { source: 'voice/words_vo.json (prep.py: trimmed take x' + V.speed + ')', dur: DUR, vodur: V.vodur, faceFrames: V.faceFrames, words: W.map((x) => [x.w, x.t0, x.t1]), scenes, chunks };
fs.writeFileSync(path.join(ROOT, 'timing.json'), JSON.stringify(out, null, 1));
fs.writeFileSync(path.join(ROOT, 'timing.js'), 'window.TIMING=' + JSON.stringify(out) + ';\n');
console.log(`timing: ${scenes.length} scenes, ${chunks.length} captions, ${DUR} s`);
scenes.forEach((s) => console.log(s.id, s.t.toFixed(2), (s.end - s.t).toFixed(2), W.slice(s.w0, s.w1).map((x) => x.w).join(' ')));
