// Analisar vídeo (ChatGPT): link de reel, reel da conta ou vídeo do Estúdio → transcrição, cena por cena, gancho,
// trechos que funcionam como gancho, estrutura, ritmo medido e "Transpor para o meu vídeo". #/videoia[/<id>]
'use strict';

window.VideoIA = (() => {
  const BASE = [['opus', 'Opus (melhor)'], ['sonnet', 'Sonnet (rápido)']];
  const ETAPAS = [['fonte', 'Achar o vídeo'], ['baixar', 'Baixar'], ['cortes', 'Cortes'], ['transcrever', 'Transcrever'], ['quadros', 'Quadros'], ['analisar', 'IA analisa']];
  let root = null, id = '', casa = null, A = null, job = null, aba = lembrar('vi.aba', 'cenas'), lista = lembrar('vi.lista', 'videos');
  let refGrupo = lembrar('vi.refGrupo', ''), refTodos = false;
  let fonteAba = lembrar('vi.fonte', 'link'), soProjeto = lembrar('vi.soProjeto', true);
  let pensandoIdeias = null, focoIdeias = '', qtdIdeias = lembrar('vi.qtdIdeias', 8);
  let recriando = null, obsRecriar = '', recI = 0, destino = lembrar('vi.destino', 'reel'), salvarRecT = null, salvandoRec = null;
  const DESTINOS = [['reel', 'Reel', 'vídeo 9:16'], ['story', 'Story', 'vídeo 9:16'], ['carrossel', 'Carrossel', 'as cenas viram slides'], ['post', 'Post', 'uma arte com o gancho']];
  const ACAO = { usar: '✓ já temos', criar: '✎ criar em código', gravar: '● gravar', capturar: '▣ capturar tela', obter: '↓ obter (licença)' };
  const TIPO_COD = { efeito: 'efeito', lib: 'lib', familia: 'skill', estilo: 'estilo', criar: 'criar' };
  const FMT = { reel: 'Reel', carrossel: 'Carrossel', story: 'Stories', imagem: 'Post de feed' };
  const OBJ = { saves: 'salvamentos', shares: 'compartilhamentos', comments: 'comentários', follows: 'seguidores' };
  let modelo = lembrar('vi.modelo', 'gpt-6-sol'), whisper = lembrar('vi.whisper', 'small'), atual = -1, transpondo = null, alvo = lembrar('vi.alvo', { tipo: 'roteiro', ref: '', texto: '' });
  // carrossel: a chave Reel | Carrossel no topo troca as fontes, a lista e a vista da análise
  const ETAPAS_C = [['fonte', 'Achar o carrossel'], ['baixar', 'Baixar os slides'], ['analisar', 'IA analisa']];
  const PAPEL = { gancho: 'Gancho', contexto: 'Contexto', problema: 'Problema', desenvolvimento: 'Desenvolvimento', virada: 'Virada', prova: 'Prova', payoff: 'Payoff', resumo: 'Resumo', cta: 'CTA', outro: 'Outro' };
  const DENS = { baixa: 'pouco texto', media: 'texto médio', alta: 'muito texto' };
  let formato = lembrar('vi.formato', 'reel'), abaC = lembrar('vi.abaC', 'estrutura'), slide = 0;
  const ehCarrossel = () => formato === 'carrossel';
  const api = async (rota, metodo = 'GET', corpo) => {
    const r = await fetch(rota === '/api/videoia' ? comProjeto(rota) : rota, { method: metodo, headers: corpo ? { 'Content-Type': 'application/json' } : {}, body: corpo ? JSON.stringify(corpo) : undefined });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.erro || `erro ${r.status}`);
    return j;
  };
  const seg = (t) => (t == null ? '—' : `${String(Math.round(t * 10) / 10).replace('.', ',')} s`);
  const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  const n0 = (v) => (v == null ? '—' : Number(v).toLocaleString('pt-BR'));
  const aqui = () => root && S.view === 'videoia';

  async function montar(r, param) {
    root = r; id = param || ''; atual = -1; slide = 0;
    topo('Analisar vídeo', 'reels: transcrição, cena por cena, ganchos e ritmo · carrosséis: estrutura e roteiro slide a slide');
    root.innerHTML = '<div class="empty"><i class="gira"></i> carregando…</div>';
    try {
      casa = await api('/api/videoia');
      A = id ? await api('/api/videoia/' + encodeURIComponent(id)) : null;
    } catch (e) { root.innerHTML = `<div class="empty">${esc(e.message)}</div>`; return; }
    if (A) { formato = A.formato === 'carrossel' ? 'carrossel' : 'reel'; guardar('vi.formato', formato); }   // "← todos" volta para a lista do mesmo formato
    if (A) topo(A.fonte?.dono ? '@' + A.fonte.dono : A.fonte?.titulo || A.id, A.formato === 'carrossel' ? `carrossel · ${A.slides.length} slides · ${esc(A.modelo)}` : `${seg(A.dur)} · ${A.cenas.length} cenas · ${esc(A.modelo)}`);
    desenhar();
  }

  function desenhar() {
    if (!aqui()) return;
    const y = root.querySelector('.vi-main')?.scrollTop;
    root.innerHTML = A ? (A.formato === 'carrossel' ? vistaCarrossel() : vistaAnalise()) : vistaCasa();
    if (y != null && root.querySelector('.vi-main')) root.querySelector('.vi-main').scrollTop = y;
  }

  // ── início: nova análise, vídeos analisados, banco de ganchos ──
  function vistaCasa() {
    const pecas = (C?.pecas || []).filter((p) => /\.(mp4|mov|webm)$/i.test(p.principal || ''));
    const proj = projetoRef(), amb = C.ambientes[proj] || {}, nRefs = (casa.refs || []).reduce((n, g) => n + g.reels.length, 0);
    const car = ehCarrossel(), nCar = (casa.carrosseis || []).reduce((n, g) => n + g.carrosseis.length, 0);
    const FONTES = car ? [['link', 'Link', ''], ['refs', 'Das Referências', nCar]] : [['link', 'Link', ''], ['refs', 'Das Referências', nRefs], ['meu', 'Reel seu', casa.meus.length], ['estudio', 'Vídeo do Estúdio', pecas.length]];
    const fa = FONTES.some(([k]) => k === fonteAba) ? fonteAba : 'link';
    const corpo = {
      link: car ? `<div class="vi-linha"><input data-vi-url placeholder="https://www.instagram.com/p/…" value="${esc(lembrar('vi.urlC', ''))}" aria-label="Link do carrossel"><button class="btn primary" data-vi="analisar" ${job ? 'disabled' : ''}>Analisar</button></div>
        <small class="vi-nota">Qualquer carrossel público: os slides vêm pelo Apify (~US$ 0,003)${casa.apify ? '' : ' · <b>conecte a chave em Referências</b>'}.</small>`
        : `<div class="vi-linha"><input data-vi-url placeholder="link de um reel (instagram.com/reel/…) ou do YouTube (youtu.be/…)" value="${esc(lembrar('vi.url', ''))}" aria-label="Link do reel ou do vídeo do YouTube"><button class="btn primary" data-vi="analisar" ${job ? 'disabled' : ''}>Analisar</button></div>
        <small class="vi-nota">Reel público: o vídeo vem pelo Apify (~US$ 0,003)${casa.apify ? '' : ' · <b>conecte a chave em Referências</b>'}; se for um reel seu, pela API da Meta. Do YouTube (vídeo ou Short de até 20 min): baixado no seu computador pelo yt-dlp, sem custo.</small>`,
      refs: car ? carrosseisDasRefs() : dasReferencias(),
      meu: casa.meus.length ? `<div class="vi-linha"><select data-vi-meu-sel aria-label="Reel seu">${casa.meus.map((m) => `<option value="${esc(m.mediaId)}">${esc(m.data || '')} · ${esc(m.legenda || '(sem legenda)')}${m.views != null ? ` · ${n0(m.views)} views` : ''}</option>`).join('')}</select><button class="btn primary" data-vi="analisar-meu" ${job ? 'disabled' : ''}>Analisar</button></div>`
        : '<p class="ed-dica">Conecte o Instagram no <a href="#/analytics">Analytics</a> para analisar os seus reels.</p>',
      estudio: pecas.length ? `<div class="vi-linha"><select data-vi-peca-sel aria-label="Vídeo do Estúdio">${pecas.map((p) => `<option value="${esc(p.principal)}">${esc(p.titulo || p.id)}</option>`).join('')}</select><button class="btn primary" data-vi="analisar-peca" ${job ? 'disabled' : ''}>Analisar</button></div>`
        : '<p class="ed-dica">Nenhuma peça com vídeo ainda.</p>',
    }[fa];
    const doProj = (x) => !soProjeto || x.projeto === proj;
    const L = casa.analises.filter(doProj).filter((x) => (x.formato || 'reel') === formato), B = casa.banco.filter(doProj);
    const nRef = car ? nCar : nRefs, nome = car ? 'carrossel' : 'reel';
    return `<div class="vi-casa">
      <section class="an-card vi-nova">
        <header class="vi-nova-h"><div><div class="vi-titulo"><h3>Analisar</h3><span class="ia-prov vi-formato" role="group" aria-label="O que analisar">${[['reel', 'Vídeo'], ['carrossel', 'Carrossel']].map(([k, l]) => `<button type="button" class="${formato === k ? 'on' : ''}" aria-pressed="${formato === k}" data-vi="formato" data-v="${k}">${l}</button>`).join('')}</span></div>
          <p>${car ? 'Baixa os slides; a IA lê cada um e explica a estrutura (papel de cada slide, densidade de texto, layout, progressão visual) e o roteiro (texto de cada slide, gancho, abertura de loop, CTA e legenda).' : 'Transcreve o áudio no seu computador; a IA vê um quadro de cada cena e explica o gancho, a estrutura e o ritmo.'}</p></div>
          <span class="vi-proj" title="As referências e a lista abaixo são deste projeto (o ambiente do menu)"><i style="--c:${esc(amb.cor || 'var(--dim)')}"></i>${esc(amb.nome || proj)}</span></header>
        <div class="vi-fontes" role="tablist" aria-label="De onde vem o ${nome}">${FONTES.map(([k, l, n]) => `<button role="tab" aria-selected="${k === fa}" class="${k === fa ? 'on' : ''}" data-vi="fonte" data-v="${k}">${l}${n !== '' ? ` <small>${n}</small>` : ''}</button>`).join('')}</div>
        <div class="vi-fonte-corpo">${corpo}</div>
        <div class="vi-opcoes">
          <span class="lbl">IA</span>${seletorIA(BASE, modelo, 'data-vi-modelo')}
          ${car ? '' : `<span class="lbl">Transcrição</span><span class="ia-prov" role="group" aria-label="Transcrição"><button type="button" class="${whisper === 'small' ? 'on' : ''}" data-vi="whisper" data-v="small" title="modelo small do whisper">Rápida</button><button type="button" class="${whisper === 'medium' ? 'on' : ''}" data-vi="whisper" data-v="medium" title="modelo medium do whisper, mais lento">Precisa</button></span>`}
        </div>
        ${job ? progresso() : ''}
      </section>
      <div class="vi-tabs vi-tabs-l">
        <button class="${lista !== 'banco' ? 'on' : ''}" data-vi="lista" data-v="videos">${car ? 'Carrosséis analisados' : 'Vídeos analisados'} <small>${L.length}</small></button>
        <button class="${lista === 'banco' ? 'on' : ''}" data-vi="lista" data-v="banco">Banco de ganchos <small>${B.length}</small></button>
        <label class="vi-so"><input type="checkbox" data-vi-so ${soProjeto ? 'checked' : ''}> só ${esc(amb.nome || proj)}</label>
      </div>
      ${lista === 'banco' ? banco(B) : L.length ? `<div class="vi-grid">${L.map(cartao).join('')}</div>`
        : `<p class="ed-dica">Nenhum ${car ? 'carrossel' : 'vídeo'} analisado ${soProjeto ? `em ${esc(amb.nome || proj)}` : 'ainda'}. Escolha um ${nome} acima${nRef ? ' (na aba “Das Referências” há ' + nRef + ')' : car ? ' (traga carrosséis de um perfil em <a href="#/referencias">Referências</a>, escolhendo “Carrosséis” na busca)' : ''}.</p>`}
    </div>`;
  }
  function cartao(a) {
    const meta = a.formato === 'carrossel' ? [`${a.slides} slides`, a.curtidas != null ? `${n0(a.curtidas)} curtidas` : ''].filter(Boolean).join(' · ')
      : [a.views != null ? `${n0(a.views)} views` : '', a.dur ? seg(a.dur) : '', a.cortesPorMin != null ? `${String(a.cortesPorMin).replace('.', ',')} cortes/min` : ''].filter(Boolean).join(' · ');
    return `<a class="vi-card ${a.formato === 'carrossel' ? 'vc' : a.largo ? 'largo' : ''}" href="#/videoia/${esc(a.id)}">
      <span class="vi-capa">${a.capa ? `<img src="${f(a.capa)}" loading="lazy" alt="">` : ''}</span>
      <span class="vi-ct"><b>${a.dono ? '@' + esc(a.dono) : esc(a.titulo)}</b>
        <span class="vi-gch">${esc(a.gancho || a.titulo)}</span>
        <small class="vi-meta">${meta}</small>
        ${a.transposicoes ? `<em class="vi-tr-n">${a.transposicoes} transposiç${a.transposicoes > 1 ? 'ões' : 'ão'}</em>` : ''}</span></a>`;
  }
  function progresso() {
    const E = job.formato === 'carrossel' ? ETAPAS_C : ETAPAS;
    const i = Math.max(0, E.findIndex(([k]) => k === job.etapa)), pct = Math.round(((i + 0.5) / E.length) * 100);
    return `<div class="vi-prog" role="status">
      <div class="vi-barra"><i style="width:${pct}%"></i></div>
      <ol>${E.map(([k, l], j) =>`<li class="${j < i ? 'ok' : j === i ? 'on' : ''}">${j < i ? '✓' : j === i ? '<i class="gira"></i>' : j + 1} ${l}</li>`).join('')}</ol>
      <small data-vi-rel>${esc(job.msg || '')} · ${Math.round((Date.now() - job.inicio) / 1000)} s</small></div>`;
  }
  // reels já trazidos em Referências: analisar com um clique (o vídeo vem pelo Apify, ~US$ 0,003)
  function dasReferencias() {
    const G = casa.refs || [];
    const nomeProj = esc(C.ambientes[projetoRef()]?.nome || projetoRef());
    if (!G.length) return `<p class="ed-dica">Nenhum reel nas Referências do projeto <b>${nomeProj}</b>. Busque perfis ou hashtags em <a href="#/referencias">Referências</a> ou troque o ambiente no menu.</p>`;
    const grupo = G.some((g) => g.rotulo === refGrupo) ? refGrupo : '';
    const R = (grupo ? G.filter((g) => g.rotulo === grupo) : G).flatMap((g) => g.reels).sort((a, b) => (b.vezesMediana ?? -1) - (a.vezesMediana ?? -1) || (b.views ?? -1) - (a.views ?? -1));
    const mostra = refTodos ? R : R.slice(0, 15);
    return `<div class="chips vi-refg"><button class="chip ${grupo ? '' : 'on'}" data-vi="ref-grupo" data-v="">Todos</button>${G.map((g) => `<button class="chip ${grupo === g.rotulo ? 'on' : ''}" data-vi="ref-grupo" data-v="${esc(g.rotulo)}">${esc(g.rotulo)} <small>${g.reels.length}</small></button>`).join('')}</div>
      <div class="an-tab"><table><thead><tr><th>Gancho (1ª linha da legenda)</th><th>Conta</th><th>× mediana</th><th>Views</th><th>Duração</th><th></th></tr></thead><tbody>${mostra.map((r) => `<tr class="${(r.vezesMediana ?? 0) >= 2 ? 'hl' : ''}">
        <td class="rf-gancho"><a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.gancho || '(sem legenda)')}</a><small>${esc(r.data || '')}${r.musica ? ` · ♪ ${esc(r.musica)}` : ''}</small></td>
        <td>@${esc(r.dono || '?')}</td><td class="n">${r.vezesMediana != null ? String(r.vezesMediana).replace('.', ',') + '×' : '—'}</td><td class="n">${n0(r.views)}</td><td class="n">${r.duracao != null ? Math.round(r.duracao) + ' s' : '—'}</td>
        <td>${r.analisado ? `<a class="btn sm" href="#/videoia/${esc(r.codigo)}">Ver análise</a>` : `<button class="btn sm primary" data-vi="analisar-ref" data-url="${esc(r.url)}" ${job ? 'disabled' : ''}>Analisar</button>`}</td></tr>`).join('')}</tbody></table></div>
      ${R.length > 15 ? `<div class="btns"><button class="btn sm ghost" data-vi="ref-todos">${refTodos ? 'Mostrar só os 15 melhores' : `Mostrar todos os ${R.length}`}</button></div>` : ''}`;
  }
  // carrosséis já trazidos em Referências (busca com "Carrosséis"): as 3 primeiras imagens, o nº de slides e o destaque por curtidas
  function carrosseisDasRefs() {
    const G = casa.carrosseis || [];
    const nomeProj = esc(C.ambientes[projetoRef()]?.nome || projetoRef());
    if (!G.length) return `<p class="ed-dica">Nenhum carrossel nas Referências do projeto <b>${nomeProj}</b>. Em <a href="#/referencias">Referências</a>, busque um perfil ou hashtag escolhendo <b>Carrosséis</b>, ou cole um link na aba “Link”.</p>`;
    const grupo = G.some((g) => g.rotulo === refGrupo) ? refGrupo : '';
    const R = (grupo ? G.filter((g) => g.rotulo === grupo) : G).flatMap((g) => g.carrosseis).sort((a, b) => (b.vezesMediana ?? -1) - (a.vezesMediana ?? -1) || (b.curtidas ?? -1) - (a.curtidas ?? -1));
    const mostra = refTodos ? R : R.slice(0, 15);
    return `<div class="chips vi-refg"><button class="chip ${grupo ? '' : 'on'}" data-vi="ref-grupo" data-v="">Todos</button>${G.map((g) => `<button class="chip ${grupo === g.rotulo ? 'on' : ''}" data-vi="ref-grupo" data-v="${esc(g.rotulo)}">${esc(g.rotulo)} <small>${g.carrosseis.length}</small></button>`).join('')}</div>
      <div class="an-tab"><table><thead><tr><th>Slides</th><th>Gancho (1ª linha da legenda)</th><th>Conta</th><th>× mediana</th><th>Curtidas</th><th></th></tr></thead><tbody>${mostra.map((r) => `<tr class="${(r.vezesMediana ?? 0) >= 2 ? 'hl' : ''}">
        <td><span class="vc-mini" title="${r.slides} slides">${r.capas.map((u) => `<img src="${esc(u)}" loading="lazy" alt="" referrerpolicy="no-referrer">`).join('')}<small>${r.slides}</small></span></td>
        <td class="rf-gancho"><a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.gancho || '(sem legenda)')}</a><small>${esc(r.data || '')} · ${n0(r.comentarios)} comentários</small></td>
        <td>@${esc(r.dono || '?')}</td><td class="n">${r.vezesMediana != null ? String(r.vezesMediana).replace('.', ',') + '×' : '—'}</td><td class="n">${n0(r.curtidas)}</td>
        <td>${r.analisado ? `<a class="btn sm" href="#/videoia/${esc(r.codigo)}">Ver análise</a>` : `<button class="btn sm primary" data-vi="analisar-ref" data-url="${esc(r.url)}" ${job ? 'disabled' : ''}>Analisar</button>`}</td></tr>`).join('')}</tbody></table></div>
      ${R.length > 15 ? `<div class="btns"><button class="btn sm ghost" data-vi="ref-todos">${refTodos ? 'Mostrar só os 15 melhores' : `Mostrar todos os ${R.length}`}</button></div>` : ''}`;
  }
  function banco(B = casa.banco) {
    if (!B.length) return '<p class="ed-dica">Os ganchos dos vídeos analisados (a abertura e os trechos que funcionariam como abertura) aparecem aqui, dos mais vistos para os menos vistos.</p>';
    return `<div class="an-tab"><table><thead><tr><th>Gancho</th><th>Onde</th><th>Fórmula</th><th>Views</th><th></th></tr></thead><tbody>${B.map((g, i) => `<tr>
      <td class="vi-gtxt"><b>${esc(g.texto)}</b><small>${esc(g.porque || '')}${g.comoUsar ? ` · <i>como abrir com ele:</i> ${esc(g.comoUsar)}` : ''}</small></td>
      <td><a href="#/videoia/${esc(g.video)}">@${esc(g.dono || g.video)}</a><small>${g.formato === 'carrossel' ? 'carrossel · slide 1' : g.tipo === 'abertura' ? 'abertura' : `trecho ${seg(g.inicio)}`}</small></td>
      <td>${esc(g.formula || '')}</td><td class="n">${n0(g.views)}</td>
      <td><button class="x" data-vi="copiar-gancho" data-i="${i}" title="Copiar">⧉</button></td></tr>`).join('')}</tbody></table></div>`;
  }

  // ── uma análise ──
  function vistaAnalise() {
    const d = A.dinamica || {}, I = A.ia || {};
    const tiles = [['duração', seg(d.dur)], ['cortes', `${d.cortes} · ${String(d.cortesPorMin).replace('.', ',')}/min`], ['plano médio', seg(d.planoMedio)], ['1º corte', seg(d.primeiroCorte)], ['fala', d.palavrasPorMin ? `${d.palavrasPorMin} palavras/min` : 'sem fala'], ['1ª fala', seg(d.primeiraFala)], ['tempo falando', `${d.fala}%`]];
    const yt = A.fonte?.tipo === 'youtube', largo = A.fonte?.largura > A.fonte?.altura;   // vídeo horizontal (YouTube): player e quadros em 16:9
    return `<div class="vi ${largo ? 'largo' : ''}">
      <div class="vi-lado">
        <video controls playsinline preload="metadata" src="${f(A.video)}" data-vi-video></video>
        <div class="vi-tiles">${tiles.map(([l, v]) => `<div><small>${l}</small><b>${v}</b></div>`).join('')}</div>
        <div class="btns">${A.fonte?.url ? `<a class="btn sm" href="${esc(A.fonte.url)}" target="_blank" rel="noopener">${yt ? 'Abrir no YouTube' : 'Abrir no Instagram'}</a>` : ''}<button class="btn sm ghost" data-vi="refazer">Analisar de novo</button><button class="btn sm ghost" data-vi="mover" title="Mover para outro projeto">${chipProj()} Mover</button><button class="btn sm ghost" data-vi="excluir" title="Mover para a lixeira">${ico('lixeira')}</button></div>
        <a class="an-voltar" href="#/videoia">← Todos os vídeos</a>
      </div>
      <div class="vi-main">
        ${yt ? `<h3 class="vi-yt-tit"><span class="chip">YouTube</span> ${esc(A.fonte.titulo || '')}</h3>` : ''}
        ${A.fonte?.views != null || A.fonte?.legenda ? `<p class="vi-meta">${A.fonte.views != null ? `<b>${n0(A.fonte.views)}</b> views · ${n0(A.fonte.curtidas)} curtidas · ${n0(A.fonte.comentarios)} comentários · ` : ''}${esc(A.fonte.data || '')}${A.fonte.musica ? ` · ♪ ${esc(A.fonte.musica)}` : ''}</p>` : ''}
        <p class="an-resumo">${esc(I.resumo || '')}</p>
        ${barraCenas()}
        <div class="vi-tabs">${[['cenas', 'Cena por cena'], ['ganchos', 'Ganchos, estrutura e ritmo'], ['fala', 'Transcrição'], ['recriar', 'Recriar este vídeo'], ['ideias', 'Brainstorm de temas'], ['transpor', 'Transpor para o meu vídeo']].map(([k, l]) => `<button class="${aba === k ? 'on' : ''}" data-vi="aba" data-v="${k}">${l}${k === 'recriar' && A.recriacoes?.length ? ` <small>${A.recriacoes.length}</small>` : ''}</button>`).join('')}</div>
        ${aba === 'ganchos' ? abaGanchos() : aba === 'fala' ? abaFala() : aba === 'recriar' ? abaRecriar() : aba === 'ideias' ? abaIdeias() : aba === 'transpor' ? abaTranspor() : abaCenas()}
        <small class="nada">analisado em ${new Date(A.criadoEm).toLocaleString('pt-BR')} · ${esc(A.modelo)} · whisper ${esc(A.whisper)}${A.segundosIA ? ` · IA em ${A.segundosIA} s` : ''}</small>
      </div>
    </div>`;
  }
  // projeto (ambiente) da análise: bolinha da cor + nome; o botão Mover leva a análise e o que nasceu dela para outro
  const projDaAnalise = () => A.projeto || casa.analises.find((x) => x.id === A.id)?.projeto || '';
  function chipProj() { const p = projDaAnalise(), amb = C.ambientes[p] || {}; return p ? `<i class="vi-pt" style="--c:${esc(amb.cor || 'var(--dim)')}" title="${esc(amb.nome || p)}"></i>` : ''; }
  async function mover() {
    let P; try { P = await api(`/api/videoia/${encodeURIComponent(A.id)}/mover`); } catch (e) { return toast(e.message, 5000); }
    const opcoes = Object.entries(C.ambientes).filter(([k]) => k !== 'kit' && k !== P.de);
    let para = opcoes.find(([k]) => k === 'pedroborela')?.[0] || opcoes[0]?.[0], perfil = false;
    const junto = [
      'a análise' + (P.ganchos ? ` e ${P.ganchos} gancho${P.ganchos > 1 ? 's' : ''} no banco` : ''),
      P.brainstorms ? `${P.brainstorms} brainstorm${P.brainstorms > 1 ? 's' : ''}` : '',
      P.transposicoes ? `${P.transposicoes} transposiç${P.transposicoes > 1 ? 'ões' : 'ão'}` : '',
      ...P.roteiros.map((r) => `o roteiro “${esc(r.titulo)}”`),
      P.comentarios ? 'os comentários baixados deste post' : '',
    ].filter(Boolean);
    const nomeDe = esc(C.ambientes[P.de]?.nome || P.de || 'sem projeto');
    const html = `De <b>${nomeDe}</b> para
      <select data-mv-proj aria-label="Projeto de destino">${opcoes.map(([k, a]) => `<option value="${esc(k)}" ${k === para ? 'selected' : ''}>${esc(a.nome || k)}</option>`).join('')}</select>
      <span class="vi-mv-junto">Vai junto: ${junto.join(' · ')}.</span>
      ${P.perfil ? `<label class="vi-mv-perfil"><input type="checkbox" data-mv-perfil> levar também o perfil @${esc(P.dono)} das Referências (as outras análises dele mudam junto)</label>` : ''}`;
    const pronto = confirmar(`Mover a análise de ${A.fonte?.dono ? '@' + A.fonte.dono : A.id}`, html, 'Mover');
    $('#modal [data-mv-proj]')?.addEventListener('change', (e) => { para = e.target.value; });
    $('#modal [data-mv-perfil]')?.addEventListener('change', (e) => { perfil = e.target.checked; });
    if (!await pronto || !para) return;
    try {
      const r = await api(`/api/videoia/${encodeURIComponent(A.id)}/mover`, 'POST', { projeto: para, perfil });
      A.projeto = r.para;
      for (const b of A.brainstorms || []) b.projeto = r.para;
      casa = await api('/api/videoia');
      desenhar();
      toast(`Movida para ${C.ambientes[r.para]?.nome || r.para}${r.roteiros.length ? ` com ${r.roteiros.length} roteiro${r.roteiros.length > 1 ? 's' : ''}` : ''}`);
    } catch (e) { toast(e.message, 5000); }
  }
  // barra do tempo: em cima as partes do roteiro, embaixo as cenas
  function barraCenas() {
    const dur = A.dur || 1, E = A.ia?.estrutura || [];
    return `<div class="vi-barras">
      ${E.length ? `<div class="vi-estr">${E.map((e) => `<span style="left:${(e.de / dur) * 100}%;width:${(Math.max(0.1, e.ate - e.de) / dur) * 100}%" title="${esc(e.parte)} · ${seg(e.de)}–${seg(e.ate)}: ${esc(e.oQueFaz)}">${esc(e.parte)}</span>`).join('')}</div>` : ''}
      <div class="cn-barra" data-vi-barra>${A.cenas.map((c, i) => `<button class="cn-seg ${i === atual ? 'on' : ''}" style="left:${(c.inicio / dur) * 100}%;width:${((c.fim - c.inicio) / dur) * 100}%" data-vi="ir" data-t="${c.inicio}" data-i="${i}" title="${esc(c.titulo || 'cena ' + c.n)} · ${seg(c.inicio)}"><span>${c.n}</span></button>`).join('')}<i class="cn-cabeca" data-vi-cabeca></i></div>
      <div class="cn-reguas"><span>0:00</span><span>${mmss(dur)}</span></div></div>`;
  }
  function abaCenas() {
    return `<ol class="cn-lista">${A.cenas.map((c, i) => `<li class="cn-cena ${i === atual ? 'on' : ''}" data-vi="ir" data-t="${c.inicio}" data-i="${i}">
      <div class="cn-q">${c.arquivo ? `<img src="${f(c.arquivo)}" loading="lazy" alt="">` : ''}</div>
      <div class="cn-t"><small>${seg(c.inicio)} – ${seg(c.fim)}${c.corte ? '' : ' · mesmo plano'}</small><b>${c.n}. ${esc(c.titulo || '')}</b>
        <p>${esc(c.naTela || '')}</p>
        ${c.textoNaTela ? `<p class="cn-como"><span class="lbl">Texto na tela</span> ${esc(c.textoNaTela)}</p>` : ''}
        ${c.fala ? `<p class="cn-como"><span class="lbl">Fala</span> “${esc(c.fala)}”</p>` : ''}
        ${c.funcao ? `<p class="cn-como"><span class="lbl">Função</span> ${esc(c.funcao)}</p>` : ''}
        ${c.tecnica ? `<p class="cn-como"><span class="lbl">Técnica</span> ${esc(c.tecnica)}</p>` : ''}</div></li>`).join('')}</ol>`;
  }
  function abaGanchos() {
    const I = A.ia || {}, g = I.gancho || {};
    return `<div class="vi-bloco">
      <div class="vi-gancho"><span class="lbl">Gancho · 0–${seg(g.ate)} · ${esc(g.formula || '')}</span><blockquote>${esc(g.fala || '(sem fala)')}</blockquote><p><b>Na tela:</b> ${esc(g.naTela || '')}</p><p>${esc(g.porQueFunciona || '')}</p></div>
      ${I.hooks?.length ? `<h4>Trechos que também funcionariam como gancho</h4><div class="vi-hooks">${I.hooks.map((h) => `<div class="vi-hook"><button class="btn sm" data-vi="ir" data-t="${h.inicio}">▶ ${seg(h.inicio)}</button><div><b>“${esc(h.trecho)}”</b><p>${esc(h.porque)}</p><p class="cn-como"><span class="lbl">Como abrir com ele</span> ${esc(h.comoUsar)}</p></div></div>`).join('')}</div>` : ''}
      ${I.estrutura?.length ? `<h4>Estrutura do roteiro</h4><ol class="vi-estr-l">${I.estrutura.map((e) => `<li><button class="x" data-vi="ir" data-t="${e.de}">${seg(e.de)}</button><b>${esc(e.parte)}</b> <span>${esc(e.oQueFaz)}</span></li>`).join('')}</ol>` : ''}
      <h4>Ritmo</h4><p>${esc(I.ritmo?.leitura || '')}</p>${I.ritmo?.observacoes?.length ? `<ul>${I.ritmo.observacoes.map((o) => `<li>${esc(o)}</li>`).join('')}</ul>` : ''}
      <h4>Áudio</h4><p><b>Voz:</b> ${esc(I.audio?.voz || '—')} · <b>Música:</b> ${esc(I.audio?.musica || '—')} · <b>Efeitos:</b> ${esc(I.audio?.efeitos || '—')}</p>
      ${I.cta ? `<h4>CTA</h4><p>${esc(I.cta)}</p>` : ''}
      ${I.padroes?.length ? `<h4>O que dá para transpor</h4><ul class="vi-padroes">${I.padroes.map((p) => `<li><b>${esc(p.padrao)}</b> ${esc(p.comoAplicar)}</li>`).join('')}</ul><div class="btns"><button class="btn primary sm" data-vi="aba" data-v="transpor">Transpor para o meu vídeo</button></div>` : ''}
    </div>`;
  }
  function abaFala() {
    const S2 = A.transcricao?.segmentos || [];
    if (!S2.length) return '<p class="ed-dica">Nenhuma fala reconhecida (o vídeo pode ser só música).</p>';
    return `<div class="vi-fala">${S2.map((s) => `<p data-vi="ir" data-t="${s.inicio}" data-ini="${s.inicio}" data-fim="${s.fim}"><small>${mmss(s.inicio)}</small>${esc(s.texto)}</p>`).join('')}</div>
      <div class="btns"><button class="btn sm ghost" data-vi="copiar-fala">Copiar transcrição</button></div>`;
  }
  // ── um carrossel: slides à esquerda (← → troca), estrutura e roteiro à direita ──
  function vistaCarrossel() {
    const M = A.metricas || {}, I = A.ia || {}, Fo = A.fonte || {}, s = A.slides[slide] || A.slides[0];
    const tiles = [['slides', `${M.slides}${M.videos ? ` · ${M.videos} vídeo${M.videos > 1 ? 's' : ''}` : ''}`], ['palavras', n0(M.palavras)], ['por slide', `${M.palavrasPorSlide} palavras`], ['mais denso', M.slideMaisDenso ? `slide ${M.slideMaisDenso}` : '—'], ['sem texto', `${M.semTexto} slide${M.semTexto === 1 ? '' : 's'}`], ['legenda', `${M.legendaPalavras} palavras`]];
    return `<div class="vi vc">
      <div class="vi-lado">
        <div class="vc-palco"><img src="${f(s.arquivo)}" alt="Slide ${s.n}" data-vc-img>
          <button class="vc-seta ant" data-vi="slide-ant" aria-label="Slide anterior">‹</button><button class="vc-seta prox" data-vi="slide-prox" aria-label="Próximo slide">›</button>
          <span class="vc-cont" data-vc-cont>${s.n}/${A.slides.length}${s.tipo === 'video' ? ' · vídeo' : ''}</span></div>
        <div class="vc-tira">${A.slides.map((x, i) => `<button class="vc-t ${i === slide ? 'on' : ''}" data-vi="slide" data-i="${i}" title="Slide ${x.n} · ${esc(PAPEL[x.papel] || x.papel)}"><img src="${f(x.arquivo)}" loading="lazy" alt=""><small>${x.n}</small></button>`).join('')}</div>
        <div class="vi-tiles">${tiles.map(([l, v]) => `<div><small>${l}</small><b>${v}</b></div>`).join('')}</div>
        <div class="btns">${Fo.url ? `<a class="btn sm" href="${esc(Fo.url)}" target="_blank" rel="noopener">Abrir no Instagram</a>` : ''}<button class="btn sm ghost" data-vi="refazer">Analisar de novo</button><button class="btn sm ghost" data-vi="mover" title="Mover para outro projeto">${chipProj()} Mover</button><button class="btn sm ghost" data-vi="excluir" title="Mover para a lixeira">${ico('lixeira')}</button></div>
        <a class="an-voltar" href="#/videoia">← Todos os carrosséis</a>
      </div>
      <div class="vi-main">
        <p class="vi-meta">${Fo.curtidas != null ? `<b>${n0(Fo.curtidas)}</b> curtidas · ` : ''}${Fo.comentarios != null ? `${n0(Fo.comentarios)} comentários · ` : ''}${Fo.vezesMediana != null ? `${String(Fo.vezesMediana).replace('.', ',')}× a mediana · ` : ''}${esc(Fo.data || '')}${I.formato ? ` · ${esc(I.formato)}` : ''}</p>
        <p class="an-resumo">${esc(I.resumo || '')}</p>
        ${barraSlides()}
        <div class="vi-tabs">${[['estrutura', 'Análise estrutural'], ['roteiro', 'Análise de roteiro']].map(([k, l]) => `<button class="${abaC === k ? 'on' : ''}" data-vi="aba-c" data-v="${k}">${l}</button>`).join('')}</div>
        ${abaC === 'roteiro' ? abaRoteiroC() : abaEstruturaC()}
        <small class="nada">analisado em ${new Date(A.criadoEm).toLocaleString('pt-BR')} · ${esc(A.modelo)}${A.segundosIA ? ` · IA em ${A.segundosIA} s` : ''}</small>
      </div>
    </div>`;
  }
  // em cima as partes do roteiro (por slides), embaixo um segmento por slide com o papel dele
  function barraSlides() {
    const n = A.slides.length || 1, E = A.ia?.arco || [];
    return `<div class="vi-barras">
      ${E.length ? `<div class="vi-estr">${E.map((e) => `<span style="left:${((e.de - 1) / n) * 100}%;width:${((Math.max(e.de, e.ate) - e.de + 1) / n) * 100}%" title="${esc(e.parte)} · slides ${e.de}–${e.ate}: ${esc(e.oQueFaz)}">${esc(e.parte)}</span>`).join('')}</div>` : ''}
      <div class="cn-barra vc-barra">${A.slides.map((x, i) => `<button class="cn-seg ${i === slide ? 'on' : ''}" data-papel="${esc(x.papel)}" style="left:${(i / n) * 100}%;width:${100 / n}%" data-vi="slide" data-i="${i}" title="Slide ${x.n} · ${esc(PAPEL[x.papel] || x.papel)} · ${x.palavras} palavras"><span>${x.n} ${esc(PAPEL[x.papel] || x.papel)}</span></button>`).join('')}</div></div>`;
  }
  function abaEstruturaC() {
    const I = A.ia || {}, max = Math.max(1, ...A.slides.map((x) => x.palavras));
    const leitura = (t) =>`${t?.leitura ? `<p>${esc(t.leitura)}</p>` : ''}${t?.observacoes?.length ? `<ul>${t.observacoes.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}`;
    return `<ol class="cn-lista">${A.slides.map((x, i) => `<li class="cn-cena vc-cena ${i === slide ? 'on' : ''}" data-vi="slide" data-i="${i}">
      <div class="cn-q"><img src="${f(x.arquivo)}" loading="lazy" alt=""></div>
      <div class="cn-t"><small>slide ${x.n}${x.tipo === 'video' ? ' · vídeo' : ''} · ${x.palavras} palavras · ${DENS[x.densidade] || ''}</small>
        <b>${x.n}. ${esc(x.titulo || '')} <span class="vc-papel" data-papel="${esc(x.papel)}">${esc(PAPEL[x.papel] || x.papel)}</span></b>
        ${x.funcao ? `<p>${esc(x.funcao)}</p>` : ''}
        ${x.layout ? `<p class="cn-como"><span class="lbl">Layout</span> ${esc(x.layout)}</p>` : ''}
        ${x.visual ? `<p class="cn-como"><span class="lbl">Visual</span> ${esc(x.visual)}</p>` : ''}</div></li>`).join('')}</ol>
      <div class="vi-bloco">
        ${I.arco?.length ? `<h4>Arco do roteiro</h4><ol class="vi-estr-l">${I.arco.map((e) => `<li><button class="x" data-vi="slide" data-i="${e.de - 1}">${e.de === e.ate ? `slide ${e.de}` : `slides ${e.de}–${e.ate}`}</button><b>${esc(e.parte)}</b> <span>${esc(e.oQueFaz)}</span></li>`).join('')}</ol>` : ''}
        <h4>Densidade de texto</h4>
        <div class="vc-dens" role="img" aria-label="Palavras por slide">${A.slides.map((x, i) => `<button data-vi="slide" data-i="${i}" title="slide ${x.n}: ${x.palavras} palavras"><i class="${x.densidade}" style="height:${Math.max(4, (x.palavras / max) * 100)}%"></i><small>${x.n}</small></button>`).join('')}</div>
        ${leitura(I.densidade)}
        <h4>Progressão visual</h4>${leitura(I.progressao)}
        ${I.design ? `<h4>Design</h4><p><b>Paleta:</b> ${esc(I.design.paleta || '—')}</p><p><b>Tipografia:</b> ${esc(I.design.tipografia || '—')}</p><p><b>O que amarra os slides:</b> ${esc(I.design.consistencia || '—')}</p>` : ''}
        ${I.padroes?.length ? `<h4>O que dá para transpor</h4><ul class="vi-padroes">${I.padroes.map((p) => `<li><b>${esc(p.padrao)}</b> ${esc(p.comoAplicar)}</li>`).join('')}</ul>` : ''}
      </div>`;
  }
  function abaRoteiroC() {
    const I = A.ia || {}, g = I.gancho || {}, l = I.loop || {}, c = I.cta || {}, L = I.legenda || {};
    return `<div class="vi-bloco">
      <div class="vi-gancho"><span class="lbl">Gancho · slide ${g.slide || 1} · ${esc(g.formula || '')}</span><blockquote>${esc(g.texto || '(sem texto)')}</blockquote><p>${esc(g.porQueFunciona || '')}</p></div>
      <h4>Abertura de loop</h4>
      <div class="vi-hook"><button class="btn sm" data-vi="slide" data-i="${Math.max(0, (l.fechaEm || 1) - 1)}">${l.fechaEm ? `fecha no ${l.fechaEm}` : 'não fecha'}</button><div><b>${esc(l.abertura || '—')}</b><p>${esc(l.comoSegura || '')}</p></div></div>
      <h4>Texto de cada slide</h4>
      <ol class="vc-textos">${A.slides.map((x, i) => `<li class="${i === slide ? 'on' : ''}" data-vi="slide" data-i="${i}"><small>${x.n} · ${esc(PAPEL[x.papel] || x.papel)}</small><p>${x.texto ? esc(x.texto) : '<i class="nada">sem texto</i>'}</p></li>`).join('')}</ol>
      <h4>CTA</h4><p><b>${esc(c.texto || '—')}</b>${c.slide ? ` · slide ${c.slide}` : ' · na legenda'}${c.tipo ? ` · ${esc(c.tipo)}` : ''}</p>${c.efeito ? `<p>${esc(c.efeito)}</p>` : ''}
      <h4>Legenda</h4>
      <p>${esc(L.papel || '')}</p>
      ${L.gancho ? `<p class="cn-como"><span class="lbl">1ª linha</span> ${esc(L.gancho)}</p>` : ''}${L.cta ? `<p class="cn-como"><span class="lbl">CTA da legenda</span> ${esc(L.cta)}</p>` : ''}
      ${A.fonte?.legenda ? `<details class="vi-tr"><summary><b>Legenda original</b><small>${A.metricas?.legendaPalavras ?? ''} palavras · ${A.metricas?.hashtags ?? 0} hashtags</small></summary><p class="vi-leg">${esc(A.fonte.legenda)}</p></details>` : ''}
      <div class="btns"><button class="btn primary sm" data-vi="c-roteiro">${ico('roteiro')}Criar roteiro de carrossel com esta estrutura</button><button class="btn sm ghost" data-vi="c-copiar">Copiar roteiro</button></div>
    </div>`;
  }
  const textoCarrossel = () => [`Carrossel de @${A.fonte?.dono || '?'} (${A.fonte?.url || A.id}) · ${A.slides.length} slides · ${A.ia?.formato || ''}`, A.ia?.resumo || '', '',
    `GANCHO (slide ${A.ia?.gancho?.slide || 1}, ${A.ia?.gancho?.formula || ''}): ${A.ia?.gancho?.texto || ''}`, `ABERTURA DE LOOP: ${A.ia?.loop?.abertura || ''}${A.ia?.loop?.fechaEm ? ` (fecha no slide ${A.ia.loop.fechaEm})` : ''}`, '',
    ...A.slides.map((x) => `${x.n}. [${PAPEL[x.papel] || x.papel}] ${x.texto || '(sem texto)'} | layout: ${x.layout || ''}`), '',
    `CTA: ${A.ia?.cta?.texto || ''}`, `LEGENDA: ${A.ia?.legenda?.papel || ''}`, '', 'PADRÕES: ' + (A.ia?.padroes || []).map((p) => `${p.padrao} → ${p.comoAplicar}`).join(' · ')].join('\n');
  // troca o slide sem redesenhar a tela: imagem, contador, tira, barra e listas acompanham
  function irSlide(i) {
    if (!A?.slides?.length) return;
    slide = (i + A.slides.length) % A.slides.length;
    const s = A.slides[slide];
    const img = root.querySelector('[data-vc-img]'); if (img) { img.src = f(s.arquivo); img.alt = `Slide ${s.n}`; }
    const ct = root.querySelector('[data-vc-cont]'); if (ct) ct.textContent = `${s.n}/${A.slides.length}${s.tipo === 'video' ? ' · vídeo' : ''}`;
    root.querySelectorAll('.vc-t, .vc-barra .cn-seg, .vc-cena, .vc-textos li').forEach((el) => el.classList.toggle('on', +el.dataset.i === slide));
    root.querySelector(`.vc-t[data-i="${slide}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  // ── recriar este vídeo: roteiro traduzido, código e assets por cena; revisar e mandar para o Criador ──
  const recAtual = () => (A.recriacoes || [])[recI] || (A.recriacoes || [])[0] || null;
  function abaRecriar() {
    const Rs = A.recriacoes || [], R = recAtual(), proj = projetoRef(), nome = esc(C.ambientes[proj]?.nome || proj);
    return `<div class="vi-bloco">
      <p class="ed-dica">Refaz <b>o mesmo vídeo</b> em código. A IA traduz a transcrição para PT-BR na voz de <b>${nome}</b> (uma fala por cena, nos tempos das cenas detectadas), liga os efeitos e técnicas de cada cena ao catálogo do Estúdio (efeitos, libs, skills, estilos; “criar” quando não há) e mapeia o que aparece em cada cena aos assets que já existem ou ao que falta gravar, capturar, obter ou criar. Revise aqui e abra no Criador como reel, story, carrossel ou post.</p>
      <div class="vi-alvo">
        <label class="vi-campo"><span class="lbl">Observação (opcional)</span><textarea data-vi-rec-obs rows="2" placeholder="ex.: trocar o app do vídeo por um genérico · até 30 s · eu apareço falando só no começo">${esc(obsRecriar)}</textarea></label>
        <div class="vi-linha">${recriando ? `<div class="rt-pensa"><i class="gira"></i><span>Traduzindo e mapeando as cenas…</span><small data-vi-rrel>${Math.round((Date.now() - recriando) / 1000)} s</small></div>`
          : `<button class="btn primary" data-vi="recriar">${R ? 'Gerar outro plano' : 'Gerar plano de recriação'}</button>${seletorIA(BASE, modelo, 'data-vi-modelo')}`}</div>
      </div>
      ${R ? planoRecriacao(R, Rs) : ''}
    </div>`;
  }
  function planoRecriacao(R, Rs) {
    const nCod = R.cenas.reduce((s, c) => s + c.codigo.length, 0), nCriar = R.cenas.reduce((s, c) => s + c.codigo.filter((x) => x.tipo === 'criar').length, 0);
    const nAs = R.cenas.reduce((s, c) => s + c.assets.length, 0), nUsar = R.cenas.reduce((s, c) => s + c.assets.filter((x) => x.acao === 'usar').length, 0);
    const quando = (r) => new Date(r.criadoEm).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    const destinos = `<div class="vi-rec-dest" role="group" aria-label="Abrir no Criador como">${DESTINOS.map(([k, l, d]) => `<button type="button" class="${destino === k ? 'on' : ''}" data-vi="rec-destino" data-v="${k}" aria-pressed="${destino === k}"><b>${l}</b><small>${d}</small></button>`).join('')}</div>`;
    return `<section class="vi-rec">
      <div class="vi-rec-top">
        ${Rs.length > 1 ? `<select data-vi-rec-sel aria-label="Plano">${Rs.map((r, i) => `<option value="${i}" ${r === R ? 'selected' : ''}>${quando(r)} · ${esc(r.modelo)}${r.observacao ? ' · ' + esc(r.observacao.slice(0, 40)) : ''}</option>`).join('')}</select>` : ''}
        <small class="nada">${quando(R)} · ${esc(R.modelo)}${R.segundos ? ` · ${R.segundos} s` : ''}${R.traduzido ? ` · traduzido do ${esc(R.idiomaOriginal || '?')}` : ''} · ${R.cenas.length} cenas · ${nCod} técnicas (${nCriar} a criar) · ${nAs} assets (${nUsar} já temos)${R.editadoEm ? ' · editado' : ''}<span data-vi-rec-salvo></span></small>
      </div>
      <label class="vi-campo"><span class="lbl">Título</span><input data-rec-g="titulo" value="${esc(R.titulo)}"></label>
      ${R.resumo ? `<p class="an-resumo">${esc(R.resumo)}</p>` : ''}
      <div class="vi-rec-ir">${destinos}<button class="btn primary" data-vi="rec-criador">${ico('criar')}Abrir no Criador</button></div>
      <ol class="vi-rcs">${R.cenas.map((c) => cenaRecriar(c)).join('')}</ol>
      <div class="vi-rec-fim">
        <label class="vi-campo"><span class="lbl">Legenda</span><textarea data-rec-g="legenda" rows="4">${esc(R.legenda)}</textarea></label>
        <label class="vi-campo"><span class="lbl">CTA</span><input data-rec-g="cta" value="${esc(R.cta)}"></label>
        ${R.precisa.length ? `<h4>Para começar</h4><ul class="vi-rec-pre">${R.precisa.map((x) => `<li><em>${x.quem === 'voce' ? 'você' : 'Claude'} · ${esc(x.tipo)}</em> ${esc(x.item)}${x.detalhe ? ` <small>${esc(x.detalhe)}</small>` : ''}</li>`).join('')}</ul>` : ''}
        ${R.riscos.length ? `<h4>Riscos</h4><ul>${R.riscos.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>` : ''}
        ${R.perguntas.length ? `<h4>Perguntas</h4><ul>${R.perguntas.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>` : ''}
      </div>
      <div class="vi-rec-ir">${destinos}<button class="btn primary" data-vi="rec-criador">${ico('criar')}Abrir no Criador</button><button class="btn sm ghost" data-vi="rec-copiar">Copiar roteiro</button></div>
    </section>`;
  }
  function cenaRecriar(c) {
    const nomeCat = (x) => (x.tipo === 'efeito' ? C.efeitos : x.tipo === 'lib' ? C.libs : x.tipo === 'familia' ? C.familias : x.tipo === 'estilo' ? C.estilos : [])?.find((e) => e.id === x.id)?.nome || x.id;
    return `<li class="vi-rc" data-n="${c.n}">
      <div class="vi-rc-q"><button class="cn-q" data-vi="ir" data-t="${c.inicio}" title="Ver no vídeo">${c.quadro ? `<img src="${f(c.quadro)}" loading="lazy" alt="">` : ''}</button><small>${c.n} · ${mmss(c.inicio)}–${mmss(c.fim)}</small></div>
      <div class="vi-rc-c">
        <b>${esc(c.titulo)}</b>${c.semIA ? ' <em class="vi-rc-av">a IA pulou esta cena: veio da análise</em>' : ''}
        ${c.original?.fala ? `<p class="cn-como vi-rc-orig"><span class="lbl">Original</span> “${esc(c.original.fala)}”</p>` : ''}
        <label class="vi-campo"><span class="lbl">Fala</span><textarea rows="2" data-rec-c="fala" placeholder="sem fala nesta cena">${esc(c.fala)}</textarea></label>
        <div class="vi-rc-2">
          <label class="vi-campo"><span class="lbl">Texto na tela</span><input data-rec-c="textoNaTela" value="${esc(c.textoNaTela)}"></label>
          <label class="vi-campo"><span class="lbl">Na tela</span><textarea rows="2" data-rec-c="naTela">${esc(c.naTela)}</textarea></label>
        </div>
        ${c.codigo.length ? `<div class="vi-rc-l"><span class="lbl">Código</span><div class="vi-cods">${c.codigo.map((x, i) => `<span class="vi-cod ${x.tipo}" title="${esc(x.comoFazer || '')}${x.sugerido ? ` (a IA citou ${esc(x.sugerido)}, que não está no catálogo)` : ''}"><b>${TIPO_COD[x.tipo] || x.tipo}</b>${x.tipo === 'criar' ? '' : `${esc(nomeCat(x))} · `}<span>${esc(x.tecnica)}</span><button class="x" data-vi="rec-tira-cod" data-i="${i}" title="Tirar" aria-label="Tirar ${esc(x.tecnica)}">✕</button></span>`).join('')}</div></div>` : ''}
        ${c.assets.length ? `<div class="vi-rc-l"><span class="lbl">Assets</span><div class="pl-as">${c.assets.map((x, i) => { const ex = x.caminho && C.assets.find((y) => y.path === x.caminho); return `<div class="pl-a ${x.acao}">${ex && ['imagem', 'vetor'].includes(ex.kind) ? `<img src="${f(ex.path)}" alt="">` : ''}
          <select data-rec-acao="${i}" aria-label="O que fazer">${Object.entries(ACAO).filter(([k]) => k !== 'usar' || x.caminho).map(([k, l]) => `<option value="${k}" ${x.acao === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
          <span>${esc(x.descricao)}${x.caminho ? `<small>${esc(x.caminho)}</small>` : ''}${x.busca ? `<small>busca: ${esc(x.busca)}</small>` : ''}</span><button class="x" data-vi="rec-tira-asset" data-i="${i}" title="Tirar" aria-label="Tirar ${esc(x.descricao)}">✕</button></div>`; }).join('')}</div></div>` : ''}
        ${c.transicao ? `<small class="pl-tr">→ ${esc(c.transicao)}</small>` : ''}
      </div></li>`;
  }
  const textoRec = (R) => [`${R.titulo} (recriação de @${A.fonte?.dono || '?'}: ${A.fonte?.url || A.id})`, '', ...R.cenas.map((c) => `${c.n}. [${mmss(c.inicio)}–${mmss(c.fim)}] ${c.fala || '(sem fala)'}${c.textoNaTela ? ` | tela: ${c.textoNaTela}` : ''}`), '', `LEGENDA: ${R.legenda}`, `CTA: ${R.cta}`].join('\n');
  async function gerarRecriacao() {
    if (recriando) return;
    obsRecriar = root.querySelector('[data-vi-rec-obs]')?.value ?? obsRecriar;
    recriando = Date.now(); desenhar();
    const rel = setInterval(() => { const el = root?.querySelector('[data-vi-rrel]'); if (el) el.textContent = Math.round((Date.now() - recriando) / 1000) + ' s'; }, 1000);
    try {
      let j = await api(`/api/videoia/${encodeURIComponent(A.id)}/recriar`, 'POST', { observacao: obsRecriar, modelo, amb: projetoRef() });
      while (j.estado === 'rodando') { await new Promise((ok) => setTimeout(ok, 2000)); try { j = await api('/api/ia-job/' + j.id); } catch { /* de novo */ } }
      if (j.estado !== 'pronto') throw new Error(j.erro || 'o plano de recriação falhou');
      A.recriacoes = [j.saida, ...(A.recriacoes || [])]; recI = 0;
      toast(`Plano pronto em ${j.segundos} s · ${custoIA(j)}`, 5000);
    } catch (e) { toast(e.message, 9000); }
    clearInterval(rel); recriando = null; desenhar();
  }
  // as edições ficam na análise (salvas logo depois de digitar)
  function agendarSalvarRec() { clearTimeout(salvarRecT); salvarRecT = setTimeout(salvarRec, 700); }
  function salvarRec() {
    clearTimeout(salvarRecT); salvarRecT = null;
    const R = recAtual();
    if (!R) return Promise.resolve();
    const corpo = { titulo: R.titulo, legenda: R.legenda, cta: R.cta, cenas: R.cenas.map((c) => ({ n: c.n, fala: c.fala, textoNaTela: c.textoNaTela, naTela: c.naTela, codigo: c.codigo, assets: c.assets })) };
    salvandoRec = api(`/api/videoia/${encodeURIComponent(A.id)}/recriar/${encodeURIComponent(R.id)}`, 'PUT', corpo)
      .then((novo) => { R.editadoEm = novo.editadoEm; const el = root?.querySelector('[data-vi-rec-salvo]'); if (el) el.textContent = ' · salvo ✓'; })
      .catch((e) => toast('Não salvou a edição: ' + e.message, 6000));
    return salvandoRec;
  }
  async function abrirNoCriador() {
    const R = recAtual();
    if (!R) return;
    try {
      if (salvarRecT) await salvarRec(); else if (salvandoRec) await salvandoRec;
      const d = await api(`/api/videoia/${encodeURIComponent(A.id)}/criador/${encodeURIComponent(recAtual().id)}?tipo=${encodeURIComponent(destino)}`);
      Criador.importarRecriacao(d);
    } catch (e) { toast(e.message, 6000); }
  }

  // ── brainstorm de temas: ideias para o projeto a partir do que funciona neste vídeo ──
  function abaIdeias() {
    const Bs = A.brainstorms || [], proj = projetoRef(), nome = esc(C.ambientes[proj]?.nome || proj);
    return `<div class="vi-bloco">
      <p class="ed-dica">A IA usa o que fez este vídeo funcionar (gancho, estrutura, ritmo) e cruza com as Referências de <b>${nome}</b>, os ganchos dos outros vídeos analisados e o que o público pergunta nos comentários. Temas que já viraram roteiro neste projeto não se repetem.</p>
      <div class="vi-alvo">
        <label class="vi-campo"><span class="lbl">Foco (opcional)</span><textarea data-vi-foco rows="2" placeholder="ex.: Dia das Mães · dúvidas de quem nunca comprou flores · bastidores da produção">${esc(focoIdeias)}</textarea></label>
        <div class="vi-linha">${pensandoIdeias ? `<div class="rt-pensa"><i class="gira"></i><span>Pensando em temas…</span><small data-vi-irel>${Math.round((Date.now() - pensandoIdeias) / 1000)} s</small></div>`
          : `<button class="btn primary" data-vi="brainstorm">Gerar ideias</button>
            <span class="ia-prov" role="group" aria-label="Quantas ideias">${[6, 8, 10].map((n) => `<button type="button" class="${qtdIdeias === n ? 'on' : ''}" data-vi="qtd-ideias" data-v="${n}">${n}</button>`).join('')}</span><span class="lbl">ideias</span>
            ${seletorIA(BASE, modelo, 'data-vi-modelo')}`}</div>
      </div>
      ${Bs.map((b, ib) => rodadaIdeias(b, ib)).join('')}
    </div>`;
  }
  function rodadaIdeias(b, ib) {
    return `<details class="vi-tr" ${ib === 0 ? 'open' : ''}><summary><b>${b.foco ? esc(b.foco) : 'Ideias'}</b><small>${new Date(b.criadoEm).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })} · ${b.ideias.length} ideias · ${esc(C.ambientes[b.projeto]?.nome || b.projeto || '')} · ${esc(b.modelo)}</small></summary>
      ${b.mensagem ? `<p class="an-resumo">${esc(b.mensagem)}</p>` : ''}
      <div class="vi-ideias">${b.ideias.map((x, i) => `<article class="vi-ideia">
        <div class="vi-ideia-top"><span class="chip">${esc(FMT[x.formato] || x.formato)}</span><span class="chip">${esc(OBJ[x.objetivo] || x.objetivo)}</span>
          <span class="vi-pot" title="potencial ${x.potencial} de 10"><i style="width:${x.potencial * 10}%"></i></span><small>${x.potencial}/10</small></div>
        <h4>${esc(x.tema)}</h4>
        <p class="vi-ang">${esc(x.angulo)}</p>
        <blockquote>${esc(x.gancho)}</blockquote>
        <p>${esc(x.porque)}</p>
        <small class="nada">baseado em: ${esc(x.baseadoEm)}</small>
        <div class="btns"><button class="btn sm primary" data-vi="ideia-roteiro" data-b="${ib}" data-i="${i}">${ico('roteiro')}Criar roteiro</button><button class="btn sm" data-vi="ideia-transpor" data-b="${ib}" data-i="${i}">Transpor para vídeo</button><button class="x" data-vi="ideia-copiar" data-b="${ib}" data-i="${i}" title="Copiar a ideia">⧉</button></div>
      </article>`).join('')}</div></details>`;
  }
  const textoIdeia = (x) => [`Tema: ${x.tema}`, `Ângulo: ${x.angulo}`, `Gancho sugerido: ${x.gancho}`, `Formato: ${FMT[x.formato] || x.formato} · objetivo: ${OBJ[x.objetivo] || x.objetivo}`, `Por que funciona: ${x.porque}`, `Baseado em: ${x.baseadoEm} (análise de @${A.fonte?.dono || '?'}: ${A.fonte?.url || A.id})`].join('\n');
  async function gerarIdeias() {
    if (pensandoIdeias) return;
    focoIdeias = root.querySelector('[data-vi-foco]')?.value || focoIdeias;
    pensandoIdeias = Date.now(); desenhar();
    const rel = setInterval(() => { const el = root?.querySelector('[data-vi-irel]'); if (el) el.textContent = Math.round((Date.now() - pensandoIdeias) / 1000) + ' s'; }, 1000);
    try {
      let j = await api(`/api/videoia/${encodeURIComponent(A.id)}/brainstorm`, 'POST', { foco: focoIdeias, quantidade: qtdIdeias, modelo, amb: projetoRef() });
      while (j.estado === 'rodando') { await new Promise((ok) => setTimeout(ok, 2000)); try { j = await api('/api/ia-job/' + j.id); } catch { /* de novo */ } }
      if (j.estado !== 'pronto') throw new Error(j.erro || 'o brainstorm falhou');
      A.brainstorms = [j.saida, ...(A.brainstorms || [])];
      toast(`${j.saida.ideias.length} ideias em ${j.segundos} s · ${custoIA(j)}`, 5000);
    } catch (e) { toast(e.message, 9000); }
    clearInterval(rel); pensandoIdeias = null; desenhar();
  }
  async function ideiaParaRoteiro(b, x) {
    try {
      const r = await api('/api/roteiros', 'POST', { assunto: x.tema, formato: x.formato, ambiente: b.projeto || projetoRef(), fonteTexto: textoIdeia(x), origem: { videoia: A.id } });
      location.hash = '#/roteiros/' + r.id;
    } catch (e) { toast(e.message, 6000); }
  }

  function abaTranspor() {
    const T = A.transposicoes || [], rots = casa.roteiros || [], pecas = (C?.pecas || []).filter((p) => p.tipo !== 'kit' && p.tipo !== 'pasta');
    return `<div class="vi-bloco">
      <p class="ed-dica">A IA cruza o gancho, os trechos-gancho, a estrutura e o ritmo deste vídeo com a sua análise de Referências, o Analytics e os ganchos de outros vídeos analisados, e escreve ganchos, estrutura, ritmo e como fazer em código, na sua voz, para o vídeo que você escolher. Nada de cópia literal.</p>
      <div class="vi-alvo">
        <div class="vi-tabs sm">${[['roteiro', 'Um roteiro meu'], ['peca', 'Uma peça'], ['tema', 'Um tema novo']].map(([k, l]) => `<button class="${alvo.tipo === k ? 'on' : ''}" data-vi="alvo" data-v="${k}">${l}</button>`).join('')}</div>
        ${alvo.tipo === 'roteiro' ? `<select data-vi-alvo-ref><option value="">— escolha o roteiro —</option>${rots.map((r) => `<option value="${esc(r.id)}" ${alvo.ref === r.id ? 'selected' : ''}>${esc(r.titulo)}</option>`).join('')}</select>`
          : alvo.tipo === 'peca' ? `<select data-vi-alvo-ref><option value="">— escolha a peça —</option>${pecas.map((p) => `<option value="${esc(p.pasta)}" ${alvo.ref === p.pasta ? 'selected' : ''}>${esc(p.titulo || p.id)}</option>`).join('')}</select>`
          : `<textarea data-vi-alvo-txt rows="2" placeholder="ex.: o que é uma API, explicado com o garçom do restaurante">${esc(alvo.texto || '')}</textarea>`}
        <div class="vi-linha">${transpondo ? `<div class="rt-pensa"><i class="gira"></i><span>Cruzando e escrevendo…</span><small data-vi-trel>${Math.round((Date.now() - transpondo) / 1000)} s</small></div>` : `<button class="btn primary" data-vi="transpor">Transpor</button>${seletorIA(BASE, modelo, 'data-vi-modelo')}`}</div>
      </div>
      ${T.map((t, i) => transposicao(t, i)).join('')}
    </div>`;
  }
  function transposicao(t, i) {
    return `<details class="vi-tr" ${i === 0 ? 'open' : ''}><summary><b>${esc(t.alvo?.titulo || 'vídeo')}</b><small>${new Date(t.criadoEm).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })} · ${esc(t.modelo)}</small></summary>
      ${t.mensagem ? `<p class="an-resumo">${esc(t.mensagem)}</p>` : ''}
      <h4>Ganchos</h4><div class="rt-ganchos">${t.ganchos.map((g) => `<div class="rt-gcard"><div class="rt-gtop"><span class="chip">${esc(g.formula)}</span></div><blockquote>${esc(g.fala)}</blockquote><p><b>Na tela:</b> ${esc(g.naTela)}</p><p>${esc(g.porque)}</p><small class="nada">baseado em: ${esc(g.baseadoEm)}</small></div>`).join('')}</div>
      <h4>Estrutura</h4><div class="an-tab"><table><thead><tr><th>Parte</th><th>Tempo</th><th>Fala</th><th>Na tela</th><th>Ritmo</th></tr></thead><tbody>${t.estrutura.map((e) => `<tr><td><b>${esc(e.parte)}</b></td><td>${esc(e.segundos)}</td><td>${esc(e.fala)}</td><td>${esc(e.naTela)}</td><td>${esc(e.ritmo)}</td></tr>`).join('')}</tbody></table></div>
      <h4>Ritmo-alvo</h4><p>~${seg(t.ritmo.duracaoAlvo)} · ~${t.ritmo.cortesPorMin} cortes/min</p><ul>${t.ritmo.regras.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
      ${t.cenasEmCodigo?.length ? `<h4>Em código</h4><ul class="vi-padroes">${t.cenasEmCodigo.map((c) => `<li><b>${esc(c.ideia)}</b> ${esc(c.comoFazer)}</li>`).join('')}</ul>` : ''}
      <h4>Legenda</h4><p class="vi-leg">${esc(t.legenda)}</p><p><b>CTA:</b> ${esc(t.cta)}</p>
      ${t.evitar?.length ? `<h4>Evitar</h4><ul>${t.evitar.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      <div class="btns"><button class="btn primary sm" data-vi="criar-roteiro" data-i="${i}">${ico('roteiro')}Criar roteiro com isso</button><button class="btn sm ghost" data-vi="copiar-tr" data-i="${i}">Copiar</button></div>
    </details>`;
  }
  const textoTr = (t) => [`Adaptação de @${A.fonte?.dono || '?'} (${A.fonte?.url || A.id}) para: ${t.alvo?.titulo || ''}`, t.mensagem, '', 'GANCHOS', ...t.ganchos.map((g, i) => `${i + 1}. ${g.fala} | tela: ${g.naTela} (${g.formula}; base: ${g.baseadoEm})`), '', 'ESTRUTURA', ...t.estrutura.map((e) => `${e.parte} (${e.segundos} s): ${e.fala} | tela: ${e.naTela} | ritmo: ${e.ritmo}`), '', `RITMO: ~${t.ritmo.duracaoAlvo} s, ~${t.ritmo.cortesPorMin} cortes/min. ${t.ritmo.regras.join(' ')}`, '', 'EM CÓDIGO', ...(t.cenasEmCodigo || []).map((c) => `- ${c.ideia}: ${c.comoFazer}`), '', `LEGENDA: ${t.legenda}`, `CTA: ${t.cta}`, ...(t.evitar?.length ? ['', 'EVITAR: ' + t.evitar.join(' · ')] : [])].join('\n');

  // ── ações ──
  async function analisar(fonte) {
    if (job) return;
    const fmt = fonte.formato === 'carrossel' ? 'carrossel' : 'reel';
    job = { estado: 'rodando', formato: fmt, etapa: 'fonte', msg: fmt === 'carrossel' ? 'Achando o carrossel…' : 'Achando o vídeo…', inicio: Date.now() };
    desenhar();
    try {
      Object.assign(job, await api('/api/videoia', 'POST', { ...fonte, modelo, whisper, amb: projetoRef() }), { formato: fmt });
      while (job.estado === 'rodando') {
        await new Promise((ok) => setTimeout(ok, 1500));
        try { Object.assign(job, await api('/api/videoia/job/' + job.id)); } catch { /* de novo */ }
        if (aqui() && !A) { const p = root.querySelector('.vi-prog'); if (p) p.outerHTML = progresso(); }
      }
      if (job.estado !== 'pronto') throw new Error(job.erro || 'a análise falhou');
      toast(`${fmt === 'carrossel' ? 'Carrossel' : 'Vídeo'} analisado em ${job.segundos} s`, 4000);
      const fim = job.analise; job = null; guardar(fmt === 'carrossel' ? 'vi.urlC' : 'vi.url', ''); slide = 0;
      location.hash = '#/videoia/' + encodeURIComponent(fim);
      if (aqui()) montar(root, fim);   // o hash pode não mudar (mesma análise refeita)
      return;
    } catch (e) { toast(e.message, 9000); }
    job = null;
    desenhar();
  }
  async function transpor() {
    if (transpondo) return;
    const a = alvo.tipo === 'tema' ? { tipo: 'tema', texto: root.querySelector('[data-vi-alvo-txt]')?.value || alvo.texto } : { tipo: alvo.tipo, ref: alvo.ref };
    if (a.tipo !== 'tema' && !a.ref) return toast('Escolha o vídeo de destino.');
    transpondo = Date.now(); desenhar();
    const rel = setInterval(() => { const el = root?.querySelector('[data-vi-trel]'); if (el) el.textContent = Math.round((Date.now() - transpondo) / 1000) + ' s'; }, 1000);
    try {
      let j = await api(`/api/videoia/${encodeURIComponent(A.id)}/transpor`, 'POST', { alvo: a, modelo, amb: projetoRef() });
      while (j.estado === 'rodando') { await new Promise((ok) => setTimeout(ok, 2000)); try { j = await api('/api/ia-job/' + j.id); } catch { /* de novo */ } }
      if (j.estado !== 'pronto') throw new Error(j.erro || 'a transposição falhou');
      A.transposicoes = [j.saida, ...(A.transposicoes || [])];
      toast(`Pronto em ${j.segundos} s · ${custoIA(j)}`, 5000);
    } catch (e) { toast(e.message, 9000); }
    clearInterval(rel); transpondo = null; desenhar();
  }
  async function criarRoteiro(t) {
    try {
      const assunto = t.alvo?.tipo === 'tema' ? t.alvo.titulo : `${t.alvo?.titulo || 'Vídeo'} no estilo de @${A.fonte?.dono || 'referência'}`;
      const r = await api('/api/roteiros', 'POST', { assunto, fonteTexto: textoTr(t), ambiente: S.amb || 'pedroborela', origem: { videoia: A.id } });
      location.hash = '#/roteiros/' + r.id;
    } catch (e) { toast(e.message, 6000); }
  }

  document.addEventListener('click', async (e) => {
    if (!aqui()) return;
    const b = e.target.closest('[data-vi]');
    if (!b || !root.contains(b)) return;
    const a = b.dataset.vi;
    if (a === 'analisar') {
      const url = root.querySelector('[data-vi-url]')?.value.trim();
      if (!url) return toast(ehCarrossel() ? 'Cole o link de um carrossel.' : 'Cole o link de um reel ou de um vídeo do YouTube.');
      guardar(ehCarrossel() ? 'vi.urlC' : 'vi.url', url); analisar({ url, ...(ehCarrossel() ? { formato: 'carrossel' } : {}) });
    }
    else if (a === 'formato') { formato = b.dataset.v; guardar('vi.formato', formato); refGrupo = ''; refTodos = false; desenhar(); }
    else if (a === 'slide') irSlide(+b.dataset.i);
    else if (a === 'slide-ant' || a === 'slide-prox') irSlide(slide + (a === 'slide-ant' ? -1 : 1));
    else if (a === 'aba-c') { abaC = b.dataset.v; guardar('vi.abaC', abaC); desenhar(); }
    else if (a === 'c-copiar') copiar(textoCarrossel());
    else if (a === 'c-roteiro') {
      try {
        const r = await api('/api/roteiros', 'POST', { assunto: `Carrossel na estrutura de @${A.fonte?.dono || 'referência'}`, formato: 'carrossel', fonteTexto: textoCarrossel(), ambiente: projetoRef(), origem: { videoia: A.id } });
        location.hash = '#/roteiros/' + r.id;
      } catch (er) { toast(er.message, 6000); }
    }
    else if (a === 'refazer') {
      // reel seu volta pela Meta (o link casa com o post da conta); de terceiro, pelo Apify; carrossel reaproveita os slides baixados
      const fo = A.fonte || {}, src = A.formato === 'carrossel' ? { url: fo.url, formato: 'carrossel' } : fo.tipo === 'estudio' ? { arquivo: fo.arquivo } : fo.url ? { url: fo.url } : null;
      if (!src) return toast('Não sei de onde veio este vídeo.');
      A = null; id = ''; analisar(src);
    }
    else if (a === 'fonte') { fonteAba = b.dataset.v; guardar('vi.fonte', fonteAba); desenhar(); }
    else if (a === 'whisper') { whisper = b.dataset.v; guardar('vi.whisper', whisper); desenhar(); }
    else if (a === 'analisar-meu') { const v = root.querySelector('[data-vi-meu-sel]')?.value; if (v) analisar({ mediaId: v }); }
    else if (a === 'analisar-peca') { const v = root.querySelector('[data-vi-peca-sel]')?.value; if (v) analisar({ arquivo: v }); }
    else if (a === 'lista') { lista = b.dataset.v; guardar('vi.lista', lista); desenhar(); if (lista === 'refs') root.querySelector('.vi-refg')?.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
    else if (a === 'ref-grupo') { refGrupo = b.dataset.v; guardar('vi.refGrupo', refGrupo); refTodos = false; desenhar(); }
    else if (a === 'ref-todos') { refTodos = !refTodos; desenhar(); }
    else if (a === 'analisar-ref') { root.querySelector('.vi-nova')?.scrollIntoView({ block: 'start', behavior: 'smooth' }); analisar({ url: b.dataset.url, ...(ehCarrossel() ? { formato: 'carrossel' } : {}) }); }
    else if (a === 'aba') { aba = b.dataset.v; guardar('vi.aba', aba); desenhar(); }
    else if (a === 'alvo') { alvo = { ...alvo, tipo: b.dataset.v, ref: '' }; guardar('vi.alvo', alvo); desenhar(); }
    else if (a === 'ir') { const v = root.querySelector('[data-vi-video]'); if (v) { v.currentTime = +b.dataset.t + 0.01; v.play().catch(() => {}); } }
    else if (a === 'transpor') transpor();
    else if (a === 'recriar') gerarRecriacao();
    else if (a === 'rec-destino') { destino = b.dataset.v; guardar('vi.destino', destino); root.querySelectorAll('[data-vi="rec-destino"]').forEach((x) => { const on = x.dataset.v === destino; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); }); }
    else if (a === 'rec-criador') abrirNoCriador();
    else if (a === 'rec-copiar') copiar(textoRec(recAtual()));
    else if (a === 'rec-tira-cod' || a === 'rec-tira-asset') {
      const c = recAtual()?.cenas.find((x) => x.n === +b.closest('.vi-rc')?.dataset.n);
      if (!c) return;
      (a === 'rec-tira-cod' ? c.codigo : c.assets).splice(+b.dataset.i, 1);
      salvarRec(); desenhar();
    }
    else if (a === 'brainstorm') gerarIdeias();
    else if (a === 'qtd-ideias') { qtdIdeias = +b.dataset.v; guardar('vi.qtdIdeias', qtdIdeias); focoIdeias = root.querySelector('[data-vi-foco]')?.value ?? focoIdeias; desenhar(); }
    else if (a === 'ideia-roteiro' || a === 'ideia-transpor' || a === 'ideia-copiar') {
      const bb = A.brainstorms?.[+b.dataset.b], x = bb?.ideias?.[+b.dataset.i];
      if (!x) return;
      if (a === 'ideia-copiar') copiar(textoIdeia(x));
      else if (a === 'ideia-roteiro') ideiaParaRoteiro(bb, x);
      else { alvo = { tipo: 'tema', ref: '', texto: `${x.tema} — ${x.angulo}. Gancho sugerido: ${x.gancho}` }; guardar('vi.alvo', alvo); aba = 'transpor'; guardar('vi.aba', aba); desenhar(); root.querySelector('.vi-tabs')?.scrollIntoView({ block: 'start', behavior: 'smooth' }); transpor(); }
    }
    else if (a === 'criar-roteiro') criarRoteiro(A.transposicoes[+b.dataset.i]);
    else if (a === 'copiar-tr') copiar(textoTr(A.transposicoes[+b.dataset.i]));
    else if (a === 'copiar-fala') copiar((A.transcricao?.segmentos || []).map((s) => `[${mmss(s.inicio)}] ${s.texto}`).join('\n'));
    else if (a === 'copiar-gancho') { const g = (soProjeto ? casa.banco.filter((x) => x.projeto === projetoRef()) : casa.banco)[+b.dataset.i]; if (g) copiar(g.texto); }
    else if (a === 'mover') mover();
    else if (a === 'excluir') {
      if (!await confirmar(`Excluir a análise de ${A.fonte?.dono ? '@' + A.fonte.dono : A.id}?`, A.formato === 'carrossel' ? 'A pasta com os slides baixados e a análise vai para a lixeira do Estúdio.' : 'A pasta com o vídeo baixado, os quadros e a análise vai para a lixeira do Estúdio.')) return;
      const r = await fetch('/api/lixeira', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ caminho: `estudio/videoia/${A.id}` }) });
      if (!r.ok) return toast('Não consegui excluir.', 5000);
      A = null; location.hash = '#/videoia'; toast('Análise na lixeira');
    }
  });
  document.addEventListener('change', (e) => {
    if (!aqui()) return;
    const t = e.target;
    if (t.matches('[data-vi-modelo]')) { modelo = t.value; guardar('vi.modelo', modelo); }
    else if (t.matches('[data-vi-whisper]')) { whisper = t.value; guardar('vi.whisper', whisper); }
    else if (t.matches('[data-vi-so]')) { soProjeto = t.checked; guardar('vi.soProjeto', soProjeto); desenhar(); }
    else if (t.matches('[data-vi-alvo-ref]')) { alvo = { ...alvo, ref: t.value }; guardar('vi.alvo', alvo); }
    else if (t.matches('[data-vi-rec-sel]')) { if (salvarRecT) salvarRec(); recI = +t.value; desenhar(); }
    else if (t.matches('[data-rec-acao]')) {
      const c = recAtual()?.cenas.find((x) => x.n === +t.closest('.vi-rc')?.dataset.n), x = c?.assets[+t.dataset.recAcao];
      if (!x) return;
      x.acao = t.value; if (x.acao !== 'usar') delete x.caminho;
      t.closest('.pl-a').className = 'pl-a ' + x.acao;
      salvarRec();
    }
  });
  document.addEventListener('input', (e) => {
    if (!aqui()) return;
    if (e.target.matches('[data-vi-alvo-txt]')) { alvo = { ...alvo, texto: e.target.value }; guardar('vi.alvo', alvo); }
    if (e.target.matches('[data-vi-foco]')) focoIdeias = e.target.value;
    if (e.target.matches('[data-vi-rec-obs]')) obsRecriar = e.target.value;
    if (e.target.matches('[data-rec-g]')) { const R = recAtual(); if (R) { R[e.target.dataset.recG] = e.target.value; agendarSalvarRec(); } }
    if (e.target.matches('[data-rec-c]')) { const c = recAtual()?.cenas.find((x) => x.n === +e.target.closest('.vi-rc')?.dataset.n); if (c) { c[e.target.dataset.recC] = e.target.value; agendarSalvarRec(); } }
  });
  document.addEventListener('keydown', (e) => {
    if (aqui() && e.key === 'Enter' && e.target.matches('[data-vi-url]')) root.querySelector('[data-vi="analisar"]')?.click();
    // ← → trocam o slide do carrossel (fora de campos de texto)
    if (aqui() && A?.formato === 'carrossel' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.target.closest('input, textarea, select, [contenteditable]')) { e.preventDefault(); irSlide(slide + (e.key === 'ArrowLeft' ? -1 : 1)); }
  });
  // tocar: cabeça da barra, cena e fala atuais acompanham o vídeo
  document.addEventListener('timeupdate', (e) => {
    if (!aqui() || !A || !e.target.matches?.('[data-vi-video]')) return;
    const t = e.target.currentTime;
    const cab = root.querySelector('[data-vi-cabeca]'); if (cab) cab.style.left = (t / A.dur) * 100 + '%';
    const i = A.cenas.findIndex((c) => t >= c.inicio && t < c.fim);
    if (i !== atual) {
      atual = i;
      root.querySelectorAll('.cn-seg, .cn-cena').forEach((el) => el.classList.toggle('on', +el.dataset.i === i));
      if (aba === 'cenas') root.querySelector(`.cn-cena[data-i="${i}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
    root.querySelectorAll('.vi-fala p').forEach((p) => p.classList.toggle('on', t >= +p.dataset.ini && t < +p.dataset.fim));
  }, true);

  const abrirLink = (url, fmt) => { formato = fmt; guardar('vi.formato', fmt); guardar(fmt === 'carrossel' ? 'vi.urlC' : 'vi.url', url); fonteAba = 'link'; guardar('vi.fonte', 'link'); location.hash = '#/videoia'; };
  return { montar, analisarLink: (url) => abrirLink(url, 'reel'), analisarCarrossel: (url) => abrirLink(url, 'carrossel') };
})();
