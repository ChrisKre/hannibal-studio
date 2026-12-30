# python get.py Z LON0 LAT0 LON1 LAT1 OUT.npz : heights of the Terrain Tiles in Web Mercator
import sys,math,numpy as np,cv2,urllib.request,concurrent.futures as cf
z=int(sys.argv[1]);lo0,la0,lo1,la1=map(float,sys.argv[2:6]);n=2**z
fx=lambda lo:(lo+180)/360*n
fy=lambda la:(1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*n
x0,x1=int(fx(lo0)),int(fx(lo1));y0,y1=int(fy(la1)),int(fy(la0))
H=np.zeros(((y1-y0+1)*256,(x1-x0+1)*256),np.float32)
def g(t):
    x,y=t
    for k in range(5):
        try:
            b=urllib.request.urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',timeout=30).read();break
        except Exception as e: err=e
    else: raise err
    a=cv2.imdecode(np.frombuffer(b,np.uint8),1).astype(np.float32)
    H[(y-y0)*256:(y-y0+1)*256,(x-x0)*256:(x-x0+1)*256]=a[...,2]*256+a[...,1]+a[...,0]/256-32768
T=[(x,y) for x in range(x0,x1+1) for y in range(y0,y1+1)];print(len(T),H.shape)
with cf.ThreadPoolExecutor(24) as p: list(p.map(g,T))
np.savez(sys.argv[6],H=H,z=z,x0=x0,y0=y0)
