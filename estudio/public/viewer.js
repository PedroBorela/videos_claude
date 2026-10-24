// Visualizador integrado: abre vídeo, imagem, sequência de frames, áudio, fonte ou documento em tela cheia
// dentro do Estúdio. ← → troca de item, , . anda um quadro, espaço toca/pausa, Esc fecha.
'use strict';

window.Visualizador = (() => {
  let lista = [], i = 0, seq = null, seqT = null, ondas = null;
  const el = () => document.getElementById('viewer');

  function abrir(l, idx = 0) {
    lista = l; i = idx;
    el().hidden = false;
    document.body.classList.add('com-viewer');
    mostrar();
  }
  function fechar() {
    pararSeq();
    el().querySelectorAll('video,audio').forEach((m) => m.pause());
    el().hidden = true; el().innerHTML = '';
    document.body.classList.remove('com-viewer');
  }
  const atual = () => lista[i];

  function mostrar() {
    pararSeq();
    const a = atual();
    const k = a.kind;
    const peca = byId[a.projeto];
    el().innerHTML = `
      <div class="v-top">
        <span class="v-count">${i + 1} / ${lista.length}</span>
        <div class="v-name"><b>${esc(a.name || a.path.split('/').pop())}</b><small>${esc(a.path)}</small></div>
        ${k === 'video' ? `<button class="btn sm" data-v="editar">${ico('timeline')}Timeline</button>` : ''}
        ${(k === 'imagem' || k === 'vetor') && !a.path.startsWith('@') && !a.path.startsWith('.lixeira') ? `<button class="btn sm" data-v="editar-img">${ico('efeitos')}Editar imagem</button>` : ''}
        <button class="btn sm ghost" data-v="info">Info</button>
        <button class="btn sm ghost" data-v="explorer">Explorer</button>
        ${a.path && !a.path.startsWith('@') && !a.path.startsWith('.lixeira') ? `<button class="btn sm ghost perigo-txt" data-v="excluir" title="Mover para a lixeira (Delete)">${ico('lixeira')}Excluir</button>` : ''}
        <button class="x" data-v="fechar" title="Fechar (Esc)">✕</button>
      </div>
      <div class="v-body">
        <button class="v-nav prev" data-v="prev" ${lista.length < 2 ? 'hidden' : ''}>‹</button>
        <div class="v-stage" id="vStage">${palcoGrande(a)}</div>
        <button class="v-nav next" data-v="next" ${lista.length < 2 ? 'hidden' : ''}>›</button>
        <aside class="v-info" ${lembrar('vinfo', true) ? '' : 'hidden'}>
          <dl class="facts">
            <dt>tipo</dt><dd>${esc({ video: 'vídeo', imagem: 'imagem', sequencia: 'sequência de frames', vetor: 'vetor', audio: 'áudio', doc: 'documento', fonte: 'fonte' }[k] || k)}</dd>
            ${a.w ? `<dt>resolução</dt><dd>${a.w}×${a.h}</dd>` : ''}
            ${a.fps ? `<dt>fps</dt><dd>${a.fps}</dd>` : ''}
            ${a.dur ? `<dt>duração</dt><dd>${fDur(a.dur)} (${a.dur.toFixed(2)} s)</dd>` : ''}
            ${a.count ? `<dt>frames</dt><dd>${a.count}</dd>` : ''}
            ${a.size ? `<dt>tamanho</dt><dd>${fTam(a.size)}</dd>` : ''}
            ${a.mtime ? `<dt>modificado</dt><dd>${new Date(a.mtime).toLocaleString('pt-BR')}</dd>` : ''}
            ${peca ? `<dt>peça</dt><dd>${esc(peca.titulo)}</dd>` : ''}
          </dl>
          <p class="v-dicas">Atalhos: <kbd>←</kbd><kbd>→</kbd> item · <kbd>espaço</kbd> tocar · <kbd>,</kbd><kbd>.</kbd> quadro · <kbd>F</kbd> tela cheia · <kbd>Esc</kbd> fechar</p>
        </aside>
      </div>
      ${controles(a)}
      ${lista.length > 1 ? `<div class="v-strip">${lista.map((x, j) => `<button class="${j === i ? 'on' : ''}" data-ir="${j}" title="${esc(x.name || x.path)}">${miniatura(x)}</button>`).join('')}</div>` : ''}`;
    el().querySelector('.v-strip button.on')?.scrollIntoView({ inline: 'center', block: 'nearest' });
    ligar(a);
  }

  function miniatura(x) {
    if (x.kind === 'video') return `<video muted preload="metadata" src="${f(x.path)}#t=0.6"></video>`;
    if (['imagem', 'vetor', 'sequencia'].includes(x.kind)) return `<img loading="lazy" src="${f(x.path)}" alt="">`;
    return `<span>${esc((x.ext || x.kind || '').toUpperCase())}</span>`;
  }

  function palcoGrande(a) {
    switch (a.kind) {
      case 'video': return `<video id="vMedia" preload="auto" playsinline src="${f(a.path)}"></video>`;
      case 'imagem': case 'vetor': return `<img id="vImg" class="fit" src="${f(a.path)}" alt="">`;
      case 'sequencia': return `<img id="vImg" class="fit" src="${f(a.first || a.path)}" alt="">`;
      case 'audio': return `<div class="v-audio"><canvas id="vOnda" width="1600" height="320"></canvas><audio id="vMedia" src="${f(a.path)}"></audio></div>`;
      case 'fonte': return `<div class="fontspec grande" style="font-family:'${fonteFam(a)}'">Aa Bb Cc Dd Ee<br>Ação · ç ã é õ<br>0123456789 !?&amp;</div>`;
      default: return `<div class="md v-doc" id="vDoc">carregando…</div>`;
    }
  }

  function controles(a) {
    if (a.kind === 'video' || a.kind === 'audio' || a.kind === 'sequencia') {
      return `<div class="v-ctrl">
        <button class="btn sm" data-v="play" id="vPlay">▶</button>
        ${a.kind !== 'audio' ? '<button class="btn sm ghost" data-v="quadro-" title="Quadro anterior (,)">‹|</button><button class="btn sm ghost" data-v="quadro+" title="Próximo quadro (.)">|›</button>' : ''}
        <span class="v-time" id="vTime">0:00.00</span>
        <input type="range" id="vScrub" min="0" max="1000" value="0" step="1">
        <span class="v-time" id="vTot"></span>
        ${a.kind !== 'sequencia' ? `<select class="sel" id="vVel">${[0.25, 0.5, 1, 1.5, 2].map((v) => `<option value="${v}" ${v === 1 ? 'selected' : ''}>${v}×</option>`).join('')}</select>` : '<select class="sel" id="vFps"><option>12</option><option selected>24</option><option>30</option></select>'}
        <button class="btn sm ghost on" data-v="loop" id="vLoop" title="Repetir">⟲</button>
        ${a.kind === 'video' ? '<button class="btn sm ghost" data-v="mudo" id="vMudo">som</button><button class="btn sm ghost" data-v="cheia" title="Tela cheia (F)">⤢</button>' : ''}
      </div>`;
    }
    if (a.kind === 'imagem' || a.kind === 'vetor') {
      return `<div class="v-ctrl"><button class="btn sm ghost" data-v="zoom" id="vZoom">Tamanho real</button><span class="v-time" id="vDim"></span></div>`;
    }
    return '';
  }

  const fmt = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`;

  function ligar(a) {
    const scrub = document.getElementById('vScrub');
    if (a.kind === 'video' || a.kind === 'audio') {
      const m = document.getElementById('vMedia');
      m.loop = true;
      const tick = () => {
        if (!m.duration || !m.isConnected) return;
        document.getElementById('vTime').textContent = fmt(m.currentTime);
        scrub.value = Math.round((m.currentTime / m.duration) * 1000);
        desenharOnda(m);
      };
      m.addEventListener('loadedmetadata', () => { if (!m.isConnected) return; document.getElementById('vTot').textContent = fmt(m.duration); tick(); });
      m.addEventListener('timeupdate', tick);
      m.addEventListener('seeked', tick);
      m.addEventListener('play', () => { if (!m.isConnected) return; document.getElementById('vPlay').textContent = '❚❚'; loopOnda(m); });
      m.addEventListener('pause', () => { const b = document.getElementById('vPlay'); if (b && m.isConnected) b.textContent = '▶'; });
      scrub.addEventListener('input', () => { if (m.duration) m.currentTime = (scrub.value / 1000) * m.duration; });
      document.getElementById('vVel').addEventListener('change', (e) => { m.playbackRate = +e.target.value; });
      if (a.kind === 'video') m.addEventListener('click', () => (m.paused ? m.play() : m.pause()));
      if (a.kind === 'audio') prepararOnda(a, m);
      m.play().catch(() => {});
    }
    if (a.kind === 'sequencia') {
      fetch('/api/lista?dir=' + encodeURIComponent(a.dir)).then((r) => r.json()).then((fr) => {
        seq = { frames: fr, k: 0 };
        fr.slice(0, 40).forEach((p) => { new Image().src = f(p); });
        document.getElementById('vTot').textContent = `${fr.length} frames`;
        scrub.max = fr.length - 1;
        mostrarFrame(0);
      });
      scrub.addEventListener('input', () => mostrarFrame(+scrub.value));
    }
    if (a.kind === 'imagem' || a.kind === 'vetor') {
      const img = document.getElementById('vImg');
      img.addEventListener('load', () => { const d = document.getElementById('vDim'); if (d) d.textContent = `${img.naturalWidth}×${img.naturalHeight}`; });
      img.addEventListener('click', () => alternarZoom());
    }
    if (!['video', 'audio', 'imagem', 'vetor', 'sequencia', 'fonte'].includes(a.kind)) {
      fetch(f(a.path)).then((r) => r.text()).then((t) => {
        const d = document.getElementById('vDoc');
        if (d) d.innerHTML = /\.md$/i.test(a.path) ? md(t) : `<pre>${esc(t.slice(0, 200000))}</pre>`;
      });
    }
  }

  function mostrarFrame(k) {
    if (!seq?.frames.length) return;
    seq.k = (k + seq.frames.length) % seq.frames.length;
    document.getElementById('vImg').src = f(seq.frames[seq.k]);
    document.getElementById('vScrub').value = seq.k;
    document.getElementById('vTime').textContent = `frame ${seq.k + 1}`;
    const prox = seq.frames[(seq.k + 8) % seq.frames.length];
    new Image().src = f(prox);
  }
  function tocarSeq() {
    if (seqT) { pararSeq(); return; }
    const fps = +document.getElementById('vFps').value || 24;
    document.getElementById('vPlay').textContent = '❚❚';
    seqT = setInterval(() => mostrarFrame(seq.k + 1), 1000 / fps);
  }
  function pararSeq() { clearInterval(seqT); seqT = null; const b = document.getElementById('vPlay'); if (b && atual()?.kind === 'sequencia') b.textContent = '▶'; }

  // forma de onda do áudio
  async function prepararOnda(a, m) {
    try {
      const buf = await (await fetch(f(a.path))).arrayBuffer();
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const dec = await ctx.decodeAudioData(buf);
      const ch = dec.getChannelData(0), N = 800, passo = Math.floor(ch.length / N);
      ondas = new Float32Array(N);
      for (let k = 0; k < N; k++) { let mx = 0; for (let j = 0; j < passo; j += 8) mx = Math.max(mx, Math.abs(ch[k * passo + j])); ondas[k] = mx; }
      ctx.close();
      desenharOnda(m);
      document.getElementById('vOnda').addEventListener('click', (e) => {
        const r = e.target.getBoundingClientRect();
        m.currentTime = ((e.clientX - r.left) / r.width) * m.duration;
      });
    } catch { /* formato não decodificável */ }
  }
  function desenharOnda(m) {
    const c = document.getElementById('vOnda');
    if (!c || !ondas) return;
    const g = c.getContext('2d'), W = c.width, H = c.height, p = m.duration ? m.currentTime / m.duration : 0;
    g.clearRect(0, 0, W, H);
    const cs = getComputedStyle(document.documentElement);
    for (let k = 0; k < ondas.length; k++) {
      const x = (k / ondas.length) * W, h = Math.max(2, ondas[k] * H * 0.95);
      g.fillStyle = k / ondas.length < p ? cs.getPropertyValue('--accent') : cs.getPropertyValue('--line2');
      g.fillRect(x, (H - h) / 2, W / ondas.length - 1, h);
    }
  }
  function loopOnda(m) { if (atual()?.kind !== 'audio' || m.paused) return; desenharOnda(m); requestAnimationFrame(() => loopOnda(m)); }

  function alternarZoom() {
    const img = document.getElementById('vImg');
    if (!img) return;
    img.classList.toggle('fit');
    document.getElementById('vStage').classList.toggle('scroll', !img.classList.contains('fit'));
    const b = document.getElementById('vZoom'); if (b) b.textContent = img.classList.contains('fit') ? 'Tamanho real' : 'Ajustar à tela';
  }

  function quadro(dir) {
    const a = atual();
    if (a.kind === 'sequencia') { pararSeq(); mostrarFrame(seq.k + dir); return; }
    const m = document.getElementById('vMedia');
    if (!m) return;
    m.pause();
    m.currentTime = Math.max(0, Math.min(m.duration, m.currentTime + dir / (a.fps || 30)));
  }

  async function excluirAtual() {
    const a = atual();
    pararSeq();
    el().querySelectorAll('video,audio').forEach((m) => { m.pause(); m.removeAttribute('src'); m.load(); });
    const alvo = a.kind === 'sequencia' ? a.dir : a.path;
    const ok = await excluir(alvo);
    if (!ok) { mostrar(); return; }
    lista.splice(i, 1);
    if (!lista.length) { fechar(); return; }
    el().hidden = false;
    i = Math.min(i, lista.length - 1); mostrar();
  }

  function ir(j) { i = (j + lista.length) % lista.length; mostrar(); }

  document.addEventListener('click', (e) => {
    const b = e.target.closest('#viewer [data-v], #viewer [data-ir]');
    if (!b) return;
    if (b.dataset.ir) return ir(+b.dataset.ir);
    const a = atual(), m = document.getElementById('vMedia');
    switch (b.dataset.v) {
      case 'fechar': fechar(); break;
      case 'prev': ir(i - 1); break;
      case 'next': ir(i + 1); break;
      case 'play': if (a.kind === 'sequencia') tocarSeq(); else if (m) (m.paused ? m.play() : m.pause()); break;
      case 'quadro-': quadro(-1); break;
      case 'quadro+': quadro(1); break;
      case 'loop': if (m) { m.loop = !m.loop; b.classList.toggle('on', m.loop); } break;
      case 'mudo': if (m) { m.muted = !m.muted; b.textContent = m.muted ? 'mudo' : 'som'; } break;
      case 'cheia': document.getElementById('vStage').requestFullscreen?.(); break;
      case 'zoom': alternarZoom(); break;
      case 'info': { const inf = el().querySelector('.v-info'); inf.hidden = !inf.hidden; guardar('vinfo', !inf.hidden); break; }
      case 'excluir': excluirAtual(); break;
      case 'explorer': fetch('/api/abrir', { method: 'POST', body: JSON.stringify({ caminho: a.path }) }); toast('Aberto no Explorer'); break;
      case 'editar': fechar(); irPara('editor', { param: a.path }); break;
      case 'editar-img': fechar(); irPara('imagem', { param: a.path }); break;
    }
  });

  document.addEventListener('keydown', (e) => {
    if (el().hidden || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
    const a = atual(), m = document.getElementById('vMedia');
    const k = e.key;
    if (k === 'Escape') { e.preventDefault(); fechar(); }
    else if (k === 'ArrowRight') { e.preventDefault(); ir(i + 1); }
    else if (k === 'ArrowLeft') { e.preventDefault(); ir(i - 1); }
    else if (k === ' ') { e.preventDefault(); if (a.kind === 'sequencia') tocarSeq(); else if (m) (m.paused ? m.play() : m.pause()); }
    else if (k === 'Delete') { e.preventDefault(); excluirAtual(); }
    else if (k === ',') quadro(-1);
    else if (k === '.') quadro(1);
    else if (k === 'f' || k === 'F') document.getElementById('vStage')?.requestFullscreen?.();
  });

  return { abrir, fechar };
})();
