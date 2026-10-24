// Assistente flutuante: botão no canto inferior direito em todas as telas. No modo geral responde com o contexto da
// tela aberta (/api/assistente); quando um módulo registra um modo próprio para a tela (ex.: Roteiros com um roteiro
// aberto), o painel vira o chat daquele módulo (ajustes no roteiro).
'use strict';

window.Assistente = (() => {
  const BASE = [['sonnet', 'Sonnet (rápido)'], ['opus', 'Opus (melhor)'], ['haiku', 'Haiku (barato)']];
  const modos = {};   // view → { ativo, titulo, mensagens, enviar, ocupado, podeEnviar, alvo, limparAlvo, dica, rodape, contexto }
  let aberto = lembrar('ia.aberto', false), msgs = lembrar('ia.msgs', []), job = null, sugestoes = [], modelo = lembrar('ia.modelo', 'sonnet');
  let el = null, rascunho = '';

  const modo = () => { const m = modos[S.view]; return m && m.ativo() ? m : null; };
  const salvarMsgs = () => guardar('ia.msgs', msgs.slice(-40));

  function montar() {
    if (el) return;
    el = document.createElement('div');
    el.className = 'ia-flut';
    document.body.appendChild(el);
    pintar();
  }

  // o que a IA precisa saber da tela: rota, título, projeto, dados do módulo e o texto visível
  function contextoTela() {
    const m = modos[S.view];
    return {
      tela: VISTA_NOME[S.view] || S.view, rota: location.hash, titulo: document.querySelector('#topTitle h1')?.innerText || '',
      projeto: projetoRef(), extra: m?.contexto?.() || '',
      visivel: (document.querySelector('#main')?.innerText || '').replace(/\n{3,}/g, '\n\n').slice(0, 6000),
    };
  }

  function pintar() {
    if (!el) return;
    const m = modo(), ocupado = m ? m.ocupado() : !!job;
    const lista = m ? m.mensagens() : msgs;
    const alvo = m?.alvo?.();
    el.innerHTML = `
      <button class="ia-fab ${aberto ? 'on' : ''}" data-ia="alternar" aria-expanded="${aberto}" aria-label="${aberto ? 'Fechar o assistente' : 'Abrir o assistente de IA'}" title="Assistente de IA">${aberto ? '✕' : '<b>IA</b>'}${!aberto && ocupado ? '<i class="gira"></i>' : ''}</button>
      ${aberto ? `<section class="ia-painel" role="dialog" aria-label="Assistente de IA">
        <header>
          <div><b>${m ? esc(m.titulo()) : 'Assistente'}</b><small>${m ? 'os pedidos viram ajustes no roteiro' : `ajuda com esta tela · ${esc(VISTA_NOME[S.view] || S.view || '')}`}</small></div>
          ${m ? '' : `<button class="x" data-ia="limpar" title="Limpar a conversa">⟲</button>`}
        </header>
        <div class="ia-msgs" aria-live="polite">${lista.length ? lista.map((x, i) => `<div class="ia-msg ${x.quem === 'eu' ? 'eu' : 'ia'}">${x.nota ? `<small>${esc(x.nota)}</small>` : ''}${x.quem === 'eu' ? esc(x.texto) : md(String(x.texto || ''))}${x.aplicado?.length ? `<div class="ia-aplicado"><b>✓ Apliquei na tela</b><ul>${x.aplicado.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>${x.desfazer && x.view === S.view ? `<button class="btn sm ghost" data-ia="desfazer" data-i="${i}">Desfazer</button>` : ''}</div>` : ''}${x.quem !== 'eu' ? `<button class="ia-copiar" data-ia="copiar" data-i="${i}" title="Copiar">⧉</button>` : ''}</div>`).join('')
          : `<p class="ia-vazio">${m ? 'Peça um ajuste: o roteiro todo ou só um bloco (use o ✎ no bloco).' : 'Pergunte qualquer coisa sobre esta tela: o que fazer, o que melhorar, um texto para usar.'}</p>`}
          ${ocupado ? `<div class="ia-msg ia pensando"><i class="gira"></i> pensando… <small data-ia-rel></small></div>` : ''}</div>
        ${!m && sugestoes.length && !ocupado ? `<div class="ia-sug">${sugestoes.map((x, i) => `<button class="chip" data-ia="sugestao" data-i="${i}">${esc(x)}</button>`).join('')}</div>` : ''}
        <footer>
          ${m ? `<div class="ia-alvo">Ajustar: <b>${esc(alvo || 'o roteiro todo')}</b>${alvo && alvo !== 'o roteiro todo' ? ' <button class="x" data-ia="sem-alvo" title="Voltar para o roteiro todo">✕</button>' : ''}</div>` : ''}
          <textarea data-ia-txt rows="2" placeholder="${esc(m?.dica || 'ex.: o que está faltando aqui? · escreve uma legenda para isso · por onde eu começo?')}" ${ocupado ? 'disabled' : ''}>${esc(rascunho)}</textarea>
          <div class="ia-acoes">
            <button class="btn primary sm" data-ia="enviar" ${ocupado || (m && !m.podeEnviar()) ? 'disabled' : ''}>${m ? 'Pedir ajuste' : 'Enviar'}</button>
            ${m ? `<small class="nada">${esc(m.rodape?.() || '')}</small>` : seletorIA(BASE, modelo, 'data-ia-modelo')}
          </div>
        </footer>
      </section>` : ''}`;
    const c = el.querySelector('.ia-msgs'); if (c) c.scrollTop = c.scrollHeight;
  }

  async function enviar() {
    const t = el.querySelector('[data-ia-txt]'), texto = (t?.value || '').trim();
    if (!texto) return;
    const m = modo();
    rascunho = '';
    if (m) { if (!m.podeEnviar()) return toast('Escreva o roteiro primeiro.'); m.enviar(texto); return; }
    msgs.push({ quem: 'eu', texto, tela: VISTA_NOME[S.view] || S.view, em: Date.now() });
    sugestoes = []; salvarMsgs();
    job = { inicio: Date.now() }; pintar();
    const rel = setInterval(() => { const r = el.querySelector('[data-ia-rel]'); if (r) r.textContent = Math.round((Date.now() - job.inicio) / 1000) + ' s'; }, 1000);
    try {
      const r = await fetch('/api/assistente', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mensagens: msgs.slice(-12).map(({ quem, texto }) => ({ quem, texto })), contexto: { ...contextoTela(), acoes: modos[S.view]?.acoes || '' }, modelo }) });
      let j = await r.json();
      if (!r.ok) throw new Error(j.erro || 'erro ' + r.status);
      while (j.estado === 'rodando') { await new Promise((ok) => setTimeout(ok, 1500)); try { j = await fetch('/api/ia-job/' + j.id).then((x) => x.json()); } catch { /* de novo */ } }
      if (j.estado !== 'pronto') throw new Error(j.erro || 'a IA não respondeu');
      const msg = { quem: 'ia', texto: j.saida.resposta, em: Date.now() };
      const acoes = (j.saida.acoes || []).filter((x) => x && x.campo);
      const m = modos[S.view];
      if (acoes.length && m?.aplicar) {
        try { msg.aplicado = m.aplicar(acoes); msg.view = S.view; msg.desfazer = true; } catch (e) { msg.aplicado = ['não consegui aplicar: ' + e.message]; }
      }
      msgs.forEach((x) => { if (x !== msg) delete x.desfazer; });   // só a última mudança pode ser desfeita
      msgs.push(msg);
      sugestoes = j.saida.sugestoes || [];
      salvarMsgs();
    } catch (e) { msgs.push({ quem: 'ia', texto: 'Não consegui responder: ' + e.message, em: Date.now() }); }
    clearInterval(rel); job = null; pintar();
    el.querySelector('[data-ia-txt]')?.focus();
  }

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ia]');
    if (!b || !el?.contains(b)) return;
    const a = b.dataset.ia;
    if (a === 'alternar') { aberto = !aberto; guardar('ia.aberto', aberto); pintar(); if (aberto) el.querySelector('[data-ia-txt]')?.focus(); }
    else if (a === 'enviar') enviar();
    else if (a === 'desfazer') { const x = msgs[+b.dataset.i]; if (x && modos[S.view]?.desfazer?.()) { x.desfazer = false; x.aplicado = [...x.aplicado, '(desfeito)']; salvarMsgs(); pintar(); toast('Mudanças desfeitas'); } }
    else if (a === 'limpar') { msgs = []; sugestoes = []; salvarMsgs(); pintar(); }
    else if (a === 'sugestao') { const t = el.querySelector('[data-ia-txt]'); t.value = sugestoes[+b.dataset.i] || ''; enviar(); }
    else if (a === 'sem-alvo') modo()?.limparAlvo?.();
    else if (a === 'copiar') { const m = modo(); copiar(String((m ? m.mensagens() : msgs)[+b.dataset.i]?.texto || '')); }
  });
  document.addEventListener('input', (e) => { if (el?.contains(e.target) && e.target.matches('[data-ia-txt]')) rascunho = e.target.value; });
  document.addEventListener('change', (e) => { if (el?.contains(e.target) && e.target.matches('[data-ia-modelo]')) { modelo = e.target.value; guardar('ia.modelo', modelo); } });
  document.addEventListener('keydown', (e) => {
    if (!el) return;
    if (e.key === 'Escape' && aberto && el.contains(document.activeElement)) { aberto = false; guardar('ia.aberto', false); pintar(); el.querySelector('.ia-fab')?.focus(); }
    if (e.key === 'Enter' && !e.shiftKey && e.target.matches?.('[data-ia-txt]')) { e.preventDefault(); enviar(); }
  });

  return {
    registrar: (view, m) => { modos[view] = m; },
    // chamado no fim de cada render e pelos módulos quando o estado muda
    atualizar: () => { montar(); if (!el.contains(document.activeElement)) pintar(); else { const t = el.querySelector('[data-ia-txt]'); const pos = t?.selectionStart; pintar(); const n = el.querySelector('[data-ia-txt]'); if (n && pos != null) { n.focus(); n.setSelectionRange(pos, pos); } } },
    // abre o painel (com um texto já escrito, se vier)
    abrir: (texto) => { montar(); aberto = true; guardar('ia.aberto', true); if (texto != null) rascunho = texto; pintar(); el.querySelector('[data-ia-txt]')?.focus(); },
  };
})();
