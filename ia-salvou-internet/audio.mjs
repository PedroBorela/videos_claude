// Mix: Pedro's trimmed voice (prep.py) + SFX from sfx_lib on the same voice events the film reads. No music (PEDIDO: "Trilha: sem").
// Every highlight gets a click (Pedro: "toda vez que um texto estiver destacado faça barulho de clique"): a keystroke from
// macbook_keyboard + crispy_click + a synthesized tick, peaking near the voice. Writes out/mix.wav (-14 LUFS, -1 dBTP) and beats.json.
//   node audio.mjs
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { spawnSync } from 'node:child_process';
import { writeWav } from '../showreel/score.mjs';
const req = createRequire(new URL('../showreel/package.json', import.meta.url)); const ff = req('ffmpeg-static');
const R = import.meta.dirname, SR = 48000, T = JSON.parse(fs.readFileSync(path.join(R, 'timing.json'))), DUR = T.dur, N = Math.ceil(DUR * SR);
fs.mkdirSync(path.join(R, 'out'), { recursive: true });
const L = new Float32Array(N), Q = new Float32Array(N);
function decode(f, af = 'anull') { const p = spawnSync(ff, ['-v', 'error', '-i', f, '-af', af, '-ar', '48000', '-ac', '1', '-f', 'f32le', '-'], { maxBuffer: 80e6 }); if (p.status) throw Error(p.stderr.toString()); return new Float32Array(p.stdout.buffer, p.stdout.byteOffset, p.stdout.length / 4); }
function add(a, t, gain, pan = 0, max = Infinity) { const n = Math.min(a.length, Math.floor(max * SR)), p = Math.round(t * SR), l = Math.cos((pan + 1) * Math.PI / 4), r = Math.sin((pan + 1) * Math.PI / 4); for (let k = 0; k < n; k++) { const i = p + k; if (i < 0 || i >= N) continue; const fade = Math.min(1, k / 96, (n - k) / 400), v = a[k] * gain * fade; L[i] += v * l; Q[i] += v * r; } }

// same word lookup as film.js
const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9%]/g, '');
const SK = Object.fromEntries(T.scenes.map((s) => [s.key, s]));
function wt(key, w, n = 0) { const s = SK[key]; let k = -1; for (let i = s.w0; i < s.w1; i++) if (norm(T.words[i][0]).startsWith(norm(w)) && ++k === n) return T.words[i][1]; throw Error(`word ${w} in ${key}`); }

// VO: gentle compression + presence
const vo = decode(path.join(R, 'voice/vo.wav'), 'highpass=f=80,acompressor=threshold=0.08:ratio=2.5:attack=6:release=90:makeup=1.3,equalizer=f=3000:t=q:w=1.2:g=2,equalizer=f=250:t=q:w=1:g=-2');
add(vo, 0, 1.0);

const cues = []; const c = (s, t, g, pan = 0, max) => cues.push({ sound: s, t: +t.toFixed(3), gain: g, pan, max });
const KEY_AT = [.02, .165, .27, .415, .54, .725], HLT = [];
const hl = (t, pan = 0) => { if (HLT.some((x) => Math.abs(x - t) < .12)) return; const k = HLT.length % KEY_AT.length; HLT.push(t); cues.push({ sound: 'key', k, t: +t.toFixed(3), gain: .3, pan }); };

// cuts: a sub thump + the transition's texture (film.js TR table)
const TR = { cnn: 'push', forbes: 'push', bbc: 'push', php: 'glitch', falhas: 'glitch', servidor: 'zoom', guardian: 'whip', meta: 'glitch', aljazeera: 'push',
  paises: 'whip', louca: 'glitch', fortune: 'zoom', wiz: 'push', hacker: 'glitch', fim: 'wipe' };
T.scenes.forEach((s, i) => {
  if (!i) return; const tr = TR[s.key]; if (!tr) return;
  c('sub', s.t, .35);
  if (tr === 'push') c('woosh', s.t - .18, .07, i % 2 ? .25 : -.25);
  if (tr === 'whip') c('woosh', s.t - .12, .08, .3);
  if (tr === 'glitch') { c(i % 2 ? 'glitch_transition' : 'distortion_glitch', s.t - .1, .07, -.15); c('crack_flash', s.t, .045, .2); }
  if (tr === 'zoom') { c('deep_whoosh', s.t - .2, .09); c('reverse_suck_hit', s.t - .25, .06); }
  if (tr === 'wipe') c('deep_whoosh', s.t - .2, .07);
});
// 1 hook: alert
c('basscrack', 0, .09); c('ui_triple_beep', .05, .06, .2); hl(wt('hook', 'salvar'), -.2); c('cinestrike', wt('hook', 'salvar'), .06);
c('negative_glitch_1', wt('hook', 'silenciosamente'), .06, .25); c('data_loading', wt('hook', 'silenciosamente') + .1, .03, -.2, .9);
// 2 CNN: sites switching off
hl(wt('cnn', 'sairam'), -.2); c('static_power_off', wt('cnn', 'sairam') - .15, .07, .2); for (let k = 0; k < 6; k++) c('digital_click', wt('cnn', 'sairam') + k * .17, .025, -.4 + k * .16);
// 3 Forbes
hl(wt('forbes', 'maior'), .2); c('impact_ring', wt('forbes', 'maior'), .05, -.2); hl(wt('forbes', 'ultimos'), -.2);
// 4 NSA + BBC
c('ui_triple_beep', wt('bbc', 'alertas'), .06, -.2); c('ui_pop', wt('bbc', 'alertas') + .05, .06); c('woosh', wt('bbc', 'autoridades') - .15, .05, .2);
hl(wt('bbc', 'seguranca'), .2); ['estados', 'europa', 'reino'].forEach((w, i) => c('ui_pop', wt('bbc', w), .05, -.3 + i * .3)); hl(wt('bbc', 'reino') + .05, -.2);
// 5 PHP
c('cinematic_boom', SK.php.t, .07); c('gleam', wt('php', 'php'), .06, .2);
// 6 70% grid + Reuters
c('data_loading', SK.reuters.t + .2, .04, -.1, 1.8); c('confirm', wt('reuters', '70'), .08); c('combo', wt('reuters', '70') + .05, .045, .2);
c('woosh', wt('reuters', 'todos') - .6, .05, -.2); hl(wt('reuters', 'todos'));
// 7 date + two flaws
c('snap_click', wt('falhas', '21') - .08, .08, -.2); c('pro_golf_hit', wt('falhas', '21'), .05);
c('impact_ring', wt('falhas', 'duas'), .06); c('negative_glitch_2', wt('falhas', 'duas') + .05, .05, .2);
c('typing_short', wt('falhas', 'falhas') - .1, .06, .2, .7); c('button_2', wt('falhas', 'falhas') + .08, .04, -.2);
// 8 risk (alert only)
c('ui_pop', wt('servidor', 'hackers'), .06, -.2); c('negative_glitch_1', wt('servidor', 'controle'), .07, .2); c('ui_triple_beep', wt('servidor', 'controle') + .1, .04);
c('switch', wt('servidor', 'senha'), .06, -.1);
// 9 Guardian
hl(wt('guardian', 'nsa'), -.2); hl(wt('guardian', 'arquivos'), .2); c('ui_pop', wt('guardian', 'arquivos') + .4, .05, -.35); c('ui_pop', wt('guardian', 'informacoes'), .05, .35);
// 10 Meta photo
c('modern_shutter', SK.meta.t + .05, .06); c('ui_pop', wt('meta', 'facebook'), .06, -.25); c('gleam', wt('meta', 'php'), .05, .25); c('ui_pop', wt('meta', 'php'), .05, .25);
// 11-13 Al Jazeera, versions, offline
hl(wt('aljazeera', 'grave'), -.2); c('ui_pop', wt('aljazeera', 'governo'), .06, .1); hl(wt('aljazeera', 'pudessem'), .2);
c('open_ui', SK.versoes.t, .06); for (let i = 0; i < 4; i++) { c('crispy_click', wt('versoes', 'pacote') + i * .32, .05, -.3 + i * .2); c('button_3', wt('versoes', 'pacote') + i * .32 + .03, .03); }
c('success_ui', wt('versoes', 'pacote') + 1.1, .05, .1);
hl(wt('tirar', 'tirar'), -.2); c('static_power_off', wt('tirar', 'ar') - .1, .07, .2); c('negative_glitch_3', wt('tirar', 'ar'), .05, -.2);
// 14 countries
c('static_power_off', wt('paises', 'forcados'), .05, -.2); ['belgica', 'holanda', 'finlandia', 'republica'].forEach((w, i) => { hl(wt('paises', w), i % 2 ? .25 : -.25); c('woosh', wt('paises', w) - .1, .035, i % 2 ? -.3 : .3); });
// 15 the crazy part
c('riser_click', SK.louca.t, .05); ['parte', 'mais', 'louca'].forEach((w, i) => c(i === 2 ? 'cinestrike' : 'pro_golf_hit', wt('louca', w) - .04, i === 2 ? .08 : .06, -.2 + i * .2));
// 16 Fortune: 14 years
c('gears', wt('fortune', 'escondida'), .04, .2, 1.6); c('ui_animations', wt('fortune', 'escondida'), .03, -.2, 1.6); c('impact_ring', wt('fortune', '14'), .06); hl(wt('fortune', '14'), .2);
// 17 Wiz
hl(wt('wiz', 'descoberta'), -.2); hl(wt('wiz', 'catastrofe'), .2); hl(wt('wiz', 'uso'), -.2); c('sparkle', wt('wiz', 'ia'), .05, .25); c('ui_pop', wt('wiz', 'ia'), .05);
// 18 both sides
for (let i = 0; i < 3; i++) c('ui_pop', wt('hacker', 'ferramentas') + i * .15, .04, -.35);
c('success_ui', wt('hacker', 'salvaram'), .05, -.3); c('woosh', wt('hacker', 'tambem'), .05, .3);
for (let i = 0; i < 3; i++) c('button_1', wt('hacker', 'maos') - .2 + i * .15, .04, .35);
c('negative_glitch_2', wt('hacker', 'maos') + .3, .06, .3);
// 19 Fortune headline
c('woosh', SK.manchete.t, .05, -.2); hl(wt('manchete', 'descobrir'), .2); c('riser_long', wt('manchete', 'descobrir'), .02, 0, 1.6);
// 20 end card
c('ui_pop', SK.fim.t + .45, .06); hl(SK.fim.t + 1.1, .1); c('success_ui', SK.fim.t + 1.15, .05, .2); c('logo_sting', SK.fim.t + 1.3, .06);
// light tick on caption changes that carry no other event
T.chunks.forEach((ch, i) => { if (cues.some((q) => Math.abs(q.t - ch.t) < .2)) return; c(i % 2 ? 'snap_click' : 'digital_click', ch.t + .04, .02, i % 2 ? .3 : -.3); });

const lib = path.join(R, '../sfx_lib/sounds'), manifest = JSON.parse(fs.readFileSync(path.join(lib, 'manifest.json'))).sounds;
const mulberry = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const rs = mulberry(4021);
const sub = new Float32Array(SR * .5); for (let k = 0; k < sub.length; k++) { const t = k / SR, f = 46 + 60 * Math.exp(-t * 32); sub[k] = (Math.sin(2 * Math.PI * f * t) + (rs() * 2 - 1) * .03 * Math.exp(-t * 60)) * Math.exp(-t * 8); }
const used = [], snd = new Map(), SFX_GAIN = 1.7;
for (const cue of cues) {
  let a, hit = 0, peak = 1;
  if (cue.sound === 'sub') a = sub;
  else if (cue.sound === 'key') {
    if (!snd.has('macbook_keyboard')) snd.set('macbook_keyboard', decode(path.join(lib, 'macbook_keyboard.wav')));
    if (!snd.has('crispy_click')) snd.set('crispy_click', decode(path.join(lib, 'crispy_click.wav')));
    const kb = snd.get('macbook_keyboard'), cr = snd.get('crispy_click'), i0 = Math.round((KEY_AT[cue.k] - .005) * SR), n = Math.round(.09 * SR);
    const nrm = (x) => { let m = 0; for (const v of x) m = Math.max(m, Math.abs(v)); return x.map((v) => v / (m || 1)); };
    const key = nrm(kb.slice(i0, i0 + n)), crisp = nrm(cr.slice(0, n)), r = mulberry(9001 + cue.k);
    a = new Float32Array(n);
    for (let j = 0; j < n; j++) {
      const t = j / SR, tick = (r() * 2 - 1) * Math.exp(-t * 900) * .9 + Math.sin(2 * Math.PI * 3200 * t) * Math.exp(-t * 160) * .45 + Math.sin(2 * Math.PI * 180 * t) * Math.exp(-t * 90) * .35;
      a[j] = (key[j] || 0) * .75 + (crisp[j] || 0) * .5 + tick * .7;
    }
    peak = 0; for (const v of a) peak = Math.max(peak, Math.abs(v));
  } else {
    if (!snd.has(cue.sound)) snd.set(cue.sound, decode(path.join(lib, cue.sound + '.wav')));
    a = snd.get(cue.sound); const m = manifest.find((x) => x.name === cue.sound); hit = m?.hit ?? 0;
    peak = 0; for (let k = 0; k < Math.min(a.length, SR); k++) peak = Math.max(peak, Math.abs(a[k]));
  }
  const onVoice = T.words.some((w) => cue.t >= w[1] && cue.t <= w[2]);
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
console.log(p.stderr.slice(p.stderr.lastIndexOf('Summary:')).replace(/\s+/g, ' '));
// beat grid = scene cuts + highlight/SFX events; the contact sheet samples one frame per beat
const beats = [...T.scenes.map((s) => s.t), ...cues.filter((x) => x.sound !== 'sub').map((x) => x.t)].map((x) => +x.toFixed(3)).sort((a, b) => a - b).reduce((k, x) => (k.length && x - k[k.length - 1] < .9 ? k : [...k, x]), []);
fs.writeFileSync(path.join(R, 'beats.json'), JSON.stringify({ source: 'voice events (timing.json); no music — SFX land on these', beats, cues }, null, 1));
console.log(cues.length, 'SFX cues,', HLT.length, 'highlight clicks,', new Set(used).size, 'distinct; beats', beats.length);
