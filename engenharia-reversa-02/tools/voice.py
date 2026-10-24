# tools/voice.py: Pedro's teleprompter takes (one per fala, from the Estúdio request) -> one narration.
#   python -I tools/voice.py
# Reads the request's arquivos.json, keeps the latest existing take per fala, trims the silence around each, joins
# them with a short gap -> voice/narracao.wav (48 kHz mono) + voice/takes.json (where each take sits in the narration).
# Camera takes also become 9:16 frames (crop on the face, 30 fps) in assets/cam/f<fala>/. Then faster-whisper gives
# word timestamps -> voice/words.json, which timing.mjs aligns to lines.json.
import json, os, subprocess, wave
import numpy as np
from faster_whisper import WhisperModel

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VIDEOS = os.path.dirname(ROOT)
PED = os.path.join(VIDEOS, 'estudio', 'pedidos', '2026-10-19-dossie-de-recriacao-audiovisual-subway-surfers')
FF = os.path.join(ROOT, 'node_modules', 'ffmpeg-static', 'ffmpeg.exe')
SR, GAP, PAD = 48000, .32, .10
CROP_X = 388          # 405-px-wide 9:16 window over the 1280x720 webcam, centred on the face

reg = json.load(open(os.path.join(PED, 'arquivos.json'), encoding='utf8'))
takes = {}
for r in reg:
    tk = (r.get('meta') or {}).get('take')
    path = os.path.join(VIDEOS, r['arquivo'])
    if r.get('destino') != 'voz' or not tk or not os.path.exists(path): continue
    if tk['de'] not in takes or r['data'] > takes[tk['de']]['data']: takes[tk['de']] = {**r, 'path': path, 'video': tk.get('video', False)}

def decode(p):
    raw = subprocess.run([FF, '-loglevel', 'error', '-i', p, '-vn', '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.int16).astype(np.float32) / 32768

out, segs, t = [], [], 0.0
for fala in sorted(takes):
    tk = takes[fala]; x = decode(tk['path'])
    # speech bounds: 20 ms RMS above -38 dB of the take's loud part; skip the first 0.25 s (record-button click)
    hop = SR // 50; rms = np.sqrt(np.convolve(x ** 2, np.ones(hop) / hop, 'same'))[::hop]
    ref = np.percentile(rms, 95); on = np.nonzero(rms > ref * 10 ** (-38 / 20))[0]
    on = on[on * hop > .25 * SR]
    a = max(0, on[0] * hop - int(PAD * SR)); b = min(len(x), on[-1] * hop + int(PAD * SR))
    y = x[a:b]
    segs.append({'fala': fala, 'file': tk['nome'], 'video': tk['video'], 'src0': round(a / SR, 3), 't0': round(t, 3), 'dur': round(len(y) / SR, 3)})
    out += [y, np.zeros(int(GAP * SR), np.float32)]; t += len(y) / SR + GAP
    print(f"fala {fala + 1}: {tk['nome']}  {a / SR:5.2f}-{b / SR:5.2f} s -> narration {segs[-1]['t0']:6.2f} s")
    if tk['video']:
        d = os.path.join(ROOT, 'assets', 'cam', f'f{fala + 1}'); os.makedirs(d, exist_ok=True)
        for f in os.listdir(d): os.remove(os.path.join(d, f))
        subprocess.run([FF, '-loglevel', 'error', '-ss', f'{a / SR:.3f}', '-t', f'{len(y) / SR:.3f}', '-i', tk['path'],
                        '-vf', f'crop=405:720:{CROP_X}:0,scale=720:1280:flags=lanczos,fps=30', '-q:v', '3', os.path.join(d, 'c%04d.jpg')], check=True)
        segs[-1]['frames'] = len(os.listdir(d))
nar = np.concatenate(out)
nar = nar / (np.max(np.abs(nar)) or 1) * .9
os.makedirs(os.path.join(ROOT, 'voice'), exist_ok=True)
w = wave.open(os.path.join(ROOT, 'voice', 'narracao.wav'), 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((nar * 32767).astype(np.int16).tobytes()); w.close()
json.dump(segs, open(os.path.join(ROOT, 'voice', 'takes.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)

a16 = nar[::3].copy()   # 48k -> 16k (speech band is far below 8 kHz; good enough for alignment)
m = WhisperModel('small', device='cpu', compute_type='int8')
sg, info = m.transcribe(a16, language='pt', word_timestamps=True, vad_filter=False,
                        initial_prompt='Subway Surfers. engenharia reversa. JSON. hoverboard. 158 informações. 112 versões.')
words = []
for s in sg:
    print(f'{s.start:6.2f}-{s.end:6.2f}  {s.text.strip()}')
    words += [{'w': x.word.strip(), 't0': round(x.start, 3), 't1': round(x.end, 3)} for x in s.words]
json.dump({'duration': len(nar) / SR, 'words': words}, open(os.path.join(ROOT, 'voice', 'words.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print(f'{len(words)} words, {len(nar) / SR:.2f} s -> voice/words.json')
