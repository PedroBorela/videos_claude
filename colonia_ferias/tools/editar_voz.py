# Limpa e edita a narração e gera o mapa de tempo do filme.
# python3 -I tools/editar_voz.py            (rodar na pasta colonia_ferias)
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
CORTES = [(0.0, 0.35)]
RESPIROS = [(20.48, 0.5), (22.5, 0.9), (24.7, 0.9), (26.4, 0.8), (28.05, 0.6)]  # mais tempo para cada foto das primeiras vezes
FIM_VOZ = 68.2    # fim do "Cura."
CAUDA = 2.2
# batida de projeto → instante no áudio ORIGINAL (ou ('ed', s) = instante já no áudio editado)
ANCORAS = [
    (0, 'e0'),
    (2.9, 2.75),    # nessas férias
    (4.2, 3.70),    # Daqui a 5 ou 10 anos
    (9, 7.45),      # mas → corte para a foto das mandalas
    (9.6, 7.55),
    (10.4, 9.10),   # primeira mandala
    (11.2, 10.25),  # com as próprias mãos
    (12.5, 10.95),
    (16, 11.70),    # Eu sou a Thaís → foto dela
    (16.9, 12.42),  # Thaís → nome
    (18, 13.20),    # a Tia Tatá
    (19.6, 14.55),  # Colônia
    (20.3, 15.00),  # de Férias
    (21, 15.50),    # da Natureza em Cura
    (22, 16.30),
    (26, 16.95),    # Ele vai se lembrar da primeira vez
    (27, 18.60),    # na postura
    (29.5, 19.85),  # sem cair
    (32, 20.75),    # plantando
    (33.2, 21.55),  # plantinha
    (38, 22.60),    # criando
    (39.2, 23.50),  # obra de arte
    (44, 24.80),    # fazendo bolo
    (45.2, 25.75),  # com os amigos
    (50, 26.45),    # e fazendo
    (51.2, 26.85),  # amigos novos
    (56, 28.10),    # Um álbum inteiro
    (60, 31.00),    # Tem
    (61, 31.60),    # yoga
    (62, 32.30),    # pintura
    (63, 33.18),    # plantio
    (64, 34.00),    # culinária
    (65, 34.94),    # brincadeira
    (66.5, 36.10),  # muito carinho
    (70, 37.20),    # São duas semanas
    (72, 38.88),    # 7
    (74, 39.80),    # 11
    (75.5, 40.86),  # 14
    (77.5, 41.80),  # 18
    (78, 42.30),    # dezembro
    (79, 43.80),    # 1 da tarde
    (80.5, 45.10),  # 5 e meia
    (82, 46.70),    # crianças a partir de 4 anos
    (84, 48.60),
    (85, 49.15),    # a semana inteira 260
    (88, 51.80),    # aluno do Yoga Kids 230
    (91, 55.95),    # as duas semanas 520
    (94, 59.30),    # diária avulsa 60
    (100, 61.50),   # Garanta a vaga
    (102, 63.50),   # Chama a gente no WhatsApp
    (104, 64.30),
    (108, 64.55),
    (110, 64.68),   # lótus abre já no "Esperamos"
    (112, 64.94),   # Esperamos vocês
    (113, 66.46),   # Desperte a sua natureza em cura
    (115, 67.90),
    (118, 'fim'),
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
anc = [[d, 0.0 if t == 'e0' else dur if t == 'fim' else t[1] if isinstance(t, tuple) else round(ed(t), 3)] for d, t in ANCORAS]
json.dump({'dur': dur, 'ancoras': anc}, open('tempo.json', 'w'), indent=0)
print(f'voz editada: {dur:.2f} s')
for d, t in anc: print(f'  B{d:<5} → {t:6.2f} s')
