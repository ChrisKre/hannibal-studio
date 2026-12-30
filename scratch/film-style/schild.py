from lib import *
w=sys.argv[1]; q=float(sys.argv[2]); sz=(int(1920*q),int(1080*q)); s=reset(); s.view_settings.view_transform='Standard'
Y=mat('y','#ffd200',rough=.42,spec=.5,bump=.02,bscale=60); K=mat('k','#0c0c0d',rough=.45); G=mat('g','#8d9398',rough=.38,metal=.9,bump=.03); BG=mat('bg','#ffd000',rough=.75); W=mat('wh','#f4f4ee',rough=.4); RD=mat('r','#c5160e',rough=.4)
def rr(w,h,r=.12): return box(-w/2+r,r,w/2-r,h-r).buffer(r)
def plate(geom,M,face,th=.03,b=.035,edge=K):
    sheet(geom,face,M,th=th); e=geom.buffer(-b).difference(geom.buffer(-b*2)); sheet(e,edge,M@T(0,0,th/2+.002),th=.002)
def sign(s,M,h=.62,pole=1.9,size=None,face=Y,ink=K):
    import PIL.ImageFont as IF
    size=size or h*.72; L=IF.truetype(F+'barlow.ttf',100).getlength(s)/100*size*1.0+.42
    plate(rr(L,h,.1),M@T(0,0,pole)@UP,face); text(s,'barlow',size,ink,M@T(0,-.02,pole+h*.27)@UP,ext=.004)
    for x in(-L*.3,L*.3): cubeobj((.055,.055,pole+h*.8),M@T(x,.045,(pole+h*.8)/2),G)
    return L
def house(M,w,h,r,pole):
    g=Polygon([(-w/2,0),(w/2,0),(w/2,h),(0,h+r),(-w/2,h)]).buffer(-.05).buffer(.05)
    plate(g,M@T(0,0,pole)@UP,Y,th=.04,b=.05)
    for x in(-w/4,w/4): sheet(box(x-.11,.28,x+.11,.56),K,M@T(0,-.025,pole)@UP,th=.006)
    cubeobj((.07,.07,pole+h),M@T(0,.06,(pole+h)/2),G)
def sweep():
    pr=[(-14,0)]+[(6+4*math.sin(a),4-4*math.cos(a)) for a in np.linspace(0,math.pi/2,24)]+[(10,30)]
    qd=[[(-60,a[0],a[1]),(60,a[0],a[1]),(60,b[0],b[1]),(-60,b[0],b[1])] for a,b in zip(pr,pr[1:])]
    o=quadmesh('sw',qd,[[(0,0)]*4]*len(qd),BG)
    import bmesh; bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-4); bm.to_mesh(o.data); bm.free()
    for f in o.data.polygons:f.use_smooth=True
if w=='a':
    world((1,.93,.8),.35); sweep(); r=random.Random(3)
    for i in range(13):
        house(T((i-6)*1.55+r.uniform(-.2,.2),1.6+r.uniform(0,3.6),0)@R('Z',r.uniform(-14,14)),r.uniform(1.1,1.5),r.uniform(.75,1),r.uniform(.5,.75),r.uniform(.5,1.9))
    for x in np.arange(-13,13.1,1.05):
        if abs(x)<1.2: continue
        cubeobj((.06,.06,2.0),T(x,0,1),K)
    for s in(-1,1):
        for z in np.arange(.15,2,.23): cubeobj((11.7,.022,.022),T(s*7.1,0,z),K)
        for z in np.arange(.2,1.9,.23): cubeobj((1.15,.02,.02),T(s*1.25,0,0)@R('Z',s*52 if s>0 else 180+s*52)@T(.575,0,z),K)
        cubeobj((.05,.05,1.85),T(s*1.25,0,0)@R('Z',s*52 if s>0 else 180+s*52)@T(1.15,0,1.0),K)
    sheet(person('officer',3),K,T(-1.9,-1.1,0)@R('Z',12)@UP,th=.05); sheet(person('jacket',3),K,T(.35,-1.6,0)@R('Z',-10)@UP,th=.05)
    sun((52,8,-52),4.2,(1,.95,.86),1.2); cam((.9,-10.5,1.9),(-.1,1,1.75),42,2.8,(0,-1,1.3)); render('o/schild-a.png',*sz,exposure=-.75)
if w=='b':
    world((1,.93,.8),.3); sweep(); r=random.Random(5); k=0
    for row in range(6):
        for i in range(-7,8):
            x=i*.72+(row%2)*.36; y=-2.6+row*.8; k+=1
            if abs(x)<.45 and row>2: continue
            sheet(person(r.choice(['man','woman','jacket','woman']),k*3+1),K,T(x,y,0)@R('Z',r.uniform(-10,10))@UP,th=.05)
    for x in(-2.5,2.5): sheet(affinity.scale(person('officer',2),1.75,1.75,origin=(0,0)),K,T(x,4.1,0)@UP,th=.05)
    man=unary_union([person('jacket',4),Polygon([(.18,1.36),(.62,1.62),(.68,1.52),(.27,1.1)]).buffer(.03)])
    sheet(affinity.scale(man,1.25,1.25,origin=(0,0)),RD,T(-.1,3.1,.35)@UP,th=.05); sheet(box(-.34,-.46,.34,.46),W,T(.82,3.0,2.65)@UP@R('Z',-7),th=.03)
    sun((50,6,-48),4.2,(1,.95,.86),1.2); cam((-.6,-8,2.7),(0,3,1.75),44,2.8,(0,3,1.9)); render('o/schild-b.png',*sz,exposure=-.75)
if w=='c':
    world((1,.95,.85),.3); base(F+'base_steel.png',rough=.45,metal=.35); sheet(box(-60,-60,60,60),mat('sea',(.06,.065,.075),rough=.5),T(0,0,-.004),th=0); sheet(box(-60,0,60,40),mat('sky',(.05,.055,.065),rough=1),T(0,14,-1)@UP,th=0)
    flags(mat('at',img=F+'at_sign.png',rough=.35),w=.16,h=.0525,lift=.055,post=G)
    sun((66,0,62),4,(1,.86,.66),.8); cam((-.75,-.75,.75),(1.0,2.0,0),30,1.2,(.6,1.0,0)); render('o/schild-c.png',*sz,exposure=.15)
