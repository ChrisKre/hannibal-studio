# The eclipse seen from close above real ground: marches a ray for every pixel over measured heights on a round Earth.
# The dark is not painted: every point of ground and air gets the share of the Sun that is really left there at that second.
import math,numpy as np,numba as nb,cv2,astronomy as A
R=6371.;UP=1.5      # heights are drawn half as steep again
def grid(f,lo0,la0,lo1,la1,pp):
    """heights in km on a grid of degrees"""
    d=np.load(f);H=cv2.GaussianBlur(d['H'],(0,0),.8);n=2**int(d['z']);w,h=int((lo1-lo0)*pp),int((la1-la0)*pp)
    lo=lo0+(np.arange(w)+.5)/pp;la=la1-(np.arange(h)+.5)/pp
    mx=((lo+180)/360*n-d['x0'])*256-.5;my=((1-np.arcsinh(np.tan(np.radians(la)))/np.pi)/2*n-d['y0'])*256-.5
    Z=cv2.remap(H,np.tile(mx,(h,1)).astype(np.float32),np.tile(my[:,None],(1,w)).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    return np.maximum(Z,-20).astype(np.float32)/1000*UP,np.array([lo0,la1,pp],np.float64)
@nb.njit(fastmath=True,cache=True)
def bil(Z,x,y):
    h,w=Z.shape
    if x<0: x=0.
    if y<0: y=0.
    if x>w-1.001: x=w-1.001
    if y>h-1.001: y=h-1.001
    i,j=int(y),int(x);u,v=x-j,y-i
    return (Z[i,j]*(1-u)+Z[i,j+1]*u)*(1-v)+(Z[i+1,j]*(1-u)+Z[i+1,j+1]*u)*v
@nb.njit(fastmath=True,cache=True)
def high(la,lo,F,fg,C,cg):
    x,y=(lo-fg[0])*fg[2]-.5,(fg[1]-la)*fg[2]-.5
    if 2<x<F.shape[1]-3 and 2<y<F.shape[0]-3: return bil(F,x,y)
    return bil(C,(lo-cg[0])*cg[2]-.5,(cg[1]-la)*cg[2]-.5)
@nb.njit(fastmath=True,cache=True)
def lat(la,lo,S,sg): return bil(S,(lo-sg[0])*sg[2],(sg[1]-la)*sg[2])
@nb.njit(fastmath=True,cache=True)
def hsh(i,j): 
    n=(i*374761393+j*668265263)&0xffffffff;n=((n^(n>>13))*1274126177)&0xffffffff;return ((n^(n>>16))&0xffff)/65535.
@nb.njit(fastmath=True,cache=True)
def noise(x,y):
    i,j=math.floor(x),math.floor(y);u,v=x-i,y-j;u=u*u*(3-2*u);v=v*v*(3-2*v)
    return (hsh(i,j)*(1-u)+hsh(i+1,j)*u)*(1-v)+(hsh(i,j+1)*(1-u)+hsh(i+1,j+1)*u)*v
@nb.njit(fastmath=True,cache=True,parallel=True)
def render(W,H,fo,eye,X,Y,Z,la0,lo0,F,fg,C,cg,S,SB,sg,sun,sc,amb,green,gh,top,out,dep):
    kx=111.32*math.cos(math.radians(la0));ky=110.95
    be=np.array([.0058,.0135,.0331])*.95;mi=.0016
    for i in nb.prange(H):
        for j in range(W):
            a=(j+.5-W/2)/fo;b=(H/2-i-.5)/fo
            dx=a*X[0]+b*Y[0]+Z[0];dy=a*X[1]+b*Y[1]+Z[1];dz=a*X[2]+b*Y[2]+Z[2];n=math.sqrt(dx*dx+dy*dy+dz*dz);dx/=n;dy/=n;dz/=n
            s=.05;hit=-1.;pr=0.
            while s<700:
                px=eye[0]+dx*s;py=eye[1]+dy*s;q=px*px+py*py;pz=eye[2]+dz*s+q/(2*R)
                if pz>top and dz>=0: break
                la=la0+py/ky;lo=lo0+px/kx;h=high(la,lo,F,fg,C,cg)
                if h<0: h=0.
                g=pz-h
                if g<=0:
                    lo_,hi=pr,s
                    for _ in range(9):
                        m=(lo_+hi)/2;px=eye[0]+dx*m;py=eye[1]+dy*m;pz=eye[2]+dz*m+(px*px+py*py)/(2*R)
                        h=max(0.,high(la0+py/ky,lo0+px/kx,F,fg,C,cg))
                        if pz<h: hi=m
                        else: lo_=m
                    hit=hi;break
                pr=s;s+=max(.02+s*.0035,g*.62)
            dep[i,j]=hit
            r0=r1=r2=0.
            if hit>0:
                px=eye[0]+dx*hit;py=eye[1]+dy*hit;la=la0+py/ky;lo=lo0+px/kx;e=max(.06,hit*.0012)
                h=high(la,lo,F,fg,C,cg);f=lat(la,lo,S,sg);fb=lat(la,lo,SB,sg)
                hx=(max(0.,high(la,lo+e/kx,F,fg,C,cg))-max(0.,high(la,lo-e/kx,F,fg,C,cg)))/(2*e);hy=(max(0.,high(la+e/ky,lo,F,fg,C,cg))-max(0.,high(la-e/ky,lo,F,fg,C,cg)))/(2*e)
                cd=dx*sun[0]+dy*sun[1]+dz*sun[2]
                if h<=.0008:                                                     # water: ripples, sky in it, glint
                    k=1/(1+hit*.05);wx=(noise(px*9,py*7)-.5+(noise(px*31,py*27)-.5)*k)*.16;wy=(noise(px*8+50,py*9)-.5+(noise(px*29+9,py*33)-.5)*k)*.16
                    nn=math.sqrt(1+wx*wx+wy*wy);nx,ny,nz=wx/nn,wy/nn,1/nn;c=-(dx*nx+dy*ny+dz*nz);c=max(c,0.02);fr=.02+.98*(1-c)**5;fr=min(fr,.55)
                    hx_,hy_,hz_=sun[0]-dx,sun[1]-dy,sun[2]-dz;m=math.sqrt(hx_*hx_+hy_*hy_+hz_*hz_);sp=max(0.,(nx*hx_+ny*hy_+nz*hz_)/m)**420*3.2*f
                    big=noise(px*.35,py*.22)*.35+.8
                    r0=(.010*big*(f*sc[0]*.8+fb*amb[0])+fr*fb*.20+sp*sc[0]);r1=(.045*big*(f*sc[1]*.8+fb*amb[1])+fr*fb*.33+sp*sc[1]);r2=(.075*big*(f*sc[2]*.8+fb*amb[2])+fr*fb*.52+sp*sc[2])
                else:
                    nx,ny,nz=-hx*1.5,-hy*1.5,1.;m=math.sqrt(nx*nx+ny*ny+1);nx/=m;ny/=m;nz/=m
                    nl=max(0.,nx*sun[0]+ny*sun[1]+nz*sun[2]);sh=1.
                    t=max(.08,hit*.002)
                    while t<14:                                                  # shadow of the hills
                        qx,qy=px+sun[0]*t,py+sun[1]*t;g=h+sun[2]*t+.01-high(la0+qy/ky,lo0+qx/kx,F,fg,C,cg)
                        if g<0: sh=0.;break
                        sh=min(sh,g/t*14);t+=max(.09,g*.8)
                    v=noise(px*2.1,py*2.1)*.5+noise(px*6.3,py*6.3)*.3+noise(px*19,py*19)*.2
                    st=min(1.,max(0.,(1-nz)*3.2-.25+v*.4));gr=min(1.,max(0.,green+ (v-.5)*1.6-h*.25))
                    if gh>0: gr=min(1.,.72+v*.4) if h<gh*(.75+.5*v) else 0.   # a green valley in the desert
                    c0=(.36*(1-gr)+.095*gr)*(1-st)+.30*st;c1=(.265*(1-gr)+.140*gr)*(1-st)+.245*st;c2=(.105*(1-gr)+.035*gr)*(1-st)+.17*st
                    if (green>.4 or (gh>0 and gr>.5)) and st<.35:                                      # fields of the plain
                        fi=hsh(int(math.floor(px*1.7+noise(px*.4,py*.4)*3)),int(math.floor(py*2.3+noise(px*.4+9,py*.4)*3)));w=.8+.45*fi;c0*=w*(1.12 if fi>.6 else 1.);c1*=w;c2*=w
                    lf=nl*sh*f;sk=.5+.5*nz
                    r0=c0*(lf*sc[0]+amb[0]*fb*sk);r1=c1*(lf*sc[1]+amb[1]*fb*sk);r2=c2*(lf*sc[2]+amb[2]*fb*sk)
                    r0+=c0*.006;r1+=c1*.010;r2+=c2*.017
            # the air on the way: each piece shines with the Sun that is left at its place
            L=hit if hit>0 else 520.;t0=t1=t2=1.;a0=a1=a2=0.;N=26;u0=0.
            mu=dx*sun[0]+dy*sun[1]+dz*sun[2];ph=.75*(1+mu*mu);g=.76;pm=(1-g*g)/(1+g*g-2*g*mu)**1.5*.35
            jit=hsh(i*7+3,j*13+5)
            for k in range(1,N+1):
                u1=L*(k/N)**2.2;m=u0+(u1-u0)*(.2+.6*jit);ds=u1-u0;u0=u1
                px=eye[0]+dx*m;py=eye[1]+dy*m;pz=eye[2]+dz*m+(px*px+py*py)/(2*R)
                if pz>60: break
                pz=max(pz,0.);la=la0+py/ky;lo=lo0+px/kx;f=lat(la,lo,S,sg)*.75+lat(la,lo,SB,sg)*.25
                r=math.exp(-pz/8.)*ds;ms=math.exp(-pz/1.3)*ds*mi
                x0,x1,x2=be[0]*r+ms,be[1]*r+ms,be[2]*r+ms;e0,e1,e2=math.exp(-x0),math.exp(-x1),math.exp(-x2)
                a0+=t0*(1-e0)*f*sc[0]*(ph*.62+pm*ms/max(x0,1e-9));a1+=t1*(1-e1)*f*sc[1]*(ph*.62+pm*ms/max(x1,1e-9));a2+=t2*(1-e2)*f*sc[2]*(ph*.62+pm*ms/max(x2,1e-9))
                t0*=e0;t1*=e1;t2*=e2
            out[i,j,0]=r0*t0+a0;out[i,j,1]=r1*t1+a1;out[i,j,2]=r2*t2+a2
def axes(az,el):
    a,e=math.radians(az),math.radians(el);z=np.array([math.sin(a)*math.cos(e),math.cos(a)*math.cos(e),math.sin(e)]);x=np.array([math.cos(a),-math.sin(a),0.]);return x,np.cross(x,z),z
class Place:
    def __init__(s,la,lo,fine,fb,fp,coarse,cb,cp,green): s.la,s.lo=la,lo;s.F,s.fg=grid(fine,*fb,fp);s.C,s.cg=grid(coarse,*cb,cp);s.green=green;s.gh=0.
    def shot(s,W,H,fov,az,el,alt,left,blur,lg,sunpos,sc,amb,off=(0.,0.)):
        fo=H/2/math.tan(math.radians(fov/2));x,y,z=axes(az,el);sx,sy,sz=axes(*sunpos)
        o=np.zeros((H,W,3));d=np.zeros((H,W))
        render(W,H,fo,np.array([off[0],off[1],alt]),x,y,z,s.la,s.lo,s.F,s.fg,s.C,s.cg,left.astype(np.float64),blur.astype(np.float64),lg,sz,np.array(sc,float),np.array(amb,float),s.green,s.gh,max(s.F.max(),s.C.max())+.02,o,d)
        q=np.array([sz@x,sz@y,sz@z]);p=(W/2+fo*q[0]/q[2],H/2-fo*q[1]/q[2]) if q[2]>0 else None
        return o.astype(np.float32),d,p,fo
