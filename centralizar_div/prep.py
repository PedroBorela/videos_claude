# Copies the request's assets into assets/ with clean alpha (python -I prep.py).
# Most stickers came as JPEGs with a baked checkerboard (dark or light) or a white page:
# the background is flood-filled from the image border, so the sticker's own white
# outline stops the fill and the halftone inside stays intact.
import os, json
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, '..', 'estudio', 'pedidos', '2026-10-20-ha-1-ano-eu-nao-sabia-centralizar-uma-div', 'arquivos', 'assets')
OUT = os.path.join(HERE, 'assets')
os.makedirs(OUT, exist_ok=True)
src = lambda n: os.path.join(SRC, n + '.jpg')


def save(im, name, maxside=1100):
    if im.mode == 'RGBA':
        im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox())
    s = maxside / max(im.size)
    if s < 1:
        im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    im.save(os.path.join(OUT, name))
    print(f'{name:22s} {im.size} {im.mode}')
    return im


def key(name, kind, out, maxside=1100, grow=0, close=0):
    a = np.array(Image.open(src(name)).convert('RGB')).astype(np.int16)
    sat = a.max(2) - a.min(2)
    v = a.mean(2)
    if kind == 'dark':      # baked dark checkerboard (greys ~24..60)
        bg = (sat < 14) & (v > 10) & (v < 80)
    elif kind == 'light':   # baked light checkerboard (white + ~232 grey)
        bg = (sat < 12) & (v > 214)
    else:                   # white page
        bg = (sat < 16) & (v > 232)
    lab, n = ndi.label(bg)
    edge = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    fill = np.isin(lab, edge[edge > 0])
    fg = ~fill
    fg = ndi.binary_opening(fg, iterations=1)
    if close:  # halftone art: the page leaks between the dots, so close and fill it like paper
        fg = ndi.binary_fill_holes(ndi.binary_closing(np.pad(fg, close), iterations=close))[close:-close, close:-close]
    if grow:
        fg = ndi.binary_dilation(fg, iterations=grow)
    # drop specks
    lab2, n2 = ndi.label(fg)
    if n2:
        sizes = ndi.sum(fg, lab2, range(1, n2 + 1))
        fg = np.isin(lab2, 1 + np.where(sizes > max(60, sizes.max() * 0.004))[0])
    al = Image.fromarray((fg * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))
    rgba = Image.fromarray(a.astype(np.uint8)).convert('RGBA')
    rgba.putalpha(al)
    return save(rgba, out, maxside)


key('21ffd5d7a0b83664c6a637503eb0ba2a', 'dark', 'mao_celular.png')
key('6a456dce9e0b292c621c16e64545ad69', 'dark', 'aperto_mao.png')
key('690a39a2eb9258f85841edcf9848c6f6', 'dark', 'buraco_ceu.png')
key('85292ff6e70135152a585ea3c772e71c', 'dark', 'nuvem.png')
key('f6e885220cba2e570a9af79fd6f0359b', 'dark', 'bomba.png')
key('fa7e11be1d757abc8b7054d13a7e5768', 'dark', 'rasgo_vermelho.png')
key('1daa981b1f076a76abc4bb47624b0599', 'light', 'estrela.png')
key('c4aa0a7885e73c587bf3ae10315a4f37', 'light', 'onda.png')
key('8d52ec3e478a3e8ea7d579373d4777db', 'white', 'computador.png', close=7)
key('a739d6dd0c4536aedcfac95303b20807', 'white', 'raios.png')
key('e8cc2c7fc8dad6e2c841d4cff5a904a0', 'white', 'brilhos.png')
key('20fd5821e92def76b131fefec3ba3ccc', 'white', 'olhos_tv.png')
key('4e7ec94451ae0dc5610d7633983fd39f', 'white', 'iridescente.png')

save(Image.open(src('31bf2a5f8951d07405a56b3fef9bb66e')).convert('RGB'), 'cidade.jpg')
save(Image.open(src('1bbc61ad9184e67ada30ab5c256af021')).convert('RGB'), 'grad_aurora.jpg', 900)
save(Image.open(src('a301c484ed53b62966ca4d1341eccb3b')).convert('RGB'), 'grad_azul.jpg', 900)
save(Image.open(src('ef0116509366ee2f38d800c64708be70')).convert('RGB'), 'grad_lilas.jpg', 900)

# pixel icons: 3x5 grid on beige -> one PNG each
a = np.array(Image.open(src('97fb0b69581e93f7c1c26e823062b5f2')).convert('RGB')).astype(np.int16)
bgc = a[2, 2]
fg = np.abs(a - bgc).sum(2) > 40
lab, n = ndi.label(ndi.binary_dilation(fg, iterations=14))
objs = ndi.find_objects(lab)
boxes = sorted([(sl[0].start, sl[1].start, sl[0].stop, sl[1].stop) for sl in objs if (sl[0].stop - sl[0].start) * (sl[1].stop - sl[1].start) > 4000])
rows = []
for b in boxes:
    for r in rows:
        if abs(r[0][0] - b[0]) < 120:
            r.append(b); break
    else:
        rows.append([b])
icons = []
k = 0
for r in rows:
    for y0, x0, y1, x1 in sorted(r, key=lambda b: b[1]):
        crop = a[y0:y1, x0:x1]
        m = (np.abs(crop - bgc).sum(2) > 40)
        lab3, n3 = ndi.label(~m)
        edge = np.unique(np.concatenate([lab3[0], lab3[-1], lab3[:, 0], lab3[:, -1]]))
        alpha = ~np.isin(lab3, edge[edge > 0])
        im = Image.fromarray(crop.astype(np.uint8)).convert('RGBA')
        im.putalpha(Image.fromarray((alpha * 255).astype(np.uint8)))
        save(im, f'icone_{k:02d}.png', 400)
        icons.append(f'icone_{k:02d}.png')
        k += 1
print(len(icons), 'icons')

# checkerboard preview so the keying can be eyeballed
names = sorted(f for f in os.listdir(OUT) if f.endswith('.png'))
cell = 260
cols = 6
sheet = Image.new('RGB', (cell * cols, cell * ((len(names) + cols - 1) // cols)), (255, 0, 160))
for i, nme in enumerate(names):
    im = Image.open(os.path.join(OUT, nme)).convert('RGBA')
    im.thumbnail((cell - 10, cell - 10))
    sheet.paste(im, ((i % cols) * cell + 5, (i // cols) * cell + 5), im)
sheet.save(os.path.join(HERE, 'ref', 'recortes.jpg'), quality=85)
