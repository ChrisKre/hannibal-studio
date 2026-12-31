# Third trial: one shadow and one clock, from the open Atlantic to Luxor on 2 August 2027. A small window shows the Sun over Munich at that same second.
#   SS=.667 python clip3.py OUT.mp4 [still SECOND...]        needs clip2.py's data and two grids of Luxor (see docs/lab/round-4.md)
import sys,math,os,subprocess,numpy as np,cv2
ARG=sys.argv[:];sys.argv=['x'];import clip2 as C2;sys.argv=ARG
from PIL import Image,ImageDraw
from card import card,font
import numba as nb
K,N,A=C2.K,C2.N,C2.A;s_=K.smooth;W,H,FPS=1920,1080,24;SS=float(os.environ.get('SS','1'));TOT=54.
T1,T2,T3,T4,T5=11.,21.,32.,41.,47.5                      # cuts: Gibraltar, over Africa, Luxor, the Sun, 2081
U27=K.U27;U81=A.Time.Make(2081,9,3,0,0,0).ut;lerp=lambda a,b,x:a+(b-a)*np.clip(x,0,1)
def minute(t):                                           # minutes since midnight in Germany; runs forward only, until the jump to 2081
    if t<T1: return lerp(629,641,t/T1)
    if t<T2: return lerp(641,650.6,((t-T1)/(T2-T1))**.8)
    if t<T3: return lerp(651,713,(t-T2)/(T3-T2))
    if t<T4: return lerp(713.5,723.4,((t-T3)/(T4-T3))**.75)
    if t<T5: return lerp(723.6,728.75,(t-T4)/(T5-T4))
    return lerp(572,583,(t-T5)/(TOT-T5))
def ut(t): return (U27 if t<T5 else U81)+(minute(t)-120)/1440
def axis(u):
    """where the middle of the shadow meets the ground: latitude, longitude"""
    t=A.Time(u);R=A.Rotation_EQJ_EQD(t);th=A.SiderealTime(t)*math.pi/12
    f=lambda b:(lambda v:np.array([v.x,v.y,v.z])*149597870.7)(A.RotateVector(R,A.GeoVector(b,t,True)));s,m=f(A.Body.Sun),f(A.Body.Moon)
    k=np.array([1,1,1/.99664719]);a,b=(m-s)/np.linalg.norm(m-s)*k/6378.137,m*k/6378.137;B=a@b;D=B*B-(a@a)*(b@b-1)
    if D<0: return None
    p=b+a*((-B-math.sqrt(D))/(a@a));x=p/np.linalg.norm(p);return math.degrees(math.asin(x[2])),(math.degrees(math.atan2(x[1],x[0])-th)+180)%360-180
def speed(u):
    a,b=(tuple(map(math.radians,axis(u+d/1440))) for d in (-.5,.5));return 6371*math.acos(min(1,math.sin(a[0])*math.sin(b[0])+math.cos(a[0])*math.cos(b[0])*math.cos(a[1]-b[1])))*60
def globe(t):
    u=ut(t);la,lo=axis(u)
    if t<T1: q=(lerp(-13,lo,s_(0,T1-.5,t)),lerp(38.5,la,s_(0,T1-.5,t)),math.exp(lerp(math.log(3300),math.log(420),s_(1.5,T1,t))),lerp(26,34,t/T1),14)
    elif t<T3: x=s_(T3-2.6,T3,t);y=s_(T2,T2+3,t);q=(lerp(lo+1,lerp(lo+2.5,lo,x),y),lerp(la,lerp(la+3.2,la,x),y),math.exp(lerp(math.log(500),lerp(math.log(2700),math.log(420),x),y)),lerp(20,30,y),8)
    else: x=(t-T5)/(TOT-T5);q=(lerp(8.6,9.6,x),lerp(48.6,48.2,x),lerp(1500,1150,x),lerp(24,34,x),10)
    save=K.ut,K.CAM;K.ut=lambda _:u;K.CAM=[(-1,*q),(99,*q)]
    try: img,C,_=K.ground(5.)                           # clip.py hides the shadow at the seconds in which its years run back: never ask for those
    finally: K.ut,K.CAM=save
    return np.clip(1-np.exp(-img*(2.9 if t<T1 else 1.9 if t<T3 else 3.6)),0,1)**.5,C
LUX=None
def luxor():
    """heights over the Nile's surface, so that the river is water and the valley green"""
    global LUX
    if LUX is None:
        LUX=N.Place(25.675,32.695,'/tmp/ecl2/lux12.npz',(32.0,25.3,33.1,26.2),2600,'/tmp/ecl2/lux9.npz',(27,21,38,30),300,.0);u=N.UP/1000
        for k in 'FC': 
            Z=getattr(LUX,k);L=(70 if k=='F' else 74)*u;riv=(cv2.GaussianBlur(Z,(0,0),1.2)<L+1.4*u) if k=='F' else np.zeros(Z.shape,bool);riv=cv2.morphologyEx(riv.astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3)));g,lab,st,_=cv2.connectedComponentsWithStats(riv)
            keep=np.isin(lab,[i for i in range(1,g) if st[i,4]>400]);setattr(LUX,k,np.where(keep,-.01,np.maximum(Z-L,.004)).astype(np.float32))
        LUX.gh=.024
    return LUX
def near(t,w,h):
    u=ut(t);f,b=C2.left(u)
    if t<T2:
        C2.places();v=(t-T1)/(T2-T1);o,d,_,_=C2.CAMG(w,h,44-4*v,281-v,-1.5+3.5*s_(.4,1,v),1.15-.2*v,f,b,C2.lg,C2.hor(u,36.10,-5.215),(3.6,3.45,3.2),(.55,.8,1.25),(-3.4*v,.2*v));C2.lights(o,d,u);ex=2.6
    else:
        p=luxor();v=(t-T3)/(T4-T3);o,d,_,_=p.shot(w,h,46-3*v,292+5*v,-6.5+6*s_(.35,1,v),1.05-.2*v,f,b,C2.lg,C2.hor(u,25.70,32.64),(3.5,3.35,3.1),(.5,.72,1.1),(-2.5*v,.5*v));ex=2.4
    m=max(float(o.mean()),.0033);return C2.tone(o,ex*(m/.10)**-.66*(1-.42*s_(.02,.0045,m)),1.5)
def sun(t,w,h):
    u=ut(t);k=h/1080;r=(150+22*(t-T4)/(T5-T4))*k;dx,dy,rm,_=K.disc(u,25.70,32.64,r);o=np.zeros((h,w,3),np.float32);d=math.hypot(dx,dy);tot=d<rm-r
    yy=np.linspace(0,1,h)[:,None,None];c=float(K.covered(np.float64(d),float(r),rm));o+=((1-c)**.5*np.array([.05,.11,.26])+np.array([.005,.007,.016])*(1+yy)).astype(np.float32)
    C2.sundisc(o,w*.5,h*.46,r,dx,dy,rm,.9*(1-s_(rm-r-.004*r,rm-r+.03*r,d)),[2.6,2.35,1.7]);x=d-(rm-r)
    if x>-.004*r:                                        # the first light at the edge
        a=math.exp(-(x/(.03*r))**2) if x>0 else math.exp(-(x/(.002*r))**2);cx,cy=w*.5-dx/d*r,h*.46-dy/d*r;Y,X=np.mgrid[0:h,0:w].astype(np.float32);q=np.hypot(X-cx,Y-cy);o+=(a*(np.exp(-(q/(r*.12))**2)*6+.5/(1+(q/(r*.16))**2)))[...,None]*np.array([1,.95,.85],np.float32)
    return C2.tone(o,1.3,1.1)
def window(img,t):
    """the Sun over Munich at this second"""
    a=s_(1.6,2.4,t)
    if a<=0: return img,None
    u=ut(t);g=s_(T5+3.0,T5+4.0,t);r=lerp(74,104,g);cx,cy=1700,lerp(200,250,g);img=K.sunbox(img,cx,cy,u,48.14,11.58,a,r=r);dx,dy,rm,_=K.disc(u,48.14,11.58,r);c=float(K.covered(np.float64(math.hypot(dx,dy)),float(r),rm));return img,(cx,cy+r*1.95-14,['München',f'{(math.floor if c>.985 and c<.99999 else round)(c*100)} % bedeckt'],a,.78+.12*g)
def de(n): return f'{int(n):,}'.replace(',','.')
def frame(t,w=W,h=H):
    m=minute(t);C=None
    if t<T1 or T2<=t<T3 or t>=T5: img,C=globe(t)
    else:
        img=near(t,w,h) if t<T4 else sun(t,w,h)
        if (w,h)!=(W,H): img=cv2.resize(img.astype(np.float32),(W,H),interpolation=cv2.INTER_CUBIC)
    fade=1.
    for c,b,e in ((T1,.55,.7),(T2,.5,.6),(T3,.55,.7),(T4,.35,.5),(T5,.3,.7)): fade*=s_(0,b,c-t) if t<c else s_(-.02,e,t-c)
    img=np.clip(img*(1-.25*((np.linspace(-1,1,W)[None]**2+np.linspace(-1,1,H)[:,None]**2)/2)**1.4)[...,None]*fade,0,1)
    img,wc=window(img,t);im=Image.fromarray((np.clip(img,0,1)*255+np.random.default_rng(int(t*30)).uniform(0,1,(H,W,1))).clip(0,255).astype(np.uint8)).convert('RGBA')
    card(im,270,48,['2. August 2027' if t<T5 else '3. September 2081',f'{int(m//60)}:{int(m%60):02d} Uhr in Deutschland'],s_(.4,1,t)*min(1,abs(t-T5)/.4))
    if wc: card(im,*wc[:4],scale=wc[4])
    if C is not None:
        if t<T5:
            q=K.project(*axis(ut(t)),C);a=(s_(2.2,3,t)*(1-s_(T1-2.6,T1-2,t)) if t<T1 else s_(T2+2.2,T2+2.8,t)*(1-s_(T3-2.4,T3-1.9,t)))
            if q and a>0: card(im,q[0],q[1]+250,[f'{de(round(speed(ut(t)),-2))} km/h'],a,scale=.8)
            for n,la,lo in [('Sfax',34.74,10.76),('Bengasi',32.12,20.09)]:
                pk,s=TW[n];tt=T2+((pk-U27)*1440+120-651)/62*(T3-T2);a=s_(tt-.4,tt,t)*(1-s_(tt+2,tt+2.4,t));q=K.project(la,lo,C)
                if a>0 and q: K.pin(im,q);card(im,q[0],q[1]-128,[n,f'{s//60} min {s%60:02d} s Nacht'],a,scale=.74)
        else:
            for n,la,lo,dy in [('Bodensee',47.63,9.35,22),('Berlin',52.52,13.4,18),('Köln',50.94,6.96,18)]:
                q=K.project(la,lo,C);a=s_(T5+1,T5+1.6,t)
                if q: K.pin(im,q);card(im,q[0],q[1]+dy,[n],a,scale=.62)
    elif t<T2: card(im,1000,850,['Gibraltar','4 min 29 s Nacht'],s_(T1+4.6,T1+5.3,t)*(1-s_(T2-.7,T2-.3,t)),scale=.95)
    elif t<T4: card(im,1000,850,['Luxor, am Nil','mittags'],s_(T3+.8,T3+1.5,t)*(1-s_(T4-.7,T4-.3,t)),scale=.95)
    else: s=TW['Luxor'][1];card(im,W/2,850,[f'{s//60} Minuten {s%60} Sekunden','ohne Sonne'],s_(T4+.8,T4+1.4,t)*(1-s_(T5-.8,T5-.4,t)))
    ImageDraw.Draw(im).text((W-18,H-28),'Gelände: Terrain Tiles, nah 1,5-fach überhöht · Karte: Natural Earth · Schatten: berechnet, Sonnenkranz: gemalt',font=font('AlegreyaSans-Bold.ttf',17),fill=(255,255,255,115),anchor='ra')
    return (np.array(im.convert('RGB')).astype(np.float32)*s_(0,.6,t)*(1-s_(TOT-.6,TOT-.05,t))).astype(np.uint8)
TW={n:K.when(a,b) for n,a,b in [('Sfax',34.74,10.76),('Bengasi',32.12,20.09),('Luxor',25.70,32.64)]}
def work(i): cv2.setNumThreads(1);nb.set_num_threads(1);return frame(i/FPS,int(W*SS)//4*4,int(H*SS)//4*4).tobytes()
if __name__=='__main__':
    if ARG[2:3]==['still']:
        for s in ARG[3:]: Image.fromarray(frame(float(s),960,540)).resize((960,540)).save(f'{ARG[1]}-{s}.jpg',quality=90)
    else:                                                # OUT.mp4 [FROM TO], so that parts can be filmed again
        from multiprocessing import Pool
        a,b=map(float,ARG[2:4] or (0,TOT))
        ff=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-c:v','libx264','-crf','17','-preset','medium','-threads','2','-pix_fmt','yuv420p',ARG[1]],stdin=subprocess.PIPE)
        with Pool(4) as p:
            for x in p.imap(work,range(int(a*FPS),int(b*FPS)),chunksize=2): ff.stdin.write(x)
        ff.stdin.close();ff.wait()
