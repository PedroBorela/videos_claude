# Measures the beat grid of the supplied track -> beats.json (python -I medir_beats.py)
import wave, numpy as np, json
w = wave.open('audio/voz16k.wav'); a = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32)/32768
sr = 16000; n = 1024; hop = 80; fps = sr/hop
win = np.hanning(n)
S = np.array([np.abs(np.fft.rfft(a[i:i+n]*win)) for i in range(0, len(a)-n, hop)])
f = np.fft.rfftfreq(n, 1/sr)
flux = np.maximum(0, np.diff(np.log1p(S*10), axis=0))
full = flux.sum(1); low = flux[:, f < 180].sum(1)
z = lambda x: (x-x.mean())/(x.std()+1e-9)
def score(per, off, x):
    ts = off + np.arange(0, 80)*per/2
    idx = ((ts + n/2/sr) * fps).astype(int); idx = idx[(idx>0)&(idx<len(x))]
    return x[idx].mean()
best = (-9,0,0)
xf = np.convolve(z(full), np.ones(3)/3, 'same')
for per in np.arange(0.415, 0.436, 0.0002):
    for off in np.arange(0.0, per, 0.002):
        s = score(per, off, xf)
        if s > best[0]: best = (s, per, off)
s, per, off = best
# beat 0 = the first kick (low band) on the grid
kick = [(z(low)[int(((off+k*per/2)+n/2/sr)*fps)], k) for k in range(0, 8)]
print('grid', per, off, 'score', round(s,2), 'low by halfbeat', [(k, round(v,2)) for v,k in kick])
k0 = max(kick)[1]
o0 = off + k0*per/2
o0 -= int(o0/per)*per  # earliest beat >= 0 on the same phase
beats = [round(o0 + i*per, 4) for i in range(int((15.0-o0)/per)+1)]
kicks = []
for i, t in enumerate(beats):
    j = int((t+n/2/sr)*fps)
    if j < len(low) and z(low)[max(0,j-3):j+4].max() > 2: kicks.append(i)
json.dump({'bpm': round(60/per, 2), 'period': round(per, 5), 'offset': round(o0, 4), 'beats': beats, 'kicks': kicks, 'dur': 15.0}, open('beats.json', 'w'), indent=1)
print('bpm', 60/per, 'offset', o0, 'kicks', kicks)
