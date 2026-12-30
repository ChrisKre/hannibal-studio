from punkte import *
import sys, os
# shots on the voice; the same 89,330 dots all the way
i0,i1=int(sys.argv[1]),int(sys.argv[2]); FPS=24; W_,H_=1920,1080
if not os.path.exists('pa2.npy'):
    s=reset(); paper.mats(); O=lambda:set(bpy.data.objects)
    pos=[(-2.6,2.2,12),(2.9,2.6,-14),(-5.6,3.4,25),(6.1,3.9,-22),(-.4,8.2,3),(-7.9,6.8,20),(7.6,7.6,-12)]
    for k,((w,d,h,ro),(x,y,a)) in enumerate(zip(village(16,5),pos)): paper.house(T(x,y,0)@R('Z',a),w,d,h,ro,k,light=False)
    hs=list(O()); b=O(); r=random.Random(1)
    for x in np.arange(-13,13.01,.9):
        if abs(x)<1.6: continue
        sheet(box(-.05,0,.05,1.9),paper.P.blk,T(x,0,0)@UP)
    for s_ in(-1,1):
        for z in np.arange(.25,1.85,.32): sheet(box(0,-.02,11.4,.02),paper.P.blk,T(s_*1.65 if s_>0 else -13.05,0,z)@UP)
    fe=O()-b; b=O(); sheet(person('jacket',3),paper.P.blk,T(-.1,-2.6,0)@UP); me=O()-b
    gs=[]
    for s_ in(-1,1):
        b=O(); fr=box(0,.1,1.5,2.1).difference(box(.09,.19,1.41,2.0)); L=unary_union([fr]+[box(.05,z,1.45,z+.03) for z in np.arange(.4,2,.27)]+[LineString([(.05,.15),(1.45,2.05)]).buffer(.025)])
        sheet(affinity.scale(L,-s_,1,origin=(0,0)),paper.P.blk,UP.copy()); gs.append(O()-b)
    bpy.context.view_layer.update(); nb=N-nr; rs=np.random.RandomState(4); gr=np.c_[rs.uniform(-12,12,7000),rs.uniform(-6,12,7000),np.zeros(7000)]
    P=fill(np.concatenate([sample(gs[0],nr//2,5),sample(gs[1],nr-nr//2,6)]),np.concatenate([sample(hs,nb-7000-22000-6000,1),sample(fe,22000,2),sample(me,6000,3),gr])); np.save('pa2.npy',P)
PA=np.load('pa2.npy'); PB=np.load('pb.npy'); PC=map_pts(); 
ri=np.where(RED==1)[0]; h=nr//2; side=np.zeros(N); side[ri[:h]]=-1; side[ri[h:]]=1
rs=np.random.RandomState(3); dl=rs.rand(N); sw=rs.normal(0,1,(N,3))
sm=lambda k:np.clip(k,0,1)**2*(3-2*np.clip(k,0,1))
def gatepos(t):
    P=PA.copy(); a=np.radians(68*(1-sm((t-.6)/2.4)))
    for s_ in(-1,1):
        m=side==s_; x,y,z=PA[m].T; c,sn=np.cos(s_*a),np.sin(s_*a); P[m]=np.c_[x*c-y*sn+s_*1.55,x*sn+y*c,z]
    return P
def mix(A,B,k,high):
    kk=sm((k*1.6-dl*.6))[:,None]; e=np.sin(kk*np.pi); return A*(1-kk)+B*kk+e*(sw*[.5,.4,.35]+[0,0,high])
def camp(t):
    a=((1.2-.05*t,-8.4+.1*t,2.3),(-.1,2,1.3),32,7.0); b=((-.6,-8.2+.12*(t-6),2.9),(0,3,1.7),42,12.); 
    k=sm((t-6.2)/1.5); c0=((.1,-3.6,7.2),(.35,.0,0),30,8.0); c1=((.55,-1.6,3.3),(.95,1.15,0),30,4.2); 
    m=lambda p,q,k:(np.array(p[0])*(1-k)+np.array(q[0])*k,np.array(p[1])*(1-k)+np.array(q[1])*k,p[2]*(1-k)+q[2]*k,p[3]*(1-k)+q[3]*k)
    if t<9.6: return m(a,b,k)
    return m(m(b,c0,sm((t-9.6)/1.7)),c1,sm((t-13)/7))
os.makedirs('seq/p',exist_ok=True)
for i in range(i0,i1):
    fn=f'seq/p/{i:04d}.png'
    if os.path.exists(fn): continue
    t=i/FPS
    P=gatepos(t) if t<6.2 else mix(gatepos(6.2),PB,(t-6.2)/1.6,.6) if t<9.6 else mix(PB,PC,(t-9.6)/2.0,1.0)
    P=P+.004*np.sin(t*2+sw*9); C=camp(t); size=1.25+RED*(.35+1.5*float(sm((t-10.4)/1.2))); splat(P,RED,*C,out=fn,ap=3.5,size=size)
