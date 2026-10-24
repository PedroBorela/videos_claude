# Voice prep: cut the dead air out of Pedro's take, speed it up a little (pitch kept), and cut the face video the same way.
#   python -I prep.py            -> voice/vo.wav, assets/face/fNNNN.jpg (30 fps), voice/words_vo.json, timing.json/.js
# Energy-based (10 ms RMS) so whisper's stretched word ends never decide a cut; word times follow the same time map.
from pathlib import Path
import subprocess, json, wave, shutil
import numpy as np

R = Path(__file__).resolve().parent
FF = R.parent / 'engenharia-reversa-02/node_modules/ffmpeg-static/ffmpeg.exe'
TAKE = R / 'voice/take.mp4'
SR = 48000; HOP = 480; FPS = 30
SPEED = 1.10     # Pedro asked for 10 % (1.15 felt rushed); silence trim does the rest
MAX_PAUSE = .16  # an internal pause longer than this...
GAP_IN = .10     # ...becomes this long (before the speed-up)
LEAD = .04; TAIL = .10
START = .0       # film opens on the first syllable: the hook has no lead-in

def decode(f):
    p = subprocess.run([str(FF), '-v', 'error', '-i', str(f), '-af', 'highpass=f=70', '-ar', str(SR), '-ac', '1', '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(p.stdout, np.float32).copy()

a = decode(TAKE)
n = len(a) // HOP; rms = np.sqrt(np.mean(a[:n * HOP].reshape(n, HOP) ** 2, axis=1))
db = 20 * np.log10(rms + 1e-9); thr = max(np.percentile(db, 95) - 28, np.percentile(db, 10) + 12)
sp = db > thr
lab = np.cumsum(np.r_[1, np.diff(sp.astype(int)) != 0]); cnt = np.bincount(lab)
sp = np.array([v and cnt[lab[j]] >= 6 for j, v in enumerate(sp)])   # drop clicks < 60 ms
k = 4; sp = np.convolve(sp.astype(int), np.ones(2 * k + 1), 'same') > 0  # 50 ms hangover
idx = np.flatnonzero(sp); s0, s1 = idx[0] * HOP / SR, (idx[-1] + 1) * HOP / SR
keep = []; t = max(0, s0 - LEAD); run = None
for f in range(idx[0], idx[-1] + 1):
    if not sp[f] and run is None: run = f
    if sp[f] and run is not None:
        a0, a1 = run * HOP / SR, f * HOP / SR
        if a1 - a0 > MAX_PAUSE: keep.append((t, a0 + GAP_IN / 2)); t = a1 - GAP_IN / 2
        run = None
keep.append((t, min(len(a) / SR, s1 + TAIL)))
keep = [(round(x, 4), round(y, 4)) for x, y in keep]

def remap(x):
    acc = 0
    for k0, k1 in keep:
        if x < k0: return (acc) / SPEED + START
        if x <= k1: return (acc + x - k0) / SPEED + START
        acc += k1 - k0
    return acc / SPEED + START

# one ffmpeg pass: select the kept spans of picture and sound, butt them, speed up, 30 fps
sel = '+'.join(f'between(t,{k0},{k1})' for k0, k1 in keep)
vf = f"select='{sel}',setpts=N/FRAME_RATE/TB,fps={FPS},setpts=PTS/{SPEED},fps={FPS}"
af = f"aselect='{sel}',asetpts=N/SR/TB,atempo={SPEED}"
tmp = R / 'voice/face_cut.mp4'
subprocess.run([str(FF), '-v', 'error', '-y', '-i', str(TAKE), '-vf', f"fps={FPS},{vf}", '-af', af, '-c:v', 'libx264', '-crf', '14', '-preset', 'fast', '-c:a', 'pcm_s16le', '-ar', str(SR), str(tmp.with_suffix('.mov'))], check=True)
# audio at 48 kHz mono, with 8 ms fades at each joint done by ffmpeg's aselect being sample-exact; good enough with GAP_IN of air
subprocess.run([str(FF), '-v', 'error', '-y', '-i', str(tmp.with_suffix('.mov')), '-ac', '1', '-ar', str(SR), '-c:a', 'pcm_s16le', str(R / 'voice/vo.wav')], check=True)
d = R / 'assets/face'; shutil.rmtree(d, ignore_errors=True); d.mkdir(parents=True)
subprocess.run([str(FF), '-v', 'error', '-y', '-i', str(tmp.with_suffix('.mov')), '-vf', 'scale=720:1280:flags=lanczos', '-q:v', '3', str(d / 'f%04d.jpg')], check=True)
frames = len(list(d.glob('*.jpg')))
with wave.open(str(R / 'voice/vo.wav')) as w: vodur = w.getnframes() / w.getframerate()

W = json.loads((R / 'voice/words.json').read_text(encoding='utf8'))['words']
words = [{'w': x['w'], 't0': round(remap(x['t0']), 3), 't1': round(remap(x['t1']), 3)} for x in W]

# ---- re-recorded line (2026-10-22): Pedro sent "Há uma chance de voltar amanhã?" as a WhatsApp PTT to replace
# whisper words 31-35 ("A chance de voltar amanhã?"). Scene 4 shows the phone, so the face frames under it are only re-timed.
# the newest take wins: put it at voice/regravacao_a-chance.ogg (older ones can stay as regravacao_a-chance_v1.ogg etc.)
RE = R / 'voice/regravacao_a-chance.ogg'
splice = 0
if RE.exists():
    OLD0, OLD1 = 31, 35
    r = decode(RE)
    n2 = len(r) // HOP; rr = np.sqrt(np.mean(r[:n2 * HOP].reshape(n2, HOP) ** 2, axis=1)); d2 = 20 * np.log10(rr + 1e-9)
    on = np.flatnonzero(d2 > max(np.percentile(d2, 95) - 28, np.percentile(d2, 10) + 12))
    r0, r1 = max(0, on[0] * HOP / SR - LEAD), min(len(r) / SR, (on[-1] + 1) * HOP / SR + TAIL)
    piece = R / 'voice/regravacao_cut.wav'
    subprocess.run([str(FF), '-v', 'error', '-y', '-i', str(RE), '-af', f'highpass=f=70,atrim={r0:.3f}:{r1:.3f},asetpts=N/SR/TB,atempo={SPEED}', '-ac', '1', '-ar', str(SR), '-c:a', 'pcm_s16le', str(piece)], check=True)
    with wave.open(str(piece)) as w: ph = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
    with wave.open(str(R / 'voice/vo.wav')) as w: vo = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
    # region = midpoints of the pauses around the old line, snapped to frame boundaries so picture and sound stay locked
    tA = (words[OLD0 - 1]['t1'] + words[OLD0]['t0']) / 2; tB = (words[OLD1]['t1'] + words[OLD1 + 1]['t0']) / 2
    FA, FB = round(tA * FPS), round(tB * FPS)
    old = vo[int(FA / FPS * SR):int(FB / FPS * SR)]
    loud = lambda x: np.sqrt(np.mean(x[np.abs(x) > .02] ** 2)) if np.any(np.abs(x) > .02) else 1
    ph *= loud(old) / loud(ph)                               # same speech level as the line it replaces
    f = int(.008 * SR); ph[:f] *= np.linspace(0, 1, f); ph[-f:] *= np.linspace(1, 0, f)
    # if it fits in the old slot the slot keeps its length: picture and timing after it stay exactly as rendered
    PAD = .05; NF = max(FB - FA, int(np.ceil((len(ph) / SR + 2 * PAD) * FPS))); region = np.zeros(int(NF / FPS * SR), np.float32)
    region[int(PAD * SR):int(PAD * SR) + len(ph)] = ph
    vo = np.concatenate([vo[:int(FA / FPS * SR)], region, vo[int(FB / FPS * SR):]])
    with wave.open(str(R / 'voice/vo.wav'), 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(vo, -1, 1) * 32767).astype('<i2').tobytes())
    vodur = len(vo) / SR
    # face frames: the old span stretched/squeezed to the new length, the rest shifted
    src = sorted(d.glob('f*.jpg')); seq = src[:FA] + [src[FA + int(i * (FB - FA) / NF)] for i in range(NF)] + src[FB:]
    d2_ = R / 'assets/face_new'; shutil.rmtree(d2_, ignore_errors=True); d2_.mkdir()
    for i, fsrc in enumerate(seq): shutil.copyfile(fsrc, d2_ / f'f{i + 1:04d}.jpg')
    shutil.rmtree(d); d2_.rename(d); frames = len(seq)
    # words: the new line from its own whisper pass, later words shifted
    NW = json.loads((R / 'voice/regravacao_words.json').read_text(encoding='utf8'))['words']
    base = FA / FPS + PAD; shift = (NF - (FB - FA)) / FPS
    neww = [{'w': x['w'], 't0': round(base + max(0, x['t0'] - r0) / SPEED, 3), 't1': round(base + max(0, x['t1'] - r0) / SPEED, 3)} for x in NW]
    splice = len(neww) - (OLD1 - OLD0 + 1)
    words = words[:OLD0] + neww + [{**x, 't0': round(x['t0'] + shift, 3), 't1': round(x['t1'] + shift, 3)} for x in words[OLD1 + 1:]]
    print(f're-recorded line: {len(ph) / SR:.2f} s in place of {(FB - FA) / FPS:.2f} s ({shift:+.2f} s)')
(R / 'voice/words_vo.json').write_text(json.dumps({'speed': SPEED, 'keep': keep, 'vodur': round(vodur, 3), 'faceFrames': frames, 'splice': splice, 'words': words}, ensure_ascii=False, indent=0), encoding='utf8')
orig = len(a) / SR
print(f'take {orig:.2f} s -> trimmed {sum(k1-k0 for k0,k1 in keep):.2f} s -> x{SPEED} = {vodur:.2f} s; {len(keep)-1} cuts; {frames} face frames')
