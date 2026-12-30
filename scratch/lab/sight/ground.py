"""Cuts a piece of Copernicus GLO-30 out of its tiles, in metres. Usage: ground.py TILES_DIR OUT.npz"""
import sys, numpy as np, tifffile
from scipy.ndimage import map_coordinates
tiles, out = sys.argv[1:3]
LON0, LON1, LAT0, LAT1, CELL = 11.93, 12.27, 43.12, 43.28, 20.0      # degrees; metres a cell
lat_mid = (LAT0 + LAT1) / 2
KX, KY = 111320 * np.cos(np.radians(lat_mid)), 111132.0
W, H = int((LON1 - LON0) * KX / CELL), int((LAT1 - LAT0) * KY / CELL)
lon = LON0 + (np.arange(W) + .5) * CELL / KX
lat = LAT1 - (np.arange(H) + .5) * CELL / KY
z = np.zeros((H, W), 'f4')
for t in (11, 12):
    a = tifffile.imread(f'{tiles}/N43_00_E0{t}_00.tif').astype('f4')
    n, m = a.shape
    use = (lon >= t) & (lon < t + 1)
    if use.any():
        yy, xx = np.meshgrid((44 - lat) * n - .5, (lon[use] - t) * m - .5, indexing='ij')
        z[:, use] = map_coordinates(a, [yy, xx], order=1, mode='nearest')
np.savez(out, z=z, cell=CELL, lon=lon, lat=lat)
print(z.shape, z.min(), z.max())
v, c = np.unique(np.round(z, 1), return_counts=True); i = c.argsort()[::-1][:6]; print(list(zip(v[i], c[i])))
