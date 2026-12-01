# Limpa e edita a narração e gera o mapa de tempo do filme.
# python3 -I tools/editar_voz.py            (rodar na pasta zelia_93)
#   entrada: voz/voz_original.wav (qualquer taxa, mono)
#   saída:   voz/voz_edit.wav (48 kHz mono) e tempo.json
#
# 1. Encontra as ilhas de fala pela energia (limiar LIMIAR_DB).
# 2. Remove os trechos de CORTES (tempos no áudio ORIGINAL).
# 3. Encurta as pausas: depois de ponto final, no máximo PAUSA_FRASE; no meio da frase, no máximo
#    PAUSA_VIRGULA. O meio da pausa sai e as bordas ficam (com o ar da sala), emendadas com rampa.
# 4. Escreve tempo.json com cada palavra de voz/palavras.json levada para o tempo editado.
#    O filme e a trilha leem só tempo.json, então cortar aqui move tudo junto.
import json, os, shutil, subprocess, wave
import numpy as np

SR = 48000
LIMIAR_DB = -42
# fim de frase no original (o fim de cada uma destas palavras pede pausa longa)
FIM_FRASE = [3.74, 7.91, 19.40, 28.44, 38.65, 45.45, 48.99, 56.34, 64.15, 71.73, 80.58, 84.71]
PAUSA_FRASE = 0.62
PAUSA_VIRGULA = 0.30
# Trechos retirados [início, fim) no original.
#  - 0,0–0,55: silêncio antes da primeira palavra
#  - 56,6–66,10: "Foi a partir do diagnóstico da minha mãe que meu interesse para o envelhecimento
#    se tornou ainda mais profundo. Comecei a me perguntar," → a pergunta entra direto depois de
#    "a passagem do tempo."
#  - 72,20–81,20: "Como cuidar de nós mesmos, preservar nossos vínculos, nossa autonomia e encontrar
#    mais sentido para continuar vivendo?" → "…da melhor maneira possível? Afinal, um dia…"
#  Os dois cortes tiram ~18 s, para o vídeo caber em 60–75 s com a caminhada no fim.
#  Para devolver um trecho, apague a linha dele e rode de novo.
CORTES = [(0.0, 0.55), (56.60, 66.10), (72.20, 81.20)]
FIM_VOZ = 93.10
CAUDA = 5.2       # caminhada sem narração no fim
# respiros: (instante no original, segundos de ar da sala acrescentados ali), para as emendas dos cortes
# não colarem uma frase na outra
RESPIROS = [(56.60, 0.25), (72.20, 0.12)]
AR = (66.0, 66.3)  # trecho de silêncio da própria gravação usado como ar da sala

def ffmpeg():
    for p in ['node_modules/ffmpeg-static/ffmpeg.exe', 'node_modules/ffmpeg-static/ffmpeg']:
        if os.path.exists(p): return p
    return shutil.which('ffmpeg')

limpa = 'voz/voz_limpa.wav'
subprocess.run([ffmpeg(), '-hide_banner', '-loglevel', 'error', '-y', '-i', 'voz/voz_original.wav', '-af',
                'highpass=f=80,afftdn=nf=-30:tn=1,deesser=i=0.3,acompressor=threshold=-22dB:ratio=2.5:attack=10:release=150:makeup=3,'
                'equalizer=f=180:t=q:w=1:g=1.5,equalizer=f=3000:t=q:w=1.2:g=1.5,loudnorm=I=-17:TP=-2:LRA=8',
                '-ar', str(SR), '-ac', '1', '-c:a', 'pcm_s16le', limpa], check=True)
with wave.open(limpa) as w: x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
x = x[:int(FIM_VOZ * SR)]

# ---- ilhas de fala (energia em janelas de 10 ms, fecha buracos < 120 ms) ----
Hs = 0.01; hop = int(Hs * SR); nf = len(x) // hop
db = 20 * np.log10(np.sqrt(np.mean(x[:nf * hop].reshape(nf, hop) ** 2, axis=1)) + 1e-9)
fala = db > LIMIAR_DB + (np.median(db) - (-33.5))   # limiar relativo ao nível da gravação limpa
ilhas, i = [], 0
while i < nf:
    if fala[i]:
        j = i
        while j < nf and (fala[j] or fala[j:j + 12].any()): j += 1
        if (j - i) * Hs > 0.06: ilhas.append([i * Hs, j * Hs])
        i = j
    else: i += 1

# ---- segmentos mantidos: começa com o áudio inteiro menos os cortes ----
def menos_cortes(a, b):
    out = [[a, b]]
    for ca, cb in CORTES:
        nxt = []
        for s, e in out:
            if cb <= s or ca >= e: nxt.append([s, e]); continue
            if s < ca: nxt.append([s, ca])
            if cb < e: nxt.append([cb, e])
        out = nxt
    return out

keep = menos_cortes(0.0, FIM_VOZ)
# pausas entre ilhas: tira o miolo das que passam do limite
for (s0, e0), (s1, e1) in zip(ilhas, ilhas[1:]):
    gap = s1 - e0
    frase = any(abs(e0 - f) < 0.35 for f in FIM_FRASE)
    alvo = PAUSA_FRASE if frase else PAUSA_VIRGULA
    if gap <= alvo + 0.04: continue
    # mantém 45% do alvo depois da fala e 55% antes da próxima
    a, b = e0 + alvo * 0.45, s1 - alvo * 0.55
    nxt = []
    for s, e in keep:
        if b <= s or a >= e: nxt.append([s, e]); continue
        if s < a: nxt.append([s, a])
        if b < e: nxt.append([b, e])
    keep = nxt
# uma pausa que atravessa um corte fica com o alvo de fim de frase
keep = [k for k in keep if k[1] - k[0] > 0.005]

# ---- monta, com rampas de 12 ms em cada emenda ----
fade = int(0.012 * SR)
pecas = []
ar = x[int(AR[0] * SR):int(AR[1] * SR)]
for s, e in keep:
    seg = x[int(s * SR):int(e * SR)].copy()
    n = min(fade, len(seg) // 2)
    if n: seg[:n] *= np.linspace(0, 1, n); seg[-n:] *= np.linspace(1, 0, n)
    pecas.append(seg)
    for p, d in RESPIROS:
        if abs(p - e) < 1e-6: pecas.append(np.resize(ar, int(d * SR)) * np.hanning(int(d * SR)))
y = np.concatenate(pecas + [np.zeros(int(CAUDA * SR), np.float32)])
with wave.open('voz/voz_edit.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes())

def ed(t):
    """instante no original → instante no editado (None se caiu num corte)"""
    if any(ca <= t < cb for ca, cb in CORTES[1:]): return None
    acc = sum(d for p, d in RESPIROS if t >= p)
    for s, e in keep:
        if t < s: return acc          # caiu numa pausa encurtada: gruda na emenda
        if t <= e: return acc + (t - s)
        acc += e - s
    return acc

dur = round(len(y) / SR, 3)
voz = round(sum(e - s for s, e in keep) + sum(d for p, d in RESPIROS), 3)
pal = []
for seg in json.load(open('voz/palavras.json')):
    for w in seg['words']:
        if any(ca <= w['s'] < cb for ca, cb in CORTES) and w['s'] > 0.5: continue
        a, b = ed(max(w['s'], 0.56)), ed(min(w['e'], next((ca - 0.01 for ca, cb in CORTES[1:] if w['s'] < ca < w['e']), w['e'])))
        if a is None or b is None: continue
        pal.append([w['w'].strip(), round(a, 3), round(b, 3)])
json.dump({'dur': dur, 'fimVoz': voz, 'palavras': pal}, open('tempo.json', 'w'), ensure_ascii=False, indent=0)
print(f'voz editada: {voz:.2f} s de fala + {CAUDA:.1f} s de cauda = {dur:.2f} s')
print(' '.join(f'{p[0]}@{p[1]:.1f}' for p in pal))
