// srt.mjs: events.json SUBS → engenharia-reversa-02.srt (the narration as it was scripted, timed to the voice)
import fs from 'node:fs';
const { SUBS } = JSON.parse(fs.readFileSync(new URL('./events.json', import.meta.url), 'utf8'));
const ts = s => { const ms = Math.round(s * 1000), h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, sec = Math.floor(ms / 1000) % 60; return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`; };
fs.writeFileSync(new URL('./engenharia-reversa-02.srt', import.meta.url), SUBS.map((s, i) => `${i + 1}\n${ts(s.t0)} --> ${ts(s.t1)}\n${s.text}\n`).join('\n'));
console.log(`srt: ${SUBS.length} cues`);
