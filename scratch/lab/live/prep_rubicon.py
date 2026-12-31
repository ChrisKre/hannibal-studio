# Ground, water and ways for the night at the Rubicon -> OUT/height.png (R, G: height; B: water and road), OUT/way.json
#   python ../eclipse/get.py 13 12.0 43.9 12.75 44.6 r13.npz ; python prep_rubicon.py r13.npz OUT
# The coast, the rivers and the road are laid by hand after today's map: in 49 BC the sea stood further inland at Ravenna, and which stream was the Rubicon is disputed.
import sys,json,math,numpy as np,cv2
from scipy.interpolate import splprep,splev
d=np.load(sys.argv[1]);out=sys.argv[2];H=d['H'];n=2**int(d['z'])
LO,LA=12.38,44.235;C=25.;NX,NY=1760,2000;kx,ky=111320*math.cos(math.radians(LA)),111180
X=(np.arange(NX)+.5-NX/2)*C;Y=(NY/2-np.arange(NY)-.5)*C;lo=LO+X/kx;la=LA+Y/ky
mx=((lo+180)/360*n-d['x0'])*256-.5;my=((1-np.arcsinh(np.tan(np.radians(la)))/np.pi)/2*n-d['y0'])*256-.5
Z=cv2.remap(cv2.GaussianBlur(H,(0,0),1.2),np.tile(mx,(NY,1)).astype(np.float32),np.tile(my[:,None],(1,NX)).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
low=np.clip((60-Z)/40,0,1);Z=Z*(1-low)+cv2.GaussianBlur(Z,(0,0),14)*low                 # rub out dams and streets of today
m=lambda la,lo:((lo-LO)*kx,(la-LA)*ky)
px=lambda p:np.round(np.array([[(x/C+NX/2-.5)*16,(NY/2-y/C-.5)*16] for x,y in p])).astype(np.int32)
def curve(P,step=20.,s=0):
    p=np.array([m(*q) for q in P]).T;t,_=splprep(p,s=s,k=3);a=np.array(splev(np.linspace(0,1,4000),t)).T;c=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(a,axis=0).T))]);q=np.arange(0,c[-1],step);return np.stack([np.interp(q,c,a[:,i]) for i in(0,1)],1)
coast=curve([(44.60,12.285),(44.50,12.285),(44.42,12.30),(44.33,12.33),(44.25,12.365),(44.20,12.40),(44.14,12.465),(44.08,12.555),(44.05,12.60),(44.0,12.68),(43.94,12.78)])
rubi=curve([(43.95,12.27),(43.985,12.31),(44.04,12.345),(44.085,12.375),(44.112,12.39),(44.13,12.415),(44.152,12.425),(44.168,12.447)]);w=np.sin(np.arange(len(rubi))*.055)*55*np.clip(np.arange(len(rubi))/60,0,1);g=np.gradient(rubi,axis=0);g/=np.hypot(*g.T)[:,None];rubi=rubi+np.stack([-g[:,1],g[:,0]],1)*w[:,None]
savio=curve([(44.05,12.19),(44.13,12.225),(44.20,12.235),(44.26,12.25),(44.31,12.35)])
road=curve([(44.416,12.200),(44.36,12.232),(44.31,12.268),(44.255,12.318),(44.19,12.362),(44.135,12.402),(44.105,12.455),(44.080,12.51),(44.063,12.562)],20.)
sea=np.zeros((NY,NX),np.uint8);cv2.fillPoly(sea,[np.concatenate([px(coast),px([(9e4,-9e4),(9e4,9e4)])])],255,cv2.LINE_AA,4)
wat=sea.copy()
for r,t in((rubi,1),(savio,1)): cv2.polylines(wat,[px(r)],False,255,t,cv2.LINE_AA,4)
rd=np.zeros((NY,NX),np.uint8);cv2.polylines(rd,[px(road)],False,255,1,cv2.LINE_AA,4);far=cv2.distanceTransform((rd<9).astype(np.uint8),cv2.DIST_L2,5)*C
rng=np.random.default_rng(2);nz=cv2.GaussianBlur(rng.normal(0,1,(NY,NX)).astype(np.float32),(0,0),9);nz/=nz.std();dist=cv2.distanceTransform((sea<128).astype(np.uint8),cv2.DIST_L2,5)*C
wat=np.maximum(wat,(np.clip((nz-1.15)*6,0,1)*np.clip((4200-dist)/1200,0,1)*np.clip((dist-250)/250,0,1)*np.clip((far-500)/300,0,1)*255).astype(np.uint8))      # lagoons behind the coast: drawn, not known
Z=np.where(wat>100,np.minimum(Z,-.6),np.maximum(Z,1.2)).astype(np.float32);Z=cv2.GaussianBlur(Z,(0,0),.8);Z[sea>128]=-1
# the wandering: off the road, round in the fields, out on foot by narrow paths to the river
s=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(road,axis=0).T))]);cr=int(np.argmin([np.min(np.hypot(*(rubi-p).T)) for p in road]));off=int(np.argmin(abs(s-26500)))
a,b=road[off],road[cr];u=(b-a)/np.hypot(*(b-a));v=np.array([u[1],-u[0]]);L=np.hypot(*(b-a))
pts=[a,a+u*500+v*250,a+u*900+v*1300,a+u*300+v*2300,a+u*1500+v*2900,a+u*2500+v*2100,a+u*1900+v*1300,a+u*3000+v*900,a+u*3900+v*2000,a+u*(L*.62)+v*2300,a+u*(L*.80)+v*1200,a+u*(L*.93)+v*420,b-u*160+v*40]
t,_=splprep(np.array(pts).T,s=0,k=3);lost=np.array(splev(np.linspace(0,1,2000),t)).T
print('road',s[-1],'crossing at',s[cr],'lost from',s[off],'length',np.hypot(*np.diff(lost,axis=0).T).sum(),'Z',Z.min(),Z.max())
q=np.clip(np.round((Z+20)*20),0,65535).astype(np.uint16);B=np.where(wat>8,128+wat//2,rd//2).astype(np.uint8)
cv2.imwrite(out+'/height.png',np.dstack([B,q&255,q>>8]).astype(np.uint8),[cv2.IMWRITE_PNG_COMPRESSION,9])
cut=lambda p:[[round(float(x)),round(float(y))] for x,y in p]
json.dump(dict(cell=C,nx=NX,ny=NY,step=20,way=cut(road),cross=int(s[cr]),off=int(s[off]),lost=cut(lost[::8]),ravenna=cut([road[0]])[0],rimini=cut([road[-1]])[0]),open(out+'/way.json','w'))
