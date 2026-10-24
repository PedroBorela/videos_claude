"""Objective comparison of re-recorded lines: speech length (energy), level, peak/clipping, noise floor, brightness vs the main take."""
import sys, json, subprocess, numpy as np
FF = sys.argv[1]; SR = 48000; HOP = 480
def dec(f, extra=[]):
    p = subprocess.run([FF, '-v', 'error', *extra, '-i', f, '-af', 'highpass=f=70', '-ar', str(SR), '-ac', '1', '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(p.stdout, np.float32).copy()
def stats(a):
    n = len(a) // HOP; r = np.sqrt(np.mean(a[:n * HOP].reshape(n, HOP) ** 2, 1)); db = 20 * np.log10(r + 1e-9)
    thr = max(np.percentile(db, 95) - 28, np.percentile(db, 10) + 12); sp = db > thr; idx = np.flatnonzero(sp)
    s0, s1 = idx[0] * HOP / SR, (idx[-1] + 1) * HOP / SR
    seg = a[int(s0 * SR):int(s1 * SR)]
    spec = np.abs(np.fft.rfft(seg * np.hanning(len(seg)))); f = np.fft.rfftfreq(len(seg), 1 / SR)
    return dict(fala=round(s1 - s0, 2), fala_110=round((s1 - s0) / 1.1, 2), nivel_db=round(float(np.mean(db[sp])), 1),
                pico_db=round(float(20 * np.log10(np.abs(a).max() + 1e-9)), 1), clip=int(np.sum(np.abs(a) > .985)),
                ruido_db=round(float(np.percentile(db, 10)), 1), sinal_ruido=round(float(np.mean(db[sp]) - np.percentile(db, 10)), 1),
                brilho_hz=int(np.sum(f * spec) / np.sum(spec)))
ref = dec(sys.argv[2], ['-ss', '6.6', '-t', '5'])   # main take around the replaced line
print('take principal', stats(ref))
for f in sys.argv[3:]: print(f.split('/')[-1], stats(dec(f)))
