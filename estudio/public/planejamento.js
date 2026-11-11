// Planejamento: a semana (vagas da rotina × peças), as campanhas, a estratégia do ambiente e a rotina.
// Nada aqui chama IA: é o quadro onde se decide o que sai, quando e por quê.
'use strict';

window.Plano = (() => {
  let root = null, V = null, aba = 'semana', de = '', campanhaId = '', sujo = null;
  const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  const DIAS_C = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  const ORDEM_DIAS = [1, 2, 3, 4, 5, 6, 0];
  const FORMATO = { reel: 'Reel', carrossel: 'Carrossel', story: 'Story', post: 'Post', video: 'Vídeo' };
  const PLURAL = { reel: 'reels', carrossel: 'carrosséis', story: 'stories', post: 'posts', video: 'vídeos' };
  const ICO_F = { reel: 'reel', carrossel: 'carrossel', story: 'destaque', post: 'assets', video: 'proposta' };
  const OBJETIVO = { alcance: 'Alcance', autoridade: 'Autoridade', relacionamento: 'Relacionamento', leads: 'Captar contatos', vendas: 'Vendas', lancamento: 'Lançamento' };
  const ESTADO = { vazia: 'vaga aberta', ideia: 'ideia', produzindo: 'em produção', pronta: 'pronta', publicada: 'no ar', pulada: 'pulada' };
  const ABAS = [['semana', 'Semana'], ['campanhas', 'Campanhas'], ['estrategia', 'Estratégia'], ['rotina', 'Rotina']];

  const amb = () => (S.amb && S.amb !== 'kit' && C.ambientes[S.amb] ? S.amb : Object.entries(C.ambientes).find(([, a]) => a.foco)?.[0] || Object.keys(C.ambientes)[0]);
  const api = async (rota, metodo = 'GET', corpo) => {
    const r = await fetch(rota, { method: metodo, headers: corpo ? { 'Content-Type': 'application/json' } : {}, body: corpo ? JSON.stringify(corpo) : undefined });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.erro || 'não deu certo');
    return j;
  };
  const dia = (s) => parseDia(s);
  const fDia = (s) => { const d = dia(s); return `${d.getDate()} ${MESES[d.getMonth()]}`; };
  const fPeriodo = (a, b) => (a.slice(0, 7) === b.slice(0, 7) ? `${dia(a).getDate()}–${fDia(b)}` : `${fDia(a)} – ${fDia(b)}`);
  const mais = (s, n) => { const d = dia(s); d.setDate(d.getDate() + n); return isoDia(d); };
  const pilarNome = (id) => V?.estrategia?.pilares?.find((p) => p.id === id)?.nome || '';
  const faltaTxt = (por) => Object.entries(por).map(([f, n]) => `${n} ${n === 1 ? FORMATO[f].toLowerCase() : PLURAL[f]}`).join(', ');

  // o que a tela de criação precisa saber quando se chega nela por uma vaga
  function guardarContexto(c) { guardar('plano.contexto', { ...c, em: Date.now() }); }
  function pegarContexto() {
    const c = lembrar('plano.contexto', null);
    guardar('plano.contexto', null);
    return c && Date.now() - c.em < 10 * 60e3 ? c : null;
  }

  async function montar(r, param) {
    root = r;
    const [a, id] = String(param || '').split(':');
    aba = ABAS.some(([k]) => k === a) ? a : a === 'campanha' ? 'campanhas' : 'semana';
    campanhaId = a === 'campanha' ? id || '' : '';
    if (!root.querySelector('.pn')) root.innerHTML = '<div class="empty"><i class="gira"></i> lendo o planejamento…</div>';
    await recarregar();
  }
  async function recarregar() {
    const a = amb();
    try { V = await api(`/api/plano?amb=${encodeURIComponent(a)}&semanas=5${de ? '&de=' + de : ''}`); } catch (e) { root.innerHTML = `<div class="empty">${esc(e.message)}</div>`; return; }
    if (S.view !== 'planejamento') return;
    sujo = null;
    desenhar();
  }

  function desenhar() {
    const a = C.ambientes[V.ambiente];
    const s0 = V.semanas[0].resumo;
    const camp = campanhaId && V.campanhas.find((x) => x.id === campanhaId);
    topo(camp ? camp.nome : 'Planejamento', camp ? `campanha · ${fPeriodo(camp.inicio, camp.fim)}` : aba === 'semana' ? `${a?.nome || V.ambiente} · ${s0.total ? `${s0.total - s0.faltam} de ${s0.total} vagas da semana com peça` : 'sem rotina definida'}`
      : aba === 'campanhas' ? `${V.campanhas.length} campanha${V.campanhas.length === 1 ? '' : 's'} em ${a?.nome || V.ambiente}`
        : aba === 'estrategia' ? `para quem, com que pilares e metas · ${a?.nome || V.ambiente}` : `o que sai em cada dia da semana · ${a?.nome || V.ambiente}`);
    const corpo = { semana: vSemana, campanhas: campanhaId ? vCampanha : vCampanhas, estrategia: vEstrategia, rotina: vRotina }[aba]();
    root.innerHTML = `<div class="pn" style="--amb:${esc(a?.cor || 'var(--accent)')}">
      <nav class="pn-abas">${ABAS.map(([k, n]) => `<a class="${aba === k ? 'on' : ''}" href="#/planejamento/${k}" data-go="planejamento" data-pre="${k}">${n}</a>`).join('')}
        ${!S.amb ? `<span class="pn-aviso">mostrando ${esc(a?.nome || '')} · escolha outro ambiente no trilho</span>` : ''}</nav>
      ${corpo}</div>`;
  }

  // ── semana ──────────────────────────────────────────────────────────────
  function cartaoVaga(v) {
    const pn = pilarNome(v.pilar);
    const acoes = v.estado === 'pulada' ? `<button class="btn sm ghost" data-pl="retomar">Retomar</button>`
      : v.peca ? `<button class="btn sm ghost" data-pl="soltar" title="Tirar a peça desta vaga">Trocar</button>`
        : `<button class="btn sm primary" data-pl="criar">Criar</button><button class="btn sm" data-pl="usar">Usar peça</button><button class="btn sm ghost" data-pl="pular" title="Esta semana não sai">Pular</button>`;
    return `<article class="pn-vaga ${v.estado} ${v.atrasada ? 'atrasada' : ''}" data-vaga="${esc(v.vaga)}" data-dia="${v.dia}">
      <header>${ico(ICO_F[v.formato])}<b>${FORMATO[v.formato]}</b>${v.hora ? `<time>${v.hora}</time>` : ''}</header>
      ${pn ? `<span class="pn-pilar">${esc(pn)}</span>` : ''}
      ${v.peca ? `<button class="pn-peca" data-sel="peca:${esc(v.peca.id)}"><strong>${esc(v.peca.titulo)}</strong>${stTag(v.peca.status)}</button>`
        : v.estado === 'pulada' ? '<p class="pn-nada">não sai esta semana</p>'
          : `<textarea class="pn-ideia" rows="2" placeholder="anotar a ideia…" data-pl-ideia>${esc(v.titulo)}</textarea>`}
      <footer><span class="pn-estado">${v.atrasada ? 'atrasada' : ESTADO[v.estado]}</span><span class="btns">${acoes}</span></footer>
    </article>`;
  }

  function vSemana() {
    const sem = V.semanas[0], r = sem.resumo;
    const ativas = V.campanhas.filter((c) => !c.encerrada && c.inicio <= sem.ate && c.fim >= sem.de);
    if (!V.rotina.vagas.length) {
      return `<div class="pn-vazio"><h2>Ainda não existe uma rotina para ${esc(C.ambientes[V.ambiente]?.nome || '')}</h2>
        <p>Defina o que sai em cada dia da semana. O Estúdio abre as vagas toda semana e mostra o que falta produzir.</p>
        <div class="btns"><a class="btn primary" href="#/planejamento/rotina" data-go="planejamento" data-pre="rotina">Definir a rotina</a>
        <button class="btn" data-pl="rotina-padrao">Começar com 3 reels + 1 carrossel</button></div></div>`;
    }
    const colunas = ORDEM_DIAS.map((_, i) => {
      const d = mais(sem.de, i), vs = sem.vagas.filter((v) => v.dia === d), ex = sem.extras.filter((e) => e.dia === d);
      return `<section class="pn-dia ${d === V.hoje ? 'hoje' : ''} ${d < V.hoje ? 'passou' : ''}">
        <h3><span>${DIAS_C[dia(d).getDay()]}</span><b>${dia(d).getDate()}</b></h3>
        ${vs.map(cartaoVaga).join('')}
        ${ex.map((e) => `<button class="pn-extra" data-sel="peca:${esc(e.peca.id)}" title="Tem data neste dia mas não ocupa vaga da rotina"><strong>${esc(e.peca.titulo)}</strong>${stTag(e.peca.status)}</button>`).join('')}
        ${!vs.length && !ex.length ? '<p class="pn-folga">folga</p>' : ''}
      </section>`;
    }).join('');
    const prox = V.semanas.slice(1).map((s) => `<button class="pn-prox" data-pl="ir-semana" data-de="${s.de}">
      <b>${fPeriodo(s.de, s.ate)}</b>
      <span class="pn-bolas">${s.vagas.filter((v) => v.estado !== 'pulada').map((v) => `<i class="${v.estado}" title="${FORMATO[v.formato]} · ${ESTADO[v.estado]}"></i>`).join('')}</span>
      <small>${s.resumo.faltam ? `faltam ${faltaTxt(s.resumo.porFormato)}` : s.resumo.total ? 'completa' : 'sem vagas'}</small></button>`).join('');
    return `
      <div class="pn-sem-top">
        <div class="pn-nav"><button class="btn sm" data-pl="semana" data-n="-1" aria-label="Semana anterior">‹</button><h2>${fPeriodo(sem.de, sem.ate)}</h2><button class="btn sm" data-pl="semana" data-n="1" aria-label="Próxima semana">›</button>
          ${sem.de <= V.hoje && V.hoje <= sem.ate ? '' : '<button class="btn sm ghost" data-pl="hoje">Esta semana</button>'}</div>
        <dl class="pn-conta">
          <div><dt>no ar</dt><dd>${r.publicadas}</dd></div><div><dt>prontas</dt><dd>${r.prontas}</dd></div><div><dt>em produção</dt><dd>${r.produzindo}</dd></div>
          <div class="${r.faltam ? 'falta' : ''}"><dt>faltam</dt><dd>${r.faltam}</dd></div>
        </dl>
        <p class="pn-falta">${r.faltam ? `Para fechar a semana: <b>${faltaTxt(r.porFormato)}</b>${r.atrasadas ? ` · ${r.atrasadas} atrasada${r.atrasadas > 1 ? 's' : ''}` : ''}` : r.total ? 'Semana fechada: toda vaga tem peça.' : ''}</p>
      </div>
      ${ativas.length ? `<div class="pn-faixas">${ativas.map((c) => {
        const f = c.fases.find((x) => x.inicio <= sem.ate && x.fim >= sem.de);
        return `<a class="pn-faixa" href="#/planejamento/campanha:${esc(c.id)}" data-go="planejamento" data-pre="campanha:${esc(c.id)}"><b>${esc(c.nome)}</b>${f ? `<span>fase ${esc(f.nome)}${f.foco ? ' · ' + esc(f.foco) : ''}</span>` : `<span>${OBJETIVO[c.objetivo]}</span>`}<em>até ${fDia(c.fim)}</em></a>`;
      }).join('')}</div>` : ''}
      <div class="pn-grade">${colunas}</div>
      <div class="sec"><h2>Próximas semanas</h2><p>cada bolinha é uma vaga · cheia = tem peça</p></div>
      <div class="pn-proxs">${prox}</div>`;
  }

  // ── campanhas ───────────────────────────────────────────────────────────
  function barraCampanha(c) {
    const total = dia(c.fim) - dia(c.inicio) + 864e5;
    const pos = (s) => Math.max(0, Math.min(100, ((dia(s) - dia(c.inicio)) / total) * 100));
    const fim = (s) => Math.max(0, Math.min(100, ((dia(s) - dia(c.inicio) + 864e5) / total) * 100));
    const agora = V.hoje >= c.inicio && V.hoje <= c.fim ? `<i class="agora" style="left:${pos(V.hoje) + 50 / (total / 864e5)}%"></i>` : '';
    return `<div class="pn-linha">${c.fases.map((f, i) => `<span class="f${i % 3}" style="left:${pos(f.inicio)}%;width:${Math.max(2, fim(f.fim) - pos(f.inicio))}%" title="${esc(f.nome)} · ${fPeriodo(f.inicio, f.fim)}">${esc(f.nome)}</span>`).join('')}${agora}</div>`;
  }
  const momentoTxt = (r) => (r.estado === 'planejada' ? `começa em ${r.faltam} dia${r.faltam === 1 ? '' : 's'}` : r.estado === 'ativa' ? `no ar${r.fase ? ' · fase ' + r.fase.nome : ''} · restam ${r.restam} dia${r.restam === 1 ? '' : 's'}` : 'encerrada');

  function vCampanhas() {
    const cartao = (c) => {
      const r = c.retrato, feitas = r.publicadas + r.prontas, alvo = c.pecasPlanejadas || r.pecas.length;
      return `<a class="pn-camp ${r.estado}" href="#/planejamento/campanha:${esc(c.id)}" data-go="planejamento" data-pre="campanha:${esc(c.id)}">
        <header><b>${esc(c.nome)}</b><span class="pn-obj">${OBJETIVO[c.objetivo]}</span></header>
        <p>${esc(c.mensagem || 'sem mensagem central ainda')}</p>
        ${barraCampanha(c)}
        <footer><span>${fPeriodo(c.inicio, c.fim)} · ${momentoTxt(r)}</span><em>${feitas} de ${alvo || 0} peças prontas</em></footer>
      </a>`;
    };
    return `<div class="sec" style="margin-top:0"><h2>Campanhas</h2><p>um período com começo, fim, mensagem e fases</p><span class="grow"></span><button class="btn primary" data-pl="nova-campanha">${ico('criar')}Nova campanha</button></div>
      ${V.campanhas.length ? `<div class="pn-camps">${V.campanhas.map(cartao).join('')}</div>`
        : '<div class="pn-vazio"><h2>Nenhuma campanha ainda</h2><p>Uma campanha junta peças em torno de um objetivo e de um período: um lançamento, uma data, uma série. As peças se ligam a ela pelo inspetor ou ao criar a partir de uma vaga.</p></div>'}`;
  }

  const campo = (k, rot, v, extra = '') => `<label ${extra}><span class="lbl">${rot}</span><input data-c="${k}" value="${esc(v ?? '')}"></label>`;
  const area = (k, rot, v, dica = '', linhas = 3) => `<label class="full"><span class="lbl">${rot}</span><textarea data-c="${k}" rows="${linhas}" placeholder="${esc(dica)}">${esc(v ?? '')}</textarea></label>`;

  function vCampanha() {
    const c = sujo || V.campanhas.find((x) => x.id === campanhaId);
    if (!c) return '<div class="empty">Campanha não encontrada.</div>';
    const r = V.campanhas.find((x) => x.id === campanhaId)?.retrato || { pecas: [] };
    const soltas = C.pecas.filter((p) => p.ambiente === V.ambiente && !p.campanha && !['kit', 'pasta'].includes(p.tipo));
    const alvo = c.pecasPlanejadas || 0;
    return `<div class="pn-det">
      <div class="pn-det-top"><a class="btn sm ghost" href="#/planejamento/campanhas" data-go="planejamento" data-pre="campanhas">← Campanhas</a>
        <span class="pn-salvo" id="plSalvo">salvo</span><span class="grow"></span>
        <label class="chk"><input type="checkbox" data-c="encerrada" ${c.encerrada ? 'checked' : ''}> encerrada</label>
        <button class="btn sm ghost perigo-txt" data-pl="excluir-campanha">${ico('lixeira')}Excluir</button></div>
      <div class="pn-det-cols">
        <div>
          <div class="form">
            ${campo('nome', 'Nome', c.nome, 'class="full"')}
            <label><span class="lbl">Objetivo</span><select data-c="objetivo">${Object.entries(OBJETIVO).map(([k, n]) => `<option value="${k}" ${c.objetivo === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
            <label><span class="lbl">Peças planejadas</span><input type="number" min="0" max="500" data-c="pecasPlanejadas" value="${c.pecasPlanejadas || ''}" placeholder="${r.capacidade || 0} cabem na rotina"></label>
            <label><span class="lbl">Começa</span><input type="date" data-c="inicio" value="${c.inicio}"></label>
            <label><span class="lbl">Termina</span><input type="date" data-c="fim" value="${c.fim}"></label>
            ${area('mensagem', 'Mensagem central', c.mensagem, 'a frase que a pessoa precisa lembrar no fim da campanha', 2)}
            ${area('publico', 'Para quem', c.publico, 'quem precisa ver isso e o que essa pessoa já sabe', 2)}
            ${campo('oferta', 'Oferta', c.oferta)}${campo('cta', 'Chamada para ação', c.cta)}
            ${area('notas', 'Notas', c.notas, 'ideias, restrições, referências', 3)}
          </div>
          <div class="sec"><h2>Fases</h2><p>o foco muda ao longo do período</p><span class="grow"></span><button class="btn sm" data-pl="fase-nova">+ Fase</button><button class="btn sm ghost" data-pl="fases-padrao" title="Aquecimento, lançamento e sustentação divididos no período">Dividir em 3</button></div>
          ${barraCampanha(c)}
          <div class="pn-lista">${c.fases.map((f, i) => `<div class="pn-item" data-i="${i}">
            <input data-fase="nome" value="${esc(f.nome)}" placeholder="nome da fase"><input type="date" data-fase="inicio" value="${f.inicio}" min="${c.inicio}" max="${c.fim}"><input type="date" data-fase="fim" value="${f.fim}" min="${c.inicio}" max="${c.fim}">
            <input class="largo" data-fase="foco" value="${esc(f.foco)}" placeholder="foco: o que as peças desta fase fazem"><button class="x" data-pl="fase-tirar" title="Tirar a fase">✕</button></div>`).join('') || '<p class="pn-nada">Sem fases: a campanha inteira tem um foco só.</p>'}</div>
          <div class="sec"><h2>Metas</h2><p>o número que diz se deu certo</p><span class="grow"></span><button class="btn sm" data-pl="meta-nova">+ Meta</button></div>
          <div class="pn-lista">${c.metas.map((m, i) => `<div class="pn-item meta" data-i="${i}"><input class="largo" data-meta="nome" value="${esc(m.nome)}" placeholder="ex.: cliques no link"><input data-meta="alvo" value="${esc(m.alvo)}" placeholder="alvo"><input data-meta="atual" value="${esc(m.atual)}" placeholder="hoje"><button class="x" data-pl="meta-tirar">✕</button></div>`).join('') || '<p class="pn-nada">Nenhuma meta definida.</p>'}</div>
        </div>
        <aside>
          <div class="pn-quadro">
            <h4 class="lbl">Andamento</h4>
            <p class="pn-momento">${momentoTxt(r)}</p>
            <div class="pn-prog"><i style="width:${alvo ? Math.min(100, (r.publicadas / alvo) * 100) : 0}%"></i><i class="p" style="width:${alvo ? Math.min(100, (r.prontas / alvo) * 100) : 0}%"></i><i class="f" style="width:${alvo ? Math.min(100, (r.produzindo / alvo) * 100) : 0}%"></i></div>
            <dl class="facts"><dt>no ar</dt><dd>${r.publicadas || 0}</dd><dt>prontas</dt><dd>${r.prontas || 0}</dd><dt>em produção</dt><dd>${r.produzindo || 0}</dd><dt>planejadas</dt><dd>${alvo || '—'}</dd><dt>vagas no período</dt><dd>${r.capacidade ?? '—'} <small>pela rotina</small></dd></dl>
            ${alvo && r.capacidade != null && alvo > r.capacidade ? `<p class="pn-alerta">A rotina só abre ${r.capacidade} vagas neste período: faltam ${alvo - r.capacidade} para caber o planejado.</p>` : ''}
          </div>
          <div class="sec"><h2>Peças</h2><p>${r.pecas.length}</p></div>
          ${r.pecas.length ? `<div class="rows">${r.pecas.map((p) => `<div class="row" style="--cols:minmax(0,1fr) auto auto" data-sel="peca:${esc(p.id)}"><span style="min-width:0"><b>${esc(p.titulo)}</b><small>${esc(TIPO_1[p.tipo] || p.tipo)}${p.publicado ? ' · no ar ' + fDia(p.publicado) : p.agendado ? ' · ' + fDia(p.agendado) : ''}</small></span>${stTag(p.status)}<button class="x" data-pl="desligar" data-peca="${esc(p.id)}" title="Tirar da campanha">✕</button></div>`).join('')}</div>` : '<p class="pn-nada">Nenhuma peça ligada ainda.</p>'}
          ${soltas.length ? `<label class="pn-ligar"><span class="lbl">Ligar uma peça</span><select data-pl-ligar><option value="">— escolha —</option>${soltas.map((p) => `<option value="${esc(p.id)}">${esc(p.titulo)} · ${esc(TIPO_1[p.tipo] || p.tipo)}</option>`).join('')}</select></label>` : ''}
        </aside>
      </div></div>`;
  }

  // ── estratégia ──────────────────────────────────────────────────────────
  function vEstrategia() {
    const e = sujo || V.estrategia || { pilares: [], metas: [], funil: { topo: 60, meio: 30, fundo: 10 } };
    const soma = e.pilares.reduce((s, p) => s + (+p.peso || 0), 0);
    const cap = {};
    for (const v of V.rotina.vagas) cap[v.formato] = (cap[v.formato] || 0) + 1;
    const fz = e.funil || {}, sf = (fz.topo || 0) + (fz.meio || 0) + (fz.fundo || 0) || 1;
    return `<div class="pn-det">
      <div class="pn-det-top"><h2>Estratégia de ${esc(C.ambientes[V.ambiente]?.nome || '')}</h2><span class="pn-salvo" id="plSalvo">salvo</span><span class="grow"></span>${V.estrategia?.revisadaEm ? `<small class="pn-rev">revisada em ${fDia(V.estrategia.revisadaEm)}</small>` : ''}</div>
      <div class="pn-det-cols">
        <div>
          <div class="form">
            ${area('objetivo', 'Objetivo', e.objetivo, 'o que este perfil precisa conquistar nos próximos meses', 2).replace('data-c=', 'data-e=')}
            ${area('publico', 'Para quem', e.publico, 'quem é, o que quer, o que trava essa pessoa', 3).replace('data-c=', 'data-e=')}
            ${area('posicionamento', 'Posicionamento', e.posicionamento, 'por que seguir este perfil e não outro', 3).replace('data-c=', 'data-e=')}
            ${area('tom', 'Tom de voz', e.tom, 'como fala, como nunca fala', 2).replace('data-c=', 'data-e=')}
            ${area('naoFazer', 'O que fica de fora', e.naoFazer, 'assuntos e formatos que não entram', 2).replace('data-c=', 'data-e=')}
          </div>
          <div class="sec"><h2>Pilares de conteúdo</h2><p>${soma ? `os pesos somam ${soma}` : 'os assuntos que se repetem'}</p><span class="grow"></span><button class="btn sm" data-pl="pilar-novo">+ Pilar</button></div>
          <div class="pn-lista">${e.pilares.map((p, i) => `<div class="pn-item pilar" data-i="${i}"><input data-pilar="nome" value="${esc(p.nome)}" placeholder="nome do pilar"><input class="largo" data-pilar="descricao" value="${esc(p.descricao || '')}" placeholder="o que entra neste pilar"><label class="peso"><input type="number" min="0" max="100" data-pilar="peso" value="${p.peso || 0}"><span>%</span></label><button class="x" data-pl="pilar-tirar">✕</button></div>`).join('') || '<p class="pn-nada">Sem pilares. Três ou quatro bastam: por exemplo ensinar, mostrar bastidores, provar com casos, vender.</p>'}</div>
          <div class="sec"><h2>Funil</h2><p>quanto do conteúdo fala com quem ainda não conhece, com quem acompanha e com quem está pronto</p></div>
          <div class="pn-funil">${[['topo', 'Descoberta'], ['meio', 'Confiança'], ['fundo', 'Decisão']].map(([k, n]) => `<label><span class="lbl">${n}</span><input type="number" min="0" max="100" data-funil="${k}" value="${fz[k] || 0}"><i style="width:${((fz[k] || 0) / sf) * 100}%"></i></label>`).join('')}</div>
          <div class="sec"><h2>Metas</h2><p>poucas e com data</p><span class="grow"></span><button class="btn sm" data-pl="emeta-nova">+ Meta</button></div>
          <div class="pn-lista">${(e.metas || []).map((m, i) => `<div class="pn-item meta" data-i="${i}"><input class="largo" data-emeta="nome" value="${esc(m.nome)}" placeholder="ex.: seguidores"><input data-emeta="atual" value="${esc(m.atual)}" placeholder="hoje"><input data-emeta="alvo" value="${esc(m.alvo)}" placeholder="alvo"><input type="date" data-emeta="prazo" value="${esc(m.prazo)}"><button class="x" data-pl="emeta-tirar">✕</button></div>`).join('') || '<p class="pn-nada">Nenhuma meta definida.</p>'}</div>
        </div>
        <aside>
          <div class="pn-quadro">
            <h4 class="lbl">Combinado × publicado · 30 dias</h4>
            ${V.pilares.length ? V.pilares.map((p) => `<div class="pn-eq"><span>${esc(p.nome)}</span><div><i style="width:${p.alvo}%"></i><b style="width:${p.real}%"></b></div><em>${p.real}% <small>de ${p.alvo}%</small></em></div>`).join('') + '<p class="pn-leg"><i></i>combinado <b></b>publicado ou agendado</p>'
              : '<p class="pn-nada">Defina os pilares e marque o pilar de cada peça no inspetor para ver se o que sai segue o combinado.</p>'}
          </div>
          <div class="pn-quadro">
            <h4 class="lbl">Capacidade da rotina</h4>
            ${V.rotina.vagas.length ? `<p class="pn-momento">${V.rotina.vagas.length} peças por semana</p><dl class="facts">${Object.entries(cap).map(([f, n]) => `<dt>${PLURAL[f]}</dt><dd>${n} por semana · ${n * 4} por mês</dd>`).join('')}</dl>` : '<p class="pn-nada">Sem rotina definida.</p>'}
            <a class="btn sm" href="#/planejamento/rotina" data-go="planejamento" data-pre="rotina">Ajustar a rotina</a>
          </div>
        </aside>
      </div></div>`;
  }

  // ── rotina ──────────────────────────────────────────────────────────────
  function vRotina() {
    const R = sujo || V.rotina;
    const pilares = V.estrategia?.pilares || [];
    const linha = (v) => `<div class="pn-rvaga" data-id="${esc(v.id)}">
      <select data-rot="formato">${Object.entries(FORMATO).map(([k, n]) => `<option value="${k}" ${v.formato === k ? 'selected' : ''}>${n}</option>`).join('')}</select>
      <input type="time" data-rot="hora" value="${esc(v.hora || '')}" title="Horário de publicação">
      ${pilares.length ? `<select data-rot="pilar"><option value="">qualquer pilar</option>${pilares.map((p) => `<option value="${esc(p.id)}" ${v.pilar === p.id ? 'selected' : ''}>${esc(p.nome)}</option>`).join('')}</select>` : ''}
      <button class="x" data-pl="rot-tirar" title="Tirar esta vaga">✕</button></div>`;
    return `<div class="pn-det">
      <div class="pn-det-top"><h2>Rotina semanal</h2><span class="pn-salvo" id="plSalvo">salvo</span><span class="grow"></span>
        <label class="chk"><input type="checkbox" data-rot-ativa ${R.ativa !== false ? 'checked' : ''}> rotina ativa</label></div>
      <p class="pn-dica">Cada vaga vira um espaço na semana. Uma peça agendada no mesmo dia e formato ocupa a vaga sozinha.</p>
      <div class="pn-rgrade">${ORDEM_DIAS.map((d) => `<section data-dia="${d}"><h3>${DIAS[d]}</h3>${R.vagas.filter((v) => v.dia === d).map(linha).join('')}<button class="btn sm ghost" data-pl="rot-nova">+ vaga</button></section>`).join('')}</div>
      <p class="pn-conta-r">${R.vagas.length} vaga${R.vagas.length === 1 ? '' : 's'} por semana${R.vagas.length ? ' · ' + faltaTxt(R.vagas.reduce((o, v) => { o[v.formato] = (o[v.formato] || 0) + 1; return o; }, {})) : ''}</p>
    </div>`;
  }

  // ── salvar (com pequena espera para não gravar a cada tecla) ────────────
  let espera = null;
  function agendar(fn) {
    const s = document.getElementById('plSalvo'); if (s) { s.textContent = 'salvando…'; s.classList.add('pend'); }
    clearTimeout(espera);
    espera = setTimeout(async () => {
      try { await fn(); const el = document.getElementById('plSalvo'); if (el) { el.textContent = 'salvo'; el.classList.remove('pend'); } }
      catch (e) { const el = document.getElementById('plSalvo'); if (el) el.textContent = 'não salvou'; toast(e.message, 5000); }
    }, 450);
  }
  const copia = (o) => JSON.parse(JSON.stringify(o));
  const campanhaSuja = () => (sujo ||= copia(V.campanhas.find((x) => x.id === campanhaId)));
  const estrategiaSuja = () => (sujo ||= copia(V.estrategia || { pilares: [], metas: [], funil: { topo: 60, meio: 30, fundo: 10 } }));
  const rotinaSuja = () => (sujo ||= copia(V.rotina));
  const salvarCampanha = (redesenha) => { agendar(async () => { const c = await api('/api/plano/campanhas/' + campanhaId, 'PUT', sujo); if (redesenha) { Object.assign(V.campanhas.find((x) => x.id === campanhaId), c); await recarregar(); } }); };
  const salvarEstrategia = () => agendar(() => api('/api/plano/estrategia/' + V.ambiente, 'PUT', sujo));
  const salvarRotina = () => agendar(() => api('/api/plano/rotina/' + V.ambiente, 'PUT', sujo));
  async function agora(fn) { clearTimeout(espera); try { await fn(); } catch (e) { toast(e.message, 5000); } await recarregar(); }

  // ── janelas ─────────────────────────────────────────────────────────────
  function janela(html) {
    const m = $('#modal');
    m.innerHTML = `<div class="confirma pn-janela" role="dialog" aria-modal="true">${html}</div>`;
    m.hidden = false;
    m.onclick = (e) => { if (e.target === m || e.target.closest('[data-fecha]')) fechar(); };
    return m;
  }
  function fechar() { const m = $('#modal'); m.hidden = true; m.innerHTML = ''; }

  function janelaCriar(v) {
    const ctx = { ambiente: V.ambiente, dia: v.dia, vaga: v.vaga, formato: v.formato, pilar: v.pilar, titulo: v.titulo, campanha: V.campanhas.find((c) => !c.encerrada && c.inicio <= v.dia && c.fim >= v.dia)?.id || '' };
    const video = ['reel', 'story', 'video'].includes(v.formato);
    const op = (k, t, d) => `<button class="pn-op" data-como="${k}"><b>${t}</b><span>${d}</span></button>`;
    const m = janela(`<h3>${FORMATO[v.formato]} de ${DIAS[dia(v.dia).getDay()]}, ${fDia(v.dia)}</h3>
      <p>${v.titulo ? esc(v.titulo) : 'Como você quer fazer esta peça?'}</p>
      <div class="pn-ops">
        ${video ? op('montagem', 'Montar à mão', 'juntar clipes, cortar, pôr texto e trilha na linha do tempo') : ''}
        ${video ? op('modelo', 'Partir de um modelo', 'um filme pronto em código: você troca textos, cores e tempos') : ''}
        ${op('roteiro', 'Escrever o roteiro', 'começar pelo texto antes de produzir')}
        ${op('pedido', 'Pedir para a IA', 'descrever a peça e deixar a produção em código')}
      </div><div class="btns"><button class="btn ghost" data-fecha>Cancelar</button></div>`);
    m.querySelectorAll('[data-como]').forEach((b) => { b.onclick = () => {
      guardarContexto(ctx); fechar();
      irPara({ montagem: 'montagem', modelo: 'modelos', roteiro: 'roteiros', pedido: 'criar' }[b.dataset.como], { param: b.dataset.como === 'montagem' ? 'nova' : '' });
    }; });
  }

  function janelaUsar(v) {
    const tipos = { reel: ['reel'], carrossel: ['carrossel'], story: ['destaque'], post: ['marca'], video: ['video', 'proposta'] }[v.formato] || [];
    const L = C.pecas.filter((p) => p.ambiente === V.ambiente && !p.publicado && p.status !== 'publicado' && !['kit', 'pasta'].includes(p.tipo))
      .sort((a, b) => (tipos.includes(b.tipo) - tipos.includes(a.tipo)) || b.atualizadoMs - a.atualizadoMs);
    const m = janela(`<h3>Que peça sai ${DIAS[dia(v.dia).getDay()]}, ${fDia(v.dia)}?</h3><p>A peça fica agendada para este dia.</p>
      ${L.length ? `<div class="rows pn-escolha">${L.map((p) => `<button class="row" style="--cols:minmax(0,1fr) auto" data-peca="${esc(p.id)}"><span style="min-width:0"><b>${esc(p.titulo)}</b><small>${esc(TIPO_1[p.tipo] || p.tipo)}${p.agendado ? ' · agendada ' + fDia(p.agendado) : ''}</small></span>${stTag(p.status)}</button>`).join('')}</div>` : '<p class="pn-nada">Nenhuma peça em aberto neste ambiente.</p>'}
      <div class="btns"><button class="btn ghost" data-fecha>Cancelar</button></div>`);
    m.querySelectorAll('[data-peca]').forEach((b) => { b.onclick = async () => {
      fechar();
      await agora(async () => {
        await api('/api/plano/vaga', 'PUT', { ambiente: V.ambiente, dia: v.dia, vaga: v.vaga, peca: b.dataset.peca });
        const pc = byId[b.dataset.peca]; await salvar(b.dataset.peca, { agendado: v.dia, status: pc.status === 'pronto' ? 'agendado' : pc.status });
      });
    }; });
  }

  function janelaCampanha() {
    const ini = V.hoje, fim = mais(V.hoje, 27);
    const m = janela(`<h3>Nova campanha</h3>
      <div class="form"><label class="full"><span class="lbl">Nome</span><input id="plcNome" placeholder="ex.: Lançamento do curso"></label>
      <label><span class="lbl">Objetivo</span><select id="plcObj">${Object.entries(OBJETIVO).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></label><span></span>
      <label><span class="lbl">Começa</span><input type="date" id="plcIni" value="${ini}"></label><label><span class="lbl">Termina</span><input type="date" id="plcFim" value="${fim}"></label></div>
      <div class="btns"><button class="btn ghost" data-fecha>Cancelar</button><button class="btn primary" id="plcOk">Criar campanha</button></div>`);
    m.querySelector('#plcNome').focus();
    m.querySelector('#plcOk').onclick = async () => {
      try {
        const c = await api('/api/plano/campanhas', 'POST', { nome: $('#plcNome').value, objetivo: $('#plcObj').value, inicio: $('#plcIni').value, fim: $('#plcFim').value, ambiente: V.ambiente });
        fechar(); await atualizarBase(); irPara('planejamento', { param: 'campanha:' + c.id });
      } catch (e) { toast(e.message, 5000); }
    };
  }

  // seletores de campanha e pilar no inspetor de qualquer peça
  async function atualizarBase() { try { C.plano = await api('/api/plano/base'); } catch { C.plano = { campanhas: [], pilares: {} }; } }
  function camposPeca(p) {
    const B = C.plano || { campanhas: [], pilares: {} };
    const camps = B.campanhas.filter((c) => !c.ambiente || c.ambiente === p.ambiente), pil = B.pilares[p.ambiente] || [];
    if (!camps.length && !pil.length) return '';
    return `${camps.length ? `<label><span class="lbl">Campanha</span><select data-salvar="${esc(p.id)}" data-campo="campanha"><option value="">—</option>${camps.map((c) => `<option value="${esc(c.id)}" ${p.campanha === c.id ? 'selected' : ''}>${esc(c.nome)}</option>`).join('')}</select></label>` : ''}
      ${pil.length ? `<label><span class="lbl">Pilar</span><select data-salvar="${esc(p.id)}" data-campo="pilar"><option value="">—</option>${pil.map((x) => `<option value="${esc(x.id)}" ${p.pilar === x.id ? 'selected' : ''}>${esc(x.nome)}</option>`).join('')}</select></label>` : ''}`;
  }

  // resumo da semana para o Painel
  async function blocoPainel(el) {
    try {
      const v = await api(`/api/plano?amb=${encodeURIComponent(amb())}&semanas=1`);
      if (!el.isConnected) return;
      const s = v.semanas[0], r = s.resumo;
      const ativa = v.campanhas.find((c) => c.retrato.estado === 'ativa');
      el.innerHTML = !v.rotina.vagas.length ? `<div class="empty">Sem rotina semanal. <a href="#/planejamento/rotina" data-go="planejamento" data-pre="rotina">Definir</a></div>`
        : `<a class="pn-painel" href="#/planejamento" data-go="planejamento">
          <span class="pn-bolas">${s.vagas.filter((x) => x.estado !== 'pulada').map((x) => `<i class="${x.estado}" title="${DIAS_C[parseDia(x.dia).getDay()]} · ${FORMATO[x.formato]} · ${ESTADO[x.estado]}"></i>`).join('')}</span>
          <b>${r.faltam ? `Faltam ${faltaTxt(r.porFormato)}` : 'Semana fechada'}</b>
          <small>${r.publicadas} no ar · ${r.prontas} prontas · ${r.produzindo} em produção${ativa ? ` · campanha ${esc(ativa.nome)}` : ''}</small></a>`;
    } catch { el.innerHTML = ''; }
  }

  // ── eventos ─────────────────────────────────────────────────────────────
  const vagaDe = (el) => { const a = el.closest('.pn-vaga'); return a ? V.semanas[0].vagas.find((v) => v.vaga === a.dataset.vaga && v.dia === a.dataset.dia) : null; };
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('.pn [data-pl]');
    if (!b || !V) return;
    const k = b.dataset.pl, v = vagaDe(b), i = +b.closest('[data-i]')?.dataset.i;
    const marca = (extra) => agora(() => api('/api/plano/vaga', 'PUT', { ambiente: V.ambiente, dia: v.dia, vaga: v.vaga, ...extra }));
    switch (k) {
      case 'semana': de = mais(V.semanas[0].de, 7 * +b.dataset.n); await recarregar(); break;
      case 'ir-semana': de = b.dataset.de; await recarregar(); $('#main').scrollTop = 0; break;
      case 'hoje': de = ''; await recarregar(); break;
      case 'criar': janelaCriar(v); break;
      case 'usar': janelaUsar(v); break;
      case 'pular': await marca({ pulada: true }); break;
      case 'retomar': await marca({}); break;
      case 'soltar': await agora(async () => { await api('/api/plano/vaga', 'PUT', { ambiente: V.ambiente, dia: v.dia, vaga: v.vaga }); if (!v.peca.publicado && byId[v.peca.id]?.agendado === v.dia) await salvar(v.peca.id, { agendado: '' }); }); break;
      case 'rotina-padrao': await agora(() => api('/api/plano/rotina/' + V.ambiente, 'PUT', { vagas: [{ dia: 1, formato: 'reel' }, { dia: 3, formato: 'reel' }, { dia: 4, formato: 'carrossel' }, { dia: 5, formato: 'reel' }] })); break;
      case 'nova-campanha': janelaCampanha(); break;
      case 'excluir-campanha':
        if (await confirmar('Excluir esta campanha?', 'As peças continuam existindo, só deixam de estar ligadas a ela.', 'Excluir', true)) { await api('/api/plano/campanhas/' + campanhaId, 'DELETE').catch((x) => toast(x.message)); await atualizarBase(); irPara('planejamento', { param: 'campanhas' }); }
        break;
      case 'fase-nova': { const c = campanhaSuja(); const ult = c.fases.at(-1); c.fases.push({ nome: '', foco: '', inicio: ult ? mais(ult.fim, 1) > c.fim ? c.fim : mais(ult.fim, 1) : c.inicio, fim: c.fim }); desenhar(); salvarCampanha(); break; }
      case 'fases-padrao': {
        const c = campanhaSuja(), n = Math.round((dia(c.fim) - dia(c.inicio)) / 864e5) + 1, a = Math.max(1, Math.round(n * 0.4)), l = Math.max(1, Math.round(n * 0.25));
        c.fases = [{ nome: 'Aquecimento', foco: 'despertar o problema e a curiosidade', inicio: c.inicio, fim: mais(c.inicio, a - 1) }, { nome: 'Lançamento', foco: 'apresentar a oferta e pedir a ação', inicio: mais(c.inicio, a), fim: mais(c.inicio, Math.min(n - 1, a + l - 1)) }, { nome: 'Sustentação', foco: 'provas, dúvidas e última chamada', inicio: mais(c.inicio, Math.min(n - 1, a + l)), fim: c.fim }];
        desenhar(); salvarCampanha(); break;
      }
      case 'fase-tirar': campanhaSuja().fases.splice(i, 1); desenhar(); salvarCampanha(); break;
      case 'meta-nova': campanhaSuja().metas.push({ nome: '', alvo: '', atual: '' }); desenhar(); break;
      case 'meta-tirar': campanhaSuja().metas.splice(i, 1); desenhar(); salvarCampanha(); break;
      case 'desligar': e.stopPropagation(); await salvar(b.dataset.peca, { campanha: '' }); await recarregar(); break;
      case 'pilar-novo': estrategiaSuja().pilares.push({ nome: '', descricao: '', peso: 0 }); desenhar(); break;
      case 'pilar-tirar': estrategiaSuja().pilares.splice(i, 1); desenhar(); salvarEstrategia(); break;
      case 'emeta-nova': (estrategiaSuja().metas ||= []).push({ nome: '', alvo: '', atual: '', prazo: '' }); desenhar(); break;
      case 'emeta-tirar': estrategiaSuja().metas.splice(i, 1); desenhar(); salvarEstrategia(); break;
      case 'rot-nova': rotinaSuja().vagas.push({ id: 'v' + Math.random().toString(36).slice(2, 8), dia: +b.closest('[data-dia]').dataset.dia, formato: 'reel', hora: '', pilar: '' }); desenhar(); salvarRotina(); break;
      case 'rot-tirar': { const R = rotinaSuja(); R.vagas = R.vagas.filter((x) => x.id !== b.closest('[data-id]').dataset.id); desenhar(); salvarRotina(); break; }
    }
  }, true);

  document.addEventListener('input', (e) => {
    const el = e.target;
    if (!V || !el.closest?.('.pn')) return;
    const i = +el.closest('[data-i]')?.dataset.i;
    const val = el.type === 'checkbox' ? el.checked : el.type === 'number' ? +el.value : el.value;
    if (el.dataset.c) { campanhaSuja()[el.dataset.c] = val; if (el.type !== 'date') salvarCampanha(); }
    else if (el.dataset.fase) { campanhaSuja().fases[i][el.dataset.fase] = val; if (el.type !== 'date') salvarCampanha(); }
    else if (el.dataset.meta) { campanhaSuja().metas[i][el.dataset.meta] = val; salvarCampanha(); }
    else if (el.dataset.e) { estrategiaSuja()[el.dataset.e] = val; salvarEstrategia(); }
    else if (el.dataset.pilar) { estrategiaSuja().pilares[i][el.dataset.pilar] = val; salvarEstrategia(); }
    else if (el.dataset.funil) { (estrategiaSuja().funil ||= {})[el.dataset.funil] = val; salvarEstrategia(); }
    else if (el.dataset.emeta) { estrategiaSuja().metas[i][el.dataset.emeta] = val; salvarEstrategia(); }
    else if (el.dataset.rot) { rotinaSuja().vagas.find((x) => x.id === el.closest('[data-id]').dataset.id)[el.dataset.rot] = val; salvarRotina(); }
    else if ('rotAtiva' in el.dataset) { rotinaSuja().ativa = val; salvarRotina(); }
  });
  document.addEventListener('change', async (e) => {
    const el = e.target;
    if (!V || !el.closest?.('.pn')) return;
    // datas e seletores mudam o desenho (barra de fases, andamento): grava e redesenha
    if ((el.dataset.c || el.dataset.fase) && (el.type === 'date' || el.tagName === 'SELECT' || el.type === 'checkbox' || el.dataset.c === 'pecasPlanejadas')) salvarCampanha(true);
    if ('plIdeia' in el.dataset) { const v = vagaDe(el); await agora(() => api('/api/plano/vaga', 'PUT', { ambiente: V.ambiente, dia: v.dia, vaga: v.vaga, titulo: el.value })); }
    if ('plLigar' in el.dataset && el.value) { await salvar(el.value, { campanha: campanhaId }); await recarregar(); }
    if (el.dataset.pilar || el.dataset.funil) { await new Promise((ok) => setTimeout(ok, 500)); if (S.view === 'planejamento' && aba === 'estrategia') { const s = sujo; await recarregar(); sujo = null; void s; } }
  });

  return { montar, pegarContexto, guardarContexto, camposPeca, blocoPainel, atualizarBase };
})();
