# python contato.py [saida]  -> folha de contato 3x2 dos slides (out/contact.png por padrão)
import sys
from PIL import Image

saida = sys.argv[1] if len(sys.argv) > 1 else 'out/contact.png'
w, h, g = 540, 675, 16
sh = Image.new('RGB', (w * 3 + g * 4, h * 2 + g * 3), (60, 60, 60))
for i in range(6):
    im = Image.open(f'out/slides/{i + 1:02d}.png').convert('RGB').resize((w, h), Image.LANCZOS)
    sh.paste(im, (g + (i % 3) * (w + g), g + (i // 3) * (h + g)))
sh.save(saida, quality=90)
