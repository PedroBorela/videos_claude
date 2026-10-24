"""Word timestamps of the trimmed VO: python -I tools/words.py voice/vo16.wav voice/words.json"""
import json, sys, wave
import numpy as np
from faster_whisper import WhisperModel
src, dst = sys.argv[1:3]
with wave.open(src, "rb") as w:
    a = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0
m = WhisperModel("medium", device="cpu", compute_type="int8")
segs, _ = m.transcribe(a, language="pt", beam_size=5, word_timestamps=True, vad_filter=False,
                       initial_prompt="Como escolher um buquê em 30 segundos? Ocasião, personalidade e cor favorita. Encontro, celebração, discreta, marcante.")
words = [{"w": w.word.strip(), "t0": round(w.start, 3), "t1": round(w.end, 3)} for s in segs for w in s.words if w.word.strip()]
json.dump({"words": words}, open(dst, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
print(" ".join(f"{i}:{x['w']}" for i, x in enumerate(words)))
