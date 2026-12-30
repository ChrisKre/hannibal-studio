"""When do the Pleiades set behind the real mountains at Col Clapier?  when.py TILES hyg.csv"""
import sys; sys.dont_write_bytecode = True
from sky import *
g = Ground(sys.argv[1], [(45, 6), (45, 5), (45, 7), (44, 6), (44, 7)]); LAT, LON = 45.1682, 6.9231
la, lo = np.meshgrid(np.linspace(LAT - .012, LAT + .012, 90), np.linspace(LON - .02, LON + .02, 110), indexing='ij'); h = g.at(la, lo)
print('near', h.min(), h.max(), 'point', g.at(np.array([LAT]), np.array([LON])))
def skyline(lat, lon, az, eye=2):
    z0 = g.at(np.array([lat]), np.array([lon]))[0] + eye; d = np.geomspace(60, 80000, 2500)
    out = []
    for a in az:
        y = lat + d * np.cos(R(a)) / 111132; x = lon + d * np.sin(R(a)) / (111320 * np.cos(R(lat)))
        out.append(np.degrees(np.arctan2(g.at(y, x) - z0 - d * d * .87 / 12742000, d)))
    out = np.array(out); return out.max(1), d[out.argmax(1)]
az = np.arange(230, 340, 1.); s, dist = skyline(LAT, LON, az)
print('skyline', [(int(a), round(float(b), 1), int(c)) for a, b, c in zip(az[::5], s[::5], dist[::5])])
v, mag, ci, hip = stars(sys.argv[2]); al = v[hip == 17702]
def ev(y, m, d, sky):
    last = None
    for h in np.arange(2, 9, 1 / 60):
        j = jd(y, m, d, h, LON); a, z = altaz((precession(j) @ al.T).T, j, LAT, LON)
        lim = np.interp(z[0], az, sky)
        if last is not None and last > 0 and a[0] - lim <= 0: return h, altaz(sun(j), j, LAT, LON)[0][0], z[0], a[0]
        last = a[0] - lim
    return None
for m, d in [(10, x) for x in range(4, 32, 3)] + [(11, x) for x in range(1, 28, 3)]:
    a, b = ev(-217, m, d, s), ev(-217, m, d, s * 0)
    f = lambda e: 'none' if e is None else f'{int(e[0])}:{int(e[0] % 1 * 60):02d} sun {e[1]:.1f} az {e[2]:.1f} alt {e[3]:.1f}'
    print(d, m, '| mountains', f(a), '| flat', f(b))

# the same for other places: first morning on which they are gone when the sun stands 8, 10 and 12 degrees down
P={'Clapier':(45.1682,6.9231),'Clapier +400m W':(45.1690,6.9180),'Clapier 700m E':(45.1660,6.9315),'Clapier 600 N':(45.1735,6.9235),'Mont Cenis':(45.2600,6.9010),'Montgenevre':(44.9310,6.7230),'Traversette':(44.7110,7.0650),'flat':None}
for n,p in P.items():
    la,lo=p or (45.17,6.92); az=np.arange(230,300,1.); s=az*0
    if p:
        z0=g.at(np.array([la]),np.array([lo]))[0]+2; d=np.geomspace(60,60000,2000)
        s=np.array([np.degrees(np.arctan2(g.at(la+d*np.cos(R(a))/111132,lo+d*np.sin(R(a))/(111320*np.cos(R(la))))-z0-d*d*.87/12742000,d)).max() for a in az])
    res=[]
    for lim in(-8,-10,-12):
        for day in range(-20,60):
            j0=jd(-217,10,1,0,lo)+day; hs=np.arange(3,7,1/60); sa=np.array([altaz(sun(j0+h/24),j0+h/24,la,lo)[0][0] for h in hs[::8]]); h=np.interp(lim,sa,hs[::8]); j=j0+h/24
            a,z=altaz((precession(j)@al.T).T,j,la,lo)
            if a[0]<=np.interp(z[0],az,s): break
        res.append(day+1)
    f=lambda k:f'{k} Oct' if 1<=k<=31 else (f'{k-31} Nov' if k>31 else f'{k+30} Sep')
    print(n,'height',p and round(float(z0)),[f(k) for k in res],'at az %.0f alt %.1f'%(z[0],a[0]))
