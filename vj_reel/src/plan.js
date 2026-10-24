// Motivational follow reel in the "VJ glitch" style (estilo-vj.zip). Everything lives on a 134 BPM beat grid:
// one look per beat (hard cut), one pose per phrase, words slam in on their beat.
export const BPM = 134;
export const BEAT = 60 / BPM;              // 0.4478 s
export const FPS = 24000 / 1001;           // 23.976, as in the reference
export const BEATS = 60;
export const DUR = BEATS * BEAT;           // 26.87 s
export const DROP = 21;                    // filter opens, colour palette brightens
export const OUT = { w: 1080, h: 1920 }, INTERNAL = { w: 360, h: 640 };

// phrase: beats [from, to), pose, lines [text, beat, accent?]
export const PHRASES = [
  { from: 0, to: 5, pose: 'think', lines: [['ninguém', 0], ['nasce', 1], ['sabendo.', 2]] },
  { from: 5, to: 11, pose: 'laptop', lines: [['todo projeto', 5], ['começa com um', 6], ['arquivo vazio.', 7]] },
  { from: 11, to: 17, pose: 'facepalm', lines: [['você erra.', 11], ['quebra.', 13], ['refaz.', 15]] },
  { from: 17, to: 21, pose: 'walk', lines: [['até', 17], ['funcionar.', 19, true]] },
  { from: 21, to: 27, pose: 'stand', lines: [['a IA não faz', 21], ['por você.', 23]] },
  { from: 27, to: 31, pose: 'reach', lines: [['ela faz', 27], ['COM você.', 28, true]] },
  { from: 31, to: 35, pose: 'present', lines: [['eu mostro', 31], ['o processo', 32]] },
  { from: 35, to: 39, pose: 'present', lines: [['do zero', 35], ['ao pronto.', 36, true]] },
  { from: 39, to: 45, pose: 'jump', lines: [['código.', 39], ['design.', 41], ['IA.', 43, true]] },
  { from: 45, to: 49, pose: 'jump', lines: [['na', 45], ['prática.', 46, true]] },
  { from: 49, to: 54, pose: 'point', lines: [['segue o', 49], ['@pedroborela.dev', 50, true]] },
  { from: 54, to: 60, pose: 'wave', lines: [['@pedroborela.dev', 54, true], ['e cria', 55], ['junto.', 56]] },
];

// look per beat (ids 1..15 = L01..L15 from timeline.json). Glitchy looks while it breaks, bright ones after the drop.
export const LOOKS = [
  1, 9, 3, 1, 5,            // ninguém nasce sabendo
  11, 6, 12, 2, 11, 8,      // arquivo vazio
  2, 9, 6, 7, 5, 9,         // erra · quebra · refaz
  12, 6, 14, 3,             // até funcionar
  13, 10, 4, 15, 8, 3,      // DROP · a IA não faz por você
  8, 10, 4, 13,             // ela faz COM você
  14, 11, 15, 3, 10, 13, 4, 1,   // eu mostro o processo
  13, 15, 10, 4, 8, 13, 15, 1, 10, 4,   // código. design. IA. na prática.
  15, 10, 13, 1, 8,         // segue o @pedroborela.dev
  15, 10, 13, 4, 15, 10,    // e cria junto.
];
if (LOOKS.length !== BEATS) throw new Error(`LOOKS has ${LOOKS.length} entries, expected ${BEATS}`);

export const beatAt = (t) => Math.floor(t / BEAT + 1e-6);
export const phraseAt = (b) => PHRASES.find((p) => b >= p.from && b < p.to) || PHRASES[PHRASES.length - 1];
