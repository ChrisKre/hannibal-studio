"""Travel days from Rome over the roads of the Empire, in summer and in winter, on a grid round Rome.
Usage: prep.py ROADS.geojson TERRARIUM_DIR OUT_DIR
Every speed is ASSUMED, set beside ORBIS (Scheidel, Meeks 2012): on foot 30 km a day on a road."""
import sys, json, numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import map_coordinates, gaussian_filter
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
roads, ter, out = sys.argv[1:4]
ROAD, WILD, SEA, EMBARK, LAND = 30., 12., 120., 1.5, .5          # km a day; days to find a ship and to leave it
CELL = 5.0; X0, X1, Y0, Y1 = -2350, 2950, -1650, 1950            # km round Rome
R = 6371.0; LON, LAT = np.radians(12.4853), np.radians(41.8925)
CITIES = {'Rom': (12.4853, 41.8925), 'Karthago': (10.323, 36.853), 'Alexandria': (29.905, 31.2), 'Athen': (23.727, 37.975), 'London': (-.09, 51.513), 'Köln': (6.957, 50.938),
          'Marseille': (5.37, 43.296), 'Cádiz': (-6.29, 36.53), 'Lyon': (4.82, 45.76), 'Istanbul': (28.977, 41.008), 'Antiochia': (36.16, 36.2), 'Budapest': (19.05, 47.56), 'Mailand': (9.19, 45.464)}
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
# the roads, drawn into the grid; their coordinates are ellipsoidal Mercator (EPSG 3395)
def merc(p):
    p = np.asarray(p); ra, e = 6378137.0, .0818191908426; t = np.exp(-p[:, 1] / ra); f = np.pi / 2 - 2 * np.arctan(t)
    for _ in range(6): f = np.pi / 2 - 2 * np.arctan(t * ((1 - e * np.sin(f)) / (1 + e * np.sin(f))) ** (e / 2))
    return np.degrees(p[:, 0] / ra), np.degrees(f)
im = Image.new('L', (W, H)); g = ImageDraw.Draw(im); lines = []
for f in json.load(open(roads))['features']:
    G = f['geometry']
    for l in (G['coordinates'] if G['type'] == 'MultiLineString' else [G['coordinates']]):
        x, y = fwd(*merc([q[:2] for q in l])); lines.append((np.stack([x, y], 1), f['properties']['Type'] == 'Main Road'))
        g.line([((u - X0) / CELL - .5, (Y1 - v) / CELL - .5) for u, v in zip(x, y)], fill=255)
road = (np.asarray(im) > 0)
speed = np.where(road, ROAD, WILD) * np.exp(-3.5 * np.minimum(sl * np.where(road, .5, 1), .5))
def cell_of(lon, lat): x, y = fwd(np.array(lon), np.array(lat)); return int((Y1 - y) / CELL), int((x - X0) / CELL)
def days(ships):
    idx = np.arange(W * H).reshape(H, W); I, J, C = [], [], []
    for dy, dx in ((0, 1), (1, 0), (1, 1), (1, -1), (1, 2), (2, 1), (1, -2), (2, -1)):
        s0 = np.s_[0:H - dy, max(0, -dx):W - max(0, dx)]; s1 = np.s_[dy:H, max(0, dx):W + min(0, dx)]
        d = CELL * np.hypot(dx, dy); A, B = idx[s0].ravel(), idx[s1].ravel(); sa, sb = sea[s0].ravel(), sea[s1].ravel(); va, vb = speed[s0].ravel(), speed[s1].ravel()
        land, water = ~sa & ~sb, sa & sb
        c = np.where(land, d * .5 * (1 / va + 1 / vb), d / SEA)
        if dx * dx + dy * dy > 2: land &= ~(road[s0].ravel() ^ road[s1].ravel())
        keep = land | (water & ships); I += [A[keep], B[keep]]; J += [B[keep], A[keep]]; C += [c[keep]] * 2
        if ships and dx * dx + dy * dy <= 2:
            for u, w, k, su in ((A, B, sb & ~sa, EMBARK), (B, A, sa & ~sb, EMBARK), (A, B, sa & ~sb, LAND), (B, A, sb & ~sa, LAND)): I.append(u[k]); J.append(w[k]); C.append(np.full(k.sum(), su))
    if not ships:                                                    # in winter only narrow straits, up to 40 km, at half a day and more
        w = np.argwhere(sea); near = {}
        for dy, dx in [(a, b) for a in range(0, 9) for b in range(-8, 9) if (a or b > 0) and 1 < np.hypot(a, b) <= 8]:
            s0 = np.s_[0:H - dy, max(0, -dx):W - max(0, dx)]; s1 = np.s_[dy:H, max(0, dx):W + min(0, dx)]; mid = np.s_[dy // 2:H - dy + dy // 2, max(0, -dx) + dx // 2:W - max(0, dx) + dx // 2]
            k = ~sea[s0].ravel() & ~sea[s1].ravel() & sea[mid].ravel() 
            A, B = idx[s0].ravel()[k], idx[s1].ravel()[k]; I += [A, B]; J += [B, A]; C += [np.full(k.sum(), 1.5 + np.hypot(dx, dy) * CELL / SEA)] * 2
    m = coo_matrix((np.concatenate(C), (np.concatenate(I), np.concatenate(J))), shape=(W * H,) * 2).tocsr()
    return dijkstra(m, indices=idx[cell_of(*CITIES['Rom'])]).reshape(H, W)
S, Wi = days(True), days(False)
def fill(T):                                                         # sea in winter: as far as the nearest shore says, so that the picture has no holes
    from scipy.ndimage import distance_transform_edt
    bad = ~np.isfinite(T); i = distance_transform_edt(bad, return_distances=False, return_indices=True); return T[tuple(i)]
S, Wi = fill(S), fill(Wi)
for n, c in CITIES.items():
    r, q = cell_of(*c); w = np.s_[max(0, r - 2):r + 3, max(0, q - 2):q + 3]; l = ~sea[w]
    print(f'{n:12s} {np.hypot(*fwd(np.array(c[0]), np.array(c[1]))):6.0f} km   summer {S[w][l].min():5.1f}   winter {Wi[w][l].min():5.1f} days')
# for the drawing only: small jumps of the model would tear the picture, so the days are smoothed over about 25 km, land and sea each by itself
def smooth(T, s=5.0):
    r = np.zeros_like(T)
    for k in (sea, ~sea): w = gaussian_filter(k.astype('f8'), s); r = np.where(k, gaussian_filter(np.where(k, T, 0), s) / np.maximum(w, 1e-6), r)
    q = gaussian_filter(r, 2.0); return q
DS, DW = smooth(S), smooth(Wi)
from scipy.ndimage import distance_transform_edt as edt
away = np.clip((edt(~road) * CELL - 120) / 260, 0, 1) * ~sea                 # land far from any known road stays dark
np.savez(f'{out}/days.npz', S=S.astype('f4'), Wi=Wi.astype('f4'), sea=sea, z=z.astype('f4'))
# the ground as a picture, 1.25 km a pixel
q = 1.25; w, h = int((X1 - X0) / q), int((Y1 - Y0) / q)
X, Y = np.meshgrid(X0 + (np.arange(w) + .5) * q, Y1 - (np.arange(h) + .5) * q); lo, la = inv(X, Y); hh = height(lo, la)
wa = np.clip((gaussian_filter((hh <= 0).astype('f4'), 1) - .5) * 3 + .5, 0, 1)[..., None]; wa = wa * (np.kron(gaussian_filter(sea.astype('f4'), 1.5) > .02, np.ones((4, 4)))[:h, :w, None])
e = np.maximum(hh, 0) * 1.0; dy, dx = np.gradient(gaussian_filter(e, .6), q * 1000); li = (.55 + (-dx * .6 + dy * .8) * 9) / np.sqrt(1 + 81 * (dx ** 2 + dy ** 2)); li = np.clip(li, .08, 1.6)[..., None]
k = np.clip((e - 500) / 1100, 0, 1)[..., None]; dry = np.clip((37.2 - la) / 4, 0, 1)[..., None]
c = (np.array([104, 108, 66.]) * (1 - dry) + np.array([172, 142, 92.]) * dry) * (1 - k) + np.array([158, 132, 102.]) * k; snow = np.clip((e - 2300) / 500, 0, 1)[..., None]; c = c * (1 - snow) + np.array([228, 230, 232.]) * snow
c = c * (.35 + 1.15 * li); dp = np.clip(-hh / 2500, 0, 1)[..., None]; c = c * (1 - wa) + (np.array([52, 92, 116.]) * (1 - dp) + np.array([24, 46, 70.]) * dp) * wa
aw = np.kron(gaussian_filter(away, 3), np.ones((4, 4)))[:h, :w, None]; c = c * (1 - .72 * aw)
im = Image.fromarray(np.clip(c, 0, 255).astype('u1')); im.save(f'{out}/ground-plain.jpg', quality=92); big = im.copy(); g = ImageDraw.Draw(big)
for p, main in lines: g.line([((u - X0) / q, (Y1 - v) / q) for u, v in p[::3]], fill=(236, 196, 120) if main else (176, 146, 98), width=2 if main else 1)
big.save(f'{out}/ground.jpg', quality=92)
np.concatenate([DS.ravel(), DW.ravel(), sea.ravel()]).astype('<f4').tofile(f'{out}/days.bin')
json.dump(dict(W=W, H=H, cell=CELL, x0=X0, y1=Y1, days={n: [float(np.where(sea, 1e9, T)[max(0, cell_of(*c)[0] - 2):cell_of(*c)[0] + 3, max(0, cell_of(*c)[1] - 2):cell_of(*c)[1] + 3].min()) for T in (S, Wi)] for n, c in CITIES.items()}, cities={n: [float(v) for v in fwd(np.array(c[0]), np.array(c[1]))] for n, c in CITIES.items()}), open(f'{out}/meta.json', 'w'))
