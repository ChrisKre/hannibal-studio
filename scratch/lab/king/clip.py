# A king who was never at home: Ottokar II, day by day from 22 June 1251 to 26 August 1278.
#   python clip.py OUT.mp4 | python clip.py PREFIX still SECOND...
import sys,json,math,subprocess,bisect,datetime,numpy as np,cv2
sys.path.insert(0,'..')
from multiprocessing import Pool
from scipy.interpolate import PchipInterpolator
from PIL import Image,ImageDraw
from card import card,font
cv2.setNumThreads(1)
W,H,FPS,T=1920,1080,30,43.0;K=150.;CT,ST=math.cos(math.radians(38)),math.sin(math.radians(38));EX=5.0
B=np.load('/tmp/king/bake.npz');RAW=B['raw'].astype(np.float32)
def grade(p):                                                      # dusk: cool, dark, so that the light of the king carries
    p=p.astype(np.float32);g=p.mean(2,keepdims=True);return (g+(p-g)*.70)*np.array([.37,.355,.43],np.float32)
PIC=[grade(B['pic'])];ALB=[B['alb'].astype(np.float32)];NOR=[B['N'].astype(np.float32)]
for a in (PIC,ALB,NOR): a.append(cv2.resize(a[0],None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA))
del B
J=json.load(open('/tmp/king/ways.json'));D=json.load(open('/tmp/otto/days.json'))['days'];AT=J['at']
def pic(p):                                                        # ground -> picture
    p=np.atleast_2d(np.asarray(p,float));z=cv2.remap(RAW,(p[:,0]/4).astype(np.float32),(p[:,1]/4).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)[:,0]
    return np.stack([p[:,0],p[:,1]*CT-np.maximum(z,0)*EX*ST/K+60],1)
PA={k:pic(v)[0] for k,v in AT.items()}
WAY={};KM={}
for k,v in J['ways'].items():
    v=np.array(v);WAY[k]=pic(v);a,b=k.split('|');KM[k]=math.dist(AT[a],AT[b])*K/1000
S=[];s=0                                                            # stays: first day, last day, place
for i in range(1,len(D)+1):
    if i==len(D) or D[i][1]!=D[s][1]:
        if D[s][1]: S.append((s,i-1,D[s][1]))
        s=i
M=[]                                                                # moves: from day, to day, way
for a,b in zip(S,S[1:]):
    if a[2]!=b[2]: M.append((a[1]+.5,b[0]+.4,a[2]+'|'+b[2]))
S0=[x[0] for x in S];M0=[x[0] for x in M];KC=np.cumsum([0]+[KM[m[2]] for m in M])
L_={k:np.concatenate([[0],np.cumsum(np.hypot(*np.diff(v,axis=0).T))]) for k,v in WAY.items()}
def along(k,u): c=L_[k]/L_[k][-1];return np.array([np.interp(u,c,WAY[k][:,0]),np.interp(u,c,WAY[k][:,1])])
def pos(d):
    i=bisect.bisect_right(M0,d)-1
    if i<0: return PA[S[0][2]]
    a,b,k=M[i];return along(k,min(1,(d-a)/(b-a)))
def idx(s): return (datetime.date.fromisoformat(s)-datetime.date(1251,6,22)).days
KEYS=[(0,0),(1.8,8),(8.0,430),(12.0,idx('1254-12-24')),(14.0,idx('1255-01-15')),(17.6,idx('1255-01-30')),(19.6,idx('1255-09-01')),(28.0,idx('1277-06-01')),(30.0,idx('1278-07-18')),(33.0,idx('1278-08-26')+.0),(60,idx('1278-08-26')+.6)]
DAY=PchipInterpolator(*zip(*KEYS))
def day(t): return float(np.clip(DAY(t),0,len(D)-1))
KOE=next(k/100 for k in range(1200,2200) if day(k/100)>=idx('1255-01-27')-.3)
def smooth(a,b,x): x=np.clip((x-a)/(b-a),0,1);return x*x*(3-2*x)
FALL=33.4;TOW=(35.0,38.2)
g=lambda n,dx=0,dy=0:(PA[n][0]+dx,PA[n][1]+dy)
CAMK=[(0,*g('Wien',-150,-330),2500),(2,*g('Wien',-150,-360),2560),(8,*g('Znojmo',-150,-260),3500),(11.6,*g('Olomouc',-100,-600),3900),(14.4,*g('Toruń',-60,-420),4300),(18.4,*g('Toruń',-60,-420),4200),(21.5,*g('Brno',-330,-260),4300),(28.5,*g('Brno',-330,-200),4100),(32.4,*g('Jedenspeigen',60,40),1500),(35,*g('Jedenspeigen',60,20),1440),(39.0,*g('Brno',-330,-190),4000),(44,*g('Brno',-330,-200),3850)]
def cam(t):
    a=np.array(CAMK);return [float(PchipInterpolator(a[:,0],a[:,i])(t)) for i in (1,2,3)]
NAMES={'Praha':'Prag','Wien':'Wien','Brno':'Brünn','Krems an der Donau':'Krems','Písek':'Písek','Znojmo':'Znaim','Linz':'Linz','Olomouc':'Olmütz','Graz':'Graz','Kaliningrad':'Königsberg','Wrocław':'Breslau','Toruń':'Thorn','Elbląg':'Elbing','Netolice':'Netolitz','Enns':'Enns','Korneuburg':'Korneuburg','Hainburg':'Hainburg','Wiener Neustadt':'Wiener Neustadt','Jedenspeigen':'Jedenspeigen','Laa an der Thaya':'Laa','Drosendorf':'Drosendorf','Hradec Králové':'Königgrätz','Balga':'Balga','Bratislava':'Pressburg','Leoben':'Leoben','Kladruby':'Kladrau','Budyně nad Ohří':'Budin','Judenburg':'Judenburg'}
MON='Januar Februar März April Mai Juni Juli August September Oktober November Dezember'.split()
TOT={}
for a,b,p in S: TOT[p]=TOT.get(p,0)+b-a+1
de=lambda n:f'{int(n):,}'.replace(',','.')
GOLD=np.array([1.0,.60,.20],np.float32)
def frame(i):
    t=i/FPS;cx,cy,vw=cam(t);z=W/vw;d=day(t);lv=1 if z<.75 else 0;sc=z*(2 if lv else 1)
    A=np.array([[sc,0,W/2-cx*z],[0,sc,H/2-cy*z]],np.float32)
    if lv: A[:,2]+=.0
    wp=lambda im:cv2.warpAffine(im[lv],A,(W,H),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    img=wp(PIC);P=lambda p:((p[0]-cx)*z+W/2,(p[1]-cy)*z+H/2)
    alive=1-smooth(FALL,FALL+1.2,t);tw=smooth(*TOW,t);img*=(1-.35*smooth(FALL,FALL+1.5,t))
    # ways already travelled: the more often, the brighter; just travelled: bright
    n=bisect.bisect_right(M0,d);cnt={};last={}
    for a,b,k in M[:n]:
        u=min(1,(d-a)/(b-a));q=min(k,'|'.join(k.split('|')[::-1]));cnt[q]=cnt.get(q,0)+u;last[k]=(b,u)
    lay=np.zeros((H,W),np.float32);hot=np.zeros((H,W),np.float32);px4=lambda v:[np.round(np.stack([(v[:,0]-cx)*z+W/2,(v[:,1]-cy)*z+H/2],1)*16).astype(np.int32)]
    for q,c in cnt.items():
        v=WAY.get(q);v=v if v is not None else WAY['|'.join(q.split('|')[::-1])]
        if c<1:
            k=q if q in last else '|'.join(q.split('|')[::-1]);v=WAY[k];l=L_[k]/L_[k][-1];v=np.vstack([v[l<last[k][1]],along(k,last[k][1])])
            if len(v)<2: continue
        cv2.polylines(lay,px4(v),False,float(.20+.17*math.log1p(c)),2 if c<6 else 3,cv2.LINE_AA,4)
    d0=day(max(t-.9,0))
    for k,(b,u) in last.items():
        a=b if u>=1 else d
        if a>d0 and alive>0:
            v=WAY[k];l=L_[k]/L_[k][-1];v=np.vstack([v[l<u],along(k,u)])
            if len(v)>1: cv2.polylines(hot,px4(v),False,float((a-d0)/max(d-d0,1e-6))**1.6,2,cv2.LINE_AA,4)
    keep=1-.45*tw
    img+=((lay+cv2.GaussianBlur(lay,(0,0),4)*1.3)*.62*keep)[...,None]*GOLD
    img+=((hot*.9+cv2.GaussianBlur(hot,(0,0),7)*2.0)*alive*(1 if t<19 else .62))[...,None]*GOLD
    # embers where he stayed
    em=np.zeros((H,W),np.float32);stay={}
    for a,b,p in S[:bisect.bisect_right(S0,d)]: stay[p]=stay.get(p,0)+min(d,b+1)-a
    for p,c in stay.items():
        x,y=P(PA[p]);r=2.2+1.15*math.sqrt(c)*.32
        if -50<x<W+50 and -50<y<H+50: cv2.circle(em,(int(x*16),int(y*16)),int(r*16),1.,-1,cv2.LINE_AA,4)
    img+=(em*.75+cv2.GaussianBlur(em,(0,0),9)*1.5)[...,None]*GOLD*np.array([1,1.12,1.3],np.float32)
    # the king: a light that falls on the measured slopes
    k0=pos(d);kx,ky=P(k0)
    if alive>0:
        R=300*(.55+.45*z);fl=(1+.07*math.sin(t*17)+.05*math.sin(t*29.3+1))*alive
        x0,x1,y0,y1=[int(v) for v in (max(kx-R,0),min(kx+R,W),max(ky-R,0),min(ky+R,H))]
        if x1>x0 and y1>y0:
            yy,xx=np.mgrid[y0:y1,x0:x1].astype(np.float32);dx,dy=xx-kx,(yy-ky)/CT;r=np.hypot(dx,dy);hh=R*.13
            q=np.sqrt(r*r+hh*hh);N=wp(NOR)[y0:y1,x0:x1];nl=np.clip((N[...,0]*-dx+N[...,1]*dy+N[...,2]*hh)/q,0,1)
            f=nl*np.clip(1-r/R,0,1)**1.7*fl;al=wp(ALB)[y0:y1,x0:x1];al=al*.5+al.mean(2,keepdims=True)*.5;img[y0:y1,x0:x1]+=al*f[...,None]*np.array([6.2,3.0,.95],np.float32)
            g=np.exp(-(((xx-kx)**2+(yy-ky)**2)/(2*13**2)))*1.5+np.exp(-(((xx-kx)**2+(yy-ky)**2)/(2*44**2)))*.28
            img[y0:y1,x0:x1]+=(g*fl)[...,None]*np.array([1.0,.66,.28],np.float32)
    # at the end: a column of light for the days in each place
    if tw>0:
        be=np.zeros((H,W),np.float32)
        for p in sorted(TOT,key=lambda p:PA[p][1]):
            x,y=P(PA[p]);h=TOT[p]/2390*430*smooth(0,1,np.clip(tw*1.5-.5*(x/W),0,1))
            if h<1.5: continue
            w=6 if TOT[p]>150 else 4
            y0,y1=int(max(y-h,0)),int(min(y,H));xa=int(x-w/2)
            if y1>y0 and 0<=xa<W-w: be[y0:y1,xa:xa+w]+=np.linspace(1.0,.45,y1-y0)[:,None]
        img+=(be*1.0+cv2.GaussianBlur(be,(0,0),6)*1.0+cv2.GaussianBlur(be,(0,0),24)*.9)[...,None]*np.array([1.0,.68,.30],np.float32)
    img=1-np.exp(-img*1.9);img=np.clip(img,0,1)**.5
    v=1-.42*((np.linspace(-1,1,W)[None]**2+np.linspace(-1,1,H)[:,None]**2)/2)**1.3;img*=v[...,None]
    im=Image.fromarray((np.clip(img,0,1)*255+np.random.default_rng(i).uniform(0,1,(H,W,1))).clip(0,255).astype(np.uint8)).convert('RGBA')
    dr=ImageDraw.Draw(im)
    def crown(x,y,a):
        u=17;q=[(-u,0),(-u*1.15,-u*1.15),(-u*.5,-u*.5),(0,-u*1.4),(u*.5,-u*.5),(u*1.15,-u*1.15),(u,0)];o=Image.new('RGBA',(80,80),(0,0,0,0));e=ImageDraw.Draw(o);q=[(40+a_,56+b_) for a_,b_ in q]
        e.polygon(q,fill=(246,206,104,int(255*a)));e.line(q+[q[0]],fill=(52,28,8,int(255*a)),width=3,joint='curve')
        for a_,b_ in (q[1],q[3],q[5]): e.ellipse([a_-4,b_-4,a_+4,b_+4],fill=(255,236,170,int(255*a)),outline=(52,28,8,int(255*a)),width=2)
        X,Y=int(x-40),int(y-56)
        if X>-1 and Y>-1 and X<W-80 and Y<H-80: im.alpha_composite(o,(X,Y))
    def name(x,y,s,a,size=31):
        if a<=.02 or not(20<x<W-20 and 20<y<H-30): return
        o=Image.new('L',(460,90),0);ImageDraw.Draw(o).text((230,45),s,font=font('Almendra-Bold.ttf',size),fill=255,anchor='mm');m=np.array(o).astype(np.float32)/255
        sh=np.clip(cv2.GaussianBlur(cv2.dilate(m,np.ones((3,3))),(0,0),3)*1.6,0,1)*.8;al=np.clip(m+sh*(1-m),0,1)*a;rgb=np.where((m>.02)[...,None],np.array([250,236,204]),0).astype(np.uint8)
        k=np.dstack([rgb,(al*255).astype(np.uint8)]);X,Y=int(x-230),int(y-45);xa,ya=max(X,0),max(Y,0);k=k[ya-Y:min(90,H-Y),xa-X:min(460,W-X)];im.alpha_composite(Image.fromarray(k,'RGBA'),(xa,ya))
    if t<FALL:
        sp=(day(t+.1)-day(t-.1))/.2;vis={}
        for j in range(12):                                           # names of the last second and a half
            tt=t-j*.12;j_=bisect.bisect_right(S0,day(max(tt,0)))-1;p=S[j_][2]
            if day(max(tt,0))<=S[j_][1]+1 and p in NAMES: vis[p]=max(vis.get(p,0),1-j/12)
        for p,a in vis.items():
            if sp<230 or p in('Praha','Wien','Brno','Krems an der Donau'): name(*[a_+b_ for a_,b_ in zip(P(PA[p]),(0,34))],NAMES[p],a*smooth(.4,1.2,t))
    if alive>0: crown(kx,ky-13,alive*smooth(.2,1,t))
    dt=datetime.date(1251,6,22)+datetime.timedelta(int(d));n_=bisect.bisect_right(M0,d);mv=n_>0 and d<M[n_-1][1]
    km=KC[max(n_-1,0)]+(KM[M[n_-1][2]]*min(1,(d-M[n_-1][0])/(M[n_-1][1]-M[n_-1][0])) if n_ else 0)
    a=smooth(.4,1.1,t)*(1-smooth(TOW[0],TOW[0]+.6,t))
    ttl=f'{dt.day}. {MON[dt.month-1]} {dt.year}' if t>30 else f'{MON[dt.month-1]} {dt.year}' if not 20<t<=28.6 else str(dt.year)
    card(im,250,46,[ttl,'Ottokar II. von Böhmen'],a)
    card(im,W-250,46,[f'Tag {de(int(d)+1)}',f'{de(km//100*100)} km Luftlinie'],a)
    a=smooth(KOE,KOE+.4,t)*(1-smooth(KOE+2.0,KOE+2.5,t))
    if a>0: x,y=P(PA['Kaliningrad']);card(im,x-190,y-20,['Königsberg','heißt nach ihm'],a,scale=.8)
    a=smooth(FALL+.2,FALL+.8,t)*(1-smooth(TOW[0]+.1,TOW[0]+.7,t))
    if a>0: x,y=P(PA['Jedenspeigen']);card(im,x,y+60,['Er fällt in der Schlacht','auf dem Marchfeld'],a,scale=.9)
    a=smooth(37.6,38.4,t)
    if a>0:
        for p in ('Praha','Wien','Brno','Krems an der Donau','Písek','Linz','Graz'):
            x,y=P(PA[p]);name(x,y+26,NAMES[p],a,29)
        x,y=P(PA['Praha']);card(im,x-230,y-330,['Prag: 2.390 Tage','nur jeder vierte'],a,scale=.8)
        card(im,W-300,60,['Wo ist die Hauptstadt?',f'{len(D):,} Tage, {len(TOT)} Orte'.replace(',','.',1)],a,scale=.95)
    ImageDraw.Draw(im).text((W-18,H-28),'Itinerar: Kalhous, Reitinger, Škvrňák, Mertel (CC BY 4.0) · Gelände: Terrain Tiles · Wege zwischen den Orten: errechnet',font=font('AlegreyaSans-Bold.ttf',17),fill=(255,255,255,130),anchor='ra')
    out=np.array(im.convert('RGB')).astype(np.float32);out*=smooth(0,.6,t)*(1-smooth(T-.7,T-.05,t));return out.astype(np.uint8).tobytes()
if __name__=='__main__':
    if sys.argv[2:3]==['still']:
        for s in sys.argv[3:]: Image.frombytes('RGB',(W,H),frame(int(float(s)*FPS))).save(f'{sys.argv[1]}-{s}.jpg',quality=90)
    else:
        ff=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-c:v','libx264','-crf','17','-preset','medium','-threads','2','-pix_fmt','yuv420p',sys.argv[1]],stdin=subprocess.PIPE)
        with Pool(4) as p:
            for b in p.imap(frame,range(int(T*FPS)),chunksize=2): ff.stdin.write(b)
        ff.stdin.close();ff.wait()
