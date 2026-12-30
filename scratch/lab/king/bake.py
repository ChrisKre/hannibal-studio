# Bakes the relief once, seen obliquely from the south (no perspective), so that the film can move over it; and the ways between the places.
#   python bake.py  -> /tmp/king/bake.npz, ways.json
import numpy as np,cv2,json,math,shapefile,tifffile
from numba import njit,prange
from skimage.graph import MCP_Geometric
G='/tmp/geo/';K=150.;LO,LA=15.6,49.9;WX,WY=1020e3,1200e3;CY=60e3;TILT=math.radians(38);EX=5.0
R=6371e3
def fwd(lo,la):
    lo,la=np.radians(lo),np.radians(la);l0,p0=math.radians(LO),math.radians(LA)
    k=np.sqrt(2/(1+math.sin(p0)*np.sin(la)+math.cos(p0)*np.cos(la)*np.cos(lo-l0)))
    return R*k*np.cos(la)*np.sin(lo-l0),R*k*(math.cos(p0)*np.sin(la)-math.sin(p0)*np.cos(la)*np.cos(lo-l0))
def inv(x,y):
    p0=math.radians(LA);r=np.hypot(x,y)+1e-6;c=2*np.arcsin(r/2/R)
    return LO+np.degrees(np.arctan2(x*np.sin(c),r*math.cos(p0)*np.cos(c)-y*math.sin(p0)*np.sin(c))),np.degrees(np.arcsin(np.cos(c)*math.sin(p0)+y*np.sin(c)*math.cos(p0)/r))
NX,NY=int(WX/K),int(WY/K)
def px(x,y): return (x+WX/2)/K,(WY/2+CY-y)/K                     # grid of the ground, north up
@njit(parallel=True,fastmath=True)
def shade(Z,K,az,alt,EX):
    """how much of a low, wide Sun each cell sees"""
    h,w=Z.shape;o=np.ones((h,w),np.float32);dx=math.sin(az);dy=-math.cos(az);tn=math.tan(alt)
    for i in prange(h):
        for j in range(w):
            z=Z[i,j]*EX;m=-9.
            for s in range(1,110):
                q=s*1.3+s*s*.012;a=int(i+dy*q);b=int(j+dx*q)
                if a<0 or b<0 or a>=h or b>=w: break
                v=(Z[a,b]*EX-z)/(q*K)
                if v>m:m=v
            o[i,j]=min(1.,max(0.,(tn+.035-m)/.07))
    return o
@njit(parallel=True,fastmath=True)
def view(Z,K,ct,st,EX,H2):
    """row of the ground that each picture row shows: the nearest wins"""
    h,w=Z.shape;M=np.full((H2,w),-1.,np.float32)
    for j in prange(w):
        top=H2+1.
        for i in range(h-1,-1,-1):
            r=i*ct-Z[i,j]*EX*st/K+60
            if r<top:
                a=int(math.ceil(r));b=int(min(math.ceil(top),H2))
                for q in range(max(a,0),b):
                    M[q,j]=i+(0 if top>H2 else min(1.,(q-r)/max(top-r,1e-3)))
                top=r
    return M
if __name__=='__main__':
    d=np.load(G+'king9.npz');H=d['H'];n=2**int(d['z'])
    X,Y=np.meshgrid(-WX/2+(np.arange(NX)+.5)*K,WY/2+CY-(np.arange(NY)+.5)*K)
    lo,la=inv(X,Y);lo=lo.astype(np.float32);la=la.astype(np.float32);del X,Y
    mx=(((lo+180)/360*n-d['x0'])*256-.5).astype(np.float32);my=(((1-np.arcsinh(np.tan(np.radians(la)))/np.pi)/2*n-d['y0'])*256-.5).astype(np.float32)
    Z=cv2.remap(H,mx,my,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE);del H,mx,my
    raw=cv2.GaussianBlur(Z,(0,0),1.0);print('ground',Z.shape,Z.min(),Z.max())
    ne=tifffile.imread(G+'ne/NE2_HR_LC_SR_W_DR.tif')[30*60:48*60,184*60:208*60].astype(np.float32)/255
    c=cv2.remap(cv2.GaussianBlur(ne,(0,0),1.2),((lo-4)*60).astype(np.float32),((60-la)*60).astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE);del ne
    water=((Z<1.0)&((la>53.4)|(la<46.2))).astype(np.uint8)
    nl,lab,st,_=cv2.connectedComponentsWithStats(water);keep=np.isin(lab,[k for k in range(1,nl) if st[k,4]>3000]);del lab
    sea=cv2.GaussianBlur(keep.astype(np.float32),(0,0),.8)
    riv=np.zeros((NY,NX),np.uint8)
    def draw(pts,wd,fill=False):
        x,y=fwd(np.array([p[0] for p in pts]),np.array([p[1] for p in pts]));a,b=px(x,y);q=np.round(np.stack([a,b],1)*16).astype(np.int32)
        if q[:,0].max()<0 or q[:,0].min()>NX*16 or q[:,1].max()<0 or q[:,1].min()>NY*16: return
        cv2.fillPoly(riv,[q],255,cv2.LINE_AA,4) if fill else cv2.polylines(riv,[q],False,255,wd,cv2.LINE_AA,4)
    box=lambda s:s.bbox[0]<26 and s.bbox[2]>5 and s.bbox[1]<57 and s.bbox[3]>43
    for s in shapefile.Reader(G+'ne/ne_10m_rivers_lake_centerlines.shp').iterShapeRecords():
        if s.shape.points and box(s.shape):
            P=list(s.shape.parts)+[len(s.shape.points)]
            for a,b in zip(P,P[1:]): draw(s.shape.points[a:b],max(2,int(9-(s.record['scalerank'] or 9)*.8)))
    for s in shapefile.Reader(G+'ne/ne_10m_lakes.shp').iterShapes():
        if s.points and box(s): draw(s.points[:([*s.parts,len(s.points)][1])],1,True)
    riv=np.maximum(cv2.GaussianBlur(riv.astype(np.float32)/255,(0,0),.9),sea)
    # colour: land cover of Natural Earth, darkened, with a grain of woods
    rng=np.random.default_rng(2)
    def noise(s): v=cv2.resize(rng.normal(0,1,(int(NY/s)+2,int(NX/s)+2)).astype(np.float32),(NX,NY),interpolation=cv2.INTER_CUBIC);return v
    g=c.mean(2,keepdims=True);col=np.clip(g+(c-g)*1.5,0,1)**2.3*np.array([.60,.62,.42],np.float32);del c,g
    wood=1/(1+np.exp(-(noise(7)*.9+noise(22)*.9+noise(70)*.8+(raw-420)/330)*2.2));wood*=raw<1750
    grain=noise(1.6)*.5+noise(3)*.5
    col=col*(1-.62*wood[...,None])+np.array([.030,.055,.024],np.float32)*(.75*wood)[...,None]
    rock=np.clip((raw-1750)/500,0,1)[...,None];col=col*(1-rock)+np.array([.30,.28,.26],np.float32)*rock
    snow=np.clip((raw+noise(9)*120-2350)/250,0,1)[...,None];col=col*(1-snow)+np.array([.80,.84,.92],np.float32)*snow
    rough=raw+wood*(26+14*grain)
    gx=cv2.Sobel(rough,cv2.CV_32F,1,0,ksize=3)/8/K*EX;gy=-cv2.Sobel(rough,cv2.CV_32F,0,1,ksize=3)/8/K*EX
    dry=1-np.minimum(riv,1);gx*=dry;gy*=dry
    nz=1/np.sqrt(1+gx*gx+gy*gy);N=np.stack([-gx*nz,-gy*nz,nz],-1).astype(np.float32);del gx,gy
    az,alt=math.radians(302),math.radians(17)
    S=np.array([math.sin(az)*math.cos(alt),math.cos(az)*math.cos(alt),math.sin(alt)],np.float32)
    sh=shade(raw,K,az,alt,EX);ao=np.clip(1+(raw-cv2.GaussianBlur(raw,(0,0),14))*EX/2600,.55,1.15)
    lum=(np.clip(N@S,0,1)*sh)[...,None]*np.array([1.0,.72,.44],np.float32)*2.5+(ao*(.45+.55*N[...,2]))[...,None]*np.array([.17,.24,.40],np.float32)
    w3=riv[...,None];col=col*(1-w3)+np.array([.030,.075,.105],np.float32)*w3
    ct,s_=math.cos(TILT),math.sin(TILT);H2=int(NY*ct)+80
    M=view(raw,K,ct,s_,EX,H2);xx=np.tile(np.arange(NX,dtype=np.float32),(H2,1))
    V=lambda a:cv2.remap(a,xx,M,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    pic=V(col*lum+w3*np.array([.012,.018,.024],np.float32));alb=V(col);Nv=V(N)
    print('picture',pic.shape)
    np.savez('/tmp/king/bake.npz',pic=pic.astype(np.float16),alb=alb.astype(np.float16),N=Nv.astype(np.float16),raw=raw[::4,::4].astype(np.float16))
    cv2.imwrite("/tmp/king/pic.jpg",(np.clip(1-np.exp(-pic[...,::-1]*1.9),0,1)**.5*255)[::3,::3].astype(np.uint8))
    # ways: the cheapest over the slopes on cells of 1.2 km; water costs, valleys help. Reckoned, not known
    J=json.load(open('/tmp/otto/days.json'));L=J['loc'];L['Lubljana']=[46.05,14.51]
    D=J['days'];st=[x[1] for x in D if x[1]];pairs=sorted({(a,b) for a,b in zip(st,st[1:]) if a!=b})
    q=8;z=cv2.resize(raw,(NX//q,NY//q),interpolation=cv2.INTER_AREA);gy_,gx_=np.gradient(z,K*q);cost=1+(np.hypot(gx_,gy_)*28)**1.4+np.clip((z-900)/500,0,6)
    cost[cv2.resize(sea,(NX//q,NY//q),interpolation=cv2.INTER_AREA)>.5]=14
    at={}
    for p in {k for u in pairs for k in u}: a,b=px(*fwd(L[p][1],L[p][0]));at[p]=(float(a),float(b))
    W={};by={}
    for a,b in pairs: by.setdefault(a,[]).append(b)
    for a,bs in by.items():
        m=MCP_Geometric(cost);i=lambda p:(min(int(at[p][1]/q),cost.shape[0]-1),min(int(at[p][0]/q),cost.shape[1]-1))
        m.find_costs([i(a)],[i(b) for b in bs])
        for b in bs:
            t=np.array(m.traceback(i(b)),float)[:,::-1]*q+q/2;t[0]=at[a];t[-1]=at[b]
            if len(t)>5:
                k=np.ones(5)/5;u=np.stack([np.convolve(np.pad(t[:,c],2,'edge'),k,'valid') for c in(0,1)],1);u[0],u[-1]=t[0],t[-1];t=u
            W[a+'|'+b]=[[round(x,1),round(y,1)] for x,y in t]
    json.dump(dict(ways=W,at=at),open('/tmp/king/ways.json','w'))
    km=sum(np.hypot(*np.diff(np.array(W[a+'|'+b]),axis=0).T).sum()*K/1000 for a,b in zip(st,st[1:]) if a!=b)
    air=sum(math.dist(at[a],at[b])*K/1000 for a,b in zip(st,st[1:]) if a!=b);print('km on these ways',km,'as the crow flies',air,len(pairs))
