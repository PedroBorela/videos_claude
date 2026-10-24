// Shared cue sheet, in beats. The film (film.js) and the score (score.mjs) both read this, so every cut,
// keystroke and hit lands on the same grid. 128 BPM; beat 0 = t 0.
export const BPM = 128;
// Beats inserted after the grid below was written: [atBeat, count]. Every consumer maps cue beats through sh(),
// so a scene can be lengthened without rewriting every later number.
export const INSERTS = [[10.2, 2], [44.5, 1]];   // hold "você não explica." · longer brush swish
export const sh = (b) => b + INSERTS.reduce((s, [at, n]) => s + (b >= at ? n : 0), 0);
export const DUR = +(24.4 + 3 * 60 / BPM).toFixed(3);

// [startBeat, endBeat, id]
export const SHOTS = [
  [0, 1, 'scribble'],       // hand-scrawled "isso"
  [1, 2.5, 'ecu'],          // huge "isso aqui" sliding between guide rules
  [2.5, 4.5, 'zoomout'],    // selection box + "não foi editado."
  [4.5, 4.75, 'flash'],     // 2-frame green flash "código."
  [4.75, 8.5, 'question'],  // grey paper, big sparkle, "foi programado." + seek(t)
  [8.5, 12, 'orbdark'],     // black, orb, "você não explica." → "você só mostra"
  [12, 14, 'orbflip'],      // paper flip "você só mostra." → orb glitches into pixels
  [14, 18, 'ring'],         // icon wreath + ink pinball, name
  [18, 20, 'w_sistemas'],
  [20, 23, 'conga1'],       // webhook → api → postgres → painel (whip in, hold, whip out)
  [23, 25, 'w_dados'],
  [25, 28, 'conga2'],
  [28, 30, 'w_interfaces'],
  [30, 33, 'w_ia'],
  [33, 36, 'scatter'],      // ring returns, ink swirl, breaks, splats
  [36, 40, 'orbbig'],       // "do banco de dados / à última micro-interação."
  [40, 44, 'code'],         // C · O · D · E, one cut per beat
  [44, 44.5, 'swish'],
  [44.5, 47, 'float'],
  [47, 52, 'knot'],         // CODE knot + @pedroborela.dev
];

// typed text: [startBeat, text, chars per second] — the score puts a key click on every character
export const TYPES = [
  [3.0, 'não foi editado.', 26],
  [5.6, 'window.seek(t)', 24],
  [9.0, 'você não explica.', 22],
  [10.6, 'você só mostra', 20],
  [18.25, 'sistemas.', 20],
  [23.25, 'dados.', 18],
  [28.25, 'interfaces.', 22],
  [30.25, 'IA.', 10],
  [31.0, 'na prática.', 22],
  [47.6, '@pedroborela.dev', 28],
];

// sharp hits (sub thump + transient) on hard cuts
export const HITS = [1, 4.5, 8.5, 12, 14, 18, 20, 23, 25, 28, 30, 33, 36, 44, 47];
// staccato stabs, one per letter of CODE
export const STABS = [40, 41, 42, 43];
// ink-ball impacts in the ring (8-bit blips)
export const BLIPS = [14.5, 15, 15.5, 16, 16.5, 17, 17.5];
// whooshes: [startBeat, lengthBeats, rising?]
export const WHOOSH = [[0.6, 0.4, 1], [4.0, 0.5, 1], [19.6, 0.5, 0], [22.6, 0.4, 0], [24.6, 0.4, 0], [27.6, 0.4, 0], [43.9, 1.6, 0], [45.5, 1.5, 1]];
// pen-scratch scribbles: [startBeat, lengthBeats]
export const SCRATCH = [[0, 1], [2.0, 0.5], [3.6, 0.8], [7.4, 0.7], [44.6, 2.2]];
