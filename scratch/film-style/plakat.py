import sys,random,math; sys.path.insert(0,'/tmp/w')
from lib import person,germany,polys,places,smooth,affinity,Polygon,box,Point,unary_union
import numpy as np, subprocess, io
from PIL import Image,ImageDraw
W,H=1920,1080; PA=(240,231,210); RED=(222,44,28); BLK=(24,20,22); YEL=(255,199,20)
S=2
class Ink:
    def __init__(s): s.im=Image.new('L',(W*S,H*S),0); s.d=ImageDraw.Draw(s.im)
    def add(s,g,v=255):
        for p in polys(g):
            s.d.polygon([(x*S,y*S) for x,y in p.exterior.coords],fill=v)
            for r in p.interiors: s.d.polygon([(x*S,y*S) for x,y in r.coords],fill=0)
    def arr(s): return np.array(s.im.resize((W,H),1)).astype(float)/255
def fig(kind,seed,x,y,h): return affinity.translate(affinity.scale(person(kind,seed),h/1.8,-h/1.8,origin=(0,0)),x,y)
rs=np.random.RandomState(2)
from scipy.ndimage import gaussian_filter as gf,shift
G1=gf(rs.normal(0,1,(H,W)),.7); G1/=G1.std(); G2=gf(rs.normal(0,1,(H,W)),5); G2/=G2.std()
def compose(inks,out,paper=PA):
    im=np.ones((H,W,3))*np.array(paper)/255
    for ink,col,(dx,dy) in inks:
        a=ink.arr() if isinstance(ink,Ink) else ink
        a=shift(gf(a,.6),(dy,dx),order=1,mode='nearest')
        cover=np.clip(a*(1-.13*np.clip(G1-1.0,0,1)*2-.05*np.clip(G2,0,2)),0,1)[...,None]
        c=np.array(col)/255; im=im*(1-cover)+(im**.25*c)*cover if col!=BLK else im*(1-cover*.95)+c*cover*.95*1
    im*=1+.02*G1[...,None]; Image.fromarray((im.clip(0,1)*255).astype('uint8')).save(out)
def hatch_shadow(g,ang,d,step,w): pass
def houses(x0,x1,y,h,seed):
    r=random.Random(seed); x=x0; g=[];win=[]
    while x<x1:
        w=r.uniform(.8,1.3)*h; hh=h*r.uniform(.5,.75); rf=h*r.uniform(.35,.55)
        g.append(Polygon([(x,y),(x+w,y),(x+w,y-hh),(x+w/2,y-hh-rf),(x,y-hh)])); g.append(box(x+w*.66,y-hh-rf*.95,x+w*.76,y-hh))
        for k in(.28,.68): win.append(box(x+w*k-h*.07,y-hh*.75,x+w*k+h*.07,y-hh*.35))
        x+=w*r.uniform(1.0,1.18)
    return unary_union(g),unary_union(win)
def a():
    red=Ink();blk=Ink();yel=Ink()
    red.add(box(0,0,W,H)); moon=Point(960,400).buffer(300,64)
    red.add(moon,0); yel.add(moon)
    # clock at eleven
    for k in range(12):
        t=affinity.rotate(box(952 if k%3 else 946,120,968 if k%3 else 974,150 if k%3 else 168),k*30,origin=(960,400)); blk.add(t)
    blk.add(affinity.rotate(Polygon([(950,410),(970,410),(964,240),(956,240)]),-30,origin=(960,400))); blk.add(Polygon([(950,420),(970,420),(963,165),(957,165)])); blk.add(Point(960,400).buffer(16))
    hs,win=houses(400,1530,800,120,4); blk.add(hs); blk.add(win,0); yel.add(win)
    red.add(win,0)
    ground=Polygon([(0,800),(W,800),(W,H),(0,H)]); blk.add(ground)
    # the two boots are the gate
    def leg(m):
        pts=[(330,-60),(560,-60),(520,330),(505,640),(500,900),(560,960),(720,985),(770,1040),(765,1085),(300,1085),(300,900),(290,600),(300,300)]
        p=Polygon(smooth(pts,6)).buffer(0); return affinity.scale(p,-1,1,origin=(960,0)) if m else p
    for m in(0,1): blk.add(leg(m).buffer(9),0); 
    for m in(0,1): blk.add(leg(m))
    hl=Polygon(smooth([(455,640),(478,640),(470,860),(500,935),(640,975),(560,975),(470,945),(445,860)],6)).buffer(0)
    for m in(0,1): 
        g=affinity.scale(hl,-1,1,origin=(960,0)) if m else hl; blk.add(g,0)
    p=fig('jacket',3,960,985,180); blk.add(p.buffer(5),0); red.add(ground.difference(p),0); yel.add(p)
    compose([(yel,YEL,(0,0)),(red,RED,(3,-2)),(blk,BLK,(-2,2))],'/tmp/w/o/plakat-a.png')
def b():
    red=Ink();blk=Ink();yel=Ink(); red.add(box(0,0,W,H))
    # light falls out of the sheet
    sh=affinity.rotate(box(800,70,1130,520),9); c=sh.centroid
    for k in range(0,360,20):
        ray=Polygon([(c.x,c.y)]+[(c.x+2600*math.cos(math.radians(k+d)),c.y+2600*math.sin(math.radians(k+d))) for d in(-4,4)]); red.add(ray,0); yel.add(ray)
    red.add(sh,0); yel.add(sh,0)
    for k in range(6): blk.add(affinity.rotate(box(850,150+k*52,1080-(k%3)*40,160+k*52),9,origin=(c.x,c.y)))
    for x,m in((190,1),(1730,1)):
        o=fig('officer',2,x,1890,1700); blk.add(o); red.add(o,0); yel.add(o,0)
        band=affinity.translate(affinity.scale(box(-.118,1.735,.118,1.765),1700/1.8,-1700/1.8,origin=(0,0)),x,1890); blk.add(band,0); red.add(band)
    r=random.Random(3)
    # arm that holds it
    arm=Polygon(smooth([(900,1100),(925,760),(905,560),(930,470),(965,440),(990,480),(1010,520),(1005,600),(1040,800),(1080,1100)],8)).buffer(0); red.add(arm.buffer(8),0); yel.add(arm.buffer(8),0); blk.add(arm)
    for row in range(3):
        for i in range(-1,14):
            p=fig(r.choice(['man','woman','jacket']),r.randrange(99),i*160+(row%2)*80+r.uniform(-20,20),1290+row*110+r.uniform(-20,20),620+row*60)
            blk.add(p.buffer(5),0); yel.add(p.buffer(5),0); red.add(p.buffer(5),0); blk.add(p)
    compose([(yel,YEL,(0,0)),(red,RED,(3,-2)),(blk,BLK,(-2,2))],'/tmp/w/o/plakat-b.png')
def c():
    red=Ink();blk=Ink();yel=Ink(); red.add(box(0,0,W,H)); k=205
    def P(x,y):
        a=math.radians(-14); x-=1.25;y-=1.2; return 960+k*(x*math.cos(a)-y*math.sin(a)),500-k*(x*math.sin(a)+y*math.cos(a))
    g=germany(); g2=unary_union([Polygon([P(*c) for c in p.exterior.coords]) for p in polys(g)]); red.add(g2,0)
    for n,x,y,s,t in places:
        X,Y=P(x,y)
        if not(-20<X<W+20 and -20<Y<H+20): continue
        if t in(1,2): pass
        else: blk.d.ellipse([(X-1.5-s)*S,(Y-1.5-s)*S,(X+1.5+s)*S,(Y+1.5+s)*S],fill=255)
    for n,x,y,s,t in places:
        if t in(1,2):
            X,Y=P(x,y); r=9; blk.d.ellipse([(X-r-3)*S,(Y-r-3)*S,(X+r+3)*S,(Y+r+3)*S],fill=255)
    for n,x,y,s,t in places:
        if t in(1,2):
            X,Y=P(x,y); r=8; blk.d.ellipse([(X-r)*S,(Y-r)*S,(X+r)*S,(Y+r)*S],fill=0); yel.d.ellipse([(X-r)*S,(Y-r)*S,(X+r)*S,(Y+r)*S],fill=255)
    compose([(yel,YEL,(0,0)),(red,RED,(3,-2)),(blk,BLK,(-2,2))],'/tmp/w/o/plakat-c.png')
if __name__=="__main__":
    for f in sys.argv[1]: globals()[f]()
