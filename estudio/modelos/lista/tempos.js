// Tempos do modelo "Lista": quanto dura cada cena, sempre em batidas inteiras, para os cortes caírem na grade.
// Roda no navegador (o filme) e no Node (a trilha e a duração do estudio.json): mesma conta nos dois lados.
(function (g) {
  var PADRAO = {
    gancho: '3 erros que deixam seu reel com cara de amador',
    p1Titulo: 'Texto pequeno demais', p1Texto: 'Se não dá para ler no celular com o braço esticado, ninguém lê.',
    p2Titulo: 'Tudo aparece igual', p2Texto: 'Quando cada elemento entra com o mesmo fade, nada parece importante.',
    p3Titulo: 'Corte fora da batida', p3Texto: 'O olho perdoa quase tudo. O ouvido não perdoa um corte atrasado.',
    p4Titulo: '', p4Texto: '', p5Titulo: '', p5Texto: '',
    fecho: 'Salva para o próximo vídeo', arroba: '@seuperfil',
    cor: '#8fc27a', fundo: '#0d0f0e', bpm: '120', segGancho: 3, segPonto: 3.5, segFecho: 3,
  };
  g.TEMPOS = function (C) {
    C = C || {};
    var v = function (k) { return C[k] == null ? PADRAO[k] : C[k]; };
    var bpm = Math.min(180, Math.max(60, +v('bpm') || 120)), batida = 60 / bpm;
    var emBatidas = function (s, min) { return Math.max(min, Math.round((+s || 0) / batida)) * batida; };
    var pontos = [];
    for (var i = 1; i <= 5; i++) { var t = String(v('p' + i + 'Titulo') || '').trim(); if (t) pontos.push({ titulo: t, texto: String(v('p' + i + 'Texto') || '').trim() }); }
    var cenas = [], t0 = 0;
    var poe = function (tipo, d, extra) { var c = { tipo: tipo, ini: t0, fim: t0 + d }; for (var k in extra) c[k] = extra[k]; cenas.push(c); t0 += d; };
    poe('gancho', emBatidas(v('segGancho'), 4));
    pontos.forEach(function (p, n) { poe('ponto', emBatidas(v('segPonto'), 4), { n: n, titulo: p.titulo, texto: p.texto }); });
    poe('fecho', emBatidas(v('segFecho'), 4));
    return {
      bpm: bpm, batida: batida, dur: Math.round(t0 * 1000) / 1000, cenas: cenas, cortes: cenas.slice(1).map(function (c) { return c.ini; }),
      textos: { gancho: String(v('gancho')), fecho: String(v('fecho')), arroba: String(v('arroba')) }, pontos: pontos,
      cor: String(v('cor')), fundo: String(v('fundo')),
    };
  };
  g.TEMPOS.padrao = PADRAO;
})(typeof globalThis !== 'undefined' ? globalThis : this);
