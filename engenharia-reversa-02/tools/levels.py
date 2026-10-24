# tools/levels.py: how far music + SFX sit under the voice while Pedro speaks (dB), from the stems make_audio.py saves.
#   python -I tools/levels.py [t0 t1]
import json, os, sys, wave
import numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 48000
def rd(p):
    w = wave.open(p); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
    return x.reshape(-1, w.getnchannels()).mean(1)
voice, rest = np.load(os.path.join(ROOT, 'audio', 'stems.npy'))   # written by make_audio.py
TM = json.load(open(os.path.join(ROOT, 'timing.json'), encoding='utf8'))
mix = voice
t0, t1 = (float(sys.argv[1]), float(sys.argv[2])) if len(sys.argv) > 2 else (0, len(mix) / SR)
spk = np.zeros(len(mix), bool)
for l in TM['lines']: spk[int(l['t'] * SR):int((l['t'] + l['d']) * SR)] = True
sel = spk.copy(); sel[:int(t0 * SR)] = False; sel[int(t1 * SR):] = False
db = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)
print(f'{t0:.2f}-{t1:.2f} s while speaking: voice {db(voice[sel]):.1f} dB, music+sfx {db(rest[sel]):.1f} dB, gap {db(voice[sel]) - db(rest[sel]):.1f} dB')
