# Voice prep: Pedro's 11 teleprompter takes (in order) -> one narration with the dead air cut and a 1.10x speed-up.
#   python -I prep.py   -> voice/vo.wav (48 kHz mono) + voice/words.json (whisper medium word stamps on the final VO)
import json, os, glob, subprocess, wave
import numpy as np
from faster_whisper import WhisperModel
R = os.path.dirname(os.path.abspath(__file__))
PED = os.path.join(os.path.dirname(R), 'estudio', 'pedidos', '2026-10-23-a-ia-salvou-a-internet', 'arquivos', 'voz')
FF = os.path.join(os.path.dirname(R), 'showreel', 'node_modules', 'ffmpeg-static', 'ffmpeg.exe')
SR, HOP = 48000, 480
SPEED = 1.10        # Pedro's ceiling (1.15 felt rushed)
MAX_PAUSE, GAP_IN = .16, .10   # internal pauses longer than MAX_PAUSE shrink to GAP_IN
TAKE_GAP = .14      # air between two takes (before the speed-up)

def decode(f):
    p = subprocess.run([FF, '-v', 'error', '-i', f, '-vn', '-af', 'highpass=f=70', '-ar', str(SR), '-ac', '1', '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(p.stdout, np.float32).copy()

def speech(a):
    n = len(a) // HOP; rms = np.sqrt(np.mean(a[:n * HOP].reshape(n, HOP) ** 2, axis=1))
    db = 20 * np.log10(rms + 1e-9); thr = max(np.percentile(db, 95) - 30, np.percentile(db, 10) + 10)
    sp = db > thr; sp[:25] = False                       # first 0.25 s = record-button click
    lab = np.cumsum(np.r_[1, np.diff(sp.astype(int)) != 0]); cnt = np.bincount(lab)
    sp = np.array([v and cnt[lab[j]] >= 6 for j, v in enumerate(sp)])
    k = 4; return np.convolve(sp.astype(int), np.ones(2 * k + 1), 'same') > 0

def fade(x, ms=6):
    f = int(ms / 1000 * SR); x = x.copy()
    if len(x) > 2 * f: x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f)
    return x

parts, takes = [], []
for f in sorted(glob.glob(os.path.join(PED, '*.webm'))):
    a = decode(f); sp = speech(a); idx = np.flatnonzero(sp)
    keep, t, run = [], max(0, idx[0] * HOP / SR - .04), None
    for i in range(idx[0], idx[-1] + 1):
        if not sp[i] and run is None: run = i
        if sp[i] and run is not None:
            a0, a1 = run * HOP / SR, i * HOP / SR
            if a1 - a0 > MAX_PAUSE: keep.append((t, a0 + GAP_IN / 2)); t = a1 - GAP_IN / 2
            run = None
    keep.append((t, min(len(a) / SR, (idx[-1] + 1) * HOP / SR + .08)))
    seg = np.concatenate([fade(a[int(k0 * SR):int(k1 * SR)]) for k0, k1 in keep])
    takes.append({'file': os.path.basename(f), 'raw': round(len(a) / SR, 2), 'kept': round(len(seg) / SR, 2)})
    parts += [seg, np.zeros(int(TAKE_GAP * SR), np.float32)]
nar = np.concatenate(parts[:-1])
tmp = os.path.join(R, 'voice', 'joined.wav')
with wave.open(tmp, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(nar / np.max(np.abs(nar)) * .9, -1, 1) * 32767).astype('<i2').tobytes())
vo = os.path.join(R, 'voice', 'vo.wav')
subprocess.run([FF, '-v', 'error', '-y', '-i', tmp, '-af', f'atempo={SPEED}', '-ar', str(SR), '-ac', '1', '-c:a', 'pcm_s16le', vo], check=True)
with wave.open(vo) as w: x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
dur = len(x) / SR
m = WhisperModel('medium', device='cpu', compute_type='int8')
sg, _ = m.transcribe(x[::3].copy(), language='pt', beam_size=5, word_timestamps=True, vad_filter=False,
                     initial_prompt='A IA acabou de salvar a internet silenciosamente? PHP, NSA, Facebook, Bélgica, Holanda, Finlândia, República Tcheca, IA.')
words = [{'w': w.word.strip(), 't0': round(w.start, 3), 't1': round(w.end, 3)} for s in sg for w in s.words]
json.dump({'speed': SPEED, 'vodur': round(dur, 3), 'takes': takes, 'words': words}, open(os.path.join(R, 'voice', 'words.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=0)
for t in takes: print(t)
print(f'VO {dur:.2f} s, {len(words)} words')
print(' '.join(f"{x['w']}@{x['t0']:.2f}" for x in words))
