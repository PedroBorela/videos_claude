"""API — o cardápio: original minimal-techno score, synthesized with numpy (no samples).
120 BPM, E minor, 20 bars of 2 s. One instrument enters per new "rule"; picture-locked to the same beat grid.
Run: $LIB/.venv/bin/python music.py  → out/music.wav + beats.json
"""
import os, sys, json
import numpy as np, soundfile as sf

LIB = os.environ['LIB']
sys.path.insert(0, os.path.join(LIB, 'core', 'audio'))
from sfx import SR, add, lp, hp, bp, limit

HERE = os.path.dirname(os.path.abspath(__file__))
BPM, BEAT, E8, E16, BAR = 120, .5, .25, .125, 2.0
DUR = 40.5; N = int(DUR * SR)
rng = np.random.default_rng(2026)
st = {k: np.zeros((N, 2)) for k in ['kick', 'hat', 'clap', 'bass', 'mar', 'perc']}
mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
tt = lambda d: np.arange(int(d * SR)) / SR

def kick(t, v=1.0):
    x = tt(.32); f = 48 + 110 * np.exp(-x / .028)
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x / .2) + hp(rng.standard_normal(len(x)), 3000) * np.exp(-x / .002) * .3
    add(st['kick'], y * v, t, .9)
def hat(t, v=1.0, open_=False):
    d = .18 if open_ else .05; x = tt(d)
    y = hp(rng.standard_normal(len(x)), 7500) * np.exp(-x / (.06 if open_ else .014))
    add(st['hat'], y * v, t, .32, pan=.25)
def clap(t, v=1.0):
    x = tt(.2); n = bp(rng.standard_normal(len(x)), 1100, 3200)
    env = np.exp(-x / .07) + sum(np.exp(-np.maximum(0, x - o) / .006) * (x >= o) for o in (0, .011, .023)) * .6
    add(st['clap'], n * env * v, t, .45, pan=-.1)
def shaker(t, v=1.0):
    x = tt(.06); y = bp(rng.standard_normal(len(x)), 5000, 11000) * np.minimum(1, x / .01) * np.exp(-x / .02)
    add(st['perc'], y * v, t, .16, pan=-.3)
def wood(t, v=1.0, f=1400):
    x = tt(.08); y = np.sin(2 * np.pi * f * x) * np.exp(-x / .018) + np.sin(2 * np.pi * f * 2.7 * x) * np.exp(-x / .008) * .4
    add(st['perc'], y * v, t, .3, pan=.35)
def bass(t, m, d, v=1.0):
    x = tt(d + .05); f = mtof(m)
    y = sum(np.sin(2 * np.pi * f * k * x) / k ** 1.3 for k in range(1, 7))
    y = lp(y, 900) * np.minimum(1, x / .004) * np.exp(-x / (d * .9)) * np.clip((d + .05 - x) / .03, 0, 1)
    add(st['bass'], y * v, t, .55)
def marimba(t, m, v=1.0, pan=0.0):
    x = tt(.9); f = mtof(m)
    y = np.sin(2 * np.pi * f * x) * np.exp(-x / .42) + .35 * np.sin(2 * np.pi * f * 3.93 * x) * np.exp(-x / .06) \
        + .12 * np.sin(2 * np.pi * f * 9.2 * x) * np.exp(-x / .02)
    y *= np.minimum(1, x / .002)
    add(st['mar'], y * v, t, .32, pan=pan)

CHORDS = [(40, [64, 67, 71]), (36, [60, 64, 67]), (43, [62, 67, 71]), (38, [62, 66, 69])]   # Em  C  G  D
PAT = [0, 1, 2, 1, 3, 1, 2, 1]

def bar(k, kick_=True, hats=True, bass_=True, mar=True, clap_=False, oct_=0, soft=1.0, shk=False, wb=False):
    t0 = k * BAR; root, tri = CHORDS[k % 4]
    tones = [tri[0], tri[2], tri[0] + 12, tri[1] + 12]
    for i in range(8):
        t = t0 + i * E8
        if t >= 39.5: return
        if kick_ and i % 2 == 0: kick(t, soft)
        if hats: hat(t, (.55 if i % 2 else .35) * soft, open_=clap_ and i % 2 == 1)
        if clap_ and i in (2, 6): clap(t, soft)
        if mar: marimba(t, tones[PAT[i]] + oct_, (.75 if i % 2 == 0 else .55) * soft, pan=(-.2 if i % 2 else .2))
        if shk: shaker(t, .8 * soft); shaker(t + E16, .5 * soft)
        if wb and i in (3, 6): wood(t, .8 * soft, 1400 if i == 3 else 1050)
    if bass_:
        for j in range(16):
            t = t0 + j * E16
            if t >= 39.5: break
            bass(t, root + (12 if j % 4 == 2 else 0), E16 * .8, (.9 if j % 4 == 0 else .6) * soft)

for k in range(20):
    t0 = k * BAR
    if t0 < 4:    bar(k, clap_=True, shk=True, wb=True)                      # the hook: full band from beat 0
    elif t0 < 8:  bar(k, bass_=False, shk=True)                              # kick + marimba + shaker (the lot)
    elif t0 < 13: bar(k, wb=True)                                            # + bass + woodblock (the restaurant)
    elif t0 < 20: bar(k, soft=.8)                                            # lighter under the question
    elif t0 < 22: pass                                                       # handled below (silence before 21°)
    elif t0 < 28: bar(k, clap_=True, shk=True)                               # full band (the three apps)
    elif t0 < 30: bar(k, clap_=True, oct_=12, shk=True, wb=True)             # the wall: an octave up
    elif t0 < 32: bar(k, clap_=True, oct_=12, shk=True, wb=True)
    elif t0 < 34: bar(k, kick_=False, hats=False, clap_=False)               # definition: marimba + bass only
    else:         bar(k, shk=True)                                           # back to the pulse, hard stop at 39.5
# bar 10 (20–22): half a bar of pulse, then near-silence 20.5–21.5 (one tick), the band returns on 21.5
for i in range(2): kick(20 + i * BEAT, .8); hat(20 + i * BEAT, .4)
hat(21.0, .5)
for i in range(1): kick(21.5, 1.0); hat(21.5, .5); hat(21.75, .45)
for j in range(4): bass(21.5 + j * E16, 40 + (12 if j == 2 else 0), E16 * .8, .9)
marimba(21.5, 76, .9); marimba(21.75, 79, .7)
# the 32–34 bar starts on ink: drop everything for its first beat (the push lands)
for k in ('mar', 'bass'):
    s, e = int(31.75 * SR), int(32.0 * SR); st[k][s:e] *= np.linspace(1, 0, e - s)[:, None] ** 2

mix = st['kick'] + st['hat'] + st['clap'] + st['bass'] + st['mar'] + st['perc']
mix[int(39.5 * SR):] *= 0                                                    # hard stop
mix = np.stack([limit(mix[:, c], .9) for c in range(2)], 1)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'music.wav'), mix.astype(np.float32), SR, subtype='FLOAT')
beats = [round(i * BEAT, 3) for i in range(int(40 / BEAT) + 1)]
json.dump({'bpm': BPM, 'beat': BEAT, 'bar': BAR, 'beats': beats, 'stop': 39.5}, open(os.path.join(HERE, 'beats.json'), 'w'))
def db(x): return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)
lo = lp(mix[:, 0], 120); print('music rms %.1f dB, <120 Hz %.1f dB' % (db(mix), db(lo)))
