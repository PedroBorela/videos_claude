# Transcreve a narração com tempo por palavra: python3 tools/transcrever_palavras.py voz/voz16.wav voz/palavras.json [modelo]
import json, sys, wave
import numpy as np
from faster_whisper import WhisperModel
src, dst = sys.argv[1:3]; modelo = sys.argv[3] if len(sys.argv) > 3 else 'small'
with wave.open(src, 'rb') as w: x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
m = WhisperModel(modelo, device='cpu', compute_type='int8')
segs, info = m.transcribe(x, language='pt', beam_size=5, word_timestamps=True, vad_filter=False,
                          initial_prompt='Água parada dá dengue. Corpo parado dá dor. Natureza em Cura.')
out = []
for s in segs:
    for wd in s.words: out.append({'p': wd.word.strip(), 'i': round(wd.start, 2), 'f': round(wd.end, 2)})
    print(f'{s.start:6.2f}-{s.end:6.2f} {s.text.strip()}')
json.dump(out, open(dst, 'w'), ensure_ascii=False, indent=0)
