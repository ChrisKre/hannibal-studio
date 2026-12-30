"""Put out the witnesses.  clip.py BASE.npz WEST.json SOUND.wav OUT.mp4 [--at 1,2]"""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../west')); from map import *
SECS = 46.; base, land = load(sys.argv[1]); D = json.load(open(sys.argv[2])); ev = [e for e in D['events'] if e['by']]; rng = np.random.default_rng(218); N = len(ev)
# Lands without a spot of their own get a wide scatter round a middle (a drawing, no claim); events without any place only stand in the row of years.
WIDE = {'spain': (-2.2, 39.2, 95), 'sicily': (14.2, 37.45, 26), 'africa': (9.6, 36.5, 26), 'sardinia': (9.1, 40., 20), 'baecula': (-3.5, 38.05, 8), 'ilipa': (-5.9, 37.5, 8), 'zama': (9.2, 36.05, 8)}
on = []; P = np.zeros((N, 2)); seen = {}
for i, e in enumerate(ev):
    w = WIDE.get(e.get('place'))
    if w: P[i] = np.array(ll(w[0], w[1])) + rng.normal(0, w[2] / 2, 2); on.append(True)
    elif e['at']: k = seen[e['place']] = seen.get(e['place'], -1) + 1; a = k * 2.4; P[i] = np.array(e['at']) + 3.1 * np.sqrt(k) * np.array([np.cos(a), np.sin(a)]); on.append(True)
    else: on.append(False)
on = np.array(on); L = np.array(['livy' in e['by'] for e in ev]); G = np.array(['polybius' in e['by'] for e in ev]); O = np.array([bool(set(e['by']) & {'appian', 'strabo'}) for e in ev])
TL, TP, TO = (10.2, 13.4), (18.0, 20.6), (21.6, 22.0); r = rng.uniform(0, 1, N); off = np.where(~G & ~O, TL[0] + r * (TL[1] - TL[0]), np.where(~O, TP[0] + r * (TP[1] - TP[0]), TO[0] + r * .4)); up = .7 + (218 - np.array([e['year'] for e in ev])) / 17 * 3.6 + r * .5
yr = np.array([e['year'] for e in ev]); row = np.zeros((N, 2)); cnt = {}
for i in np.argsort(~(G & L), kind='stable'): k = cnt[yr[i]] = cnt.get(yr[i], -1) + 1; row[i] = (300 + (218 - yr[i]) * 80 + (k % 6) * 9.5 - 24, 1018 - (k // 6) * 9.5)
warm = np.array([1., .56, .20]); gold = np.array([1., .74, .36]); cape = np.array(ll(17.205, 39.025)); grave = np.array(ll(11.80, 42.25)); ph = rng.uniform(0, 6.3, N)
goal = [(np.array(ll(-1., 38.3)), 'Heer in Spanien'), (np.array(ll(9.8, 36.6)), 'Heer in Afrika'), (np.array(ll(8.4, 45.1)), '26.000 Mann nach den Alpen')]
KEYS = [(0, 960, 540, 1.0), (23.5, 960, 540, 1.0), (28, 1200, 480, 1.12), (36.2, 1200, 480, 1.12), (40.5, 1500, 520, 1.85), (46, 1510, 516, 1.93)]
def arc(a, b): m = (a + b) / 2 + np.array([(b - a)[1], -(b - a)[0]]) * .16 * (1 if (b - a)[0] < 0 else -1); u = np.linspace(0, 1, 60)[:, None]; return a * (1 - u)**2 + 2 * m * u * (1 - u) + b * u * u
def frame(t):
    c = move(KEYS, t); g = c.cut(base); a = np.clip((t - up) / .5, 0, 1) * np.where(t < off, 1, np.exp(-np.clip(t - off, 0, None) / .22)) * (1 + .1 * np.sin(t * 5 + ph)); fl = np.exp(-((t - off) / .08)**2) * (t < off + .3)
    i = on & (a > .01); q = c.pts(P[i]); col = warm * a[i, None]; img = g * (.030 * np.array([.7, .9, 1.35]) * (1 - .78 * ease(t, 20.5, 22.6)) + .008)
    if i.any(): img += g * (glow(q, col * .34, 26 * c.k) + glow(q, col * .055, 95 * c.k))
    ink = np.zeros((H, W, 3), 'f4')
    def lamp(p, s, k, size=1.):
        if s <= .003: return
        nonlocal img; f = s * (1 + .05 * np.sin(t * 6) + .03 * np.sin(t * 13.3)); u = c.pts([p]); img = img + g * (glow(u, gold[None] * f * k, 60 * c.k) + glow(u, gold[None] * f * k * .22, 190 * c.k)); splat(ink, u[:, 0], u[:, 1], gold[None] * 1.7 * f, 4.2 * size); splat(ink, u[:, 0], u[:, 1], np.ones((1, 3)) * f, 1.8 * size)
    lamp(cape, ease(t, 25.4, 26.6), 1.15); lamp(grave, ease(t, 38., 39.4), .75, .9)
    for j, (b, _) in enumerate(goal):
        s = ease(t, 27.4 + j * .5, 28.8 + j * .5); lamp(b, s * .55 * (1 - .45 * ease(t, 38, 40)), .75, .7)
        if s > .01: A = c.pts(arc(cape, b))[:max(2, int(60 * s))]; line(img, A, gold * .42, 2, .75 * (1 - ease(t, 37, 38.4)), 5)
    if i.any(): splat(ink, q[:, 0], q[:, 1], (warm * a[i, None] + np.array([1, .9, .8]) * fl[i, None] * .8) * .95, 1.9)
    e = ease(t, .6, 1.4) * (1 - ease(t, 23.2, 24.4)); R = a > .004
    if e > .01 and R.any(): splat(ink, row[R, 0], row[R, 1], warm * a[R, None] * e * .75, 1.8)
    img = tone(img + ink)
    n = int(((t > up) & (t < off)).sum()); v = ease(t, 1, 2) * (1 - ease(t, 23.4, 24.4)); word(img, str(n), 70, 52, 92, v, font='Marcellus.ttf'); word(img, 'Ereignisse, 218 bis 201 v. Chr.' , 74, 160, 30, v * .9)
    for y in (218, 216, 211, 206, 201): word(img, str(y), 300 + (218 - y) * 80, 1034, 24, e * .75, anchor='m')
    for s, a0, a1, T in [('ohne Livius', 10., 23.4, 0), ('ohne Polybius', 17.8, 23.4, 1), ('ohne Appian und Strabon', 21.2, 23.4, 2)]: word(img, s, W - 70, 62 + 58 * T, 44, ease(t, a0, a0 + .6) * (1 - ease(t, a1, a1 + 1)), gold, 'Marcellus.ttf', 'r')
    word(img, 'gezählt in unserer Sammlung', 74, 200, 25, ease(t, 10.4, 11) * (1 - ease(t, 23.4, 24.4)) * .75)
    x, y = c.pts([cape])[0]; f = ease(t, 26.2, 27.2) * (1 - ease(t, 37.2, 38.2)); word(img, 'Kap Lacinium', x - 26, y - 64, 38, f, font='Marcellus.ttf', anchor='r'); word(img, 'Hannibals Bronzetafel, verloren', x - 26, y - 20, 25, f * .9, anchor='r')
    for j, (b, s) in enumerate(goal): X, Y = c.pts([b])[0]; word(img, s, X, Y + 18, 27, ease(t, 28.6 + j * .5, 29.4 + j * .5) * (1 - ease(t, 36.6, 37.6)), anchor='m')
    x, y = c.pts([grave])[0]; f = ease(t, 39.2, 40.2) * (1 - ease(t, 44.8, 45.6)); word(img, 'Tarquinia', x - 26, y - 52, 38, f, font='Marcellus.ttf', anchor='r'); word(img, 'Felsnas Larth, 106 Jahre alt', x - 26, y - 8, 27, f * .9, anchor='r'); word(img, 'hanipaluscle', x + 34, y - 46, 62, ease(t, 41.2, 42.4) * (1 - ease(t, 44.8, 45.6)), gold, 'Marcellus.ttf')
    img += np.random.default_rng(int(t * 30)).normal(0, .003, (H, W, 1)); return np.clip(img, 0, 1) * ease(t, .1, .9) * (1 - ease(t, 45, 45.9))
if __name__ == '__main__': print(N, on.sum(), 'placed;', (~(~G & ~O)).sum(), 'without Livy only;', O.sum()); film(frame, sys.argv[4], SECS, sys.argv[3])
