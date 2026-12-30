import sys,io,json,math,os,urllib.request,concurrent.futures as cf
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import gaussian_filter as G, distance_transform_edt as edt, map_coordinates
OUT='/tmp/gaul/bin'; os.makedirs(OUT,exist_ok=True); os.makedirs('/tmp/gaul/t',exist_ok=True)
# id: lon0,lat0 centre, width km, zoom, w,h cells
ST={'wide':(6.3,45.3,1500,8,1500,960),'mid':(6.7,46.65,520,10,1500,960),'rhone':(6.03,46.17,40,12,1300,840),'saone':(4.76,45.95,15,13,1200,780),'battle':(4.09,46.725,13,13,1300,840),'hill':(4.145,46.735,13,13,1300,840),
# episode 2, "Der Freund des roemischen Volkes": two far maps, Vesontio in the bend of the Doubs, the plain below the Vosges east of Belfort (camps and battle, presumed), a flat place for the talk (example), the Rhine (example)
'west':(6.0,45.9,1850,8,1500,960),'ost':(6.2,47.45,560,10,1500,960),'veso':(6.03,47.235,9,14,1300,840),'camps':(6.985,47.685,20,13,1500,960),'mound':(7.03,47.665,5,14,1300,840),'rhine':(7.56,47.82,11,13,1300,840)}
FAR=('wide','mid','west','ost'); SEA=('wide','west')
def tile(z,x,y):
    f=f'/tmp/gaul/t/{z}_{x}_{y}.png'
    if not os.path.exists(f):
        open(f,'wb').write(urllib.request.urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',timeout=60).read())
    a=np.asarray(Image.open(f).convert('RGB')).astype(np.float32); return a[...,0]*256+a[...,1]+a[...,2]/256-32768
def run(s):
    lon0,lat0,W,z,w,h=ST[s]; kx=111.320*math.cos(math.radians(lat0)); ky=111.13
    cell=W/w; X=(np.arange(w)+.5-w/2)*cell; Y=(h/2-np.arange(h)-.5)*cell
    lon=lon0+X/kx; lat=lat0+Y/ky; n=2**z
    px=(lon+180)/360*n*256; r=np.radians(lat); py=(1-np.log(np.tan(r)+1/np.cos(r))/math.pi)/2*n*256
    x0,x1,y0,y1=int(px[0]//256),int(px[-1]//256),int(py[0]//256),int(py[-1]//256)
    M=np.zeros(((y1-y0+1)*256,(x1-x0+1)*256),np.float32)
    J=[(x,y) for x in range(x0,x1+1) for y in range(y0,y1+1)]; print(s,len(J),'tiles',cell*1000,'m')
    with cf.ThreadPoolExecutor(16) as ex:
        for (x,y),a in zip(J,ex.map(lambda q:tile(z,*q),J)): M[(y-y0)*256:(y-y0+1)*256,(x-x0)*256:(x-x0+1)*256]=a
    gy,gx=np.meshgrid(py-y0*256-.5,px-x0*256-.5,indexing='ij')
    Z=map_coordinates(G(M,.7),[gy,gx],order=1,mode='nearest')
    P=lambda lo,la:((lo-lon0)*kx/cell+w/2,(h/2-(la-lat0)*ky/cell))
    # water: 1 = land, distance in cells
    wat=Image.new('L',(w*2,h*2),0); d=ImageDraw.Draw(wat)
    def poly(g,fill):
        for p in ([g['coordinates']] if g['type']=='Polygon' else g['coordinates']):
            for i,ring in enumerate(p):
                q=[tuple(2*v for v in P(*c[:2])) for c in ring]
                if len(q)>2:d.polygon(q,fill=fill if i==0 else 255-fill)
    riv=[]
    if s in FAR:
        if s in SEA:
            d.rectangle([0,0,w*2,h*2],fill=255)
            for f in json.load(open('raw/ne_10m_land.geojson'))['features']: poly(f['geometry'],0)
        for f in json.load(open('raw/ne_10m_lakes.geojson'))['features']:
            if f['geometry']: poly(f['geometry'],255)
        for F in('ne_10m_rivers_lake_centerlines','ne_10m_rivers_europe'):
            for f in json.load(open(f'raw/{F}.geojson'))['features']:
                g=f['geometry']; 
                if not g: continue
                for L in ([g['coordinates']] if g['type']=='LineString' else g['coordinates']):
                    q=[P(*c[:2]) for c in L]
                    if any(0<a<w and 0<b<h for a,b in q): riv.append({'n':f['properties'].get('name'),'r':f['properties'].get('scalerank'),'p':[[round((a-w/2)*cell,3),round((h/2-b)*cell,3)] for a,b in q]})
        m=np.asarray(wat)[::2,::2]>127
    else:
        import rasterio
        from rasterio.warp import reproject,Resampling
        from rasterio.transform import from_origin
        m=np.zeros((h,w),bool)
        for la in range(math.floor(lat[-1]),math.floor(lat[0])+1):
            for lo in range(math.floor(lon[0]),math.floor(lon[-1])+1):
                b=f'Copernicus_DSM_COG_10_N{la:02d}_00_E{lo:03d}_00_DEM'
                f=f'/tmp/gaul/t/wbm_{la}_{lo}.tif'
                if not os.path.exists(f): open(f,'wb').write(urllib.request.urlopen(f'https://copernicus-dem-30m.s3.amazonaws.com/{b}/AUXFILES/{b[:-4]}_WBM.tif',timeout=120).read())
                with rasterio.open(f) as q:
                    A=q.read(1);T=q.transform
                    ii=((lat[:,None]*np.ones(w)-T.f)/T.e).astype(int); jj=((np.ones((h,1))*lon-T.c)/T.a).astype(int)
                    ok=(ii>=0)&(ii<A.shape[0])&(jj>=0)&(jj<A.shape[1]); m[ok]|=(A[ii[ok],jj[ok]]>0) if s=='rhone' else (A[ii[ok],jj[ok]]==3)
        
        if s=='rhone':
            from scipy.ndimage import binary_dilation,label
            lb,n=label(m); a=np.bincount(lb.ravel()); m&=a[lb]>400; m=binary_dilation(m,iterations=3)
        elif s in('hill','camps','mound'): m[:]=False
        elif s in('saone','veso','rhine'):
            from scipy.ndimage import label
            lb,n=label(m); a=np.bincount(lb.ravel()); m&=a[lb]>3000
            if s=='rhine': # today's river and its canal become one broad stream again: the old width is a guess
                m=edt(~m)<34; m=edt(m)>26
        print('water share',m.mean())
    D=np.where(m,-edt(m),edt(~m)) if m.any() else np.full(m.shape,99.); D=G(D,1.0)
    if s not in FAR: Z=G(Z,1.6)
    if s=='mound': # the earth mound Caesar names stands on no map: added here, 26 m high, and said on the card
        yy,xx=np.mgrid[0:h,0:w]; r=np.hypot((xx-w/2)*cell,(yy-h/2)*cell*1.15); base=Z[h//2,w//2]; k=np.clip((.30-r)/.17,0,1); k=k*k*(3-2*k); Z=Z*.35+G(Z,40)*.65; Z=Z+k*26
    Z.astype(np.float32).tofile(f'{OUT}/{s}.z.f32'); D.astype(np.float32).tofile(f'{OUT}/{s}.d.f32')
    json.dump(dict(lon0=lon0,lat0=lat0,kx=kx,ky=ky,w=w,h=h,cell=cell,km=W,zmin=float(Z.min()),zmax=float(Z.max()),rivers=riv),open(f'{OUT}/{s}.json','w')); print(s,Z.min(),Z.max())
    # quick look
    dx,dy=np.gradient(Z); sh=np.clip(128+(dx+dy)/(cell*1000)*(-300 if s not in FAR else -900),0,255); im=np.stack([sh*.7+(Z-Z.min())/(np.ptp(Z))*70]*3,-1); im[m]=[40,90,200]
    I=Image.fromarray(im.clip(0,255).astype(np.uint8)); dd=ImageDraw.Draw(I)
    for r in riv: dd.line([((a/cell)+w/2,h/2-b/cell) for a,b in r['p']],fill=(60,120,230),width=2)
    I.save(f'/tmp/gaul/{s}.png')
for s in (sys.argv[1:] or ST): run(s)
