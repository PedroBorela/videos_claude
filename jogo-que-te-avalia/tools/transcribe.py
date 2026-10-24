# tools/transcribe.py: Pedro's narration → voice/narracao.wav (48 kHz mono) + voice/words.json (word timestamps).
#   python -I tools/transcribe.py <recording: wav/m4a/mp3/ogg>
# timing.mjs then aligns every script line to the real voice, and the whole film retimes itself.
import json, os, subprocess, sys, wave
import numpy as np
from faster_whisper import WhisperModel
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FF = os.path.join(ROOT, "node_modules", "ffmpeg-static", "ffmpeg.exe")
src = sys.argv[1]
out48, out16 = os.path.join(ROOT, "voice", "narracao.wav"), os.path.join(ROOT, "voice", "narracao16k.wav")
os.makedirs(os.path.dirname(out48), exist_ok=True)
subprocess.run([FF, "-y", "-loglevel", "error", "-i", src, "-ac", "1", "-ar", "48000", "-c:a", "pcm_s16le", out48], check=True)
subprocess.run([FF, "-y", "-loglevel", "error", "-i", src, "-ac", "1", "-ar", "16000", "-c:a", "pcm_s16le", out16], check=True)
wf = wave.open(out16); a = np.frombuffer(wf.readframes(wf.getnframes()), np.int16).astype(np.float32) / 32768
m = WhisperModel("small", device="cpu", compute_type="int8")
segs, info = m.transcribe(a, language="pt", word_timestamps=True, vad_filter=False,
                          initial_prompt="Engenharia Reversa. Block Blast. ayoships. XGBoost. MultiClearBoostThenKill.")
words = []
for s in segs:
    print(f"{s.start:6.2f}-{s.end:6.2f}  {s.text.strip()}")
    words += [{"w": w.word.strip(), "t0": round(w.start, 3), "t1": round(w.end, 3)} for w in s.words]
json.dump({"duration": info.duration, "words": words}, open(os.path.join(ROOT, "voice", "words.json"), "w", encoding="utf8"), ensure_ascii=False, indent=1)
print(f"{len(words)} words, {info.duration:.2f} s -> voice/words.json")
