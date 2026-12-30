from calm import *
def look(exp): return dict(exposure=exp,look='AgX - Medium High Contrast')
w=sys.argv[1]; q=float(sys.argv[2]); sz=(int(1920*q),int(1080*q))
def night(): area((-10,-6,9),(0,3,0),1.6,1300,hexc('#dfe7ff')); area((9,-9,6),(0,0,0),2,160,(1,.85,.7))
if w in('g1','g2'):
    P=begin(); world(hexc('#9aa0ac'),.16); floor(P); village_(P); g=gate(P); swing(g,40); guard(P); r=random.Random(12)
    if w=='g1': n=[p[0] for p in lit if len(p[0])<11 and all(ord(c)<256 for c in p[0]) and ' ' not in p[0]]; r.shuffle(n); namefence(P,n)
    else: fence(P)
    if w=='g2': sign(P,'Rüterberg',T(2.9,-1.3,0)@R('Z',8))
    night(); cam((1.7,-9.6,3.5),(.1,1.6,1.05),34,1.8,(0,-1,1)); render(f'o/r2-{w}.png',*sz,32,**look(.55))
if w=='d1': # paper near, dots far: the village stands at its place on the map
    P=begin(); world(hexc('#a9adb6'),.35); sheet(box(-6000,-6000,6000,6000),P['fl'],T(0,0,-.02),th=0); village_(P,14); g=gate(P); swing(g,40); fence(P,x1=6); guard(P)
    c=country(); d=np.hypot(c[:,0],c[:,1]-6); m=d>11.5; near=m&(d<1500); r=.42+.0022*d
    # neighbours pulled in so that they can be seen from the ground: direction true, distance shortened
    dotmesh('a',c[near&~K_],r[near&~K_],.0,P['k'],16); dotmesh('b',c[near&K_],r[near&K_]*1.6,.03,P['y'],20)
    sun((58,0,-50),2.6,(1,.95,.88),1.2); cam((2,-21,19),(0,13,0),30,None); render('o/r2-d1.png',*sz,32,**look(.5))
if w=='d2': # one person before the country, holes in a lit sheet
    P=begin(); world((.02,.02,.022),1); S=1.05; V=np.c_[A[:,0]*S,A[:,1]*S]
    sheet(box(-14,-14,14,14),mat('pap','#a89d88',rough=.9,trans=.5,bump=.12,bscale=4),T(0,0,4.0)@UP,th=0); sheet(box(-30,-20,30,0),P['fl'],T(0,0,-.35),th=0)
    hol=mat('hol',(1,1,1),emit=(1,.9,.72),est=1.25); hy=mat('hy',(1,.8,0),emit=(1,.42,0),est=1.25)
    for nm,k,mm,r in(('a',~K_,hol,.0055),('b',K_,hy,.02)):
        u=dotmesh(nm,V[k],r,.02,mm,8); bpy.data.objects[nm].matrix_world=T(0,0,4.35)@UP
    area((0,5,4),(0,0,4),9,240,(1,.9,.75)); sheet(affinity.scale(person('jacket',4),1,1,origin=(0,0)),P['k'],T(-.55,-2.6,-.35)@UP,th=.03)
    area((-4,-8,5),(0,0,3),3,90,(.8,.87,1)); cam((.5,-13.5,1.3),(.3,0,3.95),32,None); render('o/r2-d2.png',*sz,32,**look(.1))
if w=='d3': # punched paper: each place a little disc lying on the table
    P=begin(); world(hexc('#b8b2a8'),.3); sheet(box(-60,-60,60,60),mat('tb','#20201f',rough=.85),T(0,0,-.03),th=0)
    rs=np.random.RandomState(1); k=~K_; ln=np.array([[p[3]] for p in places])[:,0]; b=.0085+.004*ln
    dotmesh('a',A[k],b[k],rs.uniform(0,.012,k.sum()),mat('cf','#efe8d8',rough=.85),8); dotmesh('b',A[K_],.026,.02+rs.uniform(0,.03,K_.sum()),P['y'],14)
    area((4.8,-1.2,1.9),(.8,1.2,0),.35,230,(1,.88,.72)); area((-4,-3,6),(0,0,0),3,70,(.8,.87,1)); cam((-.9,-2.3,2.0),(.9,1.15,0),32,1.6,(.8,.9,0)); render('o/r2-d3.png',*sz,32,**look(.45))
if w=='d4': # one dot is one: ninety people from above
    P=begin(); world(hexc('#b8b2a8'),.35); sheet(box(-60,-60,60,60),P['fl'],T(),th=0); r=random.Random(5); pts=[]
    while len(pts)<89:
        a=r.uniform(math.pi*1.0,math.pi*2.0); d=r.uniform(1.55,4.35); x,y=d*math.cos(a)*1.35,d*math.sin(a)*.95
        if all(math.hypot(x-u,y-v)>.47 for u,v in pts): pts.append((x,y))
    cyl=lambda x,y,rad,h,m:(sheet(Point(0,0).buffer(rad,40),m,T(x,y,h),th=.03),sheet(Point(0,0).buffer(rad*.25,20),m,T(x,y,h/2),th=h))
    for x,y in pts: cyl(x,y,.185,.36,P['w'])
    cyl(0,0,.24,.46,P['y']); cyl(-3.1,.9,.36,.7,P['k']); cyl(3.1,.9,.36,.7,P['k']); sheet(box(-.3,-.42,.3,.42),P['sheet'],T(.55,.1,.75)@R('Z',-9)@R('X',14),th=.008)
    print('people',len(pts)+1); area((-6,5,6),(0,-2,0),.6,900,(1,.9,.76)); area((5,-7,8),(0,-2,0),3,120,(.8,.87,1)); cam((0,-7.2,9.6),(0,-1.45,0),36,2.8); render('o/r2-d4.png',*sz,32,**look(.35))

if w=='m1': # the meeting, calm: one sheet with words, one named person
    P=begin(); world(hexc('#6a5a4a'),.14); floor(P,y=4.6); r=random.Random(5); k=0
    for row in range(5):
        for i in range(-6,7):
            x=i*.86+(row%2)*.43+r.uniform(-.06,.06); y=-2.6+row*.95; k+=1
            if abs(x)<.6 and row>2: continue
            kd=r.choice(['man','woman','jacket','woman']); sheet(person(kd,k*3+1 if kd!='woman' else k),P['w'] if k%2 else P['w2'],T(x,y,-.42+r.uniform(-.04,.04))@R('Z',r.uniform(-9,9))@UP)
    for x in(-3.0,3.0): sheet(affinity.scale(person('officer',2),1.35,1.35,origin=(0,0)),P['k'],T(x,3.6,.0)@UP,th=.04)
    man=unary_union([person('jacket',4),Polygon([(.18,1.36),(.62,1.62),(.68,1.52),(.27,1.1)]).buffer(.03)]); sheet(affinity.scale(man,1.12,1.12,origin=(0,0)),P['y'],T(-.15,3.9,.25)@UP,th=.03); sheet(box(-.32,-.43,.32,.43),P['sheet'],T(.66,3.82,2.15)@UP@R('Z',-7),th=.008)
    point((0,2.8,4.3),560,(1,.78,.52),.12); area((-4,-7,5),(0,2,1),2,130,(.75,.85,1)); cam((-.5,-6.8,2.5),(.1,3.4,1.35),42,1.8,(0,3.9,1.8)); render('o/r2-m1.png',*sz,32,**look(.6))
