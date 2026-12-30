# Second trial: Germany on 2 August 2027, the shadow arriving at Gibraltar over real ground, the Sun itself, and the same Sun over Arpi in 217 BC.
#   python clip2.py OUT.mp4 [still SECOND...]        needs clip.py's data and three grids of get.py (see README)
import sys,math,subprocess,numpy as np,cv2,os
ARG=sys.argv[:];sys.argv=['x'];import clip as K,near as N,astronomy as A;sys.argv=ARG
from PIL import Image,ImageDraw
from card import card,font
import numba as nb
W,H,FPS=1920,1080,24;SS=float(os.environ.get('SS','1'));TOT=48.0
s_=K.smooth;lg=np.array([-40.,65.,5.]);D='/tmp/ecl2/'
GIB=None
def places():
    global GIB,ARP
    if GIB is None:
        GIB=N.Place(36.10,-5.215,D+'gib11.npz',(-7,35,-4,37.2),1100,D+'gib9.npz',(-14,31,2,41),300,.25)
        ARP=N.Place(41.66,15.70,D+'arp11.npz',(13.6,40.2,16.6,42),1100,D+'arp11.npz',(13.6,40.2,16.6,42),300,.75)
B1,B2,B3,B4=10.0,21.5,29.0,33.0                          # cuts: Gibraltar, the Sun, the years, Arpi
def left(ut):
    a,b,c,_,_=K.sky(ut);f=np.clip(1-K.covered(a,b,c),0,1).astype(np.float32);return f,cv2.GaussianBlur(f,(0,0),7)
def hor(ut,la,lo):
    t=A.Time(ut);o=A.Observer(la,lo,0);q=A.Equator(A.Body.Sun,t,o,True,True);h=A.Horizon(t,o,q.ra,q.dec,A.Refraction.Normal);return h.azimuth,h.altitude
def tone(o,ex,sat=1.35):
    x=1-np.exp(-np.maximum(o*ex,0));g=x@np.array([.25,.6,.15],np.float32);x=np.clip(g[...,None]+(x-g[...,None])*sat,0,1)**(1/2.2);return np.clip(x*x*(3-2*x)*.55+x*.45,0,1)
def G27(t): return K.U27+(8+(39.2+7.2*np.clip((t-B1)/(B2-B1-1.2),0,1.2))/60)/24
def O17(t): return K.E17-K.E17%1+(14+57/60+(31/60)*np.clip((t-B4-1)/(TOT-B4-1),0,1))/24 if False else BASE17+(np.clip((t-B4)/(TOT-B4),0,1)*36)/1440
BASE17=A.SearchLocalSolarEclipse(A.Time(K.E17-2),A.Observer(41.57,15.53,0)).peak.time.ut-6/1440
# streamers of the corona: painted, the size of Sun and Moon is real
Q=np.random.default_rng(8);AN=np.linspace(0,2*np.pi,2048,endpoint=False);ST=sum(Q.normal()*np.cos(k*AN+Q.uniform(0,6.28))/k**.62 for k in range(1,60));ST=(ST-ST.min())/(ST.max()-ST.min())
def sundisc(o,cx,cy,r,dx,dy,rm,cor,col,k=1.):
    """adds the Sun with radius r pixels at cx,cy, the Moon with radius rm at the offset dx,dy"""
    h,w=o.shape[:2];Y,X=np.mgrid[0:h,0:w].astype(np.float32);q=np.hypot(X-cx,Y-cy);qm=np.hypot(X-cx-dx,Y-cy-dy)
    su=np.clip(r-q+.5,0,1);mo=np.clip(qm-rm+.5,0,1);vis=su*mo;s=max(1.,r*.11)
    o+=vis[...,None]*(1-.45*np.clip(q/r,0,1)**5)[...,None]*np.array(col,np.float32)*k
    share=float(vis.sum()/max(su.sum(),1))
    gl=cv2.GaussianBlur(vis,(0,0),max(1.5,r*.16))*.35+cv2.GaussianBlur(cv2.resize(vis,(w//4,h//4),interpolation=cv2.INTER_AREA),(0,0),max(1.5,r*.17)).repeat(4,0).repeat(4,1)[:h,:w]*.16 if w%4==0 and h%4==0 else 0
    o+=gl[...,None]*np.array(col,np.float32)*k*.5
    if cor>0:
        a=ST[((np.arctan2(Y-cy-dy,X-cx-dx)/(2*np.pi))%1*2048).astype(int)%2048];x=np.maximum(qm/rm,1)
        c=(x**-6*1.3+x**(-3.4+1.5*a)*.5*(.25+a))*mo
        o+=(c*cor)[...,None]*np.array([.80,.86,1.0],np.float32)
        o+=(np.exp(-((x-1)/.012)**2)*mo*cor*(ST[((np.arctan2(Y-cy,X-cx)/(2*np.pi)*3)%1*2048).astype(int)%2048]>.72))[...,None]*np.array([1.6,.35,.30],np.float32)
    return share
rg=np.random.default_rng(4);LI=[(la+rg.normal()*s,lo+rg.normal()*s*1.2,rg.uniform(.3,1)**2) for la,lo,n,s in [(36.168,-5.347,150,.008),(36.131,-5.452,170,.013),(36.19,-5.39,60,.014),(36.215,-5.45,50,.012),(36.01,-5.605,40,.008),(36.115,-5.349,25,.004),(35.875,-5.39,30,.01)] for _ in range(n)]
LAST={}
def CAMG(w,h,fov,az,el,alt,f,b,l,sp,sc,amb,off):
    LAST.update(c=(w,h,az,el,alt,off),fo=h/2/math.tan(math.radians(fov/2)));return GIB.shot(w,h,fov,az,el,alt,f,b,l,sp,sc,amb,off)
def lights(o,d,u):
    """lamps of today's towns, switched on by the dark; their number is made up"""
    w,h,az,el,alt,off=LAST['c'];x,y,z=N.axes(az,el);a=s_(8+44.6/60,8+45.6/60,(u-K.U27)*24)
    if a<=0: return
    L=np.zeros(o.shape[:2],np.float32)
    for la,lo,m in LI:
        px,py=(lo-GIB.lo)*111.32*math.cos(math.radians(GIB.la))-off[0],(la-GIB.la)*110.95-off[1];hh=max(0.,N.high(la,lo,GIB.F,GIB.fg,GIB.C,GIB.cg));p=np.array([px,py,hh+.02-alt-((px+off[0])**2+(py+off[1])**2)/(2*N.R)]);q=p@z
        if q<=0 or hh<=.0005: continue
        i,j=int(h/2-LAST['fo']*(p@y)/q),int(w/2+LAST['fo']*(p@x)/q)
        if 2<i<h-3 and 2<j<w-3 and (d[i,j]<0 or d[i,j]>np.linalg.norm(p)*.93): L[i,j]+=m*12/np.linalg.norm(p)
    k=h/1080;o+=(a*(cv2.GaussianBlur(L,(0,0),1.1*k)*1.1+cv2.GaussianBlur(L,(0,0),5*k)*1.6))[...,None]*np.array([1.0,.62,.26],np.float32)*.05
def globe(t):                                            # Germany in front, the shadow far behind it
    save=K.ut,K.CAM;K.ut=lambda _:K.U27+(8+(56+17*t/B1)/60)/24;K.CAM=[(0,10.4,50.4,1500,14,0),(3,10.4,49.6,1600,16,0),(B1,10.6,44.6,2900,20,0)]
    try: img,C,_=K.ground(t)
    finally: K.ut,K.CAM=save
    u=K.U27+(8+(56+17*t/B1)/60)/24;img=np.clip(1-np.exp(-img*1.75),0,1)**.5
    q=[(n,la,lo,x,y,s_(b,b+.7,t)) for n,la,lo,x,y,b in [('Köln',50.94,6.96,330,430,2.2),('Hamburg',53.55,10.0,1580,230,2.9),('München',48.14,11.58,1580,640,3.6)]]
    for n,la,lo,x,y,a in q:
        if a>0: img=K.sunbox(img,x,y,u,la,lo,a,r=78)
    return img,C,q,u
def frame(t,w=W,h=H):
    places();k=h/1080;im=None
    if t<B1:
        img,C,q,u=globe(t);im=Image.fromarray((np.clip(img,0,1)*255).astype(np.uint8)).convert('RGBA');d=ImageDraw.Draw(im)
        for n,la,lo,x,y,a in q:
            p=K.project(la,lo,C)
            if p and a>0:
                K.pin(im,p);vx,vy=x-p[0],y-p[1];l=math.hypot(vx,vy);ImageDraw.Draw(im).line([p,(x-vx/l*152,y-vy/l*152)],fill=(230,190,110,int(230*a)),width=3)
                r=78;dx,dy,rm,_=K.disc(u,la,lo,r);cv=float(K.covered(np.float64(math.hypot(dx,dy)),float(r),rm));card(im,x,y+126,[n,f'{round(cv*100)} % bedeckt'],a,scale=.8)
        x=(u-K.U27)*24+2;card(im,250,48,['2. August 2027',f'{int(x)}:{int(round(x%1*60)):02d} Uhr'],s_(.4,1,t))
    else:
        cards=[]
        if t<B2:
            v=(t-B1)/(B2-B1);u=G27(t);f,b=left(u);o,d_,_,fo_=CAMG(w,h,44-4*v,281-1*v,-1.5+3.5*s_(.4,1,v),1.15-.2*v,f,b,lg,hor(u,36.10,-5.215),(3.6,3.45,3.2),(.55,.8,1.25),(-3.4*v,.2*v))
            m=max(float(o.mean()),.0033);lights(o,d_,u);img=tone(o,2.6*(m/.10)**-.66,1.6)*(1-.25*s_(.6,.95,v))
            x=(u-K.U27)*24+2;cards=[(300,48,['Straße von Gibraltar',f'2. August 2027, {int(x)}:{int(x%1*60):02d} Uhr'],s_(B1+.3,B1+.9,t)*(1-s_(B2-.4,B2,t)),1)]
        elif t<B4:                                       # only the Sun: from the dark to the full disc, while the years run back
            v=t-B2;o=np.zeros((h,w,3),np.float32);r=165*k*(1+.025*v);tot=1-s_(5.6,5.9,v);x=-0.03*r+max(0,v-5.2)**1.9*.30*r;y=.01*r+max(0,v-5.2)**1.9*.06*r
            yy=np.linspace(0,1,h)[:,None,None];day=s_(5.6,7.6,v);ev=s_(B3-B2+.5,B4-B2,v)
            o+=np.array([.004,.006,.014],np.float32)*(1-day)+day*((1-ev)*(np.array([.02,.05,.13])*(1-yy)+np.array([.05,.10,.20])*yy)+ev*(np.array([.10,.09,.12])*(1-yy)+np.array([.32,.17,.08])*yy)).astype(np.float32)
            sh=sundisc(o,w*.5,h*.5,r,x,y,r*1.066,tot*s_(0,.8,v)*.9,[2.6,2.35-.5*ev,1.7-1.1*ev],1.)
            if 5.2<v<6.6:                                # the first light: one bright point at the edge
                a=math.exp(-((v-5.75)/.28)**2);Y,X=np.mgrid[0:h,0:w].astype(np.float32);q=np.hypot(X-w*.5+r*.98,Y-h*.5+r*.2);o+=(a*(np.exp(-(q/(r*.12))**2)*6+.5/(1+(q/(r*.16))**2)))[...,None]*np.array([1,.95,.85],np.float32)
            img=tone(o,1.3,1.1)
            if t>B3-.6: 
                yv=2027-2243*s_(B3,B4-.5,t);yv=int(round(yv));cards=[(W/2,820,[K.year(yv),f'{sum(e["year"]>=yv for e in K.P)} totale Finsternisse im Mittelmeerraum'],s_(B3-.5,B3,t)*(1-s_(B4-.35,B4,t)),1)]
            else: cards=[(W/2,850,['4 Minuten 29 Sekunden','Nacht am Vormittag'],s_(B2+1.4,B2+2,t)*(1-s_(B3-2.4,B3-1.9,t)),1)]
        else:
            v=(t-B4)/(TOT-B4);u=O17(t);f,b=left(u);az,al=hor(u,41.66,15.70);z=s_(.04,.66,v);fov=math.exp(math.log(3.6)*(1-z)+math.log(25)*z)
            o,d,p,fo=ARP.shot(w,h,fov,az-1.5*z,al*(1-z)+4.6*z,.55,f,b,lg,(az,al),(3.3,2.2,1.15),(.42,.55,.85))
            dist=np.hypot(*[g-q for g,q in zip(np.meshgrid(np.arange(w),np.arange(h)),p)])/fo
            o+=np.where(d<0,np.exp(-dist/.055)*.55+np.exp(-dist/.2)*.22,np.exp(-dist/.2)*.10)[...,None]*np.array([1.0,.58,.25],np.float32)
            r=math.radians(.2725)*fo*(1+.75*z);dx,dy,rm,_=K.disc(u,41.57,15.53,r);sk=o.copy();sundisc(sk,p[0],p[1],r,dx,dy,rm,0,[7.5,4.4,1.5]);o=np.where((d<0)[...,None],sk,o+(sk-o)*.12)
            img=tone(o,.36+.34*z,1.55);cv_=float(K.covered(np.float64(math.hypot(dx,dy)),float(r),rm))
            cards=[(270,48,['11. Februar 217 v. Chr.','am Nachmittag'],s_(B4+.4,B4+1,t),1),(1510,640,['Arpi in Apulien','„… die Sonne im Kampf mit dem Mond“','Livius 22,1'],s_(B4+4.2,B4+5,t),.84),(1510,860,[f'{round(cv_*100)} % bedeckt, berechnet'],s_(B4+4.8,B4+5.6,t),.6)]
        img=img*(1-.25*((np.linspace(-1,1,w)[None]**2+np.linspace(-1,1,h)[:,None]**2)/2)**1.4)[...,None]
        im=Image.fromarray((np.clip(img,0,1)*255+np.random.default_rng(int(t*30)).uniform(0,1,(h,w,1))).clip(0,255).astype(np.uint8))
        if (w,h)!=(W,H): im=im.resize((W,H),Image.LANCZOS)
        im=im.convert('RGBA')
        for x,y,l,a,s in cards: card(im,x,y,l,a,scale=s)
    ImageDraw.Draw(im).text((W-18,H-28),'Gelände: Terrain Tiles, 1,5-fach überhöht · Karte: Natural Earth · Schatten: berechnet, Sonnenkranz: gemalt',font=font('AlegreyaSans-Bold.ttf',17),fill=(255,255,255,115),anchor='ra')
    out=np.array(im.convert('RGB')).astype(np.float32);fade=s_(0,.6,t)*(1-s_(TOT-.7,TOT-.05,t))
    for c in (B1,): fade*=min(1,abs(t-c)/.3+.02)
    return (out*fade).astype(np.uint8)
def work(i): nb.set_num_threads(1);return frame(i/FPS,int(W*SS)//4*4,int(H*SS)//4*4).tobytes()
if __name__=='__main__':
    if ARG[2:3]==['still']:
        for s in ARG[3:]: Image.fromarray(frame(float(s),960,540)).resize((960,540)).save(f'{ARG[1]}-{s}.jpg',quality=90)
    else:
        from multiprocessing import Pool
        ff=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-c:v','libx264','-crf','17','-preset','medium','-threads','2','-pix_fmt','yuv420p',ARG[1]],stdin=subprocess.PIPE)
        with Pool(4) as p:
            for b in p.imap(work,range(int(TOT*FPS)),chunksize=2): ff.stdin.write(b)
        ff.stdin.close();ff.wait()
