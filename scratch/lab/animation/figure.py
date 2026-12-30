"""Hannibal for the anime test: 1.85 m tall, looks along -y. Parts are separate so each gets its own flat colours."""
import numpy as np, math
from sculpt import grid, mesh, cap, sph, ell, smin, smax, step, chain
H = .0085
def rot(a, b, L1, L2, bend):   # elbow between shoulder a and hand b
    a, b = np.array(a, float), np.array(b, float); d = b-a; D = min(np.linalg.norm(d), (L1+L2)*.999); u = d/np.linalg.norm(d)
    x = (L1**2-L2**2+D**2)/(2*D); h = math.sqrt(max(L1**2-x*x, 0)); v = np.array(bend, float); v -= u*(v@u); v /= np.linalg.norm(v)
    return a+u*x+v*h, a+u*D
def head(h=.0042):
    """Head and helmet round the middle of the skull, in metres; closed helmet with nose guard as in the studio's pictures."""
    s = .118; lo, hi = (-.17, -.19, -.24), (.17, .19, .19)
    p = X, Y, Z = grid(lo, hi, h); A = np.abs(X); out = {}
    o = ell(p, (0, .008, .03), (.115, .142, .128))
    low = cap((A, Y, Z), (.035, -.055, -.05), (.030, -.075, -.145), .078, .058)         # cheek plates, coming forward
    shell = smin(o, low, .05)
    back = smin(shell, ell(p, (0, .055, -.075), (.098, .085, .09)), .05)
    inn = smin(ell(p, (0, .008, .02), (.102, .128, .115)), cap((A, Y, Z), (.03, -.045, -.05), (.026, -.06, -.17), .068, .050), .05)
    sh = smax(back, -inn, .006); sh = smax(sh, -(Z+.150+.10*step(-.02, .1, Y)*-1.0+.0*A), .008)
    # the opening: two eyes and a slit for the mouth, with a nose guard between
    eye = ell((A, Y*0, Z), (.044, 0, .002), (.037, 1, .021)); eye = np.maximum(eye, Y+.02)
    slit = np.maximum(np.maximum(A-(.016+.10*np.clip(-.045-Z, 0, 1)*.35), Z+.030), Y+.02)
    nose = smax(cap((A, Y*0, Z), (0, 0, .06), (0, 0, -.045), .013, .009), Y+.02, .005)
    hole = np.minimum(eye, slit); hole = smax(hole, -nose, .004)
    sh = smax(sh, -hole, .005)
    rim = np.maximum(np.abs(smax(back, -inn, .006)-.0), 0)
    brow = smax(smax(back-.007, -inn, .004), np.abs(Z-(.036+.040*np.exp(-(A/.035)**2)-.10*step(0, .15, Y)))-.0065, .004)
    ridge = smax(smax(back-.010, -inn, .004), np.maximum(A-.007, .03-Z), .004)
    out['helmet'] = mesh(smin(smin(sh, brow, .004), ridge, .006), lo, h)
    f = smin(ell(p, (0, .006, .01), (.092, .112, .11)), ell(p, (0, -.030, -.07), (.066, .074, .085)), .04)
    f = smin(f, cap(p, (0, -.095, .02), (0, -.122, -.036), .010, .017), .015)
    f = smin(f, cap(p, (0, .02, -.08), (0, .035, -.24), .060, .066), .03)
    out['skin'] = mesh(f, lo, h)
    b = smin(ell(p, (0, -.058, -.128), (.040, .047, .050)), chain((A, Y, Z), [(0, -.113, -.062), (.028, -.100, -.074), (.036, -.088, -.115)], [.009, .011, .010], .02), .02)
    b = smax(b, -ell((A, Y, Z), (0, -.12, -.083), (.020, .04, .007)), .004)
    out['beard'] = mesh(b, lo, h)
    # holder of the crest
    r = np.hypot(Y-.01, Z-.03); th = np.arctan2(Y-.01, Z-.03)
    out['holder'] = mesh(smax(smax(np.abs(r-.146)-.012, A-.013, .004), np.abs(th-.25)-.95, .01), lo, h)
    return out
def crest(t, wind, amp=1., n=74, k=10, seed=2):
    """The crest as pointed locks, each a wave that runs from root to tip. Returns (points, radii)."""
    r = np.random.default_rng(seed); th = np.sort(r.uniform(-.65, 1.25, n)); x = r.uniform(-.012, .012, n); s = np.linspace(0, 1, k)
    P = np.zeros((n, k, 3)); W = np.asarray(wind, float)
    L = (.17+.30*np.clip((th+.4)/1.6, 0, 1))*r.uniform(.8, 1.2, n); ph = r.uniform(0, 1.2, n)
    P[:, 0] = np.c_[x, .01+.150*np.sin(th), .03+.150*np.cos(th)]
    dirn = np.c_[x*3, np.sin(th), np.cos(th)]
    for i in range(1, k):
        u = s[i]; w = min(1, u*1.7)
        wave = np.c_[np.sin(t*9-u*5+ph+th), 0*th, np.sin(t*11-u*6+ph*1.5+th*2)]*.55*u*amp
        d = dirn*(1-w)+(W+wave)*w; d /= np.linalg.norm(d, axis=1)[:, None]
        P[:, i] = P[:, i-1]+d*(L/(k-1))[:, None]
    R = np.outer(r.uniform(.010, .017, n), np.sin(np.pi*np.clip(s*.80+.17, 0, 1))**.8*(1-s**4)+.02)
    return P, R
def tubes(P, R, sides=6):
    n, k, _ = P.shape; T = np.gradient(P, axis=1); T /= np.linalg.norm(T, axis=2)[..., None]+1e-9
    U = np.cross(T, [1., .1, .05]); U /= np.linalg.norm(U, axis=2)[..., None]+1e-9; V = np.cross(T, U)
    a = np.arange(sides)*2*np.pi/sides
    v = P[:, :, None]+R[:, :, None, None]*(np.cos(a)[None, None, :, None]*U[:, :, None]*.45+np.sin(a)[None, None, :, None]*V[:, :, None])
    idx = np.arange(n*k*sides).reshape(n, k, sides); q0 = idx[:, :-1]; q1 = idx[:, 1:]
    A, B, C, D = q0, np.roll(q0, -1, 2), np.roll(q1, -1, 2), q1
    return v.reshape(-1, 3), np.concatenate([np.stack([A, B, C], -1).reshape(-1, 3), np.stack([A, C, D], -1).reshape(-1, 3)]).astype(np.int32)
def trunk(P={}, h=H):
    """Body for one pose. Hands are given; elbows follow. hipx, lean: the stance."""
    hr = P.get('hand_r', (-.34, -.10, .88)); hl = P.get('hand_l', (.36, -.06, .84)); lean = P.get('lean', 0.); tw = P.get('twist', 0.)
    lo, hi = (-.95, -.75, -.02), (.95, .55, 2.35); out = {}
    p0 = X, Y, Z = grid((-.55, -.36, .0), (.55, .36, 1.66), h); l0 = (-.55, -.36, .0)
    up = step(.95, 1.45, Z); Xs = X-lean*up*.2; c, s = np.cos(tw*up), np.sin(tw*up); X1 = Xs*c+Y*s; Y1 = -Xs*s+Y*c; p = (X1, Y1, Z); A = np.abs(X1)
    t = ell(p, (0, .0, 1.335), (.198, .125, .185)); t = smin(t, ell(p, (0, .0, 1.06), (.126, .098, .17)), .13)
    t = smin(t, ell((A, Y1, Z), (.075, -.085, 1.355), (.085, .050, .062)), .03)
    for zz, w in ((1.235, .030), (1.180, .030), (1.125, .030)): t = smin(t, ell((A, Y1, Z), (.036, -.098, zz), (.036, .024, w)), .018)
    t = smin(t, np.maximum(np.abs(t+.0)-.012, np.abs(Z-.985)-.016), .01)
    cu = smax(t, .965-Z, .01); cu = smax(cu, Z-1.50, .02); cu = smax(cu, -cap((A, Y1, Z), (.20, 0, 1.42), (.40, 0, 1.40), .075, .10), .015)
    out['cuirass'] = mesh(cu, l0, h)
    an = np.arctan2(X1, -Y1); r = np.sqrt((X1*.86)**2+(Y1*1.05)**2)
    R = .122+(.99-Z)*.17+.010*np.abs(np.sin(an*9))
    sk = np.maximum(np.abs(r-R)-.010, np.maximum(Z-.985, .66+.02*np.cos(an*18)-Z)); out['strips'] = mesh(sk, l0, h)
    R2 = .112+(.99-Z)*.205+.012*np.sin(an*13); out['tunic'] = mesh(np.maximum(np.abs(r-R2)-.008, np.maximum(Z-.97, .585-Z)), l0, h)
    legs = None; gre = None; boot = None
    for sg, (fx, fy) in ((1, P.get('foot_l', (.17, -.12))), (-1, P.get('foot_r', (-.17, .10)))):
        hip = (sg*.09, 0, .92); an_ = (fx, fy, .10); kn, _ = rot(hip, an_, .44, .41, (sg*.3, -1, 0))
        l = smin(cap((X, Y, Z), hip, kn, .092, .062), cap((X, Y, Z), kn, an_, .060, .040), .03)
        l = smin(l, ell((X, Y, Z), tuple(np.array(kn)*.62+np.array(an_)*.38+np.array([0, .03, 0])), (.055, .058, .12)), .04); legs = l if legs is None else np.minimum(legs, l)
        g = smin(cap((X, Y, Z), tuple(kn+np.array([0, -.012, .03])), tuple(np.array(an_)+np.array([0, -.008, .02])), .068, .049), sph((X, Y, Z), tuple(kn+np.array([0, -.02, .01])), .072), .02); g = np.maximum(g, Y-(kn[1]+(an_[1]-kn[1])*np.clip((kn[2]-Z)/(kn[2]-.1), 0, 1))-.030)
        gre = g if gre is None else np.minimum(gre, g)
        b = cap((X, Y, Z), (fx, fy+.02, .045), (fx+sg*.03, fy-.15, .03), .046, .036); boot = b if boot is None else np.minimum(boot, b)
    out['legs'] = mesh(legs, l0, h); out['greaves'] = mesh(gre, l0, h); out['boots'] = mesh(smax(boot, -Z-.0, .01), l0, h)
    X, Y, Z = grid(lo, hi, h*1.35); q = (X, Y, Z); arm = pad = brc = None
    for sg, hd in ((1, hl), (-1, hr)):
        ct, st = math.cos(tw), math.sin(tw); sx = sg*.205; sh = np.array([sx*ct-0*st+lean*.2, sx*st, 1.430]); el, hd = rot(sh, hd, .30, .27, P.get('bend_l' if sg > 0 else 'bend_r', (sg*.6, .8, -.2)))
        a = smin(cap(q, sh, el, .058, .042), cap(q, el, hd, .045, .027), .02); a = smin(a, ell(q, tuple(sh*.55+el*.45), (.060, .060, .075)), .03); a = smin(a, sph(q, hd+(hd-el)*.06, .027), .02)
        arm = a if arm is None else np.minimum(arm, a)
        b = cap(q, el*.55+hd*.45, el*.12+hd*.88, .053, .042); brc = b if brc is None else np.minimum(brc, b)
        s_ = smin(sph(q, sh+np.array([sg*.005, 0, .012]), .074), cap(q, sh, sh*.62+el*.38, .070, .076), .02); s_ = np.maximum(s_, -(np.abs(np.sin(np.arctan2(Y-sh[1], X-sh[0]+1e-6)*5))-.0)*0+s_)
        pad = s_ if pad is None else np.minimum(pad, s_)
        out['_hand' if sg < 0 else '_handl'] = hd+(hd-el)*.17; out['_el' if sg < 0 else '_ell'] = el
    # cloth rolled round the neck and drawn to a brooch on his right shoulder
    X1 = X-lean*.2; an = np.arctan2(X1, -(Y-.03)); wr = None
    for k in range(4):
        rx, ry = .135+.030*k, .105+.022*k; r = np.sqrt((X1/rx)**2+((Y-.03)/ry)**2); zz = 1.545-.020*k-(.050+.034*k)*np.exp(-(an-.15)**2/.9)+.008*np.sin(an*4+k*2)
        c_ = np.sqrt(((r-1)*(rx+ry)/2)**2+((Z-zz)*.8)**2)-(.026+.005*np.sin(an*3+k)); wr = c_ if wr is None else smin(wr, c_, .010)
    out['wrap'] = mesh(wr, lo, h*1.35); out['brooch'] = mesh(ell(q, (-.135+lean*.2, -.130, 1.475), (.040, .018, .040)), lo, h*1.35)
    # fingers of the right fist
    out['arms'] = mesh(arm, lo, h*1.35); out['bracers'] = mesh(brc, lo, h*1.35); out['pads'] = mesh(pad, lo, h*1.35)
    return out
def sword(h=.006):
    """A short, slightly waisted blade along +z from the hand."""
    lo, hi = (-.12, -.05, -.14), (.12, .05, .80); X, Y, Z = grid(lo, hi, h)
    w = .026+.010*np.sin((Z-.1)*4.6); w = np.where(Z > .60, np.maximum(w*(1-(Z-.60)/.17), 0), w)
    bl = np.maximum(np.maximum(np.abs(X)/np.maximum(w, 1e-3)-1, 0)*.03+np.abs(Y)-.008*(1-np.abs(X)/np.maximum(w, 1e-3)), np.maximum(.05-Z, Z-.77))
    hi_ = np.minimum(np.minimum(cap((X, Y, Z), (0, 0, -.08), (0, 0, .05), .014, .014), cap((X, Y, Z), (-.055, 0, .055), (.055, 0, .055), .013, .013)), sph((X, Y, Z), (0, 0, -.10), .025))
    return {'blade': mesh(bl, lo, h), 'hilt': mesh(hi_, lo, h)}
def fist(h=.0035):
    """A right hand closed round a grip that runs along z. The knuckles look along -x, the arm comes from +x."""
    lo, hi = (-.075, -.075, -.07), (.075, .075, .07); q = X, Y, Z = grid(lo, hi, h); d = None
    for i in range(4):
        z = -.036+.0235*i; r = .0290-.0012*abs(i-1.6); a = np.linspace(-2.75, 1.05, 7); pts = [(-math.cos(x)*r*1.12, math.sin(x)*r, z+.004*math.sin(x)) for x in a]
        c = chain(q, pts, [.0128]*6+[.0112], .002); d = c if d is None else smin(d, c, .004)
    d = smin(d, chain(q, [(.030, .012, .030), (.012, .034, .046), (-.020, .037, .036)], [.016, .0145, .012], .006), .005)
    d = smin(d, ell(q, (.030, -.006, -.002), (.028, .034, .046)), .014)
    return mesh(d, lo, h)
