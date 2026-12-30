from PIL import Image,ImageDraw,ImageFont
import sys; sys.argv=['x']
import json,math,numpy as np,random
sys.path.insert(0,'/tmp/w')
from lib import places,germany,polys
lit=[p for p in places if p[4] in(1,2)]
C,Rw=32,97; cw,ch=256,84
def atlas(out,font,bg,fg,sz,border=False):
    im=Image.new('RGB',(C*cw,Rw*ch),bg); d=ImageDraw.Draw(im)
    for i,p in enumerate(lit):
        x,y=(i%C)*cw,(i//C)*ch; s=sz; nm=p[0] if all(ord(c)<256 for c in p[0]) else p[0].split(' - ')[0].split('/')[0].strip(); f=ImageFont.truetype(f'/tmp/w/f/{font}.ttf',s)
        while f.getlength(nm)>cw-34: s-=2; f=ImageFont.truetype(f'/tmp/w/f/{font}.ttf',s)
        if border: d.rounded_rectangle((x+7,y+7,x+cw-8,y+ch-8),12,outline=fg,width=4)
        d.text((x+cw/2,y+ch/2),nm,font=f,fill=fg,anchor='mm')
    im.save(out)
atlas('/tmp/w/f/at_paper.png','elite',(240,232,214),(28,25,24),46); atlas('/tmp/w/f/at_sign.png','barlow',(255,200,0),(14,14,14),50,True)
S=4096; k=S/9.6  # 9.6 units wide, centre 0,0
def base(out,land,sea,dot,line):
    im=Image.new('RGB',(S,S),sea); d=ImageDraw.Draw(im); g=germany(); P=lambda c:(S/2+c[0]*k,S/2-c[1]*k)
    for p in polys(g):
        d.polygon([P(c) for c in p.exterior.coords],fill=land); d.line([P(c) for c in p.exterior.coords],fill=line,width=5)
    a=np.array(im)
    for n,x,y,s,t in places:
        X,Y=P((x,y)); r=[1,1,2,4][s]; X=int(X);Y=int(Y); a[Y-r:Y+r+1,X-r:X+r+1]=dot
    Image.fromarray(a).save(out)
base('/tmp/w/f/base_paper.png',(236,227,207),(214,201,176),(70,62,56),(40,34,30))
base('/tmp/w/f/base_steel.png',(120,124,128),(70,73,77),(38,40,43),(20,20,20))
