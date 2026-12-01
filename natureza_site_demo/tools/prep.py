# Slices the full-page captures into JPG tiles (canvas-safe sizes) and writes assets/pages.js
# run: python3 tools/prep.py
import json, os
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CAP, OUT = os.path.join(ROOT, 'assets', 'cap'), os.path.join(ROOT, 'assets', 'pg')
os.makedirs(OUT, exist_ok=True)
L = json.load(open(os.path.join(CAP, 'layout.json')))
TILE = 3000
pages = {}
for name in ['home', 'prod', 'prod_gift', 'prod_gift_filled', 'drawer', 'drawer2', 'checkout', 'checkout_filled']:
    im = Image.open(os.path.join(CAP, name + '.png')).convert('RGB')
    w, h = im.size
    tiles = []
    for i, y in enumerate(range(0, h, TILE)):
        th = min(TILE, h - y)
        f = f'{name}_{i}.jpg'
        im.crop((0, y, w, y + th)).save(os.path.join(OUT, f), quality=90, subsampling=0)
        tiles.append([y, th, 'assets/pg/' + f])
    pages[name] = {'w': w, 'h': h, 'tiles': tiles, 'boxes': L.get(name, {}).get('boxes', {})}
    print(name, w, h, len(tiles))
home = Image.open(os.path.join(CAP, 'home.png')).convert('RGB')
bg = home.getpixel((20, 1100 * 3 // 1))
print('bg sample', '#%02x%02x%02x' % bg)
out = {'dpr': L['dpr'], 'cssW': L['width'], 'today': L.get('today'), 'pages': pages}
open(os.path.join(ROOT, 'assets', 'pages.js'), 'w').write('window.PAGES = ' + json.dumps(out) + ';\n')
