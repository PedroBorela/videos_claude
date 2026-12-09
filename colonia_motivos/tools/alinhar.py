# Alinha a transcrição (voz/palavras.json, tempos do áudio editado) ao texto do roteiro (tools/frases.json)
# e grava falas.json: para cada frase, o início, o fim e o tempo de cada palavra do roteiro.
# film.js e score.mjs marcam tudo por frase e palavra (W(frase, 'palavra')), então a mesma montagem
# serve para a voz provisória e para a gravação da Thaís.  python3 -I tools/alinhar.py
import difflib, json, re, unicodedata

def norm(s):
    s = unicodedata.normalize('NFD', s.lower()); s = ''.join(ch for ch in s if unicodedata.category(ch) != 'Mn')
    return re.findall(r'[a-z0-9]+', s)

FRASES = json.load(open('tools/frases.json', encoding='utf-8'))
PAL = json.load(open('voz/palavras.json', encoding='utf-8'))
ouv = []  # (token, s, e)
for p in PAL:
    toks = norm(p['w'])
    for j, tk in enumerate(toks):
        a = p['s'] + (p['e'] - p['s']) * j / len(toks); b = p['s'] + (p['e'] - p['s']) * (j + 1) / len(toks)
        ouv.append((tk, a, b))
rot = [(i, tk) for i, f in enumerate(FRASES) for tk in norm(f['falada'])]
sm = difflib.SequenceMatcher(None, [t for _, t in rot], [t for t, _, _ in ouv], autojunk=False)
tempo = [None] * len(rot)
for a, b, n in sm.get_matching_blocks():
    for k in range(n): tempo[a + k] = (ouv[b + k][1], ouv[b + k][2])
# palavras não reconhecidas: interpola entre as vizinhas
idx = [k for k, v in enumerate(tempo) if v]
for k in range(len(tempo)):
    if tempo[k]: continue
    prev = max([j for j in idx if j < k], default=None); nxt = min([j for j in idx if j > k], default=None)
    if prev is None: tempo[k] = (tempo[nxt][0] - 0.3, tempo[nxt][0] - 0.05)
    elif nxt is None: tempo[k] = (tempo[prev][1] + 0.05, tempo[prev][1] + 0.3)
    else:
        u = (k - prev) / (nxt - prev); s = tempo[prev][1] + (tempo[nxt][0] - tempo[prev][1]) * u
        tempo[k] = (s, s + 0.2)
out = []
for i in range(len(FRASES)):
    ws = [[tk, round(tempo[k][0], 3), round(tempo[k][1], 3)] for k, (fi, tk) in enumerate(rot) if fi == i]
    out.append({'t0': ws[0][1], 't1': ws[-1][2], 'w': ws})
acertos = sum(1 for v in sm.get_matching_blocks() for _ in range(v.size))
json.dump(out, open('falas.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
print(f'{len(rot)} palavras do roteiro, {acertos} reconhecidas; fim da fala {out[-1]["t1"]:.2f} s')
for i, f in enumerate(out): print(i, f['t0'], f['t1'], ' '.join(w[0] for w in f['w'][:6]))
