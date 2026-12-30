"""What can be seen from a road? Sight lines over a height grid, and the numbers of the Trasimene test.
Usage: sight.py GROUND.npz"""
import sys, numpy as np
from scipy.ndimage import distance_transform_edt, gaussian_filter1d
LAKE = 254.5
# ASSUMED: along the north shore, eastwards. No source gives the road; the exact place of the battle is not known.
ROAD = [(12.008, 43.1935), (12.022, 43.1895), (12.034, 43.1885), (12.045, 43.1925), (12.058, 43.1962), (12.072, 43.1995),
        (12.088, 43.2005), (12.104, 43.2000), (12.118, 43.1990), (12.128, 43.1955)]

def load(path):
    d = np.load(path); z = d['z']; cell = float(d['cell'])
    lon, lat = d['lon'], d['lat']
    xy = np.array([(np.interp(a, lon, np.arange(len(lon))), np.interp(-b, -lat, np.arange(len(lat)))) for a, b in ROAD])
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(xy, axis=0).T))] * cell
    t = np.arange(0, s[-1], 50.0)
    p = np.stack([np.interp(t, s, xy[:, i]) for i in (0, 1)], 1)
    p = np.stack([gaussian_filter1d(p[:, i], 5, mode='nearest') for i in (0, 1)], 1)     # one point every 50 m
    return z, cell, p

def seen(z, cell, at, eye=2.5, target=1.7, reach=9000.0, rays=2880):
    """True where a man of `target` metres would show his head to an eye at `at` (col, row)."""
    H, W = z.shape; n = int(reach / cell)
    a = np.linspace(0, 2 * np.pi, rays, endpoint=False)[:, None]; r = np.arange(1, n + 1)[None]
    c = np.rint(at[0] + np.cos(a) * r).astype(int); w = np.rint(at[1] + np.sin(a) * r).astype(int)
    ok = (c >= 0) & (c < W) & (w >= 0) & (w < H)
    h = z[np.clip(w, 0, H - 1), np.clip(c, 0, W - 1)]
    d = r * cell
    drop = d ** 2 * (1 - .13) / (2 * 6371000)                    # the earth's curve, less refraction
    e = z[int(round(at[1])), int(round(at[0]))] + eye
    g = (h - drop - e) / d
    before = np.maximum.accumulate(np.pad(g, ((0, 0), (1, 0)), constant_values=-9)[:, :-1], axis=1)
    vis = ok & ((h + target - drop - e) / d >= before)
    out = np.zeros(z.shape, bool); out[w[vis], c[vis]] = True
    out[int(round(at[1])), int(round(at[0]))] = True
    return out

def report(z, cell, p, **k):
    ever = np.zeros(z.shape, bool)
    for q in p[::2]: ever |= seen(z, cell, q, **k)
    land = z > LAKE + .3
    on = np.ones(z.shape, bool); on[np.rint(p[:, 1]).astype(int), np.rint(p[:, 0]).astype(int)] = False
    dist = distance_transform_edt(on) * cell
    gy, gx = np.gradient(z, cell); slope = np.degrees(np.arctan(np.hypot(gx, gy)))
    x = np.arange(z.shape[1])[None] ; box = (x > p[0, 0]) & (x < p[-1, 0])
    near = land & box & (dist > 150)
    res = {}
    for far in (500, 1000, 1500, 2000, 3000):
        m = near & (dist <= far)
        hid = m & ~ever
        res[far] = (m.sum() * cell**2 / 1e4, hid.sum() * cell**2 / 1e4, (hid & (slope < 20)).sum() * cell**2 / 1e4)
    return ever, dist, slope, res

if __name__ == '__main__':
    z, cell, p = load(sys.argv[1])
    print('road', len(p) * 50 / 1000, 'km')
    for name, k, dy in [('man 1.7, eye 2.5', {}, 0), ('eye 1.7', dict(eye=1.7), 0), ('rider 2.5', dict(target=2.5), 0), ('road 200 m further inland', {}, -10), ('ground 3 m rougher', {}, 99)]:
        zz, q = z, p
        if dy == 99: zz = z + np.random.default_rng(1).normal(0, 3, z.shape).astype('f4')
        elif dy: q = p + [0, dy]
        *_, res = report(zz, cell, q, **k)
        print(name); [print(f'   within {f} m of the road: {a:.0f} ha, never in sight {h:.0f} ha ({h/a:.0%}), of it under 20 degrees {s:.0f} ha') for f, (a, h, s) in res.items()]
