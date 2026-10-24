# "Como escolher um buquê em 30 segundos" — asset prep (python -I prep.py [--sem-video] [--sem-stickers])
# The attendant already says the whole script on camera (IMG_3503..3515, one clip per script beat), so her takes ARE the VO.
#   - iPhone HLG 10-bit HEVC -> SDR (zscale + mobius tonemap), 30 fps, 1080x1920
#   - per talking clip: energy-based dead-air trim (lead/tail + internal pauses), x SPEED, frames + audio kept frame-locked
#   - assets/face/fNNNN.jpg (all talking clips back to back), voice/vo.wav, voice/clips.json (frame ranges + jump cuts)
#   - assets/broll/<id>/fNNN.jpg for the clips without speech
#   - assets/mask/fNNNN.png  (MediaPipe selfie_multiclass, matte in ALPHA), assets/fill/fNNNN.jpg (person inpainted, vertigo bg)
#   - assets/contorno.json  (simplified person outline per frame, doodle boil)
#   - assets/st/*.png       (the uploaded images with their page keyed out + white sticker border)
from pathlib import Path
import subprocess, json, wave, shutil, sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ndi

R = Path(__file__).resolve().parent
FF = R.parent / 'gsap_carrossel/node_modules/ffmpeg-static/ffmpeg.exe'
SRC = R.parent / 'estudio/pedidos/2026-10-22-como-escolher-um-buque-em-30-segundos/arquivos/assets'
SR = 48000; HOP = 480; FPS = 30
SPEED = 1.05            # light tightening; the jump cuts do most of the work
MAX_PAUSE = .20; GAP_IN = .09; LEAD = .05; TAIL = .12
FALA = ['IMG_3503', 'IMG_3504', 'IMG_3506', 'IMG_3507', 'IMG_3510', 'IMG_3512', 'IMG_3515']   # one per script beat
BROLL = ['IMG_3499', 'IMG_3500', 'IMG_3501', 'IMG_3502', 'IMG_3505']
TM = 'zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=mobius:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p'
WORK = R / 'work'; WORK.mkdir(exist_ok=True)
run = lambda *a: subprocess.run([str(FF), '-v', 'error', '-y', *map(str, a)], check=True)


def decode(f, af='highpass=f=70'):
    p = subprocess.run([str(FF), '-v', 'error', '-i', str(f), '-af', af, '-ar', str(SR), '-ac', '1', '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(p.stdout, np.float32).copy()


def spans(a, words):
    """kept spans of a take. The words (tools/words_raw.py) say WHERE a cut may go (only between two words);
    the 10 ms RMS says HOW MUCH is real silence there (whisper stretches word ends over pauses).
    v1 gated on energy alone and ate her quieter words ("antes de escolher", "por último")."""
    n = len(a) // HOP; rms = np.sqrt(np.mean(a[:n * HOP].reshape(n, HOP) ** 2, axis=1))
    db = 20 * np.log10(rms + 1e-9); thr = max(np.percentile(db, 97) - 30, np.percentile(db, 10) + 6)
    sil = db < thr
    fr = lambda s: int(np.clip(round(s * SR / HOP), 0, n))
    def onset(lo, hi):   # first loud frame in [lo, hi)
        k = np.flatnonzero(~sil[fr(lo):fr(hi)]); return lo if not len(k) else lo + k[0] * HOP / SR
    def offset(lo, hi):  # last loud frame end in [lo, hi)
        k = np.flatnonzero(~sil[fr(lo):fr(hi)]); return hi if not len(k) else lo + (k[-1] + 1) * HOP / SR
    s0 = max(0, onset(words[0]['t0'], words[0]['t1']) - LEAD)
    s1 = min(len(a) / SR, offset(words[-1]['t0'], min(len(a) / SR, words[-1]['t1'] + .3)) + TAIL)
    keep, t = [], s0
    for w0, w1 in zip(words, words[1:]):
        lo, hi = max(t, w0['t1'] - .25), min(s1, w1['t0'] + .2)
        seg = sil[fr(lo):fr(hi)]
        if not len(seg): continue
        # longest silent run in the joint
        best, cur, b0 = (0, 0), 0, 0
        for i, v in enumerate(seg):
            cur = cur + 1 if v else 0
            if cur > best[0]: best = (cur, i - cur + 1)
        if best[0] * HOP / SR > MAX_PAUSE:
            a0 = lo + best[1] * HOP / SR; a1 = a0 + best[0] * HOP / SR
            keep.append((t, a0 + GAP_IN / 2)); t = a1 - GAP_IN / 2
    keep.append((t, s1))
    return [(round(x, 4), round(y, 4)) for x, y in keep]


def remap(x, keep):
    acc = 0
    for k0, k1 in keep:
        if x < k0: return acc / SPEED
        if x <= k1: return (acc + x - k0) / SPEED
        acc += k1 - k0
    return acc / SPEED


def video():
    face = R / 'assets/face'; shutil.rmtree(face, ignore_errors=True); face.mkdir(parents=True)
    clips, vo, nf, allw = [], [], 0, []
    for c in FALA:
        sdr = WORK / f'{c}.mov'
        if not sdr.exists():
            run('-i', SRC / f'{c}.MOV', '-vf', f'{TM},fps={FPS},scale=1080:1920:flags=lanczos', '-c:v', 'libx264', '-crf', '12', '-preset', 'fast',
                '-c:a', 'pcm_s16le', '-ar', SR, '-ac', 1, sdr)
        cw = json.loads((WORK / f'{c}_words.json').read_text(encoding='utf8'))
        keep = spans(decode(sdr), cw)
        sel = '+'.join(f'between(t,{a},{b})' for a, b in keep)
        cut = WORK / f'{c}_cut.mov'
        run('-i', sdr, '-vf', f"select='{sel}',setpts=N/FRAME_RATE/TB,fps={FPS},setpts=PTS/{SPEED},fps={FPS}",
            '-af', f"aselect='{sel}',asetpts=N/SR/TB,atempo={SPEED}", '-c:v', 'libx264', '-crf', '12', '-preset', 'fast', '-c:a', 'pcm_s16le', '-ar', SR, cut)
        tmp = WORK / 'fr'; shutil.rmtree(tmp, ignore_errors=True); tmp.mkdir()
        run('-i', cut, '-q:v', '2', tmp / 'f%04d.jpg')
        fr = sorted(tmp.glob('*.jpg'))
        for i, f in enumerate(fr): shutil.move(str(f), face / f'f{nf + i + 1:04d}.jpg')
        a = decode(cut, 'anull'); need = round(len(fr) / FPS * SR)
        a = np.pad(a, (0, max(0, need - len(a))))[:need]
        f8 = int(.006 * SR); a[:f8] *= np.linspace(0, 1, f8); a[-f8:] *= np.linspace(1, 0, f8)
        vo.append(a)
        # jump cuts inside the clip, on the output clock (film punches in/out on them to hide the jump)
        acc, jumps = 0, []
        for a0, a1 in keep[:-1]: acc += a1 - a0; jumps.append(round(acc / SPEED, 3))
        clips.append({'id': c, 'f0': nf, 'n': len(fr), 't0': round(nf / FPS, 3), 'dur': round(len(fr) / FPS, 3), 'jumps': jumps,
                      'orig': round(len(decode(sdr)) / SR, 2), 'keep': keep})
        for x in cw:
            t0, t1 = remap(x['t0'], keep), remap(x['t1'], keep)
            allw.append({'w': x['w'], 't0': round(nf / FPS + t0, 3), 't1': round(nf / FPS + max(t0 + .04, t1), 3)})
        print(f'{c}: {clips[-1]["orig"]:.2f} s -> {len(fr) / FPS:.2f} s, {len(jumps)} jump cuts')
        nf += len(fr)
    v = np.concatenate(vo)
    with wave.open(str(R / 'voice/vo.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(v, -1, 1) * 32767).astype('<i2').tobytes())
    (R / 'voice/words.json').write_text(json.dumps({'words': allw}, ensure_ascii=False, indent=0), encoding='utf8')
    broll = {}
    for c in BROLL:
        d = R / 'assets/broll' / c; shutil.rmtree(d, ignore_errors=True); d.mkdir(parents=True)
        run('-i', SRC / f'{c}.MOV', '-an', '-vf', f'{TM},fps={FPS},scale=1080:1920:flags=lanczos', '-q:v', '2', d / 'f%03d.jpg')
        broll[c] = len(list(d.glob('*.jpg')))
    (R / 'voice/clips.json').write_text(json.dumps({'fps': FPS, 'speed': SPEED, 'frames': nf, 'clips': clips, 'broll': broll}, indent=1), encoding='utf8')
    print(f'talking: {nf} frames = {nf / FPS:.2f} s; broll {broll}')


def mattes():
    import mediapipe as mp, cv2
    src = sorted((R / 'assets/face').glob('f*.jpg'))
    out = R / 'assets/mask'; shutil.rmtree(out, ignore_errors=True); out.mkdir()
    fill = R / 'assets/fill'; shutil.rmtree(fill, ignore_errors=True); fill.mkdir()
    clips = json.loads((R / 'voice/clips.json').read_text(encoding='utf8'))['clips']
    starts = {c['f0'] for c in clips}
    vert = next(c for c in clips if c['id'] == 'IMG_3510'); vr = range(vert['f0'], vert['f0'] + vert['n'])
    opts = mp.tasks.vision.ImageSegmenterOptions(base_options=mp.tasks.BaseOptions(model_asset_path=str(R / 'models/selfie_multiclass.tflite')),
                                                 running_mode=mp.tasks.vision.RunningMode.IMAGE, output_confidence_masks=True)
    seg = mp.tasks.vision.ImageSegmenter.create_from_options(opts)
    prev, last, cont = [], None, {}
    for i, f in enumerate(src):
        big = Image.open(f).convert('RGB'); im = big.resize((540, 960), Image.LANCZOS)
        r = seg.segment(mp.Image(image_format=mp.ImageFormat.SRGB, data=np.asarray(im)))
        m = 1 - r.confidence_masks[0].numpy_view().astype(np.float32).squeeze()
        g = np.asarray(im.convert('L').resize((90, 160)), np.float32)
        if i in starts or (last is not None and np.mean(np.abs(g - last)) > 12): prev = []   # reset smoothing on every cut
        last = g; prev = (prev + [m])[-3:]
        m = np.clip((np.mean(prev, 0) - .35) / .3, 0, 1)
        a8 = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.0))
        la = Image.new('LA', a8.size, 255); la.putalpha(a8); la.save(out / (f.stem + '.png'))
        # outline for the doodle boil: largest blob, simplified, normalized 0..1
        b = (np.asarray(a8) > 128).astype(np.uint8)
        cs, _ = cv2.findContours(b, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
        if cs:
            c = max(cs, key=cv2.contourArea)
            c = cv2.approxPolyDP(c, 3.0, True).reshape(-1, 2)
            cont[f.stem] = [[round(x / 540, 4), round(y / 960, 4)] for x, y in c]
        # vertigo needs the room without her: inpaint the dilated matte (low res, it gets blurred and scaled anyway)
        if i in vr:
            sm = cv2.resize(np.asarray(big), (270, 480), interpolation=cv2.INTER_AREA)
            mm = cv2.resize((m > .2).astype(np.uint8) * 255, (270, 480), interpolation=cv2.INTER_NEAREST)
            mm = cv2.dilate(mm, np.ones((15, 15), np.uint8))
            ip = cv2.inpaint(cv2.cvtColor(sm, cv2.COLOR_RGB2BGR), mm, 9, cv2.INPAINT_TELEA)
            ip = cv2.GaussianBlur(ip, (0, 0), 2.2)
            cv2.imwrite(str(fill / (f.stem + '.jpg')), cv2.resize(ip, (540, 960), interpolation=cv2.INTER_CUBIC), [cv2.IMWRITE_JPEG_QUALITY, 88])
        if i % 150 == 0: print('matte', i, len(src))
    (R / 'assets/contorno.json').write_text(json.dumps(cont, separators=(',', ':')), encoding='utf8')


# ---------- stickers: page keyed out by flood fill from the border, then a white paper border ----------
ST = {  # file -> (name, page kind)
    '19c959324bfff46cc448d2d71e4c8e55': ('faixa_flores', 'white'),
    '20f8336885a7af9ed1c303ca9d4ebeb2': ('mulher_flores', 'white'),
    '2de9f44204d2069997b094da0346f35e': ('buque_ilustrado', 'cream'),
    '4cd0b2181fda4e0f3ff11bf90a825906': ('buque_aquarela', 'white'),
    '5e1185287b06bc9551cb9e83ea98cb60': ('girassois', 'grey'),
    '632a97c704541e0951346e28cb938c5e': ('buque_jornal', 'white'),
    '6b8f9038e2248b79c38004119587fe0f': ('lisianto', 'white'),
    '94baebdc89aea6410e13f392cb441720': ('jasmim_peonia', 'white'),
    'd692463333a23b250732cecc0dedcb47': ('buque_campo', 'white'),
    'e5d93e7221ca719ff2d4959015b3a0b1': ('paleta', 'white'),
}


def stickers():
    out = R / 'assets/st'; out.mkdir(parents=True, exist_ok=True)
    for h, (name, kind) in ST.items():
        a = np.array(Image.open(SRC / f'{h}.jpg').convert('RGB')).astype(np.int16)
        sat = a.max(2) - a.min(2); v = a.mean(2)
        bg = {'white': (sat < 18) & (v > 228), 'cream': (sat < 34) & (v > 222), 'grey': (sat < 14) & (v > 200)}[kind]
        lab, _ = ndi.label(bg)
        edge = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
        fg = ~np.isin(lab, edge[edge > 0])
        fg = ndi.binary_opening(fg, iterations=2)
        fg = ndi.binary_fill_holes(ndi.binary_closing(np.pad(fg, 4), iterations=4))[4:-4, 4:-4]
        lab2, n2 = ndi.label(fg)
        if n2:
            sizes = ndi.sum(fg, lab2, range(1, n2 + 1)); fg = np.isin(lab2, 1 + np.where(sizes > sizes.max() * .02)[0])
        # white sticker border ~1.6 % of the long side, as if cut out with scissors
        bw = max(8, round(max(fg.shape) * .016)); P = bw + 6
        fgp = np.pad(fg, P); ap = np.pad(a, ((P, P), (P, P), (0, 0)), constant_values=255)
        border = ndi.binary_dilation(fgp, iterations=bw)
        border = ndi.gaussian_filter(border.astype(np.float32), 1.6) > .5          # rounder scissor line
        al_in = np.asarray(Image.fromarray((fgp * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.9)), np.float32) / 255
        rgb = ap.astype(np.float32) * al_in[..., None] + np.array([252, 250, 244], np.float32) * (1 - al_in[..., None])
        al = np.asarray(Image.fromarray((border * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.8)))
        im = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)).convert('RGBA'); im.putalpha(Image.fromarray(al))
        im = im.crop(im.getchannel('A').point(lambda x: 255 if x > 8 else 0).getbbox())
        s = 1000 / max(im.size)
        if s < 1: im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
        im.save(out / f'{name}.png'); print(f'{name:16s} {im.size}')


if __name__ == '__main__':
    if '--sem-video' not in sys.argv: video(); mattes()
    if '--sem-stickers' not in sys.argv: stickers()
