# Limpa e edita a narração e gera o mapa de tempo do filme.
# python3 -I tools/editar_voz.py            (rodar na pasta natureza_cura_s1)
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
CORTES = [(0.0, 1.0), (38.6, 42.3)]
RESPIROS = [(5.45, 0.7), (16.15, 1.3), (58.75, 0.8)]
FIM_VOZ = 72.62   # fim do "ontem?"
CAUDA = 2.4       # segura a última tela depois da fala
# batida de projeto → instante no áudio original (palavra de referência ao lado)
ANCORAS = [
    (0, 'e0'),
    (1, 2.35),   # dá (dengue)
    (2, 3.72),   # Corpo
    (3, 4.88),   # dor.
    (6, 5.90),   # Ninguém acorda
    (7, 7.80),   # Você fica parado
    (9, 9.25),   # o sangue
    (11, 11.22), # a musculatura
    (13, 13.02), # a articulação
    (15, 14.15), # e aí chega a dor
    (17, 15.95), # fim de "dor." → zoom da corrente
    (20, 16.30), # E a corrente continua
    (21, 17.70), # pra fora do corpo
    (22, 18.60),
    (23, 19.33), # Quem para de mexer
    (25, 21.62), # para de conversar
    (27, 22.80), # para de aprender
    (29, 24.00), # E aí o que chega
    (30.5, 26.20), # é sofrimento
    (32, 27.62), # E olha
    (32.3, 27.85),
    (32.6, 29.30), # Isolamento social
    (33.1, 30.45), # tem risco
    (34, 31.45),   # 1º cigarro
    (37.75, 33.68),# "15"
    (38.5, 34.10), # cigarros → fonte
    (40, 35.45),   # Vínculo
    (41, 35.70),
    (42, 37.25),   # é saúde
    (44, 42.30),
    (44.3, 42.62), # O mínimo de hoje
    (45.5, 43.95), # De hora em hora
    (48, 46.20),   # três alongamentos
    (50.5, 50.25), # Cinco respirações
    (53, 53.50),   # e um copo d'água
    (55, 55.70),
    (57, 56.62),   # Água que corre
    (58, 57.42),   # não cria larva
    (60, 58.70),
    (62, 59.22),   # Na Natureza em Cura
    (62.2, 59.32),
    (64, 60.78),   # movimenta o corpo
    (64.5, 62.22), # treina a respiração
    (65, 63.58),   # senta em círculo
    (66, 64.75),   # lótus
    (67, 65.15),
    (67.7, 65.45),
    (68.5, 65.65), # Desperte sua natureza em cura
    (70, 68.25),   # E me conte aqui
    (70.5, 70.40), # quantas horas
    (72, 'fim'),
]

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
anc = [[d, 0.0 if t == 'e0' else dur if t == 'fim' else round(ed(t), 3)] for d, t in ANCORAS]
json.dump({'dur': dur, 'ancoras': anc}, open('tempo.json', 'w'), indent=0)
print(f'voz editada: {dur:.2f} s')
for d, t in anc: print(f'  B{d:<5} → {t:6.2f} s')
