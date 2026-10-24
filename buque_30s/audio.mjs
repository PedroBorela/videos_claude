// Mix: the attendant's trimmed takes (prep.py) + a light synthesized bed (no track supplied) + SFX from sfx_lib on the same
// events film.js animates + synthesized paper rips and pencil scribbles. Writes out/mix.wav (-14 LUFS, -1 dBTP) and beats.json.
//   node audio.mjs
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { spawnSync } from 'node:child_process';
import { writeWav } from '../showreel/score.mjs';
const req = createRequire(new URL('../showreel/package.json', import.meta.url)); const ff = req('ffmpeg-static');
const R = import.meta.dirname, SR = 48000, T = JSON.parse(fs.readFileSync(path.join(R, 'timing.json'))), DUR = T.dur, N = Math.ceil(DUR * SR);
const EST = (() => { try { return Object.fromEntries(Object.entries(JSON.parse(fs.readFileSync(path.join(R, 'estudio.json'))).controles).map(([k, v]) => [k, v.valor])); } catch { return {}; } })();
fs.mkdirSync(path.join(R, 'out'), { recursive: true });
const L = new Float32Array(N), Q = new Float32Array(N);
function decode(f, af = 'anull') { const p = spawnSync(ff, ['-v', 'error', '-i', f, '-af', af, '-ar', '48000', '-ac', '1', '-f', 'f32le', '-'], { maxBuffer: 80e6 }); if (p.status) throw Error(p.stderr.toString()); return new Float32Array(p.stdout.buffer, p.stdout.byteOffset, p.stdout.length / 4); }
function add(a, t, gain, pan = 0, max = Infinity, bufL = L, bufR = Q) { const n = Math.min(a.length, Math.floor(max * SR)), p = Math.round(t * SR), l = Math.cos((pan + 1) * Math.PI / 4), r = Math.sin((pan + 1) * Math.PI / 4); for (let k = 0; k < n; k++) { const i = p + k; if (i < 0 || i >= N) continue; const fade = Math.min(1, k / 96, (n - k) / 400), v = a[k] * gain * fade; bufL[i] += v * l; bufR[i] += v * r; } }
const mulberry = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// same word lookup as film.js
const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
function wt(id, w, n = 0) { const s = T.scenes[id - 1]; let k = -1; for (let i = s.w0; i < s.w1; i++) if (norm(T.words[i][0]).startsWith(norm(w)) && ++k === n) return T.words[i][1]; throw Error(`word ${w} in ${id}`); }
const S = T.scenes.map((s) => s.t), VO_END = T.vodur;

// ---------- voice ----------
const vo = decode(path.join(R, 'voice/vo.wav'), 'highpass=f=85,afftdn=nr=8:nf=-38,acompressor=threshold=0.07:ratio=2.6:attack=6:release=110:makeup=1.35,equalizer=f=3200:t=q:w=1.2:g=2.5,equalizer=f=260:t=q:w=1:g=-2.5,equalizer=f=9000:t=h:w=1:g=1.5');
const VL = new Float32Array(N), VR = new Float32Array(N); add(vo, 0, 1, 0, Infinity, VL, VR);
// voice envelope (for ducking the bed)
const env = new Float32Array(N); { let e = 0; for (let i = 0; i < N; i++) { const x = Math.abs(VL[i]); e = x > e ? e + (x - e) * .02 : e * .99985; env[i] = e; } }

// ---------- bed: fingerpicked guitar (Karplus-Strong) + soft pad + shaker, 96 BPM, D major ----------
const BL = new Float32Array(N), BR = new Float32Array(N);
if (EST.trilha !== false) {
  const BPM = 96, BEAT = 60 / BPM, midi = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const PROG = [[50, 54, 57, 62, 66], [47, 54, 59, 62, 66], [43, 50, 55, 59, 62], [45, 52, 57, 61, 64]];   // D  Bm  G  A
  const rnd = mulberry(96);
  const pluck = (f, dur, bright = .5) => { const n = Math.floor(dur * SR), p = Math.max(2, Math.round(SR / f)), b = new Float32Array(p), out = new Float32Array(n); for (let i = 0; i < p; i++) b[i] = rnd() * 2 - 1; let j = 0, last = 0; for (let i = 0; i < n; i++) { const x = b[j], nx = b[(j + 1) % p]; const y = (x * (1 - bright * .5) + nx * (bright * .5 + .5)) * .5 * .996 + last * 0; b[j] = (x + nx) * .5 * .9965; last = y; out[i] = x; j = (j + 1) % p; } return out; };
  const PAT = [0, 2, 3, 4, 1, 3, 2, 4];   // string order per 8th
  let bar = 0;
  for (let t = 0; t < DUR - .2; t += BEAT * 4, bar++) {
    const ch = PROG[bar % 4];
    for (let e = 0; e < 8; e++) {
      const tt = t + e * BEAT / 2 + (e % 2 ? .012 : 0), m = ch[PAT[e]], s = pluck(midi(m), 1.6, .4 + rnd() * .2);
      add(s, tt, e === 0 ? .11 : .07, (PAT[e] - 2) * .18, 1.6, BL, BR);
    }
    // pad: detuned sines, slow swell
    const n = Math.floor(BEAT * 4 * SR) + 2400, pad = new Float32Array(n);
    for (let i = 0; i < n; i++) { const tt = i / SR, a = Math.min(1, tt / .4) * Math.min(1, (n - i) / 2400); let v = 0; for (const m of ch.slice(1, 4)) { const f = midi(m + 12); v += Math.sin(2 * Math.PI * f * tt) + .5 * Math.sin(2 * Math.PI * f * 1.003 * tt + 1); } pad[i] = v * a * .018; }
    add(pad, t, 1, -.2, Infinity, BL, BR); add(pad, t + .013, 1, .2, Infinity, BL, BR);
    // shaker on 8ths, soft kick on 1 and 3
    for (let e = 0; e < 8; e++) { const sh = new Float32Array(2400); for (let i = 0; i < sh.length; i++) sh[i] = (rnd() * 2 - 1) * Math.exp(-i / SR * 60) * (i < 200 ? i / 200 : 1); add(sh, t + e * BEAT / 2, e % 2 ? .02 : .035, .35, Infinity, BL, BR); }
    for (const e of [0, 2]) { const k = new Float32Array(SR * .3); for (let i = 0; i < k.length; i++) { const tt = i / SR; k[i] = Math.sin(2 * Math.PI * (52 + 70 * Math.exp(-tt * 40)) * tt) * Math.exp(-tt * 14); } add(k, t + e * BEAT, .09, 0, Infinity, BL, BR); }
  }
  // duck under the voice (~-9 dB while she talks), gentle fade in/out
  const vol = +(EST.volume_trilha ?? .5) * 1.6;
  for (let i = 0; i < N; i++) { const t = i / SR, d = 1 / (1 + env[i] * 28), fade = Math.min(1, t / .6, (DUR - t) / 1.2); BL[i] *= vol * d * fade; BR[i] *= vol * d * fade; }
}

// ---------- SFX cues ----------
const cues = []; const c = (s, t, g, pan = 0, max) => cues.push({ sound: s, t: +t.toFixed(3), gain: g, pan, max });
const KEY_AT = [.02, .165, .27, .415, .54, .725], HLT = [];
const hl = (t, pan = 0) => { if (HLT.some((x) => Math.abs(x - t) < .12)) return; const k = HLT.length % KEY_AT.length; HLT.push(t); cues.push({ sound: 'key', k, t: +t.toFixed(3), gain: .3, pan }); };
const rip = (t, g = .5) => cues.push({ sound: 'rip', t: +t.toFixed(3), gain: g, pan: 0 });
const scrib = (t, d, g = .2, pan = 0) => cues.push({ sound: 'scribble', t: +t.toFixed(3), d, gain: g, pan });
const tryw = (id, w, f) => { try { return wt(id, w); } catch { return f; } };

// 1 cover: title slam, tab, gleam, sparkles, stopwatch ticks
c('cinestrike', 0, .09); c('sub', 0, .5); c('deep_whoosh', .02, .06, 0, .6);
c('ui_pop', .55, .09, .3); c('button_3', .62, .05, .3);
c('gleam', .75, .07, -.1); c('sparkle', .9, .05, -.3);
for (let i = 0; i < 6; i++) c('typing_short', .7 + i * .25, .035, .35);
scrib(.9, .5, .12, -.3);
// 2 three details + card
c('woosh', S[1] - .1, .08, -.2); c('sub', S[1], .35);
const t3 = tryw(2, 'tres', S[1] + .6); c('pro_golf_hit', t3 - .03, .09, .2); c('impact_ring', t3, .04, .2, 1.2); c('ui_pop', t3 + .14, .08, .3); scrib(t3 + .3, .3, .14, .2);
const r0 = wt(2, 'ocasi') - .08, r1 = wt(2, 'personalidade') - .08, r2 = wt(2, 'cor') - .08;
c('open_ui', r0 - .4, .07, 0); [r0, r1, r2].forEach((t, i) => { hl(t, -.2 + i * .2); c('select', t + .02, .04, -.2 + i * .2); });
// 3 tear + split
rip(S[2]); c('deep_whoosh', S[2] - .15, .07); c('switch', S[2] + .1, .05, -.3);
const tE = wt(3, 'encontro') - .1, tC = tryw(3, 'celebra', tE + 2) - .1;
c('woosh', tE, .08, -.4); c('ui_pop', tE + .15, .08, -.3); c('ui_pop', tE + .4, .06, -.4); scrib(tE + .5, .4, .14, -.3); c('sparkle', tE + .6, .035, -.3);
c('button_1', tryw(3, 'delicad', tE + .6) - .05, .06, -.3);
c('woosh', tC, .08, .4); c('glass', tC + .1, .05, .3); c('ui_pop', tC + .15, .07, .3); c('button_2', tryw(3, 'marcante', tC + .8) - .1, .06, .3); scrib(tC + .3, .4, .12, .2);
// 4 tear + doodle boil
rip(S[3]); c('deep_whoosh', S[3] - .15, .06); c('switch', S[3] + .1, .05, -.3);
scrib(S[3] + .15, .9, .22, 0);
const tp = wt(4, 'personalidade'); scrib(tp, .45, .18, -.3); scrib(tp + .25, .4, .14, .3); c('ui_pop', tp + .05, .08, -.35); c('sparkle', tp + .15, .04);
const tr4 = tryw(4, 'receber', tp + 1.1) - .35; c('button_2', tr4, .06, .3); scrib(tr4 + .2, .35, .14, .1);
// 5 slider + vertigo
c('woosh', S[4] - .1, .08, .2); c('sub', S[4], .35); c('open_ui', S[4] + .05, .07);
const tD = wt(5, 'discreta') - .1, tL = tryw(5, 'leve', tD + .8), tM = wt(5, 'marcante') - .12, tF = tryw(5, 'formas', tM + 1.5), tCo = tryw(5, 'contraste', tF + .6);
c('ripple_textures', tD, .04, -.2, .8); c('ui_pop', tL - .1, .07, -.35); c('button_1', tL, .05, -.3);
const tV0 = tryw(5, 'se', tM - .9); const tV = (() => { try { const s5 = T.scenes[4]; let k = -1; for (let i = s5.w0; i < s5.w1; i++) if (norm(T.words[i][0]) === 'se' && ++k === 1) return T.words[i][1] + .05; } catch { } return tM - .9; })();
c('switch', tM, .07, .2); c('riser_whistle_sweep', tV, .045, 0, tM - tV + .1); c('reverse_suck_hit', tM, .06, 0, 2); c('alienated_warps', tV, .04, .2, 1.0); c('sub_drop', tM + .05, .08); c('cinematic_boom', tM + .05, .05);
scrib(tM + .1, .45, .16, 0); c('ui_pop', tM + .5, .07, .35);
c('ui_pop', tF - .05, .08, -.3); c('ui_pop', tCo - .05, .08, -.25); c('crack_flash', tCo, .04, -.2);
// 6 tear + colour key + spread
rip(S[5]); c('deep_whoosh', S[5] - .15, .06); c('switch', S[5] + .1, .05, -.3);
const tFav = tryw(6, 'favorita', S[5] + 1), tPt = tryw(6, 'partida', tFav + .7), tN = tryw(6, 'precisa', tPt + .8), tMes = tryw(6, 'mesma', tN + .7);
c('ui_pop', wt(6, 'cor') - .05, .06, .3);
c('ui_pop', tFav + .1, .07, .35); c('gleam', tFav + .25, .06, -.3); c('chime', tPt - .1, .05, -.3); scrib(tPt - .1, .4, .14, -.3);
c('sparkle', tMes + .3, .05);
for (let i = 0; i < 5; i++) c('button_3', tMes - .2 + i * .1, .045, -.3 + i * .15);
c('ui_pop', tMes + .4, .07, .1);
// 7 checklist ticks, CTA, logo
c('woosh', S[6] - .1, .08, -.2); c('sub', S[6], .35); c('open_ui', S[6], .07);
[wt(7, 'ocasi'), wt(7, 'personalidade'), wt(7, 'cor')].forEach((t, i) => { c('confirm', t + .05, .06, -.2 + i * .2, .8); hl(t, -.2 + i * .2); scrib(t + .05, .25, .14, -.2 + i * .2); });
c('success_ui', wt(7, 'cor') + .3, .07);
const tS = wt(7, 'salva') - .1; c('deep_whoosh', tS, .07); c('pro_golf_hit', tS + .35, .08); c('combo', tS + .45, .05); c('modern_shutter', tS + .45, .05, .2);
for (let k = 0; k < 5; k++) c('typing_short', tS + .3 + k * .14, .04, -.2 + k * .1);
c('sparkle', tS + .55, .045, .3);
c('logo_sting', VO_END - .1, .06); c('ui_pop', VO_END + .15, .06, 0); c('ui_pop', VO_END + .35, .06, .35); c('ui_pop', VO_END + .5, .06, -.35); rip(VO_END - .15, .35);

// caption highlights: a click each (Pedro: every highlighted text clicks); other caption changes a soft tick
const HLW = new Set(String(EST.destaques || 'ocasiao,personalidade,cor,favorita,encontro,delicado,celebracao,marcante,discreta,leve,formas,contrastes,partida,salva,presente,pronto,detalhes,tres,3').split(',').map((x) => norm(x.trim())).filter(Boolean));
T.chunks.forEach((ch, i) => {
  if (ch.scene === 1) return;
  const pan = i % 2 ? .3 : -.3;
  ch.words.forEach(([w, t0]) => { if (HLW.has(norm(w))) hl(t0 - .02, pan); });
  if (!T.scenes.some((x) => Math.abs(x.t - ch.t) < .05)) c(i % 2 ? 'snap_click' : 'digital_click', ch.t + .03, .022, pan);
});
// punch on every jump cut
T.scenes.forEach((s) => (s.jumps || []).forEach((j) => c('finger_snap', j - .01, .035, .1)));

// ---------- render cues ----------
const lib = path.join(R, '../sfx_lib/sounds'), manifest = JSON.parse(fs.readFileSync(path.join(lib, 'manifest.json'))).sounds;
const sub = new Float32Array(SR * .5); { const r = mulberry(4021); for (let k = 0; k < sub.length; k++) { const t = k / SR, f = 46 + 60 * Math.exp(-t * 32); sub[k] = (Math.sin(2 * Math.PI * f * t) + (r() * 2 - 1) * .03 * Math.exp(-t * 60)) * Math.exp(-t * 8); } }
// paper rip: crackling band-passed noise bursts over ~0.45 s
function ripSnd(seed) { const r = mulberry(seed), n = Math.floor(.5 * SR), a = new Float32Array(n); let lp = 0, bp = 0; for (let i = 0; i < n; i++) { const t = i / SR, env = Math.min(1, t / .03) * Math.exp(-t * 4.5), crackle = r() < .08 ? 1 : .25; const x = (r() * 2 - 1) * crackle; lp += (x - lp) * .35; bp = x - lp; a[i] = (bp * .8 + lp * .4) * env * (.7 + .3 * Math.sin(t * 90)); } return a; }
// pencil scribble: grainy noise with stroke-rate amplitude wobble
function scribSnd(seed, d) { const r = mulberry(seed), n = Math.floor(d * SR), a = new Float32Array(n); let lp = 0; for (let i = 0; i < n; i++) { const t = i / SR, stroke = Math.pow(Math.abs(Math.sin(t * Math.PI * 7 + r() * .2)), 1.5), env = Math.min(1, t / .02, (d - t) / .05); const x = r() * 2 - 1; lp += (x - lp) * .55; a[i] = (x - lp) * stroke * env * (r() < .02 ? 2 : 1); } return a; }
const used = [], snd = new Map(), SFX_GAIN = 1.35 * +(EST.volume_sfx ?? 1);
let seedN = 1;
for (const cue of cues) {
  let a, hit = 0, peak = 1;
  if (cue.sound === 'sub') a = sub;
  else if (cue.sound === 'rip') a = ripSnd(700 + seedN++);
  else if (cue.sound === 'scribble') a = scribSnd(800 + seedN++, cue.d);
  else if (cue.sound === 'key') {
    if (!snd.has('macbook_keyboard')) snd.set('macbook_keyboard', decode(path.join(lib, 'macbook_keyboard.wav')));
    if (!snd.has('crispy_click')) snd.set('crispy_click', decode(path.join(lib, 'crispy_click.wav')));
    const kb = snd.get('macbook_keyboard'), cr = snd.get('crispy_click'), i0 = Math.round((KEY_AT[cue.k] - .005) * SR), n = Math.round(.09 * SR);
    const nrm = (x) => { let m = 0; for (const v of x) m = Math.max(m, Math.abs(v)); return x.map((v) => v / (m || 1)); };
    const key = nrm(kb.slice(i0, i0 + n)), crisp = nrm(cr.slice(0, n)), r = mulberry(9001 + cue.k);
    a = new Float32Array(n);
    for (let j = 0; j < n; j++) { const t = j / SR, tick = (r() * 2 - 1) * Math.exp(-t * 900) * .9 + Math.sin(2 * Math.PI * 3200 * t) * Math.exp(-t * 160) * .45 + Math.sin(2 * Math.PI * 180 * t) * Math.exp(-t * 90) * .35; a[j] = (key[j] || 0) * .75 + (crisp[j] || 0) * .5 + tick * .7; }
  } else {
    if (!snd.has(cue.sound)) snd.set(cue.sound, decode(path.join(lib, cue.sound + '.wav')));
    a = snd.get(cue.sound); hit = manifest.find((x) => x.name === cue.sound)?.hit ?? 0;
  }
  peak = 0; for (let k = 0; k < Math.min(a.length, SR); k++) peak = Math.max(peak, Math.abs(a[k]));
  const onVoice = T.words.some((w) => cue.t >= w[1] && cue.t <= w[2]);
  const boost = cue.sound === 'sub' || cue.sound === 'key' ? 1 : SFX_GAIN;
  add(a, cue.t - hit, cue.gain * boost / Math.max(.01, peak) * (onVoice ? .85 : 1), cue.pan, cue.max ?? Math.min(a.length / SR, 1.6)); used.push(cue.sound);
}
const rms = (x, a = 0, b = N) => { let s = 0, n = 0; for (let i = a; i < b; i++) { s += x[i] * x[i]; n++; } return 20 * Math.log10(Math.sqrt(s / n) + 1e-9).toFixed(1); };
const pk = (x) => { let m = 0; for (const v of x) m = Math.max(m, Math.abs(v)); return (20 * Math.log10(m + 1e-9)).toFixed(1); };
console.log('levels dBFS (pre-norm)  voice rms', rms(VL), 'peak', pk(VL), '| bed rms', rms(BL), '(under voice', rms(BL, SR * 8, SR * 12) + ', end', rms(BL, Math.floor(VO_END * SR), N) + ') | sfx rms', rms(L), 'peak', pk(L));
for (let i = 0; i < N; i++) { L[i] += VL[i] + BL[i]; Q[i] += VR[i] + BR[i]; }
writeWav(path.join(R, 'out/mix_raw.wav'), [L, Q]);
const input = path.join(R, 'out/mix_raw.wav');
let p = spawnSync(ff, ['-hide_banner', '-i', input, '-af', 'loudnorm=I=-14:TP=-1:LRA=9:print_format=json', '-f', 'null', '-'], { encoding: 'utf8' });
const m = JSON.parse(p.stderr.slice(p.stderr.lastIndexOf('{'), p.stderr.lastIndexOf('}') + 1));
const filter = `loudnorm=I=-14:TP=-1:LRA=9:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`;
p = spawnSync(ff, ['-v', 'error', '-y', '-i', input, '-af', filter, '-ar', '48000', '-c:a', 'pcm_s24le', path.join(R, 'out/mix.wav')]); if (p.status) throw Error(p.stderr.toString());
p = spawnSync(ff, ['-hide_banner', '-i', path.join(R, 'out/mix.wav'), '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' });
console.log(p.stderr.slice(p.stderr.lastIndexOf('Summary:')).replace(/\s+/g, ' '));
// beat grid = scene cuts + the on-screen events the SFX land on; the contact sheet samples one frame per beat
const beats = [...S, ...cues.filter((x) => !['sub', 'key', 'scribble'].includes(x.sound)).map((x) => x.t)].map((x) => +x.toFixed(3)).filter((x) => x >= 0 && x < DUR).sort((a, b) => a - b).filter((x, i, a) => i === 0 || x - a[i - 1] > .45);
fs.writeFileSync(path.join(R, 'beats.json'), JSON.stringify({ source: 'on-screen events (timing.json); the bed is ducked ambience, SFX land on these', beats, cues }, null, 1));
console.log(cues.length, 'SFX cues,', new Set(used).size, 'distinct; beats', beats.length);
