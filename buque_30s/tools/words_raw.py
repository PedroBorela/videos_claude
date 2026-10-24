"""Word timestamps of each raw (tonemapped) talking clip: python -I tools/words_raw.py  -> work/<clip>_words.json
prep.py cuts the dead air between these words (an energy gate ate her quieter words), and remaps them onto the film clock."""
import json, subprocess, sys
from pathlib import Path
import numpy as np
from faster_whisper import WhisperModel
R = Path(__file__).resolve().parents[1]
FF = R.parent / 'gsap_carrossel/node_modules/ffmpeg-static/ffmpeg.exe'
FALA = ['IMG_3503', 'IMG_3504', 'IMG_3506', 'IMG_3507', 'IMG_3510', 'IMG_3512', 'IMG_3515']
PROMPT = ("Como escolher um buquê em 30 segundos? Olha três detalhes antes de escolher: ocasião, personalidade e cor favorita. "
          "Um encontro pede algo delicado; uma celebração pede algo marcante. Discreta, leve, marcante, formas e contrastes. "
          "Use a cor favorita dela como ponto de partida, o buquê não precisa ficar inteiro da mesma cor.")
m = WhisperModel("medium", device="cpu", compute_type="int8")
for c in sys.argv[1:] or FALA:
    p = subprocess.run([str(FF), '-v', 'error', '-i', str(R / f'work/{c}.mov'), '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], capture_output=True, check=True)
    a = np.frombuffer(p.stdout, np.int16).astype(np.float32) / 32768
    segs, _ = m.transcribe(a, language="pt", beam_size=5, word_timestamps=True, vad_filter=False, initial_prompt=PROMPT)
    words = [{"w": w.word.strip(), "t0": round(w.start, 3), "t1": round(w.end, 3), "p": round(w.probability, 2)} for s in segs for w in s.words if w.word.strip()]
    (R / f'work/{c}_words.json').write_text(json.dumps(words, ensure_ascii=False), encoding='utf8')
    print(c, ' '.join(f"{x['w']}[{x['t0']:.2f}-{x['t1']:.2f}]" for x in words))
