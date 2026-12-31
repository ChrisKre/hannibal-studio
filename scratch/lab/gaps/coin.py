# python coin.py PHOTO.jpg OUT.mp4 (silent; with seconds behind it, stills). The coin on a dark ground: a light walks over it, it turns, a cent lies beside it. The light is ours, the relief is the photo's.
import numpy as np, os, subprocess, sys
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import gaussian_filter,binary_fill_holes
W,H,FPS,T=1280,720,24,20.0
im=Image.open(sys.argv[1]).convert('L'); a=np.asarray(im).astype(float)/255
def side(x0,x1):
    s=a[:,x0:x1]; m=s<0.985; m=binary_fill_holes(gaussian_filter(m.astype(float),2)>.5)
    ys,xs=np.where(m); s=s[ys.min():ys.max()+1,xs.min():xs.max()+1]; m=m[ys.min():ys.max()+1,xs.min():xs.max()+1]
    R=520; g=np.asarray(Image.fromarray((s*255).astype('uint8')).resize((R,R),Image.LANCZOS)).astype(float)/255
    k=np.asarray(Image.fromarray((m*255).astype('uint8')).resize((R,R),Image.LANCZOS)).astype(float)/255
    h=gaussian_filter(g,5); gy,gx=np.gradient(h*22); return g,k,gx,gy
head,ele=side(0,400),side(402,800)
F=lambda s,b=True: ImageFont.truetype(os.path.join(os.path.dirname(__file__),'../../../src/web/fonts/')+('Alegreya.ttf' if b else 'AlegreyaSans-Bold.ttf'),s)
sm=lambda t,a,b: (lambda x:x*x*(3-2*x))(np.clip((t-a)/(b-a),0,1))
rng=np.random.default_rng(3); n=gaussian_filter(rng.normal(size=(H,W)),(1.2,5))+2.2*gaussian_filter(rng.normal(size=(H,W)),26)*18
base=np.stack([(34+n*3)*c for c in(1.0,.80,.58)],-1)
yy,xx=np.mgrid[0:H,0:W]
def frame(t):
    turn=sm(t,8.2,9.6); ang=np.pi*turn
    s=ele if ang<np.pi/2 else head; sx=max(abs(np.cos(ang)),.03)
    R=int(520*(1+.05*t/T)); w=max(int(R*sx),6)
    la=-2.6+2.4*sm(t,0,7.5)+.9*sm(t,9,T); lx,ly=np.cos(la),np.sin(la)
    g,k,gx,gy=s;
    v,u=np.mgrid[-1:1:520j,-1:1:520j]; band=np.exp(-(((u*lx+v*ly)-.35)/.75)**2); lit=np.clip(g**1.15*(.42+.78*band)*(1-.55*(gx*lx+gy*ly)),0,1)
    c=np.stack([lit*255*1.0,lit*255*.95,lit*255*.86],-1).clip(0,255)
    ci=Image.fromarray(np.dstack([c,k*255]).astype('uint8'),'RGBA').resize((w,R),Image.LANCZOS)
    cx,cy=470,350
    gl=np.exp(-(((xx-cx-lx*-160)/430)**2+((yy-cy-ly*-120)/330)**2))
    b=base*(.35+1.5*gl[...,None])
    sd=np.exp(-np.clip(np.hypot((xx-cx+lx*26)/max(sx,.12),yy-cy-ly*-26)-R/2+8,0,None)/16); b=b*(1-.75*sd[...,None])
    p=Image.fromarray(b.clip(0,255).astype('uint8')); p.paste(ci,(cx-w//2,cy-R//2),ci); d=ImageDraw.Draw(p,'RGBA')
    q=sm(t,11.4,12.4)
    if q>0:
        # drawn to the same scale: coin 13 mm = R, a euro cent 16.25 mm
        D=R*16.25/13*.36; r=R*.36; ox,oy=930,470; al=int(255*q)
        d.ellipse([ox-D/2,oy-D/2,ox+D/2,oy+D/2],outline=(214,150,96,al),width=3)
        mini=Image.fromarray(np.dstack([c,k*255*q]).astype('uint8'),'RGBA').resize((int(r),int(r)),Image.LANCZOS); p.paste(mini,(int(ox-r/2),int(oy-r/2)),mini)
        d.text((ox+D/2+18,oy-34),'1 Cent',font=F(24),fill=(226,170,120,al)); d.text((ox+D/2+18,oy+2),'16 mm',font=F(20,0),fill=(226,170,120,al))
    q=sm(t,1.2,2.2); al=int(255*q); x=820
    d.text((x,150),'Silbermünze',font=F(46),fill=(240,228,200,al)); d.text((x,204),'geprägt in Spanien,',font=F(27,0),fill=(222,206,172,al)); d.text((x,236),'237 bis 209 v. Chr.',font=F(27,0),fill=(222,206,172,al)); d.text((x,268),'13 Millimeter breit',font=F(27,0),fill=(222,206,172,al))
    d.text((24,H-30),'Foto: Classical Numismatic Group, Inc., www.cngcoins.com, CC BY-SA 2.5 (beschnitten, Licht bearbeitet)',font=F(16,0),fill=(200,190,165,200))
    fade=sm(t,0,.7); return (np.asarray(p).astype(float)*fade).astype('uint8')
if len(sys.argv)>3:
    for t in map(float,sys.argv[3:]): Image.fromarray(frame(t)).save(f'{sys.argv[2]}-{t}.png')
else:
    f=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-c:v','libx264','-crf','16','-pix_fmt','yuv420p',sys.argv[2]],stdin=subprocess.PIPE)
    for i in range(int(T*FPS)): f.stdin.write(frame(i/FPS).tobytes())
    f.stdin.close(); f.wait()
