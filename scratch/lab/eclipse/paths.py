# every total or hybrid eclipse from 217 BC to 2027 whose centre line touches the window
import astronomy as A,numpy as np,json
def sub(t):
    R=A.Rotation_EQJ_EQD(t);th=A.SiderealTime(t)*np.pi/12
    f=lambda b:(lambda v:np.array([v.x,v.y,v.z]))(A.RotateVector(R,A.GeoVector(b,t,True)))
    s,m=f(A.Body.Sun),f(A.Body.Moon);k=149597870.7
    s,m=s*k,m*k;d=(m-s)/np.linalg.norm(m-s)
    F=1/0.99664719;m2=m*[1,1,F];d2=d*[1,1,F]
    a=d2@d2;b=m2@d2;c=m2@m2-6378.137**2;D=b*b-a*c
    if D<0:return None
    p=m+d*((-b-D**.5)/a);la=np.degrees(np.arctan2(p[2],np.hypot(p[0],p[1])*.99330562));lo=np.degrees(np.arctan2(p[1],p[0])-th)
    return (lo+180)%360-180,la
def one(ut):
    t=A.Time(ut);pts=[]
    for k in range(-75,76):
        q=sub(t.AddDays(k*2.5/1440))
        if q:pts.append([round(q[0],2),round(q[1],2)])
    y=str(t)
    return dict(ut=ut,year=-int(y[1:7]) if y[0]=='-' else int(y.split('-')[0]),p=pts) if any(-12<x<42 and 26<y<50 for x,y in pts) else None
if __name__=='__main__':
    from multiprocessing import Pool
    U=[];n=0;e=A.SearchGlobalSolarEclipse(A.Time.Make(-216,1,20,0,0,0));end=A.Time.Make(2027,8,20,0,0,0).ut
    while e.peak.ut<end:
        n+=1
        if e.kind==A.EclipseKind.Total: U.append(e.peak.ut)
        e=A.NextGlobalSolarEclipse(e.peak)
    with Pool(4) as p: out=[o for o in p.map(one,U,chunksize=20) if o]
    json.dump(out,open('/tmp/ecl/paths.json','w'));print(n,len(U),len(out))
