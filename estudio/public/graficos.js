// Gráficos em SVG puro para o Analytics (sem bibliotecas). Regras da skill dataviz: marcas finas (barra ≤ 24 px com
// ponta arredondada de 4 px, linha 2 px, marcador r 4 com anel da cor do fundo), grade recessiva de 1 px, rótulos só nos
// pontos que contam, texto sempre na cor de texto (nunca na cor da série) e dica ao passar o mouse em toda marca.
// Paleta validada no fundo escuro (#131615): verde #64a64c e azul #3f86d6 (scripts/validate_palette.js → ALL PASS).
'use strict';

window.Graf = (() => {
  const C = { a: '#64a64c', b: '#3f86d6', ctx: '#3a423e', grade: '#252b28', texto: '#e7ebe8', mudo: '#929c97', fundo: '#131615' };
  const esc2 = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const compacto = (v) => (v == null ? '—' : Math.abs(v) >= 1e6 ? (v / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mi' : Math.abs(v) >= 1e3 ? (v / 1e3).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mil' : v.toLocaleString('pt-BR', { maximumFractionDigits: 1 }));
  const passo = (max) => { if (!(max > 0)) return 1; const p = 10 ** Math.floor(Math.log10(max)); const n = max / p; return (n <= 2 ? 0.5 : n <= 5 ? 1 : 2) * p; };
  // barra horizontal: ponta direita arredondada 4 px, base reta
  const barraH = (x, y, w, h, cor) => { const r = Math.min(4, w / 2, h / 2); return w <= 0 ? '' : `<path d="M${x},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h - r}Q${x + w},${y + h} ${x + w - r},${y + h}H${x}Z" fill="${cor}"/>`; };
  const barraV = (x, y0, w, h, cor) => { const r = Math.min(4, w / 2, h / 2); const y = y0 - h; return h <= 0 ? '' : `<path d="M${x},${y0}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y0}Z" fill="${cor}"/>`; };

  // funil / magnitude: uma série, um tom; valor na ponta de cada barra
  function barras(itens, { cor = C.a, fmt = compacto, largura = 560 } = {}) {
    const linha = 34, rot = 132, h = itens.length * linha + 8, max = Math.max(1, ...itens.map((i) => i.valor || 0));
    const util = largura - rot - 70;
    return `<svg class="gf" viewBox="0 0 ${largura} ${h}" width="100%" role="img" aria-label="${esc2(itens.map((i) => `${i.rotulo}: ${fmt(i.valor)}`).join('; '))}">
      ${itens.map((it, k) => {
        const y = 6 + k * linha, w = it.valor ? (it.valor / max) * util : 0;
        return `<g data-dica="${esc2(it.rotulo)}: ${esc2(fmt(it.valor))}${it.nota ? ' · ' + esc2(it.nota) : ''}">
          <rect x="0" y="${y}" width="${largura}" height="${linha - 2}" fill="transparent"/>
          <text x="${rot - 10}" y="${y + 18}" text-anchor="end" class="gf-rot">${esc2(it.rotulo)}</text>
          ${it.valor == null ? `<text x="${rot}" y="${y + 18}" class="gf-mudo">não informado</text>` : barraH(rot, y + 4, Math.max(2, w), 20, cor) + `<text x="${rot + Math.max(2, w) + 8}" y="${y + 18}" class="gf-val">${esc2(fmt(it.valor))}</text>`}
        </g>`;
      }).join('')}
    </svg>`;
  }

  // este vídeo × mediana dos outros: barra (este) + traço vertical (mediana), na mesma escala por linha
  function comparar(linhas, { largura = 560 } = {}) {
    const linha = 40, rot = 150, util = largura - rot - 120, h = linhas.length * linha + 6;
    return `<svg class="gf" viewBox="0 0 ${largura} ${h}" width="100%" role="img" aria-label="Este vídeo comparado à mediana dos outros">
      ${linhas.map((l, k) => {
        const y = 6 + k * linha, max = Math.max(l.valor || 0, l.mediana || 0) * 1.15 || 1;
        const w = l.valor != null ? (l.valor / max) * util : 0, xm = l.mediana != null ? rot + (l.mediana / max) * util : null;
        const vezes = l.valor != null && l.mediana ? l.valor / l.mediana : null;
        return `<g data-dica="${esc2(l.rotulo)} · este: ${esc2(l.fmt(l.valor))} · mediana dos outros: ${esc2(l.fmt(l.mediana))}">
          <rect x="0" y="${y}" width="${largura}" height="${linha - 4}" fill="transparent"/>
          <text x="${rot - 10}" y="${y + 17}" text-anchor="end" class="gf-rot">${esc2(l.rotulo)}</text>
          <rect x="${rot}" y="${y + 6}" width="${util}" height="16" rx="4" fill="${C.grade}"/>
          ${l.valor != null ? barraH(rot, y + 6, Math.max(2, w), 16, C.a) : ''}
          ${xm != null ? `<rect x="${xm - 1}" y="${y + 1}" width="2" height="26" fill="${C.texto}"/>` : ''}
          <text x="${rot + util + 10}" y="${y + 13}" class="gf-val">${esc2(l.fmt(l.valor))}</text>
          <text x="${rot + util + 10}" y="${y + 27}" class="gf-mudo">${vezes != null ? (vezes >= 1 ? vezes.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '× a mediana' : Math.round((1 - vezes) * 100) + '% abaixo') : l.mediana === 0 ? 'mediana dos outros: 0' : 'sem mediana'}</text>
        </g>`;
      }).join('')}
    </svg>`;
  }

  // colunas: todos os vídeos em ordem de data, o selecionado em destaque e o resto em cinza (forma "ênfase")
  function colunas(itens, { fmt = compacto, largura = 560, altura = 170 } = {}) {
    const base = altura - 26, topo = 18, max = Math.max(1, ...itens.map((i) => i.valor || 0)), st = passo(max), teto = Math.ceil(max / st) * st;
    const slot = (largura - 44) / Math.max(1, itens.length), bw = Math.min(24, slot * 0.6);
    const yv = (v) => base - (v / teto) * (base - topo);
    const grades = []; for (let v = 0; v <= teto + 1e-9; v += st) grades.push(v);
    return `<svg class="gf" viewBox="0 0 ${largura} ${altura}" width="100%" role="img" aria-label="${esc2(itens.map((i) => `${i.rotulo}: ${fmt(i.valor)}`).join('; '))}">
      ${grades.map((v) => `<line x1="40" x2="${largura}" y1="${yv(v)}" y2="${yv(v)}" stroke="${C.grade}" stroke-width="1"/><text x="34" y="${yv(v) + 4}" text-anchor="end" class="gf-eixo">${esc2(compacto(v))}</text>`).join('')}
      ${itens.map((it, k) => {
        const x = 44 + k * slot + (slot - bw) / 2, h = it.valor ? base - yv(it.valor) : 0;
        return `<g data-dica="${esc2(it.rotulo)}: ${esc2(fmt(it.valor))}" ${it.ir ? `data-ir="${esc2(it.ir)}" style="cursor:pointer"` : ''}>
          <rect x="${44 + k * slot}" y="${topo}" width="${slot}" height="${base - topo}" fill="transparent"/>
          ${barraV(x, base, bw, Math.max(it.valor ? 2 : 0, h), it.destaque ? C.a : C.ctx)}
          ${it.destaque ? `<text x="${x + bw / 2}" y="${base - h - 6}" text-anchor="middle" class="gf-val">${esc2(fmt(it.valor))}</text>` : ''}
          ${it.destaque || itens.length <= 8 ? `<text x="${x + bw / 2}" y="${altura - 8}" text-anchor="middle" class="gf-eixo">${esc2(it.curto || '')}</text>` : ''}
        </g>`;
      }).join('')}
    </svg>`;
  }

  // linhas no tempo (mesma escala): legenda sempre que houver 2+ séries, rótulo no fim, cruz + dica ao passar o mouse
  function linhas(series, { largura = 560, altura = 200, fmt = compacto, area = false, eixoX = 'data', teto: tetoFixo = null, id = 'l' + Math.random().toString(36).slice(2, 7) } = {}) {
    const pts = series.flatMap((s) => s.pontos);
    if (!pts.length) return '';
    const xs = pts.map((p) => +p.x), x0 = Math.min(...xs), x1 = Math.max(...xs) === x0 ? x0 + 1 : Math.max(...xs);
    const max = Math.max(1, ...pts.map((p) => p.y || 0)), st = passo(tetoFixo || max), teto = tetoFixo || Math.ceil(max / st) * st;
    const esq = 42, dir = 86, topo = series.length > 1 ? 26 : 12, base = altura - 22;
    const X = (x) => esq + ((+x - x0) / (x1 - x0)) * (largura - esq - dir), Y = (y) => base - (y / teto) * (base - topo);
    const grades = []; for (let v = 0; v <= teto + 1e-9; v += st) grades.push(v);
    const dataCurta = (d) => (eixoX === 'seg' ? `${Math.floor(d / 60)}:${String(Math.round(d % 60)).padStart(2, '0')}` : new Date(d).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }));
    const todosX = [...new Set(xs)].sort((a, b) => a - b);
    return `<div class="gf-box" data-linhas="${id}" data-eixo="${eixoX}" data-fmt="${fmt === compacto ? 'n' : 'pct'}">
      ${series.length > 1 ? `<div class="gf-leg">${series.map((s) => `<span><i style="background:${s.cor}"></i>${esc2(s.nome)}</span>`).join('')}</div>` : ''}
      <svg class="gf" viewBox="0 0 ${largura} ${altura}" width="100%" role="img" aria-label="${esc2(series.map((s) => `${s.nome}: de ${fmt(s.pontos[0]?.y)} a ${fmt(s.pontos.at(-1)?.y)}`).join('; '))}">
        ${grades.map((v) => `<line x1="${esq}" x2="${largura - dir + 6}" y1="${Y(v)}" y2="${Y(v)}" stroke="${C.grade}" stroke-width="1"/><text x="${esq - 6}" y="${Y(v) + 4}" text-anchor="end" class="gf-eixo">${esc2(fmt === compacto ? compacto(v) : fmt(v))}</text>`).join('')}
        <text x="${esq}" y="${altura - 4}" class="gf-eixo">${esc2(dataCurta(x0))}</text><text x="${largura - dir}" y="${altura - 4}" text-anchor="end" class="gf-eixo">${esc2(dataCurta(x1))}</text>
        ${series.map((s) => {
          const d = s.pontos.map((p, i) => `${i ? 'L' : 'M'}${X(p.x).toFixed(1)},${Y(p.y || 0).toFixed(1)}`).join('');
          const fim = s.pontos.at(-1);
          return `${area ? `<path d="${d}L${X(fim.x)},${base}L${X(s.pontos[0].x)},${base}Z" fill="${s.cor}" opacity=".1"/>` : ''}
            <path d="${d}" fill="none" stroke="${s.cor}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
            <circle cx="${X(fim.x)}" cy="${Y(fim.y || 0)}" r="4" fill="${s.cor}" stroke="${C.fundo}" stroke-width="2"/>
            <text x="${X(fim.x) + 8}" y="${Y(fim.y || 0) + 4}" class="gf-val">${esc2(fmt(fim.y))}</text>`;
        }).join('')}
        <line class="gf-cruz" x1="0" x2="0" y1="${topo}" y2="${base}" stroke="${C.mudo}" stroke-width="1" visibility="hidden"/>
        <rect class="gf-alvo" x="${esq}" y="${topo}" width="${largura - esq - dir}" height="${base - topo}" fill="transparent"
          data-xs="${todosX.join(',')}" data-esq="${esq}" data-util="${largura - esq - dir}" data-x0="${x0}" data-x1="${x1}"/>
      </svg>
      <script type="application/json" class="gf-dados">${JSON.stringify(series.map((s) => ({ nome: s.nome, pontos: s.pontos.map((p) => [+p.x, p.y]) }))).replace(/</g, '\\u003c')}</script>
    </div>`;
  }

  // ── dica (tooltip) única para todos os gráficos ──
  let dica = null;
  const mostrar = (txt, e) => {
    dica ||= Object.assign(document.body.appendChild(document.createElement('div')), { className: 'gf-dica' });
    dica.innerHTML = txt; dica.hidden = false;
    const r = dica.getBoundingClientRect();
    dica.style.left = Math.min(innerWidth - r.width - 8, e.clientX + 14) + 'px';
    dica.style.top = Math.max(8, e.clientY - r.height - 12) + 'px';
  };
  const esconder = () => { if (dica) dica.hidden = true; };
  document.addEventListener('mousemove', (e) => {
    const g = e.target.closest?.('.gf [data-dica]');
    if (g) return mostrar(esc2(g.dataset.dica), e);
    const alvo = e.target.closest?.('.gf-alvo');
    if (alvo) {
      const svg = alvo.ownerSVGElement, box = svg.closest('.gf-box'), p = svg.createSVGPoint();
      p.x = e.clientX; p.y = e.clientY;
      const lx = p.matrixTransform(svg.getScreenCTM().inverse()).x;
      const { esq, util, x0, x1 } = Object.fromEntries(['esq', 'util', 'x0', 'x1'].map((k) => [k, +alvo.dataset[k]]));
      const alvoX = x0 + ((lx - esq) / util) * (x1 - x0);
      const xs = alvo.dataset.xs.split(',').map(Number), xv = xs.reduce((a, b) => (Math.abs(b - alvoX) < Math.abs(a - alvoX) ? b : a));
      const cruz = svg.querySelector('.gf-cruz'), cx = esq + ((xv - x0) / (x1 - x0)) * util;
      cruz.setAttribute('x1', cx); cruz.setAttribute('x2', cx); cruz.setAttribute('visibility', 'visible');
      const dados = JSON.parse(box.querySelector('.gf-dados').textContent);
      const pctFmt = box.dataset.fmt === 'pct';
      const linhasTxt = dados.map((s) => { const pt = s.pontos.find((q) => q[0] === xv); return pt ? `${esc2(s.nome)}: <b>${esc2(pctFmt ? pt[1].toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '%' : compacto(pt[1]))}</b>` : ''; }).filter(Boolean);
      const rotX = box.dataset.eixo === 'seg' ? `${Math.floor(xv / 60)}:${String(Math.round(xv % 60)).padStart(2, '0')} do vídeo` : new Date(xv).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
      return mostrar(`<small>${esc2(rotX)}</small><br>${linhasTxt.join('<br>')}`, e);
    }
    esconder();
    document.querySelectorAll('.gf-cruz[visibility="visible"]').forEach((c) => c.setAttribute('visibility', 'hidden'));
  });

  return { barras, comparar, colunas, linhas, compacto, C };
})();
