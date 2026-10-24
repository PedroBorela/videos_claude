// timing.mjs: the single source of truth for WHEN each narration line is spoken.
//   node timing.mjs            → timing.json
// With voice/words.json (faster-whisper word timestamps of Pedro's recording, made by tools/transcribe.py) the lines
// are aligned to the real voice. Without it, a speaking-rate estimate stands in, so the film can be built before the
// recording exists; everything downstream (picture, captions, sound) reads timing.json and retimes by itself.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const lines = JSON.parse(fs.readFileSync(path.join(ROOT, 'lines.json'), 'utf8'));
const WORDS = path.join(ROOT, 'voice', 'words.json');
const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

let out;
if (fs.existsSync(WORDS)) {
  // whisper words: [{w, t0, t1}] for the whole take; walk the script and match words in order
  const W = JSON.parse(fs.readFileSync(WORDS, 'utf8')).words;
  let k = 0;
  out = lines.map(L => {
    const toks = (L.say || L.text).split(/\s+/).filter(Boolean), words = [];
    for (const tok of toks) {
      const n = norm(tok);
      let j = k, found = -1;
      for (; j < Math.min(W.length, k + 6); j++) if (norm(W[j].w) === n || (n.length > 3 && norm(W[j].w).startsWith(n.slice(0, 4)))) { found = j; break; }
      if (found < 0) found = Math.min(k, W.length - 1);
      words.push([tok, W[found].t0, W[found].t1]); k = found + 1;
    }
    for (let i = 1; i < words.length; i++) if (words[i][1] < words[i - 1][2]) words[i][1] = words[i - 1][2];
    return { id: L.id, text: L.text, keys: L.keys || [], t: words[0][1], d: words[words.length - 1][2] - words[0][1], words: words.map(([w, a, b]) => [w, +(a - words[0][1]).toFixed(3), +(b - words[0][1]).toFixed(3)]) };
  });
  // the take starts on its first word; 0.3 s of picture before Pedro speaks
  const OFFSET = .3;
  out.forEach(l => { l.t = +(l.t + OFFSET).toFixed(3); });
  const last = out[out.length - 1];
  out = { source: 'voice', voiceOffset: OFFSET, lines: out, dur: +(last.t + last.d + lines[lines.length - 1].gap).toFixed(3) };
} else {
  // estimate: ~16.5 spoken characters a second, a little longer on stressed words and before punctuation
  const RATE = 16.5;
  let t = 0.35;
  const L2 = lines.map(L => {
    const toks = (L.say || L.text).split(/\s+/).filter(Boolean), words = [];
    let lt = 0;
    toks.forEach((w, i) => {
      const d = Math.max(.16, (w.replace(/[^\p{L}\p{N}]/gu, '').length + 1) / RATE) + (/[,.:]$/.test(w) ? .08 : 0) + (/\.\.\.$/.test(w) ? .25 : 0);
      words.push([L.text.split(/\s+/)[i] ?? w, +lt.toFixed(3), +(lt + d).toFixed(3)]); lt += d;
    });
    const o = { id: L.id, text: L.text, keys: L.keys || [], t: +t.toFixed(3), d: +lt.toFixed(3), words };
    t += lt + L.gap; return o;
  });
  out = { source: 'estimate', lines: L2, dur: +t.toFixed(3) };
}
fs.writeFileSync(path.join(ROOT, 'timing.json'), JSON.stringify(out, null, 1));
console.log(`timing (${out.source}): ${out.lines.length} lines, ${out.dur.toFixed(2)} s`);
