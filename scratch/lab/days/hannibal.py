"""Days from New Carthage for Hannibal's army: by ship, and over land as it really went. For episode 3, "Krieg in der Toga".
Usage: hannibal.py TERRARIUM_DIR OUT_DIR
SHIP: Scipio's fleet reached the Rhone from Pisa "on the fifth day" (Polybius 3.41), some 480 km along the coast: about 100 km a day.
MARCH: 20 km a day is what Lazenby reckons for this army. FIVE MONTHS for the whole way is Polybius 3.56; the land speed of the second map is set so that the plain of the Po lies there."""
import sys, json, numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import map_coordinates, gaussian_filter
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
ter, out = sys.argv[1:3]
MARCH, SEA, EMBARK, LAND = 20., 100., .5, .5          # km a day; days to board and to land (assumed)
CELL = 5.0; X0, X1, Y0, Y1 = -1000, 2000, -900, 1500            # km round New Carthage
R = 6371.0; LON, LAT = np.radians(-.985), np.radians(37.605)
CITIES = {'Neukarthago': (-.985, 37.605), 'Rom': (12.4853, 41.8925), 'Pisa': (10.4, 43.716), 'Genua': (8.93, 44.41), 'Massilia': (5.37, 43.296), 'Turin': (7.69, 45.07), 'Karthago': (10.323, 36.853), 'Gades': (-6.29, 36.53), 'Sagunt': (-.27, 39.68)}
# the way: rounded places of the stages in Polybius 3.39; the crossing of the Rhone and the pass are disputed, so these two are ASSUMED
WAY = [(-.985, 37.605), (-.45, 38.4), (-.35, 39.45), (.52, 40.8), (1.25, 41.15), (2.1, 41.45), (2.75, 42.0), (2.87, 42.46), (3.0, 43.15), (4.3, 43.8), (4.7, 44.05), (4.85, 44.9), (5.7, 45.2), (6.9, 45.18), (7.5, 45.07)]
def fwd(lon, lat):
    lon, lat = np.radians(lon), np.radians(lat)
    c = np.arccos(np.clip(np.sin(LAT) * np.sin(lat) + np.cos(LAT) * np.cos(lat) * np.cos(lon - LON), -1, 1))
    k = np.where(c < 1e-9, 1, c / np.maximum(np.sin(c), 1e-9)) * R
    return k * np.cos(lat) * np.sin(lon - LON), k * (np.cos(LAT) * np.sin(lat) - np.sin(LAT) * np.cos(lat) * np.cos(lon - LON))
def inv(x, y):
    r = np.hypot(x, y); c = r / R; r = np.maximum(r, 1e-9)
    lat = np.arcsin(np.cos(c) * np.sin(LAT) + y * np.sin(c) * np.cos(LAT) / r)
    return np.degrees(LON + np.arctan2(x * np.sin(c), r * np.cos(LAT) * np.cos(c) - y * np.sin(LAT) * np.sin(c))), np.degrees(lat)
TX, TY = range(28, 41), range(20, 28)
rows = []
for y in TY: rows.append(np.hstack([np.asarray(Image.open(f'{ter}/{x}-{y}.png').convert('RGB')).astype('f4') for x in TX]))
a = np.vstack(rows); dem = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
def height(lon, lat):
    s = 64 * 256; px = (lon + 180) / 360 * s - TX[0] * 256; la = np.radians(lat)
    return map_coordinates(dem, [(1 - np.arcsinh(np.tan(la)) / np.pi) / 2 * s - TY[0] * 256, px], order=1, mode='nearest')
W, H = int((X1 - X0) / CELL), int((Y1 - Y0) / CELL)
gx, gy = np.meshgrid(X0 + (np.arange(W) + .5) * CELL, Y1 - (np.arange(H) + .5) * CELL)
z = height(*inv(gx, gy)); sea = z <= 0
# below sea level is not always sea: keep only what hangs together with the open Mediterranean or Atlantic
from scipy.ndimage import label
lab, n = label(sea); big = np.bincount(lab.ravel()); big[0] = 0; sea = big[lab] > 400
sl = np.hypot(*np.gradient(gaussian_filter(np.maximum(z, 0), .7), CELL * 1000))
slow = np.exp(-3.5 * np.minimum(sl * .5, .5)); speed = MARCH * slow
def cell_of(lon, lat): x, y = fwd(np.array(lon), np.array(lat)); return int((Y1 - y) / CELL), int((x - X0) / CELL)
def days(ships):
    idx = np.arange(W * H).reshape(H, W); I, J, C = [], [], []
    for dy, dx in ((0, 1), (1, 0), (1, 1), (1, -1), (1, 2), (2, 1), (1, -2), (2, -1)):
        s0 = np.s_[0:H - dy, max(0, -dx):W - max(0, dx)]; s1 = np.s_[dy:H, max(0, dx):W + min(0, dx)]
        d = CELL * np.hypot(dx, dy); A, B = idx[s0].ravel(), idx[s1].ravel(); sa, sb = sea[s0].ravel(), sea[s1].ravel(); va, vb = speed[s0].ravel(), speed[s1].ravel()
        land, water = ~sa & ~sb, sa & sb
        c = np.where(land, d * .5 * (1 / va + 1 / vb), d / SEA)
        keep = land | (water & ships); I += [A[keep], B[keep]]; J += [B[keep], A[keep]]; C += [c[keep]] * 2
        if ships and dx * dx + dy * dy <= 2:
            for u, w, k, su in ((A, B, sb & ~sa, EMBARK), (B, A, sa & ~sb, EMBARK), (A, B, sa & ~sb, LAND), (B, A, sb & ~sa, LAND)): I.append(u[k]); J.append(w[k]); C.append(np.full(k.sum(), su))
    m = coo_matrix((np.concatenate(C), (np.concatenate(I), np.concatenate(J))), shape=(W * H,) * 2).tocsr()
    return dijkstra(m, indices=idx[cell_of(*CITIES['Neukarthago'])]).reshape(H, W)
S = days(True)
t = days(False)[cell_of(7.5, 45.07)]; speed = speed * t / 150; print(f'over land at 20 km a day {t:.0f} days; five months mean {MARCH * t / 150:.1f} km a day'); Wi = days(False)
def fill(T):                                                         # sea, islands and Africa over land: as far as the nearest reachable shore says, so that the picture has no holes
    from scipy.ndimage import distance_transform_edt
    bad = ~np.isfinite(T); i = distance_transform_edt(bad, return_distances=False, return_indices=True); return T[tuple(i)]
shut = ~np.isfinite(Wi) & ~sea                                       # land no army reaches on foot goes dark in the second map
S, Wi = fill(S), fill(Wi)
for n, c in CITIES.items():
    r, q = cell_of(*c); w = np.s_[max(0, r - 2):r + 3, max(0, q - 2):q + 3]; l = ~sea[w]
    print(f'{n:12s} {np.hypot(*fwd(np.array(c[0]), np.array(c[1]))):6.0f} km   by ship {S[w][l].min():5.1f}   over land {Wi[w][l].min():5.1f} days')
# for the drawing only: small jumps of the model would tear the picture, so the days are smoothed over about 25 km, land and sea each by itself
def smooth(T, s=5.0):
    r = np.zeros_like(T)
    for k in (sea, ~sea): w = gaussian_filter(k.astype('f8'), s); r = np.where(k, gaussian_filter(np.where(k, T, 0), s) / np.maximum(w, 1e-6), r)
    return gaussian_filter(r, 2.0)
# No fold: along every line out from New Carthage the days may only grow. Where the reckoning has them fall (sea behind land), the picture holds them.
def unfold(T, least):
    n, ds = 2880, 2.5; r = np.arange(0, np.hypot(X1 - X0, Y1 - Y0), ds); th = np.arange(n) * 2 * np.pi / n
    P = map_coordinates(T, [(Y1 - np.outer(np.sin(th), r)) / CELL - .5, (np.outer(np.cos(th), r) - X0) / CELL - .5], order=1, mode='nearest')
    P = np.maximum.accumulate(P - least * r, 1) + least * r; P = gaussian_filter(P, (5, 4), mode=('wrap', 'nearest')); P[:, 0] = 0
    return map_coordinates(np.vstack([P, P[:1]]), [(np.arctan2(gy, gx) % (2 * np.pi)) / (2 * np.pi) * n, np.hypot(gx, gy) / ds], order=1, mode='nearest')
DS, DW = unfold(smooth(S), 1 / 250), unfold(smooth(Wi), 1 / 60)
for n, c in CITIES.items(): print(f'{n:12s} drawn at {DS[cell_of(*c)]:5.1f} and {DW[cell_of(*c)]:5.1f}')
np.savez(f'{out}/days.npz', S=S.astype('f4'), Wi=Wi.astype('f4'), sea=sea, z=z.astype('f4'))
# the ground as a picture, 1.25 km a pixel
q = 1.25; w, h = int((X1 - X0) / q), int((Y1 - Y0) / q)
X, Y = np.meshgrid(X0 + (np.arange(w) + .5) * q, Y1 - (np.arange(h) + .5) * q); lo, la = inv(X, Y); hh = height(lo, la)
wa = np.clip((gaussian_filter((hh <= 0).astype('f4'), 1) - .5) * 3 + .5, 0, 1)[..., None]; wa = wa * (np.kron(gaussian_filter(sea.astype('f4'), 1.5) > .02, np.ones((4, 4)))[:h, :w, None])
e = np.maximum(hh, 0) * 1.0; dy, dx = np.gradient(gaussian_filter(e, .6), q * 1000); li = (.55 + (-dx * .6 + dy * .8) * 9) / np.sqrt(1 + 81 * (dx ** 2 + dy ** 2)); li = np.clip(li, .08, 1.6)[..., None]
k = np.clip((e - 500) / 1100, 0, 1)[..., None]; dry = np.clip((37.2 - la) / 4, 0, 1)[..., None]
c = (np.array([104, 108, 66.]) * (1 - dry) + np.array([172, 142, 92.]) * dry) * (1 - k) + np.array([158, 132, 102.]) * k; snow = np.clip((e - 2300) / 500, 0, 1)[..., None]; c = c * (1 - snow) + np.array([228, 230, 232.]) * snow
c = c * (.35 + 1.15 * li); dp = np.clip(-hh / 2500, 0, 1)[..., None]; c = c * (1 - wa) + (np.array([52, 92, 116.]) * (1 - dp) + np.array([24, 46, 70.]) * dp) * wa
Image.fromarray(np.clip(c, 0, 255).astype('u1')).save(f'{out}/ground.jpg', quality=92)
np.concatenate([DS.ravel(), DW.ravel(), np.where(shut, -1., sea).ravel()]).astype('<f4').tofile(f'{out}/days.bin')
json.dump(dict(W=W, H=H, cell=CELL, x0=X0, y1=Y1, days={n: [float(np.where(sea, 1e9, T)[max(0, cell_of(*c)[0] - 2):cell_of(*c)[0] + 3, max(0, cell_of(*c)[1] - 2):cell_of(*c)[1] + 3].min()) for T in (S, Wi)] for n, c in CITIES.items()}, way=[[float(v) for v in fwd(np.array(a), np.array(b))] for a, b in WAY], cities={n: [float(v) for v in fwd(np.array(c[0]), np.array(c[1]))] for n, c in CITIES.items()}), open(f'{out}/meta.json', 'w'))
