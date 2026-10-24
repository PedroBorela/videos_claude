# make_audio.py: the whole soundtrack in code. An analog-synth score at 100 BPM (saw/square oscillators, a resonant
# low-pass, sub bass, noise hats, gated-reverb snare, long reverb on pads), procedural terminal foley placed on the
# picture's events (events.json), Pedro's narration (voice/narracao.wav) and the mix: music ducked ~8 dB under the voice,
# a digital zero after the "kill". Writes audio/score.wav (music stem, for the beat check) and audio/mix_raw.wav.
#   python -I audio/make_audio.py
import json, os, wave
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 48000
E = json.load(open(os.path.join(ROOT, 'events.json'), encoding='utf8'))
TM = json.load(open(os.path.join(ROOT, 'timing.json'), encoding='utf8'))
C, EV, DUR = E['CUES'], E['EV'], E['DUR']
BEAT = 60 / 100; E8 = BEAT / 2
N = int((DUR + 1.5) * SR)
rng = np.random.default_rng(7)

def T(n): return np.arange(n) / SR
def env(n, a=.002, d=.2, curve=1.0):
    t = T(n); e = np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d) ** curve; return e
def lp(x, f, o=2): return sosfilt(butter(o, min(f, SR / 2 - 100) / (SR / 2), 'low', output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f / (SR / 2), 'high', output='sos'), x)
def bp(x, f0, f1, o=2): return sosfilt(butter(o, [f0 / (SR / 2), min(f1, SR / 2 - 100) / (SR / 2)], 'band', output='sos'), x)
def saw(f, n, ph=0):     # PolyBLEP-free but band-limited enough after the ladder-ish low-pass
    t = T(n); return 2 * ((f * t + ph) % 1) - 1
def sq(f, n, pw=.5): t = T(n); return np.where((f * t) % 1 < pw, 1.0, -1.0)
def sine(f, n): return np.sin(2 * np.pi * f * T(n)) if np.isscalar(f) else np.sin(2 * np.pi * np.cumsum(f) / SR)
def noise(n): return rng.standard_normal(n)
def mtof(m): return 440 * 2 ** ((m - 69) / 12)
def add(buf, s, t, g=1.0):
    i = int(round(t * SR))
    if i >= len(buf) or i + len(s) <= 0: return
    if i < 0: s = s[-i:]; i = 0
    j = min(len(buf), i + len(s)); buf[i:j] += g * s[:j - i]
def ladder(x, cut, res=.3):
    # a resonant low-pass whose cutoff may move (cut: scalar or per-sample), 2 cascaded state-variable filters
    n = len(x); y = np.zeros(n); cut = np.broadcast_to(np.asarray(cut, float), (n,))
    lo1 = bd1 = lo2 = bd2 = 0.0; q = 1 - res * .9
    for i in range(n):
        f = 2 * np.sin(np.pi * min(cut[i], 9000) / SR)
        lo1 += f * bd1; hi = x[i] - lo1 - q * bd1; bd1 += f * hi
        lo2 += f * bd2; hi2 = lo1 - lo2 - q * bd2; bd2 += f * hi2
        y[i] = lo2
    return y
IR_PAD = noise(int(2.6 * SR)) * np.exp(-T(int(2.6 * SR)) / .7); IR_PAD = lp(IR_PAD, 5000) / np.sqrt(np.sum(IR_PAD ** 2))
IR_GATE = noise(int(.32 * SR)) * (T(int(.32 * SR)) < .26); IR_GATE = lp(IR_GATE, 6000) / np.sqrt(np.sum(IR_GATE ** 2))
def verb(x, ir, wet): return x + wet * fftconvolve(x, ir)[:len(x)]

# ---------------- the score ----------------
mus = np.zeros(N); kick_st = np.zeros(N)
def sect(t):
    if t < C['A0']: return 'hook'
    if t < C['D0']: return 'title'
    if t < C['B0']: return 'find'
    if t < C['name']: return 'room'
    if t < C['P0']: return 'rule'
    if t < C['S0']: return 'play'
    if t < C['C0']: return 'sheet'
    if t < C['off0']: return 'end'
    return 'off'
ROOT_N = 38   # D2
ARP = [50, 53, 57, 60, 62, 60, 57, 53]   # D minor arpeggio (D3 F3 A3 C4 D4 ...)
def kick(t, g=1.0):
    n = int(.35 * SR); f = 120 * np.exp(-T(n) / .045) + 42
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, .001, .16)
    s += .3 * hp(noise(n), 2000) * env(n, .0005, .004)
    add(mus, s, t, .9 * g); add(kick_st, s, t, 1)
def hat(t, g=1.0): n = int(.06 * SR); add(mus, hp(noise(n), 7000) * env(n, .0005, .018), t, .12 * g)
def snare(t, g=1.0):
    n = int(.25 * SR); s = bp(noise(n), 900, 6000) * env(n, .001, .07) + .4 * sine(190, n) * env(n, .001, .05)
    add(mus, verb(np.concatenate([s, np.zeros(int(.3 * SR))]), IR_GATE, .9), t, .35 * g)
def bassnote(t, m, dur, g=1.0, cut=500):
    n = int(dur * SR); f = mtof(m)
    s = .6 * sq(f, n, .5) + .5 * saw(f * 1.003, n)
    s = ladder(s, cut * (.4 + .6 * env(n, .003, .12)) + 120, .45) * env(n, .004, dur * .7)
    s += .5 * sine(f, n) * env(n, .004, dur * .8) + .15 * sine(2 * f, n) * env(n, .004, dur * .5)
    add(mus, s, t, .32 * g)
def arpnote(t, m, dur, g=1.0, cut=2400):
    n = int(dur * SR); f = mtof(m)
    s = saw(f, n) + .7 * saw(f * 1.006, n, .3) + .4 * sq(f / 2, n, .3)
    s = ladder(s, cut * (.25 + .75 * env(n, .002, .09)) + 200, .55) * env(n, .003, dur * .5)
    add(mus, s, t, .085 * g)
def pad(t0, t1, notes, g=1.0, cut=1400):
    n = int((t1 - t0) * SR); s = np.zeros(n)
    for m in notes:
        f = mtof(m) * (1 + .0012 * np.sin(2 * np.pi * .23 * T(n)))           # slow tape wow
        s += saw(f[0], n) * .5 + saw(f[0] * 1.004, n, .4) * .5
    a = np.minimum(1, T(n) / .8) * np.minimum(1, (T(n)[::-1]) / .9)
    s = lp(s, cut) * a / len(notes)
    add(mus, verb(np.concatenate([s, np.zeros(int(2.6 * SR))]), IR_PAD, 1.4), t0, .22 * g)
def drone(t0, t1, m, g=1.0):
    n = int((t1 - t0) * SR); f = mtof(m)
    s = (saw(f, n) + saw(f * 1.5, n) * .4 + sine(f / 2, n)) * np.minimum(1, T(n) / .6) * np.minimum(1, T(n)[::-1] / .3)
    add(mus, lp(s, 500), t0, .14 * g)

k = 0
while k * E8 < DUR:
    t = k * E8; s = sect(t); beat = k % 2 == 0; bar_pos = (k // 2) % 4
    if s == 'hook':
        if beat: kick(t, .8)
        if t > .3: arpnote(t, ARP[k % 8], E8 * .9, .7 + .3 * min(1, t / 3), 1200 + 600 * min(1, t / 3))
        if t >= C['TD'] - .3 and t < C['TD'] + 1.2: hat(t)
    elif s == 'title':
        if beat and bar_pos == 0: kick(t, .7)
        if k % 2 == 0: arpnote(t, ARP[(k // 2) % 8] + 12, E8, .45, 1600)
    elif s == 'find':
        sub = 0 if t < C['G0'] else 1 if t < C['M0'] else 2
        if beat: kick(t, .85)
        hat(t, .8 if beat else .5)
        if bar_pos in (1, 3) and beat: snare(t, .6)
        bassnote(t, ROOT_N + [0, 0, 3, 0, 5, 0, 3, 7][k % 8] * (1 if sub else 0) + (12 if k % 2 else 0), E8 * .85, .9, 380 + 300 * sub)
        if sub >= 1: arpnote(t, ARP[k % 8] + (0 if sub == 1 else 2), E8 * .8, .6 + .2 * sub, 1600 + 900 * sub)
    elif s == 'rule':
        if t < C['kill'] and beat: hat(t, .5)
    elif s == 'play':
        if t < C['piece']:
            if beat: kick(t, 1)
            hat(t, 1); hat(t + E8 / 2, .5)
            if bar_pos in (1, 3) and beat: snare(t, 1)
            arpnote(t, ARP[k % 8] + 12, E8 * .5, .9, 3200); arpnote(t + E8 / 2, ARP[(k + 3) % 8] + 12, E8 * .45, .6, 3000)
            bassnote(t, ROOT_N + (12 if k % 2 else 0), E8 * .8, 1, 700)
        elif t < C['cont'] and beat: bassnote(t, ROOT_N - 1, E8 * 1.8, 1.1, 260)    # the bottom drops out a half step
    elif s == 'end':
        if k % 4 == 0 and t < C['type0']: arpnote(t, ARP[(k // 4) % 8], E8 * 2, .5, 1200)
        if t >= C['cta2'] and k % 2 == 0: arpnote(t, [62, 66, 69, 74][(k // 2) % 4], E8 * 1.5, .55, 1800)
    k += 1
# held layers
pad(C['A0'], C['D0'] + .3, [50, 57, 62, 65], .9)
drone(C['B0'], C['kill'], 38, 1.1)
# a riser under the name, up to the kill
n = int((C['kill'] - C['name']) * SR); f = 200 * 2 ** (3 * T(n) / (n / SR)); s = lp(saw(1, 1)[0] * 0 + np.sin(2 * np.pi * np.cumsum(f) / SR) + .5 * noise(n), 3000) * (T(n) / (n / SR)) ** 2
add(mus, s, C['name'], .09)
pad(C['sheet'] - .2, C['C0'] + 2.2, [50, 54, 57, 62, 66], 1.1, 1800)     # the one major chord (D major) on the reveal
pad(C['C0'] + 1.5, C['off0'], [50, 57, 62], .6, 1000)

# ---------------- foley ----------------
fx = np.zeros(N)
def click(n_ms=3, f=3000, g=1.0): n = int(n_ms / 1000 * SR); return hp(noise(n), f) * env(n, .0003, n_ms / 4000) * g
def key(var=0.0, heavy=1.0):
    n = int(.09 * SR); s = np.zeros(n)
    s[:len(click(3))] += click(3, 2500, .8)
    ping = sine(3000 + 400 * var, n) * env(n, .001, .03) * .12
    thock = lp(noise(n), 500 + 200 * var) * env(n, .001, .025) * 1.2 * heavy
    s += ping + np.roll(thock, int(.006 * SR)); return s
for e in EV:
    t, ty = e['t'], e['type']; v = (hash(str(t)) % 100) / 100
    if ty == 'key': add(fx, key(v), t, .35)
    elif ty == 'keyLight': add(fx, key(v, .5), t, .16)
    elif ty == 'keyHuman': add(fx, key(v, 1.2), t, .45)
    elif ty == 'tele': add(fx, click(1.2, 4000), t, .12)
    elif ty == 'enter': add(fx, key(.2, 2.2), t, .5); add(fx, key(.5, 1.5), t + .03, .3)
    elif ty == 'relay':
        for d in (0, .012): add(fx, click(2, 1500), t + d, .5)
        n = int(.08 * SR); add(fx, sine(1250, n) * env(n, .001, .02), t, .08)
    elif ty == 'degauss':
        n = int(1.1 * SR); h = sum(sine(50 * k, n) / k for k in range(1, 7)) * env(n, .01, .35)
        add(fx, h + .6 * sine(55 * np.exp(-T(n) / .3) + 40, n) * env(n, .002, .25), t, .35)
    elif ty == 'tear':
        n = int(.45 * SR); s = bp(noise(n), 300, 7000) * env(n, .002, .14)
        s = np.round(s * 6) / 6; s += .5 * sq(220 * np.exp(-T(n) / .2) + 60, n) * env(n, .001, .1); add(fx, s, t, .35)
    elif ty == 'swarm':
        for j in range(46): tt = t + rng.random() * 1.1; add(fx, click(1, 6000), tt, .12 + .1 * rng.random())
    elif ty == 'stamp':
        n = int(.3 * SR); s = sine(110 * np.exp(-T(n) / .05) + 50, n) * env(n, .001, .09) + lp(noise(n), 900) * env(n, .001, .02)
        add(fx, s, t, .55)
    elif ty == 'riseUp': n = int(.4 * SR); add(fx, lp(sq(200 * 2 ** (2 * T(n) / .4), n), 2000) * env(n, .01, .3), t - .2, .08)
    elif ty == 'dropDown': n = int(.4 * SR); add(fx, lp(sq(600 * 2 ** (-2.3 * T(n) / .4), n), 2000) * env(n, .01, .3), t - .2, .08)
    elif ty == 'tick': n = int(.03 * SR); add(fx, sq(2200, n) * env(n, .001, .01), t, .05)
    elif ty in ('push', 'whoosh'):
        n = int(.6 * SR); s = noise(n); fc = 300 * 2 ** (4 * T(n) / .6)
        add(fx, ladder(s, fc, .4) * np.sin(np.pi * T(n) / .6), t - .3, .25)
    elif ty == 'rollStart':
        for j in range(30): add(fx, click(1.5, 3000), t + j * (.025 + .02 * j / 30), .2)
    elif ty == 'rollStop': add(fx, key(.1, 2), t, .45)
    elif ty == 'beep': n = int(.13 * SR); add(fx, lp(sq(1000, n), 4000) * env(n, .002, .1), t, .07)
    elif ty == 'bel': n = int(.16 * SR); add(fx, lp(sq(800, n), 4000) * env(n, .002, .12), t, .08)
    elif ty == 'alarm':
        for j in range(4): n = int(.15 * SR); add(fx, lp(sq([880, 660][j % 2], n), 3000) * env(n, .002, .12), t + j * .15, .08)
    elif ty == 'lock': n = int(.12 * SR); add(fx, lp(noise(n), 700) * env(n, .001, .02) + .3 * sine(160, n) * env(n, .001, .03), t, .4)
    elif ty == 'clear':
        for j, m in enumerate([74, 78, 81]): n = int(.12 * SR); add(fx, lp(sq(mtof(m), n), 5000) * env(n, .002, .08), t + j * .04, .05)
        n = int(.35 * SR); add(fx, bp(noise(n), 2000, 9000) * env(n, .002, .1), t, .12)
    elif ty == 'combo':
        m = 74 + 2 * e.get('n', 2); n = int(.5 * SR)
        s = (lp(sq(mtof(m), n), 6000) * .5 + sine(mtof(m + 12), n)) * env(n, .002, .18)
        add(fx, verb(np.concatenate([s, np.zeros(int(.3 * SR))]), IR_GATE, 1), t, .09)
    elif ty == 'kill':
        n = int(1.2 * SR); s = sine(70 * np.exp(-T(n) / .2) + 32, n) * env(n, .001, .4) * 1.2 + np.tanh(3 * lp(noise(n), 1500)) * env(n, .001, .07)
        add(fx, s, t, .7)
    elif ty == 'print':
        n = int(.18 * SR); s = (sq(600, n, .1) * .5 + hp(noise(n), 2000)) * (np.sin(2 * np.pi * 45 * T(n)) > 0) * env(n, .002, .1); add(fx, s, t, .035)
    elif ty == 'powerOff':
        n = int(1.4 * SR); s = sine(12000 * np.exp(-T(n) / .25) + 200, n) * env(n, .001, .3) * .15 + sine(48 * np.exp(-T(n) / .4) + 30, n) * env(n, .002, .35)
        s[:len(click(3))] += click(3, 1500); add(fx, s, t, .45)

# ambience: room tone + fan + a faint flyback whine while the terminal fills the frame
amb = .004 * (sine(50, N) + .5 * sine(100, N)) + .006 * lp(noise(N), 400)
fly = .0012 * sine(15734, N)
room_shots = [(C['A0'], C['D0']), (C['B0'], C['B_in1']), (C['C0'], DUR + 2)]
mask = np.ones(N)
for a, b in room_shots: mask[int(a * SR):int(b * SR)] = 0
amb += fly * mask
amb[int(C['off0'] * SR):] *= np.exp(-T(N - int(C['off0'] * SR)) / .3)

# ---------------- voice ----------------
vo = np.zeros(N)
vp = os.path.join(ROOT, 'voice', 'narracao.wav')
if os.path.exists(vp):
    w = wave.open(vp); v = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float64) / 32768
    v = hp(v, 85, 4)
    # gentle compression (RMS follower), then a level near -18 dBFS RMS
    e_ = np.sqrt(np.maximum(lp(v ** 2, 12), 0) + 1e-9); gain = np.minimum(1, (e_ / .08) ** -.45); v = v * gain
    sp = np.abs(v) > .02
    v = v / (np.sqrt(np.mean(v[sp] ** 2)) + 1e-9) * .126
    first = TM['lines'][0]['t'] - TM.get('voiceOffset', 0)        # the take's own time 0 lands at voiceOffset
    add(vo, v, TM.get('voiceOffset', 0))

# ---------------- mix ----------------
venv = np.sqrt(np.maximum(lp(vo ** 2, 6), 0) + 1e-12)
duck = 10 ** (-13 / 20 * np.clip(venv / .03, 0, 1))
music = mus * duck
music = music / (np.sqrt(np.mean(music[music != 0] ** 2)) + 1e-9) * .06
fx = fx * (10 ** (-8 / 20 * np.clip(venv / .03, 0, 1)))
mix = music + fx * .9 + amb + vo
# the kill: a hit, then digital zero on everything but the voice for a moment
a, b = int((C['kill'] + .14) * SR), int((C['kill'] + .85) * SR)
mix[a:b] = vo[a:b]
mix = np.tanh(mix * 1.1) / 1.1
def wr(p, x):
    x = np.clip(x, -1, 1); w = wave.open(p, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((x * 32767).astype(np.int16).tobytes()); w.close()
wr(os.path.join(ROOT, 'audio', 'score.wav'), kick_st / (np.max(np.abs(kick_st)) + 1e-9) * .9)
wr(os.path.join(ROOT, 'audio', 'mix_raw.wav'), mix[:int(DUR * SR)])
print(f'mix: {DUR:.2f} s, voice {"yes" if vo.any() else "no"}, peak {np.max(np.abs(mix)):.2f}')
