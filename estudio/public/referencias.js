// Referências: reels públicos de outras contas e de hashtags (via Apify) — quem se destacou acima da própria mediana,
// e a IA dizendo o que está funcionando, com roteiros sugeridos que abrem no Criar roteiro. Rotas /api/ref/…
'use strict';

window.Referencias = (() => {
  let root = null, sel = null, conta = { conectado: false }, lista = { perfis: [], hashtags: [] }, ref = null, analises = [], aberta = null;
  let modoCom = false, com = { ranking: [], reels: [] }, anCom = [], abertaCom = null, buscaCom = null, analiseCom = null, filtroCom = { dono: '', reel: '', texto: '' }, ultimaBuscaCom = null, selCom = lembrar('ref.selCom', { n: 5, p: 30 }), fontePre = 'todas', visaoCom = lembrar('ref.visaoCom', 'repetidos');
  let projetos = [];
  // um projeto por ambiente: cada um com os seus perfis, hashtags, comentários e análises
  function barraProjetos() {
    const L = projetos.length ? projetos : Object.entries(C.ambientes).filter(([k]) => k !== 'kit').map(([id, a]) => ({ id, nome: a.nome, cor: a.cor }));
    return `<div class="rf-proj"><span class="lbl">Projeto</span>${L.map((p) => `<button class="rf-pj ${p.id === projetoRef() ? 'on' : ''}" data-rf-proj="${esc(p.id)}" title="Referências de ${esc(p.nome)}"><i style="--c:${esc(p.cor || 'var(--dim)')}"></i><span>${esc(p.nome)}</span>${p.perfis != null ? `<small>${p.perfis + p.hashtags}</small>` : ''}</button>`).join('')}</div>`;
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-rf-proj]');
    if (!b || S.view !== 'referencias') return;
    S.amb = b.dataset.rfProj; guardar('amb', S.amb); guardar('ref.projeto', S.amb);
    if (location.hash !== '#/referencias') location.hash = '#/referencias'; else render();
  });
  let fmtRef = lembrar('ref.formato', 'reels'), limiteRef = lembrar('ref.limites', { reels: 20, carrosseis: 12 });   // reels | carrosseis: o que a busca traz e a aba aberta no perfil/hashtag
  let erroConta = '', buscas = [], analise = null, ordem = lembrar('ref.ordem', ['views', -1]), modelo = lembrar('ref.modelo', 'opus');
  const api = async (rota, metodo = 'GET', corpo) => {
    const r = await fetch(rota.startsWith('/api/ref/') ? comProjeto(rota) : rota, { method: metodo, headers: corpo ? { 'Content-Type': 'application/json' } : {}, body: corpo ? JSON.stringify(corpo) : undefined });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.erro || `erro ${r.status}`);
    return j;
  };
  const n0 = (v) => (v == null ? '—' : Graf.compacto(v));
  const usd = (v) => (v == null ? '—' : 'US$ ' + v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
  const dataBR = (d) => (d ? d.split('-').reverse().join('/') : '—');
  const OBJ = { saves: 'salvamentos', shares: 'compartilhamentos', comments: 'comentários', follows: 'seguidores' };

  async function montar(r, param) {
    root = r;
    guardar('ref.projeto', projetoRef());
    topo('Referências', `projeto ${C.ambientes[projetoRef()]?.nome || projetoRef()} · reels públicos de outras contas e hashtags`);
    api('/api/ref/projetos').then((l) => { projetos = l; if (S.view === 'referencias' && root.querySelector('.rf-proj')) root.querySelector('.rf-proj').outerHTML = barraProjetos(); }).catch(() => {});
    root.innerHTML = '<div class="empty"><i class="gira"></i> carregando…</div>';
    modoCom = param === 'comentarios';
    const [tipo, nome] = String(param || '').split(':');
    sel = !modoCom && nome && (tipo === 'perfil' || tipo === 'hashtag') ? { tipo, nome } : null;
    try {
      [conta, lista, analises] = await Promise.all([api('/api/ref/status'), api('/api/ref/lista'), api('/api/ref/analises')]);
      ref = sel ? await api(`/api/ref/${sel.tipo}/${encodeURIComponent(sel.nome)}`).catch(() => null) : null;
      if (modoCom) { [com, anCom] = await Promise.all([api(rotaCom()), api('/api/ref/comentarios/analises')]); abertaCom ||= anCom[0] || null; }
    } catch (e) { root.innerHTML = `<div class="empty">${esc(e.message)}</div>`; return; }
    aberta ||= analises[0] || null;
    if (S.view === 'referencias') desenhar();
  }

  function desenhar() {
    if (!root || S.view !== 'referencias') return;
    const y = root.querySelector('.rf-main')?.scrollTop;
    root.innerHTML = `<div class="rf">
      <aside class="rf-lista">
        ${barraProjetos()}
        <a class="rf-item ${modoCom ? 'on' : ''}" href="#/referencias/comentarios"><b>💬 Comentários</b><small>os mais curtidos dos reels lidos</small></a>
        <h6>Perfis</h6>
        ${lista.perfis.length ? lista.perfis.map((p) => `<a class="rf-item ${sel?.tipo === 'perfil' && sel.nome === p.username ? 'on' : ''}" href="#/referencias/perfil:${esc(p.username)}"><b>@${esc(p.username)}</b><small>${n0(p.seguidores)} seguidores · ${p.reels ? `mediana ${n0(p.medianaViews)} views` : 'sem reels'}${p.carrosseis ? ` · ${p.carrosseis} carrosséis` : ''}</small></a>`).join('') : '<p class="ed-dica">Nenhum perfil ainda.</p>'}
        <h6>Hashtags</h6>
        ${lista.hashtags.length ? lista.hashtags.map((h) => `<a class="rf-item ${sel?.tipo === 'hashtag' && sel.nome === h.tag ? 'on' : ''}" href="#/referencias/hashtag:${esc(h.tag)}"><b>#${esc(h.tag)}</b><small>${h.reels} reels${h.reels ? ` · mediana ${n0(h.medianaViews)} views` : ''}${h.carrosseis ? ` · ${h.carrosseis} carrosséis` : ''}</small></a>`).join('') : '<p class="ed-dica">Nenhuma hashtag ainda.</p>'}
      </aside>
      <section class="rf-main">
        ${cartaoApify()}
        ${conta.conectado ? barraBusca() : ''}
        ${modoCom ? vistaComentarios() : sel ? (ref ? (sel.tipo === 'perfil' ? vistaPerfil() : vistaHashtag()) : '<div class="empty">Referência não encontrada.</div>') : vistaGeral()}
      </section>
    </div>`;
    if (y != null) root.querySelector('.rf-main').scrollTop = y;
  }

  function cartaoApify() {
    if (conta.conectado) {
      const pct = conta.limiteMes ? Math.min(100, Math.round((conta.usoMes / conta.limiteMes) * 100)) : null;
      return `<div class="an-ig on rf-conta"><div class="an-ig-t"><b>Apify conectado${conta.usuario ? ` · ${esc(conta.usuario)}` : ''}</b>
        <small>uso do mês: ${usd(conta.usoMes)} de ${usd(conta.limiteMes)}${pct != null ? ` (${pct}%)` : ''} · cerca de US$ 0,05 por perfil de 20 reels · buscas repetidas em 12 h saem do cache, sem custo</small></div>
        <div class="btns"><button class="btn sm ghost" data-rf="uso">Atualizar uso</button><button class="btn sm ghost" data-rf="desconectar">Desconectar</button></div></div>`;
    }
    return `<div class="an-ig rf-conta"><div class="an-ig-t"><b>Conectar o Apify</b><small>Ele lê os números públicos dos reels de qualquer conta pública e dos reels em alta numa hashtag. O plano grátis dá US$ 5 por mês (cerca de 1.900 reels).</small></div>
      <ol class="an-guia">
        <li>Crie uma conta grátis em <a href="https://console.apify.com/sign-up" target="_blank" rel="noopener">console.apify.com</a> (dá para entrar com Google ou GitHub).</li>
        <li>No menu: <b>Settings → API &amp; Integrations</b> e copie o <b>Personal API token</b>.</li>
        <li>Cole aqui. A chave fica só neste computador, fora das pastas do Estúdio.</li>
      </ol>
      <div class="an-token"><input type="password" data-rf-token placeholder="cole a chave (começa com apify_api_)" autocomplete="off"><button class="btn sm primary" data-rf="conectar">Conectar</button></div>
      ${erroConta ? `<p class="an-aviso">Não conectou: ${esc(erroConta)}${/not valid|not found/i.test(erroConta) ? ' — confira se copiou pelo ícone de copiar (e não os asteriscos) e se a chave não foi apagada no Apify.' : ''}</p>` : ''}</div>`;
  }

  function barraBusca() {
    return `<div class="rf-busca">
      <input data-rf-alvo placeholder="@perfil, link do perfil ou #hashtag" autocomplete="off">
      <span class="ia-prov" role="group" aria-label="O que trazer">${[['reels', 'Reels'], ['carrosseis', 'Carrosséis']].map(([k, l]) => `<button type="button" class="${fmtRef === k ? 'on' : ''}" aria-pressed="${fmtRef === k}" data-rf="fmt" data-v="${k}">${l}</button>`).join('')}</span>
      ${seletorQtd()}
      <button class="btn primary sm" data-rf="buscar">Buscar</button>
      <small data-rf-custo>${custoBusca()}</small>
    </div>
    ${buscas.length ? `<div class="rf-buscas">${buscas.map((b) => `<span class="chip ${b.estado}">${b.tipo === 'perfil' ? '@' : '#'}${esc(b.nome)}${b.formato === 'carrosseis' ? ' · carrosséis' : ''} · ${b.estado === 'rodando' ? `<i class="gira"></i>${Math.round((Date.now() - b.inicio) / 1000)} s` : b.estado === 'pronto' ? (b.doCache ? 'do cache' : `${b.formato === 'carrosseis' ? `${b.carrosseis} carrosséis` : `${b.reels} reels`} · ≈ ${usd(b.custoEstimado)}`) : 'erro: ' + esc(b.erro || '')}</span>`).join('')}</div>` : ''}`;
  }
  // quantos trazer: opções e escolha separadas para reels e carrosséis
  const QTDS = { reels: [10, 20, 30, 50], carrosseis: [6, 12, 20, 30] }, PADRAO = { reels: 20, carrosseis: 12 };
  const qtd = () => (QTDS[fmtRef].includes(limiteRef[fmtRef]) ? limiteRef[fmtRef] : PADRAO[fmtRef]);
  const seletorQtd = () => `<select data-rf-limite title="Quantos ${fmtRef === 'carrosseis' ? 'carrosséis' : 'reels'} trazer" aria-label="Quantos ${fmtRef === 'carrosseis' ? 'carrosséis' : 'reels'} trazer">${QTDS[fmtRef].map((n) => `<option ${n === qtd() ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
  // carrossel: o ator de posts traz tudo misturado e cobra por post lido (pede o dobro para sobrar carrossel)
  function custoBusca() {
    const n = qtd();
    return fmtRef === 'carrosseis' ? `até ${n} carrosséis (lê ${n * 2} posts) ≈ US$ ${((n * 2 + 1) * 0.0026).toFixed(2).replace('.', ',')}` : `${n} reels ≈ US$ ${((n + 1) * 0.0026).toFixed(2).replace('.', ',')}`;
  }
  // abas Reels | Carrosséis dentro de um perfil/hashtag, e a grade de carrosséis
  const abasFormato = () => `<div class="chips rf-abas">${[['reels', 'Reels', ref.reels.length], ['carrosseis', 'Carrosséis', ref.carrosseis?.length || 0]].map(([k, l, n]) => `<button class="chip ${fmtRef === k ? 'on' : ''}" data-rf="fmt" data-v="${k}">${l} <small>${n}</small></button>`).join('')}</div>`;
  function gradeCarrosseis(comDono) {
    const L = ref.carrosseis || [];
    const barra = `<div class="rf-busca rf-busca-car"><span class="lbl">Trazer</span>${seletorQtd()}<span class="lbl">carrosséis</span><button class="btn sm ${L.length ? '' : 'primary'}" data-rf="buscar-car" ${L.length ? 'data-forcar="1"' : ''}>${L.length ? 'Buscar de novo' : 'Buscar carrosséis'}</button><small data-rf-custo>${custoBusca()}</small></div>`;
    if (!L.length) return `<p class="ed-dica">Nenhum carrossel trazido ainda.</p>${barra}`;
    const R = [...L].sort((a, b) => (b.vezesMediana ?? -1) - (a.vezesMediana ?? -1) || (b.curtidas ?? -1) - (a.curtidas ?? -1));
    return `<h3 class="rt-h">Carrosséis <small>${L.length} · atualizado ${new Date(ref.carrosseisEm).toLocaleString('pt-BR')} · mediana ${n0(ref.medianaCurtidas)} curtidas · em destaque: 2× a mediana ou mais</small></h3>
      ${barra}
      <div class="rf-car">${R.map((c) => `<article class="${(c.vezesMediana ?? 0) >= 2 ? 'hl' : ''}">
        <a class="rf-car-capa" href="${esc(c.url)}" target="_blank" rel="noopener" title="${esc(c.legenda)}"><img src="${esc(c.capa)}" loading="lazy" alt="" referrerpolicy="no-referrer"><small>${c.slides.length} slides</small></a>
        <b>${esc(c.gancho || '(sem legenda)')}</b>
        <p class="vi-meta">${comDono ? `@${esc(c.dono)} · ` : ''}${dataBR(c.data)} · ${n0(c.curtidas)} curtidas${c.vezesMediana != null ? ` · ${c.vezesMediana.toLocaleString('pt-BR')}×` : ''}</p>
        <button class="lnk rf-vi" data-rf="analisar-carrossel" data-url="${esc(c.url)}" title="Estrutura e roteiro slide a slide">▶ analisar carrossel</button></article>`).join('')}</div>`;
  }

  function vistaGeral() {
    const total = lista.perfis.reduce((s, p) => s + p.reels, 0) + lista.hashtags.reduce((s, h) => s + h.reels, 0);
    const A = aberta;
    return `${!lista.perfis.length && !lista.hashtags.length ? `<div class="empty rf-vazio">Adicione 3 a 5 perfis que você admira (ou concorrentes) e 1 ou 2 hashtags do seu nicho, como #motiondesign ou #creativecoding.</div>` : ''}
      <div class="an-graf rf-analise">
        <div class="an-ahead"><h3 class="rt-h">O que está funcionando <small>${total} reels de referência</small></h3>
          ${analise ? `<div class="rt-pensa"><i class="gira"></i><span>A IA está cruzando os reels…</span><small data-rf-rel>${Math.round((Date.now() - analise.inicio) / 1000)} s</small></div>`
            : `<button class="btn primary sm" data-rf="analisar" ${total < 6 ? 'disabled' : ''}>${total < 6 ? `Faltam ${6 - total} reels` : 'Analisar agora'}</button>
              ${seletorIA([['opus', 'Opus (melhor)'], ['sonnet', 'Sonnet (rápido)']], modelo, 'data-rf-modelo')}`}
        </div>
        ${analises.length > 1 ? `<div class="chips">${analises.map((a) => `<button class="chip ${A?.id === a.id ? 'on' : ''}" data-rf="abrir-analise" data-id="${esc(a.id)}">${new Date(a.criadoEm).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</button>`).join('')}</div>` : ''}
        ${A ? `<p class="an-resumo">${esc(A.resumo)}</p>
          <h4>Padrões que se repetem</h4>${A.padroes.length ? A.padroes.map((x) => `<div class="an-item ok"><b>${esc(x.padrao)}</b><div class="chips">${x.evidencia.map((e) => `<a class="chip" href="${esc(e.url)}" target="_blank" rel="noopener">${esc(e.numero)}</a>`).join('')}</div></div>`).join('') : '<p class="ed-dica">Nenhum padrão apareceu em 2 ou mais reels.</p>'}
          <h4>Ganchos que funcionaram, como molde para você</h4>${A.ganchos.map((g) => `<div class="an-item"><small>${esc(g.formula)} · <a href="${esc(g.url)}" target="_blank" rel="noopener">original</a>: “${esc(g.original)}”</small><b>${esc(g.molde)}</b></div>`).join('')}
          ${A.evitar?.length ? `<h4>Evitar</h4><ul class="an-lim">${A.evitar.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
          <h4>Roteiros sugeridos</h4><div class="rt-ganchos">${A.sugestoes.map((s, i) => `<div class="rt-gcard"><div class="rt-gtop"><span class="chip">${esc(s.formula)}</span><small>${esc(s.formato)} · ${esc(OBJ[s.objetivo] || s.objetivo)}</small></div><blockquote>${esc(s.assunto)}</blockquote><p>${esc(s.porque)}</p><button class="btn primary sm" data-rf="roteiro" data-i="${i}">${ico('roteiro')}Criar roteiro</button></div>`).join('')}</div>
          ${A.limites?.length ? `<h4>Limites destes dados</h4><ul class="an-lim">${A.limites.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>` : ''}
          <small class="nada">${esc(A.modelo)} · ${A.reels} reels · ${new Date(A.criadoEm).toLocaleString('pt-BR')}</small>`
        : `<p class="ed-dica">A IA compara cada reel com a mediana do próprio perfil (ou hashtag), acha os padrões dos que se destacaram (gancho, duração, tema, música) e propõe 3 roteiros no seu tom.</p>`}
      </div>`;
  }

  function tabela(reels, comDono) {
    const [col, dir] = ordem;
    const R = [...reels].sort((a, b) => { const x = a[col], y = b[col]; if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1; return (x > y ? 1 : x < y ? -1 : 0) * dir; });
    const th = (k, l) => `<th data-rf="ordem" data-col="${k}" class="${col === k ? 'on' : ''}">${esc(l)}${col === k ? (dir > 0 ? ' ↑' : ' ↓') : ''}</th>`;
    return `<div class="an-tab"><table><thead><tr>${th('data', 'Data')}${comDono ? th('dono', 'Conta') : ''}<th>Gancho (1ª linha da legenda)</th>${th('views', 'Views')}${th('vezesMediana', '× mediana')}${th('curtidas', 'Curtidas')}${th('comentarios', 'Coment.')}${th('duracao', 'Duração')}</tr></thead>
      <tbody>${R.map((r) => `<tr class="${(r.vezesMediana ?? 0) >= 2 ? 'hl' : ''}"><td>${dataBR(r.data)}</td>${comDono ? `<td>@${esc(r.dono)}</td>` : ''}
        <td class="rf-gancho"><a href="${esc(r.url)}" target="_blank" rel="noopener" title="${esc(r.legenda)}">${esc(r.gancho || '(sem legenda)')}</a>${r.musica ? `<small>♪ ${esc(r.musica)}</small>` : ''}<button class="lnk rf-vi" data-rf="analisar-video" data-url="${esc(r.url)}" title="Transcrever e ver cena por cena">▶ analisar vídeo</button></td>
        <td class="n">${n0(r.views)}</td><td class="n">${r.vezesMediana != null ? r.vezesMediana.toLocaleString('pt-BR') + '×' : '—'}</td><td class="n">${n0(r.curtidas)}</td><td class="n">${n0(r.comentarios)}</td><td class="n">${r.duracao != null ? Math.round(r.duracao) + ' s' : '—'}</td></tr>`).join('')}</tbody></table></div>`;
  }

  function vistaPerfil() {
    const P = ref.perfil, R = ref.reels;
    const destaque = R.filter((r) => (r.vezesMediana ?? 0) >= 2).length;
    const porData = [...R].sort((a, b) => a.data.localeCompare(b.data));
    return `<div class="rf-topo"><div><h2>@${esc(P.username)} ${P.verificado ? '<span class="chip">verificado</span>' : ''}</h2><small>${esc(P.nome)}${P.categoria ? ' · ' + esc(P.categoria) : ''}${P.profissional ? ' · conta profissional' : ''}</small>${P.bio ? `<p class="an-det-leg">${esc(P.bio)}</p>` : ''}</div>
        <div class="btns"><a class="btn sm" href="https://www.instagram.com/${esc(P.username)}/" target="_blank" rel="noopener">Abrir no Instagram</a><button class="btn sm" data-rf="ir-comentarios">💬 Comentários</button><button class="btn sm ghost" data-rf="atualizar">Buscar de novo</button><button class="btn sm ghost lixo" data-rf="excluir" title="Remover das referências">${ico('lixeira')}</button></div></div>
      <div class="an-cards">
        <div class="an-card"><span class="lbl">Seguidores</span><b>${n0(P.seguidores)}</b><small>${n0(P.posts)} posts</small></div>
        <div class="an-card"><span class="lbl">Mediana de views</span><b>${n0(ref.medianaViews)}</b><small>nos ${R.length} reels lidos</small></div>
        <div class="an-card"><span class="lbl">Views / seguidor</span><b>${ref.medianaViews && P.seguidores ? (ref.medianaViews / P.seguidores).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) : '—'}</b><small>mediana · quanto alcança além da base</small></div>
        <div class="an-card"><span class="lbl">Acima de 2× a mediana</span><b>${destaque}</b><small>reels que se destacaram</small></div>
      </div>
      <div class="an-lado">
        <div class="an-graf"><h3 class="rt-h">Views por reel <small>em destaque: 2× a mediana ou mais</small></h3>
          ${Graf.colunas(porData.map((r) => ({ rotulo: `${dataBR(r.data)} · ${r.gancho.slice(0, 60)}`, curto: r.data.slice(5).split('-').reverse().join('/'), valor: r.views, destaque: (r.vezesMediana ?? 0) >= 2 })), { largura: 460, altura: 180 })}</div>
        <div class="an-graf"><h3 class="rt-h">Duração × views <small>cada barra é um reel, do mais curto ao mais longo</small></h3>
          ${Graf.colunas([...R].filter((r) => r.duracao != null).sort((a, b) => a.duracao - b.duracao).map((r) => ({ rotulo: `${Math.round(r.duracao)} s · ${n0(r.views)} views`, curto: Math.round(r.duracao) + 's', valor: r.views, destaque: (r.vezesMediana ?? 0) >= 2 })), { largura: 460, altura: 180 })}</div>
      </div>
      ${abasFormato()}
      ${fmtRef === 'carrosseis' ? gradeCarrosseis(false) : R.length ? `<h3 class="rt-h">Reels <small>atualizado ${new Date(ref.atualizadoEm).toLocaleString('pt-BR')} · clique no gancho para abrir</small></h3>
      ${tabela(R, false)}` : `<p class="ed-dica">Nenhum reel trazido ainda. <button class="btn sm primary" data-rf="atualizar">Buscar reels</button></p>`}`;
  }

  function vistaHashtag() {
    const R = ref.reels;
    return `<div class="rf-topo"><div><h2>#${esc(ref.tag)}</h2><small>${R.length} reels em alta · ${new Set(R.map((r) => r.dono)).size} contas</small></div>
        <div class="btns"><a class="btn sm" href="https://www.instagram.com/explore/tags/${esc(ref.tag)}/" target="_blank" rel="noopener">Abrir no Instagram</a><button class="btn sm" data-rf="ir-comentarios">💬 Comentários</button><button class="btn sm ghost" data-rf="atualizar">Buscar de novo</button><button class="btn sm ghost lixo" data-rf="excluir">${ico('lixeira')}</button></div></div>
      <div class="an-lado">
        <div class="an-graf"><h3 class="rt-h">Os 10 com mais views</h3>${Graf.barras(R.slice(0, 10).map((r) => ({ rotulo: '@' + r.dono.slice(0, 18), valor: r.views, nota: r.gancho.slice(0, 80) })), { largura: 460 })}</div>
        <div class="an-graf"><h3 class="rt-h">Duração dos que mais performaram</h3>${Graf.barras(R.slice(0, 10).filter((r) => r.duracao != null).map((r) => ({ rotulo: '@' + r.dono.slice(0, 18), valor: r.duracao, nota: n0(r.views) + ' views' })), { largura: 460, fmt: (v) => Math.round(v) + ' s' })}</div>
      </div>
      ${abasFormato()}
      ${fmtRef === 'carrosseis' ? gradeCarrosseis(true) : R.length ? `<h3 class="rt-h">Reels <small>atualizado ${new Date(ref.atualizadoEm).toLocaleString('pt-BR')}</small></h3>
      ${tabela(R, true)}` : `<p class="ed-dica">Nenhum reel trazido ainda. <button class="btn sm primary" data-rf="atualizar">Buscar reels</button></p>`}`;
  }

  // ── comentários: recorte por perfil e/ou post ──
  const rotaCom = () => { const q = new URLSearchParams(); if (filtroCom.dono) q.set('dono', filtroCom.dono); if (filtroCom.reel) q.set('reel', filtroCom.reel); return '/api/ref/comentarios' + (q.size ? '?' + q : ''); };
  async function recarregarCom() { try { com = await api(rotaCom()); } catch (e) { toast(e.message); } desenhar(); }
  const donosCom = () => [...new Set(com.reels.map((r) => r.dono).filter(Boolean))].sort();
  // ── comentários mais curtidos ──
  const fontes = () => [['todas', 'Todas as referências'], ...lista.perfis.map((p) => ['perfil:' + p.username, '@' + p.username]), ...lista.hashtags.map((h) => ['hashtag:' + h.tag, '#' + h.tag])];
  function vistaComentarios() {
    const R = com.ranking.filter((c) => !filtroCom.texto || c.texto.toLowerCase().includes(filtroCom.texto.toLowerCase()));
    const reelSel = com.reels.find((r) => r.codigo === filtroCom.reel);
    const recorte = filtroCom.dono || filtroCom.reel ? `${filtroCom.dono ? '@' + filtroCom.dono : ''}${filtroCom.reel ? ` · post “${(reelSel?.gancho || filtroCom.reel).slice(0, 40)}”` : ''}` : '';
    const A = abertaCom;
    const custo = (n, p) => (n * p * 0.004).toFixed(2).replace('.', ',');
    return `<div class="rf-topo"><div><h2>Comentários</h2><small>os mais curtidos dos reels de referência · curtida num comentário = gente concordando</small></div></div>
      ${conta.conectado ? `<div class="an-graf rf-com-busca">
        <div class="rf-busca">
          <select data-rfc="fonte">${fontes().map(([v, l]) => `<option value="${esc(v)}" ${fontePre === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>
          <select data-rfc="reels" title="Quantos reels (os que mais se destacaram)">${[3, 5, 10].map((n) => `<option value="${n}" ${n === selCom.n ? 'selected' : ''}>${n} reels em destaque</option>`).join('')}</select>
          <select data-rfc="por" title="Comentários por reel">${[30, 50, 100].map((n) => `<option value="${n}" ${n === selCom.p ? 'selected' : ''}>${n} comentários por reel</option>`).join('')}</select>
          <button class="btn primary sm" data-rf="buscar-com" ${buscaCom ? 'disabled' : ''}>Buscar comentários</button>
          <small data-rfc-custo>≈ US$ ${custo(selCom.n, selCom.p)}</small>
        </div>
        ${!buscaCom && ultimaBuscaCom ? `<div class="rf-resultado ${ultimaBuscaCom.avisos?.length ? 'aviso' : ''}">
          <b>${ultimaBuscaCom.erro ? 'A busca falhou' : 'Busca concluída'} · ${esc(ultimaBuscaCom.rotulo)}</b>
          <small>${ultimaBuscaCom.erro ? esc(ultimaBuscaCom.erro) : `${ultimaBuscaCom.reels} reels · ${ultimaBuscaCom.buscados} lidos agora (${ultimaBuscaCom.comentarios} comentários)${ultimaBuscaCom.doCache ? ` · ${ultimaBuscaCom.doCache} já estavam lidos (cache de 12 h)` : ''} · ${new Date(ultimaBuscaCom.em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`}</small>
          ${(ultimaBuscaCom.avisos || []).map((a) => `<small class="err">⚠ <a href="${esc(a.url)}" target="_blank" rel="noopener">${esc(a.codigo)}</a>: ${esc(a.erro)}</small>`).join('')}
        </div>` : ''}
        ${buscaCom ? `<div class="rt-pensa"><i class="gira"></i><span>Lendo comentários de ${buscaCom.reels} reels…</span><small data-rfc-rel>${Math.round((Date.now() - buscaCom.inicio) / 1000)} s</small></div>` : ''}
      </div>` : '<p class="ed-dica">Conecte o Apify acima para buscar comentários.</p>'}
      ${com.reels.length ? '' : '<!-- sem reels -->'}<div class="rf-busca rf-filtros" ${com.reels.length ? '' : 'hidden'}>
        <select data-rfc="filtro-dono" title="Perfil"><option value="">Todos os perfis</option>${donosCom().map((d) => `<option value="${esc(d)}" ${filtroCom.dono === d ? 'selected' : ''}>@${esc(d)}</option>`).join('')}</select>
        <select data-rfc="filtro-reel" title="Post"><option value="">Todos os posts${filtroCom.dono ? ' de @' + esc(filtroCom.dono) : ''}</option>${com.reels.filter((r) => !filtroCom.dono || r.dono === filtroCom.dono).map((r) => `<option value="${esc(r.codigo)}" ${filtroCom.reel === r.codigo ? 'selected' : ''}>@${esc(r.dono || '?')} · ${esc((r.gancho || r.codigo).slice(0, 40))} (${r.lidos})</option>`).join('')}</select>
        <input data-rfc="filtro-texto" placeholder="filtrar por palavra…" value="${esc(filtroCom.texto)}">
        <small>${visaoCom === 'repetidos' ? (com.grupos || []).length + ' grupos' : R.length + ' comentários'}</small>
        ${recorte || filtroCom.texto ? '<button class="btn sm ghost" data-rf="limpar-filtro">Limpar filtros</button>' : ''}
      </div>
      ${recorte ? `<p class="rf-recorte">Mostrando só ${esc(recorte)}: gráfico, palavras, CTAs e listas abaixo valem para este recorte.</p>` : ''}
      ${com.ranking.length || filtroCom.dono || filtroCom.reel ? `<div class="an-lado">
        ${visaoCom === 'repetidos'
          ? `<div class="an-graf"><h3 class="rt-h">O que mais se repete <small>comentários iguais ou quase iguais</small></h3>${Graf.barras((com.grupos || []).slice(0, 10).map((g) => ({ rotulo: g.texto.replace(/\s+/g, ' ').slice(0, 22) + (g.texto.length > 22 ? '…' : ''), valor: g.vezes, nota: `${g.vezes}× em ${g.reels} reel(s): “${g.texto.slice(0, 120)}”` })), { largura: 460, fmt: (v) => v + '×' })}</div>`
          : `<div class="an-graf"><h3 class="rt-h">Os 10 comentários mais curtidos <small>curtidas reais</small></h3>${!com.ranking.some((c) => c.curtidas != null) ? '<p class="ed-dica">Nenhuma curtida visível neste recorte: estes comentários foram lidos antes da troca de ator. Clique em “Buscar comentários” para esta fonte de novo e as curtidas reais aparecem.</p>' : ''}${Graf.barras(com.ranking.filter((c) => c.curtidas != null).slice(0, 10).map((c) => ({ rotulo: c.texto.replace(/\s+/g, ' ').slice(0, 22) + (c.texto.length > 22 ? '…' : ''), valor: c.curtidas, nota: `@${c.reel.dono}: “${c.texto.slice(0, 140)}”` })), { largura: 460 })}</div>`}
        <div class="an-graf"><h3 class="rt-h">Reels lidos <small>${com.reels.filter((r) => !filtroCom.dono || r.dono === filtroCom.dono).length}${filtroCom.dono ? ' de @' + esc(filtroCom.dono) : ''}</small></h3>
          <table class="an-conf-t rf-com-reels">${com.reels.filter((r) => !filtroCom.dono || r.dono === filtroCom.dono).map((r) => `<tr><td><a href="${esc(r.url)}" target="_blank" rel="noopener">@${esc(r.dono || '?')}</a><small>${esc((r.gancho || '').slice(0, 50))}</small></td><td class="n">${r.lidos}<small>coment.</small></td><td class="n">${n0(r.curtidasSomadas)}<small>curtidas</small></td><td><button class="x" data-rf="filtrar-reel" data-codigo="${esc(r.codigo)}" title="Ver só deste reel">⌕</button></td></tr>`).join('')}</table></div>
      </div>
      <div class="chips rf-abas"><button class="chip ${visaoCom === 'repetidos' ? 'on' : ''}" data-rf="visao-com" data-v="repetidos">Mais repetidos</button><button class="chip ${visaoCom === 'curtidos' ? 'on' : ''}" data-rf="visao-com" data-v="curtidos">Mais curtidos</button></div>
      ${(com.ctas || []).length ? `<div class="an-item ok"><b>Palavras de CTA detectadas</b><small>${com.ctas.map((c) => `<a href="${esc(c.url || '')}" target="_blank" rel="noopener">@${esc(c.dono || '?')}</a>: “${esc(c.palavra)}” é ${c.pct}% dos comentários lidos (${c.vezes}×)`).join(' · ')} — o “comenta X” funcionou ali.</small></div>` : ''}
      ${(com.palavras || []).length ? `<div class="rf-palavras"><span class="lbl">Palavras que o público mais usa</span><div class="chips">${com.palavras.slice(0, 30).map((p) => `<button class="chip" data-rf="palavra" data-p="${esc(p.palavra)}">${esc(p.palavra)} <small>${p.vezes}</small></button>`).join('')}</div></div>` : ''}
      ${visaoCom === 'repetidos' ? `<div class="rf-coms">${(com.grupos || []).filter((g) => !filtroCom.texto || g.chave.includes(filtroCom.texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''))).slice(0, 120).map((g) => `<div class="rf-com"><div class="rf-com-n"><b>${g.vezes}×</b><small>${g.reels} reel${g.reels > 1 ? 's' : ''}</small>${g.curtidas ? `<small>♥ ${n0(g.curtidas)}</small>` : ''}</div>
        <div class="rf-com-t"><p>${esc(g.texto)}</p><small>${g.exemplos.map((e) => `<a href="${esc(e.url)}" target="_blank" rel="noopener">“${esc(e.texto.slice(0, 50))}”</a>`).join(' · ')}</small></div></div>`).join('')}</div>` : ''}
      <div class="rf-coms" ${visaoCom === 'repetidos' ? 'hidden' : ''}>${R.slice(0, 120).map((c) => `<div class="rf-com"><div class="rf-com-n"><b>${c.curtidas == null ? '<span title="o Instagram esconde as curtidas dos comentários recentes sem login">♥ —</span>' : '♥ ' + n0(c.curtidas)}</b>${c.principal ? '<small>principal</small>' : ''}${c.respostas ? `<small>↩ ${c.respostas}</small>` : ''}</div>
        <div class="rf-com-t"><p>${esc(c.texto)}</p><small>@${esc(c.autor)} · ${dataBR(c.data)} · em <a href="${esc(c.reel.url)}" target="_blank" rel="noopener">@${esc(c.reel.dono || '?')}${c.reel.gancho ? ': ' + esc(c.reel.gancho.slice(0, 60)) : ''}</a></small></div></div>`).join('')}</div>`
      : '<div class="empty rf-vazio">Ainda não há comentários. Escolha a fonte e clique em “Buscar comentários”.</div>'}
      <div class="an-graf rf-analise">
        <div class="an-ahead"><h3 class="rt-h">O que o público está dizendo <small>${com.ranking.length} comentários</small></h3>
          ${analiseCom ? `<div class="rt-pensa"><i class="gira"></i><span>A IA está lendo os comentários…</span><small data-rfc-arel>${Math.round((Date.now() - analiseCom.inicio) / 1000)} s</small></div>`
            : `<button class="btn primary sm" data-rf="analisar-com" ${com.ranking.length < 20 ? 'disabled' : ''}>${com.ranking.length < 20 ? `Faltam ${20 - com.ranking.length} comentários${filtroCom.dono || filtroCom.reel ? ' neste recorte' : ''}` : (filtroCom.dono || filtroCom.reel ? 'Analisar este recorte' : 'Analisar agora')}</button>`}
        </div>
        ${anCom.length > 1 ? `<div class="chips">${anCom.map((a) => `<button class="chip ${A?.id === a.id ? 'on' : ''}" data-rf="abrir-anc" data-id="${esc(a.id)}">${new Date(a.criadoEm).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</button>`).join('')}</div>` : ''}
        ${A ? `<p class="an-resumo">${esc(A.resumo)}</p>
          ${A.perguntas?.length ? `<h4>Perguntas que se repetem <small>ótimas pautas</small></h4>${A.perguntas.map((x) => `<div class="an-item ok"><b>${esc(x.pergunta)}</b><small>${x.vezes}× · ${x.exemplos.slice(0, 3).map((e) => `<a href="${esc(e.url)}" target="_blank" rel="noopener">“${esc(e.texto.slice(0, 70))}” (♥ ${n0(e.curtidas)})</a>`).join(' · ')}</small></div>`).join('')}` : ''}
          ${A.temas?.length ? `<h4>Temas</h4>${A.temas.map((x) => `<div class="an-item"><b>${esc(x.tema)}</b><small>${esc(x.peso)} · ${x.exemplos.slice(0, 2).map((e) => `“${esc(e.texto.slice(0, 80))}”`).join(' · ')}</small></div>`).join('')}` : ''}
          <div class="an-duas">
            ${A.elogios?.length ? `<div><h4>Elogios</h4>${A.elogios.map((x) => `<div class="an-item"><b>${esc(x.o_que)}</b></div>`).join('')}</div>` : ''}
            ${A.objecoes?.length ? `<div><h4>Objeções e críticas</h4>${A.objecoes.map((x) => `<div class="an-item"><b>${esc(x.o_que)}</b></div>`).join('')}</div>` : ''}
          </div>
          ${A.palavras?.length ? `<h4>Como o público fala</h4><div class="chips">${A.palavras.map((p) => `<span class="chip">${esc(p)}</span>`).join('')}</div>` : ''}
          ${A.ctas?.length ? `<h4>CTAs que fizeram comentar</h4><ul class="an-lim">${A.ctas.map((x) => `<li><b>${esc(x.cta)}</b> — ${esc(x.efeito)}</li>`).join('')}</ul>` : ''}
          <h4>Roteiros que respondem ao público</h4><div class="rt-ganchos">${A.sugestoes.map((x, i) => `<div class="rt-gcard"><div class="rt-gtop"><span class="chip">${esc(x.formula)}</span><small>${esc(x.formato)} · ${esc(OBJ[x.objetivo] || x.objetivo)}</small></div><blockquote>${esc(x.assunto)}</blockquote><p>${esc(x.porque)}</p><button class="btn primary sm" data-rf="roteiro-com" data-i="${i}">${ico('roteiro')}Criar roteiro</button></div>`).join('')}</div>
          ${A.limites?.length ? `<h4>Limites</h4><ul class="an-lim">${A.limites.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>` : ''}
          <small class="nada">${A.filtro?.dono || A.filtro?.reel ? `recorte: ${A.filtro.dono ? '@' + esc(A.filtro.dono) : ''}${A.filtro.reel ? ' · post ' + esc(A.filtro.reel) : ''} · ` : 'todos os perfis · '}${esc(A.modelo)} · ${A.comentarios} comentários · ${new Date(A.criadoEm).toLocaleString('pt-BR')}</small>`
        : '<p class="ed-dica">A IA agrupa o que o público pergunta, elogia e critica nos comentários mais curtidos, anota como ele fala e propõe 3 roteiros que respondem a isso.</p>'}
      </div>`;
  }
  async function buscarCom() {
    if (buscaCom) return;
    const fonte = root.querySelector('[data-rfc="fonte"]').value, n = Number(root.querySelector('[data-rfc="reels"]').value), por = Number(root.querySelector('[data-rfc="por"]').value);
    fontePre = fonte;
    const alvos = fonte === 'todas' ? [...lista.perfis.map((p) => ['perfil', p.username]), ...lista.hashtags.map((h) => ['hashtag', h.tag])] : [fonte.split(':')];
    if (!alvos.length) return toast('Adicione perfis ou hashtags primeiro.');
    const refs = await Promise.all(alvos.map(([t, nm]) => api(`/api/ref/${t}/${encodeURIComponent(nm)}`).catch(() => null)));
    const reels = refs.filter(Boolean).flatMap((r) => r.reels).filter((r) => r.url && r.comentarios !== 0)
      .sort((a, b) => (b.vezesMediana ?? 0) - (a.vezesMediana ?? 0) || (b.views ?? 0) - (a.views ?? 0)).slice(0, n);
    if (!reels.length) return toast('Nenhum reel com comentários nessa fonte.');
    try { buscaCom = { inicio: Date.now(), ...(await api('/api/ref/comentarios/buscar', 'POST', { urls: reels.map((r) => r.url), porReel: por })) }; } catch (e) { return toast(e.message, 8000); }
    desenhar();
    while (buscaCom.estado === 'rodando') {
      await new Promise((ok) => setTimeout(ok, 2000));
      try { Object.assign(buscaCom, await api('/api/ref/job/' + buscaCom.id)); } catch { /* de novo */ }
      const el = document.querySelector('[data-rfc-rel]'); if (el) el.textContent = Math.round((Date.now() - buscaCom.inicio) / 1000) + ' s';
    }
    const fim = buscaCom; buscaCom = null;
    const rotulo = fonte === 'todas' ? 'todas as referências' : fonte.replace('perfil:', '@').replace('hashtag:', '#');
    ultimaBuscaCom = { rotulo, em: Date.now(), ...(fim.estado === 'erro' ? { erro: fim.erro } : { reels: fim.reels, buscados: fim.buscados || 0, doCache: fim.doCache || 0, comentarios: fim.comentarios || 0, avisos: fim.avisos || [] }) };
    filtroCom = { dono: fonte.startsWith('perfil:') ? fonte.slice(7) : '', reel: '', texto: '' };
    if (fim.estado === 'erro') toast(fim.erro, 9000); else toast(`${fim.buscados} reels lidos${fim.doCache ? ` · ${fim.doCache} do cache` : ''}`, 5000);
    [com, conta] = await Promise.all([api(rotaCom()), api('/api/ref/status')]);
    desenhar();
  }
  async function analisarCom() {
    if (analiseCom) return;
    analiseCom = { inicio: Date.now(), estado: 'rodando' };
    try { Object.assign(analiseCom, await api('/api/ref/comentarios/analisar', 'POST', { modelo, dono: filtroCom.dono || null, reel: filtroCom.reel || null })); } catch (e) { analiseCom = null; return toast(e.message, 7000); }
    desenhar();
    while (analiseCom.estado === 'rodando') {
      await new Promise((ok) => setTimeout(ok, 2000));
      try { Object.assign(analiseCom, await api('/api/ia-job/' + analiseCom.id)); } catch { /* de novo */ }
      const el = document.querySelector('[data-rfc-arel]'); if (el) el.textContent = Math.round((Date.now() - analiseCom.inicio) / 1000) + ' s';
    }
    const fim = analiseCom; analiseCom = null;
    if (fim.estado !== 'pronto') toast(fim.erro || 'A análise falhou.', 8000); else { abertaCom = fim.saida; toast(`Análise pronta em ${fim.segundos} s · ${custoIA(fim)}`, 5000); }
    anCom = await api('/api/ref/comentarios/analises').catch(() => anCom);
    desenhar();
  }

  // ── ações ──
  async function buscar(texto, forcar = false) {
    const t = String(texto || '').trim();
    if (!t) return toast('Digite um @perfil ou uma #hashtag.');
    const tipo = t.startsWith('#') ? 'hashtag' : 'perfil';
    const limite = qtd();
    let j;
    try { j = await api('/api/ref/buscar', 'POST', { tipo, nome: t, limite, forcar, formato: fmtRef }); } catch (e) { return toast(e.message, 7000); }
    buscas = [j, ...buscas.filter((b) => b.estado === 'rodando')].slice(0, 6);
    desenhar();
    while (j.estado === 'rodando') {
      await new Promise((ok) => setTimeout(ok, 2000));
      try { Object.assign(j, await api('/api/ref/job/' + j.id)); } catch { /* de novo */ }
      if (S.view === 'referencias' && !document.querySelector('[data-rf-alvo]:focus')) desenhar();
    }
    if (j.estado === 'erro') toast(j.erro, 9000);
    [lista, conta] = await Promise.all([api('/api/ref/lista'), api('/api/ref/status')]);
    if (j.estado === 'pronto') {
      const h = `#/referencias/${j.tipo}:${encodeURIComponent(j.nome)}`;
      if (location.hash === h) { if (S.view === 'referencias') montar(root, `${j.tipo}:${j.nome}`); } else location.hash = h;   // mesmo perfil: o hash não muda, recarrega aqui
    }
    else desenhar();
  }
  async function analisar() {
    if (analise) return;
    analise = { inicio: Date.now(), estado: 'rodando' };
    try { Object.assign(analise, await api('/api/ref/analisar', 'POST', { modelo })); } catch (e) { analise = null; return toast(e.message, 7000); }
    desenhar();
    while (analise.estado === 'rodando') {
      await new Promise((ok) => setTimeout(ok, 2000));
      try { Object.assign(analise, await api('/api/ia-job/' + analise.id)); } catch { /* de novo */ }
      const el = document.querySelector('[data-rf-rel]'); if (el) el.textContent = Math.round((Date.now() - analise.inicio) / 1000) + ' s';
    }
    const fim = analise; analise = null;
    if (fim.estado !== 'pronto') toast(fim.erro || 'A análise falhou.', 8000); else { aberta = fim.saida; toast(`Análise pronta em ${fim.segundos} s · ${custoIA(fim)}`, 5000); }
    analises = await api('/api/ref/analises').catch(() => analises);
    desenhar();
  }

  document.addEventListener('click', async (e) => {
    if (S.view !== 'referencias') return;
    const b = e.target.closest('[data-rf]');
    if (!b || !root?.contains(b)) return;
    const a = b.dataset.rf;
    if (a === 'analisar-video') { window.VideoIA?.analisarLink(b.dataset.url); return; }
    if (a === 'analisar-carrossel') { window.VideoIA?.analisarCarrossel(b.dataset.url); return; }
    if (a === 'fmt') { fmtRef = b.dataset.v; guardar('ref.formato', fmtRef); desenhar(); return; }
    if (a === 'buscar-car') { buscar((sel.tipo === 'hashtag' ? '#' : '@') + sel.nome, !!b.dataset.forcar); return; }
    if (a === 'conectar') {
      const t = root.querySelector('[data-rf-token]')?.value.trim();
      if (!t) return toast('Cole a chave do Apify.');
      b.disabled = true;
      try { conta = await api('/api/ref/conectar', 'POST', { token: t }); erroConta = ''; toast('Apify conectado'); desenhar(); setTimeout(() => root.querySelector('[data-rf-alvo]')?.focus(), 30); } catch (er) { b.disabled = false; erroConta = er.message; desenhar(); }
    } else if (a === 'desconectar') { if (await confirmar('Desconectar o Apify?', 'A chave é apagada deste computador. As referências já buscadas continuam aqui.', 'Desconectar', true)) { conta = await api('/api/ref/desconectar', 'POST', {}); desenhar(); } }
    else if (a === 'uso') { conta = await api('/api/ref/uso').catch((er) => { toast(er.message); return conta; }); desenhar(); }
    else if (a === 'buscar') buscar(root.querySelector('[data-rf-alvo]')?.value);
    else if (a === 'atualizar') buscar((sel.tipo === 'hashtag' ? '#' : '@') + sel.nome, true);
    else if (a === 'excluir') { if (await confirmar(`Remover ${sel.tipo === 'hashtag' ? '#' : '@'}${sel.nome} das referências?`, 'Os números deixam de entrar na análise. Dá para buscar de novo depois.', 'Remover', true)) { await api(`/api/ref/${sel.tipo}/${encodeURIComponent(sel.nome)}`, 'DELETE').catch((er) => toast(er.message)); location.hash = '#/referencias'; } }
    else if (a === 'ordem') { const c = b.dataset.col; ordem = [c, ordem[0] === c ? -ordem[1] : -1]; guardar('ref.ordem', ordem); desenhar(); }
    else if (a === 'analisar') analisar();
    else if (a === 'ir-comentarios') { fontePre = `${sel.tipo}:${sel.nome}`; location.hash = '#/referencias/comentarios'; }
    else if (a === 'buscar-com') buscarCom();
    else if (a === 'visao-com') { visaoCom = b.dataset.v; guardar('ref.visaoCom', visaoCom); desenhar(); }
    else if (a === 'palavra') { filtroCom.texto = b.dataset.p; visaoCom = 'curtidos'; desenhar(); }
    else if (a === 'analisar-com') analisarCom();
    else if (a === 'filtrar-reel') { const r = com.reels.find((x) => x.codigo === b.dataset.codigo); filtroCom.reel = filtroCom.reel === b.dataset.codigo ? '' : b.dataset.codigo; if (filtroCom.reel && r?.dono) filtroCom.dono = r.dono; recarregarCom(); }
    else if (a === 'limpar-filtro') { filtroCom = { dono: '', reel: '', texto: '' }; recarregarCom(); }
    else if (a === 'abrir-anc') { abertaCom = anCom.find((x) => x.id === b.dataset.id) || abertaCom; desenhar(); }
    else if (a === 'roteiro-com') { const x = abertaCom.sugestoes[+b.dataset.i]; window.Roteiros?.novo({ assunto: x.assunto, formato: x.formato, objetivo: x.objetivo, origem: { referencias: 'comentarios-' + abertaCom.id, sugestao: +b.dataset.i } }); }
    else if (a === 'abrir-analise') { aberta = analises.find((x) => x.id === b.dataset.id) || aberta; desenhar(); }
    else if (a === 'roteiro') { const s = aberta.sugestoes[+b.dataset.i]; window.Roteiros?.novo({ assunto: s.assunto, formato: s.formato, objetivo: s.objetivo, origem: { referencias: aberta.id, sugestao: +b.dataset.i } }); }
  });
  let tFiltro = null;
  document.addEventListener('input', (e) => { if (S.view === 'referencias' && e.target.matches('[data-rfc="filtro-texto"]')) { filtroCom.texto = e.target.value; clearTimeout(tFiltro); tFiltro = setTimeout(() => { desenhar(); const i = root.querySelector('[data-rfc="filtro-texto"]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 250); } });
  document.addEventListener('keydown', (e) => { if (S.view === 'referencias' && e.key === 'Enter' && e.target.matches('[data-rf-alvo]')) { e.preventDefault(); buscar(e.target.value); } if (S.view === 'referencias' && e.key === 'Enter' && e.target.matches('[data-rf-token]')) root.querySelector('[data-rf="conectar"]')?.click(); });
  document.addEventListener('change', (e) => {
    if (S.view !== 'referencias') return;
    if (e.target.matches('[data-rf-modelo]')) { modelo = e.target.value; guardar('ref.modelo', modelo); }
    if (e.target.matches('[data-rfc="filtro-dono"]')) { filtroCom.dono = e.target.value; filtroCom.reel = ''; recarregarCom(); }
    if (e.target.matches('[data-rfc="filtro-reel"]')) { filtroCom.reel = e.target.value; const r = com.reels.find((x) => x.codigo === filtroCom.reel); if (r?.dono) filtroCom.dono = r.dono; recarregarCom(); }
    if (e.target.matches('[data-rfc="fonte"]')) fontePre = e.target.value;
    if (e.target.matches('[data-rfc="reels"], [data-rfc="por"]')) { const n = Number(root.querySelector('[data-rfc="reels"]').value), p = Number(root.querySelector('[data-rfc="por"]').value); selCom = { n, p }; guardar('ref.selCom', selCom); const el = root.querySelector('[data-rfc-custo]'); if (el) el.textContent = `≈ US$ ${(n * p * 0.004).toFixed(2).replace('.', ',')}`; }
    if (e.target.matches('[data-rf-limite]')) {
      limiteRef = { ...limiteRef, [fmtRef]: Number(e.target.value) }; guardar('ref.limites', limiteRef);
      root.querySelectorAll('[data-rf-limite]').forEach((x) => { x.value = String(qtd()); });   // a busca do topo e a da aba ficam iguais
      root.querySelectorAll('[data-rf-custo]').forEach((x) => { x.textContent = custoBusca(); });
    }
  });

  return { montar };
})();
