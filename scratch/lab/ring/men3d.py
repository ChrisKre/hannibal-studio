"""Small men in the colours of the block style, and a plain renderer for tens of thousands of them:
one view from above at 60 degrees, one sun with real shadows. Metres; x east, y north, z up."""
import numpy as np, math
from numba import njit
P = math.radians(60); SP, CP = math.sin(P), math.cos(P)
def hexc(h): h = h.lstrip('#'); return np.array([(int(h[i:i + 2], 16) / 255)**2.2 for i in (0, 2, 4)], 'f4')
RED, BLUE, GREEN, CREAM, SKIN, BRONZE, LEATHER, STEEL, HAIR, WOOD = map(hexc, ('#85291f', '#2b5674', '#2c5a3a', '#cdb88f', '#7d5a3f', '#7a6234', '#3a2a1d', '#8f9698', '#57361b', '#5f4630'))
class Shape:
    def __init__(s): s.v, s.n, s.c = [], [], []
    def tri(s, a, b, c, na, nb, nc, col): s.v.append((a, b, c)); s.n.append((na, nb, nc)); s.c.append(col)
    def lathe(s, prof, k, col, at=(0, 0, 0), sx=1., sy=1.):        # rings of (radius, z), smooth round
        an = np.arange(k) * 2 * np.pi / k; R = [np.stack([np.cos(an) * r * sx, np.sin(an) * r * sy, np.full(k, z)], 1) + at for r, z in prof]; N = []
        for i in range(len(prof)):
            a, b = prof[max(i - 1, 0)], prof[min(i + 1, len(prof) - 1)]; dr, dz = b[0] - a[0], b[1] - a[1]; q = math.hypot(dr, dz) or 1; N.append(np.stack([np.cos(an) * dz / q, np.sin(an) * dz / q, np.full(k, -dr / q)], 1))
        for i in range(len(prof) - 1):
            for j in range(k):
                l = (j + 1) % k; s.tri(R[i][j], R[i][l], R[i + 1][l], N[i][j], N[i][l], N[i + 1][l], col); s.tri(R[i][j], R[i + 1][l], R[i + 1][j], N[i][j], N[i + 1][l], N[i + 1][j], col)
    def rod(s, a, b, r, k, col):
        a, b = np.array(a, float), np.array(b, float); d = b - a; d /= np.linalg.norm(d); u = np.cross(d, [0, 0, 1.] if abs(d[2]) < .9 else [1., 0, 0]); u /= np.linalg.norm(u); w = np.cross(d, u)
        q = [u * math.cos(t) + w * math.sin(t) for t in np.arange(k) * 2 * np.pi / k]
        for i in range(k):
            m, n = q[i], q[(i + 1) % k]; s.tri(a + m * r, a + n * r, b + n * r, m, n, n, col); s.tri(a + m * r, b + n * r, b + m * r, m, n, m, col); s.tri(b, b + m * r, b + n * r, d, d, d, col)
    def plate(s, c, w, h, bend, k, col, rim=None, back=LEATHER, oval=False):   # a shield, standing, facing +x
        ys = np.linspace(-1, 1, k + 1); nz = 6 if oval else 1; zs = np.linspace(-1, 1, nz + 1)
        for i in range(k):
            for j in range(nz):
                def pt(y, z):
                    f = math.sqrt(max(0, 1 - z * z)) if oval else 1; yy = y * f; return np.array([c[0] - bend * yy * yy, c[1] + yy * w / 2, c[2] + z * h / 2]), np.array([1., 2 * bend * yy / (w / 2), 0]) / math.hypot(1, 2 * bend * yy / (w / 2))
                q = [pt(ys[i], zs[j]), pt(ys[i + 1], zs[j]), pt(ys[i + 1], zs[j + 1]), pt(ys[i], zs[j + 1])]; edge = rim is not None and not oval and (i in (0, k - 1)); cc = rim if edge else col
                for a, b, d in ((0, 1, 2), (0, 2, 3)): s.tri(q[a][0], q[b][0], q[d][0], q[a][1], q[b][1], q[d][1], cc); o = np.array([-.03, 0, 0]); s.tri(q[a][0] + o, q[b][0] + o, q[d][0] + o, -q[a][1], -q[b][1], -q[d][1], back)
    def out(s): return np.array(s.v, 'f4'), np.array(s.n, 'f4'), np.array(s.c, 'f4')
def man(side, fine):
    """side 0 Roman, 1 Gaul, 2 Libyan; fine 2 close, 1 middle, 0 far. Looks along +x."""
    s = Shape(); k = (4, 7, 16)[fine]; cloth = (RED, BLUE, GREEN)[side]
    if fine:
        for y in (-.11, .11): s.rod((.02 + y * .8, y, .02), (0, y, .82), .062, max(4, k // 2), SKIN); s.rod((-.06 + y * .8, y, .04), (.17 + y * .8, y, .04), .05, 4, LEATHER)
        s.lathe([(.25, .60), (.205, .92), (.20, .98)], k, cloth, sx=.82); s.lathe([(.20, .98), (.235, 1.22), (.23, 1.36), (.12, 1.46), (.05, 1.48)], k, cloth, sx=.78, sy=1.08)
        s.lathe([(.212, .95), (.212, 1.0)], k, LEATHER, sx=.80); hz = 1.60; s.lathe([(.03, hz - .13), (.09, hz - .09), (.112, hz), (.09, hz + .08), (.0, hz + .115)], k, SKIN)
        if side == 1: s.lathe([(.122, hz - .02), (.115, hz + .06), (.07, hz + .12), (0, hz + .14)], k, HAIR, at=(-.02, 0, 0))
        else: s.lathe([(.155, hz - .0), (.128, hz + .02), (.12, hz + .08), (.075, hz + .14), (.02, hz + .165), (.015, hz + .2), (0, hz + .2)], k, BRONZE)
        if side == 0 and fine == 2:
            for y in (-.05, 0, .05): s.rod((-.02, y, hz + .16), (-.05, y * 1.4, hz + .42), .012, 4, hexc('#3a1210'))
        s.rod((0, -.25, 1.34), (.20, -.30, 1.10), .05, max(4, k // 2), SKIN); s.rod((.20, -.30, 1.10), (.42, -.24, 1.16), .042, max(4, k // 2), SKIN); s.rod((0, .25, 1.34), (.26, .22, 1.08), .05, max(4, k // 2), SKIN)
        if side == 2: s.rod((-.5, -.25, 1.22), (1.35, -.23, 1.14), .016, 4, WOOD); s.rod((1.35, -.23, 1.14), (1.55, -.23, 1.13), .035, 4, STEEL)
        else: s.rod((.42, -.24, 1.16), (.98, -.2, 1.34), .022, 4, STEEL)
    else: s.lathe([(.22, .1), (.24, .7), (.25, 1.32), (.08, 1.46)], 4, cloth); s.lathe([(.13, 1.46), (.14, 1.62), (0, 1.78)], 4, HAIR if side == 1 else BRONZE)
    if side == 0: s.plate((.36, .14, .86), .72, 1.12, .12, (2, 6, 14)[fine], cloth * 1.15, CREAM * .8 if fine == 2 else None); s.rod((.36, .14, .86), (.43, .14, .86), .09, max(4, k // 2), BRONZE) if fine else None
    else: s.plate((.36, .12, .88), .66, 1.10 if side == 1 else .9, .05, (2, 6, 12)[fine], cloth * 1.15, oval=fine > 0); s.rod((.36, .12, .88), (.42, .12, .88), .08, max(4, k // 2), CREAM * .8) if fine else None
    return s.out()
@njit(cache=True, fastmath=True)
def _fill(zb, cb, nb, ax, ay, az, bx, by, bz, cx, cy, cz, n0, n1, n2, r, g, b, shade):
    H, W = zb.shape; x0, x1 = max(int(min(ax, bx, cx)), 0), min(int(max(ax, bx, cx)) + 1, W - 1); y0, y1 = max(int(min(ay, by, cy)), 0), min(int(max(ay, by, cy)) + 1, H - 1)
    if x0 > x1 or y0 > y1: return
    D = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
    if abs(D) < 1e-9: return
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            px, py = x + .5, y + .5; u = ((by - cy) * (px - cx) + (cx - bx) * (py - cy)) / D; v = ((cy - ay) * (px - cx) + (ax - cx) * (py - cy)) / D; w = 1 - u - v
            if u < 0 or v < 0 or w < 0: continue
            z = u * az + v * bz + w * cz
            if z < zb[y, x]:
                zb[y, x] = z
                if shade:
                    cb[y, x, 0], cb[y, x, 1], cb[y, x, 2] = r, g, b
                    for k in range(3): nb[y, x, k] = u * n0[k] + v * n1[k] + w * n2[k]
@njit(cache=True, fastmath=True)
def draw(V, N, C, pos, yaw, fall, fdir, lift, tint, zb, cb, nb, s, ox, oy, sun, light, su, sv, sz):
    """light False: the camera's picture. True: depths seen from the sun (su, sv, sz are its axes)."""
    H, W = zb.shape; m = len(V); p = np.zeros((3, 3)); n = np.zeros((3, 3)); q = np.zeros((3, 3))
    for i in range(len(pos)):
        cy, sy = math.cos(yaw[i]), math.sin(yaw[i]); cf, sf = math.cos(fall[i]), math.sin(fall[i]); fx, fy = math.cos(fdir[i]), math.sin(fdir[i])
        if light: X = (pos[i, 0] * su[0] + pos[i, 1] * su[1]) * s + ox; Y = (pos[i, 0] * sv[0] + pos[i, 1] * sv[1]) * s + oy
        else: X = pos[i, 0] * s + ox; Y = -pos[i, 1] * SP * s + oy
        if X < -4 * s or X > W + 4 * s or Y < -4 * s or Y > H + 4 * s: continue
        for t in range(m):
            for k in range(3):
                for o, (A, T) in enumerate(((V, 1.), (N, 0.))):
                    x, y, z = A[t, k, 0], A[t, k, 1], A[t, k, 2]; x, y = x * cy - y * sy, x * sy + y * cy
                    d = x * fx + y * fy; dd = d * cf + z * sf; z = z * cf - d * sf; x += (dd - d) * fx; y += (dd - d) * fy      # tips over its feet
                    if o == 0: p[k, 0], p[k, 1], p[k, 2] = x + pos[i, 0], y + pos[i, 1], z * (1 - .25 * sf) + lift[i]
                    else: n[k, 0], n[k, 1], n[k, 2] = x, y, z
            for k in range(3):
                x, y, z = p[k, 0], p[k, 1], p[k, 2]
                if light: q[k, 0] = (x * su[0] + y * su[1]) * s + ox; q[k, 1] = (x * sv[0] + y * sv[1] + z * sv[2]) * s + oy; q[k, 2] = x * sz[0] + y * sz[1] + z * sz[2]
                else: q[k, 0] = x * s + ox; q[k, 1] = -(y * SP + z * CP) * s + oy; q[k, 2] = y * CP - z * SP
            _fill(zb, cb, nb, q[0, 0], q[0, 1], q[0, 2], q[1, 0], q[1, 1], q[1, 2], q[2, 0], q[2, 1], q[2, 2], n[0], n[1], n[2], C[t, 0] * tint[i, 0], C[t, 1] * tint[i, 1], C[t, 2] * tint[i, 2], not light)
@njit(cache=True, fastmath=True)
def tex(T, x, y):
    n = T.shape[0]; fx, fy = math.floor(x), math.floor(y); u, v = x - fx, y - fy; i, j = int(fy) % n, int(fx) % n; a, b = (i + 1) % n, (j + 1) % n
    return (T[i, j] * (1 - u) + T[i, b] * u) * (1 - v) + (T[a, j] * (1 - u) + T[a, b] * u) * v
@njit(cache=True, fastmath=True)
def light(zb, cb, nb, out, T, s, ox, oy, sd, sunc, amb, sm, ss, sox, soy, su, sv, sz, stain, sts, bias):
    """sd: towards the sun. stain: how trampled the ground is, one cell sts metres."""
    H, W = zb.shape; SH, SW = sm.shape; f1, f2 = min(1., s / 60), min(1., s / 9); K = stain.shape[0]
    for r in range(H):
        for c in range(W):
            sx, sy = (c + .5 - ox) / s, -(r + .5 - oy) / s; z = zb[r, c]
            if z > 1e8:
                x, y, h = sx, sy / SP, 0.; big = tex(T, x * 1.7, y * 1.7); mid = tex(T, x * 11 + 300, y * 11 + 70); fin = tex(T, x * 73 + 11, y * 73 + 500)
                g = .5 + .16 * big + .12 * tex(T, x * .31 + 40, y * .31 + 9); g = min(max(g, 0.), 1.); a, b, d = .098 * g + .052 * (1 - g), .080 * g + .060 * (1 - g), .034 * g + .026 * (1 - g); q = 1 + (.10 + .14 * f2) * mid + .22 * fin * f1
                u, v = x / sts + K / 2, -y / sts + K / 2; i, j = int(v), int(u); tr = 0.
                if 0 <= i < K - 1 and 0 <= j < K - 1: e, o = v - i, u - j; tr = (stain[i, j] * (1 - o) + stain[i, j + 1] * o) * (1 - e) + (stain[i + 1, j] * (1 - o) + stain[i + 1, j + 1] * o) * e
                a, b, d = (a * (1 - tr) + .074 * tr) * q, (b * (1 - tr) + .052 * tr) * q, (d * (1 - tr) + .034 * tr) * q
                e = .10 * f2; n0 = (tex(T, x * 11 + 301, y * 11 + 70) - tex(T, x * 11 + 299, y * 11 + 70)) * -e * 2 + (tex(T, x * 1.7 + 2, y * 1.7) - big) * -.10; n1 = (tex(T, x * 11 + 300, y * 11 + 71) - tex(T, x * 11 + 300, y * 11 + 69)) * -e * 2 + (tex(T, x * 1.7, y * 1.7 + 2) - big) * -.10; n2 = 1.; occ = 1.
            else:
                # from the picture back to the place: sy = y SP + h CP, z = y CP - h SP
                y = sy * SP + z * CP; h = sy * CP - z * SP; x = sx; a, b, d = cb[r, c, 0], cb[r, c, 1], cb[r, c, 2]; n0, n1, n2 = nb[r, c, 0], nb[r, c, 1], nb[r, c, 2]; occ = .35 + .65 * min(max(h / 1.5, 0.), 1.)
            q = 1 / math.sqrt(n0 * n0 + n1 * n1 + n2 * n2 + 1e-9); n0, n1, n2 = n0 * q, n1 * q, n2 * q; l = max(0., n0 * sd[0] + n1 * sd[1] + n2 * sd[2])
            if z > 1e8: l = l * .75 + sd[2] * .25 + .10
            U, V = (x * su[0] + y * su[1]) * ss + sox, (x * sv[0] + y * sv[1] + h * sv[2]) * ss + soy; D = x * sz[0] + y * sz[1] + h * sz[2] - bias; lit = 0.
            for a1 in range(-1, 2):
                for b1 in range(-1, 2):
                    i, j = int(V + a1 * .9), int(U + b1 * .9); lit += 1. if (i < 0 or j < 0 or i >= SH or j >= SW or sm[i, j] > D) else 0.
            l *= lit / 9; sky = (.55 + .45 * n2) * occ; col = (a, b, d)
            for k in range(3): out[r, c, k] = col[k] * (l * sunc[k] + sky * amb[k])
