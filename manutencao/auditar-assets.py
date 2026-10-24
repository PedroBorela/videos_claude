"""Inventario conservador; nao apaga arquivos. Executar da raiz do projeto."""
from pathlib import Path
import os, json, re, hashlib, collections

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'manutencao'
SKIP = {'.git', 'node_modules', '.lixeira', 'graphify-out', '__pycache__', '.venv'}
MEDIA = {'.png', '.jpg', '.jpeg', '.webp', '.gif', '.mp4', '.mov', '.webm', '.wav', '.ogg', '.mp3'}
TEXT = {'.json', '.js', '.mjs', '.py', '.html', '.css', '.md', '.txt'}
OLD = {
 'buque_30s/out/buque_30s_anterior.mp4': 'backup anterior ao render atual',
 'centralizar_div/out/centralizar_div_anterior.mp4': 'backup anterior ao render atual',
 'duolingo-observa/out/v6_master_backup.mp4': 'backup de master anterior',
 'ia-salvou-internet/out/ia-salvou-internet_v1.mp4': 'render v1 substituido pelo master atual',
 'ia-salvou-internet/out/ia-salvou-internet-interrompido.mp4': 'render interrompido; master atual preservado',
 'dois-negocios-iguais/v1/dois-negocios-iguais_v1.mp4': 'v1 reprovada e substituida pela v2, conforme README',
 'dois-negocios-iguais/v1/v2a_comenta-site.mp4': 'fechamento anterior substituido, conforme REVISAO',
 'showreel/out/v1_antes_nota/showreel.mp4': 'versao anterior a nota; master atual preservado',
 'showreel/out/v1_antes_nota/contact.png': 'contato da versao anterior',
 'showreel/out/v2_controles/costura.png': 'imagem de revisao de versao intermediaria',
 'showreel/out/v2_controles/fim.png': 'imagem de revisao de versao intermediaria',
 'showreel/out/v2_controles/final_14.6.png': 'imagem de revisao de versao intermediaria',
 'dois-negocios-iguais/v1/final-check.png': 'imagem de revisao da v1 substituida',
}

files = []
for base, dirs, names in os.walk(ROOT):
    dirs[:] = [x for x in dirs if x not in SKIP and not (Path(base) / x).is_symlink()]
    for name in names:
        p = Path(base) / name
        if not p.is_symlink(): files.append(p)

meta = json.loads((ROOT / 'estudio/meta.json').read_text(encoding='utf-8-sig'))
catalog = set()
def strings(x):
    if isinstance(x, str): yield x
    elif isinstance(x, list):
        for v in x: yield from strings(v)
    elif isinstance(x, dict):
        for v in x.values(): yield from strings(v)
for s in strings(meta):
    if '\n' not in s and len(s) < 350 and (ROOT / s).is_file(): catalog.add(s.replace('\\', '/'))

# Protege referencias exatas de catalogos e manifests, incluindo os previews do Estudio.
protected = set(catalog)
project_code = collections.defaultdict(list)
for p in files:
    rel = p.relative_to(ROOT).as_posix()
    if p.suffix.lower() not in TEXT or p.stat().st_size > 2_000_000: continue
    if rel.startswith(('manutencao/', 'black-october-prints/')): continue
    if any(x in p.relative_to(ROOT).parts for x in ('out', 'v1', 'vendor', 'lib')): continue
    text = p.read_text(encoding='utf-8-sig', errors='replace')
    if p.suffix.lower() != '.md': project_code[p.relative_to(ROOT).parts[0]].append((rel, text))
    if p.suffix.lower() == '.json':
        try:
            for s in strings(json.loads(text)):
                if len(s) < 350 and '\n' not in s:
                    for candidate in (ROOT / s, p.parent / s):
                        if candidate.is_file() and candidate.is_relative_to(ROOT):
                            protected.add(candidate.relative_to(ROOT).as_posix())
        except (ValueError, OSError): pass

plans, retained = [], []
for p in files:
    rel = p.relative_to(ROOT).as_posix()
    if p.suffix.lower() not in MEDIA: continue
    parts = p.relative_to(ROOT).parts
    reason = OLD.get(rel)
    if not reason:
        if parts[0] == 'black-october-prints' and p.name.startswith('qa_'):
            reason = 'folha ou recorte de conferência da captura; entrega e fontes preservadas'
        elif 'out' in parts and re.match(r'^(still_[\d.]|stills(?:\d|_|\.)|contact_trecho|mp4_check)', p.name):
            reason = 'imagem avulsa de revisão; nao e entrega final nem preview referenciado'
        elif 'out' in parts and any(x in parts[parts.index('out')+1:-1] for x in ('check', 'probe', 'strip')):
            reason = 'imagem de verificacao intermediaria; nao e entrega final nem preview referenciado'
    if not reason: continue
    if rel in protected:
        retained.append({'arquivo': rel, 'motivo': 'referenciado pelo catalogo ou manifest atual'})
        continue
    # Bibliotecas de referencia, anexos originais e arquivos finais sao preservados por construcao.
    if rel not in OLD:
        hits = [src for src, text in project_code[parts[0]]
                if p.name in text or rel in text]
        if hits:
            retained.append({'arquivo': rel, 'motivo': 'citado por codigo atual', 'fontes': hits})
            continue
    plans.append({'arquivo': rel, 'bytes': p.stat().st_size,
                  'sha256': hashlib.file_digest(p.open('rb'), 'sha256').hexdigest(), 'motivo': reason})

snapshot = []
for rel in sorted(catalog):
    p = ROOT / rel
    snapshot.append({'arquivo': rel, 'bytes': p.stat().st_size,
                     'sha256': hashlib.file_digest(p.open('rb'), 'sha256').hexdigest()})
report = {'raiz': str(ROOT), 'candidatos': plans, 'preservados_por_dependencia': retained,
          'catalogo_preservado': snapshot,
          'politica': 'Somente arquivos explicitamente antigos ou imagens de conferencia; originais, referencias, codigo, fontes e assets ativos permanecem.'}
OUT.mkdir(exist_ok=True)
(OUT / 'plano-limpeza-assets.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
print(json.dumps({'candidatos': len(plans), 'MB': round(sum(x['bytes'] for x in plans)/1048576, 1),
                  'preservados_por_dependencia': len(retained), 'catalogo_protegido': len(snapshot),
                  'por_projeto': dict(collections.Counter(x['arquivo'].split('/')[0] for x in plans))}, ensure_ascii=False))
