# the paper world: scenes built once, moved by set(t)
from lib import *
import paper; from paper import P,house,strip_fence,tower
def start():
    s=reset(); paper.mats(); s.view_settings.view_transform='AgX'; s.view_settings.look='AgX - Medium High Contrast'
    P.yel=mat('yel','#ffcf00',rough=.7,trans=.15,bump=.06); P.ink=mat('ink','#0f0d0c',rough=.8); P.pw=mat('pw','#f7f0de',rough=.8,trans=.15,emit=(1,.93,.8),est=.5)
    P.back=mat('back',img=F+'list.png',rough=.95,spec=.1)
def sweepback(y=20,uv=9,m=None):
    pr=[(-30,0)]+[(y+6*math.sin(a),6-6*math.cos(a)) for a in np.linspace(0,math.pi/2,20)]+[(y+6,40)]
    ln=0; q=[];u=[]
    for a,b in zip(pr,pr[1:]):
        d=math.dist(a,b); q.append([(-60,a[0],a[1]),(60,a[0],a[1]),(60,b[0],b[1]),(-60,b[0],b[1])]); v=uv*1.414; u.append([(-60/uv,ln/v),(60/uv,ln/v),(60/uv,(ln+d)/v),(-60/uv,(ln+d)/v)]); ln+=d
    o=quadmesh('sw',q,u,m or P.floor)
def gatewings(w=1.55,h=2.1):
    out=[]
    for s in(-1,1):
        e=empty(T(s*w,0,0)); L=-s
        fr=box(0,.1,w-.03,h).difference(box(.07,.17,w-.1,h-.07)); fr=affinity.scale(fr,L,1,origin=(0,0)); sheet(fr,P.ink,UP.copy(),th=.045,parent=e)
        for k in range(9): sheet(affinity.scale(box(.05,-.04,w-.08,.04),L,1,origin=(0,0)),P.b,T(0,0,.32+k*.2)@UP,th=.008,uvo=(.13*k,(k*4*79+60)/2896+.0068),parent=e)
        sheet(box(-.09,0,.09,h+.35),P.ink,T(s*(w+.1),0,0)@UP,th=.12); out.append((e,s))
    return out
def gate_scene():
    start(); world(hexc('#8a93a5'),.13); sweepback()
    before=set(bpy.data.objects); r=random.Random(9); vs=village(16,5)
    pos=[(-2.6,2.2,12),(2.9,2.6,-14),(-5.6,3.4,25),(6.1,3.9,-22),(-3.6,6.0,-8),(3.4,6.3,10),(-7.9,6.8,20),(7.6,7.6,-12),(-.4,9.8,3),(-4.8,10.4,-15),(4.8,10.8,12),(-9.5,11,10),(9.8,11.6,-8),(-2.2,13.8,6),(2.6,14.4,-5),(6.6,15,3)]
    for i,((w,d,h,ro),(x,y,a)) in enumerate(zip(vs,pos)): house(T(x,y,0)@R('Z',a),w,d,h,ro,i,light=30)
    lamps=[o for o in bpy.data.objects if o.type=='LIGHT']
    g=gatewings(); strip_fence((-16,0,0),(-1.7,0,0),seed=1); strip_fence((1.7,0,0),(16,0,0),seed=2); tower(T(8.2,2.0,0))
    area((-10,-6,9),(0,3,0),1.6,1500,hexc('#cfdcff')); area((9,-9,6),(0,0,0),2,130,(1,.8,.6))
    man=sheet(person('jacket',3),P.ink,T(-.2,-2.6,0)@R('Z',-8)@UP,th=.03)
    c=cam((2.0,-9.2,3.6),(-.1,2,1.0),34,1.6,(0,-1,1))
    def st(t): # 0..7 s : gate shuts by 3.2, windows go out one after another
        k=min(1,max(0,(t-.6)/2.3)); k=k*k*(3-2*k); o=62*(1-k)
        for e,s in g: e.matrix_world=T(s*1.55,0,0)@R('Z',s*o)
        rr=random.Random(1); order=list(range(16)); rr.shuffle(order)
        for i,l in enumerate(lamps): l.data.energy=30 if t<3.4+order[i]*.17 or order[i]==15 else 0
        man.matrix_world=T(-.2,-2.6-.0,0)@R('Z',-8+(2 if int(t*3)%2 else 0))@UP
        c.location=(2.0-.12*t,-9.2+.17*t,3.6-.09*t); c.rotation_euler=(Vector((-.1,2,1.0))-c.location).to_track_quat('-Z','Y').to_euler()
    return st
def room_scene():
    start(); world(hexc('#5a4a3c'),.12); sweepback(3.4,uv=8,m=P.floor); r=random.Random(5); k=0; crowd=[]
    for row in range(6):
        for i in range(-6,7):
            x=i*.78+(row%2)*.39+r.uniform(-.08,.08); y=-2.9+row*.8
            kind=r.choice(['man','woman','jacket','woman']); k+=1
            if abs(x)<.5 and row>3: continue
            M=T(x,y,-.42+r.uniform(-.04,.04))@R('Z',r.uniform(-9,9)); crowd.append((sheet(person('jacket' if kind=='man' and k%3==0 else kind,k*3+1 if kind!='woman' else k),P.a if k%3 else P.b,M@UP,uvo=(r.random(),r.random()),uv=4),M,r.random()*9))
    for x in(-3.1,3.1): sheet(affinity.scale(person('officer',2),1.3,1.3,origin=(0,0)),P.ink,T(x,3.9,.2)@UP,th=.04)
    sheet(box(-3.8,-1.6,3.8,2),P.a,T(0,4.6,.24),th=.05)
    man=sheet(affinity.scale(person('jacket',4),1.12,1.12,origin=(0,0)),P.yel,T(-.05,4.4,.27)@UP,th=.03)
    piv=empty(T(.2,4.37,1.72)); sheet(Polygon([(-.05,-.13),(.42,-.05),(.44,.06),(0,.1)]).buffer(.03),P.yel,UP.copy(),th=.03,parent=piv); leaf=sheet(box(-.3,-.4,.3,.4),P.pw,T(.62,-.05,.28)@UP@R('Z',-7),th=.008,parent=piv)
    sheet(Point(0,0).buffer(.5,48).difference(Point(0,0).buffer(.08)),P.ink,T(0,3.2,4.5),th=.03)
    lamp=point((0,3.0,4.3),560,(1,.76,.48),.12); area((-4,-7,5),(0,2,1),2,120,(.75,.85,1))
    c=cam((-.5,-6.6,2.35),(.1,3.6,1.5),42,1.8,(0,4.2,1.8))
    def st(t): # 0..9
        a=min(1,max(0,(t-.5)/1.2)); a=1-(1-a)**3; piv.matrix_world=T(.2,4.37,1.72)@R('Y',62-95*a+ (1.5*math.sin(t*5) if a>=1 else 0))
        for i,(o,M,ph) in enumerate(crowd): o.matrix_world=M@R('Y',1.6*math.sin(t*1.5+ph)*(1 if i%3==0 else .3))@UP
        lamp.location.x=.25*math.sin(t*1.3); c.location=(-.5+.08*t,-6.6+.22*t,2.35-.02*t); c.data.dof.focus_distance=(Vector((0,4.2,1.8))-c.location).length
    return st
def map_scene():
    start(); world(hexc('#8a8078'),.16); base(F+'base_paper.png',bump=.05,bscale=6); r=random.Random(2); sheet(box(-60,-60,60,60),mat('sea',(.665,.578,.44),rough=.9),T(0,0,-.004),th=0); sheet(box(-60,0,60,40),mat('sky',(.30,.25,.19),rough=1),T(0,16,-1)@UP,th=0)
    ms=mat('at',img=F+'at_sign.png',rough=.55,bump=.02)
    o=flags(ms,w=.16,h=.0525,lift=.05,post=P.ink); po=bpy.data.objects['posts']; me=o.data; n=len(lit)
    v0=np.array([v.co[:] for v in me.vertices]).reshape(n,4,3); p0=np.array([v.co[:] for v in po.data.vertices]).reshape(n,4,3)
    s=np.array([(-p[1]*.35-p[2]*.25+r.uniform(-.35,.35)) for p in lit]); s=(s-s.min())/(s.max()-s.min()); ax=v0[:,1,:2]-v0[:,0,:2]; ax/=np.linalg.norm(ax,axis=1)[:,None]; nr=np.c_[-ax[:,1],ax[:,0]]; bp=np.array([p[1:3] for p in lit])
    area((4.8,-1.2,1.9),(.8,1.2,0),.35,190,(1,.86,.68)); area((-4,-3,6),(0,0,0),3,55,(.8,.87,1))
    c=cam((0,0,1),(1,1,0),30,1.2)
    def ups(o,q0,a):
        z=q0[:,:,2]; q=q0.copy(); on=(a>0)[:,None]; q[:,:,2]=np.where(on,z*np.sin(a)[:,None]+.002+np.arange(n)[:,None]*3e-6,-.05); off=(z*np.cos(a)[:,None]); q[:,:,0]+=off*nr[:,0:1]; q[:,:,1]+=off*nr[:,1:2]; o.data.vertices.foreach_set('co',q.ravel()); o.data.update()
    key=[(0,(2.7,-1.6,2.7),(1.5,1.3,0)),(6.5,(.3,-1.25,1.25),(1.2,1.4,0)),(12,(-.55,-.5,.62),(1.1,2.3,0)),(20,(-.45,.45,.42),(1.0,2.9,.02))]
    def st(t):
        a=np.clip((t-.2-s*2.6)/.35,0,1); a=np.where(a>0,a+.18*np.sin(a*math.pi),0); ups(o,v0,a*math.pi/2); ups(po,p0,a*math.pi/2)
        for (t0,a0,b0),(t1,a1,b1) in zip(key,key[1:]):
            if t<=t1: break
        k=min(1,(t-t0)/(t1-t0)); k=k*k*(3-2*k); L=Vector(a0).lerp(Vector(a1),k); G=Vector(b0).lerp(Vector(b1),k); c.location=L; c.rotation_euler=(G-L).to_track_quat('-Z','Y').to_euler(); c.data.dof.focus_distance=(G-L).length*.62
        c.data.dof.aperture_fstop=1.2
    return st
def guess_scene():
    start(); world(hexc('#a09488'),.25); sweepback(7,uv=7)
    tr=mat('trace','#f4f1ea',rough=.5,trans=.75); r=random.Random(4)
    for i,x in enumerate((-3.6,-2.5,2.5,3.5,-1.6)): sheet(person(['woman','man','woman','man','jacket'][i],i*3+1),P.a if i%2 else P.b,T(x,1.6+r.uniform(-.5,.5),0)@R('Z',r.uniform(-14,14))@UP,uv=3,uvo=(r.random(),r.random()))
    body=unary_union([affinity.translate(affinity.scale(Point(0,0).buffer(.62,48),1,.98),0,.98),affinity.translate(affinity.scale(Point(0,0).buffer(.17,32),1,1.1),0,1.72),box(-.33,0,-.1,.5),box(.1,0,.33,.5)]+[LineString([(sx*.45,1.25),(sx*.78,.85),(sx*.7,.62)]).buffer(.085) for sx in(-1,1)]).buffer(.03).buffer(-.03)
    M=T(.35,-.3,0)@R('Z',-6)
    sheet(body,tr,M@UP,th=.006); L=body.exterior; n=int(L.length/.12)
    for i in range(n): 
        a,b=L.interpolate(i*.12),L.interpolate(i*.12+.068); sheet(LineString([a,b]).buffer(.013),P.ink,M@T(0,-.008,0)@UP,th=.004)
    cubeobj((.02,.02,1.4),M@T(0,.35,.6)@R('X',-28),P.ink)
    Ms=T(1.42,-1.2,.02)@R('Z',-10)@R('X',-14)@UP; sheet(box(-.4,0,.4,.36).buffer(.03),P.yel,Ms,th=.02); text('Bula?','barlow',.3,P.ink,Ms@T(0,.08,.016),ext=.002)
    area((-6,-4,6),(0,0,.8),1.2,900,(1,.9,.76)); area((5,6,6),(0,0,1),2,350,(.8,.88,1))
    cam((-.7,-5.8,1.7),(.25,.4,.92),44,2,(.35,-.3,1)); return lambda t:None
def cut_scene():
    start(); world(hexc('#8a8078'),.12)
    pg=mat('pg',img=F+'cutpage.png',rough=.85,trans=.25,bump=.05,bscale=6); W_,H_=6,8.48
    y=1-1366/2896; hole=box(3.095,H_*y-.178,5.465,H_*y+.178)
    sheet(box(0,0,W_,H_).difference(hole),pg,T(-3,2.2,-2.6)@R('X',-6)@UP,th=.012,uv=6)
    sheet(box(-9,0,9,12),mat('dk','#120f0d',rough=.9),T(0,3.4,-3)@UP); sheet(box(-20,-20,20,3.4),P.floor,T(0,0,-.02),th=0,uv=7)
    n=30;w=2.35;h=.34
    PM=T(-3,2.2,-2.6)@R('X',-6)@UP@T(4.28,H_*y,.03); FM=T(-.35,-1.0,.03)@R('Z',12)
    def quads(Mx,c):
        f=lambda a:(a-w/2, c*.42*abs(2*a/w-1)**3); q=[]
        for i in range(n):
            (xa,za),(xb,zb)=f(i*w/n),f((i+1)*w/n); q+=[tuple(Mx@Vector((xa,-h/2,za))),tuple(Mx@Vector((xb,-h/2,zb))),tuple(Mx@Vector((xb,h/2,zb))),tuple(Mx@Vector((xa,h/2,za)))]
        return q
    q=quads(FM,1); stp=quadmesh('strip',[q[4*i:4*i+4] for i in range(n)],[[(i/n,0),((i+1)/n,0),((i+1)/n,1),(i/n,1)] for i in range(n)],mat('st',img=F+'strip.png',rough=.75))
    # scissors
    sc=empty(T(1.75,-.75,.05)@R('Z',38)); steel=mat('steel','#b9bcc0',rough=.25,metal=1)
    for s in(-1,1): sheet(affinity.rotate(unary_union([Polygon([(-.05,0),(.06,0),(.03,1.25),(0,1.32)]),LineString([(0,0),(-.12*1,-.5)]).buffer(.045),affinity.translate(affinity.scale(Point(0,0).buffer(.2,32),.75,1.15),-.2,-.72).difference(affinity.translate(affinity.scale(Point(0,0).buffer(.135,32),.75,1.2),-.2,-.72))]) if s<0 else affinity.scale(unary_union([Polygon([(-.05,0),(.06,0),(.03,1.25),(0,1.32)]),LineString([(0,0),(-.12,-.5)]).buffer(.045),affinity.translate(affinity.scale(Point(0,0).buffer(.2,32),.75,1.15),-.2,-.72).difference(affinity.translate(affinity.scale(Point(0,0).buffer(.135,32),.75,1.2),-.2,-.72))]),-1,1,origin=(0,0)),s*13,origin=(0,0)),steel,T(0,0,.03*s+.03),th=.025,bevel=.006,parent=sc)
    area((-4.5,-3.5,4.5),(0,1,.6),.8,560,(1,.88,.7)); area((4,-5,3),(0,0,0),2,60,(.8,.88,1))
    cam((.35,-6.1,2.35),(.3,.9,.62),38,2.2,(0,.2,.5)); c=bpy.context.scene.camera
    def st(t):
        k=min(1,max(0,(t-.9)/.8)); a,b=PM.decompose(),FM.decompose(); e=k*k
        M=T(*(a[0].lerp(b[0],k)*1.0))@a[1].slerp(b[1],min(1,k*1.15)).to_matrix().to_4x4(); M.translation.z=a[0].z+(b[0].z-a[0].z)*e; M.translation.y=a[0].y+(b[0].y-a[0].y)*(1-(1-k)**2)
        lift=.10*math.sin(min(1,max(0,(t-1.7)/.35))*math.pi) if t>1.7 else 0; M.translation.z+=lift
        stp.data.vertices.foreach_set('co',np.array(quads(M,min(1,k*1.2))).ravel()); stp.data.update(); c.location=(.35-.04*t,-6.1+.09*t,2.35-.03*t)
    return st
SC=dict(a=gate_scene,b=room_scene,c=map_scene,d=guess_scene,e=cut_scene); EX=dict(a=.75,b=.55,c=.55,d=.1,e=.55)
if __name__=='__main__' and sys.argv[1]=='seq':
    import os
    w,n0,n1=sys.argv[2],int(sys.argv[3]),int(sys.argv[4]); st=SC[w](); os.makedirs('/tmp/w/seq/'+w,exist_ok=True)
    for i in range(n0,n1):
        fn=f'/tmp/w/seq/{w}/{i:04d}.png'
        if os.path.exists(fn): continue
        st(i/10); render(fn,960,540,spp=10,exposure=EX[w],look='AgX - Medium High Contrast')
elif __name__=='__main__':
    w=sys.argv[1]; q=float(sys.argv[2]); st=SC[w]()
    for t in [float(x) for x in sys.argv[3].split(',')]:
        st(t); render(f'o/pw-{w}-{t}.png',int(1920*q),int(1080*q),spp=int(sys.argv[4]) if len(sys.argv)>4 else 32,exposure=EX[w],look='AgX - Medium High Contrast')
