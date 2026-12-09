# Prepara a gravação da Thaís para substituir a voz provisória.
# python3 -I tools/preparar_voz.py voz/voz_original.m4a   (qualquer formato que o ffmpeg leia)
#   1. limpa (passa-alta 80 Hz, sem DC), encurta pausas longas (> 0,7 s viram 0,45 s) e normaliza
#      → voz/voz_edit.wav (48 kHz mono)
#   2. transcreve palavra a palavra com faster-whisper (modelo medium, CPU) → voz/palavras.json
# Depois: python3 -I tools/alinhar.py  e  python3 -I tools/gerar_estudio.py  e  node render.mjs
import json, subprocess, sys, wave
import numpy as np

SR = 48000
src = sys.argv[1]
a = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', src, '-af', 'highpass=f=80,dcshift=0', '-f', 's16le', '-ac', '1', '-ar', str(SR), '-'],
                                 capture_output=True, check=True).stdout, np.int16).astype(np.float32) / 32768
# pausas: janelas de 20 ms abaixo de -45 dBFS
win = SR // 50
rms = np.sqrt(np.convolve(a * a, np.ones(win) / win, 'same'))
quiet = rms < 10 ** (-45 / 20)
keep = np.ones(len(a), bool)
i = 0
while i < len(a):
    if quiet[i]:
        j = i
        while j < len(a) and quiet[j]: j += 1
        lim = int((0.25 if i == 0 else 0.45) * SR)
        if j - i > int(0.7 * SR) or (i == 0 and j - i > lim): keep[i + lim // 2: j - lim // 2] = False
        i = j
    else: i += 1
v = a[keep]
v *= 0.7 / max(1e-6, np.abs(v).max())
with wave.open('voz/voz_edit.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((v * 32767).astype(np.int16).tobytes())
print(f'voz/voz_edit.wav: {len(a) / SR:.1f} s → {len(v) / SR:.1f} s')

from faster_whisper import WhisperModel
m = WhisperModel('medium', device='cpu', compute_type='int8')
x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', 'voz/voz_edit.wav', '-f', 's16le', '-ac', '1', '-ar', '16000', '-'], capture_output=True).stdout, np.int16).astype(np.float32) / 32768
segs, _ = m.transcribe(x, language='pt', word_timestamps=True, vad_filter=False, beam_size=5)
out = []
for s in segs:
    print(f'[{s.start:6.2f}-{s.end:6.2f}] {s.text}', flush=True)
    out += [{'w': w.word.strip(), 's': round(w.start, 2), 'e': round(w.end, 2)} for w in s.words]
json.dump(out, open('voz/palavras.json', 'w'), ensure_ascii=False, indent=0)
print(len(out), 'palavras → voz/palavras.json')
