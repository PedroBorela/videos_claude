# Limpa e edita a narração e gera o mapa de tempo do filme.
# python3 -I tools/editar_voz.py            (rodar na pasta yoga_aulas)
#   entrada: voz/voz_original.wav (qualquer taxa, mono)
#   saída:   voz/voz_edit.wav (48 kHz mono float) e tempo.json
#
# tempo.json ancora cada "batida de projeto" do filme (os números B(…) usados em film.js e score.mjs)
# no instante da palavra falada. Os tempos das âncoras são dados no áudio ORIGINAL; os cortes e
# respiros abaixo são aplicados automaticamente.
import json, os, shutil, subprocess, wave
import numpy as np

SR = 48000
# cortes [início, fim) e respiros (instante, segundos) no áudio original
FIM_VOZ = 90.95          # fim do "Cura."
CAUDA = 2.2
RESPIROS = []
FICA = 0.14              # cada pausa da fala fica com 0,14 s (pedido: sem silêncios, vídeo com no máximo 90 s)

def pausas(arq='voz/voz_original.wav', limiar=-40, minimo=0.25):
    """trechos sem voz (RMS em janelas de 20 ms abaixo do limiar) dentro da fala"""
    with wave.open(arq) as w:
        sr = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
    jan = int(0.02 * sr)
    db = np.array([20 * np.log10(np.sqrt(np.mean(x[i:i + jan] ** 2)) + 1e-9) for i in range(0, len(x) - jan, jan)])
    out, i = [], 0
    while i < len(db):
        if db[i] < limiar:
            j = i
            while j < len(db) and db[j] < limiar: j += 1
            a, b = i * 0.02, j * 0.02
            if b - a >= minimo and a > 0.3 and b < FIM_VOZ: out.append((a, b))
            i = j
        else: i += 1
    return out

# cortes à mão (pedidos de revisão): pausas curtas que a detecção automática não pega e uma repetição
EXTRA = [
    (17.50, 17.76), (18.04, 18.13), (18.47, 18.56),  # "segundo a OMS" corrido, sem pausa entre o Ó e o "eme esse"
    (60.17, 60.32),                                  # "mal do século" sem o buraco depois do "mal"
    (74.97, 76.36),                                  # "Uma vez, uma vez por semana": fica só a segunda
]

def _une(cs):
    out = []
    for a, b in sorted(cs):
        if out and a <= out[-1][1] + 0.02: out[-1] = (out[-1][0], max(out[-1][1], b))
        else: out.append((a, b))
    return out

CORTES = [(0.0, 0.30)] + _une([(round(a + FICA / 2, 3), round(b - FICA / 2, 3)) for a, b in pausas()] + EXTRA)
# Batida de projeto = tempo da fala × 2 (d = 2·s, s = segundos no áudio ORIGINAL): film.js e score.mjs escrevem
# S(s) = B(2·s) com os instantes de voz/palavras.json. As âncoras seguem cada corte, então cada cena continua
# entrando na palavra certa.
_marcas = sorted({0.30, 91.0, *[x for c in CORTES[1:] for x in c]})
ANCORAS = [(round(2 * m, 3), m) for m in _marcas]

def ed(t):
    """instante no áudio original → instante no áudio editado"""
    s = t
    for a, b in CORTES:
        if t >= b: s -= b - a
        elif t > a: s -= t - a
    for p, d in RESPIROS:
        if t > p: s += d
    return s

def ffmpeg():
    for p in ['node_modules/ffmpeg-static/ffmpeg.exe', 'node_modules/ffmpeg-static/ffmpeg']:
        if os.path.exists(p): return p
    return shutil.which('ffmpeg')

limpa = 'voz/voz_limpa.wav'
subprocess.run([ffmpeg(), '-hide_banner', '-loglevel', 'error', '-y', '-i', 'voz/voz_original.wav', '-af',
                'highpass=f=85,afftdn=nf=-28:tn=1,deesser=i=0.35,acompressor=threshold=-22dB:ratio=3:attack=8:release=120:makeup=4,'
                'equalizer=f=3200:t=q:w=1.2:g=2,loudnorm=I=-17:TP=-2:LRA=7',
                '-ar', str(SR), '-ac', '1', '-c:a', 'pcm_s16le', limpa], check=True)
with wave.open(limpa) as w: x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768

# monta: pedaços mantidos + silêncios, com rampas de 15 ms nas emendas
marcas = sorted({0.0, FIM_VOZ, *[a for a, b in CORTES], *[b for a, b in CORTES], *[p for p, d in RESPIROS]})
pecas = []
fade = int(0.015 * SR)
for a, b in zip(marcas, marcas[1:]):
    if any(ca <= a and b <= cb for ca, cb in CORTES): continue
    seg = x[int(a * SR):int(b * SR)].copy()
    n = min(fade, len(seg) // 2)
    if n: seg[:n] *= np.linspace(0, 1, n); seg[-n:] *= np.linspace(1, 0, n)
    pecas.append(seg)
    for p, d in RESPIROS:
        if abs(p - b) < 1e-6: pecas.append(np.zeros(int(d * SR), np.float32))
y = np.concatenate(pecas + [np.zeros(int(CAUDA * SR), np.float32)])
with wave.open('voz/voz_edit.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes())

dur = round(len(y) / SR, 3)
anc = [[d, 0.0 if t == 'e0' else dur if t == 'fim' else t[1] if isinstance(t, tuple) else round(ed(t), 3)] for d, t in ANCORAS]
json.dump({'dur': dur, 'ancoras': anc}, open('tempo.json', 'w'), indent=0)
print(f'voz editada: {dur:.2f} s · {len(CORTES)} cortes · {len(anc)} âncoras')
