# Cards of parchment for lab clips drawn in Python, after the signs of the studio (Almendra and Fondamento, src/web/fonts)
import numpy as np,cv2
from PIL import Image,ImageDraw,ImageFont
FONT=__file__.rsplit('/scratch/',1)[0]+'/src/web/fonts/';F={}
def font(n,s):
    if (n,s) not in F: F[n,s]=ImageFont.truetype(FONT+n,s)
    return F[n,s]
def card(im,x,y,lines,a=1.0,anchor='c',scale=1.0):
    if a<=0: return
    f=[font('Almendra-Bold.ttf',int(46*scale))]+[font('Fondamento.ttf',int(32*scale))]*(len(lines)-1)
    ws=[q.getlength(s) for q,s in zip(f,lines)];hs=[int(q.size*1.22) for q in f];w_=int(max(ws)+64*scale);h_=int(sum(hs)+40*scale)
    if anchor=='c': x-=w_/2
    if anchor=='r': x-=w_
    x,y=int(x),int(y);k=Image.new('RGBA',(w_+60,h_+60),(0,0,0,0));sh=Image.new('L',k.size,0);ImageDraw.Draw(sh).rectangle([32,36,32+w_,36+h_],fill=170)
    sh=Image.fromarray(cv2.GaussianBlur(np.array(sh),(0,0),9));k.paste((0,0,0,255),(0,0),sh);d=ImageDraw.Draw(k)
    pa=np.linspace(0,1,h_)[:,None,None]*np.array([-22,-26,-34])+np.array([243,229,196]);pa=np.broadcast_to(pa,(h_,w_,3))+np.random.default_rng(5).normal(0,2.2,(h_,w_,1))
    k.paste(Image.fromarray(np.clip(pa,0,255).astype(np.uint8)),(30,30))
    d.rectangle([37,37,22+w_,22+h_],outline=(150,60,38),width=2);d.rectangle([41,41,18+w_,18+h_],outline=(196,150,60),width=2)
    yy=30+20*scale
    for s,q,wd,hh in zip(lines,f,ws,hs): d.text((30+(w_-wd)/2,yy),s,font=q,fill=(38,23,13));yy+=hh
    if a<1: k.putalpha(k.getchannel('A').point(lambda v:int(v*a)))
    im.alpha_composite(k,(max(x-30,0),max(y-30,0)))
