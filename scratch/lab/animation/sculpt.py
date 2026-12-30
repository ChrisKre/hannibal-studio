"""Hannibal as formulas. Every part of him is a signed distance field, turned into a mesh
by marching cubes. The face takes a pose (jaw, brows, lids, ...) and is sculpted anew for each frame.
Head units: the head is about 2 wide; he looks along -y, z is up."""
import numpy as np
from skimage.measure import marching_cubes
F = np.float32

def ln(x, y, z): return np.sqrt(x*x + y*y + z*z)
def ell(p, c, r):
    x, y, z = [(p[i]-c[i])/r[i] for i in range(3)]
    k0 = ln(x, y, z); k1 = ln(x/r[0], y/r[1], z/r[2])
    return k0*(k0-1)/np.maximum(k1, 1e-6)
def sph(p, c, r): return ln(p[0]-c[0], p[1]-c[1], p[2]-c[2]) - r
def cap(p, a, b, ra, rb):
    a = np.array(a, F); b = np.array(b, F); d = b-a
    t = np.clip(((p[0]-a[0])*d[0]+(p[1]-a[1])*d[1]+(p[2]-a[2])*d[2])/max(float(d@d), 1e-9), 0, 1)
    return ln(p[0]-a[0]-t*d[0], p[1]-a[1]-t*d[1], p[2]-a[2]-t*d[2]) - (ra+(rb-ra)*t)
def smin(a, b, k):
    h = np.maximum(k-np.abs(a-b), 0)/k
    return np.minimum(a, b) - h*h*k*.25
def smax(a, b, k): return -smin(-a, -b, k)
def step(a, b, x):
    t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def chain(p, pts, rs, k=.03):
    d = None
    for i in range(len(pts)-1):
        c = cap(p, pts[i], pts[i+1], rs[i], rs[i+1]); d = c if d is None else smin(d, c, k)
    return d

def grid(lo, hi, h):
    ax = [np.arange(lo[i], hi[i]+h, h, dtype=F) for i in range(3)]
    return np.meshgrid(*ax, indexing='ij', sparse=False)
def mesh(d, lo, h):
    v, f, n, _ = marching_cubes(d, 0, spacing=(h, h, h))
    return (v+np.array(lo)).astype(F), f[:, ::-1].astype(np.int32)

EYE = (.315, -.60, .07); ER = .255
REST = dict(jaw=0, wide=0, smile=0, brow_l=0, brow_r=0, frown=.35, lid_l=.62, lid_r=.62, low=.12,
            nose=0, puff=0, squint=0, pout=0, hat=0)

def face(P, h=.022):
    """Skin, beard, brows, teeth and tongue for one pose."""
    q = {**REST, **P}
    lo, hi = (-1.05, -1.4, -1.6), (1.05, .95, 1.0)
    X, Y, Z = grid(lo, hi, h)
    A = np.abs(X)
    j = q['jaw']
    # an open jaw pulls everything below the mouth down and a little back
    dz = .42*j*step(-.50, -.78, Z)
    Zj = Z+dz; Yj = Y-.10*j*step(-.5, -1.1, Z)
    p = (A, Yj, Zj); u = (A, Y, Z)
    d = ell(u, (0, .05+.06*q['hat'], .28-.42*q['hat']), (.84-.05*q['hat'], .92-.06*q['hat'], .84))
    d = smin(d, ell(p, (0, -.10, -.36), (.62, .70, .70)), .28)
    d = smin(d, cap(p, (0, .15, -.6), (0, .3, -1.7), .42, .47), .18)
    ck = .06*q['smile']+.05*q['squint']
    d = smin(d, sph(u, (.44, -.52, -.24+ck), .235+.05*q['puff']+.02*q['smile']), .20)
    # brow ridge, sockets
    bl = np.where(X > 0, q['brow_l'], q['brow_r'])
    d = smin(d, chain((A, Y, Z-.10*bl), [(.10, -.80, .27), (.36, -.80, .34), (.62, -.60, .27)], [.10, .11, .08], .08), .10)
    d = smax(d, -ell(u, (.33, -.92, .06), (.25, .22, .22)), .14)
    # nose: long, a little hooked
    n = q['nose']
    tip = (0, -1.13, -.20+.07*n)
    nd = chain(u, [(0, -.80, .26), (0, -.98, .06), tip], [.085, .115, .150], .07)
    nd = smin(nd, sph(u, (.125+.02*n, -.985, -.235+.05*n), .088+.012*n), .07)
    nd = smax(nd, -sph(u, (.065, -1.04, -.345+.05*n), .040+.012*n), .04)
    d = smin(d, nd, .09)
    # ears
    d = smin(d, ell(u, (.86, .06, -.02), (.09, .15, .22)), .05)
    # lids: a shell round the eyeball with a slit that opens
    ex, ey, ez = A-EYE[0], Y-EYE[1], Z-EYE[2]
    R = ln(ex, ey, ez)
    shell = np.abs(R-(ER+.022))-.024
    lid = np.where(X > 0, q['lid_l'], q['lid_r'])
    ang = np.arctan2(ez, -ey)                           # height on the ball as an angle
    top = -.42 + 1.15*lid - .30*(ex/ER)**2*lid + .10*q['frown']*(ex/ER)
    bot = -.45 - .28*np.minimum(lid, 1)*(1-(ex/ER)**2) + .45*q['low'] + .35*q['squint']
    upper = smax(shell, (top-ang)*ER*.9, .03)
    lower = smax(shell, (ang-bot)*ER*.9, .03)
    upper = np.where(ey < .06, upper, 9); lower = np.where(ey < .06, lower, 9)
    hole = smax(R-(ER+.012), -9, .01)
    d = smax(d, -hole, .02)
    d = smin(d, smin(upper, lower, .012), .045)
    # mouth: the hollow, then lips round it
    w = .20+.07*q['wide']+.05*q['smile']-.06*q['pout']
    mz = -.565-.10*j; mh = .012+.215*j
    curve = .55*q['smile']*A*A - .12*(1-q['smile'])*A*A
    m = (A, Y, Z-curve)
    front = -.80
    lip = ell(m, (0, front-.03*q['pout'], mz+mh*.9+.03), (w*.95, .12, .055))
    lipl = ell(m, (0, front-.02-.05*q['pout'], mz-mh*.9-.045), (w*.85, .13, .062))
    d = smin(d, smin(lip, lipl, .03), .06)
    hollow = ell(m, (0, front, mz), (w, .42, max(mh, .012)))
    d = smax(d, -hollow, .025)
    v, f = mesh(d, lo, h)
    out = {'skin': (v, f)}
    # colour of the skin, painted by place
    a = np.abs(v[:, 0]); y, z = v[:, 1], v[:, 2]
    base = np.array([.56, .265, .135]); c = np.tile(base, (len(v), 1))
    def mix(col, w): c[:] = c*(1-w[:, None])+np.array(col)*w[:, None]
    red = q.get('cold', .5)
    # lash line and crease of the lid
    ex = a-EYE[0]; ey = y-EYE[1]; ez = z-EYE[2]; R = np.sqrt(ex*ex+ey*ey+ez*ez); an = np.arctan2(ez, -ey)
    li = np.where(v[:, 0] > 0, q['lid_l'], q['lid_r'])
    tp = -.42+1.15*li-.30*(ex/ER)**2*li+.10*q['frown']*(ex/ER); near = (R < ER+.075)*(ey < 0)*(np.abs(ex) < ER*1.02)
    lash = np.exp(-((an-tp-.05)/.10)**2)*near
    mix([.74, .22, .13], red*.75*np.exp(-((v[:, 0])**2+(y+1.13)**2+(z+.20)**2)/.030))
    mix([.70, .23, .14], red*.50*np.exp(-((a-.50)**2+(y+.62)**2+(z+.20)**2)/.045))
    mix([.70, .22, .14], .5*np.exp(-((a-.90)**2+(z+.0)**2)/.03))
    mix([.36, .17, .11], .55*np.exp(-((a-.31)**2/.06+(z-.19)**2/.010))*(y < -.5))
    mix([.035, .015, .010], .92*lash)
    zc = z-(.55*q['smile']-.12*(1-q['smile']))*a*a
    lipw = np.exp(-(np.maximum(np.abs(zc-mz)-mh, 0)/.055)**2)*(a < w*1.05)*(y < -.72)
    mix([.50, .15, .11], .8*lipw)
    deep = step(.0, .10, -(np.sqrt((a/w)**2+((zc-mz)/max(mh, .012))**2)-1.0))*(y > front-.02)*(y < -.3)
    mix([.16, .02, .02], deep)
    out['skin_col'] = c.astype(F)

    # beard: a thick body that follows the jaw, combed with grooves
    lo2, hi2 = (-.95, -1.25, -1.75), (.95, .35, .15)
    X, Y, Z = grid(lo2, hi2, h*.8)
    A = np.abs(X)
    dz = .42*j*step(-.50, -.78, Z); p = (A, Y-.10*j*step(-.5, -1.1, Z), Z+dz)
    b = ell(p, (0, -.14, -.50), (.665, .70, .655))
    b = smin(b, ell(p, (0, -.62, -1.00), (.30, .26, .30)), .22)
    # where it grows: jaw line, sideburns; not on the cheeks, not round the mouth
    line = -.42+.62*step(.40, .70, A)+.12*step(.0, .6, Y+.5)
    b = smax(b, (p[2]-line)*.8, .06)
    b = smax(b, Y-.18, .10)
    m = (A, Y, Z-(.55*q['smile']-.12*(1-q['smile']))*A*A)
    b = smax(b, -ell(m, (0, -.95, mz-.012), (w*.92-.06*j, .45, mh*.96+.055-.03*j)), .06)
    th = np.arctan2(X, -Y-.05)
    g = np.sin(th*19+2.2*np.sin(p[2]*4.2+th*2)+p[2]*3)*.6+np.sin(th*43+3*np.sin(p[2]*5)+1)*.4
    b = b+.020*g
    out['beard'] = mesh(b, lo2, h*.8)

    # moustache and brows
    lo3, hi3 = (-.62, -1.25, -.85), (.62, -.45, .72)
    X, Y, Z = grid(lo3, hi3, h*.6)
    A = np.abs(X); s = q['smile']; n = q['nose']
    top = mz+mh
    pts = [(.03, -1.00, -.385+.05*n), (.17, -.985, top+.085+.02*n), (w+.10, -.86, top+.02+.05*s), (w+.17+.03*max(s, 0), -.76, mz-.13+.24*s)]
    b = chain((A, Y, Z), pts, [.075, .100, .078, .016], .06)
    g = np.sin((Z+A*.45)*95)*.5+np.sin((Z+A*.8)*50+1)*.5
    b = b+.010*g
    e = None
    for sg, br in ((1, q['brow_l']), (-1, q['brow_r'])):
        fr = q['frown']
        pts = [(sg*(.10+.02*(1-fr)), -.955, .315-.13*fr+.13*br+.05*max(-fr, 0)*2), (sg*.32, -.955, .40-.02*fr+.21*br), (sg*.60, -.76, .30+.05*fr+.12*br)]
        k = chain((X, Y, Z), pts, [.070, .078, .022], .05)
        k = k+.009*np.sin((X*sg*.8-Z*.9)*85)+.005*np.sin((X*sg-Z*.5)*160)
        e = k if e is None else np.minimum(e, k)
    out['hair'] = mesh(np.minimum(b, e), lo3, h*.6)

    # teeth and tongue, only seen when the mouth is open
    if j > .08:
        lo4, hi4 = (-.4, -.95, -1.15), (.4, -.2, -.3)
        X, Y, Z = grid(lo4, hi4, h*.8); A = np.abs(X)
        R = np.sqrt(X*X+(Y+.45)**2)
        t = smax(np.abs(R-.29)-.03, np.abs(Z-(mz+mh*.80))-.055, .02)
        t = smax(t, Y+.45, .02)+.006*np.abs(np.sin(np.arctan2(X, -(Y+.45))*9))**8
        out['teeth'] = mesh(t, lo4, h*.8)
        out['tongue'] = mesh(ell((A, Y, Z), (0, -.52, mz-mh*.75), (.17, .28, .07+.03*j)), lo4, h*.8)
    return out

def helmet(h=.02):
    """Bronze helmet with a brow band, a ridge and two cheek guards that hang on their own hinges."""
    lo, hi = (-1.3, -1.45, -.85), (1.3, 1.5, 1.65)
    p = X, Y, Z = grid(lo, hi, h); A = np.abs(X)
    o = ell(p, (0, .07, .30), (1.02, 1.10, 1.02)); o = smin(o, ell(p, (0, .10, .85), (.50, .72, .52)), .35)
    i = ell(p, (0, .07, .28), (.955, 1.03, .96))
    rim = .40-.95*step(-.45, .75, Y)+.05*step(.2, 0, A)*step(0, -.6, Y)     # high in front, low at the neck
    rim = rim+.16*np.exp(-((A-.40)/.26)**2)*step(-.3, -.7, Y)
    flare = .10*np.exp(-np.maximum(Z-rim, 0)/.07)
    s = smax(smax(o-flare*.55, -i, .02), (rim-Z)*.85, .035)
    band = np.abs(Z-(rim+.20))-.028
    s = smin(s, smax(smax(o-.028, -i, .02), band, .02), .02)
    ridge = smax(smax(o-.05, -i, .02), A-.045-.02*step(.6, 1.2, Z), .03)
    s = smin(s, smax(ridge, rim+.05-Z, .03), .04)
    # rivets
    out = {}
    for k in range(-6, 7):
        t = k*.23
        out_y, out_x = -np.cos(t), np.sin(t)
        r = 1.0/np.sqrt((out_x/1.02)**2+(out_y/1.10)**2)*.975
        yy = .07+out_y*r
        zz = .40-.95*float(step(-.45, .75, np.float32(yy)))+.10+.16*np.exp(-((abs(out_x*r)-.40)/.26)**2)*float(step(-.3, -.7, np.float32(yy)))
        if abs(k) > 0: s = smin(s, sph(p, (out_x*r, yy, zz), .036), .012)
    out['helm'] = mesh(s, lo, h)
    # crest holder
    r = np.sqrt((Y-.10)**2+((Z-.32)*1.0)**2); th = np.arctan2(Y-.10, Z-.32)
    c = smax(smax(np.abs(r-1.10)-.075, A-.075, .03), np.abs(th-.35)-1.35, .05)
    out['holder'] = mesh(c, lo, h)
    # cheek guard, hung at (0,0,0), for the left side; mirrored in the scene
    lo, hi = (-.35, -.75, -1.05), (.35, .45, .2)
    X, Y, Z = grid(lo, hi, h*.8)
    bend = X+.30*(Y+.0)**2+.12*(Z+.4)**2
    sh = ell((X*0, Y+.10+.18*Z, Z+.42), (0, 0, 0), (1, .27, .50))
    sh = smin(sh, cap((X*0, Y, Z), (0, 0, -.1), (0, 0, .05), .12, .10), .1)
    g = smax(np.abs(bend)-.028, sh, .03)
    g = smin(g, smax(np.abs(bend)-.045, np.abs(sh+.045)-.018, .02), .02)
    out['guard'] = mesh(g, lo, h*.8)
    return out

def body(t=0., h=.035):
    """Shoulders under a cloak, cuirass, brooch. The folds are waves that run along the cloth."""
    lo, hi = (-2.7, -1.75, -4.4), (2.7, 1.7, -.75)
    p = X, Y, Z = grid(lo, hi, h); A = np.abs(X)
    tor = ell(p, (0, .28, -2.9), (1.45, .92, 1.75))
    tor = smin(tor, cap((A, Y, Z), (.5, .35, -1.75), (1.55, .30, -2.15), .42, .50), .5)
    tor = smin(tor, cap((A, Y, Z), (1.6, .3, -2.2), (1.85, .1, -4.2), .50, .42), .3)
    pec = smin(tor+.03, ell((A, Y, Z), (.50, -.52, -2.55), (.55, .28, .50)), .16)
    out = {'cuirass': mesh(pec, lo, h)}
    # collar of cloth, thick rolls round the neck, falling to his left
    ang = np.arctan2(X, -(Y-.25)); r = np.sqrt((X*.80)**2+(Y-.25)**2)
    sag = -1.42-.52*np.exp(-(ang-.10)**2/.55)+.10*np.cos(ang)
    coll = None
    for k in range(5):
        rr = .60+.155*k+.05*np.sin(ang*2+k*1.7)
        zz = sag-.035*k*k-.06*k+.055*np.sin(ang*3+k*2.1+t*1.3)
        c = np.sqrt((r-rr)**2+((Z-zz)*.85)**2)-(.145-.008*k+.02*np.sin(ang*5+k*2+t))
        coll = c if coll is None else smin(coll, c, .055)
    # the cloak over the shoulders: folds fan out from the brooch and hang from the shoulders
    fx, fz = X+.60, Z+1.93; fa = np.arctan2(fz, fx); fr = np.sqrt(fx*fx+fz*fz)
    fan = np.sin(fa*15+1.5*np.sin(fr*1.6+t))*step(.15, .9, fr)*step(.55, -.1, Y)
    hang = np.sin(ang*13+1.4*np.sin(Z*1.1+t)+1.2*np.sin(ang*4))*step(-1.9, -2.9, Z)
    cl = tor-.13-.062*fan*step(3.2, 1.2, fr)-.05*hang
    out['cloak'] = mesh(smin(coll, cl, .12), lo, h)
    b = (-.60, -.77, -1.93)
    br = ell(p, b, (.23, .085, .23)); br = smin(br, smax(np.abs(np.sqrt((X-b[0])**2+(Z-b[2])**2)-.21)-.035, np.abs(Y-b[1])-.06, .03), .03)
    lo2, hi2 = (-1., -1.1, -2.3), (-.2, -.5, -1.5)
    q = X, Y, Z = grid(lo2, hi2, .016)
    rr = np.sqrt((X-b[0])**2+(Z-b[2])**2); aa = np.arctan2(Z-b[2], X-b[0])
    br = ell(q, b, (.22, .075, .22))
    br = smin(br, np.sqrt((rr-.205)**2+(Y-b[1]+.01)**2)-.034, .02)
    br = br-.012*np.cos(aa*8)*np.exp(-((rr-.12)/.05)**2)
    out['brooch'] = mesh(br, lo2, .016)
    return out
