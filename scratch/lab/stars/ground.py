"""Renders the measured land west of Col Clapier as seen from the pass, once.  ground.py TILES OUT.npz"""
import sys; sys.dont_write_bytecode = True
import numpy as np, tifffile
from scipy.ndimage import spline_filter, map_coordinates, gaussian_filter, zoom
LAT, LON, EYE = 45.1682, 6.9231, 9.
W, H = 3840, 2160; AZ0, AZ1 = 236., 306.; DEG = (AZ1 - AZ0) / W; TOP = 33.5     # straight degrees: sky and land share them
a = spline_filter(tifffile.imread(f'{sys.argv[1]}/N45_E006.tif').astype('f8')); n, m = a.shape
KX, KY = 111320 * np.cos(np.radians(LAT)), 111132.
def z(x, y): return map_coordinates(a, [np.clip((46 - LAT - y / KY) * n - .5, 0, n - 1), np.clip((LON - 6 + x / KX) * m - .5, 0, m - 1)], order=3, prefilter=False, mode='nearest')
rng = np.random.default_rng(3); T = 1024
def noise(beta):
    f = np.hypot(np.fft.fftfreq(T)[:, None], np.fft.fftfreq(T)[None]); f[0, 0] = 1
    q = np.fft.ifft2(np.fft.fft2(rng.normal(size=(T, T))) * f**-beta * (f > 3 / T)).real; return q / q.std()
nz, fz = noise(1.7), noise(1.15)
def rough(x, y, s): return map_coordinates(nz, [(y / s) % T, (x / s) % T], order=1, mode='grid-wrap')
def fine(x, y, s): return map_coordinates(fz, [(y / s) % T, (x / s) % T], order=1, mode='grid-wrap')
z0 = z(np.array([0.]), np.array([0.]))[0] + EYE
d = np.concatenate([np.geomspace(14, 60000, 4200)]); az = np.radians(AZ0 + (np.arange(W) + .5) * DEG); alt = TOP - (np.arange(H) + .5) * DEG
dist = np.full((H, W), np.inf)
for c0 in range(0, W, 480):
    A = az[c0:c0 + 480][:, None]; x, y = d * np.sin(A), d * np.cos(A)
    h = z(x, y) + (rough(x, y, 3.) * 4 + fine(x, y, 4.) * 3.) * np.clip(d / 900 - .3, 0, 1)                       # rock the 30 m data cannot hold
    e = np.degrees(np.arctan2(h - z0 - d * d * .87 / 12742000, d)); top = np.maximum.accumulate(e, 1)
    for k in range(A.shape[0]):
        i = np.searchsorted(top[k], alt[::-1], 'left')[::-1]; ok = i < len(d); dist[ok, c0 + k] = d[i[ok]]
hit = np.isfinite(dist); D = np.where(hit, dist, 1.); x, y = D * np.sin(az), D * np.cos(az)
far = np.clip(D / 900 - .3, 0, 1)
def hh(x, y): return z(x, y) + (rough(x, y, 3.) * 4 + fine(x, y, 4.) * 3.4) * far + fine(x + 99, y, .35) * .16 * (1 - far)
s = np.clip(D * .0022, .5, 60); h = hh(x, y); nx = -(hh(x + s, y) - hh(x - s, y)) / (2 * s); ny = -(hh(x, y + s) - hh(x, y - s)) / (2 * s)
q = 1 / np.sqrt(nx * nx + ny * ny + 1); nx, ny, up = nx * q, ny * q, q
snow = np.clip((h - 2620 + rough(x, y, 9.) * 70 + fine(x, y, 3.) * 60) / 130, 0, 1) * np.clip((up - .60) / .14, 0, 1)
east = np.clip(nx * .80 - ny * .25 + up * .35, 0, 1); amb = .35 + .65 * up
rock = np.array([.17, .19, .22]); gras = np.array([.13, .165, .15]); g = np.clip((up - .72) / .15, 0, 1) * np.clip((2750 - h) / 250, 0, 1)
col = rock * (1 - g[..., None]) + gras * g[..., None]; col = col * (1 + .12 * rough(x, y, 2.)[..., None] + .16 * fine(x, y, 2.)[..., None]); col = col * (1 - snow[..., None]) + np.array([.80, .86, .95]) * snow[..., None]
light = (amb[..., None] * np.array([.10, .15, .25]) + east[..., None]**2 * np.array([.30, .38, .52])) * .55
img = col * light; f = (1 - np.exp(-D / 26000))[..., None]; img = img * (1 - f) + np.array([.055, .09, .16]) * f
sm = lambda q: q.reshape(H // 2, 2, W // 2, 2, *q.shape[2:]).mean((1, 3))
al = sm(hit.astype('f4')); img = sm(img * hit[..., None]) / np.maximum(al, 1e-3)[..., None]
# camp fires, our invention: flat ground near the pass that the eye can see
fires = []
while len(fires) < 90:
    r, t = 130 + 700 * rng.random()**1.4, np.radians(rng.uniform(AZ0, AZ1)); X, Y = np.array([r * np.sin(t)]), np.array([r * np.cos(t)])
    zz = z(X, Y)[0]; sl = np.hypot(z(X + 12, Y)[0] - z(X - 12, Y)[0], z(X, Y + 12)[0] - z(X, Y - 12)[0]) / 24
    e = np.degrees(np.arctan2(zz + 1 - z0, r)); r1 = np.linspace(20, r - 8, 200); e1 = np.degrees(np.arctan2(z(r1 * np.sin(t), r1 * np.cos(t)) - z0, r1)).max()
    if sl < .3 and e >= e1 - .02 : fires.append(((np.degrees(t) - AZ0) / DEG / 2, (TOP - e) / DEG / 2, r))
    rng.random()
np.savez_compressed(sys.argv[2], land=img.astype('f4'), alpha=al, fires=np.array(fires), dist=dist[::2, ::2].astype('f4'))
from PIL import Image; Image.fromarray((np.clip(img * al[..., None] + (1 - al[..., None]) * np.array([.05, .1, .2]), 0, 1)**(1 / 2.2) * 255).astype('u1')).save(sys.argv[2] + '.jpg'); print(len(fires), z0)
