# Narração provisória com voz sintética feminina (Kokoro, voz pf_dora), até chegar a gravação da Thaís.
# python3 -I tools/narrar.py --modelo DIR   →  voz/voz_edit.wav (48 kHz mono) e voz/frases_tts.json
# DIR tem kokoro-v1.0.onnx e voices-v1.0.bin (github.com/thewh1teagle/kokoro-onnx, release model-files-v1.0).
import json, os, subprocess, sys
import numpy as np
from kokoro_onnx import Kokoro

FRASES = json.load(open('tools/frases.json', encoding='utf-8'))
dir_ = sys.argv[sys.argv.index('--modelo') + 1]
k = Kokoro(os.path.join(dir_, 'kokoro-v1.0.onnx'), os.path.join(dir_, 'voices-v1.0.bin'))
SR = 24000
partes, marcas, t = [np.zeros(int(0.25 * SR), np.float32)], [], 0.25
for f in FRASES:
    s, sr = k.create(f['falada'], voice='pf_dora', speed=f.get('vel', 1.08), lang='pt-br')
    s = s.astype(np.float32)
    # apara o silêncio das pontas
    a = np.abs(s); on = np.where(a > 0.01)[0]; s = s[max(0, on[0] - 240): on[-1] + 480]
    marcas.append([round(t, 3), round(t + len(s) / SR, 3)])
    partes += [s, np.zeros(int(f.get('pausa', 0.32) * SR), np.float32)]
    t += len(s) / SR + f.get('pausa', 0.32)
y = np.concatenate(partes); y = y / (np.abs(y).max() + 1e-9) * 0.7
raw = 'voz/tts24.raw'; y.tofile(raw)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', raw, '-ar', '48000', '-c:a', 'pcm_s16le', 'voz/voz_edit.wav'], check=True)
os.remove(raw)
json.dump(marcas, open('voz/frases_tts.json', 'w'), indent=0)
print(f'narração: {t:.2f} s, {len(FRASES)} frases')
