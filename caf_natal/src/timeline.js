// Linha do tempo única do filme do CAF. Lida pelo film.js (navegador) e pelo score.mjs (Node),
// então imagem, voz e efeitos sonoros saem dos mesmos números.
// Cenas começam em compassos (120 BPM → 1 compasso = 2 s). Deixas (cues) ficam na grade de colcheias
// (0,25 s), logo antes da palavra que a narração diz.
// som: slam | pop | slap | marker | whoosh | drop | sparkle | ticks | ding | brush | flip | stamp | swell | hit | tick
var TL = {
  dur: 90,
  bpm: 120,
  // início de cada fala (assets/voz/L*.mp3)
  voz: { L1: 0.35, L2: 3.3, L3: 15.3, L4: 28.3, L5: 38.3, L6: 48.3, L7: 56.2, L8: 64.5, L9: 75.0 },
  cenas: [
    { id: 'oi', a: 0, z: 3, titulo: 'Prazer, eu sou o CAF' },
    { id: 'quem', a: 3, z: 15, titulo: 'Quem sou' },
    { id: 'criancas', a: 15, z: 28, titulo: 'Crianças e adolescentes' },
    { id: 'comida', a: 28, z: 38, titulo: 'Alimentação' },
    { id: 'mulheres', a: 38, z: 48, titulo: 'Mulheres e melhor idade' },
    { id: 'saude', a: 48, z: 56, titulo: 'Saúde e cuidado' },
    { id: 'festa', a: 56, z: 64, titulo: 'Festas' },
    { id: 'gratidao', a: 64, z: 73, titulo: 'Gratidão' },
    { id: 'natal', a: 73, z: 90, titulo: 'Feliz Natal' },
  ],
  cues: [
    // 1 · oi
    [0.0, 'card_grupo', 'slam'], [0.4, 'oi', 'pop'], [1.0, 'cracha', 'slap'], [2.1, 'caf_escreve', 'marker'],
    // 2 · quem sou
    [3.0, 'w_quem', 'whoosh'], [3.5, 'l_centro', 'pop'], [4.0, 'l_apoio', 'pop'], [4.5, 'l_familia', 'pop'],
    [5.5, 'mapa', 'whoosh'], [6.0, 'pino', 'drop'], [7.5, 'cidade', 'pop'],
    [9.0, 'sonho', 'sparkle'], [10.0, 'ano2009', 'slam'], [11.75, 'roll', 'ticks'], [12.75, 'ano2026', 'slam'],
    [13.0, 'colagem', 'slam'], [14.0, 'uai', 'pop'],
    // 3 · crianças
    [15.0, 'w_criancas', 'whoosh'], [15.25, 'esseano', 'slam'], [16.25, 'c_brincando', 'slam'],
    [18.25, 'c_sala', 'slam'], [19.25, 'c_jogo', 'slam'], [20.0, 'c_regras', 'slam'],
    [22.5, 'c_yoga', 'pop'], [23.0, 'c_musica', 'pop'], [23.75, 'c_jiu', 'pop'],
    [25.25, 'c_parque', 'slam'], [26.25, 'demais', 'pop'],
    // 4 · comida
    [28.0, 'w_comida', 'whoosh'], [28.75, 'barriga', 'pop'], [30.25, 'aquinao', 'slam'],
    [31.25, 'm_manha', 'ding'], [32.25, 'm_almoco', 'ding'], [32.75, 'm_tarde', 'ding'], [33.75, 'm_jantar', 'ding'],
    [35.25, 'doacao', 'slam'],
    // 5 · mulheres e melhor idade
    [38.0, 'w_mulheres', 'whoosh'], [38.5, 'c_artesanato', 'slam'], [39.25, 'w_criam', 'pop'], [39.75, 'w_pintam', 'brush'],
    [40.5, 'w_cuidam', 'pop'], [41.5, 'melhoridade', 'slam'], [42.75, 'c_yoga2', 'slam'], [43.25, 'w_ginastica', 'pop'],
    [44.5, 'c_idosos', 'slam'], [45.75, 'lanchinho', 'pop'],
    // 6 · saúde
    [48.0, 'w_saude', 'whoosh'], [48.25, 'c_roda', 'slam'],
    [50.0, 'i_dente', 'ding'], [51.0, 'i_pediatra', 'ding'], [51.75, 'i_psico', 'ding'], [52.75, 'i_familia', 'ding'],
    // 7 · festas
    [56.0, 'w_festa', 'whoosh'], [56.25, 'festa', 'slam'],
    [57.75, 'p_fev', 'flip'], [58.75, 'p_abr', 'flip'], [59.5, 'p_jun', 'flip'],
    [60.5, 'mont0', 'tick'], [61.0, 'mont1', 'tick'], [61.5, 'mont2', 'tick'], [62.0, 'mont3', 'tick'],
    [62.5, 'mont4', 'tick'], [63.0, 'mont5', 'tick'], [63.5, 'mont6', 'tick'],
    // 8 · gratidão
    [64.0, 'w_gratidao', 'swell'], [65.5, 'carimbo', 'stamp'],
    [67.0, 'n0', 'pop'], [67.5, 'n1', 'pop'], [68.0, 'n2', 'pop'], [68.5, 'n3', 'pop'], [69.0, 'n4', 'pop'],
    [69.75, 'gratidao', 'slam'],
    // 9 · natal
    [73.0, 'w_natal', 'whoosh'], [73.25, 'luzes', 'sparkle'], [75.0, 'feliz', 'pop'], [75.5, 'natal', 'pop'],
    [76.0, 'roll2', 'ticks'], [77.25, 'ano2027', 'slam'], [77.75, 'sonhos', 'sparkle'], [79.0, 'carinho', 'pop'],
    [80.0, 'logo', 'slam'], [82.0, 'lema', 'pop'], [84.0, 'insta', 'pop'], [86.0, 'chase', 'sparkle'], [88.0, 'final', 'hit'],
  ],
};
if (typeof window !== 'undefined') window.TL = TL;
