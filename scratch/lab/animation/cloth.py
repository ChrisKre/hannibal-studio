"""A cloak as a net of threads, pulled by wind and weight, kept off the body (position based dynamics)."""
import numpy as np, numba as nb, math
@nb.njit(cache=True)
def run(P, V, pins, W, rest, caps, wind, gust, steps, sub, dt, seed):
    n, m = P.shape[:2]; out = np.zeros((steps, n, m, 3)); h = dt/sub; t = 0.
    for s in range(steps):
        for q in range(sub):
            t += h; Q = P.copy()
            for i in range(n):
                for j in range(m):
                    if W[i, j] == 0: continue
                    i0, i1, j0, j1 = max(i-1, 0), min(i+1, n-1), max(j-1, 0), min(j+1, m-1)
                    a = P[i1, j]-P[i0, j]; b = P[i, j1]-P[i, j0]; nx = a[1]*b[2]-a[2]*b[1]; ny = a[2]*b[0]-a[0]*b[2]; nz = a[0]*b[1]-a[1]*b[0]; l = math.sqrt(nx*nx+ny*ny+nz*nz)+1e-9; nx /= l; ny /= l; nz /= l
                    x, y, z = P[i, j]; g = 1+gust*(math.sin(3.1*t-2.6*x-1.2*y)+.6*math.sin(5.3*t-4.7*z+1.9*x+seed)+.4*math.sin(9.7*t-7*x+3*z))
                    ux = wind[0]*g-V[i, j, 0]; uy = wind[1]*g+gust*2.2*math.sin(4.3*t+3*z-3*x)-V[i, j, 1]; uz = wind[2]*g+gust*1.6*math.sin(3.7*t-4*x)-V[i, j, 2]
                    d = ux*nx+uy*ny+uz*nz; k = 2.1*d
                    V[i, j, 0] += h*(k*nx+.25*ux); V[i, j, 1] += h*(k*ny+.25*uy); V[i, j, 2] += h*(k*nz+.25*uz-9.8)
                    P[i, j] += V[i, j]*h
            for it in range(14):
                for (di, dj, st) in ((1, 0, .95), (0, 1, .95), (1, 1, .35), (1, -1, .35), (2, 0, .10), (0, 2, .10)):
                    L = math.sqrt((di*rest[0])**2+(dj*rest[1])**2)
                    for i in range(n-di):
                        for j in range(max(0, -dj), min(m, m-dj)):
                            w1, w2 = W[i, j], W[i+di, j+dj]
                            if w1+w2 == 0: continue
                            d = P[i+di, j+dj]-P[i, j]; l = math.sqrt(d[0]**2+d[1]**2+d[2]**2)+1e-9; c = st*(l-L)/l/(w1+w2); P[i, j] += d*c*w1; P[i+di, j+dj] -= d*c*w2
                if it % 4 == 3 or it == 13:
                    for i in range(n):
                        for j in range(m):
                            if W[i, j] == 0: continue
                            for c in range(len(caps)):
                                a = caps[c, :3]; b = caps[c, 3:6]; R = caps[c, 6]; ab = b-a; p = P[i, j]-a; u = min(1., max(0., (p[0]*ab[0]+p[1]*ab[1]+p[2]*ab[2])/(ab[0]**2+ab[1]**2+ab[2]**2+1e-9)))
                                dx, dy, dz = p[0]-u*ab[0], p[1]-u*ab[1], p[2]-u*ab[2]; l = math.sqrt(dx*dx+dy*dy+dz*dz)+1e-9
                                if l < R: k = (R-l)/l; P[i, j, 0] += dx*k; P[i, j, 1] += dy*k; P[i, j, 2] += dz*k
                            if P[i, j, 2] < .02: P[i, j, 2] = .02
            for i in range(n):
                for j in range(m):
                    for k in range(3): V[i, j, k] = (P[i, j, k]-Q[i, j, k])/h*.995
        out[s] = P
    return out
def cloak(seconds, wind=(5, 3, .6), gust=.35, n=52, m=64, width=1.7, length=1.5, fps=24, settle=2.5, seed=0.):
    """Hung over the shoulders and the upper back. Returns frames of points (n down, m across)."""
    a = np.linspace(-1.9, 1.9, m); top = np.stack([.235*np.sin(a), .035+.115*np.cos(a)*1.0, 1.485-.02*np.abs(a)**1.5+.0*a], -1)
    P = np.zeros((n, m, 3)); s = np.linspace(0, 1, n)[:, None]; spread = np.linspace(-.5, .5, m)*width
    P[...] = top[None]; P[..., 2] -= s*length*.93; P[..., 0] += s*(spread-top[:, 0])*.35; P[..., 1] += s*.18+.03*np.sin(np.arange(m)*.8)*s
    W = np.ones((n, m)); W[0] = 0; caps = np.array([[0, 0, 1.38, 0, 0, 1.0, .185], [-.17, 0, 1.40, .17, 0, 1.40, .135], [0, 0, .98, 0, 0, .70, .22], [.10, 0, .7, .17, -.08, .1, .09], [-.10, 0, .7, -.17, .08, .1, .09], [.22, 0, 1.4, .34, -.02, .95, .075], [-.22, 0, 1.4, -.34, -.02, .95, .075]], float)
    F = run(P, np.zeros_like(P), W, W, np.array([length/(n-1), width/(m-1)]), caps, np.array(wind, float), gust, int((seconds+settle)*fps), 8, 1/fps, seed); return F[int(settle*fps):]
def skin(P, up=2, thick=.006):
    """The net as a smooth double sheet."""
    from scipy.ndimage import zoom
    n, m = P.shape[:2]; Q = np.stack([zoom(P[..., k], up, order=3, mode='nearest') for k in range(3)], -1); n, m = Q.shape[:2]
    a = np.gradient(Q, axis=0); b = np.gradient(Q, axis=1); N = np.cross(a, b); N /= np.linalg.norm(N, axis=-1, keepdims=True)+1e-9
    g = np.arange(n*m).reshape(n, m); f = np.concatenate([np.stack([g[:-1, :-1], g[1:, :-1], g[1:, 1:]], -1).reshape(-1, 3), np.stack([g[:-1, :-1], g[1:, 1:], g[:-1, 1:]], -1).reshape(-1, 3)]).astype(np.int32)
    return ((Q+N*thick).reshape(-1, 3), f), ((Q-N*thick).reshape(-1, 3), f[:, ::-1])
