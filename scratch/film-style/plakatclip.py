import plakat as K
from plakat import *
import sys,os
i0,i1=int(sys.argv[1]),int(sys.argv[2]); os.makedirs('/tmp/w/seq/k',exist_ok=True)
ease=lambda k:(lambda k:1-(1-k)**3)(min(1,max(0,k)))
HS,WIN=houses(400,1530,800,120,4); WL=polys(WIN); random.Random(3).shuffle(WL)
def boot(m):
    sh=Polygon([(250,-60),(590,-60),(560,250),(515,420),(508,880),(530,905),(530,1010),(150,1010),(120,985),(135,935),(215,900),(290,850),(300,420),(262,250)]).buffer(-14).buffer(28,16).buffer(-14)
    so=box(112,1010,534,1040); g=unary_union([sh,so]); return affinity.scale(g,-1,1,origin=(960,0)) if m else g
def shine(m):
    g=unary_union([LineString_([(470,440),(466,860)],10),LineString_([(470,300),(505,200)],8),LineString_([(180,960),(300,935)],7)]); return affinity.scale(g,-1,1,origin=(960,0)) if m else g
from shapely.geometry import LineString
def LineString_(p,w): return LineString(p).buffer(w)
def inks(): 
    r,b,y=Ink(),Ink(),Ink(); r.add(box(0,0,W,H)); return r,b,y
def out(i,r,b,y):
    j=[(0,0),(2,1),(-1,2)][i%3]; compose([(y,YEL,j),(r,RED,(3-j[0],-2)),(b,BLK,(-2,2))],f'/tmp/w/seq/k/{i:04d}.png')
def gate(i,t):
    red,blk,yel=inks(); moon=Point(960,400).buffer(300,64); red.add(moon,0); yel.add(moon)
    for k in range(12): blk.add(affinity.rotate(box(952 if k%3 else 946,120,968 if k%3 else 974,150 if k%3 else 168),k*30,origin=(960,400)))
    m=min(0,-90+90*ease(t/1.6)); 
    blk.add(affinity.rotate(Polygon([(950,410),(970,410),(964,240),(956,240)]),-30+m/12,origin=(960,400))); blk.add(affinity.rotate(Polygon([(950,420),(970,420),(963,165),(957,165)]),m,origin=(960,400))); blk.add(Point(960,400).buffer(16))
    on=[w for k,w in enumerate(WL) if t<3.4+k*.17 or k==len(WL)-1]; wi=unary_union(on)
    blk.add(HS); blk.add(wi,0); yel.add(wi); red.add(wi,0); ground=Polygon([(0,800),(W,800),(W,H),(0,H)]); blk.add(ground)
    p=fig('jacket',3,960,985,180)
    for s in(0,1):
        d=ease((t-1.75-s*.75)/.28); 
        if d<=0: continue
        g=affinity.translate(boot(s),0,-1150*(1-d)); q=affinity.translate(shine(s),0,-1150*(1-d)); blk.add(g.buffer(8),0); red.add(g.buffer(8),0); yel.add(g.buffer(8),0); blk.add(g); blk.add(q,0)
    blk.add(p.buffer(5),0); red.add(p.buffer(5),0); yel.add(p); out(i,red,blk,yel)
CR=[]
_r=random.Random(3)
for row in range(3):
    for k in range(-1,14): CR.append((fig(_r.choice(['man','woman','jacket']),_r.randrange(99)*3+1,k*160+(row%2)*80+_r.uniform(-20,20),1290+row*110+_r.uniform(-20,20),620+row*60),_r.random()*6,row))
def meet(i,t):
    red,blk,yel=inks(); u=520*(1-ease((t-.3)/.7)); sh=affinity.translate(affinity.rotate(box(800,70,1130,520),9),0,u); c=sh.centroid
    # the light of the lamp, one cone
    cone=Polygon([(930,-20),(1000,-20),(1750,1080),(180,1080)]); red.add(cone,0); yel.add(cone)
    red.add(sh,0); yel.add(sh,0)
    for k in range(6): blk.add(affinity.rotate(box(c.x-115,c.y-145+k*52,c.x+115-(k%3)*40,c.y-135+k*52),9,origin=(c.x,c.y)))
    for x in(190,1730):
        o=fig('officer',2,x,1890,1700); blk.add(o); red.add(o,0); yel.add(o,0); band=affinity.translate(affinity.scale(box(-.118,1.735,.118,1.765),1700/1.8,-1700/1.8,origin=(0,0)),x,1890); blk.add(band,0); red.add(band)
    arm=affinity.translate(unary_union([Polygon([(905,1500),(918,760),(1010,760),(1030,1500)]),box(905,730,1025,775),Polygon(smooth([(922,740),(915,600),(935,540),(960,505),(985,515),(990,560),(1012,600),(1008,740)],8)).buffer(0)]),0,u); blk.add(arm.buffer(8),0); red.add(arm.buffer(8),0); yel.add(arm.buffer(8),0); blk.add(arm); blk.add(affinity.translate(box(912,722,1018,730),0,u),0)
    for p,ph,row in CR:
        p=affinity.translate(p,0,5*math.sin(t*2.2+ph)*(row!=2)); 
        for q in(blk,yel,red): q.add(p.buffer(5),0)
        blk.add(p)
    out(i,red,blk,yel)
G=germany(); LIT=[p for p in places if p[4] in(1,2)]; OT=[p for p in places if p[4] not in(1,2)]
def land(i,t):
    red,blk,yel=inks(); z=ease(t/9)*.5+t/22; k=165+95*z; a=math.radians(-8-8*z); cx,cy=1.0+.25*z,.75+.6*z
    P=lambda x,y:(960+k*((x-cx)*math.cos(a)-(y-cy)*math.sin(a)),520-k*((x-cx)*math.sin(a)+(y-cy)*math.cos(a)))
    g=unary_union([Polygon([P(*c) for c in p.exterior.coords]) for p in polys(G)]); red.add(g,0)
    for n,x,y,s,_ in OT:
        X,Y=P(x,y); r=1.1+s*.9
        if -9<X<W+9 and -9<Y<H+9: blk.d.ellipse([(X-r)*S,(Y-r)*S,(X+r)*S,(Y+r)*S],fill=255)
    L=[(P(x,y),ease((t-.1-((x*-.35-y*.25)+1.6)/2.6*1.9)/.3)*7) for n,x,y,s,_ in LIT]
    for (X,Y),r in L:
        if r>0: blk.d.ellipse([(X-r-2.4)*S,(Y-r-2.4)*S,(X+r+2.4)*S,(Y+r+2.4)*S],fill=255)
    for (X,Y),r in L:
        if r>0:
            for q,v in((blk,0),(yel,255)): q.d.ellipse([(X-r)*S,(Y-r)*S,(X+r)*S,(Y+r)*S],fill=v)
    out(i,red,blk,yel)
for i in range(i0,i1):
    if os.path.exists(f'/tmp/w/seq/k/{i:04d}.png'): continue
    t=i/12
    if t<6.6: gate(i,t)
    elif t<10: meet(i,t-6.6)
    else: land(i,t-10)
