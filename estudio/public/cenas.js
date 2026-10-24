// Estrutura de cenas de um vídeo: barra do tempo dividida por cena, quadro-chave, o que cada trecho faz e como é
// feito (a IA vê os quadros e lê o código do filme). #/cenas/<peça>. Rotas /api/cenas…
'use strict';

window.Cenas = (() => {
  let root = null, peca = '', dados = null, job = null, modelo = lembrar('cenas.modelo', 'sonnet'), atual = -1;
  const api = async (rota, metodo = 'GET', corpo) => {
    const r = await fetch(rota, { method: metodo, headers: corpo ? { 'Content-Type': 'application/json' } : {}, body: corpo ? JSON.stringify(corpo) : undefined });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.erro || `erro ${r.status}`);
    return j;
  };
  const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}${t % 1 ? ',' + String(Math.round((t % 1) * 10)) : ''}`;
  const quadroDe = (t) => (dados?.estrutura?.quadros || dados?.quadros || []).reduce((m, q) => (m == null || Math.abs(q.t - t) < Math.abs(m.t - t) ? q : m), null);

  async function montar(r, param) {
    root = r; peca = param || ''; atual = -1;
    topo('Estrutura de cenas', 'o que cada trecho do vídeo faz e como é feito');
    root.innerHTML = '<div class="empty"><i class="gira"></i> carregando…</div>';
    try { dados = await api('/api/cenas?peca=' + encodeURIComponent(peca)); } catch (e) { root.innerHTML = `<div class="empty">${esc(e.message)}</div>`; return; }
    topo(dados.titulo || peca, `estrutura de cenas · ${dados.dur ? mmss(dados.dur) : '?'} de vídeo`);
    desenhar();
  }

  function desenhar() {
    if (!root || S.view !== 'cenas') return;
    const E = dados.estrutura, dur = dados.dur || E?.dur || 1;
    root.innerHTML = `<div class="cn">
      <div class="cn-video">${dados.video ? `<video controls playsinline preload="metadata" src="${f(dados.video)}" data-cn-video></video>` : '<div class="ph">sem vídeo principal nesta peça</div>'}
        <a class="an-voltar" href="#/pecas/todas">← Peças</a></div>
      <div class="cn-main">
        <div class="cn-acoes">
          ${job ? `<div class="rt-pensa"><i class="gira"></i><span>A IA está vendo os quadros e lendo o código…</span><small data-cn-rel>${Math.round((Date.now() - job.inicio) / 1000)} s</small></div>`
            : `<button class="btn primary sm" data-cn="gerar">${E ? 'Gerar de novo' : 'Gerar estrutura com IA'}</button>
              ${seletorIA([['sonnet', 'Sonnet (rápido)'], ['opus', 'Opus (melhor)']], modelo, 'data-cn-modelo')}
              ${E ? '<button class="btn sm ghost" data-cn="copiar">Copiar como texto</button>' : ''}`}
        </div>
        ${E ? `<p class="an-resumo">${esc(E.resumo)}</p>
          <div class="cn-barra" data-cn-barra>${E.cenas.map((c, i) => `<button class="cn-seg ${i === atual ? 'on' : ''}" style="left:${(c.inicio / dur) * 100}%;width:${((c.fim - c.inicio) / dur) * 100}%" data-cn="ir" data-i="${i}" title="${esc(c.titulo)} · ${mmss(c.inicio)}–${mmss(c.fim)}"><span>${esc(c.titulo)}</span></button>`).join('')}<i class="cn-cabeca" data-cn-cabeca></i></div>
          <div class="cn-reguas"><span>0:00</span><span>${mmss(dur)}</span></div>
          <ol class="cn-lista">${E.cenas.map((c, i) => { const q = quadroDe(c.quadro ?? (c.inicio + c.fim) / 2); return `<li class="cn-cena ${i === atual ? 'on' : ''}" data-cn="ir" data-i="${i}">
            <div class="cn-q">${q ? `<img src="${f(q.arquivo)}" loading="lazy" alt="">` : ''}</div>
            <div class="cn-t"><small>${mmss(c.inicio)} – ${mmss(c.fim)} · ${String(Math.round((c.fim - c.inicio) * 10) / 10).replace('.', ',')} s</small><b>${i + 1}. ${esc(c.titulo)}</b>
              <p>${esc(c.oQueFaz)}</p>${c.como ? `<p class="cn-como"><span class="lbl">Como</span> ${esc(c.como)}</p>` : ''}${c.som ? `<p class="cn-como"><span class="lbl">Som</span> ${esc(c.som)}</p>` : ''}
              ${c.efeitos?.length ? `<div class="chips">${c.efeitos.map((x) => `<span class="chip">${esc(x)}</span>`).join('')}</div>` : ''}</div></li>`; }).join('')}</ol>
          <small class="nada">gerado em ${new Date(E.geradoEm).toLocaleString('pt-BR')} · ${esc(E.modelo)} · ${E.quadros.length} quadros-chave (${[...new Set(E.quadros.map((q) => q.fonte))].join(', ')}) · código lido: ${(E.fontes || []).map(esc).join(', ') || 'nenhum'}</small>`
        : `<p class="ed-dica">A IA vai ver os quadros-chave abaixo (os que o processo de criação já gerou: um por batida, stills e o cache do Ensaio; o que faltar ela tira do vídeo), ler o código e o roteiro do filme e explicar, trecho por trecho, o que cada parte faz e como é feita.</p>
          <div class="cn-previa">${(dados.quadros || []).map((q) => `<figure><img src="${f(q.arquivo)}" loading="lazy" alt=""><figcaption>${mmss(q.t)} · ${esc(q.fonte)}</figcaption></figure>`).join('') || '<p class="ed-dica">Nenhum quadro-chave salvo ainda; eles serão tirados do vídeo ao gerar.</p>'}</div>`}
      </div>
    </div>`;
  }

  async function gerar() {
    if (job) return;
    job = { inicio: Date.now(), estado: 'rodando' };
    desenhar();
    try {
      Object.assign(job, await api('/api/cenas/gerar', 'POST', { peca, modelo }));
      while (job.estado === 'rodando') {
        await new Promise((ok) => setTimeout(ok, 2000));
        try { Object.assign(job, await api('/api/ia-job/' + job.id)); } catch { /* de novo */ }
        const el = document.querySelector('[data-cn-rel]'); if (el) el.textContent = Math.round((Date.now() - job.inicio) / 1000) + ' s';
      }
      if (job.estado !== 'pronto') throw new Error(job.erro || 'a análise falhou');
      dados.estrutura = job.saida;
      toast(`Estrutura pronta em ${job.segundos} s · ${custoIA(job)}`, 5000);
    } catch (e) { toast(e.message, 8000); }
    job = null;
    desenhar();
  }

  function texto() {
    const E = dados.estrutura;
    return [`ESTRUTURA DE CENAS — ${dados.titulo || peca} (${mmss(E.dur)})`, E.resumo, '', ...E.cenas.map((c, i) => `${i + 1}. ${c.titulo} (${mmss(c.inicio)}–${mmss(c.fim)})\n   O que faz: ${c.oQueFaz}${c.como ? `\n   Como: ${c.como}` : ''}${c.som ? `\n   Som: ${c.som}` : ''}${c.efeitos?.length ? `\n   Efeitos: ${c.efeitos.join(', ')}` : ''}`)].join('\n');
  }

  // vídeo ↔ cenas: clicar pula; tocar destaca a cena atual e move a cabeça da barra
  document.addEventListener('click', (e) => {
    if (S.view !== 'cenas') return;
    const b = e.target.closest('[data-cn]');
    if (!b || !root?.contains(b)) return;
    if (b.dataset.cn === 'gerar') gerar();
    else if (b.dataset.cn === 'copiar') copiar(texto());
    else if (b.dataset.cn === 'ir') {
      const c = dados.estrutura.cenas[+b.dataset.i], v = root.querySelector('[data-cn-video]');
      if (v) { v.currentTime = c.inicio + 0.01; v.play().catch(() => {}); }
    }
  });
  document.addEventListener('change', (e) => { if (S.view === 'cenas' && e.target.matches('[data-cn-modelo]')) { modelo = e.target.value; guardar('cenas.modelo', modelo); } });
  document.addEventListener('timeupdate', (e) => {
    if (S.view !== 'cenas' || !e.target.matches?.('[data-cn-video]') || !dados?.estrutura) return;
    const t = e.target.currentTime, E = dados.estrutura, dur = dados.dur || E.dur;
    const cab = root.querySelector('[data-cn-cabeca]'); if (cab) cab.style.left = (t / dur) * 100 + '%';
    const i = E.cenas.findIndex((c) => t >= c.inicio && t < c.fim);
    if (i !== atual) {
      atual = i;
      root.querySelectorAll('.cn-seg, .cn-cena').forEach((el) => el.classList.toggle('on', +el.dataset.i === i));
      root.querySelector(`.cn-cena[data-i="${i}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, true);

  return { montar };
})();
