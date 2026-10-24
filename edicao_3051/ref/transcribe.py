import sys, types, json
sys.modules['av'] = types.ModuleType('av')
import numpy as np
from faster_whisper import WhisperModel
a = np.fromfile('ref/a16k.raw', dtype=np.float32)
m = WhisperModel('small', device='cpu', compute_type='int8')
segs, info = m.transcribe(a, language='pt', word_timestamps=True, vad_filter=False)
out = []
for s in segs:
    out.append({'start': round(s.start, 2), 'end': round(s.end, 2), 'text': s.text.strip(),
                'words': [[w.word.strip(), round(w.start, 2), round(w.end, 2)] for w in (s.words or [])]})
    print(f'[{s.start:6.2f} → {s.end:6.2f}] {s.text.strip()}')
json.dump(out, open('ref/transcript.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)
