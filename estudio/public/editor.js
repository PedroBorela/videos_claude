// Timeline de adições simples sobre um vídeo pronto: corte (entrada/saída), textos, imagens, sons e notas para o Claude.
// A prévia desenha as camadas num canvas por cima do vídeo; a exportação manda essas mesmas camadas em PNG
// para o servidor, que monta o MP4 com ffmpeg (H.264 yuv420p CRF 16, -14 LUFS).
'use strict';

window.Editor = (() => {
  let E = null;
  const FONTES = ['Bahnschrift', 'Segoe UI', 'Georgia', 'Consolas', 'Impact', 'Arial Black'];
  const TRILHAS = [['camada', 'Texto e imagem'], ['som', 'Som'], ['nota', 'Notas para o Claude']];
  const LW = 120; // largura do rótulo das trilhas

  const uid = () => Math.random().toString(36).slice(2, 9);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const r2 = (v) => Math.round(v * 100) / 100;

  // ── montar / desmontar ──────────────────────────────────────────────────
  let carregando = null;
  async function montar(root, video) {
    if (E && E.video === video && root.contains(E.dom)) return;
    if (carregando === video) return;
    desmontar();
    carregando = video;
    topo('Timeline', 'adições simples sobre um vídeo pronto');
    if (!video) { root.innerHTML = '<div class="empty">Abra um vídeo pela peça ou pelo visualizador (botão Timeline).</div>'; return; }
    const a = C.assets.find((x) => x.path === video) || { path: video, name: video.split('/').pop(), kind: 'video' };
    const projeto = video.split('/')[0];
    root.innerHTML = '<div class="empty">Carregando a timeline…</div>';
    const [ed, beats] = await Promise.all([
      fetch('/api/edicao?video=' + encodeURIComponent(video)).then((r) => r.json()),
      fetch(`/api/beats?projeto=${encodeURIComponent(projeto)}&dur=${Math.ceil(a.dur || 120)}`).then((r) => r.json()),
    ]);
    carregando = null;
    if (S.view !== 'editor' || S.param !== video) return;
    E = {
      video, a, projeto, beats, root,
      ed: ed || { entrada: 0, saida: a.dur || 0, volume: 1, itens: [] },
      sel: null, hist: [], futuro: [], zoom: 1, snap: true, imgs: {}, bufs: {}, ultimoT: 0, salvarT: null, tocando: false,
    };
    E.ed.itens ||= [];
    desenharEstrutura();
  }

  function desmontar() {
    if (!E) return;
    cancelAnimationFrame(E.raf);
    E.v?.pause();
    window.removeEventListener('resize', E.onResize);
    E = null;
  }

  // ── estrutura ───────────────────────────────────────────────────────────
  function desenharEstrutura() {
    const a = E.a, W = a.w || 1080, H = a.h || 1920;
    E.root.innerHTML = `
    <div class="ed">
      <header class="ed-top">
        <button class="btn sm ghost" data-e="voltar">← Voltar</button>
        <div class="ed-nome"><b>${esc(a.name)}</b><small>${esc(a.path)} · ${W}×${H}${a.fps ? ' · ' + a.fps + ' fps' : ''}</small></div>
        <span class="ed-salvo" id="edSalvo">salvo</span>
        <button class="btn sm ghost" data-e="desfazer" title="Ctrl+Z">Desfazer</button>
        <button class="btn sm ghost" data-e="refazer" title="Ctrl+Shift+Z">Refazer</button>
        ${byId[E.projeto]?.filme ? '<button class="btn sm ghost" data-e="ensaio" title="Prévia ao vivo do código e render só do trecho mudado">Ensaio</button>' : ''}
        <button class="btn sm ghost nota" data-e="notas" id="edNotas" title="Gera um NOTAS.md com as notas de alteração para o Claude">Notas p/ o Claude</button>
        <button class="btn sm primary" data-e="exportar" id="edExp">Exportar MP4</button>
      </header>
      <div class="ed-mid">
        <div class="ed-preview">
          <div class="ed-frame" id="edFrame" style="aspect-ratio:${W}/${H}">
            <video id="edV" preload="auto" playsinline src="${f(a.path)}"></video>
            <canvas id="edC" width="${W}" height="${H}"></canvas>
            <div class="ed-nota" id="edNota" hidden></div>
          </div>
          <div class="ed-play">
            <button class="btn sm" data-e="play" id="edPlay">▶</button>
            <button class="btn sm ghost" data-e="q-" title=",">‹|</button><button class="btn sm ghost" data-e="q+" title=".">|›</button>
            <span class="v-time" id="edT">0:00.00</span>
            <span class="grow"></span>
            <button class="btn sm ghost ${E.snap ? 'on' : ''}" data-e="snap" id="edSnap" title="Grudar no beat e nas bordas">ímã${E.beats.length ? ' · beat' : ''}</button>
            <button class="btn sm ghost" data-e="zoom-">−</button><button class="btn sm ghost" data-e="zoom+">+</button>
          </div>
        </div>
        <aside class="ed-props" id="edProps"></aside>
      </div>
      <div class="ed-tl" id="edTL"></div>
    </div>`;
    E.dom = E.root.querySelector('.ed');
    E.v = document.getElementById('edV');
    E.c = document.getElementById('edC');
    E.g = E.c.getContext('2d');
    E.v.addEventListener('loadedmetadata', () => {
      if (!E) return;
      E.dur = E.v.duration;
      if (!E.ed.saida || E.ed.saida > E.dur) E.ed.saida = E.dur;
      E.v.currentTime = E.ed.entrada || 0;
      E.v.volume = clamp(E.ed.volume ?? 1, 0, 1);
      desenharTimeline(); miniaturas();
    });
    E.v.addEventListener('play', () => { document.getElementById('edPlay').textContent = '❚❚'; E.tocando = true; E.ultimoT = E.v.currentTime; });
    E.v.addEventListener('pause', () => { const b = document.getElementById('edPlay'); if (b) b.textContent = '▶'; if (E) E.tocando = false; });
    E.c.addEventListener('pointerdown', arrastarNoPreview);
    E.onResize = () => desenharTimeline();
    window.addEventListener('resize', E.onResize);
    props();
    E.dur = a.dur || 0;
    if (E.dur) desenharTimeline();
    loop();
  }

  // ── desenho das camadas (prévia e exportação usam a mesma função) ───────
  function imagem(path) {
    if (!E.imgs[path]) { const im = new Image(); im.src = f(path); im.onload = () => {}; E.imgs[path] = im; }
    return E.imgs[path];
  }
  function desenharCamada(g, it, W, H, alpha = 1) {
    g.save();
    g.globalAlpha = alpha;
    let box;
    if (it.tipo === 'texto') {
      const px = Math.round((it.tam / 100) * H);
      g.font = `${it.peso || 700} ${px}px "${it.fonte || 'Bahnschrift'}"`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      const linhas = String(it.texto || '').split('\n');
      const lh = px * 1.15, larg = Math.max(...linhas.map((l) => g.measureText(l).width), 1);
      const pad = px * 0.35, cx = it.x * W, cy = it.y * H, alt = lh * linhas.length;
      box = { x: cx - larg / 2 - pad, y: cy - alt / 2 - pad, w: larg + pad * 2, h: alt + pad * 2 };
      if (it.fundo === 'caixa') { g.fillStyle = it.corFundo || '#000'; g.beginPath(); g.roundRect(box.x, box.y, box.w, box.h, px * 0.12); g.fill(); }
      g.fillStyle = it.cor || '#fff';
      linhas.forEach((l, k) => g.fillText(l, cx, cy - alt / 2 + lh * (k + 0.5)));
    } else if (it.tipo === 'imagem') {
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
  const ehCamada = (it) => it.tipo === 'texto' || it.tipo === 'imagem';
  function alphaEm(it, t) {
    if (!it.fade) return 1;
    const fd = Math.min(0.3, (it.fim - it.ini) / 3);
    return clamp(Math.min((t - it.ini) / fd, (it.fim - t) / fd), 0, 1);
  }

  function pintar(t) {
    const W = E.c.width, H = E.c.height;
    E.g.clearRect(0, 0, W, H);
    E.boxes = {};
    for (const it of E.ed.itens) {
      if (!ehCamada(it) || t < it.ini || t > it.fim) continue;
      const b = desenharCamada(E.g, it, W, H, alphaEm(it, t));
      if (b) E.boxes[it.id] = b;
    }
    const s = E.ed.itens.find((x) => x.id === E.sel);
    if (s && E.boxes[s.id]) {
      const b = E.boxes[s.id];
      E.g.save(); E.g.setLineDash([W * 0.012, W * 0.008]); E.g.lineWidth = W * 0.003;
      E.g.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--accent');
      E.g.strokeRect(b.x, b.y, b.w, b.h); E.g.restore();
    }
    const nota = E.ed.itens.find((x) => x.tipo === 'nota' && t >= x.ini && t <= x.fim);
    const n = document.getElementById('edNota');
    if (n) { n.hidden = !nota; if (nota) n.textContent = '✎ ' + nota.texto; }
  }

  // ── laço de prévia ──────────────────────────────────────────────────────
  function loop() {
    if (!E) return;
    const v = E.v, t = v.currentTime;
    if (E.tocando) {
      if (t >= E.ed.saida - 0.02) { v.currentTime = E.ed.entrada; E.ultimoT = E.ed.entrada; }
      else {
        for (const it of E.ed.itens) if (it.tipo === 'som' && it.ini > E.ultimoT && it.ini <= t) tocarSom(it);
        E.ultimoT = t;
      }
    }
    pintar(t);
    const ph = document.getElementById('edPH');
    if (ph) ph.style.left = `${LW + t * E.pps}px`;
    const tl = document.getElementById('edT');
    if (tl) tl.textContent = `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`;
    E.raf = requestAnimationFrame(loop);
  }

  async function buffer(path) {
    E.ac ||= new AudioContext();
    if (!E.bufs[path]) E.bufs[path] = fetch(f(path)).then((r) => r.arrayBuffer()).then((b) => E.ac.decodeAudioData(b)).catch(() => null);
    return E.bufs[path];
  }
  async function tocarSom(it, sozinho = false) {
    const b = await buffer(it.arquivo);
    if (!b || !E) return;
    const src = E.ac.createBufferSource(), g = E.ac.createGain();
    g.gain.value = it.volume ?? 1;
    src.buffer = b; src.connect(g).connect(E.ac.destination);
    src.start(0, sozinho ? 0 : Math.max(0, E.v.currentTime - it.ini));
  }

  // ── timeline ────────────────────────────────────────────────────────────
  function faixas() {
    // distribui itens que se sobrepõem em sub-faixas
    const out = {};
    for (const [tr] of TRILHAS) {
      const itens = E.ed.itens.filter((x) => (tr === 'camada' ? ehCamada(x) : x.tipo === tr)).sort((a, b) => a.ini - b.ini);
      const fins = [];
      for (const it of itens) {
        let k = fins.findIndex((fim) => fim <= it.ini + 0.001);
        if (k < 0) { k = fins.length; fins.push(0); }
        fins[k] = fimDe(it); it._lane = k;
      }
      out[tr] = { itens, lanes: Math.max(1, fins.length) };
    }
    return out;
  }
  const fimDe = (it) => (it.tipo === 'som' ? it.ini + (it.dur || 1) : it.fim);

  function desenharTimeline() {
    const tl = document.getElementById('edTL');
    if (!tl || !E.dur) return;
    const larg = tl.clientWidth - LW - 20;
    E.pps = (larg / E.dur) * E.zoom;
    const total = LW + E.dur * E.pps + 20;
    const fx = faixas();
    const x = (t) => LW + t * E.pps;
    let regua = '';
    const passo = E.pps > 120 ? 0.5 : E.pps > 40 ? 1 : E.pps > 15 ? 2 : 5;
    for (let t = 0; t <= E.dur + 0.001; t += passo) regua += `<span class="tick ${t % (passo * 2) === 0 ? 'big' : ''}" style="left:${x(t)}px">${Number.isInteger(t) ? fDur(t) : ''}</span>`;
    const batidas = E.beats.filter((b) => b <= E.dur).map((b) => `<i class="beat" style="left:${x(b)}px"></i>`).join('');
    const bloco = (it) => {
      const ini = it.ini, fim = fimDe(it);
      const rot = it.tipo === 'texto' ? (it.texto || '').split('\n')[0] : it.tipo === 'imagem' ? it.arquivo.split('/').pop() : it.tipo === 'som' ? it.nome || it.arquivo.split('/').pop() : it.texto;
      return `<div class="blk-it ${it.tipo} ${E.sel === it.id ? 'on' : ''}" data-it="${it.id}" style="left:${x(ini)}px;width:${Math.max(6, (fim - ini) * E.pps)}px;top:${6 + it._lane * 30}px">
        ${it.tipo !== 'som' ? '<b class="h l"></b>' : ''}<span>${esc(rot || it.tipo)}</span>${it.tipo !== 'som' ? '<b class="h r"></b>' : ''}</div>`;
    };
    tl.innerHTML = `
      <div class="tl-in" style="width:${total}px">
        <div class="tl-regua" data-regua>${regua}${batidas}</div>
        <div class="tl-row video"><span class="tl-lbl">Vídeo</span>
          <div class="tl-thumbs" id="edThumbs" style="left:${LW}px;width:${E.dur * E.pps}px"></div>
          <div class="tl-fora" style="left:${LW}px;width:${E.ed.entrada * E.pps}px"></div>
          <div class="tl-fora" style="left:${x(E.ed.saida)}px;width:${(E.dur - E.ed.saida) * E.pps}px"></div>
          <div class="tl-corte" data-corte="entrada" style="left:${x(E.ed.entrada)}px" title="Entrada"></div>
          <div class="tl-corte" data-corte="saida" style="left:${x(E.ed.saida)}px" title="Saída"></div>
        </div>
        ${TRILHAS.map(([tr, nome]) => `<div class="tl-row" data-trilha="${tr}" style="height:${fx[tr].lanes * 30 + 12}px"><span class="tl-lbl">${nome}</span>${fx[tr].itens.map(bloco).join('')}</div>`).join('')}
        <div class="tl-ph" id="edPH" style="left:${x(E.v.currentTime)}px"></div>
      </div>`;
    if (E.thumbs) document.getElementById('edThumbs').style.backgroundImage = E.thumbs;
    tl.onpointerdown = ponteiroTimeline;
  }

  async function miniaturas() {
    const v = document.createElement('video');
    v.src = f(E.video); v.muted = true; v.preload = 'auto';
    await new Promise((ok) => v.addEventListener('loadeddata', ok, { once: true }));
    const n = 14, cw = 96, ch = Math.round(cw * (v.videoHeight / v.videoWidth));
    const cv = document.createElement('canvas'); cv.width = cw * n; cv.height = ch;
    const g = cv.getContext('2d');
    for (let k = 0; k < n; k++) {
      if (!E) return;
      v.currentTime = ((k + 0.5) / n) * v.duration;
      await new Promise((ok) => v.addEventListener('seeked', ok, { once: true }));
      g.drawImage(v, k * cw, 0, cw, ch);
    }
    if (!E) return;
    E.thumbs = `url(${cv.toDataURL('image/jpeg', 0.7)})`;
    const el = document.getElementById('edThumbs'); if (el) el.style.backgroundImage = E.thumbs;
  }

  function grudar(t, ignorar) {
    if (!E.snap) return t;
    const lim = 8 / E.pps;
    const alvos = [...E.beats, E.v.currentTime, E.ed.entrada, E.ed.saida, 0, E.dur];
    for (const it of E.ed.itens) if (it.id !== ignorar) alvos.push(it.ini, fimDe(it));
    let melhor = t, d = lim;
    for (const a of alvos) if (Math.abs(a - t) < d) { d = Math.abs(a - t); melhor = a; }
    return melhor;
  }

  function ponteiroTimeline(e) {
    const tl = document.getElementById('edTL');
    const rect = tl.querySelector('.tl-in').getBoundingClientRect();
    const tDe = (cx) => clamp((cx - rect.left - LW) / E.pps, 0, E.dur);
    const alvo = e.target;
    const blocoEl = alvo.closest('.blk-it');
    const corte = alvo.closest('[data-corte]');
    if (blocoEl) {
      const it = E.ed.itens.find((x) => x.id === blocoEl.dataset.it);
      selecionarItem(it.id);
      if (it.tipo === 'som') { /* som não tem alça de fim */ }
      const modo = alvo.classList.contains('l') ? 'l' : alvo.classList.contains('r') ? 'r' : 'm';
      const t0 = tDe(e.clientX), ini0 = it.ini, fim0 = it.fim;
      commit();
      arrastar(e, (cx) => {
        const dt = tDe(cx) - t0;
        if (modo === 'm') {
          const len = fimDe(it) - it.ini;
          let ni = grudar(ini0 + dt, it.id);
          if (it.tipo === 'som' && E.snap) { const hit = (C.sons.find((s) => s.path === it.arquivo)?.hit) || 0; ni = grudar(ini0 + dt + hit, it.id) - hit; }
          ni = clamp(ni, 0, E.dur - 0.05);
          it.ini = r2(ni); if (it.tipo !== 'som') it.fim = r2(Math.min(E.dur, ni + len));
        } else if (modo === 'l') it.ini = r2(clamp(grudar(ini0 + dt, it.id), 0, it.fim - 0.1));
        else it.fim = r2(clamp(grudar(fim0 + dt, it.id), it.ini + 0.1, E.dur));
        desenharTimeline(); props();
      }, salvarLogo);
      return;
    }
    if (corte) {
      const k = corte.dataset.corte;
      commit();
      arrastar(e, (cx) => {
        const t = grudar(tDe(cx));
        if (k === 'entrada') E.ed.entrada = r2(clamp(t, 0, E.ed.saida - 0.2));
        else E.ed.saida = r2(clamp(t, E.ed.entrada + 0.2, E.dur));
        E.v.currentTime = E.ed[k];
        desenharTimeline(); props();
      }, salvarLogo);
      return;
    }
    // régua ou área vazia: posiciona a agulha e arrasta
    if (!alvo.closest('.tl-lbl')) {
      if (!alvo.closest('[data-regua]')) selecionarItem(null);
      E.v.currentTime = tDe(e.clientX);
      arrastar(e, (cx) => { E.v.currentTime = tDe(cx); });
    }
  }

  function arrastar(e, mover, fim) {
    e.preventDefault();
    const mv = (ev) => mover(ev.clientX, ev.clientY);
    const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); fim?.(); };
    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', up);
  }

  // arrastar texto/imagem direto na prévia
  function arrastarNoPreview(e) {
    const r = E.c.getBoundingClientRect();
    const sx = E.c.width / r.width, sy = E.c.height / r.height;
    const px = (e.clientX - r.left) * sx, py = (e.clientY - r.top) * sy;
    const hit = Object.entries(E.boxes || {}).reverse().find(([, b]) => px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h);
    if (!hit) { selecionarItem(null); return; }
    const it = E.ed.itens.find((x) => x.id === hit[0]);
    selecionarItem(it.id);
    const x0 = it.x, y0 = it.y;
    commit();
    arrastar(e, (cx, cy) => {
      it.x = r2(clamp(x0 + ((cx - e.clientX) * sx) / E.c.width, 0, 1) * 100) / 100;
      it.y = r2(clamp(y0 + ((cy - e.clientY) * sy) / E.c.height, 0, 1) * 100) / 100;
      // ímã no centro e nos terços
      if (E.snap) for (const g of [0.5, 1 / 3, 2 / 3]) { if (Math.abs(it.x - g) < 0.015) it.x = g; if (Math.abs(it.y - g) < 0.015) it.y = g; }
      props();
    }, salvarLogo);
  }

  // ── itens ───────────────────────────────────────────────────────────────
  const corAmb = () => C.ambientes[byId[E.projeto]?.ambiente]?.cor || '#8fc27a';
  function novo(tipo, extra = {}) {
    const t = r2(E.v.currentTime);
    const base = { id: uid(), tipo, ini: t };
    const it = {
      texto: { ...base, fim: r2(Math.min(E.dur, t + 2)), texto: 'Texto', fonte: 'Bahnschrift', peso: 700, tam: 6, cor: '#ffffff', fundo: 'nenhum', corFundo: '#000000', x: 0.5, y: 0.75, fade: false },
      imagem: { ...base, fim: r2(Math.min(E.dur, t + 2)), arquivo: '', larg: 0.4, x: 0.5, y: 0.5, fade: false },
      som: { ...base, arquivo: '', nome: '', volume: 0.8, dur: 1 },
      nota: { ...base, fim: r2(Math.min(E.dur, t + 1.5)), texto: 'o que mudar aqui…' },
    }[tipo];
    Object.assign(it, extra);
    commit();
    E.ed.itens.push(it);
    selecionarItem(it.id);
    salvarLogo();
    return it;
  }
  function selecionarItem(id) { E.sel = id; desenharTimeline(); props(); }
  function remover() { if (!E.sel) return; commit(); E.ed.itens = E.ed.itens.filter((x) => x.id !== E.sel); E.sel = null; desenharTimeline(); props(); salvarLogo(); }
  function duplicar() {
    const it = E.ed.itens.find((x) => x.id === E.sel); if (!it) return;
    commit();
    const len = fimDe(it) - it.ini;
    const c = { ...JSON.parse(JSON.stringify(it)), id: uid(), ini: r2(Math.min(E.dur - 0.1, fimDe(it))) };
    if (c.tipo !== 'som') c.fim = r2(Math.min(E.dur, c.ini + len));
    E.ed.itens.push(c); selecionarItem(c.id); salvarLogo();
  }

  // ── histórico e salvamento ──────────────────────────────────────────────
  const snap = () => JSON.stringify(E.ed);
  function commit() { E.hist.push(snap()); if (E.hist.length > 100) E.hist.shift(); E.futuro = []; }
  function desfazer() { if (!E.hist.length) return; E.futuro.push(snap()); E.ed = JSON.parse(E.hist.pop()); depoisDeHistorico(); }
  function refazer() { if (!E.futuro.length) return; E.hist.push(snap()); E.ed = JSON.parse(E.futuro.pop()); depoisDeHistorico(); }
  function depoisDeHistorico() { if (!E.ed.itens.some((x) => x.id === E.sel)) E.sel = null; desenharTimeline(); props(); salvarLogo(); }

  function salvarLogo() {
    const s = document.getElementById('edSalvo'); if (s) { s.textContent = 'salvando…'; s.classList.add('pend'); }
    clearTimeout(E.salvarT);
    E.salvarT = setTimeout(async () => {
      if (!E) return;
      const r = await fetch('/api/edicao', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ video: E.video, edicao: E.ed }) });
      const el = document.getElementById('edSalvo');
      if (el) { el.textContent = r.ok ? 'salvo' : 'erro ao salvar'; el.classList.remove('pend'); }
    }, 500);
  }

  // ── painel de propriedades ──────────────────────────────────────────────
  function campoNum(k, v, rot, passo = 0.01, min = 0, max = 9999) {
    return `<label><span class="lbl">${rot}</span><input type="number" data-k="${k}" value="${v}" step="${passo}" min="${min}" max="${max}"></label>`;
  }
  function props() {
    const el = document.getElementById('edProps');
    if (!el || !E) return;
    contarNotas();
    const it = E.ed.itens.find((x) => x.id === E.sel);
    const imgs = C.assets.filter((x) => x.projeto === E.projeto && ['imagem', 'vetor'].includes(x.kind)).slice(0, 300);
    const sons = [...C.sons.map((s) => ({ path: s.path, nome: s.nome, dur: s.dur, hit: s.hit })),
      ...C.assets.filter((x) => x.projeto === E.projeto && x.kind === 'audio').map((x) => ({ path: x.path, nome: x.name, dur: x.dur }))];
    if (!it) {
      const notas = E.ed.itens.filter((x) => x.tipo === 'nota').sort((a, b) => a.ini - b.ini);
      el.innerHTML = `
        <h4 class="lbl">Adicionar na agulha</h4>
        <div class="ed-add">
          <button class="btn" data-e="add-texto">+ Texto</button><button class="btn" data-e="add-imagem">+ Imagem</button>
          <button class="btn" data-e="add-som">+ Som</button><button class="btn nota" data-e="add-nota">+ Nota p/ o Claude</button>
        </div>
        <div class="ei-claude">
          <h4 class="lbl">Notas de alteração (${notas.length})</h4>
          ${notas.length ? `<ol>${notas.map((n) => `<li><button class="ed-nota-ir" data-pega="${n.id}"><b>${fDur(n.ini)}</b> ${esc(n.texto || '(sem texto)')}</button></li>`).join('')}</ol>
            <div class="btns"><button class="btn sm primary" data-e="notas">Exportar notas</button>${E.notasArq ? `<button class="btn sm ghost" data-e="ver-notas">Ver NOTAS.md</button>` : ''}</div>
            ${E.notasArq ? `<div class="cmd"><code>${esc(pedidoNotas())}</code><button class="btn sm" data-copiar="${esc(pedidoNotas())}">Copiar</button></div>` : ''}`
            : '<p class="ed-dica">Ponha a agulha onde quer mudar algo e clique “+ Nota p/ o Claude”: escreva o que alterar naquele trecho. Depois exporte as notas e me mande.</p>'}
        </div>
        <h4 class="lbl">Corte e volume</h4>
        <div class="form">
          ${campoNum('entrada', E.ed.entrada, 'Entrada (s)')}${campoNum('saida', r2(E.ed.saida), 'Saída (s)')}
          <label class="full"><span class="lbl">Volume do vídeo · ${Math.round((E.ed.volume ?? 1) * 100)}%</span><input type="range" data-k="volume" min="0" max="2" step="0.05" value="${E.ed.volume ?? 1}"></label>
        </div>
        <h4 class="lbl">SFX rápidos <small>(clique ▶ para ouvir, + para pôr na agulha)</small></h4>
        <div class="ed-sfx">${C.sons.slice(0, 40).map((s) => `<div class="sfx"><button class="x" data-ouvir="${esc(s.path)}">▶</button><span>${esc(s.nome)}</span><button class="btn sm ghost" data-addsom="${esc(s.path)}">+</button></div>`).join('')}</div>
        <p class="ed-dica">Arraste blocos para mover, as bordas para esticar. Textos e imagens também se arrastam na prévia. Atalhos: espaço, Delete, Ctrl+D, Ctrl+Z, , e .</p>
        ${E.ed.itens.length ? `<h4 class="lbl">Na timeline (${E.ed.itens.length})</h4><div class="ed-lista">${E.ed.itens.slice().sort((a, b) => a.ini - b.ini).map((x) => `<button data-pega="${x.id}"><i class="${x.tipo}"></i>${fDur(x.ini)} · ${esc(x.tipo === 'som' ? x.nome : x.tipo === 'imagem' ? x.arquivo.split('/').pop() : (x.texto || '').slice(0, 30))}</button>`).join('')}</div>` : ''}`;
      return;
    }
    const tempo = it.tipo === 'som' ? campoNum('ini', it.ini, 'Começa em (s)') : `${campoNum('ini', it.ini, 'Começa (s)')}${campoNum('fim', it.fim, 'Termina (s)')}`;
    const pos = (it.tipo === 'texto' || it.tipo === 'imagem') ? `
      <div class="full pos">${[['topo', 0.5, 0.18], ['centro', 0.5, 0.5], ['terço inf.', 0.5, 0.67], ['base', 0.5, 0.82]].map(([n, x, y]) => `<button class="chip" data-pos="${x},${y}">${n}</button>`).join('')}</div>
      ${campoNum('x', it.x, 'X (0–1)', 0.01, 0, 1)}${campoNum('y', it.y, 'Y (0–1)', 0.01, 0, 1)}
      <label class="full chk"><input type="checkbox" data-k="fade" ${it.fade ? 'checked' : ''}> entra e sai com fade (senão, corte seco)</label>` : '';
    let campos = '';
    if (it.tipo === 'texto') {
      campos = `
        <label class="full"><span class="lbl">Texto</span><textarea data-k="texto" rows="3">${esc(it.texto)}</textarea></label>
        <label><span class="lbl">Fonte</span><select data-k="fonte">${FONTES.map((x) => `<option ${x === it.fonte ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
        <label><span class="lbl">Peso</span><select data-k="peso">${[400, 600, 700, 800].map((x) => `<option ${x == it.peso ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
        <label class="full"><span class="lbl">Tamanho · ${it.tam}% da altura</span><input type="range" data-k="tam" min="1.5" max="20" step="0.25" value="${it.tam}"></label>
        <label><span class="lbl">Cor</span><span class="cores"><input type="color" data-k="cor" value="${it.cor}">${['#ffffff', '#0e0e10', corAmb()].map((c) => `<button class="sw" data-cor="${c}" style="--c:${c}"></button>`).join('')}</span></label>
        <label><span class="lbl">Fundo</span><span class="cores"><select data-k="fundo"><option value="nenhum" ${it.fundo === 'nenhum' ? 'selected' : ''}>nenhum</option><option value="caixa" ${it.fundo === 'caixa' ? 'selected' : ''}>caixa</option></select><input type="color" data-k="corFundo" value="${it.corFundo}"></span></label>`;
    } else if (it.tipo === 'imagem') {
      campos = `
        <label class="full"><span class="lbl">Imagem da peça</span><select data-k="arquivo"><option value="">— escolha —</option>${imgs.map((x) => `<option value="${esc(x.path)}" ${x.path === it.arquivo ? 'selected' : ''}>${esc(x.path.replace(E.projeto + '/', ''))}</option>`).join('')}</select></label>
        <label class="full"><span class="lbl">ou envie uma</span><input type="file" accept="image/*" data-subir-img></label>
        <label class="full"><span class="lbl">Largura · ${Math.round(it.larg * 100)}%</span><input type="range" data-k="larg" min="0.05" max="1" step="0.01" value="${it.larg}"></label>`;
    } else if (it.tipo === 'som') {
      campos = `
        <label class="full"><span class="lbl">Som</span><select data-k="arquivo"><option value="">— escolha —</option>${sons.map((s) => `<option value="${esc(s.path)}" ${s.path === it.arquivo ? 'selected' : ''}>${esc(s.nome)}</option>`).join('')}</select></label>
        <label class="full"><span class="lbl">Volume · ${Math.round((it.volume ?? 1) * 100)}%</span><input type="range" data-k="volume" min="0" max="2" step="0.05" value="${it.volume ?? 1}"></label>
        <div class="full btns"><button class="btn sm" data-e="ouvir-sel">▶ Ouvir</button>${E.beats.length ? '<button class="btn sm" data-e="beat">Hit no beat mais próximo</button>' : ''}</div>`;
    } else {
      campos = `<label class="full"><span class="lbl">Nota para o Claude (não aparece no vídeo)</span><textarea data-k="texto" rows="4">${esc(it.texto)}</textarea></label>`;
    }
    el.innerHTML = `
      <div class="ed-props-h"><h4>${{ texto: 'Texto', imagem: 'Imagem', som: 'Som', nota: 'Nota' }[it.tipo]}</h4>
        <button class="btn sm ghost" data-e="dup">Duplicar</button><button class="btn sm ghost" data-e="del">Excluir</button><button class="x" data-e="fechar-prop">✕</button></div>
      <div class="form">${campos}${tempo}${pos}</div>`;
  }

  function aplicarCampo(k, el) {
    const it = E.ed.itens.find((x) => x.id === E.sel);
    let v = el.type === 'checkbox' ? el.checked : el.type === 'number' || el.type === 'range' ? +el.value : el.value;
    if (!it) {
      if (k === 'entrada') E.ed.entrada = clamp(v, 0, E.ed.saida - 0.2);
      if (k === 'saida') E.ed.saida = clamp(v, E.ed.entrada + 0.2, E.dur);
      if (k === 'volume') { E.ed.volume = v; E.v.volume = clamp(v, 0, 1); }
    } else {
      if (k === 'peso') v = +v;
      it[k] = v;
      if (k === 'arquivo' && it.tipo === 'som') {
        const s = C.sons.find((x) => x.path === v) || C.assets.find((x) => x.path === v);
        it.nome = s?.nome || s?.name || v.split('/').pop(); it.dur = s?.dur || 1;
      }
      if (k === 'ini' && it.tipo !== 'som' && it.fim <= it.ini) it.fim = r2(it.ini + 1);
    }
    desenharTimeline();
    salvarLogo();
  }

  // ── notas de alteração → NOTAS.md (o Claude aplica no código-fonte da peça) ─
  const pedidoNotas = () => `Veja as notas de alteração em ${E.notasArq} e aplique no vídeo ${E.video}`;
  async function exportarNotas() {
    const n = E.ed.itens.filter((x) => x.tipo === 'nota').length;
    if (!n) { toast('Nenhuma nota ainda: ponha a agulha no trecho e clique “+ Nota p/ o Claude”.', 4500); return; }
    clearTimeout(E.salvarT);
    const r = await fetch('/api/notas', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ video: E.video, edicao: E.ed, dur: E.dur }) }).catch(() => null);
    if (!r?.ok) { toast('Não consegui exportar as notas', 5000); return; }
    const j = await r.json();
    E.notasArq = j.arquivo;
    const s = document.getElementById('edSalvo'); if (s) { s.textContent = 'salvo'; s.classList.remove('pend'); }
    props();
    const ok = await copiar(pedidoNotas());
    toast(`${j.notas} nota${j.notas > 1 ? 's' : ''} em ${j.arquivo}${ok ? ' · pedido copiado, é só colar no chat' : ''}`, 5000);
    abrirDoc(j.arquivo);
  }
  function contarNotas() {
    const b = document.getElementById('edNotas'); if (!b || !E) return;
    const n = E.ed.itens.filter((x) => x.tipo === 'nota').length;
    b.textContent = n ? `Notas p/ o Claude (${n})` : 'Notas p/ o Claude';
  }

  // ── exportação ──────────────────────────────────────────────────────────
  async function exportar() {
    const b = document.getElementById('edExp');
    if (b.disabled) return;
    b.disabled = true; b.textContent = 'Preparando…';
    const W = E.c.width, H = E.c.height;
    const camadas = [];
    for (const it of E.ed.itens.filter(ehCamada)) {
      if (it.tipo === 'imagem' && !it.arquivo) continue;
      if (it.tipo === 'imagem') await new Promise((ok) => { const im = imagem(it.arquivo); if (im.complete) ok(); else im.onload = ok; });
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      desenharCamada(cv.getContext('2d'), it, W, H, 1);
      camadas.push({ id: it.id, png: cv.toDataURL('image/png') });
    }
    const r = await fetch('/api/exportar', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ video: E.video, edicao: E.ed, camadas, info: { w: W, h: H, fps: E.a.fps || 30, audio: E.a.audio !== false, dur: E.dur } }) });
    if (!r.ok) { b.disabled = false; b.textContent = 'Exportar MP4'; toast('Erro: ' + (await r.json()).erro); return; }
    const job = await r.json();
    const espiar = async () => {
      const j = await (await fetch('/api/job/' + job.id)).json();
      if (j.estado === 'rodando') { b.textContent = `Exportando ${Math.round(j.progresso * 100)}%`; setTimeout(espiar, 600); return; }
      b.disabled = false; b.textContent = 'Exportar MP4';
      if (j.estado === 'pronto') {
        await carregar();
        toast(`Pronto: ${j.saida}`, 4000);
        const a = C.assets.find((x) => x.path === j.saida);
        if (a) Visualizador.abrir([a], 0);
      } else { toast('A exportação falhou (detalhe no console)', 4000); console.error(j.erro); }
    };
    espiar();
  }

  // ── eventos ─────────────────────────────────────────────────────────────
  document.addEventListener('click', async (e) => {
    if (!E || !e.target.closest('#main .ed')) return;
    const b = e.target.closest('[data-e],[data-pos],[data-cor],[data-ouvir],[data-addsom],[data-pega]');
    if (!b) return;
    const it = E.ed.itens.find((x) => x.id === E.sel);
    if (b.dataset.pos) { commit(); const [x, y] = b.dataset.pos.split(',').map(Number); it.x = x; it.y = y; props(); salvarLogo(); return; }
    if (b.dataset.cor) { commit(); it.cor = b.dataset.cor; props(); salvarLogo(); return; }
    if (b.dataset.ouvir) { tocarSom({ arquivo: b.dataset.ouvir, volume: 1, ini: 0 }, true); return; }
    if (b.dataset.addsom) { const s = C.sons.find((x) => x.path === b.dataset.addsom); novo('som', { arquivo: s.path, nome: s.nome, dur: s.dur }); return; }
    if (b.dataset.pega) { const x = E.ed.itens.find((y) => y.id === b.dataset.pega); E.v.currentTime = x.ini; selecionarItem(x.id); return; }
    switch (b.dataset.e) {
      case 'voltar': history.length > 1 ? history.back() : irPara('painel'); break;
      case 'play': E.ac?.resume(); E.v.paused ? E.v.play() : E.v.pause(); break;
      case 'q-': E.v.pause(); E.v.currentTime = Math.max(0, E.v.currentTime - 1 / (E.a.fps || 30)); break;
      case 'q+': E.v.pause(); E.v.currentTime = Math.min(E.dur, E.v.currentTime + 1 / (E.a.fps || 30)); break;
      case 'snap': E.snap = !E.snap; b.classList.toggle('on', E.snap); break;
      case 'zoom+': E.zoom = Math.min(12, E.zoom * 1.5); desenharTimeline(); break;
      case 'zoom-': E.zoom = Math.max(1, E.zoom / 1.5); desenharTimeline(); break;
      case 'add-texto': novo('texto'); break;
      case 'add-imagem': novo('imagem'); break;
      case 'add-som': novo('som'); break;
      case 'add-nota': novo('nota'); break;
      case 'del': remover(); break;
      case 'dup': duplicar(); break;
      case 'fechar-prop': selecionarItem(null); break;
      case 'desfazer': desfazer(); break;
      case 'refazer': refazer(); break;
      case 'ouvir-sel': if (it?.arquivo) tocarSom(it, true); break;
      case 'beat': {
        const hit = C.sons.find((s) => s.path === it.arquivo)?.hit || 0;
        const alvo = E.beats.reduce((m, bt) => (Math.abs(bt - (it.ini + hit)) < Math.abs(m - (it.ini + hit)) ? bt : m), E.beats[0]);
        commit(); it.ini = r2(Math.max(0, alvo - hit)); desenharTimeline(); props(); salvarLogo(); break;
      }
      case 'exportar': exportar(); break;
      case 'notas': exportarNotas(); break;
      case 'ensaio': irPara('ensaio', { param: E.projeto }); break;
      case 'ver-notas': if (E.notasArq) abrirDoc(E.notasArq); break;
    }
  });

  let editando = false;
  document.addEventListener('focusin', (e) => { if (E && e.target.closest('#edProps [data-k]')) editando = false; });
  document.addEventListener('input', (e) => {
    if (!E) return;
    const el = e.target.closest('#edProps [data-k]');
    if (!el) return;
    if (!editando) { commit(); editando = true; }
    aplicarCampo(el.dataset.k, el);
    if (el.type === 'range') { const l = el.closest('label').querySelector('.lbl'); if (l) l.textContent = l.textContent.replace(/·.*$/, '· ' + (el.dataset.k === 'tam' ? el.value + '% da altura' : Math.round(el.value * 100) + '%')); }
  });
  document.addEventListener('change', async (e) => {
    if (!E) return;
    const el = e.target;
    if (el.matches('#edProps select[data-k], #edProps input[type=checkbox][data-k]')) { editando = false; props(); }
    if (el.matches('[data-subir-img]') && el.files[0]) {
      const file = el.files[0];
      const q = new URLSearchParams({ projeto: E.projeto, destino: 'assets', nome: file.name, nota: 'imagem adicionada na timeline' });
      const r = await fetch('/api/upload?' + q, { method: 'POST', body: file });
      if (r.ok) { const item = await r.json(); await carregar(); const it = E.ed.itens.find((x) => x.id === E.sel); commit(); it.arquivo = item.arquivo; props(); desenharTimeline(); salvarLogo(); toast('Imagem enviada para ' + item.arquivo); }
    }
  });

  document.addEventListener('keydown', (e) => {
    if (!E || !document.getElementById('viewer').hidden) return;
    const digitando = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    const ctrl = e.ctrlKey || e.metaKey;
    if (ctrl && e.key.toLowerCase() === 'z') { if (digitando) return; e.preventDefault(); e.shiftKey ? refazer() : desfazer(); return; }
    if (digitando) return;
    if (e.key === ' ') { e.preventDefault(); E.ac?.resume(); E.v.paused ? E.v.play() : E.v.pause(); }
    else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); remover(); }
    else if (ctrl && e.key.toLowerCase() === 'd') { e.preventDefault(); duplicar(); }
    else if (e.key === ',') { E.v.pause(); E.v.currentTime = Math.max(0, E.v.currentTime - 1 / (E.a.fps || 30)); }
    else if (e.key === '.') { E.v.pause(); E.v.currentTime = Math.min(E.dur, E.v.currentTime + 1 / (E.a.fps || 30)); }
    else if (e.key === 'Escape') selecionarItem(null);
  });

  return { montar, desmontar };
})();
