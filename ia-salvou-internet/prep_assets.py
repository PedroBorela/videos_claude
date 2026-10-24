# The request's images -> assets/img with clean alpha where they sit on our own backgrounds (python -I prep_assets.py).
# Logos/stickers on a white page: flood fill from the border, so whites inside the mark survive.
# Zuckerberg: MediaPipe person matte. Hacker: luminance -> alpha (it sits on black).
# PHP2Shell screen recording -> assets/term/fNNN.jpg (top of the terminal, where the text is).
import os, subprocess
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ndi
import mediapipe as mp

R = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(os.path.dirname(R), 'estudio', 'pedidos', '2026-10-23-a-ia-salvou-a-internet', 'arquivos', 'assets')
OUT = os.path.join(R, 'assets', 'img')
FF = os.path.join(os.path.dirname(R), 'showreel', 'node_modules', 'ffmpeg-static', 'ffmpeg.exe')
os.makedirs(OUT, exist_ok=True)
src = lambda n: os.path.join(SRC, n)


def save(im, name, maxside=1200, crop=True):
    if im.mode == 'RGBA' and crop:
        im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox())
    s = maxside / max(im.size)
    if s < 1:
        im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    if name.endswith('.jpg'):
        im.convert('RGB').save(os.path.join(OUT, name), quality=92)
    else:
        im.save(os.path.join(OUT, name))
    print(f'{name:24s} {im.size} {im.mode}')
    return im


def white_bg(a, thr=228, sat_max=22):
    bg = ((a.max(2) - a.min(2)) < sat_max) & (a.mean(2) > thr)
    lab, n = ndi.label(bg)
    edge = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    return np.isin(lab, edge[edge > 0])


def key_white(name, out, maxside=1200, thr=228, sat_max=22, holes=False):
    a = np.array(Image.open(src(name)).convert('RGB')).astype(np.int16)
    fg = ~white_bg(a, thr, sat_max)
    if holes:
        fg = ndi.binary_fill_holes(fg)
    lab2, n2 = ndi.label(fg)
    if n2:
        sizes = ndi.sum(fg, lab2, range(1, n2 + 1))
        fg = np.isin(lab2, 1 + np.where(sizes > max(30, sizes.max() * .002))[0])
    al = Image.fromarray((fg * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.7))
    im = Image.fromarray(a.astype(np.uint8)).convert('RGBA')
    im.putalpha(al)
    return save(im, out, maxside)


# ---- logos / marks ----
key_white('7d9c63ae-0c86-403e-ab1a-806685de7488.jpg', 'php.png', holes=True)   # official purple oval
key_white('8859f7df9237faa5fcb8b6f2aebdf8f3.jpg', 'nsa.png', holes=True)       # seal
key_white('images.png', 'wiz.png', thr=235)
key_white('fortune-logo-2016-840x485.webp', 'fortune.png', thr=200)
save(Image.open(src('249383cf7c5179e133ad5b17646bb130.jpg')).convert('RGB'), 'reuters.jpg')
save(Image.open(src('0_AEL1TcsaeSFxxKU8.webp')).convert('RGB'), 'guardian.jpg')
save(Image.open(src('9d752d8dbee0dce69d0a2401ee5605e1.jpg')).convert('RGB'), 'bbc.jpg')
save(Image.open(src('Forbes-2000x1333.webp')).convert('RGB'), 'forbes.jpg', 1000)
save(Image.open(src('channels4_profile.jpg')).convert('RGB'), 'aljazeera.jpg', 700)

# ---- pixel stickers ----
key_white('7dc449bc-12ac-4d4a-a117-992e42cad9fb.jpg', 'computador.png', holes=True)
save(Image.open(src('a5409152-262a-4d56-ae07-a9c0b0f50da2.jpg')).convert('RGB'), 'laptop.jpg', 640)

# icon sheet -> one PNG per icon (picked by position on the sheet)
a = np.array(Image.open(src('d08e36ad-f1af-4734-a1c4-d4d151a45d98.jpg')).convert('RGB')).astype(np.int16)
fg = ndi.binary_fill_holes(~white_bg(a))
lab2, n2 = ndi.label(ndi.binary_dilation(fg, iterations=6))
icons = {}
for i, sl in enumerate(ndi.find_objects(lab2)):
    h, w = sl[0].stop - sl[0].start, sl[1].stop - sl[1].start
    if h * w < 1500:
        continue
    cy, cx = (sl[0].start + sl[0].stop) / 2 / a.shape[0], (sl[1].start + sl[1].stop) / 2 / a.shape[1]
    m = fg[sl] & (lab2[sl] == i + 1)
    im = Image.fromarray(a[sl].astype(np.uint8)).convert('RGBA')
    im.putalpha(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.5)))
    icons[(round(cy, 2), round(cx, 2))] = im
print('icons at', sorted(icons))


def icon(cy, cx, out):
    k = min(icons, key=lambda q: (q[0] - cy) ** 2 + (q[1] - cx) ** 2)
    save(icons[k], out, 400)


icon(.22, .25, 'ic_cd.png'); icon(.22, .8, 'ic_monitor.png'); icon(.35, .55, 'ic_pasta.png'); icon(.5, .2, 'ic_ampulheta.png')
icon(.72, .57, 'ic_cursor.png'); icon(.5, .82, 'ic_mao.png'); icon(.82, .2, 'ic_lixeira.png'); icon(.82, .8, 'ic_globo.png')

# glitch strips on a baked light checkerboard
a = np.array(Image.open(src('82bb22bd-a6f5-409f-9cfb-bf000f575298.jpg')).convert('RGB')).astype(np.int16)
bgm = ((a.max(2) - a.min(2)) < 14) & (a.mean(2) > 196)
fg = ndi.binary_opening(~bgm, iterations=1)
im = Image.fromarray(a.astype(np.uint8)).convert('RGBA')
im.putalpha(Image.fromarray((fg * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.6)))
save(im, 'glitch.png', 900, crop=False)
# blue pixel collage -> blue blocks only (transition texture)
a = np.array(Image.open(src('5cec70fb-8006-4525-b7ab-f218f7ddf5c6.jpg')).convert('RGB')).astype(np.int16)
blue = (a[..., 2] > 150) & (a[..., 0] < 90) & (a[..., 1] < 90)
im = Image.new('RGBA', (a.shape[1], a.shape[0]), (24, 24, 255, 0))
im.putalpha(Image.fromarray((blue * 255).astype(np.uint8)))
save(im, 'blocos_azuis.png', 900, crop=False)

# ---- backgrounds (shader textures) ----
save(Image.open(src('2386f100-fc17-48d9-9989-0b3cc902ab59.jpg')).convert('RGB'), 'bg_grade.jpg', 1200)
save(Image.open(src('781bc29c-aa8c-4649-9717-1acaa98ef56e.jpg')).convert('RGB'), 'bg_aurora.jpg', 1100)
save(Image.open(src('e3eb2086-b334-41aa-8332-c8b6a2c74b57.jpg')).convert('RGB'), 'bg_onda.jpg', 1100)
save(Image.open(src('378341ad-35f4-441c-a0c5-40d52524f8ea.jpg')).convert('RGB'), 'bg_papel.jpg', 1100)

# ---- people ----
meta = Image.open(src('2025-06-27T201913Z_1013863546_RC2U7AAXG5T5_RTRMADP_3_META-PLATFORMS-AI.webp')).convert('RGB')
save(meta, 'meta.jpg', 1920)
opts = mp.tasks.vision.ImageSegmenterOptions(base_options=mp.tasks.BaseOptions(model_asset_path=os.path.join(R, 'models', 'selfie_multiclass.tflite')),
                                             running_mode=mp.tasks.vision.RunningMode.IMAGE, output_confidence_masks=True)
seg = mp.tasks.vision.ImageSegmenter.create_from_options(opts)
r = seg.segment(mp.Image(image_format=mp.ImageFormat.SRGB, data=np.asarray(meta)))
m = 1 - r.confidence_masks[0].numpy_view().astype(np.float32).squeeze()
m = np.clip((m - .3) / .4, 0, 1)
im = meta.convert('RGBA')
im.putalpha(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1)))
save(im, 'zuck.png', 1920, crop=False)
hk = Image.open(src('ac8022c1-78e7-484f-97d1-f8f6f2c14e4b.jpg')).convert('RGB')
l = np.asarray(hk.convert('L'), np.float32) / 255
al = np.clip((l - .035) / .25, 0, 1) ** .8
im = hk.convert('RGBA')
im.putalpha(Image.fromarray((al * 255).astype(np.uint8)))
save(im, 'hacker.png', 1920, crop=False)

# The PHP2Shell screen recording from the request is NOT used: it shows a real exploit run (the plan says no exploit on screen).
