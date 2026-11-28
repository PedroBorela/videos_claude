// Criar roteiro: a IA conduz (briefing → 3 ganchos → roteiro → auditoria humanizer → ajustes por bloco) usando as
// skills de Instagram; o Pedro decide. Dados em estudio/roteiros/<id>/roteiro.json (rotas /api/roteiros…).
'use strict';

window.Roteiros = (() => {
  let root = null, id = '', R = null, lista = [], job = null, alvo = null, tela = '', ultimo = null;
  let modelo = lembrar('rt.modelo', 'sonnet');
  let vendo = null;   // etapa aberta pelos passos (voltar), sem refazer nada
  const BASE_RT = [['sonnet', 'Sonnet (rápido)'], ['opus', 'Opus (melhor)'], ['haiku', 'Haiku (barato)']];
  const ETAPAS_RT = [['assunto', 'Assunto'], ['briefing', 'Briefing'], ['ganchos', 'Ganchos'], ['roteiro', 'Roteiro'], ['auditoria', 'Auditoria']];
  const FORMATOS = [['reel', 'Reel'], ['carrossel', 'Carrossel'], ['imagem', 'Post de feed'], ['story', 'Stories']];
  // o tipo de roteiro escolhido antes de começar: [formato, nome, o que a IA escreve, proporção do desenho]
  const TIPOS_RT = [['reel', 'Reel / vídeo', 'falas + o que aparece na tela', '9 / 16'], ['carrossel', 'Carrossel', '6 a 10 slides + legenda', '4 / 5'], ['story', 'Stories', 'sequência de telas com enquete, caixinha…', '9 / 16'], ['imagem', 'Post de feed', 'a arte (texto + imagem) + legenda', '4 / 5'], ['', 'A IA decide', 'ela pergunta no briefing', '1 / 1']];
  const OBJ = { saves: 'salvamentos', shares: 'compartilhamentos', comments: 'comentários', follows: 'seguidores' };
  const STATUS = [['rascunho', 'Rascunho'], ['pronto', 'Pronto'], ['producao', 'Em produção'], ['publicado', 'Publicado']];
  const api = async (rota, metodo = 'GET', corpo) => {
    // referências: as do ambiente do roteiro aberto (ou o projeto atual, num roteiro novo)
    const amb = R?.ambiente && C?.ambientes?.[R.ambiente] ? R.ambiente : projetoRef();
    const r = await fetch(rota.startsWith('/api/ref/') ? comProjeto(rota, amb) : rota, { method: metodo, headers: corpo ? { 'Content-Type': 'application/json' } : {}, body: corpo ? JSON.stringify(corpo) : undefined });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.erro || `erro ${r.status}`);
    return j;
  };
  const linhas = (t, por = 26) => Math.max(2, Math.min(8, Math.ceil(String(t || '').length / por)));
  const aqui = () => S.view === 'roteiros' && (S.param || '') === id;
  const meu = () => !!job && job.rid === id;   // a IA está trabalhando NESTE roteiro (o job é um só para a tela toda)

  // ── referências e comentários que este roteiro pode usar (área Referências) ──
  let refs = { analises: [], analisesCom: [], perfis: [], comPerfis: [], reels: [], videos: [] };
  let videosTodos = false;   // mostrar análises de vídeo/carrossel de todos os projetos, não só do ambiente do roteiro
  let ctxNovo = {};
  const rodandoRef = {};   // análises das Referências rodando a partir do roteiro: { ref: inicio, com: inicio }   // referências escolhidas na tela de novo roteiro (vão junto ao criar)
  async function carregarRefs() {
    // análises do "Analisar vídeo" (reels, YouTube e carrosséis): servem de modelo de gancho, estrutura e ritmo
    // servidor antigo (sem ?so=analises) devolve a casa inteira { analises, … }: aceita os dois formatos
    try { const v = await api('/api/videoia?so=analises'); refs.videos = Array.isArray(v) ? v : Array.isArray(v?.analises) ? v.analises : []; } catch { refs.videos = []; }
    try {
      const [analises, analisesCom, lista, com] = await Promise.all([api('/api/ref/analises'), api('/api/ref/comentarios/analises'), api('/api/ref/lista'), api('/api/ref/comentarios')]);
      const perfis = await Promise.all(lista.perfis.map((p) => api('/api/ref/perfil/' + encodeURIComponent(p.username)).catch(() => null)));
      const reels = perfis.filter(Boolean).flatMap((p) => p.reels.map((x) => ({ ...x, origem: '@' + p.username })))
        .sort((a, b) => (b.vezesMediana ?? 0) - (a.vezesMediana ?? 0) || (b.views ?? 0) - (a.views ?? 0));
      refs = { ...refs, analises, analisesCom, perfis: lista.perfis, comPerfis: [...new Set(com.reels.map((r) => r.dono).filter(Boolean))], reels };
    } catch { /* sem Referências ainda */ }
  }
  const nRefs = (c = (R ? R.contexto : ctxNovo) || {}) => (c.analiseRef ? 1 : 0) + (c.analiseCom ? 1 : 0) + (c.comentariosDe ? 1 : 0) + (c.reels || []).length + (c.analises || []).length;
  const MAX_ANALISES = 8;
  // análises de vídeo/carrossel para marcar: as do projeto do roteiro (as marcadas sempre aparecem)
  function listaVideos(c) {
    if (!Array.isArray(refs.videos)) refs.videos = [];
    const amb = R?.ambiente || projetoRef(), sel = new Set(c.analises || []);
    const doProj = refs.videos.filter((a) => a.projeto === amb), outros = refs.videos.length - doProj.length;
    const L = videosTodos ? refs.videos : refs.videos.filter((a) => a.projeto === amb || sel.has(a.id));
    if (!refs.videos.length) return '<p class="ed-dica">Nenhuma análise de vídeo ou carrossel ainda. Analise reels, vídeos do YouTube ou carrosséis em <a href="#/videoia">Analisar vídeo</a> e use aqui como modelo de gancho, estrutura e ritmo.</p>';
    return `<span class="lbl">Análises de vídeo e carrossel <small>marque as que servem de modelo (gancho, estrutura, ritmo) · até ${MAX_ANALISES}</small></span>
      <div class="rt-refs-reels rt-refs-an">${L.length ? L.map((x) => `<label class="rt-ref-reel rt-ref-an ${sel.has(x.id) ? 'on' : ''}"><input type="checkbox" data-rt-an="${esc(x.id)}" ${sel.has(x.id) ? 'checked' : ''}>
        <i class="rt-an-capa ${x.formato === 'carrossel' ? 'car' : x.largo ? 'largo' : ''}">${x.capa ? `<img src="${f(x.capa)}" loading="lazy" alt="">` : ''}</i>
        <span><b>${x.formato === 'carrossel' ? 'Carrossel' : x.tipo === 'youtube' ? 'YouTube' : 'Vídeo'} · ${x.dono ? '@' + esc(x.dono) : esc(x.titulo)}${x.formato === 'carrossel' ? ` · ${x.slides} slides` : x.views != null ? ` · ${Graf.compacto(x.views)} views` : ''}${videosTodos && x.projeto !== amb ? ` · <em>${esc(C.ambientes[x.projeto]?.nome || x.projeto || 'sem projeto')}</em>` : ''}</b><small>${esc((x.gancho || x.titulo || '').slice(0, 110))}</small></span>
        <a href="#/videoia/${esc(x.id)}" title="Abrir a análise">↗</a></label>`).join('') : `<p class="ed-dica">Nenhuma análise neste projeto.</p>`}</div>
      ${outros ? `<button class="lnk rt-an-todos" data-rt="videos-todos">${videosTodos ? `Mostrar só as de ${esc(C.ambientes[amb]?.nome || amb)}` : `Mostrar também as de outros projetos (${outros})`}</button>` : ''}`;
  }
  const dataCurta = (iso) => new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  function painelRefs(novo = false) {
    const c = (novo ? ctxNovo : R.contexto) || {}, I = novo ? null : R.insightsRef, sel = new Set(c.reels || []);
    const vazio = !refs.analises.length && !refs.analisesCom.length && !refs.reels.length && !refs.videos.length;
    const roda = !novo && meu() && job.etapa === 'referencias';
    return `<details class="rt-refs" ${novo || lembrar('rt.refsAberto', true) ? 'open' : ''}>
      <summary><b>${novo ? 'Usar referências (opcional)' : 'Referências para este roteiro'}</b> <small>${nRefs() ? nRefs() + ' escolhida(s)' : 'nenhuma escolhida'}${I ? ' · já analisadas' : ''}</small></summary>
      ${vazio ? '<p class="ed-dica">Ainda não há referências. Em <a href="#/referencias">Referências</a>, busque perfis e comentários e rode “O que está funcionando”.</p>' : `
      <div class="form rt-refs-form">
        <label><span class="lbl">O que está funcionando${rodandoRef.ref ? ' · rodando…' : ''}</span>${refs.analises.length ? '' : `<span class="rt-vazio">nenhuma análise ainda · <button class="lnk" data-rt="rodar-ref" data-tipo="ref" ${rodandoRef.ref ? 'disabled' : ''}>${rodandoRef.ref ? '<i class="gira"></i>rodando (1 a 2 min)' : 'Rodar agora'}</button></span>`}<select data-rt-ctx="analiseRef" ${refs.analises.length ? '' : 'hidden'}><option value="">— não usar —</option>${refs.analises.map((a) => `<option value="${esc(a.id)}" ${c.analiseRef === a.id ? 'selected' : ''}>${dataCurta(a.criadoEm)} · ${esc((a.resumo || '').slice(0, 50))}</option>`).join('')}</select></label>
        <label><span class="lbl">Análise dos comentários${rodandoRef.com ? ' · rodando…' : ''}</span>${refs.analisesCom.length ? '' : `<span class="rt-vazio">nenhuma análise ainda · <button class="lnk" data-rt="rodar-ref" data-tipo="com" ${rodandoRef.com ? 'disabled' : ''}>${rodandoRef.com ? '<i class="gira"></i>rodando (1 a 2 min)' : 'Rodar agora'}</button></span>`}<select data-rt-ctx="analiseCom" ${refs.analisesCom.length ? '' : 'hidden'}><option value="">— não usar —</option>${refs.analisesCom.map((a) => `<option value="${esc(a.id)}" ${c.analiseCom === a.id ? 'selected' : ''}>${dataCurta(a.criadoEm)} · ${a.filtro?.dono ? '@' + esc(a.filtro.dono) + ' · ' : ''}${esc((a.resumo || '').slice(0, 40))}</option>`).join('')}</select></label>
        <label><span class="lbl">Comentários de</span>${refs.comPerfis.length ? '' : '<span class="rt-vazio">nenhum comentário lido · busque em <a href="#/referencias/comentarios">Referências → Comentários</a></span>'}<select data-rt-ctx="comentariosDe" ${refs.comPerfis.length ? '' : 'hidden'}><option value="">— não usar —</option>${refs.comPerfis.map((d) => `<option value="${esc(d)}" ${c.comentariosDe === d ? 'selected' : ''}>@${esc(d)} (mais curtidos e repetidos)</option>`).join('')}</select></label>
      </div>
      ${refs.reels.length ? `<span class="lbl">Reels que mais se destacaram <small>marque os que servem de exemplo</small></span>
      <div class="rt-refs-reels">${refs.reels.slice(0, 14).map((x) => `<label class="rt-ref-reel ${sel.has(x.url) ? 'on' : ''}"><input type="checkbox" data-rt-reel="${esc(x.url)}" ${sel.has(x.url) ? 'checked' : ''}>
        <span><b>${esc(x.origem)} · ${Graf.compacto(x.views)} views${x.vezesMediana != null ? ` · ${String(x.vezesMediana).replace('.', ',')}× a mediana` : ''}</b><small>${esc((x.gancho || '').slice(0, 90))}</small></span>
        <a href="${esc(x.url)}" target="_blank" rel="noopener" title="Abrir no Instagram">↗</a></label>`).join('')}</div>` : ''}
      ${listaVideos(c)}
      ${novo ? `<p class="ed-dica">O que você marcar aqui entra em todas as etapas (briefing, ganchos, roteiro). Depois de começar, dá para pedir “Analisar referências para este roteiro”.</p>` : `<div class="btns">${roda ? pensando('Cruzando as referências com o seu assunto…') : `<button class="btn sm primary" data-rt="etapa" data-etapa="referencias" ${!nRefs() || meu() ? 'disabled' : ''}>Analisar referências para este roteiro</button>`}
        <small class="nada">As escolhidas também entram no briefing, nos ganchos, no roteiro e nos ajustes.</small></div>`}`}
      ${I ? `<div class="rt-insights">
        <h4>O que as referências ensinam para este assunto</h4><ul>${I.aprendizados.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        <h4>Ganchos adaptados</h4><div class="rt-ganchos">${I.ganchos.map((g) => `<div class="rt-gcard"><div class="rt-gtop"><span class="chip">${esc(g.formula)}</span><small>${esc(g.objetivo)}</small></div><blockquote>${esc(g.texto)}</blockquote><p>${esc(g.porque)}</p></div>`).join('')}</div>
        <div class="btns"><button class="btn sm" data-rt="usar-ganchos-ref">Usar estes ganchos no roteiro</button></div>
        ${I.perguntas?.length ? `<h4>Perguntas do público que dá para responder <small>clique para pedir à IA</small></h4><div class="chips">${I.perguntas.map((p) => `<button class="chip" data-rt="pergunta-ref" data-p="${esc(p)}">${esc(p)}</button>`).join('')}</div>` : ''}
        ${I.palavras?.length ? `<h4>Palavras do público</h4><div class="chips">${I.palavras.map((p) => `<span class="chip">${esc(p)}</span>`).join('')}</div>` : ''}
        ${I.evitar?.length ? `<h4>Evitar</h4><ul>${I.evitar.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      </div>` : ''}
    </details>`;
  }

  async function montar(r, param) {
    root = r; if ((param || '') !== id) vendo = null; id = param || ''; alvo = null;
    if (!id) tela = tela === 'semana' ? 'semana' : '';
    topo('Criar roteiro', 'a IA conduz com as skills de Instagram; você escolhe e ajusta');
    root.innerHTML = '<div class="empty"><i class="gira"></i> carregando…</div>';
    try {
      lista = await api('/api/roteiros');
      R = id ? await api('/api/roteiros/' + encodeURIComponent(id)) : null;
      await carregarRefs();
    } catch (e) { root.innerHTML = `<div class="empty">${esc(e.message)}</div>`; return; }
    if (!aqui()) return;
    if (R) topo(R.titulo || 'Roteiro', 'roteiro · a IA conduz com as skills de Instagram; você escolhe e ajusta');
    desenhar();
    // briefing automático só num roteiro vazio: um que já tem ganchos ou texto (vindo do Analytics, das Referências, do brainstorm) abre direto no texto
    if (R && R.perguntas == null && !temConteudo(R) && !job) rodar('briefing');
  }
  const temConteudo = (r) => !!(r.ganchos?.length || r.blocos?.length || r.slides?.length);

  // ── IA ──
  async function rodar(etapa, extra = {}, depois, rid = id) {
    if (job) return toast(job.rid === id ? 'Espere a IA terminar a etapa atual.' : 'A IA está terminando outro roteiro; tente em instantes.');
    job = { etapa, rid, inicio: Date.now(), estado: 'rodando' };
    await descarregar();   // edição ainda no debounce vai para o disco antes: a IA parte da versão atual   // reserva já, antes do await: duas montagens seguidas não disparam a etapa duas vezes
    try {
      Object.assign(job, await api(`/api/roteiros/${encodeURIComponent(rid)}/etapa`, 'POST', { etapa, modelo, ...extra }));
    } catch (e) { job = null; toast(e.message, 6000); if (aqui()) desenhar(); return; }
    if (extra.pedido && rid === id && R) R.conversa = [...(R.conversa || []), { quem: 'pedro', texto: extra.pedido, alvo: extra.alvo }];
    desenhar();
    while (job && job.estado === 'rodando') {
      await new Promise((ok) => setTimeout(ok, 1500));
      try { Object.assign(job, await api('/api/ia-job/' + job.id)); } catch { /* tenta de novo */ }
      const el = document.querySelector('[data-rt-relogio]');
      if (el) el.textContent = `${Math.round((Date.now() - job.inicio) / 1000)} s`;
    }
    const fim = job; job = null;
    ultimo = fim.estado === 'pronto' ? { etapa, segundos: fim.segundos, custo: fim.custo, modelo: fim.modelo } : ultimo;
    if (fim.estado !== 'pronto') toast(fim.erro || 'A IA não respondeu.', 8000);
    // a etapa encadeada (ex.: auditoria depois do roteiro) roda mesmo se o Pedro abriu outra tela
    if (fim.estado === 'pronto' && depois) setTimeout(() => depois(rid), 0);
    if (rid !== id) {
      // o Pedro abriu outro roteiro no meio: redesenha o que está aberto e, se ele ainda não teve briefing, começa agora
      if (S.view === 'roteiros') { desenhar(); if (!depois && R && R.perguntas == null && !temConteudo(R)) rodar('briefing'); }
      return;
    }
    try { R = await api('/api/roteiros/' + encodeURIComponent(rid)); lista = await api('/api/roteiros'); } catch { /* fica o que tinha */ }
    if (aqui()) desenhar();
  }
  async function salvar(campos, redesenha = false) {
    try { R = await api('/api/roteiros/' + encodeURIComponent(id), 'PUT', campos); } catch (e) { toast(e.message); return false; }
    if (redesenha) desenhar();
    return true;
  }

  // ── desenho ──
  function desenhar() {
    if (!root || S.view !== 'roteiros') return;   // o #main pode estar com outra tela
    const assuntoDigitado = root.querySelector('[data-rt-assunto]')?.value, fonteDigitada = root.querySelector('[data-rt-fonte]')?.value;
    const ym = root.querySelector('.rt-main')?.scrollTop, yc = root.querySelector('.rt-conversa')?.scrollTop;
    const L = lista.filter((x) => !S.amb || !x.ambiente || x.ambiente === S.amb);
    root.innerHTML = `<div class="rt ${R ? 'sem-chat' : ''}">
      <aside class="rt-lista">
        <div class="btns col"><button class="btn primary" data-rt="novo">${ico('criar')}Novo roteiro</button><button class="btn" data-rt="semana">${ico('cronograma')}Planejar a semana</button></div>
        <h6>Roteiros</h6>
        ${L.length ? L.map((x) => `<a class="rt-item ${x.id === id ? 'on' : ''}" href="#/roteiros/${esc(x.id)}"><button class="x rt-del" data-rt="excluir" data-id="${esc(x.id)}" title="Excluir este roteiro">✕</button>
          <b>${esc(x.titulo)}</b><small><i class="st st-${esc(x.status)}"></i>${esc((STATUS.find((s) => s[0] === x.status) || [, x.status])[1])}${x.formato ? ' · ' + esc(x.formato) : ''}${x.origem?.semana ? ' · semana' : x.origem?.analise ? ' · do Analytics' : ''}</small></a>`).join('') : '<p class="ed-dica">Nenhum roteiro ainda.</p>'}
      </aside>
      <section class="rt-main">${R ? principal() : tela === 'semana' ? semana() : boasVindas()}</section>
      ${R ? '' : `<aside class="rt-chat">${dicas()}</aside>`}
    </div>`;
    if (ym != null && root.querySelector('.rt-main')) root.querySelector('.rt-main').scrollTop = ym;
    if (assuntoDigitado && root.querySelector('[data-rt-assunto]')) root.querySelector('[data-rt-assunto]').value = assuntoDigitado;
    if (fonteDigitada && root.querySelector('[data-rt-fonte]')) root.querySelector('[data-rt-fonte]').value = fonteDigitada;
    window.Assistente?.atualizar();
  }

  const pensando = (txt) => `<div class="rt-pensa"><i class="gira"></i><span>${esc(txt)}</span><small data-rt-relogio>${job ? Math.round((Date.now() - job.inicio) / 1000) + ' s' : ''}</small></div>`;
  const ETAPA_TXT = { referencias: 'Cruzando as referências com o seu assunto…', briefing: 'Lendo o assunto e vendo o que falta…', ganchos: 'Escrevendo 3 ganchos…', roteiro: 'Escrevendo o roteiro, a legenda e as hashtags…', auditoria: 'Passando o filtro humanizer…', ajuste: 'Ajustando…' };

  function boasVindas() {
    return `<div class="rt-novo">
      <h2>Que roteiro você quer montar?</h2>
      <div class="rt-tipos" role="radiogroup" aria-label="Tipo de roteiro">${TIPOS_RT.map(([k, l, d, ar]) => { const on = lembrar('rt.formatoNovo', '') === k; return `<button class="rt-tipo ${on ? 'on' : ''}" data-rt="tipo-novo" data-v="${k}" role="radio" aria-checked="${on}"><i class="ar" style="aspect-ratio:${ar}"></i><b>${l}</b><small>${d}</small></button>`; }).join('')}</div>
      <h3 class="rt-h">Sobre o que é?</h3>
      <p class="ed-dica">Uma frase basta. A IA pergunta o que faltar (${lembrar('rt.formatoNovo', '') ? '' : 'formato, '}objetivo, público), propõe 3 ganchos e escreve o roteiro no seu tom.</p>
      <textarea data-rt-assunto rows="2" placeholder="ex.: o que é deploy, explicado com uma analogia do dia a dia"></textarea>
      <details><summary class="lbl">Tem um texto pronto para adaptar? (post do LinkedIn, artigo, roteiro antigo)</summary>
        <textarea data-rt-fonte rows="6" placeholder="cole aqui…"></textarea>
        <label class="btn sm ghost rt-arq">Anexar arquivo (.docx, .md, .txt)<input type="file" data-rt-arquivo accept=".docx,.md,.txt,.srt" hidden></label>
      </details>
      ${painelRefs(true)}
      <div class="btns"><button class="btn primary" data-rt="criar">Começar</button><button class="btn ghost" data-rt="limpar-criar" title="Apaga o assunto, o texto colado e as referências escolhidas (o formato fica)">Limpar</button>${seletorIA(BASE_RT, modelo, 'data-rt-modelo')}</div>
    </div>`;
  }
  // zera o formulário de "Novo roteiro": assunto, texto colado e referências escolhidas (o formato continua o mesmo)
  function limparCriar() {
    ctxNovo = {};
    // desenhar() devolve o que estava digitado: zera os campos antes de redesenhar
    for (const sel of ['[data-rt-assunto]', '[data-rt-fonte]']) { const el = root.querySelector(sel); if (el) el.value = ''; }
    desenhar();
  }

  function semana() {
    const P = C.ambientes?.[S.amb]?.semana || {};   // o ambiente pode trazer público, pilares e cadência próprios
    return `<div class="rt-novo">
      <h2>Planejar a semana</h2>
      <p class="ed-dica">A IA monta 7 dias de posts (formato, pilar, fórmula do gancho, objetivo, horário) pela skill ig-content-planner. Cada dia vira um rascunho de roteiro aqui.</p>
      <div class="form">
        <label class="full"><span class="lbl">Tema da semana (opcional)</span><input data-sm="tema" placeholder="ex.: conceitos de programação explicados simples"></label>
        <label class="full"><span class="lbl">Público</span><input data-sm="publico" value="${esc(P.publico || 'iniciantes em programação e donos de negócio que contratam site')}"></label>
        <label class="full"><span class="lbl">Pilares</span><input data-sm="pilares" value="${esc(P.pilares || '40% educativo, 30% história, 20% engajamento, 10% promoção')}"></label>
        <label class="full"><span class="lbl">Cadência</span><input data-sm="cadencia" value="${esc(P.cadencia || '4 posts no feed + stories diários')}"></label>
      </div>
      ${job ? pensando('Montando a semana…') : `<div class="btns"><button class="btn primary" data-rt="semana-ir">Montar a semana</button>${seletorIA(BASE_RT, modelo, 'data-rt-modelo')}<button class="btn ghost" data-rt="voltar">Cancelar</button></div>`}
    </div>`;
  }

  function dicas() {
    return `<div class="rt-dicas"><h4 class="lbl">Como funciona</h4><ol>
      <li><b>Assunto</b>: uma frase.</li><li><b>Referências</b> (opcional): análises, comentários e reels da área Referências; a IA usa em todas as etapas.</li><li><b>Briefing</b>: a IA pergunta só o que falta, já com uma sugestão marcada.</li>
      <li><b>Ganchos</b>: 3 opções com a fórmula e o porquê. Você escolhe.</li><li><b>Roteiro</b>: falas + o que aparece na tela (ou slides), legenda, CTA e hashtags.</li>
      <li><b>Auditoria</b>: tira o que soa como IA.</li><li><b>Ajustes</b>: peça aqui na conversa, para o roteiro todo ou um bloco.</li>
      <li><b>Produção</b>: “Levar para Criar vídeo” já abre o teleprompter com as falas.</li></ol></div>`;
  }

  const etapaAtual = () => (!R.briefingOk && R.perguntas && !temConteudo(R) ? 'briefing' : R.ganchoEscolhido == null ? 'ganchos' : !(R.blocos?.length || R.slides?.length) ? 'roteiro' : R.auditoria ? 'auditoria' : 'roteiro');
  function passos() {
    // assunto sempre abre; briefing abre também em roteiros que pularam as perguntas (semana, sugestões) mas já avançaram
    const feito = { assunto: true, briefing: R.briefingOk || !!R.perguntas || !!R.ganchos?.length || temConteudo(R), ganchos: !!R.ganchos?.length, roteiro: !!(R.blocos?.length || R.slides?.length), auditoria: !!R.auditoria };
    const aberta = vendo || etapaAtual(), i0 = ETAPAS_RT.findIndex(([k]) => k === aberta);
    return `<div class="rt-passos-bar">
      <button class="x rt-volta" data-rt="ver" data-etapa="${i0 > 0 ? ETAPAS_RT[i0 - 1][0] : ''}" ${i0 > 0 && !meu() ? '' : 'disabled'} title="Voltar uma etapa">‹</button>
      <div class="rt-passos">${ETAPAS_RT.map(([k, l], i) => `<button class="${feito[k] ? 'ok' : ''} ${k === aberta ? 'aberta' : ''}" data-rt="ver" data-etapa="${k}" title="${feito[k] ? 'Abrir esta etapa' : 'Ainda não feita'}" ${meu() || !(feito[k] || k === etapaAtual()) ? 'disabled' : ''}><em>${i + 1}</em>${l}</button>`).join('<i></i>')}</div>
      ${versoes()}</div>`;
  }
  // versões guardadas pelo servidor antes de cada etapa sobrescrever o texto
  function versoes() {
    const V = R.versoes || [];
    if (!V.length) return '';
    const nome = (e) => ({ ganchos: 'novos ganchos', roteiro: 'reescrever o roteiro', auditoria: 'a auditoria', ajuste: 'um ajuste' }[e] || e);
    return `<details class="rt-versoes"><summary>Versões (${V.length})</summary><div>${V.map((v, i) => [v, i]).reverse().map(([v, i]) => `<div class="rt-ver">
      <span><b>antes de ${esc(nome(v.antesDe))}</b><small>${new Date(v.em).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}${v.blocos?.length ? ` · ${v.blocos.length} blocos` : v.slides?.length ? ` · ${v.slides.length} slides` : ''}${v.ganchoEscolhido != null && v.ganchos?.[v.ganchoEscolhido] ? ` · “${esc(v.ganchos[v.ganchoEscolhido].texto.slice(0, 60))}…”` : ''}</small></span>
      <button class="btn sm" data-rt="restaurar" data-i="${i}">Voltar para esta</button></div>`).join('')}</div></details>`;
  }
  // uma etapa já feita, aberta pelos passos: mostra o que foi decidido e deixa refazer dali
  function vista(etapa) {
    const fechar = '<button class="btn sm ghost" data-rt="ver" data-etapa="">Voltar ao roteiro atual</button>';
    if (etapa === 'assunto') {
      const b = R.briefing || {};
      return `<div class="rt-brief rt-assunto-ed"><h3>Assunto e formato</h3>
        <label class="vi-campo"><span class="lbl">Assunto</span><textarea data-rt-ed-assunto rows="3">${esc(b.assunto || '')}</textarea></label>
        <label class="vi-campo"><span class="lbl">Formato</span><select data-rt-ed-formato><option value="">A IA decide no briefing</option>${FORMATOS.map(([k, l]) => `<option value="${k}" ${b.formato === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        ${b.fonteTexto ? `<p class="ed-dica">Este roteiro adapta um texto pronto (${b.fonteTexto.length.toLocaleString('pt-BR')} caracteres); ele continua valendo.</p>` : ''}</div>
        <p class="ed-dica">As referências ficam no painel acima. “Salvar e refazer o briefing” faz perguntas novas e depois ganchos novos para o assunto e o formato daqui; o roteiro atual fica guardado em Versões. “Só salvar” vale a partir da próxima etapa que a IA rodar.</p>
        <div class="btns"><button class="btn primary" data-rt="salvar-assunto" data-refazer="1">Salvar e refazer o briefing</button><button class="btn" data-rt="salvar-assunto">Só salvar</button>${fechar}</div>`;
    }
    if (etapa === 'briefing') {
      const b = R.briefing || {};
      return `${R.perguntas?.length ? briefing() : `<div class="rt-brief"><h3>Briefing</h3><dl class="facts">${[['assunto', 'assunto'], ['formato', 'formato'], ['objetivo', 'objetivo'], ['publico', 'público'], ['duracao', 'duração'], ['notas', 'notas']].filter(([k]) => b[k]).map(([k, l]) => `<dt>${l}</dt><dd>${esc(b[k])}</dd>`).join('')}</dl></div>`}
        <p class="ed-dica">Mudar o briefing gera 3 ganchos novos. O roteiro atual fica guardado em Versões.</p>
        <div class="btns"><button class="btn" data-rt="refazer" data-etapa="briefing">Refazer as perguntas com IA</button>${fechar}</div>`;
    }
    if (etapa === 'ganchos') {
      return `${R.ganchos?.length ? ganchos() : ''}
        <p class="ed-dica">Escolher outro gancho reescreve o roteiro com ele; o atual fica guardado em Versões.</p>
        <div class="btns">${fechar}</div>`;
    }
    return roteiro();
  }

  function principal() {
    const g = R.ganchos?.[R.ganchoEscolhido];
    let corpo;
    if (meu() && (!(R.blocos?.length || R.slides?.length) || (job.etapa !== 'ajuste' && job.etapa !== 'auditoria' && job.etapa !== 'referencias'))) corpo = pensando(ETAPA_TXT[job.etapa]);
    else if (vendo && vendo !== etapaAtual()) corpo = vista(vendo);
    else if (!R.briefingOk && R.perguntas && !temConteudo(R)) corpo = briefing();
    else if (R.ganchoEscolhido == null && !R.manual) corpo = R.ganchos?.length ? ganchos() : `<div class="btns"><button class="btn primary" data-rt="etapa" data-etapa="ganchos">Propor 3 ganchos</button><button class="btn ghost" data-rt="escrever-a-mao">Escrever sem IA</button></div>`;
    else if (!(R.blocos?.length || R.slides?.length) && !R.manual) corpo = `<div class="rt-gancho"><span class="lbl">Gancho escolhido · ${esc(g.formula)}</span><blockquote>${esc(g.texto)}</blockquote></div><div class="btns"><button class="btn primary" data-rt="etapa" data-etapa="roteiro">Escrever o roteiro</button></div>`;
    else corpo = roteiro();
    return `<div class="rt-topo">
        <input class="rt-titulo" data-rt-campo="titulo" value="${esc(R.titulo)}">
        <select data-rt-campo="status">${STATUS.map(([v, l]) => `<option value="${v}" ${R.status === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
        <button class="btn sm" data-rt="salvar-rascunho" title="Salva agora o que está escrito neste roteiro">Salvar rascunho</button>
        ${seletorIA(BASE_RT, modelo, 'data-rt-modelo')}
        <button class="btn sm ghost" data-rt="excluir" title="Mover este roteiro para a lixeira">${ico('lixeira')}Excluir</button>
      </div>
      <p class="rt-assunto">${R.briefing?.formato ? `<span class="chip on">${esc((FORMATOS.find(([k]) => k === R.briefing.formato) || [, R.briefing.formato])[1])}</span> ` : ''}${esc(R.briefing?.assunto || '')}${R.origem?.analise ? ' · <span class="chip">sugestão do Analytics</span>' : ''}${R.origem?.referencias ? ' · <span class="chip">sugestão das Referências</span>' : ''}${R.origem?.semana ? ` · <span class="chip">semana ${esc(R.origem.semana)} · ${esc(R.origem.dia || '')} ${esc(R.origem.horario || '')}</span>` : ''}</p>
      ${passos()}
      ${painelRefs()}
      ${corpo}`;
  }

  function briefing() {
    const b = R.briefing || {};
    if (!R.perguntas.length) return `<p class="ed-dica">${esc(R.conversa?.at(-1)?.texto || 'Nada faltando.')}</p><div class="btns"><button class="btn primary" data-rt="briefing-ok">Seguir para os ganchos</button></div>`;
    return `<div class="rt-brief"><h3>Antes de escrever</h3>
      ${R.perguntas.map((q, i) => {
        const atual = q.campo !== 'outro' && b[q.campo] != null ? String(b[q.campo]) : q.padrao;
        return `<div class="rt-q" data-q="${i}"><span class="lbl">${esc(q.pergunta)}</span>
          <div class="chips">${[...new Set([q.padrao, ...(q.opcoes || [])])].map((o) => `<button class="chip ${o === atual ? 'on' : ''}" data-rt="opcao" data-q="${i}" data-v="${esc(o)}">${esc(o)}</button>`).join('')}</div>
          <input data-q-livre="${i}" value="${esc(atual)}"></div>`;
      }).join('')}
      <div class="btns"><button class="btn primary" data-rt="briefing-ok">Seguir para os ganchos</button></div></div>`;
  }

  function ganchos() {
    return `<h3 class="rt-h">Escolha o gancho</h3><div class="rt-ganchos">${R.ganchos.map((g, i) => `
      <div class="rt-gcard"><div class="rt-gtop"><span class="chip">${esc(g.formula)}</span><small>objetivo: ${esc(OBJ[g.objetivo] || g.objetivo)}</small></div>
        <blockquote>${esc(g.texto)}</blockquote><p>${esc(g.porque)}</p>
        ${i === R.ganchoEscolhido ? '<span class="chip on">em uso</span>' : `<button class="btn primary sm" data-rt="usar-gancho" data-i="${i}">Usar este</button>`}</div>`).join('')}</div>
      <div class="btns"><button class="btn ghost sm" data-rt="etapa" data-etapa="ganchos">Outros 3</button></div>`;
  }

  function roteiro() {
    const g = R.ganchos?.[R.ganchoEscolhido];
    const total = (R.blocos || []).reduce((s, b) => s + (+b.seg || 0), 0);
    const fold = (R.legenda || '').split('\n')[0];
    const mudando = meu() && (job.etapa === 'ajuste' || job.etapa === 'auditoria');
    const ro = mudando ? 'readonly title="Espere a IA terminar"' : '';   // nada de editar por cima do que a IA está reescrevendo
    return `${mudando ? pensando(ETAPA_TXT[job.etapa]) : ''}
      ${g ? `<div class="rt-gancho"><span class="lbl">Gancho · ${esc(g.formula)} · ${esc(OBJ[g.objetivo] || '')}</span><blockquote>${esc(g.texto)}</blockquote><button class="x" data-rt="alvo" data-alvo="gancho" title="Pedir ajuste no gancho">✎</button></div>` : ''}
      ${R.blocos?.length ? `<h3 class="rt-h">Roteiro <small>${R.blocos.length} blocos · ~${Math.round(total)} s</small></h3>
      <div class="rt-blocos">${R.blocos.map((b, i) => `<div class="rt-bloco ${alvo === 'bloco:' + i ? 'alvo' : ''}">
        <em>${i + 1}</em>
        <label><span class="lbl">Fala</span><textarea rows="${linhas(b.fala)}" data-bloco="${i}" data-k="fala" ${ro}>${esc(b.fala)}</textarea></label>
        <label><span class="lbl">Na tela</span><textarea rows="${linhas(b.naTela)}" data-bloco="${i}" data-k="naTela" ${ro}>${esc(b.naTela)}</textarea></label>
        <label class="seg"><span class="lbl">s</span><input type="number" step="0.5" data-bloco="${i}" data-k="seg" ${ro} value="${esc(b.seg)}"></label>
        <button class="x" data-rt="alvo" data-alvo="bloco:${i}" title="Pedir ajuste neste bloco">✎</button></div>`).join('')}</div>` : ''}
      ${R.slides?.length ? `<h3 class="rt-h">${{ story: 'Telas do story', imagem: 'Arte do post' }[R.briefing?.formato] || 'Slides'} <small>${R.slides.length}</small></h3>
      <div class="rt-blocos">${R.slides.map((s, i) => `<div class="rt-bloco ${alvo === 'slide:' + i ? 'alvo' : ''}">
        <em>${i + 1}</em>
        <label><span class="lbl">Título</span><textarea rows="2" data-slide="${i}" data-k="titulo" ${ro}>${esc(s.titulo)}</textarea></label>
        <label><span class="lbl">Texto</span><textarea rows="${linhas(s.texto)}" data-slide="${i}" data-k="texto" ${ro}>${esc(s.texto)}</textarea></label>
        <label><span class="lbl">${R.briefing?.formato === 'story' ? 'Na tela e interação' : 'Nota visual'}</span><textarea rows="2" data-slide="${i}" data-k="nota" ${ro}>${esc(s.nota)}</textarea></label>
        <button class="x" data-rt="alvo" data-alvo="slide:${i}" title="Pedir ajuste neste slide">✎</button></div>`).join('')}</div>` : ''}
      <div class="rt-leg ${alvo === 'legenda' ? 'alvo' : ''}"><div class="rt-legtop"><h3 class="rt-h">Legenda</h3><small class="${fold.length > 125 ? 'err' : ''}">primeira linha ${fold.length}/125</small><button class="x" data-rt="alvo" data-alvo="legenda" title="Pedir ajuste na legenda">✎</button></div>
        <textarea rows="${linhas(R.legenda, 70) + 2}" data-rt-campo="legenda" ${ro}>${esc(R.legenda)}</textarea></div>
      <div class="rt-leg ${alvo === 'cta' ? 'alvo' : ''}"><div class="rt-legtop"><h3 class="rt-h">CTA</h3><button class="x" data-rt="alvo" data-alvo="cta" title="Pedir ajuste no CTA">✎</button></div><input data-rt-campo="cta" ${ro} value="${esc(R.cta)}"></div>
      ${mudando ? '' : `<div class="btns"><button class="btn sm ghost" data-rt="add-item">${['carrossel', 'story', 'imagem'].includes(R.briefing?.formato) ? '+ Adicionar slide' : '+ Adicionar bloco'}</button></div>`}
      ${R.hashtags?.length ? `<div class="rt-tags">${R.hashtags.map((h) => `<span class="chip t-${esc(h.tamanho)}">${esc(h.tag)} <small>${esc(h.tamanho)}</small></span>`).join('')}</div>` : ''}
      ${R.auditoria ? `<details class="rt-aud"><summary><b>Auditoria humanizer</b> · nota ${esc(R.auditoria.nota ?? '—')}/10 · ${R.auditoria.correcoes.length} correç${R.auditoria.correcoes.length === 1 ? 'ão' : 'ões'}</summary>
        ${R.auditoria.correcoes.map((c) => `<p><small>${esc(c.regra)}</small><br><s>${esc(c.antes)}</s><br>${esc(c.depois)}</p>`).join('')}</details>`
        : `<div class="btns"><button class="btn sm" data-rt="etapa" data-etapa="auditoria" ${meu() ? 'disabled' : ''}>Passar o filtro humanizer</button></div>`}
      <div class="rt-acoes btns">
        <div class="rt-levar"><span class="lbl">Levar para Criar como</span><span class="rt-levar-op">${PECAS_DESTINO.map(([k, l]) => `<button class="btn sm ${k === destinoPadrao() ? 'primary' : ''}" data-rt="criador" data-tipo="${k}">${l}</button>`).join('')}</span></div>
        <details class="rt-adaptar"><summary class="btn sm ghost">Adaptar para outro formato…</summary><div>${TIPOS_RT.filter(([k]) => k && k !== R.briefing?.formato).map(([k, l]) => `<button class="btn sm" data-rt="adaptar" data-formato="${k}">${l}</button>`).join('')}<small>cria um roteiro novo nesse formato a partir deste (a IA reescreve)</small></div></details>
        <button class="btn" data-rt="copiar">Copiar legenda + hashtags</button>
        <button class="btn ghost" data-rt="abrir-md">Abrir ROTEIRO.md</button>
        <button class="btn ghost lixo" data-excluir="estudio/roteiros/${esc(R.id)}" data-titulo="Mover o roteiro “${esc(R.titulo)}” para a lixeira?">${ico('lixeira')}</button>
      </div>`;
  }

  const rot = (a) => a === 'legenda' ? 'a legenda' : a === 'cta' ? 'o CTA' : a === 'gancho' ? 'o gancho' : a?.startsWith('bloco:') ? `o bloco ${+a.slice(6) + 1}` : a?.startsWith('slide:') ? `o slide ${+a.slice(6) + 1}` : 'o roteiro todo';

  // ── ações ──
  async function criar() {
    const assunto = root.querySelector('[data-rt-assunto]')?.value.trim();
    if (!assunto) return toast('Escreva o assunto em uma frase.');
    const fonteTexto = root.querySelector('[data-rt-fonte]')?.value.trim() || undefined;
    try { const r = await api('/api/roteiros', 'POST', { assunto, fonteTexto, formato: lembrar('rt.formatoNovo', '') || undefined, ambiente: S.amb || 'pedroborela', contexto: nRefs(ctxNovo) ? ctxNovo : undefined }); ctxNovo = {}; location.hash = '#/roteiros/' + r.id; } catch (e) { toast(e.message); }
  }
  async function novo({ assunto, formato, objetivo, origem } = {}) {
    try {
      const r = await api('/api/roteiros', 'POST', { assunto, formato, origem, ambiente: S.amb || 'pedroborela' });
      if (objetivo) await api('/api/roteiros/' + r.id, 'PUT', { briefing: { ...r.briefing, objetivo } });
      location.hash = '#/roteiros/' + r.id;
    } catch (e) { toast(e.message); }
  }
  function confirmarBriefing() {
    const b = { ...R.briefing };
    const outros = [];
    (R.perguntas || []).forEach((q, i) => {
      const v = root.querySelector(`[data-q-livre="${i}"]`)?.value.trim();
      if (!v) return;
      if (q.campo === 'outro') outros.push(`${q.pergunta} ${v}`);
      else b[q.campo] = q.campo === 'duracao' ? (parseFloat(v) || v) : q.campo === 'formato' ? (FORMATOS.find(([k, l]) => v.toLowerCase().includes(k) || v.toLowerCase().includes(l.toLowerCase()))?.[0] || v.toLowerCase()) : q.campo === 'objetivo' ? (Object.keys(OBJ).find((k) => v.toLowerCase().includes(k.slice(0, -1)) || v.toLowerCase().includes(OBJ[k].slice(0, 6))) || v) : v;
    });
    if (outros.length) b.notas = outros.join('\n');
    vendo = null;   // respondido (mesmo refeito por cima de um roteiro): segue para os ganchos novos
    salvar({ briefing: b, briefingOk: true }).then(() => { desenhar(); rodar('ganchos'); });
  }
  const PECAS_DESTINO = [['reel', 'Reel / vídeo'], ['carrossel', 'Carrossel'], ['story', 'Stories'], ['post', 'Post']];
  const destinoPadrao = () => ({ imagem: 'post', carrossel: 'carrossel', story: 'story' }[R.briefing?.formato] || 'reel');
  function levarProCriador(tipo) {
    if (!window.Criador?.importarRoteiro) return toast('Criador indisponível.');
    salvar({ status: R.status === 'rascunho' || R.status === 'pronto' ? 'producao' : R.status });
    window.Criador.importarRoteiro(R, { tipo: tipo || destinoPadrao() });
  }
  // o mesmo conteúdo em outro formato: roteiro novo com este como texto de partida (a etapa usa a skill de repurpose)
  async function adaptarRoteiro(formato) {
    const texto = [`Roteiro original: “${R.titulo}” (${R.briefing?.formato || 'reel'})`, R.ganchos?.[R.ganchoEscolhido] ? `Gancho: ${R.ganchos[R.ganchoEscolhido].texto}` : '',
      ...(R.blocos || []).map((b, i) => `${i + 1}. fala: ${b.fala} | tela: ${b.naTela || ''}`), ...(R.slides || []).map((x, i) => `slide ${i + 1}: ${x.titulo} — ${x.texto}`),
      R.legenda ? `Legenda: ${R.legenda}` : '', R.cta ? `CTA: ${R.cta}` : ''].filter(Boolean).join('\n');
    try {
      const r = await api('/api/roteiros', 'POST', { assunto: R.briefing?.assunto || R.titulo, formato, ambiente: R.ambiente, fonteTexto: texto, origem: { adaptadoDe: R.id }, contexto: R.contexto || undefined });
      toast(`Roteiro novo em ${(TIPOS_RT.find(([k]) => k === formato) || [])[1] || formato}`);
      location.hash = '#/roteiros/' + r.id;
    } catch (e) { toast(e.message, 6000); }
  }

  let tSalvar = null, pendente = null;
  async function descarregar() { clearTimeout(tSalvar); if (pendente) { const p = pendente; pendente = null; await salvar(p); } }
  function editar(e) {
    const t = e.target;
    if (!R || !root?.contains(t)) return;
    if (t.readOnly) return;
    if (t.dataset.rtCampo) { const k = t.dataset.rtCampo; R[k] = t.value; pendente = { ...pendente, [k]: R[k] }; clearTimeout(tSalvar); tSalvar = setTimeout(() => { const p = pendente; pendente = null; salvar(p, k === 'status'); }, e.type === 'change' ? 0 : 600); return; }
    const i = t.dataset.bloco ?? t.dataset.slide;
    if (i != null) {
      const lista2 = t.dataset.bloco != null ? 'blocos' : 'slides';
      R[lista2][+i][t.dataset.k] = t.dataset.k === 'seg' ? Number(t.value) || 0 : t.value;
      pendente = { ...pendente, [lista2]: R[lista2] }; clearTimeout(tSalvar); tSalvar = setTimeout(() => { const p = pendente; pendente = null; salvar(p); }, 600);
    }
  }

  document.addEventListener('input', (e) => { if (S.view === 'roteiros') editar(e); });
  document.addEventListener('toggle', (e) => { if (S.view === 'roteiros' && e.target.matches?.('.rt-refs')) guardar('rt.refsAberto', e.target.open); }, true);
  async function rodarAnaliseRef(tipo) {
    if (rodandoRef[tipo]) return;
    rodandoRef[tipo] = Date.now(); desenhar();
    try {
      let j = await api(tipo === 'ref' ? '/api/ref/analisar' : '/api/ref/comentarios/analisar', 'POST', { modelo: 'opus' });
      while (j.estado === 'rodando') { await new Promise((ok) => setTimeout(ok, 2500)); try { j = await api('/api/ia-job/' + j.id); } catch { /* de novo */ } }
      if (j.estado !== 'pronto') throw new Error(j.erro || 'a análise falhou');
      await carregarRefs();
      const campo = tipo === 'ref' ? 'analiseRef' : 'analiseCom';
      if (R) await salvar({ contexto: { ...(R.contexto || {}), [campo]: j.saida.id } }); else ctxNovo = { ...ctxNovo, [campo]: j.saida.id };
      toast(`Análise pronta em ${j.segundos} s (${custoIA(j)}) e já selecionada`, 5000);
    } catch (e) { toast(e.message, 8000); }
    delete rodandoRef[tipo];
    desenhar();
  }
  function mudarContexto(t) {
    const c = { ...((R ? R.contexto : ctxNovo) || {}) };
    if (t.dataset.rtCtx) c[t.dataset.rtCtx] = t.value || null;
    if (t.dataset.rtReel) { const set = new Set(c.reels || []); t.checked ? set.add(t.dataset.rtReel) : set.delete(t.dataset.rtReel); c.reels = [...set]; }
    if (t.dataset.rtAn) {
      const set = new Set(c.analises || []);
      if (t.checked && set.size >= MAX_ANALISES) { t.checked = false; return toast(`No máximo ${MAX_ANALISES} análises de vídeo/carrossel por roteiro.`); }
      t.checked ? set.add(t.dataset.rtAn) : set.delete(t.dataset.rtAn); c.analises = [...set];
    }
    if (!R) { ctxNovo = c; const sm = root.querySelector('.rt-refs summary small'); if (sm) sm.textContent = nRefs(c) ? nRefs(c) + ' escolhida(s)' : 'nenhuma escolhida'; t.closest('.rt-ref-reel')?.classList.toggle('on', !!t.checked); return; }
    salvar({ contexto: c }, true);
  }
  document.addEventListener('change', async (e) => {
    if (S.view !== 'roteiros') return;
    const t = e.target;
    if (t.matches('[data-rt-modelo]')) { modelo = t.value; guardar('rt.modelo', modelo); return; }
    if (t.matches('[data-rt-formato]')) { guardar('rt.formatoNovo', t.value); return; }
    if (t.matches('[data-rt-ctx], [data-rt-reel], [data-rt-an]')) { mudarContexto(t); return; }
    if (t.matches('[data-rt-campo="status"]')) return editar(e);
    if (t.matches('[data-rt-arquivo]') && t.files[0]) {
      const fl = t.files[0];
      const r = await fetch('/api/extrair-texto?nome=' + encodeURIComponent(fl.name), { method: 'POST', body: fl });
      const j = await r.json().catch(() => ({}));
      if (j.texto) { root.querySelector('[data-rt-fonte]').value = j.texto; toast(`${fl.name}: ${j.texto.length} caracteres`); } else toast('Não consegui ler esse arquivo.');
    }
  });
  // soltar arquivo: o navegador nunca sai do Estúdio; na tela de novo roteiro o texto vira a fonte para adaptar
  document.addEventListener('dragover', (e) => { if (S.view === 'roteiros' && [...e.dataTransfer.types].includes('Files')) e.preventDefault(); });
  document.addEventListener('drop', async (e) => {
    if (S.view !== 'roteiros' || ![...e.dataTransfer.types].includes('Files')) return;
    e.preventDefault();
    const fl = e.dataTransfer.files[0], alvoTxt = root?.querySelector('[data-rt-fonte]');
    if (!fl || !alvoTxt) return toast('Para adaptar um texto, solte o arquivo na tela de “Novo roteiro”.');
    const r = await fetch('/api/extrair-texto?nome=' + encodeURIComponent(fl.name), { method: 'POST', body: fl });
    const j = await r.json().catch(() => ({}));
    if (j.texto) { alvoTxt.closest('details').open = true; alvoTxt.value = j.texto; toast(fl.name + ': ' + j.texto.length + ' caracteres'); } else toast('Não consegui ler esse arquivo (.docx, .md ou .txt).');
  });
  document.addEventListener('keydown', (e) => {
    if (S.view !== 'roteiros') return;
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && e.target.matches('[data-rt-pedido]')) { e.preventDefault(); root.querySelector('[data-rt="pedir"]')?.click(); }
    if (e.key === 'Enter' && !e.shiftKey && e.target.matches('[data-rt-assunto]')) { e.preventDefault(); criar(); }
  });
  document.addEventListener('click', (e) => {
    if (S.view !== 'roteiros') return;
    const b = e.target.closest('[data-rt]');
    if (!b || !root?.contains(b)) return;
    const a = b.dataset.rt;
    if (a === 'novo') { tela = ''; R = null; location.hash = '#/roteiros'; if (!id) desenhar(); setTimeout(() => root.querySelector('[data-rt-assunto]')?.focus(), 30); }
    else if (a === 'semana') { tela = 'semana'; R = null; if (id) location.hash = '#/roteiros'; else desenhar(); }
    else if (a === 'voltar') { tela = ''; desenhar(); }
    else if (a === 'criar') criar();
    else if (a === 'limpar-criar') limparCriar();
    else if (a === 'tipo-novo') { guardar('rt.formatoNovo', b.dataset.v); desenhar(); }
    else if (a === 'semana-ir') semanaIr();
    else if (a === 'opcao') { const q = b.dataset.q; root.querySelector(`[data-q-livre="${q}"]`).value = b.dataset.v; b.parentElement.querySelectorAll('.chip').forEach((c) => c.classList.toggle('on', c === b)); }
    else if (a === 'briefing-ok') confirmarBriefing();
    else if (a === 'salvar-rascunho') { const p = pendente; pendente = null; clearTimeout(tSalvar); salvar(p || {}).then((ok) => { if (ok) toast('Rascunho salvo'); }); }
    else if (a === 'escrever-a-mao') salvar({ manual: true }, true);
    else if (a === 'add-item') {
      if (['carrossel', 'story', 'imagem'].includes(R.briefing?.formato)) salvar({ slides: [...(R.slides || []), { titulo: '', texto: '', nota: '' }] }, true);
      else salvar({ blocos: [...(R.blocos || []), { fala: '', naTela: '', seg: 0 }] }, true);
    }
    else if (a === 'usar-gancho') { vendo = null; salvar({ ganchoEscolhido: +b.dataset.i }).then(() => { desenhar(); rodar('roteiro', {}, (r) => rodar('auditoria', {}, null, r)); }); }
    else if (a === 'etapa') rodar(b.dataset.etapa, {}, b.dataset.etapa === 'roteiro' ? (r) => rodar('auditoria', {}, null, r) : null);
    else if (a === 'refazer') { vendo = null; refazer(b.dataset.etapa); }
    else if (a === 'ver') { vendo = b.dataset.etapa || null; desenhar(); root.querySelector('.rt-main')?.scrollTo({ top: 0 }); }
    else if (a === 'salvar-assunto') {
      const assunto = root.querySelector('[data-rt-ed-assunto]')?.value.trim(), formato = root.querySelector('[data-rt-ed-formato]')?.value || '';
      if (!assunto) return toast('Escreva o assunto.');
      const briefing = { ...(R.briefing || {}), assunto };
      if (formato) briefing.formato = formato; else delete briefing.formato;
      salvar({ briefing }).then(() => { if (b.dataset.refazer) { vendo = null; refazer('briefing'); } else { toast('Assunto e formato salvos'); desenhar(); } });
    }
    else if (a === 'restaurar') restaurarVersao(+b.dataset.i);
    else if (a === 'excluir') { e.preventDefault(); e.stopPropagation(); excluirRoteiro(b.dataset.id || id); }
    else if (a === 'rodar-ref') rodarAnaliseRef(b.dataset.tipo);
    else if (a === 'videos-todos') { videosTodos = !videosTodos; const d = b.closest('.rt-refs'); if (d) d.outerHTML = painelRefs(!id); }
    else if (a === 'usar-ganchos-ref') { if (!R.insightsRef) return; salvar({ ganchos: R.insightsRef.ganchos, ganchoEscolhido: null }, true).then(() => toast('Ganchos das referências no lugar dos atuais: escolha um')); }
    else if (a === 'pergunta-ref') { alvo = null; desenhar(); window.Assistente?.abrir(`Faça o roteiro responder também a esta pergunta do público: ${b.dataset.p}`); }
    else if (a === 'alvo') { alvo = b.dataset.alvo || null; desenhar(); window.Assistente?.abrir(); }
    else if (a === 'pedir') {
      const pedido = root.querySelector('[data-rt-pedido]')?.value.trim();
      if (!pedido) return toast('Escreva o que quer mudar.');
      rodar('ajuste', { pedido, alvo: alvo || 'tudo' });
    } else if (a === 'criador') levarProCriador(b.dataset.tipo);
    else if (a === 'adaptar') adaptarRoteiro(b.dataset.formato);
    else if (a === 'copiar') copiar([R.legenda, (R.hashtags || []).map((h) => h.tag).join(' ')].filter(Boolean).join('\n\n'));
    else if (a === 'abrir-md') fetch('/api/abrir', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ caminho: `estudio/roteiros/${R.id}/ROTEIRO.md` }) });
  });

  // volta o texto para uma versão guardada; o estado atual vira uma versão nova (dá para ir e voltar)
  async function restaurarVersao(i) {
    const v = R.versoes?.[i];
    if (!v) return;
    if (!await confirmar('Voltar para esta versão?', `O roteiro volta para como estava antes de ${esc(v.antesDe)} (${new Date(v.em).toLocaleString('pt-BR')}). O que está agora fica guardado em Versões.`, 'Voltar para esta')) return;
    const atual = { em: new Date().toISOString(), antesDe: 'restaurar', ...Object.fromEntries(Object.keys(v).filter((k) => k !== 'em' && k !== 'antesDe').map((k) => [k, R[k] ?? null])) };
    const campos = Object.fromEntries(Object.entries(v).filter(([k]) => k !== 'em' && k !== 'antesDe'));
    vendo = null;
    await salvar({ ...campos, versoes: [...R.versoes.filter((x, j) => j !== i), atual].slice(-10) }, true);
    toast('Versão restaurada');
  }
  async function excluirRoteiro(rid) {
    const it = lista.find((x) => x.id === rid) || (R?.id === rid ? R : null);
    if (!await confirmar(`Excluir “${it?.titulo || rid}”?`, 'O roteiro vai para a lixeira do Estúdio. Dá para restaurar depois na vista Lixeira.')) return;
    const r = await fetch('/api/lixeira', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ caminho: `estudio/roteiros/${rid}` }) });
    if (!r.ok) return toast('Não consegui excluir: ' + ((await r.json().catch(() => ({}))).erro || r.status), 5000);
    toast('Roteiro na lixeira');
    if (rid === id) { R = null; location.hash = '#/roteiros'; return; }
    lista = await api('/api/roteiros');
    desenhar();
  }
  function refazer(etapa) {
    // num roteiro que já tem ganchos/texto, as perguntas novas não são a etapa "atual": abre o briefing para respondê-las
    if (etapa === 'briefing') salvar({ briefingOk: false, perguntas: null }).then(() => rodar('briefing')).then(() => { if (aqui() && R?.perguntas?.length && temConteudo(R)) { vendo = 'briefing'; desenhar(); } });
    else if (etapa === 'ganchos') salvar({ ganchoEscolhido: null }).then(() => rodar('ganchos'));
    else if (etapa === 'roteiro') { if (R.ganchoEscolhido == null) return toast('Escolha um gancho primeiro.'); rodar('roteiro', {}, (r) => rodar('auditoria', {}, null, r)); }
    else if (etapa === 'auditoria') { if (!(R.blocos?.length || R.slides?.length)) return toast('Escreva o roteiro primeiro.'); rodar('auditoria'); }
  }

  async function semanaIr() {
    if (job) return;
    const v = (k) => root.querySelector(`[data-sm="${k}"]`)?.value.trim();
    const corpo = { tema: v('tema'), publico: v('publico'), pilares: v('pilares'), cadencia: v('cadencia'), ambiente: S.amb || 'pedroborela', modelo };
    try { job = { etapa: 'semana', inicio: Date.now(), ...(await api('/api/roteiros-semana', 'POST', corpo)) }; } catch (e) { toast(e.message, 6000); return; }
    desenhar();
    while (job.estado === 'rodando') {
      await new Promise((ok) => setTimeout(ok, 1500));
      try { Object.assign(job, await api('/api/ia-job/' + job.id)); } catch { /* de novo */ }
      const el = document.querySelector('[data-rt-relogio]'); if (el) el.textContent = `${Math.round((Date.now() - job.inicio) / 1000)} s`;
    }
    const fim = job; job = null;
    if (fim.estado !== 'pronto') { toast(fim.erro || 'A IA não respondeu.', 8000); desenhar(); return; }
    ultimo = { etapa: 'semana', segundos: fim.segundos, custo: fim.custo, modelo: fim.modelo };
    lista = await api('/api/roteiros');
    tela = '';
    toast(`${fim.saida.roteiros.length} rascunhos criados · meta: ${fim.saida.metaSalvosEnvios}`, 7000);
    if (S.view === 'roteiros' && !S.param) desenhar();
  }

  // modo do assistente flutuante quando um roteiro está aberto: os pedidos viram a etapa "ajuste"
  window.Assistente?.registrar('roteiros', {
    ativo: () => !!R,
    titulo: () => `Ajustar “${R.titulo}”`,
    mensagens: () => (R.conversa || []).map((m) => ({ quem: m.quem === 'pedro' ? 'eu' : 'ia', texto: m.texto, nota: m.alvo && m.alvo !== 'tudo' ? 'sobre ' + rot(m.alvo) : '' })),
    ocupado: () => !!meu(),
    podeEnviar: () => !!(R.blocos?.length || R.slides?.length),
    enviar: (texto) => rodar('ajuste', { pedido: texto, alvo: alvo || 'tudo' }),
    alvo: () => rot(alvo),
    limparAlvo: () => { alvo = null; desenhar(); },
    dica: 'ex.: deixa mais curto · troca a analogia · termina com uma pergunta',
    rodape: () => (ultimo ? `última etapa: ${ultimo.segundos ?? '?'} s · ${custoIA(ultimo)} · ${ultimo.modelo}` : ''),
    contexto: () => JSON.stringify({ titulo: R.titulo, formato: R.briefing?.formato, gancho: R.ganchos?.[R.ganchoEscolhido]?.texto, blocos: R.blocos, slides: R.slides, legenda: R.legenda, cta: R.cta }).slice(0, 4000),
  });
  return { montar, novo };
})();
