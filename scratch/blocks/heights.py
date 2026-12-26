import json,numpy as np
from scipy.ndimage import gaussian_filter as G, distance_transform_edt as edt, zoom
from PIL import Image,ImageDraw
z=np.load('/tmp/ws4/h/sagunt.npy');h,w=z.shape
# the modern river walls, roads, terraces and houses go; the hill stays
hill=G((z>52).astype(float),6);s=G(z,2.2);p=G(z,16);zz=s*np.clip(hill*1.4,0,1)+p*(1-np.clip(hill*1.4,0,1))
im=Image.new('L',(w*2,h*2));d=ImageDraw.Draw(im);R=[(-1700,60),(-1300,120),(-1000,265),(-760,455),(-600,640),(-420,745),(-150,770),(140,725),(480,610),(800,485),(1200,455),(1700,430)]
from scipy.interpolate import splprep,splev
tck,_=splprep(np.array(R,float).T,s=0);x,y=splev(np.linspace(0,1,400),tck)
d.line([((a+1600)/2,(1200-b)/2) for a,b in zip(x,y)],fill=255,width=30,joint='curve')
m=np.asarray(im)[::2,::2]>127;sd=G(np.where(m,-edt(m)*4+2,edt(~m)*4-2),1.5)
lvl=G(zz,10);k=np.clip((sd+4)/50,0,1);k=k*k*(3-2*k);zz=(lvl-3.5)*(1-k)+zz*k
zz.astype(np.float32).tofile('sag.z.f32');sd.astype(np.float32).tofile('sag.d.f32');json.dump(dict(west=-1600,north=1200,w=w,h=h,cell=4),open('sag.json','w'))
r=np.fromfile('/home/user/hannibal-studio/data/cache/map/campaign/relief.bin',np.uint8).reshape(2700,4800,4)
z=(r[...,1]/255.)**2*4900;sea=(r[...,2]&4)>0;from scipy.ndimage import label;lb,nn=label(~sea);ar=np.bincount(lb.ravel());small=ar<900;small[0]=False;sea|=small[lb]
z=G(z,1.6);sd=np.where(sea,-edt(sea),edt(~sea))*.5;sd=G(sd,1.2)
z=zoom(z,.3333,order=1)[:900,:1600];sd=zoom(sd,.5,order=1)
z.astype(np.float32).tofile('camp.z.f32');sd.astype(np.float32).tofile('camp.d.f32');json.dump(dict(west=-1200,north=675,w=1600,h=900,cell=1.5,dw=sd.shape[1],dh=sd.shape[0]),open('camp.json','w'));print(z.shape,sd.shape,z.max())
