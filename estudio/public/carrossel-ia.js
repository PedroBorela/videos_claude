// Carrossel por imagem (Codex): escolhe um estilo, escreve o tema/conteúdo, o Claude faz o roteiro, o Codex desenha
// as artes e o molde do estilo monta os slides (moldura e textos em código). Edita texto, arte e posição por slide.
'use strict';
window.CarrosselIA = (() => {
  let root, L = { estilos: [], projetos: [], codex: {} }, P = null, ocupado = '', erro = '', novo = { estilo: '', tema: '', conteudo: '', modelo: 'opus' }, pedido = '';
  const api = async (rota, metodo = 'GET', dados) => {
    const r = await fetch('/api/codex/carrosseis' + rota, { method: metodo, headers: dados ? { 'Content-Type': 'application/json' } : {}, body: dados ? JSON.stringify(dados) : undefined });
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.erro || `erro ${r.status}`); return j;
  };
  const v = (p) => (p ? f(p) + (P?.render?.em ? (f(p).includes('?') ? '&' : '?') + 't=' + encodeURIComponent(P.render.em) : '') : '');
  async function esperar(job, msg) {
    ocupado = msg; erro = ''; desenhar();
    while (job.estado === 'rodando') {
      await new Promise((ok) => setTimeout(ok, 2500));
      job = await api('/job/' + job.id);
      if (job.msg) { ocupado = job.msg; desenhar(); }
    }
    ocupado = '';
    if (job.estado !== 'pronto') throw new Error(job.erro || 'a tarefa não terminou');
    return job;
  }
  async function carregar(id) {
    L = await api('');
    if (!novo.estilo) novo.estilo = L.estilos[0]?.id || '';
    if (id) P = await api('/' + encodeURIComponent(id));
    desenhar();
  }
  const lista = () => `<aside class="cia-lado"><a class="btn primary sm" href="#/carrosselia">${ico('criar')}Novo carrossel</a>
    <h3>Feitos</h3>${L.projetos.map((x) => `<a class="cia-item ${P?.id === x.id ? 'on' : ''}" href="#/carrosselia/${esc(x.id)}">${x.capa ? `<img src="${f(x.capa)}" alt="">` : '<i></i>'}<span><b>${esc(x.titulo)}</b><small>${x.slides} slides${x.prontos ? '' : ' · sem render'}</small></span></a>`).join('') || '<p class="ed-dica">Nenhum ainda.</p>'}</aside>`;
  const telaNovo = () => `<section class="car-bloco"><h3>1. Estilo</h3><div class="cia-estilos">${L.estilos.map((e) => `<label class="cia-estilo ${novo.estilo === e.id ? 'on' : ''}"><input type="radio" name="est" value="${esc(e.id)}" data-novo="estilo" ${novo.estilo === e.id ? 'checked' : ''}>${e.capa ? `<img src="${f(e.capa)}" alt="">` : ''}<b>${esc(e.nome)}</b><small>${esc(e.descricao)}</small></label>`).join('') || '<p class="ed-dica">Nenhum estilo em acervo/ref/*/estilo.json.</p>'}</div></section>
    <section class="car-bloco"><h3>2. Tema e conteúdo</h3><div class="car-form">
      <label class="full"><span class="lbl">Tema</span><input data-novo="tema" value="${esc(novo.tema)}" placeholder="ex.: boato de que a IA quebrou a criptografia RSA"></label>
      <label class="full"><span class="lbl">Conteúdo (texto, notícia, legenda de outro post, dados verificados)</span><textarea data-novo="conteudo" rows="8">${esc(novo.conteudo)}</textarea></label>
      <label><span class="lbl">IA do roteiro</span><select data-novo="modelo">${['opus', 'sonnet'].map((m) => `<option ${novo.modelo === m ? 'selected' : ''}>${m}</option>`).join('')}</select></label>
      <button class="btn primary" data-cia="criar" ${ocupado ? 'disabled' : ''}>Escrever roteiro e criar</button></div>
      <p class="ed-dica">Depois do roteiro, o Codex (${L.codex?.login === 'chatgpt' ? 'conta do ChatGPT conectada' : 'não conectado: rode codex login'}) desenha as artes, ~1 min cada.</p></section>`;
  const campoSlide = (s, i) => `<div class="cia-slide"><img src="${v(P.render?.slides?.[i])}" alt="slide ${i + 1}" data-cia-ver="${i}">
    <div><small>${i + 1} · ${esc(s.papel || '')} · ${esc(s.tema)}</small>
    ${s.titulo?.length ? `<label><span class="lbl">Título (uma linha por linha)</span><textarea data-s="${i}" data-k="titulo" rows="2">${esc(s.titulo.map((l) => l.t).join('\n'))}</textarea></label>` : ''}
    ${s.titulo?.length || s.sub ? `<label><span class="lbl">Subtítulo</span><textarea data-s="${i}" data-k="sub" rows="2">${esc(s.sub || '')}</textarea></label>` : ''}
    ${!s.titulo?.length ? `<label><span class="lbl">Texto (*palavra* = ênfase)</span><textarea data-s="${i}" data-k="texto" rows="3">${esc(s.texto || '')}</textarea></label>` : ''}</div></div>`;
  // estilos com "campos" no estilo.json (roteiro escrito à mão): um campo para cada texto de cada slide
  const camposDo = () => L.estilos.find((e) => e.id === P?.estilo)?.campos || null;
  const paraTela = (val, tipo) => tipo === 'lista' ? (val || []).join('\n') : String(val ?? '').replace(/<br>/g, '\n');
  const campoTexto = (s, i, [k, rotulo, tipo = 'linha', padrao]) => {
    const val = s[k] ?? padrao ?? '', d = `data-s="${i}" data-k="${k}" data-t="${tipo}" ${ocupado ? 'disabled' : ''}`;
    if (tipo === 'pares') return `<div class="cia-campo"><span class="lbl">${esc(rotulo)}</span>${(val || []).map((par, j) => `<div class="cia-par"><input ${d} data-j="${j}" data-p="0" value="${esc(par[0])}"><textarea ${d} data-j="${j}" data-p="1" rows="2">${esc(par[1])}</textarea></div>`).join('')}</div>`;
    const texto = paraTela(val, tipo), linhas = Math.min(9, Math.max(tipo === 'lista' ? texto.split('\n').length : 2, Math.ceil(texto.length / 52)));
    return `<label class="cia-campo"><span class="lbl">${esc(rotulo)}</span>${tipo === 'linha' ? `<input ${d} value="${esc(texto)}">` : `<textarea ${d} rows="${linhas}">${esc(texto)}</textarea>`}</label>`;
  };
  const editorTextos = (campos) => `<section class="car-bloco"><h3>Textos</h3>
    <p class="ed-dica">*palavra* entre asteriscos = destaque em itálico amarelo. Enter quebra a linha nas caixas grandes. Texto que não couber diminui sozinho; confira na prévia.</p>
    <div class="car-form"><label><span class="lbl">Seu @ (topo de todos os slides)</span><input data-p-campo="perfil" value="${esc(P.perfil)}"></label>
      <label><span class="lbl">Nome da série (topo)</span><input data-p-campo="serie" value="${esc(P.serie)}"></label></div>
    ${P.slides.map((s, i) => `<div class="cia-edit"><img src="${v(P.render?.slides?.[i])}" alt="slide ${i + 1}" data-cia-ver="${i}">
      <div><small>SLIDE ${i + 1}</small>${(campos[s.tipo] || []).map((c) => campoTexto(s, i, c)).join('')}
      <button class="btn sm" data-cia="um" data-id="${i}" ${ocupado ? 'disabled' : ''}>Salvar e ver o slide ${i + 1}</button></div></div>`).join('')}
    <div class="btns cia-fixo"><button class="btn primary" data-cia="salvar" ${ocupado ? 'disabled' : ''}>Salvar tudo e remontar os ${P.slides.length} slides</button>${ocupado ? `<span class="car-estado"><i class="gira"></i> ${esc(ocupado)}…</span>` : ''}</div></section>`;
  const telaProjeto = () => {
    const faltam = (P.assets || []).filter((a) => !a.arquivo).length;
    return `<div class="car-cab"><div><small>CARROSSEL · ${esc(P.estilo)}</small><h2>${esc(P.titulo)}</h2></div><div class="btns">
      ${P.render?.contato ? `<a class="btn sm" href="${v(P.render.contato)}" target="_blank">Folha de contato</a>` : ''}</div></div>
      ${P.render?.slides?.length ? `<div class="cia-tira">${P.render.slides.map((s, i) => `<img src="${v(s)}" alt="slide ${i + 1}" data-cia-ver="${i}">`).join('')}</div>` : ''}
      ${camposDo() ? editorTextos(camposDo()) : `<section class="car-bloco"><h3>Roteiro</h3>${P.slides?.length ? `<div class="cia-slides">${P.slides.map(campoSlide).join('')}</div>
        <div class="btns"><button class="btn primary" data-cia="salvar" ${ocupado ? 'disabled' : ''}>Salvar textos e remontar</button></div>` : '<p class="ed-dica">Ainda sem roteiro.</p>'}
        <div class="car-form"><label class="full"><span class="lbl">Pedir mudança no roteiro para a IA</span><textarea data-cia-pedido rows="2" placeholder="ex.: capa mais direta; troque o slide 4">${esc(pedido)}</textarea></label>
        <button class="btn" data-cia="roteiro" ${ocupado ? 'disabled' : ''}>${P.slides?.length ? 'Reescrever com IA' : 'Escrever roteiro com IA'}</button></div></section>`}
      <section class="car-bloco"><h3>Artes do Codex</h3><p class="ed-dica">Objetos são gerados sobre magenta e recortados; o molde coloca cada um no lugar (podem atravessar de um slide para o outro).</p>
        <div class="cia-assets">${(P.assets || []).map((a) => `<div class="cia-asset">${a.arquivo ? `<img src="${v(a.arquivo)}" alt="">` : '<i>falta gerar</i>'}<b>${esc(a.id)}</b><small>${esc(a.tipo)}</small>
          <textarea data-asset="${esc(a.id)}" rows="3">${esc(a.prompt)}</textarea><button class="btn sm" data-cia="refazer" data-id="${esc(a.id)}" ${ocupado ? 'disabled' : ''}>${a.arquivo ? 'Refazer' : 'Gerar'}</button></div>`).join('')}</div>
        <div class="btns"><button class="btn primary" data-cia="gerar" ${ocupado || !P.slides?.length ? 'disabled' : ''}>${faltam ? `Gerar ${faltam} arte(s) e montar` : 'Remontar slides'}</button></div></section>
      <details class="car-bloco"><summary>Posição dos objetos (avançado)</summary><p class="ed-dica">s = slide (0 é a capa), x/y/w em px da tela 1080×1350; x além de 1080 atravessa para o próximo. camada: frente, fundo ou atras.</p>
        <textarea data-cia-obj rows="14" style="width:100%;font-family:Consolas,monospace">${esc(JSON.stringify(P.objetos || [], null, 1))}</textarea>
        <button class="btn sm" data-cia="objetos" ${ocupado ? 'disabled' : ''}>Salvar posições e remontar</button></details>
      <section class="car-bloco"><h3>Legenda</h3><textarea data-cia-legenda rows="10" style="width:100%">${esc(P.legenda || '')}</textarea>
        <div class="btns"><button class="btn sm" data-cia="legenda">Salvar</button><button class="btn sm" data-cia="copiar">Copiar</button></div></section>`;
  };
  function desenhar() {
    if (!root || S.view !== 'carrosselia') return;
    topo('Carrossel por imagem', 'estilo + tema → roteiro (Claude) → artes (Codex) → slides prontos para postar');
    const rola = root.scrollTop, pagina = window.scrollY;
    root.innerHTML = `<div class="cia">${lista()}<div class="cia-main">${erro ? `<p class="car-erro">${esc(erro)}</p>` : ''}${ocupado ? `<p class="car-estado"><i class="gira"></i> ${esc(ocupado)}…</p>` : ''}${P ? telaProjeto() : telaNovo()}</div></div>`;
    root.scrollTop = rola; window.scrollTo(0, pagina);
  }
  const lerTextos = () => {
    const slides = structuredClone(P.slides), campos = camposDo(), extra = {};
    if (campos) {
      root.querySelectorAll('[data-s]').forEach((t) => {
        const s = slides[Number(t.dataset.s)], k = t.dataset.k, tipo = t.dataset.t, padrao = campos[s.tipo]?.find((c) => c[0] === k)?.[3];
        if (tipo === 'pares') { s[k] ??= structuredClone(padrao); s[k][Number(t.dataset.j)][Number(t.dataset.p)] = t.value; return; }
        const valor = tipo === 'lista' ? t.value.split('\n').filter((x) => x.trim()) : t.value;
        // campo que não existia e continua igual ao padrão do molde não é gravado
        if (s[k] === undefined && paraTela(valor, tipo) === paraTela(padrao, tipo)) return;
        s[k] = valor;
      });
      root.querySelectorAll('[data-p-campo]').forEach((t) => { extra[t.dataset.pCampo] = t.value; });
    } else root.querySelectorAll('textarea[data-s]').forEach((t) => {
      const s = slides[Number(t.dataset.s)], k = t.dataset.k;
      if (k === 'titulo') { const linhas = t.value.split('\n').filter((x) => x.trim()); s.titulo = linhas.map((x, i) => ({ ...(s.titulo[i] || s.titulo.at(-1) || {}), t: x })); }
      else s[k] = t.value;
    });
    const assets = P.assets.map(({ arquivo, ...a }) => ({ ...a, prompt: root.querySelector(`textarea[data-asset="${CSS.escape(a.id)}"]`)?.value ?? a.prompt }));
    return { slides, assets, ...extra };
  };
  async function acao(nome, alvo) {
    if (nome === 'criar') {
      const p = await api('', 'POST', { estilo: novo.estilo, tema: novo.tema, conteudo: novo.conteudo });
      location.hash = '#/carrosselia/' + p.id; P = p;
      const j = await api(`/${p.id}/roteiro`, 'POST', { modelo: novo.modelo });
      await esperar(j, 'Escrevendo o roteiro'); return carregar(p.id);
    }
    if (!P) return;
    if (nome === 'salvar' || nome === 'um') {
      // a capa aparece em outros slides (camadas, antes/depois, leque): mudou a 1, remonta tudo
      const dados = lerTextos(); if (camposDo()) dados.legenda = root.querySelector('[data-cia-legenda]').value;
      // no botão de um slide, remonta ele e os outros que também mudaram
      let so = null;
      if (nome === 'um' && (dados.perfil ?? P.perfil) === P.perfil && (dados.serie ?? P.serie) === P.serie) {
        const mudou = dados.slides.map((s, k) => k).filter((k) => JSON.stringify(dados.slides[k]) !== JSON.stringify(P.slides[k]));
        so = [...new Set([Number(alvo.dataset.id), ...mudou])].sort((a, b) => a - b);
        if (so.includes(0)) so = null;
      }
      P = await api(`/${P.id}/salvar`, 'POST', dados); ocupado = so ? `Montando o slide ${so.map((k) => k + 1).join(' e ')}` : 'Montando os slides (cerca de 1 minuto)'; desenhar();
      try { P = await api(`/${P.id}/compor`, 'POST', so ? { so } : {}); } finally { ocupado = ''; }
      return carregar(P.id);
    }
    if (nome === 'roteiro') { await api(`/${P.id}/salvar`, 'POST', lerTextos()); const j = await api(`/${P.id}/roteiro`, 'POST', { pedido }); await esperar(j, 'Reescrevendo o roteiro'); pedido = ''; return carregar(P.id); }
    if (nome === 'gerar' || nome === 'refazer') {
      await api(`/${P.id}/salvar`, 'POST', lerTextos());
      const j = await api(`/${P.id}/gerar`, 'POST', nome === 'refazer' ? { ids: [alvo.dataset.id] } : {});
      await esperar(j, 'Codex desenhando'); return carregar(P.id);
    }
    if (nome === 'objetos') { let o; try { o = JSON.parse(root.querySelector('[data-cia-obj]').value); } catch { throw new Error('JSON das posições inválido'); } await api(`/${P.id}/salvar`, 'POST', { objetos: o }); ocupado = 'Montando os slides'; desenhar(); try { await api(`/${P.id}/compor`, 'POST', {}); } finally { ocupado = ''; } return carregar(P.id); }
    if (nome === 'legenda') { P = await api(`/${P.id}/salvar`, 'POST', { legenda: root.querySelector('[data-cia-legenda]').value }); toast('Legenda salva'); return desenhar(); }
    if (nome === 'copiar') { await navigator.clipboard.writeText(root.querySelector('[data-cia-legenda]').value); toast('Legenda copiada'); }
  }
  function montar(el, param) {
    root = el; erro = ''; P = null;
    root.onclick = (e) => {
      const ver = e.target.closest('[data-cia-ver]'); if (ver) { window.open(v(P.render.slides[Number(ver.dataset.ciaVer)]), '_blank'); return; }
      const b = e.target.closest('[data-cia]'); if (!b || ocupado) return;
      acao(b.dataset.cia, b).catch((x) => { ocupado = ''; erro = x.message; desenhar(); });
    };
    root.oninput = (e) => { const k = e.target.dataset.novo; if (k) novo[k] = e.target.value; if (e.target.matches('[data-cia-pedido]')) pedido = e.target.value; };
    root.onchange = (e) => { if (e.target.dataset.novo === 'estilo') { novo.estilo = e.target.value; desenhar(); } };
    carregar(param || null).catch((x) => { erro = x.message; desenhar(); });
  }
  return { montar };
})();
