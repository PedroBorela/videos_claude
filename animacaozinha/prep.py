# Copies the request's assets into assets/ with clean alpha (python -I prep.py).
# flame: the source has a baked grey checkerboard -> keyed out by saturation.
# star_flat: lime on black -> alpha from brightness.
import os
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, '..', 'estudio', 'pedidos', '2026-10-19-designer-so-uma-animacaozinha-o-dev-3-semanas-de', 'arquivos', 'assets')
OUT = os.path.join(HERE, 'assets')
src = lambda n: os.path.join(SRC, n)


def save(im, name, maxside=1024):
    im = im.crop(im.getbbox()) if im.mode == 'RGBA' else im
    s = maxside / max(im.size)
    if s < 1:
        im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    im.save(os.path.join(OUT, name))
    print(name, im.size, im.mode)


# bear (low-poly DJ): alpha is soft ~250, push it to solid
a = np.array(Image.open(src('46f204e3-33b2-46f1-a3de-73fba7d829d4.png')).convert('RGBA')).astype(np.float32)
print('bear alpha hist', np.histogram(a[..., 3], bins=[0, 1, 64, 128, 200, 240, 254, 256])[0])
al = np.clip((a[..., 3] - 40) / 160, 0, 1)
a[..., 3] = al * 255
save(Image.fromarray(a.astype(np.uint8), 'RGBA'), 'bear.png')

# chrome star with ring (already cut out)
save(Image.open(src('cdb8d0e1-4efe-456f-b13b-1005b631533f.png')).convert('RGBA'), 'star_chrome.png')

# green beanie character (square illustration)
save(Image.open(src('7de8147b-ebdb-48b6-87be-885dac40777c.png')).convert('RGB'), 'char.png', 768)

# bear on sky (pixel render)
save(Image.open(src('4e841867-0eac-4778-84b4-b15922efa284.png')).convert('RGB'), 'bear_sky.png', 640)

# tiny wireframe globe
save(Image.open(src('421b2335-63c1-41e5-bb2b-f05ce06666e5.png')).convert('RGB'), 'globe_px.png', 256)

# flame: key out the checkerboard (greys 34/59) by saturation
f = np.array(Image.open(src('0e09ae65-235b-4334-b329-06057e10015c.png')).convert('RGB')).astype(np.float32)
sat = f.max(2) - f.min(2)
alpha = np.clip((sat - 14) / 40, 0, 1)
rgba = np.dstack([f, alpha * 255]).astype(np.uint8)
save(Image.fromarray(rgba, 'RGBA'), 'flame.png')

# flat lime star: alpha from brightness, colour normalised
s = np.array(Image.open(src('b910ded4-9c2a-407a-a4e1-4da682eba037.png')).convert('RGB')).astype(np.float32)
m = s.max(2)
alpha = np.clip((m - 18) / 140, 0, 1)
col = s / np.maximum(m[..., None], 1) * 255
save(Image.fromarray(np.dstack([col, alpha * 255]).astype(np.uint8), 'RGBA'), 'star_flat.png')

# moodboard panels (2x3 grid) for the video wall
mb = Image.open(src('856952f2-9142-42df-bf01-75452a0aca1b.png')).convert('RGB')
W, H = mb.size
cols = [(8, 308), (322, 618), (634, 932)]
rows = [(0, 826), (842, 1672)]
k = 0
for r0, r1 in rows:
    for c0, c1 in cols:
        save(mb.crop((c0, r0, c1, r1)), f'mood_{k}.png', 640)
        k += 1
