// Diagnóstico: a estrutura de cada vídeo (gancho, cortes, ritmo, cenas) ao lado dos números dele (retenção,
// tempo assistido, salvos e envios), por conta. Mostra o que segura, onde a retenção cai e, com a IA, o que
// levar para o próximo roteiro. Também é por aqui que entra um vídeo que não foi feito no Estúdio.
'use strict';

window.Diagnostico = (() => {
  let root = null, V = null, aberto = null, jobs = {}, gerando = null, timer = null;
  let modelo = lembrar('dg.modelo', 'opus'), modeloVideo = lembrar('vi.modelo', 'gpt-6-sol');
  const BASE = [['opus', 'Opus (melhor)'], ['sonnet', 'Sonnet (rápido)']];
  const amb = () => (S.amb && S.amb !== 'kit' && C.ambientes[S.amb] ? S.amb : Object.entries(C.ambientes).find(([k, a]) => a.foco && k !== 'kit')?.[0] || '');
  const com = (rota) => rota + (rota.includes('?') ? '&' : '?') + 'amb=' + encodeURIComponent(amb());
  const api = async (rota, metodo = 'GET', corpo, bruto = false) => {
    const r = await fetch(rota, { method: metodo, headers: corpo && !bruto ? { 'Content-Type': 'application/json' } : {}, body: corpo == null ? undefined : bruto ? corpo : JSON.stringify(corpo) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.erro || `erro ${r.status}`);
    return j;
  };
  const n0 = (v) => (v == null ? '—' : v.toLocaleString('pt-BR'));
  const pct = (v) => (v == null ? '—' : (v * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '%');
  const seg = (v) => (v == null ? '—' : String(v).replace('.', ',') + ' s');
  const dia = (d) => String(d || '').split('-').reverse().slice(0, 2).join('/');

  async function montar(r) {
    root = r;
    topo('Diagnóstico', 'estrutura do vídeo × números: o que segura, o que derruba a retenção');
    if (!root.querySelector('.dg')) root.innerHTML = '<div class="empty"><i class="gira"></i> cruzando vídeos e números…</div>';
    await recarregar();
  }
  async function recarregar() {
    try { V = await api(com('/api/diagnostico')); } catch (e) { root.innerHTML = `<div class="empty">${esc(e.message)}</div>`; return; }
    if (S.view !== 'diagnostico') return;
    if (!aberto || !V.diagnosticos.some((d) => d.id === aberto)) aberto = V.diagnosticos[0]?.id || null;
    desenhar();
  }

  const tituloDe = (post) => { const x = [...V.com, ...V.sem].find((v) => v.post === post); return x ? `${dia(x.data)} · ${x.titulo || 'sem legenda'}` : post; };
  const evid = (L) => (L || []).map((e) => `<li><b>${esc(e.numero)}</b><span>${esc(tituloDe(e.video))}</span></li>`).join('');

  function desenhar() {
    if (!root || !V || S.view !== 'diagnostico') return;
    const a = C.ambientes[V.conta.amb], faltam = Math.max(0, V.minimo - V.com.length);
    const d = V.diagnosticos.find((x) => x.id === aberto);
    const quedas = V.com.filter((v) => v.quedas.length || v.saidaMedia);
    const lev = V.levantamento.filter((l) => l.fatores.length);
    topo('Diagnóstico', `${a?.nome || ''}${V.conta.username ? ' · @' + V.conta.username : ''} · ${V.com.length} vídeo${V.com.length === 1 ? '' : 's'} com estrutura e números`);
    root.innerHTML = `<div class="dg" style="--amb:${esc(a?.cor || 'var(--accent)')}">
      <div class="sec" style="margin-top:0"><h2>Vídeos</h2><p>${V.com.length} prontos · ${V.sem.length} sem estrutura</p><span class="grow"></span>
        <button class="btn primary" data-dg="fora">${ico('subir')}Vincular vídeo de fora</button></div>
      ${V.com.length + V.sem.length ? `<div class="dg-tab"><table>
        <thead><tr><th>Vídeo</th><th>Visualiz.</th><th title="Quem continuou depois dos 3 primeiros segundos">Ficou após 3 s</th><th title="Tempo médio assistido ÷ duração">Assistido</th><th title="(Salvamentos + compartilhamentos) ÷ alcance">Salvo + envio</th><th>Gancho</th><th>1º corte</th><th>Cortes/min</th><th>Estrutura</th></tr></thead>
        <tbody>${V.com.map((v) => `<tr>
          <td><b>${esc(v.titulo || 'sem legenda')}</b><small>${dia(v.data)}${v.fonte === 'manual' ? ' · de fora' : ''}${v.url ? ` · <a href="${esc(v.url)}" target="_blank" rel="noopener">abrir</a>` : ''}</small></td>
          <td>${n0(v.numeros.visualizacoes)}</td><td>${pct(v.numeros.retencao3s)}</td><td>${pct(v.numeros.pctAssistido)}</td><td>${pct(v.numeros.envioSalvo)}</td>
          <td>${seg(v.estrutura.gancho.ate)}</td><td>${seg(v.estrutura.primeiroCorte)}</td><td>${v.estrutura.cortesPorMin ?? '—'}</td>
          <td><a class="btn sm" href="#/videoia/${esc(v.analise)}" data-go="videoia" data-pre="${esc(v.analise)}">Ver cenas</a>${v.fonte === 'manual' ? `<button class="btn sm ghost" data-dg="numeros" data-post="${esc(v.post)}">Números</button>` : ''}</td></tr>`).join('')}
        ${V.sem.map((v) => { const j = jobs[v.post]; return `<tr class="sem">
          <td><b>${esc(v.titulo || 'sem legenda')}</b><small>${dia(v.data)}${v.url ? ` · <a href="${esc(v.url)}" target="_blank" rel="noopener">abrir</a>` : ''}</small></td>
          <td>${n0(v.visualizacoes)}</td><td colspan="6" class="dg-falta">${j ? (j.estado === 'erro' ? `não deu: ${esc(j.erro)}` : `<i class="gira"></i>${esc(j.msg || 'analisando…')}`) : 'tem os números, falta a estrutura'}</td>
          <td>${j && j.estado !== 'erro' ? '' : v.mediaId || v.url ? `<button class="btn sm primary" data-dg="estrutura" data-post="${esc(v.post)}">Analisar estrutura</button>` : `<button class="btn sm" data-dg="anexar" data-post="${esc(v.post)}">Enviar o vídeo</button>`}</td></tr>`; }).join('')}</tbody></table></div>
        ${V.sem.length ? `<p class="dg-nota">Analisar a estrutura baixa o vídeo, acha os cortes, transcreve a fala e descreve cada cena. Leva alguns minutos por vídeo. ${seletorIA(BASE, modeloVideo, 'data-dg-modelo-video')}</p>` : ''}`
        : `<div class="dg-vazio"><h2>Nenhum vídeo nesta conta ainda</h2><p>Conecte o Instagram deste ambiente em Analytics para trazer os reels com os números, ou vincule um vídeo de fora com os números digitados.</p>
          <div class="btns"><a class="btn" href="#/analytics" data-go="analytics">Abrir Analytics</a></div></div>`}

      ${quedas.length ? `<div class="sec"><h2>Onde as pessoas saem</h2><p>a cena que estava na tela</p></div>
        <div class="dg-quedas">${quedas.map((v) => `<article><h3>${esc(v.titulo || 'sem legenda')} <small>${dia(v.data)}</small></h3>
          ${v.quedas.map((q) => `<div class="dg-queda"><b>−${String(q.perda).replace('.', ',')} pp</b><span>${q.de}–${q.ate} s</span><p>${q.cena ? `<strong>${esc(q.cena.titulo || 'cena ' + q.cena.n)}</strong> ${esc(q.cena.funcao)}` : 'sem cena descrita'}</p></div>`).join('')}
          ${v.saidaMedia ? `<div class="dg-queda media"><b>${seg(v.numeros.tempoMedioSeg)}</b><span>tempo médio</span><p><strong>${esc(v.saidaMedia.titulo || 'cena ' + v.saidaMedia.n)}</strong> é onde o espectador médio vai embora${v.saidaMedia.fala ? `: “${esc(v.saidaMedia.fala)}”` : ''}</p></div>` : ''}
          ${!v.quedas.length ? '<p class="dg-nota">Para ver as quedas segundo a segundo, leia os prints da curva de retenção deste post em Analytics.</p>' : ''}
        </article>`).join('')}</div>` : ''}

      <div class="sec"><h2>Melhores × piores</h2><p>conta simples, sem IA: o que muda na estrutura entre os que mais e os que menos seguraram</p></div>
      ${lev.length ? `<div class="dg-lev">${lev.map((l) => `<article><h3>${esc(l.nome)}</h3><p class="dg-nota">${l.n} vídeos · melhores em média ${pct(l.mediaMelhores)}, piores ${pct(l.mediaPiores)}</p>
        <table><thead><tr><th>Na estrutura</th><th>Melhores</th><th>Piores</th><th></th></tr></thead><tbody>${l.fatores.map((f) => `<tr><td>${esc(f.nome)}</td><td>${String(f.melhores).replace('.', ',')}</td><td>${String(f.piores).replace('.', ',')}</td><td class="${f.diferenca > 0 ? 'mais' : 'menos'}">${f.diferenca > 0 ? '+' : ''}${f.diferenca}%</td></tr>`).join('')}</tbody></table></article>`).join('')}</div>`
        : `<div class="empty">${V.levantamento.some((l) => l.n >= 4) ? 'Nenhum fator da estrutura muda mais de 15% entre os melhores e os piores.' : `Precisa de 4 vídeos com a mesma medida para comparar. Hoje: ${V.levantamento.map((l) => `${l.n} com “${l.nome}”`).join(', ')}.`}</div>`}

      <div class="sec"><h2>Diagnóstico da IA</h2><p>padrões, causas e regras para o próximo roteiro, com o vídeo e o número que provam</p></div>
      <div class="dg-gerar">${gerando ? `<div class="rt-pensa"><i class="gira"></i><span>Lendo estrutura e números de ${V.com.length} vídeos…</span><small data-dg-rel>${Math.round((Date.now() - gerando) / 1000)} s</small></div>`
        : faltam ? `<p class="dg-nota">Faltam ${faltam} vídeo${faltam > 1 ? 's' : ''} com estrutura e números para a IA conseguir comparar (mínimo ${V.minimo}).</p>`
          : `<button class="btn primary" data-dg="gerar">${d ? 'Gerar de novo' : 'Gerar diagnóstico'}</button>${seletorIA(BASE, modelo, 'data-dg-modelo')}`}
        ${V.diagnosticos.length > 1 ? `<select class="sel" data-dg-abrir>${V.diagnosticos.map((x) => `<option value="${x.id}" ${x.id === aberto ? 'selected' : ''}>${new Date(x.criadoEm).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })} · ${x.videos.length} vídeos</option>`).join('')}</select>` : ''}</div>
      ${d ? relatorio(d) : ''}
    </div>`;
  }

  function relatorio(d) {
    const padroes = (L, vazio) => (L.length ? L.map((x) => `<article><h4>${esc(x.padrao)}</h4><p>${esc(x.porque)}</p><ul class="dg-evid">${evid(x.evidencia)}</ul></article>`).join('') : `<p class="dg-nota">${vazio}</p>`);
    const texto = () => [`DIAGNÓSTICO · ${new Date(d.criadoEm).toLocaleDateString('pt-BR')}`, d.resumo, '', 'REGRAS PARA O PRÓXIMO ROTEIRO', ...d.regras.map((r) => `- [${r.onde}] ${r.regra}`), '', 'FUNCIONA', ...d.funciona.map((x) => `- ${x.padrao}: ${x.porque}`), '', 'NÃO FUNCIONA', ...d.naoFunciona.map((x) => `- ${x.padrao}: ${x.porque}`), '', 'RETENÇÃO', ...d.retencao.map((x) => `- ${x.momento}: ${x.causaProvavel} → ${x.correcao}`)].join('\n');
    return `<div class="dg-rel">
      <p class="dg-resumo">${esc(d.resumo)}</p>
      <div class="dg-regras"><h3>Regras para o próximo roteiro <button class="btn sm ghost" data-copiar="${esc(texto())}">Copiar tudo</button></h3>
        <ol>${d.regras.map((r) => `<li><span>${esc(r.onde)}</span>${esc(r.regra)}</li>`).join('')}</ol></div>
      <div class="dg-cols"><section class="sim"><h3>Funciona</h3>${padroes(d.funciona, 'Nenhum padrão se repetiu em dois vídeos ainda.')}</section>
        <section class="nao"><h3>Não funciona</h3>${padroes(d.naoFunciona, 'Nenhum padrão ruim se repetiu em dois vídeos.')}</section></div>
      ${d.retencao.length ? `<h3>O que derruba a retenção</h3><div class="dg-ret">${d.retencao.map((x) => `<article><b>${esc(x.momento)}</b><p>${esc(x.oQueAcontece)}</p><dl><dt>causa provável</dt><dd>${esc(x.causaProvavel)}</dd><dt>correção</dt><dd>${esc(x.correcao)}</dd></dl><ul class="dg-evid">${evid(x.evidencia)}</ul></article>`).join('')}</div>` : ''}
      ${d.testes.length ? `<h3>Ainda é hipótese: testar</h3><div class="dg-ret">${d.testes.map((x) => `<article><b>${esc(x.hipotese)}</b><dl><dt>como</dt><dd>${esc(x.comoTestar)}</dd><dt>medir</dt><dd>${esc(x.medida)}</dd></dl></article>`).join('')}</div>` : ''}
      ${d.limites.length ? `<h3>O que estes dados não permitem dizer</h3><ul class="dg-lim">${d.limites.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      <p class="dg-nota">${d.videos.length} vídeos · ${esc(d.modelo || '')}${d.descartados ? ` · ${d.descartados} padrão(ões) descartado(s) por citar menos de dois vídeos` : ''}</p>
    </div>`;
  }

  // ── estrutura de um post que já tem números ──
  async function acompanhar(post, job, aoTerminar) {
    jobs[post] = job; desenhar();
    while (jobs[post]?.estado === 'rodando') {
      await new Promise((ok) => setTimeout(ok, 2500));
      try { Object.assign(job, await api('/api/videoia/job/' + job.id)); } catch { /* tenta de novo */ }
      if (S.view === 'diagnostico') desenhar();
    }
    if (job.estado === 'pronto') {
      delete jobs[post];
      try { await aoTerminar?.(job.analise); await api(com('/api/analytics/posts/' + post), 'PUT', { analiseVideo: job.analise }); } catch (e) { toast(e.message, 5000); }
      toast('Estrutura pronta');
      if (S.view === 'diagnostico') await recarregar();
    }
  }
  async function analisarEstrutura(v, extra = {}) {
    try { await acompanhar(v.post, await api('/api/videoia', 'POST', { ...(extra.arquivo ? { arquivo: extra.arquivo } : v.mediaId ? { mediaId: v.mediaId } : { url: v.url }), modelo: modeloVideo, amb: amb() })); }
    catch (e) { jobs[v.post] = { estado: 'erro', erro: e.message }; desenhar(); }
  }

  // ── vídeo de fora: link ou arquivo + números digitados ──
  const CAMPOS = [['visualizacoes', 'Visualizações'], ['alcance', 'Contas alcançadas'], ['retencao3s', 'Ficou após 3 s (%)'], ['tempoMedioSeg', 'Tempo médio assistido (s)'], ['salvamentos', 'Salvamentos'], ['compartilhamentos', 'Compartilhamentos'], ['comentarios', 'Comentários'], ['seguidoresGanhos', 'Seguidores ganhos']];
  const lerNumeros = (m) => Object.fromEntries(CAMPOS.map(([k]) => { const v = m.querySelector(`[data-n="${k}"]`).value.trim().replace(/\./g, '').replace(',', '.'); return [k, v === '' ? null : k === 'retencao3s' ? +v / 100 : +v]; }).filter(([, v]) => v == null || Number.isFinite(v)));
  function janela(html) {
    const m = $('#modal');
    m.innerHTML = `<div class="confirma dg-janela" role="dialog" aria-modal="true">${html}</div>`;
    m.hidden = false;
    m.onclick = (e) => { if (e.target === m || e.target.closest('[data-x]')) { m.hidden = true; m.innerHTML = ''; } };
    return m;
  }
  const camposNumeros = (v = {}) => `<div class="form dg-nums">${CAMPOS.map(([k, n]) => `<label><span class="lbl">${n}</span><input data-n="${k}" inputmode="decimal" value="${v[k] == null ? '' : k === 'retencao3s' ? String(Math.round(v[k] * 1000) / 10).replace('.', ',') : String(v[k]).replace('.', ',')}" placeholder="não sei"></label>`).join('')}</div>
    <p class="dg-nota">Deixe em branco o que não souber: em branco é “não informado”, não zero. Os números estão nos Insights do post, no app.</p>`;

  function janelaFora() {
    const m = janela(`<h3>Vincular um vídeo de fora</h3>
      <p>Um vídeo que não foi feito no Estúdio, ou de uma conta sem API. A estrutura é lida do vídeo; os números você digita.</p>
      <div class="form"><label class="full"><span class="lbl">Link do reel ou do YouTube</span><input id="dgUrl" placeholder="https://www.instagram.com/reel/…"></label>
        <label class="full"><span class="lbl">ou o arquivo do vídeo</span><input type="file" id="dgArq" accept="video/mp4,video/quicktime,video/webm,.m4v"></label>
        <label><span class="lbl">Publicado em</span><input type="date" id="dgData" value="${hoje()}"></label>
        <label><span class="lbl">Título ou começo da legenda</span><input id="dgLeg"></label></div>
      ${camposNumeros()}
      <div class="btns"><button class="btn ghost" data-x>Cancelar</button><button class="btn primary" id="dgOk">Vincular e analisar a estrutura</button></div>`);
    m.querySelector('#dgOk').onclick = async () => {
      const url = $('#dgUrl').value.trim(), file = $('#dgArq').files[0], b = $('#dgOk');
      if (!url && !file) { toast('Cole o link ou escolha o arquivo do vídeo.', 4000); return; }
      b.disabled = true;
      try {
        let arquivo = null;
        if (file) { b.textContent = 'Enviando o vídeo…'; arquivo = (await api('/api/diagnostico/video?nome=' + encodeURIComponent(file.name), 'POST', file, true)).arquivo; }
        const p = await api(com('/api/diagnostico/post'), 'POST', { data: $('#dgData').value, url, legenda: $('#dgLeg').value || file?.name || '', metricas: lerNumeros(m) });
        m.hidden = true; m.innerHTML = '';
        await recarregar();
        analisarEstrutura({ post: p.id, url }, { arquivo });
      } catch (e) { b.disabled = false; b.textContent = 'Vincular e analisar a estrutura'; toast(e.message, 6000); }
    };
    $('#dgUrl').focus();
  }
  async function janelaNumeros(post) {
    const p = (await api(com('/api/analytics/posts'))).find((x) => x.id === post);
    if (!p) return;
    const m = janela(`<h3>Números deste vídeo</h3>${camposNumeros(p.metricas)}<div class="btns"><button class="btn ghost" data-x>Cancelar</button><button class="btn primary" id="dgOk">Salvar</button></div>`);
    m.querySelector('#dgOk').onclick = async () => { try { await api(com('/api/analytics/posts/' + post), 'PUT', { metricas: lerNumeros(m) }); m.hidden = true; m.innerHTML = ''; await recarregar(); } catch (e) { toast(e.message, 5000); } };
  }
  function anexar(v) {
    const i = Object.assign(document.createElement('input'), { type: 'file', accept: 'video/mp4,video/quicktime,video/webm,.m4v' });
    i.onchange = async () => {
      if (!i.files[0]) return;
      toast('Enviando o vídeo…', 60000);
      try { const { arquivo } = await api('/api/diagnostico/video?nome=' + encodeURIComponent(i.files[0].name), 'POST', i.files[0], true); toast('Vídeo recebido'); analisarEstrutura(v, { arquivo }); } catch (e) { toast(e.message, 6000); }
    };
    i.click();
  }

  async function gerar() {
    gerando = Date.now(); desenhar();
    clearInterval(timer);
    timer = setInterval(() => { const el = document.querySelector('[data-dg-rel]'); if (el && gerando) el.textContent = `${Math.round((Date.now() - gerando) / 1000)} s`; }, 1000);
    try {
      let j = await api(com('/api/diagnostico'), 'POST', { modelo });
      while (j.estado === 'rodando') { await new Promise((ok) => setTimeout(ok, 2000)); try { j = await api('/api/ia-job/' + j.id); } catch { /* de novo */ } }
      if (j.estado !== 'pronto') throw new Error(j.erro || 'a IA não respondeu');
      aberto = j.saida?.id || null;
      toast(`Diagnóstico pronto · ${custoIA(j)}`, 4000);
    } catch (e) { toast(e.message, 7000); }
    gerando = null; clearInterval(timer);
    if (S.view === 'diagnostico') await recarregar();
  }

  document.addEventListener('click', (e) => {
    const b = e.target.closest('.dg [data-dg]');
    if (!b || !V) return;
    const v = [...V.sem, ...V.com].find((x) => x.post === b.dataset.post);
    ({ fora: janelaFora, gerar, estrutura: () => analisarEstrutura(v), anexar: () => anexar(v), numeros: () => janelaNumeros(b.dataset.post) })[b.dataset.dg]?.();
  });
  document.addEventListener('change', (e) => {
    const el = e.target;
    if (!el.closest?.('.dg')) return;
    if ('dgModelo' in el.dataset) { modelo = el.value; guardar('dg.modelo', modelo); }
    if ('dgModeloVideo' in el.dataset) { modeloVideo = el.value; guardar('vi.modelo', modeloVideo); }
    if ('dgAbrir' in el.dataset) { aberto = el.value; desenhar(); }
  });

  return { montar };
})();
