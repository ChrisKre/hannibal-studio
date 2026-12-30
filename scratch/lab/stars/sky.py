"""The sky over a place in antiquity: stars with proper motion and precession, the sun, and the measured skyline.
Accuracy about 0.1 degree. Dates are Julian; year -217 is 218 BC. Hours are local mean solar time."""
import numpy as np, tifffile
R = np.radians
def jd(y, m, d, h=0., lon=0.):
    if m <= 2: y, m = y - 1, m + 12
    return int(np.floor(365.25 * (y + 4716))) + int(30.6001 * (m + 1)) + d - 1524.5 + (h - lon / 15) / 24
def rx(a): c, s = np.cos(a), np.sin(a); return np.array([[1, 0, 0], [0, c, s], [0, -s, c]])
def rz(a): c, s = np.cos(a), np.sin(a); return np.array([[c, s, 0], [-s, c, 0], [0, 0, 1]])
def ry(a): c, s = np.cos(a), np.sin(a); return np.array([[c, 0, -s], [0, 1, 0], [s, 0, c]])
def precession(j):                                    # P03, J2000 to the date
    T = (j - 2451545) / 36525
    ze = 2.650545 + 2306.083227 * T + .2988499 * T**2 + .01801828 * T**3
    z = -2.650545 + 2306.077181 * T + 1.0927348 * T**2 + .01826837 * T**3
    th = 2004.191903 * T - .4294934 * T**2 - .04182264 * T**3
    a = R(1 / 3600); return rz(-z * a) @ ry(th * a) @ rz(-ze * a)
def gmst(j): T = (j - 2451545) / 36525; return R(280.46061837 + 360.98564736629 * (j - 2451545) + .000387933 * T**2)
def altaz(v, j, lat, lon):                            # v: equatorial of date, (n, 3)
    ra, dec = np.arctan2(v[:, 1], v[:, 0]), np.arcsin(v[:, 2]); H = gmst(j) + R(lon) - ra; f = R(lat)
    alt = np.arcsin(np.sin(f) * np.sin(dec) + np.cos(f) * np.cos(dec) * np.cos(H))
    az = np.arctan2(-np.cos(dec) * np.sin(H), np.sin(dec) * np.cos(f) - np.cos(dec) * np.cos(H) * np.sin(f))
    alt = np.degrees(alt); alt = alt + np.where(alt > -1, 1.02 / np.tan(R(alt + 10.3 / (alt + 5.11))) / 60, 0)  # refraction
    return alt, np.degrees(az) % 360
def sun(j):
    T = (j + .06 - 2451545) / 36525                   # delta T about 1.5 hours, hardly matters
    L = 280.46646 + 36000.76983 * T + .0003032 * T**2; M = R(357.52911 + 35999.05029 * T - .0001537 * T**2)
    C = (1.914602 - .004817 * T) * np.sin(M) + .019993 * np.sin(2 * M); lam = R(L + C); e = R(23.4392911 - .0130042 * T)
    return np.array([[np.cos(lam), np.cos(e) * np.sin(lam), np.sin(e) * np.sin(lam)]])
def stars(csv, year=-217, mag=7.2):
    import csv as c
    rows = [r for r in c.DictReader(open(csv)) if r['id'] != '0' and float(r['mag']) < mag]
    f = lambda k: np.array([float(r[k] or 0) for r in rows]); t = year - 2000
    ra, de = R(f('ra') * 15), R(f('dec')); a = R(1 / 3.6e6)
    v = np.stack([np.cos(de) * np.cos(ra), np.cos(de) * np.sin(ra), np.sin(de)], 1)
    ea = np.stack([-np.sin(ra), np.cos(ra), 0 * ra], 1); ed = np.stack([-np.sin(de) * np.cos(ra), -np.sin(de) * np.sin(ra), np.cos(de)], 1)
    v = v + ea * (f('pmra') * a * t)[:, None] + ed * (f('pmdec') * a * t)[:, None]; v /= np.linalg.norm(v, axis=1)[:, None]
    return v, f('mag'), f('ci'), np.array([int(r['hip'] or 0) for r in rows])
class Ground:
    def __init__(s, tiles, names): s.t = {n: tifffile.imread(f'{tiles}/N{n[0]}_E{n[1]:03d}.tif').astype('f4') for n in names}
    def at(s, lat, lon):
        out = np.full(np.shape(lat), -9999., 'f4')
        for (la, lo), a in s.t.items():
            m = (lat >= la) & (lat < la + 1) & (lon >= lo) & (lon < lo + 1)
            if m.any():
                n, k = a.shape; y = np.clip((la + 1 - lat[m]) * n - .5, 0, n - 1.001); x = np.clip((lon[m] - lo) * k - .5, 0, k - 1.001)
                i, j = y.astype(int), x.astype(int); p, q = y - i, x - j
                out[m] = (a[i, j] * (1 - q) + a[i, j + 1] * q) * (1 - p) + (a[i + 1, j] * (1 - q) + a[i + 1, j + 1] * q) * p
        return out
