# Transcribe every teleprompter take of the request on its own (whisper medium, word stamps) -> voice/takes_raw.json
#   python -I tools/takes.py
import json, os, subprocess, glob
import numpy as np
from faster_whisper import WhisperModel
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PED = os.path.join(os.path.dirname(ROOT), 'estudio', 'pedidos', '2026-10-23-a-ia-salvou-a-internet', 'arquivos', 'voz')
FF = os.path.join(os.path.dirname(ROOT), 'showreel', 'node_modules', 'ffmpeg-static', 'ffmpeg.exe')
m = WhisperModel('medium', device='cpu', compute_type='int8')
out = []
for f in sorted(glob.glob(os.path.join(PED, '*.webm'))):
    raw = subprocess.run([FF, '-loglevel', 'error', '-i', f, '-vn', '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], capture_output=True, check=True).stdout
    a = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
    sg, _ = m.transcribe(a, language='pt', beam_size=5, word_timestamps=True, vad_filter=False,
                         initial_prompt='PHP, NSA, inteligência artificial, Facebook, Bélgica, Holanda, Finlândia, República Tcheca, patch.')
    words = [{'w': w.word.strip(), 't0': round(w.start, 3), 't1': round(w.end, 3)} for s in sg for w in s.words]
    out.append({'file': os.path.basename(f), 'dur': round(len(a) / 16000, 2), 'words': words})
    print(f"\n## {os.path.basename(f)} {len(a)/16000:.2f}s\n" + ' '.join(x['w'] for x in words), flush=True)
json.dump(out, open(os.path.join(ROOT, 'voice', 'takes_raw.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=0)
