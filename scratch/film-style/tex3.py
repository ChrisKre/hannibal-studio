from PIL import Image,ImageDraw,ImageFont
import random,json
d=json.load(open('/home/user/hannibal-studio/scratch/data-clips/.cache/names.json')); n=[p[0] for p in d['places'] if p[4] in(1,2) and len(p[0])<15 and all(ord(c)<256 for c in p[0])]; random.seed(8)
im=Image.open('/tmp/w/f/list.png').convert('RGB'); W,H=im.size; src=im.crop((W-40,0,W-4,H)).resize((W,H)); im=Image.blend(src,Image.new('RGB',(W,H),(238,230,212)),.6); dr=ImageDraw.Draw(im); f=ImageFont.truetype('/tmp/w/f/elite.ttf',84)
for r in range(24):
    y=60+r*115
    for x in(110,1110):
        if (r,x)!=(11,1110): dr.text((x,y),random.choice(n),font=f,fill=(28,25,24))
im.save('/tmp/w/f/cutpage.png')
s=Image.new('RGB',(800,116),(240,232,214)); ImageDraw.Draw(s).text((400,60),'Wendisch Wehningen',font=ImageFont.truetype('/tmp/w/f/elite.ttf',78),fill=(28,25,24),anchor='mm'); s.save('/tmp/w/f/strip.png')
