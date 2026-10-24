// "Ensinei a IA a animar como um motion designer" — Reel, 45 s, série Construí com IA.
// Paper-collage look locked from BUILD_PROMPT.md. All copy and branding live here.
export const BPM = 90;
export const BEAT = 60 / BPM;        // 0.6667 s
export const BAR = 4 * BEAT;         // 2.6667 s — every scene change sits on a bar or half-bar
export const CONFIG = {
  WIDTH: 1080, HEIGHT: 1920, FPS: 60, TIME_SCALE: 1.0,
  DUR: 17 * BAR,                     // 45.33 s
  SEED: 1337,
  BRAND: { wordmark: '@pedroborela.dev' },
  COPY: {
    prompt: '“cria uma landing de portfólio animada”',
    same: 'MESMO PROMPT',
    off: 'SEM SKILL', on: 'COM SKILL',
    title: ['ENSINEI', 'A IA', 'A ANIMAR', 'COMO UM', 'MOTION DESIGNER'],
    secret: ['O SEGREDO:', 'SKILLS'],
    what: ['O QUE É', 'UMA SKILL?'],
    skillFile: [
      '---',
      'name: gsap-timeline',
      'description: use quando',
      '  for animar em sequência',
      '---',
      '## regras',
      '- entrada: expo.out',
      '- anima só transform',
      '- stagger até 0.5s',
    ],
    fileTags: ['UM ARQUIVO DE TEXTO', 'COM O OLHAR DE QUEM É DA ÁREA', 'A IA LÊ SOZINHA', 'QUANDO PRECISA'],
    knew: ['A IA JÁ SABIA', 'PROGRAMAR.'],
    didnt: ['SÓ NÃO SABIA', 'O QUE É', 'BONITO.'],
    teaches: ['TIMING', 'EASING', 'STAGGER'],
    where: ['ONDE EU PEGUEI', 'DE GRAÇA'],
    repos: [
      { name: 'greensock/gsap-skills', sub: 'skills oficiais do GSAP', chips: ['core', 'timeline', 'scrolltrigger', 'plugins', 'performance', '+3'], count: '8 SKILLS', stamp: 'OFICIAL' },
      { name: 'CloudAI-X/threejs-skills', sub: 'Three.js: cena, luz, shaders', chips: ['fundamentals', 'animation', 'materials', 'shaders', 'lighting', '+5'], count: '10 SKILLS', stamp: '3D' },
    ],
    open: 'OPEN SOURCE',
    install: ['COMO INSTALA?', '1 COMANDO.'],
    cmds: [
      { cmd: 'npx skills add greensock/gsap-skills', ok: '✓ 8 skills instaladas' },
      { cmd: 'npx skills add CloudAI-X/threejs-skills', ok: '✓ 10 skills instaladas' },
    ],
    where2: ['ELAS FICAM EM', '~/.claude/skills/', 'E A IA USA SOZINHA'],
    payoff: ['MESMO PROMPT.', 'OUTRO NÍVEL.'],
    meta: ['E ESSE VÍDEO?', 'TAMBÉM.', 'animado pela IA com essas skills'],
    cta: ['COMENTA', 'SKILL', 'QUE EU TE MANDO', 'OS LINKS'],
  },
};
export const PAL = {
  paper: '#ECE4E1', paperShade: '#C9BFB6', ink: '#1A191D', label: '#242328', red: '#E3273B', redDeep: '#C72333',
  maroon: '#742930', white: '#F7F5F2', marker: '#2FA3D2', grid: 'rgba(42,38,38,.45)', body: '#2A2626',
};
