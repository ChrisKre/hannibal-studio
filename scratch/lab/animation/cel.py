"""Anime look for any set of meshes. Rays (Embree, on the processor) find what each point is and whether the
sun reaches it; flat colours, shadow tones and ink are laid on afterwards, at twice the size. No graphics card."""
import math, numpy as np
from scipy import ndimage as nd
from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh
def hexc(h): h = h.lstrip('#'); return tuple(int(h[i:i+2], 16)/255 for i in (0, 2, 4))
def norm(v): return v/np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def normals(v, f):
    fn = np.cross(v[f[:, 1]]-v[f[:, 0]], v[f[:, 2]]-v[f[:, 0]]); n = np.zeros_like(v)
    for k in range(3):
        for a in range(3): n[:, a] += np.bincount(f[:, k], fn[:, a], len(v))
    return norm(n)
def smooth(n, f, k):
    for _ in range(k):
        t = n[f].sum(1); q = np.zeros_like(n)
        for j in range(3):
            for a in range(3): q[:, a] += np.bincount(f[:, j], t[:, a], len(n))
        n = norm(q)
    return n
def turn(x=0, y=0, z=0, at=(0, 0, 0), s=1.):
    cx, sx, cy, sy, cz, sz = math.cos(x), math.sin(x), math.cos(y), math.sin(y), math.cos(z), math.sin(z)
    R = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])@np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])@np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    return R*s, np.array(at, float)
class Cel:
    def __init__(s, w, h, sun=(-.6, -.5, .7), ss=2):
        s.w, s.h, s.ss = w, h, ss; s.L = norm(np.array(sun, float)); s.parts = []; s.rim = None; s.rimdir = np.array([0, 0, 1.]); s.fog = None
    def clear(s): s.parts = []
    def put(s, name, vf, pal, *M, shadow=True, even=0):
        """pal: light, shade, deep or None, gloss or None, gloss limit. M: turns, the innermost first."""
        v, f = np.asarray(vf[0], float), np.asarray(vf[1])
        for R, t in M: v = v@R.T+t
        s.parts.append((name, v, f, smooth(normals(v, f), f, even), pal, shadow))
    def look(s, at, to, lens, roll=0.):
        s.at = np.array(at, float); F = norm(np.array(to, float)-s.at); r = norm(np.cross(F, [0, 0, 1.])); u = np.cross(r, F)
        c, q = math.cos(roll), math.sin(roll); s.R, s.U, s.F = r*c+u*q, u*c-r*q, F; s.k = 18./lens
    def project(s, p):
        d = np.asarray(p, float)-s.at; z = d@s.F; return s.w/2+d@s.R/(z*s.k)*s.w/2, s.h/2-d@s.U/(z*s.k)*s.w/2, z
    def frame(s, line=1.5, ink=(.045, .03, .05), thr=.12, crease=.6):
        """Premultiplied colour and alpha at the final size."""
        W, H = s.w*s.ss, s.h*s.ss; sc = EmbreeScene(robust=True); off = [0]
        for _, v, f, n, pal, sh in s.parts: TriangleMesh(sc, v[f].astype(np.float32)); off.append(off[-1]+len(f))
        x = ((np.arange(W)+.5)/W*2-1)*s.k; y = -((np.arange(H)+.5)/H*2-1)*s.k*H/W; X, Y = np.meshgrid(x, y)
        D = norm(s.F+X[..., None]*s.R+Y[..., None]*s.U).reshape(-1, 3).astype(np.float32); O = np.tile(s.at.astype(np.float32), (len(D), 1))
        r = sc.run(O, D, output=True); g = np.asarray(r['geomID']); t = np.asarray(r['tfar']); prim = np.asarray(r['primID']); hit = np.flatnonzero(g >= 0)
        N = np.zeros((len(D), 3), np.float32); u, v_ = np.asarray(r['u'])[:, None], np.asarray(r['v'])[:, None]
        for i, (_, v, f, n, pal, sh) in enumerate(s.parts):
            m = np.flatnonzero(g == i); q = f[prim[m]]; N[m] = n[q[:, 0]]*(1-u[m]-v_[m])+n[q[:, 1]]*u[m]+n[q[:, 2]]*v_[m]
        N = norm(N); back = (N*D).sum(1) > 0; N[back] *= -1; ndl = N@s.L
        lit = np.where(ndl > 0, ndl, 0); P = O[hit]+D[hit]*t[hit, None]+N[hit]*.004*np.maximum(t[hit, None]*.25, .25)
        m = lit[hit] > .02; idx = hit[m]; o = sc.run(P[m].astype(np.float32), np.tile(s.L.astype(np.float32), (len(idx), 1)), query='OCCLUDED'); lit[idx[np.asarray(o) >= 0]] = 0
        out = np.zeros((len(D), 3), np.float32); hv = norm(s.L-D); gl = (N*hv).sum(1); rv = 1+(N*D).sum(1)
        for i, (_, v, f, n, pal, sh) in enumerate(s.parts):
            m = np.flatnonzero(g == i); L = lit[m] > thr; c = np.where(L[:, None], pal[0], pal[1])
            if len(pal) > 2 and pal[2] is not None: c = np.where((ndl[m] < -.45)[:, None], pal[2], c)
            if len(pal) > 3 and pal[3] is not None: c = np.where(((gl[m] > pal[4]) & L)[:, None], pal[3], c)
            if s.rim is not None and sh: c = np.where(((rv[m] > .62) & (N[m]@norm(s.rimdir) > .35))[:, None], np.array(s.rim)*.75+c*.25, c)
            out[m] = c
        I = g.reshape(H, W)+1; N = N.reshape(H, W, 3); z = np.where(I > 0, t.reshape(H, W), 1e3); lz = np.log(z); out = out.reshape(H, W, 3); lit = lit.reshape(H, W)
        e = np.zeros((H, W), bool)
        for ax in (0, 1):
            a, b = [slice(None)]*2, [slice(None)]*2; a[ax] = slice(1, None); b[ax] = slice(None, -1); a, b = tuple(a), tuple(b)
            d = (I[a] != I[b]) | (np.abs(lz[a]-lz[b]) > .02) | (((N[a]*N[b]).sum(-1) < crease) & (I[a] > 0) & (I[b] > 0)); e[b] |= d
        dist = nd.distance_transform_edt(~e); wd = line*s.ss/2*(1.25-.6*nd.gaussian_filter(np.where(I > 0, np.minimum(lit*1.6, 1), 0), 3*s.ss)); al = np.clip(wd-dist+.5, 0, 1)
        near = nd.maximum_filter(out, size=(3, 3, 1)); out = out*(1-al[..., None])+(np.array(ink)*.65+near*.12)*al[..., None]
        a = np.maximum((I > 0).astype(np.float32), al); out *= a[..., None]; s.I = I; s.z = z
        f = lambda x: x.reshape(s.h, s.ss, s.w, s.ss, -1).mean((1, 3)); return f(out), f(a)
