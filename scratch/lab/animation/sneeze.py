"""Test 1, in the manner of a drawn-and-sculpted feature film: Hannibal, a snowflake, a sneeze.
All acting is the table KEYS; crest, cheek guards and helmet follow by springs.
python sneeze.py FIRST LAST STEP OUTDIR WIDTH SAMPLES"""
import sys, math, os; sys.path.insert(0, '.')
import numpy as np
FPS = 24; END = 11.2; N = int(END*FPS)
K = {  # channel: (second, value) ...   between two keys the value eases in and out
 'pitch': [(0,-.02),(1.7,-.02),(1.95,-.09),(2.5,.0),(2.6,-.07),(2.8,.03),(3.45,.04),(3.55,.0),(3.65,.05),(3.75,.01),(3.95,.04),(4.2,-.13),(4.42,-.08),(4.85,-.36),(5.2,-.42),(5.31,.52),(5.42,.46),(5.85,.05),(6.1,.09),(6.5,.05),(6.95,.08),(7.2,.27),(7.34,-.30),(7.5,-.20),(7.85,.03),(9.2,.02),(9.6,-.07),(10.1,-.05),(11.2,-.055)],
 'yaw': [(0,-.30),(1.75,-.30),(2.15,-.02),(2.5,0),(7.9,0),(8.1,-.16),(8.5,-.17),(8.68,.17),(9.05,.18),(9.35,.0),(9.6,-.16),(11.2,-.20)],
 'roll': [(0,0),(2.7,0),(3.0,.05),(3.4,.04),(4.0,0),(4.9,-.04),(5.31,.03),(6.0,0),(6.4,.06),(6.95,.05),(7.3,0),(10.0,0),(10.4,.05),(11.2,.05)],
 'stretch': [(0,1),(4.0,1),(4.2,1.03),(4.42,1.01),(4.85,1.07),(5.2,1.09),(5.29,1.10),(5.33,.84),(5.45,.90),(5.62,1.03),(5.8,1),(7.0,1),(7.2,.95),(7.33,1.07),(7.5,.98),(7.65,1),(9.3,1),(9.6,1.02),(11.2,1.015)],
 'bob': [(0,0),(4.0,0),(4.85,.13),(5.2,.16),(5.32,-.30),(5.5,-.20),(5.9,0),(7.0,0),(7.2,-.10),(7.34,.08),(7.6,0),(9.2,0),(9.65,.08),(11.2,.06)],
 'lid_l': [(0,.60),(1.55,.60),(1.63,.05),(1.75,.85),(2.55,.85),(2.62,.35),(2.75,1.06),(3.4,1.04),(3.52,.80),(3.9,.95),(4.2,.45),(4.42,.55),(4.85,.02),(5.9,.0),(7.40,.0),(7.55,1.0),(7.78,1.0),(7.84,.02),(7.94,.95),(8.02,.02),(8.12,.92),(9.05,.92),(9.12,.02),(9.25,.80),(9.6,.52),(10.2,.50),(10.45,.62),(11.2,.60)],
 'brow_l': [(0,-.05),(1.75,-.05),(1.95,.55),(2.55,.5),(2.78,1.0),(3.4,.95),(3.9,.8),(4.2,.95),(4.42,.8),(4.85,.92),(5.2,.95),(5.31,-.5),(5.9,-.35),(7.35,-.3),(7.55,.95),(8.0,.6),(9.1,.65),(9.55,-.12),(10.2,-.10),(10.42,.72),(11.2,.68)],
 'brow_r': [(0,-.05),(1.75,-.05),(1.95,.35),(2.55,.3),(2.78,.65),(3.4,.6),(3.9,.7),(4.2,.95),(4.42,.8),(4.85,.92),(5.2,.95),(5.31,-.5),(5.9,-.35),(7.35,-.3),(7.55,.9),(8.0,.5),(9.1,.55),(9.55,-.12),(11.2,-.12)],
 'frown': [(0,.75),(1.7,.75),(1.95,.2),(2.6,.1),(2.78,-.3),(3.9,-.35),(4.85,-.9),(5.2,-1),(5.31,.9),(5.9,.3),(7.4,.2),(7.55,-.5),(9.1,-.4),(9.55,.85),(11.2,.75)],
 'low': [(0,.18),(2.6,.15),(2.78,.0),(3.9,.05),(4.85,.5),(5.31,.7),(7.4,.3),(7.55,0),(9.1,.05),(9.6,.25),(10.4,.32),(11.2,.32)],
 'squint': [(0,.1),(4.0,.05),(4.85,.7),(5.31,1),(6,.4),(7.4,.2),(7.55,0),(10.2,0),(10.45,.25),(11.2,.25)],
 'jaw': [(0,.0),(2.6,0),(2.8,.10),(3.4,.09),(3.9,.06),(4.2,.42),(4.42,.30),(4.85,.86),(5.2,.96),(5.30,.42),(5.42,.12),(5.8,.0),(7.3,0),(7.45,.18),(7.7,.05),(9.3,.04),(9.5,0),(11.2,0)],
 'wide': [(0,0),(4.0,0),(4.85,.4),(5.2,.5),(5.31,1),(5.8,.1),(8.0,.1),(8.2,.6),(9.1,.6),(9.5,0),(11.2,.15)],
 'smile': [(0,-.25),(2.6,-.2),(4.2,0),(5.31,-.4),(5.9,-.5),(7.3,-.5),(7.6,0),(8.2,-.35),(9.1,-.35),(9.5,-.3),(10.25,-.25),(10.6,.95),(11.2,1)],
 'pout': [(0,.2),(2.7,.2),(4,0),(5.9,0),(6.2,.9),(6.9,.8),(7.3,.2),(9.4,.1),(9.7,.3),(10.4,0),(11.2,0)],
 'nose': [(0,0),(3.42,0),(3.52,1),(3.62,.1),(3.72,1),(3.84,.1),(3.94,.8),(4.2,.35),(4.85,.9),(5.31,1.1),(5.8,0),(6.5,0),(6.6,.6),(6.72,0),(11.2,0)],
 'puff': [(0,0),(4.85,.4),(5.2,.7),(5.31,-.2),(5.8,0),(6.4,.5),(6.8,0),(11.2,.1)],
 'cold': [(0,.45),(2.6,.5),(5.3,.75),(5.6,1.0),(11.2,.85)],
 'cross': [(0,.02),(2.56,.05),(2.70,.62),(3.95,.60),(4.3,.2),(7.4,.03),(11.2,.02)],
 'gx': [(0,-.22),(1.68,-.22),(1.76,.22),(2.1,.16),(2.55,.0),(7.4,0),(7.88,0),(7.95,-.55),(8.5,-.55),(8.56,.55),(9.06,.55),(9.14,0),(9.5,-.25),(10.1,-.25),(10.2,.17),(11.2,.20)],
 'gy': [(0,-.02),(1.68,-.02),(1.76,-.50),(2.1,-.42),(2.5,.12),(2.70,.42),(3.95,.40),(4.3,0),(11.2,.0)],
}
def key(name, t):
    k = K[name]
    if t <= k[0][0]: return k[0][1]
    for (a, x), (b, y) in zip(k, k[1:]):
        if t <= b:
            u = (t-a)/(b-a); u = u*u*(3-2*u); return x+(y-x)*u
    return k[-1][1]
def wob(t, s): return math.sin(t*1.7+s)+.6*math.sin(t*2.9+2.1*s)+.3*math.sin(t*5.3+s*3)
def chans(t):
    c = {k: key(k, t) for k in K}
    c['lid_r'] = c['lid_l']*(.97 if t < 10.2 else .86)
    c['pitch'] += .008*wob(t, 0); c['yaw'] += .010*wob(t, 2); c['bob'] += .018*math.sin(t*2.0)
    if 4.85 < t < 5.22: c['pitch'] += .012*math.sin(t*95); c['jaw'] += .03*math.sin(t*80)   # the tremble before it
    return c
def head_point(t, p=np.array([0, 0, 1.6])):
    c = chans(t); y, z = p[1]-.15, p[2]*c['stretch']+1.15
    a = c['pitch']; y, z = y*math.cos(a)-z*math.sin(a), y*math.sin(a)+z*math.cos(a)
    x = -math.sin(c['yaw'])*y*1.0+math.sin(c['roll'])*z
    return np.array([x, y, z+c['bob']])
def simulate():
    """Springs at 240 steps a second: crest tip, cheek guards, and the helmet that falls and is tossed back."""
    dt = 1/240; T = int(END/dt)+2
    P = np.array([head_point(i*dt) for i in range(T)]); acc = np.zeros_like(P); acc[1:-1] = (P[2:]-2*P[1:-1]+P[:-2])/dt**2
    cr = np.zeros(3); cv = np.zeros(3); g = gv = 0.; hz = 0.; hv = 0.; tilt = tv = 0.; out = []
    for i in range(T):
        t = i*dt; w = 2*math.pi*2.6
        cv += (-w*w*cr-2*.20*w*cv-.95*acc[i])*dt; cr = cr+cv*dt
        w = 2*math.pi*2.1; gv += (-w*w*g-2*.13*w*gv+.9*acc[i][1]+.4*acc[i][2])*dt; g += gv*dt
        # the helmet rests on the skull (0) until the sneeze, then on the nose (1), until it is tossed
        if t < 5.30: hz, hv = 0, 0
        elif t < 7.30:
            hv += 60*dt; hz += hv*dt
            if hz > 1: hz = 1; hv = -hv*.30 if hv > 1 else 0
        else:
            if abs(t-7.30) < dt/2: hv = -14.
            hv += 46*dt; hz += hv*dt
            if hv > 0 and hz > 0: hz = 0; hv = -hv*.30 if hv > 1 else 0
        w = 2*math.pi*2.5; goal = 0 if t < 7.5 else .085
        tv += (-w*w*(tilt-goal)-2*.18*w*tv)*dt; tilt += tv*dt
        out.append((*np.clip(cr, -.9, .9), float(np.clip(g, -.75, .75)), hz, tilt))
    return lambda t: np.array(out[min(int(t/dt), T-1)])
def flake(t):
    """Where the snowflake is, in the world; None once it has been sneezed away."""
    tip = np.array([0, -1.30, -.17])
    if t < 2.56:
        u = 2.56-t; return tip+np.array([.55*u*math.sin(u*2.6+.4)*.8+.10*u, -.25*u, .92*u]), (t*1.1, t*.8, t*1.6)
    return tip, None

if __name__ == '__main__':
    a, b, st, out, w, sm = int(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3]), sys.argv[4], int(sys.argv[5]), int(sys.argv[6])
    import bpy, stage, light
    s = stage.start(w, w*9//16, sm); s.render.threads_mode = 'FIXED'; s.render.threads = int(os.environ.get('THREADS', 4)); M = stage.materials(); H = stage.Hannibal(M); light.setup(s, M, True, (1, -.12), 700)
    cam = s.camera; cy = cam.location.y; sim = simulate(); rng = np.random.default_rng(5)
    # the snowflake: six arms with side branches
    d = []
    lo = (-.16, -.16, -.03); X, Y, Z = np.meshgrid(np.arange(-.16, .161, .004), np.arange(-.16, .161, .004), np.arange(-.03, .031, .004), indexing='ij')
    import sculpt
    r = np.hypot(X, Y); th = (np.arctan2(Y, X)+math.pi/6) % (math.pi/3)-math.pi/6; u, v = r*np.cos(th), np.abs(r*np.sin(th))
    q = sculpt.cap((u, v, Z), (0, 0, 0), (.125, 0, 0), .013, .009)
    for x0, L in ((.045, .035), (.085, .032)): q = sculpt.smin(q, sculpt.cap((u, v, Z), (x0, 0, 0), (x0+L*.6, L, 0), .010, .007), .008)
    fl = stage.put('flake', sculpt.mesh(q, lo, .004), M['snow'])
    fl_on = stage.empty('flake_on', H.head, (0, -1.293, -.165))
    # falling snow, one mesh of small balls, and the cloud of the sneeze
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1); ball = bpy.context.object; bpy.ops.object.shade_smooth(); ball.data.materials.append(M['snow'])
    snow = []
    for i in range(170):
        o = bpy.data.objects.new('sn', ball.data); bpy.context.collection.objects.link(o); o.scale = [rng.uniform(.006, .016)]*3
        y = rng.uniform(-5.5, 6); snow.append((o, rng.uniform(-1, 1)*(.42*(y+10)+.3), y, rng.uniform(-3, 3), rng.uniform(.5, .95), rng.uniform(0, 6)))
    puff = []
    for i in range(230):
        o = bpy.data.objects.new('pf', ball.data); bpy.context.collection.objects.link(o)
        sp = rng.uniform(1.5, 9); an = rng.normal(0, .42); el = rng.normal(-.35, .28)
        puff.append((o, np.array([math.sin(an), -math.cos(an)*math.cos(el), math.sin(el)])*sp, rng.uniform(.006, .030), rng.uniform(0, .05)))
    ball.location = (0, 50, 0); ball.scale = (.01,)*3
    os.makedirs(out, exist_ok=True)
    for f in range(a, b, st):
        fn = f'{out}/{f:04d}.png'
        if os.path.exists(fn): continue
        t = f/FPS; c = chans(t); cx, cyy, cz, g, hz, tilt = sim(t)
        hat = float(np.clip(hz, 0, 1)); c['hat'] = hat
        if hat > .3: c['brow_l'] = c['brow_r'] = -.9
        cr = c['cross']; H.pose({k: c[k] for k in sculpt.REST if k in c} | {'cold': c['cold']}, ((c['gx']-cr, c['gy']), (c['gx']+cr, c['gy'])))
        q = 1/math.sqrt(c['stretch'])
        H.root.location.z = c['bob']; H.neck.rotation_euler = (c['pitch'], c['roll'], c['yaw']); H.head.scale = (q, q, c['stretch'])
        lift = .10*max(0, max(c['brow_l'], c['brow_r'])-.55)*(1-hat)      # raised brows push the helmet up
        H.helm.location = (0, -.17*hat, lift+(-.47*hz if hz > 0 else -.55*hz)); H.helm.rotation_euler = (.10*hat+.35*min(hz, 0), tilt+.03*hat, 0)
        for h in H.guards: h.rotation_euler.x = g
        stage.put_curves('crest', stage.crest_shape(H.cd, (cx, cyy, cz), .6, t), .0085)
        p, rot = flake(t)
        if t < 2.56: fl.parent = None; fl.location = p+np.array([0, 0, c['bob']]); fl.rotation_euler = rot
        else: fl.parent = H.head; fl.location = (0, -1.300, -.165); fl.rotation_euler = (1.25, .2, .1); fl.hide_render = t > 5.29
        for o, x, y, z, v, ph in snow:
            zz = (z-v*t+3) % 6-3; o.location = (x+.12*math.sin(t*1.3+ph)-.25*t*.3, y, zz)
        for o, v, r, dl in puff:
            u = t-5.27-dl; o.hide_render = not (0 < u < 1.3)
            if u > 0:
                e = (1-math.exp(-3.4*u))/3.4; o.location = (v[0]*e, -1.35+v[1]*e, -.55+v[2]*e-.5*u*u); o.scale = [r*max(0, 1-u/1.3)]*3
        cam.location.y = cy+1.1*min(1, t/END); cam.data.dof.focus_distance = abs(cam.location.y)-1.0
        s.render.filepath = fn; bpy.ops.render.render(write_still=True)
