// Single source of truth for timing, in beats (120 BPM → 1 beat = 0.5 s).
// film.js draws from it and score.mjs places every hit/SFX on it, so picture and sound cannot drift.
(function (g) {
  const TL = {
    bpm: 120,
    beats: 96, // 48 s
    scenes: {
      hook: [0, 8],       // "Presente pra hoje?"
      site: [8, 16],      // URL typed, home page, categories
      choose: [16, 24],   // Passo 1 · escolha o presente
      product: [24, 32],  // product page
      gift: [32, 44],     // Passo 2 · data, período, cartão
      add: [44, 48],      // Passo 3 · adicionar à sacola
      bag: [48, 56],      // sacola + complemento
      checkout: [56, 68], // Passo 4 · entrega
      pay: [68, 76],      // Passo 5 · Pix ou cartão
      proof: [76, 84],    // depoimentos
      cta: [84, 96],      // naturezaemflores.com.br
    },
    // every on-screen tap (finger ripple + click SFX)
    taps: [11.25, 20, 32.5, 34, 34.75, 45, 51, 54, 60.5, 64.5, 65.5, 67, 88],
    // typed text: [startBeat, text, charsPerSecond]
    types: {
      url: [8.75, 'naturezaemflores.com.br', 20],
      de: [35.5, 'Lucas', 14],
      para: [36.25, 'Mariana', 14],
      msg: [37, 'Feliz aniversário, Mari! Que seu dia seja tão iluminado quanto esses girassóis.', 26],
      nome: [56.75, 'Lucas Andrade', 18],
      zap: [58.5, '(33) 99999-0000', 18],
      cep: [61.75, '36900-000', 14],
      ctaUrl: [85.5, 'naturezaemflores.com.br', 16],
    },
    // sticker / chip pops
    pops: [4, 5, 5.5, 6, 6.5, 7, 12, 12.5, 13, 13.5, 21, 26, 27, 28, 41, 46, 51.5, 62.75, 66, 69, 70, 71, 72.5, 73.5, 74.5, 89, 90, 91],
    // scene-change whooshes (beat the motion lands on)
    whooshes: [8, 16, 24, 32, 44, 48, 56, 68, 76, 84],
    // big downbeat hits
    hits: [0, 16, 32, 44, 56, 68, 84, 92],
    // passo headers: [beat, number]
    steps: [[16, 1], [32, 2], [44, 3], [56, 4], [68, 5]],
    ding: 46,           // item lands in the bag
    chime: 72.5,        // payment approved
    proofCards: [76, 78, 80],
  };
  g.TL = TL;
})(typeof window !== 'undefined' ? window : globalThis);
