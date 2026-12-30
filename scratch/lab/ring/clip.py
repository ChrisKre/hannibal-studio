"""The ring at Cannae: 48,200 men, each drawn, each with his shadow, until the sun is low and one is left.
clip.py VOICE.wav OUT.mp4 [--at 1,2]"""
import sys, os; sys.dont_write_bytecode = True; here = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(here, '..'), os.path.join(here, '../stars'), here]
from men3d import *; from film import *; import sky; from scipy.ndimage import gaussian_filter, zoom
N, HOURS, START, SECS = 48200, 6., 12.6, 49.; RATE = N / HOURS / 3600; rng = np.random.default_rng(216)
form = lambda a: 1 + .07 * np.sin(2 * a + .6) + .045 * np.sin(3 * a + 1) + .03 * np.sin(5 * a + 2.2)
k = np.arange(N) + .5; r = np.sqrt(k / np.pi); a = k * 2.399963; x, y = r * np.cos(a) * form(a) + rng.normal(0, .30, N), r * np.sin(a) * form(a) + rng.normal(0, .30, N); x[0] = y[0] = 0; near = np.hypot(x, y); push = near < 5; push[0] = False; x[push] *= (2.0 + near[push] * .6) / near[push]; y[push] *= (2.0 + near[push] * .6) / near[push]
u, v = x * math.cos(2.88) + y * math.sin(2.88), y * math.cos(2.88) - x * math.sin(2.88); lane = (u > 1) & (u < 15) & (np.abs(v) < 1.7); v[lane] = np.sign(v[lane]) * (1.7 + .6 * np.abs(v[lane])); side_x, side_y = np.where(lane, u * math.cos(2.88) - v * math.sin(2.88) - x, 0), np.where(lane, u * math.sin(2.88) + v * math.cos(2.88) - y, 0)   # a lane for the last sun
R0 = math.sqrt(N / np.pi); th = np.arctan2(y, x); q = np.hypot(x, y) / form(th); q += np.where(q > 12, rng.gumbel(0, 2.2, N), 0) * np.clip(q / 60, .25, 1); q[0] = -9; rank = np.argsort(np.argsort(-q))
T0, T1, T2, T3 = 12., 20.5, 37., 40.                 # real pace, then faster, one man left, he falls
def dead(t):
    if t < T0: return 0.
    if t < T1: return RATE * (t - T0)
    if t < T2: u = (t - T1) / (T2 - T1); s = 1 - (1 - u)**1.75; w = min(1, u / .12); return min(RATE * (T1 - T0) + (N - 1 - RATE * (T1 - T0)) * s * (.25 + .75 * w * w * (3 - 2 * w)), N - 1)
    return N - 1. if t < T3 else float(N)
ts = np.linspace(T0, T2, 9000); ds = np.maximum.accumulate(np.array([dead(v) for v in ts])); die = np.interp(rank + .5, ds, ts); die[0] = T3
def hour(t): return START + dead(min(t, T2)) / RATE / 3600 + .75 * ease(t, T3 + .6, SECS - .5)
yaw = th + rng.normal(0, .5, N); inner = np.hypot(x, y) < 30; yaw[inner] = rng.uniform(-np.pi, np.pi, inner.sum()); yaw[0] = -1.15; fdir = th + np.pi + rng.normal(0, 1.1, N); fdir[0] = -.35
hue = rng.normal(1, .10, (N, 1)) * np.array([1, 1, 1]) * (1 + rng.normal(0, .05, (N, 3)))
# the men around them: the same ground each, so the ring thickens as it closes
M = 17000; ea = np.sort(rng.uniform(-np.pi, np.pi, M)); ec = rng.uniform(0, 1, M)**1.15 * M / .78; ej = rng.normal(0, .35, (M, 2)); south = np.abs((ea + np.pi / 2 + np.pi) % (2 * np.pi) - np.pi) < .95; gaul = south & (rng.random(M) < .75)
eh = rng.normal(1, .10, (M, 1)) * (1 + rng.normal(0, .05, (M, 3))); ep = rng.uniform(0, 6.28, M); ph = rng.uniform(0, 6.28, N)
WEST = np.exp(-(((ea - np.radians(162) + np.pi) % (2 * np.pi) - np.pi) / .42)**2)          # they leave the side of the low sun open
def ring(t):
    left = max(N - dead(t), 1); b = math.sqrt(left / np.pi); o = 1 - ease(math.log10(left), 1.0, 3.2); gap = 1.5 + o * (9.5 + 52 * WEST); b = np.sqrt((b * form(ea) * 1.012 + gap)**2 + ec / np.pi); return np.stack([b * np.cos(ea), b * np.sin(ea)], 1) + ej
def view(t):
    L = lambda v: math.log(v); a0, full, end = L(11), L(330), L(19); v = a0 + (full - a0) * ease(t, 3.4, 11.6); v += (end - full) * ease(t, 24.5, 37.5); v += (L(345) - end) * ease(t, 41.8, 46.8); return math.exp(v)
fft = np.random.default_rng(9); Tn = 1024; fr = np.hypot(np.fft.fftfreq(Tn)[:, None], np.fft.fftfreq(Tn)[None]); fr[0, 0] = 1; tx = np.fft.ifft2(np.fft.fft2(fft.normal(size=(Tn, Tn))) * fr**-1.0 * (fr > 4 / Tn)).real; tx = (tx / tx.std()).astype('f4')
KS, STS = 420, 1.; kk = (np.arange(KS) - KS / 2) * STS; kx, ky = np.meshgrid(kk, -kk); sq = np.hypot(kx, ky) / form(np.arctan2(ky, kx)); stain = gaussian_filter(np.clip((R0 + 36 - sq) / 26, 0, 1) * (.72 + .28 * zoom(tx[:105, :105], 4, order=1)[:KS, :KS].clip(-1, 1)), 1.5).clip(0, 1).astype('f4')
SHAPES = {(s, f): man(s, f) for s in range(3) for f in range(3)}
def frame(t, SS=2):
    vh = view(t); w2, h2 = W * SS, H * SS; s = h2 / vh; ox, oy = w2 / 2, h2 * (.5 + .10 * (1 - ease(t, 3.4, 8)) * 1.0 + .03 * ease(t, 33, 37.5) * (1 - ease(t, 41.8, 46)))
    hr = hour(t); j = sky.jd(-215, 8, 2, hr, 16.13); el, az = sky.altaz(sky.sun(j), j, 41.306, 16.132); el, az = float(el[0]), math.radians(float(az[0])); dusk = float(np.clip((6.5 - el) / 6.5, 0, 1)); e = math.radians(max(el, 1.6))
    sd = np.array([math.sin(az) * math.cos(e), math.cos(az) * math.cos(e), math.sin(e)]); low = float(np.clip((60 - el) / 52, 0, 1))
    sunc = (np.array([2.5, 2.15, 1.65]) * (1 - low) + np.array([5.2, 2.75, 1.05]) * low) * (1 - .93 * dusk); amb = (np.array([.34, .40, .54]) * (1 - low) + np.array([.27, .31, .47]) * low) * (1 - .50 * dusk)
    su = np.array([sd[1], -sd[0], 0.]) / math.hypot(sd[0], sd[1]); sz = -sd; sv = np.cross(sz, su)
    f = 2 if s > 95 else 1 if s > 26 else 0; hx, hy = w2 / 2 / s + 3, max(oy, h2 - oy) / s / SP + 3; reach = min(1.9 / math.tan(e), 70)
    # everybody: Romans, then the others
    o = ease(t, 29.5, 34.5); p0 = np.stack([x + side_x * o, y + side_y * o], 1); c = np.clip((t - die) / (.75 if t < T1 + 1 else .55), 0, 1); fall = 1.50 * c * c * (3 - 2 * c); gone = c > 0; sw = .07 * np.sin(t * 2.1 + ph); dk = 1 - .34 * np.clip((t - die - .3) / 1.6, 0, 1); gm = np.clip((t - die - .1) / 1.2, 0, 1)[:, None]
    p1 = ring(t); p1p = ring(max(t - .05, 0)); ey = np.arctan2(-p1[:, 1], -p1[:, 0]) + .10 * np.sin(t * 3 + ep)
    sets = []
    for side, m, pos, yw, fl, fd, ti, lf in ((0, None, p0, yaw + sw * (~gone), fall, fdir, hue * dk[:, None] * (1 - gm + gm * np.array([.52, 1.15, 1.25])), .16 * fall / 1.5), (1, gaul, p1, ey, np.zeros(M), ep, eh, np.zeros(M)), (2, ~gaul, p1, ey, np.zeros(M), ep, eh, np.zeros(M))):
        d = pos[:, 0] * sd[0] + pos[:, 1] * sd[1]; ok = (np.abs(pos[:, 0]) < hx + reach) & (np.abs(pos[:, 1]) < hy + reach)
        if m is not None: ok &= m & (t < 42.2)          # the light is out: when it comes back, only the dead are there
        sets.append((side, pos[ok].astype('f8'), yw[ok], fl[ok], fd[ok], lf[ok], ti[ok].astype('f4')))
    Z = np.full((h2, w2), 1e9, 'f4'); Cb = np.zeros((h2, w2, 3), 'f4'); Nb = np.zeros((h2, w2, 3), 'f4'); O = np.zeros(3)
    ex = math.hypot(hx, hy) + 2; ss = min(s * .9, 4600 / (2 * ex)); sw_, sh_ = int(2 * ex * ss), int((2 * (ex + reach) * math.sin(e) + 5) * ss); sm = np.full((sh_, sw_), 1e9, 'f4'); sox, soy = sw_ / 2, sh_ / 2
    for side, pos, yw, fl, fd, lf, ti in sets:
        V, Nn, Cc = SHAPES[(side, f)]; draw(V, Nn, Cc, pos, yw, fl, fd, lf, ti, Z, Cb, Nb, s, ox, oy, O, False, O, O, O)
        V, Nn, Cc = SHAPES[(side, min(f, 1) if s < 200 else 2)]; draw(V, Nn, Cc, pos, yw, fl, fd, lf, ti, sm, Cb, Nb, ss, sox, soy, O, True, su, sv, sz)
    out = np.zeros((h2, w2, 3), 'f4'); light(Z, Cb, Nb, out, tx, s, ox, oy, sd, sunc, amb, sm, ss, sox, soy, su, sv, sz, stain, STS, max(.03, 1.6 / ss))
    img = out.reshape(H, SS, W, SS, 3).mean((1, 3))
    # dust over the line where they meet, moved by a light wind
    if vh > 25:
        g = 8; X, Y = np.meshgrid((np.arange(W // g + 1) * g - W / 2) * SS / s, -(np.arange(H // g + 1) * g - oy / SS) * SS / s / SP); aa = np.arctan2(Y, X); left = max(N - dead(t), 1); b = math.sqrt(left / np.pi) * form(aa) + 3; dd = np.hypot(X, Y) - b
        nzz = lambda k, vx: tx[(np.floor(Y * k + 40).astype(int)) % Tn, (np.floor(X * k - t * vx).astype(int)) % Tn]; dust = np.exp(-np.where(dd > 0, dd / 24, dd / 9)**2) * np.clip(.55 + .45 * gaussian_filter(nzz(1.1, 3.), 2.2) * 1.6, 0, 1.4); dust = zoom(gaussian_filter(dust, 1.6), g, order=1)[:H, :W, None].astype('f4') * .17 * ease(vh, 25, 140) * (1 - ease(t, 37, 41)); img = img * (1 - dust) + dust * (sunc * .062 + amb * .05)
    yy, xx = np.mgrid[0:H, 0:W]; vig = 1 - .62 * np.clip(((xx - W / 2) / (W * .62))**2 + ((yy - H / 2) / (H * .72))**2, 0, 1); img *= vig[..., None]
    spot = 1.35 + 330 * ease(t, 3.2, 11)**3; X = (xx - W / 2) * SS / s; Y = (yy * SS - oy) / s / SP + .75; far = np.hypot(X, Y); img *= (.035 + .965 * np.clip(1.5 - far / spot * .75, 0, 1)**1.5 * 1.0)[..., None] if t < 11 else 1
    if t > 36.4: on = 1 - ease(t, 40.9, 42.0); sp = 2.3 + 60 * (1 - ease(t, 36.4, 38.4))**3; m = np.clip(1.5 - np.hypot(X - .3, Y) / sp * .75, 0, 1)[..., None]**1.5; c = ease(t, 36.4, 38.4); img *= (1 - c) + c * (on * (.10 + 2.1 * m) + (1 - on) * 3.4 * ease(t, 42.2, 45.2))
    img = img * 1.30; img = np.clip(img * (2.51 * img + .03) / (img * (2.43 * img + .59) + .14), 0, 1)**(1 / 2.2)      # film curve
    # at the real pace each death gets a thin ring, or nobody would see it
    if T0 < t < T1 + .8:
        im = Image.new('L', (W, H)); d_ = ImageDraw.Draw(im)
        for i in np.flatnonzero((die < t) & (die > t - 1.3) & (die < T1)): g = (t - die[i]) / 1.3; X, Y = (x[i] * s + ox) / SS, (-y[i] * SP * s + oy) / SS; R = 5 + 34 * g**.6; d_.ellipse((X - R, Y - R, X + R, Y + R), outline=int(255 * (1 - g)), width=3)
        m = (np.asarray(im, 'f4') / 255)[..., None]; img = img * (1 - m) + np.array([1, .93, .74]) * m
    word(img, 'Cannae', 70, 54, 62, ease(t, 5.6, 6.6) * (1 - ease(t, 36, 37)), font='Marcellus.ttf'); hh = int(hr); word(img, f'2. August 216 v. Chr., {hh}:{int(hr % 1 * 6) * 10:02d} Uhr', 72, 130, 30, ease(t, 5.6, 6.6) * (1 - ease(t, 36, 37)))
    n = N - int(dead(t)); u = ease(t, 7.2, 8.2) * (1 - ease(t, 47.4, 48.2)); word(img, f'{n:,}'.replace(',', '.'), 70, 890, 88, u, font='Marcellus.ttf'); word(img, 'stehen noch' if n != 1 else 'steht noch', 74, 1000, 31, u * .95)
    word(img, 'Tote nach Livius: 48.200', W - 70, 1000, 28, ease(t, 7.6, 8.6) * (1 - ease(t, 12, 12.6)) * .95, anchor='r'); word(img, 'So schnell wie in Wirklichkeit, wenn es sechs Stunden dauerte (angenommen)', W - 70, 1000, 28, ease(t, 12.6, 13.4) * (1 - ease(t, 20.2, 20.8)) * .95, anchor='r')
    img += np.random.default_rng(int(t * 30)).normal(0, .005, (H, W, 1)); return np.clip(img, 0, 1) * ease(t, 0, .9) * (1 - ease(t, 47.9, 48.9))
if __name__ == '__main__': film(frame, sys.argv[2], SECS, sys.argv[1])
