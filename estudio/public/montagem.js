// Montagem: o editor de vídeo manual do Estúdio. Uma trilha principal de clipes em sequência (vídeo, imagem,
// cartela), camadas de texto e imagem por cima e uma trilha de áudio. A prévia desenha tudo num canvas;
// a exportação manda as camadas em PNG e o servidor monta o MP4 com ffmpeg (montagem.mjs).
'use strict';

window.Montagem = (() => {
  let M = null, lista = null;
  const FONTES = ['Bahnschrift', 'Segoe UI', 'Georgia', 'Consolas', 'Impact', 'Arial Black'];
  const FORMATOS = { '9:16': [1080, 1920, 'Reel / Story'], '4:5': [1080, 1350, 'Feed'], '1:1': [1080, 1080, 'Quadrado'], '16:9': [1920, 1080, 'Horizontal'] };
  const LW = 120;
  const uid = () => Math.random().toString(36).slice(2, 9);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const r2 = (v) => Math.round(v * 100) / 100;
  const fT = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`;
  const api = async (rota, metodo = 'GET', corpo) => {
    const r = await fetch(rota, { method: metodo, headers: corpo ? { 'Content-Type': 'application/json' } : {}, body: corpo ? JSON.stringify(corpo) : undefined });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.erro || 'não deu certo');
    return j;
  };

  // ── entrada ─────────────────────────────────────────────────────────────
  async function montar(root, param) {
    if (M && M.id === param && root.contains(M.dom)) return;
    desmontar();
    if (!param || param === 'nova') { await galeria(root); if (param === 'nova') janelaNova(); return; }
    topo('Montagem', 'carregando…');
    root.innerHTML = '<div class="empty"><i class="gira"></i> abrindo a montagem…</div>';
    let doc;
    try { doc = await api('/api/montagem/' + encodeURIComponent(param)); } catch (e) { root.innerHTML = `<div class="empty">${esc(e.message)}. <a href="#/montagem" data-go="montagem">Ver as montagens</a></div>`; return; }
    if (S.view !== 'montagem' || S.param !== param) return;
    M = { id: param, doc, root, t: 0, tocando: false, sel: null, zoom: 1, pps: 60, hist: [], futuro: [], vids: new Map(), imgs: {}, auds: new Map(), minis: {}, aba: 'peca', busca: '', ima: true, encadear: true };
    estrutura();
  }
  function desmontar() {
    if (!M) return;
    cancelAnimationFrame(M.raf);
    clearTimeout(M.salvarT);
    if (M.sujo) gravar();
    for (const v of M.vids.values()) { v.pause(); v.removeAttribute('src'); v.load(); }
    for (const a of M.auds.values()) a.pause();
    window.removeEventListener('resize', M.aoRedimensionar);
    M = null;
  }

  // ── galeria ─────────────────────────────────────────────────────────────
  async function galeria(root) {
    topo('Montagem', 'vídeos montados à mão: clipes, cortes, texto e trilha');
    try { lista = await api('/api/montagem'); } catch { lista = []; }
    if (S.view !== 'montagem' || S.param && S.param !== 'nova') return;
    const L = lista.filter((m) => !byId[m.id] || noAmb(byId[m.id]));
    root.innerHTML = `<div class="mt-gal">
      <div class="sec" style="margin-top:0"><h2>Suas montagens</h2><p>${L.length}</p><span class="grow"></span><button class="btn primary" data-m="nova">${ico('criar')}Nova montagem</button></div>
      ${L.length ? `<div class="mt-cards">${L.map((m) => { const p = byId[m.id]; return `<a class="mt-card" href="#/montagem/${esc(m.id)}" data-go="montagem" data-pre="${esc(m.id)}">
        <span class="mt-capa" style="aspect-ratio:${FORMATOS[m.formato][0]}/${FORMATOS[m.formato][1]}">${m.saida ? `<video muted preload="metadata" src="${f(m.saida)}#t=0.5"></video>` : `<em>${m.clipes ? 'ainda sem exportar' : 'vazia'}</em>`}</span>
        <b>${esc(p?.titulo || m.id)}</b><small>${m.formato} · ${fDur(m.dur) || '0:00'} · ${m.clipes} clipe${m.clipes === 1 ? '' : 's'}${m.camadas ? ` · ${m.camadas} camada${m.camadas === 1 ? '' : 's'}` : ''}${m.audios ? ` · ${m.audios} som` : ''}</small></a>`; }).join('')}</div>`
        : `<div class="mt-vazio"><h2>Monte um vídeo do zero</h2><p>Junte gravações, imagens e renders do Estúdio numa linha do tempo, corte, ponha texto e trilha e exporte o MP4. Sem pedir nada à IA.</p><button class="btn primary" data-m="nova">${ico('criar')}Nova montagem</button></div>`}
    </div>`;
    root.querySelectorAll('[data-m="nova"]').forEach((b) => { b.onclick = () => janelaNova(); });
  }

  function janelaNova() {
    const ctx = window.Plano?.pegarContexto() || {};
    const amb0 = ctx.ambiente || (S.amb && S.amb !== 'kit' ? S.amb : Object.entries(C.ambientes).find(([, a]) => a.foco)?.[0] || '');
    const fmt0 = ctx.formato === 'video' ? '16:9' : '9:16';
    const m = $('#modal');
    m.innerHTML = `<div class="confirma mt-nova" role="dialog" aria-modal="true"><h3>Nova montagem</h3>
      ${ctx.dia ? `<p>Para a vaga de ${fData(ctx.dia)} no planejamento.</p>` : ''}
      <div class="form"><label class="full"><span class="lbl">Título</span><input id="mtTitulo" value="${esc(ctx.titulo || '')}" placeholder="ex.: Bastidores da gravação"></label>
        <div class="full"><span class="lbl">Formato</span><div class="mt-fmts">${Object.entries(FORMATOS).map(([k, [w, h, n]]) => `<button type="button" class="${k === fmt0 ? 'on' : ''}" data-fmt="${k}"><i style="aspect-ratio:${w}/${h}"></i><b>${n}</b><small>${k}</small></button>`).join('')}</div></div>
        <label class="full"><span class="lbl">Ambiente</span><select id="mtAmb">${ambientes().filter(([id]) => id !== 'kit').map(([id, a]) => `<option value="${esc(id)}" ${id === amb0 ? 'selected' : ''}>${esc(a.nome)}</option>`).join('')}</select></label></div>
      <div class="btns"><button class="btn ghost" data-x>Cancelar</button><button class="btn primary" id="mtCriar">Criar e abrir</button></div></div>`;
    m.hidden = false;
    let fmt = fmt0;
    const fechar = () => { m.hidden = true; m.innerHTML = ''; if (S.param === 'nova') history.replaceState(null, '', '#/montagem'), (S.param = ''); };
    m.onclick = (e) => { if (e.target === m || e.target.closest('[data-x]')) fechar(); };
    m.querySelectorAll('[data-fmt]').forEach((b) => { b.onclick = () => { fmt = b.dataset.fmt; m.querySelectorAll('[data-fmt]').forEach((x) => x.classList.toggle('on', x === b)); }; });
    const criar = async () => {
      try {
        const r = await api('/api/montagem', 'POST', { titulo: $('#mtTitulo').value, formato: fmt, ambiente: $('#mtAmb').value, agendado: ctx.dia || '', campanha: ctx.campanha || '', pilar: ctx.pilar || '' });
        m.hidden = true; m.innerHTML = '';
        await carregar();
        irPara('montagem', { param: r.id });
      } catch (e) { toast(e.message, 5000); }
    };
    $('#mtCriar').onclick = criar;
    $('#mtTitulo').onkeydown = (e) => { if (e.key === 'Enter') criar(); };
    $('#mtTitulo').focus();
  }

  // ── linha do tempo (mesma conta do servidor) ────────────────────────────
  function linha() {
    const fps = M.doc.fps, q = (s) => Math.max(1, Math.round(s * fps)) / fps;
    let t = 0;
    const clipes = M.doc.clipes.map((c) => { const d = q(c.tipo === 'video' ? (c.fim - c.ini) / (c.vel || 1) : c.dur); const o = { c, t0: t, d }; t += d; return o; });
    M.L = { clipes, total: t };
    return M.L;
  }
  const clipeEm = (t) => M.L.clipes.find((x) => t >= x.t0 && t < x.t0 + x.d) || (t >= M.L.total && M.L.clipes.at(-1)) || null;
  const fimDe = (it) => (it.dur != null && it.fim == null ? it.ini + it.dur : it.fim);
  const selecionado = () => {
    if (!M.sel) return null;
    const L = { clipe: M.doc.clipes, camada: M.doc.camadas, audio: M.doc.audios }[M.sel.k];
    return L.find((x) => x.id === M.sel.id) || null;
  };

  // ── estrutura ───────────────────────────────────────────────────────────
  function estrutura() {
    const p = byId[M.id], { w, h } = M.doc;
    topo(p?.titulo || M.id, `montagem · ${M.doc.formato}`);
    M.root.innerHTML = `
    <div class="ed mt">
      <header class="ed-top">
        <a class="btn sm ghost" href="#/montagem" data-go="montagem">← Montagens</a>
        <div class="ed-nome"><b>${esc(p?.titulo || M.id)}</b><small id="mtInfo"></small></div>
        <span class="ed-salvo" id="mtSalvo">salvo</span>
        <button class="btn sm ghost" data-m="desfazer" title="Ctrl+Z">Desfazer</button>
        <button class="btn sm ghost" data-m="refazer" title="Ctrl+Shift+Z">Refazer</button>
        <button class="btn sm ghost" data-m="ver" id="mtVer" hidden>Ver o MP4</button>
        <button class="btn sm primary" data-m="exportar" id="mtExp">Exportar MP4</button>
      </header>
      <div class="mt-mid">
        <aside class="mt-bin" id="mtBin"></aside>
        <div class="ed-preview">
          <div class="ed-frame" id="mtFrame" style="aspect-ratio:${w}/${h}"><canvas id="mtC" width="${w}" height="${h}"></canvas><div class="mt-solte" id="mtSolte">Clique numa mídia à esquerda para começar</div></div>
          <div class="ed-play">
            <button class="btn sm" data-m="play" id="mtPlay" title="Espaço">▶</button>
            <button class="btn sm ghost" data-m="q-" title=",">‹|</button><button class="btn sm ghost" data-m="q+" title=".">|›</button>
            <span class="v-time" id="mtT">0:00.00</span>
            <button class="btn sm" data-m="dividir" title="S">Dividir</button>
            <span class="grow"></span>
            <button class="btn sm ghost on" data-m="ima" title="Grudar na agulha e nas bordas">ímã</button>
            <button class="btn sm ghost on" data-m="encadear" title="Ao cortar ou tirar um clipe, o que vem depois (textos e sons) anda junto">encadear</button>
            <button class="btn sm ghost" data-m="zoom-">−</button><button class="btn sm ghost" data-m="zoom+">+</button>
          </div>
        </div>
        <aside class="ed-props" id="mtProps"></aside>
      </div>
      <div class="ed-tl" id="mtTL"></div>
    </div>`;
    M.dom = M.root.querySelector('.mt');
    M.c = $('#mtC'); M.g = M.c.getContext('2d');
    M.dom.addEventListener('click', clique);
    M.dom.addEventListener('input', aoDigitar);
    M.dom.addEventListener('change', aoMudar);
    M.c.addEventListener('pointerdown', arrastarNaPrevia);
    $('#mtTL').addEventListener('pointerdown', ponteiroTL);
    const bin = $('#mtBin');
    bin.addEventListener('dragover', (e) => { e.preventDefault(); bin.classList.add('sobre'); });
    bin.addEventListener('dragleave', () => bin.classList.remove('sobre'));
    bin.addEventListener('drop', (e) => { e.preventDefault(); bin.classList.remove('sobre'); subir(e.dataTransfer.files); });
    M.aoRedimensionar = () => desenharTL();
    window.addEventListener('resize', M.aoRedimensionar);
    api('/api/montagem').then((l) => { const m = l.find((x) => x.id === M?.id); if (m?.saida && M) { M.saida = m.saida; $('#mtVer').hidden = false; } }).catch(() => {});
    tudo();
    M.antes = performance.now();
    laco();
  }
  function tudo() { linha(); M.t = clamp(M.t, 0, M.L.total); bin(); props(); desenharTL(); info(); }
  function info() {
    const el = $('#mtInfo'); if (!el) return;
    el.textContent = `${M.doc.w}×${M.doc.h} · ${M.doc.fps} fps · ${fT(M.L.total)} · ${M.doc.clipes.length} clipe${M.doc.clipes.length === 1 ? '' : 's'}`;
    $('#mtSolte').hidden = M.doc.clipes.length > 0;
  }

  // ── mídia ───────────────────────────────────────────────────────────────
  const TIPO_DE = { video: 'video', imagem: 'imagem', vetor: 'imagem', audio: 'audio' };
  function fontes() {
    const q = M.busca.toLowerCase();
    const casaQ = (s) => !q || s.toLowerCase().includes(q);
    if (M.aba === 'sons') return C.sons.filter((s) => casaQ(s.nome + ' ' + s.path)).slice(0, 80).map((s) => ({ path: s.path, name: s.nome, kind: 'audio', dur: s.dur }));
    const dePeca = (a) => a.projeto === M.id && !a.path.startsWith(`${M.id}/out/`);
    return C.assets.filter((a) => TIPO_DE[a.kind] && (M.aba === 'peca' ? dePeca(a) : !dePeca(a) && a.projeto !== M.id) && casaQ(a.path))
      .sort((a, b) => (b.mtime || 0) - (a.mtime || 0)).slice(0, M.aba === 'peca' ? 200 : 60);
  }
  function bin() {
    const el = $('#mtBin'); if (!el) return;
    const L = fontes();
    const mini = (a) => (a.kind === 'video' ? `<video muted preload="metadata" src="${f(a.path)}#t=0.3"></video>` : a.kind === 'audio' ? `<span class="mt-onda">${ico('sons')}</span>` : `<img loading="lazy" src="${f(a.path)}" alt="">`);
    el.innerHTML = `
      <div class="mt-bin-top">
        <label class="btn sm primary">${ico('subir')}Enviar arquivos<input type="file" multiple accept="video/*,image/*,audio/*" data-m-arquivos hidden></label>
        <button class="btn sm" data-m="add-cartela" title="Um clipe de cor lisa, para abrir, fechar ou separar">+ Cartela</button>
        <button class="btn sm" data-m="add-texto" title="Texto por cima do vídeo, na agulha">+ Texto</button>
      </div>
      <nav class="mt-abas">${[['peca', 'Desta peça'], ['catalogo', 'Catálogo'], ['sons', 'Sons']].map(([k, n]) => `<button class="${M.aba === k ? 'on' : ''}" data-m-aba="${k}">${n}</button>`).join('')}</nav>
      ${M.aba !== 'peca' ? `<input class="sel mt-busca" type="search" placeholder="filtrar por nome ou pasta" value="${esc(M.busca)}" data-m-busca>` : ''}
      <div class="mt-midias">${L.length ? L.map((a) => `<button class="mt-midia ${a.kind}" data-m-midia="${esc(a.path)}" title="${esc(a.path)}${a.kind === 'audio' ? '\nentra na trilha de áudio, na agulha' : '\nentra no fim da trilha de vídeo'}">
        <span>${mini(a)}${a.dur ? `<em>${fDur(a.dur)}</em>` : ''}</span><b>${esc(a.name || a.path.split('/').pop())}</b></button>`).join('')
        : `<p class="mt-nada">${M.aba === 'peca' ? 'Nenhum arquivo nesta peça ainda. Envie gravações, imagens ou músicas, ou arraste para cá.' : 'Nada encontrado.'}</p>`}</div>`;
  }
  async function subir(files) {
    const L = [...files].filter((x) => /^(video|image|audio)\//.test(x.type) || /\.(mp4|mov|webm|png|jpe?g|webp|gif|wav|mp3|m4a|ogg|flac)$/i.test(x.name));
    if (!L.length) return;
    for (const [i, file] of L.entries()) {
      toast(`Enviando ${i + 1}/${L.length}: ${file.name}`, 60000);
      const destino = /^audio\//.test(file.type) || /\.(wav|mp3|m4a|ogg|flac)$/i.test(file.name) ? 'audio' : 'assets';
      const r = await fetch('/api/upload?' + new URLSearchParams({ projeto: M.id, destino, nome: file.name, nota: 'mídia da montagem' }), { method: 'POST', body: file }).catch(() => null);
      if (!r?.ok) { toast(`Não consegui enviar ${file.name}`, 5000); return; }
    }
    await carregar();
    if (!M) return;
    M.aba = 'peca'; bin();
    toast(`${L.length} arquivo${L.length > 1 ? 's' : ''} na peça`);
  }
  async function dadosDe(caminho) {
    const a = C.assets.find((x) => x.path === caminho) || C.sons.find((x) => x.path === caminho) || {};
    if (a.dur && (a.w || a.kind === 'audio' || !a.kind)) return { dur: a.dur, w: a.w, h: a.h };
    try { return await api('/api/sonda?arquivo=' + encodeURIComponent(caminho)); } catch { return { dur: a.dur || 0 }; }
  }
  async function adicionarMidia(caminho) {
    const a = C.assets.find((x) => x.path === caminho) || { path: caminho, kind: 'audio', name: C.sons.find((s) => s.path === caminho)?.nome };
    const tipo = TIPO_DE[a.kind] || 'audio', nome = a.name || caminho.split('/').pop();
    const d = tipo === 'imagem' ? {} : await dadosDe(caminho);
    if (!M) return;
    if (tipo !== 'imagem' && !d.dur) { toast('Não consegui ler a duração deste arquivo.', 4000); return; }
    commit();
    if (tipo === 'audio') {
      const it = { id: uid(), arquivo: caminho, nome, ini: r2(M.t), corte: 0, dur: r2(d.dur), origDur: r2(d.dur), volume: 0.8, fadeIn: 0, fadeOut: 0 };
      M.doc.audios.push(it); M.sel = { k: 'audio', id: it.id };
    } else {
      const c = tipo === 'video' ? { id: uid(), tipo, arquivo: caminho, nome, ini: 0, fim: r2(d.dur), origDur: r2(d.dur), vel: 1, volume: 1, mudo: false, ajuste: 'cobrir', fadeIn: 0, fadeOut: 0 }
        : { id: uid(), tipo, arquivo: caminho, nome, dur: 3, ajuste: 'cobrir', fadeIn: 0, fadeOut: 0 };
      M.doc.clipes.push(c); M.sel = { k: 'clipe', id: c.id };
      linha(); M.t = M.L.clipes.at(-1).t0;
    }
    mudou();
  }

  // ── desenho ─────────────────────────────────────────────────────────────
  function video(caminho) {
    if (!M.vids.has(caminho)) {
      const v = document.createElement('video');
      v.src = f(caminho); v.preload = 'auto'; v.playsInline = true; v.crossOrigin = 'anonymous';
      M.vids.set(caminho, v);
    }
    return M.vids.get(caminho);
  }
  function imagem(caminho) {
    if (!M.imgs[caminho]) { const im = new Image(); im.src = f(caminho); M.imgs[caminho] = im; }
    return M.imgs[caminho];
  }
  function encaixar(g, fonte, fw, fh, W, H, ajuste) {
    if (!fw || !fh) return;
    const s = ajuste === 'conter' ? Math.min(W / fw, H / fh) : Math.max(W / fw, H / fh);
    const w = fw * s, h = fh * s;
    g.drawImage(fonte, (W - w) / 2, (H - h) / 2, w, h);
  }
  function desenharCamada(g, it, W, H, alpha = 1) {
    g.save(); g.globalAlpha = alpha;
    let box;
    if (it.tipo === 'texto') {
      const px = Math.round((it.tam / 100) * H);
      g.font = `${it.peso || 700} ${px}px "${it.fonte || 'Bahnschrift'}", "Segoe UI", system-ui, sans-serif`;
      g.textBaseline = 'middle';
      const linhas = String(it.caixaAlta ? (it.texto || '').toUpperCase() : it.texto || '').split('\n');
      const lh = px * 1.15, larg = Math.max(...linhas.map((l) => g.measureText(l).width), 1);
      const pad = px * 0.35, alt = lh * linhas.length, cy = it.y * H;
      const esq = it.alinhar === 'esquerda' ? it.x * W : it.alinhar === 'direita' ? it.x * W - larg : it.x * W - larg / 2;
      box = { x: esq - pad, y: cy - alt / 2 - pad, w: larg + pad * 2, h: alt + pad * 2 };
      if (it.fundo === 'caixa') { g.fillStyle = it.corFundo || '#000'; g.beginPath(); g.roundRect(box.x, box.y, box.w, box.h, px * 0.12); g.fill(); }
      g.fillStyle = it.cor || '#fff';
      g.textAlign = it.alinhar === 'esquerda' ? 'left' : it.alinhar === 'direita' ? 'right' : 'center';
      const tx = it.alinhar === 'esquerda' ? esq : it.alinhar === 'direita' ? esq + larg : esq + larg / 2;
      linhas.forEach((l, k) => g.fillText(l, tx, cy - alt / 2 + lh * (k + 0.5)));
    } else if (it.arquivo) {
      const im = imagem(it.arquivo);
      if (im.complete && im.naturalWidth) {
        const w = it.larg * W, h = (w * im.naturalHeight) / im.naturalWidth;
        box = { x: it.x * W - w / 2, y: it.y * H - h / 2, w, h };
        g.drawImage(im, box.x, box.y, w, h);
      }
    }
    g.restore();
    return box;
  }
  const alphaCamada = (it, t) => { if (!it.fade) return 1; const fd = Math.min(0.3, (it.fim - it.ini) / 3); return clamp(Math.min((t - it.ini) / fd, (it.fim - t) / fd), 0, 1); };
  // quanto do clipe está visível no ponto t (fade vindo do preto e indo para o preto)
  function luz(x, t) {
    const c = x.c, l = t - x.t0;
    let a = 1;
    if (c.fadeIn) a = Math.min(a, l / Math.min(c.fadeIn, x.d / 2));
    if (c.fadeOut) a = Math.min(a, (x.d - l) / Math.min(c.fadeOut, x.d / 2));
    return clamp(a, 0, 1);
  }

  function pintar() {
    const g = M.g, W = M.c.width, H = M.c.height, t = M.t;
    g.fillStyle = M.doc.fundo; g.fillRect(0, 0, W, H);
    const x = M.L.total ? clipeEm(Math.min(t, M.L.total - 0.0001)) : null;
    let ativo = null;
    if (x) {
      const c = x.c, a = luz(x, t);
      if (c.tipo === 'cor') { g.fillStyle = c.cor; g.fillRect(0, 0, W, H); }
      else if (c.tipo === 'imagem') { const im = imagem(c.arquivo); if (im.complete && im.naturalWidth) encaixar(g, im, im.naturalWidth, im.naturalHeight, W, H, c.ajuste); }
      else {
        const v = video(c.arquivo), alvo = clamp(c.ini + (t - x.t0) * c.vel, 0, Math.max(0, (c.origDur || c.fim) - 0.02));
        ativo = v;
        v.playbackRate = c.vel;
        v.volume = c.mudo ? 0 : clamp(c.volume * a, 0, 1);
        if (M.tocando) {
          if (Math.abs(v.currentTime - alvo) > 0.3) v.currentTime = alvo;
          if (v.paused) v.play().catch(() => {});
        } else {
          if (!v.paused) v.pause();
          if (Math.abs(v.currentTime - alvo) > 0.02 && !v.seeking) v.currentTime = alvo;
        }
        if (v.readyState >= 2) encaixar(g, v, v.videoWidth, v.videoHeight, W, H, c.ajuste);
      }
      if (a < 1) { g.fillStyle = `rgba(0,0,0,${1 - a})`; g.fillRect(0, 0, W, H); }
    }
    for (const v of M.vids.values()) if (v !== ativo && !v.paused) v.pause();
    M.boxes = {};
    for (const it of M.doc.camadas) {
      if (t < it.ini || t > it.fim) continue;
      const b = desenharCamada(g, it, W, H, alphaCamada(it, t));
      if (b) M.boxes[it.id] = b;
    }
    if (M.sel?.k === 'camada' && M.boxes[M.sel.id]) {
      const b = M.boxes[M.sel.id];
      g.save(); g.setLineDash([W * 0.012, W * 0.008]); g.lineWidth = W * 0.003; g.strokeStyle = '#8fc27a'; g.strokeRect(b.x, b.y, b.w, b.h); g.restore();
    }
    sons(t);
  }
  function sons(t) {
    for (const s of M.doc.audios) {
      let a = M.auds.get(s.id);
      const dentro = M.tocando && t >= s.ini && t < s.ini + s.dur;
      if (!dentro) { if (a && !a.paused) a.pause(); continue; }
      if (!a || a.dataset.arquivo !== s.arquivo) { a = new Audio(f(s.arquivo)); a.dataset.arquivo = s.arquivo; a.preload = 'auto'; M.auds.set(s.id, a); }
      const l = t - s.ini, alvo = s.corte + l;
      let vol = s.volume;
      if (s.fadeIn) vol *= clamp(l / s.fadeIn, 0, 1);
      if (s.fadeOut) vol *= clamp((s.dur - l) / s.fadeOut, 0, 1);
      a.volume = clamp(vol, 0, 1);
      if (Math.abs(a.currentTime - alvo) > 0.3) a.currentTime = alvo;
      if (a.paused) a.play().catch(() => {});
    }
  }

  function laco() {
    if (!M) return;
    const agora = performance.now();
    if (M.tocando) {
      M.t += (agora - M.antes) / 1000;
      if (M.t >= M.L.total) { M.t = M.L.total; tocar(false); }
    }
    M.antes = agora;
    pintar();
    const ph = $('#mtPH'); if (ph) ph.style.left = `${LW + M.t * M.pps}px`;
    const tl = $('#mtT'); if (tl) tl.textContent = `${fT(M.t)} / ${fT(M.L.total)}`;
    M.raf = requestAnimationFrame(laco);
  }
  function tocar(sim) {
    if (sim && !M.L.total) return;
    if (sim && M.t >= M.L.total - 0.01) M.t = 0;
    M.tocando = sim; M.antes = performance.now();
    const b = $('#mtPlay'); if (b) b.textContent = sim ? '❚❚' : '▶';
    if (!sim) { for (const v of M.vids.values()) v.pause(); for (const a of M.auds.values()) a.pause(); }
  }
  const irA = (t) => { M.t = clamp(t, 0, M.L.total); };

  // ── timeline ────────────────────────────────────────────────────────────
  function faixas(itens) {
    const fins = [];
    for (const it of [...itens].sort((a, b) => a.ini - b.ini)) {
      let k = fins.findIndex((fim) => fim <= it.ini + 0.001);
      if (k < 0) { k = fins.length; fins.push(0); }
      fins[k] = fimDe(it); it._faixa = k;
    }
    return Math.max(1, fins.length);
  }
  async function miniatura(c) {
    const k = `${c.arquivo}@${c.tipo === 'video' ? Math.round(c.ini * 2) / 2 : 0}`;
    if (M.minis[k] !== undefined) return;
    M.minis[k] = null;
    if (c.tipo === 'imagem') { M.minis[k] = `url(${f(c.arquivo)})`; return desenharTL(); }
    const v = document.createElement('video');
    v.muted = true; v.preload = 'auto'; v.src = f(c.arquivo);
    await new Promise((ok) => { v.addEventListener('loadeddata', ok, { once: true }); v.addEventListener('error', ok, { once: true }); });
    if (!v.videoWidth) return;
    v.currentTime = Math.min(c.ini + 0.1, Math.max(0, v.duration - 0.05));
    await new Promise((ok) => v.addEventListener('seeked', ok, { once: true }));
    const cv = document.createElement('canvas'); cv.height = 88; cv.width = Math.round(88 * (v.videoWidth / v.videoHeight));
    cv.getContext('2d').drawImage(v, 0, 0, cv.width, cv.height);
    v.removeAttribute('src'); v.load();
    if (!M) return;
    try { M.minis[k] = `url(${cv.toDataURL('image/jpeg', 0.6)})`; } catch { return; }
    desenharTL();
  }
  function desenharTL() {
    const tl = $('#mtTL'); if (!tl || !M) return;
    // durante um arrasto a escala fica parada, senão o clipe foge do cursor enquanto encolhe
    const L = M.L, vista = M.arrastando ? M.vista : (M.vista = Math.max(L.total * 1.15, 12));
    const larg = tl.clientWidth - LW - 24;
    M.pps = Math.max(4, (larg / vista) * M.zoom);
    const fimVista = Math.max(vista, L.total + 4), total = LW + fimVista * M.pps + 24;
    const x = (t) => LW + t * M.pps;
    const passo = M.pps > 120 ? 0.5 : M.pps > 40 ? 1 : M.pps > 15 ? 2 : M.pps > 6 ? 5 : 10;
    let regua = '';
    for (let t = 0; t <= fimVista + 0.001; t += passo) regua += `<span class="tick ${t % (passo * 2) === 0 ? 'big' : ''}" style="left:${x(t)}px">${Number.isInteger(t) && t % (passo * 2) === 0 ? fDur(t) : ''}</span>`;
    const clipes = L.clipes.map((k, i) => {
      const c = k.c, mk = `${c.arquivo}@${c.tipo === 'video' ? Math.round(c.ini * 2) / 2 : 0}`;
      if (c.tipo !== 'cor') miniatura(c);
      const bg = c.tipo === 'cor' ? `background:${c.cor}` : M.minis[mk] ? `background-image:linear-gradient(rgba(13,15,14,.25),rgba(13,15,14,.25)),${M.minis[mk]}` : '';
      return `<div class="mt-clipe ${c.tipo} ${M.sel?.k === 'clipe' && M.sel.id === c.id ? 'on' : ''}" data-clipe="${c.id}" data-i="${i}" style="left:${x(k.t0)}px;width:${Math.max(8, k.d * M.pps - 2)}px;${bg}">
        <b class="h l"></b><span>${esc(c.tipo === 'cor' ? 'cartela' : c.nome || c.arquivo.split('/').pop())}${c.vel && c.vel !== 1 ? ` · ${c.vel}×` : ''}${c.mudo ? ' · mudo' : ''}</span><em>${k.d.toFixed(1)}s</em><b class="h r"></b></div>`;
    }).join('');
    const nCam = faixas(M.doc.camadas), nAud = faixas(M.doc.audios);
    const bloco = (it, k) => `<div class="blk-it ${k === 'audio' ? 'som' : it.tipo} ${M.sel?.k === k && M.sel.id === it.id ? 'on' : ''}" data-${k}="${it.id}" style="left:${x(it.ini)}px;width:${Math.max(8, (fimDe(it) - it.ini) * M.pps)}px;top:${6 + it._faixa * 30}px">
      <b class="h l"></b><span>${esc(k === 'audio' ? it.nome || it.arquivo.split('/').pop() : it.tipo === 'texto' ? (it.texto || '').split('\n')[0] || 'texto' : (it.arquivo || 'imagem').split('/').pop())}</span><b class="h r"></b></div>`;
    const rolagem = tl.scrollLeft;
    tl.innerHTML = `<div class="tl-in" style="width:${total}px">
      <div class="tl-regua" data-regua>${regua}</div>
      <div class="tl-row" data-trilha="camada" style="height:${nCam * 30 + 12}px"><span class="tl-lbl">Texto e imagem</span>${M.doc.camadas.map((it) => bloco(it, 'camada')).join('')}</div>
      <div class="tl-row mt-trilha" data-trilha="clipe"><span class="tl-lbl">Vídeo</span>${clipes}<i class="mt-fim" style="left:${x(L.total)}px"></i><i class="mt-insere" id="mtInsere" hidden></i></div>
      <div class="tl-row" data-trilha="audio" style="height:${nAud * 30 + 12}px"><span class="tl-lbl">Áudio</span>${M.doc.audios.map((it) => bloco(it, 'audio')).join('')}</div>
      <div class="tl-ph" id="mtPH" style="left:${x(M.t)}px"></div></div>`;
    tl.scrollLeft = rolagem;
  }

  function grudar(t, ignorar) {
    if (!M.ima) return t;
    const lim = 8 / M.pps, alvos = [0, M.t, M.L.total];
    for (const k of M.L.clipes) alvos.push(k.t0, k.t0 + k.d);
    for (const it of [...M.doc.camadas, ...M.doc.audios]) if (it.id !== ignorar) alvos.push(it.ini, fimDe(it));
    let melhor = t, d = lim;
    for (const a of alvos) if (Math.abs(a - t) < d) { d = Math.abs(a - t); melhor = a; }
    return melhor;
  }
  // tudo que começa em T ou depois anda `delta` (texto e som acompanham o corte)
  function encadear(T, delta, fora) {
    if (!M.encadear || !delta) return;
    for (const it of [...M.doc.camadas, ...M.doc.audios]) {
      if (it === fora || it.ini < T - 0.001) continue;
      it.ini = r2(Math.max(0, it.ini + delta));
      if (it.fim != null) it.fim = r2(Math.max(it.ini + 0.05, it.fim + delta));
    }
  }
  function arrastar(e, mover, fim) {
    e.preventDefault();
    let mexeu = false;
    M.arrastando = true;
    const mv = (ev) => { mexeu = true; mover(ev.clientX, ev.clientY); };
    const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); if (M) { M.arrastando = false; fim?.(mexeu); if (!mexeu) desenharTL(); } };
    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', up);
  }

  function ponteiroTL(e) {
    if (e.button !== 0) return;
    // a timeline é redesenhada durante o arrasto: mede sempre o elemento que está na tela
    const tDe = (cx) => Math.max(0, (cx - document.querySelector('#mtTL .tl-in').getBoundingClientRect().left - LW) / M.pps);
    const alvo = e.target;
    const elClipe = alvo.closest('[data-clipe]'), elCam = alvo.closest('[data-camada]'), elAud = alvo.closest('[data-audio]');
    if (elClipe) {
      const i = +elClipe.dataset.i, k = M.L.clipes[i], c = k.c;
      selecionar('clipe', c.id, false);
      const modo = alvo.classList.contains('l') ? 'l' : alvo.classList.contains('r') ? 'r' : 'm';
      const t0 = tDe(e.clientX), antes = JSON.stringify(M.doc);
      const o = { ini: c.ini, fim: c.fim, dur: c.dur, d: k.d };
      if (modo === 'm') {
        const marca = $('#mtInsere');
        let destino = i;
        arrastar(e, (cx) => {
          const t = tDe(cx);
          destino = M.L.clipes.findIndex((q) => t < q.t0 + q.d / 2);
          if (destino < 0) destino = M.L.clipes.length;
          const onde = destino >= M.L.clipes.length ? M.L.total : M.L.clipes[destino].t0;
          marca.hidden = destino === i || destino === i + 1;
          marca.style.left = `${LW + onde * M.pps}px`;
          elClipe.classList.add('levando');
        }, (mexeu) => {
          if (mexeu && destino !== i && destino !== i + 1) {
            commit(antes);
            const [tirado] = M.doc.clipes.splice(i, 1);
            M.doc.clipes.splice(destino > i ? destino - 1 : destino, 0, tirado);
            mudou();
          } else { desenharTL(); props(); }
        });
        return;
      }
      arrastar(e, (cx) => {
        const dt = tDe(cx) - t0;
        if (c.tipo === 'video') {
          if (modo === 'l') c.ini = r2(clamp(o.ini + dt * c.vel, 0, c.fim - 0.1));
          else c.fim = r2(clamp(o.fim + dt * c.vel, c.ini + 0.1, c.origDur || 36000));
        } else c.dur = r2(clamp(modo === 'l' ? o.dur - dt : o.dur + dt, 0.1, 600));
        linha(); irA(modo === 'l' ? M.L.clipes[i].t0 : M.L.clipes[i].t0 + M.L.clipes[i].d - 0.001);
        desenharTL(); props(); info();
      }, (mexeu) => {
        if (!mexeu) return;
        const delta = M.L.clipes[i].d - o.d;
        encadear(k.t0 + (modo === 'l' ? 0.001 : o.d), delta);
        commit(antes); mudou();
      });
      return;
    }
    if (elCam || elAud) {
      const kk = elCam ? 'camada' : 'audio', it = (elCam ? M.doc.camadas : M.doc.audios).find((q) => q.id === (elCam || elAud).dataset[kk]);
      selecionar(kk, it.id, false);
      const modo = alvo.classList.contains('l') ? 'l' : alvo.classList.contains('r') ? 'r' : 'm';
      const t0 = tDe(e.clientX), antes = JSON.stringify(M.doc), o = { ...it };
      arrastar(e, (cx) => {
        const dt = tDe(cx) - t0;
        if (modo === 'm') {
          const len = fimDe(o) - o.ini;
          let ni = grudar(o.ini + dt, it.id);
          const pelaPonta = grudar(o.ini + dt + len, it.id) - len;
          if (ni === o.ini + dt && pelaPonta !== o.ini + dt) ni = pelaPonta;
          it.ini = r2(Math.max(0, ni)); if (kk === 'camada') it.fim = r2(it.ini + len);
        } else if (kk === 'camada') {
          if (modo === 'l') it.ini = r2(clamp(grudar(o.ini + dt, it.id), 0, it.fim - 0.1)); else it.fim = r2(Math.max(it.ini + 0.1, grudar(o.fim + dt, it.id)));
        } else if (modo === 'l') {
          const d = clamp(grudar(o.ini + dt, it.id) - o.ini, -o.corte, o.dur - 0.1);
          it.ini = r2(o.ini + d); it.corte = r2(o.corte + d); it.dur = r2(o.dur - d);
        } else it.dur = r2(clamp(grudar(o.ini + o.dur + dt, it.id) - o.ini, 0.1, (o.origDur || 36000) - o.corte));
        desenharTL(); props();
      }, (mexeu) => { if (mexeu) { commit(antes); mudou(); } });
      return;
    }
    if (alvo.closest('.tl-lbl')) return;
    if (!alvo.closest('[data-regua]')) selecionar(null);
    tocar(false); irA(tDe(e.clientX));
    arrastar(e, (cx) => irA(tDe(cx)));
  }

  function arrastarNaPrevia(e) {
    const r = M.c.getBoundingClientRect(), sx = M.c.width / r.width, sy = M.c.height / r.height;
    const px = (e.clientX - r.left) * sx, py = (e.clientY - r.top) * sy;
    const hit = Object.entries(M.boxes || {}).reverse().find(([, b]) => px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h);
    if (!hit) { if (M.sel?.k === 'camada') selecionar(null); return; }
    const it = M.doc.camadas.find((x) => x.id === hit[0]);
    selecionar('camada', it.id);
    const x0 = it.x, y0 = it.y, antes = JSON.stringify(M.doc);
    arrastar(e, (cx, cy) => {
      it.x = r2(clamp(x0 + ((cx - e.clientX) * sx) / M.c.width, 0, 1));
      it.y = r2(clamp(y0 + ((cy - e.clientY) * sy) / M.c.height, 0, 1));
      if (M.ima) for (const g of [0.5, 1 / 3, 2 / 3]) { if (Math.abs(it.x - g) < 0.015) it.x = g; if (Math.abs(it.y - g) < 0.015) it.y = g; }
    }, (mexeu) => { if (mexeu) { commit(antes); mudou(); } });
  }

  // ── edição ──────────────────────────────────────────────────────────────
  function selecionar(k, id, redesenha = true) { M.sel = k ? { k, id } : null; if (redesenha) { desenharTL(); } else { document.querySelectorAll('#mtTL .on').forEach((x) => x.classList.remove('on')); document.querySelector(`#mtTL [data-${k}="${id}"]`)?.classList.add('on'); } props(); }
  function dividir() {
    linha();
    const k = clipeEm(M.t);
    if (!k || M.t - k.t0 < 0.1 || k.t0 + k.d - M.t < 0.1) { toast('Ponha a agulha no meio de um clipe para dividir.', 3000); return; }
    commit();
    const c = k.c, i = M.doc.clipes.indexOf(c), b = { ...JSON.parse(JSON.stringify(c)), id: uid(), fadeIn: 0 };
    if (c.tipo === 'video') { const corte = r2(c.ini + (M.t - k.t0) * c.vel); b.ini = corte; c.fim = corte; }
    else { const d = r2(M.t - k.t0); b.dur = r2(c.dur - d); c.dur = d; }
    c.fadeOut = 0;
    M.doc.clipes.splice(i + 1, 0, b);
    M.sel = { k: 'clipe', id: b.id };
    mudou();
  }
  function remover() {
    const it = selecionado(); if (!it) return;
    commit();
    if (M.sel.k === 'clipe') {
      const k = M.L.clipes.find((x) => x.c === it);
      M.doc.clipes = M.doc.clipes.filter((x) => x !== it);
      encadear(k.t0 + k.d, -k.d);
    } else if (M.sel.k === 'camada') M.doc.camadas = M.doc.camadas.filter((x) => x !== it);
    else M.doc.audios = M.doc.audios.filter((x) => x !== it);
    M.sel = null; mudou();
  }
  function duplicar() {
    const it = selecionado(); if (!it) return;
    commit();
    const c = { ...JSON.parse(JSON.stringify(it)), id: uid() };
    if (M.sel.k === 'clipe') M.doc.clipes.splice(M.doc.clipes.indexOf(it) + 1, 0, c);
    else { const len = fimDe(it) - it.ini; c.ini = r2(fimDe(it)); if (c.fim != null) c.fim = r2(c.ini + len); (M.sel.k === 'camada' ? M.doc.camadas : M.doc.audios).push(c); }
    M.sel = { k: M.sel.k, id: c.id }; mudou();
  }
  function novoTexto() {
    commit();
    const fim = Math.max(M.t + 0.5, Math.min(M.L.total || M.t + 3, M.t + 3));
    const it = { id: uid(), tipo: 'texto', ini: r2(M.t), fim: r2(fim), texto: 'Seu texto', fonte: 'Bahnschrift', peso: 700, tam: 6, cor: '#ffffff', fundo: 'nenhum', corFundo: '#000000', alinhar: 'centro', caixaAlta: false, x: 0.5, y: 0.78, fade: false };
    M.doc.camadas.push(it); M.sel = { k: 'camada', id: it.id }; mudou();
    setTimeout(() => { const ta = document.querySelector('#mtProps textarea[data-k="texto"]'); ta?.focus(); ta?.select(); }, 30);
  }
  function novaImagemPorCima() {
    commit();
    const it = { id: uid(), tipo: 'imagem', ini: r2(M.t), fim: r2(Math.max(M.t + 0.5, Math.min(M.L.total || M.t + 3, M.t + 3))), arquivo: '', larg: 0.4, x: 0.5, y: 0.5, fade: false };
    M.doc.camadas.push(it); M.sel = { k: 'camada', id: it.id }; mudou();
  }
  function novaCartela() {
    commit();
    const c = { id: uid(), tipo: 'cor', cor: C.ambientes[byId[M.id]?.ambiente]?.cor || '#101412', dur: 2, fadeIn: 0, fadeOut: 0, ajuste: 'cobrir' };
    const k = clipeEm(M.t), i = k ? M.doc.clipes.indexOf(k.c) + (M.t - k.t0 > k.d / 2 ? 1 : 0) : M.doc.clipes.length;
    M.doc.clipes.splice(i, 0, c); M.sel = { k: 'clipe', id: c.id };
    linha(); M.t = M.L.clipes[i].t0;
    mudou();
  }

  // ── histórico e gravação ────────────────────────────────────────────────
  function commit(estado) { M.hist.push(estado || JSON.stringify(M.doc)); if (M.hist.length > 120) M.hist.shift(); M.futuro = []; }
  function historico(de, para) {
    if (!de.length) return;
    para.push(JSON.stringify(M.doc));
    M.doc = { ...JSON.parse(de.pop()), id: M.id };
    if (!selecionado()) M.sel = null;
    mudou();
  }
  function mudou() { tudo(); gravarLogo(); }
  function gravarLogo() {
    M.sujo = true;
    const s = $('#mtSalvo'); if (s) { s.textContent = 'salvando…'; s.classList.add('pend'); }
    clearTimeout(M.salvarT);
    M.salvarT = setTimeout(gravar, 600);
  }
  async function gravar() {
    if (!M) return;
    const id = M.id, corpo = JSON.stringify(M.doc);
    M.sujo = false;
    const r = await fetch('/api/montagem/' + encodeURIComponent(id), { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: corpo, keepalive: corpo.length < 60000 }).catch(() => null);
    const s = $('#mtSalvo'); if (s && M?.id === id && !M.sujo) { s.textContent = r?.ok ? 'salvo' : 'não salvou'; s.classList.toggle('pend', !r?.ok); }
  }

  // ── propriedades ────────────────────────────────────────────────────────
  const numero = (k, v, rot, passo = 0.01, min = 0, max = 99999) => `<label><span class="lbl">${rot}</span><input type="number" data-k="${k}" value="${v}" step="${passo}" min="${min}" max="${max}"></label>`;
  const faixa = (k, v, rot, min, max, passo, sufixo) => `<label class="full"><span class="lbl">${rot} · <output>${sufixo(v)}</output></span><input type="range" data-k="${k}" min="${min}" max="${max}" step="${passo}" value="${v}"></label>`;
  const pct = (v) => Math.round(v * 100) + '%', seg = (v) => (+v).toFixed(1) + ' s';
  function props() {
    const el = $('#mtProps'); if (!el || !M) return;
    const it = selecionado();
    if (!it) {
      el.innerHTML = `
        <h4 class="lbl">O vídeo</h4>
        <div class="form">
          <label><span class="lbl">Formato</span><select data-doc="formato">${Object.entries(FORMATOS).map(([k, [, , n]]) => `<option value="${k}" ${M.doc.formato === k ? 'selected' : ''}>${k} · ${n}</option>`).join('')}</select></label>
          <label><span class="lbl">Quadros por segundo</span><select data-doc="fps">${[24, 25, 30, 60].map((x) => `<option ${M.doc.fps === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
          <label class="full"><span class="lbl">Cor de fundo <small>aparece quando o clipe não preenche o quadro</small></span><span class="cores"><input type="color" data-doc="fundo" value="${M.doc.fundo}"></span></label>
        </div>
        <h4 class="lbl">Por cima do vídeo, na agulha</h4>
        <div class="ed-add"><button class="btn" data-m="add-texto">+ Texto</button><button class="btn" data-m="add-imagem">+ Imagem ou logo</button></div>
        <h4 class="lbl">Como montar</h4>
        <ol class="mt-passos">
          <li>Envie ou escolha a mídia à esquerda: cada clique põe um clipe no fim da trilha.</li>
          <li>Arraste as bordas de um clipe para cortar; arraste o clipe para trocar de lugar.</li>
          <li>Com a agulha no ponto certo, <b>Dividir</b> separa o clipe em dois.</li>
          <li>Músicas e sons entram na trilha de áudio, na posição da agulha.</li>
        </ol>
        <p class="ed-dica">Atalhos: espaço toca, S divide, Delete tira, Ctrl+D duplica, Ctrl+Z desfaz, , e . andam um quadro, Home e End vão às pontas.</p>`;
      return;
    }
    const k = M.sel.k;
    let titulo = '', campos = '';
    const fades = `${faixa('fadeIn', it.fadeIn || 0, k === 'audio' ? 'Entra aumentando' : 'Entra do preto', 0, k === 'audio' ? 5 : 2, 0.1, seg)}${faixa('fadeOut', it.fadeOut || 0, k === 'audio' ? 'Sai diminuindo' : 'Sai para o preto', 0, k === 'audio' ? 5 : 2, 0.1, seg)}`;
    const ajuste = `<label class="full"><span class="lbl">Encaixe no quadro</span><select data-k="ajuste"><option value="cobrir" ${it.ajuste === 'cobrir' ? 'selected' : ''}>preencher (corta as sobras)</option><option value="conter" ${it.ajuste === 'conter' ? 'selected' : ''}>mostrar inteiro (com fundo)</option></select></label>`;
    if (k === 'clipe' && it.tipo === 'video') {
      titulo = 'Clipe de vídeo';
      campos = `<p class="full mt-arq">${esc(it.arquivo)}</p>
        ${numero('ini', it.ini, 'Começa em (s)', 0.05, 0, it.fim - 0.1)}${numero('fim', it.fim, 'Termina em (s)', 0.05, it.ini + 0.1, it.origDur || 36000)}
        ${faixa('vel', it.vel, 'Velocidade', 0.5, 4, 0.05, (v) => (+v).toFixed(2) + '×')}
        ${faixa('volume', it.volume, 'Volume do clipe', 0, 2, 0.05, pct)}
        <label class="full chk"><input type="checkbox" data-k="mudo" ${it.mudo ? 'checked' : ''}> sem o som do clipe</label>
        ${ajuste}${fades}`;
    } else if (k === 'clipe' && it.tipo === 'imagem') {
      titulo = 'Imagem';
      campos = `<p class="full mt-arq">${esc(it.arquivo)}</p>${numero('dur', it.dur, 'Fica na tela (s)', 0.1, 0.1, 600)}<span></span>${ajuste}${fades}`;
    } else if (k === 'clipe') {
      titulo = 'Cartela';
      campos = `<label><span class="lbl">Cor</span><span class="cores"><input type="color" data-k="cor" value="${it.cor}"></span></label>${numero('dur', it.dur, 'Fica na tela (s)', 0.1, 0.1, 600)}${fades}
        <p class="full ed-dica">Para escrever na cartela, ponha a agulha nela e use “+ Texto”.</p>`;
    } else if (k === 'camada' && it.tipo === 'texto') {
      titulo = 'Texto';
      const corAmb = C.ambientes[byId[M.id]?.ambiente]?.cor || '#8fc27a';
      campos = `<label class="full"><span class="lbl">Texto</span><textarea data-k="texto" rows="3">${esc(it.texto)}</textarea></label>
        <label><span class="lbl">Fonte</span><select data-k="fonte">${FONTES.map((x) => `<option ${x === it.fonte ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
        <label><span class="lbl">Peso</span><select data-k="peso">${[400, 600, 700, 800].map((x) => `<option ${x === it.peso ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
        ${faixa('tam', it.tam, 'Tamanho', 1.5, 20, 0.25, (v) => v + '% da altura')}
        <label><span class="lbl">Cor</span><span class="cores"><input type="color" data-k="cor" value="${it.cor}">${['#ffffff', '#0e0e10', corAmb].map((c) => `<button class="sw" data-m-cor="${c}" style="--c:${c}"></button>`).join('')}</span></label>
        <label><span class="lbl">Fundo</span><span class="cores"><select data-k="fundo"><option value="nenhum" ${it.fundo === 'nenhum' ? 'selected' : ''}>nenhum</option><option value="caixa" ${it.fundo === 'caixa' ? 'selected' : ''}>caixa</option></select><input type="color" data-k="corFundo" value="${it.corFundo}"></span></label>
        <label><span class="lbl">Alinhar</span><select data-k="alinhar">${['esquerda', 'centro', 'direita'].map((x) => `<option ${x === it.alinhar ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
        <label class="chk" style="align-self:end"><input type="checkbox" data-k="caixaAlta" ${it.caixaAlta ? 'checked' : ''}> maiúsculas</label>`;
    } else if (k === 'camada') {
      titulo = 'Imagem por cima';
      const imgs = C.assets.filter((x) => ['imagem', 'vetor'].includes(x.kind) && (x.projeto === M.id || x.projeto === 'logo')).slice(0, 300);
      campos = `<label class="full"><span class="lbl">Imagem</span><select data-k="arquivo"><option value="">— escolha —</option>${imgs.map((x) => `<option value="${esc(x.path)}" ${x.path === it.arquivo ? 'selected' : ''}>${esc(x.path)}</option>`).join('')}</select></label>
        ${faixa('larg', it.larg, 'Largura', 0.05, 1, 0.01, pct)}`;
    } else {
      titulo = 'Som';
      campos = `<p class="full mt-arq">${esc(it.nome || it.arquivo)}</p>
        ${numero('ini', it.ini, 'Entra em (s)', 0.05)}${numero('dur', it.dur, 'Toca por (s)', 0.05, 0.1, (it.origDur || 36000) - it.corte)}
        ${numero('corte', it.corte, 'Pula o começo (s)', 0.05, 0, Math.max(0, (it.origDur || 36000) - 0.1))}<span></span>
        ${faixa('volume', it.volume, 'Volume', 0, 2, 0.05, pct)}${fades}`;
    }
    const tempo = k === 'camada' ? `${numero('ini', it.ini, 'Aparece em (s)', 0.05)}${numero('fim', it.fim, 'Some em (s)', 0.05)}
      <div class="full pos">${[['topo', 0.5, 0.16], ['centro', 0.5, 0.5], ['terço inf.', 0.5, 0.67], ['base', 0.5, 0.84]].map(([n, x, y]) => `<button class="chip" data-m-pos="${x},${y}">${n}</button>`).join('')}</div>
      <label class="full chk"><input type="checkbox" data-k="fade" ${it.fade ? 'checked' : ''}> entra e sai com fade (senão, corte seco)</label>
      <div class="full btns"><button class="btn sm" data-m="ate-clipe" title="Fica na tela exatamente enquanto o clipe sob a agulha durar">Durar o clipe inteiro</button><button class="btn sm" data-m="ate-fim">Até o fim do vídeo</button></div>` : '';
    el.innerHTML = `<div class="ed-props-h"><h4>${titulo}</h4>
        ${k === 'clipe' ? '<button class="btn sm ghost" data-m="dividir" title="S">Dividir</button>' : ''}
        <button class="btn sm ghost" data-m="dup" title="Ctrl+D">Duplicar</button><button class="btn sm ghost" data-m="del" title="Delete">Excluir</button><button class="x" data-m="soltar">✕</button></div>
      <div class="form">${campos}${tempo}</div>`;
  }

  let editando = false;
  function aoDigitar(e) {
    const el = e.target;
    if ('mBusca' in el.dataset) { M.busca = el.value; const p = el.selectionStart; bin(); const n = document.querySelector('[data-m-busca]'); n.focus(); n.setSelectionRange(p, p); return; }
    const it = selecionado();
    if (!el.dataset.k || !it) return;
    if (!editando) { commit(); editando = true; }
    let v = el.type === 'checkbox' ? el.checked : el.type === 'number' || el.type === 'range' ? +el.value : el.value;
    const k = el.dataset.k;
    if (k === 'peso') v = +v;
    if (el.type === 'number' && !Number.isFinite(v)) return;
    const antesD = M.sel.k === 'clipe' ? M.L.clipes.find((x) => x.c === it) : null;
    it[k] = v;
    if (k === 'ini' && it.fim != null && it.fim <= it.ini) it.fim = r2(it.ini + 0.5);
    if (antesD) { linha(); const d = M.L.clipes.find((x) => x.c === it).d - antesD.d; encadear(antesD.t0 + antesD.d, d); }
    if (el.type === 'range') { const o = el.closest('label').querySelector('output'); if (o) o.textContent = { vel: (+v).toFixed(2) + '×', tam: v + '% da altura', fadeIn: seg(v), fadeOut: seg(v) }[k] || pct(v); }
    linha(); desenharTL(); info(); gravarLogo();
  }
  function aoMudar(e) {
    const el = e.target;
    editando = false;
    if ('mArquivos' in el.dataset) { subir(el.files); el.value = ''; return; }
    if (el.dataset.doc) {
      commit();
      if (el.dataset.doc === 'formato') { const [w, h] = FORMATOS[el.value]; Object.assign(M.doc, { formato: el.value, w, h }); M.c.width = w; M.c.height = h; $('#mtFrame').style.aspectRatio = `${w}/${h}`; }
      else if (el.dataset.doc === 'fps') M.doc.fps = +el.value;
      else M.doc.fundo = el.value;
      mudou(); return;
    }
    if (el.dataset.k && (el.tagName === 'SELECT' || el.type === 'checkbox' || el.type === 'number')) props();
  }

  // ── exportação ──────────────────────────────────────────────────────────
  async function exportar() {
    const b = $('#mtExp');
    if (M.job) { await fetch(`/api/montagem/job/${M.job}/cancelar`, { method: 'POST' }); return; }
    if (!M.doc.clipes.length) { toast('Ponha pelo menos um clipe na trilha de vídeo.', 3500); return; }
    tocar(false);
    b.textContent = 'Preparando…';
    clearTimeout(M.salvarT);
    const { w, h } = M.doc, camadas = [];
    for (const it of M.doc.camadas) {
      if (it.tipo === 'imagem') { if (!it.arquivo) continue; const im = imagem(it.arquivo); if (!im.complete) await new Promise((ok) => { im.onload = im.onerror = ok; }); }
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      desenharCamada(cv.getContext('2d'), it, w, h, 1);
      camadas.push({ id: it.id, png: cv.toDataURL('image/png') });
    }
    let job;
    try { job = await api(`/api/montagem/${encodeURIComponent(M.id)}/exportar`, 'POST', { doc: M.doc, camadas }); }
    catch (e) { b.textContent = 'Exportar MP4'; toast(e.message, 6000); return; }
    M.sujo = false; M.job = job.id;
    const id = M.id;
    const espiar = async () => {
      const j = await api('/api/montagem/job/' + job.id).catch(() => ({ estado: 'erro', erro: 'perdi o contato com o servidor' }));
      if (!M || M.id !== id) return;
      if (j.estado === 'rodando') { b.textContent = `Exportando ${Math.round(j.progresso * 100)}% · cancelar`; b.classList.remove('primary'); setTimeout(espiar, 500); return; }
      M.job = null; b.textContent = 'Exportar MP4'; b.classList.add('primary');
      if (j.estado === 'pronto') {
        M.saida = j.saida; $('#mtVer').hidden = false;
        await carregar();
        toast(`Pronto: ${j.saida}`, 6000, { rotulo: 'Ver', fn: ver });
      } else if (j.estado === 'cancelado') toast('Exportação cancelada');
      else { toast('A exportação falhou. O motivo está no console.', 6000); console.error(j.erro); }
    };
    espiar();
  }
  function ver() {
    const a = C.assets.find((x) => x.path === M?.saida);
    if (a) { tocar(false); Visualizador.abrir([a], 0); }
  }

  // ── eventos ─────────────────────────────────────────────────────────────
  function clique(e) {
    const b = e.target.closest('[data-m],[data-m-midia],[data-m-aba],[data-m-pos],[data-m-cor]');
    if (!b) return;
    const d = b.dataset, it = selecionado();
    if (d.mMidia) return adicionarMidia(d.mMidia);
    if (d.mAba) { M.aba = d.mAba; M.busca = ''; return bin(); }
    if (d.mPos && it) { commit(); const [x, y] = d.mPos.split(',').map(Number); it.x = x; it.y = y; props(); gravarLogo(); return; }
    if (d.mCor && it) { commit(); it.cor = d.mCor; props(); gravarLogo(); return; }
    const passo = 1 / M.doc.fps;
    switch (d.m) {
      case 'play': tocar(!M.tocando); break;
      case 'q-': tocar(false); irA(M.t - passo); break;
      case 'q+': tocar(false); irA(M.t + passo); break;
      case 'dividir': dividir(); break;
      case 'ima': M.ima = !M.ima; b.classList.toggle('on', M.ima); break;
      case 'encadear': M.encadear = !M.encadear; b.classList.toggle('on', M.encadear); break;
      case 'zoom+': M.zoom = Math.min(16, M.zoom * 1.5); desenharTL(); break;
      case 'zoom-': M.zoom = Math.max(1, M.zoom / 1.5); desenharTL(); break;
      case 'add-texto': novoTexto(); break;
      case 'add-imagem': novaImagemPorCima(); break;
      case 'add-cartela': novaCartela(); break;
      case 'del': remover(); break;
      case 'dup': duplicar(); break;
      case 'soltar': selecionar(null); break;
      case 'desfazer': historico(M.hist, M.futuro); break;
      case 'refazer': historico(M.futuro, M.hist); break;
      case 'exportar': exportar(); break;
      case 'ver': ver(); break;
      case 'ate-clipe': { const k = clipeEm(M.t); if (k && it) { commit(); it.ini = r2(k.t0); it.fim = r2(k.t0 + k.d); mudou(); } break; }
      case 'ate-fim': if (it) { commit(); it.fim = r2(Math.max(it.ini + 0.1, M.L.total)); mudou(); } break;
    }
  }
  document.addEventListener('keydown', (e) => {
    if (!M || S.view !== 'montagem' || !$('#viewer').hidden || !$('#modal').hidden) return;
    const digitando = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    const ctrl = e.ctrlKey || e.metaKey, tecla = e.key.toLowerCase();
    if (ctrl && tecla === 'z') { if (digitando) return; e.preventDefault(); e.shiftKey ? historico(M.futuro, M.hist) : historico(M.hist, M.futuro); return; }
    if (digitando) { if (e.key === 'Escape') document.activeElement.blur(); return; }
    const passo = 1 / M.doc.fps;
    if (e.key === ' ') { e.preventDefault(); tocar(!M.tocando); }
    else if (ctrl && tecla === 'd') { e.preventDefault(); duplicar(); }
    else if (ctrl) return;
    else if (tecla === 's') dividir();
    else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); remover(); }
    else if (e.key === ',' || e.key === 'ArrowLeft') { tocar(false); irA(M.t - (e.shiftKey ? 1 : passo)); }
    else if (e.key === '.' || e.key === 'ArrowRight') { tocar(false); irA(M.t + (e.shiftKey ? 1 : passo)); }
    else if (e.key === 'Home') irA(0);
    else if (e.key === 'End') irA(M.L.total);
    else if (e.key === 'Escape') selecionar(null);
  });
  window.addEventListener('beforeunload', () => { if (M?.sujo) gravar(); });

  return { montar, desmontar };
})();
