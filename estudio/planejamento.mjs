// Planejamento: a estratégia de cada ambiente (para quem, com que pilares e metas), as campanhas
// (período, fases, mensagem) e a rotina semanal (que formato sai em que dia). Tudo num JSON só.
// As vagas da semana não são guardadas: saem da rotina a cada leitura e são casadas com as peças
// pela data de agendamento/publicação. Só o que foge da regra fica em `vagas` (peça escolhida à mão,
// ideia anotada, vaga pulada).
import fs from 'node:fs';
import path from 'node:path';

export const ARQUIVO = path.join(import.meta.dirname, 'planejamento.json');
export const FORMATOS = ['reel', 'carrossel', 'story', 'post', 'video'];
export const OBJETIVOS = ['alcance', 'autoridade', 'relacionamento', 'leads', 'vendas', 'lancamento'];
const VAZIO = () => ({ estrategias: {}, campanhas: [], rotinas: {}, vagas: {} });

const invalido = (m) => new Error(`${m} (inválido)`);
const txt = (v, max = 2000) => String(v ?? '').trim().slice(0, max);
const ehDia = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')) && !Number.isNaN(Date.parse(s + 'T12:00:00Z'));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const idOk = (s) => /^[a-z0-9][a-z0-9_-]{0,60}$/.test(String(s || ''));
const slug = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);

export function ler(arquivo = ARQUIVO) {
  try { return { ...VAZIO(), ...JSON.parse(fs.readFileSync(arquivo, 'utf8')) }; } catch { return VAZIO(); }
}
function gravar(p, arquivo = ARQUIVO) {
  fs.mkdirSync(path.dirname(arquivo), { recursive: true });
  fs.writeFileSync(arquivo, JSON.stringify(p, null, 2) + '\n');
  return p;
}

// ── datas (sempre AAAA-MM-DD, contas em UTC para não escorregar com fuso/horário de verão) ──
const dt = (s) => new Date(s + 'T00:00:00Z');
const iso = (d) => d.toISOString().slice(0, 10);
export const somarDias = (s, n) => { const d = dt(s); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
export const diaDaSemana = (s) => dt(s).getUTCDay();   // 0 = domingo
// a semana do Estúdio começa na segunda
export const segundaDe = (s) => somarDias(s, -((diaDaSemana(s) + 6) % 7));
export const hojeLocal = () => new Date().toLocaleDateString('sv-SE');

// ── estratégia ──────────────────────────────────────────────────────────────
export function limparEstrategia(e = {}) {
  const pilares = (Array.isArray(e.pilares) ? e.pilares : []).slice(0, 8).map((p) => ({
    id: idOk(p.id) ? p.id : slug(p.nome) || uid(), nome: txt(p.nome, 60), descricao: txt(p.descricao, 400),
    peso: Math.max(0, Math.min(100, Math.round(Number(p.peso) || 0))),
  })).filter((p) => p.nome);
  const ids = new Set();
  for (const p of pilares) { while (ids.has(p.id)) p.id += '-2'; ids.add(p.id); }
  const funil = e.funil || {};
  return {
    objetivo: txt(e.objetivo, 600), publico: txt(e.publico, 1200), posicionamento: txt(e.posicionamento, 1200),
    tom: txt(e.tom, 600), naoFazer: txt(e.naoFazer, 600), pilares,
    funil: { topo: Math.max(0, Math.round(Number(funil.topo) || 0)), meio: Math.max(0, Math.round(Number(funil.meio) || 0)), fundo: Math.max(0, Math.round(Number(funil.fundo) || 0)) },
    metas: (Array.isArray(e.metas) ? e.metas : []).slice(0, 12).map((m) => ({ nome: txt(m.nome, 80), alvo: txt(m.alvo, 40), atual: txt(m.atual, 40), prazo: ehDia(m.prazo) ? m.prazo : '' })).filter((m) => m.nome),
    revisadaEm: hojeLocal(),
  };
}
export function salvarEstrategia(ambiente, e, arquivo = ARQUIVO) {
  if (!idOk(ambiente)) throw invalido('ambiente');
  const p = ler(arquivo);
  p.estrategias[ambiente] = limparEstrategia(e);
  gravar(p, arquivo);
  return p.estrategias[ambiente];
}

// ── campanhas ───────────────────────────────────────────────────────────────
function limparCampanha(c, antes = {}) {
  const nome = txt(c.nome ?? antes.nome, 80);
  if (!nome) throw invalido('dê um nome à campanha');
  const inicio = c.inicio ?? antes.inicio, fim = c.fim ?? antes.fim;
  if (!ehDia(inicio) || !ehDia(fim)) throw invalido('período da campanha');
  if (fim < inicio) throw invalido('a campanha termina antes de começar');
  const fases = (Array.isArray(c.fases) ? c.fases : antes.fases || []).slice(0, 12).map((f) => ({
    id: idOk(f.id) ? f.id : uid(), nome: txt(f.nome, 60), foco: txt(f.foco, 400),
    inicio: ehDia(f.inicio) ? f.inicio : inicio, fim: ehDia(f.fim) ? f.fim : fim,
  })).filter((f) => f.nome).map((f) => (f.fim < f.inicio ? { ...f, fim: f.inicio } : f)).sort((a, b) => a.inicio.localeCompare(b.inicio));
  const objetivo = c.objetivo ?? antes.objetivo;
  return {
    id: antes.id || `${slug(nome) || 'campanha'}-${uid().slice(-4)}`,
    nome, ambiente: idOk(c.ambiente ?? antes.ambiente) ? (c.ambiente ?? antes.ambiente) : '',
    objetivo: OBJETIVOS.includes(objetivo) ? objetivo : 'alcance',
    mensagem: txt(c.mensagem ?? antes.mensagem, 600), publico: txt(c.publico ?? antes.publico, 600),
    oferta: txt(c.oferta ?? antes.oferta, 400), cta: txt(c.cta ?? antes.cta, 200),
    inicio, fim, fases,
    metas: (Array.isArray(c.metas) ? c.metas : antes.metas || []).slice(0, 12).map((m) => ({ nome: txt(m.nome, 80), alvo: txt(m.alvo, 40), atual: txt(m.atual, 40) })).filter((m) => m.nome),
    pecasPlanejadas: Math.max(0, Math.min(500, Math.round(Number(c.pecasPlanejadas ?? antes.pecasPlanejadas) || 0))),
    notas: txt(c.notas ?? antes.notas, 4000),
    encerrada: !!(c.encerrada ?? antes.encerrada),
    criadaEm: antes.criadaEm || new Date().toISOString(),
  };
}
export function criarCampanha(c, arquivo = ARQUIVO) {
  const p = ler(arquivo), nova = limparCampanha(c);
  p.campanhas.push(nova); gravar(p, arquivo);
  return nova;
}
export function atualizarCampanha(id, c, arquivo = ARQUIVO) {
  const p = ler(arquivo), i = p.campanhas.findIndex((x) => x.id === id);
  if (i < 0) throw new Error('campanha não existe');
  p.campanhas[i] = limparCampanha(c, p.campanhas[i]); gravar(p, arquivo);
  return p.campanhas[i];
}
export function excluirCampanha(id, arquivo = ARQUIVO) {
  const p = ler(arquivo), n = p.campanhas.length;
  p.campanhas = p.campanhas.filter((x) => x.id !== id);
  if (p.campanhas.length === n) throw new Error('campanha não existe');
  gravar(p, arquivo);
  return { ok: true };
}
// em que momento a campanha está num dia: antes, numa fase, depois
export function momento(c, dia = hojeLocal()) {
  if (c.encerrada || dia > c.fim) return { estado: 'encerrada', fase: null };
  if (dia < c.inicio) return { estado: 'planejada', fase: null, faltam: Math.round((dt(c.inicio) - dt(dia)) / 864e5) };
  return { estado: 'ativa', fase: c.fases.find((f) => dia >= f.inicio && dia <= f.fim) || null, restam: Math.round((dt(c.fim) - dt(dia)) / 864e5) };
}

// ── rotina semanal ──────────────────────────────────────────────────────────
export function salvarRotina(ambiente, r = {}, arquivo = ARQUIVO) {
  if (!idOk(ambiente)) throw invalido('ambiente');
  const p = ler(arquivo);
  const vagas = (Array.isArray(r.vagas) ? r.vagas : []).slice(0, 40).map((v) => {
    const dia = Number(v.dia);
    if (!Number.isInteger(dia) || dia < 0 || dia > 6) throw invalido('dia da semana');
    if (!FORMATOS.includes(v.formato)) throw invalido('formato da vaga');
    return { id: idOk(v.id) ? v.id : uid(), dia, formato: v.formato, pilar: idOk(v.pilar) ? v.pilar : '', hora: /^\d{2}:\d{2}$/.test(v.hora || '') ? v.hora : '', nota: txt(v.nota, 200) };
  });
  const ids = new Set();
  for (const v of vagas) { while (ids.has(v.id)) v.id = uid(); ids.add(v.id); }
  p.rotinas[ambiente] = { ativa: r.ativa !== false, vagas, desde: ehDia(r.desde) ? r.desde : p.rotinas[ambiente]?.desde || '' };
  gravar(p, arquivo);
  return p.rotinas[ambiente];
}

const chaveVaga = (amb, dia, id) => `${amb}|${dia}|${id}`;
// marca o que foge da regra numa vaga de um dia: { peca } | { titulo } | { pulada } | {} para limpar
export function marcarVaga({ ambiente, dia, vaga, peca, titulo, pulada } = {}, arquivo = ARQUIVO) {
  if (!idOk(ambiente) || !ehDia(dia) || !idOk(vaga)) throw invalido('vaga');
  const p = ler(arquivo), k = chaveVaga(ambiente, dia, vaga);
  const m = {};
  if (peca) m.peca = txt(peca, 120);
  if (txt(titulo, 160)) m.titulo = txt(titulo, 160);
  if (pulada) m.pulada = true;
  if (Object.keys(m).length) p.vagas[k] = m; else delete p.vagas[k];
  gravar(p, arquivo);
  return { chave: k, ...m };
}

const PRONTA = new Set(['pronto', 'agendado', 'publicado']);
// o tipo da peça que serve numa vaga de cada formato
const TIPO_DA_VAGA = { reel: ['reel'], carrossel: ['carrossel'], story: ['destaque', 'story'], post: ['post', 'marca'], video: ['video', 'proposta'] };

// As vagas de um intervalo de dias, já casadas com as peças.
// pecas: [{ id, titulo, tipo, status, ambiente, agendado, publicado, campanha, pilar }]
export function vagasDoPeriodo(plano, pecas, { ambiente, de, dias = 7, hoje = hojeLocal() } = {}) {
  const rotina = plano.rotinas?.[ambiente];
  const doAmb = pecas.filter((p) => p.ambiente === ambiente);
  const porId = Object.fromEntries(doAmb.map((p) => [p.id, p]));
  const usadas = new Set();
  const out = [];
  const lista = [];
  for (let i = 0; i < dias; i++) {
    const dia = somarDias(de, i);
    if (rotina?.ativa === false || (rotina?.desde && dia < rotina.desde)) continue;
    for (const v of (rotina?.vagas || []).filter((x) => x.dia === diaDaSemana(dia)).sort((a, b) => (a.hora || '99').localeCompare(b.hora || '99'))) lista.push({ dia, v, marca: plano.vagas?.[chaveVaga(ambiente, dia, v.id)] || {} });
  }
  // primeiro as escolhidas à mão, para o casamento automático não roubar a peça delas
  for (const x of lista) if (x.marca.peca && porId[x.marca.peca]) { x.peca = porId[x.marca.peca]; usadas.add(x.peca.id); }
  for (const x of lista) {
    if (x.peca || x.marca.pulada) continue;
    const tipos = TIPO_DA_VAGA[x.v.formato] || [x.v.formato];
    x.peca = doAmb.find((p) => !usadas.has(p.id) && tipos.includes(p.tipo) && (p.publicado === x.dia || (!p.publicado && p.agendado === x.dia))) || null;
    if (x.peca) usadas.add(x.peca.id);
  }
  for (const { dia, v, marca, peca } of lista) {
    let estado = 'vazia';
    if (marca.pulada) estado = 'pulada';
    else if (peca) estado = peca.status === 'publicado' || peca.publicado ? 'publicada' : PRONTA.has(peca.status) ? 'pronta' : 'produzindo';
    else if (marca.titulo) estado = 'ideia';
    const atrasada = dia < hoje && !['publicada', 'pulada'].includes(estado);
    out.push({ dia, vaga: v.id, formato: v.formato, pilar: v.pilar, hora: v.hora, nota: v.nota, estado, atrasada, titulo: peca?.titulo || marca.titulo || '', peca: peca ? { id: peca.id, titulo: peca.titulo, status: peca.status, tipo: peca.tipo, campanha: peca.campanha || '' } : null });
  }
  // o que tem data no período mas não ocupa vaga nenhuma
  const fim = somarDias(de, dias - 1);
  const extras = doAmb.filter((p) => !usadas.has(p.id)).map((p) => ({ p, dia: p.publicado || p.agendado })).filter((x) => x.dia && x.dia >= de && x.dia <= fim)
    .map(({ p, dia }) => ({ dia, peca: { id: p.id, titulo: p.titulo, status: p.status, tipo: p.tipo, campanha: p.campanha || '' } }));
  return { vagas: out, extras };
}

export function resumoVagas(vagas) {
  const valem = vagas.filter((v) => v.estado !== 'pulada');
  const falta = valem.filter((v) => ['vazia', 'ideia'].includes(v.estado));
  const porFormato = {};
  for (const v of falta) porFormato[v.formato] = (porFormato[v.formato] || 0) + 1;
  return {
    total: valem.length, publicadas: valem.filter((v) => v.estado === 'publicada').length, prontas: valem.filter((v) => v.estado === 'pronta').length,
    produzindo: valem.filter((v) => v.estado === 'produzindo').length, faltam: falta.length, atrasadas: valem.filter((v) => v.atrasada).length, porFormato,
  };
}

// quanto cada pilar apareceu de verdade (peças com data nos últimos `dias`) contra o peso combinado
export function equilibrioPilares(estrategia, pecas, { ambiente, hoje = hojeLocal(), dias = 30 } = {}) {
  const desde = somarDias(hoje, -dias);
  const noPeriodo = pecas.filter((p) => p.ambiente === ambiente && p.pilar && (p.publicado || p.agendado || '') >= desde);
  const total = noPeriodo.length;
  const soma = (estrategia?.pilares || []).reduce((s, p) => s + p.peso, 0) || 1;
  return (estrategia?.pilares || []).map((p) => {
    const n = noPeriodo.filter((x) => x.pilar === p.id).length;
    return { id: p.id, nome: p.nome, alvo: Math.round((p.peso / soma) * 100), real: total ? Math.round((n / total) * 100) : 0, pecas: n };
  });
}

// o retrato de uma campanha: momento, peças ligadas por status e quantas vagas da rotina cabem no período
export function retratoCampanha(c, plano, pecas, hoje = hojeLocal()) {
  const ligadas = pecas.filter((p) => p.campanha === c.id);
  const dias = Math.round((dt(c.fim) - dt(c.inicio)) / 864e5) + 1;
  const rot = plano.rotinas?.[c.ambiente];
  let capacidade = 0;
  if (rot?.ativa !== false) for (let i = 0; i < Math.min(dias, 730); i++) capacidade += (rot?.vagas || []).filter((v) => v.dia === diaDaSemana(somarDias(c.inicio, i))).length;
  return {
    ...momento(c, hoje), dias, capacidade,
    pecas: ligadas.map((p) => ({ id: p.id, titulo: p.titulo, tipo: p.tipo, status: p.status, agendado: p.agendado || '', publicado: p.publicado || '', pilar: p.pilar || '' })),
    publicadas: ligadas.filter((p) => p.status === 'publicado' || p.publicado).length,
    prontas: ligadas.filter((p) => PRONTA.has(p.status) && !(p.status === 'publicado' || p.publicado)).length,
    produzindo: ligadas.filter((p) => !PRONTA.has(p.status)).length,
  };
}

// tudo que a tela de Planejamento precisa de uma vez
export function visao({ ambiente, de, semanas = 4, pecas = [], hoje = hojeLocal() } = {}, arquivo = ARQUIVO) {
  if (!idOk(ambiente)) throw invalido('ambiente');
  const plano = ler(arquivo);
  const inicio = segundaDe(ehDia(de) ? de : hoje);
  const n = Math.max(1, Math.min(12, Number(semanas) || 4));
  const sem = [];
  for (let i = 0; i < n; i++) {
    const seg = somarDias(inicio, i * 7);
    const { vagas, extras } = vagasDoPeriodo(plano, pecas, { ambiente, de: seg, dias: 7, hoje });
    sem.push({ de: seg, ate: somarDias(seg, 6), vagas, extras, resumo: resumoVagas(vagas) });
  }
  const estrategia = plano.estrategias[ambiente] || null;
  const campanhas = plano.campanhas.filter((c) => !c.ambiente || c.ambiente === ambiente).map((c) => ({ ...c, retrato: retratoCampanha(c, plano, pecas, hoje) }))
    .sort((a, b) => a.inicio.localeCompare(b.inicio));
  return {
    ambiente, hoje, estrategia, rotina: plano.rotinas[ambiente] || { ativa: true, vagas: [] }, campanhas, semanas: sem,
    pilares: equilibrioPilares(estrategia, pecas, { ambiente, hoje }),
  };
}

// o mínimo para os seletores de campanha e pilar em qualquer tela
export function base(arquivo = ARQUIVO) {
  const p = ler(arquivo);
  return {
    campanhas: p.campanhas.map((c) => ({ id: c.id, nome: c.nome, ambiente: c.ambiente, inicio: c.inicio, fim: c.fim, encerrada: c.encerrada })),
    pilares: Object.fromEntries(Object.entries(p.estrategias).map(([a, e]) => [a, (e.pilares || []).map((x) => ({ id: x.id, nome: x.nome }))])),
  };
}
