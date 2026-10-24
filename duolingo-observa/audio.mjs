// Mix: Pedro's trimmed voice (prep.py) + SFX from sfx_lib placed on the same voice events the film reads + seeded sub thumps on cuts.
// No music bed (PEDIDO: "Trilha: sem"). Writes out/mix.wav (-14 LUFS, -1 dBTP) and beats.json (the event grid: contact sheet + hits).
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { spawnSync } from 'node:child_process';
import { writeWav } from '../showreel/score.mjs';
const req = createRequire(new URL('../showreel/package.json', import.meta.url)); const ff = req('ffmpeg-static');
const R = import.meta.dirname, SR = 48000, T = JSON.parse(fs.readFileSync(path.join(R, 'timing.json'))), DUR = T.dur, N = Math.ceil(DUR * SR);
fs.mkdirSync(path.join(R, 'out'), { recursive: true });
const L = new Float32Array(N), Q = new Float32Array(N);
function decode(f, af = 'anull') { const p = spawnSync(ff, ['-v', 'error', '-i', f, '-af', af, '-ar', '48000', '-ac', '1', '-f', 'f32le', '-'], { maxBuffer: 80e6 }); if (p.status) throw Error(p.stderr.toString()); return new Float32Array(p.stdout.buffer, p.stdout.byteOffset, p.stdout.length / 4); }
function add(a, t, gain, pan = 0, max = Infinity) { const n = Math.min(a.length, Math.floor(max * SR)), p = Math.round(t * SR), l = Math.cos((pan + 1) * Math.PI / 4), r = Math.sin((pan + 1) * Math.PI / 4); for (let k = 0; k < n; k++) { const i = p + k; if (i < 0 || i >= N) continue; const fade = Math.min(1, k / 96, (n - k) / 400), v = a[k] * gain * fade; L[i] += v * l; Q[i] += v * r; } }

// same word lookup as film.js
const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
function wt(id, w, n = 0) { const s = T.scenes[id - 1]; let k = -1; for (let i = s.w0; i < s.w1; i++) if (norm(T.words[i][0]).startsWith(norm(w)) && ++k === n) return T.words[i][1]; throw Error(`word ${w} in ${id}`); }
const S = T.scenes.map((s) => s.t);

// VO: gentle compression + presence
const vo = decode(path.join(R, 'voice/vo.wav'), 'highpass=f=80,acompressor=threshold=0.08:ratio=2.5:attack=6:release=90:makeup=1.3,equalizer=f=3000:t=q:w=1.2:g=2,equalizer=f=250:t=q:w=1:g=-2');
add(vo, 0, 1.0);

const cues = []; const c = (s, t, g, pan = 0, max) => cues.push({ sound: s, t: +t.toFixed(3), gain: g, pan, max });
// Pedro: "toda vez que um texto estiver destacado faça barulho de clique" — one click sound for every highlight
// v4: he asked for "o som de typing ou uma pequena parte de macbook keyboard" -> single keystrokes cut from macbook_keyboard,
// rotated so consecutive highlights sound like real typing
const KEY_AT = [.02, .165, .27, .415, .54, .725], HLT = [];
const hl = (t, pan = 0) => { const k = HLT.length % KEY_AT.length; HLT.push(t); cues.push({ sound: 'key', k, t: +t.toFixed(3), gain: .3, pan }); };
const CODE = [3, 6, 8, 11, 12, 14, 16, 18], FACE = [1, 5, 9, 13, 19], PHONE = [4, 7, 10];
// every cut: a sub thump + a texture that says what we cut to
S.forEach((t, i) => {
  const id = i + 1; if (id > 1 && id !== 17) c('sub', t, .4);
  if (CODE.includes(id)) { c('digital_click', t + .01, .07, -.2); c('typing_short', t + .03, .045, .15, .5); }
  if (FACE.includes(id) && id > 1) c('woosh', t - .06, .06, .2);
  if (PHONE.includes(id) && id !== 4 && id !== 12) c('switch', t + .01, .07, .1);
});
// 1 hook
c('basscrack', .0, .1); c('ui_pop', wt(1, 'duolingo') + .02, .09, .35); c('crispy_click', wt(1, 'mantem'), .05);
// 2 UI world drop + counter
c('deep_whoosh', S[1] - .04, .1); c('data_loading', wt(2, '50'), .045, -.1, .55); c('confirm', wt(2, '50') + .55, .06, -.2);
// 3 churn: selection, number computing, locks, a week of runs, dive
hl(wt(3, 'calculam') - .1, -.2); c('scitech', wt(3, 'calculam') + .05, .05, .2, .9); c('confirm', wt(3, 'numero') + .1, .08);
for (let i = 0; i < 7; i++) c('button_3', wt(3, 'todo') + i * .07, .035, -.3 + i * .1);
c('reverse_suck_hit', S[3], .1); c('sub', S[3], .5);
// 4 phone + "do you wish to go back?"
c('open_ui', S[3] + .3, .07, .3);
// 5 signals behind Pedro
for (let i = 0; i < 6; i++) c('ui_pop', wt(5, 'reune') + i * .1, .04, i % 2 ? .35 : -.35);
c('crispy_click', wt(5, 'sinais'), .05);
// 6 entry point selections
['notificacao', 'widget', 'icone', 'licoes'].forEach((w, i) => hl(wt(6, w), i % 2 ? .25 : -.25));
// 7 wrong answer
c('negative_glitch_1', S[6] + .6, .07, -.2); hl(S[6] + .62, .3);
// 8 session + crash
hl(S[7] + .05, -.2); c('negative_glitch_2', wt(8, 'falhou'), .05, .2); hl(wt(8, 'falhou'), .2);
// 9 turn
c('crispy_click', wt(9, 'so'), .045); c('crispy_click', wt(9, 'agir'), .05);
// 10 the reminder lands
c('confirm', wt(10, 'hora') - .05, .09, .1);   // the Duo notification
// 11 wifi + networks + dive
hl(wt(11, 'wi-fi')); [0, 1, 2].forEach((i) => c('button_2', wt(11, 'registros') + i * .16, .045, -.2 + i * .2));
c('reverse_suck_hit', S[11], .09); c('sub', S[11], .45);
// 12 fingerprint, days climbing
hl(S[11] + .1, -.2); hl(wt(12, 'quantos'), .2); hl(wt(12, 'dias'));
hl(wt(12, 'apareceu'), -.2); hl(wt(12, 'apareceu') + .12, .2); c('data_loading', wt(12, 'isso'), .04, 0, .9);
// 13 home
hl(wt(13, 'casa'), -.3); hl(wt(13, 'antes'), .3);
// 14 ringer modes + notification while silent
['silencioso', 'normal', 'vibracao', 'notificacao'].forEach((w, i) => hl(wt(14, w), -.3 + i * .2));
c('confirm', wt(14, 'chega'), .08, .1);
// 15 frame break + toggle
c('deep_whoosh', S[14] - .03, .09); c('glass', S[14] + .12, .05, .2); c('ui_pop', wt(15, 'desliga') + .08, .11, .2);   // the toggle switching off (Pedro picked ui_pop)
// 16-17 categories
hl(wt(16, 'pode'), -.2); hl(wt(16, 'ligue'), .2);
['importantes', 'progresso', 'amigo'].forEach((w, i) => hl(wt(17, w), -.2 + i * .2));
// 18 strings + streak card
hl(S[17] + .05); hl(wt(18, 'ranking'), -.2); hl(wt(18, 'sequencia'), .2);
c('ui_pop', wt(18, 'sequencia') + .05, .07, .35); c('gleam', wt(18, 'sequencia') + .15, .05, .35);
// 19 pull-back reveal, checklist, scheduled reminder
const tp = wt(19, 'planejada'); c('deep_whoosh', tp - .05, .1); c('ui_animations', tp + .1, .04, .2, 1.0);
for (let i = 0; i < 8; i++) c('crispy_click', tp + .45 + i * .11, .04, .35);
const tb = tp + .45 + 8 * .11 + .1; c('data_loading', tb, .04, -.2, 1.3); c('success_ui', tb + 1.3, .07, -.1);
c('chime', T.vodur + .1, .045);

// ---- extra layer (Pedro: "mais efeitos sfx pra ficar mais dinâmico") ----
// a soft tick on every caption change, alternating left/right
const est = JSON.parse(fs.readFileSync(path.join(R, 'estudio.json'), 'utf8')).controles;
const HLW = new Set(String(est.destaques?.valor || '').split(',').map((x) => norm(x.trim())).filter(Boolean));
T.chunks.forEach((ch, i) => {
  const pan = i % 2 ? .3 : -.3;
  if (ch.words.some(([w]) => HLW.has(norm(w)))) { if (!HLT.some((x) => Math.abs(x - (ch.t + .03)) < .12)) hl(ch.t + .03, pan); return; }
  if (T.scenes.some((x) => Math.abs(x.t - ch.t) < .05)) return;
  c(i % 2 ? 'snap_click' : 'digital_click', ch.t + .04, .028, pan);
});
// digital-zoom punches: snap on the 1st stage, golf-hit thud on the 2nd
[[1, 'duolingo', 'mantem'], [5, 'duolingo', 'sinais'], [9, 'so', 'agir'], [13, 'casa', 'antes']].forEach(([id, a, b]) => { c('finger_snap', wt(id, a) - .02, .05, -.15); c('pro_golf_hit', wt(id, b) - .02, .07, .15); });
// code scenes: keys under the line reveal
CODE.forEach((id) => { if (id !== 17) c('typing_soft', S[id - 1] + .05, .05, .1, .55); });
// risers into both dives, a warp on the cut
[[3, 4], [11, 12]].forEach(([a, b]) => { c('riser_click', S[b - 1], .07, 0); c('alienated_warps', S[b - 1] - .05, .06, .2, .8); });
// hits on the big reveals
c('cinestrike', S[1], .07); c('combo', wt(2, '50') + .55, .05, .2);
c('impact_ring', wt(3, 'numero') + .1, .06, -.1); c('ui_triple_beep', wt(3, 'calculam') + .1, .035, .3);
c('glass', S[3] + .05, .06, -.2); c('woosh', S[3] + .3, .05, .3);
c('glitch_transition', S[6] + .6, .06, .2);
c('crack_flash', wt(8, 'falhou') + .02, .05, -.2);
c('gleam', wt(10, 'hora') + .1, .05, -.2); c('glass', S[9] + .05, .05, .2);
c('zap', wt(11, 'wi-fi') + .02, .04, .3);
c('gears', wt(12, 'isso'), .035, .2, .9);
c('zap', wt(14, 'chega'), .035, -.3);
c('cyber_shift', S[14] + .02, .05, -.2); c('crack_flash', S[14] + .36, .06, .25);
c('woosh', S[16] - .04, .045, -.2); c('button_2', wt(17, 'progresso') + .05, .04, .3);
c('combo', wt(18, 'sequencia') + .08, .05, .3);
c('cinematic_boom', tp - .02, .06); c('riser_long', tp + .2, .025, 0, 1.4); c('sparkle', tb + 1.35, .05, .3); c('logo_sting', T.vodur + .05, .05);

const lib = path.join(R, '../sfx_lib/sounds'), manifest = JSON.parse(fs.readFileSync(path.join(lib, 'manifest.json'))).sounds;
let seed = 4021; const rand = () => { seed |= 0; seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const sub = new Float32Array(SR * .5); for (let k = 0; k < sub.length; k++) { const t = k / SR, f = 46 + 60 * Math.exp(-t * 32); sub[k] = (Math.sin(2 * Math.PI * f * t) + (rand() * 2 - 1) * .03 * Math.exp(-t * 60)) * Math.exp(-t * 8); }
const used = [], snd = new Map(), SFX_GAIN = 1.7;
const mulberry = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
for (const cue of cues) {
  let a, hit = 0, peak = 1;
  if (cue.sound === 'sub') a = sub;
  else if (cue.sound === 'key') {
    if (!snd.has('macbook_keyboard')) snd.set('macbook_keyboard', decode(path.join(lib, 'macbook_keyboard.wav')));
    // v5 "clique melhor e mais alto": keystroke body + crispy_click transient + a synthesized tick (noise snap + 3.2 kHz ping + low thock)
    if (!snd.has('crispy_click')) snd.set('crispy_click', decode(path.join(lib, 'crispy_click.wav')));
    const kb = snd.get('macbook_keyboard'), cr = snd.get('crispy_click'), i0 = Math.round((KEY_AT[cue.k] - .005) * SR), n = Math.round(.09 * SR);
    const nrm = (x) => { let m = 0; for (const v of x) m = Math.max(m, Math.abs(v)); return x.map((v) => v / (m || 1)); };
    const key = nrm(kb.slice(i0, i0 + n)), crisp = nrm(cr.slice(0, n));
    let r = mulberry(9001 + cue.k);
    a = new Float32Array(n);
    for (let j = 0; j < n; j++) {
      const t = j / SR, tick = (r() * 2 - 1) * Math.exp(-t * 900) * .9 + Math.sin(2 * Math.PI * 3200 * t) * Math.exp(-t * 160) * .45 + Math.sin(2 * Math.PI * 180 * t) * Math.exp(-t * 90) * .35;
      a[j] = (key[j] || 0) * .75 + (crisp[j] || 0) * .5 + tick * .7;
    }
    peak = 0; for (const v of a) peak = Math.max(peak, Math.abs(v));
  }
  else {
    if (!snd.has(cue.sound)) snd.set(cue.sound, decode(path.join(lib, cue.sound + '.wav')));
    a = snd.get(cue.sound); const m = manifest.find((x) => x.name === cue.sound); hit = m?.hit ?? 0;
    peak = 0; for (let k = 0; k < Math.min(a.length, SR); k++) peak = Math.max(peak, Math.abs(a[k]));
  }
  // duck SFX ~3 dB when they land on a spoken word
  const onVoice = T.words.some((w) => cue.t >= w[1] && cue.t <= w[2]);
  // v5 "os barulhos de sfx podem ser mais altos": everything but the sub and the clicks +4.6 dB, lighter ducking
  const boost = cue.sound === 'sub' || cue.sound === 'key' ? 1 : SFX_GAIN;
  add(a, cue.t - hit, cue.gain * boost / Math.max(.01, peak) * (onVoice ? .85 : 1), cue.pan, cue.max ?? Math.min(a.length / SR, 1.4)); used.push(cue.sound);
}
writeWav(path.join(R, 'out/mix_raw.wav'), [L, Q]);
const input = path.join(R, 'out/mix_raw.wav');
let p = spawnSync(ff, ['-hide_banner', '-i', input, '-af', 'loudnorm=I=-14:TP=-1:LRA=9:print_format=json', '-f', 'null', '-'], { encoding: 'utf8' });
const m = JSON.parse(p.stderr.slice(p.stderr.lastIndexOf('{'), p.stderr.lastIndexOf('}') + 1));
const filter = `loudnorm=I=-14:TP=-1:LRA=9:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`;
p = spawnSync(ff, ['-v', 'error', '-y', '-i', input, '-af', filter, '-ar', '48000', '-c:a', 'pcm_s24le', path.join(R, 'out/mix.wav')]); if (p.status) throw Error(p.stderr.toString());
p = spawnSync(ff, ['-hide_banner', '-i', path.join(R, 'out/mix.wav'), '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' });
const report = p.stderr.slice(p.stderr.lastIndexOf('Summary:')); console.log(report.replace(/\s+/g, ' '));
// beat grid = scene cuts + the voice events SFX land on; the contact sheet samples one frame per beat
const beats = [...S, ...cues.filter((x) => x.sound !== 'sub').map((x) => x.t)].map((x) => +x.toFixed(3)).sort((a, b) => a - b).filter((x, i, a) => i === 0 || x - a[i - 1] > .3);
fs.writeFileSync(path.join(R, 'beats.json'), JSON.stringify({ source: 'voice events (timing.json); no music — SFX land on these', beats, cues }, null, 1));
console.log(cues.length, 'SFX cues,', new Set(used).size, 'distinct; beats', beats.length);
