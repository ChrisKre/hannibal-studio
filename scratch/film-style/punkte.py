from lib import *
import paper
from scipy.ndimage import gaussian_filter as gf
def sample(objs,n,seed=0,wt=None):
    rs=np.random.RandomState(seed); dg=bpy.context.evaluated_depsgraph_get(); T_=[];A=[]
    for o in objs:
        if o.type not in('MESH','CURVE','FONT'): continue
        e=o.evaluated_get(dg); me=e.to_mesh(); me.calc_loop_triangles(); M=np.array(o.matrix_world)
        v=np.array([x.co[:] for x in me.vertices]);
        if not len(v): continue
        v=v@M[:3,:3].T+M[:3,3]; t=np.array([x.vertices[:] for x in me.loop_triangles]); tr=v[t]
        a=np.linalg.norm(np.cross(tr[:,1]-tr[:,0],tr[:,2]-tr[:,0]),axis=1)/2*(wt(o,tr) if wt else 1); T_.append(tr);A.append(a)
    tr=np.concatenate(T_);a=np.concatenate(A); i=rs.choice(len(a),n,p=a/a.sum()); u,v=rs.rand(n),rs.rand(n); f=u+v>1; u[f]=1-u[f]; v[f]=1-v[f]
    return tr[i,0]+u[:,None]*(tr[i,1]-tr[i,0])+v[:,None]*(tr[i,2]-tr[i,0])
def splat(P,red,camloc,tgt,lens,focus,out=None,W=1920,H=1080,ap=5,bg=(238,233,222),size=None):
    f=np.array(tgt,float)-camloc; f/=np.linalg.norm(f); r=np.cross(f,[0,0,1]); r/=np.linalg.norm(r); u=np.cross(r,f)
    d=P-np.array(camloc); z=d@f; ok=z>.05; k=lens/36*W; x=W/2+k*(d@r)/z; y=H/2-k*(d@u)/z
    coc=np.abs(1/z-1/focus)*focus*ap*W/1920; img=np.ones((H,W,3))*np.array(bg)/255
    base=(size if size is not None else 1.15)*W/1920; rad=np.clip(base*np.clip(focus/z,.55,2.4)+coc,.8,26)
    ink=[np.zeros((H,W)),np.zeros((H,W))]; ok&=(x>-30)&(x<W+30)&(y>-30)&(y<H+30)
    for c in(0,1):
        s=ok&(red==c)
        for lo,hi in BINS:
            q=s&(rad>=lo)&(rad<hi)
            if not q.any(): continue
            R0=np.sqrt(lo*hi); g=np.zeros((H,W)); xi,yi=x[q],y[q]; x0=np.floor(xi).astype(int);y0=np.floor(yi).astype(int);fx=xi-x0;fy=yi-y0
            for dx,dy,w in((0,0,(1-fx)*(1-fy)),(1,0,fx*(1-fy)),(0,1,(1-fx)*fy),(1,1,fx*fy)):
                X,Y_=x0+dx,y0+dy; m=(X>=0)&(X<W)&(Y_>=0)&(Y_<H); np.add.at(g,(Y_[m],X[m]),w[m])
            sg=R0*.55; am=2*np.pi*sg*sg*(min(1,(2.2/R0)**1.3) if R0>2.2 else 1)*(1.25 if c else .95); ink[c]+=gf(g,sg)*am
    k0=1-np.exp(-1.1*ink[0]); k1=1-np.exp(-2.2*ink[1]); img=img*(1-k0[...,None]*np.array([.93,.93,.92])); img=img*(1-k1[...,None])+k1[...,None]*np.array([226,42,22])/255
    img=(img.clip(0,1)*255).astype('uint8')
    if out: 
        from PIL import Image; Image.fromarray(img).save(out)
    return img
N=len(places); RED=np.array([p[4] in(1,2) for p in places]).astype(int); nr=int(RED.sum())
BINS=[(.8*1.1**i,.8*1.1**(i+1)) for i in range(16)]+[(3.676,5),(5,7.5),(7.5,11),(11,17),(17,30)]
def fill(a,b):
    P=np.zeros((N,3)); P[RED==1]=a; P[RED==0]=b; return P
def village_pts():
    s=reset(); paper.mats(); paper.rueter(); O=lambda:set(bpy.data.objects); a=O(); paper.gate(38); g=O()-a; b=O()
    paper.strip_fence((-16,0,0),(-1.7,0,0),rows=9); paper.strip_fence((1.7,0,0),(16,0,0),rows=9); paper.tower(T(8.2,2,0)); fe=O()-b
    b=O(); sheet(person('jacket',3),paper.P.blk,T(-.35,-2.7,0)@UP); me=O()-b; bpy.context.view_layer.update()
    hs=[o for o in a if o.type=='MESH' and o.dimensions.x<20]
    rs=np.random.RandomState(4); gr=np.c_[rs.uniform(-16,16,14000),rs.uniform(-6,16,14000),np.zeros(14000)]; nb=N-nr
    A=sample(hs,nb-14000-24000-3500,1); B=sample(fe,24000,2,lambda o,tr:1); C_=sample(me,3500,3)
    return fill(sample(g,nr,5),np.concatenate([A,B,C_,gr]))
def map_pts(k=1.0): return np.array([[p[1]*k,p[2]*k,0] for p in places])
def room_pts():
    s=reset(); paper.mats(); r=random.Random(5); O=lambda:set(bpy.data.objects); k=0
    for row in range(7):
        for i in range(-7,8):
            k+=1; x=i*.74+(row%2)*.37; y=-2.4+row*.85
            if abs(x)<.45 and row>4: continue
            sheet(person(r.choice(['man','woman','jacket']),k),paper.P.blk,T(x,y,0)@UP)
    cr=O()
    for x in(-2.7,2.7): sheet(affinity.scale(person('officer',2),1.7,1.7,origin=(0,0)),paper.P.blk,T(x,4.6,0)@UP)
    off=O()-cr; b=O(); sheet(affinity.scale(unary_union([person('jacket',4),Polygon([(.18,1.36),(.62,1.62),(.68,1.52),(.27,1.1)]).buffer(.03)]),1.3,1.3,origin=(0,0)),paper.P.blk,T(-.2,4.0,.5)@UP); man=O()-b
    b=O(); sheet(box(-.4,-.55,.4,.55),paper.P.blk,T(.78,3.9,2.85)@UP@R('Z',-7)); sh=O()-b; bpy.context.view_layer.update(); nb=N-nr
    rs=np.random.RandomState(4); gr=np.c_[rs.uniform(-8,8,9000),rs.uniform(-4,8,9000),np.zeros(9000)]
    return fill(sample(sh,nr,1),np.concatenate([sample(cr,nb-9000-26000,2),sample(off,18000,3),sample(man,8000,4),gr]))
V=dict(a=((1.4,-8.4,2.3),(-.1,2,1.3),32,7.8),b=((-.6,-8.2,2.9),(0,3,1.7),42,12),c=((-.9,-1.7,1.45),(.75,1.0,0),30,2.6))
if __name__=='__main__':
    for w in sys.argv[1]:
        t=time.time(); P=dict(a=village_pts,b=room_pts,c=map_pts)[w](); np.save(f'/tmp/w/p{w}.npy',P); splat(P,RED,*V[w],out=f'/tmp/w/o/punkte-{w}.png',ap=4); print('SEC',w,time.time()-t)
