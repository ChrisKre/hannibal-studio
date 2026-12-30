"""The campaign stage's transverse Mercator (lon0 4, lat0 41, k0 0.992) on a sphere of the ellipsoid's size there: up to a few km off, enough for a picture."""
import numpy as np
R=6371000.;K=.992;LO=4.;LA=41.
def fwd(lon,lat):
    l=np.radians(np.asarray(lon,float)-LO);p=np.radians(np.asarray(lat,float));B=np.cos(p)*np.sin(l)
    return K*R*np.arctanh(B),K*R*(np.arctan2(np.tan(p),np.cos(l))-np.radians(LA))
def inv(E,N):
    D=N/(K*R)+np.radians(LA);x=E/(K*R);return LO+np.degrees(np.arctan2(np.sinh(x),np.cos(D))),np.degrees(np.arcsin(np.sin(D)/np.cosh(x)))
def px(lon,lat,W=1920,H=1080):
    E,N=fwd(lon,lat);return (E+1200000)/2400000*W,(675000-N)/1350000*H
