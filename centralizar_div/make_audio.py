# Mixes the supplied track, extended to ~21.8 s (audio/trilha_longa.wav, see estender_trilha.py), with SFX on the beat grid.
# python -I make_audio.py  -> out/mix_raw.wav (48 kHz stereo). render.mjs loudnorms it to -14 LUFS.
import os, sys, json, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'sfx_lib'))
import sfx

SR = 48000
bt = json.load(open(os.path.join(HERE, 'beats.json')))
DUR = bt['dur']
B = lambda i: bt['offset'] + i * bt['period']
S16 = bt['period'] / 4

w = wave.open(os.path.join(HERE, 'audio', 'trilha_longa.wav'))
x = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, w.getnchannels()).T / 32768.0
n = int(DUR * SR)
mix = np.zeros((2, n))
mix[:, :min(n, x.shape[1])] = x[:, :n] * 0.9


def place(sig, t, gain=1.0):
    i = int(round(t * SR))
    if i < 0:
        sig = sig[:, -i:]; i = 0
    m = min(sig.shape[1], n - i)
    if m > 0:
        mix[:, i:i + m] += sig[:, :m] * gain


def hit(name, t, gain_db=0.0):
    place(sfx.load(name), t - sfx.hit(name), 10 ** (gain_db / 20))


def rip(t, dur=0.32, gain=0.5, seed=1):
    """Paper tear: crackly band-passed noise with an irregular gate."""
    R = np.random.default_rng(seed)
    m = int(dur * SR)
    nz = R.standard_normal(m)
    nz = np.diff(nz, prepend=0)                      # tilt up
    gate = (R.random(m // 120 + 1) ** 2).repeat(120)[:m]
    env = np.minimum(1, np.arange(m) / (0.004 * SR)) * np.exp(-np.arange(m) / (dur * SR * 0.45))
    s = nz * gate * env
    s /= np.abs(s).max() + 1e-9
    place(np.vstack([s, np.roll(s, 37)]), t, gain)


# S1: css stickers slap, the hook words land
for b in [1, 3, 4, 5, 6, 7]:
    hit('crispy_click', B(b), -8)
for b in [3, 4, 5, 6]:
    hit('negative_glitch_1', B(b) + 0.22, -20)
hit('glitch_transition', B(7), -14)
# S2: page torn away, commits #1-#3, the snap
rip(B(8) - 0.08, 0.42, 0.55, 2)
for b in [8, 10, 12]:
    hit('typing_short', B(b), -12)
hit('negative_glitch_2', B(10), -18)
hit('negative_glitch_3', B(12) - 0.05, -20)
hit('success_ui', B(13) + 0.1, -9)
for k in range(3):
    hit('crispy_click', B(13) + k * S16, -11)
rip(B(15) - 0.06, 0.3, 0.35, 3)
# S3: #47 grid
hit('ui_animations', B(15), -10)
hit('typing_short', B(16), -12)
for i in range(8):
    hit('crispy_click', B(17) + i * S16, -13)
hit('snap_click', B(19), -10)
hit('woosh', B(21) - 0.03, -10)
hit('deep_whoosh', B(24) - 0.15, -12)
# S4: #212 the spring button
hit('typing_short', B(24) + S16, -12)
hit('ui_pop', B(24), -8)
hit('click', B(26), -5)
hit('sparkle', B(26) + 0.02, -12)
hit('button_2', B(28), -7)
hit('pro_golf_hit', B(29), -9)
for i in range(4):
    hit('ui_pop', B(29) + 0.12 + i * S16, -12)
hit('woosh', B(31) - 0.05, -10)
# S5: #580 breathing site
hit('typing_short', B(31) + S16, -12)
hit('reverse_suck_hit', B(32), -12)
hit('sparkle', B(34), -12)
hit('glass', B(36), -10)
# S6: #1024 burst, pile, tidy up
hit('cinematic_boom', B(37), -7)
rip(B(37), 0.5, 0.55, 4)
for i in range(9):
    hit('crispy_click', B(37) + 0.15 + i * S16 * 0.75, -13)
hit('typing_short', B(37) + S16 * 2, -12)
hit('gears', B(40), -12)
hit('success_ui', B(40) + 0.5, -11)
hit('ripple_textures_2', B(44), -12)
# END
hit('basscrack', B(45), -10)
hit('gleam', B(45) + 0.25, -12)
hit('macbook_keyboard', B(46), -12)
hit('confirm', B(47), -10)

peak = np.abs(mix).max()
if peak > 0.98:
    mix *= 0.98 / peak
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
o = wave.open(os.path.join(HERE, 'out', 'mix_raw.wav'), 'wb')
o.setnchannels(2); o.setsampwidth(2); o.setframerate(SR)
o.writeframes((mix.T * 32767).astype(np.int16).tobytes())
o.close()
print('mix_raw.wav', mix.shape, 'peak', round(float(peak), 3))
