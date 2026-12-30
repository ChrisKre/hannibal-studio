"""The drawing itself: Hannibal's head, bare, bearded, in the cold."""
from drawn import *
MIR = lambda p: [(-x, y) for x, y in p]
SK = dict(lit='8d6d5d', mid='7a5b4e', sh='4d383a', deep='33262b', rim='c9b6ac')
def head(c, F, P, t):
    """P: lid 0..1, brow (down) 0..1, gx, gy, jaw."""
    lid, br, gx, gy = P['lid'], P['brow'], P['gx'], P['gy']; f = lambda p, dz=0: F(spline(p, 12), dz); S = F.sc
    # neck
    c.drawPath(path(F([(-150, 330), (-165, 620), (165, 620), (150, 330)], -120)), paint(hx('43312f'))); c.drawPath(path(F([(-150, 330), (-165, 470), (165, 520), (150, 330)], -120)), paint(hx('231a1f')))
    # ears
    for s in (-1, 1):
        e = [(s*262, -38), (s*300, -70), (s*318, -30), (s*306, 50), (s*276, 118), (s*256, 100)]; c.drawPath(path(f(e, -120)), paint(hx(SK['mid'] if s < 0 else '5a4341'))); q = f(e, -120); stroke(c, q[::8], 5*S, INK, (.5, .4)); stroke(c, F([(s*272, -20), (s*296, -34), (s*296, 20), (s*278, 66)], -120), 4*S, hx('2a1c20'), (.2, .1)); c.drawPath(path(f([(s*266, 0), (s*286, -8), (s*284, 40), (s*268, 80)], -120)), paint(hx('3a282b')))
    # skull and jaw
    R = [(0, -330), (150, -312), (240, -230), (266, -120), (264, -20), (258, 70), (240, 180), (210, 285), (150, 375), (70, 425)]; out = R+[(0, 436)]+MIR(R)[::-1][:-1]; face = path(F(spline(out, 12, True)))
    a, b = F([(0, -260)])[0], F([(0, 430)])[0]; c.drawPath(face, linear(a, b, [hx('5f4a46'), hx('806659'), hx('775d53'), hx('574340')], [0, .34, .6, 1]))
    c.save(); c.clipPath(face, doAntiAlias=True)
    sh, deep = hx(SK['sh']), hx(SK['deep'])
    # one broad shadow on his left side, with a hard edge that follows the bones
    c.drawPath(path(f([(60, -360), (84, -250), (120, -180), (112, -120), (150, -96), (232, -70), (226, 20), (196, 52), (204, 84), (170, 118), (128, 176), (92, 150), (70, 190), (96, 230), (110, 450), (330, 450), (330, -360)])), paint(sh, 0, .93))
    c.drawPath(path(f([(300, -300), (236, -150), (246, 10), (232, 160), (330, 300)])), paint(deep, 10*S, .8))
    # hollow of the cheek on the lit side
    c.drawPath(path(f([(-262, 60), (-232, 92), (-196, 150), (-168, 226), (-190, 214), (-222, 170), (-262, 140)])), paint(sh, 0, .85))
    # sockets: the brow throws its shadow over the eyes
    b_ = 16*br
    for s in (-1, 1): c.drawPath(path(f([(s*24, -34+b_), (s*96, -46+b_*.7), (s*190, -84), (s*232, -48), (s*222, 2), (s*196, 26), (s*150, 30), (s*96, 36), (s*50, 34), (s*30, 14)])), paint(hx('3c2a2e'), 0, .92))
    # under the eyes
    for s in (-1, 1): c.drawPath(path(f([(s*54, 40), (s*110, 54), (s*176, 40), (s*206, 14), (s*188, 58), (s*130, 76), (s*76, 64)])), paint(sh, 0, .55 if s < 0 else .0)); 
    # nose: its dark side, the plane below
    c.drawPath(path(F([(16, -26), (40, 6), (30, 60), (36, 110), (66, 142), (64, 168), (30, 176), (12, 186), (6, 172), (18, 150), (14, 90), (12, 30)])), paint(hx('402d31')))
    c.drawPath(path(f([(-58, 160), (-34, 166), (-14, 176), (0, 184), (14, 178), (44, 172), (70, 158), (60, 196), (0, 206), (-52, 192)])), paint(sh))
    c.drawPath(path(f([(-9, 20), (-3, 60), (-4, 118), (-14, 142), (-20, 118), (-17, 60)])), paint(hx('a88a79'), 3*S, .75)); c.drawPath(path(f([(-14, 142), (0, 138), (8, 150), (-4, 160), (-16, 154)])), paint(hx('b79a88'), 3*S, .8))
    # cheekbone and forehead catch the sky
    c.drawPath(path(f([(-236, 32), (-190, 72), (-120, 96), (-76, 104), (-120, 120), (-196, 104)])), paint(hx('a58878'), 9*S, .55)); c.drawPath(path(f([(-190, -230), (-90, -262), (40, -250), (90, -190), (20, -150), (-120, -150), (-200, -170)])), paint(hx('9a7c6c'), 26*S, .5))
    c.restore()
    # eyes
    for s in (-1, 1):
        o = lid; up = [(s*(a[0]*o+b[0]*(1-o)), a[1]*o+b[1]*(1-o)) for a, b in zip([(58, 22), (82, 8), (126, -7), (166, -10), (196, -8)], [(58, 22), (90, 31), (134, 31), (174, 15), (196, -7)])]; lo = [(s*196, -8), (s*176, 14), (s*138, 29), (s*96, 32), (s*58, 22)]
        eye = np.vstack([f(up), f(lo)]); c.save(); c.clipPath(path(eye), doAntiAlias=True); c.drawPaint(paint(hx('b4b3b6' if s < 0 else '8f8b93')))
        ix, iy = F([(s*122+gx*22, 4+gy*12)])[0]; r = 24*S
        c.drawCircle(ix, iy, r, paint(hx('17100f'))); c.drawCircle(ix, iy, r*.84, linear((ix, iy-r), (ix, iy+r), [hx('1c110d'), hx('4a2d1c'), hx('8a5a33')], [0, .55, 1])); c.drawCircle(ix, iy, r*.40, paint(hx('0a0708')))
        c.drawPath(path(np.vstack([f(up), f([(x, y+10*o) for x, y in up])[::-1]])), paint(hx('1b141b'), 2*S, .6)); c.drawPath(path(f([(s*50, 0), (s*76, 14), (s*70, 34), (s*50, 34)])), paint(hx('5a3f41'), 4*S, .7))
        if o > .25: c.drawCircle(ix-8*S, iy+4*S, 4.4*S, paint(hx('f2f4f6'))); c.drawCircle(ix+9*S, iy+10*S, 2.2*S, paint(hx('d8c4b0'), 0, .7))
        c.restore()
        lash = f(up); th = np.interp(np.linspace(0, 1, len(lash)), [0, .25, .7, 1], [7, 15, 18, 8])*S*(.7+.3*o); c.drawPath(path(np.vstack([lash-np.stack([0*th, th], 1), (lash+np.stack([0*th, th*.25], 1))[::-1]])), paint(INK)); stroke(c, F([(s*186, -14), (s*204, -6), (s*214, 6)]), 8*S, INK, (.6, 0))
        stroke(c, F([(s*66, 26), (s*100, 33), (s*146, 31), (s*186, 12)]), 4.2*S, hx('1d1418'), (.1, .5)); stroke(c, F([(s*72, 50), (s*116, 62), (s*166, 48)]), 4*S, hx('2d1f23'), (0, 0)); stroke(c, F([(s*92, 68), (s*130, 76), (s*160, 70)]), 2.6*S, hx('35252a'), (0, 0))
        stroke(c, F([(s*50, -8+b_), (s*110, -26+b_*.4), (s*176, -34), (s*214, -18)]), 3.6*S, hx('1d1418'), (0, .1))
        # brow: one dark mass, hairs at its upper edge
        B = [(s*30, -16+b_), (s*62, -36+b_), (s*120, -66+b_*.6), (s*186, -100), (s*222, -92), (s*250, -58), (s*214, -66), (s*180, -66), (s*124, -36+b_*.6), (s*70, -10+b_), (s*40, 4+b_)]; c.drawPath(path(f(B)), paint(INK))
        r_ = np.random.default_rng(3)
        for k in range(26):
            u = k/25; x = 34+u*200; y = np.interp(x, [30, 62, 120, 186, 222, 250], [-14+b_, -34+b_, -64+b_*.6, -98, -92, -62]); L = 20*math.sin(math.pi*min(1, u+.25)); A, B2 = F([(s*x, y+9), (s*(x+L*.9), y-L*.55+r_.normal(0, 2))]); stroke(c, [A, B2], 5.5*S, INK, (.9, 0))
    # anger between the brows, on the forehead
    k = .35+.65*br
    stroke(c, F([(-13, -52+b_), (-19, -22+b_), (-12, 6), (-18, 22)]), 5.5*S*k, hx('24181c'), (0, 0)); stroke(c, F([(14, -58+b_), (20, -26+b_), (13, 6)]), 6.5*S*k, hx('24181c'), (0, 0)); stroke(c, F([(-26, 8), (0, 15), (24, 9)]), 3.6*S*k, hx('2a1c20'), (0, 0))
    stroke(c, F([(-30, -84), (-14, -70), (-8, -54)]), 3.4*S*k, hx('35252a'), (0, 0)); stroke(c, F([(-120, -138), (-60, -150), (-14, -138)]), 3.2*S, hx('4a3536'), (0, 0)); stroke(c, F([(10, -136), (60, -148), (120, -132)]), 3.2*S, hx('2f2125'), (0, 0)); stroke(c, F([(-92, -178), (-30, -188), (50, -182)]), 2.6*S, hx('543e3d'), (0, 0))
    # nose
    stroke(c, F([(26, 24), (22, 70), (28, 112)]), 3.8*S, hx('1d1418'), (0, 0)); stroke(c, F([(-40, 112), (-64, 134), (-66, 160), (-46, 170), (-34, 162)]), 5*S, INK, (0, .2)); stroke(c, F([(42, 110), (68, 134), (70, 160), (50, 170), (36, 163)]), 5.4*S, INK, (0, .2)); stroke(c, F([(-34, 170), (-16, 172), (0, 184), (18, 173), (36, 170)]), 5.6*S, INK, (.1, .1))
    for s in (-1, 1): c.drawPath(path(f([(s*18, 174), (s*34, 164), (s*50, 168), (s*36, 178)])), paint(hx('0f0a0d')))
    # folds from nose to mouth, cheeks
    for s in (-1, 1): stroke(c, F([(s*72, 138), (s*104, 168), (s*126, 212)]), 5*S, hx('24181c'), (0, 0)); stroke(c, F([(s*234, 84), (s*206, 128), (s*184, 190)]), 4.6*S, hx('2a1c20'), (0, 0))
    stroke(c, F([(-214, 104), (-196, 136), (-186, 170)]), 3*S, hx('3a292c'), (0, 0))
    # beard, one mass with torn edges
    hair, hi = hx('19151a'), hx('38323b'); r_ = np.random.default_rng(5)
    up = [(-268, -60), (-250, -20), (-246, 50), (-236, 120), (-206, 186), (-160, 222), (-128, 232), (-104, 222), (-60, 206), (-22, 200), (0, 208), (22, 200), (60, 206), (104, 222), (128, 232), (160, 222), (206, 186), (236, 120), (246, 50), (250, -20), (268, -60)]
    low = [(272, 60), (262, 170), (236, 290), (184, 400), (110, 470), (40, 500), (0, 506), (-40, 500), (-110, 470), (-184, 400), (-236, 290), (-262, 170), (-272, 60)]
    c.drawPath(path(np.vstack([f(up), f(low)])), paint(hair)); U = spline(up, 9)
    for k, (x, y) in enumerate(U):
        if abs(x) > 262: continue
        s = 1 if x > 0 else -1; d = np.array([s*.25, 1.]) if abs(x) > 130 else np.array([s*.8, .45]); L = r_.uniform(12, 30); a, b = F([(x+d[0]*14, y+d[1]*14), (x-d[0]*L*.55-s*4*(abs(x) > 130), y-d[1]*L*.62)]); stroke(c, [a, b], r_.uniform(5, 10)*S, hair, (1, 0))
    for k in range(70):     # torn lower edge
        u = r_.uniform(-1, 1); x = 250*u; y = 500-240*abs(u)**2.6; a, b = F([(x*.94, y-22), (x*1.02+u*14, y+r_.uniform(8, 34))]); stroke(c, [a, b], r_.uniform(7, 14)*S, hair, (1, 0))
    # mouth inside the beard: a hard line, the lower lip
    c.drawPath(path(f([(-60, 262), (-28, 255), (0, 259), (28, 255), (60, 262), (36, 275), (0, 279), (-36, 275)])), paint(hx('3f2c2b'))); c.drawPath(path(f([(-6, 270), (-40, 270), (-46, 280), (-10, 286)])), paint(hx('5d433d'), 4*S, .7)); c.drawPath(path(f([(2, 258), (72, 262), (44, 278), (6, 282)])), paint(hx('2e1e22'), 0, .6))
    stroke(c, F([(-92, 272), (-56, 258), (-20, 255), (0, 260), (20, 255), (56, 258), (94, 274)]), 8*S, hx('0b0709'), (0, 0)); stroke(c, F([(-34, 294), (0, 299), (34, 294)]), 5*S, hx('0f0b0e'), (0, 0))
    for s in (-1, 1):       # moustache falls over the lip
        for k in range(15): u = k/14; x = 6+u*104; y = 208+16*u; a, b = F([(s*x, y), (s*(x+20+16*u), y+40+18*u)]); stroke(c, [a, (a+b)/2+np.array([s*3*S, -3*S]), b], 13*S, hair, (1, 0))
    for k in range(210):     # a little light in the beard on the lit side
        x = r_.uniform(-250, 60); y = r_.uniform(120, 485); 
        if abs(x) < 80 and y < 305: continue
        if (x/255)**2+((y-180)/310)**2 > .92 or y < 215+.0*x-(-x-150)*.8*(x < -150): continue
        L = r_.uniform(22, 54); a, b = F([(x, y), (x*1.04-3, y+L)]); stroke(c, [a, (a+b)/2+np.array([-3*S, 0]), b], r_.uniform(2, 4.2)*S, hi, (0, 0))
    # outline
    q = F(spline(out, 12, True)); 
    stroke(c, F([(-267, -110), (-265, -20), (-259, 70)]), 6*S, INK, (.3, .3)); stroke(c, F([(267, -110), (265, -20), (259, 70)]), 8*S, INK, (.3, .3))
def hair(c, F, P, t, front):
    """Locks from the parting, blown to his left. Back hair first, the strands before the face last."""
    S = F.sc; r = np.random.default_rng(11); dark, mid, hi = hx('151217'), hx('201b22'), hx('45404c'); g = P['wind']
    def w(k, L): return np.array([g*L*(.34+.16*math.sin(t*3.1+k*.9)+.08*math.sin(t*6.7+k*2.3)), g*L*(.06*math.sin(t*4.3+k*1.7)-.05)])
    if not front:
        c.drawPath(path(F(spline([(-285, -60), (-292, -220), (-230, -360), (-80, -430), (90, -430), (240, -360), (300, -220), (290, -40), (250, 60), (-250, 60)], 12, True), -150)), paint(dark))
        for k in range(74):
            s = -1 if k % 2 else 1; y = r.uniform(-340, 40); x = s*r.uniform(225, 280); L = r.uniform(120, 300); a = F([(x, y)], -150)[0]; b = a+np.array([s*r.uniform(10, 95), L*.86])*S+w(k, L)*S*1.3; lock(c, a, b, r.uniform(-18, 18)*S, r.uniform(24, 46)*S, dark if k % 3 else mid)
        return
    cap = [(-280, 0), (-304, -120), (-290, -270), (-200, -400), (0, -470), (200, -410), (300, -280), (308, -130), (282, 10), (262, -60), (250, -150), (214, -214), (150, -236), (92, -262), (36, -300), (-24, -318), (-96, -292), (-170, -250), (-224, -190), (-252, -120), (-262, -50)]; c.drawPath(path(F(spline(cap, 10, True))), paint(dark))
    # each lock: root, bend, tip, width. They start at the parting on his right and sweep across
    L_ = [(-60, -330, -170, -290, -236, -150, 70), (-90, -330, -230, -250, -276, -60, 62), (-120, -300, -268, -190, -290, 60, 54), (-30, -330, 90, -330, 176, -170, 84), (-10, -330, 120, -300, 238, -120, 78), (-36, -316, 40, -300, 92, -150, 58), (-50, -316, -6, -262, 14, -128, 40), (60, -330, 214, -270, 286, -60, 76), (100, -330, 262, -220, 312, 40, 66), (160, -320, 300, -170, 322, 120, 58), (-70, -318, -112, -250, -118, -172, 34), (20, -324, 128, -276, 150, -196, 40), (-150, -300, -262, -170, -262, 10, 34), (200, -280, 286, -120, 290, 90, 40)]
    for k, (x0, y0, x1, y1, x2, y2, wd) in enumerate(L_):
        A = F([(x0, y0), (x1, y1), (x2, y2)], 14); d = w(k, 120)*S; A[2] += d; A[1] += d*.25; q = spline(A, 18); u = np.linspace(0, 1, len(q)); n = np.gradient(q, axis=0); n /= np.linalg.norm(n, axis=1)[:, None]+1e-9; n = np.stack([-n[:, 1], n[:, 0]], 1); pr = (wd*S/2*np.minimum(1, .35+u*2.2)*(1-u**2.2)); 
        c.drawPath(path(np.vstack([q+n*pr[:, None], (q-n*pr[:, None]*.9)[::-1]])), paint(dark if k % 2 else mid)); m = len(q)
        for j, (o_, col, a_, b_, wh) in enumerate([(-.55, INK, 2, -1, 3.2), (.05, hi if x2 < 120 else hx('2c2730'), 6, -8, 5.5), (.30, hi if x2 < 60 else mid, 9, -12, 3.), (.62, INK, 5, -3, 2.6)]): stroke(c, (q+n*(pr*o_)[:, None])[a_:b_][::3], wh*S, col, (0, 0))
        if k % 2 == 0:       # the lock splits at its end
            e = q[-13]; lock(c, e, q[-1]+np.array([26, -14])*S+d*.3, 10*S, wd*.34*S, dark)
    for k in range(12):
        x = r.uniform(-240, 260); a = F([(x*.5, -320)], 14)[0]; L = r.uniform(160, 320); b = F([(x*1.05, -320+L)], 14)[0]+w(k+30, L)*S*.9; stroke(c, [a, (a+b)/2+np.array([22*S*(1 if x > 0 else -1), -26*S]), b], 2.8*S, dark, (.9, 0))
