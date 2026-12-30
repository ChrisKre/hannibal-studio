"""The rain of one night runs to the ford.  clip.py FLOW.npz VOICE.wav OUT.mp4 [--at 1,2]"""
import sys, os; sys.dont_write_bytecode = True; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import numpy as np; from numba import njit; from scipy.ndimage import gaussian_filter, map_coordinates; from film import *
Q = np.load(sys.argv[1]); z, down, U, T, A = (Q[k] for k in ('z', 'down', 'U', 'T', 'A')); GH, GW, C, ford = int(Q['H']), int(Q['W']), float(Q['C']), int(Q['ford'])
basin = np.isfinite(T); by, bx = np.divmod(np.flatnonzero(basin), GW); fy, fx = divmod(ford, GW)
S = 1.0; X0, Y0 = (bx.min() + bx.max()) / 2 - 690 / S, (by.min() + by.max()) / 2 - 590 / S; X0, Y0 = np.clip(X0, 0, GW - W / S - 1), np.clip(Y0, 0, GH - H / S - 1)
yy, xx = np.meshgrid(np.arange(H) / S + Y0, np.arange(W) / S + X0, indexing='ij')
up = lambda g, o=1: map_coordinates(g, [yy, xx], order=o, mode='nearest').astype('f4')
# the land: relief lit from the north-west, high ground lighter, one quiet colour
gy, gx = np.gradient(gaussian_filter(z, .6) * 2.4, C); q = 1 / np.sqrt(gx * gx + gy * gy + 1); shade = np.clip((gx * .55 + gy * .5 + .62) * q, 0, 1.4)
soft = gaussian_filter(z, 12); hollow = np.clip((z - soft) / 160, -.5, .5); g = np.clip(z / 1500, 0, 1)
base = up(shade * (.75 + .5 * hollow))[..., None] * (np.array([.105, .125, .120]) * (1 - up(g)[..., None]) + np.array([.225, .235, .245]) * up(g)[..., None])
inb = up(gaussian_filter(basin.reshape(GH, GW).astype('f4'), .8))[..., None]; edge = np.exp(-((inb - .5) / .22)**2)
vig = np.clip(1.25 - ((xx - xx.mean()) / (W / S) * 1.5)**2 - ((yy - yy.mean()) / (H / S) * 1.2)**2, .25, 1)[..., None]
river = up(gaussian_filter(np.where(A.reshape(GH, GW) > 25, np.clip(np.log10(A.reshape(GH, GW) / 25) * .5 + .3, 0, 1.3), 0), .7))[..., None]
rng = np.random.default_rng(7); N = 900000; cells = np.flatnonzero(basin); R0, R1 = 20., 28.
start = rng.choice(cells, N); born = rng.uniform(R0, R1, N); base_u = U[start]
@njit
def advance(pos, start, born, U, down, h, d, age):
    d[:] = 0; age[:] = 0
    for i in range(len(pos)):
        a = h - born[i]
        if a < 0: continue
        want = U[start[i]] - a; p = pos[i]
        while down[p] >= 0 and U[p] > want: p = down[p]
        pos[i] = p
        if down[p] >= 0:
            d[p] += 1
            if a < .22: age[p] += 1 - a / .22
def clock(t): return float(np.interp(t, [0, 2.0, 6, 13.6, 16, 21, 25, 28], [19.2, 20, 23.0, 30.6, 32.2, 33.4, 34, 34.2]))
hh = np.arange(18, 37, .1); arr = born + T[start]; dis = np.array([((arr > h - .5) & (arr <= h + .5)).mean() for h in hh]); dis = gaussian_filter(dis, 3); dis /= dis.max(); depth = .40 + .82 * dis**.6
state = {}
def frame(t):
    h = clock(t); st = state
    if not st or st['h'] > h: st.update(h=0, pos=start.copy())
    D = np.zeros(GH * GW, 'f4'); F = D.copy(); d2, a2 = D.copy(), D.copy(); hp = clock(max(t - 1 / 30, 0))
    for s in (hp + (h - hp) * .5, h): advance(st['pos'], start, born, U, down, s, d2, a2); D += d2; F += a2
    st['h'] = h; D = D.reshape(GH, GW); F = F.reshape(GH, GW)
    light = .55 + .45 * ease(h, 30.5, 32.5); cool = np.array([.80, .95, 1.22]) * (1 - ease(h, 30.5, 32.5)) + np.array([1.06, 1.0, .94]) * ease(h, 30.5, 32.5)
    focus = ease(t, 1.0, 3.2); img = base * vig * light * cool * (1 - focus * (1 - inb) * .62) * 1.55 + edge * focus * np.array([.10, .14, .17]) * .5
    img += river * np.array([.035, .075, .11]) * vig * (.5 + inb * .6)
    f = D / 2; line = np.sqrt(gaussian_filter(f, .45)); wide = np.sqrt(gaussian_filter(np.where(f > 5, f, 0), 1.5)); glow = gaussian_filter(f, 7)
    w = up(line)[..., None] * .13 * np.array([.45, .85, 1.25]) + up(wide)[..., None] * .13 * np.array([.55, .9, 1.2]) + np.minimum(up(glow), 6)[..., None] * .045 * np.array([.15, .5, 1.])
    img += (1 - np.exp(-w)) * 1.15; img += up(gaussian_filter(F, .7))[..., None] * np.array([.42, .52, .62]) * .55
    img = np.clip(img, 0, None)**(1 / 1.7)
    px, py = (fx - X0) * S, (fy - Y0) * S; a = ease(t, 9.0, 10); m = Image.new('L', (W, H)); ImageDraw.Draw(m).ellipse((px - 20, py - 20, px + 20, py + 20), outline=255, width=3); k = (np.asarray(m, 'f4') / 255)[..., None] * a; img = img * (1 - k) + np.array([.97, .87, .62]) * k
    word(img, 'Furt der Römer', px + 34, py - 34, 36, a, (1, .93, .74), 'Marcellus.ttf'); word(img, 'Ort angenommen, bei Rivergaro', px + 34, py + 8, 25, a * .9)
    v = ease(t, .3, 1.3); word(img, 'Trebia', 70, 58, 58, v, font='Marcellus.ttf'); word(img, 'Dezember 218 v. Chr.', 72, 128, 30, v * .9)
    c = h % 24; when = 'Abend' if h < 22 else 'Nacht' if h < 30.5 else 'Morgen'; word(img, f'{when}, {int(c)} Uhr', 70, 940, 56, v, font='Marcellus.ttf'); word(img, 'Regen in den Bergen (angenommen: 20 bis 4 Uhr)', 72, 1012, 27, ease(t, 1.6, 2.4) * (1 - ease(h, 28, 29)) * .9)
    # the ford: how high the water stands on a man
    p = ease(t, 9.6, 11)
    if p > 0:
        bx0, by0, bw, bh = 1420, 440, 430, 520; box = img[by0:by0 + bh, bx0:bx0 + bw]; box[:] = box * (1 - .72 * p) + np.array([.035, .05, .065]) * .72 * p
        s2 = 3; M = Image.new('L', (bw * s2, bh * s2)); d = ImageDraw.Draw(M); PX = 190; foot = 440; X = 118; e = lambda x, y, r: d.ellipse([(x - r) * s2, (y - r) * s2, (x + r) * s2, (y + r) * s2], fill=255); Y = lambda mtr: foot - mtr * PX
        def limb(x0, y0, x1, y1, r):
            d.line([x0 * s2, y0 * s2, x1 * s2, y1 * s2], fill=255, width=int(2 * r * s2)); e(x0, y0, r); e(x1, y1, r)
        e(X, Y(1.545), 19); limb(X, Y(1.46), X, Y(1.34), 9); d.polygon([(a * s2, b * s2) for a, b in ((X - 40, Y(1.36)), (X + 40, Y(1.36)), (X + 27, Y(.80)), (X - 27, Y(.80)))], fill=255); limb(X - 34, Y(1.31), X + 34, Y(1.31), 10)
        limb(X - 38, Y(1.28), X - 52, Y(.84), 8); limb(X + 38, Y(1.28), X + 52, Y(.84), 8); limb(X - 15, Y(.80), X - 17, Y(.05), 12); limb(X + 15, Y(.80), X + 17, Y(.05), 12)
        man = np.asarray(M.resize((bw, bh), Image.LANCZOS), 'f4')[..., None] / 255 * p; box[:] = box * (1 - man) + np.array([.80, .74, .62]) * man
        dep = float(np.interp(h, hh, depth)); wy = Y(dep) + 2.2 * np.sin(np.arange(bw) / 17 + t * 3) + 1.4 * np.sin(np.arange(bw) / 7 - t * 4); r = np.arange(bh)[:, None]; wat = np.clip(r - wy[None], 0, 1) * (r < foot + 6); wat[:, :14] = 0; wat[:, 222:] = 0
        k = wat[..., None] * .62 * p; box[:] = box * (1 - k) + np.array([.10, .36, .56]) * k; ln = (np.exp(-((r - wy[None]) / 1.6)**2) * (np.arange(bw) >= 14) * (np.arange(bw) < 222))[..., None] * p; box[:] = box * (1 - ln) + np.array([.62, .88, 1.]) * ln
        gx0, gx1, gy1, gH = 250, 408, foot, 1.32 * PX; G = np.zeros((bh, bw), 'f4'); xs = np.arange(gx0, gx1); hs = np.interp(xs, [gx0, gx1], [20, 34.2]); ys = gy1 - np.interp(hs, hh, dis) * gH * .78 - 4
        for x, y1, h1 in zip(xs, ys, hs):
            if h1 <= h: box[int(y1):gy1, x] = box[int(y1):gy1, x] * (1 - .5 * p) + np.array([.16, .48, .72]) * .5 * p; box[int(y1) - 2:int(y1) + 2, x] = box[int(y1) - 2:int(y1) + 2, x] * (1 - p) + np.array([.62, .88, 1.]) * p
        word(img, 'Wasser an der Furt', bx0 + 18, by0 + 14, 32, p, font='Marcellus.ttf'); word(img, 'Schema, gerechnet', bx0 + 18, by0 + 54, 24, p * .85); word(img, '20 Uhr', bx0 + gx0, by0 + foot + 8, 23, p); word(img, '10 Uhr', bx0 + gx1, by0 + foot + 8, 23, p, anchor='r')
    img += np.random.default_rng(int(t * 30)).normal(0, .004, (H, W, 1)); return np.clip(img, 0, 1) * ease(t, 0, 1) * (1 - ease(t, 27.2, 28))
film(frame, sys.argv[3], 28, sys.argv[2])
