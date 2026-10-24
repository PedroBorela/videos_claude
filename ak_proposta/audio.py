"""Trilha original do vídeo AK (20 s, 120 BPM, Ré menor), sincronizada com o roteiro de comp.html."""
import wave
import numpy as np

SR = 44100
D = 20.0
N = int(SR * D)
BEAT = 0.5
rng = np.random.default_rng(11)

music = np.zeros((N, 2))   # bus musical (recebe sidechain e filtro)
drums = np.zeros((N, 2))
sfx = np.zeros((N, 2))


def mtof(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def tt(d):
    return np.arange(int(SR * d)) / SR


def place(bus, sig, t0, pan=0.0, gain=1.0):
    i0 = int(round(t0 * SR))
    if i0 >= N or i0 < 0:
        return
    s = sig[: N - i0] * gain
    th = (np.clip(pan, -1, 1) + 1) * np.pi / 4
    bus[i0:i0 + len(s), 0] += s * np.cos(th)
    bus[i0:i0 + len(s), 1] += s * np.sin(th)


def lowpass(x, fc, order=4):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(X / np.sqrt(1 + (f / fc) ** order), len(x))


def highpass(x, fc, order=4):
    X = np.fft.rfft(x)
    f = np.maximum(np.fft.rfftfreq(len(x), 1 / SR), 1)
    return np.fft.irfft(X / np.sqrt(1 + (fc / f) ** order), len(x))


def bandpass(x, lo, hi):
    return highpass(lowpass(x, hi), lo)


def saw(f, t, n=10, det=0.0):
    s = np.zeros_like(t)
    for k in range(1, n + 1):
        if f * k > SR / 2.2:
            break
        s += np.sin(2 * np.pi * f * k * t * (1 + det)) / k
    return s * 0.6


# ---------- instrumentos ----------
def kick(big=1.0):
    t = tt(0.45)
    f = 45 + 95 * np.exp(-t * 28)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7)
    click = highpass(rng.standard_normal(len(t)), 3000) * np.exp(-t * 300) * 0.25
    return np.tanh((s + click) * 1.6 * big)


def clap():
    t = tt(0.3)
    env = np.zeros_like(t)
    for d in (0, 0.011, 0.022):
        env += (t >= d) * np.exp(-np.maximum(t - d, 0) * (60 if d < .02 else 18))
    return bandpass(rng.standard_normal(len(t)), 900, 5000) * env * 0.55


def hat(open_=False):
    t = tt(0.22 if open_ else 0.06)
    return highpass(rng.standard_normal(len(t)), 7000) * np.exp(-t * (16 if open_ else 70)) * 0.22


def bass(m, d):
    t = tt(d)
    f = mtof(m)
    s = lowpass(saw(f, t, 12) + 0.6 * np.sin(2 * np.pi * f * t), 900)
    env = np.minimum(1, t / 0.005) * np.exp(-t * 3.5)
    return s * env * 0.55


def pluck(m, d=0.35):
    t = tt(d)
    f = mtof(m)
    s = saw(f, t, 14) + saw(f, t, 14, det=0.004)
    s = lowpass(s, 2600) * np.exp(-t * 11) * np.minimum(1, t / 0.002)
    return s * 0.22


def pad(ms, d, att=0.4, rel=0.6, cut=1800):
    t = tt(d + rel)
    s = np.zeros_like(t)
    for m in ms:
        for det in (-0.006, 0.0, 0.006):
            s += saw(mtof(m), t, 8, det)
    s = lowpass(s, cut)
    env = np.minimum(1, t / att) * np.where(t < d, 1, np.exp(-(t - d) / rel * 4))
    return s * env * 0.05 / len(ms) * 3


def bell(m, d=1.8):
    t = tt(d)
    f = mtof(m)
    s = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-k * t) for r, a, k in [(1, 1, 2.5), (2, .4, 4), (3.01, .2, 6), (4.2, .1, 9)])
    return s * np.minimum(1, t / 0.003) * 0.3


def sub_hit(d=1.6, f0=55):
    t = tt(d)
    s = np.sin(2 * np.pi * np.cumsum(f0 + 60 * np.exp(-t * 18)) / SR) * np.exp(-t * 2.2)
    n = lowpass(rng.standard_normal(len(t)), 1800) * np.exp(-t * 9) * 0.5
    return np.tanh((s + n) * 1.4)


def riser(d):
    t = tt(d)
    n = rng.standard_normal(len(t))
    out = np.zeros_like(t)
    seg = int(SR * 0.05)
    for i in range(0, len(t), seg):  # filtro que abre aos poucos
        fc = 400 + 9000 * (i / len(t)) ** 2
        out[i:i + seg] = bandpass(n[i:i + seg + 0][: seg], fc * 0.5, fc * 1.5)[: len(out[i:i + seg])]
    sweep = np.sin(2 * np.pi * np.cumsum(200 + 1600 * (t / d) ** 2) / SR) * 0.15
    return (out * 0.5 + sweep) * (t / d) ** 2.2


def whoosh(d=0.7):
    t = tt(d)
    n = bandpass(rng.standard_normal(len(t)), 500, 7000)
    peak = d * 0.5
    env = np.exp(-((t - peak) / (d * 0.22)) ** 2)
    return n * env * 0.45


def ui_click():
    t = tt(0.12)
    a = highpass(rng.standard_normal(len(t)), 2500) * np.exp(-t * 900) * 0.6
    b = np.sin(2 * np.pi * 2200 * t) * np.exp(-t * 220) * 0.35
    rel = np.zeros_like(t)
    i = int(0.055 * SR)
    rel[i:] = (highpass(rng.standard_normal(len(t) - i), 3000) * np.exp(-t[: len(t) - i] * 1200) * 0.3)
    return a + b + rel


def tick(f=1800):
    t = tt(0.06)
    return np.sin(2 * np.pi * f * t) * np.exp(-t * 90) * 0.25


def pop():
    t = tt(0.08)
    return np.sin(2 * np.pi * np.cumsum(700 - 400 * t / 0.08) / SR) * np.exp(-t * 45) * 0.4


# ---------- harmonia (Ré menor) ----------
# compassos de 2 s a partir de 3.0: Dm  Bb  F  C  Dm  Bb  (C filtrado)  Dm ... final em Bb
CHORDS = {'Dm': (38, [62, 65, 69, 74]), 'Bb': (34, [58, 62, 65, 70]), 'F': (41, [60, 65, 69, 72]),
          'C': (36, [60, 64, 67, 72]), 'Gm': (43, [62, 67, 70, 74])}
PROG = [(3.0, 'Dm'), (5.0, 'Bb'), (7.0, 'F'), (9.0, 'C'), (11.0, 'Dm'), (13.0, 'Bb'), (15.0, 'Gm')]
ARP = [0, 1, 2, 3, 2, 1, 2, 3, 0, 2, 1, 3, 2, 3, 1, 2]

# ---------- GANCHO (0-3 s) ----------
place(music, pad([50, 57, 62, 65], 3.0, att=0.8, rel=0.4, cut=700), 0.0, gain=1.2)
for tw, big in [(0.0, 1.0), (1.0, .7), (1.5, .55), (2.0, .75), (2.5, .9)]:
    place(drums, sub_hit(1.2), tw, gain=0.55 * big)
    place(drums, kick(big), tw, gain=0.7)
place(drums, clap(), 2.5, gain=0.7)
for i in range(26):  # notificações chegando
    place(sfx, tick(2400 + (i % 5) * 180), 0.05 + i * 0.105, pan=np.sin(i * 1.7) * 0.8, gain=0.35)
for i in range(16):  # contador 0 -> 160
    place(sfx, tick(1400 + i * 40), i * 0.06, gain=0.18)
place(sfx, riser(1.2), 1.8, gain=0.6)
place(sfx, whoosh(0.8), 3.0 - 0.4, gain=0.8)

# ---------- GROOVE (3-17 s) ----------
kicks = []
for b in range(int((17.0 - 3.0) / BEAT)):
    tb = 3.0 + b * BEAT
    in_break = 14.0 <= tb < 15.5
    if not in_break or b % 2 == 0:
        place(drums, kick(), tb, gain=0.75 if not in_break else 0.4)
        kicks.append(tb)
    if b % 2 == 1 and not in_break:
        place(drums, clap(), tb, gain=0.55)
    place(drums, hat(open_=(not in_break)), tb + BEAT / 2, pan=0.3, gain=0.6)
    for s16 in (0.125, 0.375):
        place(drums, hat(), tb + s16, pan=-0.3, gain=0.35)

for i, (t0, name) in enumerate(PROG):
    root, tones = CHORDS[name]
    dur = 2.0
    place(music, pad(tones, dur, att=0.15, rel=0.3), t0, gain=1.0)
    for e in range(8):  # baixo em colcheias
        place(music, bass(root + (12 if e % 4 == 3 else 0), 0.24), t0 + e * 0.25, gain=0.9)
    for s in range(16):  # arpejo em semicolcheias
        m = tones[ARP[s]] + (12 if s >= 8 and i % 2 else 0)
        place(music, pluck(m), t0 + s * 0.125, pan=0.35 if s % 2 else -0.35, gain=0.9)

# sidechain no bus musical
env = np.ones(N)
tl = np.arange(N) / SR
for tk in kicks:
    m = tl >= tk
    env[m] = np.minimum(env[m], 1 - 0.55 * np.exp(-(tl[m] - tk) / 0.11))
music *= env[:, None]

# quebra da métrica (14.0-15.5): filtro fechando no bus musical
a, b = int(13.9 * SR), int(15.5 * SR)
for ch in range(2):
    seg = music[a:b, ch].copy()
    filt = lowpass(seg, 500)
    x = np.linspace(0, 1, b - a)
    mix = np.clip(x * 6, 0, 1)
    music[a:b, ch] = seg * (1 - mix) + filt * mix

# ---------- efeitos de interface ----------
for T in (6.0, 8.5, 11.5, 14.0):  # wipes
    place(sfx, whoosh(0.7), T - 0.35, pan=0, gain=0.9)
for tc in (7.0, 9.5, 10.0, 12.0):  # cliques reais do cursor
    place(sfx, ui_click(), tc - 0.02, pan=0.2, gain=1.0)
# montagem do dashboard
for i, ta in enumerate([3.3, 3.45, 3.6, 3.75, 3.875, 4.0, 4.125, 4.25, 4.375, 4.5, 4.625, 4.6, 4.75]):
    place(sfx, tick(1500 + i * 90), ta, pan=(i % 3 - 1) * 0.4, gain=0.5)
for i in range(5):  # chips da métrica
    place(sfx, pop(), 14.1 + i * 0.125, pan=(i - 2) * 0.35, gain=0.8)
place(sfx, riser(0.9), 14.6, gain=0.5)
place(drums, sub_hit(1.8), 15.5, gain=0.8)
place(drums, kick(1.2), 15.5, gain=0.8)
place(sfx, bell(86, 1.5), 15.5, gain=0.5)
place(sfx, riser(0.6), 16.4, gain=0.45)
place(sfx, whoosh(0.6), 16.75, gain=0.8)

# ---------- FINAL (17-20 s) ----------
place(drums, sub_hit(2.5, 46), 17.0, gain=0.9)
place(drums, kick(1.2), 17.0, gain=0.8)
place(music, pad([58, 62, 65, 69, 74], 2.2, att=0.02, rel=1.2, cut=3000), 17.0, gain=1.5)
place(music, bass(34, 2.5), 17.0, gain=0.9)
for i, m in enumerate([70, 74, 77, 81]):
    place(sfx, bell(m, 2.5), 17.0 + i * 0.03, pan=(i - 1.5) * 0.3, gain=0.45)
for tw in (17.55, 17.8):  # palavras do CTA
    place(sfx, pop(), tw, gain=0.5)
    place(drums, kick(0.6), tw, gain=0.3)
place(sfx, bell(86, 2.0), 18.3, gain=0.3)


# ---------- mixagem ----------
def reverb(x, seed, dur=1.8, decay=3.5):
    r = np.random.default_rng(seed)
    t = tt(dur)
    ir = lowpass(r.standard_normal(len(t)), 6000) * np.exp(-t * decay)
    ir /= np.sqrt(np.sum(ir ** 2))
    n = 1 << int(np.ceil(np.log2(len(x) + len(ir))))
    return np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(ir, n), n)[: len(x)]


wet = np.zeros_like(music)
for ch in range(2):
    wet[:, ch] = reverb(music[:, ch] + 0.5 * sfx[:, ch], 3 + ch)
mix = music * 1.0 + drums * 0.9 + sfx * 0.8 + wet * 0.22
mix = highpass(mix.T, 25).T if False else mix
peak = np.abs(mix).max()
mix = np.tanh(mix / peak * 1.25) * 0.9
fade = np.minimum(1, tl / 0.02) * np.clip((20.0 - tl) / 1.2, 0, 1)
mix *= fade[:, None]

data = (mix * 32767).astype(np.int16)
with wave.open('audio.wav', 'wb') as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(data.tobytes())
print('audio.wav', data.shape, 'pico', np.abs(mix).max().round(3))
