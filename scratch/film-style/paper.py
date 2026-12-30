from lib import *
P=lambda:None
def mats():
    P.a=mat('list',img=F+'list.png',rough=.85,trans=.28,bump=.12,bscale=9,spec=.2)
    P.b=mat('list2',img=F+'list2.png',rough=.85,trans=.28,bump=.12,bscale=9,spec=.2)
    P.floor=mat('fl',img=F+'list2.png',rough=.9,bump=.15,bscale=3,spec=.15)
    P.red=mat('red','#c22a1c',rough=.8,trans=.2,bump=.1); P.blk=mat('blk','#16130f',rough=.8,bump=.1)
    P.redl=mat('redl',img=F+'listred.png',rough=.8,trans=.2)
    P.carbon=mat('carbon','#1a1d3a',rough=.28,bump=.5,bscale=2)
    P.white=mat('white','#f3ead6',rough=.85,trans=.3); P.glow=mat('glow',(1,.75,.4),emit=(1,.62,.25),est=5)
def house(M,w,d,h,r,seed,light=True,roofred=False):
    R_=random.Random(seed); m=R_.choice([P.a,P.b]); uo=(R_.random(),R_.random())
    win=lambda cx,z,s=.24:unary_union([box(cx-s/2,z,cx-.012,z+.15),box(cx+.012,z,cx+s/2,z+.15),box(cx-s/2,z+.174,cx-.012,z+.33),box(cx+.012,z+.174,cx+s/2,z+.33)])
    gable=Polygon([(-w/2,0),(w/2,0),(w/2,h),(0,h+r),(-w/2,h)])
    front=gable.difference(unary_union([win(-w/4,.38),win(w/4,.38),win(0,h+.12,.2)]))
    side=box(-d/2,0,d/2,h).difference(unary_union([win(-d/4,.38),win(d/4,.38)]))
    sheet(front,m,M@T(0,-d/2,0)@UP,uvo=uo); sheet(gable,m,M@T(0,d/2,0)@UP,uvo=uo)
    for s in(-1,1): sheet(side,m,M@T(s*w/2,0,0)@R('Z',90)@UP,uvo=(uo[0]+.3*s,uo[1]))
    L=math.hypot(w/2,r)+.16; an=math.degrees(math.atan2(r,w/2))
    rm=P.redl if roofred else R_.choice([P.a,P.b])
    for s in(-1,1): sheet(box(-d/2-.12,0,d/2+.12,L),rm,M@basis((0,-s,0),(s*(w/2),0,-r),(0,0,h+r+.02)),uvo=(uo[1],uo[0]))
    cx=w*.22; sheet(box(-.1,0,.1,.5),m,M@T(cx,.2,h+r*.55)@UP,th=.2)
    if light: point(M@Vector((0,0,.55)),14 if light is True else light,r=.12)
def strip_fence(a,b,h=1.7,rows=9,seed=0):
    a=Vector(a);b=Vector(b);L=(b-a).length;ang=math.degrees(math.atan2(b.y-a.y,b.x-a.x)); r=random.Random(seed)
    M=T(*a)@R('Z',ang)
    n=max(1,round(L/1.6))
    for i in range(n+1): sheet(box(-.045,0,.045,h+.12),P.blk,M@T(L*i/n,0,0)@UP,th=.05)
    for k in range(rows):
        z=.12+k*(h-.15)/(rows-1); sheet(box(0,-.042,L,.042),P.b,M@T(0,-.04 if k%2 else .04,z)@UP@R('Z',r.uniform(-.15,.15)),th=.008,uvo=(r.random(),(r.randrange(36)*79+30+30)/2896+0.0068),uv=6)
def tower(M,h=4.2):
    for sx in(-1,1):
        for sy in(-1,1): sheet(box(-.05,0,.05,h),P.blk,M@T(sx*.45,sy*.45,0)@UP,th=.06)
    for z in(0.3,1.6,2.9):
        for sx in(-1,1): sheet(Polygon([(-.45*sx,z),(-.37*sx,z),(.45*sx,z+1.2),(.37*sx,z+1.2)]).buffer(0),P.blk,M@T(0,-.45,0)@UP,th=.02)
    cab=box(-.7,0,.7,.95).difference(box(-.55,.42,.55,.8))
    for a in(0,90,180,270): sheet(cab,P.b,M@T(0,0,h)@R('Z',a)@T(0,-.7,0)@UP)
    sheet(box(-.9,-.9,.9,.9),P.a,M@T(0,0,h+1)); sheet(box(-.75,-.75,.75,.75),P.a,M@T(0,0,h))
def rueter(cl=0.6):
    # floor: one page, bending up behind like a studio sweep
    sheet(box(-40,-30,40,60),P.floor,T(0,0,0),th=0,uv=9)
    vs=village(16,5); r=random.Random(9)
    pos=[(-2.6,2.2,12),(2.9,2.6,-14),(-5.6,3.4,25),(6.1,3.9,-22),(-3.6,6.0,-8),(3.4,6.3,10),(-7.9,6.8,20),(7.6,7.6,-12),(-.4,9.8,3),(-4.8,10.4,-15),(4.8,10.8,12),(-9.5,11,10),(9.8,11.6,-8),(-2.2,13.8,6),(2.6,14.4,-5),(6.6,15,3)]
    for i,((w,d,h,ro),(x,y,a)) in enumerate(zip(vs,pos)): house(T(x,y,0)@R('Z',a),w,d,h,ro,i,light=(14 if i%4!=2 else False),roofred=(i in(1,)))
    return pos
def gate(o,w=1.55,h=2.1):
    for s in(-1,1):
        M=T(s*w,0,0)@R('Z',(0 if s<0 else 180)+s*o)
        fr=box(0,.1,w-.03,h).difference(box(.07,.17,w-.1,h-.07))
        sheet(fr,P.blk,M@UP,th=.045)
        for k in range(9): sheet(box(.05,-.04,w-.08,.04),P.b,M@T(0,0,.32+k*.2)@UP,th=.008,uvo=(.13*k,(k*4*79+60)/2896+.0068))
        sheet(box(-.09,0,.09,h+.35),P.blk,T(s*(w+.1),0,0)@UP,th=.12)
if __name__=='__main__':
    w=sys.argv[1]; q=float(sys.argv[2]) if len(sys.argv)>2 else 1
    sz=(int(1920*q),int(1080*q)); reset(); mats()
    if w=='a':
        world(hexc('#6d6a66'),.22); rueter(); gate(38)
        strip_fence((-16,0,0),(-1.7,0,0),seed=1); strip_fence((1.7,0,0),(16,0,0),seed=2); tower(T(8.2,2.0,0))
        area((-9,-7,11),(0,3,0),2.5,900,hexc('#dfe6ff'))
        # someone comes home late
        sheet(person('jacket',3),P.blk,T(-.35,-2.7,0)@R('Z',-8)@UP,th=.02)
        cam((1.4,-8.2,1.55),(-.1,2,1.35),32,1.1,(0,-.5,1)); render(f'o/paper-a.png',*sz,exposure=.3)
    if w=='b':
        world(hexc('#5a4030'),.12)
        sheet(box(-20,-20,20,20),P.floor,T(),th=0,uv=7); sheet(box(-14,0,14,9),P.a,T(0,5.2,0)@UP,th=.02,uv=7)
        r=random.Random(5); k=0
        for row in range(6):
            for i in range(-6,7):
                if row==5 and abs(i)<1: pass
                x=i*.78+(row%2)*.39+r.uniform(-.08,.08); y=-2.9+row*.85
                kind=r.choice(['man','woman','man','woman','jacket']); k+=1
                if abs(x)<.5 and row>3: continue
                sheet(person(kind,k),P.a if k%3 else P.b,T(x,y,-.42+r.uniform(-.04,.04))@R('Z',r.uniform(-9,9))@UP,uvo=(r.random(),r.random()),uv=4)
        for x in(-3.1,3.1): sheet(affinity.scale(person('officer',2),1.18,1.18,origin=(0,0)),P.blk,T(x,3.9,.25)@UP,th=.03)
        sheet(box(-1.7,0,1.7,.75),P.b,T(0,3.7,.25)@UP); sheet(box(-1.7,0,1.7,.7),P.b,T(0,3.7,1.0))
        man=person('jacket',4); arm=Polygon([(.18,1.36),(.62,1.62),(.68,1.52),(.27,1.1)])
        sheet(unary_union([man,arm.buffer(.03)]),P.red,T(0,4.4,.42)@UP,uv=4)
        sheet(box(-.3,-.4,.3,.4),mat('leaf','#fff9ea',emit=(1,.95,.82),est=1.3),T(.72,4.3,2.25)@R('Z',6)@UP@R('Z',-7),th=.008)
        sheet(box(-3.6,-2,3.6,2),P.floor,T(0,4.2,.24),th=.05)
        sheet(Point(0,0).buffer(.5,48).difference(Point(0,0).buffer(.08)),P.blk,T(0,3.2,4.35),th=.03)
        point((0,3.2,4.2),330,(1,.72,.42),.14)
        area((0,-6,5),(0,1,1),3,60,(.7,.8,1))
        cam((-.5,-6.6,2.15),(.1,3.6,1.45),42,1.4,(0,4.2,1.8)); render(f'o/paper-b.png',*sz,exposure=.6)
    if w=='c':
        world(hexc('#8a8078'),.1); base(F+'base_paper.png',bump=.1,bscale=6)
        flags(mat('at',img=F+'at_paper.png',rough=.85,trans=.35),w=.15,h=.05,scale=lambda p:1.25)
        area((4.6,1.8,1.5),(.6,1.2,0),.5,95,(1,.8,.58)); area((-4,-3,6),(0,0,0),3,40,(.7,.8,1))
        cam((-.75,-.75,.75),(1.0,2.0,0),30,1.0,(.6,1.0,0)); render('o/paper-c.png',*sz,exposure=.4)
