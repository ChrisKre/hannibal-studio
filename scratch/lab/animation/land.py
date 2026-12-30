"""Painted plates: the real Alps from the Copernicus heights, and clouds heaped up from thousands of balls."""
import os, math, numpy as np
from scipy import ndimage as nd
DEM = os.environ.get('LAB_DEM', '/tmp/dem'); LAT0, LON0 = 45.1674, 6.9233; SADDLE = 2478.
_a = None
def heights(E, N):
    global _a
    if _a is None:
        import tifffile; _a = np.concatenate([tifffile.imread(f'{DEM}/006.tif'), tifffile.imread(f'{DEM}/007.tif')], 1)
    kx = 111320*math.cos(math.radians(LAT0)); col = (LON0+E/kx-6)*3600; row = (46-(LAT0+N/111132))*3600
    ok = (row >= 0) & (row < 3598) & (col >= 0) & (col < 7198); row, col = np.clip(row, 0, 3598), np.clip(col, 0, 7198)
    z = nd.map_coordinates(_a, [row, col], order=1); return np.where(ok, z, 230.)
def terrain(bearing, near=30., far=110000., half=.62, nr=1100, na=1500, E0=0., N0=0., eye=None, rough=0.):
    """Mesh in metres, y = away from the viewer, x = right, z = above the eye. bearing in degrees from north."""
    b = math.radians(bearing); fx, fy = math.sin(b), math.cos(b); r = np.geomspace(near, far, nr); a = np.linspace(-half, half, na); R, A = np.meshgrid(r, a, indexing='ij')
    X, Y = np.sin(A)*R, np.cos(A)*R; E = E0+Y*fx+X*fy; N = N0+Y*fy-X*fx; z = heights(E, N)-R**2/(2*6371000*1.15)
    z0 = float(heights(np.array([E0]), np.array([N0]))[0]); eye = z0+eye
    if rough:
        rng = np.random.default_rng(1); q = np.zeros_like(z)
        for s in (2, 5, 12): q += s*nd.zoom(rng.normal(size=(nr//(s*2)+2, na//(s*2)+2)), (nr/(nr//(s*2)+2), na/(na//(s*2)+2)), order=3)[:nr, :na]
        z = z+q*rough*R*.0006
    v = np.stack([X, Y, z-eye], -1).reshape(-1, 3); g = np.arange(nr*na).reshape(nr, na)
    f = np.concatenate([np.stack([g[:-1, :-1], g[:-1, 1:], g[1:, 1:]], -1).reshape(-1, 3), np.stack([g[:-1, :-1], g[1:, 1:], g[1:, :-1]], -1).reshape(-1, 3)]).astype(np.int32)
    return v, f
def fbm(h, w, base, seed, octs=6, ax=1.):
    r = np.random.default_rng(seed); o = np.zeros((h, w), np.float32); am = 1.
    for k in range(octs):
        gh, gw = max(2, int(h/base*2**k/ax))+3, max(2, int(w/base*2**k))+3; g = r.normal(size=(gh, gw)).astype(np.float32)
        yy, xx = np.meshgrid(np.linspace(1, gh-2.01, h), np.linspace(1, gw-2.01, w), indexing='ij'); o += am*nd.map_coordinates(g, [yy, xx], order=2 if gh*gw < 4e5 else 1); am *= .5
    return o/1.4
def cumulus(w, h, clouds, light, seed=1):
    """clouds: (x, base y, width, height) in pixels. Returns lit value 0..1, depth in the cloud 0..1, alpha."""
    r = np.random.default_rng(seed); Z = np.full((h, w), -1e9, np.float32)
    def ball(x, y, z, R):
        x0, x1, y0, y1 = int(max(0, x-R)), int(min(w, x+R+1)), int(max(0, y-R)), int(min(h, y+R+1))
        if x1 <= x0 or y1 <= y0: return
        yy, xx = np.ogrid[y0:y1, x0:x1]; q = R*R-(xx-x)**2-(yy-y)**2; p = Z[y0:y1, x0:x1]; np.maximum(p, np.where(q > 0, z+np.sqrt(np.maximum(q, 0)), -1e9), out=p)
    base = np.zeros((h, w), np.float32); base[:] = 1e9
    for cx, by, cw, ch in clouds:
        n = 26
        for _ in range(n):
            u = r.normal(0, .30); top = ch*math.exp(-(u/.34)**2)*r.uniform(.45, 1); R = cw*r.uniform(.07, .15); x, y = cx+u*cw, by-top+R*.6
            for yy in np.arange(y, by, R*.8): ball(x+r.normal(0, R*.25), yy, 0, R)
            for _ in range(26):
                a = r.uniform(-.2, math.pi+.2); e = r.uniform(0, 1.2); R2 = R*r.uniform(.22, .45); d = np.array([math.cos(a)*math.cos(e), -math.sin(a)*math.cos(e), math.sin(e)])*R*.93; ball(x+d[0], y+d[1], d[2], R2)
                for _ in range(5):
                    a2 = r.uniform(-.3, math.pi+.3); R3 = R2*r.uniform(.25, .5); ball(x+d[0]+math.cos(a2)*R2*.93, y+d[1]-math.sin(a2)*R2*.93, d[2]+R2*r.uniform(-.2, .6), R3)
        xx = np.arange(w); m = np.abs(xx-cx) < cw*1.2; base[:, m] = np.minimum(base[:, m], by)
    A = Z > -1e8; Zs = np.where(A, Z, np.nan); Zf = np.where(A, Z, 0); yy = np.arange(h)[:, None]
    A = nd.gaussian_filter(A.astype(np.float32), .8)*np.clip((base-yy)/(h*.10)+.15, 0, 1)
    g = nd.gaussian_filter(Zf, 1.2); gy, gx = np.gradient(g); n = np.stack([-gx, -gy, np.ones_like(g)*1.0], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    big = nd.gaussian_filter(Zf, w*.012); by_, bx = np.gradient(big); nb = np.stack([-bx, -by_, np.ones_like(g)*.8], -1); nb /= np.linalg.norm(nb, axis=-1, keepdims=True)
    L = np.array(light, float); L /= np.linalg.norm(L); return np.clip(.5*(n@L)+.5*(nb@L), -1, 1), np.clip((base-yy)/h, 0, 1), A
def grade(v, stops):
    p = [s[0] for s in stops]; c = np.array([s[1] for s in stops]); return np.stack([np.interp(v, p, c[:, k]) for k in range(3)], -1)
def soft(v, cuts, w=.03):
    """Steps with a narrow soft edge, as a brush leaves them."""
    o = np.zeros_like(v)
    for c in cuts: t = np.clip((v-c)/w+.5, 0, 1); o += t*t*(3-2*t)
    return o/len(cuts)
