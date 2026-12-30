# third round: the same paper world at night. Blender draws the dark paper, numpy adds one light per real place.
from calm import *
from PIL import Image
from scipy.ndimage import gaussian_filter as gf
LN=np.array([p[3] for p in places],float)
def project(C,P,W,H):
    M=np.array(C.matrix_world.inverted()); q=P@M[:3,:3].T+M[:3,3]; z=-q[:,2]; k=C.data.lens/C.data.sensor_width*W; zz=np.where(z>1e-6,z,1e9); return W/2+k*q[:,0]/zz,H/2-k*q[:,1]/zz,z,k
def lights(x,y,s,e,W,H):
    """energy e spread as a round spot of s pixels"""
    img=np.zeros((H,W)); ok=(x>-60)&(x<W+60)&(y>-60)&(y<H+60)&(e>0); x,y,s,e=x[ok],y[ok],np.clip(s[ok],.55,40),e[ok]
    ed=.55*1.25**np.arange(21); b=np.digitize(s,ed)
    pad=64
    for i in np.unique(b):
        q=b==i; g=np.zeros((H+2*pad,W+2*pad)); X,Y=x[q]+pad-.5,y[q]+pad-.5; x0=np.floor(X).astype(int); y0=np.floor(Y).astype(int); fx,fy=X-x0,Y-y0
        for dx,dy,w in((0,0,(1-fx)*(1-fy)),(1,0,fx*(1-fy)),(0,1,(1-fx)*fy),(1,1,fx*fy)): np.add.at(g,(np.clip(y0+dy,0,H+2*pad-1),np.clip(x0+dx,0,W+2*pad-1)),w*e[q])
        S=ed[i-1]*1.1; img+=gf(g,S,truncate=3.2)[pad:-pad,pad:-pad]*2*math.pi*S*S
    return img
def bloom(L,k): return L+k*(.5*gf(L,3*L.shape[1]/960)+.3*gf(L,10*L.shape[1]/960)+.2*gf(L,32*L.shape[1]/960))
SZ=np.array([.03,.10,.42,1.3])
def compose(base,layers,glow=.5,seed=0,grain=.012,vig=.35):
    """layers: (light image, colour). dense areas are compressed, so they glow instead of turning into a blot"""
    H,W=base.shape[:2]; out=base.copy()
    for L,c,cap in layers: out+=(cap*(1-np.exp(-bloom(L,glow if cap>1 else glow*.45)/cap)))[...,None]*np.array(hexc(c))
    yy,xx=np.mgrid[0:H,0:W]; r=((xx/W-.5)**2+(yy/H-.5)**2)*2; out*=(1-vig*r)[...,None]
    out=out/(1+out*.18); out=np.where(out<=.0031308,out*12.92,1.055*np.maximum(out,1e-9)**(1/2.4)-.055)
    out+=np.random.RandomState(seed).normal(0,grain,(H,W,1)); return Image.fromarray((out.clip(0,1)*255).astype('uint8'))
def srgb2lin(a): return np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)
def load(fn): return srgb2lin(np.asarray(Image.open(fn).convert('RGB'))/255.)
MOODS=dict(blau=dict(tint=(.34,.50,.95),k=.10,other='#a9bfe8',name='#ffa632',oe=.085,cap=.6),
 glut=dict(tint=(1.0,.70,.52),k=.065,other='#e8c6a4',name='#ff8a2a',oe=.075,cap=.5),
 tinte=dict(tint=(.36,.70,.72),k=.075,other='#a8d3cc',name='#ffc04a',oe=.08,cap=.55),
 kohle=dict(tint=(.82,.80,.84),k=.06,other='#d8d2c8',name='#ffb52e',oe=.075,cap=.5))
if __name__=='__main__':
    W,H=1344,756; bpy
    s=reset(); s.view_settings.view_transform='Standard'; world((1,1,1),.10)
    sheet(box(-60,-60,60,60),mat('tb','#6a6a6a',rough=.9,bump=.15,bscale=3),T(0,0,-.09),th=0)
    g=germany(); sheet(g.simplify(.004),mat('land','#d8d8d8',rough=.9,bump=.25,bscale=9),T(0,0,-.03),th=.06)
    area((-13,7,5),(0,0,0),1.5,2600); C=cam((.0,-6.6,13.6),(.0,-.25,0),36,None)
    import os; os.path.exists('/tmp/w/o/n-base.png') or render('/tmp/w/o/n-base.png',W,H,20); B=load('/tmp/w/o/n-base.png'); g=B.mean(2,keepdims=True)
    bpy.context.view_layer.update(); P=np.c_[A,np.zeros(len(A))]; x,y,z,k=project(C,P,W,H); r=np.random.RandomState(2); v=r.lognormal(0,.35,len(A))
    for n,m in MOODS.items():
        a=lights(x[~K_],y[~K_],np.full((~K_).sum(),.62)*(1+.32*LN[~K_]),m['oe']*10*v[~K_]*SZ[LN[~K_].astype(int)],W,H); b=lights(x[K_],y[K_],np.full(K_.sum(),.85),1.25*v[K_],W,H)
        compose(g*m['k']*np.array(m['tint']),[(a,m['other'],m['cap']),(b,m['name'],1.5)],.55).save(f'/tmp/w/o/n-{n}.png')
