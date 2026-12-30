# The Moon's shadow over the Mediterranean: 2 August 2027, every total eclipse in between, 11 February 217 BC.
#   python clip.py OUT.mp4 [still SECOND...]
import sys,json,math,subprocess,numpy as np,cv2,astronomy as A
sys.path.insert(0,'..')
from multiprocessing import Pool
from PIL import Image,ImageDraw
from card import card,font
cv2.setNumThreads(1)
W,H,FPS,T=1920,1080,30,40.0
LO0,LA1,PP=-40,65,60
B=np.load('/tmp/ecl/base.npz');P=json.load(open('/tmp/ecl/paths.json'))
c=B['c'].astype(np.float32);Z=B['Z'].astype(np.float32);land=B['land'];gx=B['gx'].astype(np.float32);gy=B['gy'].astype(np.float32);CITY=B['L'].astype(np.float32)
h,w=c.shape[:2]
# grade: deep sea from the measured sea floor, richer land
g=c.mean(2,keepdims=True);l=np.clip(g+(c-g)*1.55,0,1)**2.5*np.array([.80,.72,.60],np.float32)
dep=np.clip(-Z/4200,0,1)[...,None]**.55
sea=np.array([.055,.20,.27],np.float32)*(1-dep)+np.array([.012,.045,.095],np.float32)*dep
lm=cv2.GaussianBlur(land.astype(np.float32),(0,0),.8)[...,None]
BASE=l*lm+sea*(1-lm);LM=lm[...,0]
gx=gx*(LM*.9+.12);gy=gy*(LM*.9+.12)
del c,l,g,sea,dep

def smooth(a,b,x): x=np.clip((x-a)/(b-a),0,1);return x*x*(3-2*x)
def key(t,ks):
    for (t0,*a),(t1,*b) in zip(ks,ks[1:]):
        if t<=t1: u=smooth(t0,t1,t);return [p+(q-p)*u for p,q in zip(a,b)]
    return ks[-1][1:]
# time of the sky: a clock for 2027, then the way back, then a clock for 217 BC
U27=A.Time.Make(2027,8,2,0,0,0).ut
E17=A.SearchGlobalSolarEclipse(A.Time.Make(-216,1,20,0,0,0)).peak.ut
D17=math.floor(E17-.5)+.5
RUN=(2.2,14.5);BACK=(16.0,23.5);OLD=(24.0,37.0)
def ut(t):
    if t<BACK[0]: return U27+(8+40/60+np.clip((t-RUN[0])/(RUN[1]-RUN[0]),0,1.15)*(97/60))/24
    return D17+(13+35/60+np.clip((t-OLD[0])/(OLD[1]-1.5-OLD[0]),0,1)*(78/60))/24      # ends near the deepest moment at Arpi
CAM=[(0,-4.0,36.5,2500,46,20),(3,-2.0,36.5,2100,46,20),(14.5,21.5,33.0,2700,42,12),(17,13,37.5,4300,34,0),(23.5,13,38,4300,34,0),(29,15.6,40.9,1250,44,8),(40,16.0,41.4,900,48,14)]

def vec(la,lo): return np.array([math.cos(la)*math.cos(lo),math.cos(la)*math.sin(lo),math.sin(la)])
def camera(t):
    lo,la,dist,tilt,az=key(t,CAM);lo,la,tilt,az=map(math.radians,(lo,la,tilt,az))
    up=vec(la,lo);e=np.array([-math.sin(lo),math.cos(lo),0]);n=np.cross(up,e)
    f=n*math.cos(az)+e*math.sin(az)
    eye=up+dist/6371*(up*math.cos(tilt)-f*math.sin(tilt))
    z=(up-eye);z/=np.linalg.norm(z);x=np.cross(z,up);x/=np.linalg.norm(x);y=np.cross(x,z)
    return eye,x,y,z
FO=1/math.tan(math.radians(30)/1)*.5*W*.62
def project(la,lo,C):
    eye,x,y,z=C;p=vec(math.radians(la),math.radians(lo));d=p-eye
    if d@p>0: return None
    return W/2+FO*(d@x)/(d@z),H/2-FO*(d@y)/(d@z)

LAg=65-np.arange(0,651,2)/10.;LOg=-40+np.arange(0,1151,2)/10.
def sky(u):
    """angle between Sun and Moon and their radii, on a grid of the ground; the ground is an ellipsoid"""
    t=A.Time(u);R=A.Rotation_EQJ_EQD(t);th=A.SiderealTime(t)*math.pi/12;k=149597870.7
    f=lambda b:(lambda v:np.array([v.x,v.y,v.z])*k)(A.RotateVector(R,A.GeoVector(b,t,True)))
    s,m=f(A.Body.Sun),f(A.Body.Moon);cr=np.array([[math.cos(th),math.sin(th),0],[-math.sin(th),math.cos(th),0],[0,0,1]]);s,m=cr@s,cr@m
    la,lo=np.meshgrid(np.radians(LAg),np.radians(LOg),indexing='ij')
    N=6378.137/np.sqrt(1-.00669438*np.sin(la)**2)
    p=np.stack([N*np.cos(la)*np.cos(lo),N*np.cos(la)*np.sin(lo),N*.99330562*np.sin(la)],-1)
    a,b=s-p,m-p;na,nb=np.linalg.norm(a,axis=-1),np.linalg.norm(b,axis=-1)
    sep=2*np.arcsin(np.linalg.norm(a/na[...,None]-b/nb[...,None],axis=-1)/2)
    return sep.astype(np.float32),(696000/na).astype(np.float32),(1737.4/nb).astype(np.float32),s/np.linalg.norm(s),(s,m)
def covered(d,r,q):
    """share of the Sun's disc (radius r) behind the Moon (radius q) at distance d"""
    d=np.maximum(d,1e-9)
    a=np.arccos(np.clip((d*d+r*r-q*q)/(2*d*r),-1,1));b=np.arccos(np.clip((d*d+q*q-r*r)/(2*d*q),-1,1))
    k=np.sqrt(np.maximum((-d+r+q)*(d+r-q)*(d-r+q)*(d+r+q),0))/2
    return np.where(d>=r+q,0,np.where(d<=np.abs(q-r),np.minimum(1,(q/r)**2),(r*r*a+q*q*b-k)/(math.pi*r*r)))

yy,xx=np.mgrid[0:H,0:W].astype(np.float32);xx=(xx+.5-W/2)/FO;yy=(H/2-yy-.5)/FO
rng=np.random.default_rng(3);STARS=[(rng.uniform(0,W),rng.uniform(0,H*.5),rng.uniform(.15,1)**3) for _ in range(500)]
def lin(im): return np.clip(im,0,None)
def ground(t):
    C=eye,x,y,z=camera(t)
    d=xx[...,None]*x.astype(np.float32)+yy[...,None]*y.astype(np.float32)+z.astype(np.float32);d/=np.linalg.norm(d,axis=2,keepdims=True)
    b=d@eye.astype(np.float32);cc=float(eye@eye-1);D=b*b-cc;hit=(D>0)&(b<0);s=-b-np.sqrt(np.maximum(D,0))
    p=eye.astype(np.float32)+d*s[...,None]
    la=np.degrees(np.arcsin(np.clip(p[...,2],-1,1)));lo=np.degrees(np.arctan2(p[...,1],p[...,0]))
    mx=((lo-LO0)*PP-.5).astype(np.float32);my=((LA1-la)*PP-.5).astype(np.float32)
    S=lambda im,i=cv2.INTER_LINEAR:cv2.remap(im,mx,my,i,borderMode=cv2.BORDER_REPLICATE)
    col=S(BASE,cv2.INTER_CUBIC);lm=S(LM);sx=S(gx);sy=S(gy)
    sep,rs,rm,sun,_=sky(ut(t))
    G=lambda im:cv2.remap(im,((lo+40)*5).astype(np.float32),((65-la)*5).astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    dark=covered(G(sep),G(rs),G(rm))
    back=smooth(BACK[0]-.8,BACK[0]+.6,t)*(1-smooth(BACK[1]-.3,BACK[1]+1.6,t))      # while the years run there is no hour of the day
    dark=dark*(1-back)
    # light of the real Sun on the measured slopes, five times too steep so that they show
    lar,lor=np.radians(la),np.radians(lo)
    E=np.stack([-np.sin(lor),np.cos(lor),0*lor],-1);N=np.stack([-np.sin(lar)*np.cos(lor),-np.sin(lar)*np.sin(lor),np.cos(lar)],-1)
    n=p-E*(sx*7)[...,None]-N*(sy*7)[...,None];n/=np.linalg.norm(n,axis=2,keepdims=True)
    su=sun.astype(np.float32);mu=p@su
    if back>0: q=vec(math.radians(30),math.radians(-40)).astype(np.float32);nl=(n@su)*(1-back)+(n@q)*back;mu=mu*(1-back)+back*.8
    else: nl=n@su
    day=smooth(-.10,.16,mu)
    warm=np.exp(-np.maximum(mu,0)*5.5)[...,None]                                     # low Sun: warm light
    sunc=np.array([1.0,.965,.90],np.float32)*(1-warm)+np.array([1.0,.62,.34],np.float32)*warm
    lit=np.clip(nl,0,1)[...,None]**.85*sunc*1.55*day[...,None]+np.array([.16,.21,.30],np.float32)*(.25+.75*day[...,None])
    f=(1-dark)
    eyeL=np.where(f>0,np.maximum(f,1e-6)**.95,0)                                      # the eye gets used to the dark: not linear
    ring=np.exp(-((dark-.968)/.016)**2)
    img=col*(lit*eyeL[...,None]+np.array([.020,.028,.050],np.float32)*dark[...,None]**8)
    img+=col*ring[...,None]*np.array([.55,.24,.08],np.float32)*.42*(t<BACK[0])
    # glint on the water
    hv=su-d;hv/=np.linalg.norm(hv,axis=2,keepdims=True)
    wob=S(cv2.GaussianBlur(NOISE,(0,0),1.0))
    gl=np.maximum((p*hv).sum(2),0)**90*(1-lm)*(1+wob*.5)*eyeL*(1-back);img+=gl[...,None]*sunc*.55
    if t<BACK[0]+1: img+=(S(CITY)*smooth(.985,1.0,dark))[...,None]*np.array([1.0,.66,.30],np.float32)*.5
    # air: more of it near the edge of the globe
    air=np.clip(1+(p*d).sum(2),0,1)**3.2;img=img*(1-.75*air[...,None])+air[...,None]*np.array([.30,.50,.78],np.float32)*(eyeL*day)[...,None]*.8
    # space
    rmin=np.sqrt(np.maximum((eye.astype(np.float32)+d*(-b)[...,None])**2,0).sum(2))
    sp=np.exp(-np.maximum(rmin-1,0)/.0085)[...,None]*np.array([.22,.42,.78],np.float32)*.75
    ed=np.clip((rmin-1)*FO/np.maximum(-b,1e-3)+.5,0,1)[...,None]
    sp=sp+np.array([.004,.006,.012],np.float32)
    img=np.where(hit[...,None],img,0)*(1-ed)+sp*ed
    if ed.max()>0:
        for a,o,m in STARS:
            i,j=int(o),int(a)
            if ed[i,j]>.99 and rmin[i,j]>1.02: img[i,j]+=m*.8
    return img,C,dark
NOISE=np.random.default_rng(1).normal(0,1,(h,w)).astype(np.float32)

def year(y): return f'{1-y} v. Chr.' if y<=0 else f'{y}'
def pin(im,q,r=7):
    d=ImageDraw.Draw(im);d.ellipse([q[0]-r,q[1]-r,q[0]+r,q[1]+r],fill=(214,164,64),outline=(40,24,12),width=2)
def disc(u,la,lo,r):
    """the Sun as it stood over a place: real size of the Moon, real side of the bite, up is up"""
    ob=A.Observer(la,lo,0);t=A.Time(u)
    def ho(b): q=A.Equator(b,t,ob,True,True);z=A.Horizon(t,ob,q.ra,q.dec,A.Refraction.Airless);return z.azimuth,z.altitude,q.dist
    sa,sh,sd=ho(A.Body.Sun);ma,mh,md=ho(A.Body.Moon);rs=math.degrees(696000/149597870.7/sd);rm=math.degrees(1737.4/149597870.7/md)
    return (ma-sa)*math.cos(math.radians(sh))/rs*r,-(mh-sh)/rs*r,rm/rs*r,sh
def sunbox(img,cx,cy,u,la,lo,a,r=118):
    dx,dy,rm,alt=disc(u,la,lo,r);Y,X=np.mgrid[0:H,0:W].astype(np.float32);q=np.hypot(X-cx,Y-cy);R=r*1.95
    m=np.clip(R-q,0,1)[...,None]*a;edge=np.exp(-((q-R)/3)**2)[...,None]*a
    su=np.clip(r-q+.5,0,1);mo=np.clip(np.hypot(X-cx-dx,Y-cy-dy)-rm+.5,0,1);lim=1-.35*np.clip(q/r,0,1)**4
    s=(su*mo*lim)[...,None]*np.array([1.7,1.05,.42]);gl=cv2.GaussianBlur((su*mo),(0,0),26)[...,None]*np.array([.62,.28,.09])
    sk=np.linspace(0,1,H)[:,None,None];sk=np.clip((sk*H-(cy-R))/(2*R),0,1)*np.array([.30,.14,.06])+np.array([.07,.06,.10])
    img=img*(1-m)+(sk+gl+s)*m;return img*(1-edge)+edge*np.array([.80,.60,.26])
def line(im,pts,C,col,wd):
    q=[project(b,a,C) for a,b in pts if LO0-20<a<100];q=[p for p in q if p and -900<p[0]<W+900 and -900<p[1]<H+900]
    if len(q)>1: cv2.polylines(im,[np.round(np.array(q)*16).astype(np.int32)],False,col,wd,cv2.LINE_AA,4)

TOWNS=[('Cádiz',36.53,-6.3,'c',-130),('Gibraltar',36.14,-5.35,'c',52),('Sfax',34.74,10.76,'c',-130),('Luxor',25.7,32.64,'c',-130)]
def when(la,lo):
    e=A.SearchLocalSolarEclipse(A.Time(U27-3),A.Observer(la,lo,0));return e.peak.time.ut,round((e.total_end.time.ut-e.total_begin.time.ut)*86400)
TW=[when(a,b) for _,a,b,_,_ in TOWNS]
def frame(i):
    t=i/FPS;img,C,dark=ground(t)
    ba=smooth(BACK[0],BACK[0]+.5,t)*(1-smooth(BACK[1]+.2,BACK[1]+1.8,t));yr=None
    if ba>0:
        u=np.clip((t-BACK[0]-.3)/(BACK[1]-BACK[0]-.8),0,1);yr=2027-2243*u
        lay=np.zeros((H,W,3),np.float32);new=np.zeros((H,W,3),np.float32)
        for o in P:
            if o['year']<yr: continue
            k=(o['year']-yr)/2243*(BACK[1]-BACK[0]-.8)
            line(new if k<.35 else lay,o['p'],C,(1,1,1),2)
        s=cv2.GaussianBlur(new,(0,0),7);img=img*(1-.45*ba)
        img+=ba*(lay*np.array([.55,.33,.10])*.75+cv2.GaussianBlur(lay,(0,0),4)*np.array([.5,.22,.05])*.55+new*np.array([1.3,1.0,.6])+s*np.array([1.4,.7,.2]))
    img=1-np.exp(-img*1.75);img=np.clip(img,0,1)**(1/2.0)
    v=1-.34*((np.linspace(-1,1,W)[None]**2+np.linspace(-1,1,H)[:,None]**2)/2)**1.4;img*=v[...,None]
    sb=smooth(28.0,29.2,t)
    if sb>0: img=sunbox(img,1500,330,ut(t),41.57,15.53,sb)
    im=Image.fromarray((np.clip(img,0,1)*255+np.random.default_rng(i).uniform(0,1,(H,W,1))).clip(0,255).astype(np.uint8)).convert('RGBA')
    d=ImageDraw.Draw(im)
    if t<BACK[0]+.3:
        a=smooth(.3,.9,t)*(1-smooth(BACK[0]-.4,BACK[0]+.2,t));x=(ut(t)-U27)*24+2;card(im,230,48,['2. August 2027',f'{int(x)}:{int(x%1*60)//5*5:02d} Uhr in Deutschland'],a)
        for (n,la,lo,an,dy),(pk,s) in zip(TOWNS,TW):
            q=project(la,lo,C);tt=RUN[0]+((pk-U27)*24-8-40/60)/(97/60)*(RUN[1]-RUN[0])
            a=smooth(tt-.5,tt-.1,t)*(1-smooth(tt+3.0,tt+3.5,t))
            if q and a>0: pin(im,q);card(im,q[0]+(-130 if n=='Cádiz' else 60 if n=='Gibraltar' else 0),q[1]+dy,[n,f'{s//60} min {s%60:02d} s Nacht'],a,scale=.74)
    if yr is not None and ba>0:
        card(im,W/2,48,[year(round(yr)),f'{sum(o["year"]>=yr for o in P)} totale Finsternisse'],ba)
    if t>OLD[0]+.2:
        a=smooth(OLD[0]+.3,OLD[0]+1,t);card(im,270,48,['11. Februar 217 v. Chr.','am Nachmittag'],a)
        q=project(41.57,15.53,C);a=smooth(26.6,27.2,t)
        if a>0:
            pin(im,q);card(im,q[0]-150,q[1]+26,['Arpi'],a,scale=.8)
            if sb>.02: d=ImageDraw.Draw(im);d.line([q,(1500-230*.80,330+230*.62)],fill=(204,153,66,int(255*sb)),width=3);pin(im,q)
        a=smooth(29.4,30.2,t)
        if a>0:
            cv=float(covered(*[np.float64(v) for v in (lambda o:(math.hypot(o[0],o[1]),118.,o[2]))(disc(ut(t),41.57,15.53,118))]))
            card(im,1500,590,['„Die Sonne im Kampf mit dem Mond“','Livius 22,1',f'bedeckt: {round(cv*100)} %'],a,scale=.74)
    f=font('AlegreyaSans-Bold.ttf',17);ImageDraw.Draw(im).text((W-18,H-28),'Gelände: Terrain Tiles · Karte: Natural Earth · Schatten: berechnet',font=f,fill=(255,255,255,120),anchor='ra')
    out=np.array(im.convert('RGB')).astype(np.float32);out*=smooth(0,.6,t)*(1-smooth(T-.7,T-.05,t));return out.astype(np.uint8).tobytes()
if __name__=='__main__':
    if sys.argv[2:3]==['still']:
        for s in sys.argv[3:]: Image.frombytes('RGB',(W,H),frame(int(float(s)*FPS))).save(f'{sys.argv[1]}-{s}.jpg',quality=90)
    else:
        ff=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-c:v','libx264','-crf','17','-preset','medium','-threads','2','-pix_fmt','yuv420p',sys.argv[1]],stdin=subprocess.PIPE)
        with Pool(4) as p:
            for b in p.imap(frame,range(int(T*FPS)),chunksize=2): ff.stdin.write(b)
        ff.stdin.close();ff.wait()
