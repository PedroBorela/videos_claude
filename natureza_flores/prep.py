# Asset prep: picks the source photos, normalises size/orientation, cuts the brand symbol masks
# and keys the Canva watercolour illustrations onto alpha. Output → assets/  (run: python prep.py)
import os, json
import numpy as np
import pillow_heif
from PIL import Image, ImageOps, ImageFilter

pillow_heif.register_heif_opener()
ROOT = os.path.dirname(os.path.abspath(__file__))
A = os.path.join(ROOT, 'assets')
os.makedirs(os.path.join(A, 'img'), exist_ok=True)

IMG = r"C:/Users/pbore/OneDrive/Área de Trabalho/04_Clientes_Freelas/Floricultura_NaturezaEmFlores/FLORICULTURA/imagens/"
GEN = IMG + "imagens geradas/"
CHAT = r"C:/Users/pbore/AppData/Local/Temp/claude/C--projetos-dev-videos-claude/4399be5d-1b4b-42b2-b975-acdccc983c82/images/"
PLANTS = r"C:/projetos_dev/flori/projeto_catalogo/floriculturaCatalogoAntiGravity/public/plants/"

PHOTOS = {
    'rosa':      GEN + 'rv.png',
    'rosas':     GEN + 'Faa_uma_imagem_hero_comercial_de_alta_qualidade_de_delpmaspu.png',
    'campo':     CHAT + '9.jpg',
    'importadas': CHAT + '18.jpg',
    'girassois': CHAT + '19.webp',
    'orquideas': CHAT + '20.webp',
    'vasos':     CHAT + '22.webp',
    'chocolates': CHAT + '6.jpg',
    'pelucias':  CHAT + '23.webp',
    'cestas':    CHAT + '5.jpg',
    'noiva':     CHAT + '24.webp',
    'arranjos':  CHAT + '12.jpg',
    'montagem':  r"C:/Users/pbore/Downloads/IMG_1628.HEIC",
    'entrega':   CHAT + '25.webp',
    'casa':      CHAT + '21.webp',
    # wall extras
    'coracao':   GEN + 'core.png',
    'vangogh':   GEN + 'van.png',
    'teamo':     CHAT + '13.jpg',
    'lirios':    CHAT + '7.jpg',
    'loja':      IMG + 'assets/WhatsApp Image 2026-03-01 at 21.00.29 (3).jpeg',
    'fachada':   CHAT + '26.webp',
    'azuis':     IMG + 'bqazul4.jpg',
    'girassol2': CHAT + '8.jpg',
    'coloridas': IMG + 'assets/WhatsApp Image 2026-03-01 at 22.49.01.jpeg',
    'macro':     CHAT + '10.jpg',
    'mix':       CHAT + '11.jpg',
}

def save_photo(key, src, longest=2000):
    im = ImageOps.exif_transpose(Image.open(src)).convert('RGB')
    s = min(1.0, longest / max(im.size))
    if s < 1: im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    im.save(os.path.join(A, 'img', key + '.jpg'), quality=92)
    return im.size

meta = {k: save_photo(k, v) for k, v in PHOTOS.items()}

# ---- brand symbol: colour versions + solid silhouette (holes filled) for iris masks
SYM = IMG + 'simbolos/'
def sym(src, out, size=1400):
    im = Image.open(SYM + src).convert('RGBA').resize((size, size), Image.LANCZOS)
    im.save(os.path.join(A, out)); return im
sym('Símbolo - Laranja.png', 'sym_or.png')
sym('Símbolo - Verde.png', 'sym_gr.png')
# ---- wordmark (orange/green) + where the symbol sits inside it
logo = Image.open(SYM + 'Naturez em Flores.png').convert('RGBA')
logo = logo.resize((2400, round(2400 * logo.height / logo.width)), Image.LANCZOS)
la = np.array(logo)
green = (la[..., 3] > 128) & (la[..., 1] > la[..., 0])
ys, xs = np.where(green[:, : logo.width // 4])   # symbol lives in the left quarter, lower line
box = [int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1]
logo.save(os.path.join(A, 'logo.png'))
meta['_logo'] = {'size': logo.size, 'symBox': box}

# ---- Canva watercolours (cream page → alpha)
CANVA = os.path.join(ROOT, 'out', 'canva')
WC = {'wc_girassol': ('hi1.png', (0, 450, 1100, 1900)),
      'wc_rosa': ('hi2.png', (1296, 600, 1750, 1950)),
      'wc_tulipa': ('hi3.png', (150, 200, 790, 1550))}
for key, (f, crop) in WC.items():
    im = np.asarray(Image.open(os.path.join(CANVA, f)).convert('RGB').crop(crop)).astype(np.float32) / 255
    bg = np.median(np.concatenate([im[:6].reshape(-1, 3), im[-6:].reshape(-1, 3)]), axis=0)
    chroma = im.max(-1) - im.min(-1)
    dark = np.clip((bg.mean() - im.mean(-1) - 0.12) / 0.3, 0, 1)
    a = np.clip(np.maximum((chroma - 0.11) / 0.14, dark), 0, 1)
    a = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))).astype(np.float32) / 255
    col = np.clip((im - (1 - a[..., None]) * bg) / np.maximum(a[..., None], 0.05), 0, 1)
    rgba = np.dstack([col, a])
    ys, xs = np.where(a > 0.1)
    rgba = rgba[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    Image.fromarray((rgba * 255).astype(np.uint8), 'RGBA').save(os.path.join(A, key + '.png'))
    meta[key] = [int(rgba.shape[1]), int(rgba.shape[0])]

json.dump(meta, open(os.path.join(A, 'meta.json'), 'w'), indent=1)
print(json.dumps(meta))
