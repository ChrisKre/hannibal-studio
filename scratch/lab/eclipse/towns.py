# The Sun over some towns for every half second of clip3.py, for the window on the page:  python towns.py OUT.json
import sys,json,math
out=sys.argv[1];import clip3 as C;K,A=C.K,C.A;import numpy as np
T=dict(Berlin=(52.52,13.40),Bremen=(53.08,8.81),Dresden=(51.05,13.74),Frankfurt=(50.11,8.68),Freiburg=(48.00,7.85),Hamburg=(53.55,10.0),Hannover=(52.37,9.73),Innsbruck=(47.27,11.39),Kiel=(54.32,10.13),Konstanz=(47.66,9.18),Köln=(50.94,6.96),Leipzig=(51.34,12.37),München=(48.14,11.58),Nürnberg=(49.45,11.08),Rostock=(54.09,12.13),Saarbrücken=(49.23,7.00),Salzburg=(47.80,13.04),Stuttgart=(48.78,9.18),Wien=(48.21,16.37),Zürich=(47.38,8.54))
R={}
for n,(la,lo) in T.items():
    e=A.SearchLocalSolarEclipse(A.Time(K.U27-1),A.Observer(la,lo,0));m=round((e.peak.time.ut-K.U27)*1440+120);s=[]
    for i in range(int(C.TOT*2)+1):
        dx,dy,rm,_=K.disc(C.ut(min(i/2,C.TOT-.01)),la,lo,1.);s.append([round(dx,3),round(dy,3),round(rm,4),round(float(K.covered(np.float64(math.hypot(dx,dy)),1.,rm))*100,1)])
    R[n]=dict(max=round(e.obscuration*100),at=f'{m//60}:{m%60:02d}',s=s)
json.dump(R,open(out,'w'),ensure_ascii=False,separators=(',',':'));print({n:(r['max'],r['at'],r['s'][-1][3]) for n,r in R.items()})
