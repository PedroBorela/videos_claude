"""Score + SFX for the skill reel. numpy + scipy, deterministic (seeded).

90 BPM lo-fi boom-bap in D dorian. 4-bar loop: Dm9 · G13 · Cmaj9 · Am9 on an FM Rhodes, syncopated sub bass,
kick on 1, 3 and the "and" of 4, clap+snare on 2 and 4, 16th hats with 56% swing, vinyl crackle at -32 dB.
A whistled hook plays over the title, the payoff and the CTA. Breakdown (filtered keys, no snare/hats) while the
SKILL.md is on screen; snare fill back in; drums out on the brand bar into a sustained chord and a sub drop.
SFX come from audio/cues.json (written by render.mjs from the GSAP master timeline), so every hit lands on its frame.
Writes audio/track_raw.wav; render.mjs measures the beat grid and normalises to -14 LUFS.
"""
import json, os, wave
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

SR = 48000
HERE = os.path.dirname(os.path.abspath(__file__))
spec = json.load(open(os.path.join(HERE, 'cues.json'), encoding='utf8'))
BPM, DUR, CUES = spec['bpm'], spec['dur'], spec['cues']
BEAT = 60 / BPM
BAR = 4 * BEAT
N = int(SR * (DUR + 3))
rng = np.random.default_rng(1337)

# buses: drums, keys, bass, lead, sfx (+ reverb send)
bus = {k: np.zeros((2, N)) for k in ('drums', 'keys', 'bass', 'lead', 'sfx')}
send = np.zeros((2, N))
kicks = []


def add(name, t0, sig, g=1.0, pan=0.0, rev=0.0):
    i0 = int(round(t0 * SR))
    if i0 < 0:
        sig = sig[-i0:]; i0 = 0
    n = min(len(sig), N - i0)
    if n <= 0:
        return
    gl, gr = g * np.cos((pan + 1) * np.pi / 4), g * np.sin((pan + 1) * np.pi / 4)
    b = bus[name]
    b[0, i0:i0 + n] += sig[:n] * gl; b[1, i0:i0 + n] += sig[:n] * gr
    if rev:
        send[0, i0:i0 + n] += sig[:n] * gl * rev; send[1, i0:i0 + n] += sig[:n] * gr * rev


tv = lambda d: np.arange(int(d * SR)) / SR
noise = lambda d: rng.standard_normal(int(d * SR))
hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)


def filt(x, kind, f, order=2):
    return sosfilt(butter(order, f, btype=kind, fs=SR, output='sos'), x)


def sat(x, k=1.5):
    return np.tanh(x * k) / np.tanh(k)


# ---------------- instruments ----------------
def kick(t0, g=1.0):
    kicks.append(t0)
    t = tv(0.5); f = 46 + 130 * np.exp(-t * 32)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7)
    click = filt(noise(0.5), 'highpass', 2500) * np.exp(-t * 400) * 0.35
    add('drums', t0, sat(body * 1.4 + click, 1.8), g * 0.5)


def snare(t0, g=0.6):
    t = tv(0.4)
    body = np.sin(2 * np.pi * np.cumsum(180 + 40 * np.exp(-t * 40)) / SR) * np.exp(-t * 22)
    n = filt(noise(0.4), 'bandpass', [1200, 8000]) * np.exp(-t * 16)
    clap = sum(np.where(t >= d, np.exp(-(t - d) * 110), 0) for d in (0, 0.012, 0.024)) * filt(noise(0.4), 'bandpass', [900, 4000])
    add('drums', t0, sat(body * 0.6 + n * 0.55 + clap * 0.45), g, -0.05, rev=0.35)


def hat(t0, g=0.1, open_=False):
    d = 0.3 if open_ else 0.06; t = tv(d)
    add('drums', t0, filt(noise(d), 'highpass', 7500) * np.exp(-t * (11 if open_ else 75)), g, 0.3)


def rhodes(t0, midis, dur, g=0.06, bright=1.0):
    t = tv(dur + 0.6); out = np.zeros_like(t)
    env = np.minimum(1, t * 300) * np.exp(-t * 1.6) * np.where(t < dur, 1, np.exp(-(t - dur) * 12))
    for m in midis:
        f = hz(m) * (1 + 0.0015 * rng.standard_normal())
        idx = bright * (1.2 * np.exp(-t * 6) + 0.25)
        tine = np.sin(2 * np.pi * f * t + idx * np.sin(2 * np.pi * f * t)) + 0.15 * np.sin(2 * np.pi * 14 * f * t) * np.exp(-t * 40)
        out += tine
    out *= env * (1 + 0.12 * np.sin(2 * np.pi * 4.6 * t))           # tremolo
    add('keys', t0, out, g, 0.0, rev=0.5)


def bass(t0, m, dur, g=0.3):
    t = tv(dur); f = hz(m)
    s = np.sin(2 * np.pi * f * t) + 0.5 * np.sin(4 * np.pi * f * t) + 0.2 * np.sin(6 * np.pi * f * t) + 0.12 * filt(2 * ((t * f) % 1) - 1, 'lowpass', 400)
    env = np.minimum(1, t * 200) * np.minimum(1, (dur - t) * 60) * (0.75 + 0.25 * np.exp(-t * 6))
    add('bass', t0, sat(s * env, 1.3), g)


def whistle(t0, m, dur, g=0.16):
    t = tv(dur + 0.25); f = hz(m) * (1 + 0.006 * np.sin(2 * np.pi * 5.5 * t) * np.minimum(1, t * 3))
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.08 * filt(noise(dur + 0.25), 'bandpass', [hz(m) * 0.9, hz(m) * 1.3])
    env = np.minimum(1, t * 25) * np.where(t < dur, 1, np.exp(-(t - dur) * 14))
    add('lead', t0, s * env, g, 0.2, rev=0.6)


# ---------------- harmony / arrangement ----------------
CHORDS = [  # voicings (MIDI), bass root
    ([53, 57, 60, 64, 69], 38),   # Dm9
    ([53, 57, 59, 64, 67], 43),   # G13 (F A B E G)
    ([52, 55, 59, 62, 67], 36),   # Cmaj9
    ([55, 60, 64, 67, 71], 45),   # Am9 (G C E G B)
]
BARS = int(np.ceil(DUR / BAR))
BREAK = (3, 4)          # bars 3–4: SKILL.md explanation
HOOK = (1, 13, 15)      # two-bar whistle phrases: title, payoff, CTA→brand
BRAND = 16              # drums out

for b in range(BARS):
    t0 = b * BAR
    chord, root = CHORDS[b % 4]
    brk = b in BREAK
    if b < BRAND:
        for pos in (0, 2, 3.5):
            if brk and pos == 3.5: continue
            kick(t0 + pos * BEAT, (0.95 if pos == 0 else 0.8) * (0.75 if brk else 1))
        if not brk:
            for pos in (1, 3): snare(t0 + pos * BEAT)
            for s in range(16):
                swing = (0.56 - 0.5) * 2 * (BEAT / 4) if s % 2 else 0
                vel = [0.13, 0.05, 0.09, 0.06][s % 4] * (1 + 0.15 * rng.standard_normal())
                hat(t0 + s * BEAT / 4 + swing, vel, open_=(s == 14))
        if b == BREAK[1]:                                # fill back in
            for k, s in enumerate((2.5, 3, 3.25, 3.5, 3.75)): snare(t0 + s * BEAT, 0.2 + k * 0.08)
        # keys: hit on 1, anticipation on the "and" of 2
        rhodes(t0, chord, BEAT * 1.6, 0.075 if brk else 0.085, 0.7 if brk else 1)
        rhodes(t0 + 2.5 * BEAT, chord[1:], BEAT * 1.2, 0.065 if brk else 0.07, 0.7 if brk else 1)
        # bass: syncopated root / fifth / octave
        for pos, iv, d in ((0, 0, 1.3), (1.5, 0, 0.45), (2.75, 7, 0.6), (3.5, 12, 0.4)):
            if brk and pos > 0: continue
            bass(t0 + pos * BEAT, root + iv, d * BEAT)
    else:
        # brand bar: one sustained Dm9 bloom + sub drop, keys ring out
        rhodes(t0, CHORDS[0][0] + [74], BAR + 1.2, 0.075, 1.2)
        bass(t0, 38, BAR, 0.45)

# whistled hook (D dorian): A C D F | E D C A — two bars, phrased on the hook bars
MEL = [(0, 69, 0.75), (1, 72, 0.5), (1.5, 74, 1.0), (2.75, 77, 1.0), (4, 76, 0.75), (5, 74, 0.5), (5.5, 72, 1.0), (6.75, 69, 1.1)]
for b in HOOK:
    for pos, m, d in MEL:
        whistle(b * BAR + pos * BEAT, m, d * BEAT)

# vinyl crackle bed (-32 dB)
crk = np.zeros(N); idx = rng.integers(0, N, int(DUR * 30)); crk[idx] = rng.standard_normal(len(idx))
crk = filt(crk, 'highpass', 1800) * 2 + filt(rng.standard_normal(N), 'highpass', 4000) * 0.02
bus['sfx'][0] += crk * 10 ** (-32 / 20) * 2; bus['sfx'][1] += np.roll(crk, 211) * 10 ** (-32 / 20) * 2


# ---------------- SFX from the timeline ----------------
def sfx(t0, sig, g, pan=0.0, rev=0.1): add('sfx', t0, sig, g, pan, rev)


def rip(t0):
    t = tv(0.2); n = filt(noise(0.2), 'bandpass', [1500, 7000]); grit = (rng.random(len(t)) < 0.05) * rng.standard_normal(len(t)) * 2
    sfx(t0, (n + grit) * np.exp(-t * 14) * np.minimum(1, t * 400), 0.16, -0.2)


def slap(t0):
    t = tv(0.18); sfx(t0, filt(noise(0.18), 'bandpass', [200, 3000]) * np.exp(-t * 30) + np.sin(2 * np.pi * 110 * t) * np.exp(-t * 25), 0.28)


def stamp(t0):
    t = tv(0.09); sfx(t0, filt(noise(0.09), 'bandpass', [300, 2500]) * np.exp(-t * 60) + np.sin(2 * np.pi * 150 * t) * np.exp(-t * 40) * 0.6, 0.12, 0.1)


def pop(t0, g=0.13):
    t = tv(0.12); sfx(t0, np.sin(2 * np.pi * np.cumsum(500 + 900 * np.exp(-t * 40)) / SR) * np.exp(-t * 30), g, 0.2)


def marker_sfx(t0, d):
    t = tv(d); s = filt(noise(d), 'bandpass', [2500, 8000]) * (0.5 + 0.5 * np.sin(2 * np.pi * 22 * t))
    sfx(t0, s * np.minimum(1, t * 40) * np.minimum(1, (d - t) * 40), 0.07, 0.3)


def key(t0):
    t = tv(0.03); sfx(t0, (filt(noise(0.03), 'bandpass', [2000, 7000]) + np.sin(2 * np.pi * (2400 + rng.random() * 600) * t) * 0.3) * np.exp(-t * 160), 0.06, rng.random() * 0.4 - 0.2, 0)


def shutter_rev(t0):
    d = 0.4; t = tv(d); sfx(t0 - d, filt(noise(d), 'highpass', 5000) * (t / d) ** 2.5, 0.16)
    for k, dd in enumerate((0, 0.035)):
        tt = tv(0.03); sfx(t0 + dd, filt(noise(0.03), 'bandpass', [1500, 9000]) * np.exp(-tt * 200), 0.28 - k * 0.08)


def whoosh(t0, d=0.3, g=0.22):
    t = tv(d); u = t / d; env = np.sin(np.pi * u) ** 2
    n = noise(d); out = np.zeros_like(n)
    for k in range(6):                                               # stepped sweep: 6 band slices
        seg = (u >= k / 6) & (u < (k + 1) / 6)
        out[seg] = filt(n, 'bandpass', [500 + k * 700, 1500 + k * 1300])[seg]
    sfx(t0 - 0.05, out * env * 2.2, g, -0.4, 0.2)


def impact(t0, g=0.4):
    kick(t0, g); t = tv(0.6); sfx(t0, filt(noise(0.6), 'highpass', 3000) * np.exp(-t * 7), g * 0.2, 0, 0.4)


def chime(t0):
    t = tv(0.5)
    for m, dt in ((86, 0), (93, 0.07)): sfx(t0 + dt, np.sin(2 * np.pi * hz(m) * t) * np.exp(-t * 8), 0.045, 0.2, 0.3)


def ui_tick(t0):
    for k in range(5): pop(t0 + k * 0.05, 0.05)


def squeak(t0):
    d = 0.3; t = tv(d); f = 900 + 600 * (t / d) + 40 * np.sin(2 * np.pi * 28 * t)
    sfx(t0, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / d) ** 2, 0.045)


def drop(t0):
    d = 2.6; t = tv(d); f = 70 * np.exp(-t * 1.2) + 30
    sfx(t0, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.0), 0.55, 0, 0)
    whoosh(t0 - 0.1, 0.5, 0.12)


for c in CUES:
    t, k = c['t'], c['type']
    if k == 'rip': rip(t)
    elif k == 'slap': slap(t)
    elif k == 'stamp': stamp(t)
    elif k == 'pop': pop(t)
    elif k == 'marker': marker_sfx(t, c.get('dur', 0.35))
    elif k == 'key': key(t)
    elif k == 'typeburst':
        for j in range(int(c.get('n', 4))): key(t + j * 0.017)
    elif k == 'invert': shutter_rev(t)
    elif k == 'flash': whoosh(t, 0.18, 0.14)
    elif k == 'whoosh': whoosh(t, 0.32)
    elif k == 'split': impact(t + 6 / 60, 0.45); whoosh(t, 0.15)
    elif k == 'punch': impact(t, 0.3)
    elif k == 'ok': chime(t)
    elif k == 'ui': ui_tick(t)
    elif k == 'click': pop(t, 0.12); pop(t + 0.03, 0.08)
    elif k == 'send': pop(t); pop(t + 0.06)
    elif k == 'squeak': squeak(t)
    elif k == 'drop': drop(t)

# ---------------- mix ----------------
# sidechain: keys, bass and lead duck under every kick
duck = np.ones(N)
for kt in kicks:
    i0 = int(kt * SR); n = int(0.28 * SR); seg = 1 - 0.5 * np.exp(-np.arange(n) / SR / 0.09)
    j = min(N, i0 + n); duck[i0:j] = np.minimum(duck[i0:j], seg[: j - i0])
# reverb: decorrelated noise IRs, 1.9 s
ir_t = tv(1.9)
irs = [filt(rng.standard_normal(len(ir_t)), 'lowpass', 6000) * np.exp(-ir_t * 3.4) * 0.03 for _ in range(2)]
rev = np.stack([fftconvolve(send[c], irs[c])[:N] for c in range(2)])
keys = filt(bus['keys'], 'lowpass', 5200)
# breakdown: keys further filtered while the SKILL.md is on screen
b0, b1 = int(BREAK[0] * BAR * SR), int((BREAK[1] + 1) * BAR * SR)
keys[:, b0:b1] = filt(keys[:, b0:b1], 'lowpass', 1100)
drums = sat(filt(bus['drums'], 'lowpass', 11000), 1.2)
mix = drums + (keys * 1.7 + bus['bass'] + bus['lead'] * 1.3) * duck + bus['sfx'] * 1.2 + rev * 1.2
mix = filt(mix, 'highpass', 40)
mix = sat(mix * 1.1, 1.2)[:, : int(DUR * SR)]
mix *= 0.89 / max(1e-9, np.abs(mix).max())
out = os.path.join(HERE, 'track_raw.wav')
with wave.open(out, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((mix.T * 32767).astype('<i2').tobytes())
print(f'audio: {len(CUES)} cues, {DUR:.2f}s -> audio/track_raw.wav')
