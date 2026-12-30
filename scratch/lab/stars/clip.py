"""The star that dates the pass.  clip.py LAND.npz hyg.csv VOICE.wav OUT.mp4 [--at 1,2]"""
import sys, os; sys.dont_write_bytecode = True; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from sky import *; from film import *
L = np.load(sys.argv[1]); land, alpha, fires = L['land'], L['alpha'][..., None], L['fires'][::2]
LAT, LON, AZ0, DEG, TOP = 45.1682, 6.9231, 236., 70 / 1920, 33.5
v, mag, ci, hip = stars(sys.argv[2]); PL = [17702, 17847, 17499, 17573, 17608, 17531, 17851, 17579, 17588]; pl = np.isin(hip, PL); alc = hip == 17702
t0 = np.clip((ci + .3) / 1.9, 0, 1)[:, None]; tint = np.where(t0 < .4, np.array([.72, .84, 1.]) * (1 - t0 / .4) + np.array([1, .98, .95]) * t0 / .4, np.array([1, .98, .95]) * (1 - (t0 - .4) / .6) + np.array([1, .72, .45]) * (t0 - .4) / .6)
flux = 10**(-.4 * mag); rng = np.random.default_rng(1); ph = rng.uniform(0, 6.28, len(mag)); fp = rng.uniform(0, 6.28, (len(fires), 3))
def hour_at(day, alt):                               # the hour before sunrise when the sun stands at alt
    j0 = jd(-217, 10, 1, 0, LON) + day; h = np.linspace(1, 7.6, 34); s = np.array([altaz(sun(j0 + x / 24), j0 + x / 24, LAT, LON)[0][0] for x in h]); return float(np.interp(alt, s, h))
DAWN = [hour_at(d, -10) for d in range(0, 44)]
SET_M, SET_F = 14., 39.                              # 15 October, 9 November (when.py)
def when(t):
    if t < 12.5: return 0., DAWN[0] - 2.7 * (1 - ease(t, -1.5, 12.3))
    day = SET_M * ease(t, 13.2, 20.5) + (SET_F - SET_M) * ease(t, 23.4, 27.2); return day, float(np.interp(day, range(44), DAWN))
def place(vec, day, h, top):
    n = np.floor(day); j = jd(-217, 10, 1, h + (day - n) * .0657098, LON) + n;     # between two mornings the sky glides its four minutes
    a, z = altaz((precession(j) @ vec.T).T, j, LAT, LON); return (z - AZ0) / DEG, (top - a) / DEG, a, altaz(sun(j), j, LAT, LON)[0][0]
trail = [place(v[alc], d, DAWN[d], TOP)[:2] for d in range(0, 40)]
def follow(t):                                        # the view sinks with the stars until the mountain stands still
    f = lambda u: np.logaddexp(0, (place(v[alc], *when(u), TOP)[2][0] + 8.5 - TOP) / 1.5) * 1.5
    return TOP + (float(f(t)) if t < 21 else 0) * (1 - ease(t, 17.5, 20.5))
def frame(t):
    day, h = when(t); top = follow(t); dy = int(round((top - TOP) / DEG)); x, y, a, sa = place(v, day, h, top)
    dawn = np.clip((sa + 24) / 14, 0, 1); al = np.clip((top - np.arange(H) * DEG) / 50, 0, 1)[:, None, None]
    img = np.ones((H, W, 3), 'f4') * ((1 - al) * (np.array([.006, .014, .032]) * (1 - dawn) + np.array([.019, .050, .108]) * dawn) + al * (np.array([.0022, .0045, .013]) * (1 - dawn) + np.array([.0045, .013, .040]) * dawn))
    ok = (x > -20) & (x < W + 20) & (y > -20) & (y < H + 20); tw = 1 + .12 * np.sin(t * 5 + ph)
    b = (flux * 10**(-.4 * .22 / np.maximum(np.sin(R(np.maximum(a, 2))), .05)) * tw * (1 - .55 * dawn))
    S = np.zeros_like(img); f = ok & ~pl; splat(S, x[f], y[f], tint[f] * np.minimum(b[f, None]**.60 * 3.0, 4), 1.05); g = f & (mag < 2.4); splat(S, x[g], y[g], tint[g] * b[g, None]**.6 * .13, 6)
    hot = ease(t, 5.6, 6.8); p = ok & pl; splat(S, x[p], y[p], np.array([.8, .9, 1.]) * (b[p, None]**.6 * (3.6 + 4 * hot)), 1.35); splat(S, x[p], y[p], np.array([.5, .72, 1.]) * (b[p, None]**.6 * (.05 + .13 * hot)), 9)
    img += S; see = ease(t, 22.2, 23.6)
    A = np.zeros((H, W, 1), 'f4'); G = np.zeros((H, W, 3), 'f4')
    if dy < H: A[dy:] = alpha[:H - dy]; G[dy:] = land[:H - dy]
    G *= .17 + .30 * dawn; F0 = np.zeros_like(img); fl = .75 + .25 * np.sin(t * np.array([7.1, 11.3, 17.9]) + fp).mean(1); near = np.clip(300 / fires[:, 2], .35, 1.8)
    warm = np.array([1., .46, .13]) * (fl * near)[:, None]; fy = fires[:, 1] + dy; splat(F0, fires[:, 0], fy, warm * 1.5, 1.15); splat(F0, fires[:, 0], fy, warm * .05, 7); splat(F0, fires[:, 0], fy + 3, warm * .012, 20)
    keep = 1 - .80 * see; img = img * (1 - A * keep) + G * A * keep + F0 * (1 - .6 * see)
    if see > 0:                                      # the outline of the mountain stays
        e = np.clip(np.abs(A[..., 0] - np.roll(A[..., 0], 2, 0)), 0, 1); e[:3] = 0; img += e[..., None] * see * np.array([.11, .17, .25])
    img = np.clip(img, 0, None)**(1 / 2.2) + np.random.default_rng(int(t * 30)).normal(0, .0035, (H, W, 1)).astype('f4'); X, Y = float(x[alc][0]), float(y[alc][0])
    for d, (px, py) in enumerate(trail):           # one point a morning
        if d <= day and t > 12.8 and not (d > SET_M and see < .5): splat(img, np.r_[px], np.r_[py] + dy, np.array([[.55, .75, 1.]]) * .55 * ease(t, 12.8, 14), 1.7)
    if t > 5.6 and Y > -30:
        ink = ImageDraw.Draw(m := Image.new('L', (W, H))); r = 34 + 60 * (1 - hot); gone = 1 - ease(t, 19.8, 20.6) * (1 - see); ink.ellipse((X - r, Y - r, X + r, Y + r), outline=255, width=2); k = (np.asarray(m, 'f4') / 255)[..., None] * hot * (.25 + .75 * gone); img = img * (1 - k) + np.array([.95, .86, .62]) * k
        word(img, 'Plejaden', X + 46, Y - 24 + 40 * ease(t, 25.8, 26.6), 38, hot * (.0 + 1. * gone), (.97, .89, .68), 'Marcellus.ttf')
    if see > 0:
        y0 = int(TOP / DEG); img[y0:y0 + 2, 700:1880] = img[y0:y0 + 2, 700:1880] * (1 - .6 * see) + np.array([.95, .86, .62]) * .6 * see; word(img, 'Horizont über flachem Land', 712, y0 + 8, 28, see, (.95, .86, .62))
    vis = ease(t, .3, 1.2); word(img, 'Blick vom Col Clapier nach Westen', 70, 60, 34, vis, font='Marcellus.ttf'); word(img, 'eine mögliche Route, 218 v. Chr.', 70, 104, 27, vis * .85)
    n = int(round(day)); dt = f'{n + 1}. Oktober' if n < 31 else f'{n - 30}. November'; word(img, dt, 70, 905, 76, ease(t, 11.6, 12.6), font='Marcellus.ttf')
    if t < 12.6: hh, mm = int(h), int(h % 1 * 60 // 10 * 10); word(img, f'Nacht, {hh}:{mm:02d} Uhr', 70, 925, 46, vis * (1 - ease(t, 11, 11.6)), font='Marcellus.ttf')
    word(img, 'jeden Morgen in der Dämmerung', 74, 1000, 30, ease(t, 11.6, 12.6) * .9)
    q = ease(t, 20.8, 21.6); mx, my = trail[14]; word(img, 'Mitte Oktober', float(mx[0]) - 52, float(my[0]) + dy - 54, 38, q, (1, .93, .74), 'Marcellus.ttf', 'r')
    q = ease(t, 26.6, 27.4); mx, my = trail[39]; word(img, 'Anfang November', float(mx[0]) - 50, float(my[0]) - 56, 38, q, (1, .93, .74), 'Marcellus.ttf', 'r')
    return np.clip(img, 0, 1) * ease(t, 0, 1.) * (1 - ease(t, 32.2, 33))
film(frame, sys.argv[4], 33, sys.argv[3])
