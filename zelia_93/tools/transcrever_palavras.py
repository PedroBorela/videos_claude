# Transcreve a narração com tempo por palavra (faster-whisper):
#   python3 -I tools/transcrever_palavras.py voz/voz16.wav voz/palavras.json [modelo]
# Saída no formato que tools/editar_voz.py lê: segmentos com "words" [{w, s, e, p}].
# Depois de transcrever, confira as palavras contra o roteiro: a transcrição de 01/12 trazia
# "É um… mobiliza" (era "É um processo que nos mobiliza"), "família em" ("família pautada em")
# e "de que um dia cuido" ("de quem um dia cuidou"); essas correções já estão em voz/palavras.json.
import json, sys, wave
import numpy as np
from faster_whisper import WhisperModel
src, dst = sys.argv[1:3]; modelo = sys.argv[3] if len(sys.argv) > 3 else 'medium'
with wave.open(src, 'rb') as w: x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
m = WhisperModel(modelo, device='cpu', compute_type='int8')
segs, info = m.transcribe(x, language='pt', beam_size=5, word_timestamps=True, vad_filter=False)
out = []
for s in segs:
    print(f'[{s.start:6.2f}-{s.end:6.2f}] {s.text}')
    out.append({'start': s.start, 'end': s.end, 'text': s.text,
                'words': [{'w': wd.word, 's': wd.start, 'e': wd.end, 'p': wd.probability} for wd in s.words]})
json.dump(out, open(dst, 'w'), ensure_ascii=False, indent=1)
