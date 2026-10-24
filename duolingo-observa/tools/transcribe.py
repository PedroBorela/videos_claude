"""Word timestamps of Pedro's take: python -I tools/transcribe.py voice/take16.wav voice/words.json"""
import json, sys, wave
import numpy as np
from faster_whisper import WhisperModel
src, dst = sys.argv[1:3]
with wave.open(src, "rb") as w:
    a = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0
m = WhisperModel("medium", device="cpu", compute_type="int8")
segs, _ = m.transcribe(a, language="pt", beam_size=5, word_timestamps=True, vad_filter=False,
                       initial_prompt="Duolingo, churn, widget, notificação, Wi-Fi, ranking, sequência.")
words = []
for s in segs:
    for w in s.words:
        words.append({"w": w.word.strip(), "t0": round(w.start, 3), "t1": round(w.end, 3)})
json.dump({"words": words}, open(dst, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
print(" ".join(x["w"] for x in words))
