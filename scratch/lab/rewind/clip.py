"""The war runs backwards, then forwards again seen from Spain.  clip.py BASE.npz WEST.json PORTRAITS SOUND.wav OUT.mp4 [--at 1,2]"""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../west')); from map import *
from PIL import Image; from functools import lru_cache
SECS = 47.; base, land = load(sys.argv[1]); D = json.load(open(sys.argv[2])); FACE = sys.argv[3]; Y = D['years']
grey = base.mean(-1, keepdims=True); ground = base * .45 + grey * .55 * np.array([1.0, .97, .88], 'f4'); SEA = 1 - land[..., None]
SIDE = {'rome': np.array([1.55, .52, .42]), 'carthage': np.array([.42, 1.22, .62]), 'saguntum': np.array([1.1, .6, 1.4])}; DOT = {'rome': (.86, .20, .14), 'carthage': (.16, .56, .30), 'saguntum': (.55, .3, .75)}
# --- time: s = years since the start of 218.  Every event of a year gets its place in that year in story order.
ev = [e for e in D['events'] if e['year'] >= 211 and e['at']]; by = {}
for e in ev: by.setdefault(e['year'], []).append(e)
for y, l in by.items():
    for j, e in enumerate(l): e['s'] = 218 - y + (j + .5) / len(l)
st = [(e['s'], e['at']) for e in ev if e['hannibal']]; st = [q for j, q in enumerate(st) if j == 0 or q[1] != st[j - 1][1]]; way = spline([q[1] for q in st]); ws = np.interp(np.arange(len(way)) / 24, range(len(st)), [q[0] for q in st]); ws[0] = 0
PUB = [ll(4.84, 43.25), ll(7.6, 43.2), ll(10.2, 43.65), ll(10.4, 44.5), ll(9.2, 45.05), ll(9.5, 44.95)]; pub = spline(PUB); ps = np.linspace(.12, .85, len(pub))
SEAWAY = [ll(9.8, 44.0), ll(6.5, 42.6), ll(3.6, 41.5), ll(1.25, 41.1)]; sw = spline(SEAWAY); ss = np.linspace(1.45, 1.95, len(sw))
GN = [ll(4.84, 43.25), ll(3.4, 42.3), ll(1.25, 41.1), ll(.75, 40.75), ll(-.25, 39.68), ll(-1.6, 38.9), ll(-3.3, 38.2)]; gn = spline(GN); gs = np.interp(np.arange(len(gn)) / 24, range(7), [.12, .35, .6, 1.3, 4.2, 6.3, 7.35])
REW, FWD = (6.6, 16.2), [(27.2, .0), (28.6, 1.), (31.2, 1.9), (31.6, 2.05), (33.7, 3.6), (34.2, 4.05), (36.3, 4.9), (36.8, 5.05), (39., 5.9), (39.4, 7.02), (41.6, 7.7)]
def year(t):
    if t < REW[0]: return 7.85
    if t < REW[1]: u = (t - REW[0]) / (REW[1] - REW[0]); return 7.85 * (1 - (u * u * (3 - 2 * u) * .6 + u * .4))
    if t < 21.5: return 0.
    return float(np.interp(t, [21.5, 26.6, *[q[0] for q in FWD[1:]]], [0, .85, *[q[1] for q in FWD[1:]]]))
@lru_cache(400)
def mask(i): m = np.zeros((H, W), 'u1'); cv2.fillPoly(m, [np.round(np.array(json.loads(i)) * 16).astype(np.int32)], 255, cv2.LINE_AA, 4); return m.astype('f4') / 255
ring = {a['id']: json.dumps(a['ring']) for y in Y.values() for a in y['areas']}; order = list(ring); chg = {k: .2 + .6 * ((hash_ := sum(map(ord, k))) % 7) / 7 for k in ring}
def holder(k, s):
    y = 218 - int(s) if s - int(s) >= chg[k] else 218 - int(s) + 1
    return next((a['side'] for a in Y[str(int(np.clip(y, 201, 218)))]['areas'] if a['id'] == k), None)
@lru_cache(64)
def tint(state):
    c = np.ones((H, W, 3), 'f4'); edge = np.zeros((H, W), 'f4')
    for k, h in state:
        if h is None: continue
        m = mask(ring[k]); inner = cv2.GaussianBlur(m, (0, 0), 9); rim = np.clip(m * (1 - inner) * 2, 0, 1); a = (m * (.42 + .5 * rim))[..., None]; c = c * (1 - a) + SIDE[h].astype('f4') * a; edge = np.maximum(edge * (1 - m * .8), rim)
    return cv2.resize(np.dstack([c, edge]), (W * 2, H * 2), interpolation=cv2.INTER_LINEAR)
def lookup(s): return tint(tuple((k, holder(k, s)) for k in order))
@lru_cache(8)
def face(n, size):
    im = Image.open(f'{FACE}/{n}').convert('RGB'); a = im.size[0]; im = im.crop((0, 0, a, a)).resize((size, size), Image.LANCZOS); return (np.asarray(im, 'f4') / 255)**1.0
def token(img, n, p, size, a=1.):
    if a <= .01: return
    f = face(n, size); x, y = int(p[0] - size / 2), int(p[1] - size - 14); x0, y0, x1, y1 = max(x, 0), max(y, 0), min(x + size, W), min(y + size, H)
    if x1 <= x0 or y1 <= y0: return
    sx, sy = min(x + 8, W - 2), min(y + 10, H - 2); s = img[max(sy, 0):sy + size, max(sx, 0):sx + size]; s *= 1 - .45 * a; q = img[y0:y1, x0:x1]; q[:] = q * (1 - a) + f[y0 - y:y1 - y, x0 - x:x1 - x] * a
    line(img, np.array([[p[0], p[1] - 14], [p[0], p[1]]]), (.8, .62, .3), 3, a)
KEYS = [(0, 700, 520, 1.42), (6.2, 760, 520, 1.36), (9.4, 1160, 480, 1.18), (13.2, 1200, 420, 1.3), (17.2, 1080, 330, 1.95), (21.5, 1060, 340, 1.8), (27.2, 960, 540, 1.0), (47, 960, 540, 1.0)]
PAIR = [(28.7, 31.3, '217', 'Seesieg am Ebro', 'Trasimenischer See', (.75, 40.75), (12.1, 43.21)), (31.4, 33.9, '216', 'Hasdrubal kommt nicht durch', 'Cannae', (.45, 40.7), (16.13, 41.3)), (34., 36.5, '214', 'Sagunt ist wieder frei', 'Belagerung von Syrakus', (-.25, 39.68), (15.29, 37.07)), (36.6, 39.1, '213', 'Rom gewinnt König Syphax', 'Tarent fällt', (-1.4, 35.25), (17.23, 40.47)), (39.2, 45.6, '211', 'Beide Scipionen fallen', 'Hannibal vor Rom', (-3.3, 38.2), (12.48, 41.89))]
def path(img, c, p, ps_, s, col, w):
    n = int(np.searchsorted(ps_, s)); 
    if n < 2: return
    q = c.pts(p[:n]); line(img, q, (.03, .03, .02), w + 3, .45, 3); line(img, q, col, w, .95)
def at(p, ps_, s): return np.array([np.interp(s, ps_, p[:, 0]), np.interp(s, ps_, p[:, 1])])
def frame(t):
    s = year(t); c = move(KEYS, t); T = c.cut(lookup(s)); g = c.cut(ground); sea = c.cut(SEA); tin = T[..., :3]; img = g * (tin * (1 - sea[..., None]) + sea[..., None]) * 1.0
    f = ease(t, 26.4, 27.8)                                                # the second time Spain is lit and Italy lies in dusk
    if f: xx = np.arange(W)[None, :, None]; dusk = np.clip((xx - 860) / 420, 0, 1); img = img * (1 + f * (.12 * (1 - dusk) - .42 * dusk))
    ink = np.zeros((H, W, 3), 'f4'); back = REW[0] <= t < REW[1]; dt = [abs(e['s'] - s) for e in ev]
    for e, d in zip(ev, dt):
        if (REW[0] < t < 16.2 or 21.5 < t < 41.7) and d < .16:
            q = c.pts([e['at']]); k = (1 - d / .16); img += g * glow(q, np.array([[1., .62, .25]]) * 2.2 * k, 34 * c.k); splat(ink, q[:, 0], q[:, 1], np.array([[1., .8, .5]]) * k, 3.2)
    img = tone(img * np.array([1.0, .92, .80]) * .80); img += ink * .8
    ys = str(int(np.clip(218 - int(s), 211, 218)))
    for q in Y[ys]['cities']:
        x, y = c.pts([q['at']])[0]
        if 0 < x < W and 0 < y < H and q['side'] in DOT: cv2.circle(img, (int(x), int(y)), 8, (.05, .05, .04), -1, cv2.LINE_AA); cv2.circle(img, (int(x), int(y)), 6, DOT[q['side']], -1, cv2.LINE_AA)
    path(img, c, way[ws < 2.12], ws[ws < 2.12], s, (.30, .74, .42), 5)
    if s > 2.12: k = (ws > 2.08) & (ws <= s) & (ws > s - 1.0); line(img, c.pts(way[k]), (.30, .74, .42), 4, .6) if k.sum() > 1 else None
    if t > 17.6: v = s if t >= 21.5 else 0; path(img, c, pub, ps, v, (.90, .28, .20), 5); path(img, c, gn, gs, s, (.90, .28, .20), 5); path(img, c, sw, ss, s, (.90, .28, .20), 5)
    else: path(img, c, gn, gs, s, (.90, .28, .20), 5); path(img, c, pub, ps, s, (.90, .28, .20), 5); path(img, c, sw, ss, s, (.90, .28, .20), 5)
    end = 1 - ease(t, 42.2, 43.4); early = 1 - .9 * (1 - ease(t, 6.2, 7)) ; dead = end if t > 30 else (1 if t > 6.2 else 1 - ease(t, 1.6, 3.2) * (1 - ease(t, 5.4, 6.6))); size = 92
    token(img, 'hannibal-far.jpg', c.pts([at(way, ws, max(s, 0))])[0], size)
    pp = at(pub, ps, s) if s < 1.45 else at(sw, ss, s) if s < 1.95 else at(gn, gs, s) + np.array([44, 34]) * ease(s, 1.95, 2.3); g_ = at(gn, gs, s)
    if s < .5: pp = pp + np.array([26, 4]) * (1 - ease(s, .12, .3)) ; g_ = g_ - np.array([26, -4]) * (1 - ease(s, .12, .3))
    token(img, 'gnaeus-scipio-banner.webp', c.pts([g_])[0], size, dead); token(img, 'publius-scipio-far.jpg', c.pts([pp])[0], size, dead)
    big = str(218 - int(min(s, 7))); word(img, big, 84, 40, 130, ease(t, .5, 1.3) * (1 - ease(t, 45.6, 46.4)), font='Marcellus.ttf'); word(img, 'v. Chr.', 92, 186, 34, ease(t, .5, 1.3) * (1 - ease(t, 45.6, 46.4)))
    if back: word(img, 'zurück', 92, 230, 34, .8 * ease(t, 6.6, 7.2) * (1 - ease(t, 15.4, 16.2)), (1., .78, .42))
    for a, b, y, l, r, pl, pr in PAIR:
        v = ease(t, a, a + .5) * (1 - ease(t, b - .4, b)); 
        if v < .01: continue
        for tx, p, X, an in ((l, pl, 90, 'l'), (r, pr, W - 90, 'r')): word(img, tx, X, 872, 54 if an == 'l' else 44, v, (.96, .90, .78) if an == 'l' else (.80, .76, .68), 'Marcellus.ttf', an); q = c.pts([ll(*p)])[0]; R = 26 + 22 * ((t - a) % 1.3) / 1.3; cv2.circle(img, (int(q[0]), int(q[1])), int(R), (1., .86, .55), 2, cv2.LINE_AA) if v > .5 else None
        word(img, 'Afrika' if y == '213' else 'Spanien', 92, 836, 28, v * .85, (1., .78, .42)); word(img, 'Sizilien' if y == '214' else 'Italien', W - 92, 836, 28, v * .85, (1., .78, .42), anchor='r')
    return np.clip(img, 0, 1) * ease(t, .1, .8) * (1 - ease(t, 46.1, 46.9))
if __name__ == '__main__': film(frame, sys.argv[5], SECS, sys.argv[4])
