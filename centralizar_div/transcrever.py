import sys, json, wave, numpy as np
from faster_whisper import WhisperModel
w = wave.open('audio/voz16k.wav'); a = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32)/32768
m = WhisperModel('medium', device='cpu', compute_type='int8')
segs, info = m.transcribe(a, language='pt', word_timestamps=True, vad_filter=False)
out = []
for s in segs:
    print(f"[{s.start:6.2f}-{s.end:6.2f}] {s.text}")
    for wd in s.words:
        out.append({'w': wd.word.strip(), 's': round(wd.start,3), 'e': round(wd.end,3)})
json.dump(out, open('audio/palavras.json','w',encoding='utf-8'), ensure_ascii=False, indent=1)
