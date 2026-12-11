// Ilustrações vetoriais no traço do logo do CAF: contorno preto grosso, cantos redondos, cores chapadas da marca.
// Cada função desenha centrada na origem, numa caixa de ~400×400, e recebe a paleta P e o tempo local u (0..1+) quando anima.
(() => {
'use strict';
const TAU = Math.PI * 2;
const PELE = '#8A5A3C', PELE2 = '#C98B5E';
function linha(c, w = 12) { c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = '#161616'; }
function fs(c, fill) { if (fill) { c.fillStyle = fill; c.fill(); } c.stroke(); }
function circ(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); }
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function poly(c, pts) { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); }
function fumaca(c, x, y, u) {
  linha(c, 9);
  for (let i = 0; i < 3; i++) {
    const o = ((u * 0.8 + i / 3) % 1);
    c.globalAlpha = Math.sin(Math.PI * o);
    c.beginPath();
    const yy = y - o * 70, xx = x + (i - 1) * 34;
    c.moveTo(xx, yy); c.bezierCurveTo(xx + 14, yy - 14, xx - 14, yy - 28, xx, yy - 42); c.stroke();
  }
  c.globalAlpha = 1;
}

const DES = {
  // criança em postura da árvore sobre o tapete de yoga
  yoga(c, P, u = 0) {
    const sway = Math.sin(u * TAU * 0.5) * 0.04;
    linha(c);
    rr(c, -170, 150, 340, 40, 20); fs(c, P.verde);
    c.save(); c.translate(0, 150); c.rotate(sway); c.translate(0, -150);
    // pernas: uma reta, outra dobrada no joelho
    c.beginPath(); c.moveTo(0, 40); c.lineTo(0, 150); c.stroke();
    c.beginPath(); c.moveTo(0, 40); c.lineTo(-62, 88); c.lineTo(-4, 105); c.stroke();
    // tronco (camiseta)
    rr(c, -40, -70, 80, 115, 26); fs(c, P.vermelho);
    // braços para cima, mãos juntas
    c.beginPath(); c.moveTo(-30, -55); c.lineTo(-48, -130); c.lineTo(0, -190); c.stroke();
    c.beginPath(); c.moveTo(30, -55); c.lineTo(48, -130); c.lineTo(0, -190); c.stroke();
    // cabeça + cabelo
    circ(c, 0, -102, 36); fs(c, PELE);
    c.beginPath(); c.arc(0, -108, 38, Math.PI * 1.05, Math.PI * 1.95); c.lineTo(28, -100); c.stroke();
    c.restore();
    // brilhinho de calma
    c.fillStyle = P.amarelo; linha(c, 8);
    [[-130, -120], [135, -60]].forEach(([x, y], i) => { c.save(); c.translate(x, y); c.rotate(u * 2 + i); estrela4(c, 22); fs(c, P.amarelo); c.restore(); });
  },
  violao(c, P, u = 0) {
    c.save(); c.rotate(-0.5 + Math.sin(u * TAU) * 0.03);
    linha(c);
    // braço
    rr(c, -16, -230, 32, 220, 8); fs(c, '#6B3F22');
    for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(-16, -200 + i * 38); c.lineTo(16, -200 + i * 38); c.lineWidth = 5; c.stroke(); }
    linha(c);
    rr(c, -26, -280, 52, 60, 12); fs(c, '#161616');
    // corpo
    c.beginPath(); c.arc(0, 20, 78, 0, TAU); c.moveTo(105, 140); c.arc(0, 140, 105, 0, TAU); fs(c, P.amarelo);
    c.fillStyle = P.amarelo; c.fillRect(-70, 20, 140, 80);
    c.beginPath(); c.moveTo(-78, 30); c.quadraticCurveTo(-60, 70, -98, 100); c.moveTo(78, 30); c.quadraticCurveTo(60, 70, 98, 100); c.stroke();
    circ(c, 0, 70, 30); fs(c, '#161616');
    rr(c, -40, 170, 80, 18, 6); fs(c, '#161616');
    // cordas vibrando
    c.lineWidth = 3; c.strokeStyle = '#fff';
    for (let i = -1.5; i <= 1.5; i++) { c.beginPath(); c.moveTo(i * 8, -270); c.quadraticCurveTo(i * 8 + Math.sin(u * 60 + i) * 3, 0, i * 8, 178); c.stroke(); }
    c.restore();
    // notinhas
    linha(c, 9);
    [[140, -150, 0], [-150, -40, 1]].forEach(([x, y, k]) => {
      const b = Math.sin((u + k * 0.4) * TAU) * 10;
      c.save(); c.translate(x, y + b);
      c.beginPath(); c.ellipse(0, 0, 20, 15, -0.4, 0, TAU); c.fillStyle = '#161616'; c.fill();
      c.beginPath(); c.moveTo(17, -5); c.lineTo(17, -70); c.lineTo(42, -58); c.stroke();
      c.restore();
    });
  },
  // nó de faixa de jiu-jitsu (preta, com a barra vermelha)
  faixa(c, P, u = 0) {
    linha(c);
    const sw = Math.sin(u * TAU) * 0.05;
    const ponta = (dir) => {
      c.save(); c.translate(dir * 24, 30); c.rotate(dir * (0.35 + sw));
      rr(c, -28, 0, 56, 210, 6); fs(c, '#161616');
      c.fillStyle = P.vermelho; c.fillRect(-26, 120, 52, 60);
      c.lineWidth = 4; c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(-26, 196); c.lineTo(26, 196); c.stroke();
      linha(c); c.strokeRect(-28, 120, 56, 60);
      c.restore();
    };
    ponta(-1); ponta(1);
    // laço horizontal
    rr(c, -190, -40, 380, 56, 8); fs(c, '#161616');
    rr(c, -46, -62, 92, 96, 16); fs(c, '#161616');
    c.lineWidth = 4; c.strokeStyle = '#555'; c.beginPath(); c.moveTo(-30, -40); c.lineTo(30, 12); c.stroke();
  },
  // prato com a refeição k: 0 café da manhã, 1 almoço, 2 café da tarde, 3 jantar; -1 vazio
  prato(c, P, k, u = 0) {
    linha(c);
    circ(c, 0, 0, 230); fs(c, '#fff');
    c.lineWidth = 6; circ(c, 0, 0, 175); c.strokeStyle = '#d8d2c4'; c.stroke();
    linha(c);
    if (k === 0) { // pão + xícara de café com leite
      c.beginPath(); c.ellipse(-60, 30, 95, 62, -0.2, 0, TAU); fs(c, '#E2A458');
      c.lineWidth = 7; [-95, -60, -25].forEach((x) => { c.beginPath(); c.moveTo(x - 10, 0); c.lineTo(x + 10, 50); c.stroke(); });
      linha(c);
      rr(c, 40, -70, 110, 100, 18); fs(c, '#fff');
      c.beginPath(); c.arc(160, -20, 26, -1.3, 1.3); c.stroke();
      c.beginPath(); c.ellipse(95, -70, 55, 12, 0, 0, TAU); fs(c, '#B07A4A');
      fumaca(c, 95, -95, u);
    } else if (k === 1) { // arroz, feijão, salada, carne
      c.beginPath(); c.ellipse(-70, -50, 95, 70, 0.2, 0, TAU); fs(c, '#fffaf0');
      c.fillStyle = '#e9e2d0'; for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 20 + (i * 37) % 50; c.beginPath(); c.ellipse(-70 + Math.cos(a) * r, -50 + Math.sin(a) * r * 0.6, 8, 4, a, 0, TAU); c.fill(); }
      c.beginPath(); c.ellipse(70, -45, 85, 62, -0.2, 0, TAU); fs(c, '#5A2F1D');
      c.fillStyle = '#3B1C10'; for (let i = 0; i < 10; i++) { const a = i * 2.1, r = 15 + (i * 29) % 40; c.beginPath(); c.ellipse(70 + Math.cos(a) * r, -45 + Math.sin(a) * r * 0.6, 9, 6, a, 0, TAU); c.fill(); }
      c.beginPath(); c.ellipse(-40, 90, 80, 55, 0, 0, TAU); fs(c, P.verde);
      c.fillStyle = P.vermelho; [[-60, 80], [-20, 105], [-35, 70]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 14, 0, TAU); c.fill(); });
      linha(c, 9); [[-60, 80], [-20, 105], [-35, 70]].forEach(([x, y]) => { circ(c, x, y, 14); c.stroke(); });
      linha(c);
      c.beginPath(); c.ellipse(85, 85, 70, 48, 0.3, 0, TAU); fs(c, '#9C4A2A');
    } else if (k === 2) { // bolo + fruta + suco
      poly(c, [[-150, 60], [10, 60], [-40, -60], [-150, -60]]); fs(c, P.amarelo);
      c.beginPath(); c.moveTo(-150, -60); c.lineTo(-40, -60); c.stroke();
      c.fillStyle = P.vermelho; rr(c, -150, -82, 115, 26, 10); c.fill(); c.stroke();
      circ(c, 95, -40, 52); fs(c, '#F28C28');
      c.beginPath(); c.moveTo(95, -92); c.lineTo(105, -118); c.stroke();
      c.beginPath(); c.ellipse(120, -118, 22, 10, -0.5, 0, TAU); fs(c, P.verde);
      circ(c, 60, 95, 48); fs(c, '#F6D04D');
      circ(c, 60, 95, 30); c.fillStyle = '#fff3b0'; c.fill(); c.stroke();
    } else if (k === 3) { // jantar: prato fundo de sopa
      circ(c, 0, 0, 150); fs(c, '#E9B44C');
      c.fillStyle = P.verde; [[-50, -30], [40, 30], [10, -60], [-30, 60]].forEach(([x, y]) => { rr(c, x - 14, y - 14, 28, 28, 6); c.fill(); });
      c.fillStyle = '#F28C28'; [[60, -40], [-70, 30], [0, 10]].forEach(([x, y]) => { circ(c, x, y, 15); c.fill(); });
      fumaca(c, 0, -170, u);
    }
  },
  // sol (manhã/tarde) ou lua (noite) para o arco do dia
  astro(c, P, noite, u = 0) {
    linha(c, 10);
    if (!noite) {
      for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + u; c.beginPath(); c.moveTo(Math.cos(a) * 62, Math.sin(a) * 62); c.lineTo(Math.cos(a) * 86, Math.sin(a) * 86); c.stroke(); }
      circ(c, 0, 0, 46); fs(c, P.amarelo);
    } else {
      c.beginPath(); c.arc(0, 0, 50, 0.6, TAU - 0.6); c.arc(28, 0, 40, TAU - 0.9, 0.9, true); c.closePath(); fs(c, '#FFF3B0');
    }
  },
  bolo_cafe(c, P, u = 0) { // lanchinho
    linha(c);
    poly(c, [[-150, 80], [10, 80], [-40, -40], [-150, -40]]); fs(c, P.amarelo);
    c.fillStyle = P.vermelho; rr(c, -150, -62, 115, 26, 10); c.fill(); c.stroke();
    rr(c, 40, -40, 100, 110, 18); fs(c, '#fff');
    c.beginPath(); c.arc(150, 10, 26, -1.3, 1.3); c.stroke();
    c.beginPath(); c.ellipse(90, -40, 50, 11, 0, 0, TAU); fs(c, '#6B3F22');
    fumaca(c, 90, -65, u);
  },
  // ícones de serviço (traço branco sobre círculo colorido; cor do traço = tinta)
  dente(c, tinta) {
    c.lineWidth = 11; c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = tinta;
    c.beginPath(); c.moveTo(-44, -40); c.bezierCurveTo(-60, -80, -10, -78, 0, -58); c.bezierCurveTo(10, -78, 60, -80, 44, -40);
    c.bezierCurveTo(36, 0, 36, 30, 26, 62); c.bezierCurveTo(18, 80, 8, 70, 6, 40); c.bezierCurveTo(4, 20, -4, 20, -6, 40);
    c.bezierCurveTo(-8, 70, -18, 80, -26, 62); c.bezierCurveTo(-36, 30, -36, 0, -44, -40); c.stroke();
    c.lineWidth = 7; c.beginPath(); c.moveTo(-22, -40); c.quadraticCurveTo(-26, -24, -14, -18); c.stroke();
  },
  bebe(c, tinta) {
    c.lineWidth = 11; c.lineCap = 'round'; c.strokeStyle = tinta; c.fillStyle = tinta;
    circ(c, 0, 6, 56); c.stroke();
    c.beginPath(); c.arc(-8, -52, 12, Math.PI * 0.2, Math.PI * 1.6); c.stroke();
    c.beginPath(); c.arc(-20, 0, 6, 0, TAU); c.fill(); c.beginPath(); c.arc(20, 0, 6, 0, TAU); c.fill();
    c.beginPath(); c.arc(0, 22, 16, 0.2, Math.PI - 0.2); c.stroke();
  },
  psico(c, tinta) { // cabeça de perfil com coração
    c.lineWidth = 11; c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = tinta; c.fillStyle = tinta;
    c.beginPath(); c.moveTo(-20, 74); c.lineTo(-20, 46); c.bezierCurveTo(-60, 30, -66, -20, -50, -48); c.bezierCurveTo(-30, -84, 34, -86, 50, -40);
    c.lineTo(62, -10); c.lineTo(50, -4); c.lineTo(52, 22); c.bezierCurveTo(52, 38, 36, 40, 22, 38); c.lineTo(22, 74); c.stroke();
    c.save(); c.translate(-2, -26); c.scale(0.9, 0.9);
    c.beginPath(); c.moveTo(0, 18); c.bezierCurveTo(-34, -6, -22, -36, 0, -20); c.bezierCurveTo(22, -36, 34, -6, 0, 18); c.fill();
    c.restore();
  },
  casa(c, tinta, acento) { // orientação às famílias: casinha com família
    c.lineWidth = 11; c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = tinta; c.fillStyle = tinta;
    c.beginPath(); c.moveTo(-66, -6); c.lineTo(0, -64); c.lineTo(66, -6); c.stroke();
    c.beginPath(); c.moveTo(-52, -12); c.lineTo(-52, 64); c.lineTo(52, 64); c.lineTo(52, -12); c.stroke();
    [[-20, 6, 12], [20, 6, 12], [0, 22, 9]].forEach(([x, y, r]) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); });
    c.lineWidth = 9; c.beginPath(); c.arc(-20, 52, 18, Math.PI, 0); c.stroke(); c.beginPath(); c.arc(20, 52, 18, Math.PI, 0); c.stroke();
  },
  coracao(c, fill) { c.beginPath(); c.moveTo(0, 60); c.bezierCurveTo(-110, -10, -60, -100, 0, -45); c.bezierCurveTo(60, -100, 110, -10, 0, 60); c.fillStyle = fill; c.fill(); },
  estrela5(c, r) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr_ = i % 2 ? r * 0.45 : r; c.lineTo(Math.cos(a) * rr_, Math.sin(a) * rr_); } c.closePath(); },
  estrela4,
  pino(c, P) {
    linha(c, 10);
    c.beginPath(); c.moveTo(0, 90); c.bezierCurveTo(-30, 40, -70, 0, -70, -40); c.arc(0, -40, 70, Math.PI, 0); c.bezierCurveTo(70, 0, 30, 40, 0, 90); fs(c, P.vermelho);
    circ(c, 0, -40, 26); fs(c, '#fff');
  },
  // logo do CAF redesenhado: anel em 4 quadrantes + casinha + "CAF". p = progresso 0..1 do desenho.
  logo(c, P, R, p = 1, fonte = 'Baloo') {
    const k = (a, b) => Math.max(0, Math.min(1, (p - a) / (b - a)));
    // disco branco
    const disco = k(0, 0.12);
    c.save(); c.scale(disco, disco);
    circ(c, 0, 0, R * 1.04); c.fillStyle = '#fff'; c.fill();
    c.restore();
    if (disco <= 0) return;
    // anel: preto (9h→12h), verde (12h→3h), amarelo (3h→6h), vermelho (6h→9h)
    const cores = [P.preto, P.verde, P.amarelo, P.vermelho];
    c.lineWidth = R * 0.085; c.lineCap = 'butt';
    for (let i = 0; i < 4; i++) {
      const q = k(0.08 + i * 0.07, 0.15 + i * 0.07); if (q <= 0) continue;
      const a0 = Math.PI + i * Math.PI / 2;
      c.strokeStyle = cores[i]; c.beginPath(); c.arc(0, 0, R * 0.9, a0, a0 + (Math.PI / 2) * q); c.stroke();
    }
    // casinha (coordenadas normalizadas pelo raio do anel original)
    const s = R / 275 * 0.9, X = (x) => (x - 400) * s, Y = (y) => (y - 395) * s;
    c.lineWidth = 9 * s * 1.1; c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = '#161616';
    const tracos = [
      [[245, 350], [398, 250]], [[380, 236], [557, 346]], [[352, 292], [522, 303]],
      [[262, 345], [300, 480]], [[300, 480], [492, 480]], [[492, 480], [540, 345]],
    ];
    tracos.forEach(([a, b], i) => {
      const q = k(0.36 + i * 0.05, 0.46 + i * 0.05); if (q <= 0) return;
      c.beginPath(); c.moveTo(X(a[0]), Y(a[1])); c.lineTo(X(a[0] + (b[0] - a[0]) * q), Y(a[1] + (b[1] - a[1]) * q)); c.stroke();
    });
    const pecas = [
      [P.verde, [[308, 338], [372, 333], [365, 365], [302, 366]]],
      [P.vermelho, [[445, 323], [487, 327], [480, 388], [447, 385]]],
      [P.amarelo, [[362, 405], [428, 388], [428, 478], [352, 478]]],
    ];
    c.lineWidth = 6 * s * 1.1;
    pecas.forEach(([cor, pts], i) => {
      const q = k(0.68 + i * 0.05, 0.78 + i * 0.05); if (q <= 0) return;
      const cx = pts.reduce((a, v) => a + v[0], 0) / 4, cy = pts.reduce((a, v) => a + v[1], 0) / 4;
      c.save(); c.translate(X(cx), Y(cy)); c.scale(q, q);
      poly(c, pts.map(([x, y]) => [(x - cx) * s, (y - cy) * s])); c.fillStyle = cor; c.fill(); c.stroke();
      c.restore();
    });
    const qt = k(0.84, 0.96);
    if (qt > 0) {
      c.save(); c.translate(0, Y(570)); const sc = 0.6 + 0.4 * qt; c.scale(sc, sc);
      c.font = `800 ${Math.round(105 * s)}px ${fonte}`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = '#161616';
      c.fillText('CAF', 0, 0); c.restore();
    }
  },
};
function estrela4(c, r) { c.beginPath(); for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 4, rr_ = i % 2 ? r * 0.32 : r; c.lineTo(Math.cos(a) * rr_, Math.sin(a) * rr_); } c.closePath(); }
window.DES = DES;
})();
