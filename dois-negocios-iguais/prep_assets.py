from PIL import Image,ImageOps,ImageDraw
from pathlib import Path
base=Path('estudio/pedidos/2026-10-21-dois-negocios-iguais-qual-voce-chamaria/arquivos/assets')
files=list(base.glob('*'))+[Path('centralizar_div/ref')/n for n in ['mao_grid.jpg','recortes.jpg','comp_check.jpg']]+[Path('animacaozinha/assets/star_flat.png')]
out=Image.new('RGB',(1000,((len(files)+3)//4)*295),'#333333');d=ImageDraw.Draw(out)
for i,f in enumerate(files):
 im=Image.open(f).convert('RGB');im.thumbnail((240,255));x=(i%4)*250;y=(i//4)*295;out.paste(im,(x+(240-im.width)//2,y));d.text((x+5,y+258),str(i)+': '+f.name[:22],fill='white')
out.save('dois-negocios-iguais/out/assets-sheet.jpg')
