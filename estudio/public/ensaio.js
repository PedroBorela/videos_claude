// Ensaio: o filme roda ao vivo dentro do Estúdio (iframe + ponte.js) com o áudio sincronizado, e o render é
// feito por trechos: só os quadros do trecho mudado são refeitos e só os blocos de 2 s afetados são recodificados.
'use strict';

window.Ensaio = (() => {
  let E = null;

  async function montar(root, projeto) {
    if (E && E.projeto === projeto && root.contains(E.dom)) return;
    desmontar();
    topo('Ensaio', 'prévia ao vivo e render por trechos');
    if (!projeto) { root.innerHTML = lista(); return; }
    const p = byId[projeto];
    root.innerHTML = '<div class="empty"><i class="gira"></i> abrindo o filme…</div>';
    const q = new URLSearchParams({ projeto, fps: p?.fps || '', dur: p?.dur || '' });
    const r = await fetch('/api/ensaio?' + q);
    const st = await r.json();
    if (!r.ok) { root.innerHTML = `<div class="empty">${esc(st.erro || 'Não consegui abrir esse filme.')}</div>`; return; }
    if (S.view !== 'ensaio' || S.param !== projeto) return;
    E = { projeto, p, root, st, c: st.config, porta: st.porta, t: 0, tocando: false, esperando: false, pronto: false, de: 0, ate: Math.min(st.config.dur || 0, 2), job: null, ms: 0, notas: [] };
    E.notas = await notasDoVideo(p);
    estrutura();
    if (E.st.saida && E.st.renderizados) { /* nada */ }
  }
  function desmontar() { if (!E) return; E.audio?.pause(); cancelAnimationFrame(E.raf); clearTimeout(E.jobT); window.removeEventListener('message', E.onMsg); E = null; }

  function lista() {
    const L = C.pecas.filter((p) => p.filme && noAmb(p)).sort((a, b) => b.atualizadoMs - a.atualizadoMs);
    topo('Ensaio', 'escolha um filme');
    return L.length ? `<div class="pd-lista">${L.map((p) => `<button class="pd-card" data-go="ensaio" data-pre="${esc(p.id)}"><b>${esc(p.titulo)}</b><small>${esc(p.pasta)}/ · ${p.dur ? fDur(p.dur) : '?'}</small><span>abrir ensaio e render por trechos</span></button>`).join('')}</div>` : '<div class="empty">Nenhum filme em código neste ambiente.</div>';
  }

  // notas da timeline do vídeo principal viram atalhos de trecho
  async function notasDoVideo(p) {
    if (!p?.principal || !/\.mp4$/i.test(p.principal)) return [];
    const ed = await fetch('/api/edicao?video=' + encodeURIComponent(p.principal)).then((r) => r.json()).catch(() => null);
    return (ed?.itens || []).filter((x) => x.tipo === 'nota').sort((a, b) => a.ini - b.ini);
  }

  const fmt = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`;

  function estrutura() {
    const c = E.c;
    const urlFilme = `http://127.0.0.1:${E.porta}/${c.pagina}${c.pagina.includes('?') ? '&' : '?'}__ensaio`;
    E.root.innerHTML = `
    <div class="en">
      <header class="ed-top">
        <button class="btn sm ghost" data-en="voltar">← Voltar</button>
        <div class="ed-nome"><b>${esc(E.p?.titulo || E.projeto)}</b><small>${esc(E.projeto)}/${esc(c.pagina)} · ${c.w}×${c.h} · ${c.fps} fps · ${c.dur ? fDur(c.dur) : 'duração ?'}</small></div>
        <span class="ed-salvo" id="enEstado">carregando o filme…</span>
        <button class="btn sm ghost" data-en="recarregar" title="Depois de mudar o código ou os controles">↻ Recarregar filme</button>
      </header>
      <div class="en-mid">
        <div class="en-palco">
          <div class="en-moldura" id="enMoldura"><iframe id="enFrame" src="${esc(urlFilme)}" width="${c.w}" height="${c.h}" title="filme"></iframe></div>
          <div class="ed-play">
            <button class="btn sm" data-en="play" id="enPlay">▶</button>
            <button class="btn sm ghost" data-en="q-" title="quadro anterior (,)">‹|</button><button class="btn sm ghost" data-en="q+" title="próximo quadro (.)">|›</button>
            <span class="v-time" id="enT">0:00.00</span>
            <input type="range" id="enScrub" min="0" max="${Math.round((c.dur || 1) * c.fps)}" step="1" value="0">
            <span class="v-time" id="enMs" title="tempo para pintar um quadro"></span>
          </div>
          <div class="en-trilho" id="enTrilho" title="Clique ou arraste para ir a um ponto do filme">
            <canvas id="enCache" class="en-cache" height="26"></canvas>
            <i class="en-render" id="enRender" hidden><span></span></i>
            <i class="en-agulha" id="enAgulha"><span id="enAgT">0:00.00</span></i>
          </div>
          <div class="en-regua" id="enRegua"></div>
          <div class="en-leg"><span><i class="ok"></i>no vídeo</span><span><i class="sujo"></i>mudou, falta montar</span><span><i class="falta"></i>sem quadros no cache</span><span><i class="sel"></i>trecho selecionado</span></div>
        </div>
        <aside class="ed-props en-lado" id="enLado"></aside>
      </div>
    </div>`;
    E.dom = E.root.querySelector('.en');
    E.fr = document.getElementById('enFrame');
    if (c.audio) { E.audio = new Audio(f(`${E.projeto}/${c.audio}`)); E.audio.preload = 'auto'; }
    E.onMsg = (e) => {
      const m = e.data; if (!m || !m.estudio || e.source !== E?.fr.contentWindow) return;
      if (m.tipo === 'ola') { E.pronto = true; if (m.dur && !E.c.dur) E.c.dur = m.dur; document.getElementById('enEstado').textContent = 'filme pronto'; pedir(E.t); }
      if (m.tipo === 'pintado') { E.esperando = false; E.ms = m.ms; document.getElementById('enMs').textContent = `${Math.round(m.ms)} ms/quadro`; }
      if (m.tipo === 'erro') { E.esperando = false; document.getElementById('enEstado').textContent = 'erro no filme (veja o console)'; console.error(m.erro); }
    };
    window.addEventListener('message', E.onMsg);
    document.getElementById('enScrub').addEventListener('input', (ev) => { parar(); ir(+ev.target.value / E.c.fps); });
    // a barra do cache também é uma linha do tempo: clicar ou arrastar leva a agulha (e o filme) até ali
    const trilho = document.getElementById('enTrilho');
    const tempoNoX = (ev) => { const r = trilho.getBoundingClientRect(); return Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)) * (E.c.dur || 0); };
    trilho.addEventListener('pointerdown', (ev) => { if (!E.c.dur) return; trilho.setPointerCapture(ev.pointerId); E.arrastando = true; parar(); ir(tempoNoX(ev)); });
    trilho.addEventListener('pointermove', (ev) => { if (E?.arrastando) ir(tempoNoX(ev)); });
    const solta = () => { if (E) E.arrastando = false; };
    trilho.addEventListener('pointerup', solta); trilho.addEventListener('pointercancel', solta);
    window.addEventListener('resize', encaixar);
    encaixar(); lado(); pintarCache();
  }
  function encaixar() {
    const m = document.getElementById('enMoldura'); if (!m || !E) return;
    const box = m.parentElement, W = E.c.w, H = E.c.h;
    const k = Math.min((box.clientWidth - 24) / W, (box.clientHeight - 130) / H);
    m.style.width = W * k + 'px'; m.style.height = H * k + 'px';
    E.fr.style.transform = `scale(${k})`;
    pintarCache();
  }

  // ── prévia ao vivo ──────────────────────────────────────────────────────
  function pedir(t) {
    if (!E?.pronto) return;
    E.fr.contentWindow.postMessage({ estudio: true, tipo: 'seek', t }, '*');
    E.esperando = true;
  }
  function ir(t) {
    E.t = Math.max(0, Math.min(E.c.dur || t, t));
    if (E.audio) E.audio.currentTime = E.t;
    atualizarTempo(); pedir(E.t);
  }
  function atualizarTempo() {
    const tl = document.getElementById('enT'); if (tl) tl.textContent = fmt(E.t);
    const sc = document.getElementById('enScrub'); if (sc) sc.value = Math.round(E.t * E.c.fps);
    posicionarAgulha();
  }
  // agulha: onde o filme está agora, sobre a barra do cache
  function posicionarAgulha() {
    const a = document.getElementById('enAgulha'); if (!a || !E) return;
    const dur = E.c.dur || 0;
    a.style.left = dur ? Math.min(100, (E.t / dur) * 100) + '%' : '0%';
    a.classList.toggle('tocando', !!E.tocando);
    const tx = document.getElementById('enAgT'); if (tx) tx.textContent = fmt(E.t);
  }
  // agulha do render: até onde o render (ou a montagem dos blocos) já chegou
  function posicionarRender() {
    const r = document.getElementById('enRender'); if (!r || !E) return;
    const j = E.job, dur = E.c.dur || 0;
    const ativo = j && (j.estado === 'rodando') && j.atual != null && dur && (j.fase === 'quadros' || j.fase === 'blocos');
    r.hidden = !ativo;
    if (!ativo) return;
    r.style.left = Math.min(100, (j.atual / dur) * 100) + '%';
    r.querySelector('span').textContent = `${j.fase === 'quadros' ? 'render' : 'montando'} · ${fmt(j.atual)}`;
  }
  function regua() {
    const el = document.getElementById('enRegua'); if (!el || !E) return;
    const dur = E.c.dur || 0;
    if (!dur) { el.innerHTML = ''; return; }
    const passo = [1, 2, 5, 10, 15, 30, 60].find((p) => dur / p <= 12) || 120;
    const marcas = []; for (let t = 0; t <= dur + 1e-6; t += passo) marcas.push(t);
    el.innerHTML = marcas.map((t) => `<span style="left:${(t / dur) * 100}%">${fDur(t)}</span>`).join('');
  }
  function tocar() {
    if (!E.pronto) return;
    E.tocando = true; document.getElementById('enPlay').textContent = '❚❚'; posicionarAgulha();
    E.relogio = performance.now() - E.t * 1000;
    if (E.audio) { E.audio.currentTime = E.t; E.audio.play().catch(() => {}); }
    const passo = () => {
      if (!E?.tocando) return;
      E.t = E.audio && !E.audio.paused ? E.audio.currentTime : (performance.now() - E.relogio) / 1000;
      if (E.c.dur && E.t >= E.c.dur) { parar(); E.t = 0; atualizarTempo(); return; }
      atualizarTempo();
      if (!E.esperando) pedir(E.t);   // pinta o quadro mais recente que der; filmes pesados pulam quadros na prévia
      E.raf = requestAnimationFrame(passo);
    };
    E.raf = requestAnimationFrame(passo);
  }
  function parar() { if (!E) return; E.tocando = false; E.audio?.pause(); cancelAnimationFrame(E.raf); posicionarAgulha(); const b = document.getElementById('enPlay'); if (b) b.textContent = '▶'; }

  // ── barra do cache ──────────────────────────────────────────────────────
  function pintarCache() {
    const cv = document.getElementById('enCache'); if (!cv || !E) return;
    cv.width = cv.clientWidth * devicePixelRatio; cv.height = 26 * devicePixelRatio;
    const g = cv.getContext('2d'), W = cv.width, H = cv.height, dur = E.c.dur || 1;
    const cs = getComputedStyle(document.documentElement);
    g.clearRect(0, 0, W, H);
    for (const b of E.st.blocos) {
      const x = (b.de / dur) * W, w = Math.max(1, ((b.ate - b.de) / dur) * W - 1);
      g.fillStyle = b.completos < b.quadros ? cs.getPropertyValue('--line2') : b.sujo ? '#e0b04f' : cs.getPropertyValue('--accent');
      g.globalAlpha = b.completos < b.quadros ? 1 : 0.85;
      g.fillRect(x, H * 0.25, w, H * 0.5);
      if (b.completos && b.completos < b.quadros) { g.fillStyle = cs.getPropertyValue('--accent'); g.globalAlpha = 0.5; g.fillRect(x, H * 0.25, w * (b.completos / b.quadros), H * 0.5); }
    }
    g.globalAlpha = 1;
    g.strokeStyle = cs.getPropertyValue('--text'); g.lineWidth = 2 * devicePixelRatio;
    const xa = (E.de / dur) * W, xb = (E.ate / dur) * W;
    g.strokeRect(xa, 1, Math.max(2, xb - xa), H - 2);
    regua(); posicionarAgulha(); posicionarRender();
  }

  // ── painel lateral ──────────────────────────────────────────────────────
  function lado() {
    const el = document.getElementById('enLado'); if (!el || !E) return;
    const st = E.st, c = E.c, j = E.job;
    const cheio = st.total && st.renderizados >= st.total;
    const sujos = st.blocos.filter((b) => b.sujo && b.completos === b.quadros).length;
    const rodando = j && (j.estado === 'rodando' || j.estado === 'na fila');
    const ctrls = Object.entries(c.controles || {});
    el.innerHTML = `
      <h4 class="lbl">Render por trechos</h4>
      <p class="ed-dica">${st.total ? `${st.renderizados} de ${st.total} quadros no cache (${Math.round(st.renderizados / st.total * 100)}%).` : 'Duração ainda desconhecida.'}
        ${cheio ? (sujos ? ` ${sujos} bloco(s) mudaram e ainda não estão no vídeo.` : ' Cache completo.') : ' Na primeira vez, renderize tudo para encher o cache; depois só os trechos que mudarem.'}</p>
      <div class="form">
        <label><span class="lbl">De (s)</span><input type="number" step="0.01" min="0" data-tr="de" value="${E.de.toFixed(2)}"></label>
        <label><span class="lbl">Até (s)</span><input type="number" step="0.01" min="0" data-tr="ate" value="${E.ate.toFixed(2)}"></label>
        <div class="full btns"><button class="btn sm ghost" data-en="marca-de">[ início = agulha</button><button class="btn sm ghost" data-en="marca-ate">fim = agulha ]</button><button class="btn sm ghost" data-en="ver-trecho">▶ ver trecho</button></div>
      </div>
      ${E.notas.length ? `<div class="en-notas"><span class="lbl">Trechos das notas da timeline</span>${E.notas.map((n, i) => `<button class="chip" data-nota="${i}" title="${esc(n.texto)}">${i + 1}. ${fmt(n.ini)}–${fmt(n.fim)}</button>`).join('')}</div>` : ''}
      <div class="btns col">
        <button class="btn primary" data-en="trecho" ${rodando ? 'disabled' : ''}>Renderizar trecho e montar</button>
        ${sujos && cheio ? `<button class="btn" data-en="montar" ${rodando ? 'disabled' : ''}>Só montar (${sujos} bloco${sujos > 1 ? 's' : ''})</button>` : ''}
        <button class="btn ${cheio ? 'ghost' : ''}" data-en="tudo" ${rodando ? 'disabled' : ''}>${cheio ? 'Renderizar tudo de novo' : 'Renderizar tudo (enche o cache)'}</button>
      </div>
      ${j ? `<div class="en-job ${j.estado}">
        <b>${j.estado === 'pronto' ? '✓ Pronto' : j.estado === 'erro' ? 'Erro' : j.estado === 'cancelado' ? 'Cancelado' : j.fase === 'quadros' ? `Renderizando quadros ${j.feitos}/${j.total}${j.atual != null ? ` · em ${fmt(j.atual)}` : ''}` : j.fase === 'blocos' ? `Codificando blocos ${j.feitos}/${j.total}${j.atual != null ? ` · em ${fmt(j.atual)}` : ''}` : j.fase === 'juntando' ? 'Juntando o vídeo…' : 'Na fila…'}</b>
        ${rodando && j.total ? `<div class="en-barra"><i style="width:${Math.round(j.feitos / j.total * 100)}%"></i></div><small>${tempoRestante(j)}</small><button class="btn sm ghost" data-en="cancelar">Cancelar</button>` : ''}
        ${j.erro ? `<small class="err">${esc(j.erro)}</small>` : ''}
        ${j.estado === 'pronto' ? `<small>levou ${fDur((Date.now() - j.inicio) / 1000)}</small>` : ''}
      </div>` : ''}
      ${st.saida ? `<div class="en-saida"><span class="lbl">Vídeo montado</span><code>${esc(st.saida.arquivo)}</code>
        <div class="btns"><button class="btn sm" data-abre="asset:${esc(st.saida.arquivo)}">${ico('expandir')}Assistir</button><button class="btn sm ghost" data-editar="${esc(st.saida.arquivo)}">${ico('timeline')}Timeline</button></div>
        <small class="nada">montado ${new Date(st.saida.mtime).toLocaleString('pt-BR')}</small></div>` : ''}

      <h4 class="lbl">Controles</h4>
      ${ctrls.length ? `<div class="form">${ctrls.map(([k, d]) => campoControle(k, d)).join('')}
        <div class="full btns"><button class="btn sm primary" data-en="aplicar">Aplicar e recarregar</button></div></div>
        <p class="ed-dica">Depois de aplicar, renderize só o trecho em que o controle aparece${ctrls.some(([, d]) => d.trecho) ? ' (indicado em cada um)' : ''}.</p>`
        : `<p class="ed-dica">Este filme ainda não tem controles ajustáveis. Me peça “adicione controles ao ${esc(E.projeto)}” e eu exponho textos, cores e tempos aqui, para você mudar sem precisar de mim.</p>`}

      <details class="en-cfg"><summary class="lbl">Configuração do render</summary>
        <div class="form">
          ${['w', 'h', 'fps', 'dur'].map((k) => `<label><span class="lbl">${k}</span><input type="number" step="any" data-cfg="${k}" value="${c[k] || ''}"></label>`).join('')}
          <label class="full"><span class="lbl">Página</span><input data-cfg="pagina" value="${esc(c.pagina)}"></label>
          <label class="full"><span class="lbl">Áudio (relativo à pasta)</span><input data-cfg="audio" value="${esc(c.audio)}" placeholder="audio/mix.wav"></label>
          <label class="full"><span class="lbl">Seletor do quadro (vazio = tela inteira)</span><input data-cfg="seletor" value="${esc(c.seletor || '')}" placeholder="#c"></label>
          <div class="full btns"><button class="btn sm" data-en="salvar-cfg">Salvar em estudio.json</button></div>
        </div>
      </details>`;
  }
  function campoControle(k, d) {
    const rot = esc(d.rotulo || k) + (d.trecho ? ` <small class="nada">(${esc(d.trecho)})</small>` : '');
    if (d.tipo === 'cor') return `<label><span class="lbl">${rot}</span><input type="color" data-ctl="${esc(k)}" value="${esc(d.valor)}"></label>`;
    if (d.tipo === 'numero') return `<label><span class="lbl">${rot}</span><input type="number" step="${d.passo || 'any'}" data-ctl="${esc(k)}" value="${esc(d.valor)}"></label>`;
    if (d.tipo === 'booleano') return `<label class="chk"><input type="checkbox" data-ctl="${esc(k)}" ${d.valor ? 'checked' : ''}> ${rot}</label>`;
    if (d.tipo === 'escolha') return `<label><span class="lbl">${rot}</span><select data-ctl="${esc(k)}">${(d.opcoes || []).map((o) => `<option ${o === d.valor ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></label>`;
    return `<label class="full"><span class="lbl">${rot}</span>${String(d.valor || '').length > 40 ? `<textarea data-ctl="${esc(k)}" rows="2">${esc(d.valor)}</textarea>` : `<input data-ctl="${esc(k)}" value="${esc(d.valor)}">`}</label>`;
  }
  function tempoRestante(j) {
    if (!j.feitos) return 'estimando…';
    const s = ((Date.now() - (j.t0fase || j.inicio)) / j.feitos) * (j.total - j.feitos) / 1000;
    return `faltam ~${fDur(s)}`;
  }

  // ── ações ───────────────────────────────────────────────────────────────
  async function atualizarEstado() {
    const q = new URLSearchParams({ projeto: E.projeto, fps: E.c.fps, dur: E.c.dur });
    const st = await (await fetch('/api/ensaio?' + q)).json();
    if (!E) return;
    E.st = st; E.c = st.config; lado(); pintarCache();
  }
  async function iniciarJob(corpo) {
    parar();
    const r = await fetch('/api/ensaio/render', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ projeto: E.projeto, dica: { fps: E.c.fps, dur: E.c.dur }, ...corpo }) });
    E.job = await r.json(); lado();
    acompanhar();
  }
  async function acompanhar() {
    clearTimeout(E.jobT);
    if (!E?.job) return;
    const j = await (await fetch('/api/ensaio/job/' + E.job.id)).json();
    if (!E) return;
    if (j.fase !== E.job.fase) j.t0fase = Date.now(); else j.t0fase = E.job.t0fase;
    E.job = j;
    posicionarRender();
    if (j.estado === 'rodando' || j.estado === 'na fila') {
      if (j.fase === 'quadros' && j.feitos % 10 === 0) atualizarEstado(); else lado();
      E.jobT = setTimeout(acompanhar, 800);
      return;
    }
    await atualizarEstado();
    posicionarRender();
    if (j.estado === 'pronto') { await carregar(); toast('Vídeo montado: ' + j.saida, 4000); }
  }

  document.addEventListener('click', async (e) => {
    if (!E || !e.target.closest('#main .en')) return;
    const b = e.target.closest('[data-en],[data-nota]'); if (!b) return;
    if (b.dataset.nota != null) { const n = E.notas[+b.dataset.nota]; E.de = Math.max(0, n.ini - 0.5); E.ate = Math.min(E.c.dur, n.fim + 0.5); lado(); pintarCache(); ir(E.de); return; }
    switch (b.dataset.en) {
      case 'voltar': parar(); history.length > 1 ? history.back() : irPara('painel'); break;
      case 'play': E.tocando ? parar() : tocar(); break;
      case 'q-': parar(); ir(E.t - 1 / E.c.fps); break;
      case 'q+': parar(); ir(E.t + 1 / E.c.fps); break;
      case 'recarregar': parar(); E.pronto = false; document.getElementById('enEstado').textContent = 'recarregando…'; E.fr.src = E.fr.src; break;
      case 'marca-de': E.de = E.t; if (E.ate <= E.de) E.ate = Math.min(E.c.dur, E.de + 1); lado(); pintarCache(); break;
      case 'marca-ate': E.ate = E.t; if (E.ate <= E.de) E.de = Math.max(0, E.ate - 1); lado(); pintarCache(); break;
      case 'ver-trecho': ir(E.de); tocar(); { const fim = E.ate; const vigia = () => { if (!E?.tocando) return; if (E.t >= fim) { parar(); return; } setTimeout(vigia, 50); }; vigia(); } break;
      case 'trecho': iniciarJob({ de: E.de, ate: E.ate, montar: true }); break;
      case 'montar': iniciarJob({ de: 0, ate: 0, montar: true }); break;
      case 'tudo': iniciarJob({ tudo: true, montar: true }); break;
      case 'cancelar': await fetch('/api/ensaio/cancelar/' + E.job.id); break;
      case 'aplicar': {
        const vals = {};
        E.dom.querySelectorAll('[data-ctl]').forEach((x) => { vals[x.dataset.ctl] = x.type === 'checkbox' ? x.checked : x.type === 'number' ? +x.value : x.value; });
        const r = await fetch('/api/ensaio/config', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ projeto: E.projeto, config: { controles: vals } }) });
        if (r.ok) { E.c = await r.json(); E.pronto = false; E.fr.src = E.fr.src; toast('Controles aplicados: veja no ensaio e renderize o trecho'); }
        break;
      }
      case 'salvar-cfg': {
        const cfg = {};
        E.dom.querySelectorAll('[data-cfg]').forEach((x) => { cfg[x.dataset.cfg] = x.type === 'number' ? +x.value : x.value; });
        const r = await fetch('/api/ensaio/config', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ projeto: E.projeto, config: cfg }) });
        if (r.ok) { toast('Configuração salva em estudio.json'); await atualizarEstado(); }
        break;
      }
    }
  });
  document.addEventListener('input', (e) => {
    if (!E) return;
    const el = e.target.closest('#enLado [data-tr]'); if (!el) return;
    E[el.dataset.tr] = Math.max(0, Math.min(E.c.dur || 9999, +el.value || 0));
    pintarCache();
  });
  document.addEventListener('keydown', (e) => {
    if (!E || S.view !== 'ensaio' || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
    if (e.key === ' ') { e.preventDefault(); E.tocando ? parar() : tocar(); }
    else if (e.key === ',') { parar(); ir(E.t - 1 / E.c.fps); }
    else if (e.key === '.') { parar(); ir(E.t + 1 / E.c.fps); }
    else if (e.key === 'i' || e.key === 'I') { E.de = E.t; lado(); pintarCache(); }
    else if (e.key === 'o' || e.key === 'O') { E.ate = E.t; lado(); pintarCache(); }
  });

  return { montar, desmontar };
})();
