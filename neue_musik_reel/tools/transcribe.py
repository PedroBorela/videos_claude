import json, sys
from faster_whisper import WhisperModel
src, out = sys.argv[1], sys.argv[2]
m = WhisperModel("small", device="cpu", compute_type="int8")
import wave, numpy as np
wf = wave.open(src); a = np.frombuffer(wf.readframes(wf.getnframes()), np.int16).astype(np.float32) / 32768
segs, info = m.transcribe(a, language="pt", word_timestamps=True, vad_filter=False)
data = {"duration": info.duration, "segments": []}
for s in segs:
    data["segments"].append({"start": s.start, "end": s.end, "text": s.text.strip(),
        "words": [{"w": w.word.strip(), "s": round(w.start, 3), "e": round(w.end, 3)} for w in s.words]})
    print(f"{s.start:6.2f}-{s.end:6.2f}  {s.text.strip()}")
print("duration", info.duration)
json.dump(data, open(out, "w", encoding="utf8"), ensure_ascii=False, indent=1)
