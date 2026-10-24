# Cutouts for b-roll stickers (key out flat backgrounds) and lime-ready scribble masks from the supplied sheet.
from PIL import Image,ImageFilter
import numpy as np
from scipy import ndimage
A='assets/'
def key(src,dst,bg=None,tol=60,soft=40,crop=None):
    im=Image.open(A+src).convert('RGB')
    if crop:im=im.crop(crop)
    a=np.asarray(im).astype(float)
    if bg is None:bg=np.median(np.concatenate([a[:6].reshape(-1,3),a[-6:].reshape(-1,3),a[:,:6].reshape(-1,3),a[:,-6:].reshape(-1,3)]),0)
    d=np.sqrt(((a-bg)**2).sum(2));al=np.clip((d-tol)/soft,0,1)
    # keep only the largest connected subject, fill holes
    m=al>.5;lab,n=ndimage.label(m);
    if n:
        sizes=ndimage.sum(m,lab,range(1,n+1));keep=np.isin(lab,1+np.flatnonzero(sizes>sizes.max()*.04));keep=ndimage.binary_fill_holes(keep)
        al=np.where(keep,np.maximum(al,ndimage.binary_erosion(keep,iterations=3)),0)
    out=np.dstack([a,al*255]).astype(np.uint8);Image.fromarray(out,'RGBA').save(A+dst)
    print(dst,im.size,bg)
key('9b0d17bcba18ed01104db547746ce27f.jpg','cut_keyboard.png',tol=70)
key('4cc29149d259e37cb33034bd61eb83d3.jpg','cut_tv.png',tol=70)
key('comp_check.jpg','cut_computer.png',tol=80)
key('mao_grid.jpg','cut_hand.png',tol=90)
# scribbles: dark strokes on cream -> white alpha masks, one PNG per big component cluster
im=np.asarray(Image.open(A+'140507928f7405b0d3c930a3046013bb.jpg').convert('L')).astype(float)
ink=np.clip((180-im)/90,0,1);ink[900:]=0  # skip the 'free font' footer and QR
m=ndimage.binary_dilation(ink>.3,iterations=9);lab,n=ndimage.label(m);objs=ndimage.find_objects(lab)
boxes=sorted([(s[0].start,s[1].start,s[0].stop,s[1].stop) for s in objs if (s[0].stop-s[0].start)*(s[1].stop-s[1].start)>3500],key=lambda b:(b[0]//80,b[1]))
for i,(y0,x0,y1,x1) in enumerate(boxes):
    a=ink[y0:y1,x0:x1]*(lab[y0:y1,x0:x1]>0)
    Image.fromarray(np.dstack([np.full(a.shape+(3,),255),a*255]).astype(np.uint8),'RGBA').save(A+f'scrib_{i:02d}.png')
print(len(boxes),'scribbles')
# hand sticker: everything reachable from the border without crossing the white outline is background
im=Image.open(A+'mao_grid.jpg').convert('RGB');a=np.asarray(im).astype(float)
white=(a.min(2)>200);bgc=~ndimage.binary_dilation(white,iterations=1)
lab,n=ndimage.label(bgc);border=set(np.unique(np.r_[lab[0],lab[-1],lab[:,0],lab[:,-1]]))-{0}
bg=np.isin(lab,list(border));al=ndimage.gaussian_filter((~bg).astype(float),.8)
Image.fromarray(np.dstack([a,al*255]).astype(np.uint8),'RGBA').save(A+'cut_hand.png')
# where is the phone screen? darkest big quad inside the sticker
dark=(a.mean(2)<75)&~bg;lab2,n2=ndimage.label(ndimage.binary_closing(dark,iterations=4));s=ndimage.sum(dark,lab2,range(1,n2+1));k=1+int(np.argmax(s))
ys,xs=np.nonzero(lab2==k);pts=np.c_[xs,ys]
for f in [lambda p:p[:,0]+p[:,1],lambda p:p[:,0]-p[:,1],lambda p:-p[:,0]-p[:,1],lambda p:p[:,1]-p[:,0]]:print('corner',pts[np.argmax(f(pts))])
# punch the phone screen out so code can draw a live UI under the hand (fingers stay on top)
from PIL import ImageDraw
SCREEN=[(364,58),(626,64),(547,638),(287,620)]
h=Image.open(A+'cut_hand.png');m=Image.new('L',h.size,0);ImageDraw.Draw(m).polygon(SCREEN,fill=255);m=m.filter(ImageFilter.GaussianBlur(1.2))
al=np.asarray(h)[:,:,3].astype(float)*(1-np.asarray(m)/255);h.putalpha(Image.fromarray(al.astype(np.uint8)));h.save(A+'cut_hand_screen.png')
