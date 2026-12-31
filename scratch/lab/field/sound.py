"""How a trumpet call loses strength over the measured ground: distance and what the land takes away behind a crest.
   python sound.py STAGE X Y OUT.bin      STAGE: a folder stage.ts built (cells of 10 m, 1600 x 900, west -8000, north 4500)
   python sound.py STAGE                  Gergovia only: how many of 300 places for the trumpet reach the wall
Rule: 20 log r for the distance; behind the highest edge the loss after Maekawa, 10 log(3 + 20 N), N = 2 (detour) / wave length,
at 500 Hz. Left out: wind, warm and cold air, woods, echoes, and the noise of the fight, which matter as much. OUT: dB below the
call at 100 m, one byte for each cell of 20 m, for the picture."""
import json, sys, numpy as np
from scipy.ndimage import map_coordinates, gaussian_filter
LAMBDA = 0.68
def heights(stage):
    """The measured heights in metres, not the raised ones of the picture."""
    s = json.load(open(stage + '/stage.json')); r = np.fromfile(stage + '/relief.bin', 'u1').reshape(s['height'], s['width'], 4).astype(float)
    return (np.maximum(0, r[..., 1] + r[..., 3] / 250 - .5) / 255) ** 2 * s['relief']['top']
def at(z, x, y):
    x, y = np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float))
    return map_coordinates(z, [(4500 - np.atleast_1d(y)) / 10 - .5, (np.atleast_1d(x) + 8000) / 10 - .5], order=1, mode='nearest').reshape(x.shape)
def loss(z, sx, sy, x, y, hs=2.5, he=1.6, n=160):
    """dB lost against 100 m in the open; and the part of it that is the land's."""
    x, y = np.asarray(x, float), np.asarray(y, float); d = np.maximum(np.hypot(x - sx, y - sy), 1.)
    a, b = at(z, sx, sy) + hs, at(z, x, y) + he; best = np.full(x.shape, -9e9); A = np.hypot(d, a - b)
    for k in range(1, n):
        t = k / n; g = at(z, sx + t * (x - sx), sy + t * (y - sy)); line = a + t * (b - a); up = g - line
        det = np.hypot(t * d, g - a) + np.hypot((1 - t) * d, g - b) - A
        best = np.maximum(best, np.where(up > 0, det, -det))
    N = 2 * best / LAMBDA; land = np.where(N > -.1, 10 * np.log10(np.maximum(3 + 20 * N, 1)), 0)
    return 20 * np.log10(np.maximum(d, 100) / 100) + np.minimum(land, 25), np.minimum(land, 25)
def places(z):
    """Places 700 to 2,200 m from the middle of the wall, south and east of it; the wall at three points."""
    wall = np.array([(-1500, 1650), (-1000, 1700), (-500, 1750)], float); rng = np.random.default_rng(1); got = []
    while len(got) < 300:
        x, y = rng.uniform(-2500, 1500), rng.uniform(-500, 1200)
        if 700 < np.hypot(x + 1000, y - 1700) < 2200: got.append((float(at(z, x, y)), np.mean(loss(z, x, y, wall[:, 0], wall[:, 1])[0])))
    got = np.array(got); low = got[:, 0] < 470
    for name, part in (('all', got), ('below 470 m', got[low]), ('above', got[~low])): print(f'{name}: {len(part)} places, over 36 dB {np.mean(part[:, 1] > 36):.0%}, under 24 dB {np.mean(part[:, 1] < 24):.0%}')
if __name__ == '__main__':
    z = heights(sys.argv[1])
    if len(sys.argv) < 4: places(z); sys.exit()
    z = gaussian_filter(z, 1); sx, sy = float(sys.argv[2]), float(sys.argv[3])
    X, Y = np.meshgrid(-8000 + 10 + 20 * np.arange(800), 4500 - 10 - 20 * np.arange(450)); L, land = loss(z, sx, sy, X, Y)
    np.clip(L * 4, 0, 255).astype('u1').tofile(sys.argv[4]); print('ground', float(at(z, sx, sy)))
