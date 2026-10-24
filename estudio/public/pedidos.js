// Pedidos enviados ao Claude: ver o que já foi mandado e complementar (takes regravados, assets extras)
// sem mexer no PEDIDO.md original. Tudo que entra depois vai para arquivos/<tipo>/ e é anotado em ADENDOS.md.
'use strict';

window.Pedidos = (() => {
  let root = null, slug = '', info = null, arqs = [], envios = [];
  const TIPOS = { voz: 'Voz e takes', assets: 'Assets', ref: 'Referências', web: 'Da internet', roteiro: 'Roteiro', entrada: 'Outros' };

  async function montar(r, param) {
    root = r; slug = param || '';
    if (!slug) return lista();
    topo('Pedido', 'carregando…');
    root.innerHTML = '<div class="empty"><i class="gira"></i> carregando o pedido…</div>';
    const [ir, ar] = await Promise.all([fetch('/api/pedido-info?pedido=' + encodeURIComponent(slug)), fetch('/api/arquivos?pedido=' + encodeURIComponent(slug))]);
    if (!ir.ok) { root.innerHTML = '<div class="empty">Pedido não encontrado.</div>'; return; }
    info = await ir.json(); arqs = await ar.json();
    if (S.view !== 'pedidos' || S.param !== slug) return;
    desenhar();
  }

  function lista() {
    const L = C.pedidos.filter((p) => !S.amb || !p.ambiente || p.ambiente === S.amb);
    topo('Pedidos', `${L.length} pedido${L.length === 1 ? '' : 's'} para o Claude · clique para ver ou complementar`);
    root.innerHTML = L.length ? `<div class="pd-lista">${L.map((p) => `
      <button class="pd-card" data-go="pedidos" data-pre="${esc(p.slug)}">
        <b>${esc(p.titulo)}</b>
        <small>${new Date(p.criadoEm).toLocaleString('pt-BR')} · ${esc(C.ambientes[p.ambiente]?.nome || '—')}</small>
        <span>${esc(p.tipo || 'reel')} · ${esc(p.formato || '')} · ${(p.roteiro?.blocos || []).length} falas · ${(p.efeitos || []).length} efeitos · ${(p.anexos || []).length} anexos</span>
      </button>`).join('')}</div>` : '<div class="empty">Nenhum pedido ainda. Use “Criar vídeo”.</div>';
  }

  const falasDe = () => info.roteiro?.blocos?.length ? info.roteiro.blocos
    : (info.plano?.plano?.falas || []).map((x) => ({ tempo: `${Math.floor(x.inicio / 60)}:${String(Math.round(x.inicio % 60)).padStart(2, '0')}`, fala: x.texto }));
  const ehVideo = (n) => /\.(mp4|mov|webm|ogv)$/i.test(n), ehAudio = (n) => /\.(wav|mp3|ogg|m4a|flac)$/i.test(n), ehImg = (n) => /\.(png|jpe?g|webp|gif|svg)$/i.test(n);

  function midia(x) {
    const u = x.url || f(x.arquivo);
    const take = x.meta?.take || x.take;
    if (take?.video || (ehVideo(x.nome) && !take)) return `<video controls playsinline preload="metadata" src="${u}"></video>`;
    if (ehAudio(x.nome) || /\.webm$/i.test(x.nome)) return `<audio controls preload="metadata" src="${u}"></audio>`;
    if (ehImg(x.nome)) return `<img loading="lazy" src="${u}" alt="">`;
    return '';
  }

  function desenhar() {
    const falas = falasDe();
    const temAdendo = arqs.some((x) => x.adendo);
    const grupos = {};
    for (const x of arqs) (grupos[x.destino] ||= []).push(x);
    const prompt = `Produza o vídeo do pedido estudio/pedidos/${slug}/PEDIDO.md`;
    const promptAd = `Veja os adendos do pedido estudio/pedidos/${slug} (ADENDOS.md) e use os arquivos novos`;
    topo(info.titulo, `${new Date(info.criadoEm).toLocaleString('pt-BR')} · ${C.ambientes[info.ambiente]?.nome || '—'}`);
    root.innerHTML = `
    <div class="pd">
      <div class="pd-top">
        <button class="btn sm ghost" data-go="pedidos">← Pedidos</button>
        <button class="btn sm" data-doc="estudio/pedidos/${esc(slug)}/PEDIDO.md">${ico('roteiro')}PEDIDO.md</button>
        ${temAdendo ? `<button class="btn sm" data-doc="estudio/pedidos/${esc(slug)}/ADENDOS.md">${ico('roteiro')}ADENDOS.md</button>` : ''}
        <button class="btn sm ghost" data-abrir="estudio/pedidos/${esc(slug)}">${ico('pasta')}Pasta</button>
      </div>

      <section class="cr-step pd-comp">
        <h2><span>+</span>Complementar o pedido <small>não mexe no que já foi enviado nem atrapalha a produção</small></h2>
        <p class="cr-dica">Os arquivos novos entram em <code>arquivos/&lt;tipo&gt;/</code> e ficam anotados em <code>ADENDOS.md</code>. O PEDIDO.md original continua igual.</p>
        <div class="btns">
          ${falas.length ? `<button class="btn primary" data-pd="prompter">${ico('sons')}Gravar falas com teleprompter (${falas.length})</button>` : ''}
        </div>
        <div class="drop" data-pd-drop>${ico('subir')}<b>Solte aqui takes, vídeos, áudios, imagens</b><span>ou <label class="link">escolha<input type="file" multiple data-pd-file hidden></label></span></div>
        <div class="envio-opts">
          <select class="sel" id="pdTipo">${Object.entries({ voz: 'voz/ (takes e gravações)', assets: 'assets/ (imagens, vídeos, música)', ref: 'ref/ (referências)', roteiro: 'roteiro/' }).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select>
          <input class="sel" id="pdNota" placeholder="o que é / onde vai (ex.: regravação da fala 3)">
        </div>
        ${envios.length ? `<div class="cr-arqs">${envios.map((e) => `<div class="cr-arq"><span>${esc(e.nome)}</span><small>${fTam(e.tamanho)} ${e.estado === 'ok' ? '<span class="arq-ok">✓ salvo</span>' : e.estado === 'enviando' ? '<span class="arq-env"><i class="gira"></i>salvando</span>' : `<button class="btn sm perigo" data-pd-reenviar="${e.id}">falhou · tentar de novo</button>`}</small></div>`).join('')}</div>` : ''}
        ${temAdendo ? `<div class="pd-aviso"><b>Para eu usar os arquivos novos, me mande:</b><div class="cmd"><code>${esc(promptAd)}</code><button class="btn sm" data-copiar="${esc(promptAd)}">Copiar</button></div></div>` : ''}
      </section>

      <section class="cr-step">
        <h2><span>${arqs.length}</span>Arquivos do pedido</h2>
        ${Object.keys(grupos).length ? Object.entries(grupos).map(([g, L]) => `
          <h4 class="pd-g">${esc(TIPOS[g] || g)} <em>${L.length}</em></h4>
          <div class="pd-arqs">${L.map((x) => { const t = x.meta?.take; return `
            <div class="pd-arq ${x.adendo ? 'adendo' : ''}">
              <div class="pd-m">${midia(x)}</div>
              <div class="pd-i"><b>${t ? (t.de === t.ate ? `fala ${t.de + 1}` : `falas ${t.de + 1}–${t.ate + 1}`) + ' · ' : ''}${esc(x.nome)}</b>
                <small>${fTam(x.tamanho)}${x.adendo ? ' · <span class="lic livre">adendo</span>' : ''}${x.nota ? ' · ' + esc(x.nota) : ''}</small></div>
              <button class="x lixo" data-excluir="${esc(x.arquivo)}" title="Excluir (vai para a lixeira)">${ico('lixeira')}</button>
            </div>`; }).join('')}</div>`).join('') : '<div class="empty">Nenhum arquivo salvo neste pedido.</div>'}
      </section>

      <section class="cr-step"><h2><span>✓</span>Mandar para produção</h2>
        <div class="cmd"><code>${esc(prompt)}</code><button class="btn sm" data-copiar="${esc(prompt)}">Copiar</button></div>
      </section>
    </div>`;
  }

  // envio direto ao pedido (adendo)
  async function enviar(e) {
    e.estado = 'enviando'; e.erro = '';
    redesenhar();
    try {
      const q = new URLSearchParams({ pedido: slug, destino: e.tipo, nome: e.nome, nota: e.nota || '', adendo: '1', ...(e.take ? { meta: JSON.stringify({ take: e.take }) } : {}) });
      const r = await fetch('/api/upload?' + q, { method: 'POST', body: e.file });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.erro || 'HTTP ' + r.status);
      Object.assign(e, { arquivo: j.arquivo, nome: j.nome, estado: 'ok', meta: j.meta, adendo: true, destino: j.destino });
      if (!arqs.some((x) => x.arquivo === j.arquivo)) arqs.push(j);
    } catch (err) { e.estado = 'erro'; e.erro = err.message; toast(`Não salvou ${e.nome}: ${err.message}`, 6000); }
    redesenhar();
  }
  function redesenhar() {
    window.Criador?.repintarTakes?.();
    if (S.view === 'pedidos' && S.param === slug && !document.getElementById('prompter')) { const y = $('#main').scrollTop; desenhar(); $('#main').scrollTop = y; }
  }
  function novoEnvio(file, tipo, nota, take = null) {
    const e = { id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), file, nome: file.name, tipo, nota, take, tamanho: file.size, mime: file.type, estado: 'enviando' };
    envios.push(e);
    enviar(e);
    return e;
  }

  // teleprompter gravando direto no pedido
  function abrirPrompter() {
    const fonte = {
      rotulo: 'gravando como adendo do pedido',
      itens: () => [
        ...arqs.filter((x) => x.meta?.take && !envios.some((e) => e.arquivo === x.arquivo)).map((x) => ({ id: 'srv:' + x.arquivo, arquivo: x.arquivo, nome: x.nome, take: x.meta.take, estado: 'ok' })),
        ...envios.filter((e) => e.take),
      ],
      adicionar: (file, nota, take) => novoEnvio(file, 'voz', nota, take),
      remover: async (a) => {
        envios = envios.filter((e) => e !== a);
        const caminho = a.arquivo;
        if (caminho) { arqs = arqs.filter((x) => x.arquivo !== caminho); await fetch('/api/lixeira', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ caminho }) }).catch(() => {}); }
        window.Criador?.repintarTakes?.();
      },
      reenviar: (a) => { if (a.file) enviar(a); },
      aoFechar: () => montar(root, slug),
    };
    window.Criador.prompter(falasDe(), info.titulo, fonte);
  }

  document.addEventListener('click', (e) => {
    if (S.view !== 'pedidos' || !e.target.closest('#main .pd')) return;
    const b = e.target.closest('[data-pd],[data-pd-reenviar]');
    if (!b) return;
    if (b.dataset.pd === 'prompter') abrirPrompter();
    if (b.dataset.pdReenviar) { const x = envios.find((z) => z.id === b.dataset.pdReenviar); if (x) enviar(x); }
  });
  const pegarArquivos = (files) => {
    const tipo = document.getElementById('pdTipo')?.value || 'assets', nota = document.getElementById('pdNota')?.value || '';
    for (const file of files) novoEnvio(file, tipo, nota);
  };
  document.addEventListener('change', (e) => { if (S.view === 'pedidos' && e.target.matches('[data-pd-file]')) pegarArquivos(e.target.files); });
  document.addEventListener('dragover', (e) => { if (S.view === 'pedidos' && [...e.dataTransfer.types].includes('Files')) { e.preventDefault(); document.querySelector('[data-pd-drop]')?.classList.add('over'); } });
  document.addEventListener('drop', (e) => {
    if (S.view !== 'pedidos' || ![...e.dataTransfer.types].includes('Files')) return;
    e.preventDefault(); document.querySelector('[data-pd-drop]')?.classList.remove('over');
    if (slug) pegarArquivos(e.dataTransfer.files);
  });

  return { montar };
})();
