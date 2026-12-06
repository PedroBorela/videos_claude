// Molde visual de carrossel: camadas editáveis, prévia e exportação desenhadas no mesmo canvas.
'use strict';
window.MoldeCarrossel = (() => {
  let atual = null;
  const cache = new Map();
  const salvarTimers = new Map();
  const salvarFilas = new Map();
  const revisoes = new Map();
  const fontes = ['Impact', 'Arial Black', 'Arial', 'Segoe UI', 'Georgia', 'Consolas'];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, Number(v) || 0));
  const url = (p) => p ? f(p) : '';
  const carregar = (p) => {
    if (!p) return Promise.resolve(null);
    if (!cache.has(p)) cache.set(p, new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = url(p); }));
    return cache.get(p);
  };
  const caminho = (id, sufixo = '', projeto = atual.modelo.projeto) => comProjeto(`/api/ref/carrosseis/modelos/${encodeURIComponent(id)}${sufixo}`, projeto);
  const erroApi = async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.erro || `erro ${r.status}`); return j; };
  const slide = () => atual.modelo.visual.slides[atual.slide];
  const elemento = () => slide().elementos.find((e) => e.id === atual.sel) || null;
  const cor = (s, a = 1) => { const m = String(s || '').match(/^#([0-9a-f]{6})$/i); if (!m) return `rgba(0,0,0,${a})`; const n = parseInt(m[1], 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
  const retangulo = (g, x, y, w, h, r = 0) => { g.beginPath(); g.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2))); };
  function imagemCaixa(g, im, e, conter = false) {
    const iw = im.naturalWidth, ih = im.naturalHeight, k = conter ? Math.min(e.w / iw, e.h / ih) : Math.max(e.w / iw, e.h / ih);
    const z = clamp(e.zoom || 1, 1, 4), w = iw * k * z, h = ih * k * z;
    const fx = clamp(e.focoX ?? .5, 0, 1), fy = clamp(e.focoY ?? .5, 0, 1);
    g.save(); retangulo(g, e.x, e.y, e.w, e.h, e.raio || 0); g.clip();
    g.drawImage(im, e.x + (e.w - w) * fx, e.y + (e.h - h) * fy, w, h); g.restore();
  }
  function texto(g, e) {
    const paragrafos = String(e.texto || '').split(/\n/), maxH = e.h, entre = 1.08;
    let tamanho = clamp(e.tamanho || 48, 8, 220), linhas = [];
    for (; tamanho >= 10; tamanho -= 2) {
      g.font = `${e.peso || 700} ${tamanho}px "${e.fonte || 'Arial'}"`;
      linhas = [];
      for (const paragrafo of paragrafos) {
        let l = '';
        for (const p of paragrafo.split(/\s+/).filter(Boolean)) { const prox = l ? l + ' ' + p : p; if (l && g.measureText(prox).width > e.w) { linhas.push(l); l = p; } else l = prox; }
        linhas.push(l);
      }
      if (linhas.length * tamanho * entre <= maxH) break;
    }
    g.font = `${e.peso || 700} ${Math.max(10, tamanho)}px "${e.fonte || 'Arial'}"`;
    g.fillStyle = e.cor || '#fff'; g.textBaseline = 'top';
    g.textAlign = e.alinhar === 'centro' ? 'center' : e.alinhar === 'direita' ? 'right' : 'left';
    const x = e.alinhar === 'centro' ? e.x + e.w / 2 : e.alinhar === 'direita' ? e.x + e.w : e.x;
    linhas.forEach((l, i) => g.fillText(l, x, e.y + i * Math.max(10, tamanho) * entre));
  }
  async function desenharNo(canvas, s, guia = false) {
    const g = canvas.getContext('2d'), W = canvas.width, H = canvas.height;
    const usados = [s.fundo?.arquivo, ...s.elementos.map((e) => e.arquivo)].filter(Boolean);
    await Promise.all(usados.map(carregar));
    g.clearRect(0, 0, W, H);
    const grad = g.createLinearGradient(0, 0, 0, H); grad.addColorStop(0, s.fundo?.cor || '#111111'); grad.addColorStop(1, s.fundo?.gradiente || s.fundo?.cor || '#111111'); g.fillStyle = grad; g.fillRect(0, 0, W, H);
    if (s.fundo?.arquivo) { const im = await carregar(s.fundo.arquivo); if (im) imagemCaixa(g, im, { x: 0, y: 0, w: W, h: H, zoom: s.fundo.zoom, focoX: s.fundo.focoX, focoY: s.fundo.focoY }); }
    else if (s.fundo?.imagem && guia) { g.fillStyle = 'rgba(255,255,255,.09)'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.font = '32px Arial'; g.textAlign = 'center'; g.fillText('Substitua a imagem de fundo', W / 2, H / 3); }
    if (s.fundo?.luz && s.fundo.luz !== '#000000') {
      const x = s.fundo.luzX ?? 800, y = s.fundo.luzY ?? 270, raio = s.fundo.luzRaio ?? 760;
      const luz = g.createRadialGradient(x, y, 0, x, y, raio);
      luz.addColorStop(0, cor(s.fundo.luz, s.fundo.luzForca ?? .35)); luz.addColorStop(1, cor(s.fundo.luz, 0)); g.fillStyle = luz; g.fillRect(0, 0, W, H);
    }
    for (const e of s.elementos) {
      g.save(); g.globalAlpha = e.opacidade ?? 1;
      g.shadowColor = e.sombra?.cor || 'transparent'; g.shadowBlur = e.sombra?.blur || 0;
      g.shadowOffsetX = e.sombra?.x || 0; g.shadowOffsetY = e.sombra?.y || 0;
      if (e.tipo === 'forma') { retangulo(g, e.x, e.y, e.w, e.h, e.raio || 0); g.fillStyle = e.preencher || '#000'; g.fill(); }
      else if (e.tipo === 'texto') texto(g, e);
      else {
        const im = await carregar(e.arquivo);
        if (im) imagemCaixa(g, im, e, e.tipo === 'logo');
        else if (guia) { g.shadowColor = 'transparent'; g.strokeStyle = '#93c47d'; g.setLineDash([12, 9]); g.lineWidth = 3; retangulo(g, e.x, e.y, e.w, e.h, e.raio || 0); g.stroke(); g.setLineDash([]); if (e.w > 180 && e.h > 90) { g.fillStyle = '#fff'; g.font = '28px Arial'; g.textAlign = 'center'; g.fillText(e.rotulo || 'Trocar imagem', e.x + e.w / 2, e.y + e.h / 2); } }
      }
      g.restore();
    }
  }
  function faltando(s) { return (s.fundo?.imagem && !s.fundo?.arquivo) || s.elementos.some((e) => (e.tipo === 'imagem' || e.tipo === 'logo') && !e.arquivo); }
  async function pintar() {
    if (!atual?.root?.isConnected) return;
    const canvas = atual.root.querySelector('canvas'), s = slide();
    if (!canvas) return;
    const chave = atual.modelo.id + ':' + atual.slide;
    await desenharNo(canvas, s, true);
    if (atual && chave !== atual.modelo.id + ':' + atual.slide) pintar();
  }
  function campo(k, rot, valor, tipo = 'text', extra = '') { return `<label><span class="lbl">${rot}</span><input data-mc-campo="${k}" type="${tipo}" value="${esc(valor ?? '')}" ${extra}></label>`; }
  function props() {
    const r = atual.root.querySelector('[data-mc-props]'); if (!r) return;
    const s = slide(), e = elemento();
    r.innerHTML = `<h4>Slide ${s.n} · ${esc(s.papel || '')}</h4>
      <details open><summary>Fundo, cor e luz</summary><div class="mc-campos">
        ${campo('fundo.cor', 'Cor do fundo', s.fundo.cor, 'color')}${campo('fundo.gradiente', 'Cor inferior', s.fundo.gradiente, 'color')}${campo('fundo.luz', 'Cor da luz', s.fundo.luz, 'color')}
        ${campo('fundo.luzX', 'Luz X', s.fundo.luzX ?? 800, 'number')}${campo('fundo.luzY', 'Luz Y', s.fundo.luzY ?? 270, 'number')}${campo('fundo.luzRaio', 'Raio da luz', s.fundo.luzRaio ?? 760, 'number')}${campo('fundo.luzForca', 'Intensidade da luz', s.fundo.luzForca ?? .35, 'number', 'min="0" max="1" step="0.05"')}
        <label class="mc-arquivo"><span class="lbl">Imagem de fundo</span><input type="file" accept="image/png,image/jpeg,image/webp" data-mc-arquivo="fundo"><small>${s.fundo.arquivo ? 'Imagem carregada · escolha outra para substituir' : 'Escolha uma imagem para substituir'}</small></label>
        ${s.fundo.arquivo ? `${campo('fundo.zoom', 'Zoom da imagem', s.fundo.zoom ?? 1, 'number', 'min="1" max="4" step="0.1"')}${campo('fundo.focoX', 'Foco horizontal (0–1)', s.fundo.focoX ?? .5, 'number', 'min="0" max="1" step="0.05"')}${campo('fundo.focoY', 'Foco vertical (0–1)', s.fundo.focoY ?? .5, 'number', 'min="0" max="1" step="0.05"')}` : ''}
        ${s.fundo.arquivo ? '<button class="btn sm ghost" data-mc="limpar-fundo">Remover imagem de fundo</button>' : ''}
      </div></details>
      <h4>Camadas <small>${s.elementos.length}</small></h4><div class="mc-camadas">${s.elementos.map((it, i) => `<button class="${e?.id === it.id ? 'on' : ''}" data-mc="selecionar" data-id="${esc(it.id)}"><small>${i + 1} · ${esc(it.tipo)}</small><b>${esc(it.rotulo || it.texto || 'Camada')}</b></button>`).join('')}</div>
      <div class="btns mc-adicionar"><button class="btn sm" data-mc="adicionar" data-tipo="texto">＋ Texto</button><button class="btn sm" data-mc="adicionar" data-tipo="imagem">＋ Imagem</button><button class="btn sm" data-mc="adicionar" data-tipo="logo">＋ Logo</button><button class="btn sm" data-mc="adicionar" data-tipo="forma">＋ Forma</button></div>
      ${e ? `<h4>Editar ${esc(e.rotulo || e.tipo)}</h4><div class="mc-campos">
        ${campo('rotulo', 'Nome da camada', e.rotulo)}
        ${e.tipo === 'texto' ? `<label class="full"><span class="lbl">Texto</span><textarea data-mc-campo="texto" rows="4">${esc(e.texto || '')}</textarea></label>
          ${campo('cor', 'Cor do texto', e.cor || '#ffffff', 'color')}
          <label><span class="lbl">Fonte</span><select data-mc-campo="fonte">${fontes.map((f) => `<option ${e.fonte === f ? 'selected' : ''}>${f}</option>`).join('')}</select></label>
          ${campo('tamanho', 'Tamanho (px)', e.tamanho || 48, 'number', 'min="8" max="220"')}${campo('peso', 'Peso', e.peso || 700, 'number', 'min="100" max="900" step="100"')}
          <label><span class="lbl">Alinhamento</span><select data-mc-campo="alinhar">${['esquerda', 'centro', 'direita'].map((v) => `<option ${e.alinhar === v ? 'selected' : ''}>${v}</option>`).join('')}</select></label>` : ''}
        ${e.tipo === 'forma' ? `${campo('preencher', 'Cor da forma', e.preencher || '#000000', 'color')}${campo('raio', 'Cantos (px)', e.raio || 0, 'number', 'min="0" max="300"')}` : ''}
        ${e.tipo === 'imagem' || e.tipo === 'logo' ? `<label class="full mc-arquivo"><span class="lbl">${e.tipo === 'logo' ? 'Logo' : 'Imagem'}</span><input type="file" accept="image/png,image/jpeg,image/webp" data-mc-arquivo="elemento"><small>${e.arquivo ? 'Arquivo carregado · escolha outro para substituir' : 'Escolha o arquivo para esta camada'}</small></label>${campo('raio', 'Cantos da imagem (px)', e.raio || 0, 'number', 'min="0" max="300"')}${campo('zoom', 'Zoom da imagem', e.zoom ?? 1, 'number', 'min="1" max="4" step="0.1"')}${campo('focoX', 'Foco horizontal (0–1)', e.focoX ?? .5, 'number', 'min="0" max="1" step="0.05"')}${campo('focoY', 'Foco vertical (0–1)', e.focoY ?? .5, 'number', 'min="0" max="1" step="0.05"')}` : ''}
        ${[['x', 'Margem esquerda'], ['y', 'Margem superior'], ['w', 'Largura'], ['h', 'Altura']].map(([k, l]) => campo(k, l + ' (px)', e[k], 'number', 'step="1"')).join('')}
        ${campo('opacidade', 'Opacidade (0–1)', e.opacidade ?? 1, 'number', 'min="0" max="1" step="0.05"')}
        ${campo('sombra.cor', 'Cor da sombra', e.sombra?.cor || '#000000', 'color')}${campo('sombra.blur', 'Desfoque da sombra', e.sombra?.blur || 0, 'number', 'min="0" max="150"')}
        ${campo('sombra.x', 'Sombra X', e.sombra?.x || 0, 'number')}${campo('sombra.y', 'Sombra Y', e.sombra?.y || 0, 'number')}
      </div><div class="btns"><button class="btn sm ghost" data-mc="subir">Camada à frente</button><button class="btn sm ghost" data-mc="descer">Camada atrás</button><button class="btn sm ghost lixo" data-mc="remover">Remover camada</button></div>` : ''}`;
  }
  function montarInterface() {
    const M = atual.modelo, V = M.visual, s = slide();
    atual.root.innerHTML = `<div class="mc">
      <div class="mc-top"><b>${M.tipo === 'carrossel' ? 'Carrossel editável' : 'Modelo visual editável'} · ${V.largura}×${V.altura}</b><small data-mc-status>salvo</small><div class="btns"><button class="btn sm" data-mc="duplicar">Duplicar para adaptar</button><button class="btn sm" data-mc="png">Baixar slide PNG</button><button class="btn sm primary" data-mc="zip">Baixar carrossel ZIP</button></div></div>
      <div class="mc-slides">${V.slides.map((x, i) => `<button class="${i === atual.slide ? 'on' : ''}" data-mc="slide" data-i="${i}">${i + 1} · ${esc(x.papel || 'slide')}</button>`).join('')}</div>
      <div class="mc-corpo"><div class="mc-previews"><figure><figcaption>Referência original</figcaption><img src="${url(s.referencia)}" alt="Slide original ${s.n}"></figure><figure><figcaption>Seu molde · substitua os campos</figcaption><canvas width="${V.largura}" height="${V.altura}" aria-label="Prévia editável do slide ${s.n}"></canvas></figure></div><aside data-mc-props></aside></div>
      <p class="ed-dica">Clique e arraste uma camada na prévia para ajustar a posição. Use os campos para acertar margens, tamanho, sombras e luz; compare com a referência ao lado.</p>
    </div>`;
    props(); pintar();
  }
  function salvar() {
    const id = atual.modelo.id, projeto = atual.modelo.projeto;
    clearTimeout(salvarTimers.get(id));
    const st = atual.root.querySelector('[data-mc-status]'); if (st) st.textContent = 'salvando…';
    const visual = structuredClone(atual.modelo.visual);
    const revisao = (revisoes.get(id) || 0) + 1; revisoes.set(id, revisao);
    salvarTimers.set(id, setTimeout(() => {
      salvarTimers.delete(id);
      const anterior = salvarFilas.get(id) || Promise.resolve();
      const tarefa = anterior.catch(() => {}).then(async () => {
        const r = await fetch(caminho(id, '', projeto), { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ visual }) });
        const m = await erroApi(r);
        if (atual?.modelo?.id === id && revisoes.get(id) === revisao) {
          Object.assign(atual.modelo, m); atual.aoSalvar?.(m);
          const st2 = atual.root.querySelector('[data-mc-status]'); if (st2) st2.textContent = 'salvo';
        }
      }).catch((er) => { if (atual?.modelo?.id === id && revisoes.get(id) === revisao) { const st2 = atual.root.querySelector('[data-mc-status]'); if (st2) st2.textContent = 'erro ao salvar'; toast(er.message, 7000); } });
      salvarFilas.set(id, tarefa);
    }, 500));
  }
  async function upload(file, destino) {
    if (!file) return;
    const id = atual.modelo.id, projeto = atual.modelo.projeto, alvo = atual.sel, indice = atual.slide;
    const r = await fetch(caminho(id, '/asset', projeto), { method: 'POST', body: file }); const j = await erroApi(r);
    if (atual.modelo.id !== id || atual.modelo.projeto !== projeto || atual.slide !== indice || (destino !== 'fundo' && atual.sel !== alvo)) return;
    if (destino === 'fundo') { slide().fundo.arquivo = j.arquivo; slide().fundo.imagem = true; }
    else { const e = elemento(); if (e) e.arquivo = j.arquivo; }
    props(); pintar(); salvar();
  }
  const blob = (c) => new Promise((ok) => c.toBlob(ok, 'image/png'));
  const baixar = (b, nome) => { const u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = nome; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 3000); };
  function crc32(bytes) { let c = -1; for (const b of bytes) { c ^= b; for (let i = 0; i < 8; i++) c = c >>> 1 ^ (c & 1 ? 0xedb88320 : 0); } return (c ^ -1) >>> 0; }
  function zip(arquivos) {
    const enc = new TextEncoder(), partes = [], central = []; let offset = 0;
    for (const { nome, dados } of arquivos) {
      const n = enc.encode(nome), crc = crc32(dados), h = new Uint8Array(30 + n.length), v = new DataView(h.buffer);
      v.setUint32(0, 0x04034b50, true); v.setUint16(4, 20, true); v.setUint32(14, crc, true); v.setUint32(18, dados.length, true); v.setUint32(22, dados.length, true); v.setUint16(26, n.length, true); h.set(n, 30);
      partes.push(h, dados);
      const z = new Uint8Array(46 + n.length), d = new DataView(z.buffer); d.setUint32(0, 0x02014b50, true); d.setUint16(4, 20, true); d.setUint16(6, 20, true); d.setUint32(16, crc, true); d.setUint32(20, dados.length, true); d.setUint32(24, dados.length, true); d.setUint16(28, n.length, true); d.setUint32(42, offset, true); z.set(n, 46); central.push(z); offset += h.length + dados.length;
    }
    const fim = new Uint8Array(22), d = new DataView(fim.buffer); d.setUint32(0, 0x06054b50, true); d.setUint16(8, arquivos.length, true); d.setUint16(10, arquivos.length, true); d.setUint32(12, central.reduce((n, x) => n + x.length, 0), true); d.setUint32(16, offset, true);
    return new Blob([...partes, ...central, fim], { type: 'application/zip' });
  }
  async function exportar(tudo) {
    const V = atual.modelo.visual, alvos = tudo ? V.slides : [slide()];
    if (alvos.some(faltando)) return toast('Substitua todas as imagens e logos obrigatórios antes de exportar.', 7000);
    const arquivos = [];
    for (const s of alvos) { const c = document.createElement('canvas'); c.width = V.largura; c.height = V.altura; await desenharNo(c, s); const b = await blob(c); arquivos.push({ nome: `slide-${String(s.n).padStart(2, '0')}.png`, dados: new Uint8Array(await b.arrayBuffer()) }); }
    if (tudo) baixar(zip(arquivos), `carrossel-${atual.modelo.id}.zip`);
    else baixar(new Blob([arquivos[0].dados], { type: 'image/png' }), arquivos[0].nome);
  }
  function montar(root, modelo, { aoSalvar, aoDuplicar } = {}) {
    if (!root || !modelo?.visual) return;
    const slideAtual = atual?.modelo?.id === modelo.id ? atual.slide : 0, sel = atual?.modelo?.id === modelo.id ? atual.sel : null;
    atual = { root, modelo, slide: Math.min(slideAtual, modelo.visual.slides.length - 1), sel, aoSalvar, aoDuplicar };
    montarInterface();
    let arrastar = null;
    const posicao = (ev, canvas) => { const r = canvas.getBoundingClientRect(); return { x: (ev.clientX - r.left) * canvas.width / r.width, y: (ev.clientY - r.top) * canvas.height / r.height }; };
    root.addEventListener('pointerdown', (ev) => {
      if (ev.target.tagName !== 'CANVAS') return;
      const p = posicao(ev, ev.target), e = [...slide().elementos].reverse().find((it) => p.x >= it.x && p.y >= it.y && p.x <= it.x + it.w && p.y <= it.y + it.h);
      if (!e) return;
      atual.sel = e.id; arrastar = { id: e.id, x: p.x - e.x, y: p.y - e.y, canvas: ev.target };
      ev.target.setPointerCapture(ev.pointerId); props();
    });
    root.addEventListener('pointermove', (ev) => {
      if (!arrastar) return;
      const e = slide().elementos.find((it) => it.id === arrastar.id); if (!e) return;
      const p = posicao(ev, arrastar.canvas);
      e.x = Math.round(clamp(p.x - arrastar.x, 0, 1080 - e.w));
      e.y = Math.round(clamp(p.y - arrastar.y, 0, 1350 - e.h));
      const x = root.querySelector('[data-mc-campo="x"]'), y = root.querySelector('[data-mc-campo="y"]'); if (x) x.value = e.x; if (y) y.value = e.y;
      pintar();
    });
    root.addEventListener('pointerup', () => { if (arrastar) { arrastar = null; salvar(); } });
    root.addEventListener('pointercancel', () => { arrastar = null; });
    root.addEventListener('input', (ev) => {
      const k = ev.target.dataset.mcCampo; if (!k) return;
      const alvo = k.startsWith('fundo.') ? slide().fundo : elemento(); if (!alvo) return;
      const prop = k.replace(/^fundo\./, ''), v = ev.target.type === 'number' ? Number(ev.target.value) : ev.target.value;
      if (k.startsWith('sombra.')) (alvo.sombra ||= {})[k.slice(7)] = v; else alvo[prop] = v;
      pintar(); salvar();
    });
    root.addEventListener('change', async (ev) => { if (ev.target.dataset.mcArquivo) { try { await upload(ev.target.files?.[0], ev.target.dataset.mcArquivo); } catch (e) { toast(e.message, 7000); } } });
    root.addEventListener('click', async (ev) => {
      const b = ev.target.closest('[data-mc]'); if (!b || !root.contains(b)) return;
      const a = b.dataset.mc;
      if (a === 'slide') { atual.slide = Number(b.dataset.i); atual.sel = null; montarInterface(); }
      else if (a === 'selecionar') { atual.sel = b.dataset.id; props(); }
      else if (a === 'limpar-fundo') { slide().fundo.arquivo = ''; slide().fundo.imagem = false; props(); pintar(); salvar(); }
      else if (a === 'adicionar') { const tipo = b.dataset.tipo, e = { id: Math.random().toString(36).slice(2, 9), tipo, rotulo: tipo === 'texto' ? 'Novo texto' : tipo === 'forma' ? 'Nova forma' : tipo === 'logo' ? 'Logo' : 'Imagem', x: 100, y: 200, w: 400, h: 180, texto: tipo === 'texto' ? 'Seu texto' : '', cor: '#ffffff', fonte: 'Arial', tamanho: 56, peso: 700, alinhar: 'esquerda', preencher: '#111111', raio: 0, opacidade: 1, sombra: { cor: '#000000', blur: 0, x: 0, y: 0 }, arquivo: '' }; slide().elementos.push(e); atual.sel = e.id; props(); pintar(); salvar(); }
      else if (a === 'remover') { slide().elementos = slide().elementos.filter((e) => e.id !== atual.sel); atual.sel = null; props(); pintar(); salvar(); }
      else if (a === 'subir' || a === 'descer') { const L = slide().elementos, i = L.findIndex((e) => e.id === atual.sel), j = i + (a === 'subir' ? 1 : -1); if (i >= 0 && j >= 0 && j < L.length) { [L[i], L[j]] = [L[j], L[i]]; props(); pintar(); salvar(); } }
      else if (a === 'png' || a === 'zip') exportar(a === 'zip');
      else if (a === 'duplicar') { try { const r = await fetch(caminho(atual.modelo.id, '/duplicar'), { method: 'POST' }); atual.aoDuplicar?.(await erroApi(r)); } catch (e) { toast(e.message, 7000); } }
    });
  }
  async function sincronizar(id) {
    while (salvarTimers.has(id)) await new Promise((ok) => setTimeout(ok, 60));
    await (salvarFilas.get(id) || Promise.resolve());
  }
  return { montar, sincronizar };
})();
