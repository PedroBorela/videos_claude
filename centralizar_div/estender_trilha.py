# Extends the user's 15 s track to ~21.8 s by repeating two 2-bar phrases on the measured grid:
# orig[0:B32] + orig[B16:B32] + orig[B32:end]. Splices sit 30 ms before a beat, 12 ms crossfade.
# python -I estender_trilha.py -> audio/trilha_longa.wav + beats.json (new length, kicks)
import json, wave, numpy as np
bt = json.load(open('beats.json'))
off, per = bt['offset'], bt['period']
B = lambda i: off + i * per
w = wave.open('audio/voz.wav'); sr = w.getframerate(); ch = w.getnchannels()
x = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, ch).astype(np.float32)
s = lambda t: int(round((t - 0.03) * sr))
parts = [x[:s(B(32))], x[s(B(16)):s(B(32))], x[s(B(32)):]]
xf = int(0.012 * sr); ramp = np.linspace(0, 1, xf)[:, None]
out = parts[0]
for p in parts[1:]:
    # crossfade: tail of out (extended by the original continuation) into head of p
    head = p[:xf] * ramp
    out = np.concatenate([out[:-xf], out[-xf:] * (1 - ramp) + head, p[xf:]])
o = wave.open('audio/trilha_longa.wav', 'wb'); o.setnchannels(ch); o.setsampwidth(2); o.setframerate(sr)
o.writeframes(np.clip(out, -32768, 32767).astype(np.int16).tobytes()); o.close()
dur = round(len(out) / sr, 3)
bt['dur'] = dur
bt['beats'] = [round(B(i), 4) for i in range(int((dur - off) / per) + 1)]
bt['kicks'] = [0, 5, 8, 13, 16, 21, 24, 29, 32, 37, 40, 45, 48]
bt['nota'] = 'trilha estendida: orig[0:B32] + orig[B16:B32] + orig[B32:]'
json.dump(bt, open('beats.json', 'w'), indent=1)
print('dur', dur, 'beats', len(bt['beats']))
