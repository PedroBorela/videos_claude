// Analytics do Instagram: prints do Insights → a IA lê os números → o Pedro confere e liga à peça do Estúdio →
// taxas normalizadas → análise (o que funciona, o que melhorar, 3 próximos roteiros). A API da Meta entra depois
// como mais uma fonte dos mesmos campos. Rotas em /api/analytics/…
'use strict';

window.Analytics = (() => {
  let trocarToken = false, visaoComAn = lembrar('an.visaoCom', 'curtidos');
  let meta = { conectado: false }, sync = null, guiaAberto = false, postAberto = null, lendoApp = null, leituraApp = null;
  let root = null, dados = null, analises = [], aberta = null, fila = [], ordem = lembrar('an.ordem', ['data', -1]), job = null, destaque = new Set();
  let modelo = lembrar('an.modelo', 'opus');
  const M = [['visualizacoes', 'Visualizações'], ['alcance', 'Alcance'], ['curtidas', 'Curtidas'], ['comentarios', 'Comentários'], ['salvamentos', 'Salvamentos'], ['compartilhamentos', 'Compart.'], ['seguidoresGanhos', 'Seguidores'], ['visitasPerfil', 'Visitas ao perfil'], ['tempoMedioSeg', 'Tempo médio (s)'], ['retencao3s', 'Retenção 3 s']];
  const METRICAS_TXT = [['visualizacoes', 'Visualizações'], ['alcance', 'Contas alcançadas'], ['curtidas', 'Curtidas'], ['comentarios', 'Comentários'], ['salvamentos', 'Salvamentos'], ['compartilhamentos', 'Compartilhamentos'], ['seguidoresGanhos', 'Seguidores ganhos'], ['visitasPerfil', 'Visitas ao perfil'], ['tempoMedioSeg', 'Tempo médio'], ['retencao3s', 'Retenção 3 s']];
  const TX = [['envioSalvo', 'Salvo+envio / alcance'], ['seguidor', 'Seguidor / alcance'], ['comentario', 'Coment. / alcance']];
  const FORM = [['reel', 'Reel'], ['carrossel', 'Carrossel'], ['imagem', 'Imagem'], ['story', 'Story']];
  const OBJ = { saves: 'salvamentos', shares: 'compartilhamentos', comments: 'comentários', follows: 'seguidores' };
  // cada ambiente tem a sua conta do Instagram: em "Todos", vale a do ambiente em foco
  const ambConta = () => (S.amb && S.amb !== 'kit' && C?.ambientes?.[S.amb] ? S.amb : Object.entries(C?.ambientes || {}).find(([k, a]) => a.foco && k !== 'kit')?.[0] || '');
  let contas = [];
  const api = async (rota, metodo = 'GET', corpo, bruto = false) => {
    if (/^\/api\/(analytics|meta)\//.test(rota)) rota += (rota.includes('?') ? '&' : '?') + 'amb=' + encodeURIComponent(ambConta());
    const r = await fetch(rota, { method: metodo, headers: corpo && !bruto ? { 'Content-Type': 'application/json' } : {}, body: corpo == null ? undefined : bruto ? corpo : JSON.stringify(corpo) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.erro || `erro ${r.status}`);
    return j;
  };
  const n0 = (v) => (v == null ? '—' : Math.abs(v) >= 1000 ? v.toLocaleString('pt-BR') : String(Math.round(v * 10) / 10).replace('.', ','));
  const pct = (v) => (v == null ? '—' : (v * 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + '%');
  const pecas = () => C.pecas.filter((p) => p.tipo !== 'kit' && p.tipo !== 'pasta' && (!S.amb || p.ambiente === S.amb)).sort((a, b) => String(a.titulo).localeCompare(String(b.titulo)));
  const peca = (pasta) => C.pecas.find((p) => p.pasta === pasta);

  async function carregar() {
    try { dados = await api('/api/analytics/resumo'); analises = await api('/api/analytics/analises'); meta = await api('/api/meta/status').catch(() => ({ conectado: false })); contas = await api('/api/meta/contas').catch(() => []); } catch (e) { dados = null; throw e; }
    window.Analytics.posts = dados.posts;
    window.Analytics.conta = (await api('/api/analytics/conta').catch(() => [])).at(-1) || null;
    window.Analytics.ocultos = (await api('/api/analytics/ocultos').catch(() => [])).length;
  }

  async function montar(r, param) {
    root = r;
    topo('Analytics', 'Instagram · uma conta por ambiente, pela API da Meta');
    root.innerHTML = '<div class="empty"><i class="gira"></i> carregando…</div>';
    try { await carregar(); } catch (e) { root.innerHTML = `<div class="empty">${esc(e.message)}</div>`; return; }
    postAberto = param?.startsWith('post:') ? param.slice(5) : null;
    if (!postAberto) aberta = param ? analises.find((a) => a.id === param) || null : aberta || analises[0] || null;
    if (S.view === 'analytics') desenhar();
  }

  // ── desenho ──
  function desenhar() {
    if (!root || !dados || S.view !== 'analytics') return;   // o #main pode estar com outra tela
    if (postAberto) return desenharDetalhe();
    const y = root.querySelector('.an')?.scrollTop;
    const R = dados.resumo, faltam = Math.max(0, dados.minimo - R.n);
    root.innerHTML = `<div class="an">
      ${faixaContas()}
      ${instagram()}
      <div class="an-cards">
        ${card('Seguidores', n0(R.seguidores), R.variacaoSeguidores != null ? `${R.variacaoSeguidores >= 0 ? '+' : ''}${n0(R.variacaoSeguidores)} no período` : meta.conectado ? 'pela API · a variação aparece com o tempo' : 'mande um print do resumo da conta')}
        ${card('Alcance por post', n0(R.medianas.alcance), 'mediana')}
        ${card('Salvo + envio / alcance', pct(R.medianas.envioSalvo), 'mediana · a métrica que mais espalha')}
        ${card('Seguidores por post', n0(R.medianas.seguidor), 'mediana')}
        ${(() => { const cs = window.Analytics.conta || {}; const t = (cs.alcanceSeguidores ?? 0) + (cs.alcanceNaoSeguidores ?? 0); return t ? card('Alcance fora da base', pct(cs.alcanceNaoSeguidores / t), `${n0(cs.alcanceNaoSeguidores)} não seguidores · ${n0(cs.alcanceSeguidores)} seguidores · 30 dias`) : ''; })()}
        ${card('Posts', R.n, faltam ? `faltam ${faltam} para a primeira análise` : 'pronto para analisar')}
      </div>
      <div class="an-drop" data-an-drop>
        <b>Arraste prints do Insights aqui</b>
        <span>No celular: abra o post → “Ver insights” → print. Vale também o print do resumo da conta (seguidores, contas alcançadas).</span>
        <div class="btns"><label class="btn sm">Escolher prints<input type="file" accept="image/*" multiple data-an-file hidden></label>
          <button class="btn sm ghost" data-an="manual">+ Adicionar à mão</button>
          <label class="btn sm ghost">Importar planilha (CSV)<input type="file" accept=".csv,text/csv" data-an-csv hidden></label></div>
      </div>
      ${fila.length ? `<div class="an-fila">${fila.map(conferir).join('')}</div>` : ''}
      <div class="an-lado">
      ${(dados.serie || []).length > 1 ? `<div class="an-graf"><h3 class="rt-h">Alcance diário da conta <small>${dados.serie.length} dias</small></h3>
        ${Graf.linhas([{ nome: 'Alcance', cor: Graf.C.b, pontos: dados.serie.map((d) => ({ x: new Date(d.dia + 'T12:00:00'), y: d.alcance })) }], { area: true, largura: 460, altura: 180 })}</div>` : ''}
      ${dados.posts.length > 1 ? `<div class="an-graf"><h3 class="rt-h">Alcance de cada vídeo <small>clique numa coluna para ver o vídeo</small></h3>
        ${Graf.colunas([...dados.posts].sort((a, b) => a.data.localeCompare(b.data)).map((p) => ({ rotulo: `${p.data.split('-').reverse().join('/')} · ${nomeDe(p)}`, curto: p.data.slice(5).split('-').reverse().join('/'), valor: p.metricas.alcance, destaque: true, ir: p.id })), { largura: 460, altura: 170 })}</div>` : ''}
      </div>
      ${tabela()}
      ${window.Analytics.ocultos ? `<p class="an-opc">${window.Analytics.ocultos} post${window.Analytics.ocultos > 1 ? 's' : ''} da API oculto${window.Analytics.ocultos > 1 ? 's' : ''} (você excluiu). <label data-an="restaurar-ocultos">Trazer de volta na próxima sincronização</label></p>` : ''}
      ${blocoAnalise(faltam)}
    </div>`;
    if (y != null) root.querySelector('.an').scrollTop = y;
  }
  // as contas de todos os ambientes: clicar troca de conta (e de ambiente)
  function faixaContas() {
    if (contas.length < 2) return '';
    const atual = ambConta();
    return `<nav class="an-contas" aria-label="Contas do Instagram">${contas.map((c) => `<button class="${c.amb === atual ? 'on' : ''}" data-amb="${esc(c.amb)}" style="--c:${esc(c.cor || 'var(--dim)')}">
      <i></i><b>${esc(c.nome)}</b><small>${c.conectado ? `@${esc(c.username)}${c.seguidores != null ? ' · ' + n0(c.seguidores) : ''}` : c.posts ? `${c.posts} post${c.posts > 1 ? 's' : ''} · sem API` : 'não conectada'}</small></button>`).join('')}</nav>`;
  }
  function instagram() {
    if (meta.conectado) {
      const quando = meta.ultimaSync ? new Date(meta.ultimaSync).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : 'nunca';
      return `<div class="an-ig on">
        <div class="an-ig-t"><b>@${esc(meta.username)}</b><small>conectado pela API da Meta · ${meta.seguidores != null ? n0(meta.seguidores) + ' seguidores · ' : ''}última sincronização: ${esc(quando)} · token renova sozinho (vale mais ${meta.diasRestantes} dias)</small></div>
        ${sync ? `<div class="rt-pensa"><i class="gira"></i><span>Sincronizando ${sync.total ? `${sync.feitos}/${sync.total} posts` : 'a conta'}…</span></div>`
          : '<div class="btns"><button class="btn sm primary" data-an="sync">Sincronizar agora</button><button class="btn sm ghost" data-an="trocar-token">Trocar token</button><button class="btn sm ghost" data-an="desconectar">Desconectar</button></div>'}
        ${guiaComentarios()}
        ${trocarToken ? `<div class="an-token"><input type="password" data-an-token placeholder="cole o token novo (começa com IG…)" autocomplete="off"><button class="btn sm primary" data-an="conectar">Usar este token</button></div>` : ''}
      </div>`;
    }
    return `<div class="an-ig">
      <div class="an-ig-t"><b>Conectar o Instagram de ${esc(C.ambientes[ambConta()]?.nome || 'este ambiente')}</b><small>Com a conta conectada, alcance, salvamentos, compartilhamentos e seguidores de cada post entram sozinhos (e atualizam a cada 12 h). Os prints continuam valendo para o que a API não dá.</small></div>
      <div class="btns"><button class="btn sm ${guiaAberto ? 'ghost' : 'primary'}" data-an="guia">${guiaAberto ? 'Fechar o passo a passo' : 'Conectar'}</button></div>
      ${guiaAberto ? `<ol class="an-guia">
        <li>Abra <a href="https://developers.facebook.com/apps/" target="_blank" rel="noopener">developers.facebook.com/apps</a> e entre com o Facebook ligado à sua conta do Instagram.</li>
        <li><b>Criar app</b> → caso de uso <b>“Gerenciar mensagens e conteúdo no Instagram”</b> (ou tipo <b>Empresa</b>) → dê um nome (ex.: Estúdio) → criar.</li>
        <li>No menu do app: <b>Instagram</b> → <b>Configuração da API com login do Instagram</b> (API setup with Instagram business login).</li>
        <li>Em <b>Gerar tokens de acesso</b>, clique em <b>Adicionar conta</b> e entre com <b>a conta do Instagram deste ambiente</b> (cada ambiente guarda o seu próprio token). Se pedir, em <b>Funções do app → Testadores do Instagram</b> adicione a conta e aceite o convite no Instagram (Configurações → Apps e sites → Convites de testador).</li>
        <li>Ao lado da conta, clique em <b>Gerar token</b>, autorize as permissões (incluindo <b>insights</b>) e copie o token.</li>
        <li>Cole aqui. Ele fica só neste computador (fora das pastas do Estúdio) e o Estúdio renova antes dos 60 dias.</li>
      </ol>
      <div class="an-token"><input type="password" data-an-token placeholder="cole o token aqui (começa com IG…)" autocomplete="off"><button class="btn sm primary" data-an="conectar">Conectar</button></div>` : ''}
    </div>`;
  }
  function guiaComentarios() {
    if (meta.comentarios === 'escondidos') return `<div class="an-item"><b>A Meta está escondendo os comentários dos seus reels: o app ainda está em modo de desenvolvimento</b>
      <small>A permissão de comentários já está no token (a API responde sem erro e diz que há comentários), mas em desenvolvimento ela só mostra comentários de contas com função no app. Não precisa trocar o token.</small>
      <ol class="an-guia">
        <li>Abra o app <b>Estudio Pedro Borela</b> em <a href="https://developers.facebook.com/apps/964908969995916/settings/basic/" target="_blank" rel="noopener">Configurações do app → Básico</a> e preencha <b>URL da Política de Privacidade</b>, <b>Exclusão de dados do usuário</b> (URL ou instruções), <b>ícone</b> e <b>categoria</b> → <b>Salvar alterações</b>.</li>
        <li>No menu da esquerda do <a href="https://developers.facebook.com/apps/964908969995916/" target="_blank" rel="noopener">painel do app</a>, clique em <b>Publicar</b> e publique o app (o selo do topo sai de “Em desenvolvimento”). Não precisa de análise do app: ele só serve à sua própria conta (acesso padrão).</li>
        <li>Aqui: <b>Sincronizar agora</b>. Os comentários entram na página de cada vídeo.</li>
        <li>Se mesmo publicado continuar vazio: em Casos de uso → API do Instagram → Permissões e recursos, peça <b>Acesso avançado</b> para <b>instagram_business_manage_comments</b> (passa pela análise do app).</li>
      </ol></div>`;
    if (meta.comentarios !== 'sem-permissao') return '';
    return `<div class="an-item"><b>Falta uma permissão para trazer os comentários dos seus reels (com as curtidas reais)</b>
      <ol class="an-guia">
        <li>Abra o app <b>Estudio Pedro Borela</b> em <a href="https://developers.facebook.com/apps/964908969995916/use_cases/customize/permissions/?use_case_enum=INSTAGRAM_BUSINESS&product_route=use_cases&selected_tab=permissions" target="_blank" rel="noopener">Casos de uso → API do Instagram → Permissões e recursos</a>.</li>
        <li>Na linha <b>instagram_business_manage_comments</b>, clique em <b>+ Adicionar</b>.</li>
        <li>Vá em <a href="https://developers.facebook.com/apps/964908969995916/use_cases/customize/?use_case_enum=INSTAGRAM_BUSINESS&product_route=instagram-business&selected_tab=API-Setup" target="_blank" rel="noopener">Configuração da API com login do Instagram</a> → <b>2. Gerar tokens de acesso</b> → <b>Gerar token</b> ao lado de pedroborela.dev, autorize (agora vai aparecer “gerenciar comentários”) e copie.</li>
        <li>Aqui: <b>Trocar token</b> → cole → <b>Usar este token</b>. A sincronização roda sozinha em seguida.</li>
      </ol></div>`;
  }
  async function sincronizar() {
    if (sync) return;
    try { sync = await api('/api/meta/sincronizar', 'POST', {}); } catch (e) { return toast(e.message, 7000); }
    desenhar();
    while (sync.estado === 'rodando') {
      await new Promise((ok) => setTimeout(ok, 1500));
      try { sync = await api('/api/meta/job/' + sync.id); } catch { /* de novo */ }
      const el = root?.querySelector('.an-ig .rt-pensa span'); if (el && sync.total) el.textContent = `Sincronizando ${sync.feitos}/${sync.total} posts…`;
    }
    const fim = sync; sync = null;
    if (fim.estado === 'pronto') toast(`${fim.posts} posts atualizados do Instagram em ${fim.segundos} s`, 5000); else toast(fim.erro || 'A sincronização falhou.', 8000);
    await carregar().catch(() => {});
    desenhar();
  }
  const nomeDe = (p) => peca(p.peca)?.titulo || (p.legenda || '').split('\n')[0].slice(0, 60) || p.id;
  const mediana = (v) => { const a = v.filter((x) => x != null && Number.isFinite(x)).sort((x, y) => x - y); if (!a.length) return null; const k = a.length >> 1; return a.length % 2 ? a[k] : (a[k - 1] + a[k]) / 2; };
  const seg = (v) => (v == null ? '—' : v.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' s');

  // ── detalhe de um vídeo: números, funil, comparação com os outros, evolução ──
  function desenharDetalhe() {
    const p = dados.posts.find((x) => x.id === postAberto);
    if (!p) { root.innerHTML = '<div class="an"><a class="an-voltar" href="#/analytics">← Analytics</a><div class="empty">Esse post não existe mais.</div></div>'; return; }
    const m = p.metricas, ex = p.extras || {}, outros = dados.posts.filter((x) => x.id !== p.id);
    const pc = peca(p.peca), video = pc?.principal && /\.(mp4|webm|mov)$/i.test(pc.principal) ? pc.principal : null;
    topo(nomeDe(p), `${p.formato} · publicado em ${p.data.split('-').reverse().join('/')} · fonte: ${p.fonte}`);
    const med = (fn) => mediana(outros.map(fn));
    const L = 480;
    const tile = (rot, val, sub) => `<div class="an-card"><span class="lbl">${esc(rot)}</span><b>${esc(val)}</b><small>${esc(sub || '')}</small></div>`;
    const funil = [
      { rotulo: 'Visualizações', valor: m.visualizacoes }, { rotulo: 'Contas alcançadas', valor: m.alcance },
      { rotulo: 'Interações', valor: ex.interacoes ?? null, nota: 'curtidas + comentários + salvos + envios' },
      { rotulo: 'Curtidas', valor: m.curtidas }, { rotulo: 'Compartilhamentos', valor: m.compartilhamentos }, { rotulo: 'Reposts', valor: ex.reposts ?? p.app?.contagens?.reposts ?? null },
      { rotulo: 'Comentários', valor: m.comentarios }, { rotulo: 'Salvamentos', valor: m.salvamentos },
    ];
    const comp = [
      { rotulo: 'Alcance', valor: m.alcance, mediana: med((x) => x.metricas.alcance), fmt: n0 },
      { rotulo: 'Visualizações', valor: m.visualizacoes, mediana: med((x) => x.metricas.visualizacoes), fmt: n0 },
      { rotulo: 'Retenção 3 s', valor: m.retencao3s, mediana: med((x) => x.metricas.retencao3s), fmt: pct },
      { rotulo: 'Tempo médio', valor: m.tempoMedioSeg, mediana: med((x) => x.metricas.tempoMedioSeg), fmt: seg },
      { rotulo: 'Salvo + envio / alcance', valor: p.taxas.envioSalvo, mediana: med((x) => x.taxas.envioSalvo), fmt: pct },
      { rotulo: 'Compartilhamentos', valor: m.compartilhamentos, mediana: med((x) => x.metricas.compartilhamentos), fmt: n0 },
    ];
    const hist = (p.historico || []).filter((h) => h.em);
    root.innerHTML = `<div class="an an-det">
      <a class="an-voltar" href="#/analytics">← Analytics</a>
      <div class="an-det-topo">
        <div class="an-det-midia">${video ? `<video controls playsinline preload="metadata" src="${f(video)}"></video>` : pc?.capa ? `<img src="${f(pc.capa)}">` : '<div class="ph">ligue este post à peça do Estúdio para ver o vídeo aqui</div>'}</div>
        <div class="an-det-info">
          ${p.legenda ? `<p class="an-det-leg">${esc(p.legenda.slice(0, 400))}${p.legenda.length > 400 ? '…' : ''}</p>` : ''}
          <div class="btns">${p.url ? `<a class="btn sm" href="${esc(p.url)}" target="_blank" rel="noopener">Abrir no Instagram</a>` : ''}
            <select class="an-peca" data-an-peca="${esc(p.id)}"><option value="">— ligar à peça —</option>${pecas().map((x) => `<option value="${esc(x.pasta)}" ${p.peca === x.pasta ? 'selected' : ''}>${esc(x.titulo)}</option>`).join('')}</select></div>
          <div class="an-cards">
            ${tile('Visualizações', n0(m.visualizacoes), 'quantas vezes o vídeo começou')}
            ${tile('Contas alcançadas', n0(m.alcance), 'pessoas diferentes')}
            ${tile('Retenção 3 s', pct(m.retencao3s), ex.skipRate != null ? `${n0(ex.skipRate)}% pularam no começo` : 'dos que começaram')}
            ${tile('Tempo médio', seg(m.tempoMedioSeg), ex.tempoTotalSeg != null ? `${n0(Math.round(ex.tempoTotalSeg / 60))} min assistidos no total` : 'por visualização')}
            ${tile('Salvo + envio / alcance', pct(p.taxas.envioSalvo), 'o que mais espalha')}
            <div class="an-card"><span class="lbl">Seguidores ganhos</span>${p.fonte === 'api' && p.formato === 'reel'
              ? `<input class="an-comp grande" type="number" min="0" data-an-comp="seguidoresGanhos" data-id="${esc(p.id)}" value="${m.seguidoresGanhos ?? ''}" placeholder="do app"><small>a API não dá para reels: copie do app</small>`
              : `<b>${esc(n0(m.seguidoresGanhos))}</b><small>${esc(pct(p.taxas.seguidor))} do alcance</small>`}</div>
          </div>
        </div>
      </div>
      <div class="an-lado">
      <div class="an-graf"><h3 class="rt-h">Do play ao salvamento</h3>${Graf.barras(funil, { largura: L })}</div>
      <div class="an-graf"><h3 class="rt-h">Comparado aos seus outros vídeos <small>barra = este vídeo · traço = mediana dos outros ${outros.length}</small></h3>
        ${outros.length ? Graf.comparar(comp, { largura: L }) : '<p class="ed-dica">Aparece quando houver outros vídeos para comparar.</p>'}</div>
      </div>
      ${blocoComentarios(p)}
      ${blocoApp(p)}
      <div class="an-lado">
      <div class="an-graf"><h3 class="rt-h">Evolução <small>uma foto a cada sincronização (12 h)</small></h3>
        ${hist.length > 1 ? Graf.linhas([
          { nome: 'Visualizações', cor: Graf.C.a, pontos: hist.map((h) => ({ x: new Date(h.em), y: h.visualizacoes })) },
          { nome: 'Alcance', cor: Graf.C.b, pontos: hist.map((h) => ({ x: new Date(h.em), y: h.alcance })) },
        ], { largura: L, altura: 210 }) : `<p class="ed-dica">${hist.length ? 'A primeira foto já foi guardada; a curva aparece a partir da próxima sincronização.' : 'Este post não veio da API, então não tem histórico.'}</p>`}</div>
      ${dados.posts.length > 1 ? `<div class="an-graf"><h3 class="rt-h">Alcance de cada vídeo <small>este em destaque</small></h3>
        ${Graf.colunas([...dados.posts].sort((a, b) => a.data.localeCompare(b.data)).map((x) => ({ rotulo: `${x.data.split('-').reverse().join('/')} · ${nomeDe(x)}`, curto: x.data.slice(5).split('-').reverse().join('/'), valor: x.metricas.alcance, destaque: x.id === p.id, ir: x.id })), { largura: L, altura: 170 })}</div>` : ''}
      </div>
      <details class="an-tabela"><summary class="lbl">Ver todos os números</summary><table>
        ${[...METRICAS_TXT.map(([k, l]) => [l, k === 'retencao3s' ? pct(m[k]) : k === 'tempoMedioSeg' ? seg(m[k]) : n0(m[k])]), ['Interações', n0(ex.interacoes)], ['Tempo total assistido', ex.tempoTotalSeg != null ? n0(Math.round(ex.tempoTotalSeg / 60)) + ' min' : '—'], ['Taxa de pulo (3 s)', ex.skipRate != null ? n0(ex.skipRate) + '%' : '—'], ['Salvo + envio / alcance', pct(p.taxas.envioSalvo)], ['Comentários / alcance', pct(p.taxas.comentario)], ['Seguidores / alcance', pct(p.taxas.seguidor)]].map(([a, b]) => `<tr><td>${esc(a)}</td><td class="n">${esc(b)}</td></tr>`).join('')}
      </table></details>
    </div>`;
    root.querySelector('.an').scrollTop = 0;
  }
  // ── comentários do meu reel (API da Meta, curtidas reais) ──
  const chaveTxt = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  function blocoComentarios(p) {
    const cs = p.comentarios || [];
    if (!cs.length) { const guia = p.metricas?.comentarios ? guiaComentarios() : ''; return guia ? `<div class="an-graf"><h3 class="rt-h">Comentários</h3>${guia}</div>` : ''; }
    const grupos = [...cs.reduce((m, c) => { const k = chaveTxt(c.texto); if (!k) return m; const g = m.get(k) || { texto: c.texto, vezes: 0, curtidas: 0 }; g.vezes++; g.curtidas += c.curtidas || 0; m.set(k, g); return m; }, new Map()).values()].sort((a, b) => b.vezes - a.vezes || b.curtidas - a.curtidas);
    const cta = grupos[0] && grupos[0].vezes >= 3 && grupos[0].texto.trim().split(/\s+/).length <= 2 && grupos[0].vezes / cs.length >= 0.4 ? grupos[0] : null;
    const total = cs.reduce((t, c) => t + (c.curtidas || 0), 0);
    return `<div class="an-graf"><h3 class="rt-h">Comentários <small>${cs.length} lidos pela API · ${n0(total)} curtidas nos comentários</small></h3>
      ${cta ? `<div class="an-item ok"><b>“${esc(cta.texto)}” é ${Math.round((cta.vezes / cs.length) * 100)}% dos comentários (${cta.vezes}×)</b><small>resposta ao seu CTA</small></div>` : ''}
      <div class="chips"><button class="chip ${visaoComAn === 'curtidos' ? 'on' : ''}" data-an="visao-com-an" data-v="curtidos">Mais curtidos</button><button class="chip ${visaoComAn === 'repetidos' ? 'on' : ''}" data-an="visao-com-an" data-v="repetidos">Mais repetidos</button></div>
      <div class="rf-coms">${visaoComAn === 'repetidos'
        ? grupos.slice(0, 40).map((g) => `<div class="rf-com"><div class="rf-com-n"><b>${g.vezes}×</b>${g.curtidas ? `<small>♥ ${n0(g.curtidas)}</small>` : ''}</div><div class="rf-com-t"><p>${esc(g.texto)}</p></div></div>`).join('')
        : cs.slice(0, 40).map((c) => `<div class="rf-com"><div class="rf-com-n"><b>♥ ${n0(c.curtidas)}</b></div><div class="rf-com-t"><p>${esc(c.texto)}</p><small>@${esc(c.autor)} · ${esc((c.data || '').split('-').reverse().join('/'))}</small></div></div>`).join('')}</div>
    </div>`;
  }
  // ── o que só o app do Instagram mostra: curvas, origens, público (lido de prints) + conferência com a API ──
  const pctTxt = (v) => (v == null ? '—' : v.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '%');
  function blocoApp(p) {
    const A = p.app, m = p.metricas, ex = p.extras || {};
    const cab = `<div class="an-graf an-app" data-an-app-drop><h3 class="rt-h">Do app do Instagram <small>${A ? `lido de ${A.prints?.length || 0} prints em ${new Date(A.em).toLocaleDateString('pt-BR')}` : 'a API não entrega estes gráficos de reels'}</small></h3>
      ${lendoApp ? `<div class="rt-pensa"><i class="gira"></i><span>A IA está lendo ${lendoApp.n} prints…</span><small data-an-app-rel>${Math.round((Date.now() - lendoApp.inicio) / 1000)} s</small></div>`
        : leituraApp ? conferirApp(leituraApp)
        : `<p class="ed-dica">${A ? 'Mande prints novos para atualizar.' : 'Abra o reel no app → Ver insights e tire prints das abas <b>Visão geral</b>, <b>Engajamento</b> e <b>Público</b> (role para pegar tudo). Arraste aqui: a IA lê as curvas, as origens e o público, e você confere antes de salvar.'}</p>
          <div class="btns"><label class="btn sm ${A ? 'ghost' : 'primary'}">Completar com prints do app<input type="file" accept="image/*" multiple data-an-app-file hidden></label></div>`}
    </div>`;
    if (!A) {
      if (lendoApp || leituraApp) return cab;
      return `<p class="an-opc" data-an-app-drop>Curvas de retenção, origem das views e público do reel o Instagram não entrega pela API. <label>Completar com prints do app (opcional)<input type="file" accept="image/*" multiple data-an-app-file hidden></label></p>`;
    }
    const c = A.contagens || {}, t = A.taxasApp || {};
    const conf = [
      ['Curtidas', c.curtidas, m.curtidas], ['Comentários', c.comentarios, m.comentarios], ['Compartilhamentos', c.compartilhamentos, m.compartilhamentos],
      ['Salvamentos', c.salvamentos, m.salvamentos], ['Reposts', c.reposts, ex.reposts ?? null], ['Taxa de reels pulados', t.pulados, ex.skipRate ?? null, '%'],
      ['Visitas ao perfil', c.visitasPerfil, null], ['Seguidores', c.seguidores, null], ['Cliques no link da bio', c.cliquesBio, null],
    ];
    const igual = (a, b) => a != null && b != null && Math.abs(a - b) <= Math.max(0.15, Math.abs(b) * 0.01);
    return cab + `
      <div class="an-graf"><h3 class="rt-h">Conferência: app × API</h3>
        <table class="an-conf-t"><tr><th></th><th>App</th><th>API</th><th></th></tr>
        ${conf.map(([n, a, b, u]) => `<tr><td>${esc(n)}</td><td class="n">${a == null ? '—' : esc(n0(a)) + (u || '')}</td><td class="n">${b == null ? '<small>não dá</small>' : esc(n0(b)) + (u || '')}</td><td>${b == null ? '<small>só no app</small>' : igual(a, b) ? '<span class="ok">✓ bate</span>' : a == null ? '' : `<span class="dif">≠ ${esc(n0(b - a))}</span>`}</td></tr>`).join('')}
        </table>
        <p class="ed-dica">As taxas do app (curtidas ${pctTxt(t.curtidas)}, compartilhamentos ${pctTxt(t.compartilhamentos)}, comentários ${pctTxt(t.comentarios)}, repost ${pctTxt(t.repost)}) usam uma base que o Instagram não divulga (≈ ${n0(t.curtidas ? Math.round(c.curtidas / (t.curtidas / 100)) : null)} reproduções); o Estúdio divide pelo alcance da API.</p></div>
      ${A.retencao?.length > 1 ? `<div class="an-graf"><h3 class="rt-h">Por quanto tempo as pessoas assistiram <small>% que ainda estava assistindo · lido do gráfico do app</small></h3>
        ${Graf.linhas([{ nome: 'Assistindo', cor: Graf.C.a, pontos: A.retencao.map((q) => ({ x: q.seg, y: q.pct })) }], { largura: 640, altura: 200, eixoX: 'seg', teto: 100, fmt: (v) => v + '%', area: true })}</div>` : ''}
      ${A.curtidasTempo?.length > 1 ? `<div class="an-graf"><h3 class="rt-h">Quando as pessoas curtiram <small>% das curtidas em cada momento do vídeo</small></h3>
        ${Graf.linhas([{ nome: 'Curtidas', cor: Graf.C.b, pontos: A.curtidasTempo.map((q) => ({ x: q.seg, y: q.pct })) }], { largura: 640, altura: 180, eixoX: 'seg', fmt: (v) => v + '%' })}</div>` : ''}
      <div class="an-duas">
        ${A.fontes?.length ? `<div class="an-graf"><h3 class="rt-h">De onde vieram as visualizações</h3>${Graf.barras(A.fontes.map((x) => ({ rotulo: x.nome, valor: x.pct })), { largura: 420, fmt: pctTxt })}</div>` : ''}
        ${A.seguidoresPct != null ? `<div class="an-graf"><h3 class="rt-h">Quem visualizou</h3>${Graf.barras([{ rotulo: 'Seguidores', valor: A.seguidoresPct }, { rotulo: 'Não seguidores', valor: Math.round((100 - A.seguidoresPct) * 10) / 10 }], { largura: 420, fmt: pctTxt })}</div>` : ''}
        ${A.idade?.length ? `<div class="an-graf"><h3 class="rt-h">Idade</h3>${Graf.barras(A.idade.map((x) => ({ rotulo: x.faixa, valor: x.pct })), { largura: 420, fmt: pctTxt })}</div>` : ''}
        ${A.genero?.length ? `<div class="an-graf"><h3 class="rt-h">Gênero</h3>${Graf.barras(A.genero.map((x) => ({ rotulo: x.nome, valor: x.pct })), { largura: 420, fmt: pctTxt })}</div>` : ''}
        ${A.paises?.length ? `<div class="an-graf"><h3 class="rt-h">Países</h3>${Graf.barras(A.paises.map((x) => ({ rotulo: x.nome, valor: x.pct })), { largura: 420, fmt: pctTxt })}</div>` : ''}
        ${A.idiomas?.length ? `<div class="an-graf"><h3 class="rt-h">Idiomas traduzidos <small>visualizações com tradução</small></h3>${Graf.barras(A.idiomas.map((x) => ({ rotulo: x.idioma, valor: x.n })), { largura: 420 })}</div>` : ''}
      </div>
      ${A.aviso ? `<p class="ed-dica">Leitura da IA: ${esc(A.aviso)}</p>` : ''}`;
  }
  function conferirApp(L) {
    const c = L.contagens || {};
    return `<div class="an-conf-app">
      ${L.aviso ? `<p class="an-aviso">⚠ ${esc(L.aviso)}</p>` : ''}
      <p>A IA leu: ${['curtidas', 'comentarios', 'reposts', 'compartilhamentos', 'salvamentos', 'visitasPerfil', 'seguidores', 'cliquesBio'].map((k) => `<b>${esc(n0(c[k]))}</b> ${({ visitasPerfil: 'visitas ao perfil', cliquesBio: 'cliques na bio' })[k] || k}`).join(' · ')}</p>
      <p>Curva de retenção: ${L.retencao?.length || 0} pontos · curva de curtidas: ${L.curtidasTempo?.length || 0} · fontes: ${L.fontes?.length || 0} · seguidores: ${pctTxt(L.seguidoresPct)} · idade: ${L.idade?.length || 0} faixas · idiomas: ${L.idiomas?.length || 0} · duração: ${seg(L.duracaoSeg)}</p>
      <div class="btns"><button class="btn sm primary" data-an="app-salvar">Está certo, salvar</button><button class="btn sm ghost" data-an="app-descartar">Descartar</button></div>
    </div>`;
  }
  async function lerApp(files) {
    const imgs = [...files].filter((x) => /^image\//.test(x.type) || /\.(png|jpe?g|webp)$/i.test(x.name));
    if (!imgs.length || lendoApp) return;
    const id = postAberto;
    lendoApp = { n: imgs.length, inicio: Date.now(), arquivos: [] }; leituraApp = null; desenhar();
    try {
      for (const fl of imgs) lendoApp.arquivos.push((await api('/api/analytics/print?nome=' + encodeURIComponent(fl.name), 'POST', fl, true)).arquivo);
      let j = await api('/api/analytics/ler-app', 'POST', { arquivos: lendoApp.arquivos });
      while (j.estado === 'rodando') {
        await new Promise((ok) => setTimeout(ok, 2000));
        try { j = await api('/api/ia-job/' + j.id); } catch { /* de novo */ }
        const el = document.querySelector('[data-an-app-rel]'); if (el) el.textContent = Math.round((Date.now() - lendoApp.inicio) / 1000) + ' s';
      }
      if (j.estado !== 'pronto') throw new Error(j.erro || 'a leitura falhou');
      leituraApp = { ...j.saida, prints: lendoApp.arquivos, postId: id };
    } catch (e) { toast(e.message, 8000); }
    lendoApp = null;
    if (postAberto === id) desenhar();
  }
  const card = (t, v, s) => `<div class="an-card"><span class="lbl">${esc(t)}</span><b>${esc(v)}</b><small>${esc(s)}</small></div>`;

  function conferir(x) {
    if (x.estado === 'enviando' || x.estado === 'lendo') return `<div class="an-conf"><div class="an-img">${x.url ? `<img src="${x.url}">` : ''}</div><div class="an-campos"><div class="rt-pensa"><i class="gira"></i><span>${x.estado === 'enviando' ? 'Enviando o print…' : 'A IA está lendo os números…'}</span><small>${x.inicio ? Math.round((Date.now() - x.inicio) / 1000) + ' s' : ''}</small></div></div></div>`;
    const L = x.leitura || {}, m = L.metricas || {};
    const conta = L.tipo === 'conta';
    return `<div class="an-conf" data-conf="${x.id}">
      <div class="an-img">${x.url ? `<a href="${x.url}" target="_blank"><img src="${x.url}"></a>` : `<div class="ph">${x.fonte === 'csv' ? 'linha do CSV' : 'sem print'}</div>`}</div>
      <div class="an-campos">
        ${L.aviso ? `<p class="an-aviso">⚠ ${esc(L.aviso)}</p>` : ''}
        ${L.tipo === 'outro' ? '<p class="an-aviso">Esse print não parece ser do Insights. Confira ou descarte.</p>' : ''}
        <div class="an-tipo"><label class="chk"><input type="radio" name="tp-${x.id}" value="post" ${!conta ? 'checked' : ''} data-cf="tipo"> Post</label><label class="chk"><input type="radio" name="tp-${x.id}" value="conta" ${conta ? 'checked' : ''} data-cf="tipo"> Resumo da conta</label></div>
        <div class="form an-form">
          <label><span class="lbl">Data</span><input type="date" data-cf="data" value="${esc(L.data || '')}"></label>
          ${conta ? ['seguidores', 'alcance30d', 'contasEngajadas'].map((k) => campo(k, { seguidores: 'Seguidores', alcance30d: 'Contas alcançadas (30 dias)', contasEngajadas: 'Contas com engajamento' }[k], L.conta?.[k])).join('') : `
          <label><span class="lbl">Formato</span><select data-cf="formato">${FORM.map(([v, l]) => `<option value="${v}" ${L.formato === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
          ${M.map(([k, l]) => campo(k, l, m[k])).join('')}
          <label class="full"><span class="lbl">Peça do Estúdio</span><select data-cf="peca"><option value="">— nenhuma —</option>${pecas().map((p) => `<option value="${esc(p.pasta)}" ${x.peca === p.pasta ? 'selected' : ''}>${esc(p.titulo)} · ${esc(p.tipo)}</option>`).join('')}</select></label>
          <label class="full"><span class="lbl">Link do post (opcional)</span><input data-cf="url" value="${esc(L.url || '')}" placeholder="https://www.instagram.com/reel/…"></label>`}
        </div>
        <div class="btns"><button class="btn primary sm" data-an="salvar" data-id="${x.id}">${conta ? 'Salvar resumo da conta' : 'Salvar post'}</button><button class="btn ghost sm" data-an="descartar" data-id="${x.id}">Descartar</button></div>
      </div></div>`;
  }
  const campo = (k, l, v) => `<label><span class="lbl">${esc(l)}</span><input type="number" step="any" data-cf="m:${k}" value="${v == null ? '' : esc(v)}" placeholder="não aparece"></label>`;

  function tabela() {
    const P = [...dados.posts];
    if (!P.length) return '<div class="empty an-vazio">Nenhum post ainda. Comece pelos 5 últimos reels: um print de “Ver insights” de cada.</div>';
    const [col, dir] = ordem;
    const val = (p) => col === 'data' ? p.data : col.startsWith('t:') ? p.taxas[col.slice(2)] : p.metricas[col];
    P.sort((a, b) => { const x = val(a), y = val(b); if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1; return (x > y ? 1 : x < y ? -1 : 0) * dir; });
    const th = (k, l) => `<th data-an="ordem" data-col="${k}" class="${col === k ? 'on' : ''}">${esc(l)}${col === k ? (dir > 0 ? ' ↑' : ' ↓') : ''}</th>`;
    return `<h3 class="rt-h">Posts <small>${P.length}</small></h3><div class="an-tab"><table>
      <thead><tr><th></th><th>Peça</th>${th('data', 'Data')}<th>Formato</th>${th('alcance', 'Alcance')}${th('visualizacoes', 'Visualiz.')}${th('salvamentos', 'Salv.')}${th('compartilhamentos', 'Envios')}${th('comentarios', 'Coment.')}${th('seguidoresGanhos', 'Seguid.')}${th('retencao3s', 'Ret. 3 s')}${TX.map(([k, l]) => th('t:' + k, l)).join('')}<th></th></tr></thead>
      <tbody>${P.map((p) => { const pc = peca(p.peca); return `<tr class="${destaque.has(p.id) ? 'hl' : ''}">
        <td class="an-th"><a href="#/analytics/post:${esc(p.id)}" title="Ver métricas e gráficos deste vídeo">${pc?.capa ? `<img src="${f(pc.capa)}" loading="lazy">` : ''}<span>${esc(nomeDe(p))}</span></a></td>
        <td><select class="an-peca" data-an-peca="${esc(p.id)}"><option value="">— ligar —</option>${pecas().map((x) => `<option value="${esc(x.pasta)}" ${p.peca === x.pasta ? 'selected' : ''}>${esc(x.titulo)}</option>`).join('')}</select></td>
        <td>${p.url ? `<a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.data.split('-').reverse().join('/'))}</a>` : esc(p.data.split('-').reverse().join('/'))} <small class="an-fonte">${esc(p.fonte)}</small></td><td>${esc(p.formato)}</td>
        ${['alcance', 'visualizacoes', 'salvamentos', 'compartilhamentos', 'comentarios'].map((k) => `<td class="n">${n0(p.metricas[k])}</td>`).join('')}
        <td class="n">${p.fonte === 'api' && p.formato === 'reel'
          ? `<input class="an-comp" type="number" min="0" data-an-comp="seguidoresGanhos" data-id="${esc(p.id)}" value="${p.metricas.seguidoresGanhos ?? ''}" placeholder="do app" title="A API da Meta não entrega seguidores ganhos de reels. No app: reel → Ver insights → Seguidores. Digite aqui.">`
          : n0(p.metricas.seguidoresGanhos)}</td>
        <td class="n">${pct(p.metricas.retencao3s)}</td>
        ${TX.map(([k]) => `<td class="n">${pct(p.taxas[k])}</td>`).join('')}
        <td><button class="x lixo" data-an="excluir" data-id="${esc(p.id)}" title="Excluir este post">${ico('lixeira')}</button></td></tr>`; }).join('')}</tbody></table></div>`;
  }

  function blocoAnalise(faltam) {
    const A = aberta;
    const nomeDe = (id) => { const p = dados.posts.find((x) => x.id === id); return p ? `${p.data.split('-').reverse().slice(0, 2).join('/')} ${peca(p.peca)?.titulo || p.formato}` : id; };
    return `<div class="an-analise">
      <div class="an-ahead"><h3 class="rt-h">Análise</h3>
        ${job ? `<div class="rt-pensa"><i class="gira"></i><span>Analisando ${dados.resumo.n} posts…</span><small data-an-relogio>${Math.round((Date.now() - job.inicio) / 1000)} s</small></div>`
          : `<button class="btn primary" data-an="analisar" ${faltam ? 'disabled' : ''}>${faltam ? `Faltam ${faltam} post${faltam > 1 ? 's' : ''} para analisar` : 'Analisar agora'}</button>
          ${seletorIA([['opus', 'Opus (melhor)'], ['sonnet', 'Sonnet (rápido)']], modelo, 'data-an-modelo')}`}
      </div>
      <div class="an-acols">
        <aside class="an-hist">${analises.length ? analises.map((a) => `<button class="${A?.id === a.id ? 'on' : ''}" data-an="abrir" data-id="${esc(a.id)}"><b>${new Date(a.criadoEm).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' })}</b><small>${a.posts.length} posts · ${esc((a.resumo || '').slice(0, 70))}…</small></button>`).join('') : '<p class="ed-dica">As análises ficam guardadas aqui para comparar mês a mês.</p>'}</aside>
        <div class="an-rel">${A ? `
          <p class="an-resumo">${esc(A.resumo)}</p>
          <h4>O que está funcionando</h4>${A.funcionando.length ? A.funcionando.map((x) => `<div class="an-item ok"><b>${esc(x.padrao)}</b><div class="chips">${x.evidencia.map((e) => `<button class="chip" data-an="ver" data-post="${esc(e.post)}" title="Destacar na tabela">${esc(nomeDe(e.post))}: ${esc(e.numero)}</button>`).join('')}</div></div>`).join('') : '<p class="ed-dica">Nenhum padrão se repetiu em 2 ou mais posts ainda.</p>'}
          ${A.descartados ? `<p class="nada">${A.descartados} padrão(ões) visto(s) em um post só foram deixados de fora.</p>` : ''}
          <h4>O que melhorar</h4>${A.melhorar.map((x) => `<div class="an-item"><b>${esc(x.ponto)}</b><p>${esc(x.porque)}</p><p class="acao">→ ${esc(x.acao)}</p></div>`).join('') || '<p class="ed-dica">—</p>'}
          <h4>Próximos roteiros</h4><div class="rt-ganchos">${A.sugestoes.map((s, i) => `<div class="rt-gcard"><div class="rt-gtop"><span class="chip">${esc(s.formula)}</span><small>${esc(s.formato)} · ${esc(OBJ[s.objetivo] || s.objetivo)}</small></div><blockquote>${esc(s.assunto)}</blockquote><p>${esc(s.porque)}</p><button class="btn primary sm" data-an="roteiro" data-i="${i}">${ico('roteiro')}Criar roteiro</button></div>`).join('')}</div>
          ${A.limites?.length ? `<h4>Limites destes dados</h4><ul class="an-lim">${A.limites.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>` : ''}
          <small class="nada">${esc(A.modelo)} · ${new Date(A.criadoEm).toLocaleString('pt-BR')}</small>`
        : `<p class="ed-dica">${faltam ? `Com ${dados.minimo} posts a IA já consegue comparar e achar padrões que se repetem. Menos que isso seria chute.` : 'Clique em “Analisar agora”.'}</p>`}</div>
      </div></div>`;
  }

  // ── prints ──
  let seq = 0;
  async function pegarPrints(files) {
    const imgs = [...files].filter((x) => /^image\//.test(x.type) || /\.(png|jpe?g|webp)$/i.test(x.name));
    if (!imgs.length) return toast('Solte imagens (prints do Insights).');
    const novos = imgs.map((file) => ({ id: 'c' + (++seq), file, url: URL.createObjectURL(file), estado: 'enviando', inicio: Date.now() }));
    fila.push(...novos); desenhar();
    for (const x of novos) {
      try { x.arquivo = (await api('/api/analytics/print?nome=' + encodeURIComponent(x.file.name), 'POST', x.file, true)).arquivo; x.estado = 'lendo'; }
      catch (e) { x.estado = 'conferir'; x.leitura = { aviso: 'Não consegui enviar: ' + e.message }; }
    }
    desenhar();
    const ler = novos.filter((x) => x.arquivo);
    if (!ler.length) return;
    let j;
    try { j = await api('/api/analytics/ler', 'POST', { arquivos: ler.map((x) => x.arquivo) }); } catch (e) { ler.forEach((x) => { x.estado = 'conferir'; x.leitura = { aviso: e.message }; }); desenhar(); return; }
    while (j.estado === 'rodando') {
      await new Promise((ok) => setTimeout(ok, 1500));
      try { j = await api('/api/ia-job/' + j.id); } catch { /* de novo */ }
      if (S.view === 'analytics') root.querySelectorAll('.an-conf .rt-pensa small').forEach((el) => { el.textContent = Math.round((Date.now() - ler[0].inicio) / 1000) + ' s'; });
    }
    const L = j.saida?.leituras || [];
    ler.forEach((x, i) => {
      x.estado = 'conferir';
      x.leitura = L.find((l) => l.arquivo && x.arquivo.endsWith(l.arquivo.replace(/^.*[\\/]/, ''))) || L[i] || { aviso: j.erro || 'A IA não devolveu leitura para este print — preencha à mão.' };
    });
    if (j.estado !== 'pronto') toast(j.erro || 'A leitura falhou; preencha à mão.', 7000);
    if (S.view === 'analytics') desenhar();
  }

  async function pegarCsv(file) {
    try {
      const r = await api('/api/analytics/csv', 'POST', await file.text(), true);
      r.posts.forEach((p) => fila.push({ id: 'c' + (++seq), fonte: 'csv', estado: 'conferir', leitura: { tipo: 'post', data: p.data, formato: p.formato, metricas: p.metricas, url: p.url, legenda: p.legenda } }));
      toast(`${r.posts.length} linha(s) do CSV para conferir${r.ignoradas.length ? ` · colunas ignoradas: ${r.ignoradas.join(', ')}` : ''}`, 7000);
      desenhar();
    } catch (e) { toast(e.message, 6000); }
  }

  async function salvar(cid) {
    const x = fila.find((y) => y.id === cid), el = root.querySelector(`[data-conf="${cid}"]`);
    if (!x || !el) return;
    const v = (k) => el.querySelector(`[data-cf="${k}"]`)?.value ?? '';
    const tipo = el.querySelector('[data-cf="tipo"]:checked')?.value || 'post';
    const num = (k) => { const s = v(k); return s === '' ? null : Number(s); };
    try {
      if (tipo === 'conta') await api('/api/analytics/conta', 'POST', { data: v('data'), seguidores: num('m:seguidores'), alcance30d: num('m:alcance30d'), contasEngajadas: num('m:contasEngajadas'), prints: x.arquivo ? [x.arquivo] : [] });
      else await api('/api/analytics/posts', 'POST', { fonte: x.fonte || (x.arquivo ? 'print' : 'manual'), data: v('data'), formato: v('formato'), url: v('url'), legenda: x.leitura?.legenda, peca: v('peca') || null, prints: x.arquivo ? [x.arquivo] : [], metricas: Object.fromEntries(M.map(([k]) => [k, num('m:' + k)])) });
    } catch (e) { return toast(e.message, 6000); }
    fila = fila.filter((y) => y !== x);
    await carregar(); desenhar();
    toast(tipo === 'conta' ? 'Resumo da conta salvo' : 'Post salvo');
  }

  async function analisar() {
    if (job) return;
    job = { inicio: Date.now(), estado: 'rodando' };   // reserva antes do await (clique duplo não dispara duas análises)
    try { Object.assign(job, await api('/api/analytics/analisar', 'POST', { modelo })); } catch (e) { job = null; return toast(e.message, 6000); }
    desenhar();
    while (job.estado === 'rodando') {
      await new Promise((ok) => setTimeout(ok, 2000));
      try { Object.assign(job, await api('/api/ia-job/' + job.id)); } catch { /* de novo */ }
      const el = document.querySelector('[data-an-relogio]'); if (el) el.textContent = Math.round((Date.now() - job.inicio) / 1000) + ' s';
    }
    const fim = job; job = null;
    if (fim.estado !== 'pronto') toast(fim.erro || 'A análise falhou.', 8000);
    else { aberta = fim.saida; toast(`Análise pronta em ${fim.segundos} s · ${custoIA(fim)}`, 5000); }
    await carregar();
    if (S.view === 'analytics') desenhar();
  }

  // ── eventos ──
  document.addEventListener('click', async (e) => {
    if (S.view !== 'analytics') return;
    const col = e.target.closest('.gf [data-ir]');
    if (col && root?.contains(col)) { location.hash = '#/analytics/post:' + col.dataset.ir; return; }
    const b = e.target.closest('[data-an]');
    if (!b || !root?.contains(b)) return;
    const a = b.dataset.an;
    if (a === 'restaurar-ocultos') { const r = await api('/api/analytics/ocultos', 'DELETE').catch((er) => toast(er.message)); if (r) { toast(`${r.restaurados} post(s) voltam na próxima sincronização`); if (meta.conectado) sincronizar(); else { await carregar(); desenhar(); } } return; }
    if (a === 'app-descartar') { leituraApp = null; desenhar(); return; }
    if (a === 'app-salvar') { try { await api('/api/analytics/app/' + leituraApp.postId, 'PUT', leituraApp); leituraApp = null; await carregar(); desenhar(); toast('Dados do app guardados no vídeo'); } catch (er) { toast(er.message, 7000); } return; }
    if (a === 'guia') { guiaAberto = !guiaAberto; desenhar(); if (guiaAberto) setTimeout(() => root.querySelector('[data-an-token]')?.focus(), 30); return; }
    if (a === 'conectar') {
      const t = root.querySelector('[data-an-token]')?.value.trim();
      if (!t) return toast('Cole o token gerado no painel da Meta.');
      b.disabled = true;
      try { meta = await api('/api/meta/conectar', 'POST', { token: t }); guiaAberto = false; trocarToken = false; toast(`Conectado como @${meta.username}`); desenhar(); sincronizar(); } catch (e) { b.disabled = false; toast(e.message, 9000); }
      return;
    }
    if (a === 'desconectar') { if (await confirmar('Desconectar o Instagram?', 'O token é apagado deste computador. Os posts já sincronizados continuam no Analytics.', 'Desconectar', true)) { meta = await api('/api/meta/desconectar', 'POST', {}); desenhar(); } return; }
    if (a === 'sync') return sincronizar();
    if (a === 'trocar-token') { trocarToken = !trocarToken; desenhar(); setTimeout(() => root.querySelector('[data-an-token]')?.focus(), 30); return; }
    if (a === 'visao-com-an') { visaoComAn = b.dataset.v; guardar('an.visaoCom', visaoComAn); desenhar(); return; }
    if (a === 'manual') { fila.unshift({ id: 'c' + (++seq), fonte: 'manual', estado: 'conferir', leitura: { tipo: 'post', metricas: {} } }); desenhar(); }
    else if (a === 'salvar') salvar(b.dataset.id);
    else if (a === 'descartar') { fila = fila.filter((y) => y.id !== b.dataset.id); desenhar(); }
    else if (a === 'excluir') { if (await confirmar('Excluir este post do Analytics?', 'Ele some da tabela e das análises e não volta nas sincronizações da API (dá para trazer de volta depois).', 'Excluir', true)) { await api('/api/analytics/posts/' + b.dataset.id, 'DELETE').catch((er) => toast(er.message)); await carregar(); desenhar(); } }
    else if (a === 'ordem') { const c = b.dataset.col; ordem = [c, ordem[0] === c ? -ordem[1] : -1]; guardar('an.ordem', ordem); desenhar(); }
    else if (a === 'analisar') analisar();
    else if (a === 'abrir') { aberta = analises.find((x) => x.id === b.dataset.id) || null; destaque.clear(); desenhar(); }
    else if (a === 'ver') { const id = b.dataset.post; destaque.has(id) ? destaque.delete(id) : destaque.add(id); desenhar(); }
    else if (a === 'roteiro') { const s = aberta.sugestoes[+b.dataset.i]; window.Roteiros?.novo({ assunto: s.assunto, formato: s.formato, objetivo: s.objetivo, origem: { analise: aberta.id, sugestao: +b.dataset.i } }); }
  });
  // o que o Pedro corrige num cartão fica guardado no próprio cartão: redesenhar (salvar outro, ordenar…) não apaga
  function anotar(t) {
    const x = fila.find((y) => y.id === t.closest('[data-conf]')?.dataset.conf), k = t.dataset.cf;
    if (!x || !k || k === 'tipo') return;
    x.leitura ||= {};
    if (k === 'peca') x.peca = t.value || null;
    else if (k.startsWith('m:')) {
      const v = t.value === '' ? null : Number(t.value), m = k.slice(2);
      if (['seguidores', 'alcance30d', 'contasEngajadas'].includes(m)) (x.leitura.conta ||= {})[m] = v; else (x.leitura.metricas ||= {})[m] = v;
    } else x.leitura[k] = t.value;
  }
  document.addEventListener('input', (e) => { if (S.view === 'analytics' && e.target.matches('[data-cf]')) anotar(e.target); });
  document.addEventListener('change', (e) => {
    if (S.view !== 'analytics') return;
    if (e.target.matches('[data-cf]')) anotar(e.target);
    const t = e.target;
    if (t.matches('[data-an-app-file]')) { lerApp(t.files); t.value = ''; return; }
    if (t.matches('[data-an-file]')) { pegarPrints(t.files); t.value = ''; }
    else if (t.matches('[data-an-csv]') && t.files[0]) { pegarCsv(t.files[0]); t.value = ''; }
    else if (t.matches('[data-an-comp]')) api('/api/analytics/posts/' + t.dataset.id, 'PUT', { [t.dataset.anComp]: t.value }).then(async () => { await carregar(); desenhar(); toast('Seguidores do reel guardados (a sincronização não apaga)'); }).catch((er) => toast(er.message));
    else if (t.matches('[data-an-peca]')) api('/api/analytics/posts/' + t.dataset.anPeca, 'PUT', { peca: t.value || null }).then(async () => { await carregar(); desenhar(); toast(t.value ? 'Post ligado à peça' : 'Ligação removida'); }).catch((er) => { toast('Não consegui ligar: ' + er.message + ' — tente de novo', 8000); t.value = ''; });
    else if (t.matches('[data-an-modelo]')) { modelo = t.value; guardar('an.modelo', modelo); }
    else if (t.matches('[data-cf="tipo"]')) { const x = fila.find((y) => y.id === t.closest('[data-conf]')?.dataset.conf); if (x) { x.leitura = { ...(x.leitura || {}), tipo: t.value }; desenhar(); } }
  });
  document.addEventListener('dragover', (e) => { if (S.view === 'analytics' && [...e.dataTransfer.types].includes('Files')) { e.preventDefault(); root?.querySelector('[data-an-drop]')?.classList.add('over'); } });
  document.addEventListener('dragleave', (e) => { if (S.view === 'analytics' && !e.relatedTarget) root?.querySelector('[data-an-drop]')?.classList.remove('over'); });
  document.addEventListener('drop', (e) => {
    if (S.view !== 'analytics' || ![...e.dataTransfer.types].includes('Files')) return;
    e.preventDefault(); e.stopPropagation();
    root?.querySelector('[data-an-drop]')?.classList.remove('over');
    const fl = [...e.dataTransfer.files];
    if (postAberto) return lerApp(fl);   // no detalhe de um vídeo, prints soltos completam o vídeo
    const csv = fl.find((x) => /\.csv$/i.test(x.name));
    if (csv) pegarCsv(csv); else pegarPrints(fl);
  }, true);

  // posts carregados cedo para o inspetor das peças mostrar "Desempenho no Instagram"
  fetch('/api/analytics/resumo?amb=' + encodeURIComponent((typeof S !== 'undefined' && S.amb && S.amb !== 'kit' ? S.amb : ''))).then((r) => r.json()).then((j) => { window.Analytics.posts = j.posts || []; }).catch(() => {});

  return { montar, posts: [] };
})();
