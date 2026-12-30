"""Where the rain of one night goes: the Trebia above the ford.  flow.py TILES OUT.npz
Fills pits, sends each cell to its lowest neighbour, reckons the hours to the ford near Rivergaro."""
import sys; sys.dont_write_bytecode = True
import numpy as np, tifffile, heapq
from numba import njit
from scipy.ndimage import map_coordinates, zoom
LON0, LON1, LAT0, LAT1, C = 8.70, 10.24, 44.36, 45.13, 60.
KX, KY = 111320 * np.cos(np.radians((LAT0 + LAT1) / 2)), 111132.
W, H = int((LON1 - LON0) * KX / C), int((LAT1 - LAT0) * KY / C)
lon, lat = LON0 + (np.arange(W) + .5) * C / KX, LAT1 - (np.arange(H) + .5) * C / KY
z = np.zeros((H, W), 'f4')
for la in (44, 45):
    for lo in (8, 9, 10):
        a = tifffile.imread(f'{sys.argv[1]}/N{la}_E{lo:03d}.tif').astype('f4'); n, m = a.shape
        a = a[:n // 2 * 2, :m // 2 * 2].reshape(n // 2, 2, m // 2, 2).min((1, 3)); n, m = a.shape
        r, c = (lat >= la) & (lat < la + 1), (lon >= lo) & (lon < lo + 1)
        yy, xx = np.meshgrid((la + 1 - lat[r]) * n - .5, (lon[c] - lo) * m - .5, indexing='ij')
        z[np.ix_(r, c)] = map_coordinates(a, [yy, xx], order=1, mode='nearest')
def fill(z):                                                      # priority flood; every cell learns where it drains
    H, W = z.shape; f = z.astype('f8').ravel(); seen = np.zeros(H * W, bool); down = np.full(H * W, -1); order = []
    q = [(f[i], i) for i in np.unique(np.r_[np.arange(W), np.arange(W) + (H - 1) * W, np.arange(H) * W, np.arange(H) * W + W - 1])]
    for _, i in q: seen[i] = True
    heapq.heapify(q); N = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]
    while q:
        h, i = heapq.heappop(q); order.append(i); y, x = divmod(i, W)
        for a, b in N:
            if 0 <= y + a < H and 0 <= x + b < W:
                j = i + a * W + b
                if not seen[j]: seen[j] = True; down[j] = i; f[j] = max(f[j], h + 1e-4); heapq.heappush(q, (f[j], j))
    return f, down, np.array(order)
f, down, order = fill(z)
@njit
def steepest(f, down, H, W):
    d = down.copy()
    for i in range(H * W):
        if down[i] < 0: continue
        y, x = i // W, i % W; best = 0.
        for a in (-1, 0, 1):
            for b in (-1, 0, 1):
                if (a or b) and 0 <= y + a < H and 0 <= x + b < W:
                    j = i + a * W + b; s = (f[i] - f[j]) / (1.41421356 if a and b else 1.)
                    if s > best: best = s; d[i] = j
    return d
down = steepest(f, down, H, W); order = np.argsort(f, kind='stable')
@njit
def acc(order, down):
    A = np.ones(len(down))
    for k in range(len(order) - 1, -1, -1):
        i = order[k]
        if down[i] >= 0: A[down[i]] += A[i]
    return A
A = acc(order, down) * C * C / 1e6
fy, fx = int((LAT1 - 44.912) * KY / C), int((9.588 - LON0) * KX / C); win = np.s_[fy - 25:fy + 26, fx - 25:fx + 26]
AA = A.reshape(H, W); k = np.unravel_index(AA[win].argmax(), (51, 51)); fy, fx = fy - 25 + k[0], fx - 25 + k[1]; ford = fy * W + fx
print('ford', lat[fy], lon[fx], 'area km2', A[ford], 'height', z[fy, fx])
v = np.where(A < .5, .12, np.clip(.75 * A**.17, .5, 2.6))                       # m/s, assumed: slopes slow, big rivers up to 2.6
if len(sys.argv) > 3: v = v * float(sys.argv[3])
@njit
def hours(order, down, v, W, C, ford):
    T = np.full(len(down), np.nan); T[ford] = 0; U = np.zeros(len(down))
    for i in order:
        j = down[i]
        if j >= 0:
            s = C * (1.41421356 if (abs(i - j) != 1 and abs(i - j) != W) else 1.) / v[i] / 3600
            U[i] = U[j] + s
            if i != ford: T[i] = T[j] + s
    return T, U
T, U = hours(order, down, v, W, C, ford)
b = np.isfinite(T); t = T[b]; print('basin km2', b.sum() * C * C / 1e6, 'mean height', z.ravel()[b].mean(), 'hours: median, 90 %, max', np.percentile(t, [50, 90, 100]).round(1))
for name, s, e in (('rain 20-4', 20, 28), ('rain 18-6', 18, 30), ('rain 22-6', 22, 30), ('rain 0-6', 24, 30), ('20-4 and light rain on', 20, 40)):
    h = np.arange(18, 54, .25); q = np.array([((h0 - t >= s) & (h0 - t < e)).mean() for h0 in h]); print(name, 'peak at', h[q.argmax()] - 24, 'share of peak at 8, 10, 12, 16 h:', [round(float(np.interp(24 + x, h, q) / q.max()), 2) for x in (8, 10, 12, 16)])
np.savez_compressed(sys.argv[2], z=z, down=down, U=U, T=T, A=A, ford=ford, W=W, H=H, C=C, lat=lat, lon=lon)
