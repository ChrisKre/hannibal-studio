# second round: calm paper, and paper joined with dots
from lib import *
import PIL.ImageFont as IF
W0=None
def M_():
    P={}
    P['w']=mat('w','#f4eee0',rough=.85,trans=.25,bump=.1,bscale=7,spec=.2); P['w2']=mat('w2','#e6ddc9',rough=.85,trans=.25,bump=.1,bscale=7,spec=.2)
    P['fl']=mat('fl','#f1eadb',rough=.9,bump=.06,bscale=1.2,spec=.12); P['k']=mat('k','#0f0d0c',rough=.75); P['y']=mat('y','#ffcf00',rough=.65,bump=.05); P['sheet']=mat('s','#fffaf0',rough=.8,emit=(1,.96,.88),est=.35)
    return P
def begin():
    s=reset(); s.view_settings.view_transform='AgX'; return M_()
def house(P,M,w,d,h,r,seed,light=30):
    R_=random.Random(seed); m=P['w'] if seed%3 else P['w2']
    win=lambda cx,z,s=.26:unary_union([box(cx-s/2,z,cx-.012,z+.15),box(cx+.012,z,cx+s/2,z+.15),box(cx-s/2,z+.174,cx-.012,z+.33),box(cx+.012,z+.174,cx+s/2,z+.33)])
    g=Polygon([(-w/2,0),(w/2,0),(w/2,h),(0,h+r),(-w/2,h)])
    sheet(g.difference(unary_union([win(-w/4,.38),win(w/4,.38)])),m,M@T(0,-d/2,0)@UP); sheet(g,m,M@T(0,d/2,0)@UP)
    for s in(-1,1):
        sheet(box(-d/2,0,d/2,h).difference(unary_union([win(-d/4,.38),win(d/4,.38)])),m,M@T(s*w/2,0,0)@R('Z',90)@UP)
        sheet(box(-d/2-.12,0,d/2+.12,math.hypot(w/2,r)+.16),P['w2'] if seed%3 else P['w'],M@basis((0,-s,0),(s*w/2,0,-r),(0,0,h+r+.02)))
    sheet(box(-.1,0,.1,.5),m,M@T(w*.22,.2,h+r*.55)@UP,th=.2)
    return point(M@Vector((0,0,.55)),light,r=.12) if light else None
POS=[(-3.0,2.6,12),(3.3,3.0,-14),(-6.2,4.6,22),(6.6,5.2,-20),(-.6,6.2,3),(-3.9,8.6,-10),(3.4,8.8,10),(.2,11.6,-4),(-8.2,9.4,14),(8.4,10,-12)]
def village_(P,light=30):
    vs=village(16,5); return [house(P,T(x,y,0)@R('Z',a),*vs[i],i,light) for i,(x,y,a) in enumerate(POS)]
def namefence(P,names,rows=4,x1=15,h=1.7):
    r=random.Random(6); f=IF.truetype(F+'elite.ttf',100)
    for s in(-1,1):
        for i in range(6): sheet(box(-.045,0,.045,h+.15),P['k'],T(s*(1.72+3*i),0,0)@UP,th=.06)
        for k in range(rows):
            z=.27+k*(h-.38)/(rows-1); x=1.85+r.uniform(0,.5); sheet(box(0,-.13,x1,.13),P['w'],T(s*1.7 if s>0 else -1.7-x1,-.045,z)@UP,th=.01)
            while x<x1-1:
                n=names.pop(); L=f.getlength(n)/100*.25
                if x+L<x1: text(n,'elite',.25,P['k'],T(s*(x+L/2),-.056,z-.075)@UP,ext=.001)
                x+=L+.45
def fence(P,names=None,rows=4,x1=15,h=1.55,close=1,col=None):
    """few broad strips; with names every bay may carry one whole word"""
    col=col or P['w']; r=random.Random(6); bay=3.0
    for s in(-1,1):
        xs=[1.72+bay*i for i in range(int(x1/bay)+1)]
        for x in xs: sheet(box(-.045,0,.045,h+.15),P['k'],T(s*x,0,0)@UP,th=.06)
        for k in range(rows):
            z=.22+k*(h-.32)/(rows-1); sheet(box(0,-.075,x1,.075),col,T(s*1.7 if s>0 else -1.7-x1,-.04,z)@UP,th=.01)
        if names:
            for x in xs[:-1]:
                for k in r.sample(range(rows),2): text(names.pop(),'barlow',.17,P['k'],T(s*(x+bay/2)+r.uniform(-.5,.5),-.052,.22+k*(h-.32)/(rows-1)-.055)@UP,ext=.001)
def gate(P,w=1.6,h=1.75,rows=4):
    out=[]
    for s in(-1,1):
        e=empty(T(s*w,0,0)); L=-s; fl=lambda g:affinity.scale(g,L,1,origin=(0,0))
        fr=box(0,.1,w-.03,h).difference(box(.07,.17,w-.1,h-.07)); sheet(fl(fr),P['k'],UP.copy(),th=.045,parent=e)
        for k in range(rows): sheet(fl(box(.05,-.075,w-.08,.075)),P['w'],T(0,0,.38+k*(h-.75)/(rows-1))@UP,th=.01,parent=e)
        sheet(box(-.09,0,.09,h+.35),P['k'],T(s*(w+.1),0,0)@UP,th=.12); out.append((e,s))
    return out
def swing(g,o,w=1.6):
    for e,s in g: e.matrix_world=T(s*w,0,0)@R('Z',s*o)
def floor(P,y=16): 
    pr=[(-60,0)]+[(y+9*math.sin(a),9-9*math.cos(a)) for a in np.linspace(0,math.pi/2,24)]+[(y+9,60)]
    o=quadmesh('sw',[[(-90,a[0],a[1]),(90,a[0],a[1]),(90,b[0],b[1]),(-90,b[0],b[1])] for a,b in zip(pr,pr[1:])],[[(0,0)]*4]*(len(pr)-1),P['fl'])
    import bmesh; bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-4); bm.to_mesh(o.data); bm.free()
    for f in o.data.polygons:f.use_smooth=True
def guard(P,x=-.35,y=-2.6,a=-8): return sheet(person('officer',3),P['k'],T(x,y,0)@R('Z',a)@UP,th=.03)
def sign(P,s,M,h=.42,pole=1.5):
    L=IF.truetype(F+'barlow.ttf',100).getlength(s)/100*h*.72+.3; sh=box(-L/2+.05,.05,L/2-.05,h-.05).buffer(.05)
    sheet(sh,P['y'],M@T(0,0,pole)@UP,th=.02); sheet(sh.buffer(-.025).difference(sh.buffer(-.042)),P['k'],M@T(0,-.012,pole)@UP,th=.002); text(s,'barlow',h*.72,P['k'],M@T(0,-.013,pole+h*.27)@UP,ext=.001)
    cubeobj((.05,.05,pole+h*.6),M@T(0,.04,(pole+h*.6)/2),P['k'])
SG=330.; RX,RY=proj(11.182,53.150); OFF=(0,5)
def dotmesh(name,pts,rad,z,m,n=8):
    N=len(pts); an=np.linspace(0,2*np.pi,n,endpoint=False)+.3; u=np.c_[np.cos(an),np.sin(an)]
    me=bpy.data.meshes.new(name); me.vertices.add(N*n); me.loops.add(N*n); me.polygons.add(N); me.loops.foreach_set('vertex_index',np.arange(N*n,dtype=np.int32)); me.polygons.foreach_set('loop_start',np.arange(0,N*n,n,dtype=np.int32))
    o=bpy.data.objects.new(name,me); me.materials.append(m); bpy.context.collection.objects.link(o)
    def upd(rad,z):
        v=np.zeros((N,n,3),np.float32); r=np.broadcast_to(np.asarray(rad,float),(N,)); v[:,:,:2]=pts[:,None,:2]+u[None]*r[:,None,None]; v[:,:,2]=np.broadcast_to(np.asarray(z,float),(N,))[:,None]
        me.vertices.foreach_set('co',v.ravel()); me.update(calc_edges=True)
    upd(rad,z); me.validate(); return upd
A=np.array([[p[1],p[2]] for p in places]); K_=np.array([p[4] in(1,2) for p in places])
def country(): return np.c_[(A[:,0]-RX)*SG+OFF[0],(A[:,1]-RY)*SG+OFF[1]]
