# Copies the stills used by the highlight frames into assets/ (python -I prep.py).
# Sources are finished renders from the other studio projects; nothing here is generated.
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent
VC = ROOT.parent
CAND = ROOT / 'cand'  # frames grabbed from the reels with ffmpeg-static (see README)
CAP = VC / 'apresentacao_marca' / 'capture'
OUT = ROOT / 'assets'
OUT.mkdir(exist_ok=True)

SRC = {
    # 9:16 stills
    'traco': VC / 'showreel/out/still_10.30.png',
    'parar': CAND / 'nm_22.png',
    'grade': CAND / 'nm_34.png',
    'api': CAND / 'api_8.png',
    'api_iso': CAND / 'api_2.png',
    'er': CAND / 'er_10.png',
    'papel': CAND / 'sk_3.png',
    'vhs': CAND / 'vj_9.png',
    'vidro': CAND / 'am_44.png',
    'flores': VC / 'natureza_flores/out/still_15.40.png',
    'api_v1': VC / 'api-cardapio/v1/poster-v1.jpg',
    # contact sheet + site captures (16:10)
    'contato': VC / 'showreel/out/contact.png',
    'cura': CAP / 'cura/f0005.jpg',
    'flori_loja': CAP / 'flori_shop/f0005.jpg',
}

for name, src in SRC.items():
    im = Image.open(src).convert('RGB')
    im.thumbnail((1400, 1400), Image.LANCZOS)
    im.save(OUT / f'{name}.jpg', quality=92)
    print(f'{name:12s} {im.size}  <- {src.relative_to(VC)}')
