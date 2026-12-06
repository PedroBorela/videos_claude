// Área de produção: modelos separados das referências e carrosséis editáveis por cópia.
'use strict';
window.Carrosseis = (() => {
  let root, itens = [], analises = [], assets = [], noticias = [], pesquisaFeita = false, escolhido = '', ocupado = '', erro = '';
  let formulario = { assunto: '', conteudo: '', instrucao: '', tema: '', analise: '', modeloIA: 'sonnet', imagem: '', slide: 0, alvo: 'fundo', asset: '' };
  let fontes = new Set(), referencias = new Set();
  const api = async (rota, metodo = 'GET', dados) => {
    const r = await fetch(comProjeto('/api/carrosseis' + rota), { method: metodo, headers: dados ? { 'Content-Type': 'application/json' } : {}, body: dados ? JSON.stringify(dados) : undefined });
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.erro || `erro ${r.status}`); return j;
  };
  const atual = () => itens.find((x) => x.id === escolhido);
  const modelos = () => itens.filter((x) => x.tipo !== 'carrossel');
  const trabalhos = () => itens.filter((x) => x.tipo === 'carrossel');
  const rotulo = (m) => m.titulo || m.estruturas?.[0]?.nome || m.resumo?.slice(0, 70) || 'Modelo de carrossel';
  const opcao = (v, t, valor) => `<option value="${esc(v)}" ${v === valor ? 'selected' : ''}>${esc(t)}</option>`;
  async function carregar() {
    const projeto = projetoRef();
    [itens, analises, assets] = await Promise.all([api(''), fetch('/api/videoia?so=analises').then((r) => r.json()), api('/assets')]);
    if (projeto !== projetoRef() || S.view !== 'carrosseis') return;
    if (!itens.some((x) => x.id === escolhido)) escolhido = trabalhos()[0]?.id || modelos()[0]?.id || '';
    desenhar();
  }
  const campos = () => `<div class="car-form">
    <label><span class="lbl">Assunto</span><input data-car-campo="assunto" value="${esc(formulario.assunto)}" placeholder="ex.: o que mudou nesta semana"></label>
    <label><span class="lbl">Análise de vídeo ou carrossel</span><select data-car-campo="analise">${opcao('', 'Nenhuma', formulario.analise)}${analises.filter((a) => !a.projeto || a.projeto === projetoRef()).map((a) => opcao(a.id, `${a.formato === 'carrossel' ? '▣' : '▶'} ${a.titulo || a.gancho || a.id}`.slice(0, 100), formulario.analise)).join('')}</select></label>
    <label class="full"><span class="lbl">Conteúdo específico ou briefing</span><textarea data-car-campo="conteudo" rows="5" placeholder="Cole um texto, dados verificados ou o resumo que deseja adaptar">${esc(formulario.conteudo)}</textarea></label>
    <label class="full"><span class="lbl">Pedido para a IA</span><textarea data-car-campo="instrucao" rows="2" placeholder="Ex.: tom mais técnico; troque o CTA; reescreva todos os slides">${esc(formulario.instrucao)}</textarea></label>
    <label><span class="lbl">Modelo de IA para copy</span><select data-car-campo="modeloIA">${['sonnet', 'opus'].map((x) => opcao(x, x, formulario.modeloIA)).join('')}</select></label>
    <button class="btn primary" data-car="copy" ${ocupado ? 'disabled' : ''}>${atual()?.tipo === 'carrossel' ? 'Pedir à IA para editar os slides' : 'Criar carrossel com IA neste modelo'}</button>
  </div>`;
  const blocoNoticias = () => `<section class="car-bloco"><h3>Pesquisar notícias</h3><p class="ed-dica">Pesquise manchetes recentes, confira os links e marque as fontes que entram na copy.</p>
    <div class="car-linha"><input data-car-campo="tema" value="${esc(formulario.tema)}" placeholder="Tema da notícia"><button class="btn" data-car="noticias" ${ocupado ? 'disabled' : ''}>Pesquisar notícias</button></div>
    ${noticias.length ? `<div class="car-fontes">${noticias.map((n, i) => `<label><input type="checkbox" data-car-fonte="${i}" ${fontes.has(i) ? 'checked' : ''}><span><b>${esc(n.titulo)}</b>${n.resumo ? `<span class="car-resumo">${esc(n.resumo)}</span>` : ''}<small>${esc(n.fonte)} · ${esc(n.data)} · <a href="${esc(n.url)}" target="_blank" rel="noopener">abrir fonte</a></small></span></label>`).join('')}</div>` : pesquisaFeita ? '<p class="ed-dica">Nenhuma notícia encontrada para este tema nos últimos 7 dias.</p>' : ''}</section>`;
  const blocoImagem = (m) => {
    const s = m.visual?.slides[Number(formulario.slide) || 0] || m.visual?.slides[0];
    const alvos = s ? [{ id: 'fundo', nome: 'Fundo' }, ...s.elementos.filter((e) => e.tipo === 'imagem').map((e) => ({ id: e.id, nome: e.rotulo || 'Imagem' }))] : [];
    if (!alvos.some((x) => x.id === formulario.alvo)) formulario.alvo = 'fundo';
    return `<section class="car-bloco"><h3>Imagens e capa</h3><p class="ed-dica">A imagem de IA preenche o fundo ou uma camada de imagem. Texto e logo continuam editáveis no modelo.</p>
      <div class="car-form"><label><span class="lbl">Slide</span><select data-car-campo="slide">${m.visual.slides.map((s, i) => opcao(String(i), `${i + 1} · ${s.papel || 'slide'}`, String(formulario.slide))).join('')}</select></label>
      <label><span class="lbl">Onde colocar</span><select data-car-campo="alvo">${alvos.map((x) => opcao(x.id, x.nome, formulario.alvo)).join('')}</select></label>
      <label class="full"><span class="lbl">Direção da imagem</span><textarea data-car-campo="imagem" rows="2" placeholder="Opcional: use a sugestão da IA ou descreva a imagem desejada">${esc(formulario.imagem)}</textarea>${m.promptImagens?.[Number(formulario.slide)] ? `<small>Sugestão da IA: ${esc(m.promptImagens[Number(formulario.slide)])}</small>` : ''}</label>
      <label class="full"><span class="lbl">Usar um asset pronto, inclusive imagens do Gerador de Conteúdo</span><select data-car-campo="asset">${opcao('', 'Selecione um asset', formulario.asset)}${assets.map((a) => opcao(a.arquivo, `${a.origem} · ${a.nome}`, formulario.asset)).join('')}</select></label>
      <button class="btn" data-car="usar-asset" ${!formulario.asset || ocupado ? 'disabled' : ''}>Colocar asset no slide</button>
      <button class="btn primary" data-car="imagem" ${ocupado ? 'disabled' : ''}>Gerar imagem com IA</button></div>
      <details><summary>Assets como referência para a imagem de IA (${referencias.size}/8)</summary><div class="car-assets">${assets.slice(0, 100).map((a, i) => `<label><input type="checkbox" data-car-ref="${i}" ${referencias.has(i) ? 'checked' : ''}><img loading="lazy" src="${f(a.arquivo)}" alt=""><small>${esc(a.nome)}</small></label>`).join('')}</div></details>
    </section>`;
  };
  function desenhar() {
    if (!root || S.view !== 'carrosseis') return;
    const m = atual(); topo('Carrosséis', 'Escolha um modelo, crie com IA ou manualmente e ajuste cada slide');
    root.innerHTML = `<div class="car-layout"><aside class="car-sidebar"><h3>Modelos</h3>${modelos().map((x) => `<button class="car-item ${x.id === escolhido ? 'on' : ''}" data-car="abrir" data-id="${esc(x.id)}"><b>${esc(rotulo(x))}</b><small>${x.visual?.slides.length || 0} slides · ${esc(x.projeto || '')}</small></button>`).join('') || '<p class="ed-dica">Ainda não há modelos. Crie um em Referências a partir de um carrossel analisado.</p>'}
      <a class="btn sm" href="#/referencias">Criar modelo em Referências</a><h3>Carrosséis criados</h3>${trabalhos().map((x) => `<button class="car-item ${x.id === escolhido ? 'on' : ''}" data-car="abrir" data-id="${esc(x.id)}"><b>${esc(rotulo(x))}</b><small>${x.visual?.slides.length || 0} slides · ${x.atualizadoEm ? 'editado' : 'novo'}</small></button>`).join('') || '<p class="ed-dica">Nenhum ainda.</p>'}</aside>
      <div class="car-main">${erro ? `<p class="car-erro">${esc(erro)}</p>` : ''}${ocupado ? `<p class="car-estado"><i class="gira"></i> ${esc(ocupado)}…</p>` : ''}
      ${m ? `<div class="car-cab"><div><small>${m.tipo === 'carrossel' ? 'CARROSSEL EDITÁVEL' : 'MODELO'}</small><h2>${esc(rotulo(m))}</h2>${m.tipo === 'carrossel' ? `<div class="car-linha"><input data-car-titulo value="${esc(m.titulo || '')}" aria-label="Nome do carrossel"><button class="btn sm" data-car="salvar-titulo">Salvar nome</button></div>` : ''}</div><div class="btns">${m.tipo === 'carrossel' ? '' : `<button class="btn primary" data-car="criar" ${!m.visual || ocupado ? 'disabled' : ''}>Criar cópia para editar</button>`}</div></div>
      ${m.visual ? `${blocoNoticias()}<section class="car-bloco"><h3>${m.tipo === 'carrossel' ? 'Editar copy com IA' : 'Criar neste modelo'}</h3>${campos()}</section>${m.tipo === 'carrossel' ? blocoImagem(m) : ''}<section class="car-bloco"><h3>Editor manual</h3><div data-car-editor class="${ocupado ? 'car-editor-busy' : ''}"></div></section>${m.fontesConteudo?.length ? `<section class="car-bloco"><h3>Fontes usadas</h3>${m.fontesConteudo.map((x) => `<p><a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.titulo)}</a> <small>${esc(x.data)}</small></p>`).join('')}</section>` : ''}` : '<section class="car-bloco"><p>Este modelo ainda não tem slides editáveis.</p><button class="btn primary" data-car="iniciar-visual">Iniciar edição visual</button></section>'}` : '<div class="empty">Escolha um modelo para começar.</div>'}</div></div>`;
    if (m?.visual) window.MoldeCarrossel?.montar(root.querySelector('[data-car-editor]'), m, { aoSalvar: (novo) => { itens = itens.map((x) => x.id === novo.id ? novo : x); }, aoDuplicar: (novo) => { itens.unshift(novo); escolhido = novo.id; desenhar(); } });
  }
  async function esperar(job, mensagem) {
    ocupado = mensagem; erro = ''; desenhar();
    const ate = Date.now() + 10 * 60e3; let falhas = 0;
    while (job.estado === 'rodando') {
      if (Date.now() > ate) throw new Error('A tarefa demorou demais. Reabra o carrossel para conferir se terminou.');
      await new Promise((ok) => setTimeout(ok, 2000));
      try { job = await api('/job/' + job.id); falhas = 0; }
      catch (e) { if (++falhas >= 3) throw new Error('Não consegui acompanhar a tarefa: ' + e.message); }
    }
    ocupado = '';
    if (job.estado !== 'pronto') throw new Error(job.erro || 'A IA não concluiu a tarefa.');
    return job.saida;
  }
  async function acao(nome) {
    const m = atual(); if (!m || ocupado) return;
    if (['copy', 'imagem', 'usar-asset'].includes(nome)) await window.MoldeCarrossel?.sincronizar?.(m.id);
    if (nome === 'criar') { const novo = await api('/criar', 'POST', { modelo: m.id, titulo: formulario.assunto || 'Novo carrossel' }); itens.unshift(novo); escolhido = novo.id; desenhar(); }
    if (nome === 'salvar-titulo') { const titulo = root.querySelector('[data-car-titulo]')?.value.trim(); const novo = await api('/salvar', 'POST', { id: m.id, titulo }); itens = itens.map((x) => x.id === m.id ? novo : x); desenhar(); }
    if (nome === 'iniciar-visual') { const r = await fetch(comProjeto(`/api/ref/carrosseis/modelos/${encodeURIComponent(m.id)}/visual-local`), { method: 'POST' }); const novo = await r.json(); if (!r.ok) throw new Error(novo.erro || 'Não consegui iniciar o visual'); itens = itens.map((x) => x.id === m.id ? novo : x); desenhar(); }
    if (nome === 'noticias') { ocupado = 'Pesquisando notícias'; desenhar(); try { noticias = await api('/noticias', 'POST', { tema: formulario.tema }); pesquisaFeita = true; fontes = new Set(); } finally { ocupado = ''; desenhar(); } }
    if (nome === 'copy') { const j = await api('/copy', 'POST', { id: m.id, assunto: formulario.assunto, conteudo: formulario.conteudo, instrucao: formulario.instrucao, analise: formulario.analise, noticias: [...fontes].map((i) => noticias[i]), modeloIA: formulario.modeloIA }); const novo = await esperar(j, 'Escrevendo os slides'); itens = await api(''); escolhido = novo.id; desenhar(); }
    if (nome === 'imagem') { const j = await api('/imagem', 'POST', { id: m.id, slide: Number(formulario.slide), alvo: formulario.alvo, instrucao: formulario.imagem, refs: [...referencias].map((i) => assets[i]?.arquivo).filter(Boolean) }); const novo = await esperar(j, 'Gerando imagem'); itens = itens.map((x) => x.id === m.id ? novo.carrossel : x); desenhar(); }
    if (nome === 'usar-asset') { const novo = await api('/asset', 'POST', { id: m.id, slide: Number(formulario.slide), alvo: formulario.alvo, arquivo: formulario.asset }); itens = itens.map((x) => x.id === m.id ? novo : x); desenhar(); }
  }
  function montar(el) {
    root = el; erro = ''; carregar().catch((e) => { erro = e.message; desenhar(); });
    root.onclick = (e) => { const b = e.target.closest('[data-car]'); if (!b || !root.contains(b)) return;
      if (b.dataset.car === 'abrir') { escolhido = b.dataset.id; formulario.slide = 0; desenhar(); return; }
      acao(b.dataset.car).catch((x) => { ocupado = ''; erro = x.message; desenhar(); }); };
    root.oninput = (e) => { const k = e.target.dataset.carCampo; if (k) formulario[k] = e.target.value; };
    root.onchange = (e) => { const k = e.target.dataset.carCampo; if (k) { formulario[k] = e.target.value; if (k === 'slide') desenhar(); }
      if (e.target.dataset.carFonte !== undefined) { const i = Number(e.target.dataset.carFonte); e.target.checked ? fontes.add(i) : fontes.delete(i); }
      if (e.target.dataset.carRef !== undefined) { const i = Number(e.target.dataset.carRef); e.target.checked ? referencias.add(i) : referencias.delete(i); if (referencias.size > 8) { referencias.delete(i); e.target.checked = false; toast('Escolha até 8 assets de referência.'); } }
    };
  }
  return { montar };
})();
