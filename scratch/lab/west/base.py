"""The western Mediterranean under a low sun: python base.py TER ROOT OUT.npz.  Terrarium tiles z7 + the studio's land and water (campaign.ground.br via land.bin)."""
import sys,json,numpy as np;from PIL import Image;from scipy.ndimage import map_coordinates,gaussian_filter,distance_transform_edt
import os;sys.dont_write_bytecode=True;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from proj import inv
TER,OUT=sys.argv[1:3];SS=2;W,H=1920*SS,1080*SS;m=2400000/W
E,N=np.meshgrid(-1200000+(np.arange(W)+.5)*m,675000-(np.arange(H)+.5)*m);lon,lat=inv(E,N)
n=2**7;px=(lon+180)/360*n*256-.5;py=(1-np.arcsinh(np.tan(np.radians(lat)))/np.pi)/2*n*256-.5
X0,Y0=int(px.min()//256),int(py.min()//256);X1,Y1=int(px.max()//256),int(py.max()//256)
Z=np.zeros(((Y1-Y0+1)*256,(X1-X0+1)*256),'f4')
for x in range(X0,X1+1):
    for y in range(Y0,Y1+1):
        a=np.asarray(Image.open(f'{TER}/7-{x}-{y}.png').convert('RGB'),'f4');Z[(y-Y0)*256:(y-Y0+1)*256,(x-X0)*256:(x-X0+1)*256]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
z=map_coordinates(Z,[py-Y0*256,px-X0*256],order=1,mode='nearest');land=z>1
from scipy.ndimage import label
lb,k=label(~land);sz=np.bincount(lb.ravel());sea=(~land)&(sz[lb]>1500);land=~sea
z=np.where(land,np.maximum(z,0),0);zz=gaussian_filter(z,.8)
gy,gx=np.gradient(zz*9.,m);nz=1/np.sqrt(1+gx**2+gy**2);az=np.radians(292);el=np.radians(24)
L=np.array([np.sin(az)*np.cos(el),np.cos(az)*np.cos(el),np.sin(el)]);sh=np.clip((-gx*L[0]+gy*L[1]+L[2])*nz,0,1)
# cast shadows: march toward the sun
S=np.zeros_like(z);yy,xx=np.mgrid[0:H,0:W].astype('f4')
for d in range(2,46,2):
    q=map_coordinates(zz,[yy-np.cos(az)*d,xx+np.sin(az)*d],order=1,mode='nearest')*9;S=np.maximum(S,q-zz*9-d*m*np.tan(el))
cast=np.clip(1-S/3500,.35,1)
g=np.array([.30,.33,.17]);d=np.array([.46,.38,.22]);r=np.array([.45,.41,.36]);sn=np.array([.86,.88,.92])
rng=np.random.default_rng(2);no=gaussian_filter(rng.normal(size=(H,W)),14*SS);no/=no.std();no2=gaussian_filter(rng.normal(size=(H,W)),2*SS);no2/=no2.std()
dry=np.clip((41.5-lat)/6+.35+.18*no,0,1)[...,None];c=g*(1-dry)+d*dry;R=np.clip((z-900)/1100,0,1)[...,None];c=c*(1-R)+r*R;s=np.clip((z-2000-150*no2)/500,0,1)[...,None];c=c*(1-s)+sn*s
c=c*(1+.05*no2[...,None]);lit=(.20*np.array([.62,.75,1.1])+1.35*(sh*cast)[...,None]*np.array([1.12,.95,.70]));c=c*lit
ds=distance_transform_edt(sea)*m/1000;w=np.array([.030,.058,.080])+np.array([.035,.06,.062])*np.exp(-ds/22)[...,None];w=w*(1+.03*no[...,None])
dl=distance_transform_edt(land);c=np.where(sea[...,None],w,c*(1-.45*np.exp(-dl/1.2))[...,None])
c=c.astype('f4');land=land.astype('f4')
np.savez_compressed(OUT,rgb=c.astype('f4'),land=land.astype('f4'));Image.fromarray((np.clip(c,0,1)**(1/1.7)*255).astype('u1')).save(OUT+'.jpg',quality=92)
