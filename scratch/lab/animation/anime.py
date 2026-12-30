"""Test 2, in the manner of a drawn action film: four shots, figure held for two frames at a time, ink and flat tones.
python anime.py FIRST LAST STEP OUTDIR WIDTH      (LAB_CACHE keeps cloth and plates)"""
import sys, os, math; sys.path.insert(0, '.')
import numpy as np, skia, cel, land, figure, cloth
from scipy import ndimage as nd
from PIL import Image
h = cel.hexc; FPS = 24; CACHE = os.environ.get('LAB_CACHE', '/tmp/w/cache'); os.makedirs(CACHE, exist_ok=True)
SHOT = [('stand', 0, 80), ('eyes', 80, 126), ('draw', 126, 180), ('plain', 180, 264)]; N = 264
def pals(warm=1.):
    G = (h('fff0b8'), .945)
    BR = (h('d8a040'), h('6d4230'), h('40263a'), *G); GR = (h('2f7d4c'), h('163f34'), h('0e2630'))
    return dict(cuirass=BR, strips=(h('8f5233'), h('43262a')), tunic=GR, legs=(h('dc9c6e'), h('8a5046')), greaves=BR, boots=(h('6a3d28'), h('301c26')), arms=(h('dc9c6e'), h('8a5046')), bracers=(h('8f5233'), h('43262a')), pads=(h('8f5233'), h('43262a')), wrap=GR, brooch=BR,
        helmet=(h('cb963e'), h('59372f'), h('33202f'), h('fff0b8'), .955), holder=BR, skin=(h('dc9c6e'), h('6d3c40')), beard=(h('33252a'), h('17111c')), crest=GR, blade=(h('f4f8fb'), h('8c9fc0'), None, (1, 1, 1), .8), hilt=BR, cloak=GR, lining=(h('1f5a3c'), h('102e30'), h('0b1f28')), snow=(h('ffe9d6'), h('8f93cc'), h('6d70b4')))
PAL = pals()
def cached(name, fn):
    p = f'{CACHE}/{name}.npz'
    if not os.path.exists(p): np.savez(p[:-4]+f'.{os.getpid()}.npz', **fn()); os.replace(p[:-4]+f'.{os.getpid()}.npz', p)
    return dict(np.load(p))
def ease(a, b, t): u = min(1, max(0, (t-a)/(b-a))); return u*u*(3-2*u)
def lerp(a, b, u): return tuple(np.array(a)*(1-u)+np.array(b)*u)
def sky(w, hh, stops): return land.grade(np.linspace(0, 1, hh)[:, None]*np.ones((1, w)), stops)
def over(bg, c, a): return bg*(1-a)+c
def move(img, dx, dy, zoom=1., w=None, hh=None):
    """A window of w x hh out of a larger plate, moved by parts of a pixel."""
    H, W = img.shape[:2]; yy, xx = np.meshgrid((np.arange(hh)-hh/2)/zoom+H/2+dy, (np.arange(w)-w/2)/zoom+W/2+dx, indexing='ij')
    return np.stack([nd.map_coordinates(img[..., k], [yy, xx], order=1, mode='nearest') for k in range(img.shape[2])], -1)
def clouds_plate(w, hh, kind):
    if kind == 'tall': L = [(w*.30, hh*1.02, w*.62, hh*.86), (w*.74, hh*1.04, w*.46, hh*.50), (w*1.02, hh*1.02, w*.35, hh*.34)]; seed = 4
    else: L = [(w*(.05+.115*i), hh*1.0, w*.22, hh*(.30+.34*((i*37) % 10)/10)) for i in range(9)]; seed = 9
    v, d, A = land.cumulus(w, hh, L, (.62, -.62, .30), seed); v = v+.10*land.fbm(hh, w, w*.05, 3)*.4
    c = land.grade(land.soft(v, (-.12, .18, .46, .72), .11), [(0, h('4c4f92')), (.25, h('6f68a8')), (.5, h('b585a8')), (.75, h('f3b59a')), (1, h('fff0d2'))])
    c = c*(1-.35*(1-d[..., None]))+np.array(h('e9a598'))*.35*(1-d[..., None]); return dict(p=np.concatenate([c, A[..., None]], -1).astype(np.float32))
def land_plate(w, hh):
    C = cel.Cel(w, hh, (.42, .62, .17), 1); C.put('land', land.terrain(103, near=140, half=.72, nr=1500, na=2000, E0=150., N0=-350., eye=2., rough=.22), (h('ffdcc0'), h('6f74b6'), h('585aa0')))
    C.look((0, 0, 0), (0, 100, -9), 27); c, a = C.frame(line=1.0, ink=h('35356e'), crease=.0, thr=.05); z = np.where(a[..., 0] > .5, C.z, 0)
    air = 1-np.exp(-z/32000); air = air[..., None]; low = np.clip((z-26000)/20000, 0, 1)[..., None]; col = c*(1-air)+np.array(h('f6b48c'))*air*a
    col = col*(1-.45*low)+np.array(h('ffd9a0'))*.45*low*a; return dict(p=np.concatenate([col, a], -1).astype(np.float32))
def snowground(seed, amp=.10, ext=14.):
    n = 340; x = np.linspace(-ext, ext, n); X, Y = np.meshgrid(x, x); q = land.fbm(n, n, 90, seed, 4); drift = np.sin(X*1.1+Y*2.4+q)*.03
    r = np.hypot(X, Y); Z = q*amp*np.clip(r-.4, 0, 3)/3+drift*np.clip(r-.3, 0, 1); return X, Y, Z
def gmesh(X, Y, Z):
    n, m = X.shape; g = np.arange(n*m).reshape(n, m); return np.stack([X, Y, Z], -1).reshape(-1, 3), np.concatenate([np.stack([g[:-1, :-1], g[:-1, 1:], g[1:, 1:]], -1).reshape(-1, 3), np.stack([g[:-1, :-1], g[1:, 1:], g[1:, :-1]], -1).reshape(-1, 3)]).astype(np.int32)
class Pen:
    def __init__(s, w, hh): s.w, s.hh = w, hh; s.surf = skia.Surface(w, hh); s.c = s.surf.getCanvas(); s.c.clear(0)
    def paint(s, col, a=1., blur=0, stroke=0, add=False):
        p = skia.Paint(AntiAlias=True, Color4f=skia.Color4f(*col, a))
        if blur: p.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, blur))
        if stroke: p.setStyle(skia.Paint.kStroke_Style); p.setStrokeWidth(stroke); p.setStrokeCap(skia.Paint.kRound_Cap)
        return p
    def poly(s, pts, p):
        q = skia.Path(); q.moveTo(*map(float, pts[0])); [q.lineTo(*map(float, a)) for a in pts[1:]]; q.close(); s.c.drawPath(q, p)
    def get(s): a = s.surf.makeImageSnapshot().toarray(colorType=skia.kRGBA_8888_ColorType).astype(np.float32)/255; al = a[..., 3:]; return a[..., :3]*al, al    # toarray gives straight alpha
def drift(P, t, n, seed, w, hh, speed, col, size, slope=.10, a=.8):
    r = np.random.default_rng(seed)
    for i in range(n):
        d = r.uniform(.3, 1.); y0 = r.uniform(-.1, 1.1); x0 = r.uniform(0, 1.3); sp = speed*d; x = ((x0+sp*t) % 1.3-.15)*w; y = (y0+slope*(x/w)+.02*math.sin(t*4+i))*hh; L = w*.012*speed*d*2
        P.c.drawLine(x-L, y-L*slope*.6, x, y, P.paint(col, a*d, 0, size*d*w/1280))
def person(C, tt, pose, cl, wind, yaw=0., head=(0, 0, 0), amp=1., grip=False):
    M = cel.turn(0, 0, yaw); T = figure.trunk(pose)
    for k, v in T.items():
        if k[0] != '_': C.put(k, v, PAL[k], M, even=2)
    lean = pose.get('lean', 0); H0 = cel.turn(*head, (lean*.2, -.012, 1.695))
    for k, v in cached('head', lambda: {f'{k}_{i}': v[i] for k, v in figure.head().items() for i in (0, 1)}).items():
        if k.endswith('_0'): C.put(k[:-2], (v, cached('head', None)[k[:-2]+'_1']), PAL[k[:-2]], H0, M, even=6)
    fist(C, T['_handl'], T['_ell'], (.25, -.6, .75), M, True)
    if not grip: fist(C, T['_hand'], T['_el'], (-.25, -.6, .75), M)
    C.put('crest', figure.tubes(*figure.crest(tt, wind, amp)), PAL['crest'], H0, M)
    if cl is not None: a, b = cloth.skin(cl); C.put('cloak', a, PAL['cloak'], M); C.put('lining', b, PAL['lining'], M)
    return T, M, H0
def fist(C, hand, el, d, M, left=False):
    z = cel.norm(np.array(d, float)); x = np.array(el, float)-hand; x = cel.norm(x-z*(x@z)); y = np.cross(z, x); R = np.stack([x, y*(-1 if left else 1), z], 1)
    v = cached('fist', lambda: dict(zip('vf', figure.fist()))); C.put('hand', (v['v'], v['f'][:, ::-1] if left else v['f']), PAL['arms'], (R, np.array(hand)), M, even=1)
def blade(C, T, d, up, M):
    """The sword in the right fist, pointing along d."""
    z = cel.norm(np.array(d, float)); x = cel.norm(np.cross(np.array(up, float), z)); y = np.cross(z, x); R = np.stack([x, y, z], 1)
    fist(C, T['_hand'], T['_el'], d, M)
    for k, v in cached('sword', lambda: {f'{k}_{i}': v[i] for k, v in figure.sword().items() for i in (0, 1)}).items():
        if k.endswith('_0'): C.put(k[:-2], (v, cached('sword', None)[k[:-2]+'_1']), PAL[k[:-2]], (R, T['_hand']), M)
def eye(P, c, s, side, open_, look, shade):
    """One drawn eye. s: half width in pixels; side: +1 outer corner to the right."""
    X = lambda x, y: (c[0]+side*x*s, c[1]+y*s); o = open_
    top = [(-.98, .18), (-.70, -.16*o-.0), (-.25, -.44*o), (.30, -.50*o), (.78, -.34*o), (1.06, -.05)]; bot = [(.80, .22), (.30, .34), (-.25, .33), (-.70, .27)]
    def curve(p):
        q = skia.Path(); q.moveTo(*X(*p[0])); 
        for a, b in zip(p[1:-1], p[2:]): m = ((a[0]+b[0])/2, (a[1]+b[1])/2) if b is not p[-1] else b; q.quadTo(*X(*a), *X(*m))
        return q
    out = curve(top); 
    for a, b in zip(bot, bot[1:]+[top[0]]): m = ((a[0]+b[0])/2, (a[1]+b[1])/2) if b is not top[0] else b; out.quadTo(*X(*a), *X(*m))
    P.c.save(); P.c.clipPath(out, doAntiAlias=True); P.c.drawPaint(P.paint(lerp(h('b9b2cc'), h('fff4ea'), 1-shade)))
    ix, iy = X(.08, -.06); ix += look*s; R = .40*s; P.c.drawCircle(ix, iy, R, P.paint(h('2a1410'))); 
    p = P.paint((1, 1, 1)); p.setShader(skia.GradientShader.MakeLinear([skia.Point(ix, iy-R), skia.Point(ix, iy+R)], [skia.Color4f(*h('4a2212')), skia.Color4f(*h('a55a1c')), skia.Color4f(*h('ffc85a'))], [0, .5, 1])); P.c.drawCircle(ix, iy, R*.90, p)
    for k in range(26): a = k*2*math.pi/26; P.c.drawLine(ix+math.cos(a)*R*.42, iy+math.sin(a)*R*.42, ix+math.cos(a)*R*.80, iy+math.sin(a)*R*.80, P.paint(h('6a3010'), .45, 0, s*.018))
    P.c.drawCircle(ix, iy, R*.40, P.paint(h('120808'))); 
    P.c.drawPath(curve([(a, b+.10) for a, b in top]), P.paint(h('2b1c3c'), .55, 0, .26*s))       # shadow of the lid
    P.c.drawOval(skia.Rect.MakeXYWH(ix-R*.62, iy-R*.62, R*.46, R*.36), P.paint((1, 1, 1))); P.c.drawCircle(ix+R*.42, iy+R*.45, R*.12, P.paint((1, .9, .7), .9)); P.c.restore()
    lash = [(-1.02, .22), (-.70, -.20*o-.02), (-.25, -.50*o-.02), (.30, -.57*o-.02), (.80, -.42*o), (1.22, -.16)]; under = [(1.04, -.02), (.78, -.27*o), (.30, -.44*o), (-.25, -.39*o), (-.70, -.10*o), (-.98, .20)]
    q = curve(lash); [q.quadTo(*X(*a), *X(*b)) for a, b in zip(under[::2], under[1::2])]; q.close(); P.c.drawPath(q, P.paint(h('150c14')))
    P.c.drawPath(curve([(.86, .22), (.35, .36), (-.1, .36)]), P.paint(h('2a1518'), .9, 0, .035*s)); P.c.drawPath(curve([(-.75, -.42*o-.10), (0, -.78*o-.10), (.9, -.62*o)]), P.paint(h('2a1518'), .8, 0, .030*s))
    b = .10*(1-o); P.poly([X(-1.35, -.30+b), X(-.9, -.62+b), X(.1, -.98), X(1.5, -1.05), X(.6, -.80), X(-.2, -.52+b), X(-1.15, -.02+b)], P.paint(h('1a1016')))

def shot_stand(f, w, hh):
    t = f/FPS; f2 = f//2*2; tt = f2/FPS; u = f/80; C = cel.Cel(w, hh, (.62, .10, .48)); C.rim = h('ffd8a0'); C.rimdir = (.8, .45, .35)
    F = cached('cloth_stand', lambda: dict(p=cloth.cloak(3.6, (9.0, .8, 2.6), .42)))['p']
    P = dict(hand_r=(-.36, -.10, .90), hand_l=(.33, -.16, 1.0), foot_l=(.22, -.16), foot_r=(-.19, .12), lean=.02*math.sin(tt*1.6))
    person(C, tt, P, F[min(f2, len(F)-1)], (1.0, .15, .15), .30, (-.06, 0, -.28), amp=.9)
    X, Y, Z = snowground(3, .28, 9.); Z = Z-.02-.045*np.maximum(np.hypot(X, Y)-1.0, 0)**1.6; C.put('snow', gmesh(X, Y, Z), PAL['snow'], shadow=False)
    C.look(lerp((-1.05, -2.95, .30), (-.80, -2.35, .36), ease(-.3, 1.4, u)), (.22, 0, lerp((1.17,), (1.27,), ease(-.3, 1.4, u))[0]), 30, roll=-.06); c, a = C.frame(1.7*w/1280)
    bg = sky(w, hh, [(0, h('16285e')), (.40, h('3f5fa6')), (.72, h('d08a98')), (1, h('ffc890'))])
    for kind, dx, dy, z, dim in (('low', 55, -.02, 1.05, .0), ('tall', 26, 0, 1.0, .0)):
        p = cached(f'sky_{kind}_{w}', lambda: clouds_plate(int(w*1.3), int(hh*1.15), kind))['p']; q = move(p, (dx*t-40)*w/1280*-1, dy*hh-u*12*w/1280, z+.05*u, w, hh); A = q[..., 3:]*(1-dim); bg = bg*(1-A)+q[..., :3]*A
    bg = glow(bg, w*1.02, hh*.62, w*.55, h('ffd9a0'), .55); im = over(bg, c, a); K = Pen(w, hh); drift(K, t, 90, 1, w, hh, 1.5, (1, .97, .95), 2.6, .06); q, A = K.get(); return over(im, q, A)
def glow(im, x, y, r, col, k):
    H, W = im.shape[:2]; d = np.hypot(*np.meshgrid(np.arange(W)-x, np.arange(H)-y)); g = (k*np.exp(-(d/r)**1.3))[..., None]; return 1-(1-im)*(1-g*np.array(col))
def shot_eyes(f, w, hh):
    t = f/FPS; f2 = f//2*2; tt = f2/FPS; u = f/46; C = cel.Cel(w, hh, (.86, -.12, .42)); C.rim = h('ffcf90'); C.rimdir = (.9, .2, .5); M0 = cel.turn(.05, 0, .10+.0*u, (0, 0, 0)); hd = cached('head_fine', lambda: {f'{k}_{i}': v[i] for k, v in figure.head(.0023).items() for i in (0, 1)})
    pal = dict(PAL); pal['skin'] = (h('8a5148'), h('5b323e'), h('432538'))
    for k in hd:
        if k.endswith('_0'): C.put(k[:-2], (hd[k], hd[k[:-2]+'_1']), pal[k[:-2]], M0, even=22)
    C.look((.0, -1.0+.06*u, .002), (0, 0, .000), 122); c, a = C.frame(2.6*w/1280); bg = sky(w, hh, [(0, h('22336e')), (1, h('c98a9c'))]); im = over(bg, c, a)
    op = .80-.30*ease(20, 27, f2); K = Pen(w, hh); R, T = M0; s = None
    for sg in (1, -1):
        p = R@np.array([sg*.044, -.088, .001]); x, y, z = C.project(p); s = .0305/(z*C.k)*w/2; eye(K, (x, y+.16*s), s, sg, op, .10*math.sin(max(0, 1-tt*2))*sg*0-.02+.10*(1-ease(8, 14, f2)), .55)
    # frown between the brows
    x, y, z = C.project(R@np.array([0, -.10, .02]))
    q, A = K.get(); I = C.I.reshape(hh, C.ss, w, C.ss); m = np.isin(I, [i+1 for i, p in enumerate(C.parts) if p[0] in ('skin', 'beard')]).mean((1, 3))[..., None]; im = over(im, q*m, A*m)
    # light runs over the bronze
    yy, xx = np.mgrid[0:hh, 0:w]; g = np.exp(-(((xx-yy*.55)-(-.5+2.0*ease(24, 42, f))*w)/(w*.045))**2); br = np.isin(I, [i+1 for i, p in enumerate(C.parts) if p[0] in ('helmet', 'holder')]).mean((1, 3)); im = 1-(1-im)*(1-(g*br*.85)[..., None]*np.array(h('ffe9b0')))
    im = glow(im, w*1.05, hh*.1, w*.45, h('ffc890'), .45); K = Pen(w, hh); drift(K, t+3, 34, 5, w, hh, 2.6, (1, .97, .95), 6, .05); q, A = K.get(); return over(im, q, A)
def stroke(s, e=0.):
    """Hand and direction of the blade while it cuts from his left hip up past his right shoulder."""
    v = 1.571*s; hand = (.20-.60*math.sin(v), -.30-.34*math.sin(3.14*s)-.06*s, .98+.60*s*s*(3-2*s)); b = -.75+3.05*s
    return hand, (math.cos(b)*(1-.0*s), -.55*math.sin(3.14*s)-.30, math.sin(b)+.02*e)
def shot_draw(f, w, hh):
    """0-15 gathers himself, 16-19 the stroke, 20-21 the flash, then he holds."""
    f2 = f//2*2 if f < 16 or f > 21 else f; tt = f2/FPS+5; C = cel.Cel(w, hh, (-.55, -.40, .60)); C.rim = h('ffd8a0'); C.rimdir = (-.8, .4, .3)
    F = cached('cloth_draw', lambda: dict(p=cloth.cloak(2.4, (-7.5, 4.5, 2.4), .50, seed=2.)))['p']; g = ease(0, 12, f2); s = 0 if f < 16 else min(1, (f-15)/4); e = 1-math.exp(-max(0, f2-20)/6)
    A0 = np.array((.16, -.30, 1.02)); A1 = np.array((.24, -.24, .96))
    if s == 0: hand = A0+(A1-A0)*g; d = (.73, -.30, -.68); tw = .30+.30*g; yaw = .05
    else: hand, d = stroke(s, e); tw = .60-1.15*s; yaw = .05
    P = dict(hand_r=tuple(hand), hand_l=lerp((.20, -.26, .98), (.44, .10, 1.02), s), twist=tw, lean=.25*g*(1-s)-.45*s-.05*e*s, foot_l=(.34, -.10), foot_r=(-.36, .06), bend_r=(-.8, -.1, -.4) if s else (-.9, -.2, .1))
    T, M, H0 = person(C, tt, P, F[min(f2, len(F)-1)], (-1.0, .5, .25), yaw, (.10*g*(1-s)+.02, 0, tw*.35), amp=1.1, grip=True); blade(C, T, d, (0, 1, 0), M)
    z = ease(0, 15, f); C.look(lerp((.25, -3.0, 1.02), (.12, -2.55, 1.05), z) if s == 0 else lerp((-.10, -2.75, .86), (-.10, -2.60, .88), e), (.05 if s == 0 else -.22, 0, 1.20 if s == 0 else 1.26), 36, roll=.03 if s == 0 else -.10); c, a = C.frame(2.0*w/1280)
    r = np.random.default_rng(100+f); K = Pen(w, hh)
    bg = sky(w, hh, [(0, h('1a2a60')), (1, h('7a6cae'))]) if s == 0 else sky(w, hh, [(0, h('26408a')), (.55, h('d58a9a')), (1, h('ffd09a'))]); cx, cy = w*.46, hh*.52
    for i in range(130 if s else 46):     # drawn speed lines, new for every frame
        b = r.uniform(0, 2*math.pi); q = r.uniform(.34, .62)*w; wd = r.uniform(.002, .012 if s else .006); L = w*1.2; k = P_ = lambda R, o: (cx+math.cos(b+o)*R, cy+math.sin(b+o)*R*.8); K.poly([k(q, 0), k(L, wd), k(L, -wd)], K.paint((1, .97, .92) if i % 3 else h('2a2f6e'), .55 if s else .28))
    q, A = K.get(); im = over(over(bg, q, A), c, a); K = Pen(w, hh)
    if 16 <= f <= 24:      # the smear of the blade: a crescent along the way of the point
        s0 = 0 if f < 18 else min(.9, (f-17)/7); S = np.linspace(s0, max(s, s0+.05), 40); tip, mid, low = [], [], []      # from where the point just was to where it is
        for k, q in enumerate(S):
            hd, dd = stroke(q); dd = cel.norm(np.array(dd)); th = (k/39)**.8*(1 if f < 20 else max(.15, 1-(f-19)/5.5))
            for o, L in ((tip, .80), (mid, .80-.26*th), (low, .80-.55*th)): p = M[0]@(np.array(hd)+dd*L); X0, Y0, _ = C.project(p); o.append((X0, Y0))
        K.poly(tip+low[::-1], K.paint((1, 1, 1), .35, w*.012)); K.poly(tip+low[::-1], K.paint(h('a9c8f2'), .55)); K.poly(tip+mid[::-1], K.paint(h('fffdf4'), .95))
    if f >= 18:            # snow bursts away
        r2 = np.random.default_rng(8); v = f-18; e2 = 1-math.exp(-v/7)
        for i in range(230): b = r2.uniform(math.pi*.92, math.pi*2.08); sp = r2.uniform(.15, .75)*w; x = w*.42+math.cos(b)*sp*e2*1.1; y = hh*.98+math.sin(b)*sp*e2*.8+.0009*hh*v*v; R = r2.uniform(.002, .013)*w*max(0, 1-v/40); (K.c.drawCircle(x, y, R, K.paint(h('c5c8ee') if i % 4 == 0 else (1, .98, .96), .95)) if R > .4 else None)
    q, A = K.get(); im = over(im, q, A)
    if f in (20, 21):      # the flash: ink only, and turned round
        l = im.mean(-1); ln = a[..., 0]*(c.mean(-1) < .33); im = np.where((ln > .5) ^ (f == 21), 0., 1.)[..., None]*np.ones(3); im = im if f == 20 else im*.96+np.array(h('200a18'))*(1-im)*.3
        K = Pen(w, hh); [K.poly([(cx+math.cos(b)*w*.30, cy+math.sin(b)*hh*.42), (cx+math.cos(b+.02)*w*1.2, cy+math.sin(b+.02)*w), (cx+math.cos(b-.02)*w*1.2, cy+math.sin(b-.02)*w)], K.paint((0, 0, 0) if f == 20 else (1, 1, 1))) for b in r.uniform(0, 6.28, 60)]; q, A = K.get(); A = A*(1-a); im = over(im, q*(1-a), A)
    if 22 <= f < 34: k = math.exp(-(f-22)/4)*.018*w; im = nd.shift(im, (int(k*math.sin(f*2.6)), int(k*math.cos(f*3.1)), 0), order=0, mode='reflect')
    K = Pen(w, hh); drift(K, tt, 40, 7, w, hh, 1.8, (1, .97, .95), 3.2, .05); q, A = K.get(); return over(im, q, A)
def shot_plain(f, w, hh):
    t = f/FPS; f2 = f//2*2; tt = f2/FPS+9; u = f/84; C = cel.Cel(w, hh, (-.32, -.80, .26)); C.rim = h('ffe2ac'); C.rimdir = (-.7, -.4, .4)
    F = cached('cloth_plain', lambda: dict(p=cloth.cloak(3.7, (9.5, -.8, 2.8), .45, seed=5.)))['p']; P = dict(hand_r=(-.42, -.08, .92), hand_l=(.36, -.08, .92), foot_l=(.20, -.12), foot_r=(-.20, .10))
    T, M, H0 = person(C, tt, P, F[min(f2, len(F)-1)], (1.0, .30, .12), -.10, (-.03, 0, -.12), amp=.9, grip=True); blade(C, T, (-.34, -.16, -.92), (0, 1, 0), M)
    X, Y, Z = snowground(6, .24, 9.); Z = Z-.02-.05*np.maximum(-Y-.7, 0)**2-.03*np.maximum(np.abs(X)-1.5, 0)**1.5; C.put('snow', gmesh(X, Y, Z), PAL['snow'], shadow=False); cz = .95+.55*ease(-.2, 1.1, u)
    C.look((.95, 5.4+.5*u, cz), (.62, 0, 1.16+.10*u), 34); c, a = C.frame(1.5*w/1280)
    bg = sky(w, hh, [(0, h('20387e')), (.30, h('5c79b8')), (.50, h('f0a890')), (.60, h('ffdca0')), (1, h('ffdca0'))]); p = cached(f'sky_low_{w}', lambda: clouds_plate(int(w*1.3), int(hh*1.15), 'low'))['p']; q = move(p, (-10*t+30)*w/1280, hh*(.62-.05*u), .80, w, hh); A = q[..., 3:]*.9*(np.arange(hh)[:, None, None] < hh*.60); bg = bg*(1-A)+q[..., :3]*A
    sx, sy = w*.70, hh*(.43+.03*u); bg = glow(bg, sx, sy, w*.26, h('ffe6b0'), .95); L = cached(f'land_{w}', lambda: land_plate(int(w*1.25), int(hh*1.25)))['p']; q = move(L, 30*w/1280, hh*(-.02-.05*u), 1.03, w, hh); im = over(bg, q[..., :3], q[..., 3:]); im = glow(im, sx, sy, w*.30, h('ffd090'), .55); im = over(im, c, a)
    r = np.arctan2(*np.meshgrid(np.arange(w)-sx, np.arange(hh)-sy)[::-1]); d = np.hypot(*np.meshgrid(np.arange(w)-sx, np.arange(hh)-sy)); ray = np.clip(np.sin(r*9+.25*t)+.6*np.sin(r*17-.3*t)+.4*np.sin(r*31), 0, 2)/2*np.exp(-d/(w*.42)); im = 1-(1-im)*(1-.30*ray[..., None]*np.array(h('ffdca0')))
    K = Pen(w, hh); drift(K, t+8, 80, 11, w, hh, 1.2, (1, .97, .92), 2.4, .05); q, A = K.get(); return over(im, q, A)
def finish(im, f):
    """Bloom, a darker edge, a little grain: what the camera would add to painted cels."""
    H, W = im.shape[:2]; im = np.clip(im, 0, 1); b = np.clip(im-.72, 0, 1)*2.2; b = np.stack([nd.zoom(nd.gaussian_filter(b[::4, ::4, k], W/260), 4, order=1)[:H, :W] for k in range(3)], -1)
    im = 1-(1-im)*(1-np.clip(b, 0, 1)*.42); y, x = np.mgrid[-1:1:H*1j, -1:1:W*1j]; im = im*(1-.20*np.clip(x*x+y*y-.35, 0, 2)[..., None]); g = np.random.default_rng(f//2).normal(size=(H, W, 1))*.010; return np.clip(im+g, 0, 1)
def frame(f, w):
    hh = w*9//16
    for name, a, b in SHOT:
        if a <= f < b: return finish(globals()['shot_'+name](f-a, w, hh), f)
if __name__ == '__main__':
    a, b, st, out, w = int(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3]), sys.argv[4], int(sys.argv[5]); os.makedirs(out, exist_ok=True)
    for f in range(a, b, st):
        fn = f'{out}/{f:04d}.png'
        if not os.path.exists(fn): Image.fromarray((frame(f, w)*255+.5).astype('u1')).save(fn)
