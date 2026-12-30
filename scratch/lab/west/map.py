"""The western Mediterranean for a clip: a camera over base.npz, light on the ground, lines.  Points are pixels of the 1920 x 1080 stage."""
import sys, os; sys.dont_write_bytecode = True; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, os.path.join(HERE, '..')]
import numpy as np, cv2, json; from film import *; from proj import px as ll; cv2.setNumThreads(1)
def load(p): z = np.load(p); return z['rgb'], z['land']
class Cam:
    """cx, cy: the middle; k: how many times nearer than the whole stage."""
    def __init__(s, cx, cy, k): s.k = k; s.cx = np.clip(cx, W / 2 / k, W - W / 2 / k); s.cy = np.clip(cy, H / 2 / k, H - H / 2 / k)
    def pts(s, p): p = np.asarray(p, float); return (p - [s.cx, s.cy]) * s.k + [W / 2, H / 2]
    def cut(s, im, side=2):                                       # side: pixels of im for one of the stage
        a = s.k / side; return cv2.warpAffine(im, np.array([[a, 0, W / 2 - s.cx * s.k + (a - 1) / 2], [0, a, H / 2 - s.cy * s.k + (a - 1) / 2]]), (W, H), flags=cv2.INTER_AREA if a < 1 else cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
def move(keys, t):
    i = max([j for j, q in enumerate(keys) if q[0] <= t] or [0]); a, b = keys[i], keys[min(i + 1, len(keys) - 1)]; e = 0 if a is b else ease(t, a[0], b[0]); k = np.exp(np.log(a[3]) * (1 - e) + np.log(b[3]) * e); return Cam(a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e, k)
def glow(p, c, r):
    """Light of many lamps on the ground, reckoned small and made large: r in screen pixels."""
    q = 4; h, w = H // q, W // q; m = np.zeros((h + 80, w + 80, 3), 'f4'); x = np.round(p[:, 0] / q + 40).astype(int); y = np.round(p[:, 1] / q + 40).astype(int); ok = (x >= 0) & (x < w + 80) & (y >= 0) & (y < h + 80); np.add.at(m, (y[ok], x[ok]), c[ok])
    s = r / q; return cv2.resize((cv2.GaussianBlur(m, (0, 0), s) * 2 * np.pi * s * s)[40:-40, 40:-40], (W, H), interpolation=cv2.INTER_LINEAR)
def line(img, p, col, wide, a=1., soft=0.):
    m = np.zeros((H, W), 'u1'); cv2.polylines(m, [np.round(p * 16).astype(np.int32)], False, 255, max(1, int(round(wide))), cv2.LINE_AA, 4); m = m.astype('f4') / 255
    if soft: m = np.maximum(m, cv2.GaussianBlur(m, (0, 0), soft) * 1.2)
    m = np.clip(m * a, 0, 1)[..., None]; img *= 1 - m; img += m * np.array(col, 'f4')
def spline(p, n=24):
    p = np.asarray(p, float); q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); u = np.linspace(0, 1, n, endpoint=False)[:, None]; out = [.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u**3) for a, b, c, d in zip(q, q[1:], q[2:], q[3:])]; return np.vstack(out + [p[-1:]])
def tone(x): return (1 - np.exp(-np.clip(x, 0, None) * 1.35))**(1 / 1.75)
