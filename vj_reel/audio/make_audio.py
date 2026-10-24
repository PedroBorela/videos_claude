"""Score for the VJ follow reel. numpy + scipy, deterministic (seeded). 134 BPM, F minor (Fm · Db · Ab · Eb).

Story in sound: the first half sits "underwater" (the reference's double low-pass at 1.3 kHz + bass + short echo):
kick on every look, sustained 808, muffled pad. "até funcionar." builds a snare roll and opens the filter; on the
drop ("a IA não faz por você.") everything opens: claps, hats, a bright pluck arpeggio. Every new line of text gets
a slam; "código. design. IA." get stabs; the end resolves on Ab with a down-lifter.
Reads audio/plan.json (written by render.mjs from the page). Writes audio/track_raw.wav.
"""
import json, os, wave
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

SR = 48000
HERE = os.path.dirname(os.path.abspath(__file__))
P = json.load(open(os.path.join(HERE, 'plan.json'), encoding='utf8'))
BEAT, BEATS, DUR, DROP = P['BEAT'], P['BEATS'], P['DUR'], P['DROP']
N = int(SR * (DUR + 2))
rng = np.random.default_rng(7)
B = lambda b: b * BEAT
tv = lambda d: np.arange(int(d * SR)) / SR
noise = lambda d: rng.standard_normal(int(d * SR))
hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)
def filt(x, kind, f, order=2): return sosfilt(butter(order, f, btype=kind, fs=SR, output='sos'), x)
def sat(x, k=1.5): return np.tanh(x * k) / np.tanh(k)

bus = {k: np.zeros((2, N)) for k in ('kick', 'drums', 'sub', 'music', 'fx')}
send = np.zeros((2, N)); kicks = []
def add(name, t0, sig, g=1.0, pan=0.0, rev=0.0):
    i0 = int(round(t0 * SR))
    if i0 < 0: sig = sig[-i0:]; i0 = 0
    n = min(len(sig), N - i0)
    if n <= 0: return
    gl, gr = g * np.cos((pan + 1) * np.pi / 4), g * np.sin((pan + 1) * np.pi / 4)
    bus[name][0, i0:i0 + n] += sig[:n] * gl; bus[name][1, i0:i0 + n] += sig[:n] * gr
    if rev: send[0, i0:i0 + n] += sig[:n] * gl * rev; send[1, i0:i0 + n] += sig[:n] * gr * rev

# ---------------- voices ----------------
def kick(t0, g=1.0):
    kicks.append(t0); t = tv(0.45); f = 48 + 150 * np.exp(-t * 35)
    add('kick', t0, sat(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 8) * 1.4 + filt(noise(0.45), 'highpass', 3000) * np.exp(-t * 500) * 0.3, 1.8), g)
def clap(t0, g=0.45):
    t = tv(0.35); env = sum(np.where(t >= d, np.exp(-(t - d) * 90), 0) for d in (0, 0.01, 0.021)) + 0.4 * np.exp(-t * 14)
    add('drums', t0, filt(noise(0.35), 'bandpass', [900, 5000]) * env, g, 0.0, rev=0.4)
def snare(t0, g=0.35):
    t = tv(0.2); add('drums', t0, filt(noise(0.2), 'bandpass', [1500, 7000]) * np.exp(-t * 25) + np.sin(2 * np.pi * 200 * t) * np.exp(-t * 35) * 0.5, g, -0.1, rev=0.3)
def hat(t0, g=0.08, open_=False):
    d = 0.25 if open_ else 0.045; t = tv(d); add('drums', t0, filt(noise(d), 'highpass', 8000) * np.exp(-t * (12 if open_ else 90)), g, 0.3)
def sub(t0, m, dur, g=0.5, glide_from=None):
    t = tv(dur); f0 = hz(glide_from) if glide_from else hz(m); f = hz(m) + (f0 - hz(m)) * np.exp(-t * 18)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR); s = sat(s * 1.3 + 0.2 * np.sin(2 * 2 * np.pi * np.cumsum(f) / SR), 1.2)
    add('sub', t0, s * np.minimum(1, t * 300) * np.minimum(1, (dur - t) * 50), g)
def pad(t0, notes, dur, g=0.05):
    t = tv(dur); s = np.zeros_like(t)
    for m in notes:
        for det in (-0.006, 0.006):
            ph = (t * hz(m) * (1 + det)) % 1; s += 2 * ph - 1
    s = filt(s, 'lowpass', 2400) * np.minimum(1, t * 3) * np.minimum(1, (dur - t) * 6)
    add('music', t0, s, g, 0.0, rev=0.6)
def pluck(t0, m, g=0.07, pan=0.0):
    t = tv(0.4); f = hz(m)
    s = (np.sin(2 * np.pi * f * t + 2.2 * np.exp(-t * 18) * np.sin(2 * np.pi * 2 * f * t))) * np.exp(-t * 9)
    add('music', t0, s * np.minimum(1, t * 600), g, pan, rev=0.35)
def stab(t0, notes, g=0.07):
    t = tv(0.5); s = np.zeros_like(t)
    for m in notes:
        ph = (t * hz(m)) % 1; s += (2 * ph - 1)
    add('music', t0, filt(s, 'lowpass', 3500) * np.exp(-t * 7) * np.minimum(1, t * 400), g, 0.0, rev=0.4)
def slam(t0, g=0.3):
    t = tv(0.35); s = np.sin(2 * np.pi * np.cumsum(90 * np.exp(-t * 10) + 40) / SR) * np.exp(-t * 9) + filt(noise(0.35), 'bandpass', [400, 3000]) * np.exp(-t * 25) * 0.6
    add('fx', t0, s, g, 0.0, rev=0.2)
def riser(t0, t1, g=0.25):
    d = t1 - t0; t = tv(d); u = t / d; n = noise(d); out = np.zeros_like(n)
    for k in range(8):
        seg = (u >= k / 8) & (u < (k + 1) / 8); out[seg] = filt(n, 'bandpass', [300 + k * 600, 900 + k * 1400])[seg]
    add('fx', t0, out * u ** 2 * 2, g, 0.0, rev=0.3)
def impact(t0, g=0.6):
    kick(t0, 1.2); t = tv(1.6)
    add('fx', t0, filt(noise(1.6), 'highpass', 2500) * np.exp(-t * 3) * 0.5 + np.sin(2 * np.pi * np.cumsum(60 * np.exp(-t * 2) + 28) / SR) * np.exp(-t * 2.2), g, 0, rev=0.5)
def downlifter(t0, d, g=0.18):
    t = tv(d); u = t / d; n = noise(d); out = np.zeros_like(n)
    for k in range(6):
        seg = (u >= k / 6) & (u < (k + 1) / 6); out[seg] = filt(n, 'bandpass', [3000 - k * 420, 6000 - k * 800])[seg]
    add('fx', t0, out * (1 - u) * 1.6, g, 0, rev=0.4)

# ---------------- arrangement ----------------
CH = [([53, 56, 60, 65], 29), ([49, 53, 56, 61], 25), ([48, 51, 56, 60], 32), ([51, 55, 58, 63], 27)]   # Fm Db Ab Eb (+ sub roots)
ARP = [0, 2, 1, 3, 2, 1, 3, 2]
for bar in range(BEATS // 4):
    b0 = bar * 4; chord, root = CH[bar % 4]; post = b0 >= DROP - 1
    pad(B(b0), chord, 4 * BEAT + 0.05, 0.045 if post else 0.06)
    sub(B(b0), root, 2.6 * BEAT, 0.5, glide_from=CH[(bar - 1) % 4][1] if bar else None)
    sub(B(b0 + 2.75), root + (7 if bar % 2 else 0), 1.2 * BEAT, 0.42)
for b in range(BEATS):
    kick(B(b), 0.95 if b % 4 == 0 else 0.85)
    if b >= DROP:
        if b % 2 == 1: clap(B(b))
        hat(B(b + 0.5), 0.1, open_=(b % 4 == 3))
        if b >= 31: hat(B(b + 0.25), 0.045); hat(B(b + 0.75), 0.045)
        chord = CH[(b // 4) % 4][0]
        for k in range(4): pluck(B(b + k * 0.25), chord[ARP[(b * 4 + k) % 8]] + 12, 0.06, -0.3 if k % 2 else 0.3)
# build: snare roll + riser into the drop
for k, s in enumerate(np.arange(DROP - 4, DROP, 0.25)):
    snare(B(s), 0.12 + 0.3 * k / 16)
for s in np.arange(DROP - 2, DROP, 0.125): snare(B(s), 0.2)
riser(B(DROP - 4), B(DROP))
impact(B(DROP))
# word slams on every new line of text; stabs on código / design / IA
for ph in P['PHRASES']:
    for line in ph['lines']:
        slam(B(line[1]), 0.26 if line[1] < DROP else 0.32)
for b in (39, 41, 43): stab(B(b), [m + 12 for m in CH[(b // 4) % 4][0]], 0.08)
impact(B(49), 0.35)
# ending: resolve on Ab, down-lifter over the last two beats
pad(B(56), [56, 60, 63, 68], 4 * BEAT, 0.06)
downlifter(B(BEATS - 2.5), 2.5 * BEAT)

# ---------------- mix ----------------
duck = np.ones(N)
for kt in kicks:
    i0 = int(kt * SR); n = int(0.25 * SR); seg = 1 - 0.55 * np.exp(-np.arange(n) / SR / 0.08); j = min(N, i0 + n)
    duck[i0:j] = np.minimum(duck[i0:j], seg[: j - i0])
ir_t = tv(1.6)
irs = [filt(rng.standard_normal(len(ir_t)), 'lowpass', 7000) * np.exp(-ir_t * 3.8) * 0.03 for _ in range(2)]
rev = np.stack([fftconvolve(send[c], irs[c])[:N] for c in range(2)])
mix = bus['kick'] * 0.75 + bus['drums'] + bus['sub'] * 0.8 + (bus['music'] * 1.3 + rev) * duck + bus['fx']

# "underwater" before the drop: double low-pass at 1.3 kHz + short echo; the cutoff opens over the build
d0, d1 = int(B(DROP - 4) * SR), int(B(DROP) * SR)
wet = mix.copy()
for c in range(2):
    x = mix[c]
    muff = filt(filt(x, 'lowpass', 1300), 'lowpass', 1300)
    echo = np.zeros_like(muff); k = int(0.06 * SR); echo[k:] = muff[:-k] * 0.25
    muff = muff + echo
    # build: crossfade through a rising cutoff (8 slices)
    out = x.copy(); out[:d0] = muff[:d0]
    for s in range(8):
        a, b = d0 + (d1 - d0) * s // 8, d0 + (d1 - d0) * (s + 1) // 8
        out[a:b] = filt(x, 'lowpass', min(18000, 1300 * (1.42 ** (s + 1))))[a:b]
    wet[c] = out
mix = filt(wet, 'highpass', 30)
mix = sat(mix * 1.1, 1.2)[:, : int(DUR * SR)]
fade = int(0.04 * SR); mix[:, -fade:] *= np.linspace(1, 0, fade)
mix *= 0.89 / max(1e-9, np.abs(mix).max())
with wave.open(os.path.join(HERE, 'track_raw.wav'), 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix.T * 32767).astype('<i2').tobytes())
print(f'audio: {DUR:.2f}s, drop at {B(DROP):.2f}s -> audio/track_raw.wav')
