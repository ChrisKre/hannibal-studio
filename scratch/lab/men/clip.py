"""One light for each dead of Cannae after Livy (48,200), going out from the edge inwards.  clip.py VOICE.wav OUT.mp4 [--at 1,2]
The first lights go out at the real pace if the killing took six hours: 2.23 a second."""
import sys, os; sys.dont_write_bytecode = True; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import numpy as np; from numba import njit; from scipy.ndimage import gaussian_filter, zoom; from film import *
N, HOURS, SECS = 48200, 6., 42.; RATE = N / HOURS / 3600
rng = np.random.default_rng(216); k = np.arange(N) + .5; r = np.sqrt(k / np.pi) * 1.0; a = k * 2.399963      # one man a square metre, evenly, then shaken
r = r * (1 + .055 * np.sin(2 * a + .6) + .045 * np.sin(3 * a + 1) + .028 * np.sin(5 * a + 2.2) + .014 * np.sin(11 * a)); x, y = r * np.cos(a) + rng.normal(0, .24, N), r * np.sin(a) + rng.normal(0, .24, N); R0 = np.sqrt(N / np.pi)
th = np.arctan2(y, x); rr = np.hypot(x, y) / (1 + .055 * np.sin(2 * th + .6) + .045 * np.sin(3 * th + 1) + .028 * np.sin(5 * th + 2.2)) + 5 * np.sin(3 * th + 1) + 4 * np.sin(5 * th + 2.2) + 2.5 * np.sin(9 * th)
rank = np.argsort(np.argsort(-(rr + rng.gumbel(0, 7.5, N) * 1.0)))                  # the outer ranks fall first, not all in order
T0, T1, T2 = 12.6, 27.6, 38.2                       # killing starts at the real pace, then the film hurries
def gone(t): return RATE * max(0, min(t, T1) - T0) if t <= T1 else RATE * (T1 - T0) + (N - RATE * (T1 - T0)) * ((t - T1) / (T2 - T1))**1.9 if t < T2 else N
def hours_of(n): return n / RATE / 3600
ts = np.linspace(T0, T2, 6000); die = np.interp(rank + .5, [gone(q) for q in ts], ts)
wide = 2 * R0 / .84                                 # metres of picture height at the end
def view(t): u = ease(t, 2.6, 11.8); return float(np.exp(np.log(5.2) * (1 - u) + np.log(wide) * u))
hue = rng.uniform(0, 1, N)[:, None]; col = np.array([1., .47, .15]) * (1 - hue) + np.array([1., .66, .30]) * hue; ph = rng.uniform(0, 6.28, N); size = rng.lognormal(0, .32, N); far = np.hypot(x - x[0], y - y[0])
def discs(img, px, py, c, r):
    """Soft lights of any size: small ones as points, big ones one by one."""
    if r < 4: splat(img, px, py, c, max(r, .55)); return
    q = int(r * 3.2); yy, xx = np.mgrid[-q:q + 1, -q:q + 1]
    for X, Y, cc in zip(px, py, c):
        ix, iy = int(X), int(Y); x0, x1, y0, y1 = max(ix - q, 0), min(ix + q + 1, W), max(iy - q, 0), min(iy + q + 1, H)
        if x1 <= x0 or y1 <= y0: continue
        s = np.s_[y0 - iy + q:y1 - iy + q, x0 - ix + q:x1 - ix + q]; img[y0:y1, x0:x1] += np.exp(-((xx[s] - X + ix)**2 + (yy[s] - Y + iy)**2) / (2 * r * r))[..., None] * cc
def num(n): return f'{int(n):,}'.replace(',', '.')
def frame(t):
    vh = view(t); s = H / vh; cx = W / 2; cy = H * .5; px, py = cx + (x - x[0]) * s, cy + (y - y[0]) * s; ok = (px > -90) & (px < W + 90) & (py > -90) & (py < H + 90); i = np.flatnonzero(ok)
    left = np.where(t < die[i], 1., np.exp(-np.clip(t - die[i], 0, None) / .28)); flash = np.where(t < T1 + 2.5, np.where(t < die[i], np.exp(-((t - die[i]) / .10)**2), np.exp(-(t - die[i]) / .22)), 0) * ease(t, T0 - .1, T0)
    fl = 1 + .10 * np.sin(t * 7 + ph[i]) + .06 * np.sin(t * 13.7 + ph[i] * 3); swell = 1 + .28 * np.sin(x[i] / 17 + t * .8) * np.sin(y[i] / 13 - t * .6) + .16 * np.sin(x[i] / 6 - y[i] / 8 + t * 1.3); lit = np.clip((3 + 10 * max(t - 3.1, 0)**1.8 - far[i]) / 2.5, 0, 1) * ease(t, 3., 3.6); lit[i == 0] = 1; c = col[i] * (left * fl * lit * np.where(s < 40, size[i] * swell, 1))[:, None]
    img = np.zeros((H, W, 3), 'f4'); core = .055 * s; dens = np.clip(1.9 - s / 30, 1, 1.35)
    L = left > .01; discs(img, px[i][L], py[i][L], c[L] * 1.25 * dens, max(core, .80))
    if s > 14: discs(img, px[i][L], py[i][L], c[L] * np.array([.30, .16, .07]), .30 * s)
    else:
        b = np.zeros((H // 4 + 1, W // 4 + 1, 3)); jx, jy = (px[i] // 4).astype(int), (py[i] // 4).astype(int); q = (jx >= 0) & (jx <= W // 4) & (jy >= 0) & (jy <= H // 4); np.add.at(b, (jy[q], jx[q]), c[q])
        b = np.stack([gaussian_filter(b[..., e], max(s * .3 / 4, 2.2)) * .050 + gaussian_filter(b[..., e], 5) * .035 + gaussian_filter(b[..., e], 22) * .030 for e in range(3)], -1) * np.array([1, .58, .28]); img += zoom(b, (4, 4, 1), order=1)[:H, :W].astype('f4') * min(1, (14 - s) / 4) * np.clip(s / 3.5, .8, 2)
    dead = t > die[i]; ash = np.array([.022, .026, .036]) * np.clip((t - die[i][dead]) / .8, 0, 1)[:, None]; discs(img, px[i][dead], py[i][dead], ash, max(core * .9, .8))
    if flash.max() > .02 and s < 14: f = flash > .02; splat(img, px[i][f], py[i][f], np.array([1., .92, .8]) * flash[f, None] * 1.1 * (1 - .85 * ease(t, T1, T1 + .8)), 3.2)
    img += np.array([.0016, .0019, .0030])
    img = (1 - np.exp(-img * 1.25))**(1 / 2.0); n = gone(t)
    word(img, 'Ein Licht, ein Mann', W / 2, 860, 50, ease(t, 1.3, 2.1) * (1 - ease(t, 4.2, 5.0)), font='Marcellus.ttf', anchor='m')
    v = ease(t, 6.2, 7.2) * (1 - ease(t, 38.6, 39.4)); word(img, 'Cannae', 70, 58, 58, v, font='Marcellus.ttf'); word(img, '2. August 216 v. Chr.', 72, 128, 30, v * .9)
    word(img, '48.200 Tote auf der Seite Roms', 70, 940, 40, ease(t, 7.6, 8.6) * (1 - ease(t, 12, 12.6)), font='Marcellus.ttf'); word(img, 'nach Livius; Polybios zählt etwa 70.000', 72, 994, 27, ease(t, 7.6, 8.6) * (1 - ease(t, 12, 12.6)) * .9)
    u = ease(t, 12.8, 13.6) * (1 - ease(t, 38.6, 39.4)); hh = hours_of(n); word(img, num(N - n), 70, 905, 76, u, font='Marcellus.ttf'); word(img, 'leben noch, von 48.200', 74, 1000, 30, u * .9)
    word(img, 'So schnell wie in Wirklichkeit', W - 70, 940, 40, ease(t, 19.8, 20.6) * (1 - ease(t, 27.2, 27.8)), (1, .93, .74), 'Marcellus.ttf', 'r'); word(img, 'wenn es sechs Stunden gedauert hat (angenommen)', W - 70, 994, 27, ease(t, 13.2, 14) * (1 - ease(t, 27.2, 27.8)) * .9, anchor='r')
    word(img, f'nach {int(hh)}:{int(hh % 1 * 60):02d} Stunden', W - 70, 940, 40, ease(t, 28.0, 28.8) * (1 - ease(t, 38.6, 39.4)), (1, .93, .74), 'Marcellus.ttf', 'r'); word(img, 'im Zeitraffer', W - 70, 994, 27, ease(t, 28, 28.8) * (1 - ease(t, 38.6, 39.4)) * .9, anchor='r')
    img += np.random.default_rng(int(t * 30)).normal(0, .003, (H, W, 1)); return np.clip(img, 0, 1) * ease(t, .2, 1.2) * (1 - ease(t, 41, 42))
if __name__ == '__main__': film(frame, sys.argv[2], SECS, sys.argv[1])
