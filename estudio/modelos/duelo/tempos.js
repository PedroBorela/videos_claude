// Tempos do modelo "Duelo": gancho, de 1 a 3 pares (afirmação × resposta) e fecho. Tudo em batidas inteiras;
// a virada de cada par (quando a resposta sobe) também cai numa batida e entra na lista de cortes da trilha.
(function (g) {
  var PADRAO = {
    gancho: 'O que te contaram sobre site está errado',
    rotuloA: 'MITO', rotuloB: 'VERDADE',
    d1A: 'Site bonito vende sozinho', d1B: 'Quem vende é a oferta clara no primeiro rolar de tela',
    d2A: 'Quanto mais página, melhor', d2B: 'Três páginas que respondem dúvidas ganham de trinta que enrolam',
    d3A: 'Animação é enfeite', d3B: 'Movimento certo mostra onde clicar e o que mudou',
    fecho: 'Manda para quem vai fazer um site', arroba: '@seuperfil',
    cor: '#8fc27a', fundo: '#0d0f0e', bpm: '120', segGancho: 3, segPar: 4.5, segFecho: 3,
  };
  g.TEMPOS = function (C) {
    C = C || {};
    var v = function (k) { return C[k] == null ? PADRAO[k] : C[k]; };
    var bpm = Math.min(180, Math.max(60, +v('bpm') || 120)), batida = 60 / bpm;
    var batidas = function (s, min) { return Math.max(min, Math.round((+s || 0) / batida)); };
    var pares = [];
    for (var i = 1; i <= 3; i++) { var a = String(v('d' + i + 'A') || '').trim(), b = String(v('d' + i + 'B') || '').trim(); if (a && b) pares.push({ a: a, b: b }); }
    var cenas = [], cortes = [], t0 = 0;
    var poe = function (tipo, nb, extra) { var c = { tipo: tipo, ini: t0, fim: t0 + nb * batida }; for (var k in extra) c[k] = extra[k]; cenas.push(c); if (t0 > 0) cortes.push(t0); t0 += nb * batida; return c; };
    poe('gancho', batidas(v('segGancho'), 4));
    pares.forEach(function (p, n) {
      var nb = batidas(v('segPar'), 6), c = poe('par', nb, { n: n, a: p.a, b: p.b });
      c.virada = Math.floor(nb * 0.45) * batida;   // a resposta sobe um pouco antes da metade
      cortes.push(c.ini + c.virada);
    });
    poe('fecho', batidas(v('segFecho'), 4));
    return {
      bpm: bpm, batida: batida, dur: Math.round(t0 * 1000) / 1000, cenas: cenas, cortes: cortes, pares: pares,
      textos: { gancho: String(v('gancho')), rotuloA: String(v('rotuloA')), rotuloB: String(v('rotuloB')), fecho: String(v('fecho')), arroba: String(v('arroba')) },
      cor: String(v('cor')), fundo: String(v('fundo')),
    };
  };
  g.TEMPOS.padrao = PADRAO;
})(typeof globalThis !== 'undefined' ? globalThis : this);
