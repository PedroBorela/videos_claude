"""Find the individual effects inside a showcase reel's audio by splitting on silence.

    python -I sfx_lib/segment.py sfx_lib/ref/<id>/reel_audio.wav out.png [--gap 0.04] [--floor -55]

Prints one line per segment (start, end, features) and writes a grid of per-segment spectrograms
so each one can be looked at and named. Features: attack (s to peak), centroid, band split
low<150 / mid / high>2k, tonal peak (strongest narrow bin vs median), pulse rate (envelope periodicity).
"""
import sys, wave, argparse
import numpy as np
from scipy.signal import stft
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt


def read(path):
    w = wave.open(path)
    x = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, w.getnchannels()).astype(np.float64) / 32768
    return x, w.getframerate()


def segments(x, sr, gap=0.04, floor=-55, min_len=0.06):
    hop = int(0.005 * sr)
    env = np.array([np.abs(x[i:i + hop]).max() for i in range(0, len(x) - hop, hop)])
    on = 20 * np.log10(env + 1e-9) > floor
    segs, i, n = [], 0, len(on)
    while i < n:
        if not on[i]:
            i += 1; continue
        j = i
        while j < n:
            if on[j]:
                j += 1; continue
            k = j
            while k < n and not on[k]:
                k += 1
            if (k - j) * hop / sr >= gap or k == n:
                break
            j = k
        if (j - i) * hop / sr >= min_len:
            segs.append((i * hop / sr, j * hop / sr))
        i = j
    return segs


def features(c, sr):
    m = c.mean(1)
    a = np.abs(m)
    attack = a.argmax() / sr
    spec = np.abs(np.fft.rfft(m * np.hanning(len(m))))
    f = np.fft.rfftfreq(len(m), 1 / sr)
    p = spec ** 2
    tot = p.sum() + 1e-12
    low, high = p[f < 150].sum() / tot, p[f > 2000].sum() / tot
    cen = (f * p).sum() / tot
    band = (f > 200) & (f < 8000)
    tonal = 20 * np.log10(spec[band].max() / (np.median(spec[band]) + 1e-12))
    tone_hz = f[band][spec[band].argmax()]
    hop = int(0.005 * sr)
    env = np.array([a[i:i + hop].max() for i in range(0, len(a) - hop, hop)])
    pulse = 0.0
    if len(env) > 40:
        e = env - env.mean()
        ac = np.correlate(e, e, 'full')[len(e) - 1:]
        ac /= ac[0] + 1e-12
        lo, hi = int(0.04 / 0.005), min(len(ac) - 1, int(0.5 / 0.005))
        if hi > lo:
            k = lo + ac[lo:hi].argmax()
            if ac[k] > 0.35:
                pulse = 1 / (k * 0.005)
    return dict(dur=len(m) / sr, attack=attack, cen=cen, low=low, high=high, tonal=tonal, tone_hz=tone_hz, pulse=pulse)


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('wav'); ap.add_argument('png')
    ap.add_argument('--gap', type=float, default=0.04); ap.add_argument('--floor', type=float, default=-55)
    a = ap.parse_args()
    x, sr = read(a.wav)
    segs = segments(x, sr, a.gap, a.floor)
    cols = 6
    rows = max(1, int(np.ceil(len(segs) / cols)))
    fig, ax = plt.subplots(rows, cols, figsize=(cols * 3.2, rows * 2.6), squeeze=False)
    for k, (t0, t1) in enumerate(segs):
        c = x[int(t0 * sr):int(t1 * sr)]
        ft = features(c, sr)
        print(f'{k:2d} {t0:6.3f}-{t1:6.3f} dur {ft["dur"]:.2f} atk {ft["attack"]:.2f} cen {ft["cen"]:5.0f} '
              f'low {ft["low"]:.2f} high {ft["high"]:.2f} tonal {ft["tonal"]:4.1f}dB@{ft["tone_hz"]:5.0f} pulse {ft["pulse"]:4.1f}Hz')
        f, t, Z = stft(c.mean(1), sr, nperseg=1024, noverlap=896)
        S = 20 * np.log10(np.abs(Z) + 1e-7)
        g = ax[k // cols][k % cols]
        g.pcolormesh(t, f, S, shading='auto', cmap='magma', vmin=S.max() - 80)
        g.set_yscale('symlog', linthresh=200); g.set_ylim(30, sr / 2)
        g.set_title(f'#{k}  {t0:.2f}s  {ft["dur"]:.2f}s', fontsize=9)
        g.tick_params(labelsize=6)
    for k in range(len(segs), rows * cols):
        ax[k // cols][k % cols].axis('off')
    plt.tight_layout(); plt.savefig(a.png, dpi=60)
