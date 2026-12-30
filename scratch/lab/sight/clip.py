"""The clip "Was konnte Flaminius sehen?". Usage: clip.py GROUND.npz OUT.mp4 | clip.py GROUND.npz OUT_DIR SECOND..."""
import os, sys, subprocess, numpy as np
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import zoom, gaussian_filter, distance_transform_edt
from sight import load, seen, LAKE
W, H, FPS, DUR = 1920, 1080, 30, 20.0
C0, R0, CW = 284, 262, 588                                    # the picture in cells: 11.8 km wide
S = W / CW
FONT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../src/web/fonts')
ease = lambda t: (lambda x: x * x * (3 - 2 * x))(np.clip(t, 0, 1))

z, cell, road = load(sys.argv[1])
R1 = R0 + int(CW * H / W) + 2
def up(a, order=3):
    b = zoom(a[R0 - 2:R1 + 2, C0 - 2:C0 + CW + 2].astype('f4'), S, order=order)
    o = int(2 * S); return b[o:o + H, o:o + W]
Z = up(z)
lake = up((z <= LAKE + .3).astype('f4'), 1); lake = np.clip((gaussian_filter(lake, 2) - .5) * 4 + .5, 0, 1)
rng = np.random.default_rng(7)
def noise(s): n = gaussian_filter(rng.normal(size=(H, W)).astype('f4'), s, mode='wrap'); return n / n.std()
# the ground, in the colours of the block style: grass low and flat, rock where it is steep; no trees (nobody knows the woods)
m = cell / S
rough = Z + (noise(2) * .8 + noise(6) * 1.4) * (1 - lake)
gy, gx = np.gradient(rough, m)
slope = np.hypot(*np.gradient(Z, m)[::-1])
az, alt = np.radians(50), np.radians(24)                          # dawn in June: a low sun in the north-east
n = np.stack([-gx * 2.2, gy * 2.2, np.ones_like(gx)]); n /= np.sqrt((n ** 2).sum(0))
light = np.clip(n[0] * np.sin(az) * np.cos(alt) + n[1] * np.cos(az) * np.cos(alt) + n[2] * np.sin(alt), 0, 1)
hollow = np.clip((gaussian_filter(Z, 22) - Z) / 26, -.6, 1)
k = np.clip((slope - .16) / .3 + noise(9) * .08, 0, 1)[..., None]
grass = np.array([112, 108, 62.]) + noise(30)[..., None] * np.array([9, 5, 3.]); rock = np.array([164, 136, 104.])
col = (grass * (1 - k) + rock * k) * ((.30 + 1.55 * light) * (1 - .45 * hollow))[..., None]
deep = np.clip(distance_transform_edt(lake > .5) / 160, 0, 1)[..., None]
col = col * (1 - lake[..., None]) + (np.array([78, 116, 134.]) * (1 - deep) + np.array([34, 60, 84.]) * deep) * lake[..., None]
edge = np.exp(-((lake - .5) / .28) ** 2)[..., None]; col = col * (1 - .55 * edge) + np.array([205, 190, 150.]) * .55 * edge
yy, xx = np.mgrid[0:H, 0:W]; vig = 1 - .38 * (np.hypot((xx - W / 2) / W, (yy - H / 2) / H) * 1.35) ** 2.4
col = (col * vig[..., None]).astype('f4')
fogbed = np.clip((302 + noise(60) * 9 + noise(18) * 3 - Z) / 26, 0, 1)      # it lies low: Livy 22.4, thicker on the plain than on the hills

fogtone = (noise(120) * .07 + noise(38) * .035) * 1.0; fogtone = fogtone * vig + (vig - 1) * .9

def px(p): return (np.asarray(p) - [C0, R0]) * S
def at(m_): i = np.clip(m_ / 50, 0, len(road) - 1.001); a = int(i); return road[a] + (road[a + 1] - road[a]) * (i - a)
END = 7400.0                                                   # where the head stands when the trap closes
def head(t): return 1500 + (END - 1500) * np.clip(t, 0, 1)
STEP = 100.0
MASKS = [seen(z, cell, at(d)) for d in np.arange(1500, END + 1, STEP)]
SOFT = [up(gaussian_filter(a.astype('f4'), .7), 1) for a in MASKS]
ONCE = np.maximum.accumulate(np.stack(MASKS)); 
on = np.ones(z.shape, bool); on[np.rint(road[:, 1]).astype(int), np.rint(road[:, 0]).astype(int)] = False
dist = distance_transform_edt(on) * cell; cols = np.arange(z.shape[1])[None]; rows = np.arange(z.shape[0])[:, None]
belt = (z > LAKE + .3) & (cols > road[0, 0]) & (cols < at(END)[0]) & (dist > 400) & (dist < 1500) & (rows < road[:, 1].max())
SHARE = [(belt & o).sum() / belt.sum() for o in ONCE]
SOFT1 = [up(gaussian_filter(a.astype('f4'), .7), 1) for a in ONCE]

# where the ambush lay: the order is that of Polybius 3.83 and Livy 22.4, every spot is ASSUMED
LL = lambda a, b: np.array([(a - 11.93) / .34 * z.shape[1], (43.28 - b) / .16 * z.shape[0]])
FOE = [('C', LL(12.1235, 43.2050), 4), ('C', LL(12.1190, 43.2095), 3), ('L', LL(12.1090, 43.2125), 3), ('L', LL(12.0990, 43.2120), 3),
       ('G', LL(12.0880, 43.2125), 4), ('G', LL(12.0765, 43.2110), 4), ('G', LL(12.0660, 43.2085), 4), ('H', LL(12.0545, 43.2050), 3), ('H', LL(12.0470, 43.2010), 3)]
INK = {'R': ((143, 42, 34), (236, 217, 180)), 'C': ((46, 104, 62), (230, 214, 172)), 'L': ((46, 104, 62), (230, 214, 172)), 'G': ((52, 104, 146), (217, 220, 200)), 'H': ((46, 104, 62), (230, 214, 172))}
def font(name, s):
    f = ImageFont.truetype(os.path.join(FONT, name), s)
    if name == BOLD: f.set_variation_by_axes([700])
    return f

def block(g, c, ang, w, h, kind, a=255, s=2):
    ca, sa = np.cos(ang), np.sin(ang); top, mark = INK[kind]
    q = lambda x, y: ((c[0] + x * ca - y * sa) * s, (c[1] + x * sa + y * ca) * s)
    box = lambda dx, dy: [tuple(np.add(q(x, y), (dx * s, dy * s))) for x, y in ((-w/2, -h/2), (w/2, -h/2), (w/2, h/2), (-w/2, h/2))]
    g.polygon(box(5, 7), fill=(6, 8, 12, int(a * .55)))
    g.polygon(box(0, 3), fill=tuple(int(v * .45) for v in top) + (a,)); g.polygon(box(0, 0), fill=top + (a,), outline=(14, 12, 10, a), width=3)
    g.line([q(-w*.24, -h*.24), q(w*.24, h*.24)], fill=mark + (a,), width=4); g.line([q(-w*.24, h*.24), q(w*.24, -h*.24)], fill=mark + (a,), width=4)

def frame(t):
    clear = t < 8.4
    u = ease((t - 1.6) / 6.0) if clear else ease((t - 9.6) / 5.0)
    d = head(u); i = (d - 1500) / STEP; a = min(int(i), len(SOFT) - 1); b = min(a + 1, len(SOFT) - 1); f = i - a
    now = SOFT[a] * (1 - f) + SOFT[b] * f; once = SOFT1[a] * (1 - f) + SOFT1[b] * f
    h = px(at(d))
    im = col.copy()
    dark = np.array([.13, .16, .23], 'f4')
    if clear:
        lit = np.maximum(np.clip(.62 * once + .38 * now, 0, 1), lake * .7) * ease((t - .9) / .9); k = lit[..., None] * 1.06
        im = im * (dark * (1 - k) + k)
    else:
        near = np.exp(-(np.hypot(xx - h[0], yy - h[1]) * m / 330) ** 4)       # 300 m of sight in the mist: ASSUMED
        im = im * (np.array([.40, .47, .60], 'f4') * .95)
        fog = ease((t - 8.4) / 1.0) * np.clip(fogbed + .10 * np.sin(xx / 90 + t * .5) * fogbed, 0, 1) * (1 - .92 * near)
        im = im * (1 - fog[..., None] * .93) + np.array([118, 128, 141.]) * (1 + fogtone[..., None]) * fog[..., None] * .93
        im = im * (1 + .5 * near[..., None] * np.array([1.2, 1, .7]))
    im = np.clip(im, 0, 255).astype('u1')
    L = Image.new('RGBA', (W * 2, H * 2)); g = ImageDraw.Draw(L)
    strike = 0 if clear else ease((t - 14.9) / 2.6)
    for kind, c, nb in FOE:                                    # hidden men: on the clear day they show once they are in sight
        q = px(c); way = road[np.hypot(*(road - c).T).argmin()]
        q = q + (px(way) - q) * strike * .80
        cc = np.rint(c).astype(int); shown = float(once[int(np.clip(px(c)[1], 0, H-1)), int(np.clip(px(c)[0], 0, W-1))]) if clear else ease((t - 9.4) / 1.0)
        A = int(255 * np.clip(shown * (ease((t - 1.6) / .5) if clear else 1), 0, 1))
        if A < 8: continue
        ang = np.arctan2(*(px(way) - px(c))[::-1]) + np.pi / 2
        for j in range(nb):
            for r in range(2):
                o = np.array([(j - (nb - 1) / 2) * 25, (r - .5) * 19]); o = [o[0]*np.cos(ang)-o[1]*np.sin(ang), o[0]*np.sin(ang)+o[1]*np.cos(ang)]
                block(g, q + o, ang, 22 if kind != 'H' else 23, 16 if kind != 'H' else 12, kind, A)
    for j in range(26):                                        # the column: its length and blocks are ASSUMED
        e = d - j * 175
        if e < 60: continue
        p, p2 = px(at(e)), px(at(e + 40)); ang = np.arctan2(*(p2 - p)[::-1])
        hid = 255 if clear else int(255 * (1 - .72 * ease((np.hypot(*(p - h)) * m - 380) / 300) * (1 - strike)))
        block(g, p, ang, 23, 15, 'R', hid)
    im = Image.alpha_composite(Image.fromarray(im).convert('RGBA'), L.resize((W, H), Image.LANCZOS))
    T = Image.new('RGBA', (W, H)); g = ImageDraw.Draw(T)
    def text(x, y, s, f_, fill=(240, 230, 208), a=1.0, anchor='la'):
        A = int(255 * np.clip(a, 0, 1))
        if A > 3: g.text((x, y), s, font=f_, fill=fill + (A,), anchor=anchor, stroke_width=3, stroke_fill=(10, 12, 16, int(A * .8)))
    B, N = font(BOLD, 62), font(TEXT, 40); small = font(TEXT, 23)
    text(80, 66, 'Was konnte Flaminius sehen?', B, a=1)
    if clear:
        text(80, 146, 'Wäre der Morgen klar gewesen', N, a=ease((t - .9) / .6))
        text(80, 850, f'{int(round((SHARE[a] * (1 - f) + SHARE[b] * f) * 100))} %', font(BOLD, 110), (255, 214, 120), ease((t - 1.6) / .5))
        text(80, 975, 'der Hänge am Weg schon einmal im Blick', N, a=ease((t - 1.6) / .5))
    else:
        text(80, 146, 'Mit dem Nebel, von dem Polybios und Livius schreiben', N, a=ease((t - 8.6) / .6))
        text(80, 880, 'Dann verbargen das Heer wohl nicht die Hügel,', font(TEXT, 50), a=ease((t - 15.6) / .6))
        text(80, 948, 'sondern der Nebel.', font(BOLD, 66), (255, 214, 120), ease((t - 17.0) / .6))
    text(W - 40, H - 40, 'Sichtlinien gerechnet auf Copernicus GLO-30 (heutiges Gelände, ohne Wald). Ort, Weg und Stellungen angenommen.  © DLR e.V. 2010–2014, Airbus DS 2014–2018, Copernicus/ESA', font(TEXT, 17), (214, 208, 196), .85, 'rs')
    im = Image.alpha_composite(im, T).convert('RGB')
    if t > DUR - .5: im = Image.eval(im, lambda v: int(v * (DUR - t) / .5))
    return im
BOLD, TEXT = 'Cinzel.ttf', 'AlegreyaSans-Medium.ttf'
def raw(i): return frame(i / FPS).tobytes()
if __name__ == '__main__':
    if len(sys.argv) > 3:
        for s in sys.argv[3:]: frame(float(s)).save(f'{sys.argv[2]}/sight-{s}.png')
        print('share in sight at the end', SHARE[-1])
    else:
        ff = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-crf', '19', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', sys.argv[2]], stdin=subprocess.PIPE)
        with Pool(4) as pool:
            for b in pool.imap(raw, range(int(DUR * FPS)), 4): ff.stdin.write(b)
        ff.stdin.close(); ff.wait()
