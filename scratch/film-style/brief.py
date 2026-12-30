from lib import *
w=sys.argv[1]; q=float(sys.argv[2]); sz=(int(1920*q),int(1080*q)); s=reset(); s.view_settings.view_transform='Standard'
RG=mat('rg','#c8281a',rough=.8,bump=.05,bscale=2); L=mat('l','#f2ece0',rough=.55); K=mat('k','#111111',rough=.5); Y=mat('y','#ffc61a',rough=.5); W=mat('w','#ffffff',rough=.4,emit=(1,1,1),est=.35)
def ii(x,y,h=.62,m=L,a=0,ch='i'):
    o=text(ch,'archivo',h*1.35,m,T(x,y,0)@R('Z',a)@UP,ext=.07,bevel=.008); return o
def ground(): sheet(box(-60,-60,60,90),RG,th=0); sheet(box(-60,0,60,40),mat('wall','#c8281a',rough=.8,emit='#c8281a',est=.45),T(0,24,-1)@UP,th=0)
if w=='a':
    world((1,.9,.85),.35); ground()
    # the village is its own name: letters as buildings
    names=[('RÜTER',0,4.2,3.2),('BERG',-.4,1.2,3.2)]
    for t_,x,y,sz_ in names: text(t_,'archivo',sz_,L,T(x,y,.0)@T(0,0,.55),ext=.55,bevel=.02,spacing=1.04)
    P=[(-7,-.6),(-7.4,3),(-6.6,7.6),(-2,8.6),(3,8.4),(7,7.2),(7.4,3),(6.4,-.4),(1.0,-1.1)]; P0=[(-1.0,-1.1)]+P[:]
    pts=[(1.0,-1.1),(6.4,-.4),(7.4,3),(7,7.2),(3,8.4),(-2,8.6),(-6.6,7.6),(-7.4,3),(-7,-.6),(-1.0,-1.1)]
    for a,b in zip(pts,pts[1:]):
        n=int(math.dist(a,b)/.27)
        for k in range(n+1): text('l','archivo',1.15,K,T(a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n,0)@R('Z',math.degrees(math.atan2(b[1]-a[1],b[0]-a[0])))@UP,ext=.02)
    ii(0,-2.6,m=Y); 
    for x,y in((-1.5,-1.6),(1.6,-1.7)): text('!','archivo',1.35,K,T(x,y,0)@UP,ext=.09)
    r=random.Random(2)
    for k in range(16): ii(r.uniform(-5.8,5.8),r.choice([3.55,.6,7.4])+r.uniform(-.1,.1),.45,a=r.uniform(-30,30))
    sun((57,0,58),4.2,(1,.93,.82),.8); cam((-4.2,-11.5,8.6),(.2,2.6,.2),38,None); render('o/brief-a.png',*sz,exposure=-.1)
if w=='b':
    world((1,.9,.85),.3); ground(); r=random.Random(7); n=0
    for row in range(9):
        for i in range(10):
            ii((i-4.5)*.72+(row%2)*.3+r.uniform(-.07,.07),-1.6+row*.72,.66,a=r.uniform(-14,14)); n+=1
    print('people',n)
    for x in(-3.4,3.4): text('!','archivo',4.2,K,T(x,6.6,0)@UP,ext=.3,bevel=.02)
    ii(-.15,6.2,1.25,Y); sheet(box(-.42,-.58,.42,.58),W,T(.75,6.1,1.75)@UP@R('Z',-8),th=.03)
    sun((56,0,-40),4,(1,.93,.82),.8); cam((-1.3,-6.2,2.7),(.1,4.6,1.15),34,None); render('o/brief-b.png',*sz,exposure=-.1)
if w=='c':
    world((1,.9,.85),.35); ground()
    g=germany(); sheet(g,mat('land','#a81d12',rough=.8),T(0,0,.01),th=.03)
    src={}
    for k,(t_,m) in {1:('ow',Y),2:('itz',L)}.items():
        o=text(t_,'archivo',.085,m,T(0,0,-9)@UP,ext=.008); dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); src[k]=me
    r=random.Random(1)
    for p in lit:
        o=bpy.data.objects.new('n',src[p[4]]); bpy.context.collection.objects.link(o); o.matrix_world=T(p[1],p[2],.026)@R('Z',r.gauss(0,8))@UP
    d=[]; uv=[]
    for p in places:
        if p[4] in(1,2): continue
        z=.027;t_=.0055+.004*p[3]; d.append([(p[1]-t_,p[2]-t_,z),(p[1]+t_,p[2]-t_,z),(p[1]+t_,p[2]+t_,z),(p[1]-t_,p[2]+t_,z)]); uv.append([(0,0)]*4)
    quadmesh('d',d,uv,K)
    sun((60,0,55),4,(1,.93,.82),.8); cam((-1.3,-3.6,3.2),(1.1,.75,0),34,None); render('o/brief-c.png',*sz,exposure=-.1)
