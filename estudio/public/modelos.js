// Modelos: filmes prontos em código. Escolhe um, dá um título e ele vira uma peça que abre no Ensaio,
// onde textos, cores e tempos se trocam por formulário e o render sai por trechos.
'use strict';

window.Modelos = (() => {
  let L = null;
  async function montar(root) {
    topo('Modelos', 'filmes prontos: você troca textos, cores e tempos, sem pedir nada à IA');
    if (!L) { root.innerHTML = '<div class="empty"><i class="gira"></i> lendo os modelos…</div>'; try { L = await (await fetch('/api/modelos')).json(); } catch { L = []; } }
    if (S.view !== 'modelos') return;
    const feitos = C.pecas.filter((p) => /^Feito a partir do modelo /.test(p.descricao || '') && noAmb(p));
    root.innerHTML = `<div class="md-gal">
      ${L.length ? `<div class="md-cards">${L.map((m) => `<article class="md-card">
        <div class="md-tela" style="aspect-ratio:${m.w}/${m.h}"><iframe loading="lazy" title="Prévia do modelo ${esc(m.nome)}" src="/modelo/${esc(m.id)}/index.html?play" tabindex="-1"></iframe></div>
        <div class="md-txt"><h2>${esc(m.nome)}</h2><p>${esc(m.descricao)}</p>
          <dl class="facts"><dt>serve para</dt><dd>${esc(m.serve)}</dd><dt>formato</dt><dd>${esc(m.formato)} · ${m.w}×${m.h} · ${m.fps} fps</dd><dt>duração</dt><dd>${fDur(m.dur)} com o texto de exemplo</dd>
          <dt>você muda</dt><dd>${m.controles.textos} textos · ${m.controles.cores} cores · ${m.controles.tempos} tempos</dd></dl>
          <button class="btn primary" data-md-usar="${esc(m.id)}">${ico('criar')}Usar este modelo</button></div>
      </article>`).join('')}</div>` : '<div class="empty">Nenhum modelo instalado em estudio/modelos/.</div>'}
      ${feitos.length ? `<div class="sec"><h2>Feitos a partir de modelos</h2><p>${feitos.length}</p></div>
        <div class="rows">${feitos.map((p) => `<div class="row" style="--cols:minmax(0,1fr) auto auto" data-sel="peca:${esc(p.id)}"><span style="min-width:0"><b>${esc(p.titulo)}</b><small>${esc(p.descricao)}</small></span>${stTag(p.status)}<button class="btn sm" data-go="ensaio" data-pre="${esc(p.id)}">Abrir no Ensaio</button></div>`).join('')}</div>` : ''}
    </div>`;
    root.querySelectorAll('[data-md-usar]').forEach((b) => { b.onclick = () => janela(L.find((m) => m.id === b.dataset.mdUsar)); });
    const ctx = lembrar('plano.contexto', null);
    if (ctx && Date.now() - ctx.em < 10 * 60e3 && L.length === 1) janela(L[0]);
  }

  function janela(m) {
    const ctx = window.Plano?.pegarContexto() || {};
    const amb0 = ctx.ambiente || (S.amb && S.amb !== 'kit' ? S.amb : Object.entries(C.ambientes).find(([, a]) => a.foco)?.[0] || '');
    const el = $('#modal');
    el.innerHTML = `<div class="confirma mt-nova" role="dialog" aria-modal="true"><h3>Novo vídeo com o modelo ${esc(m.nome)}</h3>
      ${ctx.dia ? `<p>Para a vaga de ${fData(ctx.dia)} no planejamento.</p>` : '<p>Vira uma peça nova. Os textos você troca em seguida, no Ensaio.</p>'}
      <div class="form"><label class="full"><span class="lbl">Título</span><input id="mdTitulo" value="${esc(ctx.titulo || '')}" placeholder="ex.: 3 erros de quem começa a animar"></label>
        <label class="full"><span class="lbl">Ambiente <small>a cor de destaque do filme vem dele</small></span><select id="mdAmb">${ambientes().filter(([id]) => id !== 'kit').map(([id, a]) => `<option value="${esc(id)}" ${id === amb0 ? 'selected' : ''}>${esc(a.nome)}</option>`).join('')}</select></label></div>
      <div class="btns"><button class="btn ghost" data-x>Cancelar</button><button class="btn primary" id="mdCriar">Criar e abrir no Ensaio</button></div></div>`;
    el.hidden = false;
    el.onclick = (e) => { if (e.target === el || e.target.closest('[data-x]')) { el.hidden = true; el.innerHTML = ''; } };
    const criar = async () => {
      const amb = $('#mdAmb').value, a = C.ambientes[amb] || {};
      const arroba = (/@[\w.]+/.exec(a.sub || '') || [''])[0];
      const b = $('#mdCriar'); b.disabled = true; b.textContent = 'Criando e gerando a trilha…';
      const r = await fetch(`/api/modelos/${encodeURIComponent(m.id)}/usar`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ titulo: $('#mdTitulo').value, ambiente: amb, cor: a.cor || '', arroba, agendado: ctx.dia || '', campanha: ctx.campanha || '', pilar: ctx.pilar || '' }) }).catch(() => null);
      const j = await r?.json().catch(() => ({}));
      if (!r?.ok) { b.disabled = false; b.textContent = 'Criar e abrir no Ensaio'; toast(j?.erro || 'Não consegui criar', 5000); return; }
      el.hidden = true; el.innerHTML = '';
      await carregar();
      irPara('ensaio', { param: j.id });
    };
    $('#mdCriar').onclick = criar;
    $('#mdTitulo').onkeydown = (e) => { if (e.key === 'Enter') criar(); };
    $('#mdTitulo').focus();
  }
  return { montar };
})();
