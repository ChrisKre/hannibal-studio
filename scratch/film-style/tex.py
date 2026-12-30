import json,random
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import numpy as np
d=json.load(open('/home/user/hannibal-studio/scratch/data-clips/.cache/names.json'))
n=[p[0] for p in d['places'] if p[4] in(1,2) and len(p[0])<17 and all(ord(c)<256 for c in p[0])]
random.seed(4); rs=np.random.RandomState(1)
def page(out,col,cols=4,size=44,paper=(238,230,212),ink=(28,25,24),red=()):
    W,H=2048,2896; im=Image.new('RGB',(W,H),paper); a=np.array(im).astype(float)
    g=np.array(Image.fromarray((rs.rand(90,64)*255).astype('uint8')).resize((W,H),3)).astype(float)-127
    a+=g[...,None]*.06+rs.normal(0,3,(H,W,1)); im=Image.fromarray(a.clip(0,255).astype('uint8')); dr=ImageDraw.Draw(im); f=ImageFont.truetype(f'/tmp/w/f/{col}.ttf',size)
    y=30
    while y<H-30:
        for c in range(cols):
            w=random.choice(n); x=40+c*(W-60)/cols
            dr.text((x+random.randint(-3,3),y+random.randint(-2,2)),w,font=f,fill=ink)
            pass
        y+=int(size*1.32)
    im.save(out)
page('/tmp/w/f/list.png','elite'); page('/tmp/w/f/list2.png','courierb',3,60)
page('/tmp/w/f/map.png','courier',5,34,(226,214,190))
im=Image.open('/tmp/w/f/list.png').convert('RGB')
Image.fromarray((np.array(im)*np.array([1,.42,.33])).clip(0,255).astype('uint8')).save('/tmp/w/f/listred.png')
