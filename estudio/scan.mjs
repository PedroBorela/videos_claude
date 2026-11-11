// Indexa o estúdio: peças (pastas do videos_claude), assets, skills, plugins, mods, libs, estilos e sons.
// Une o que está no disco com o catálogo curado em meta.json. `node estudio/scan.mjs` imprime um resumo.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

export const ROOT = path.resolve(import.meta.dirname, '..');
export const HOME = os.homedir();
export const OPUSCAR = path.join(HOME, 'lemo-opuscar');
export const META_FILE = path.join(import.meta.dirname, 'meta.json');

const SKIP = new Set(['node_modules', '.git', '__pycache__', '.superpowers', '.venv', 'estudio']);
const SEQ_DIRS = new Set(['frames', 'seq', 'sheet', 'beat', 'heads', 'cand', 'probe', 'preview']);
const KIND = {
  mp4: 'video', mov: 'video', webm: 'video',
  png: 'imagem', jpg: 'imagem', jpeg: 'imagem', webp: 'imagem', gif: 'imagem',
  svg: 'vetor',
  wav: 'audio', mp3: 'audio', ogg: 'audio', m4a: 'audio', flac: 'audio',
  md: 'doc', pdf: 'doc', srt: 'doc',
  woff: 'fonte', woff2: 'fonte', ttf: 'fonte', otf: 'fonte',
};

const rel = (abs) => path.relative(ROOT, abs).split(path.sep).join('/');
const day = (ms) => new Date(ms).toLocaleDateString('sv-SE'); // AAAA-MM-DD no fuso local

export function readMeta() {
  return JSON.parse(fs.readFileSync(META_FILE, 'utf8'));
}

// ── leitura de cabeçalhos (sem ffprobe no PATH) ─────────────────────────────
const infoCache = new Map();

function boxes(b, cb) {
  let p = 0;
  while (p + 8 <= b.length) {
    let len = b.readUInt32BE(p), hdr = 8;
    const t = b.toString('latin1', p + 4, p + 8);
    if (len === 1) { len = Number(b.readBigUInt64BE(p + 8)); hdr = 16; } else if (len === 0) len = b.length - p;
    if (len < 8 || p + len > b.length) break;
    cb(t, b.subarray(p + hdr, p + len));
    p += len;
  }
}

function mp4Info(file) {
  const fd = fs.openSync(file, 'r');
  try {
    const size = fs.fstatSync(fd).size, h = Buffer.alloc(16);
    let pos = 0;
    while (pos + 8 <= size) {
      fs.readSync(fd, h, 0, 16, pos);
      let len = h.readUInt32BE(0), hdr = 8;
      const type = h.toString('latin1', 4, 8);
      if (len === 1) { len = Number(h.readBigUInt64BE(8)); hdr = 16; } else if (len === 0) len = size - pos;
      if (len < 8) break;
      if (type === 'moov') {
        const b = Buffer.alloc(Math.min(len, 64e6));
        fs.readSync(fd, b, 0, b.length, pos);
        const r = {};
        boxes(b.subarray(hdr), (t, c) => {
          if (t === 'mvhd') {
            if (c[0] === 1) r.dur = Number(c.readBigUInt64BE(24)) / c.readUInt32BE(20);
            else r.dur = c.readUInt32BE(16) / c.readUInt32BE(12);
          }
          if (t === 'trak') {
            const tk = {};
            boxes(c, (t2, c2) => {
              if (t2 === 'tkhd') {
                const o = c2[0] === 1 ? 88 : 76;
                tk.w = c2.readUInt32BE(o) / 65536; tk.h = c2.readUInt32BE(o + 4) / 65536;
              }
              if (t2 === 'mdia') boxes(c2, (t3, c3) => {
                if (t3 === 'mdhd') tk.ts = c3.readUInt32BE(c3[0] === 1 ? 20 : 12);
                if (t3 === 'hdlr') tk.tipo = c3.toString('latin1', 8, 12);
                if (t3 === 'minf') boxes(c3, (t4, c4) => {
                  if (t4 === 'stbl') boxes(c4, (t5, c5) => { if (t5 === 'stts' && c5.readUInt32BE(4) > 0) tk.delta = c5.readUInt32BE(12); });
                });
              });
            });
            if (tk.tipo === 'soun') r.audio = true;
            if (tk.tipo === 'vide' && tk.w > 0 && !r.w) {
              r.w = Math.round(tk.w); r.h = Math.round(tk.h);
              if (tk.ts && tk.delta) r.fps = Math.round((tk.ts / tk.delta) * 1000) / 1000;
            }
          }
        });
        return r;
      }
      pos += len;
    }
  } catch { /* arquivo truncado */ } finally { fs.closeSync(fd); }
  return {};
}

function wavInfo(file) {
  const fd = fs.openSync(file, 'r');
  try {
    const h = Buffer.alloc(12), size = fs.fstatSync(fd).size;
    let pos = 12, byteRate = 0;
    while (pos + 8 <= size) {
      fs.readSync(fd, h, 0, 8, pos);
      const id = h.toString('latin1', 0, 4), len = h.readUInt32LE(4);
      if (id === 'fmt ') { const f = Buffer.alloc(16); fs.readSync(fd, f, 0, 16, pos + 8); byteRate = f.readUInt32LE(8); }
      if (id === 'data' && byteRate) return { dur: len / byteRate };
      pos += 8 + len + (len & 1);
    }
  } catch { /* ignore */ } finally { fs.closeSync(fd); }
  return {};
}

function pngInfo(file) {
  const fd = fs.openSync(file, 'r');
  try { const b = Buffer.alloc(24); fs.readSync(fd, b, 0, 24, 0); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }; }
  catch { return {}; } finally { fs.closeSync(fd); }
}

function mediaInfo(abs, ext, st) {
  const key = abs + ':' + st.mtimeMs;
  if (infoCache.has(key)) return infoCache.get(key);
  let r = {};
  if (ext === 'mp4' || ext === 'mov') r = mp4Info(abs);
  else if (ext === 'wav') r = wavInfo(abs);
  else if (ext === 'png') r = pngInfo(abs);
  infoCache.set(key, r);
  return r;
}

// ── varredura de uma pasta de projeto ───────────────────────────────────────
function walk(dir, out) {
  let ents;
  try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
  for (const e of ents) {
    if (SKIP.has(e.name)) continue;
    const abs = path.join(dir, e.name);
    if (e.isDirectory()) walk(abs, out);
    else if (e.isFile()) {
      let st; try { st = fs.statSync(abs); } catch { continue; }
      out.push({ abs, name: e.name, dir, size: st.size, mtime: st.mtimeMs, st });
    }
  }
}

function scanProject(id) {
  const files = [];
  walk(path.join(ROOT, id), files);
  const byDir = new Map();
  for (const f of files) {
    const ext = path.extname(f.name).slice(1).toLowerCase();
    f.ext = ext; f.kind = KIND[ext];
    if (!byDir.has(f.dir)) byDir.set(f.dir, []);
    byDir.get(f.dir).push(f);
  }

  const assets = [];
  for (const [dir, list] of byDir) {
    const imgs = list.filter((f) => f.kind === 'imagem');
    const isSeq = imgs.length >= 30 || (SEQ_DIRS.has(path.basename(dir)) && imgs.length >= 6);
    if (isSeq) {
      imgs.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
      const size = imgs.reduce((s, f) => s + f.size, 0);
      assets.push({
        path: rel(imgs[Math.floor(imgs.length / 2)].abs), dir: rel(dir), name: path.basename(dir) + '/',
        kind: 'sequencia', count: imgs.length, size, mtime: Math.max(...imgs.map((f) => f.mtime)), projeto: id,
        first: rel(imgs[0].abs),
      });
    }
    for (const f of list) {
      if (!f.kind || (isSeq && f.kind === 'imagem')) continue;
      const info = mediaInfo(f.abs, f.ext, f.st);
      const kind = f.kind === 'video' && info.dur && !info.w ? 'audio' : f.kind; // mp4 sem trilha de vídeo
      assets.push({ path: rel(f.abs), name: f.name, kind, ext: f.ext, size: f.size, mtime: f.mtime, projeto: id, ...info });
    }
  }

  const mtimes = files.map((f) => f.mtime);
  let deps = {};
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, id, 'package.json'), 'utf8'));
    for (const name of Object.keys({ ...pkg.dependencies, ...pkg.devDependencies })) {
      let v = (pkg.dependencies || {})[name] || (pkg.devDependencies || {})[name];
      try { v = JSON.parse(fs.readFileSync(path.join(ROOT, id, 'node_modules', name, 'package.json'), 'utf8')).version; } catch { /* não instalado */ }
      deps[name] = v;
    }
  } catch { /* sem package.json */ }

  const top = fs.readdirSync(path.join(ROOT, id));
  const docs = top.filter((n) => /\.md$/i.test(n)).map((n) => `${id}/${n}`);
  const render = ['render.mjs', 'render.js', 'build.sh', 'build.mjs'].find((n) => top.includes(n));
  const lerJson = (p, vazio) => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, id, p), 'utf8')); } catch { return vazio; } };
  const entrada = lerJson('entrada/entrada.json', []);
  let edicoes = [];
  try { edicoes = fs.readdirSync(path.join(ROOT, id, 'edicoes')).filter((n) => n.endsWith('.json')).map((n) => `${id}/edicoes/${n}`); } catch { /* nenhuma */ }

  return {
    filme: top.includes('index.html') && !!render,
    entrada, edicoes,
    files: files.length,
    size: files.reduce((s, f) => s + f.size, 0),
    criado: mtimes.length ? day(Math.min(...mtimes)) : null,
    atualizado: mtimes.length ? day(Math.max(...mtimes)) : null,
    atualizadoMs: mtimes.length ? Math.max(...mtimes) : 0,
    assets, deps, docs,
    render: render ? (render.endsWith('.sh') ? `sh ${render}` : `node ${render}`) : null,
  };
}

// ── skills, plugins, mods ───────────────────────────────────────────────────
function frontmatter(file) {
  let txt;
  try { txt = fs.readFileSync(file, 'utf8'); } catch { return {}; }
  const m = txt.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return {};
  const out = {};
  const lines = m[1].split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const kv = lines[i].match(/^([\w-]+):\s*(.*)$/);
    if (!kv) continue;
    let v = kv[2].trim();
    if (v === '>' || v === '|' || v === '>-' || v === '|-' || v === '') {
      const buf = [];
      while (i + 1 < lines.length && /^\s+/.test(lines[i + 1])) buf.push(lines[++i].trim());
      v = buf.join(' ');
    }
    out[kv[1]] = v.replace(/^["']|["']$/g, '');
  }
  return out;
}

function skillDir(dir, origem, extra = {}) {
  const out = [];
  let ents = [];
  try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch { return out; }
  for (const e of ents) {
    if (e.name.startsWith('.')) continue;
    const p = path.join(dir, e.name);
    const md = path.join(p, 'SKILL.md');
    if (!fs.existsSync(md)) continue;
    const fm = frontmatter(md);
    let st; try { st = fs.lstatSync(p); } catch { continue; }
    out.push({
      id: fm.name || e.name, nome: fm.name || e.name, desc: (fm.description || '').slice(0, 320),
      origem, data: day(st.mtimeMs), ...extra,
    });
  }
  return out;
}

function scanSkills() {
  const skills = [];
  const base = path.join(HOME, '.claude', 'skills');
  skills.push(...skillDir(base, 'skill do usuário'));
  try {
    for (const s of fs.readdirSync(path.join(base, 'synced'))) skills.push(...skillDir(path.join(base, 'synced', s), 'claude.ai (sincronizada)'));
  } catch { /* nenhuma */ }

  const plugins = [];
  try {
    const inst = JSON.parse(fs.readFileSync(path.join(HOME, '.claude', 'plugins', 'installed_plugins.json'), 'utf8')).plugins;
    for (const [key, arr] of Object.entries(inst)) {
      const p = arr[0];
      const [nome, mkt] = key.split('@');
      const pj = (() => { try { return JSON.parse(fs.readFileSync(path.join(p.installPath, '.claude-plugin', 'plugin.json'), 'utf8')); } catch { return {}; } })();
      const own = skillDir(path.join(p.installPath, 'skills'), `plugin ${nome}`, { plugin: nome });
      plugins.push({
        id: nome, nome, marketplace: mkt, versao: p.version, desc: pj.description || '',
        data: (p.installedAt || '').slice(0, 10), atualizado: (p.lastUpdated || '').slice(0, 10), skills: own.map((s) => s.nome),
      });
      skills.push(...own);
    }
  } catch { /* sem plugins */ }

  const mods = [];
  try {
    const root = path.join(HOME, '.claude', 'dev-mods');
    for (const sess of fs.readdirSync(root)) {
      for (const m of fs.readdirSync(path.join(root, sess))) {
        const dir = path.join(root, sess, m);
        let pj = {};
        try { pj = JSON.parse(fs.readFileSync(path.join(dir, 'plugin.json'), 'utf8')); } catch { /* sem manifest */ }
        const st = fs.statSync(dir);
        mods.push({ id: `${m}@${sess.slice(0, 8)}`, nome: pj.name || m, desc: pj.description || '', data: day(st.mtimeMs), pasta: dir.split(path.sep).join('/') });
      }
    }
  } catch { /* sem mods */ }

  // dedup por nome (a mesma skill aparece em ~/.claude/skills e ~/.agents)
  const seen = new Map();
  for (const s of skills) if (!seen.has(s.nome)) seen.set(s.nome, s);
  return { skills: [...seen.values()], plugins, mods };
}

function scanEstilos() {
  const out = [];
  const dir = path.join(OPUSCAR, 'styles');
  let ents = [];
  try { ents = fs.readdirSync(dir); } catch { return out; }
  for (const slug of ents) {
    if (slug.startsWith('_')) continue;
    let j = {};
    try { j = JSON.parse(fs.readFileSync(path.join(dir, slug, 'style.json'), 'utf8')); } catch { continue; }
    const poster = fs.existsSync(path.join(dir, slug, 'poster.jpg')) ? `@opuscar/styles/${slug}/poster.jpg` : null;
    out.push({ id: slug, nome: j.en || slug, cn: j.cn, cat: j.category_en || '', filme: j.film, desc: j.line || '', usos: j.uses || [], poster });
  }
  return out;
}

function scanSons() {
  try {
    const m = JSON.parse(fs.readFileSync(path.join(ROOT, 'sfx_lib', 'sounds', 'manifest.json'), 'utf8'));
    return m.sounds.map((s) => ({ id: s.name, nome: s.label, dur: s.dur, hit: s.hit, db: s.rms_db, path: `sfx_lib/sounds/${s.file}`, fonte: s.source || m.source, cat: s.cat || '', uso: s.uso || '', criador: s.creator || '' }));
  } catch { return []; }
}

// pedidos de vídeo feitos no Criador (estudio/pedidos/<slug>/pedido.json)
export const PEDIDOS = path.join(import.meta.dirname, 'pedidos');
function scanPedidos() {
  const out = [];
  let ents = [];
  try { ents = fs.readdirSync(PEDIDOS); } catch { return out; }
  for (const slug of ents) {
    try { out.push({ slug, ...JSON.parse(fs.readFileSync(path.join(PEDIDOS, slug, 'pedido.json'), 'utf8')) }); } catch { /* incompleto */ }
  }
  return out.sort((a, b) => (b.criadoEm || '').localeCompare(a.criadoEm || ''));
}

// ── catálogo completo ───────────────────────────────────────────────────────
export function scan() {
  const meta = readMeta();
  const pastas = fs.readdirSync(ROOT, { withFileTypes: true })
    .filter((e) => e.isDirectory() && !SKIP.has(e.name) && !e.name.startsWith('.')).map((e) => e.name);

  const avisos = [];
  const exists = (p) => p && (p.startsWith('@opuscar/') ? fs.existsSync(path.join(OPUSCAR, p.slice(9))) : fs.existsSync(path.join(ROOT, p)));

  const pecas = pastas.map((id) => {
    const m = meta.pecas[id] || {};
    const s = scanProject(id);
    const vids = s.assets.filter((a) => a.kind === 'video').sort((a, b) => b.mtime - a.mtime);
    const imgs = s.assets.filter((a) => a.kind === 'imagem');
    const principal = exists(m.principal) ? m.principal : vids[0]?.path || imgs[0]?.path || null;
    const capa = exists(m.capa) ? m.capa
      : ['poster.jpg', 'out/contact.png'].map((p) => `${id}/${p}`).find(exists) || imgs[0]?.path || null;
    for (const k of ['principal', 'capa']) if (m[k] && !exists(m[k])) avisos.push(`${id}: ${k} não existe (${m[k]})`);
    const pv = s.assets.find((a) => a.path === principal);
    return {
      id, pasta: id,
      titulo: m.titulo || id, tipo: m.tipo || 'pasta', marca: m.marca || '—', serie: m.serie || '',
      status: m.status || 'producao', formato: m.formato || '', descricao: m.descricao || '',
      agendado: m.agendado || '', publicado: m.publicado || '', link: m.link || '', notas: m.notas || '',
      montagem: fs.existsSync(path.join(ROOT, id, 'montagem.json')), ambiente: m.ambiente || '', campanha: m.campanha || '', pilar: m.pilar || '', usa: m.usa || {}, relacionados: m.relacionados || [],
      principal, capa, dur: pv?.dur || null, w: pv?.w, h: pv?.h, fps: pv?.fps || null,
      ...s,
    };
  });

  // libs: une package.json de cada peça + uso curado
  const libs = new Map();
  const lib = (nome) => {
    if (!libs.has(nome)) {
      const c = meta.libs[nome] || {};
      libs.set(nome, { id: nome, nome, cat: c.cat || (nome.startsWith('@fontsource') ? 'fonte' : 'npm'), desc: c.desc || '', faz: c.faz || '', pasta: c.pasta || null, versoes: {}, usadoEm: new Set() });
    }
    return libs.get(nome);
  };
  for (const p of pecas) {
    for (const [n, v] of Object.entries(p.deps)) { const l = lib(n); l.versoes[v] = true; l.usadoEm.add(p.id); }
    for (const n of p.usa.libs || []) lib(n).usadoEm.add(p.id);
  }
  for (const n of Object.keys(meta.libs)) lib(n);

  const { skills, plugins, mods } = scanSkills();
  const usoSkill = new Map();
  for (const p of pecas) for (const n of p.usa.skills || []) {
    if (!usoSkill.has(n)) usoSkill.set(n, new Set());
    usoSkill.get(n).add(p.id);
  }
  for (const s of skills) s.usadoEm = [...(usoSkill.get(s.nome) || usoSkill.get(s.plugin) || [])];
  // skills citadas no meta que não estão no disco (ex.: skills do claude.ai não sincronizadas)
  for (const [n, set] of usoSkill) {
    if (!skills.some((s) => s.nome === n) && !plugins.some((p) => p.nome === n)) {
      skills.push({ id: n, nome: n, desc: (meta.skills || {})[n] || '', origem: 'claude.ai (fora do disco)', data: '', usadoEm: [...set] });
    }
  }
  for (const s of skills) if (!s.desc && (meta.skills || {})[s.nome]) s.desc = meta.skills[s.nome];
  for (const m of mods) m.desc = m.desc || (meta.mods || {})[m.nome] || '';
  for (const p of plugins) p.usadoEm = [...(usoSkill.get(p.nome) || [])];

  const uso = (campo) => {
    const map = new Map();
    for (const p of pecas) for (const n of p.usa[campo] || []) { if (!map.has(n)) map.set(n, []); map.get(n).push(p.id); }
    return map;
  };
  const usoEf = uso('efeitos'), usoEst = uso('estilos'), usoSom = uso('sons');

  const efeitos = Object.entries(meta.efeitos).map(([id, e]) => {
    if (e.preview && !exists(e.preview)) avisos.push(`efeito ${id}: preview não existe (${e.preview})`);
    return { id, ...e, preview: exists(e.preview) ? e.preview : null, usadoEm: usoEf.get(id) || [] };
  });
  const estilos = scanEstilos().map((e) => ({ ...e, clip: (meta.estilosClip || {})[e.id] || null, usadoEm: usoEst.get(e.id) || [] }));
  const sons = scanSons().map((s) => ({ ...s, usadoEm: usoSom.get(s.id) || [] }));

  const assets = pecas.flatMap((p) => p.assets);
  for (const p of pecas) delete p.assets;
  for (const p of pecas) p.nAssets = assets.filter((a) => a.projeto === p.id).length;

  return {
    geradoEm: new Date().toISOString(), raiz: ROOT,
    pecas, assets,
    libs: [...libs.values()].map((l) => ({ ...l, versoes: Object.keys(l.versoes), usadoEm: [...l.usadoEm] })),
    skills, plugins, mods, efeitos, estilos, sons, avisos,
    ambientes: meta.ambientes || {}, familias: meta.familias || [], pedidos: scanPedidos(),
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const t = Date.now();
  const c = scan();
  console.log(`${c.pecas.length} peças · ${c.assets.length} assets · ${c.skills.length} skills · ${c.plugins.length} plugins · ${c.mods.length} mods · ${c.libs.length} libs · ${c.efeitos.length} efeitos · ${c.estilos.length} estilos · ${c.sons.length} sons · ${Date.now() - t} ms`);
  for (const a of c.avisos) console.log('aviso:', a);
}
