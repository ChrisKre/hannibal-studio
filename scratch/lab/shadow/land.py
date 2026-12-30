"""Cannae to Rome in kilometres round 14.3 E, 41.45 N: heights and a painted ground.  land.py TER OUT_DIR   (z9 tiles of west/get.py)"""
import sys, json, numpy as np; from PIL import Image; from scipy.ndimage import map_coordinates, gaussian_filter, distance_transform_edt
TER, OUT = sys.argv[1:3]; LO, LA = 14.3, 41.45; KX = 111.32 * np.cos(np.radians(LA)); w, h, cell = 900, 560, .5; f = 4
def heights(w, h, cell):
    x = (np.arange(w) - w / 2 + .5) * cell; y = (h / 2 - np.arange(h) - .5) * cell; lon, lat = np.meshgrid(LO + x / KX, LA + y / 111.1); n = 512; px = (lon + 180) / 360 * n * 256 - .5; py = (1 - np.arcsinh(np.tan(np.radians(lat))) / np.pi) / 2 * n * 256 - .5
    X0, Y0, X1, Y1 = int(px.min() // 256), int(py.min() // 256), int(px.max() // 256), int(py.max() // 256); Z = np.zeros(((Y1 - Y0 + 1) * 256, (X1 - X0 + 1) * 256), 'f4')
    for a in range(X0, X1 + 1):
        for b in range(Y0, Y1 + 1):
            try: t = np.asarray(Image.open(f'{TER}/9-{a}-{b}.png').convert('RGB'), 'f4')
            except FileNotFoundError: continue
            Z[(b - Y0) * 256:(b - Y0 + 1) * 256, (a - X0) * 256:(a - X0 + 1) * 256] = t[..., 0] * 256 + t[..., 1] + t[..., 2] / 256 - 32768
    return map_coordinates(Z, [py - Y0 * 256, px - X0 * 256], order=1, mode='nearest')
z = np.maximum(gaussian_filter(heights(w, h, cell), .7), 0); (z / 1000 * 4.5).astype('<f4').tofile(f'{OUT}/land.bin'); json.dump({'w': w, 'h': h, 'cell': cell, 'lo': LO, 'la': LA, 'kx': KX}, open(f'{OUT}/land.json', 'w'))
Z = heights(w * f, h * f, cell / f); sea = gaussian_filter(Z, 1) <= .5; r = np.random.default_rng(3); n1 = gaussian_filter(r.normal(size=Z.shape), 40); n1 /= n1.std(); n2 = gaussian_filter(r.normal(size=Z.shape), 2.2); n2 /= n2.std()
u = np.clip((Z - 500 + 120 * n1) / 900, 0, 1)[..., None]; low = np.array([.47, .42, .23]) + .035 * n1[..., None] * np.array([1, .5, .2]); c = low * (1 - u) + np.array([.34, .37, .20]) * u; v = np.clip((Z - 1500) / 500, 0, 1)[..., None]; c = c * (1 - v) + np.array([.50, .47, .42]) * v; c *= 1 + .07 * n2[..., None]
d = distance_transform_edt(sea); W = np.array([.10, .20, .26]) + np.array([.07, .12, .12]) * np.exp(-d / 26)[..., None]; c = np.where(sea[..., None], W, c); Image.fromarray((np.clip(c, 0, 1)**(1 / 1.35) * 255).astype('u1')).save(f'{OUT}/ground.jpg', quality=92)
