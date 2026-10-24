// Editor de imagem: camadas (texto, imagem, retângulo), ajustes (brilho/contraste/saturação) e notas fixadas
// na imagem com sugestões para o Claude. Num carrossel, percorre os slides da mesma pasta. A edição fica em
// <projeto>/edicoes/<arquivo>.json e a exportação grava <nome>_editado.png ao lado (o original não muda).
'use strict';

window.EditorImagem = (() => {
  let E = null, carregando = null;
  const FONTES_SIS = ['Bahnschrift', 'Segoe UI', 'Georgia', 'Consolas', 'Impact', 'Arial Black'];
  const uid = () => Math.random().toString(36).slice(2, 9);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const r3 = (v) => Math.round(v * 1000) / 1000;
  const vazia = () => ({ ajustes: { brilho: 100, contraste: 100, saturacao: 100 }, itens: [] });

  // ── montar / desmontar ──────────────────────────────────────────────────
  async function montar(root, caminho) {
    if (E && E.caminho === caminho && E.url === f(caminho) && root.contains(E.dom)) return;
    if (carregando === caminho) return;
    desmontar();
    topo('Editar imagem', 'camadas, ajustes e notas para o Claude');
    if (!caminho) { root.innerHTML = '<div class="empty">Abra uma imagem pelo asset, pela peça ou pelo visualizador (botão Editar imagem).</div>'; return; }
    carregando = caminho;
    root.innerHTML = '<div class="empty"><i class="gira"></i> carregando a imagem…</div>';
    const a = C.assets.find((x) => x.path === caminho) || { path: caminho, name: caminho.split('/').pop(), kind: 'imagem' };
    const projeto = caminho.split('/')[0];
    const dir = caminho.slice(0, caminho.lastIndexOf('/'));
    const irmas = C.assets.filter((x) => (x.kind === 'imagem' || x.kind === 'vetor') && x.path.slice(0, x.path.lastIndexOf('/')) === dir && !/_editado\.png$/i.test(x.name) && !/^(contact|sheet|check|probe|dbg|debug)/i.test(x.name))
      .sort((x, y) => x.name.localeCompare(y.name, undefined, { numeric: true }));
    const [ed, img] = await Promise.all([
      fetch('/api/edicao-img?imagem=' + encodeURIComponent(caminho)).then((r) => r.json()).catch(() => null),
      carregarImagem(f(caminho)),
    ]);
    carregando = null;
    if (S.view !== 'imagem' || S.param !== caminho) return;
    if (!img) { root.innerHTML = '<div class="empty">Não consegui abrir essa imagem.</div>'; return; }
    E = { caminho, url: f(caminho), a, projeto, root, img, irmas: irmas.length > 1 ? irmas : [], ed: ed ? { ...vazia(), ...ed, ajustes: { ...vazia().ajustes, ...(ed.ajustes || {}) } } : vazia(),
      sel: null, hist: [], futuro: [], imgs: {}, salvarT: null, colocandoNota: false, fontes: [...FONTES_SIS] };
    await carregarFontesDoProjeto();
    estrutura();
  }
  function desmontar() { if (!E) return; window.removeEventListener('resize', E.onResize); E = null; }
  const carregarImagem = (src) => new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = src; });

  // fontes que o projeto já usa (Jost, JetBrains Mono, General Sans…) ficam disponíveis no editor
  async function carregarFontesDoProjeto() {
    const fs = C.assets.filter((x) => x.projeto === E.projeto && x.kind === 'fonte').slice(0, 24);
    for (const x of fs) {
      const fam = x.name.replace(/\.(woff2?|ttf|otf)$/i, '');
      if (!E.fontes.includes(fam)) {
        try { const ff = new FontFace(fam, `url(${f(x.path)})`); await ff.load(); document.fonts.add(ff); E.fontes.push(fam); } catch { /* fonte inválida */ }
      }
    }
  }

  // ── estrutura ───────────────────────────────────────────────────────────
  function estrutura() {
    const W = E.img.naturalWidth, H = E.img.naturalHeight;
    E.root.innerHTML = `
    <div class="ei">
      <header class="ed-top">
        <button class="btn sm ghost" data-ei="voltar">← Voltar</button>
        <div class="ed-nome"><b>${esc(E.a.name)}</b><small>${esc(E.caminho)} · ${W}×${H}${E.irmas.length ? ` · slide ${E.irmas.findIndex((x) => x.path === E.caminho) + 1} de ${E.irmas.length}` : ''}</small></div>
        <span class="ed-salvo" id="eiSalvo">salvo</span>
        <button class="btn sm ghost" data-ei="desfazer" title="Ctrl+Z">Desfazer</button>
        <button class="btn sm ghost" data-ei="refazer" title="Ctrl+Shift+Z">Refazer</button>
        <button class="btn sm ghost" data-ei="comparar" title="Segure para ver o original">Ver original</button>
        <button class="btn sm primary" data-ei="exportar" id="eiExp">Exportar PNG</button>
      </header>
      <div class="ei-mid ${E.irmas.length ? 'com-slides' : ''}">
        ${E.irmas.length ? `<nav class="ei-slides">${E.irmas.map((x, i) => `<button class="${x.path === E.caminho ? 'on' : ''}" data-ei-slide="${esc(x.path)}" title="${esc(x.name)}"><img loading="lazy" src="${f(x.path)}" alt=""><em>${i + 1}</em></button>`).join('')}</nav>` : ''}
        <div class="ei-palco" id="eiPalco"><canvas id="eiC" width="${W}" height="${H}"></canvas></div>
        <aside class="ed-props" id="eiProps"></aside>
      </div>
    </div>`;
    E.dom = E.root.querySelector('.ei');
    E.c = document.getElementById('eiC');
    E.g = E.c.getContext('2d');
    E.c.addEventListener('pointerdown', ponteiro);
    E.onResize = () => ajustarTamanho();
    window.addEventListener('resize', E.onResize);
    ajustarTamanho();
    props(); pintar();
  }
  // o canvas tem a resolução real da imagem; o CSS encaixa no palco mantendo a proporção
  function ajustarTamanho() {
    const p = document.getElementById('eiPalco'); if (!p || !E) return;
    const W = E.c.width, H = E.c.height, pw = p.clientWidth - 32, ph = p.clientHeight - 32;
    const k = Math.min(pw / W, ph / H, 1.5);
    E.c.style.width = Math.round(W * k) + 'px'; E.c.style.height = Math.round(H * k) + 'px';
  }

  // ── desenho (prévia e exportação usam a mesma função) ───────────────────
  function imagem(path) {
    if (!E.imgs[path]) { const im = new Image(); im.onload = () => pintar(); im.src = f(path); E.imgs[path] = im; }
    return E.imgs[path];
  }
  function filtro(aj) { return `brightness(${aj.brilho}%) contrast(${aj.contraste}%) saturate(${aj.saturacao}%)`; }
  function desenharCamada(g, it, W, H) {
    g.save();
    g.globalAlpha = it.opacidade ?? 1;
    let box;
    if (it.tipo === 'texto') {
      const px = Math.round((it.tam / 100) * H);
      g.font = `${it.peso || 700} ${px}px "${it.fonte || 'Bahnschrift'}"`;
      g.textAlign = it.alinhar || 'center'; g.textBaseline = 'middle';
      const linhas = String(it.texto || '').split('\n');
      const lh = px * (it.entrelinha || 1.15), larg = Math.max(...linhas.map((l) => g.measureText(l).width), 1);
      const pad = px * 0.35, cx = it.x * W, cy = it.y * H, alt = lh * linhas.length;
      const x0 = it.alinhar === 'left' ? cx : it.alinhar === 'right' ? cx - larg : cx - larg / 2;
      box = { x: x0 - pad, y: cy - alt / 2 - pad, w: larg + pad * 2, h: alt + pad * 2 };
      if (it.fundo === 'caixa') { g.fillStyle = it.corFundo || '#000'; g.beginPath(); g.roundRect(box.x, box.y, box.w, box.h, px * 0.12); g.fill(); }
      g.fillStyle = it.cor || '#fff';
      linhas.forEach((l, k) => g.fillText(l, cx, cy - alt / 2 + lh * (k + 0.5)));
    } else if (it.tipo === 'imagem') {
      const im = it.arquivo ? imagem(it.arquivo) : null;
      if (im?.complete && im.naturalWidth) {
        const w = it.larg * W, h = (w * im.naturalHeight) / im.naturalWidth;
        box = { x: it.x * W - w / 2, y: it.y * H - h / 2, w, h };
        g.drawImage(im, box.x, box.y, w, h);
      }
    } else if (it.tipo === 'retangulo') {
      box = { x: (it.x - it.w / 2) * W, y: (it.y - it.h / 2) * H, w: it.w * W, h: it.h * H };
      const r = (it.raio || 0) / 100 * Math.min(box.w, box.h);
      g.beginPath(); g.roundRect(box.x, box.y, box.w, box.h, r);
      if (it.preencher !== false) { g.fillStyle = it.cor || '#000'; g.fill(); }
      if (it.borda) { g.lineWidth = (it.borda / 100) * Math.min(W, H); g.strokeStyle = it.corBorda || '#fff'; g.stroke(); }
    }
    g.restore();
    return box;
  }
  function compor(g, W, H, comNotas) {
    g.clearRect(0, 0, W, H);
    g.save(); g.filter = filtro(E.ed.ajustes); g.drawImage(E.img, 0, 0, W, H); g.restore();
    const boxes = {};
    for (const it of E.ed.itens) if (it.tipo !== 'nota' && !it.oculto) { const b = desenharCamada(g, it, W, H); if (b) boxes[it.id] = b; }
    if (comNotas) {
      let n = 0;
      for (const it of E.ed.itens.filter((x) => x.tipo === 'nota')) {
        n++;
        const R = Math.max(14, Math.min(W, H) * 0.022), x = it.x * W, y = it.y * H;
        g.save();
        g.fillStyle = E.sel === it.id ? '#fff' : '#e0b04f'; g.strokeStyle = '#1a1406'; g.lineWidth = R * 0.18;
        g.beginPath(); g.arc(x, y, R, 0, Math.PI * 2); g.fill(); g.stroke();
        g.fillStyle = '#1a1406'; g.font = `700 ${Math.round(R * 1.1)}px "Segoe UI"`; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(String(n), x, y + R * 0.05);
        g.restore();
        boxes[it.id] = { x: x - R, y: y - R, w: R * 2, h: R * 2 };
      }
    }
    return boxes;
  }
  function pintar() {
    if (!E) return;
    const W = E.c.width, H = E.c.height;
    if (E.comparando) { E.g.clearRect(0, 0, W, H); E.g.drawImage(E.img, 0, 0, W, H); return; }
    E.boxes = compor(E.g, W, H, true);
    const s = E.ed.itens.find((x) => x.id === E.sel);
    if (s && E.boxes[s.id] && s.tipo !== 'nota') {
      const b = E.boxes[s.id];
      E.g.save(); E.g.setLineDash([W * 0.01, W * 0.007]); E.g.lineWidth = Math.max(2, W * 0.003);
      E.g.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--accent');
      E.g.strokeRect(b.x, b.y, b.w, b.h); E.g.restore();
    }
  }

  // ── interação no canvas ─────────────────────────────────────────────────
  function coord(e) {
    const r = E.c.getBoundingClientRect();
    return { px: ((e.clientX - r.left) / r.width) * E.c.width, py: ((e.clientY - r.top) / r.height) * E.c.height, sx: E.c.width / r.width, sy: E.c.height / r.height };
  }
  function ponteiro(e) {
    const { px, py, sx, sy } = coord(e);
    if (E.colocandoNota) {
      E.colocandoNota = false; E.c.classList.remove('pinando');
      novo('nota', { x: r3(px / E.c.width), y: r3(py / E.c.height) });
      setTimeout(() => document.querySelector('#eiProps textarea[data-k="texto"]')?.focus(), 30);
      return;
    }
    const hit = Object.entries(E.boxes || {}).reverse().find(([, b]) => px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h);
    if (!hit) { selecionar(null); return; }
    const it = E.ed.itens.find((x) => x.id === hit[0]);
    selecionar(it.id);
    const x0 = it.x, y0 = it.y;
    commit();
    e.preventDefault();
    const mv = (ev) => {
      it.x = r3(clamp(x0 + ((ev.clientX - e.clientX) * sx) / E.c.width, 0, 1));
      it.y = r3(clamp(y0 + ((ev.clientY - e.clientY) * sy) / E.c.height, 0, 1));
      for (const gd of [0.5, 1 / 3, 2 / 3]) { if (Math.abs(it.x - gd) < 0.012) it.x = gd; if (Math.abs(it.y - gd) < 0.012) it.y = gd; }
      pintar(); atualizarXY(it);
    };
    const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); salvarLogo(); };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
  }
  function atualizarXY(it) {
    const x = document.querySelector('#eiProps [data-k="x"]'), y = document.querySelector('#eiProps [data-k="y"]');
    if (x) x.value = it.x; if (y) y.value = it.y;
  }

  // ── itens ───────────────────────────────────────────────────────────────
  const corAmb = () => C.ambientes[byId[E.projeto]?.ambiente]?.cor || '#8fc27a';
  function novo(tipo, extra = {}) {
    const base = { id: uid(), tipo };
    const it = {
      texto: { ...base, texto: 'Texto', fonte: E.fontes.includes('Bahnschrift') ? 'Bahnschrift' : E.fontes[0], peso: 700, tam: 6, cor: '#ffffff', fundo: 'nenhum', corFundo: '#000000', alinhar: 'center', x: 0.5, y: 0.5, opacidade: 1 },
      imagem: { ...base, arquivo: '', larg: 0.3, x: 0.5, y: 0.5, opacidade: 1 },
      retangulo: { ...base, x: 0.5, y: 0.5, w: 0.4, h: 0.12, cor: '#000000', preencher: true, borda: 0, corBorda: '#ffffff', raio: 0, opacidade: 1 },
      nota: { ...base, x: 0.5, y: 0.5, texto: '' },
    }[tipo];
    Object.assign(it, extra);
    commit();
    E.ed.itens.push(it);
    selecionar(it.id);
    salvarLogo();
    return it;
  }
  function selecionar(id) { E.sel = id; props(); pintar(); }
  function remover() { if (!E.sel) return; commit(); E.ed.itens = E.ed.itens.filter((x) => x.id !== E.sel); E.sel = null; props(); pintar(); salvarLogo(); }
  function duplicar() {
    const it = E.ed.itens.find((x) => x.id === E.sel); if (!it) return;
    commit();
    const c = { ...JSON.parse(JSON.stringify(it)), id: uid(), x: r3(clamp(it.x + 0.03, 0, 1)), y: r3(clamp(it.y + 0.03, 0, 1)) };
    E.ed.itens.push(c); selecionar(c.id); salvarLogo();
  }
  function mover(dir) {
    const i = E.ed.itens.findIndex((x) => x.id === E.sel); const j = i + dir;
    if (i < 0 || j < 0 || j >= E.ed.itens.length) return;
    commit(); [E.ed.itens[i], E.ed.itens[j]] = [E.ed.itens[j], E.ed.itens[i]]; props(); pintar(); salvarLogo();
  }

  // ── histórico e salvamento ──────────────────────────────────────────────
  const snap = () => JSON.stringify(E.ed);
  function commit() { E.hist.push(snap()); if (E.hist.length > 100) E.hist.shift(); E.futuro = []; }
  function desfazer() { if (!E.hist.length) return; E.futuro.push(snap()); E.ed = JSON.parse(E.hist.pop()); depois(); }
  function refazer() { if (!E.futuro.length) return; E.hist.push(snap()); E.ed = JSON.parse(E.futuro.pop()); depois(); }
  function depois() { if (!E.ed.itens.some((x) => x.id === E.sel)) E.sel = null; props(); pintar(); salvarLogo(); }
  function salvarLogo() {
    const s = document.getElementById('eiSalvo'); if (s) { s.textContent = 'salvando…'; s.classList.add('pend'); }
    clearTimeout(E.salvarT);
    const alvo = E.caminho, ed = E.ed;
    E.salvarT = setTimeout(() => gravar(alvo, ed), 450);
  }
  async function gravar(alvo, ed) {
    const r = await fetch('/api/edicao-img', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ imagem: alvo, edicao: ed }) }).catch(() => null);
    const el = document.getElementById('eiSalvo');
    if (el && E?.caminho === alvo) { el.textContent = r?.ok ? 'salvo' : 'erro ao salvar'; el.classList.remove('pend'); }
  }

  // ── painel de propriedades ──────────────────────────────────────────────
  const num = (k, v, rot, passo = 0.01, min = 0, max = 1) => `<label><span class="lbl">${rot}</span><input type="number" data-k="${k}" value="${v}" step="${passo}" min="${min}" max="${max}"></label>`;
  const faixa = (k, v, rot, min, max, passo, suf = '') => `<label class="full"><span class="lbl">${rot} · <b data-v="${k}">${v}${suf}</b></span><input type="range" data-k="${k}" min="${min}" max="${max}" step="${passo}" value="${v}" data-suf="${suf}"></label>`;
  const cores = (k, v) => `<span class="cores"><input type="color" data-k="${k}" value="${v}">${['#ffffff', '#0e0e10', corAmb()].map((c) => `<button class="sw" data-cor="${k}|${c}" style="--c:${c}"></button>`).join('')}</span>`;
  function props() {
    const el = document.getElementById('eiProps'); if (!el || !E) return;
    const it = E.ed.itens.find((x) => x.id === E.sel);
    const notas = E.ed.itens.filter((x) => x.tipo === 'nota');
    if (!it) {
      const aj = E.ed.ajustes;
      const imgs = C.assets.filter((x) => x.projeto === E.projeto && ['imagem', 'vetor'].includes(x.kind)).length;
      el.innerHTML = `
        <h4 class="lbl">Adicionar</h4>
        <div class="ed-add">
          <button class="btn" data-ei="add-texto">+ Texto</button><button class="btn" data-ei="add-imagem">+ Imagem</button>
          <button class="btn" data-ei="add-retangulo">+ Retângulo</button><button class="btn nota" data-ei="add-nota">+ Nota para o Claude</button>
        </div>
        <h4 class="lbl">Ajustes da imagem</h4>
        <div class="form">
          ${faixa('aj.brilho', aj.brilho, 'Brilho', 0, 200, 1, '%')}${faixa('aj.contraste', aj.contraste, 'Contraste', 0, 200, 1, '%')}${faixa('aj.saturacao', aj.saturacao, 'Saturação', 0, 200, 1, '%')}
          <div class="full btns"><button class="btn sm ghost" data-ei="reset-aj">Zerar ajustes</button></div>
        </div>
        ${E.ed.itens.length ? `<h4 class="lbl">Camadas (de baixo para cima)</h4><div class="ed-lista">${E.ed.itens.map((x) => `<button data-ei-pega="${x.id}"><i class="${x.tipo === 'retangulo' ? 'imagem' : x.tipo}"></i>${esc(x.tipo === 'texto' ? (x.texto || '').split('\n')[0].slice(0, 32) : x.tipo === 'imagem' ? (x.arquivo.split('/').pop() || 'imagem') : x.tipo === 'nota' ? 'nota: ' + (x.texto || '…').slice(0, 28) : 'retângulo')}</button>`).join('')}</div>` : ''}
        <div class="ei-claude">
          <h4 class="lbl">Sugestões para o Claude</h4>
          ${notas.length ? `<ol>${notas.map((n) => `<li>${esc(n.texto || '(sem texto)')}</li>`).join('')}</ol>
            <div class="cmd"><code>${esc(pedidoClaude())}</code><button class="btn sm" data-copiar="${esc(pedidoClaude())}">Copiar</button></div>`
            : '<p class="ed-dica">Clique em “+ Nota para o Claude” e depois no ponto da imagem: escreva o que quer mudar ali (cor, texto, posição…). Eu leio as notas e refaço a peça no código.</p>'}
        </div>
        <p class="ed-dica">Arraste camadas e notas direto na imagem. Delete apaga, Ctrl+D duplica, Ctrl+Z desfaz.${E.irmas.length ? ' Use a coluna da esquerda para passar de slide; cada slide guarda suas edições.' : ''}${imgs ? '' : ''}</p>`;
      return;
    }
    const pos = it.tipo !== 'nota' ? `<div class="full pos">${[['topo', 0.5, 0.12], ['centro', 0.5, 0.5], ['base', 0.5, 0.88], ['esq.', 0.15, 0.5], ['dir.', 0.85, 0.5]].map(([n, x, y]) => `<button class="chip" data-pos="${x},${y}">${n}</button>`).join('')}</div>` : '';
    let campos = '';
    if (it.tipo === 'texto') {
      campos = `
        <label class="full"><span class="lbl">Texto</span><textarea data-k="texto" rows="3">${esc(it.texto)}</textarea></label>
        <label><span class="lbl">Fonte</span><select data-k="fonte">${E.fontes.map((x) => `<option ${x === it.fonte ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>
        <label><span class="lbl">Peso</span><select data-k="peso">${[400, 500, 600, 700, 800, 900].map((x) => `<option ${x == it.peso ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
        ${faixa('tam', it.tam, 'Tamanho (% da altura)', 1, 25, 0.25, '%')}
        <label><span class="lbl">Alinhar</span><select data-k="alinhar">${[['left', 'esquerda'], ['center', 'centro'], ['right', 'direita']].map(([v, l]) => `<option value="${v}" ${it.alinhar === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <label><span class="lbl">Cor</span>${cores('cor', it.cor)}</label>
        <label><span class="lbl">Fundo</span><select data-k="fundo"><option value="nenhum" ${it.fundo === 'nenhum' ? 'selected' : ''}>nenhum</option><option value="caixa" ${it.fundo === 'caixa' ? 'selected' : ''}>caixa</option></select></label>
        <label><span class="lbl">Cor do fundo</span>${cores('corFundo', it.corFundo)}</label>`;
    } else if (it.tipo === 'imagem') {
      const imgs = C.assets.filter((x) => x.projeto === E.projeto && ['imagem', 'vetor'].includes(x.kind)).slice(0, 300);
      campos = `
        <label class="full"><span class="lbl">Imagem da peça</span><select data-k="arquivo"><option value="">— escolha —</option>${imgs.map((x) => `<option value="${esc(x.path)}" ${x.path === it.arquivo ? 'selected' : ''}>${esc(x.path.replace(E.projeto + '/', ''))}</option>`).join('')}</select></label>
        <label class="full"><span class="lbl">ou envie uma (vai para ${esc(E.projeto)}/assets)</span><input type="file" accept="image/*" data-ei-subir></label>
        ${faixa('larg', it.larg, 'Largura (fração da imagem)', 0.03, 1, 0.01)}`;
    } else if (it.tipo === 'retangulo') {
      campos = `
        ${faixa('w', it.w, 'Largura', 0.01, 1, 0.005)}${faixa('h', it.h, 'Altura', 0.01, 1, 0.005)}
        <label><span class="lbl">Cor</span>${cores('cor', it.cor)}</label>
        <label class="chk"><input type="checkbox" data-k="preencher" ${it.preencher !== false ? 'checked' : ''}> preencher</label>
        ${faixa('borda', it.borda || 0, 'Borda (% do menor lado)', 0, 5, 0.1, '%')}
        <label><span class="lbl">Cor da borda</span>${cores('corBorda', it.corBorda || '#ffffff')}</label>
        ${faixa('raio', it.raio || 0, 'Cantos arredondados', 0, 50, 1, '%')}`;
    } else {
      campos = `<label class="full"><span class="lbl">O que mudar aqui? (não aparece na imagem)</span><textarea data-k="texto" rows="5" placeholder="ex.: trocar este título por “3 animações que…”, deixar o vermelho mais escuro, subir o logo">${esc(it.texto)}</textarea></label>`;
    }
    el.innerHTML = `
      <div class="ed-props-h"><h4>${{ texto: 'Texto', imagem: 'Imagem', retangulo: 'Retângulo', nota: 'Nota para o Claude' }[it.tipo]}</h4>
        ${it.tipo !== 'nota' ? '<button class="btn sm ghost" data-ei="subir" title="Trazer para frente">↑</button><button class="btn sm ghost" data-ei="descer" title="Mandar para trás">↓</button>' : ''}
        <button class="btn sm ghost" data-ei="dup">Duplicar</button><button class="btn sm ghost perigo-txt" data-ei="del">Excluir</button><button class="x" data-ei="fechar-prop">✕</button></div>
      <div class="form">${campos}${pos}${num('x', it.x, 'X (0–1)')}${num('y', it.y, 'Y (0–1)')}
        ${it.tipo !== 'nota' ? faixa('opacidade', it.opacidade ?? 1, 'Opacidade', 0, 1, 0.01) : ''}</div>`;
  }
  const pedidoClaude = () => `Veja as notas da edição ${E.projeto}/edicoes/${E.a.name}.json (imagem ${E.caminho}) e refaça a peça aplicando as sugestões`;

  function aplicar(k, el) {
    let v = el.type === 'checkbox' ? el.checked : el.type === 'number' || el.type === 'range' ? +el.value : el.value;
    if (k.startsWith('aj.')) { E.ed.ajustes[k.slice(3)] = v; }
    else {
      const it = E.ed.itens.find((x) => x.id === E.sel); if (!it) return;
      if (k === 'peso') v = +v;
      it[k] = v;
    }
    if (el.type === 'range') { const b = el.closest('label').querySelector(`[data-v="${k}"]`); if (b) b.textContent = el.value + (el.dataset.suf || ''); }
    pintar(); salvarLogo();
  }

  // ── exportação ──────────────────────────────────────────────────────────
  async function exportar() {
    const b = document.getElementById('eiExp'); if (b.disabled) return;
    b.disabled = true; b.textContent = 'Exportando…';
    for (const it of E.ed.itens.filter((x) => x.tipo === 'imagem' && x.arquivo)) { const im = imagem(it.arquivo); if (!im.complete) await new Promise((ok) => { im.onload = ok; im.onerror = ok; }); }
    const cv = document.createElement('canvas'); cv.width = E.c.width; cv.height = E.c.height;
    compor(cv.getContext('2d'), cv.width, cv.height, false);
    const r = await fetch('/api/salvar-imagem', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ imagem: E.caminho, png: cv.toDataURL('image/png') }) }).catch(() => null);
    b.disabled = false; b.textContent = 'Exportar PNG';
    if (!r?.ok) { toast('Não consegui exportar', 5000); return; }
    const { arquivo } = await r.json();
    await carregar();
    toast(`Salvo em ${arquivo} (o original não mudou)`, 4500);
    const a = C.assets.find((x) => x.path === arquivo);
    if (a) Visualizador.abrir([a], 0);
  }

  async function trocarSlide(p) {
    if (!E || p === E.caminho) return;
    clearTimeout(E.salvarT); await gravar(E.caminho, E.ed);
    irPara('imagem', { param: p });
  }

  // ── eventos ─────────────────────────────────────────────────────────────
  const dentro = (e) => E && e.target.closest?.('#main .ei');
  document.addEventListener('click', (e) => {
    if (!dentro(e)) return;
    const b = e.target.closest('[data-ei],[data-pos],[data-cor],[data-ei-pega],[data-ei-slide]');
    if (!b) return;
    const it = E.ed.itens.find((x) => x.id === E.sel);
    if (b.dataset.eiSlide) return trocarSlide(b.dataset.eiSlide);
    if (b.dataset.pos && it) { commit(); const [x, y] = b.dataset.pos.split(',').map(Number); it.x = x; it.y = y; props(); pintar(); salvarLogo(); return; }
    if (b.dataset.cor) { const [k, c] = b.dataset.cor.split('|'); if (it) { commit(); it[k] = c; props(); pintar(); salvarLogo(); } return; }
    if (b.dataset.eiPega) return selecionar(b.dataset.eiPega);
    switch (b.dataset.ei) {
      case 'voltar': history.length > 1 ? history.back() : irPara('painel'); break;
      case 'add-texto': novo('texto'); break;
      case 'add-imagem': novo('imagem'); break;
      case 'add-retangulo': novo('retangulo'); break;
      case 'add-nota': E.colocandoNota = true; E.c.classList.add('pinando'); toast('Clique no ponto da imagem onde quer a nota', 3000); break;
      case 'reset-aj': commit(); E.ed.ajustes = vazia().ajustes; props(); pintar(); salvarLogo(); break;
      case 'del': remover(); break;
      case 'dup': duplicar(); break;
      case 'subir': mover(1); break;
      case 'descer': mover(-1); break;
      case 'fechar-prop': selecionar(null); break;
      case 'desfazer': desfazer(); break;
      case 'refazer': refazer(); break;
      case 'exportar': exportar(); break;
    }
  });
  // "Ver original": segura para comparar
  document.addEventListener('pointerdown', (e) => { if (dentro(e) && e.target.closest('[data-ei="comparar"]')) { E.comparando = true; pintar(); } });
  document.addEventListener('pointerup', () => { if (E?.comparando) { E.comparando = false; pintar(); } });

  let editando = false;
  document.addEventListener('focusin', (e) => { if (E && e.target.closest('#eiProps [data-k]')) editando = false; });
  document.addEventListener('input', (e) => {
    if (!E) return;
    const el = e.target.closest('#eiProps [data-k]'); if (!el) return;
    if (!editando) { commit(); editando = true; }
    aplicar(el.dataset.k, el);
  });
  document.addEventListener('change', async (e) => {
    if (!E) return;
    const el = e.target;
    if (el.matches('#eiProps select[data-k], #eiProps input[type=checkbox][data-k]')) { editando = false; props(); }
    if (el.matches('[data-ei-subir]') && el.files[0]) {
      const file = el.files[0];
      const q = new URLSearchParams({ projeto: E.projeto, destino: 'assets', nome: file.name, nota: 'imagem adicionada no editor de imagem' });
      const r = await fetch('/api/upload?' + q, { method: 'POST', body: file });
      if (r.ok) { const item = await r.json(); await carregar(); const it = E.ed.itens.find((x) => x.id === E.sel); commit(); it.arquivo = item.arquivo; props(); pintar(); salvarLogo(); toast('Imagem enviada para ' + item.arquivo); }
    }
  });
  document.addEventListener('keydown', (e) => {
    if (!E || S.view !== 'imagem' || !document.getElementById('viewer').hidden) return;
    const digitando = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    const ctrl = e.ctrlKey || e.metaKey;
    if (ctrl && e.key.toLowerCase() === 'z') { if (digitando) return; e.preventDefault(); e.shiftKey ? refazer() : desfazer(); return; }
    if (digitando) return;
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); remover(); }
    else if (ctrl && e.key.toLowerCase() === 'd') { e.preventDefault(); duplicar(); }
    else if (e.key === 'Escape') { E.colocandoNota = false; E.c.classList.remove('pinando'); selecionar(null); }
    else if (E.irmas.length && (e.key === 'PageDown' || e.key === 'PageUp')) {
      const i = E.irmas.findIndex((x) => x.path === E.caminho), j = i + (e.key === 'PageDown' ? 1 : -1);
      if (E.irmas[j]) trocarSlide(E.irmas[j].path);
    }
  });

  return { montar, desmontar };
})();
