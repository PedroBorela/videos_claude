import wave, numpy as np
from faster_whisper import WhisperModel
w = wave.open('audio/voz16k.wav'); a = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32)/32768
m = WhisperModel('medium', device='cpu', compute_type='int8')
for lang in [None,'en','pt']:
    segs, info = m.transcribe(a, language=lang, word_timestamps=True, vad_filter=False, no_speech_threshold=0.95, log_prob_threshold=-5, condition_on_previous_text=False, temperature=0)
    print('==', lang, info.language, round(info.language_probability,2))
    for s in segs: print(f"[{s.start:6.2f}-{s.end:6.2f}] {s.text}")
