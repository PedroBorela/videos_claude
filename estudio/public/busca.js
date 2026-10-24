// Busca de mídia sem royalties (Openverse, Wikimedia Commons, Pexels, Pixabay) dentro do Estúdio.
// Busca.abrir({ q, tipo, projeto, aoBaixar }) — com projeto, baixa em <projeto>/assets/web; sem, em estudio/baixados
// (o Criador anexa ao pedido). Sempre grava os créditos e a licença junto do arquivo.
'use strict';

window.Busca = (() => {
  const FONTES = [['openverse', 'Openverse', 'imagens e áudio CC'], ['wikimedia', 'Wikimedia', 'imagens, vídeos e áudio'], ['pexels', 'Pexels', 'fotos e vídeos · chave grátis'], ['pixabay', 'Pixabay', 'fotos e vídeos · chave grátis']];
  let B = null;

  function abrir({ q = '', tipo = 'imagem', projeto = '', aoBaixar = null, contexto = '' } = {}) {
    B = { q, tipo, projeto, aoBaixar, contexto, fontes: new Set(lembrar('buscaFontes', ['openverse', 'wikimedia', 'pexels', 'pixabay'])), soLivre: lembrar('buscaSoLivre', false),
      res: [], avisos: [], chaves: { pexels: false, pixabay: false }, sel: null, carregando: false, baixando: new Set(), baixados: new Set() };
    const el = document.createElement('div');
    el.className = 'busca-fundo'; el.id = 'buscaWeb';
    document.body.appendChild(el);
    el.addEventListener('click', clique);
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'bqQ') { B.q = e.target.value; procurar(); } });
    document.addEventListener('keydown', esc_, true);
    fetch('/api/config').then((r) => r.json()).then((c) => { B.chaves = c; pintar(); });
    pintar();
    if (q) procurar(); else setTimeout(() => document.getElementById('bqQ')?.focus(), 30);
  }
  function fechar() { document.getElementById('buscaWeb')?.remove(); document.removeEventListener('keydown', esc_, true); B = null; }
  function esc_(e) { if (e.key === 'Escape' && B) { e.stopPropagation(); if (B.sel) { B.sel = null; pintar(); } else fechar(); } }

  async function procurar() {
    if (!B.q.trim()) return;
    B.carregando = true; B.sel = null; pintar();
    try {
      const r = await fetch('/api/buscar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ q: B.q, tipo: B.tipo, fontes: [...B.fontes] }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.erro);
      Object.assign(B, { res: j.resultados, avisos: j.avisos, chaves: j.chaves });
    } catch (e) { B.res = []; B.avisos = [e.message]; }
    B.carregando = false; pintar();
  }

  const selo = (x) => x.atribuicao ? `<span class="lic cred" title="${esc(x.licenca)}">crédito obrigatório${x.compartilha ? ' · SA' : ''}</span>` : '<span class="lic livre">livre, sem crédito</span>';

  function pintar() {
    if (!B) return;
    const el = document.getElementById('buscaWeb');
    const lista = B.res.filter((x) => !B.soLivre || !x.atribuicao);
    const sel = B.sel && B.res.find((x) => x.id === B.sel);
    el.innerHTML = `
    <div class="busca">
      <header>
        <b>Buscar sem royalties</b>
        <input class="sel" id="bqQ" value="${esc(B.q)}" placeholder="em inglês acha mais: city night, hands typing, server room…">
        <div class="pr-modo">${[['imagem', 'Imagens'], ['video', 'Vídeos'], ['audio', 'Áudio']].map(([v, l]) => `<button class="${B.tipo === v ? 'on' : ''}" data-bq-tipo="${v}">${l}</button>`).join('')}</div>
        <button class="btn primary" data-bq="buscar">Buscar</button>
        <button class="x" data-bq="fechar" title="Fechar (Esc)">✕</button>
      </header>
      <div class="bq-barra">
        ${FONTES.map(([id, nome, dica]) => {
          const falta = (id === 'pexels' || id === 'pixabay') && !B.chaves[id];
          return `<button class="chip ${B.fontes.has(id) && !falta ? 'on' : ''}" data-bq-fonte="${id}" title="${esc(dica)}" ${falta ? 'data-falta="1"' : ''}>${nome}${falta ? ' <em>sem chave</em>' : ''}</button>`;
        }).join('')}
        <span class="sep"></span>
        <button class="chip ${B.soLivre ? 'on' : ''}" data-bq="solivre">Só sem crédito obrigatório</button>
        <span class="grow"></span>
        <span class="bq-destino">${B.projeto ? `vai para <code>${esc(B.projeto)}/assets/web</code>` : 'vai para o pedido'}${B.contexto ? ` · ${esc(B.contexto)}` : ''}</span>
      </div>
      <div class="bq-corpo">
        <div class="bq-grade">
          ${B.carregando ? '<div class="empty"><i class="gira"></i> procurando…</div>'
            : lista.length ? lista.map((x) => `
              <button class="bq-item ${B.sel === x.id ? 'on' : ''} ${B.baixados.has(x.id) ? 'ok' : ''}" data-bq-sel="${esc(x.id)}" title="${esc(x.titulo)}">
                <span class="thumb">${x.thumb ? `<img loading="lazy" src="${esc(x.thumb)}" referrerpolicy="no-referrer" alt="">` : `<span class="ph">${ico(x.tipo === 'audio' ? 'sons' : 'assets')}</span>`}
                  ${x.dur ? `<span class="badge r">${fDur(x.dur)}</span>` : ''}<span class="badge">${esc(x.fonte)}</span>${B.baixados.has(x.id) ? '<span class="badge t ok">✓ baixado</span>' : ''}</span>
                <small>${esc(x.titulo)}</small>${selo(x)}
              </button>`).join('')
            : `<div class="empty">${B.res.length ? 'Tudo que achei pede crédito. Desmarque “Só sem crédito obrigatório”.' : B.q ? 'Nada encontrado. Tente termos em inglês ou outra fonte.' : 'Digite o que procurar.'}</div>`}
          ${B.avisos.length ? `<div class="bq-avisos">${B.avisos.map((a) => esc(a)).join('<br>')}</div>` : ''}
        </div>
        ${sel ? detalhe(sel) : `<aside class="bq-det vazio"><p>Clique num resultado para ver maior, conferir a licença e baixar.</p>${chavesHTML()}</aside>`}
      </div>
    </div>`;
    if (sel && sel.tipo !== 'imagem') el.querySelector('.bq-det video, .bq-det audio')?.play?.().catch(() => {});
  }

  function detalhe(x) {
    const midia = x.tipo === 'video' ? `<video controls muted loop playsinline src="${esc(x.previa || x.url)}" poster="${esc(x.thumb || '')}"></video>`
      : x.tipo === 'audio' ? `<audio controls src="${esc(x.url)}"></audio>` : `<img src="${esc(x.thumb || x.url)}" referrerpolicy="no-referrer" alt="">`;
    const baixando = B.baixando.has(x.id), feito = B.baixados.has(x.id);
    return `<aside class="bq-det">
      <div class="bq-midia">${midia}</div>
      <h4>${esc(x.titulo)}</h4>
      <dl class="facts">
        <dt>licença</dt><dd>${x.licencaUrl ? `<a href="${esc(x.licencaUrl)}" target="_blank" rel="noreferrer">${esc(x.licenca)}</a>` : esc(x.licenca)} ${selo(x)}</dd>
        ${x.autor ? `<dt>autor</dt><dd>${esc(x.autor)}</dd>` : ''}
        <dt>fonte</dt><dd>${esc(x.fonte)}${x.origem && x.origem !== x.fonte ? ' / ' + esc(x.origem) : ''}</dd>
        ${x.w ? `<dt>tamanho</dt><dd>${x.w}×${x.h}${x.dur ? ' · ' + fDur(x.dur) : ''}</dd>` : ''}
      </dl>
      ${x.atribuicao ? `<p class="bq-nota">Use com crédito na legenda: “${esc(x.titulo)}${x.autor ? ', por ' + esc(x.autor) : ''} (${esc(x.licenca)})”. Fica salvo em CREDITOS.md.</p>` : '<p class="bq-nota">Pode usar sem dar crédito. O Estúdio guarda a origem mesmo assim.</p>'}
      <div class="btns">
        <button class="btn primary" data-bq-baixar="${esc(x.id)}" ${baixando || feito ? 'disabled' : ''}>${feito ? '✓ Adicionado' : baixando ? 'Baixando…' : B.projeto ? 'Baixar para a peça' : 'Adicionar ao vídeo'}</button>
        ${x.pagina ? `<a class="btn ghost" href="${esc(x.pagina)}" target="_blank" rel="noreferrer">Página original</a>` : ''}
      </div>
    </aside>`;
  }

  function chavesHTML() {
    return `<div class="bq-chaves"><h5>Mais vídeos: chaves grátis</h5>
      <p>Openverse e Wikimedia funcionam sem nada. Pexels e Pixabay têm muito mais vídeo de stock e pedem uma chave gratuita de API: crie uma conta, copie a chave e cole aqui. Ela fica só neste computador, em estudio/config.json.</p>
      <label><span>Pexels ${B.chaves.pexels ? '✓' : ''}</span><input class="sel" type="password" id="bqPexels" placeholder="${B.chaves.pexels ? 'chave salva (cole outra para trocar)' : 'cole a chave'}"><a href="https://www.pexels.com/api/" target="_blank" rel="noreferrer">pegar chave</a></label>
      <label><span>Pixabay ${B.chaves.pixabay ? '✓' : ''}</span><input class="sel" type="password" id="bqPixabay" placeholder="${B.chaves.pixabay ? 'chave salva (cole outra para trocar)' : 'cole a chave'}"><a href="https://pixabay.com/api/docs/" target="_blank" rel="noreferrer">pegar chave</a></label>
      <button class="btn sm" data-bq="chaves">Salvar chaves</button></div>`;
  }

  async function baixarItem(id) {
    const x = B.res.find((r) => r.id === id);
    B.baixando.add(id); pintar();
    try {
      const r = await fetch('/api/baixar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ item: x, projeto: B.projeto || '' }) });
      const reg = await r.json();
      if (!r.ok) throw new Error(reg.erro);
      B.baixados.add(id);
      toast(`${reg.arquivo.split('/').pop()} adicionado${reg.atribuicao ? ' · lembre do crédito' : ''}`, 3500);
      B.aoBaixar?.(reg);
    } catch (e) { toast('Não consegui baixar: ' + e.message, 6000); }
    B.baixando.delete(id); pintar();
  }

  async function clique(e) {
    if (e.target.id === 'buscaWeb') return fechar();
    const b = e.target.closest('[data-bq],[data-bq-tipo],[data-bq-fonte],[data-bq-sel],[data-bq-baixar]');
    if (!b) return;
    const d = b.dataset;
    if (d.bqTipo) { B.tipo = d.bqTipo; B.q = document.getElementById('bqQ').value; procurar(); }
    else if (d.bqFonte) {
      if (d.falta) { B.sel = null; pintar(); document.getElementById(d.bqFonte === 'pexels' ? 'bqPexels' : 'bqPixabay')?.focus(); return; }
      B.fontes.has(d.bqFonte) ? B.fontes.delete(d.bqFonte) : B.fontes.add(d.bqFonte);
      guardar('buscaFontes', [...B.fontes]); B.q = document.getElementById('bqQ').value; procurar();
    }
    else if (d.bqSel) { B.sel = B.sel === d.bqSel ? null : d.bqSel; B.q = document.getElementById('bqQ').value; pintar(); }
    else if (d.bqBaixar) baixarItem(d.bqBaixar);
    else if (d.bq === 'buscar') { B.q = document.getElementById('bqQ').value; procurar(); }
    else if (d.bq === 'fechar') fechar();
    else if (d.bq === 'solivre') { B.soLivre = !B.soLivre; guardar('buscaSoLivre', B.soLivre); pintar(); }
    else if (d.bq === 'chaves') {
      const body = { pexels: document.getElementById('bqPexels').value, pixabay: document.getElementById('bqPixabay').value };
      if (!body.pexels) delete body.pexels; if (!body.pixabay) delete body.pixabay;
      B.chaves = await (await fetch('/api/config', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })).json();
      toast('Chaves salvas'); pintar();
    }
  }

  return { abrir, fechar };
})();
