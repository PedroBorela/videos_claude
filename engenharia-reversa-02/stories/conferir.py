from PIL import Image,ImageOps,ImageDraw
from pathlib import Path
r=Path('engenharia-reversa-02/stories'); files=sorted(r.glob('0*.png')); sheet=Image.new('RGB',(4*288,512),'#0b0d12')
for i,f in enumerate(files):
 im=Image.open(f); print(f.name, im.size, im.mode); thumb=ImageOps.contain(im.convert('RGB'),(280,498));sheet.paste(thumb,(i*288+(288-thumb.width)//2,(512-thumb.height)//2))
sheet.save(r/'visao-geral.jpg',quality=94)
