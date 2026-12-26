import json,numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import distance_transform_edt as edt,gaussian_filter as G
D=json.load(open('data.json'));W,H=1200,675
sd=np.fromfile('/mnt/project-files/blocks/campaign/camp.d.f32',np.float32).reshape(1350,2400)[::2,::2]
def m(areas):
    im=Image.new('L',(W,H));d=ImageDraw.Draw(im)
    for a in areas:d.polygon([((x+1200)/2,(675-y)/2) for x,y in a['ring']],fill=255)
    return (np.asarray(im)>127)&(sd>0)
def dist(k):
    if not k.any():return np.full((H,W),-400,np.float32)
    return G(np.where(k,edt(k)*2-1,-edt(~k)*2+1),.8)
for y,A in D['years'].items():
    if y=='238':A=[a for a in A if a['id']!='barcid-spain']
    c=m([a for a in A if a['side']=='carthage']);r=m([a for a in A if a['side']=='rome']);al=m([a for a in A if a['kind']=='allied']);c&=~r
    s=np.zeros((H,W),bool)
    if y=='219':
        Y,X=np.mgrid[0:H,0:W];sx,sy=D['t']['sag']['at'];s=(np.hypot(X*2-1200-sx,675-Y*2-sy)<34)&(sd>0);c&=~s
    np.stack([dist(c),dist(r),dist(s),al*1.],-1).astype(np.float16).tofile(f'/mnt/project-files/blocks/campaign/realm{y}.f16')
