// Roteiro: cenas, layouts e marcações, todas ancoradas nas palavras da fala (timing.json).
// Usado pela imagem (film.js) e pelo som (audio.mjs), então os dois sempre batem.
// at('frase') procura a frase a partir da última âncora encontrada, na ordem do roteiro.

const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9% ]/g, '').trim();

export function roteiro(T, C = {}) {
  const W = T.words.map((w) => ({ ...w, n: norm(w.w) }));
  let cur = 0;
  const at = (frase, lead = 0) => {
    const q = norm(frase).split(/\s+/);
    for (let i = cur; i < W.length; i++) {
      // "tem gente" é uma palavra só no timing; compara pela sequência de tokens
      const toks = [];
      for (let j = i; j < W.length && toks.length < q.length; j++) toks.push(...W[j].n.split(' '));
      if (q.every((x, k) => toks[k] === x)) { cur = i; return +(W[i].s - lead).toFixed(3); }
    }
    throw Error('âncora não encontrada: ' + frase);
  };
  const rew = T.cuts.filter((c) => c.tipo === 'rew');
  const L = 0.12; // a troca de layout entra um pouco antes da palavra

  const S = [];
  const cena = (id, t0, layout, humor, marks = {}) => S.push({ id, t0, layout, humor, m: marks });

  cena('gancho', 0, 'full', 'tenso', { c: at('completamente'), e: at('errado') });
  cena('rew1', rew[0].t, 'full', 'rew', { fim: rew[0].fim });
  cena('intro', rew[0].fim, 'full', 'curioso', { sit: at('situacao') });
  cena('aula', at('Terminei', L), 'top', 'curioso', { aula: at('aula'), local: at('Lajinha'), bacana: at('bacana'), n: at('umas 20') });
  cena('aluna', at('E olha so a situacao', L), 'full', 'curioso', { aluna: at('aluna'), seg: at('seguinte') });
  cena('fala', at('Alan parei', L), 'bottom', 'tenso', { vir: at('parei de vir'), ans: at('crise de ansiedade'), dor: at('muita dor'), trav: at('toda travada'), rem: at('parei de tomar remedio') });
  cena('opa', at('Eu falei opa', L), 'full', 'tenso', { o1: at('opa'), o2: (cur++, at('opa')), o3: (cur++, at('opa')), fita: at('volta a fita') });
  cena('rew2', rew[1].t, 'full', 'rew', { fim: rew[1].fim });
  cena('como', rew[1].fim, 'full', 'parada', { como: at('Como e que e') });
  cena('grafico', at('A senhora', L), 'top', 'tenso', { vindo: at('estava vindo'), beleza: at('beleza'), mas: at('mas comecou'), dor: at('muita dor'), trav: at('mais travada'), ans: at('crise de ansiedade'), rem: at('Ainda parou'), vir: at('parou de vir') });
  cena('errado', at('Gente ta completamente', L), 'full', 'impacto', { c1: at('completamente'), e1: at('errado'), c2: (cur++, at('Completamente')), e2: at('errado'), jeito: at('de jeito nenhum'), nenhum: at('nenhum') });
  cena('dado', at('Sabe Muita gente', L), 'bottom', 'ironia', { muita: at('Muita gente'), ans: at('para ansiedade'), dep: at('pra depressao'), psi: at('remedio psicologico') });
  cena('veneno', at('E veneno', L), 'top', 'ironia', { veneno: at('veneno'), b1: at('nao nao tem que'), b2: at('pelo amor'), b3: at('Tem gente que se'), ofen: at('ofendido'), mito: at('algum remedio') });
  cena('questao', at('E ai', L), 'full', 'virada', { q: at('questao'), fazer: at('tem que fazer') });
  cena('plano', at('Eu falei com ela', L), 'bottom', 'esperanca', { p1: at('primeira coisa'), p1ok: at('voltar a tomar o remedio'), p1sub: at('nao pode parar'), p2: at('Outra'), p2ok: at('pro yoga'), p3: at('E outra'), p3ok: at('tratamento psicologico'), nao: at('nao nao to'), proc: at('procurar fazer') });
  S.at(-1).m.tri = +(S.at(-1).m.proc + 0.2).toFixed(3);
  cena('crise', at('So que pare', L), 'full', 'triste', { c: at('em crise'), trav: at('toda travada'), dor: at('cheia de dor'), chor: at('chorando'), sem: at('Sem parar'), acont: at('O que acontece') });
  cena('urgente', at('A pessoa precisa', L), 'top', 'triste', { urg: at('yoga urgente'), ideia: at('a ideia'), ext: at('extravasar') });
  cena('carga', at('E botar', L), 'bottom', 'libertacao', { fora: at('pra fora'), carga: at('carga pesada'), emo: at('emocional'), men: at('mental'), cor: at('corporal'), tirar: at('tirar essa carga') });
  cena('presa', at('Porque uma pessoa', L), 'top', 'reflexao', { trav: at('travada'), ans: at('crise de ansiedade'), presa: at('emocao presa') });
  cena('sessao', at('Chega no psicologo', L), 'bottom', 'reflexao', { psi: at('psicologo'), conv: at('mal consegue conversar'), sess: at('ter uma sessao'), prov: at('Proveitosa') });
  const fala = T.dur;
  const tResumo = +(fala + 0.25).toFixed(3);
  const durResumo = +(C.duracao_resumo ?? 3.6);
  const durMarca = +(C.duracao_marca ?? 7);
  cena('resumo', tResumo, 'none', 'final', {});
  cena('marca', +(tResumo + durResumo).toFixed(3), 'none', 'final', {});
  const dur = +(tResumo + durResumo + durMarca).toFixed(3);
  S.forEach((s, i) => (s.t1 = i + 1 < S.length ? S[i + 1].t0 : dur));

  // momentos em que a legenda some (o texto grande já é a fala)
  const nocap = [
    [0, S[1].t0], [S.find((s) => s.id === 'opa').m.o1 - 0.05, S.find((s) => s.id === 'grafico').t0],
    [S.find((s) => s.id === 'errado').m.c1 - 0.05, S.find((s) => s.id === 'errado').m.e2 + 0.6],
    [S.find((s) => s.id === 'errado').m.jeito - 0.05, S.find((s) => s.id === 'errado').t1],
    [S.find((s) => s.id === 'crise').m.c - 0.05, S.find((s) => s.id === 'crise').m.sem - 0.05],
    [S.find((s) => s.id === 'urgente').m.ext - 0.05, S.find((s) => s.id === 'urgente').t1],
    [fala, dur],
  ];

  // batidas fortes: trocas de cena e carimbos. A trilha é escrita em cima delas (mapa de tempo).
  const g = (id) => S.find((s) => s.id === id);
  const fortes = [
    ...S.map((s) => s.t0),
    g('gancho').m.e, g('aula').m.local, g('fala').m.rem, g('opa').m.o1, g('opa').m.fita, g('grafico').m.rem, g('grafico').m.vir,
    g('errado').m.e1, g('errado').m.e2, g('errado').m.nenhum, g('veneno').m.mito, g('questao').m.fazer, g('plano').m.tri,
    g('urgente').m.urg, g('urgente').m.ext, g('carga').m.tirar, g('sessao').m.prov,
  ].sort((a, b) => a - b);
  return { cenas: S, nocap, fortes, fala, dur, at };
}

// Mapa de tempo: entre duas batidas fortes, o número inteiro de tempos mais perto de 90 BPM.
export function grade(fortes, dur, bpm = 90) {
  const base = 60 / bpm, pts = [];
  for (const f of [0, ...fortes, dur]) if (!pts.length || f - pts.at(-1) > base * 0.55) pts.push(f);
  const beats = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const d = pts[i + 1] - pts[i], n = Math.max(1, Math.round(d / base));
    for (let k = 0; k < n; k++) beats.push(+(pts[i] + (d * k) / n).toFixed(4));
  }
  beats.push(dur);
  return beats;
}
