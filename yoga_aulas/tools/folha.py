# Folha de contato em partes, com rótulo de tempo: python3 -I tools/folha.py  (depois de node render.mjs --sheet)
import glob, json, os
from PIL import Image, ImageDraw
b = json.load(open('beats.json'))
fs = sorted(glob.glob('out/sheet/b*.png'), key=lambda f: int(os.path.basename(f)[1:-4]))
COL, ROW, w, h = 12, 4, 240, 427
for k in range(0, len(fs), COL * ROW):
    part = fs[k:k + COL * ROW]
    im = Image.new('RGB', (COL * w, ROW * (h + 22)), (90, 90, 90)); d = ImageDraw.Draw(im)
    for i, f in enumerate(part):
        n = int(os.path.basename(f)[1:-4]); t = b['beats'][n] + 0.6 * b['period']
        x, y = (i % COL) * w, (i // COL) * (h + 22)
        im.paste(Image.open(f).convert('RGB').resize((w - 4, h)), (x + 2, y + 22))
        d.text((x + 6, y + 4), f'{t:.1f}s', fill=(255, 255, 255))
    im.save(f'out/sec_{k // (COL * ROW)}.png')
print('partes:', (len(fs) + COL * ROW - 1) // (COL * ROW))
