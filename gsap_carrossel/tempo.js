// Shared timing for the animated carousel: film.js (visuals) and audio.mjs (score + SFX) both read it,
// so every hit lands on the same beat. Times are in beats; one slide = whole bars, so each MP4 loops clean.
export const BPM = 128, BEAT = 60 / BPM, FPS = 30;

// one entry per slide: length in beats + the named moments the choreography uses
export const T = [
  { beats: 16, guides: 0, sel: 0.5, tag: 1, tape: 2, cause: 2, causeEnd: 3, arrow: 3, antes: 3.5, depois: 4.5, coin: 5,
    ola: 5.5, img: 6.5, imgEnd: 8.5, flip: 8, hand: 9, press: 11.5, leave: 12, spin: 13, blob: 13.5 },
  { beats: 16, title: 0, sel: 1.5, rise: 2.5, body: 4, curve: 5, drop: 7, slow: 8, spark: 14 },
  { beats: 32, title: 0, body: 1, card: 2, tape: 3, code: 3.5, codeEnd: 9, loop1: 9.5, note1: 11, loop2: 12, note2: 13.5, prop: 14.5, blob: 15,
    again: [17, 21, 25, 29] },
  { beats: 16, title: 0, frame: 1, slit: 1.5, open1: 2.5, open1End: 6, body: 3, close1: 8, close1End: 10, open2: 10.5, open2End: 13, close2: 14.5 },
  { beats: 32, title: 0, body: 1, card: 2, tape: 3, code: 3.5, codeEnd: 8, loop1: 8.5, note1: 10, loop2: 11, note2: 12.5, prop: 13.5, blob: 14,
    again: [17, 21, 25, 29] },
  { beats: 16, title: 0, magnet: 1, ghost: 1.5, label: 2, enter: 2, engage: 3, body: 3, leave: 7.5, back: 8, enter2: 9, press: 13, leave2: 14 },
  { beats: 32, title: 0, body: 1, card: 2, tape: 3, code: 3.5, codeEnd: 9.5, loop1: 10, note1: 11.5, loop2: 12.5, note2: 14, spark: 15,
    again: [17, 21, 25, 29] },
  { beats: 16, top: 0, letters: 1, loop: 3.5, brush: 4, props: 5, plane: 6.5, planeEnd: 9, handle: 9, handleEnd: 10.5, sub: 10.5, dots: 11, beat: 12, spin: 13 },
];

export const START = T.reduce((a, s, i) => (a.push(i ? a[i - 1] + T[i - 1].beats * BEAT : 0), a), []);
export const DUR = START[T.length - 1] + T[T.length - 1].beats * BEAT;

// SFX cues per slide: [beat, sound, gain]. 'destaque' = keystroke + crispy click + synth tick (every highlight).
// 'teclas' runs are typing bursts [from, to] in beats.
export const CUES = [
  { hits: [[0, 'deep', 0.5], [0.5, 'destaque', 1], [1, 'pop', 0.9], [2, 'slap', 0.9], [3, 'select', 0.7], [3.5, 'barato', 0.8],
    [4.5, 'destaque', 1], [4.5, 'woosh', 0.7], [5, 'pop', 0.7], [5.5, 'woosh', 0.45], [6.5, 'gleam', 0.6], [8, 'brilho', 0.4], [10, 'zap', 0.45],
    [11.5, 'click', 1], [12, 'switch', 0.6], [13, 'brilho', 0.6], [13.5, 'slap', 0.5]], teclas: [[2, 3]] },
  { hits: [[0, 'woosh', 0.6], [1.5, 'destaque', 0.8], [1.75, 'destaque', 0.8], [2, 'destaque', 0.8], [2.5, 'deep', 0.8],
    [2.5, 'pop', 0.5], [4, 'woosh', 0.4], [5, 'select', 0.6], [7, 'suga', 0.7], [8, 'destaque', 1], [8, 'riser', 0.5],
    [14, 'brilho', 0.6]], teclas: [[5, 6]] },
  { hits: [[2, 'woosh', 0.7], [3, 'slap', 0.9], [3.5, 'slap', 0.7], [9.5, 'destaque', 1], [11, 'select', 0.5], [12, 'destaque', 1],
    [13.5, 'select', 0.5], [14.5, 'pop', 0.9], [15, 'slap', 0.5], [17, 'destaque', 0.8], [21, 'destaque', 0.8], [25, 'destaque', 0.8],
    [29, 'pop', 0.6]], teclas: [[0, 1], [3.5, 9]] },
  { hits: [[0, 'woosh', 0.6], [1, 'destaque', 0.8], [1.5, 'pop', 0.7], [2.5, 'scroll', 0.8], [6, 'gleam', 0.7], [8, 'scroll', 0.7],
    [10.5, 'scroll', 0.8], [13, 'gleam', 0.6], [14.5, 'scroll', 0.6]], teclas: [] },
  { hits: [[2, 'woosh', 0.7], [3, 'slap', 0.9], [3.5, 'slap', 0.7], [8.5, 'destaque', 1], [10, 'select', 0.5], [11, 'destaque', 1],
    [12.5, 'select', 0.5], [13.5, 'shutter', 0.8], [14, 'slap', 0.5], [17, 'destaque', 0.8], [21, 'destaque', 0.8], [25, 'destaque', 0.8],
    [29, 'shutter', 0.5]], teclas: [[0, 1]], linhas: [3.5, 8, 8] },
  { hits: [[0, 'woosh', 0.6], [1, 'pop', 0.9], [1.5, 'destaque', 0.8], [3, 'zap', 0.7], [5, 'zap', 0.35], [7.5, 'switch', 0.8],
    [9, 'woosh', 0.5], [11, 'zap', 0.5], [13, 'click', 1.1], [13, 'brilho', 0.6], [14, 'switch', 0.7]], teclas: [[2, 3]] },
  { hits: [[2, 'woosh', 0.7], [3, 'slap', 0.9], [3.5, 'slap', 0.7], [10, 'destaque', 1], [11.5, 'select', 0.5], [12.5, 'destaque', 1],
    [14, 'select', 0.5], [15, 'brilho', 0.6], [17, 'destaque', 0.8], [21, 'destaque', 0.8], [25, 'destaque', 0.8], [29, 'brilho', 0.5]],
    teclas: [[0, 1]], linhas: [3.5, 9.5, 8] },
  { hits: [[0, 'woosh', 0.6], [1, 'riser', 0.4], [3.5, 'destaque', 1], [4, 'woosh', 0.4], [5, 'pop', 0.7], [5.5, 'pop', 0.6],
    [6, 'pop', 0.6], [6.5, 'pop', 0.6], [6.5, 'woosh', 0.7], [10.5, 'confirm', 0.6], [11, 'brilho', 0.5], [13, 'brilho', 0.5]],
    teclas: [[9, 10.5]], letras: [1, 1.035, 18] },
];
