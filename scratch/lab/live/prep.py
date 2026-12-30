# Ground and way for the crossing in real time -> OUT/height.png (two bytes a cell), OUT/cover.jpg, OUT/way.json
#   python prep.py /tmp/geo/alps12.npz OUT
import sys,json,math,numpy as np,cv2
from skimage.graph import route_through_array
d=np.load(sys.argv[1]);out=sys.argv[2];H=d['H'];n=2**int(d['z'])
LO,LA=6.60,45.225;C=50.;NX,NY=2560,1280                             # 128 x 64 km
kx,ky=111320*math.cos(math.radians(LA)),111180
X=(np.arange(NX)+.5-NX/2)*C;Y=(NY/2-np.arange(NY)-.5)*C
lo=LO+X/kx;la=LA+Y/ky
mx=((lo+180)/360*n-d['x0'])*256-.5;my=((1-np.arcsinh(np.tan(np.radians(la)))/np.pi)/2*n-d['y0'])*256-.5
Z=cv2.remap(cv2.GaussianBlur(H,(0,0),.7),np.tile(mx,(NY,1)).astype(np.float32),np.tile(my[:,None],(1,NX)).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
print(Z.min(),Z.max(),mx.min(),mx.max(),H.shape)
cell=lambda la,lo:(int(NY/2-(la-LA)*ky/C),int((lo-LO)*kx/C+NX/2))
P=dict(start=(45.495,6.055),maurienne=(45.277,6.345),modane=(45.200,6.67),bramans=(45.2238,6.7757),pass_=(45.1682,6.9229),susa=(45.137,7.045),plain=(45.085,7.36))
g=np.hypot(*np.gradient(Z,C));base=cv2.GaussianBlur(Z,(0,0),30);cost=1+(g*7)**1.8+np.clip((Z-base+150)/220,0,4)
W=[]
K=list(P.values())
for i,(a,b) in enumerate(zip(K,K[1:])):
    c=1+(g*7)**1.8 if i>=3 else cost
    r,_=route_through_array(c,cell(*a),cell(*b),fully_connected=True,geometric=True);W+=[(x,y) for y,x in r][(1 if W else 0):]
W=np.array(W,float)
for _ in range(3):
    k=np.ones(7)/7;s=np.stack([np.convolve(np.pad(W[:,c],3,'edge'),k,'valid') for c in(0,1)],1);s[0],s[-1]=W[0],W[-1];W=s
xy=np.stack([(W[:,0]+.5-NX/2)*C,(NY/2-W[:,1]-.5)*C],1);s=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(xy,axis=0).T))])
q=np.arange(0,s[-1],100.);xy=np.stack([np.interp(q,s,xy[:,c]) for c in(0,1)],1)
z=cv2.remap(Z,(xy[:,0]/C+NX/2-.5).astype(np.float32),(NY/2-xy[:,1]/C-.5).astype(np.float32),cv2.INTER_LINEAR).ravel()
at={}
for k,(a,o) in P.items(): e=((o-LO)*kx,(a-LA)*ky);at[k]=int(np.argmin(np.hypot(xy[:,0]-e[0],xy[:,1]-e[1])))*100
top=int(np.argmax(z))*100;print('km',s[-1]/1000,at,'highest',z.max(),'at',top)
v=np.clip(np.round((Z)*8),0,65535).astype(np.uint16);cv2.imwrite(out+'/height.png',np.dstack([np.zeros_like(v),v&255,v>>8]).astype(np.uint8),[cv2.IMWRITE_PNG_COMPRESSION,9])
json.dump(dict(cell=C,nx=NX,ny=NY,step=100,at=at,top=top,way=[[round(float(a)),round(float(b)),round(float(c))] for (a,b),c in zip(xy,z)]),open(out+'/way.json','w'))
