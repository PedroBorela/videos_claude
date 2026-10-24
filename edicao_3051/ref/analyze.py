# Music analysis of the reference mix (narration + licensed music): per-window tempo, key, brightness,
# energy, percussiveness. Pure numpy/scipy (librosa not available here).
import numpy as np
from scipy.io import wavfile
from scipy.signal import stft, medfilt

sr, x = wavfile.read('ref/ref.wav')
x = x.astype(np.float32).mean(1) / 32768
# downsample to 22050 by simple decimation after crude low-pass
from scipy.signal import resample_poly
x = resample_poly(x, 147, 320)  # 48000 -> 22050
sr = 22050
OFF = 1.42  # ref time = film time + OFF

f, t, Z = stft(x, sr, nperseg=4096, noverlap=4096 - 512)
M = np.abs(Z)
# harmonic/percussive split (median filtering)
H = medfilt(M, kernel_size=(1, 17)); Pm = medfilt(M, kernel_size=(17, 1))
harm = M * (H >= Pm); perc = M * (Pm > H)
# onset envelope from percussive part
logp = np.log1p(100 * perc)
flux = np.maximum(0, np.diff(logp, axis=1)).sum(0); flux = np.concatenate([[0], flux])
fr = sr / 512
# chroma from harmonic part (60 Hz – 2 kHz to dodge most of the voice's sibilance)
pc = np.zeros((12, M.shape[1]))
for i, fq in enumerate(f):
    if 55 < fq < 2000:
        midi = 69 + 12 * np.log2(fq / 440); pc[int(round(midi)) % 12] += harm[i] ** 2
KMAJ = np.array([6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88])
KMIN = np.array([6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17])
NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']
def key(ch):
    best = None
    for r in range(12):
        for prof, q in ((KMAJ, ''), (KMIN, 'm')):
            c = np.corrcoef(np.roll(prof, r), ch)[0, 1]
            if best is None or c > best[0]: best = (c, NAMES[r] + q)
    return best[1], best[0]
def tempo(env):
    env = env - env.mean()
    ac = np.correlate(env, env, 'full')[len(env) - 1:]
    lags = np.arange(len(ac)) / fr
    bpms = 60 / np.maximum(lags, 1e-9)
    ok = (bpms > 60) & (bpms < 160)
    i = np.argmax(ac * ok)
    return 60 / lags[i], ac[i] / (ac[0] + 1e-9)
cent = (f[:, None] * M).sum(0) / (M.sum(0) + 1e-9)
rms = np.sqrt((M ** 2).mean(0))
lowE = (M[(f > 30) & (f < 150)] ** 2).sum(0)
print('film_t  ref_t  tempo(conf)  key(r)   bright  energy  low  perc')
W, HOP = 6.0, 2.0
for s in np.arange(0, t[-1] - W + 0.01, HOP):
    m = (t >= s) & (t < s + W)
    bpm, conf = tempo(flux[m])
    k, kr = key(pc[:, m].sum(1))
    print(f'{s - OFF:6.1f} {s:6.1f}  {bpm:6.1f}({conf:.2f})  {k:4s}({kr:.2f})  {cent[m].mean():6.0f}  {20*np.log10(rms[m].mean()+1e-9):6.1f}  {10*np.log10(lowE[m].mean()+1e-12):5.1f}  {flux[m].mean():5.1f}')
print('global key', key(pc.sum(1)))
