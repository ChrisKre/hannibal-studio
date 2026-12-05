import json, math, sys
import numpy as np
from scipy.ndimage import gaussian_filter, distance_transform_edt, map_coordinates
from PIL import Image, ImageDraw, ImageFont, ImageFilter
D = sys.argv[1]; cx, cy, width = map(float, sys.argv[2:5]); tag = sys.argv[5]
W, H, SS = 1600, 900, 2; w, h = W*SS, H*SS; s = w/width
X = lambda e: (e-cx)*s + w/2
Y = lambda n: (cy-n)*s + h/2
yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); E, N = (xx-w/2)/s+cx, cy-(yy-h/2)/s
def noise(m, seed, oct=4):
    o = np.zeros((h, w), np.float32); a = 1; t = 0
    for k in range(oct):
        g = np.random.default_rng(seed*97+k).random((256, 256)).astype(np.float32)
        o += a*map_coordinates(g, [(N/m*2**k+91.7) % 256, (E/m*2**k+37.3) % 256], order=1, mode='grid-wrap'); t += a; a *= .5
    return o/t
def strokes(seed, ang, m, ln):
    t = math.radians(ang); u = E*math.cos(t)+N*math.sin(t); v = -E*math.sin(t)+N*math.cos(t); g = np.random.default_rng(seed).random((512, 512)).astype(np.float32)
    return map_coordinates(g, [(v/m+(noise(ln, seed+200, 2)-.5)*3) % 512, (u/ln) % 512], order=1, mode='grid-wrap')
hexc = lambda c: np.array([int(c[i:i+2], 16) for i in (1, 3, 5)], np.float32)
def lay(g, col, a):
    col = hexc(col) if isinstance(col, str) else col
    a = np.clip(a, 0, 1)
    return g*(1-a[..., None]) + col*a[..., None]
soft = lambda d, e: np.clip(d/e+.5, 0, 1)
def curve(p):
    out = []
    for i in range(len(p)-1):
        a, b = np.array(p[i], float), np.array(p[i+1], float); c = np.array(p[i-1], float) if i else a; d = np.array(p[i+2], float) if i+2 < len(p) else b
        for t in np.linspace(0, 1, 30, endpoint=False): out.append((-.5*t**3+t*t-.5*t)*c+(1.5*t**3-2.5*t*t+1)*a+(-1.5*t**3+2*t*t+.5*t)*b+(.5*t**3-.5*t*t)*d)
    return out+[np.array(p[-1], float)]
def dist(path, pad=160):
    p = int(pad*s) if pad*s < 900 else 900; im = Image.new('L', (w+2*p, h+2*p), 255); ImageDraw.Draw(im).line([(X(a)+p, Y(b)+p) for a, b in curve(path)], fill=0, width=1)
    a = np.asarray(im)
    return (np.full((h, w), 9999, np.float32) if a.min() else (distance_transform_edt(a > 0)[p:p+h, p:p+w]/s).astype(np.float32))
def mask(pts):
    im = Image.new('L', (w, h)); ImageDraw.Draw(im).polygon([(X(a), Y(b)) for a, b in pts], fill=255); m = np.asarray(im) > 127
    return ((distance_transform_edt(m)-distance_transform_edt(~m))/s).astype(np.float32) if m.any() else np.full((h, w), -9999, np.float32)
U = json.load(open(__file__.replace('cannae.py', 'cannae-units.json')))
for u in U:
    if u['id'] == 'centre': u['at'][1] += 80
    if u['id'] == 'numidians': u['at'][1] += 74
def put(u, v, ahead):
    a = math.radians(u['facing']); f = (math.sin(a), math.cos(a)); ac = v*u['front_m']; b = u.get('bow_m', 0); ah = ahead + b*(1-4*v*v) - b*2/3
    return u['at'][0]+ac*f[1]+ah*f[0], u['at'][1]-ac*f[0]+ah*f[1]
def outline(u, grow=0):
    n = 24; q = 1+2*grow/u['front_m']
    return [put(u, (i/n-.5)*q, u['depth_m']/2+grow) for i in range(n+1)] + [put(u, (.5-i/n)*q, -u['depth_m']/2-grow) for i in range(n+1)]
river = dist([[-2649,-306],[-2231,-249],[-1998,-524],[-1793,-463],[-1069,865],[-556,1360],[368,1912],[1118,2156]])
dry = dist([[-180,-760],[-480,-330],[-640,-60],[-900,130],[-1010,420],[-1190,640]]); path = dist([[1900,-420],[1330,-160],[900,-330],[200,-700]]); path2 = dist([[1330,-160],[1290,330],[1420,760],[1300,1150]])
def ground():
    warp = (noise(60, 3)-.5)*14 + (noise(14, 4)-.5)*5
    a, b, c = noise(420, 71, 6), noise(60, 72, 5), noise(7, 73, 4); fine = noise(2.2, 74, 3)
    g = np.zeros((h, w, 3), np.float32)+hexc('#cfae70')
    g = lay(g, '#b98e50', np.clip((a-.46)*2.6+(b-.5)*.7, 0, .75)); g = lay(g, '#e3cb93', np.clip((.5-a)*2.4+(b-.5)*.9, 0, .75))
    # a patchwork of old fields
    r = np.random.default_rng(12); ang = math.radians(14); u = E*math.cos(ang)+N*math.sin(ang)+(noise(300, 5)-.5)*120; v = -E*math.sin(ang)+N*math.cos(ang)+(noise(300, 6)-.5)*120
    cu = np.floor(u/210).astype(int); cv = np.floor((v+70*(cu % 3))/150).astype(int); k = (cu*7919+cv*104729) % 997; rv = np.random.default_rng(3).random(997)[k]
    du = np.minimum(u % 210, 210-u % 210); dv = (v+70*(cu % 3)) % 150; dv = np.minimum(dv, 150-dv); edge = np.minimum(du, dv)
    near_ = np.exp(-(np.hypot((E-1430)/520, (N+170)/330))**2.6)+.8*np.exp(-(np.hypot((E+900)/420, (N+520)/240))**2.6)+.6*np.exp(-(np.hypot((E-820)/420, (N-1000)/170))**2.6)
    open_ = np.clip(near_*1.25*(.7+.6*(noise(150, 88, 3) > .42)), 0, .85)
    for lo, hi, col, st, cross in ((0, .2, '#d6a94f', '#b98534', 0), (.2, .34, '#b08352', '#966a3e', 1), (.34, .46, '#a89a58', '#8b8446', 0), (.46, .56, '#e2c88c', '#cba963', 1)):
        m = ((rv > lo) & (rv < hi)).astype(np.float32)*open_; rows = np.sin((v if cross else u)/ (3.4 if width < 1000 else 7)*2*np.pi)*.5+.5
        g = lay(g, col, m*.62*np.clip(.5+b, 0, 1)); g = lay(g, st, m*rows*.22)
    g = lay(g, '#7d7a40', np.exp(-(edge/2.2)**2)*(b > .52)*.5*open_); g = lay(g, '#8d6a3c', np.exp(-(edge/1.1)**2)*.35*open_)
    wet = np.exp(-np.clip(river-24, 0, None)/75); g = lay(g, '#8f8d4b', np.clip(wet*1.0+(b-.62), 0, .75))
    g = lay(g, '#8c8a48', np.clip((c-.56)*3, 0, .32)*np.clip((b-.4)*3, 0, 1))
    st = strokes(3, 22, 2.6, 14)*.6+strokes(4, 38, 6, 26)*.4; g += ((st-.5)*(17 if width > 1000 else 15)+(c-.5)*24+(fine-.5)*13)[..., None]
    # open ground: tufts, stones and worn patches
    tuft = noise(3.4, 101, 3); stone = noise(1.3, 102, 2); far = 1-np.clip(open_*1.4, 0, 1)
    g = lay(g, '#958846', np.clip((tuft-.55)*5, 0, 1)*np.clip((b-.40)*4, 0, 1)*.50*far); g = lay(g, '#6f6a37', np.clip((tuft-.66)*8, 0, 1)*.45*far*np.clip((a-.38)*4, 0, 1))
    g = lay(g, '#efe2bf', np.clip((stone-.74)*9, 0, 1)*np.clip((noise(90, 103, 3)-.5)*6, 0, 1)*.75); g = lay(g, '#dcc08a', np.clip((noise(35, 104, 4)-.6)*5, 0, .55)*far)
    d = dry+warp*.7; g = lay(g, '#8f6d42', np.exp(-((d-9)/3.2)**2)*.5); g = lay(g, '#e9d9b0', soft(7-d, 4)*.75*(.6+.5*c))
    for q, wd in ((path, 3.2), (path2, 2.4)): g = lay(g, '#ecd9ab', soft(wd-q+warp*.1, 1.6)*(.6+.4*b)); g = lay(g, '#a2804c', np.exp(-((q-wd-1.4)/1.2)**2)*.35)
    # river: uneven width, bars of sand, deep and shallow
    big = (noise(170, 77, 3)-.5); rv2 = river+big*34+warp*.3; bar = river+(noise(120, 78, 3)-.5)*70
    g = lay(g, '#e6d5a8', soft(33-rv2, 5)*.92); g = lay(g, '#7ba094', soft(23-rv2, 2.2)); g = lay(g, '#3f6c68', soft(11-rv2, 14)*.75); g = lay(g, '#b9cdb8', np.clip((strokes(14, 62, 1.6, 26)-.72)*2, 0, .45)*soft(20-rv2, 4))
    g = lay(g, '#ecdcb2', soft(-bar-3, 4)*soft(24-river, 6)*.95*(noise(260, 79, 2) > .5))
    return g, warp
TR = {1: ('#34401f', '#66703a', '#a39f5c'), 2: ('#56624a', '#8a946f', '#bfc29c'), 3: ('#5b5a2c', '#8a823f', '#b8aa66'), 4: ('#25371f', '#4a6036', '#7c8b50'), 5: ('#7a301b', '#b4532f', '#dd8d5c'), 6: ('#6c5a41', '#a8946c', '#e0cfa4'), 7: ('#4b5a2a', '#84904a', '#bcbb72')}
def plants(g, blocked):
    r = np.random.default_rng(5); C = []
    rp = curve([[-2649,-306],[-2231,-249],[-1998,-524],[-1793,-463],[-1069,865],[-556,1360],[368,1912]])
    for i in range(len(rp)-1):
        a, b = rp[i], rp[i+1]; d = b-a; L = np.hypot(*d); nn = np.array([d[1], -d[0]])/L
        for _ in range(r.poisson(L/5)):
            off = 33+abs(r.normal(0, 34)); q = a+d*r.random()+nn*off*r.choice([-1, 1]); rr = r.lognormal(1.55, .4); C.append((*q, min(rr, 11), r.choice([1, 7, 7, 4], p=[.5, .25, .15, .1])))
    for e0, n0, n, sd in ((-760, -420, 55, 70), (1700, 60, 60, 80), (980, 1010, 40, 60), (-250, -640, 30, 50)):
        for _ in range(n): C.append((r.normal(e0, sd), r.normal(n0, sd*.7), min(r.lognormal(1.6, .4), 10), r.choice([1, 1, 4, 3])))
    for i in range(14):
        for j in range(9): C.append((1440+i*13+r.normal(0, 1.4), -330+j*13+i*2+r.normal(0, 1.4), r.uniform(3, 4.4), 2))
    for _ in range(2600): C.append((r.uniform(-1200, 1900), r.uniform(-620, 1100), r.lognormal(.25, .5), r.choice([3, 3, 3, 7])))
    for _ in range(34):
        e0, n0 = r.uniform(-1200, 1900), r.uniform(-620, 1100)
        for _ in range(r.integers(2, 13)): C.append((r.normal(e0, 26), r.normal(n0, 18), min(r.lognormal(1.35, .5), 10), r.choice([1, 1, 4, 7, 2])))
    hm = np.zeros((h, w), np.float32); kind = np.zeros((h, w), np.uint8); tone = np.zeros((h, w), np.float32); lump = noise(2.6, 11, 3)
    for e, n, rr, k in C:
        iy, ix = int(Y(n)), int(X(e))
        if 0 <= iy < h and 0 <= ix < w and (blocked[iy, ix] or river[iy, ix] < 27 or (rr > 2.6 and min(path[iy, ix], path2[iy, ix]) < rr+3)): continue
        x0, x1, y0, y1 = max(0, int(X(e-rr*1.3))), min(w, int(X(e+rr*1.3))+2), max(0, int(Y(n+rr*1.3))), min(h, int(Y(n-rr*1.3))+2)
        if x0 >= x1 or y0 >= y1: continue
        sl = np.s_[y0:y1, x0:x1]; sq = r.uniform(.8, 1.2); d = np.hypot((E[sl]-e)*sq, (N[sl]-n)/sq)/rr+(lump[sl]-.5)*1.0; hh = rr*1.5+1
        z = np.where(d < 1, hh*(.4+.6*np.sqrt(np.clip(1-d*d, 0, 1)))+(lump[sl]-.5)*rr*.9, 0); m = z > hm[sl]
        hm[sl] = np.where(m, z, hm[sl]); kind[sl] = np.where(m, k, kind[sl]); tone[sl] = np.where(m, r.uniform(-1, 1), tone[sl])
    def box(e, n, a, b, ang, eave, rise, k=5):
        t = math.radians(ang); u = (E-e)*math.cos(t)+(N-n)*math.sin(t); v = -(E-e)*math.sin(t)+(N-n)*math.cos(t); ins = (abs(u) < a/2) & (abs(v) < b/2); z = eave+rise*(1-abs(v)/(b/2)); m = ins & (z > hm)
        hm[m] = z[m]; kind[m] = k; tone[m] = np.cos(u[m]/1.2*2*np.pi)*.5
    box(1385, -70, 36, 11, 8, 6, 2.6); box(1369, -88, 26, 9, 98, 5, 2.2); box(1402, -86, 20, 8, 98, 4, 2); box(1335, -40, 15, 8, 30, 4, 2)
    for e, n, a, ang in ((1240, -215, 120, 18), (1190, -160, 110, 108), (1550, -190, 170, 8), (-560, -540, 130, 30), (-500, -470, 90, 120)):
        for t in np.arange(-a/2, a/2, 3.2):
            if r.random() > .12: z = math.radians(ang); box(e+t*math.cos(z), n+t*math.sin(z), 3.6, 2.0, ang+r.normal(0, 7), 1.5, .5, 6)
    gy, gx = np.gradient(hm*s); L = np.sqrt(gx*gx+gy*gy+1.3); li = np.clip((gx*.55+gy*.55+1.14*.63)/L, 0, 1); li = np.clip(li*1.12+(lump-.5)*.3+tone*.1, 0, 1)
    sh = np.zeros((h, w), np.float32)
    for q in range(1, int(20*s), max(1, int(s*.5))):
        d = int(round(q*.7071)); z = np.zeros_like(hm)
        if d: z[d:, d:] = hm[:h-d, :w-d]
        sh = np.maximum(sh, (z-q/s*.85 > hm+.2).astype(np.float32))
    sh = gaussian_filter(sh, .5*s); bare = hm < .2; g = lay(g, '#41230f', sh*.48*bare+np.clip(gaussian_filter((hm > 0).astype(np.float32), 1.8*s), 0, 1)*.14*bare)
    for k, (lo, mi, hi) in TR.items():
        t = li[..., None]; c = np.where(t < .5, hexc(lo)+(hexc(mi)-hexc(lo))*t*2, hexc(mi)+(hexc(hi)-hexc(mi))*(t*2-1))*(1-.3*sh[..., None]); g = np.where((kind == k)[..., None], c, g)
    return g
# ---- little soldiers, seen from above, heading up ----
Z = 160
ROME, CAR = '#2b6189', '#b02c1e'
def sprite(kind, r):
    im = Image.new('RGBA', (Z*2, Z*2)); d = ImageDraw.Draw(im); P = lambda x, y: (Z+x*Z, Z-y*Z)
    def ell(x, y, a, b, f, o=None, wd=0): d.ellipse((*P(x-a, y+b), *P(x+a, y-b)), fill=f, outline=o, width=wd)
    def line(x0, y0, x1, y1, f, wd): d.line((*P(x0, y0), *P(x1, y1)), fill=f, width=int(wd*Z))
    skin = ['#c48a5c', '#b47a4e', '#cf9a6c'][r.integers(3)]; bronze = '#c79a44'; ink = '#2c1a10'
    j = r.uniform(-.05, .05)
    def shield(x, y, a, b, f, rim='#f0dfb4', boss=True, ang=0):
        t = Image.new('RGBA', im.size); q = ImageDraw.Draw(t); q.ellipse((*P(x-a-.03, y+b+.03), *P(x+a+.03, y-b-.03)), fill=ink); q.ellipse((*P(x-a, y+b), *P(x+a, y-b)), fill=rim); q.ellipse((*P(x-a*.84, y+b*.76), *P(x+a*.84, y-b*.76)), fill=f)
        if boss: q.line((*P(x-a*.6, y), *P(x+a*.6, y)), fill=rim, width=int(.035*Z)); q.ellipse((*P(x-.07, y+.055), *P(x+.07, y-.055)), fill=bronze, outline=ink, width=2)
        t = t.rotate(ang, center=P(x, y), resample=Image.BICUBIC); im.alpha_composite(t)
    if kind in ('legion', 'gaul', 'african'):
        line(.36, -.35, .40+j, .95, ink, .065); line(.36, -.33, .40+j, .85, '#8a5a2e', .035); ell(.40+j, .90, .035, .09, '#d9dde0')
        tunic = {'legion': '#d8c9a6', 'gaul': skin if r.random() < .55 else '#7d5a3a', 'african': '#e8dcc0'}[kind]
        ell(0, -.04, .40, .25, ink); ell(0, -.04, .37, .22, tunic); ell(.32, .08, .1, .13, skin, ink, 2)
        if kind == 'legion': line(-.22, -.14, .22, .05, '#6d4a2a', .05)
        if kind == 'legion': shield(-.05, .31, .38, .235, ROME, ang=j*120)
        elif kind == 'gaul': shield(-.07, .30, .38, .22, [CAR, '#c0622b', '#7c2a22', '#c99537'][r.integers(4)], ang=r.uniform(-14, 14))
        else: shield(-.10, .29, .32, .26, CAR, rim='#e7c878', ang=0)
        if kind == 'gaul': ell(0, -.03, .19, .19, ink); ell(0, -.03, .165, .165, ['#b9853f', '#8a5427', '#d2a75a'][r.integers(3)]); ell(-.04, .02, .07, .06, '#e2bb74')
        else: ell(0, -.02, .20, .20, ink); ell(0, -.02, .175, .175, bronze); ell(-.05, .04, .08, .07, '#f0d690'); line(0, -.20, 0, .10, '#7b1f18' if kind == 'african' else '#20202a', .05)
    else:
        coat = {'numid': ['#b99a6b', '#8c6a45', '#cdbb98'], }.get(kind, ['#6b4023', '#4b2c1a', '#8a5a33', '#3a2a22'])[r.integers(3)]; lo = '#1f120b'
        pale = tuple(min(255, int(int(coat[i:i+2], 16)*1.28+14)) for i in (1, 3, 5)); dark = tuple(int(int(coat[i:i+2], 16)*.72) for i in (1, 3, 5))
        def body(g, f):
            d.polygon([P(x, y) for x, y in ((-.045-g, -.62), (.045+g, -.62), (.085+g+j, -.80), (.03+g+j*2, -1.0-g), (-.03-g+j*2, -1.0-g), (-.07-g+j, -.80))], fill=lo)
            ell(0, -.40, .215+g, .27+g, f); ell(0, .10, .20+g, .30+g, f); d.polygon([P(x, y) for x, y in ((-.205-g, -.42), (.205+g, -.42), (.19+g, .14), (-.19-g, .14))], fill=f)
            d.polygon([P(x, y) for x, y in ((-.15-g, .28), (.15+g, .28), (.085+g+j, .70), (-.085-g+j, .70))], fill=f); d.polygon([P(x, y) for x, y in ((-.10-g+j, .66), (.10+g+j, .66), (.05+g+j*1.4, .97+g), (-.05-g+j*1.4, .97+g))], fill=f)
            for q in (-1, 1): d.polygon([P(x, y) for x, y in ((q*.05+j, .70), (q*(.13+g)+j, .62), (q*.10+j, .76))], fill=f)
        body(.03, lo); body(0, coat); ell(.09, -.40, .08, .2, dark); ell(-.08, -.38, .07, .2, pale); ell(-.08, .12, .05, .18, pale); line(0, .22, j, .76, lo, .05); line(-.02+j, .74, -.02+j*1.3, .90, pale, .03)
        col = {'numid': '#efe3c8', 'rhorse': ROME, 'chorse': CAR}[kind]; line(.36, -.35, .42, 1.02, ink, .05); line(.36, -.33, .42, .98, '#a8763f', .025)
        ell(0, -.08, .33, .19, ink); ell(0, -.08, .30, .165, col); shield(-.33, .02, .17, .20, {'numid': '#c9a06a', 'rhorse': '#e6d6ae', 'chorse': '#e0b45a'}[kind], rim={'numid': '#8c6038', 'rhorse': ROME, 'chorse': CAR}[kind], boss=kind != 'numid'); ell(0, -.08, .17, .17, ink); ell(0, -.08, .145, .145, '#4a2c1a' if kind == 'numid' else bronze); ell(-.04, -.03, .06, .05, '#7a5234' if kind == 'numid' else '#f0d690')
    return im
KIND = {'roman-horse': 'rhorse', 'allied-horse': 'rhorse', 'legions': 'legion', 'centre': 'gaul', 'africans-left': 'african', 'africans-right': 'african', 'hasdrubal': 'chorse', 'numidians': 'numid'}
FIGHT = {'legions', 'centre', 'allied-horse', 'numidians', 'hasdrubal'}
def figures(im, step, jit):
    """One figure each `step` metres. Shadows first, so that no man stands in his neighbour's shade."""
    r = np.random.default_rng(2); spr = {}; todo = []; size = step*1.04
    for u in U:
        k = KIND[u['id']]; horse = k in ('rhorse', 'chorse', 'numid'); st = step*(1.18 if horse else 1); dp = st*(1.75 if horse else 1.12)
        nx, ny = max(2, round(u['front_m']/st)), max(1, round(u['depth_m']/dp))
        for iy in range(ny):
            for ix in range(nx):
                v = (ix+.5+(.5*(iy % 2) if not jit else r.normal(0, .16)+.5*(iy % 2)))/nx-.5; a = (.5-(iy+.5)/ny)*u['depth_m']; loose = 2.2 if k == 'numid' else 1
                a += r.normal(0, st*(.07+.10*jit)*loose) + (r.normal(0, st*.28) if iy == 0 and u['id'] in FIGHT else 0); v += r.normal(0, .05+.08*(loose-1))*st/u['front_m']
                e, n = put(u, v, a); px, py = X(e), Y(n)
                if -60 < px < w+60 and -60 < py < h+60: todo.append((py, px, k, r.integers(6), u['facing']+r.normal(0, 5+9*(k in('gaul', 'numid'))), size*(1.5 if horse else 1)))
    sh = Image.new('L', (w, h)); d = ImageDraw.Draw(sh)
    for py, px, k, _, f, z in todo: q = z*s*.40; o = z*s*.17; d.ellipse((px-q+o, py-q*.8+o, px+q+o, py+q*.8+o), fill=135)
    sh = sh.filter(ImageFilter.GaussianBlur(max(.6, step*s*.05))); im.paste(Image.new('RGB', (w, h), '#2a1509'), (0, 0), sh)
    for py, px, k, v, f, z in sorted(todo, key=lambda t: t[0]):
        key = (k, int(v), round(f/6)*6, round(z, 1))
        if key not in spr:
            b = sprite(k, np.random.default_rng(int(v)+11)); b = b.rotate(-key[2], resample=Image.BICUBIC); q = max(6, int(z*s*2.0)); spr[key] = b.resize((q, q), Image.LANCZOS)
        b = spr[key]; im.paste(b, (int(px-b.width/2), int(py-b.height/2)), b)
    return len(todo)
def tiles(im):
    """Raised tiles: each stands for 1,000 foot or 500 horse."""
    SS2 = 1; n = 0
    hm = np.zeros((h, w), np.float32); col = np.asarray(im).astype(np.float32).copy(); lab = []
    for u in U:
        k = KIND[u['id']]; horse = k in ('rhorse', 'chorse', 'numid'); cnt = max(1, round(u['men']/(500 if horse else 1000))); ny = max(1, round(math.sqrt(cnt*u['depth_m']/u['front_m']))); nx = math.ceil(cnt/ny); left = cnt
        c = {'rhorse': '#3d6a88', 'legion': ROME, 'numid': '#c77a35', 'gaul': '#b5412a', 'african': '#8c2219', 'chorse': CAR}[k]
        for iy in range(ny):
            m = min(nx, left); left -= m
            for ix in range(m):
                v = (ix+.5+(nx-m)/2)/nx-.5; e, nn = put(u, v, (.5-(iy+.5)/ny)*u['depth_m']); slope = -8*u.get('bow_m', 0)*v/u['front_m']; f = u['facing']-math.degrees(math.atan(slope)) if False else u['facing']+math.degrees(math.atan(-slope))*1
                lab.append((e, nn, f, u['front_m']/nx*.9, min(u['depth_m']/ny*.88, u['front_m']/nx*1.15), c, k)); n += 1
    for e, nn, f, a, b, c, k in lab:
        R = max(a, b); x0, x1, y0, y1 = max(0, int(X(e-R))), min(w, int(X(e+R))), max(0, int(Y(nn+R))), min(h, int(Y(nn-R)))
        if x0 >= x1 or y0 >= y1: continue
        sl = np.s_[y0:y1, x0:x1]; t = math.radians(f); dx, dy = E[sl]-e, N[sl]-nn; v = dx*math.sin(t)+dy*math.cos(t); p = dx*math.cos(t)-dy*math.sin(t); rr = min(a, b)*.16
        qx, qy = abs(p)-a/2+rr, abs(v)-b/2+rr; sd = np.hypot(np.maximum(qx, 0), np.maximum(qy, 0))+np.minimum(np.maximum(qx, qy), 0)-rr
        bev = min(a, b)*.13; z = np.clip(-sd/bev, 0, 1); z = np.sqrt(1-(1-z)**2)*min(a, b)*.16; U0, V0 = p/(a/2), v/(b/2); carve = np.zeros_like(z)
        if k in ('legion', 'african', 'gaul'):
            for q in (-.5, 0, .5):
                for o in (-.36, .36): carve = np.maximum(carve, np.clip((1-np.hypot((U0-q)/.19, (V0-o)/.26))*4, 0, 1)-np.clip((1-np.hypot((U0-q)/.06, (V0-o)/.08))*4, 0, 1))
        else: carve = np.clip((.13-abs(U0-V0*.8)/1.3)*14, 0, 1)*(np.maximum(abs(U0), abs(V0)) < .74)
        ins = sd < 0; hm[sl] = np.where(ins, z-carve*min(a, b)*.035, hm[sl]); base = hexc(c)*(1+.05*math.sin(e*12.9+nn*4.1)); cc = base*(1-carve[..., None])+hexc('#f0dcb0')*carve[..., None]; aa = np.clip(-sd*s+.5, 0, 1)[..., None]; col[sl] = col[sl]*(1-aa)+cc*aa
    gy, gx = np.gradient(hm*s); L = np.sqrt(gx*gx+gy*gy+1); li = (gx*.5+gy*.5+.71)/L; on = hm > .05; sh = np.zeros((h, w), np.float32)
    for q in range(1, int(26*s), max(1, int(s))):
        d = int(q*.7071); z = np.zeros_like(hm); z[d:, d:] = hm[:h-d, :w-d] if d else hm; sh = np.maximum(sh, (z*2.0-q/s > hm*2+.3).astype(np.float32))
    sh = gaussian_filter(sh, 1.0*s)*(~on); col = col*(1-.5*sh[..., None]); col = np.where(on[..., None], col*np.clip(.55+li*.64, .4, 1.35)[..., None]*(1+(noise(5, 91, 3)-.5)*.22)[..., None], col)
    return Image.fromarray(np.clip(col, 0, 255).astype(np.uint8)), n
def dust(im, amount):
    a = np.zeros((h, w), np.float32); r = np.random.default_rng(8)
    def puff(e, n, rad, k):
        nonlocal a
        x0, x1, y0, y1 = max(0, int(X(e-rad*2.4))), min(w, int(X(e+rad*2.4))), max(0, int(Y(n+rad*2.4))), min(h, int(Y(n-rad*2.4)))
        if x0 < x1 and y0 < y1: sl = np.s_[y0:y1, x0:x1]; a[sl] += k*np.exp(-((E[sl]-e)**2+(N[sl]-n)**2)/rad**2)
    for u in U:
        if u['id'] in ('centre', 'numidians', 'hasdrubal'):
            for _ in range(int(u['front_m']/9)): v = r.uniform(-.5, .5); e, n = put(u, v, u['depth_m']/2+r.normal(4, 14)); puff(e+r.normal(12, 12), n-r.normal(6, 10), r.uniform(12, 34), .20)
        if u['id'] in ('hasdrubal', 'numidians'):
            for _ in range(60): e, n = put(u, r.uniform(-.5, .5), -u['depth_m']/2-abs(r.normal(0, 60))); puff(e, n, r.uniform(18, 44), .12)
    a = np.clip(a, 0, 1.1)*np.clip((noise(46, 95, 5)-.28)*2.0, 0, 1)*amount; g = np.asarray(im).astype(np.float32); return Image.fromarray(lay(g, '#ecd9b0', np.clip(a, 0, .72)).astype(np.uint8))
F = '/home/me/hannibal/node_modules/@fontsource/'
def names(im, mode):
    o = im.resize((W, H), Image.LANCZOS); d = ImageDraw.Draw(o); k = 1 if width > 1000 else 1.2; big = ImageFont.truetype(F+'cinzel/files/cinzel-latin-700-normal.woff', int(20*k)); sm = ImageFont.truetype(F+'alegreya-sans/files/alegreya-sans-latin-700-normal.woff', int(18*k))
    for u in U:
        if tag == 'near' and u['id'] not in ('legions', 'centre') or tag == 'horse' and u['id'] not in ('allied-horse', 'numidians'): continue
        c = ROME if u['side'] == 'rome' else '#8f2018'; side = -1 if u['side'] == 'carthage' else 1
        e, n = put(u, 0, -u['depth_m']/2-(34 if width > 1000 else 13)-(70 if u['id'] == 'hasdrubal' else 0)); x, y = X(e)/SS, Y(n)/SS
        if u['id'] == 'allied-horse': y -= 22
        if u['id'] == 'legions' and width < 1000: x, y = 800, 96
        if u['id'] == 'centre' and width < 1000: x, y = 800, 822
        if u['id'] == 'allied-horse' and width < 1000: x, y = 800, 72
        if u['id'] == 'numidians' and width < 1000: x, y = 800, 838
        if not (40 < x < W-40 and 30 < y < H-50): continue
        t = u['name']; wd = d.textlength(t, font=big); y -= 34 if side > 0 else 0
        if width < 1000:
            q = f"{u['men']:,}"; a = wd+d.textlength(q, font=sm)+44; d.rectangle((x-a/2+4, y-6, x+a/2+4, y+36), fill='#5b3a20'); d.rectangle((x-a/2, y-10, x+a/2, y+32), fill='#f3e6c4', outline='#3b2413'); d.rectangle((x-a/2, y-10, x-a/2+7, y+32), fill=c); d.text((x-a/2+19, y-4), t, font=big, fill=c); d.text((x+a/2-14-d.textlength(q, font=sm), y), q, font=sm, fill='#2c1a10'); continue
        d.text((x-wd/2, y), t, font=big, fill=c, stroke_width=3, stroke_fill='#f3e4bf'); q = f"{u['men']:,}"; wd = d.textlength(q, font=sm); d.text((x-wd/2, y+23*k), q, font=sm, fill='#2c1a10', stroke_width=3, stroke_fill='#f3e4bf')
    for u in U:  # standards
        if mode == 'tiles' and u['id'] not in ('legions', 'centre'): continue
        e, n = put(u, 0, -u['depth_m']*.1); x, y = X(e)/SS, Y(n)/SS; z = (13 if width > 1000 else 26)
        if not (30 < x < W-30 and 40 < y < H-10): continue
        if width < 1000 and u['id'] in ('allied-horse', 'numidians'): continue
        c = ROME if u['side'] == 'rome' else '#a32c20'; d.line((x+4, y+3, x+z*1.5, y+z*.9), fill='#3b2413', width=max(2, z//6)); d.line((x, y, x, y-z*2.5), fill='#3b2413', width=max(3, z//4)); d.line((x-z*.95, y-z*2.3, x+z*.95, y-z*2.3), fill='#c79a44', width=max(3, z//4))
        d.polygon([(x-z*.8, y-z*2.2), (x+z*.8, y-z*2.2), (x+z*.8, y-z*.8), (x+z*.4, y-z*1.0), (x, y-z*.75), (x-z*.4, y-z*1.0), (x-z*.8, y-z*.8)], fill=c, outline='#f3e4bf'); q = z*.3; d.ellipse((x-q, y-z*1.6-q, x+q, y-z*1.6+q), fill='#f3d98c')
    return o
blocked = np.zeros((h, w), bool); tr = np.zeros((h, w), np.float32)
for u in U: m = mask(outline(u, 10)); blocked |= m > 0; tr = np.maximum(tr, np.exp(-np.clip(-m, 0, None)/55))
g, warp = ground(); g = lay(g, '#a67d4a', tr*np.clip(.25+(noise(18, 96, 4)-.35)*1.2, 0, .55)); g = plants(g, blocked); g = g*(1+(noise(40, 61, 5)-.5)*.1)[..., None]
base = Image.fromarray(np.clip(g, 0, 255).astype(np.uint8))
if width < 1000:
    r = np.random.default_rng(31); d = ImageDraw.Draw(base); dens = noise(55, 105, 4); k = s/4
    for _ in range(int(width*width*.035)):
        x, y = r.integers(0, w), r.integers(0, h)
        if r.random() > (dens[y, x]-.32)*2.4: continue
        if r.random() < .13:
            q = r.lognormal(.9, .45)*k; d.ellipse((x-q*.7+q*.5, y-q*.5+q*.5, x+q+q*.5, y+q*.6+q*.5), fill='#7d5d36'); d.ellipse((x-q, y-q*.7, x+q, y+q*.7), fill='#b5a27c'); d.ellipse((x-q*.8, y-q*.6, x+q*.3, y+q*.2), fill='#dccba3'); continue
        c = ['#9a8c48', '#857a3c', '#bba75c', '#a8884a'][r.integers(4)]; z = r.uniform(3, 8)*k
        d.ellipse((x-z*.5, y-z*.1, x+z*.9, y+z*.6), fill='#a98550')
        for t in r.uniform(-1.1, 1.1, 6): d.line((x, y, x+z*math.sin(t), y-z*math.cos(t)), fill=c, width=max(1, int(1.1*k)))
    base = base.filter(ImageFilter.GaussianBlur(.7))
base.resize((W, H), Image.LANCZOS).save(f'{D}/{tag}-ground.png')
for mode in ('painted', 'mass', 'tiles'):
    im = base.copy()
    if mode != 'tiles':
        a = np.asarray(im).astype(np.float32)
        for u in U: a = lay(a, '#2d2a28' if u['side'] == 'rome' else '#4e2415', soft(mask(outline(u, 3)), 16)*.30*(.2 if KIND[u['id']] == 'numid' else 1))
        im = Image.fromarray(a.astype(np.uint8)); n = figures(im, 15 if mode == 'painted' else 6.2, mode == 'mass')
        if width > 1000:
            a = np.asarray(im).astype(np.float32)
            for u in U:
                c = {'rome': '#1f6398', 'carthage': '#c02a18'}[u['side']] if KIND[u['id']] != 'numid' else '#d98a3a'
                a = lay(a, c, soft(mask(outline(u, 0))+(noise(16, 120, 3)-.5)*16, 10)*(.31 if KIND[u['id']] != 'numid' else .2))
            im = Image.fromarray(a.astype(np.uint8))
    else: im, n = tiles(im)
    im = dust(im, .8 if mode == 'mass' else .55 if mode == 'painted' else .3); names(im, mode).save(f'{D}/{tag}-{mode}.png'); print(tag, mode, n, flush=True)
