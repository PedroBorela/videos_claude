"""Sintetiza a trilha do vídeo (34 s): ambiente, fogos sincronizados e a melodia de Parabéns."""
import wave
import numpy as np

SR = 44100
D = 34.0
N = int(SR * D)
rng = np.random.default_rng(7)
L = np.zeros(N)
R = np.zeros(N)


def mtof(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def tt(d):
    return np.arange(int(SR * d)) / SR


def place(sig, t0, pan=0.0, gain=1.0):
    i0 = int(round(t0 * SR))
    if i0 >= N:
        return
    s = sig[: N - i0] * gain
    th = (pan + 1) * np.pi / 4
    L[i0:i0 + len(s)] += s * np.cos(th)
    R[i0:i0 + len(s)] += s * np.sin(th)


def lowpass(x, fc):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(X / np.sqrt(1 + (f / fc) ** 4), len(x))


def highpass(x, fc):
    X = np.fft.rfft(x)
    f = np.maximum(np.fft.rfftfreq(len(x), 1 / SR), 1)
    return np.fft.irfft(X / np.sqrt(1 + (fc / f) ** 4), len(x))


def bell(f, d=2.5, decay=1.0):
    t = tt(d)
    s = np.zeros_like(t)
    for r, a, k in [(1, 1, 1.2), (2, .5, 2.2), (3, .22, 3.4), (4.17, .12, 5), (5.43, .07, 7), (8.0, .03, 9)]:
        s += a * np.sin(2 * np.pi * f * r * t) * np.exp(-k * decay * t)
    return s * np.minimum(1, t / 0.004) * 0.5


def soft(f, d, att=0.02, rel=0.15):
    t = tt(d + rel)
    s = np.sin(2 * np.pi * f * t) + 0.25 * np.sin(4 * np.pi * f * t) + 0.08 * np.sin(6 * np.pi * f * t)
    e = np.minimum(1, t / att) * np.where(t < d, 1, np.exp(-(t - d) / rel * 3))
    return s * e * 0.4


def pad(midis, d, att=0.8, rel=1.4, amp=0.06):
    t = tt(d + rel)
    s = np.zeros_like(t)
    for m in midis:
        f = mtof(m)
        for det in (0.997, 1.0, 1.003):
            ph = rng.uniform(0, 6.28)
            s += np.sin(2 * np.pi * f * det * t + ph) + 0.3 * np.sin(4 * np.pi * f * det * t + ph) + 0.1 * np.sin(6 * np.pi * f * det * t + ph)
    e = np.minimum(1, t / att) * np.where(t < d, 1, np.exp(-(t - d) / rel * 4))
    return s * e * (1 + 0.08 * np.sin(2 * np.pi * 0.25 * t)) * amp / len(midis)


def boom(d=2.0):
    t = tt(d)
    body = lowpass(rng.standard_normal(len(t)), 450) * np.exp(-t * 4) * 0.9
    thump = np.sin(2 * np.pi * (60 * t - 10 * t * t)) * np.exp(-t * 6) * 0.8
    c = np.zeros(len(t))
    idx = rng.integers(int(.25 * SR), int(1.6 * SR), 70)
    c[idx] = rng.uniform(.3, 1, 70) * rng.choice([-1, 1], 70)
    crackle = highpass(np.convolve(c, np.exp(-np.arange(200) / 25))[: len(t)], 2500) * np.exp(-t * 1.2) * 0.5
    return body + thump + crackle


def whoosh(d=0.9):
    t = tt(d)
    n = highpass(lowpass(rng.standard_normal(len(t)), 3500), 700)
    e = np.sin(np.pi * t / d) ** 2 * (t / d)
    whistle = np.sin(2 * np.pi * np.cumsum(900 + 1100 * t / d) / SR) * 0.06
    return (n * 0.25 + whistle) * e


def pop():
    t = tt(0.35)
    n = highpass(rng.standard_normal(len(t)), 1500) * np.exp(-t * 30)
    p = np.sin(2 * np.pi * np.cumsum(420 - 300 * t / 0.35) / SR) * np.exp(-t * 25)
    return n * 0.7 + p * 0.5


def swell(d):
    t = tt(d)
    return highpass(rng.standard_normal(len(t)), 4000) * (t / d) ** 3 * 0.25


def shimmer(d=3.0):
    t = tt(d)
    return highpass(rng.standard_normal(len(t)), 6000) * np.exp(-t * 1.5) * 0.18


# ---------- intro (0 - 4.2) ----------
place(pad([48, 55, 64, 71, 74], 4.4, att=3.0, amp=0.08), 0.0)
for i, tm in enumerate(np.arange(0.4, 3.9, 0.45)):
    place(bell(mtof(rng.choice([84, 86, 88, 91, 93, 96]))), tm, pan=rng.uniform(-.7, .7), gain=0.10)

# foguetes e estouros (mesmos tempos do index.html)
FIREWORKS = [(4.2, 0, 1.0), (4.75, -.6, .5), (5.05, .6, .5),
             (20.1, -.6, .35), (21.6, .6, .35), (22.35, 0, .35), (23.1, -.5, .35), (24.6, .5, .35), (25.35, -.7, .35), (26.1, .7, .35),
             (27.6, -.6, .35), (29.1, .6, .35), (30.6, 0, .6), (30.75, .5, .35)]
for tx, pan, g in FIREWORKS:
    place(whoosh(), tx - 0.9, pan=pan, gain=g * 0.8)
    place(boom(), tx, pan=pan, gain=g)
for tp in (4.4, 20.1, 30.6):
    place(pop(), tp, pan=-.7, gain=.5)
    place(pop(), tp + 0.03, pan=.7, gain=.5)
place(shimmer(), 4.2, gain=1.0)
place(shimmer(), 30.6, gain=1.2)

# acorde de impacto na revelação do nome
for m in [60, 64, 67, 72, 76]:
    place(bell(mtof(m), 3.0), 4.2, gain=0.22)

# ---------- progressão (4.2 - 19.6) ----------
CH = [[48, 60, 64, 67], [43, 59, 62, 67], [45, 57, 60, 64], [40, 55, 59, 64], [41, 57, 60, 65], [43, 55, 59, 62, 65]]
cd = (19.6 - 4.2) / len(CH)
for k, ch in enumerate(CH):
    t0 = 4.2 + k * cd
    place(pad(ch, cd, att=.5, amp=.075), t0)
    place(soft(mtof(ch[0]), cd * 0.9, rel=.4), t0, gain=0.55)
    tones = sorted(set(m % 12 for m in ch[1:4]))
    arp = [72 + tones[0], 72 + tones[1 % len(tones)], 72 + tones[2 % len(tones)], 84 + tones[0]]
    pattern = [0, 1, 2, 3, 2, 1, 2, 3]
    for j, pi in enumerate(pattern):
        ta = t0 + j * cd / 8
        if ta < 6.8:
            continue
        place(bell(mtof(arp[pi]), 1.5), ta, pan=.3 if j % 2 else -.3, gain=.06 if ta < 10.2 else .09)

# marcos da trajetória
for tn, m in zip([11.428, 13.276, 15.124, 16.972], [81, 83, 84, 86]):
    place(bell(mtof(m), 3.0), tn, gain=.24)
    place(bell(mtof(m + 12), 2.0), tn, gain=.05)
    place(pop(), tn, gain=.15)

place(swell(1.2), 18.4, gain=1.0)

# ---------- Parabéns (19.6 - 32.1), 0.5 s por tempo ----------
B0, BEAT = 19.6, 0.5
MELODY = [(67, .75), (67, .25), (69, 1), (67, 1), (72, 1), (71, 2),
          (67, .75), (67, .25), (69, 1), (67, 1), (74, 1), (72, 2),
          (67, .75), (67, .25), (79, 1), (76, 1), (72, 1), (71, 1), (69, 1),
          (77, .75), (77, .25), (76, 1), (72, 1), (74, 1), (72, 3)]
b = 0.0
for m, d in MELODY:
    tm = B0 + b * BEAT
    place(bell(mtof(m), 2.5), tm, gain=.32)
    place(soft(mtof(m), d * BEAT * 0.92, att=.03, rel=.25), tm, gain=.2)
    place(bell(mtof(m + 12), 1.5), tm, gain=.05)
    b += d

C, G7, C7, F = [36, 52, 55, 60, 64], [31, 50, 53, 55, 59], [36, 52, 55, 58, 64], [41, 53, 57, 60, 65]
# compassos 3/4 (tempo 1 = cabeça do compasso)
MEASURES = [(1, C), (4, G7), (7, G7), (10, C), (13, C7), (16, F), (19, C), (22, C)]
place(soft(mtof(43), .45), B0, gain=.45)
for start, ch in MEASURES:
    tm = B0 + start * BEAT
    last = start == 22
    place(soft(mtof(ch[0]), (3 if last else .9) * BEAT * 1.6, rel=.6 if last else .2), tm, gain=.5)
    place(pad(ch[1:], 3 * BEAT + (1.2 if last else 0), att=.15, amp=.05), tm)
    if not last:
        for beat in (1, 2):
            chord = G7 if (start == 19 and beat == 2) else ch
            for m in chord[1:4]:
                place(soft(mtof(m), .28, rel=.1), tm + beat * BEAT, gain=.05)

# ---------- mixagem ----------
def reverb(x, seed):
    r = np.random.default_rng(seed)
    t = tt(2.2)
    ir = lowpass(r.standard_normal(len(t)), 5000) * np.exp(-t * 3.2)
    ir /= np.sqrt(np.sum(ir ** 2))
    n = 1 << int(np.ceil(np.log2(len(x) + len(ir))))
    y = np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(ir, n), n)[: len(x)]
    return y


Lw, Rw = reverb(L, 1), reverb(R, 2)
mixL, mixR = L + 0.28 * Lw, R + 0.28 * Rw
peak = max(np.abs(mixL).max(), np.abs(mixR).max())
mixL, mixR = mixL / peak * 1.1, mixR / peak * 1.1
mixL, mixR = np.tanh(mixL) * 0.85, np.tanh(mixR) * 0.85
t = np.arange(N) / SR
fade = np.minimum(1, t / 0.3) * np.clip((34.0 - t) / 1.0, 0, 1)
mixL *= fade
mixR *= fade

data = (np.stack([mixL, mixR], axis=1) * 32767).astype(np.int16)
with wave.open('audio.wav', 'wb') as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(data.tobytes())
print('audio.wav ok', data.shape)
