// Estúdio — peças, cronograma, ambientes e kit do videos_claude.
// Módulos irmãos: viewer.js (visualizador), editor.js (timeline de adições), criar.js (criador de vídeos).
'use strict';

const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// ?v=<mtime> faz o navegador buscar de novo quando o arquivo é re-renderizado
let V = {};
const f = (p) => '/f/' + String(p).split('/').map(encodeURIComponent).join('/') + (V[p] ? '?v=' + V[p] : '');

// ── vocabulário ───────────────────────────────────────────────────────────
const TIPOS = {
  reel: 'Reels', carrossel: 'Carrosséis', destaque: 'Destaques', marca: 'Marca & logo',
  roteiro: 'Roteiros', proposta: 'Propostas & vídeos', video: 'Vídeos', kit: 'Kits', pasta: 'Kits & outras pastas', todas: 'Todas as peças',
};
const TIPO_1 = { reel: 'Reel', carrossel: 'Carrossel', destaque: 'Destaque', marca: 'Marca', roteiro: 'Roteiro', proposta: 'Proposta', video: 'Vídeo', kit: 'Kit', pasta: 'Pasta' };
const STATUS = {
  ideia: 'Ideia', roteiro: 'Roteiro', 'em-espera': 'Em espera', 'aguardando-vo': 'Aguardando VO',
  producao: 'Produção', revisao: 'Em revisão', pronto: 'Pronto', agendado: 'Agendado', publicado: 'Publicado', produzido: 'Virou vídeo',
};
const ORDEM_STATUS = Object.keys(STATUS);
const KIND = { video: 'Vídeos', imagem: 'Imagens', sequencia: 'Sequências', vetor: 'Vetores', audio: 'Áudio', doc: 'Docs', fonte: 'Fontes' };
const DESTINOS = { entrada: 'Entrada (o Claude organiza)', assets: 'assets/ (imagens, logos)', audio: 'audio/ (trilhas, sons)', voz: 'voz/ (gravações)', ref: 'ref/ (referências)' };

const ICON = {
  painel: '<rect x="2" y="2" width="5" height="5"/><rect x="9" y="2" width="5" height="5"/><rect x="2" y="9" width="5" height="5"/><rect x="9" y="9" width="5" height="5"/>',
  cronograma: '<path d="M2 4h7M5 8h9M2 12h5"/>',
  todas: '<rect x="2.5" y="2.5" width="11" height="11" rx="1"/><path d="M2.5 6.5h11"/>',
  reel: '<rect x="4.5" y="1.5" width="7" height="13" rx="1.5"/><path d="m7.2 6 2.6 2-2.6 2z"/>',
  carrossel: '<rect x="4" y="3" width="8" height="10" rx="1"/><path d="M2 5v6M14 5v6"/>',
  destaque: '<circle cx="8" cy="8" r="5.5"/><circle cx="8" cy="8" r="2.5"/>',
  marca: '<path d="M8 14c-3-3-4.5-6-3-9.5C7 2 10 2.5 11 5c1.3 3.4-1 6.5-3 9Zm0 0V7"/>',
  roteiro: '<path d="M4 2h6l3 3v9H4z"/><path d="M6.5 8h4M6.5 10.5h4"/>',
  proposta: '<rect x="2" y="3.5" width="12" height="9" rx="1"/><path d="m7 6 3 2-3 2z"/>',
  pasta: '<path d="M2 4h4l1.5 1.5H14v7H2z"/>',
  skills: '<path d="M8 2v3M8 11v3M2 8h3M11 8h3"/><circle cx="8" cy="8" r="2.5"/>',
  libs: '<rect x="2.5" y="2" width="3" height="12"/><rect x="6.5" y="2" width="3" height="12"/><path d="m11 2.6 2.8.8-2.6 10.4-2.8-.8z"/>',
  efeitos: '<path d="M8 2l1.6 4.4L14 8l-4.4 1.6L8 14l-1.6-4.4L2 8l4.4-1.6z"/>',
  estilos: '<circle cx="5.5" cy="6" r="2.5"/><circle cx="10.5" cy="6" r="2.5"/><circle cx="8" cy="10.5" r="2.5"/>',
  sons: '<path d="M2 6.5v3M5 4v8M8 2v12M11 5v6M14 7v2"/>',
  assets: '<rect x="2" y="2.5" width="12" height="11" rx="1"/><circle cx="6" cy="6.5" r="1.3"/><path d="m2.5 12 4-4 3 3 2-2 2.5 2.5"/>',
  criar: '<path d="M8 3v10M3 8h10"/>',
  expandir: '<path d="M9.5 2.5h4v4M6.5 13.5h-4v-4M13.5 2.5 9 7M2.5 13.5 7 9"/>',
  timeline: '<path d="M2 4.5h12M2 8h12M2 11.5h12"/><rect x="4" y="3" width="4" height="3" rx=".5"/><rect x="7" y="10" width="5" height="3" rx=".5"/>',
  subir: '<path d="M8 11V3M4.5 6.5 8 3l3.5 3.5M3 13.5h10"/>',
  referencias: '<circle cx="7" cy="7" r="4.5"/><path d="M10.4 10.4l3.6 3.6"/><path d="M5 7.5l1.4 1.4L9 6"/>',
  analytics: '<path d="M2.5 13.5h11"/><path d="M4 11V8M7 11V4.5M10 11V6.5M13 11V3"/>',
  pedido: '<path d="M3 2.5h10v11H3z"/><path d="M5.5 6h5M5.5 8.5h5M5.5 11h3"/>',
  diagnostico: '<path d="M2 12.5 5.5 8l2.5 2.5L13.5 4"/><path d="M10.5 4h3v3"/><path d="M2 14.5h12"/>',
  plano: '<rect x="2.5" y="3" width="11" height="10.5" rx="1"/><path d="M2.5 6.5h11M5.5 1.8v2.4M10.5 1.8v2.4"/><path d="m5.3 10 1.5 1.5 3.4-3.4"/>',
  montagem: '<rect x="1.5" y="4" width="5" height="8" rx=".8"/><rect x="7.5" y="4" width="3" height="8" rx=".8"/><rect x="11.5" y="4" width="3" height="8" rx=".8"/><path d="M9 1.5v13"/>',
  modelo: '<rect x="2" y="2" width="12" height="12" rx="1.2"/><path d="M2 6h12M6 6v8"/>',
  lixeira: '<path d="M2.5 4.5h11M6 4.5V3h4v1.5M4 4.5l.8 9h6.4l.8-9M6.8 7v4.5M9.2 7v4.5"/>',
};
const ico = (n) => `<svg class="ico" viewBox="0 0 16 16">${ICON[n] || ICON.todas}</svg>`;

// ── estado ────────────────────────────────────────────────────────────────
const S = {
  view: 'painel', tipo: 'todas', q: '', sel: null, foco: null, page: 1, amb: null, param: '',
  sort: { pecas: 'recente', assets: 'recente', skills: 'uso', libs: 'uso' },
  f: { marca: '', status: '', kind: '', projeto: '', usadas: false, origem: '', cat: '', aba: 'familias', ref: '' },
};
let C = null;           // catálogo
let byId = {};          // peças por id
const audio = new Audio();

const guardar = (k, v) => { try { localStorage.setItem('estudio.' + k, JSON.stringify(v)); } catch { /* sem storage */ } };
const lembrar = (k, d) => { try { const v = localStorage.getItem('estudio.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } };

// ── formatação ────────────────────────────────────────────────────────────
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const parseDia = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const isoDia = (d) => d.toLocaleDateString('sv-SE');
const hoje = () => isoDia(new Date());
function fData(s) { if (!s) return '—'; const d = parseDia(s); return `${d.getDate()} ${MESES[d.getMonth()]}`; }
function fRel(ms) {
  if (!ms) return '';
  const dias = Math.round((parseDia(hoje()) - parseDia(isoDia(new Date(ms)))) / 864e5);
  return dias <= 0 ? 'hoje' : dias === 1 ? 'ontem' : `há ${dias} dias`;
}
function fDur(s) { if (s == null || isNaN(s)) return ''; s = Math.max(0, s); const m = Math.floor(s / 60); return `${m}:${String(Math.floor(s % 60)).padStart(2, '0')}`; }
function fTam(b) { if (!b) return '0'; const u = ['B', 'KB', 'MB', 'GB']; let i = 0; while (b >= 1024 && i < 3) { b /= 1024; i++; } return `${b < 10 && i ? b.toFixed(1) : Math.round(b)} ${u[i]}`; }
const stTag = (s) => `<span class="st ${esc(s)}" style="--c:var(--s-${esc(s)})">${esc(STATUS[s] || s)}</span>`;
const casa = (txt) => !S.q || txt.toLowerCase().includes(S.q.toLowerCase());
const ehMidia = (p) => /\.(mp4|mov|webm)$/i.test(p || '');
const ehImagem = (p) => /\.(png|jpe?g|webp|gif|svg)$/i.test(p || '');

// ── dados ─────────────────────────────────────────────────────────────────
// ChatGPT nos chatbots: modelos da conta do ChatGPT pelo Codex CLI (sem API key), ao lado dos do Claude
let CODEX = null;
fetch('/api/codex/status').then((r) => r.json()).then((s) => {
  CODEX = s;
  if (s.login === 'chatgpt') document.querySelectorAll('[data-ia-prov="gpt"][disabled]').forEach((b) => { b.disabled = false; b.removeAttribute('title'); });
}).catch(() => {});
// ChatGPT roda na assinatura: não tem custo por chamada
const custoIA = (j) => (j?.custo != null ? 'US$ ' + j.custo.toFixed(2) : /^gpt-/.test(j?.modelo || '') ? 'na assinatura do ChatGPT' : 'US$ ?');
// projeto das Referências = ambiente do Estúdio (pasta referencias/<ambiente>); em "Todos", o último usado
const projetoRef = () => (S.amb && S.amb !== 'kit' && C?.ambientes?.[S.amb] ? S.amb : lembrar('ref.projeto', 'pedroborela'));
const comProjeto = (rota, amb = projetoRef()) => rota + (rota.includes('?') ? '&' : '?') + 'amb=' + encodeURIComponent(amb);
const provDe = (m) => (/^gpt-/.test(m || '') ? 'gpt' : 'claude');
function opcoesProv(base, atual, prov) {
  const op = (v, l) => `<option value="${esc(v)}" ${atual === v ? 'selected' : ''}>${esc(l)}</option>`;
  if (prov === 'claude') return base.map(([v, l]) => op(v, l)).join('');
  const gpt = [CODEX?.padrao, ...(CODEX?.modelos || []).filter((m) => m !== CODEX?.padrao)].filter(Boolean);
  if (/^gpt-/.test(atual || '') && !gpt.includes(atual)) gpt.push(atual);
  return gpt.map((m) => op(m, m + (m === CODEX?.padrao ? ' (recomendado)' : ''))).join('');
}
// [Claude | ChatGPT] + o modelo daquele lado; quem usa só escuta o change do <select> (attr)
function seletorIA(base, atual, attr) {
  const p = provDe(atual), gptOk = CODEX?.login === 'chatgpt';
  return `<span class="ia-sel" data-ia-base="${esc(JSON.stringify(base))}"><span class="ia-prov" role="group" aria-label="IA">
      <button type="button" class="${p === 'claude' ? 'on' : ''}" data-ia-prov="claude">Claude</button>
      <button type="button" class="${p === 'gpt' ? 'on' : ''}" data-ia-prov="gpt" ${gptOk || p === 'gpt' ? '' : 'disabled title="O Codex não está logado com a conta do ChatGPT"'}>ChatGPT</button></span>
    <select ${attr} title="Modelo">${opcoesProv(base, atual, p)}</select></span>`;
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-ia-prov]');
  if (!b || b.disabled) return;
  const w = b.closest('.ia-sel'), s = w.querySelector('select'), base = JSON.parse(w.dataset.iaBase), p = b.dataset.iaProv;
  if (p === provDe(s.value)) return;
  const v = p === 'claude' ? base[0][0] : CODEX?.padrao || CODEX?.modelos?.[0];
  if (!v) return toast('O Codex não está logado com a conta do ChatGPT.');
  s.innerHTML = opcoesProv(base, v, p);
  s.value = v;
  w.querySelectorAll('[data-ia-prov]').forEach((x) => x.classList.toggle('on', x === b));
  s.dispatchEvent(new Event('input', { bubbles: true }));
  s.dispatchEvent(new Event('change', { bubbles: true }));
});
function opcoesModelo(base, atual) {
  const gpt = CODEX?.login === 'chatgpt' ? [CODEX.padrao, ...(CODEX.modelos || []).filter((m) => m !== CODEX.padrao)].filter(Boolean) : [];
  if (/^gpt-/.test(atual || '') && !gpt.includes(atual)) gpt.push(atual);
  const op = (v, l) => `<option value="${esc(v)}" ${atual === v ? 'selected' : ''}>${esc(l)}</option>`;
  return `<optgroup label="Claude">${base.map(([v, l]) => op(v, l)).join('')}</optgroup>`
    + (gpt.length ? `<optgroup label="ChatGPT (sua conta, via Codex)">${gpt.map((m) => op(m, `ChatGPT · ${m}${m === CODEX?.padrao ? ' (recomendado)' : ''}`)).join('')}</optgroup>` : '');
}

async function carregar() {
  const r = await fetch('/api/catalogo');
  C = await r.json();
  V = Object.fromEntries(C.assets.map((a) => [a.path, Math.round(a.mtime || 0)]));
  C.lixeira = await fetch('/api/lixeira').then((x) => x.json()).catch(() => []);
  byId = Object.fromEntries(C.pecas.map((p) => [p.id, p]));
  await window.Plano?.atualizarBase();
  if (S.amb == null) {
    const foco = Object.entries(C.ambientes).find(([, a]) => a.foco)?.[0] || '';
    S.amb = lembrar('amb', foco);
    if (S.amb && !C.ambientes[S.amb]) S.amb = '';
  }
}
const noAmb = (p) => !S.amb || p?.ambiente === S.amb;
const pecas = () => C.pecas.filter((p) => p.tipo !== 'kit' && p.tipo !== 'pasta' && noAmb(p));
const assetsDe = (id) => C.assets.filter((a) => a.projeto === id);
const ambientes = () => Object.entries(C.ambientes).sort((a, b) => (a[1].ordem || 99) - (b[1].ordem || 99));

async function salvar(id, campos) {
  const p = byId[id];
  if (campos.agendado && ['pronto', 'producao', 'revisao'].includes(p.status) && !('status' in campos)) campos.status = 'agendado';
  if (campos.publicado && !('status' in campos)) campos.status = 'publicado';
  Object.assign(p, campos);
  const r = await fetch('/api/peca/' + encodeURIComponent(id), { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(campos) });
  toast(r.ok ? 'Salvo em meta.json' : 'Não consegui salvar');
}

// copia para a área de transferência; se o navegador negar a API, usa um textarea temporário
async function copiar(texto) {
  try { await navigator.clipboard.writeText(texto); return true; } catch { /* tenta o jeito antigo */ }
  const ta = document.createElement('textarea');
  ta.value = texto; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:-9999px;top:0';
  document.body.appendChild(ta); ta.select();
  let ok = false; try { ok = document.execCommand('copy'); } catch { ok = false; }
  ta.remove();
  return ok;
}

let toastT;
function toast(msg, ms = 1900, acao = null) {
  const t = $('#toast');
  t.innerHTML = esc(msg) + (acao ? ` <button class="toast-acao">${esc(acao.rotulo)}</button>` : '');
  t.hidden = false;
  if (acao) t.querySelector('.toast-acao').onclick = () => { t.hidden = true; acao.fn(); };
  clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, ms);
}

// confirmação no próprio Estúdio (Enter confirma, Esc cancela)
function confirmar(titulo, detalhe, rotulo = 'Mover para a lixeira', perigo = false) {
  return new Promise((ok) => {
    const m = $('#modal');
    m.innerHTML = `<div class="confirma" role="dialog" aria-modal="true">
      <h3>${esc(titulo)}</h3><p>${detalhe}</p>
      <div class="btns"><button class="btn ghost" data-resp="0">Cancelar</button><button class="btn ${perigo ? 'perigo' : 'primary'}" data-resp="1">${esc(rotulo)}</button></div></div>`;
    m.hidden = false;
    const fim = (v) => { m.hidden = true; m.innerHTML = ''; document.removeEventListener('keydown', tecla, true); ok(v); };
    const tecla = (e) => { if (e.key === 'Escape') { e.stopPropagation(); fim(false); } if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); fim(true); } };
    document.addEventListener('keydown', tecla, true);
    m.querySelectorAll('[data-resp]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); fim(b.dataset.resp === '1'); }; });
    m.onclick = (e) => { if (e.target === m) fim(false); };
    m.querySelector('[data-resp="1"]').focus();
  });
}

// solta vídeos/imagens que estão lendo o arquivo (o Windows não deixa mover arquivo aberto)
function soltarMidia(caminho) {
  const alvo = f(caminho);
  document.querySelectorAll('video,audio,img').forEach((m) => {
    const src = m.getAttribute('src') || '';
    if (src.startsWith(alvo)) { if (m.pause) m.pause(); m.removeAttribute('src'); if (m.load) m.load(); }
  });
}

// "excluir" = mover para videos_claude/.lixeira, com desfazer
async function excluir(caminho, { titulo, detalhe, semConfirmar = false } = {}) {
  const nome = caminho.split('/').pop();
  if (!semConfirmar && !await confirmar(titulo || `Excluir ${nome}?`, detalhe || `<code>${esc(caminho)}</code> vai para a lixeira do Estúdio. Dá para restaurar depois.`)) return null;
  soltarMidia(caminho);
  const r = await fetch('/api/lixeira', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ caminho }) });
  const res = await r.json();
  if (!r.ok) { toast('Não consegui excluir: ' + (res.erro || r.status), 4000); return null; }
  if (S.sel && (S.sel.id === caminho || S.sel.id.startsWith(caminho + '/'))) S.sel = null;
  if (S.foco && (S.foco === caminho || S.foco.startsWith(caminho + '/'))) S.foco = null;
  await carregar(); render();
  toast(`${nome} foi para a lixeira`, 7000, { rotulo: 'Desfazer', fn: () => restaurarItem(res.id) });
  return res;
}
async function restaurarItem(id) {
  const r = await fetch('/api/restaurar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) });
  const res = await r.json();
  if (!r.ok) { toast('Não consegui restaurar: ' + (res.erro || r.status), 4000); return; }
  await carregar(); render();
  toast(`Restaurado em ${res.restauradoEm}`, 3000);
}

// ── rotas ─────────────────────────────────────────────────────────────────
function irPara(view, extra = {}) {
  S.view = view; S.page = 1; S.q = ''; $('#busca').value = '';
  Object.assign(S.f, extra.f || {});
  if (extra.tipo) S.tipo = extra.tipo;
  S.param = extra.param || '';
  location.hash = view === 'pecas' ? `#/pecas/${S.tipo}` : S.param ? `#/${view}/${encodeURIComponent(S.param)}` : `#/${view}`;
  render();
  $('#main').scrollTop = 0;
}
function lerHash() {
  const [, v, t] = location.hash.split('/');
  if (v) S.view = v;
  if (v === 'pecas' && t) S.tipo = t;
  S.param = v !== 'pecas' && t ? decodeURIComponent(t) : '';
}

// ── trilho ────────────────────────────────────────────────────────────────
function rail() {
  const conta = (t) => pecas().filter((p) => t === 'todas' || p.tipo === t || (t === 'proposta' && p.tipo === 'video')).length;
  const nav = (view, label, icon, n, tipo) => {
    const on = S.view === view && (!tipo || S.tipo === tipo);
    const href = tipo ? `#/pecas/${tipo}` : `#/${view}`;
    return `<a class="nav ${on ? 'on' : ''}" href="${href}" data-go="${view}" ${tipo ? `data-tipo="${tipo}"` : ''}>${ico(icon)}<span>${label}</span>${n != null ? `<em>${n}</em>` : ''}</a>`;
  };
  const kitsOutras = C.pecas.filter((p) => (p.tipo === 'pasta' || p.tipo === 'kit') && noAmb(p)).length;
  const novos = C.pedidos.filter((p) => p.status === 'novo').length;
  const contaAmb = (id) => C.pecas.filter((p) => (id ? p.ambiente === id : true) && p.tipo !== 'kit' && p.tipo !== 'pasta').length;
  $('#rail').innerHTML = `
    <div class="brand"><div class="brand-mark"><i></i></div><div><b>ESTÚDIO</b><small>videos_claude</small></div></div>
    ${nav('painel', 'Painel', 'painel')}
    ${nav('planejamento', 'Planejamento', 'plano')}
    ${nav('cronograma', 'Cronograma', 'cronograma')}
    <h6>Criar</h6>
    ${nav('montagem', 'Montagem', 'montagem', C.pecas.filter((p) => p.montagem && noAmb(p)).length || null)}
    ${nav('modelos', 'Modelos', 'modelo')}
    ${nav('carrosselia', 'Carrossel IA', 'modelo')}
    ${nav('roteiros', 'Roteiro', 'roteiro')}
    ${nav('criar', 'Pedir para a IA', 'criar', novos || null)}
    ${nav('ensaio', 'Ensaio e render', 'timeline')}
    <h6>Pesquisar</h6>
    ${nav('analytics', 'Analytics', 'analytics')}
    ${nav('diagnostico', 'Diagnóstico', 'diagnostico')}
    ${nav('referencias', 'Referências', 'referencias')}
    ${nav('videoia', 'Analisar vídeo', 'timeline')}
    ${nav('pedidos', 'Pedidos enviados', 'pedido', C.pedidos.length || null)}
    <h6>Ambiente</h6>
    <div class="ambs">
      <button class="amb ${!S.amb ? 'on' : ''}" data-amb=""><i style="--c:var(--text)"></i><span>Todos</span><em>${contaAmb('')}</em></button>
      ${ambientes().map(([id, a]) => `<button class="amb ${S.amb === id ? 'on' : ''}" data-amb="${esc(id)}" title="${esc(a.sub || '')}"><i style="--c:${esc(a.cor || 'var(--dim)')}"></i><span>${esc(a.nome)}</span>${a.foco ? '<b title="Foco atual">★</b>' : ''}<em>${contaAmb(id) || ''}</em></button>`).join('')}
    </div>
    <h6>Peças</h6>
    ${nav('pecas', 'Todas', 'todas', conta('todas'), 'todas')}
    ${nav('pecas', 'Reels', 'reel', conta('reel'), 'reel')}
    ${nav('pecas', 'Carrosséis', 'carrossel', conta('carrossel'), 'carrossel')}
    ${nav('pecas', 'Destaques', 'destaque', conta('destaque'), 'destaque')}
    ${nav('pecas', 'Marca & logo', 'marca', conta('marca'), 'marca')}
    ${nav('pecas', 'Roteiros', 'roteiro', conta('roteiro'), 'roteiro')}
    ${nav('pecas', 'Propostas & vídeos', 'proposta', conta('proposta'), 'proposta')}
    ${kitsOutras ? nav('pecas', 'Kits & outras', 'pasta', kitsOutras, 'pasta') : ''}
    <h6>Kit</h6>
    ${nav('skills', 'Habilidades', 'skills', C.skills.length + C.plugins.length + C.mods.length)}
    ${nav('libs', 'Bibliotecas', 'libs', C.libs.length)}
    ${nav('efeitos', 'Efeitos', 'efeitos', C.efeitos.length)}
    ${nav('estilos', 'Estilos', 'estilos', C.estilos.length)}
    ${nav('sons', 'Sons', 'sons', C.sons.length)}
    ${nav('assets', 'Assets', 'assets', assetsVisiveis().length)}
    <div class="rail-fim">${nav('docs', 'Como funciona', 'proposta')}${nav('lixeira', 'Lixeira', 'lixeira', C.lixeira.length || null)}</div>
  `;
}

const VISTA_NOME = { painel: 'Painel', cronograma: 'Cronograma', pecas: 'Peças', skills: 'Habilidades', libs: 'Bibliotecas', efeitos: 'Efeitos', estilos: 'Estilos', sons: 'Sons', assets: 'Assets', lixeira: 'Lixeira', criar: 'Pedir para a IA', roteiros: 'Roteiro', analytics: 'Analytics', referencias: 'Referências', videoia: 'Analisar vídeo', pedidos: 'Pedidos enviados', planejamento: 'Planejamento', diagnostico: 'Diagnóstico', montagem: 'Montagem', modelos: 'Modelos', carrosselia: 'Carrossel IA', ensaio: 'Ensaio e render', cenas: 'Cenas', editor: 'Timeline', imagem: 'Editar imagem', docs: 'Como funciona' };
// os níveis acima da tela atual: [rótulo, href, id da peça para já deixar selecionada]
function trilha() {
  const v = S.view, p = S.param, raiz = ['Estúdio', '#/painel'];
  if (!v || v === 'painel') return [];
  const pecaDe = (x) => (x && (byId[x] || C?.pecas.find((q) => q.pasta === x || String(x).startsWith(q.pasta + '/')))) || null;
  const comPeca = (x) => { const pc = pecaDe(x); return [raiz, ['Peças', '#/pecas/todas'], ...(pc ? [[pc.titulo || pc.id, `#/pecas/${pc.tipo === 'video' ? 'proposta' : pc.tipo || 'todas'}`, pc.id]] : [])]; };
  if (v === 'pecas') return S.tipo && S.tipo !== 'todas' ? [raiz, ['Peças', '#/pecas/todas']] : [raiz];
  if (v === 'cenas' || v === 'editor' || v === 'imagem') return comPeca(p);
  if (v === 'ensaio' && p) return [raiz, ['Ensaio e render', '#/ensaio']];
  if (v === 'planejamento' && p.startsWith('campanha:')) return [raiz, ['Planejamento', '#/planejamento'], ['Campanhas', '#/planejamento/campanhas']];
  if (p && ['roteiros', 'analytics', 'referencias', 'videoia', 'pedidos', 'docs', 'criar', 'montagem'].includes(v) && p !== 'nova') return [raiz, [VISTA_NOME[v], '#/' + v]];
  return [raiz];
}
function topo(titulo, sub) {
  const a = S.amb && C.ambientes[S.amb];
  const T = trilha(), pai = [...T].reverse().find(([, h]) => h);
  let atual = S.view === 'ensaio' && S.param ? (byId[S.param]?.titulo || S.param) : titulo;
  // a tela repetiu o nome do nível de cima: mostra o que está aberto
  if (T.length && atual === T.at(-1)[0]) {
    const p = S.param || '';
    atual = S.view === 'cenas' ? 'Cenas' : S.view === 'referencias' ? (p === 'comentarios' ? 'Comentários' : p.includes(':') ? (p.startsWith('hashtag') ? '#' : '@') + p.split(':')[1] : p)
      : S.view === 'docs' ? (window.Docs?.titulo?.(p) || p) : S.view === 'roteiros' ? 'Roteiro' : atual;
  }
  $('#topTitle').innerHTML = (T.length ? `<nav class="migalhas" aria-label="Você está em">${T.map(([l, h, pc]) => `<a href="${esc(h)}" ${pc ? `data-migalha-peca="${esc(pc)}"` : ''}>${esc(l)}</a>`).join('<i>›</i>')}<i>›</i><span>${esc(atual)}</span></nav>` : '')
    + (pai ? `<a class="voltar-topo" href="${esc(pai[1])}" ${pai[2] ? `data-migalha-peca="${esc(pai[2])}"` : ''} title="Voltar para ${esc(pai[0])}" aria-label="Voltar para ${esc(pai[0])}">←</a>` : '') + `<h1>${esc(titulo)}</h1>${a ? `<span class="amb-pill" style="--c:${esc(a.cor)}">${esc(a.nome)}</span>` : ''}<p>${esc(sub || '')}</p>`;
}

// ── prévias em movimento ──────────────────────────────────────────────────
// <video data-clip="path|t|d"> toca só o trecho [t, t+d] em loop enquanto o mouse está em cima.
function clipVideo(c, poster) {
  if (!c) return '';
  return `<video muted playsinline preload="none" ${poster ? `poster="${f(poster)}"` : ''} data-clip="${esc(c.path)}|${c.t || 0}|${c.d || 4}"></video>`;
}
function tocarClip(v) {
  const [p, t, d] = v.dataset.clip.split('|');
  if (!v.src) {
    v.src = `${f(p)}#t=${t}`;
    v.addEventListener('timeupdate', () => { if (v.currentTime > +t + +d || v.currentTime < +t - 0.5) v.currentTime = +t; });
  }
  v.play().catch(() => {});
}
function pararClip(v) { if (v && !v.paused) v.pause(); }

// ── miniaturas ────────────────────────────────────────────────────────────
function thumbPeca(p) {
  const capa = p.capa ? f(p.capa) : '';
  if (ehMidia(p.principal)) return `<video muted loop playsinline preload="none" ${capa ? `poster="${capa}"` : ''} data-src="${f(p.principal)}"></video>`;
  if (capa) return `<img loading="lazy" src="${capa}" alt="">`;
  return `<div class="script"><span>${esc(TIPO_1[p.tipo] || p.tipo)}</span><b>${esc(p.titulo)}</b><span>${esc(p.formato || '')}</span></div>`;
}

function thumbAsset(a) {
  const k = a.kind;
  if (k === 'imagem' || k === 'vetor' || k === 'sequencia') return `<img loading="lazy" src="${f(a.path)}" alt="">`;
  if (k === 'video') return `<video muted preload="metadata" src="${f(a.path)}#t=0.6"></video>`;
  if (k === 'fonte') return `<div class="ph" style="font-family:'${fonteFam(a)}'"><b style="font-family:inherit">Aa</b>${esc(a.ext)}</div>`;
  if (k === 'audio') return `<div class="ph">${ico('sons')}<b>${fDur(a.dur) || '♪'}</b>${esc(a.ext)}</div>`;
  return `<div class="ph"><b>${esc((a.ext || '').toUpperCase())}</b>${esc(a.name)}</div>`;
}

const fontesCarregadas = new Set();
function fonteFam(a) {
  const fam = 'f_' + a.path.replace(/[^a-z0-9]/gi, '_');
  if (!fontesCarregadas.has(fam)) {
    fontesCarregadas.add(fam);
    new FontFace(fam, `url(${f(a.path)})`).load().then((ff) => document.fonts.add(ff)).catch(() => {});
  }
  return fam;
}

function cardPeca(p) {
  const on = S.sel?.t === 'peca' && S.sel.id === p.id;
  const contain = p.tipo === 'marca' || p.tipo === 'destaque';
  const a = C.ambientes[p.ambiente];
  return `<button class="card ${on ? 'on' : ''}" data-sel="peca:${esc(p.id)}" data-abre="peca:${esc(p.id)}">
    <div class="thumb ${contain ? 'contain' : ''}">${thumbPeca(p)}
      ${p.dur ? `<span class="badge r">${fDur(p.dur)}</span>` : ''}
      ${p.agendado ? `<span class="badge t">${fData(p.agendado)}</span>` : ''}
      ${!S.amb && a ? `<span class="amb-dot" style="--c:${esc(a.cor)}" title="${esc(a.nome)}"></span>` : ''}
    </div>
    <h3>${esc(p.titulo)}</h3>
    <div class="meta">${stTag(p.status)}<span>${esc(TIPO_1[p.tipo] || p.tipo)}</span><span>${fData(p.atualizado)}</span></div>
  </button>`;
}

// capas pequenas das peças onde algo foi usado
function usadoEm(ids, mini = false) {
  if (!ids?.length) return '<small class="nada">nenhuma peça ainda</small>';
  if (mini) {
    return `<span class="covers">${ids.map((id) => { const p = byId[id]; return `<button class="cov" data-sel="peca:${esc(id)}" title="${esc(p?.titulo || id)}">${p?.capa ? `<img loading="lazy" src="${f(p.capa)}" alt="">` : ico(p?.tipo)}</button>`; }).join('')}</span>`;
  }
  return `<span class="uses">${ids.map((id) => `<button class="tag acc" data-sel="peca:${esc(id)}">${esc(byId[id]?.titulo || id)}</button>`).join('')}</span>`;
}

// ── vistas: painel ────────────────────────────────────────────────────────
function vPainel() {
  topo('Painel', `catálogo lido ${new Date(C.geradoEm).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`);
  const P = pecas();
  const prontas = P.filter((p) => ['pronto', 'agendado', 'publicado'].includes(p.status));
  const fila = P.filter((p) => p.status === 'pronto' && !p.agendado);
  const voce = P.filter((p) => ['aguardando-vo', 'roteiro', 'revisao', 'ideia'].includes(p.status));
  const min = P.filter((p) => p.dur && p.tipo !== 'roteiro').reduce((s, p) => s + p.dur, 0);
  const recentes = [...P].sort((a, b) => b.atualizadoMs - a.atualizadoMs).slice(0, 8);
  const prox = P.filter((p) => p.agendado && p.agendado >= hoje()).sort((a, b) => a.agendado.localeCompare(b.agendado));
  const pedidos = C.pedidos.filter((p) => !S.amb || p.ambiente === S.amb);
  const entrada = P.flatMap((p) => (p.entrada || []).map((e) => ({ ...e, projeto: p.id }))).sort((a, b) => b.data.localeCompare(a.data)).slice(0, 6);

  const blocoAmb = !S.amb ? `
    <div class="sec" style="margin-top:0"><h2>Ambientes</h2><p>clique para entrar em um</p></div>
    <div class="amb-cards">${ambientes().map(([id, a]) => {
      const ps = C.pecas.filter((p) => p.ambiente === id && p.tipo !== 'kit' && p.tipo !== 'pasta');
      return `<button class="amb-card" data-amb="${esc(id)}" style="--c:${esc(a.cor)}">
        <b>${esc(a.nome)} ${a.foco ? '<span class="foco">★ foco</span>' : ''}</b><small>${esc(a.sub || '')}</small>
        <span>${ps.length} peças · ${ps.filter((p) => ['pronto', 'agendado', 'publicado'].includes(p.status)).length} prontas · ${ps.filter((p) => ['aguardando-vo', 'roteiro', 'ideia'].includes(p.status)).length} esperando</span>
      </button>`;
    }).join('')}</div>` : '';

  return `${blocoAmb}
  <div class="tiles">
    <button class="tile hot" data-go="pecas" data-tipo="todas"><b>${prontas.length}<small> / ${P.length}</small></b><span>peças prontas</span></button>
    <button class="tile" data-go="cronograma"><b>${fila.length}</b><span>prontas sem data</span></button>
    <button class="tile" data-go="pecas" data-tipo="roteiro"><b>${voce.length}</b><span>esperando você</span></button>
    <button class="tile" data-go="pecas" data-tipo="reel"><b>${fDur(min)}</b><span>de vídeo final</span></button>
    <button class="tile" data-go="criar"><b>${pedidos.length}</b><span>pedidos no criador</span></button>
  </div>
  <div class="cols">
    <div>
      <div class="sec" style="margin-top:0"><h2>Mexidos por último</h2><p>pela data do arquivo mais novo · duplo clique abre no visualizador</p></div>
      ${recentes.length ? `<div class="grid">${recentes.map(cardPeca).join('')}</div>` : '<div class="empty">Nenhuma peça neste ambiente ainda.</div>'}
    </div>
    <div>
      ${pedidos.length ? `<div class="sec" style="margin-top:0"><h2>Pedidos para o Claude</h2><p>${pedidos.length}</p></div>
      <div class="rows">${pedidos.slice(0, 5).map((p) => `
        <div class="row" style="--cols:36px minmax(0,1fr) auto">
          <span class="mini">${ico('pedido')}</span>
          <span style="min-width:0"><b>${esc(p.titulo)}</b><small>${esc(p.formato || '')} · ${esc((p.efeitos || []).length)} efeitos · ${new Date(p.criadoEm).toLocaleDateString('pt-BR')}</small></span>
          <span class="btns"><button class="btn sm" data-go="pedidos" data-pre="${esc(p.slug)}">Abrir</button><button class="x lixo" data-excluir="estudio/pedidos/${esc(p.slug)}" data-titulo="Excluir o pedido “${esc(p.titulo)}”?" title="Excluir pedido">${ico('lixeira')}</button></span>
        </div>`).join('')}</div>` : ''}
      <div class="sec" ${pedidos.length ? '' : 'style="margin-top:0"'}><h2>Esta semana</h2><p>vagas da rotina</p><span class="grow"></span><button class="btn sm" data-go="planejamento">Planejamento</button></div>
      <div id="plPainel"></div>
      <div class="sec"><h2>Esperando você</h2><p>${voce.length}</p></div>
      ${linhasPecas(voce, (p) => esc(p.descricao).slice(0, 90))}
      <div class="sec"><h2>Próximas publicações</h2><p>${prox.length}</p><span class="grow"></span><button class="btn sm" data-go="cronograma">Agendar</button></div>
      ${prox.length ? linhasPecas(prox, (p) => `${fData(p.agendado)} · ${esc(TIPO_1[p.tipo])}`) : `<div class="empty">Nada agendado. ${fila.length} peças prontas esperando data no cronograma.</div>`}
      ${entrada.length ? `<div class="sec"><h2>Arquivos que você mandou</h2><p>o Claude vê estes em &lt;pasta&gt;/entrada</p></div>
      <div class="rows">${entrada.map((e) => `<button class="row" style="--cols:minmax(0,1fr) auto" data-sel="peca:${esc(e.projeto)}"><span style="min-width:0"><b>${esc(e.nome)}</b><small>${esc(e.nota || 'sem nota')}</small></span><small>${esc(byId[e.projeto]?.titulo || e.projeto)}</small></button>`).join('')}</div>` : ''}
      ${C.avisos.length ? `<div class="sec"><h2>Avisos do catálogo</h2></div><div class="rows">${C.avisos.map((a) => `<div class="row" style="--cols:1fr"><small>${esc(a)}</small></div>`).join('')}</div>` : ''}
    </div>
  </div>`;
}

function linhasPecas(lista, sub) {
  if (!lista.length) return '<div class="empty">Nada aqui.</div>';
  return `<div class="rows">${lista.map((p) => `
    <button class="row ${S.sel?.id === p.id ? 'on' : ''}" data-sel="peca:${esc(p.id)}">
      <span class="mini">${p.capa ? `<img loading="lazy" src="${f(p.capa)}" alt="">` : ico(p.tipo)}</span>
      <span style="min-width:0"><b>${esc(p.titulo)}</b><small>${sub(p)}</small></span>
      ${stTag(p.status)}
    </button>`).join('')}</div>`;
}

// ── vistas: peças ─────────────────────────────────────────────────────────
function filtrarPecas() {
  let L = S.tipo === 'pasta' ? C.pecas.filter((p) => (p.tipo === 'pasta' || p.tipo === 'kit') && noAmb(p))
    : pecas().filter((p) => S.tipo === 'todas' || p.tipo === S.tipo || (S.tipo === 'proposta' && p.tipo === 'video'));
  const base = L;
  if (S.f.marca) L = L.filter((p) => p.marca === S.f.marca);
  if (S.f.status) L = L.filter((p) => p.status === S.f.status);
  L = L.filter((p) => casa([p.titulo, p.id, p.descricao, p.serie, p.marca, p.notas, ...(Object.values(p.usa).flat())].join(' ')));
  const cmp = {
    recente: (a, b) => b.atualizadoMs - a.atualizadoMs,
    criado: (a, b) => (b.criado || '').localeCompare(a.criado || ''),
    antigo: (a, b) => (a.criado || '').localeCompare(b.criado || ''),
    nome: (a, b) => a.titulo.localeCompare(b.titulo, 'pt'),
    status: (a, b) => ORDEM_STATUS.indexOf(a.status) - ORDEM_STATUS.indexOf(b.status),
    duracao: (a, b) => (b.dur || 0) - (a.dur || 0),
    agendado: (a, b) => (a.agendado || '9').localeCompare(b.agendado || '9'),
    tamanho: (a, b) => b.size - a.size,
  }[S.sort.pecas];
  return { L: [...L].sort(cmp), base };
}

function vPecas() {
  const { L, base } = filtrarPecas();
  topo(TIPOS[S.tipo] || S.tipo, `${L.length} de ${base.length} · duplo clique abre no visualizador`);
  const marcas = [...new Set(base.map((p) => p.marca))];
  const status = ORDEM_STATUS.filter((s) => base.some((p) => p.status === s));
  return `
  <div class="tools">
    <span class="lbl">Ordenar</span>
    <select class="sel" data-sort="pecas">
      ${[['recente', 'Mexidos por último'], ['criado', 'Criados por último'], ['antigo', 'Mais antigos'], ['nome', 'Nome'], ['status', 'Status'], ['duracao', 'Duração'], ['agendado', 'Data agendada'], ['tamanho', 'Tamanho em disco']]
        .map(([v, l]) => `<option value="${v}" ${S.sort.pecas === v ? 'selected' : ''}>${l}</option>`).join('')}
    </select>
    <span class="sep"></span>
    ${status.map((s) => `<button class="chip ${S.f.status === s ? 'on' : ''}" data-f="status" data-v="${s}"><i class="dot" style="--c:var(--s-${s})"></i>${STATUS[s]}<em>${base.filter((p) => p.status === s).length}</em></button>`).join('')}
    ${marcas.length > 1 ? '<span class="sep"></span>' + marcas.map((m) => `<button class="chip ${S.f.marca === m ? 'on' : ''}" data-f="marca" data-v="${esc(m)}">${esc(m)}</button>`).join('') : ''}
  </div>
  ${L.length ? `<div class="grid">${L.map(cardPeca).join('')}</div>` : `<div class="empty">Nenhuma peça${S.amb ? ' neste ambiente' : ''} com esses filtros.</div>`}`;
}

// ── vistas: cronograma ────────────────────────────────────────────────────
function vCronograma() {
  const P = pecas();
  const datas = P.flatMap((p) => [p.criado, p.atualizado, p.agendado, p.publicado]).filter(Boolean).sort();
  if (!datas.length) { topo('Cronograma', ''); return '<div class="empty">Nenhuma peça neste ambiente.</div>'; }
  const ini = parseDia(datas[0]); ini.setDate(ini.getDate() - 2);
  const fim = parseDia([...datas, hoje()].sort().at(-1)); fim.setDate(fim.getDate() + 14);
  const dias = Math.round((fim - ini) / 864e5) + 1;
  const livre = ($('#main').clientWidth || 1000) - 48 - 262;
  const dw = Math.max(24, Math.min(46, Math.floor(livre / dias)));
  const idx = (s) => Math.round((parseDia(s) - ini) / 864e5);
  const iHoje = idx(hoje());
  topo('Cronograma', `${fData(isoDia(ini))} → ${fData(isoDia(fim))} · barra = produção · losango = agendado · círculo = publicado`);

  let head = '', bg = '';
  for (let i = 0; i < dias; i++) {
    const d = new Date(ini); d.setDate(ini.getDate() + i);
    const we = d.getDay() === 0 || d.getDay() === 6;
    const mes = d.getDate() === 1 || i === 0 ? `<span class="mes">${MESES[d.getMonth()]}</span>` : '';
    head += `<div class="g-day ${we ? 'we' : ''} ${i === iHoje ? 'hoje' : ''}">${mes}${d.getDate()}<i>${'DSTQQSS'[d.getDay()]}</i></div>`;
    if (we) bg += `<div class="we" style="left:calc(${i} * var(--dw))"></div>`;
  }
  bg += `<div class="hoje" style="left:calc(${iHoje} * var(--dw) + var(--dw) / 2 - 1px)"></div>`;

  const lanes = [['reel', 'Reels'], ['carrossel', 'Carrosséis'], ['destaque', 'Destaques'], ['marca', 'Marca & logo'], ['proposta', 'Propostas & vídeos'], ['roteiro', 'Roteiros']];
  let body = '';
  for (const [t, nome] of lanes) {
    const rows = P.filter((p) => p.tipo === t || (t === 'proposta' && p.tipo === 'video')).filter((p) => casa(p.titulo + ' ' + p.id))
      .sort((a, b) => (a.criado || '').localeCompare(b.criado || ''));
    if (!rows.length) continue;
    body += `<div class="g-lane">${nome}</div>`;
    for (const p of rows) {
      const a = idx(p.criado), b = idx(p.atualizado);
      body += `<div class="g-row ${S.sel?.id === p.id ? 'on' : ''}" data-sel="peca:${esc(p.id)}" title="${esc(p.titulo)}">
        <div class="g-label"><b>${esc(p.titulo)}</b>${stTag(p.status)}</div>
        <div class="g-track">
          <div class="g-bar ${esc(p.status)}" style="--c:var(--s-${esc(p.status)});left:calc(${a} * var(--dw) + 3px);width:calc(${b - a + 1} * var(--dw) - 6px)"></div>
          ${p.agendado ? `<div class="g-mark" style="left:calc(${idx(p.agendado)} * var(--dw))" title="Agendado ${fData(p.agendado)}"></div>` : ''}
          ${p.publicado ? `<div class="g-mark pub" style="left:calc(${idx(p.publicado)} * var(--dw))" title="Publicado ${fData(p.publicado)}"></div>` : ''}
        </div></div>`;
    }
  }

  const fila = P.filter((p) => ['pronto', 'agendado', 'publicado'].includes(p.status) && p.tipo !== 'marca')
    .filter((p) => casa(p.titulo + ' ' + p.id))
    .sort((a, b) => (a.publicado ? 1 : 0) - (b.publicado ? 1 : 0) || (a.agendado || '9').localeCompare(b.agendado || '9') || b.atualizadoMs - a.atualizadoMs);

  return `
  <div class="gantt" style="--days:${dias};--dw:${dw}px" id="gantt">
    <div class="g-inner">
      <div class="g-head"><div class="g-corner">peça</div>${head}</div>
      <div style="position:relative"><div class="g-bg">${bg}</div>${body}</div>
    </div>
  </div>
  <div class="legend">
    ${['roteiro', 'aguardando-vo', 'producao', 'revisao', 'pronto'].map((s) => `<span><i style="--c:var(--s-${s})"></i>${STATUS[s]}</span>`).join('')}
    <span class="dia">agendado</span><span class="pub">publicado</span>
  </div>
  <div class="sec"><h2>Fila de publicação</h2><p>escolha a data: a peça vira “Agendado” e aparece no cronograma</p></div>
  ${fila.length ? `<div class="rows queue">${fila.map((p) => `
    <div class="row ${S.sel?.id === p.id ? 'on' : ''}" data-sel="peca:${esc(p.id)}">
      <span class="mini">${p.capa ? `<img loading="lazy" src="${f(p.capa)}" alt="">` : ico(p.tipo)}</span>
      <span style="min-width:0"><b>${esc(p.titulo)}</b><small>${esc(TIPO_1[p.tipo])} · ${esc(p.formato)} ${p.dur ? '· ' + fDur(p.dur) : ''}</small></span>
      ${stTag(p.status)}
      <input type="date" value="${esc(p.agendado)}" data-salvar="${esc(p.id)}" data-campo="agendado" title="Agendar para">
      ${p.publicado ? `<small>publicado ${fData(p.publicado)}</small>` : `<button class="btn sm" data-publicar="${esc(p.id)}">Publicado hoje</button>`}
    </div>`).join('')}</div>` : '<div class="empty">Nenhuma peça pronta.</div>'}`;
}

// ── vistas: kit ───────────────────────────────────────────────────────────
function casaPadrao(nome, padroes) {
  return (padroes || []).some((p) => p.endsWith('*') ? nome.startsWith(p.slice(0, -1)) : nome === p);
}
function familiaDe(s) {
  return C.familias.find((fa) => casaPadrao(s.nome, fa.match) || (fa.plugin && s.plugin === fa.plugin)) || null;
}

function vSkills() {
  const aba = S.f.aba;
  const abas = [['familias', 'O que sei fazer', C.familias.length], ['skills', 'Todas as skills', C.skills.length], ['plugins', 'Plugins', C.plugins.length], ['mods', 'Mods', C.mods.length]];
  topo('Habilidades', `${C.skills.length} skills · ${C.plugins.length} plugins · ${C.mods.length} mods`);
  const barra = `<div class="tools">${abas.map(([v, l, n]) => `<button class="chip ${aba === v ? 'on' : ''}" data-f="aba" data-v="${v}" data-fixo>${l}<em>${n}</em></button>`).join('')}
    ${aba !== 'familias' ? `<span class="sep"></span><button class="chip ${S.f.usadas ? 'on' : ''}" data-toggle="usadas">Só as usadas em peças</button>` : ''}
    <span class="grow"></span>
    ${aba === 'skills' ? `<span class="lbl">Ordenar</span><select class="sel" data-sort="skills">${[['uso', 'Mais usadas'], ['data', 'Mais recentes'], ['nome', 'Nome']].map(([v, l]) => `<option value="${v}" ${S.sort.skills === v ? 'selected' : ''}>${l}</option>`).join('')}</select>` : ''}
  </div>`;

  if (aba === 'familias') {
    const grupos = C.familias.map((fa) => {
      const membros = C.skills.filter((s) => familiaDe(s) === fa);
      const plug = fa.plugin ? C.plugins.find((p) => p.id === fa.plugin) : null;
      const usos = [...new Set([...membros.flatMap((s) => s.usadoEm), ...(plug?.usadoEm || [])])];
      return { fa, membros, plug, usos };
    }).filter((g) => casa([g.fa.nome, g.fa.oque, g.fa.faz, ...g.membros.map((s) => s.nome)].join(' ')));
    const resto = C.skills.filter((s) => !familiaDe(s));
    return `${barra}
    <div class="kit-grid">${grupos.map(({ fa, membros, plug, usos }) => `
      <article class="kit-card ${usos.length ? 'usado' : ''}">
        <header><h3>${esc(fa.nome)}</h3><span class="lbl">${membros.length} skill${membros.length === 1 ? '' : 's'}${plug ? ' · plugin' : ''}</span></header>
        <p class="oque">${esc(fa.oque)}</p>
        <div class="faz"><span class="lbl">O que dá pra fazer</span><p>${esc(fa.faz)}</p></div>
        <div class="uso"><span class="lbl">Usado em</span>${usadoEm(usos, true)}</div>
        ${membros.length ? `<div class="membros">${membros.map((s) => `<button class="tag" data-sel="skills:${esc(s.id)}">${esc(s.nome)}</button>`).join('')}</div>` : ''}
      </article>`).join('')}
      ${resto.length ? `<article class="kit-card"><header><h3>Outras skills</h3><span class="lbl">${resto.length}</span></header>
        <p class="oque">Habilidades gerais (negócios, finanças, dados, jurídico…) que vêm dos plugins e do claude.ai. Clique para ler o que cada uma faz.</p>
        <div class="membros">${resto.map((s) => `<button class="tag" data-sel="skills:${esc(s.id)}">${esc(s.nome)}</button>`).join('')}</div></article>` : ''}
    </div>`;
  }

  let L = aba === 'plugins' ? C.plugins : aba === 'mods' ? C.mods : C.skills;
  if (S.f.usadas) L = L.filter((s) => s.usadoEm?.length);
  L = L.filter((s) => casa([s.nome, s.desc, s.origem, ...(s.skills || [])].join(' ')));
  const so = S.sort.skills;
  L = [...L].sort(so === 'nome' ? (a, b) => a.nome.localeCompare(b.nome)
    : so === 'data' ? (a, b) => (b.data || '').localeCompare(a.data || '')
      : (a, b) => (b.usadoEm?.length || 0) - (a.usadoEm?.length || 0) || (b.data || '').localeCompare(a.data || ''));
  return `${barra}
  ${L.length ? `<div class="rows">${L.map((s) => `
    <button class="row ${S.sel?.id === s.id && S.sel?.t === aba ? 'on' : ''}" style="--cols:minmax(180px,1fr) minmax(0,2fr) minmax(120px,auto)" data-sel="${aba}:${esc(s.id)}">
      <span style="min-width:0"><b>${esc(s.nome)}</b><small>${esc(familiaDe(s)?.nome || s.origem || (s.marketplace ? s.marketplace + ' · v' + s.versao : s.data))}</small></span>
      <span class="desc">${esc(s.desc || (s.skills?.length ? s.skills.length + ' skills: ' + s.skills.join(', ') : ''))}</span>
      ${usadoEm(s.usadoEm, true)}
    </button>`).join('')}</div>` : '<div class="empty">Nada com esses filtros.</div>'}`;
}

function vLibs() {
  topo('Bibliotecas', `${C.libs.length} · o que cada uma faz e onde já foi usada`);
  const ordemCat = ['render', 'gráfico', 'animação', 'kit local', 'tipografia', 'python', 'dados', 'documento', 'npm', 'fonte'];
  const cats = [...new Set(C.libs.map((l) => l.cat))].sort((a, b) => (ordemCat.indexOf(a) + 1 || 99) - (ordemCat.indexOf(b) + 1 || 99));
  const sel = S.f.cat;
  return `
  <div class="tools">${cats.map((c) => `<button class="chip ${sel === c ? 'on' : ''}" data-f="cat" data-v="${esc(c)}">${esc(c)}<em>${C.libs.filter((l) => l.cat === c).length}</em></button>`).join('')}</div>
  ${cats.filter((c) => !sel || c === sel).map((c) => {
    const L = C.libs.filter((l) => l.cat === c && casa([l.nome, l.desc, l.faz].join(' '))).sort((a, b) => b.usadoEm.length - a.usadoEm.length || a.nome.localeCompare(b.nome));
    if (!L.length) return '';
    return `<div class="sec"><h2>${esc(c)}</h2><p>${L.length}</p></div>
    <div class="kit-grid">${L.map((l) => `
      <article class="kit-card lib ${S.sel?.id === l.id ? 'on' : ''} ${l.usadoEm.length ? 'usado' : ''}" data-sel="libs:${esc(l.id)}">
        <header><h3>${esc(l.nome)}</h3><span class="lbl">${esc(l.versoes.join(', '))}</span></header>
        <p class="oque">${esc(l.faz || l.desc || 'Sem descrição ainda.')}</p>
        ${l.faz && l.desc ? `<p class="nota">${esc(l.desc)}</p>` : ''}
        <div class="uso"><span class="lbl">Usado em ${l.usadoEm.length}</span>${usadoEm(l.usadoEm, true)}</div>
      </article>`).join('')}</div>`;
  }).join('')}`;
}

function vEfeitos() {
  let L = C.efeitos;
  const cats = [...new Set(L.map((e) => e.cat))];
  const feitos = L.filter((e) => e.status !== 'referência').length;
  if (S.f.cat) L = L.filter((e) => e.cat === S.f.cat);
  if (S.f.ref === 'feito') L = L.filter((e) => e.status !== 'referência');
  if (S.f.ref === 'ref') L = L.filter((e) => e.status === 'referência');
  L = L.filter((e) => casa([e.nome, e.desc, e.faz, e.cat, e.arquivo].join(' ')));
  topo('Efeitos', `${feitos} feitos aqui · ${C.efeitos.length - feitos} referências para fazer · passe o mouse para ver em movimento`);
  return `
  <div class="tools">
    <button class="chip ${S.f.ref === 'feito' ? 'on' : ''}" data-f="ref" data-v="feito">Feitos aqui<em>${feitos}</em></button>
    <button class="chip ${S.f.ref === 'ref' ? 'on' : ''}" data-f="ref" data-v="ref">Referências<em>${C.efeitos.length - feitos}</em></button>
    <span class="sep"></span>
    ${cats.map((c) => `<button class="chip ${S.f.cat === c ? 'on' : ''}" data-f="cat" data-v="${esc(c)}">${esc(c)}<em>${C.efeitos.filter((e) => e.cat === c).length}</em></button>`).join('')}
    <span class="grow"></span><button class="btn sm" data-go="criar">${ico('criar')}Montar vídeo com efeitos</button>
  </div>
  <div class="grid wide">${L.map((e) => cardEfeito(e)).join('')}</div>`;
}

function cardEfeito(e, extra = '') {
  return `<button class="card fx ${S.sel?.id === e.id ? 'on' : ''}" data-sel="efeitos:${esc(e.id)}" ${extra}>
    <div class="thumb">${e.clip ? clipVideo(e.clip, e.preview) : e.preview ? `<img loading="lazy" src="${f(e.preview)}" alt="">` : `<div class="ph">${ico('efeitos')}<b>${esc(e.nome)}</b></div>`}
      <span class="badge">${esc(e.cat)}</span>
      ${e.status === 'referência' ? '<span class="badge r ref">referência</span>' : e.clip ? '<span class="badge r">▶ em movimento</span>' : ''}
    </div>
    <h3>${esc(e.nome)}</h3>
    <p class="fx-faz">${esc(e.faz || e.desc || '')}</p>
  </button>`;
}

function vEstilos() {
  let L = C.estilos;
  const cats = [...new Set(L.map((e) => e.cat))];
  if (S.f.usadas) L = L.filter((e) => e.usadoEm.length);
  if (S.f.cat) L = L.filter((e) => e.cat === S.f.cat);
  L = L.filter((e) => casa([e.nome, e.id, e.desc, e.cat, e.cn, e.filme].join(' ')));
  L = [...L].sort((a, b) => b.usadoEm.length - a.usadoEm.length || a.nome.localeCompare(b.nome));
  topo('Estilos', `${C.estilos.length} estilos de filme da lemo-opuscar · ${C.estilos.filter((e) => e.usadoEm.length).length} já usados (passe o mouse)`);
  return `
  <div class="tools">
    <button class="chip ${S.f.usadas ? 'on' : ''}" data-toggle="usadas">Só os usados</button><span class="sep"></span>
    ${cats.map((c) => `<button class="chip ${S.f.cat === c ? 'on' : ''}" data-f="cat" data-v="${esc(c)}">${esc(c)}<em>${C.estilos.filter((e) => e.cat === c).length}</em></button>`).join('')}
  </div>
  <div class="grid wide">${L.map((e) => cardEstilo(e)).join('')}</div>`;
}

function cardEstilo(e, extra = '') {
  const capa = e.clip ? clipVideo(e.clip, e.poster && !e.poster.startsWith('@') ? e.poster : null)
    : e.poster ? `<img loading="lazy" src="${f(e.poster)}" alt="">`
      : `<div class="script"><span>${esc(e.cat)}</span><b>${esc(e.nome)}</b><span>${esc(e.cn || '')}</span></div>`;
  return `<button class="card ${S.sel?.id === e.id ? 'on' : ''}" data-sel="estilos:${esc(e.id)}" ${extra}>
    <div class="thumb">${capa}${e.usadoEm.length ? `<span class="badge t" style="color:var(--accent)">usado ${e.usadoEm.length}×</span>` : ''}</div>
    <h3>${esc(e.nome)}</h3>
    <p class="fx-faz">${esc(e.desc)}</p>
  </button>`;
}

function vSons() {
  const sfx = C.sons.filter((s) => casa([s.nome, s.id, s.cat, s.uso, s.criador].join(' ')));
  const cats = [...new Set(C.sons.map((s) => s.cat).filter(Boolean))];
  const lista = S.f.cat ? sfx.filter((s) => s.cat === S.f.cat) : sfx;
  const trilhas = C.assets.filter((a) => a.kind === 'audio' && noAmb(byId[a.projeto]) && casa(a.name + ' ' + a.projeto + ' ' + a.path)).sort((a, b) => b.mtime - a.mtime);
  topo('Sons', `${C.sons.length} SFX na sfx_lib · ${trilhas.length} trilhas, vozes e mixes nos projetos`);
  const linha = (id, path, nome, sub, usos, sel) => `
    <div class="row ${S.sel?.id === id ? 'on' : ''}" style="--cols:36px minmax(0,1fr) auto" data-sel="${sel}">
      <button class="x play" data-play="${esc(path)}" title="Tocar">${audio.dataset.p === path && !audio.paused ? '❚❚' : '▶'}</button>
      <span style="min-width:0"><b>${esc(nome)}</b><small>${sub}</small></span>
      ${usos}
    </div>`;
  return `
  ${cats.length ? `<div class="tools">${cats.map((c) => `<button class="chip ${S.f.cat === c ? 'on' : ''}" data-f="cat" data-v="${esc(c)}">${esc(c)}<em>${C.sons.filter((s) => s.cat === c).length}</em></button>`).join('')}</div>` : ''}
  <div class="sec" style="margin-top:0"><h2>SFX de transição</h2><p>sfx_lib · hit = segundos até o transiente (t = beat − hit) · dá pra arrastar para a timeline</p></div>
  <div class="rows">${lista.map((s) => linha(s.id, s.path, s.nome, `${esc(s.cat || s.id)} · ${s.dur.toFixed(2)} s · hit ${s.hit.toFixed(3)} s${s.uso ? ' · ' + esc(s.uso) : ''}`, usadoEm(s.usadoEm, true), `sons:${s.id}`)).join('')}</div>
  <div class="sec"><h2>Trilhas, vozes e mixes</h2><p>todo áudio encontrado nos projetos${S.amb ? ' deste ambiente' : ''}</p></div>
  <div class="rows">${trilhas.map((a) => linha(a.path, a.path, a.name, `${esc(a.path)} · ${fDur(a.dur)} · ${fTam(a.size)}`, usadoEm([a.projeto], true), `asset:${esc(a.path)}`)).join('')}</div>`;
}

const assetsVisiveis = () => C.assets.filter((a) => noAmb(byId[a.projeto]));
let listaAtual = [];   // a lista que o visualizador percorre com ← →

function filtrarAssets() {
  let L = assetsVisiveis();
  if (S.f.projeto) L = L.filter((a) => a.projeto === S.f.projeto);
  const base = L;
  if (S.f.kind) L = L.filter((a) => a.kind === S.f.kind);
  L = L.filter((a) => casa(a.path + ' ' + a.kind));
  L = [...L].sort({
    recente: (a, b) => b.mtime - a.mtime, antigo: (a, b) => a.mtime - b.mtime,
    tamanho: (a, b) => b.size - a.size, nome: (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }),
    duracao: (a, b) => (b.dur || 0) - (a.dur || 0),
  }[S.sort.assets]);
  return { L, base };
}

function vAssets() {
  const { L, base } = filtrarAssets();
  listaAtual = L;
  const POR = 120;
  const vis = L.slice(0, S.page * POR);
  topo('Assets', `${L.length} arquivos${S.f.projeto ? ' em ' + (byId[S.f.projeto]?.titulo || S.f.projeto) : ''} · duplo clique abre no visualizador`);
  const projetos = [...new Set(assetsVisiveis().map((a) => a.projeto))].sort();
  return `
  <div class="tools">
    <select class="sel" data-fsel="projeto"><option value="">Todos os projetos</option>${projetos.map((p) => `<option value="${esc(p)}" ${S.f.projeto === p ? 'selected' : ''}>${esc(byId[p]?.titulo || p)}</option>`).join('')}</select>
    <span class="sep"></span>
    ${Object.entries(KIND).map(([k, l]) => `<button class="chip ${S.f.kind === k ? 'on' : ''}" data-f="kind" data-v="${k}">${l}<em>${base.filter((a) => a.kind === k).length}</em></button>`).join('')}
    <span class="grow"></span><span class="lbl">Ordenar</span>
    <select class="sel" data-sort="assets">${[['recente', 'Mais novos'], ['antigo', 'Mais antigos'], ['tamanho', 'Maiores'], ['duracao', 'Mais longos'], ['nome', 'Nome']].map(([v, l]) => `<option value="${v}" ${S.sort.assets === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
  </div>
  ${vis.length ? `<div class="grid">${vis.map((a) => `
    <button class="card ${S.sel?.t === 'asset' && S.sel.id === a.path ? 'on' : ''}" data-sel="asset:${esc(a.path)}" data-abre="asset:${esc(a.path)}" title="${esc(a.path)}">
      <div class="thumb contain">${thumbAsset(a)}
        <span class="lixo-card" role="button" tabindex="0" title="Excluir" data-excluir="${esc(a.kind === 'sequencia' ? a.dir : a.path)}">${ico('lixeira')}</span>
        <span class="badge">${a.kind === 'sequencia' ? a.count + ' frames' : esc(a.ext)}</span>
        ${a.dur ? `<span class="badge r">${fDur(a.dur)}</span>` : ''}</div>
      <h3>${esc(a.name)}</h3>
      <div class="meta"><span>${esc(a.projeto)}</span><span>${fTam(a.size)}</span><span>${fRel(a.mtime)}</span></div>
    </button>`).join('')}</div>` : '<div class="empty">Nenhum asset com esses filtros.</div>'}
  ${L.length > vis.length ? `<div class="more"><button class="btn" data-mais>Mostrar mais (${L.length - vis.length})</button></div>` : ''}`;
}

// ── inspetor ──────────────────────────────────────────────────────────────
function achar(t, id) {
  if (t === 'peca') return byId[id];
  if (t === 'asset') return C.assets.find((a) => a.path === id);
  const lista = { skills: C.skills, plugins: C.plugins, mods: C.mods, libs: C.libs, efeitos: C.efeitos, estilos: C.estilos, sons: C.sons }[t];
  return lista?.find((x) => x.id === id);
}

function palco(a, abre) {
  if (!a) return '';
  const k = a.kind;
  let inner;
  if (k === 'video') inner = `<video controls preload="metadata" src="${f(a.path)}${a.t ? '#t=' + a.t : ''}"></video>`;
  else if (k === 'imagem' || k === 'vetor' || k === 'sequencia') inner = `<img src="${f(a.path)}" alt="">`;
  else if (k === 'audio') inner = `<audio controls src="${f(a.path)}"></audio>`;
  else if (k === 'fonte') inner = `<div class="fontspec" style="font-family:'${fonteFam(a)}'">Aa Bb Cc<br>0123 ãçé</div>`;
  else inner = `<div class="ph"><b>${esc((a.ext || '').toUpperCase())}</b>${esc(a.name || '')}</div>`;
  return `<div class="stage">${inner}${abre ? `<button class="stage-open" data-abre="${esc(abre)}" title="Abrir no visualizador">${ico('expandir')}</button>` : ''}</div>`;
}

function saidasDe(p) {
  return assetsDe(p.id).filter((a) => ['video', 'imagem', 'sequencia', 'vetor'].includes(a.kind))
    .sort((a, b) => (a.kind === 'video' ? 0 : 1) - (b.kind === 'video' ? 0 : 1) || (/\/out\//.test(b.path) ? 1 : 0) - (/\/out\//.test(a.path) ? 1 : 0) || b.mtime - a.mtime);
}

// imagens de saída que vale editar (sem folhas de contato/checagens nem sequências de frames)
function imagensEditaveis(p) {
  return assetsDe(p.id).filter((a) => ['imagem', 'vetor'].includes(a.kind) && !/\/(check|sheet|frames|seq|beat|cand|probe|heads)\//.test(a.path) && !/_editado\.png$/i.test(a.name))
    .sort((a, b) => (/\/out\//.test(b.path) ? 1 : 0) - (/\/out\//.test(a.path) ? 1 : 0) || a.name.localeCompare(b.name, undefined, { numeric: true }));
}

// posts do Analytics ligados a esta peça (window.Analytics.posts, com taxas)
function desempenho(p) {
  const ps = (window.Analytics?.posts || []).filter((x) => x.peca === p.pasta);
  if (!ps.length) return '';
  const n = (v) => (v == null ? '—' : v.toLocaleString('pt-BR'));
  const pc = (v) => (v == null ? '—' : (v * 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + '%');
  return `<div class="blk"><h4>Desempenho no Instagram</h4>${ps.map((x) => `<div class="an-mini"><small>${esc(x.data.split('-').reverse().join('/'))} · ${esc(x.formato)}</small>
    <span><b>${n(x.metricas.alcance)}</b> alcance</span><span><b>${pc(x.taxas?.envioSalvo)}</b> salvo+envio</span><span><b>${n(x.metricas.seguidoresGanhos)}</b> seguidores</span></div>`).join('')}
    <div class="btns"><a class="btn sm ghost" href="#/analytics">${ico('analytics')}Ver no Analytics</a></div></div>`;
}

function inspPeca(p) {
  const todos = assetsDe(p.id);
  const saidas = saidasDe(p).slice(0, 40);
  const fp = S.foco || p.principal || p.capa;
  const foco = todos.find((a) => a.path === fp) || (fp ? { path: fp, kind: ehMidia(fp) ? 'video' : 'imagem' } : null);
  const usa = p.usa || {};
  const grupo = (nome, t, lista) => lista?.length ? `<h4>${nome}</h4><span class="uses">${lista.map((n) => {
    const tt = t === 'skills' && !C.skills.some((s) => s.id === n) && C.plugins.some((x) => x.id === n) ? 'plugins' : t;
    return `<button class="tag" data-sel="${tt}:${esc(n)}">${esc(achar(tt, n)?.nome || n)}</button>`;
  }).join('')}</span>` : '';
  const pastaAbs = `${C.raiz}\\${p.pasta}`;
  const videos = todos.filter((a) => a.kind === 'video' && !/\/ref\//.test(a.path));
  return `
  ${palco(foco, foco ? `asset:${foco.path}|peca:${p.id}` : '')}
  ${saidas.length > 1 ? `<div class="strip">${saidas.map((a) => `
    <button class="${a.path === foco?.path ? 'on' : ''}" data-foco="${esc(a.path)}" title="${esc(a.path)}">
      ${a.kind === 'video' ? `<video muted preload="metadata" src="${f(a.path)}#t=0.6"></video><em>▶</em>` : `<img loading="lazy" src="${f(a.path)}" alt="">`}
      ${a.kind === 'sequencia' ? `<em>${a.count}</em>` : ''}
    </button>`).join('')}</div>` : ''}
  <div class="i-body">
    <div>
      <h2>${esc(p.titulo)}</h2>
      ${p.descricao ? `<div class="sub">${esc(p.descricao)}</div>` : ''}
      <div class="i-tags">${stTag(p.status)}<span class="tag">${esc(TIPO_1[p.tipo] || p.tipo)}</span>${p.serie ? `<span class="tag">${esc(p.serie)}</span>` : ''}</div>
    </div>
    <div class="btns">
      ${foco ? `<button class="btn" data-abre="asset:${esc(foco.path)}|peca:${esc(p.id)}">${ico('expandir')}Visualizador</button>` : ''}
      ${videos.length ? `<button class="btn" data-editar="${esc(foco?.kind === 'video' ? foco.path : videos[0].path)}">${ico('timeline')}Timeline</button>` : ''}
      ${p.principal && /\.(mp4|webm|mov)$/i.test(p.principal) ? `<button class="btn" data-go="cenas" data-pre="${esc(p.id)}" title="O que cada trecho do vídeo faz e como é feito">${ico('painel')}Cenas</button>` : ''}
      ${imagensEditaveis(p, foco).length ? `<button class="btn" data-editar-img="${esc(['imagem', 'vetor'].includes(foco?.kind) ? foco.path : imagensEditaveis(p, foco)[0].path)}">${ico('efeitos')}${['carrossel', 'destaque'].includes(p.tipo) ? 'Editar slides' : 'Editar imagem'}</button>` : ''}
      ${p.filme ? `<button class="btn" data-go="ensaio" data-pre="${esc(p.id)}">${ico('proposta')}Ensaio</button>` : ''}
      <button class="btn ghost" data-abrir="${esc(p.pasta)}">${ico('pasta')}Pasta</button>
      ${foco && todos.some((a) => a.path === foco.path) ? `<button class="btn ghost perigo-txt" data-excluir="${esc(foco.kind === 'sequencia' ? foco.dir : foco.path)}" title="Excluir o arquivo em foco">${ico('lixeira')}Excluir este arquivo</button>` : ''}
    </div>
    ${blocoEnvio(p)}
    <div class="form">
      <label><span class="lbl">Status</span><select data-salvar="${esc(p.id)}" data-campo="status">${ORDEM_STATUS.map((s) => `<option value="${s}" ${p.status === s ? 'selected' : ''}>${STATUS[s]}</option>`).join('')}</select></label>
      <label><span class="lbl">Ambiente</span><select data-salvar="${esc(p.id)}" data-campo="ambiente"><option value="">—</option>${ambientes().map(([id, a]) => `<option value="${esc(id)}" ${p.ambiente === id ? 'selected' : ''}>${esc(a.nome)}</option>`).join('')}</select></label>
      <label><span class="lbl">Tipo</span><select data-salvar="${esc(p.id)}" data-campo="tipo">${Object.keys(TIPO_1).map((t) => `<option value="${t}" ${p.tipo === t ? 'selected' : ''}>${TIPO_1[t]}</option>`).join('')}</select></label>
      <label><span class="lbl">Agendado para</span><input type="date" value="${esc(p.agendado)}" data-salvar="${esc(p.id)}" data-campo="agendado"></label>
      <label><span class="lbl">Publicado em</span><input type="date" value="${esc(p.publicado)}" data-salvar="${esc(p.id)}" data-campo="publicado"></label>
      ${window.Plano?.camposPeca(p) || ''}
      <label><span class="lbl">Link do post</span><input type="url" placeholder="https://instagram.com/p/…" value="${esc(p.link)}" data-salvar="${esc(p.id)}" data-campo="link"></label>
      <label class="full"><span class="lbl">Notas</span><textarea data-salvar="${esc(p.id)}" data-campo="notas" placeholder="legenda, hashtags, ideias…">${esc(p.notas)}</textarea></label>
    </div>
    <dl class="facts">
      <dt>formato</dt><dd>${esc(p.formato || '—')}${p.w ? ` · ${p.w}×${p.h}` : ''}${p.fps ? ` · ${p.fps} fps` : ''}</dd>
      ${p.dur ? `<dt>duração</dt><dd>${fDur(p.dur)}</dd>` : ''}
      <dt>produção</dt><dd>${fData(p.criado)} → ${fData(p.atualizado)} <span style="color:var(--dim)">(${fRel(p.atualizadoMs)})</span></dd>
      <dt>pasta</dt><dd>${esc(p.pasta)}/ · ${p.files} arquivos · ${fTam(p.size)}</dd>
      ${p.link ? `<dt>post</dt><dd><a href="${esc(p.link)}" target="_blank" rel="noreferrer">${esc(p.link)}</a></dd>` : ''}
    </dl>
    ${p.edicoes?.length ? `<div class="blk"><h4>Edições salvas (timeline e imagem)</h4><div class="btns">${p.edicoes.map((e) => { const n = e.split('/').pop().replace('.json', ''); const img = /\.(png|jpe?g|webp|gif|svg)$/i.test(n); return `<button class="btn sm" data-editar-json="${esc(e)}">${ico(img ? 'efeitos' : 'timeline')}${esc(n)}</button>`; }).join('')}</div></div>` : ''}
    ${desempenho(p)}
    ${p.docs.length ? `<div class="blk"><h4>Documentos</h4><div class="btns">${p.docs.map((d) => `<span class="doc-item"><button class="btn sm" data-doc="${esc(d)}">${ico('roteiro')}${esc(d.split('/').pop())}</button><button class="x lixo" data-excluir="${esc(d)}" title="Excluir ${esc(d.split('/').pop())}">${ico('lixeira')}</button></span>`).join('')}</div></div>` : ''}
    ${Object.values(usa).some((l) => l?.length) ? `<div class="blk">${grupo('Habilidades', 'skills', usa.skills)}${grupo('Bibliotecas', 'libs', usa.libs)}${grupo('Efeitos', 'efeitos', usa.efeitos)}${grupo('Estilos', 'estilos', usa.estilos)}${grupo('Sons', 'sons', usa.sons)}</div>` : ''}
    ${p.relacionados.length ? `<div class="blk"><h4>Relacionados</h4>${usadoEm(p.relacionados)}</div>` : ''}
    ${p.render ? `<div class="blk"><h4>Refazer o render</h4><div class="cmd"><code>cd ${esc(p.pasta)} && ${esc(p.render)}</code><button class="btn sm" data-copiar="cd ${esc(pastaAbs)} && ${esc(p.render)}">Copiar</button></div></div>` : ''}
    <div class="btns"><button class="btn ghost" data-go="assets" data-projeto="${esc(p.id)}">Ver os ${p.nAssets} assets</button></div>
    <div class="zona-perigo">
      <button class="btn sm ghost perigo-txt" data-excluir="${esc(p.pasta)}" data-peca="1">${ico('lixeira')}Mover a peça inteira para a lixeira</button>
      <small>a pasta ${esc(p.pasta)}/ inteira (${p.files} arquivos, ${fTam(p.size)}); dá para restaurar</small>
    </div>
  </div>`;
}

function blocoEnvio(p) {
  const lista = (p.entrada || []).slice().reverse();
  return `<div class="envio" data-envio="${esc(p.id)}">
    <div class="drop" data-drop="${esc(p.id)}">
      ${ico('subir')}<b>Solte arquivos aqui</b><span>ou <label class="link">escolha<input type="file" multiple data-escolher="${esc(p.id)}" hidden></label> · vão para a pasta da peça e eu vejo onde usar</span>
    </div>
    <div class="envio-opts">
      <select class="sel" data-destino>${Object.entries(DESTINOS).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select>
      <input class="sel" data-nota placeholder="Onde vai? ex.: logo do fim, trocar a música…">
    </div>
    <button class="btn sm ghost" data-buscar-web="${esc(p.id)}">${ico('expandir')}Buscar fotos, vídeos e sons sem royalties</button>
    ${lista.length ? `<div class="enviados">${lista.slice(0, 8).map((e) => `
      <button class="env" data-abre="asset:${esc(e.arquivo)}|peca:${esc(p.id)}" title="${esc(e.arquivo)}">
        ${ehImagem(e.arquivo) ? `<img src="${f(e.arquivo)}" alt="">` : `<span class="ext">${esc((e.nome.split('.').pop() || '').toUpperCase())}</span>`}
        <span><b>${esc(e.nome)}</b><small>${esc(e.nota || 'sem nota')} · ${esc(e.destino)}</small></span>
        <span class="lixo-env" role="button" title="Excluir" data-excluir="${esc(e.arquivo)}">${ico('lixeira')}</span>
      </button>`).join('')}</div>` : ''}
  </div>`;
}

function inspKit(t, x) {
  const linhas = [];
  const fato = (k, v) => v ? linhas.push(`<dt>${k}</dt><dd>${v}</dd>`) : 0;
  let topoHtml = '';
  if (t === 'efeitos') topoHtml = x.clip ? palco({ path: x.clip.path, kind: 'video', t: x.clip.t }, `asset:${x.clip.path}`) : x.preview ? palco({ path: x.preview, kind: 'imagem' }, `asset:${x.preview}`) : '';
  if (t === 'estilos') topoHtml = x.clip ? palco({ path: x.clip.path, kind: 'video', t: x.clip.t }) : x.poster ? palco({ path: x.poster, kind: 'imagem' }) : '';
  if (t === 'sons') topoHtml = palco({ path: x.path, kind: 'audio' });
  if (t === 'asset') topoHtml = palco(x, `asset:${x.path}`);
  let oque = x.desc, faz = '';
  if (t === 'skills') { const fa = familiaDe(x); fato('família', fa ? esc(fa.nome) : '—'); fato('origem', esc(x.origem)); fato('no disco', fData(x.data)); if (x.plugin) fato('plugin', esc(x.plugin)); if (fa) faz = fa.faz; }
  if (t === 'plugins') { fato('marketplace', esc(x.marketplace)); fato('versão', esc(x.versao)); fato('instalado', fData(x.data)); fato('atualizado', fData(x.atualizado)); }
  if (t === 'mods') { fato('criado', fData(x.data)); fato('pasta', esc(x.pasta)); }
  if (t === 'libs') { fato('categoria', esc(x.cat)); fato('versões', esc(x.versoes.join(', '))); if (x.pasta) fato('pasta', esc(x.pasta)); faz = x.faz; }
  if (t === 'efeitos') { fato('categoria', esc(x.cat)); fato('situação', x.status === 'referência' ? 'referência (ainda não feito aqui)' : 'feito aqui, código reutilizável'); fato('arquivo', `<code>${esc(x.arquivo)}</code>`); faz = x.faz; }
  if (t === 'estilos') { fato('categoria', esc(x.cat)); fato('pasta', `lemo-opuscar/styles/${esc(x.id)}`); fato('filme demo', esc(x.filme)); faz = x.usos?.length ? 'Bom para: ' + x.usos.join(', ') + '.' : ''; }
  if (t === 'sons') { fato('duração', x.dur.toFixed(2) + ' s'); fato('hit', x.hit.toFixed(3) + ' s'); fato('nível', x.db + ' dB RMS'); if (x.cat) fato('tipo', esc(x.cat)); if (x.criador) fato('criador', esc(x.criador)); fato('fonte', esc(x.fonte)); faz = x.uso; }
  if (t === 'asset') {
    fato('caminho', esc(x.path)); fato('tipo', esc(KIND[x.kind] || x.kind)); fato('tamanho', fTam(x.size));
    if (x.w) fato('resolução', `${x.w}×${x.h}${x.fps ? ' · ' + x.fps + ' fps' : ''}`); if (x.dur) fato('duração', fDur(x.dur)); if (x.count) fato('frames', x.count);
    fato('modificado', new Date(x.mtime).toLocaleString('pt-BR'));
    oque = '';
  }
  if (t === 'plugins' && !oque && x.skills?.length) oque = `${x.skills.length} skills: ${x.skills.join(', ')}`;
  const nome = t === 'asset' ? x.name : x.nome;
  const usos = t === 'asset' ? [x.projeto] : x.usadoEm || [];
  const abrir = t === 'asset' ? x.path : t === 'efeitos' ? x.arquivo : t === 'sons' ? x.path : t === 'libs' && x.pasta ? x.pasta : t === 'mods' ? x.pasta : null;
  return `${topoHtml}
  <div class="i-body">
    <div><h2>${esc(nome)}</h2>${oque ? `<div class="sub">${esc(oque)}</div>` : ''}</div>
    ${faz ? `<div class="faz-box"><span class="lbl">O que dá pra fazer</span><p>${esc(faz)}</p></div>` : ''}
    <dl class="facts">${linhas.join('')}</dl>
    ${t === 'plugins' && x.skills?.length ? `<div class="blk"><h4>Skills do plugin</h4><span class="uses">${x.skills.map((s) => `<button class="tag" data-sel="skills:${esc(s)}">${esc(s)}</button>`).join('')}</span></div>` : ''}
    <div class="blk"><h4>${t === 'asset' ? 'Projeto' : 'Usado em'}</h4>${usadoEm(usos)}</div>
    <div class="btns">
      ${t === 'asset' ? `<button class="btn" data-abre="asset:${esc(x.path)}">${ico('expandir')}Visualizador</button>` : ''}
      ${t === 'asset' && x.kind === 'video' ? `<button class="btn" data-editar="${esc(x.path)}">${ico('timeline')}Timeline</button>` : ''}
      ${t === 'asset' && ['imagem', 'vetor'].includes(x.kind) && !x.path.startsWith('@') ? `<button class="btn" data-editar-img="${esc(x.path)}">${ico('efeitos')}Editar imagem</button>` : ''}
      ${t === 'asset' ? `<button class="btn ghost perigo-txt" data-excluir="${esc(x.kind === 'sequencia' ? x.dir : x.path)}">${ico('lixeira')}Excluir${x.kind === 'sequencia' ? ` (${x.count} frames)` : ''}</button>` : ''}
      ${t === 'asset' && x.kind === 'doc' && /\.(md|srt)$/i.test(x.path) ? `<button class="btn" data-doc="${esc(x.path)}">${ico('roteiro')}Ler</button>` : ''}
      ${t === 'efeitos' || t === 'estilos' ? `<button class="btn" data-go="criar" data-pre="${t}:${esc(x.id)}">${ico('criar')}Usar num vídeo novo</button>` : ''}
      ${abrir ? `<button class="btn ghost" data-abrir="${esc(abrir)}">${ico('pasta')}Explorer</button>` : ''}
    </div>
  </div>`;
}

const ROTULO = { peca: 'Peça', asset: 'Asset', skills: 'Skill', plugins: 'Plugin', mods: 'Mod', libs: 'Biblioteca', efeitos: 'Efeito', estilos: 'Estilo', sons: 'Som' };
function inspetor() {
  const el = $('#insp');
  if (!S.sel || S.view === 'editor' || S.view === 'imagem' || S.view === 'criar' || S.view === 'pedidos' || S.view === 'ensaio' || S.view === 'roteiros' || S.view === 'analytics' || S.view === 'referencias' || S.view === 'cenas' || S.view === 'videoia' || S.view === 'docs') { el.hidden = true; el.innerHTML = ''; return; }
  const x = achar(S.sel.t, S.sel.id);
  el.hidden = false;
  if (!x) { el.innerHTML = `<div class="i-head"><span class="lbl">${ROTULO[S.sel.t] || ''}</span><button class="x" data-fechar>✕</button></div><div class="i-body"><h2>${esc(S.sel.id)}</h2><div class="sub">Citado no meta.json, mas não instalado nesta máquina.</div></div>`; return; }
  const top = el.scrollTop;
  el.innerHTML = `<div class="i-head"><span class="lbl">${ROTULO[S.sel.t]}</span><button class="x" data-fechar title="Fechar (Esc)">✕</button></div>
    ${S.sel.t === 'peca' ? inspPeca(x) : inspKit(S.sel.t, x)}`;
  el.scrollTop = top;
}

// ── envio de arquivos ─────────────────────────────────────────────────────
async function enviar(projeto, files, destino = 'entrada', nota = '') {
  const lista = [...files];
  if (!lista.length) return;
  let ok = 0;
  for (const [i, file] of lista.entries()) {
    toast(`Enviando ${i + 1}/${lista.length}: ${file.name}`, 60000);
    const q = new URLSearchParams({ projeto, destino, nome: file.name, nota });
    const r = await fetch('/api/upload?' + q, { method: 'POST', body: file });
    if (r.ok) { ok++; const item = await r.json(); (byId[projeto].entrada ||= []).push(item); }
  }
  toast(ok === lista.length ? `${ok} arquivo${ok > 1 ? 's' : ''} em ${projeto}/${destino}` : `Falhou em ${lista.length - ok} arquivo(s)`);
  await carregar();
  render();
}

// ── markdown mínimo para roteiros ─────────────────────────────────────────
function md(src) {
  const inl = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<i>$2</i>');
  const L = src.replace(/\r/g, '').split('\n');
  let out = '', i = 0;
  while (i < L.length) {
    const l = L[i];
    if (/^```/.test(l)) { const b = []; i++; while (i < L.length && !/^```/.test(L[i])) b.push(L[i++]); i++; out += `<pre><code>${esc(b.join('\n'))}</code></pre>`; continue; }
    const hm = l.match(/^(#{1,6})\s+(.*)/);
    if (hm) { const n = Math.min(hm[1].length, 3); out += `<h${n}>${inl(hm[2])}</h${n}>`; i++; continue; }
    if (/^\s*\|/.test(l)) {
      const rows = []; while (i < L.length && /^\s*\|/.test(L[i])) rows.push(L[i++]);
      const cells = (r) => r.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      const hasHead = rows[1] && /^[\s|:-]+$/.test(rows[1]);
      const head = hasHead ? `<tr>${cells(rows[0]).map((c) => `<th>${inl(c)}</th>`).join('')}</tr>` : '';
      out += `<table>${head}${rows.slice(hasHead ? 2 : 0).map((r) => `<tr>${cells(r).map((c) => `<td>${inl(c)}</td>`).join('')}</tr>`).join('')}</table>`;
      continue;
    }
    if (/^\s*([-*]|\d+\.)\s+/.test(l)) {
      const ord = /^\s*\d+\./.test(l); const it = [];
      while (i < L.length && /^\s*([-*]|\d+\.)\s+/.test(L[i])) it.push(L[i++].replace(/^\s*([-*]|\d+\.)\s+/, ''));
      out += `<${ord ? 'ol' : 'ul'}>${it.map((x) => `<li>${inl(x)}</li>`).join('')}</${ord ? 'ol' : 'ul'}>`; continue;
    }
    if (/^>\s?/.test(l)) { const b = []; while (i < L.length && /^>\s?/.test(L[i])) b.push(L[i++].replace(/^>\s?/, '')); out += `<blockquote>${inl(b.join(' '))}</blockquote>`; continue; }
    if (!l.trim()) { i++; continue; }
    const b = []; while (i < L.length && L[i].trim() && !/^(#|\s*\||```|\s*[-*]\s|>)/.test(L[i])) b.push(L[i++]);
    if (!b.length) b.push(L[i++]);
    out += `<p>${inl(b.join(' '))}</p>`;
  }
  return out;
}

async function abrirDoc(path) {
  const txt = await (await fetch(f(path))).text();
  const m = $('#modal');
  m.innerHTML = `<div class="doc"><header><b>${esc(path)}</b><button class="btn sm" data-abrir="${esc(path)}">Explorer</button><button class="x" data-fecharmodal>✕</button></header>
    <div class="md">${/\.md$/i.test(path) ? md(txt) : `<pre>${esc(txt)}</pre>`}</div></div>`;
  m.hidden = false;
}

// ── render ────────────────────────────────────────────────────────────────
function vLixeira() {
  const L = C.lixeira.filter((x) => casa(x.original));
  const total = C.lixeira.reduce((s, x) => s + (x.tamanho || 0), 0);
  topo('Lixeira', `${C.lixeira.length} itens · ${fTam(total)} · ficam em videos_claude/.lixeira até você excluir de vez`);
  if (!L.length) return '<div class="empty">A lixeira está vazia. O que você excluir no Estúdio vem para cá e pode ser restaurado.</div>';
  return `<div class="rows">${L.map((x) => `
    <div class="row" style="--cols:44px minmax(0,1fr) auto">
      <span class="mini">${!x.pasta && ehImagem(x.nome) ? `<img loading="lazy" src="${f(x.caminho)}" alt="">` : !x.pasta && ehMidia(x.nome) ? `<video muted preload="metadata" src="${f(x.caminho)}#t=0.5"></video>` : ico(x.pasta ? 'pasta' : 'roteiro')}</span>
      <span style="min-width:0"><b>${esc(x.nome)}${x.pasta ? '/' : ''}</b><small>${esc(x.original)} · ${fTam(x.tamanho)} · excluído ${new Date(x.data).toLocaleString('pt-BR')}</small></span>
      <span class="btns">
        <button class="btn sm" data-restaurar="${esc(x.id)}">Restaurar</button>
        <button class="btn sm ghost perigo-txt" data-de-vez="${esc(x.id)}" data-nome="${esc(x.nome)}">Excluir de vez</button>
      </span>
    </div>`).join('')}</div>`;
}

const VISTAS = { lixeira: vLixeira, painel: vPainel, cronograma: vCronograma, pecas: vPecas, skills: vSkills, libs: vLibs, efeitos: vEfeitos, estilos: vEstilos, sons: vSons, assets: vAssets };
function renderMain() {
  document.body.classList.toggle('modo-editor', S.view === 'editor' || S.view === 'imagem');
  document.body.classList.toggle('modo-ensaio', S.view === 'ensaio');
  if (S.view !== 'imagem') window.EditorImagem?.desmontar?.();
  if (S.view === 'imagem') { window.Editor?.desmontar?.(); window.EditorImagem?.montar($('#main'), S.param); return; }
  document.body.classList.toggle('modo-criar', S.view === 'criar');
  if (S.view !== 'ensaio') window.Ensaio?.desmontar?.();
  if (S.view === 'ensaio') { window.Editor?.desmontar?.(); window.Ensaio?.montar($('#main'), S.param); return; }
  document.body.classList.toggle('modo-roteiros', S.view === 'roteiros');
  document.body.classList.toggle('modo-analytics', S.view === 'analytics');
  if (S.view === 'roteiros') { window.Editor?.desmontar?.(); window.Roteiros?.montar($('#main'), S.param); return; }
  document.body.classList.toggle('modo-referencias', S.view === 'referencias');
  if (S.view === 'analytics') { window.Editor?.desmontar?.(); window.Analytics?.montar($('#main'), S.param); return; }
  if (S.view === 'referencias') { window.Editor?.desmontar?.(); window.Referencias?.montar($('#main'), S.param); return; }
  if (S.view === 'cenas') { window.Editor?.desmontar?.(); window.Cenas?.montar($('#main'), S.param); return; }
  if (S.view === 'videoia') { window.Editor?.desmontar?.(); window.VideoIA?.montar($('#main'), S.param); return; }
  if (S.view === 'docs') { window.Editor?.desmontar?.(); window.Docs?.montar($('#main'), S.param); return; }
  if (S.view !== 'montagem') window.Montagem?.desmontar?.();
  document.body.classList.toggle('modo-montagem', S.view === 'montagem' && !!S.param && S.param !== 'nova');
  if (S.view === 'diagnostico') { window.Editor?.desmontar?.(); window.Diagnostico?.montar($('#main'), S.param); return; }
  if (S.view === 'planejamento') { window.Editor?.desmontar?.(); window.Plano?.montar($('#main'), S.param); return; }
  if (S.view === 'montagem') { window.Editor?.desmontar?.(); window.Montagem?.montar($('#main'), S.param); return; }
  if (S.view === 'carrosselia') { window.Editor?.desmontar?.(); window.CarrosselIA?.montar($('#main'), S.param); return; }
  if (S.view === 'modelos') { window.Editor?.desmontar?.(); window.Modelos?.montar($('#main'), S.param); return; }
  if (S.view === 'pedidos') { window.Editor?.desmontar?.(); window.Pedidos?.montar($('#main'), S.param); return; }
  if (S.view === 'editor') { window.Editor?.montar($('#main'), S.param); return; }
  if (S.view === 'criar') { window.Criador?.montar($('#main'), S.param); return; }
  window.Editor?.desmontar?.();
  const sx = $('#gantt')?.scrollLeft;
  $('#main').innerHTML = (VISTAS[S.view] || vPainel)();
  if ($('#plPainel')) window.Plano?.blocoPainel($('#plPainel'));
  const g = $('#gantt');
  if (g) {
    if (sx != null) g.scrollLeft = sx;
    else { const h = g.querySelector('.g-day.hoje'); if (h) g.scrollLeft = Math.max(0, h.offsetLeft - g.clientWidth * 0.8); }
  }
}
function render() { rail(); renderMain(); inspetor(); window.Assistente?.atualizar(); }

// voltou pra aba (ex.: depois do Claude re-renderizar) → relê as pastas e redesenha se algum arquivo mudou
let relendo = false;
let ultimaReleitura = 0;
async function releSeMudou() {
  // o catálogo relê todas as pastas (~1 s): no máximo uma vez a cada 10 s, mesmo com vários focos seguidos
  if (relendo || !C || document.hidden || S.view === 'criar' || Date.now() - ultimaReleitura < 10000) return;
  relendo = true; ultimaReleitura = Date.now();
  try {
    const antes = JSON.stringify(V);
    await carregar();
    if (JSON.stringify(V) !== antes) render();
  } finally { relendo = false; }
}
window.addEventListener('focus', releSeMudou);
// migalha que aponta para uma peça: volta para a lista já com a peça aberta no inspetor
document.addEventListener('click', (e) => { const a = e.target.closest('[data-migalha-peca]'); if (a) { S.sel = { t: 'peca', id: a.dataset.migalhaPeca }; S.foco = null; } }, true);
document.addEventListener('visibilitychange', releSeMudou);

function selecionar(t, id) {
  if (S.sel?.t === t && S.sel.id === id) return;
  S.sel = { t, id }; S.foco = null;
  inspetor(); marcarSelecao();
  $('#insp').scrollTop = 0;
}
function marcarSelecao() {
  document.querySelectorAll('#main [data-sel]').forEach((el) => {
    const [t, ...r] = el.dataset.sel.split(':');
    const on = S.sel && t === S.sel.t && r.join(':') === S.sel.id;
    if (el.matches('.card,.row,.g-row,.kit-card')) el.classList.toggle('on', on);
  });
}

// abre o visualizador a partir de "asset:<path>|peca:<id>" ou "peca:<id>"
function abrirNoVisualizador(spec) {
  const [alvo, ctx] = spec.split('|');
  const [t, ...r] = alvo.split(':'); const id = r.join(':');
  let lista, idx;
  if (t === 'peca') {
    const p = byId[id];
    lista = saidasDe(p); idx = Math.max(0, lista.findIndex((a) => a.path === p.principal));
  } else {
    const ctxPeca = ctx?.startsWith('peca:') ? byId[ctx.slice(5)] : null;
    lista = ctxPeca ? saidasDe(ctxPeca) : S.view === 'assets' ? listaAtual : [];
    idx = lista.findIndex((a) => a.path === id);
    if (idx < 0) {
      const a = C.assets.find((x) => x.path === id) || { path: id, name: id.split('/').pop(), kind: ehMidia(id) ? 'video' : ehImagem(id) ? 'imagem' : 'doc', ext: id.split('.').pop() };
      lista = [a, ...lista]; idx = 0;
    }
  }
  if (lista.length) window.Visualizador?.abrir(lista, idx);
}

// ── eventos ───────────────────────────────────────────────────────────────
document.addEventListener('click', async (e) => {
  const t = e.target.closest('[data-go],[data-amb],[data-sel],[data-f],[data-toggle],[data-foco],[data-doc],[data-abrir],[data-copiar],[data-fechar],[data-fecharmodal],[data-play],[data-mais],[data-publicar],[data-act],[data-abre],[data-editar],[data-editar-img],[data-editar-json],[data-excluir],[data-restaurar],[data-de-vez],[data-buscar-web]');
  if (!t || t.closest('#viewer') || (t.closest('#main') && (S.view === 'editor' || S.view === 'imagem') && !t.dataset.go && !t.dataset.copiar && !t.dataset.doc)) { if (e.target.id === 'modal') $('#modal').hidden = true; return; }
  const d = t.dataset;
  if (d.buscarWeb) { Busca.abrir({ projeto: d.buscarWeb, aoBaixar: async () => { await carregar(); render(); } }); return; }
  if (d.excluir) {
    e.preventDefault(); e.stopPropagation();
    const peca = d.peca ? byId[d.excluir] : null;
    await excluir(d.excluir, peca ? { titulo: `Mover a peça “${peca.titulo}” inteira para a lixeira?`, detalhe: `A pasta <code>${esc(peca.pasta)}/</code> com ${peca.files} arquivos (${fTam(peca.size)}) sai do catálogo. Dá para restaurar pela Lixeira.` } : { titulo: d.titulo });
    return;
  }
  if (d.restaurar) { await restaurarItem(d.restaurar); return; }
  if (d.deVez) {
    if (await confirmar(`Excluir “${d.nome}” de vez?`, 'Isso apaga do disco e <b>não tem como desfazer</b>.', 'Excluir de vez', true)) {
      const r = await fetch('/api/excluir-de-vez', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: d.deVez }) });
      toast(r.ok ? 'Excluído de vez' : 'Não consegui excluir');
      await carregar(); render();
    }
    return;
  }
  if (d.go) {
    e.preventDefault();
    irPara(d.go, { tipo: d.tipo, param: d.pre || '', f: { status: '', marca: '', kind: '', cat: '', origem: '', ref: '', usadas: false, projeto: d.projeto || '', aba: d.go === 'skills' ? 'familias' : S.f.aba } });
  } else if (d.amb != null) {
    S.amb = d.amb; guardar('amb', S.amb); S.page = 1; S.f.projeto = '';
    if (S.sel?.t === 'peca' && !noAmb(byId[S.sel.id])) S.sel = null;
    render();
  } else if (d.play) {
    e.stopPropagation();
    if (audio.dataset.p === d.play && !audio.paused) audio.pause();
    else { audio.src = f(d.play); audio.dataset.p = d.play; audio.play(); }
  } else if (d.abre && !d.sel) {
    abrirNoVisualizador(d.abre);
  } else if (d.editarImg) {
    irPara('imagem', { param: d.editarImg });
  } else if (d.editar) {
    irPara('editor', { param: d.editar });
  } else if (d.editarJson) {
    const ed = await (await fetch(f(d.editarJson))).json();
    if (ed.imagem) irPara('imagem', { param: ed.imagem }); else irPara('editor', { param: ed.video });
  } else if (d.sel) {
    const [tt, ...r] = d.sel.split(':');
    selecionar(tt, r.join(':'));
  } else if (d.f) {
    S.f[d.f] = S.f[d.f] === d.v && !('fixo' in d) ? '' : d.v;
    S.page = 1; renderMain();
  } else if (d.toggle) { S.f[d.toggle] = !S.f[d.toggle]; renderMain(); }
  else if (d.foco) { S.foco = d.foco; inspetor(); }
  else if (d.doc) abrirDoc(d.doc);
  else if (d.abrir) { const r = await fetch('/api/abrir', { method: 'POST', body: JSON.stringify({ caminho: d.abrir }) }); toast(r.ok ? 'Aberto no Explorer' : 'Caminho não encontrado'); }
  else if (d.copiar) toast(await copiar(d.copiar) ? 'Copiado' : 'Não consegui copiar: selecione o texto e use Ctrl+C');
  else if ('fechar' in d) { S.sel = null; inspetor(); marcarSelecao(); }
  else if ('fecharmodal' in d) $('#modal').hidden = true;
  else if ('mais' in d) { S.page++; renderMain(); }
  else if (d.publicar) { e.stopPropagation(); await salvar(d.publicar, { publicado: hoje() }); render(); }
  else if (d.act === 'recarregar') { await carregar(); render(); toast('Pastas relidas'); }
});
// duplo clique em cartão abre no visualizador (o primeiro clique só seleciona)
document.addEventListener('dblclick', (e) => {
  const t = e.target.closest('[data-abre]');
  if (t && !t.closest('#viewer') && S.view !== 'editor') abrirNoVisualizador(t.dataset.abre);
});

document.addEventListener('change', async (e) => {
  const t = e.target;
  if (t.closest('#viewer') || ((S.view === 'editor' || S.view === 'imagem') && t.closest('#main'))) return;
  if (t.dataset.sort) { S.sort[t.dataset.sort] = t.value; S.page = 1; renderMain(); }
  else if (t.dataset.fsel) { S.f[t.dataset.fsel] = t.value; S.page = 1; renderMain(); }
  else if (t.dataset.escolher) {
    const box = t.closest('.envio');
    await enviar(t.dataset.escolher, t.files, $('[data-destino]', box).value, $('[data-nota]', box).value);
  } else if (t.dataset.salvar) {
    await salvar(t.dataset.salvar, { [t.dataset.campo]: t.value });
    if (t.dataset.campo !== 'notas') { renderMain(); rail(); inspetor(); }
  }
});
document.addEventListener('click', (e) => { if (e.target.matches('input[type=date]')) e.stopPropagation(); }, true);

// arrastar arquivos para o inspetor (ou qualquer lugar com uma peça selecionada)
document.addEventListener('dragover', (e) => {
  if (![...e.dataTransfer.types].includes('Files') || S.view === 'criar' || S.view === 'analytics' || S.view === 'roteiros' || S.view === 'referencias') return;
  e.preventDefault();
  document.querySelector('.drop')?.classList.add('over');
});
document.addEventListener('dragleave', (e) => { if (!e.relatedTarget) document.querySelector('.drop')?.classList.remove('over'); });
document.addEventListener('drop', async (e) => {
  if (![...e.dataTransfer.types].includes('Files') || S.view === 'criar' || S.view === 'editor' || S.view === 'pedidos' || S.view === 'analytics' || S.view === 'roteiros' || S.view === 'referencias') return;
  e.preventDefault();
  document.querySelector('.drop')?.classList.remove('over');
  const box = document.querySelector('.envio');
  if (!box) { toast('Selecione uma peça para enviar arquivos para ela'); return; }
  await enviar(box.dataset.envio, e.dataTransfer.files, $('[data-destino]', box).value, $('[data-nota]', box).value);
});

// prévias em movimento ao passar o mouse
document.addEventListener('mouseover', (e) => {
  const card = e.target.closest('.card,.kit-card,.fx-pick');
  if (!card) return;
  const v = card.querySelector('video[data-src]');
  if (v) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); }
  const c = card.querySelector('video[data-clip]');
  if (c) tocarClip(c);
});
document.addEventListener('mouseout', (e) => {
  const c = e.target.closest('.card,.kit-card,.fx-pick');
  if (!c || c.contains(e.relatedTarget)) return;
  const v = c.querySelector('video[data-src]');
  if (v && !v.paused) { v.pause(); v.currentTime = 0; v.load(); }
  if (!c.classList.contains('fixo')) pararClip(c.querySelector('video[data-clip]'));
});

audio.addEventListener('play', () => S.view === 'sons' && renderMain());
audio.addEventListener('pause', () => S.view === 'sons' && renderMain());

let buscaT;
$('#busca').addEventListener('input', (e) => { clearTimeout(buscaT); buscaT = setTimeout(() => { S.q = e.target.value; S.page = 1; renderMain(); }, 120); });
document.addEventListener('keydown', (e) => {
  if (!$('#viewer').hidden || S.view === 'editor' || S.view === 'imagem') return;
  if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); $('#busca').focus(); }
  if (e.key === 'Enter' && S.sel && !/INPUT|TEXTAREA|SELECT|BUTTON/.test(document.activeElement.tagName)) {
    if (S.sel.t === 'peca' || S.sel.t === 'asset') abrirNoVisualizador(`${S.sel.t}:${S.sel.id}`);
  }
  if (e.key === 'Delete' && S.sel?.t === 'asset' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
    const a = achar('asset', S.sel.id); if (a) excluir(a.kind === 'sequencia' ? a.dir : a.path);
  }
  if (e.key === 'Escape') { if (!$('#modal').hidden) $('#modal').hidden = true; else if (S.sel) { S.sel = null; inspetor(); marcarSelecao(); } }
});
window.addEventListener('hashchange', () => { const v = S.view, t = S.tipo, p = S.param; lerHash(); if (v !== S.view || t !== S.tipo || p !== S.param) { S.page = 1; if (C) render(); } });

(async () => {
  lerHash();
  $('#main').innerHTML = '<div class="empty"><i class="gira"></i> lendo as pastas…</div>';   // o catálogo relê tudo e pode levar uns segundos
  try { await carregar(); render(); }
  catch (e) { console.error(e); $('#main').innerHTML = `<div class="empty">Não consegui abrir o Estúdio: ${esc(e.message)}<br><button class="btn sm" onclick="location.reload()">Tentar de novo</button></div>`; }
})();
