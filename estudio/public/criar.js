// Criador de vídeos: formato e duração (fixa ou livre), roteiro (arquivo, texto colado ou ROTEIRO.md de um projeto)
// com as falas extraídas e um teleprompter que grava a voz, estilo, efeitos com prévia em movimento, som,
// assets da biblioteca e anexos. Grava um pedido em estudio/pedidos/<data-titulo>/ para o Claude produzir.
'use strict';

window.Criador = (() => {
  const RASCUNHO = 'rascunho';
  const TRILHAS = [
    ['eletronica', 'Eletrônica 120–128 BPM', 'energia, cortes no beat, drop'],
    ['boombap', 'Boom-bap 90 BPM', 'didático, colagem, conversa'],
    ['ambiente', 'Ambiente / pad', 'marca, calma, elegante'],
    ['piano', 'Piano', 'história, emoção'],
    ['minha', 'Vou mandar a música', 'anexe em Assets'],
    ['sem', 'Sem trilha', 'só voz e SFX'],
  ];
  const VOZES = [['vou-gravar', 'Vou gravar depois', 'eu sincronizo quando chegar'], ['anexo', 'Gravei / anexei', 'arquivo de voz junto do pedido'], ['sem', 'Sem voz', 'só texto na tela']];
  const FORMATOS = [['9:16', 'Reel / Story'], ['4:5', 'Post feed'], ['1:1', 'Quadrado'], ['16:9', 'YouTube / site']];
  // o que criar: formato do post × entrega (roteiro, vídeo ou imagens) e o tamanho de cada formato
  const FORMATOS_POST = [['reel', 'Reel', '9:16'], ['carrossel', 'Carrossel', '4:5'], ['story', 'Story', '9:16'], ['post', 'Post', '4:5'], ['video', 'Outro vídeo', '16:9']];
  const ENTREGAS = [['roteiro', 'Roteiro', 'o texto: falas, telas ou slides, legenda e CTA'], ['video', 'Vídeo', 'o Claude faz o filme em código'], ['imagens', 'Imagens', 'slides, telas ou arte: o ChatGPT gera e você escolhe por slide']];
  const PODE = { reel: ['roteiro', 'video', 'imagens'], carrossel: ['roteiro', 'imagens'], story: ['roteiro', 'video', 'imagens'], post: ['roteiro', 'imagens', 'video'], video: ['roteiro', 'video'] };
  const SECOES_DE = { video: ['cr-s0', 'cr-s1', 'cr-s2', 'cr-s3', 'cr-s4', 'cr-s5', 'cr-s6', 'cr-s7', 'cr-s8'], imagens: ['cr-s0', 'cr-s1', 'cr-s2', 'cr-s3', 'cr-s7', 'cr-s8'], roteiro: ['cr-s0'] };
  const N_SLIDES = { carrossel: 6, story: 4, post: 1, reel: 1 };
  const NOME_IMG = { carrossel: ['Slides', 'slide'], story: ['Telas', 'tela'], post: ['Arte', 'arte'], reel: ['Capa', 'capa'] };
  const nomeImg = (i = 0) => (NOME_IMG[K.tipo] || ['Imagens', 'imagem'])[i];
  let rotsLista = null;
  const TIPOS_ANEXO = { assets: 'Asset (logo, imagem, vídeo, música)', ref: 'Referência (inspiração)', voz: 'Voz', roteiro: 'Roteiro' };
  let K = null, arquivos = [], feito = null, root = null, fxCat = '', colar = false;
  const POR_ESTILO = 11;   // + o cartão "Livre" = 12 por página (duas linhas)
  let estPag = null;       // null = abre na página do estilo escolhido

  function padrao() {
    return {
      titulo: '', ambiente: S.amb || '', tipo: 'reel', formato: '9:16', duracao: 30, duracaoLivre: true, brief: '', paleta: C.ambientes?.[S.amb]?.paleta || '',
      estilo: '', efeitos: [], trilha: 'eletronica', sons: [], voz: 'vou-gravar', assets: [], web: [], roteiro: null, wpm: 150,
      entrega: 'video', slides: [],
    };
  }

  function montar(r, pre) {
    root = r;
    K ||= { ...padrao(), ...lembrar(RASCUNHO, {}) };
    // rascunhos antigos: "destaque" era o story e "proposta" um vídeo qualquer
    if (K.tipo === 'destaque') K.tipo = 'story';
    if (K.tipo === 'proposta') K.tipo = 'video';
    if (!FORMATOS_POST.some(([v]) => v === K.tipo)) K.tipo = 'reel';
    K.entrega ||= 'video'; K.slides ||= [];
    if (pre) {
      const [t, id] = pre.split(':');
      if (t === 'efeitos' && !K.efeitos.includes(id)) K.efeitos.push(id);
      if (t === 'estilos') K.estilo = id;
      S.param = ''; history.replaceState(null, '', '#/criar');
    }
    topo('Criar', 'reel, carrossel, story ou post · roteiro, vídeo ou imagens · eu produzo seguindo o CLAUDE.md');
    desenhar();
    carregarRascunho();
  }

  const guardarK = () => guardar(RASCUNHO, K);
  const redesenhar = () => {
    const m = root?.querySelector('.cr-main'), sd = root?.querySelector('.cr-side');
    const ym = m?.scrollTop, ys = sd?.scrollTop;
    desenhar();
    if (ym != null) root.querySelector('.cr-main').scrollTop = ym;
    if (ys != null) root.querySelector('.cr-side').scrollTop = ys;
  };

  // ── anexos: cada take/arquivo sobe para estudio/rascunhos/<id>/ na hora em que entra ──
  // assim nada se perde se a página recarregar ou se o pedido falhar; ao criar o pedido o servidor move tudo.
  const novoId = () => Array.from(crypto.getRandomValues(new Uint8Array(9)), (b) => (b % 36).toString(36)).join('');
  const rascunhoId = () => { if (!K.rascunhoId) { K.rascunhoId = novoId(); guardarK(); } return K.rascunhoId; };
  const urlDe = (a) => a.url || (a.file ? (a.url = URL.createObjectURL(a.file)) : a.arquivo ? f(a.arquivo) : '');
  let seq = 0;
  function novoArquivo(file, tipo, nota = '', take = null) {
    const a = { id: 'a' + (++seq) + Date.now().toString(36), file, nome: file.name, tipo, nota, tamanho: file.size, mime: file.type, take, estado: 'enviando' };
    arquivos.push(a);
    enviarArquivo(a);
    return a;
  }
  async function enviarArquivo(a) {
    a.estado = 'enviando'; a.erro = '';
    atualizarAnexos();
    try {
      const q = new URLSearchParams({ rascunho: rascunhoId(), destino: a.tipo, nome: a.nome, nota: a.nota || '', ...(a.take ? { meta: JSON.stringify({ take: a.take }) } : {}) });
      const r = await fetch('/api/upload?' + q, { method: 'POST', body: a.file });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.erro || 'HTTP ' + r.status);
      Object.assign(a, { arquivo: j.arquivo, nome: j.nome, estado: 'ok' });
    } catch (e) { a.estado = 'erro'; a.erro = e.message; toast(`Não salvou ${a.nome}: ${e.message}. Ele continua na lista para tentar de novo.`, 6000); }
    atualizarAnexos();
  }
  async function removerArquivo(a) {
    arquivos = arquivos.filter((x) => x !== a);
    if (a.arquivo) await fetch('/api/lixeira', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ caminho: a.arquivo }) }).catch(() => {});
    if (a.url && a.file) URL.revokeObjectURL(a.url);
    if (K.voz === 'anexo' && !arquivos.some((x) => x.tipo === 'voz')) { K.voz = 'vou-gravar'; guardarK(); }
  }
  // depois de recarregar a página: traz de volta o que já estava salvo no rascunho
  async function carregarRascunho() {
    if (!K.rascunhoId) return;
    const L = await fetch('/api/arquivos?rascunho=' + K.rascunhoId).then((r) => r.json()).catch(() => []);
    let novos = 0;
    for (const x of L) {
      if (arquivos.some((a) => a.arquivo === x.arquivo)) continue;
      const aj = (K.arqMeta || {})[x.arquivo] || {};
      arquivos.push({ id: 'a' + (++seq) + Date.now().toString(36), arquivo: x.arquivo, nome: x.nome, tipo: aj.tipo || x.destino, nota: aj.nota ?? x.nota, tamanho: x.tamanho, take: x.meta?.take || null, estado: 'ok',
        mime: /\.(mp4|mov)$/i.test(x.nome) || x.meta?.take?.video ? 'video/mp4' : /\.(webm|ogg|m4a|mp3|wav)$/i.test(x.nome) ? 'audio/webm' : /\.(png|jpe?g|webp|gif|svg)$/i.test(x.nome) ? 'image/*' : '' });
      novos++;
    }
    if (novos) { if (arquivos.some((a) => a.tipo === 'voz')) K.voz = 'anexo'; redesenhar(); toast(`${novos} arquivo(s) do rascunho recuperados`, 3000); }
  }
  // redesenha só o que mostra anexos (Criador e, se aberto, o painel de takes)
  function atualizarAnexos() {
    if (P) pintarTakes();
    if (S.view === 'criar' && root?.querySelector('.cr')) redesenhar();
  }

  // ── extração do roteiro ─────────────────────────────────────────────────
  const limpa = (s) => String(s || '').replace(/\*\*/g, '').replace(/`/g, '').replace(/<br\s*\/?>/gi, ' ').replace(/^["“”'\s]+|["“”'\s]+$/g, '').replace(/\s+/g, ' ').trim();
  const contaPalavras = (s) => (String(s).replace(/[/()]/g, ' ').match(/[\p{L}\p{N}]+/gu) || []).length;

  function extrairRoteiro(texto, fonte) {
    const L = texto.replace(/\r/g, '').split('\n');
    const h1 = L.find((l) => /^#\s+/.test(l)) || L.find((l) => l.trim() && !/^\s*\|/.test(l) && l.trim().length < 90) || '';
    const titulo = limpa(h1.replace(/^#+\s*/, '').replace(/^(roteiro|treatment|script)\s*[:—–-]\s*/i, ''));
    const blocos = [];
    const cel = (r) => r.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
    // 1) tabelas com uma coluna de fala
    for (let i = 0; i < L.length; i++) {
      if (!/^\s*\|/.test(L[i])) continue;
      const rows = [];
      while (i < L.length && (/^\s*\|/.test(L[i]) || (!L[i].trim() && /^\s*\|/.test(L[i + 1] || '')))) { if (L[i].trim()) rows.push(L[i]); i++; }
      const head = cel(rows[0]).map((c) => c.toLowerCase());
      const iF = head.findIndex((h) => /narra|fala|voz|locu|\bvo\b|você grava|texto falado/.test(h));
      if (iF < 0) continue;
      const iT = head.findIndex((h, k) => k !== iF && /tela|motion|visual|imagem|cena|v[ií]deo|b-?roll/.test(h));
      const iTe = head.findIndex((h, k) => k !== iF && /tempo|time|seg|dura/.test(h));
      for (const r of rows.slice(1)) {
        if (/^[\s|:-]+$/.test(r)) continue;
        const c = cel(r), fala = limpa(c[iF]);
        if (fala) blocos.push({ tempo: iTe >= 0 ? limpa(c[iTe]) : '', fala, tela: iT >= 0 ? limpa(c[iT]) : '' });
      }
    }
    // 2) legenda .srt
    if (!blocos.length && /-->/.test(texto)) {
      for (const b of texto.replace(/\r/g, '').split(/\n\s*\n/)) {
        const ls = b.trim().split('\n');
        const k = ls.findIndex((l) => /-->/.test(l));
        if (k < 0) continue;
        const fala = limpa(ls.slice(k + 1).join(' '));
        if (fala) blocos.push({ tempo: ls[k].split('-->')[0].trim().replace(/,\d+$/, ''), fala, tela: '' });
      }
    }
    // 3) texto corrido: frases entre aspas ou em negrito; senão, um bloco por parágrafo
    if (!blocos.length) {
      const corpo = L.filter((l) => !/^\s*#/.test(l) && !/^\s*(---|```)/.test(l));
      const citadas = corpo.flatMap((l) => [...l.matchAll(/\*\*\s*["“]?([^*]{6,}?)["”]?\s*\*\*|[“"]([^”"]{8,})[”"]/g)].map((m) => limpa(m[1] || m[2])));
      if (citadas.length >= 2) citadas.forEach((fala) => blocos.push({ tempo: '', fala, tela: '' }));
      else {
        let par = [];
        const fecha = () => { const t = limpa(par.join(' ')); if (t) blocos.push({ tempo: '', fala: t, tela: '' }); par = []; };
        for (const l of corpo) { if (!l.trim()) fecha(); else par.push(l.replace(/^\s*([-*]|\d+[.)])\s+/, '')); }
        fecha();
      }
    }
    return { fonte, titulo, texto: texto.slice(0, 80000), blocos, palavras: blocos.reduce((s, b) => s + contaPalavras(b.fala), 0) };
  }
  // sinais de que a extração por regra pegou o que não é fala (dossiê, storyboard, código, EN/PT misturados)
  function pareceDossie(r) {
    const t = r.texto;
    const marcadores = (t.match(/storyboard|dossi|assets?|cena|camadas|EN —|PT-BR —|public enum|```|\{\s*"/gi) || []).length;
    const falasLongas = r.blocos.filter((b) => b.fala.length > 420).length;
    const cobertura = r.palavras / Math.max(1, contaPalavras(t));   // quanto do documento virou fala
    if (t.length > 2500 && cobertura < 0.3) return true;
    return marcadores >= 6 && (falasLongas > 0 || r.blocos.length > 25 || cobertura < 0.45 || r.blocos.some((b) => /^(EN|PT-BR)\s*—/.test(b.fala)));
  }
  const durEstimada = () => (K.roteiro ? Math.round((K.roteiro.palavras / (K.wpm || 150)) * 60 + K.roteiro.blocos.length * 0.4) : 0);

  function aplicarRoteiro(r) {
    K.bruto = { nome: r.fonte, texto: r.texto };
    colar = false;
    // dossiês, briefings e roteiros sem tabela de falas: a leitura por regra não basta, vai para a IA
    if (!r.blocos.length || pareceDossie(r)) {
      K.roteiro = null; guardarK(); redesenhar();
      toast(r.blocos.length ? 'Esse documento tem mais que falas: use “Analisar com IA” para montar a produção.' : 'Não achei falas por regra. Use “Analisar com IA” para organizar o documento.', 6000);
      return;
    }
    K.roteiro = r;
    if (!K.titulo.trim() && r.titulo) K.titulo = r.titulo;
    if (!K.brief.trim()) {
      const telas = r.blocos.map((b) => b.tela).filter(Boolean);
      K.brief = `Seguir o roteiro anexo (${r.blocos.length} falas). Gancho: “${r.blocos[0].fala.slice(0, 140)}”${telas.length ? '\nNa tela, começar com: ' + telas[0].slice(0, 200) : ''}`;
    }
    if (K.voz === 'sem') K.voz = 'vou-gravar';
    feito = null; colar = false; guardarK(); redesenhar();
    toast(`${r.blocos.length} falas extraídas · ~${durEstimada()} s`);
  }

  async function lerArquivoRoteiro(file) {
    try {
      const r = await fetch('/api/extrair-texto?' + new URLSearchParams({ nome: file.name }), { method: 'POST', body: file });
      const j = await r.json();
      if (!r.ok) throw new Error(j.erro);
      for (const a of arquivos.filter((x) => x.tipo === 'roteiro')) removerArquivo(a);
      novoArquivo(file, 'roteiro', 'roteiro original');
      aplicarRoteiro(extrairRoteiro(j.texto, file.name));
    } catch (e) { toast('Não consegui ler o roteiro: ' + e.message, 5000); }
  }

  // projeto do pedido: o ambiente do passo 1 (ou o do menu); as listas de roteiros mostram ele primeiro
  const projetoK = () => (K.ambiente && C.ambientes[K.ambiente] ? K.ambiente : projetoRef());
  const nomeAmb = (a) => C.ambientes[a]?.nome || a || 'sem projeto';
  function carregarRots() {
    if (!rotsLista) { rotsLista = []; fetch('/api/roteiros').then((r) => r.json()).then((l) => { rotsLista = l; if (S.view === 'criar') redesenhar(); }).catch(() => {}); }
    return rotsLista;
  }
  // <option>s em dois grupos: deste projeto e de outros projetos (com o nome do projeto na frente)
  function opcoesPorProjeto(itens, rotulo) {
    const p = projetoK();
    const meus = itens.filter((x) => (x.amb || 'pedroborela') === p), outros = itens.filter((x) => (x.amb || 'pedroborela') !== p);
    const op = (x, comProj) => `<option value="${esc(x.valor)}">${comProj ? esc(nomeAmb(x.amb)) + ' · ' : ''}${esc(x.texto)}</option>`;
    const grupoMeu = meus.length
      ? `<optgroup label="${esc(rotulo)} de ${esc(nomeAmb(p))}">${meus.map((x) => op(x, false)).join('')}</optgroup>`
      : `<optgroup label="Nenhum ${esc(rotulo.toLowerCase())} em ${esc(nomeAmb(p))}"></optgroup>`;
    return grupoMeu + (outros.length ? `<optgroup label="Outros projetos · ${esc(rotulo.toLowerCase())}">${outros.map((x) => op(x, true)).join('')}</optgroup>` : '');
  }
  const docsDeRoteiro = () => C.pecas.flatMap((p) => p.docs.map((d) => ({ d, p }))).filter(({ d }) => /\.md$/i.test(d))
    .sort((a, b) => (/roteiro/i.test(b.d) ? 1 : 0) - (/roteiro/i.test(a.d) ? 1 : 0) || b.p.atualizadoMs - a.p.atualizadoMs);

  // ── tela ────────────────────────────────────────────────────────────────
  // ── análise por IA ──────────────────────────────────────────────────────
  let iaJob = null, iaT = null;
  async function analisarIA(refazer = false) {
    if (!K.bruto?.texto) return;
    const r = await fetch('/api/analisar', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ texto: K.bruto.texto, nome: K.bruto.nome, ambiente: K.ambiente, formato: K.formato, observacao: K.obsIA || '', modelo: K.modeloIA || 'opus', refazer }) });
    const j = await r.json();
    if (!r.ok) { toast('Não consegui analisar: ' + (j.erro || r.status), 5000); return; }
    iaJob = j; redesenhar(); espiarIA();
  }
  async function espiarIA() {
    clearTimeout(iaT);
    if (!iaJob) return;
    if (iaJob.estado === 'rodando') {
      const j = await (await fetch('/api/analise/' + iaJob.id)).json();
      iaJob = { ...iaJob, ...j };
      if (iaJob.estado === 'rodando') {
        const el = document.getElementById('iaTempo');
        if (el) el.textContent = `${Math.round((Date.now() - iaJob.inicio) / 1000)} s`;
        iaT = setTimeout(espiarIA, 1500);
        return;
      }
    }
    if (iaJob.estado === 'pronto') {
      K.plano = { plano: iaJob.plano, nome: iaJob.nome, modelo: iaJob.modelo, segundos: iaJob.segundos, custo: iaJob.custo, criadoEm: iaJob.criadoEm };
      iaJob = null; feito = null; guardarK(); redesenhar();
      toast(`Plano pronto: ${K.plano.plano.cenas.length} cenas, ${K.plano.plano.falas.length} falas`, 4000);
    } else if (iaJob.estado !== 'rodando') {
      toast('A análise falhou: ' + (iaJob.erro || iaJob.estado), 8000);
      console.error(iaJob.erro);
      iaJob = null; redesenhar();
    }
  }

  const fs2 = (t) => (t == null ? '' : `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, '0')}`);
  function aplicarPlano() {
    const P = K.plano.plano;
    const fxOk = (id) => C.efeitos.some((e) => e.id === id);
    const uniq = (a) => [...new Set(a)];
    K.roteiro = {
      fonte: K.plano.nome || 'análise IA', titulo: P.titulo, texto: K.bruto?.texto || '',
      blocos: P.falas.map((fl) => ({
        tempo: `${fs2(fl.inicio)}–${fs2(fl.fim)}`, fala: fl.texto,
        tela: P.cenas.filter((c) => c.inicio < fl.fim && c.fim > fl.inicio).map((c) => c.naTela).join(' · '),
      })),
    };
    K.roteiro.palavras = K.roteiro.blocos.reduce((s, b) => s + contaPalavras(b.fala), 0);
    K.efeitos = uniq(P.cenas.flatMap((c) => c.efeitos).filter(fxOk));
    if (P.estilo && C.estilos.some((e) => e.id === P.estilo)) K.estilo = P.estilo;
    if (TRILHAS.some((t) => t[0] === P.trilha)) K.trilha = P.trilha;
    K.sons = uniq((P.sfx || []).filter((id) => C.sons.some((s) => s.id === id)));
    K.assets = uniq([...K.assets, ...P.cenas.flatMap((c) => c.assets).filter((a) => a.acao === 'usar' && a.caminho && !a.caminho.startsWith('sfx_lib/') && C.assets.some((x) => x.path === a.caminho)).map((a) => a.caminho)]);
    if (!K.titulo.trim()) K.titulo = P.titulo;
    if (!K.brief.trim() || K.brief.startsWith('Seguir o roteiro anexo')) K.brief = P.resumo;
    K.duracaoLivre = true;
    if (K.voz === 'sem') K.voz = 'vou-gravar';
    feito = null; guardarK(); redesenhar();
    toast(`Aplicado: ${K.roteiro.blocos.length} falas, ${K.efeitos.length} efeitos, ${K.assets.length} assets`, 4000);
  }

  let recsLista = null;
  function opcoesRecriacoes() {
    if (!recsLista) { recsLista = []; fetch('/api/videoia').then((r) => r.json()).then((c) => { recsLista = (c.analises || []).flatMap((a) => (a.recriacoes || []).map((r) => ({ ...r, analise: a.id, dono: a.dono, projeto: a.projeto }))); if (S.view === 'criar') redesenhar(); }).catch(() => {}); }
    const atual = K.plano?.recriacao || K.origem?.recriacao;
    const itens = recsLista.filter((r) => !(r.analise === K.plano?.videoia && r.id === atual)).map((r) => ({ valor: r.analise + '|' + r.id, texto: (r.dono ? '@' + r.dono + ' · ' : '') + (r.titulo || r.id), amb: r.projeto }));
    return itens.length ? opcoesPorProjeto(itens, 'Recriações') : '<option value="" disabled>Nenhuma outra recriação: gere uma em Analisar vídeo → Recriar este vídeo</option>';
  }
  function blocoIA() {
    // plano vindo de "Recriar este vídeo": já está aplicado; refazer é lá na análise
    if (K.plano?.videoia) return `<div class="ia-bar"><div><b>${ico('timeline')}${esc(K.plano.nome || 'Recriação')}</b><small>plano de recriação · ${esc(K.plano.modelo || '')}</small></div>
        <select class="sel" data-cr-recria aria-label="Trocar por outra recriação"><option value="">Trocar por outra recriação…</option>${opcoesRecriacoes()}</select>
        <a class="btn sm ghost" href="#/videoia/${encodeURIComponent(K.plano.videoia)}">Rever na análise</a>
        <button class="btn sm ghost" data-cr="sem-plano" title="Volta o passo 2 para escolher outro roteiro, documento ou análise">Tirar o plano</button></div>` + planoHTML();
    if (!K.bruto?.texto) return '';
    const bar = `
      <div class="ia-bar">
        <div><b>${ico('roteiro')}${esc(K.bruto.nome || 'texto colado')}</b><small>${K.bruto.texto.length.toLocaleString('pt-BR')} caracteres</small></div>
        <input class="sel ia-obs" data-k="obsIA" value="${esc(K.obsIA || '')}" placeholder="opcional: o que você quer desse vídeo (ex.: versão em PT, 45 s, sem gameplay)">
        ${seletorIA([['opus', 'Opus · melhor'], ['sonnet', 'Sonnet · mais rápido']], (K.modeloIA || 'opus'), 'class="sel" data-k="modeloIA"')}
        ${iaJob ? `<span class="ia-rodando"><i></i>Analisando… <b id="iaTempo">0 s</b></span>`
          : `<button class="btn primary" data-cr="ia">${ico('efeitos')}${K.plano ? 'Refazer análise' : 'Analisar com IA'}</button>`}
      </div>
      ${!K.plano && !iaJob ? '<p class="cr-dica">A IA lê o documento inteiro e devolve as falas para gravar, as cenas com o que vai na tela, os efeitos da biblioteca que servem, os assets que já temos e o que falta. Roda no seu Claude Code; leva de 1 a 3 minutos.</p>' : ''}`;
    return bar + (K.plano ? planoHTML() : '');
  }

  function planoHTML() {
    const { plano: P, modelo, segundos, nome } = K.plano;
    const voce = P.precisa.map((x, i) => ({ ...x, i })).filter((x) => x.quem === 'voce');
    const claude = P.precisa.map((x, i) => ({ ...x, i })).filter((x) => x.quem !== 'voce');
    const item = (x) => `<label class="pl-chk ${x.feito ? 'ok' : ''}"><input type="checkbox" data-feito="${x.i}" ${x.feito ? 'checked' : ''}><span><b>${esc(x.item)}</b>${x.detalhe ? `<small>${esc(x.detalhe)}</small>` : ''}</span><em>${esc(x.tipo)}</em></label>`;
    const ACAO = { usar: '✓ já temos', criar: '✎ criar em código', gravar: '● você grava', capturar: '▣ capturar tela', obter: '↓ obter (licença)' };
    return `
    <div class="plano">
      <div class="pl-head">
        <div><span class="lbl">Plano de produção · ${esc(modelo)} · ${segundos ?? '?'} s · ${esc(nome || '')}</span><h3>${esc(P.titulo)}</h3><p>${esc(P.resumo)}</p>
          <small>${P.falas.length} falas · ${P.cenas.length} cenas · ~${Math.round(P.duracao)} s · ${esc(P.idioma)}</small></div>
        <div class="btns"><button class="btn primary" data-cr="aplicar">Aplicar ao pedido</button><button class="btn" data-cr="prompter-plano">${ico('sons')}Gravar as falas</button></div>
      </div>
      <div class="pl-grid">
        <div><h4>O que você precisa fazer</h4>${voce.map(item).join('') || '<small class="nada">nada</small>'}</div>
        <div><h4>O que eu faço em código</h4>${claude.map(item).join('') || '<small class="nada">nada</small>'}</div>
        <div>${P.riscos.length ? `<h4>Riscos</h4><ul class="pl-ul">${P.riscos.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>` : ''}
          ${P.perguntas.length ? `<h4>Perguntas</h4><ul class="pl-ul">${P.perguntas.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>` : ''}</div>
      </div>
      <h4 class="pl-sec">Cenas · onde vai cada coisa</h4>
      <div class="pl-cenas">${P.cenas.map((c, n) => `
        <div class="pl-cena">
          <div class="pl-t"><b>${n + 1}</b><span>${fs2(c.inicio)}–${fs2(c.fim)}</span></div>
          <div class="pl-c">
            <h5>${esc(c.titulo)}</h5>
            ${c.fala ? `<p class="pl-fala">“${esc(c.fala)}”</p>` : ''}
            <p class="pl-tela">${esc(c.naTela)}</p>
            ${c.efeitos.length ? `<div class="pl-fx">${c.efeitos.map((id) => { const e = C.efeitos.find((x) => x.id === id); return e ? `<button class="pl-fxi fx-pick fixo" data-prev="efeitos:${esc(id)}" title="${esc(e.faz || e.desc || '')}"><span class="thumb">${e.clip ? clipVideo(e.clip, e.preview) : e.preview ? `<img src="${f(e.preview)}" alt="">` : ''}</span>${esc(e.nome)}${e.status === 'referência' ? ' <em>ref.</em>' : ''}</button>` : `<span class="tag">${esc(id)}?</span>`; }).join('')}</div>` : ''}
            ${c.assets.length ? `<div class="pl-as">${c.assets.map((a) => { const ex = a.caminho && C.assets.find((x) => x.path === a.caminho); return `<div class="pl-a ${a.acao}">${ex && ['imagem', 'vetor'].includes(ex.kind) ? `<img src="${f(ex.path)}" alt="">` : ''}<span><b>${esc(ACAO[a.acao] || a.acao)}</b> ${esc(a.descricao)}${ex ? `<small>${esc(ex.path)}</small>` : ''}${a.busca ? `<small>busca sugerida: ${esc(a.busca)}</small>` : ''}</span>${a.acao !== 'usar' ? `<button class="btn sm ghost pl-buscar" data-buscar-cena="${n}" data-q="${esc(a.busca || a.descricao)}" data-desc="${esc(a.descricao)}" title="Procurar em bancos sem royalties">buscar livre</button>` : ''}</div>`; }).join('')}</div>` : ''}
            ${c.transicao ? `<small class="pl-tr">→ ${esc(c.transicao)}</small>` : ''}
          </div>
        </div>`).join('')}</div>
    </div>`;
  }

  function blocoRoteiro() {
    const R = K.roteiro;
    if (!R || colar) {
      return `
        <div class="cr-rot-fontes">
          <div class="drop" id="crRotDrop" data-zona="roteiro">${ico('roteiro')}<b>Solte o arquivo do roteiro</b><span>.md, .txt, .docx ou .srt · ou <label class="link">escolha<input type="file" accept=".md,.txt,.docx,.srt,.markdown" id="crRotFile" hidden></label></span></div>
          <div class="cr-rot-alt">
            <label><span class="lbl">Usar um roteiro que já está aqui</span>
              <select class="sel" id="crRotExist"><option value="">— escolha —</option>${opcoesPorProjeto(carregarRots().map((r) => ({ valor: 'rot:' + r.id, texto: r.titulo + (r.formato ? ' · ' + r.formato : ''), amb: r.ambiente })), 'Roteiros')}${opcoesPorProjeto(docsDeRoteiro().map(({ d, p }) => ({ valor: d, texto: p.titulo + ' · ' + d.split('/').pop(), amb: p.ambiente })), 'Documentos das peças')}</select></label>
            <button class="btn sm ghost" data-cr="colar">${colar ? 'Fechar' : 'Colar texto'}</button>
          </div>
        </div>
        ${colar ? `<div class="cr-colar"><textarea id="crColar" rows="8" placeholder="Cole aqui o roteiro: pode ser uma tabela (| tempo | fala | na tela |), falas entre aspas ou parágrafos."></textarea><button class="btn sm primary" data-cr="extrair">Extrair falas</button></div>` : ''}
        ${R && colar ? '<p class="cr-dica">O roteiro atual continua até você extrair outro.</p>' : ''}`;
    }
    const temTela = R.blocos.some((b) => b.tela), temTempo = R.blocos.some((b) => b.tempo);
    return `
      <div class="cr-rot-head">
        <div><b>${esc(R.titulo || 'Roteiro')}</b><small>${esc(R.fonte || 'texto colado')} · ${R.blocos.length} falas · ${R.palavras} palavras · <span id="crEst">~${durEstimada()} s</span> a
          <input type="number" class="wpm" data-k="wpm" value="${K.wpm}" min="80" max="240" step="5"> palavras/min</small></div>
        <div class="btns">
          <button class="btn primary" data-cr="prompter">${ico('sons')}Gravar com teleprompter</button>
          <button class="btn sm ghost" data-cr="copiar-falas">Copiar falas</button>
          <button class="btn sm ghost" data-cr="baixar-falas">Baixar .txt</button>
          <button class="btn sm ghost" data-cr="trocar">Trocar roteiro</button>
        </div>
      </div>
      <div class="cr-rot-tab">
        <table><thead><tr><th>#</th>${temTempo ? '<th>Tempo</th>' : ''}<th>Fala (você grava)</th>${temTela ? '<th>Na tela</th>' : ''}</tr></thead>
        <tbody>${R.blocos.map((b, i) => `<tr><td>${i + 1}</td>${temTempo ? `<td class="t">${esc(b.tempo)}</td>` : ''}<td class="fala">${esc(b.fala)}</td>${temTela ? `<td class="tela">${esc(b.tela)}</td>` : ''}</tr>`).join('')}</tbody></table>
      </div>`;
  }

  function desenhar() {
    const efs = C.efeitos.filter((e) => !fxCat || e.cat === fxCat);
    const cats = [...new Set(C.efeitos.map((e) => e.cat))];
    const estilos = [...C.estilos].sort((a, b) => b.usadoEm.length - a.usadoEm.length || (b.poster ? 1 : 0) - (a.poster ? 1 : 0));
    const foco = K.efeitos.length ? C.efeitos.find((e) => e.id === K.efeitos.at(-1)) : null;
    const est = durEstimada();
    const vozes = arquivos.filter((a) => a.tipo === 'voz');
    const anexos = arquivos.filter((a) => a.tipo === 'assets' || a.tipo === 'ref');
    const assetsSel = K.assets.map((p) => C.assets.find((a) => a.path === p) || { path: p, name: p.split('/').pop(), kind: ehImagem(p) ? 'imagem' : ehMidia(p) ? 'video' : 'doc' });
    const enviando = arquivos.filter((a) => a.estado === 'enviando').length, falhos = arquivos.filter((a) => a.estado === 'erro').length;
    const img = K.entrega === 'imagens';
    const passos = [
      ['cr-s0', 'O que criar', `${(FORMATOS_POST.find(([v]) => v === K.tipo) || [])[1] || ''} · ${(ENTREGAS.find(([v]) => v === K.entrega) || [])[1] || ''}`],
      ['cr-s1', img ? 'Sobre o post' : 'Sobre o vídeo', K.titulo.trim() ? K.formato : ''],
      ['cr-s2', img ? 'Texto' : 'Roteiro', img ? (K.slides.length ? `${K.slides.length} ${nomeImg(1)}${K.slides.length > 1 ? 's' : ''}` : '') : K.plano ? 'plano IA' : K.roteiro ? `${K.roteiro.blocos.length} falas` : ''],
      ['cr-s3', 'Estilo', K.estilo ? '1' : ''],
      ['cr-s4', 'Efeitos', K.efeitos.length ? String(K.efeitos.length) : ''],
      ['cr-s5', 'Som', K.sons.length ? `${K.sons.length} SFX` : ''],
      ['cr-s6', 'Voz e takes', vozes.length ? String(vozes.length) : ''],
      ['cr-s7', 'Assets', (K.assets.length + anexos.length + (K.web || []).length) ? String(K.assets.length + anexos.length + (K.web || []).length) : ''],
      ['cr-s8', img ? nomeImg() : 'Quadros-chave', quadrosValidos().filter((x) => x.q.arquivo).length ? String(quadrosValidos().filter((x) => x.q.arquivo).length) : ''],
    ];
    root.innerHTML = `
    <div class="cr">
      <nav class="cr-index" aria-label="Passos">
        ${passos.filter(([id]) => SECOES_DE[K.entrega].includes(id)).map(([id, nome, info], n) => `<button class="cr-ix" data-ir-passo="${id}"><b>${n}</b><span>${nome}</span>${info ? `<em>${esc(info)}</em>` : ''}</button>`).join('')}
        <div class="cr-ix-fim">
          ${enviando ? `<span class="cr-salvando"><i class="gira"></i>salvando ${enviando}…</span>` : falhos ? `<span class="cr-falhou">${falhos} não salvou</span>` : arquivos.length ? `<span class="cr-salvo">✓ ${arquivos.length} arquivo${arquivos.length > 1 ? 's' : ''} salvo${arquivos.length > 1 ? 's' : ''}</span>` : ''}
          <button class="btn sm ghost" data-go="pedidos">${ico('pedido')}Pedidos enviados</button>
        </div>
      </nav>
      <div class="cr-main">
        <section class="cr-step" id="cr-s0"><h2><span>0</span>O que criar</h2>${blocoOque()}</section>

        <section class="cr-step" id="cr-s1"><h2><span>1</span>${img ? 'Sobre o post' : 'Sobre o vídeo'}</h2>
          <div class="form cr-form">
            <label class="full"><span class="lbl">Título</span><input data-k="titulo" value="${esc(K.titulo)}" placeholder="ex.: O que é um webhook"></label>
            <label><span class="lbl">Ambiente</span><select data-k="ambiente"><option value="">—</option>${ambientes().map(([id, a]) => `<option value="${esc(id)}" ${K.ambiente === id ? 'selected' : ''}>${esc(a.nome)}</option>`).join('')}</select></label>
            <div class="full"><span class="lbl">Formato</span><div class="cr-opts">${FORMATOS.map(([v, l]) => `<button class="opt ${K.formato === v ? 'on' : ''}" data-set="formato" data-v="${v}"><i class="ar" style="aspect-ratio:${v.replace(':', '/')}"></i><b>${v}</b><small>${l}</small></button>`).join('')}</div></div>
            <div class="full"><span class="lbl">Duração</span>
              <div class="cr-opts dois">
                <button class="opt ${K.duracaoLivre ? 'on' : ''}" data-set="duracaoLivre" data-v="1"><b>Livre</b><small>dura o que a voz e o roteiro pedirem${est ? ` (estimativa ~${est} s)` : ''}</small></button>
                <button class="opt ${!K.duracaoLivre ? 'on' : ''}" data-set="duracaoLivre" data-v="0"><b>Aproximada</b><small>um alvo, pode variar um pouco</small></button>
              </div>
              ${!K.duracaoLivre ? `<label class="cr-dur"><span class="lbl">Alvo · ${K.duracao} s</span><input type="range" data-k="duracao" min="8" max="180" step="1" value="${K.duracao}">${est ? `<button class="btn sm ghost" data-cr="usar-est">usar ~${est} s do roteiro</button>` : ''}</label>` : ''}
            </div>
            <label class="full"><span class="lbl">O que o vídeo precisa dizer / mostrar</span><textarea data-k="brief" rows="4" placeholder="Gancho, mensagem principal, CTA. Se você enviar um roteiro no passo 2, eu preencho daqui.">${esc(K.brief)}</textarea></label>
            <label class="full"><span class="lbl">Cores / marca (opcional)</span><input data-k="paleta" value="${esc(K.paleta)}" placeholder="ex.: preto + verde #22C55E, General Sans"></label>
          </div>
        </section>

        <section class="cr-step" id="cr-s2">${img ? `<h2><span>2</span>Texto ${nomeImg() === 'Arte' ? 'da arte' : 'de cada ' + nomeImg(1)} <small>digite ou puxe de um roteiro do Estúdio</small></h2>${blocoSlides()}` : `<h2><span>2</span>Roteiro <small>opcional · arquivo, texto colado ou um roteiro do Estúdio</small></h2>${blocoRoteiro()}${blocoIA()}`}</section>

        <section class="cr-step" id="cr-s3"><h2><span>3</span>Estilo base <small>opcional · passe o mouse nos que já usamos</small></h2>
          ${pagEstilos(estilos).topo}
          <div class="cr-estilos">
            <button class="opt livre ${!K.estilo ? 'on' : ''}" data-set="estilo" data-v=""><b>Livre</b><small>sem estilo da biblioteca</small></button>
            ${pagEstilos(estilos).lista.map((e) => `<button class="fx-pick est ${K.estilo === e.id ? 'on' : ''}" data-set="estilo" data-v="${esc(e.id)}" data-prev="estilos:${esc(e.id)}">
              <div class="thumb">${e.clip ? clipVideo(e.clip) : e.poster ? `<img loading="lazy" src="${f(e.poster)}" alt="">` : `<div class="script"><span>${esc(e.cat)}</span><b>${esc(e.nome)}</b></div>`}${e.usadoEm.length ? '<span class="badge t">já usado</span>' : ''}</div>
              <b>${esc(e.nome)}</b></button>`).join('')}
          </div>
          ${pagEstilos(estilos).barra}
        </section>

        <section class="cr-step" id="cr-s4"><h2><span>4</span>Efeitos <small>clique para escolher, na ordem em que devem aparecer</small></h2>
          <div class="tools"><button class="chip ${!fxCat ? 'on' : ''}" data-fxcat="">Todos</button>${cats.map((c) => `<button class="chip ${fxCat === c ? 'on' : ''}" data-fxcat="${esc(c)}">${esc(c)}</button>`).join('')}</div>
          <div class="cr-fx">${efs.map((e) => {
            const n = K.efeitos.indexOf(e.id);
            return `<button class="fx-pick ${n >= 0 ? 'on' : ''}" data-fx="${esc(e.id)}" data-prev="efeitos:${esc(e.id)}">
              <div class="thumb">${e.clip ? clipVideo(e.clip, e.preview) : e.preview ? `<img loading="lazy" src="${f(e.preview)}" alt="">` : `<div class="ph">${ico('efeitos')}</div>`}
                ${n >= 0 ? `<span class="ordem">${n + 1}</span>` : ''}
                ${e.status === 'referência' ? '<span class="badge r ref">referência</span>' : ''}
              </div>
              <b>${esc(e.nome)}</b><small>${esc(e.faz || e.desc || '')}</small></button>`;
          }).join('')}</div>
        </section>

        <section class="cr-step" id="cr-s5"><h2><span>5</span>Som</h2>
          <div class="cr-opts wrap">${TRILHAS.map(([v, l, s]) => `<button class="opt ${K.trilha === v ? 'on' : ''}" data-set="trilha" data-v="${v}"><b>${l}</b><small>${s}</small></button>`).join('')}</div>
          <span class="lbl" style="display:block;margin:16px 0 8px">SFX de transição (opcional)</span>
          <div class="cr-sfx">${C.sons.map((s) => `<label class="sfx ${K.sons.includes(s.id) ? 'on' : ''}"><button class="x" data-play="${esc(s.path)}">▶</button><input type="checkbox" data-som="${esc(s.id)}" ${K.sons.includes(s.id) ? 'checked' : ''}><span>${esc(s.nome)}</span><small>${s.dur.toFixed(1)} s</small></label>`).join('')}</div>
        </section>

        <section class="cr-step" id="cr-s6"><h2><span>6</span>Voz</h2>
          <div class="cr-opts wrap">${VOZES.map(([v, l, s]) => `<button class="opt ${K.voz === v ? 'on' : ''}" data-set="voz" data-v="${v}"><b>${l}</b><small>${s}</small></button>`).join('')}</div>
          <div class="btns" style="margin-top:12px">
            ${K.roteiro ? `<button class="btn" data-cr="prompter">${ico('sons')}Gravar agora com teleprompter</button>` : '<span class="cr-dica">Envie um roteiro no passo 2 para gravar com teleprompter aqui.</span>'}
            <label class="btn ghost">${ico('subir')}Anexar arquivo de voz<input type="file" accept="audio/*,video/*" data-anexo="voz" multiple hidden></label>
          </div>
          ${vozes.length ? `<div class="cr-arqs">${vozes.map((a) => linhaAnexo(a)).join('')}</div>` : ''}
        </section>

        <section class="cr-step" id="cr-s7"><h2><span>7</span>Assets e referências <small>o que entra no vídeo e o que serve de inspiração</small></h2>
          <div class="cr-assets-bar">
            <button class="btn" data-cr="picker">${ico('assets')}Escolher do Estúdio</button>
            <button class="btn" data-cr="web">${ico('expandir')}Buscar na internet (sem royalties)</button>
            <span class="cr-dica">mídias das pastas, ou fotos, vídeos e sons livres da internet</span>
          </div>
          ${assetsSel.length ? `<div class="cr-sel-assets">${assetsSel.map((a) => `<div class="cr-sa" title="${esc(a.path)}"><div class="thumb contain">${thumbAsset(a)}</div><small>${esc(a.name)}</small><button class="x" data-tira-asset="${esc(a.path)}">✕</button></div>`).join('')}</div>` : ''}
          ${(K.web || []).length ? `<div class="cr-web">${K.web.map((w, i) => `<div class="cr-w" title="${esc(w.pagina || w.url)}">
            <span class="thumb">${/\.(jpe?g|png|webp|gif|svg)$/i.test(w.arquivo) ? `<img src="${f(w.arquivo)}" alt="">` : /\.(mp4|webm|mov|ogv)$/i.test(w.arquivo) ? `<video muted preload="metadata" src="${f(w.arquivo)}#t=0.5"></video>` : `<span class="ph">${ico('sons')}</span>`}</span>
            <span class="cr-w-t"><b>${esc(w.titulo)}</b><small>${esc(w.licenca)} · ${esc(w.fonte)}${w.cena ? ` · cena ${w.cena}` : ''}</small>${w.atribuicao ? '<span class="lic cred">crédito obrigatório</span>' : '<span class="lic livre">livre</span>'}</span>
            <button class="x" data-tira-web="${i}" title="Tirar do vídeo">✕</button></div>`).join('')}</div>` : ''}
          <div class="drop cr-drop" id="crDrop" data-zona="anexo">${ico('subir')}<b>Solte arquivos novos aqui</b><span>imagens, logos, vídeos, música, prints de referência · ou <label class="link">escolha<input type="file" multiple data-anexo="assets" hidden></label></span></div>
          ${anexos.length ? `<div class="cr-arqs">${anexos.map((a) => linhaAnexo(a, true)).join('')}</div>` : ''}
        </section>

        <section class="cr-step" id="cr-s8"><h2><span>8</span>${img ? `${nomeImg()} <small>uma imagem por ${nomeImg(1)} gerada no ChatGPT; em cada uma você escolhe: usar como final, o Claude fazer em código baseado nela, ou só com os assets</small>` : 'Quadros-chave <small>opcional · uma imagem por cena gerada no ChatGPT (Codex), para decidir se o vídeo se baseia nela ou só nos assets</small>'}</h2>${blocoQuadros()}</section>
      </div>

      <aside class="cr-side">
        <div class="cr-prev" id="crPrev">${previa(foco ? `efeitos:${foco.id}` : K.estilo ? `estilos:${K.estilo}` : '')}</div>
        <div class="cr-resumo">
          <h3>${esc(K.titulo || nomeNovo())}</h3>
          <dl class="facts">
            <dt>ambiente</dt><dd>${esc(C.ambientes[K.ambiente]?.nome || '—')}</dd>
            <dt>formato</dt><dd>${esc((FORMATOS_POST.find(([v]) => v === K.tipo) || [, K.tipo])[1])} · ${esc(K.formato)}${img ? ` · ${K.slides.length} ${nomeImg(1)}(s)` : ` · ${K.duracaoLivre ? `livre${est ? ` (~${est} s)` : ''}` : `~${K.duracao} s`}`}</dd>
            ${img ? `<dt>texto</dt><dd>${K.slides.filter((x) => x.titulo || x.texto).length} de ${K.slides.length} ${nomeImg(1)}(s) escrito(s)</dd>
            <dt>imagens</dt><dd>${(() => { const v = quadrosValidos(); if (!v.length) return 'nenhuma gerada'; const n = (e) => v.filter((x) => x.q.escolha === e).length; return [n('final') && `${n('final')} final`, n('codigo') && `${n('codigo')} em código`, n('assets') && `${n('assets')} só assets`].filter(Boolean).join(' · '); })()}</dd>`
              : `<dt>roteiro</dt><dd>${K.roteiro ? `${K.roteiro.blocos.length} falas` : '—'}</dd>`}
            <dt>estilo</dt><dd>${esc(C.estilos.find((e) => e.id === K.estilo)?.nome || 'livre')}</dd>
            ${img ? '' : `<dt>efeitos</dt><dd>${K.efeitos.length ? `<ol class="cr-ord">${K.efeitos.map((id, i) => `<li><span>${esc(C.efeitos.find((e) => e.id === id)?.nome || id)}</span><button class="x" data-sobe="${i}" title="Antes">↑</button><button class="x" data-tira-fx="${esc(id)}">✕</button></li>`).join('')}</ol>` : 'nenhum'}</dd>
            <dt>trilha</dt><dd>${esc(TRILHAS.find((t) => t[0] === K.trilha)?.[1])}</dd>
            ${K.sons.length ? `<dt>SFX</dt><dd>${K.sons.length}</dd>` : ''}
            <dt>voz</dt><dd>${esc(VOZES.find((v) => v[0] === K.voz)?.[1])}${vozes.length ? ` · ${vozes.length} arquivo${vozes.length > 1 ? 's' : ''}` : ''}</dd>`}
            ${K.assets.length || anexos.length || K.web?.length ? `<dt>assets</dt><dd>${K.assets.length} do Estúdio${anexos.length ? ` · ${anexos.length} novos` : ''}${K.web?.length ? ` · ${K.web.length} da internet` : ''}</dd>` : ''}
          </dl>
          ${feito ? `<div class="cr-ok"><b>Pedido criado ✓</b><p>Me mande no chat:</p><div class="cmd"><code>${esc(feito.prompt)}</code><button class="btn sm" data-copiar="${esc(feito.prompt)}">Copiar</button></div>
            <div class="btns"><button class="btn sm" data-doc="${esc(feito.pasta)}/PEDIDO.md">Ver PEDIDO.md</button><button class="btn sm ghost" data-cr="novo">Começar outro</button></div></div>`
            : `<button class="btn primary cr-go" data-cr="criar" ${K.titulo.trim() ? '' : 'disabled'}>Criar pedido</button>
               <p class="cr-dica">${K.titulo.trim() ? 'Grava o pedido em estudio/pedidos/. Depois é só me pedir para produzir.' : 'Dê um título para criar o pedido.'}</p>
               <button class="btn sm ghost" data-cr="limpar">Limpar rascunho</button>`}
        </div>
      </aside>
    </div>`;
    const vis = SECOES_DE[K.entrega];
    root.querySelectorAll('.cr-step').forEach((sec) => { sec.hidden = !vis.includes(sec.id); });
    let nPasso = 0; root.querySelectorAll('.cr-step:not([hidden]) > h2 > span').forEach((sp) => { sp.textContent = nPasso++; });
    if (img) root.querySelector('#cr-s1 [data-set="duracaoLivre"]')?.closest('.full')?.setAttribute('hidden', '');
    if (K.entrega === 'roteiro') root.querySelector('.cr-side')?.setAttribute('hidden', '');
    const v = root.querySelector('#crPrev video'); if (v) tocarClip(v);
    // índice lateral acompanha o passo visível na coluna da esquerda
    espiao?.disconnect();
    const main = root.querySelector('.cr-main');
    const visiveis = new Map();
    espiao = new IntersectionObserver((ents) => {
      for (const e of ents) visiveis.set(e.target.id, e.intersectionRatio);
      let melhor = null, r = 0;
      for (const [id, v2] of visiveis) if (v2 > r) { r = v2; melhor = id; }
      root.querySelectorAll('.cr-ix').forEach((b) => b.classList.toggle('on', b.dataset.irPasso === melhor));
    }, { root: main, threshold: [0, 0.15, 0.4, 0.7, 1] });
    main.querySelectorAll('.cr-step').forEach((sec) => espiao.observe(sec));
  }
  let espiao = null;
  // trocar o ambiente traz as cores da marca, a menos que o Pedro tenha escrito outras
  function paletaDoAmbiente() {
    const daMarca = Object.values(C.ambientes).map((a) => a.paleta).filter(Boolean);
    if (!K.paleta.trim() || daMarca.includes(K.paleta)) K.paleta = C.ambientes[K.ambiente]?.paleta || '';
  }

  function linhaAnexo(a, comTipo = false) {
    const i = a.id;
    const url = urlDe(a);
    const video = /^video\//.test(a.mime || '') || a.take?.video;
    const audio = !video && (/^audio\//.test(a.mime || '') || /\.(webm|ogg|m4a|mp3|wav)$/i.test(a.nome));
    const img = /^image\//.test(a.mime || '') || /\.(png|jpe?g|webp|gif|svg)$/i.test(a.nome);
    const est = a.estado === 'ok' ? '<span class="arq-ok" title="salvo no servidor">✓ salvo</span>' : a.estado === 'enviando' ? '<span class="arq-env"><i class="gira"></i>salvando</span>' : `<button class="btn sm perigo" data-reenviar="${i}" title="${esc(a.erro || '')}">falhou · tentar de novo</button>`;
    return `<div class="cr-arq ${audio || video || img ? 'com-audio' : ''}">
      <span>${a.take ? `<b>${a.take.de === a.take.ate ? `fala ${a.take.de + 1}` : `falas ${a.take.de + 1}–${a.take.ate + 1}`}</b> · ` : ''}${esc(a.nome)}</span><small>${fTam(a.tamanho)} ${est}</small>
      ${comTipo ? `<select class="sel" data-tipo-arq="${i}">${['assets', 'ref'].map((t) => `<option value="${t}" ${a.tipo === t ? 'selected' : ''}>${esc(TIPOS_ANEXO[t])}</option>`).join('')}</select>` : ''}
      <input class="sel" data-nota-arq="${i}" value="${esc(a.nota)}" placeholder="${a.tipo === 'voz' ? 'take, observação…' : 'o que é / onde usar'}">
      <button class="x" data-tira="${i}" title="Tirar">✕</button>
      ${video ? `<video class="cr-arq-v" controls playsinline preload="metadata" src="${url}"></video>` : audio ? `<audio controls preload="metadata" src="${url}"></audio>` : img ? `<img class="cr-arq-v" src="${url}" alt="">` : ''}
    </div>`;
  }

  function previa(spec) {
    if (!spec) return '<div class="ph"><b>Prévia</b>passe o mouse num estilo ou efeito</div>';
    const [t, id] = spec.split(':');
    const x = (t === 'efeitos' ? C.efeitos : C.estilos).find((e) => e.id === id);
    if (!x) return '';
    const m = x.clip ? `<video muted playsinline loop data-clip="${esc(x.clip.path)}|${x.clip.t || 0}|${x.clip.d || 4}"></video>`
      : x.preview || x.poster ? `<img src="${f(x.preview || x.poster)}" alt="">` : '';
    return `<div class="cr-prev-m">${m}</div><div class="cr-prev-t"><b>${esc(x.nome)}</b><small>${esc(x.faz || x.desc || '')}</small></div>`;
  }

  // ── seletor de assets do Estúdio ────────────────────────────────────────
  function abrirPicker() {
    const m = $('#modal');
    const marcados = new Set(K.assets);
    let q = '', kind = '', proj = '';
    const projetos = [...new Set(C.assets.map((a) => a.projeto))].sort();
    const lista = () => C.assets.filter((a) => ['imagem', 'vetor', 'video', 'audio', 'fonte'].includes(a.kind))
      .filter((a) => (!kind || a.kind === kind) && (!proj || a.projeto === proj) && (!q || a.path.toLowerCase().includes(q)))
      .filter((a) => !proj && !q && !kind ? noAmb(byId[a.projeto]) : true)
      .sort((a, b) => b.mtime - a.mtime).slice(0, 240);
    const grade = () => lista().map((a) => `<button class="pk ${marcados.has(a.path) ? 'on' : ''}" data-pk="${esc(a.path)}" title="${esc(a.path)}"><div class="thumb contain">${thumbAsset(a)}</div><small>${esc(a.name)}</small></button>`).join('') || '<div class="empty">Nada com esse filtro.</div>';
    m.innerHTML = `<div class="picker">
      <header><b>Escolher assets do Estúdio</b><input class="sel" id="pkQ" placeholder="buscar por nome ou pasta…">
        <select class="sel" id="pkProj"><option value="">${S.amb ? 'Ambiente atual' : 'Todos os projetos'}</option>${projetos.map((p) => `<option value="${esc(p)}">${esc(byId[p]?.titulo || p)}</option>`).join('')}</select>
        <button class="x" data-pkfim="0">✕</button></header>
      <div class="tools">${[['', 'Tudo'], ['imagem', 'Imagens'], ['vetor', 'Vetores'], ['video', 'Vídeos'], ['audio', 'Áudio'], ['fonte', 'Fontes']].map(([k, l]) => `<button class="chip ${kind === k ? 'on' : ''}" data-pkind="${k}">${l}</button>`).join('')}</div>
      <div class="pk-grade" id="pkGrade">${grade()}</div>
      <footer><span id="pkN">${marcados.size} selecionados</span><button class="btn ghost" data-pkfim="0">Cancelar</button><button class="btn primary" data-pkfim="1">Usar selecionados</button></footer>
    </div>`;
    m.hidden = false;
    const atualizar = () => { $('#pkGrade').innerHTML = grade(); $('#pkN').textContent = `${marcados.size} selecionados`; };
    $('#pkQ').oninput = (e) => { q = e.target.value.toLowerCase(); atualizar(); };
    $('#pkProj').onchange = (e) => { proj = e.target.value; atualizar(); };
    $('#pkQ').focus();
    m.onclick = (e) => {
      const b = e.target.closest('[data-pk],[data-pkind],[data-pkfim]');
      if (!b) { if (e.target === m) { m.hidden = true; } return; }
      e.stopPropagation();
      if (b.dataset.pk) { marcados.has(b.dataset.pk) ? marcados.delete(b.dataset.pk) : marcados.add(b.dataset.pk); b.classList.toggle('on'); $('#pkN').textContent = `${marcados.size} selecionados`; }
      else if (b.dataset.pkind != null) { kind = b.dataset.pkind; m.querySelectorAll('[data-pkind]').forEach((c) => c.classList.toggle('on', c.dataset.pkind === kind)); atualizar(); }
      else { if (b.dataset.pkfim === '1') { K.assets = [...marcados]; feito = null; guardarK(); } m.hidden = true; m.innerHTML = ''; redesenhar(); }
    };
  }

  // ── teleprompter com gravação ───────────────────────────────────────────
  let P = null;
  function abrirPrompter(blocos = K.roteiro?.blocos, titulo = K.roteiro?.titulo, fonte = fonteCriador) {
    if (!blocos?.length) { toast('Sem falas para mostrar: envie um roteiro ou aplique o plano da IA.'); return; }
    if (P) fecharPrompter();
    const el = document.createElement('div');
    el.className = 'prompter'; el.id = 'prompter';
    P = { el, blocos, titulo, fonte, i: 0, rolando: false, t: null, tam: lembrar('prompterTam', 46), espelho: false, rec: null, chunks: [], ini: 0, relogio: null, modo: lembrar('prompterModo', 'voz'), stream: null, medidor: null };
    document.body.appendChild(el);
    pintarPrompter();
    document.addEventListener('keydown', teclaPrompter, true);
  }
  function pintarPrompter() {
    const B = P.blocos;
    P.el.innerHTML = `
      <div class="pr-top">
        <b>${esc(P.titulo || K.titulo || 'Roteiro')}</b>${P.fonte.rotulo ? `<span class="pr-fonte">${esc(P.fonte.rotulo)}</span>` : ''}
        <span class="pr-pos">${P.i + 1} / ${B.length}</span>
        <div class="pr-modo"><button class="${P.modo === 'voz' ? 'on' : ''}" data-pr="modo-voz">Voz</button><button class="${P.modo === 'camera' ? 'on' : ''}" data-pr="modo-camera">Câmera</button></div>
        <span class="pr-nivel" title="nível do microfone"><i id="prNivel"></i></span>
        <span class="pr-nav">
          <button class="btn sm ghost" data-pr="inicio" title="Voltar ao início (Home)">⏮ Início</button>
          <button class="btn sm ghost" data-pr="voltar" title="Fala anterior (← ou ↑)">‹ Voltar</button>
          <button class="btn sm" data-pr="rolar">▶ Rolar</button>
          <button class="btn sm ghost" data-pr="avancar" title="Próxima fala (→ ou ↓)">Avançar ›</button>
        </span>
        <label class="pr-vel"><span>${K.wpm} palavras/min</span><input type="range" min="90" max="220" step="5" value="${K.wpm}" data-pr-wpm></label>
        <button class="btn sm ghost" data-pr="menor">A−</button><button class="btn sm ghost" data-pr="maior">A+</button>
        <button class="btn sm ghost" data-pr="espelho">Espelhar</button>
        <button class="btn sm primary" data-pr="gravar" id="prGravar">● Gravar</button>
        <span class="pr-rec" id="prRec"></span>
        <button class="btn sm ghost ${P.verTakes ? 'on' : ''}" data-pr="takes" id="prBtnTakes">Takes</button>
        <button class="x" data-pr="sair" title="Sair (Esc)">✕</button>
      </div>
      <div class="pr-meio ${P.verTakes ? 'com-takes' : ''}">
        <div class="pr-palco ${P.modo === 'camera' ? 'com-camera' : ''}">
          <video id="prCam" muted playsinline ${P.modo === 'camera' ? '' : 'hidden'}></video>
          <div class="pr-texto" style="font-size:${P.tam}px">
            ${B.map((b, k) => `<p data-pr-i="${k}" title="Clique para ir a esta fala; a próxima gravação começa daqui">${b.tempo ? `<small>${esc(b.tempo)}</small>` : ''}${esc(b.fala).replace(/\s\/\s/g, ' <i>/</i> ')}</p>`).join('')}
            <div class="pr-fim">fim · Esc para sair</div>
          </div>
        </div>
        <aside class="pr-takes" id="prTakes"></aside>
      </div>
      <div class="pr-dica"><span id="prAviso"></span>clique numa fala para ir até ela (dá para voltar durante a gravação) · roda do mouse rola à mão · espaço rola/pausa · ← → fala · Home início · R grava/para · Esc sai · <i>/</i> = respiro curto</div>`;
    P.el.onclick = cliquePrompter;
    ligarRolagemManual();
    P.el.querySelector('[data-pr-wpm]').oninput = (e) => { K.wpm = +e.target.value; guardarK(); P.el.querySelector('.pr-vel span').textContent = `${K.wpm} palavras/min`; };
    atualizarControles();
    pintarTakes();
    centralizar();
    prepararEntrada();
  }

  // takes gravados nesta peça: ouvir/assistir, regravar o mesmo trecho ou descartar, sem sair do teleprompter
  // de onde vêm/para onde vão os takes: o rascunho do Criador ou um pedido já enviado (adendo)
  const fonteCriador = {
    itens: () => arquivos.filter((a) => a.tipo === 'voz' && a.take),
    adicionar: (file, nota, take) => { novoArquivo(file, 'voz', nota, take); K.voz = 'anexo'; guardarK(); },
    remover: (a) => removerArquivo(a),
  };
  const takes = () => P.fonte.itens();
  function pintarTakes() {
    if (!P) return;
    const L = takes().sort((a, b) => a.take.de - b.take.de);
    const btn = P.el.querySelector('#prBtnTakes');
    if (btn) btn.textContent = L.length ? `Takes (${L.length})` : 'Takes';
    if (L.length && P.verTakes == null) { P.verTakes = true; P.el.querySelector('.pr-meio').classList.add('com-takes'); btn?.classList.add('on'); }
    const box = P.el.querySelector('#prTakes');
    if (!box) return;
    box.innerHTML = `<h5>Takes gravados</h5>
      ${L.length ? L.map((a, n) => {
        const i = a.id, url = urlDe(a);
        const faixa = a.take.de === a.take.ate ? `fala ${a.take.de + 1}` : `falas ${a.take.de + 1}–${a.take.ate + 1}`;
        return `<div class="pr-take">
          <div class="pr-take-h"><b>Take ${n + 1}</b><small>${faixa} · ${a.take.dur}${a.take.video ? ' · câmera' : ''}</small>${a.estado === 'ok' ? '<span class="arq-ok">✓ salvo</span>' : a.estado === 'enviando' ? '<span class="arq-env"><i class="gira"></i>salvando</span>' : `<button class="btn sm perigo" data-take-reenviar="${i}">falhou · tentar de novo</button>`}</div>
          ${a.take.video ? `<video controls playsinline preload="metadata" src="${url}"></video>` : `<audio controls preload="metadata" src="${url}"></audio>`}
          <div class="btns">
            <button class="btn sm" data-take-regravar="${i}" title="Descarta este take e grava de novo a partir da fala ${a.take.de + 1}">↺ Regravar</button>
            <button class="btn sm ghost" data-take-ir="${i}">Ir para a fala</button>
            <button class="btn sm ghost perigo-txt" data-take-descartar="${i}">Descartar</button>
          </div>
        </div>`;
      }).join('') : '<p class="pr-takes-vazio">Nenhum take ainda. Clique numa fala e aperte Gravar (ou R). Pode gravar quantas partes quiser, uma de cada vez.</p>'}`;
  }
  function soltarTake(id) {
    const a = takes().find((x) => x.id === id);
    if (!a) return null;
    P.el.querySelectorAll('#prTakes video, #prTakes audio').forEach((m) => { m.pause(); m.removeAttribute('src'); m.load(); });
    P.fonte.remover(a);
    return a;
  }
  function atualizarControles() {
    if (!P) return;
    const g = P.el.querySelector('#prGravar');
    g.textContent = P.rec ? '■ Parar' : P.modo === 'camera' ? '● Gravar vídeo' : '● Gravar voz';
    g.className = `btn sm ${P.rec ? 'perigo' : 'primary'}`;
    const r = P.el.querySelector('[data-pr="rolar"]');
    r.textContent = P.rolando ? '❚❚ Pausar' : '▶ Rolar'; r.classList.toggle('on', P.rolando);
    P.el.querySelector('[data-pr="espelho"]').classList.toggle('on', P.espelho);
    P.el.querySelector('.pr-texto').classList.toggle('espelho', P.espelho);
    P.el.querySelectorAll('.pr-modo button').forEach((b) => { b.disabled = !!P.rec; });
  }
  const aviso = (t) => { const a = P?.el.querySelector('#prAviso'); if (a) a.textContent = t ? t + ' · ' : ''; };

  // abre o microfone (e a câmera) já na abertura: mostra o nível e a prévia, e o erro de permissão aparece antes de gravar
  async function prepararEntrada() {
    pararEntrada();
    if (!navigator.mediaDevices?.getUserMedia) { aviso('Este navegador não deixa gravar aqui. Use o Chrome ou o Edge em http://127.0.0.1:4321'); return; }
    try {
      P.stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
        video: P.modo === 'camera' ? { width: { ideal: 1920 }, height: { ideal: 1080 }, facingMode: 'user' } : false,
      });
    } catch (e) {
      const msg = e.name === 'NotAllowedError' ? 'Permissão negada: clique no cadeado da barra de endereço e permita microfone' + (P.modo === 'camera' ? ' e câmera' : '')
        : e.name === 'NotFoundError' ? `Nenhum ${P.modo === 'camera' ? 'microfone/câmera' : 'microfone'} encontrado` : e.message;
      aviso('⚠ ' + msg);
      toast(msg, 6000);
      return;
    }
    if (!P) { return; }
    aviso('');
    const v = P.el.querySelector('#prCam');
    if (P.modo === 'camera') { v.srcObject = P.stream; v.play().catch(() => {}); }
    // medidor de nível
    try {
      P.ac = new AudioContext();
      const an = P.ac.createAnalyser(); an.fftSize = 512;
      P.ac.createMediaStreamSource(P.stream).connect(an);
      const buf = new Float32Array(an.fftSize);
      const passo = () => {
        if (!P || !P.ac) return;
        an.getFloatTimeDomainData(buf);
        let pico = 0; for (const x of buf) pico = Math.max(pico, Math.abs(x));
        const el = P.el.querySelector('#prNivel');
        if (el) { el.style.width = Math.min(100, pico * 140) + '%'; el.classList.toggle('alto', pico > 0.9); }
        P.medidor = requestAnimationFrame(passo);
      };
      passo();
    } catch { /* sem medidor */ }
  }
  function pararEntrada() {
    if (!P) return;
    cancelAnimationFrame(P.medidor);
    P.ac?.close().catch(() => {}); P.ac = null;
    P.stream?.getTracks().forEach((t) => t.stop()); P.stream = null;
  }

  // marca a fala atual sem mexer na rolagem (e registra a faixa de falas do take em gravação)
  function marcar() {
    P.el.querySelectorAll('[data-pr-i]').forEach((x) => { const k = +x.dataset.prI; x.className = k === P.i ? 'on' : k < P.i ? 'lido' : ''; });
    P.el.querySelector('.pr-pos').textContent = `${P.i + 1} / ${P.blocos.length}`;
    if (P.rec) { P.minF = Math.min(P.minF, P.i); P.maxF = Math.max(P.maxF, P.i); }
  }
  // rolagem com a roda do mouse, o dedo ou a barra: pausa o Rolar e a fala atual passa a ser a que está na linha de leitura
  function ligarRolagemManual() {
    const t = P.el.querySelector('.pr-texto');
    const recalcular = () => {
      clearTimeout(P.manualT);
      P.manualT = setTimeout(() => {
        if (!P) return;
        const linha = t.scrollTop + (P.modo === 'camera' ? t.clientHeight * 0.06 + 10 : t.clientHeight / 2);
        let melhor = 0, dist = Infinity;
        t.querySelectorAll('[data-pr-i]').forEach((p) => { const d = Math.abs(p.offsetTop + (P.modo === 'camera' ? 0 : p.offsetHeight / 2) - linha); if (d < dist) { dist = d; melhor = +p.dataset.prI; } });
        if (melhor !== P.i) { P.i = melhor; marcar(); }
      }, 160);
    };
    const manual = () => {
      cancelAnimationFrame(P.anim); clearTimeout(P.animT); P.animando = false;
      if (P.rolando) alternarRolagem(false);
      recalcular();
    };
    t.addEventListener('wheel', manual, { passive: true });
    t.addEventListener('touchmove', manual, { passive: true });
    t.addEventListener('scroll', () => { if (!P.animando) recalcular(); }, { passive: true });
  }
  function centralizar() {
    const p = P.el.querySelector(`[data-pr-i="${P.i}"]`);
    marcar();
    if (!p) return;
    // rolagem animada à mão: scrollIntoView suave não anda dentro do palco (grid com a câmera) em todo navegador
    const t = P.el.querySelector('.pr-texto');
    const alvo = Math.max(0, p.offsetTop - (P.modo === 'camera' ? t.clientHeight * 0.06 : (t.clientHeight - p.offsetHeight) / 2));
    const de = t.scrollTop, ini = performance.now(), dur = 520;
    cancelAnimationFrame(P.anim); clearTimeout(P.animT);
    let andou = false;
    P.animando = true;
    const passo = (agora) => {
      if (!P) return;
      andou = true;
      const k = Math.min(1, Math.max(0, (agora - ini) / dur)), e = 1 - Math.pow(1 - k, 3);
      t.scrollTop = de + (alvo - de) * e;
      if (k < 1) P.anim = requestAnimationFrame(passo);
      else setTimeout(() => { if (P) P.animando = false; }, 80);
    };
    P.anim = requestAnimationFrame(passo);
    // aba em segundo plano não roda animação: pula direto para a fala
    P.animT = setTimeout(() => { if (P && !andou) { t.scrollTop = alvo; setTimeout(() => { if (P) P.animando = false; }, 80); } }, 150);
  }
  function irFala(k) {
    P.i = Math.max(0, Math.min(P.blocos.length - 1, k));
    centralizar();
    if (P.rolando) agendar();
  }
  function agendar() {
    clearTimeout(P.t);
    const b = P.blocos[P.i];
    const ms = (contaPalavras(b.fala) / K.wpm) * 60000 + 500;
    P.t = setTimeout(() => { if (P.i < P.blocos.length - 1) irFala(P.i + 1); else alternarRolagem(false); }, ms);
  }
  function alternarRolagem(v = !P.rolando) {
    P.rolando = v;
    if (v) agendar(); else clearTimeout(P.t);
    atualizarControles();
  }
  async function alternarGravacao() {
    if (P.rec) { P.rec.stop(); return; }
    if (!P.stream) { await prepararEntrada(); if (!P?.stream) return; }
    const video = P.modo === 'camera';
    const tipos = video ? ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'] : ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg', 'audio/mp4'];
    const tipo = tipos.find((t) => MediaRecorder.isTypeSupported(t)) || '';
    P.chunks = [];
    try {
      P.rec = new MediaRecorder(P.stream, tipo ? { mimeType: tipo, audioBitsPerSecond: 192000, ...(video ? { videoBitsPerSecond: 10e6 } : {}) } : undefined);
    } catch (e) { toast('Não consegui iniciar a gravação: ' + e.message, 6000); P.rec = null; return; }
    P.rec.ondataavailable = (e) => { if (e.data.size) P.chunks.push(e.data); };
    P.rec.onstop = () => {
      clearInterval(P.relogio);
      const mime = P.rec.mimeType || tipo || (video ? 'video/webm' : 'audio/webm');
      const ext = mime.includes('mp4') ? (video ? 'mp4' : 'm4a') : mime.includes('ogg') ? 'ogg' : 'webm';
      const agora = new Date();
      const base = (K.titulo || 'take').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w]+/g, '-').slice(0, 30);
      const nome = `${video ? 'take' : 'voz'}_${base}_${agora.toTimeString().slice(0, 8).replace(/:/g, '')}.${ext}`;
      const dur = fDur((Date.now() - P.ini) / 1000);
      const de = Math.min(P.minF ?? P.deFala, P.deFala), ate = Math.max(P.maxF ?? P.i, P.i);
      const faixa = de === ate ? `fala ${de + 1}` : `falas ${de + 1}–${ate + 1}`;
      P.fonte.adicionar(new File(P.chunks, nome, { type: mime }), `${video ? 'vídeo com câmera' : 'voz'} · ${faixa} · ${dur}`, { de, ate, video, dur });
      P.rec = null;
      document.getElementById('prRec').textContent = '';
      if (P.fecharDepois) { fecharPrompter(); toast(`Take salvo: ${nome}`, 4000); return; }
      if (P.rolando) alternarRolagem(false);
      atualizarControles(); pintarTakes();
      toast(`Take gravado (${faixa}, ${dur}). Salvando no servidor… grave o próximo trecho ou regrave ao lado.`, 4500);
    };
    P.deFala = P.i; P.minF = P.i; P.maxF = P.i;
    P.rec.start(1000);
    P.ini = Date.now();
    P.relogio = setInterval(() => { const r = document.getElementById('prRec'); if (r) r.textContent = '● ' + fDur((Date.now() - P.ini) / 1000); }, 250);
    atualizarControles();
    if (!P.rolando) alternarRolagem(true);
  }
  function fecharPrompter() {
    if (!P) return;
    if (P.rec) { P.fecharDepois = true; P.rec.stop(); return; }
    clearTimeout(P.t); clearInterval(P.relogio);
    pararEntrada();
    document.removeEventListener('keydown', teclaPrompter, true);
    const aoFechar = P.fonte.aoFechar;
    P.el.remove(); P = null;
    if (aoFechar) aoFechar(); else redesenhar();
  }
  function cliquePrompter(e) {
    const b = e.target.closest('[data-pr],[data-pr-i],[data-take-regravar],[data-take-ir],[data-take-descartar],[data-take-reenviar]');
    if (!b) return;
    if (b.tagName === 'BUTTON') b.blur();   // senão o espaço (rolar/pausar) também "clica" no botão focado
    if (b.dataset.prI != null) return irFala(+b.dataset.prI);
    if (b.dataset.takeRegravar != null) {
      if (P.rec) return;
      const a = soltarTake(b.dataset.takeRegravar);
      if (!a) return;
      P.i = a.take.de; centralizar(); pintarTakes();
      toast(`Regravando a partir da fala ${a.take.de + 1}…`, 2500);
      return alternarGravacao();
    }
    if (b.dataset.takeIr != null) { const a = takes().find((x) => x.id === b.dataset.takeIr); if (a && !P.rec) irFala(a.take.de); return; }
    if (b.dataset.takeDescartar != null) { if (soltarTake(b.dataset.takeDescartar)) { pintarTakes(); toast('Take descartado (foi para a lixeira)'); } return; }
    if (b.dataset.takeReenviar != null) { const a = takes().find((x) => x.id === b.dataset.takeReenviar); if (a) (P.fonte.reenviar || enviarArquivo)(a); return; }
    switch (b.dataset.pr) {
      case 'inicio': irFala(0); break;
      case 'voltar': irFala(P.i - 1); break;
      case 'avancar': irFala(P.i + 1); break;
      case 'takes': P.verTakes = !P.verTakes; P.el.querySelector('.pr-meio').classList.toggle('com-takes', P.verTakes); b.classList.toggle('on', P.verTakes); setTimeout(centralizar, 60); break;
      case 'rolar': alternarRolagem(); break;
      case 'menor': case 'maior': P.tam = Math.max(24, Math.min(96, P.tam + (b.dataset.pr === 'maior' ? 6 : -6))); guardar('prompterTam', P.tam); P.el.querySelector('.pr-texto').style.fontSize = P.tam + 'px'; centralizar(); break;
      case 'espelho': P.espelho = !P.espelho; atualizarControles(); break;
      case 'modo-voz': case 'modo-camera': {
        const m = b.dataset.pr === 'modo-camera' ? 'camera' : 'voz';
        if (P.rec || m === P.modo) break;
        P.modo = m; guardar('prompterModo', m); pararEntrada(); pintarPrompter(); break;
      }
      case 'gravar': alternarGravacao(); break;
      case 'sair': fecharPrompter(); break;
    }
  }
  function teclaPrompter(e) {
    if (!P || e.target.matches?.('input')) return;
    const k = e.key;
    if ([' ', 'Escape', 'ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'PageDown', 'PageUp', 'Home', 'r', 'R'].includes(k)) { e.preventDefault(); e.stopPropagation(); }
    if (e.repeat && [' ', 'r', 'R'].includes(k)) return;   // tecla segurada não liga/desliga várias vezes
    if (k === 'Escape') { if (P.rec) P.rec.stop(); else fecharPrompter(); }
    else if (k === ' ') alternarRolagem();
    else if (k === 'ArrowDown' || k === 'ArrowRight' || k === 'PageDown') irFala(P.i + 1);
    else if (k === 'ArrowUp' || k === 'ArrowLeft' || k === 'PageUp') irFala(P.i - 1);
    else if (k === 'Home') irFala(0);
    else if (k === 'r' || k === 'R') alternarGravacao();
  }

  // ── estilo base em páginas ──
  function pagEstilos(estilos) {
    const n = Math.max(1, Math.ceil(estilos.length / POR_ESTILO));
    const idx = estilos.findIndex((e) => e.id === K.estilo);
    if (estPag == null) estPag = idx >= 0 ? Math.floor(idx / POR_ESTILO) + 1 : 1;
    estPag = Math.min(Math.max(1, estPag), n);
    const de = (estPag - 1) * POR_ESTILO, lista = estilos.slice(de, de + POR_ESTILO);
    const pagDoEscolhido = idx >= 0 ? Math.floor(idx / POR_ESTILO) + 1 : null;
    const topo = pagDoEscolhido && pagDoEscolhido !== estPag
      ? `<p class="cr-dica">Escolhido: <button class="lnk" data-cr="est-pag" data-v="${pagDoEscolhido}">${esc(estilos[idx].nome)} (página ${pagDoEscolhido})</button></p>` : '';
    // números com reticências quando houver muitas páginas: 1 … 4 5 6 … 10
    const nums = [...new Set([1, estPag - 1, estPag, estPag + 1, n])].filter((p) => p >= 1 && p <= n).sort((a, b) => a - b)
      .flatMap((p, i, a) => (i && p - a[i - 1] === 2 ? [p - 1, p] : [p]));   // reticência só quando esconde 2+ páginas
    const botoes = nums.flatMap((p, i) => [...(i && p - nums[i - 1] > 1 ? ['<span class="cr-pag-g">…</span>'] : []), `<button class="${p === estPag ? 'on' : ''}" data-cr="est-pag" data-v="${p}" ${p === estPag ? 'aria-current="page"' : ''} aria-label="Página ${p}">${p}</button>`]);
    const barra = n > 1 ? `<nav class="cr-pag" aria-label="Páginas de estilos">
        <button data-cr="est-pag" data-v="${estPag - 1}" ${estPag === 1 ? 'disabled' : ''} aria-label="Página anterior">‹</button>${botoes.join('')}<button data-cr="est-pag" data-v="${estPag + 1}" ${estPag === n ? 'disabled' : ''} aria-label="Próxima página">›</button>
        <small>${de + 1}–${de + lista.length} de ${estilos.length}</small></nav>` : '';
    return { lista, topo, barra };
  }

  const nomeNovo = () => (K.entrega === 'roteiro' ? 'Novo roteiro' : K.entrega === 'imagens' ? { carrossel: 'Novo carrossel', story: 'Novos stories', post: 'Novo post', reel: 'Nova capa de reel' }[K.tipo] || 'Novas imagens' : { story: 'Novo story em vídeo', post: 'Novo post em vídeo' }[K.tipo] || 'Novo vídeo');

  // ── passo 0: o que criar ──
  // ao trocar o texto todo (outro roteiro), as imagens geradas para o texto antigo deixam de valer
  const quadrosK = () => { K.quadros = {}; K.quadrosImg = {}; };
  function blocoOque() {
    const pode = PODE[K.tipo] || PODE.reel;
    return `<div class="cr-o"><span class="lbl">Formato</span><div class="cr-opts cr-fmts">${FORMATOS_POST.map(([v, l, ar]) => `<button class="opt ${K.tipo === v ? 'on' : ''}" data-cr="formato-post" data-v="${v}"><i class="ar" style="aspect-ratio:${ar.replace(':', '/')}"></i><b>${l}</b><small>${ar}</small></button>`).join('')}</div></div>
      <div class="cr-o"><span class="lbl">Entrega</span><div class="cr-opts cr-ents">${ENTREGAS.map(([v, l, d]) => `<button class="opt ${K.entrega === v ? 'on' : ''}" data-cr="entrega" data-v="${v}" ${pode.includes(v) ? '' : 'disabled title="não existe nesse formato"'}><b>${l}</b><small>${d}</small></button>`).join('')}</div></div>
      ${K.entrega === 'roteiro' ? `<div class="cr-rot-novo"><p class="cr-dica">Roteiros têm a área própria (briefing, ganchos, roteiro, auditoria). Este vai ser um roteiro de <b>${esc({ reel: 'Reel / vídeo', carrossel: 'Carrossel', story: 'Stories', post: 'Post de feed', video: 'vídeo' }[K.tipo] || K.tipo)}</b> (troque no Formato acima); depois, “Levar para Criar” traz o texto de volta para cá.</p>
        <div class="vi-linha"><input data-cr-assunto placeholder="Sobre o que é? Uma frase basta." value="${esc(K.titulo)}"><button class="btn primary" data-cr="ir-roteiro">Começar o roteiro</button></div></div>` : ''}`;
  }
  const formatoRoteiro = () => ({ post: 'imagem', video: 'reel' }[K.tipo] || K.tipo);
  async function irParaRoteiro() {
    const assunto = root.querySelector('[data-cr-assunto]')?.value.trim();
    if (!assunto) return toast('Escreva o assunto em uma frase.');
    try {
      const r = await fetch('/api/roteiros', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ assunto, formato: formatoRoteiro(), ambiente: K.ambiente || S.amb || 'pedroborela' }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.erro || 'erro ' + r.status);
      location.hash = '#/roteiros/' + j.id;
    } catch (e) { toast(e.message, 6000); }
  }
  function escolherFormato(v) {
    K.tipo = v;
    K.formato = (FORMATOS_POST.find(([x]) => x === v) || [])[2] || K.formato;
    if (!(PODE[v] || []).includes(K.entrega)) K.entrega = PODE[v][0] === 'roteiro' && PODE[v].includes('video') ? 'video' : PODE[v].includes('imagens') ? 'imagens' : PODE[v][0];
    garantirSlides();
  }
  function garantirSlides() {
    if (K.entrega !== 'imagens') return;
    const n = N_SLIDES[K.tipo] || 1;
    if (!K.slides.length) K.slides = Array.from({ length: n }, () => ({ titulo: '', texto: '', nota: '' }));
  }

  // ── texto de cada slide/tela (entrega: imagens) ──
  function blocoSlides() {
    carregarRots();
    const um = nomeImg(1), Um = um[0].toUpperCase() + um.slice(1), story = K.tipo === 'story';
    return `<div class="form cr-sl-fonte"><label class="full"><span class="lbl">Puxar de um roteiro do Estúdio</span><select data-cr-rot-slides><option value="">— escolha —</option>${opcoesPorProjeto(rotsLista.map((r) => ({ valor: r.id, texto: r.titulo + (r.formato ? ' · ' + r.formato : ''), amb: r.ambiente })), 'Roteiros')}</select></label></div>
      <ol class="cr-sl">${K.slides.map((sl, i) => `<li class="cr-sl-i">
        <div class="cr-sl-top"><b>${Um} ${i + 1}</b>${K.slides.length > 1 ? `<button class="x" data-cr="sl-tira" data-i="${i}" title="Tirar ${um} ${i + 1}" aria-label="Tirar ${um} ${i + 1}">✕</button>` : ''}</div>
        <div class="form">
          <label class="full"><span class="lbl">Texto principal</span><input data-sl="${i}" data-k2="titulo" placeholder="o que se lê primeiro, grande" value="${esc(sl.titulo)}"></label>
          <label class="full"><span class="lbl">Texto de apoio</span><textarea rows="2" data-sl="${i}" data-k2="texto" placeholder="opcional, menor">${esc(sl.texto)}</textarea></label>
          <label class="full"><span class="lbl">${story ? 'Imagem e interação' : 'Imagem / composição'}</span><input data-sl="${i}" data-k2="nota" placeholder="o que a imagem mostra${story ? '; enquete, caixinha, quiz…' : ''}" value="${esc(sl.nota)}"></label>
        </div></li>`).join('')}</ol>
      <div class="btns"><button class="btn sm" data-cr="sl-mais">+ ${um}</button></div>`;
  }
  async function puxarSlides(id) {
    try {
      const R = await (await fetch('/api/roteiros/' + encodeURIComponent(id))).json();
      const sl = R.slides?.length ? R.slides : (R.blocos || []).map((b) => ({ titulo: b.naTela || '', texto: b.fala || '', nota: '' }));
      if (!sl.length) return toast('Esse roteiro ainda não tem texto escrito.');
      K.slides = sl.map((x) => ({ titulo: x.titulo || '', texto: x.texto || '', nota: x.nota || '' }));
      if (!K.titulo.trim()) K.titulo = R.titulo || '';
      if (!K.brief.trim()) K.brief = [R.legenda ? 'Legenda:\n' + R.legenda : '', R.cta ? 'CTA: ' + R.cta : '', `Roteiro: estudio/roteiros/${R.id}/ROTEIRO.md`].filter(Boolean).join('\n\n');
      feito = null; guardarK(); redesenhar();
      toast(`${K.slides.length} ${nomeImg(1)}(s) do roteiro`);
    } catch { toast('Não consegui ler esse roteiro.'); }
  }

  // ── imagem por cena (vídeo) ou por slide (imagens): Codex CLI com o login do ChatGPT (sem API key) ──
  let codexSt = null, codexBuscando = false;
  const gerandoQd = {};   // índice → início
  async function statusCodex() {
    if (codexBuscando) return;
    codexBuscando = true;
    codexSt = await fetch('/api/codex/status' + (codexSt === null ? '' : '?forcar')).then((r) => r.json()).catch(() => ({ instalado: false }));
    codexBuscando = false;
    if (!K.qdModelo || !codexSt.modelos?.includes(K.qdModelo)) K.qdModelo = codexSt.padrao;
    redesenhar();
  }
  // o que ganha imagem: as cenas do roteiro (vídeo) ou os slides (imagens); a "chave" detecta texto trocado
  const itensQuadro = () => (K.entrega === 'imagens'
    ? (K.slides || []).map((sl) => ({ tela: [sl.titulo, sl.texto, sl.nota].filter(Boolean).join(' · '), fala: '', tempo: '', chave: `${sl.titulo}|${sl.texto}`, slide: sl }))
    : (K.roteiro?.blocos || []).map((b) => ({ tela: b.tela, fala: b.fala, tempo: b.tempo, chave: b.fala })));
  const qk = () => (K.entrega === 'imagens' ? 'quadrosImg' : 'quadros');
  const quadroDe = (i) => { const q = K[qk()]?.[i], it = itensQuadro()[i]; return q && it && q.fala === it.chave ? q : null; };
  const quadrosValidos = () => itensQuadro().map((b, i) => ({ i, b, q: quadroDe(i) })).filter((x) => x.q?.arquivo);
  const novoQuadro = (i) => { (K[qk()] ||= {}); return (K[qk()][i] = { fala: itensQuadro()[i].chave, versoes: [], escolha: K.entrega === 'imagens' ? 'codigo' : 'assets' }); };
  const ESCOLHAS = { video: [['quadro', 'Basear neste quadro'], ['assets', 'Só os assets']], imagens: [['final', 'Usar como final'], ['codigo', 'Claude em código'], ['assets', 'Só os assets']] };
  // imagens que podem ir como referência: assets do Estúdio, arquivos enviados e mídia da internet
  const MAX_REFS = 8;
  const candidatosRef = () => [...new Set([
    ...K.assets.filter(ehImagem),
    ...arquivos.filter((a) => a.estado === 'ok' && (a.tipo === 'assets' || a.tipo === 'ref') && ehImagem(a.arquivo)).map((a) => a.arquivo),
    ...(K.web || []).map((w) => w.arquivo).filter(ehImagem),
  ])];
  // as marcadas (toda imagem nova entra marcada; desmarcar fica guardado), na ordem em que vão para o ChatGPT
  const refsQuadro = () => candidatosRef().filter((p) => !(K.qdRefsFora || []).includes(p)).slice(0, MAX_REFS);
  function blocoRefs() {
    const cand = candidatosRef(), refs = refsQuadro();
    if (!cand.length) return '<p class="cr-dica">Para o ChatGPT usar fotos, logo ou referências, escolha imagens em <b>Assets</b>: elas aparecem aqui para marcar.</p>';
    return `<div class="qd-assets">
      <div class="qd-assets-top"><span class="lbl">Assets de referência</span><small>${refs.length} de ${cand.length} marcado${refs.length === 1 ? '' : 's'}${cand.length > MAX_REFS ? ` · o ChatGPT recebe até ${MAX_REFS}: desmarque as que não quer e as próximas entram` : ''} · o número é a ordem em que ele recebe (use no “como usar”)</small></div>
      <div class="qd-thumbs">${cand.map((p) => { const n = refs.indexOf(p) + 1; return `<button type="button" class="qd-th ${n ? 'on' : ''}" data-cr="qd-ref" data-p="${esc(p)}" aria-pressed="${!!n}" title="${esc(p.split('/').pop())}"><img src="${f(p)}" loading="lazy" alt=""><b>${n || ''}</b></button>`; }).join('')}</div>
      <label class="vi-campo"><span class="lbl">Como usar os assets (opcional)</span><textarea data-qd-uso rows="2" placeholder="ex.: foto 1 como fundo · logo (2) pequeno no canto inferior · cores da foto 3 · não mude o rosto da pessoa">${esc(K.qdUso || '')}</textarea></label>
    </div>`;
  }

  function blocoQuadros() {
    const L = itensQuadro(), img = K.entrega === 'imagens';
    if (!L.length) return `<p class="cr-dica">${img ? `Escreva o texto de cada ${nomeImg(1)} no passo 2.` : 'Carregue um roteiro no passo 2: cada cena dele ganha um quadro aqui.'}</p>`;
    if (!codexSt) { statusCodex(); return '<p class="cr-dica"><i class="gira"></i> verificando o Codex…</p>'; }
    if (!codexSt.instalado) return '<p class="cr-dica">Não achei o Codex CLI. No terminal: <code>npm i -g @openai/codex</code> e depois <code>codex login</code> com a conta do ChatGPT. <button class="lnk" data-cr="qd-recheck">Verificar de novo</button></p>';
    if (codexSt.login !== 'chatgpt') return `<p class="cr-dica">O Codex está ${codexSt.login === 'apikey' ? 'com API key' : 'sem login'}. Para usar a sua conta do ChatGPT, rode <code>codex login</code> no terminal e escolha "Sign in with ChatGPT". <button class="lnk" data-cr="qd-recheck">Verificar de novo</button></p>`;
    const faltam = L.filter((b, i) => !quadroDe(i)?.arquivo).length, rodando = Object.keys(gerandoQd).length;
    const esc2 = ESCOLHAS[img ? 'imagens' : 'video'];
    return `
      <div class="qd-bar">
        <span class="qd-ok">Conectado ao ChatGPT pelo Codex</span>
        <label class="qd-mod">modelo <select class="sel" data-qd-modelo>${codexSt.modelos.map((m) => `<option ${m === K.qdModelo ? 'selected' : ''}>${esc(m)}</option>`).join('')}</select></label>
        <button class="btn sm primary" data-cr="qd-todos" ${faltam && !rodando ? '' : 'disabled'}>${rodando ? `gerando ${rodando}…` : faltam ? `Gerar ${faltam === L.length ? 'todas' : `as ${faltam} que faltam`}` : 'Todas geradas'}</button>
      </div>
      ${blocoRefs()}
      <p class="cr-dica">Cerca de 30 s a 1 min por imagem, na cota do seu ChatGPT. ${img ? '“Usar como final” entrega a imagem do ChatGPT; “Claude em código” refaz com as suas fontes e o texto exato, seguindo a composição; “Só os assets” ignora a imagem.' : 'Em cada cena escolha se o vídeo segue o quadro (composição e cores, recriados em código) ou só os assets.'} Vai assim para o PEDIDO.md.</p>
      <div class="qd-grid ${img && K.tipo === 'carrossel' ? 'qd-45' : ''}">${L.map((b, i) => {
        const q = quadroDe(i), gerando = gerandoQd[i], tem = !!q?.arquivo;
        return `<div class="qd-card ${tem && q.escolha !== 'assets' ? 'base' : ''}">
          <div class="qd-img">${gerando ? '<span class="ph"><i class="gira"></i>gerando…</span>' : tem ? `<a href="${f(q.arquivo)}" target="_blank" title="abrir em tamanho real"><img src="${f(q.arquivo)}" alt=""></a>` : '<span class="ph">sem imagem</span>'}</div>
          <div class="qd-t"><small>${img ? `${nomeImg(1)} ${i + 1}` : `cena ${i + 1}${b.tempo ? ' · ' + esc(b.tempo) : ''}`}</small><p>${esc(b.tela || b.fala || '(sem texto)')}</p></div>
          ${q?.versoes?.length > 1 ? `<div class="qd-vers">${q.versoes.map((v) => `<button class="${v === q.arquivo ? 'on' : ''}" data-cr="qd-versao" data-i="${i}" data-arq="${esc(v)}"><img src="${f(v)}" alt=""></button>`).join('')}</div>` : ''}
          <textarea rows="2" data-qd-extra="${i}" placeholder="ajuste para esta imagem (opcional)">${esc(q?.extra || '')}</textarea>
          <button class="btn sm" data-cr="qd-gerar" data-i="${i}" ${gerando ? 'disabled' : ''}>${tem ? 'Gerar de novo' : 'Gerar imagem'}</button>
          <div class="qd-esc ${esc2.length === 3 ? 'tres' : ''}">${esc2.map(([v, l]) => `<button class="${(tem ? q.escolha === v : v === 'assets') ? 'on' : ''}" data-cr="qd-escolha" data-i="${i}" data-v="${v}" ${tem ? '' : 'disabled'}>${l}</button>`).join('')}</div>
        </div>`;
      }).join('')}</div>`;
  }

  async function gerarQuadroCena(i) {
    const b = itensQuadro()[i];
    if (!b || gerandoQd[i]) return;
    gerandoQd[i] = Date.now(); redesenhar();
    try {
      const img = K.entrega === 'imagens';
      const post = await fetch('/api/codex/quadro', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
        rascunho: rascunhoId(), cena: i, total: itensQuadro().length, bloco: img ? { titulo: b.slide.titulo, texto: b.slide.texto, nota: b.slide.nota } : { tela: b.tela, fala: b.fala },
        entrega: K.entrega, tipo: K.tipo, titulo: K.titulo, formato: K.formato,
        estilo: C.estilos.find((e) => e.id === K.estilo)?.nome || '', paleta: K.paleta, extra: quadroDe(i)?.extra || '', refs: refsQuadro(), usoAssets: K.qdUso || '', modelo: K.qdModelo,
      }) });
      let j = await post.json().catch(() => ({}));
      if (!post.ok) throw new Error(j.erro || 'erro ' + post.status);
      while (j.estado === 'rodando') { await new Promise((ok) => setTimeout(ok, 2500)); try { j = await fetch('/api/codex/job/' + j.id).then((r) => r.json()); } catch { /* de novo */ } }
      if (j.estado !== 'pronto') throw new Error(j.erro || 'o Codex não gerou a imagem');
      const q = quadroDe(i) || novoQuadro(i);
      q.versoes = [...(q.versoes || []), j.saida.arquivo].slice(-6);
      q.arquivo = j.saida.arquivo;
      feito = null; guardarK();
    } catch (e) { toast(`${K.entrega === 'imagens' ? nomeImg(1) : 'Cena'} ${i + 1}: ${e.message}`, 8000); }
    delete gerandoQd[i];
    redesenhar();
  }
  // duas de cada vez: mais que isso a conta do ChatGPT começa a segurar
  async function gerarTodosQuadros() {
    const fila = itensQuadro().map((b, i) => i).filter((i) => !quadroDe(i)?.arquivo && !gerandoQd[i]);
    const vez = async () => { while (fila.length) await gerarQuadroCena(fila.shift()); };
    await Promise.all([vez(), vez()]);
  }

  // ── criar o pedido ──────────────────────────────────────────────────────
  async function criar() {
    const b = root.querySelector('[data-cr="criar"]');
    b.disabled = true;
    // espera os envios em andamento e tenta de novo os que falharam
    for (let t = 0; arquivos.some((a) => a.estado === 'enviando') && t < 600; t++) { b.textContent = 'Terminando de salvar arquivos…'; await new Promise((r) => setTimeout(r, 500)); }
    const falhos = arquivos.filter((a) => a.estado === 'erro');
    if (falhos.length) {
      b.textContent = 'Tentando de novo…';
      await Promise.all(falhos.map((a) => enviarArquivo(a)));
      const ainda = arquivos.filter((a) => a.estado === 'erro');
      if (ainda.length && !await confirmar(`${ainda.length} arquivo(s) não salvaram`, `${ainda.map((a) => esc(a.nome)).join(', ')}<br><br>Criar o pedido sem eles? Eles continuam aqui e você pode mandá-los depois em Pedidos → Complementar.`, 'Criar sem eles')) {
        b.disabled = false; b.textContent = 'Criar pedido'; return;
      }
    }
    b.textContent = 'Criando…';
    const salvos = arquivos.filter((a) => a.estado === 'ok');
    const corpo = {
      ...K,
      bruto: undefined, arqMeta: undefined, qdModelo: undefined, qdRefs: undefined, qdRefsFora: undefined, qdUso: undefined, quadrosImg: undefined,
      usoAssets: K.qdUso || '',
      roteiro: K.entrega === 'imagens' ? null : K.roteiro ? { ...K.roteiro, wpm: K.wpm, durEstimada: durEstimada() } : null,
      slides: K.entrega === 'imagens' ? K.slides : [],
      quadros: quadrosValidos().map(({ i, b, q }) => ({ cena: i, tempo: b.tempo, arquivo: q.arquivo, escolha: q.escolha, extra: q.extra })),
      roteiro: K.roteiro ? { ...K.roteiro, wpm: K.wpm, durEstimada: durEstimada() } : null,
      rascunho: K.rascunhoId,
      arquivosMeta: salvos.map((a) => ({ arquivo: a.arquivo, tipo: a.tipo, nota: a.nota })),
    };
    const r = await fetch('/api/pedido', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) }).catch(() => null);
    if (!r?.ok) { b.disabled = false; b.textContent = 'Criar pedido'; toast('Não consegui criar o pedido. Os arquivos continuam salvos no rascunho.', 6000); return; }
    const { slug, pasta } = await r.json();
    feito = { slug, pasta, prompt: `Produza ${K.entrega === 'imagens' ? 'as imagens' : 'o vídeo'} do pedido ${pasta}/PEDIDO.md` };
    // o que não salvou fica na lista, ligado ao pedido novo, para mandar como adendo
    arquivos.filter((a) => a.estado === 'ok').forEach((a) => { if (a.url && a.file) URL.revokeObjectURL(a.url); });
    arquivos = arquivos.filter((a) => a.estado !== 'ok');
    K.rascunhoId = null; K.arqMeta = {}; guardarK();
    await carregar();
    rail();
    desenhar();
  }

  function adicionar(files, tipo) {
    for (const file of files) novoArquivo(file, tipo || 'assets');
    if (tipo === 'voz') K.voz = 'anexo';
    feito = null; guardarK(); redesenhar();
  }

  // ── eventos ─────────────────────────────────────────────────────────────
  const dentro = (e) => S.view === 'criar' && e.target.closest('#main .cr');
  document.addEventListener('click', async (e) => {
    if (!dentro(e)) return;
    const bc = e.target.closest('[data-buscar-cena]');
    if (bc) {
      const desc = bc.dataset.desc, n = +bc.dataset.buscarCena + 1;
      const tipo = /v[ií]deo|clipe|footage|gameplay|grava[cç][aã]o|filmagem|b-?roll/i.test(desc) ? 'video' : /\bsom\b|m[uú]sica|[aá]udio|trilha|ru[ií]do/i.test(desc) ? 'audio' : 'imagem';
      return Busca.abrir({ q: bc.dataset.q, tipo, contexto: `cena ${n}: ${desc}`, aoBaixar: (reg) => { (K.web ||= []).push({ ...reg, cena: n, para: desc }); feito = null; guardarK(); redesenhar(); } });
    }
    const b = e.target.closest('[data-set],[data-fx],[data-fxcat],[data-tira],[data-reenviar],[data-ir-passo],[data-tira-fx],[data-tira-asset],[data-tira-web],[data-sobe],[data-cr]');
    if (!b || e.target.closest('[data-play]')) return;
    const d = b.dataset;
    if (d.set) { K[d.set] = d.set === 'duracaoLivre' ? d.v === '1' : d.v; feito = null; }
    else if (d.fx) { const i = K.efeitos.indexOf(d.fx); if (i >= 0) K.efeitos.splice(i, 1); else K.efeitos.push(d.fx); feito = null; }
    else if (d.fxcat != null) fxCat = d.fxcat;
    else if (d.tira) { const a = arquivos.find((x) => x.id === d.tira); if (a) removerArquivo(a); }
    else if (d.reenviar) { const a = arquivos.find((x) => x.id === d.reenviar); if (a?.file) enviarArquivo(a); return; }
    else if (d.irPasso) { const el = root.querySelector('#' + d.irPasso); if (el) root.querySelector('.cr-main').scrollTo({ top: el.offsetTop - 12 }); return; }
    else if (d.tiraFx) K.efeitos = K.efeitos.filter((x) => x !== d.tiraFx);
    else if (d.tiraAsset) K.assets = K.assets.filter((x) => x !== d.tiraAsset);
    else if (d.tiraWeb) K.web.splice(+d.tiraWeb, 1);
    else if (d.sobe) { const i = +d.sobe; if (i > 0) [K.efeitos[i - 1], K.efeitos[i]] = [K.efeitos[i], K.efeitos[i - 1]]; }
    else if (d.cr) {
      switch (d.cr) {
        case 'criar': return criar();
        case 'est-pag': estPag = +d.v; break;
        case 'formato-post': escolherFormato(d.v); feito = null; break;
        case 'entrega': if ((PODE[K.tipo] || []).includes(d.v)) { K.entrega = d.v; garantirSlides(); feito = null; } break;
        case 'ir-roteiro': return irParaRoteiro();
        case 'sl-mais': K.slides.push({ titulo: '', texto: '', nota: '' }); feito = null; break;
        case 'sl-tira': K.slides.splice(+d.i, 1); feito = null; break;
        case 'qd-ref': {
          const fora = new Set(K.qdRefsFora || []);
          if (fora.has(d.p)) { if (refsQuadro().length >= MAX_REFS) { toast(`O ChatGPT recebe no máximo ${MAX_REFS} imagens: desmarque uma antes.`); return; } fora.delete(d.p); } else fora.add(d.p);
          K.qdRefsFora = [...fora]; break;
        }
        case 'qd-gerar': return gerarQuadroCena(+d.i);
        case 'qd-todos': return gerarTodosQuadros();
        case 'qd-escolha': { const q = quadroDe(+d.i); if (q) q.escolha = d.v; feito = null; break; }
        case 'qd-versao': { const q = quadroDe(+d.i); if (q) q.arquivo = d.arq; break; }
        case 'qd-recheck': codexSt = null; break;
        case 'novo': feito = null; K = padrao(); break;
        case 'limpar': if (K.rascunhoId && arquivos.some((a) => a.arquivo)) fetch('/api/lixeira', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ caminho: 'estudio/rascunhos/' + K.rascunhoId }) }).catch(() => {}); K = padrao(); arquivos = []; iaJob = null; break;
        case 'colar': colar = !colar; break;
        case 'trocar': colar = true; break;
        case 'extrair': { const t = $('#crColar').value; if (t.trim()) return aplicarRoteiro(extrairRoteiro(t, 'texto colado')); return; }
        case 'usar-est': K.duracao = durEstimada(); break;
        case 'prompter': return abrirPrompter();
        case 'sem-plano': if (!await confirmar('Tirar o plano de recriação?', 'O passo 2 volta para escolher outro roteiro, documento ou análise. O plano continua salvo na análise de vídeo.', 'Tirar o plano')) return; K.plano = null; K.roteiro = null; K.origem = null; quadrosK(); feito = null; break;
        case 'ia': return analisarIA(!!K.plano);
        case 'aplicar': return aplicarPlano();
        case 'prompter-plano': return abrirPrompter(K.plano.plano.falas.map((x) => ({ tempo: `${fs2(x.inicio)}–${fs2(x.fim)}`, fala: x.texto })), K.plano.plano.titulo);
        case 'picker': return abrirPicker();
        case 'web': return Busca.abrir({ q: '', aoBaixar: (reg) => { (K.web ||= []).push(reg); feito = null; guardarK(); redesenhar(); } });
        case 'copiar-falas': toast(await copiar(K.roteiro.blocos.map((x) => x.fala).join('\n\n')) ? 'Falas copiadas' : 'Não consegui copiar'); return;
        case 'baixar-falas': {
          const txt = `${K.roteiro.titulo || K.titulo}\n\n` + K.roteiro.blocos.map((x, i) => `${i + 1}. ${x.fala}`).join('\n\n') + '\n';
          const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/plain' }));
          a.download = `falas_${(K.titulo || 'roteiro').replace(/[^\w]+/g, '-')}.txt`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); return;
        }
      }
    }
    guardarK();
    redesenhar();
  });
  document.addEventListener('input', (e) => {
    if (!dentro(e)) return;
    const el = e.target;
    if (el.dataset.k) {
      K[el.dataset.k] = el.type === 'range' || el.type === 'number' ? +el.value : el.value; feito = null; guardarK();
      if (el.dataset.k === 'duracao') el.closest('label').querySelector('.lbl').textContent = `Alvo · ${el.value} s`;
      if (el.dataset.k === 'wpm') { const s = $('#crEst'); if (s) s.textContent = `~${durEstimada()} s`; }
      const h = root.querySelector('.cr-resumo h3'); if (el.dataset.k === 'titulo' && h) h.textContent = el.value || 'Novo vídeo';
      const go = root.querySelector('[data-cr="criar"]'); if (go) go.disabled = !K.titulo.trim();
    }
    if (el.dataset.qdUso != null) { K.qdUso = el.value; feito = null; guardarK(); }
    if (el.dataset.qdExtra != null) { const i = +el.dataset.qdExtra; if (itensQuadro()[i]) { const q = quadroDe(i) || novoQuadro(i); q.extra = el.value; guardarK(); } }
    if (el.dataset.sl != null) { const sl = K.slides[+el.dataset.sl]; if (sl) { sl[el.dataset.k2] = el.value; feito = null; guardarK(); } }
    if (el.dataset.crAssunto != null) { K.titulo = el.value; guardarK(); }
    if (el.dataset.notaArq) { const a = arquivos.find((x) => x.id === el.dataset.notaArq); if (a) { a.nota = el.value; if (a.arquivo) { (K.arqMeta ||= {})[a.arquivo] = { ...(K.arqMeta[a.arquivo] || {}), nota: a.nota }; guardarK(); } } }
  });
  document.addEventListener('change', async (e) => {
    if (!dentro(e)) return;
    const el = e.target;
    if (el.dataset.qdModelo != null) { K.qdModelo = el.value; guardarK(); return; }
    if (el.matches('[data-cr-rot-slides]') && el.value) return puxarSlides(el.value);
    if (el.dataset.qdRefs != null) { K.qdRefs = el.checked; guardarK(); return; }
    if (el.dataset.som) { K.sons = el.checked ? [...K.sons, el.dataset.som] : K.sons.filter((x) => x !== el.dataset.som); guardarK(); el.closest('.sfx').classList.toggle('on', el.checked); }
    else if (el.dataset.k && el.tagName === 'SELECT') { if (el.dataset.k === 'ambiente') paletaDoAmbiente(); guardarK(); redesenhar(); }
    else if (el.dataset.k === 'wpm') redesenhar();
    else if (el.dataset.tipoArq) { const a = arquivos.find((x) => x.id === el.dataset.tipoArq); if (a) { a.tipo = el.value; if (a.arquivo) { (K.arqMeta ||= {})[a.arquivo] = { ...(K.arqMeta[a.arquivo] || {}), tipo: a.tipo }; guardarK(); } } }
    else if (el.dataset.feito) { K.plano.plano.precisa[+el.dataset.feito].feito = el.checked; guardarK(); el.closest('.pl-chk').classList.toggle('ok', el.checked); }
    else if (el.dataset.anexo) adicionar(el.files, el.dataset.anexo);
    else if (el.id === 'crRotFile' && el.files[0]) lerArquivoRoteiro(el.files[0]);
    else if (el.matches('[data-cr-recria]') && el.value) {
      const [aid, rid] = el.value.split('|');
      try {
        const r = await fetch(`/api/videoia/${encodeURIComponent(aid)}/criador/${encodeURIComponent(rid)}?tipo=${encodeURIComponent(K.tipo === 'video' ? 'reel' : K.tipo)}`);
        const d = await r.json(); if (!r.ok) throw new Error(d.erro || 'erro ' + r.status);
        importarRecriacao(d);
      } catch (e) { toast('Não consegui trocar o plano: ' + e.message, 6000); }
    }
    else if (el.id === 'crRotExist' && el.value.startsWith('rot:')) {
      try { const R = await (await fetch('/api/roteiros/' + encodeURIComponent(el.value.slice(4)))).json(); importarRoteiro(R, { tipo: K.tipo === 'video' ? 'reel' : K.tipo }); }
      catch { toast('Não consegui ler esse roteiro.'); }
    }
    else if (el.id === 'crRotExist' && el.value) {
      const t = await (await fetch(f(el.value))).text();
      aplicarRoteiro(extrairRoteiro(t, el.value));
    }
  });
  // prévia grande acompanha o mouse
  document.addEventListener('mouseover', (e) => {
    if (S.view !== 'criar' || !root) return;
    const p = e.target.closest('[data-prev]');
    if (!p || p.dataset.prev === root.dataset.prev) return;
    root.dataset.prev = p.dataset.prev;
    const box = document.getElementById('crPrev');
    box.innerHTML = previa(p.dataset.prev);
    const v = box.querySelector('video'); if (v) tocarClip(v);
  });
  document.addEventListener('dragover', (e) => {
    if (S.view !== 'criar' || ![...e.dataTransfer.types].includes('Files')) return;
    e.preventDefault();
    document.querySelectorAll('#main .cr .drop').forEach((d) => d.classList.toggle('over', d.contains(e.target)));
  });
  document.addEventListener('drop', (e) => {
    if (S.view !== 'criar' || ![...e.dataTransfer.types].includes('Files')) return;
    e.preventDefault();
    const zona = e.target.closest('[data-zona]')?.dataset.zona;
    const files = [...e.dataTransfer.files];
    if (zona === 'roteiro' || (!zona && files.length === 1 && /\.(md|txt|docx|srt)$/i.test(files[0].name))) lerArquivoRoteiro(files[0]);
    else adicionar(files, files.every((x) => /^audio\//.test(x.type)) && zona !== 'anexo' ? 'voz' : 'assets');
  });

  // vindo da área "Criar roteiro": as falas (ou os slides) viram o roteiro do pedido e do teleprompter
  function importarRoteiro(r, { tipo } = {}) {
    K ||= { ...padrao(), ...lembrar(RASCUNHO, {}) };
    const fmt = r.briefing?.formato;
    // destino: o escolhido no roteiro; sem escolha, o formato do próprio roteiro
    const alvo = tipo || (fmt === 'imagem' ? 'post' : ['carrossel', 'story'].includes(fmt) ? fmt : 'reel');
    const imagens = alvo === 'carrossel' || alvo === 'post' || (alvo === 'story' && r.slides?.length);
    if (imagens) {
      K.tipo = alvo;
      K.formato = (FORMATOS_POST.find(([v]) => v === K.tipo) || [])[2] || K.formato;
      K.entrega = 'imagens';
      // roteiro de fala vira slides: o que aparece na tela é o texto principal, a fala é o apoio
      const base = r.slides?.length ? r.slides.map((x) => ({ titulo: x.titulo || '', texto: x.texto || '', nota: x.nota || '' })) : (r.blocos || []).map((b) => ({ titulo: b.naTela || '', texto: b.fala || '', nota: '' }));
      K.slides = alvo === 'post' ? base.slice(0, 1) : base;
      quadrosK();
      K.titulo = r.titulo || K.titulo; K.ambiente = r.ambiente || K.ambiente;
      K.brief = [r.legenda ? 'Legenda:\n' + r.legenda : '', r.cta ? 'CTA: ' + r.cta : '', `Roteiro: estudio/roteiros/${r.id}/ROTEIRO.md`].filter(Boolean).join('\n\n');
      feito = null; guardarK();
      location.hash = '#/criar';
      toast(`${K.slides.length} ${nomeImg(1)}(s) do roteiro no Criar (imagens)`);
      return;
    }
    K.entrega = 'video';
    quadrosK();
    if (alvo === 'story') { K.tipo = 'story'; K.formato = '9:16'; }
    const carr = r.briefing?.formato === 'carrossel';
    const blocos = carr
      ? (r.slides || []).map((s) => ({ tempo: '', fala: s.texto, tela: s.titulo }))
      : (r.blocos || []).map((b) => ({ tempo: b.seg ? b.seg + ' s' : '', fala: b.fala, tela: b.naTela }));
    K.roteiro = { fonte: 'Criar roteiro · ' + r.id, titulo: r.titulo, texto: blocos.map((b) => b.fala).join('\n\n'), blocos, palavras: blocos.reduce((s, b) => s + contaPalavras(b.fala), 0) };
    if (alvo !== 'story') { K.tipo = 'reel'; K.formato = '9:16'; }
    K.titulo = r.titulo || K.titulo;
    K.ambiente = r.ambiente || K.ambiente;
    const g = r.ganchos?.[r.ganchoEscolhido];
    K.brief = [g ? 'Gancho: ' + g.texto : '', r.legenda ? 'Legenda:\n' + r.legenda : '', r.cta ? 'CTA: ' + r.cta : '', `Roteiro: estudio/roteiros/${r.id}/ROTEIRO.md`].filter(Boolean).join('\n\n');
    if (+r.briefing?.duracao) { K.duracao = +r.briefing.duracao; K.duracaoLivre = false; }
    if (K.voz === 'sem' && !carr) K.voz = 'vou-gravar';
    guardarK();
    location.hash = '#/criar';
    toast(`${blocos.length} falas do roteiro no Criar (${alvo === 'story' ? 'story em vídeo' : 'vídeo'})`);
  }

  // vindo de "Recriar este vídeo" (Analisar vídeo): o plano já convertido no servidor (recriar.mjs → paraCriador)
  function importarRecriacao(d) {
    K ||= { ...padrao(), ...lembrar(RASCUNHO, {}) };
    quadrosK();
    Object.assign(K, {
      tipo: d.tipo, formato: d.formato, entrega: d.entrega, titulo: d.titulo || K.titulo, ambiente: d.ambiente || K.ambiente, brief: d.brief || '',
      estilo: C.estilos.some((e) => e.id === d.estilo) ? d.estilo : '', trilha: TRILHAS.some((t) => t[0] === d.trilha) ? d.trilha : K.trilha,
      efeitos: (d.efeitos || []).filter((id) => C.efeitos.some((e) => e.id === id)), sons: (d.sons || []).filter((id) => C.sons.some((x) => x.id === id)),
      assets: (d.assets || []).filter((p) => C.assets.some((x) => x.path === p)), web: [],
      roteiro: d.roteiro || null, plano: d.plano ? { ...d.plano, videoia: d.origem?.videoia } : null, bruto: null, slides: d.slides || [], origem: d.origem || null,
    });
    if (d.entrega === 'video') { K.duracao = d.duracao || K.duracao; K.duracaoLivre = false; if (K.voz === 'sem') K.voz = 'vou-gravar'; }
    feito = null; colar = false; guardarK();
    location.hash = '#/criar';
    if (S.view === 'criar' && root) redesenhar();
    toast(d.entrega === 'imagens' ? `${K.slides.length} ${nomeImg(1)}(s) da recriação no Criar` : `Recriação no Criar: ${K.roteiro?.blocos.length || 0} cenas, ${K.efeitos.length} efeitos, ${K.assets.length} assets`, 5000);
  }

  // o assistente flutuante não vê o estado dos botões na tela: o Criar conta o que está escolhido
  let antesDaIA = null;
  window.Assistente?.registrar('criar', {
    ativo: () => false,
    acoes: 'titulo (texto) · brief (o que o post/vídeo diz e mostra) · paleta (cores/marca) · tipo (reel | carrossel | story | post | video) · entrega (roteiro | video | imagens, conforme o formato permite) · slide.titulo / slide.texto / slide.nota (texto principal, apoio e o que a imagem mostra do slide N, com indice) · adicionarSlide (valor = texto principal) · removerSlide (indice) · usoAssets (como usar as imagens de referência) · duracao (segundos, vídeo)',
    aplicar: (acoes) => {
      antesDaIA = JSON.stringify(K);
      const feitoLista = [];
      const slide = (n) => { const i = Math.max(0, (Number(n) || 1) - 1); while (K.slides.length <= i) K.slides.push({ titulo: '', texto: '', nota: '' }); return K.slides[i]; };
      for (const { campo, valor = '', indice } of acoes) {
        const v = String(valor).slice(0, 4000);
        if (campo === 'titulo' || campo === 'brief' || campo === 'paleta') { K[campo] = v; feitoLista.push({ titulo: 'título', brief: 'brief', paleta: 'cores/marca' }[campo] + ' atualizado'); }
        else if (campo === 'tipo' && FORMATOS_POST.some(([x]) => x === v)) { escolherFormato(v); feitoLista.push('formato: ' + (FORMATOS_POST.find(([x]) => x === v) || [])[1]); }
        else if (campo === 'entrega' && (PODE[K.tipo] || []).includes(v)) { K.entrega = v; garantirSlides(); feitoLista.push('entrega: ' + (ENTREGAS.find(([x]) => x === v) || [])[1]); }
        else if (campo.startsWith('slide.')) { const k = campo.slice(6); if (['titulo', 'texto', 'nota'].includes(k)) { slide(indice)[k] = v; feitoLista.push(`${nomeImg(1)} ${indice || 1}: ${{ titulo: 'texto principal', texto: 'apoio', nota: 'imagem' }[k]}`); } }
        else if (campo === 'adicionarSlide') { K.slides.push({ titulo: v, texto: '', nota: '' }); feitoLista.push(`novo ${nomeImg(1)} (${K.slides.length})`); }
        else if (campo === 'removerSlide' && K.slides.length > 1) { const i = (Number(indice) || 0) - 1; if (i >= 0 && i < K.slides.length) { K.slides.splice(i, 1); feitoLista.push(`${nomeImg(1)} ${i + 1} removido`); } }
        else if (campo === 'usoAssets') { K.qdUso = v; feitoLista.push('como usar os assets'); }
        else if (campo === 'duracao' && Number(v) > 0) { K.duracao = Math.round(Number(v)); K.duracaoLivre = false; feitoLista.push(`duração ~${K.duracao} s`); }
      }
      feito = null; guardarK();
      if (S.view === 'criar' && root?.querySelector('.cr')) redesenhar();
      // junta as mudanças do mesmo slide numa linha só ("slide 2: texto principal, apoio, imagem")
      const porSlide = new Map(), resto = [];
      for (const t of feitoLista) { const m = t.match(/^(\S+ \d+): (.+)$/); if (m) porSlide.set(m[1], [...(porSlide.get(m[1]) || []), m[2]]); else resto.push(t); }
      return [...new Set(resto), ...[...porSlide].map(([k, v]) => `${k}: ${[...new Set(v)].join(', ')}`)];
    },
    desfazer: () => { if (!antesDaIA) return false; K = JSON.parse(antesDaIA); antesDaIA = null; guardarK(); if (S.view === 'criar') redesenhar(); return true; },
    contexto: () => K ? JSON.stringify({ formato: K.tipo, entrega: K.entrega, titulo: K.titulo, tamanho: K.formato, textoSlides: K.entrega === 'imagens' ? K.slides : undefined, roteiro: K.entrega !== 'imagens' && K.roteiro ? K.roteiro.blocos.length + ' falas' : undefined, estilo: K.estilo || 'livre', efeitos: K.efeitos, trilha: K.entrega === 'video' ? K.trilha : undefined, voz: K.entrega === 'video' ? K.voz : undefined, assets: K.assets.length, imagensGeradas: quadrosValidos().map(({ i, q }) => ({ item: i + 1, escolha: q.escolha })) }).slice(0, 4000) : '',
  });
  return { montar, importarRoteiro, importarRecriacao, repintarTakes: () => pintarTakes(), prompter: (blocos, titulo, fonte) => { K ||= { ...padrao(), ...lembrar(RASCUNHO, {}) }; abrirPrompter(blocos, titulo, fonte); } };
})();
