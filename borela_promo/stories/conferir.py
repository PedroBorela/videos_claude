from PIL import Image,ImageOps
from pathlib import Path
r=Path('borela_promo/stories');files=sorted(r.glob('0*.png'));sheet=Image.new('RGB',(1152,512),'#141416')
for i,f in enumerate(files):
 im=Image.open(f);print(f.name,im.size);thumb=ImageOps.contain(im.convert('RGB'),(280,498));sheet.paste(thumb,(i*288+(288-thumb.width)//2,(512-thumb.height)//2))
sheet.save(r/'visao-geral.jpg',quality=94)
