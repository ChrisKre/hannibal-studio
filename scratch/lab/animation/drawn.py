"""Test 3: a close shot of Hannibal, drawn line by line in 2D. Every point of the face has a depth, so the
drawing can turn a little; lids, brows, eyes, hair, cloth and breath move. No mesh, no picture tool.
python drawn.py FIRST LAST STEP OUTDIR"""
import sys, os, math; sys.path.insert(0, '.')
import numpy as np, skia
from scipy import ndimage as nd
from PIL import Image
W, H = 1920, 804; FPS = 24; N = 216
def hx(s, a=1.): s = s.lstrip('#'); return skia.Color4f(*(int(s[i:i+2], 16)/255 for i in (0, 2, 4)), a)
def ease(a, b, t): u = min(1, max(0, (t-a)/(b-a))); return u*u*(3-2*u)
def spline(p, n=14, closed=False):
    """A smooth line through the points."""
    p = np.array(p, float); k = len(p)
    q = np.vstack([p[-1], p, p[0], p[1]]) if closed else np.vstack([2*p[0]-p[1], p, 2*p[-1]-p[-2]]); o = []
    for i in range(1, len(q)-2):
        a, b, c, d = q[i-1:i+3]; t = np.linspace(0, 1, n, endpoint=False)[:, None]; o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return np.vstack(o+([] if closed else [p[-1:]]))
class Layer:
    def __init__(s): s.surf = skia.Surface(W, H); s.c = s.surf.getCanvas(); s.c.clear(0)
    def arr(s): a = s.surf.makeImageSnapshot().toarray(colorType=skia.kRGBA_8888_ColorType).astype(np.float32)/255; return a[..., :3], a[..., 3:]
def paint(col, blur=0, a=None):
    p = skia.Paint(AntiAlias=True, Color4f=col if a is None else skia.Color4f(col.fR, col.fG, col.fB, a))
    if blur: p.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, blur))
    return p
def path(pts):
    q = skia.Path(); q.addPoly([skia.Point(float(a), float(b)) for a, b in pts], True); return q
def linear(a, b, cols, pos=None, blur=0):
    p = paint(hx('ffffff'), blur); p.setShader(skia.GradientShader.MakeLinear([skia.Point(*map(float, a)), skia.Point(*map(float, b))], [c.toColor() for c in cols], pos)); return p
class Face:
    """Maps face units (eye line y=0, half a face = 270) to the picture, with a small turn of the head."""
    def __init__(s, cx, cy, sc, yaw, pitch, roll): s.cx, s.cy, s.sc, s.yaw, s.pitch, s.ro = cx, cy, sc, yaw, pitch, roll
    def __call__(s, pts, dz=0.):
        p = np.array(pts, float).reshape(-1, 2); x, y = p[:, 0], p[:, 1]; z = np.sqrt(np.clip(1-(x/330)**2-((y-60)/560)**2, 0, 1))*190+dz
        nose = np.exp(-(x/46)**2-((y-140)/85)**2)*75; z = z+nose
        X = x*math.cos(s.yaw)+z*math.sin(s.yaw); Y = y*math.cos(s.pitch)+z*math.sin(s.pitch); c, q = math.cos(s.ro), math.sin(s.ro)
        return np.stack([s.cx+(X*c-Y*q)*s.sc, s.cy+(X*q+Y*c)*s.sc], 1)
def stroke(c, pts, w, col, taper=(.0, .0), n=12, wob=0., seed=0, blur=0):
    """A pen line: swells in the middle, thins to its ends."""
    q = spline(pts, n) if len(pts) > 2 else np.linspace(pts[0], pts[1], 24); k = len(q); u = np.linspace(0, 1, k)
    a, b = taper; prof = np.minimum(1, (a+(1-a)*np.sin(np.pi*np.clip(u, 0, .5))))*np.minimum(1, (b+(1-b)*np.sin(np.pi*np.clip(1-u, 0, .5))))
    if wob: r = np.random.default_rng(seed); prof = prof*(1+wob*np.interp(u, np.linspace(0, 1, 9), r.normal(size=9)))
    t = np.gradient(q, axis=0); t /= np.linalg.norm(t, axis=1)[:, None]+1e-9; m = np.stack([-t[:, 1], t[:, 0]], 1)*(w*prof/2)[:, None]; c.drawPath(path(np.vstack([q+m, (q-m)[::-1]])), paint(col, blur))
def lock(c, root, tip, bend, w, col, F=None):
    """A pointed lock of hair from root to tip."""
    r, t = np.array(root, float), np.array(tip, float); d = t-r; m = np.array([-d[1], d[0]])/(np.linalg.norm(d)+1e-9); mid = r+d*.45+m*bend; q = spline([r, mid, t], 16); u = np.linspace(0, 1, len(q)); g = np.gradient(q, axis=0); g /= np.linalg.norm(g, axis=1)[:, None]+1e-9; o = np.stack([-g[:, 1], g[:, 0]], 1)*(w/2*(1-u**1.7)*(.75+.5*np.sin(np.pi*u)))[:, None]
    c.drawPath(path(np.vstack([q+o, (q-o)[::-1]])), paint(col)); return q
INK = hx('120e12')
def fields(seed, base, h=H, w=W, octs=5):
    import land; return land.fbm(h, w, base, seed, octs)
def backdrop(t):
    """A cold sky and mountains, far out of focus."""
    global _BG
    try: _BG
    except NameError:
        y = np.linspace(0, 1, H)[:, None]; g = np.array([(.62, .68, .72)])*(1-y)+np.array([(.80, .83, .84)])*y; im = np.repeat(g[:, None, :], W+300, 1).reshape(H, W+300, 3) if g.ndim == 2 else g
        n = fields(4, 700, H, W+300); im = im*(1+.07*n[..., None]); x = np.arange(W+300)
        for d, (hh, amp, col, bl, sd) in enumerate([(.40, 120, (.58, .64, .69), 16, 8), (.62, 150, (.44, .50, .56), 22, 9)]):
            r = fields(sd, 900, 4, W+300)[0]*amp+fields(sd+20, 220, 4, W+300)[0]*amp*.35; m = (np.arange(H)[:, None] > hh*H-r[None]).astype(np.float32); sn = np.clip(fields(sd+40, 160)[:, :1].mean()*0+fields(sd+40, 160, H, W+300)*.5+.35, 0, 1)*m
            m = nd.gaussian_filter(m, bl); im = im*(1-m[..., None])+(np.array(col)*(1-.0*sn[..., None])+.16*nd.gaussian_filter(sn, bl)[..., None])*m[..., None]
        _BG = np.clip(im, 0, 1)
    dx = 40+10*t; i = int(dx); f = dx-i; return _BG[:, i:i+W]*(1-f)+_BG[:, i+1:i+1+W]*f
def fold(c, p, w_, k, lit, side=1, deep=.85):
    """One fold: a hard edge in ink, its shadow fading to one side, a soft light on the other."""
    q = spline(p, 14); u = np.linspace(0, 1, len(q)); wd = np.sin(np.pi*np.clip(u*.92+.04, 0, 1))**.6*w_*side; m = np.stack([wd, wd*.25], 1); reg = path(np.vstack([q, (q+m*1.9)[::-1]]))
    c.save(); c.clipPath(reg, doAntiAlias=True); c.drawPath(path(np.vstack([q-m*.2, (q+m)[::-1]])), paint(hx('0f1716'), w_*.28, deep)); c.restore(); c.save(); c.clipPath(path(np.vstack([q, (q-m*1.6)[::-1]])), doAntiAlias=True)
    c.drawPath(path(np.vstack([q+m*.1, (q-m*.7)[::-1]])), paint(hx('7d9184'), w_*.3, .34*lit)); c.restore(); stroke(c, p, 6.5, INK, (0, 0), wob=.25, seed=k)
def cloak(c, t, br):
    """Thick wool round neck and shoulders: broad shapes, folds, a worn edge."""
    o = 5*math.sin(t*1.7)+br; r = np.random.default_rng(2); v = lambda k, a=5: a*math.sin(t*2.6+k); up = lambda p: [(x, y+o) for x, y in p]
    body = up([(-60, 860), (60, 742), (230, 668), (430, 604), (600, 548), (700, 560), (960, 760), (1200, 560), (1300, 540), (1480, 590), (1690, 652), (1860, 736), (1980, 860)]); reg = path(np.vstack([spline(body), [(1980, 900), (-60, 900)]]))
    c.drawPath(reg, linear((200, 480), (1700, 860), [hx('54665b'), hx('35453e'), hx('1b2523')], [0, .45, .9])); c.save(); c.clipPath(reg, doAntiAlias=True); 
    c.drawPath(path(spline(up([(1130, 640), (1300, 530), (1500, 588), (1720, 652), (2000, 800), (2000, 950), (1000, 950)]), 10, True)), paint(hx('111917'), 0, .62))
    for k, (p, w_, lit, sd) in enumerate([([(520, 580), (430, 690), (400, 830)], 70, 1, 1), ([(380, 622), (270, 720), (250, 840)], 56, 1, 1), ([(210, 680), (130, 760), (120, 850)], 44, .8, 1), ([(1400, 570), (1500, 680), (1530, 830)], 70, .3, 1), ([(1570, 620), (1660, 720), (1690, 840)], 56, .25, 1), ([(1760, 690), (1820, 770), (1830, 850)], 40, .2, 1)]): fold(c, [(x+v(k, 4), y+o) for x, y in p], w_, k, lit, sd)
    c.restore()
    # the roll round the neck, open at the throat
    A = up([(598, 520), (660, 590+v(1)), (770, 690), (900, 772), (960, 800), (1030, 772), (1160, 690), (1262, 590+v(2)), (1318, 512), (1392, 560), (1400, 660), (1300, 780), (1120, 880), (800, 880), (610, 780), (524, 660), (530, 566)]); R = path(spline(A, 12, True)); c.drawPath(R, linear((520, 520), (1400, 760), [hx('5f7266'), hx('3c4d45'), hx('172120')], [0, .42, .8])); c.save(); c.clipPath(R, doAntiAlias=True)
    c.drawPath(path(np.vstack([spline(up([(598, 520), (660, 590), (770, 690), (900, 772), (960, 800), (1030, 772), (1160, 690), (1262, 590), (1318, 512)])), [(1300, 480), (600, 480)]])), paint(hx('0c1212'), 26, .95))
    for k, (p, w_, lit, sd) in enumerate([([(566, 560), (640, 700), (800, 800), (930, 840)], 40, 1, -1), ([(620, 560), (720, 690), (850, 780)], 26, 1, -1), ([(1350, 560), (1270, 700), (1130, 800), (1000, 846)], 46, .3, 1), ([(1300, 590), (1210, 690), (1090, 776)], 28, .3, 1), ([(540, 640), (600, 760), (720, 850)], 34, .9, -1)]): fold(c, [(x+v(k, 3), y+o) for x, y in p], w_, k+9, lit, sd)
    c.restore(); q = spline(A, 12, True)
    for E_, cols, n in ((spline(body, 60), ('2f3c36', '17201e'), 1), (q[:97], ('465850', '1a2422'), 1)):
        for k in range(0, len(E_)-1, n):
            for _ in range(2):
                x, y = E_[k]+r.normal(0, 2, 2); L = abs(r.normal(0, 6))+3; stroke(c, [(x-2, y+5), (x+L*.7+r.normal(0, 3), y-L)], r.uniform(1.6, 3.2), hx(cols[0] if x < 1000 else cols[1]), (1, 0))
    stroke(c, q[:97:6], 9, INK, (.2, .2), wob=.2); stroke(c, q[96:128:4], 8, INK, (.2, .0), wob=.2); stroke(c, np.vstack([q[-60::6], q[:1]]), 7, INK, (0, .2), wob=.2)
    for k in range(900):    # the weave
        x = r.uniform(0, W); y = r.uniform(560, H); 
        if not (reg.contains(x, y-14-0*o) or R.contains(x, y-8)) or (620 < x < 1290 and y < 800-abs(x-958)*.86+16): continue
        L = r.uniform(5, 14); stroke(c, [(x, y), (x+r.normal(0, 2)+L*.3, y+L)], 1.5, hx('8a9c90' if x < 900 else '43534c', .38), (0, 0))
    for k in range(150):    # snow caught in the wool
        e = spline(body, 26); i = r.integers(10, len(e)-10); x, y = e[i]+np.array([0, abs(r.normal(0, 14))]); c.drawCircle(x, y, r.uniform(.6, 2.3), paint(hx('cfd8dd'), .8, .7 if x < 1000 else .35))
def blade(c, t, u):
    """He raises the sword before his face: near the lens, so a little out of focus. u: 0 below the picture, 1 up."""
    if u <= 0: return
    c.save(); c.translate(1262, 900-u*980+3*math.sin(t*2)); c.rotate(9); w_ = 74; tip = 0; Ln = 1500; out = path([(-w_, 210), (-w_*.72, 110), (0, -10), (w_*.72, 110), (w_, 210), (w_, Ln), (-w_, Ln)]); c.drawPath(out, paint(hx('0d1013'), 5)); c.save(); c.clipPath(out, doAntiAlias=True)
    c.drawRect(skia.Rect.MakeLTRB(-w_, -20, w_, Ln), linear((-w_, 0), (w_, 0), [hx('dfe8ee'), hx('9fb0bd'), hx('5d6d7b'), hx('2a343d'), hx('3f4d59'), hx('8798a6')], [0, .22, .47, .53, .8, 1]))
    for k, (y, h_, a) in enumerate([(260, 90, .55), (420, 26, .5), (620, 150, .35), (900, 40, .5), (1040, 110, .4)]): yy = y+60*math.sin(t*.8+k); c.drawPath(path([(-w_, yy), (0, yy-60), (0, yy-60+h_), (-w_, yy+h_)]), paint(hx('ffffff'), 6, a)); c.drawPath(path([(0, yy+130), (w_, yy+70), (w_, yy+70+h_*.7), (0, yy+130+h_*.7)]), paint(hx('b9c8d4'), 6, a*.6))
    g = 1500-2300*ease(5.9, 6.8, t); c.drawPath(path([(-w_, g), (w_, g-120), (w_, g+60), (-w_, g+200)]), paint(hx('ffffff'), 22, .9)); c.restore(); stroke(c, [(-w_+5, 205), (-w_+5, 800), (-w_+5, Ln)], 5, hx('ffffff', .9), (1, 1), blur=1.5); c.restore()
def flakes(c, t, n, seed, size, speed, blur, a):
    r = np.random.default_rng(seed)
    for i in range(n):
        d = r.uniform(.6, 1.4); x0, y0 = r.uniform(0, 1.2), r.uniform(0, 1.2); x = ((x0+speed*d*t) % 1.2-.1)*W; y = ((y0+speed*d*t*.55+.012*math.sin(t*2+i)) % 1.2-.1)*H; R = size*d*r.uniform(.5, 1); an = 28; c.save(); c.translate(x, y); c.rotate(an); c.drawOval(skia.Rect.MakeXYWH(-R*1.5, -R, R*3, R*2), paint(hx('eef2f5'), blur*d, a*r.uniform(.5, 1))); c.restore()
def comp(im, L, k=1.):
    c, a = L.arr(); a = a*k; return im*(1-a)+c*a
def frame(f):
    import hannibal_face as hf
    t = f/FPS; f2 = f//2*2; s = f2/FPS      # the drawing changes every second picture, camera and snow every picture
    P = dict(lid=.05+.95*ease(2.3, 2.75, s)-.17*ease(4.3, 4.8, s), brow=.15+.25*ease(2.3, 2.8, s)+.6*ease(4.2, 4.8, s), gx=-.25*(1-ease(3.0, 3.2, s)), gy=.35-.35*ease(2.9, 3.2, s)-.12, wind=1+.5*math.sin(s*.9))
    if 3.45 < s < 3.6: P['lid'] = .1
    br = 4*math.sin(s*1.9); bow = 1-ease(1.7, 3.0, s); F = Face(950, 330+38*bow+br*.6, .97, -.10*bow+.035*math.sin(s*.7), .10*bow-.02, .035*bow-.01)
    im = backdrop(t); L = Layer(); flakes(L.c, t, 60, 1, 4, .10, 2.5, .7); im = comp(im, L)
    L = Layer(); hf.hair(L.c, F, P, s, False); hf.head(L.c, F, P, s); hf.hair(L.c, F, P, s, True); cloak(L.c, s, br)
    c, a = L.arr(); yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    # light as an airbrush lays it: cold from the left, darker to the right and below; a thin edge of sky
    k = 1.16-.42*(xx/W)-.20*np.clip((yy-300)/500, 0, 1); c = c*k[..., None]*np.array([.97, 1., 1.05]); al = a[..., 0]; edge = np.clip(al-nd.shift(nd.gaussian_filter(al, 3), (4, 7), order=1, mode='nearest'), 0, 1)*(al > .5); c = c+(edge*.55*(xx < W*.62))[..., None]*np.array([.42, .48, .54])
    im = im*(1-a)+np.clip(c, 0, 1)*a
    L = Layer(); blade(L.c, t, ease(4.9, 5.9, t)); b_, A = L.arr(); m = np.concatenate([b_*A, A], -1); m = np.stack([nd.gaussian_filter(m[..., k], 1.6) for k in range(4)], -1); im = im*(1-m[..., 3:])+m[..., :3]
    L = Layer(); flakes(L.c, t, 26, 5, 9, .20, 5, .75); im = comp(im, L); z = 1+.07*ease(-1, 9, t); yy, xx = np.meshgrid((np.arange(H)-H*.45)/z+H*.45, (np.arange(W)-W/2)/z+W/2, indexing='ij'); im = np.stack([nd.map_coordinates(im[..., k], [yy, xx], order=1, mode='nearest') for k in range(3)], -1)
    return finish(im, f, t)
def finish(im, f, t):
    im = np.clip(im, 0, 1); b = np.stack([nd.zoom(nd.gaussian_filter(im[::4, ::4, k], 7), 4, order=1)[:H, :W] for k in range(3)], -1); im = im*.86+.14*b; im = 1-(1-im)*(1-np.clip(b-.55, 0, 1)*.5)
    y, x = np.mgrid[-1:1:H*1j, -1:1:W*1j]; im = im*(1-.34*np.clip(x*x*.8+y*y*.5-.25, 0, 2)[..., None]); im = np.clip(im, 0, 1); im = im+.05*(im*im*(3-2*im)-im)*4; im = im*np.array([.98, 1., 1.03])
    return np.clip(im+np.random.default_rng(f).normal(size=(H, W, 1))*.008, 0, 1)
if __name__ == '__main__':
    a, b, st, out = int(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]; os.makedirs(out, exist_ok=True)
    import drawn
    for f in range(a, b, st): Image.fromarray((drawn.frame(f)*255+.5).astype('u1')).save(f'{out}/{f:04d}.png')
