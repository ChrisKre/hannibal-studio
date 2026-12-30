# base texture lon -40..75, lat 0..65 at 60 px/deg
import numpy as np,cv2,tifffile,shapefile
G='/tmp/geo/'
LO0,LO1,LA0,LA1,PP=-40,75,0,65,60
im=tifffile.imread(G+'ne/NE2_HR_LC_SR_W_DR.tif')
c=im[(90-LA1)*PP:(90-LA0)*PP,(180+LO0)*PP:(180+LO1)*PP].astype(np.float32)/255;del im
print(c.shape)
d=np.load(G+'med6.npz');H=d['H'];z=int(d['z']);n=2**z
h,w=c.shape[:2]
lo=LO0+(np.arange(w)+.5)/PP;la=LA1-(np.arange(h)+.5)/PP
mx=((lo+180)/360*n-d['x0'])*256-.5;my=((1-np.arcsinh(np.tan(np.radians(la)))/np.pi)/2*n-d['y0'])*256-.5
H=cv2.GaussianBlur(H,(0,0),.7)
Z=cv2.remap(H,np.tile(mx,(h,1)).astype(np.float32),np.tile(my[:,None],(1,w)).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
land=(c[...,2]-c[...,0]<.06)|(Z>5)
gx=cv2.Sobel(Z,cv2.CV_32F,1,0,ksize=3)/8/(1855*np.cos(np.radians(la))[:,None]);gy=-cv2.Sobel(Z,cv2.CV_32F,0,1,ksize=3)/8/1855
# city lights
L=np.zeros((h,w),np.float32)
for r in shapefile.Reader(G+'ne/ne_10m_populated_places_simple.shp').iterShapeRecords():
    x,y=r.shape.points[0];p=r.record['pop_max'] or 0
    if LO0<x<LO1 and LA0<y<LA1 and p>20000:
        i,j=int((LA1-y)*PP),int((x-LO0)*PP);L[i,j]+=(p/1e6)**.6
L=cv2.GaussianBlur(L,(0,0),1.1)*8+cv2.GaussianBlur(L,(0,0),4)*22
np.savez('/tmp/ecl/base.npz',c=c.astype(np.float16),Z=Z.astype(np.float16),land=land,gx=gx.astype(np.float16),gy=gy.astype(np.float16),L=L.astype(np.float16))
