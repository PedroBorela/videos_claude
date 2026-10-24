"""Score + SFX + voice mix for the 'sua marca' reel. numpy/scipy, deterministic (seeded).

124 BPM showreel electronica in A minor (Am F C G). Bars are multiples of BAR from t = 0; the drop is bar 8.
  0-3.9    tech intro: 16th ticks, sub pulse, filtered pad
  3.9-12.3 kick + offbeat bass + clap creep in under a slowly opening filter
  12.3-15.3 the room empties (CRT off), then a riser and a snare roll; 15.3-15.48 is a gap
  15.48    DROP: kick, clap, hats, rolling 16th bass, sidechained stabs, arp
  21.36    tape stop on "parar", silence until 22.10
  31-34.8  lighter groove under the CTA, mini build, final hit on bar 19 (36.77), tail to the end
SFX are placed on the exact frames the picture uses. The voice (WhatsApp OGG, decoded to WAV) is cleaned,
compressed and laid on top with the music ducked under it. Writes audio/mix_raw.wav; render.mjs normalises to -14 LUFS.
"""
import os, wave
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

SR = 48000
HERE = os.path.dirname(os.path.abspath(__file__))
BPM = 124; BEAT = 60 / BPM; BAR = 4 * BEAT; S16 = BEAT / 4; S8 = BEAT / 2
DUR = 20 * BAR; VO_SHIFT = 0.10
N = int(SR * (DUR + 0.5))
rng = np.random.default_rng(124)
bus = {k: np.zeros((2, N)) for k in ('drums', 'bass', 'synth', 'sfx')}
send = np.zeros((2, N))
kicks = []


def add(name, t0, sig, g=1.0, pan=0.0, rev=0.0):
    i0 = int(round(t0 * SR))
    if i0 < 0: sig = sig[-i0:]; i0 = 0
    n = min(len(sig), N - i0)
    if n <= 0: return
    gl, gr = g * np.cos((pan + 1) * np.pi / 4), g * np.sin((pan + 1) * np.pi / 4)
    bus[name][0, i0:i0 + n] += sig[:n] * gl; bus[name][1, i0:i0 + n] += sig[:n] * gr
    if rev: send[0, i0:i0 + n] += sig[:n] * gl * rev; send[1, i0:i0 + n] += sig[:n] * gr * rev


tv = lambda d: np.arange(int(d * SR)) / SR
noise = lambda d: rng.standard_normal(int(d * SR))
hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)
filt = lambda x, kind, f, order=2: sosfilt(butter(order, f, btype=kind, fs=SR, output='sos'), x)
sat = lambda x, k=1.5: np.tanh(x * k) / np.tanh(k)


def saw(f, t, det=0.0):
    ph = (f * (1 + det)) * t
    return 2 * (ph - np.floor(ph + 0.5))


def sweep_lp(x, f0, f1):  # time-varying low-pass by crossfading 6 static filters (cheap, smooth enough)
    fs = np.geomspace(f0, f1, 6); w = np.linspace(0, 5, len(x)); out = np.zeros_like(x)
    for i, f in enumerate(fs):
        out += filt(x, 'lowpass', f) * np.clip(1 - np.abs(w - i), 0, 1)
    return out


# ---------------- drums ----------------
def kick(t0, g=1.0, lp=None):
    kicks.append(t0)
    t = tv(0.45); f = 48 + 150 * np.exp(-t * 35)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 6.5)
    click = filt(noise(0.45), 'highpass', 3000) * np.exp(-t * 500) * 0.4
    s = sat(body * 1.5 + click, 2.0)
    if lp: s = filt(s, 'lowpass', lp)
    add('drums', t0, s, g * 0.55)


def clap(t0, g=0.5):
    t = tv(0.5)
    env = sum(np.where(t >= d, np.exp(-(t - d) * (120 if d < .03 else 18)), 0) for d in (0, .011, .022, .034))
    add('drums', t0, filt(noise(0.5), 'bandpass', [900, 6000]) * env, g, 0.05, rev=0.3)


def hat(t0, g=0.08, open_=False, pan=0.25):
    d = 0.32 if open_ else 0.05; t = tv(d)
    add('drums', t0, filt(noise(d), 'highpass', 8000) * np.exp(-t * (9 if open_ else 90)), g, pan)


def snare(t0, g=0.35):
    t = tv(0.25)
    add('drums', t0, sat(np.sin(2 * np.pi * 200 * t) * np.exp(-t * 30) * .5 + filt(noise(0.25), 'bandpass', [1500, 9000]) * np.exp(-t * 22)), g, 0, rev=0.2)


# ---------------- tonal ----------------
CH = [(57, 60, 64), (53, 57, 60), (55, 60, 64), (55, 59, 62)]   # Am F C G
ROOT = [33, 29, 36, 31]


def bass_note(t0, m, d, g=0.3, cut=900):
    t = tv(d + 0.05); env = np.minimum(1, t * 400) * np.where(t < d, 1, np.exp(-(t - d) * 60))
    x = saw(hz(m), t) * .6 + saw(hz(m), t, .006) * .4 + np.sin(2 * np.pi * hz(m - 12) * t) * .7
    add('bass', t0, filt(sat(x, 1.6), 'lowpass', cut) * env, g)


def sub(t0, m, d, g=0.35):
    t = tv(d); env = np.minimum(1, t * 60) * np.minimum(1, (d - t) * 30)
    add('bass', t0, np.sin(2 * np.pi * hz(m) * t) * env, g)


def stab(t0, chord, d=0.22, g=0.11, cut=4200):
    t = tv(d + 0.3); env = np.minimum(1, t * 600) * np.where(t < d, np.exp(-t * 3), np.exp(-d * 3) * np.exp(-(t - d) * 18))
    x = sum(saw(hz(m + 12), t, dt) for m in chord for dt in (-.008, 0, .008))
    add('synth', t0, filt(x, 'lowpass', cut) * env, g, 0, rev=0.25)


def arp(t0, m, g=0.06, pan=0.0):
    t = tv(0.16); env = np.minimum(1, t * 900) * np.exp(-t * 26)
    x = np.sign(np.sin(2 * np.pi * hz(m) * t)) * .5 + np.sin(2 * np.pi * hz(m) * 2 * t) * .3
    add('synth', t0, filt(x, 'lowpass', 3500) * env, g, pan, rev=0.35)


def pad(t0, chord, d, g=0.05, cut=1200):
    t = tv(d); env = np.minimum(1, t * 3) * np.minimum(1, (d - t) * 4)
    x = sum(saw(hz(m), t, dt) for m in chord for dt in (-.006, .004, .011))
    add('synth', t0, filt(x, 'lowpass', cut) * env, g, 0, rev=0.5)


# ---------------- sfx ----------------
def whoosh(t0, d=0.45, g=0.22, up=True):
    t = tv(d); x = noise(d); env = np.sin(np.pi * t / d) ** 2
    y = sweep_lp(x, 400, 9000) if up else sweep_lp(x, 9000, 400)
    add('sfx', t0, filt(y, 'highpass', 200) * env, g, 0, rev=0.2)


def impact(t0, g=0.6):
    t = tv(2.0)
    boom = np.sin(2 * np.pi * np.cumsum(70 * np.exp(-t * 2) + 30) / SR) * np.exp(-t * 2.6)
    crack = filt(noise(2.0), 'lowpass', 5000) * np.exp(-t * 14)
    add('sfx', t0, sat(boom * 1.2 + crack * .5, 1.5), g, 0, rev=0.4)


def riser(t0, t1, g=0.22):
    d = t1 - t0; t = tv(d); k = t / d
    tone = np.sin(2 * np.pi * np.cumsum(200 + 1600 * k ** 2) / SR) * .25
    x = sweep_lp(noise(d), 300, 12000) + tone
    add('sfx', t0, x * k ** 2, g, 0, rev=0.3)


def tick(t0, g=0.05, f=5200):
    t = tv(0.03); add('sfx', t0, np.sin(2 * np.pi * f * t) * np.exp(-t * 240), g, 0.4)


def knife(t0, g=0.3):
    t = tv(0.25)
    sw = filt(noise(0.25), 'bandpass', [2500, 9000]) * np.exp(-t * 18)
    snick = np.sin(2 * np.pi * 3900 * t) * np.exp(-t * 60) * .5
    add('sfx', t0, sw + snick, g, -0.1, rev=0.1)


def stamp(t0, g=0.45):
    t = tv(0.3)
    thump = np.sin(2 * np.pi * np.cumsum(90 + 60 * np.exp(-t * 50)) / SR) * np.exp(-t * 20)
    slap = filt(noise(0.3), 'bandpass', [500, 3000]) * np.exp(-t * 45)
    add('sfx', t0, sat(thump + slap * .7), g)


def glitchburst(t0, d=0.22, g=0.22):
    t = tv(d); x = noise(d); x = np.round(x * 3) / 3
    hold = np.repeat(x[::40], 40)[:len(t)]
    chirp = np.sign(np.sin(2 * np.pi * np.cumsum(800 + 2400 * rng.random() * np.ones_like(t)) / SR)) * .3
    add('sfx', t0, filt(hold * .6 + chirp, 'bandpass', [300, 7000]) * np.exp(-t * 8), g, 0.2)


def ping(t0, g=0.18):
    for i, (f, dt) in enumerate(((1318.5, 0), (1760, .07))):
        t = tv(0.4); add('sfx', t0 + dt, np.sin(2 * np.pi * f * t) * np.exp(-t * 12) * (1 + .3 * np.sin(2 * np.pi * f * 2 * t)), g, 0.3 * (i * 2 - 1), rev=.2)


def typeclick(t0, g=0.12):
    t = tv(0.05); add('sfx', t0, filt(noise(0.05), 'bandpass', [2000, 7000]) * np.exp(-t * 160), g, 0.1)


def beep(t0, g=0.12, f=2000, d=0.12):
    t = tv(d); add('sfx', t0, np.sin(2 * np.pi * f * t) * np.minimum(1, (d - t) * 80), g)


def ding(t0, g=0.2, f=1567.98):
    t = tv(1.2); x = sum(np.sin(2 * np.pi * f * r * t) * a * np.exp(-t * dc) for r, a, dc in ((1, 1, 3), (2.76, .4, 6), (5.4, .2, 10)))
    add('sfx', t0, x, g, 0, rev=0.35)


def boing(t0, g=0.18):
    t = tv(0.35); add('sfx', t0, np.sin(2 * np.pi * np.cumsum(180 + 420 * t / .35) / SR) * np.exp(-t * 6), g)


def glide(t0, t1, g=0.07):
    d = t1 - t0; t = tv(d); f = hz(76) * (1 + 0.35 * t / d)
    add('sfx', t0, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / d), g, 0.3, rev=0.4)


def sparkle(t0, g=0.08):
    for i in range(5): tick(t0 + i * 0.035, g, 4000 + i * 900)


# ================= arrangement =================
bars = lambda a, b: range(a, b)
for b in bars(0, 20):
    t0 = b * BAR; ch = CH[b % 4]
    drop = 8 <= b < 16 or 19 <= b
    # 16th ticks through the intro (the feed), fading at the empty room
    if b < 6 or 13 <= b < 19:
        for s in range(16): hat(t0 + s * S16, 0.035 if s % 4 else 0.06)
    if b < 6: pad(t0, ch, BAR, 0.045, 900 + b * 250)
    if b < 6:
        for q in range(4): sub(t0 + q * BEAT, ROOT[b % 4], BEAT * .7, 0.22)
    if 2 <= b < 6:
        lp = 300 + (b - 2) * 450
        for q in range(4):
            if t0 + q * BEAT < 12.25: kick(t0 + q * BEAT, 0.8, lp)
        for q in range(4): bass_note(t0 + q * BEAT + S8, ROOT[b % 4] + 12, S8 * .8, 0.18, 300 + (b - 2) * 350)
    if 4 <= b < 6:
        for q in (1, 3): clap(t0 + q * BEAT, 0.3)
        for q in range(4): hat(t0 + q * BEAT + S8, 0.06, True)
    if 8 <= b < 16 or 16 <= b < 19:
        light = b >= 16
        for q in range(4): kick(t0 + q * BEAT)
        for q in (1, 3): clap(t0 + q * BEAT, 0.42)
        for q in range(4): hat(t0 + q * BEAT + S8, 0.09, True)
        for s in range(16): hat(t0 + s * S16, 0.04 if s % 2 else 0.06, pan=-0.2)
        for s in range(16):
            m = ROOT[b % 4] + (12 if s % 4 == 2 else 0)
            bass_note(t0 + s * S16, m, S16 * .85, 0.2, 700 if s % 4 else 1100)
        if not light:
            for s in (0, 3, 6, 10, 12): stab(t0 + s * S16, ch, 0.12 if s else 0.2)
            seq = [ch[0], ch[1], ch[2], ch[1] + 12, ch[2] + 12, ch[1] + 12, ch[2], ch[1]]
            for s in range(16): arp(t0 + s * S16, seq[s % 8] + 12, 0.045, 0.4 * np.sin(s))
        pad(t0, ch, BAR, 0.035, 1800)
    if b == 19:
        stab(t0, CH[0], 1.4, 0.16, 5000); pad(t0, CH[0], DUR - t0 + 0.4, 0.06, 1400); sub(t0, 33, 1.8, 0.4)

# the empty room (12.3 -> 15.3): heartbeat sub + riser + accelerating snare roll, gap, drop
for k, tt in enumerate((12.70, 13.55, 14.40)): sub(tt, 33, 0.25, 0.35); sub(tt + 0.18, 33, 0.2, 0.25)
riser(13.5, 15.3, 0.28)
tt = 13.548
while tt < 15.28:
    step = BEAT / 2 if tt < 14.5 else (BEAT / 4 if tt < 15.0 else BEAT / 8)
    snare(tt, 0.12 + 0.25 * (tt - 13.5) / 1.8); tt += step
for b, (a, z) in enumerate(((34.84, 36.70),)):
    riser(a, z, 0.2)
    tt = a
    while tt < z - .05:
        snare(tt, 0.08 + 0.2 * (tt - a) / (z - a)); tt += BEAT / 2 if tt < a + 1 else BEAT / 4

# ================= SFX on the picture =================
for s in (4.45, 6.40, 9.00, 17.42, 19.52, 23.30, 24.66, 27.06, 29.96, 33.20): whoosh(s - 0.2, 0.42, 0.16)
whoosh(22.0, 0.5, 0.2)                                          # brush wipe into the painted scene
for k in range(int(4.0 * 4.9)): tick(k / 4.9 + 0.05, 0.05, 4400)  # feed: one tick per post
glitchburst(4.1, 0.35, 0.2)
for i in range(5): tick(4.9 + i * S16, 0.12, 2600 + i * 300)  # stars
knife(5.95)
for k in range(6): stamp(6.40 + (k + 1) * S8, 0.18 + k * 0.03)  # clones multiply
for h in (9.14, 10.24, 11.28): glitchburst(h, 0.25, 0.17); stamp(h, 0.22)
t = tv(0.3); add('sfx', 12.0, np.sin(2 * np.pi * np.cumsum(1200 * np.exp(-t * 9) + 60) / SR) * np.exp(-t * 6), 0.15)  # CRT off
impact(15.484, 0.75)
for k in range(4): stab(15.484 + k * S8, CH[0], 0.1, 0.1)
ding(16.45, 0.12, 1046.5); sparkle(16.75, 0.1)
for i in range(7): typeclick(17.67 + i * S16, 0.18)             # poster bars
glide(18.2, 19.3)
impact(21.36, 0.45)
ding(22.80, 0.16)                                               # bulb
sparkle(23.05, 0.08)
for i in range(6): ping(23.32 + i * S16, 0.12)
beep(24.72, 0.1); beep(24.9, 0.1)
knife(25.6, 0.25); glitchburst(25.98, 0.35, 0.22)
ding(27.70, 0.12, 2093.0)
for i in range(3): beep(28.56 + i * 0.25, 0.05, 1500, 0.08)    # dish radar
for i in range(5): typeclick(30.56 + i * S16 * .8, 0.2)
whoosh(31.2, 0.3, 0.15)
for k in range(4): stamp(31.96 + k * BEAT, 0.2)
whoosh(33.32, 1.2, 0.22)
boing(36.45, 0.16); impact(36.774, 0.6)

# ================= mix =================
rv_t = tv(1.8); ir = filt(noise(1.8), 'lowpass', 6000) * np.exp(-rv_t * 3.2) * 0.05
for c in range(2): send[c] = fftconvolve(send[c], ir)[:N]

# sidechain pump on bass + synth
duck_k = np.ones(N); tt = np.arange(N) / SR
for k in kicks:
    if k < 15.4: continue
    i0 = int(k * SR); i1 = min(N, i0 + int(0.4 * SR)); x = (np.arange(i1 - i0)) / SR
    duck_k[i0:i1] = np.minimum(duck_k[i0:i1], 1 - 0.6 * np.exp(-x * 9))
music = bus['drums'] + (bus['bass'] + bus['synth']) * duck_k + send * 1.0

# tape stop on "parar" (21.36): the music slows to a halt over 0.3 s, then silence until 22.10
a, d = int(21.36 * SR), int(0.30 * SR)
pos = np.cumsum(np.linspace(1, 0, d)); src = a + pos
for c in range(2):
    seg_ = np.interp(src, np.arange(N), music[c])
    music[c, a:a + d] = seg_ * np.linspace(1, 0.3, d)
    music[c, a + d:int(22.10 * SR)] = 0
music[:, int(15.30 * SR):int(15.484 * SR)] *= 0.0                  # pre-drop gap

# voice
def read_wav(p):
    w = wave.open(p); n = w.getnframes(); ch = w.getnchannels(); x = np.frombuffer(w.readframes(n), np.int16).astype(np.float64) / 32768
    return x.reshape(-1, ch).T, w.getframerate()
vo, vsr = read_wav(os.path.join(HERE, 'narracao.wav'))
assert vsr == SR
vo = vo.mean(axis=0)
vo = filt(vo, 'highpass', 85, 4)
vo = vo + filt(vo, 'bandpass', [2500, 5000]) * 0.35              # presence
env = np.sqrt(np.maximum(filt(vo ** 2, 'lowpass', 12), 0))
gain = np.minimum(1, (0.06 / np.maximum(env, 1e-4)) ** 0.45)       # gentle compression above threshold
vo = vo * gain
vo = vo / (np.max(np.abs(vo)) + 1e-9) * 0.9
V = np.zeros(N); i0 = int(VO_SHIFT * SR); V[i0:i0 + len(vo)] = vo[:N - i0]
venv = np.sqrt(np.maximum(filt(V ** 2, 'lowpass', 6), 0)); vk = np.clip(venv / 0.012, 0, 1)
duck = 1 - 0.78 * filt(vk, 'lowpass', 3)                            # ~ -13 dB under the voice
mix = music * duck + bus['sfx'] * 0.8 * (1 - 0.45 * filt(vk, 'lowpass', 3)) + np.vstack([V, V]) * 1.9
def save(name, y):
    y = np.clip(y.T, -1, 1)
    with wave.open(os.path.join(HERE, name), 'w') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y * 32767).astype(np.int16).tobytes())
pk = np.max(np.abs(mix)) + 1e-9
save('stem_music.wav', (music * duck + bus['sfx'] * 0.8 * (1 - 0.45 * filt(vk, 'lowpass', 3))) / pk)
save('stem_drums.wav', bus['drums'] / (np.max(np.abs(bus['drums'])) + 1e-9))
save('stem_vo.wav', np.vstack([V, V]) * 1.9 / pk)
mix = mix[:, :int(DUR * SR)]
fade = int(0.25 * SR); mix[:, -fade:] *= np.linspace(1, 0, fade)
mix = sat(mix / (np.max(np.abs(mix)) + 1e-9) * 1.05, 1.1) * 0.89
out = np.clip(mix.T, -1, 1)
with wave.open(os.path.join(HERE, 'mix_raw.wav'), 'w') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())
print(f'mix_raw.wav {DUR:.2f}s, {len(kicks)} kicks')
