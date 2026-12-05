import numpy as np, subprocess, sys
from multiprocessing import Pool
from scipy.ndimage import binary_closing, binary_fill_holes, binary_erosion, label, gaussian_filter, map_coordinates, maximum_filter, zoom
from PIL import Image
D = sys.argv[1]; W, H, T0 = 1280, 720, 36.0
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); cx, cy = W/2, H/2
rad = np.hypot((xx-cx)/(W/2), (yy-cy)/(H/2)); near = np.hypot((xx-cx)/W, (yy-cy)/W)
G = np.random.default_rng(4).random((256, 256)).astype(np.float32)
def cloud(t, m, sx, sy, oct=4):
    o = np.zeros((H//4, W//4), np.float32); a = 1; s = 0; y, x = yy[::4, ::4], xx[::4, ::4]
    for k in range(oct): o += a*map_coordinates(G, [(y+t*sy)/m*2**k % 256, (x+t*sx)/m*2**k % 256], order=1, mode='grid-wrap'); s += a; a *= .5
    return zoom(o/s, 4, order=1)[:H, :W]
sm = lambda t, a, b: (lambda u: u*u*(3-2*u))(min(1, max(0, (t-a)/(b-a))))
r = np.random.default_rng(6); F = [(r.random(n)*W*1.2, r.random(n)*H*1.2, v*(.8+.4*r.random(n)), s, a, r.random(n)*6) for n, v, s, a in ((520, 70, .75, .55), (260, 130, 1.25, .7), (90, 240, 2.3, .75))]
def snow(t):
    o = np.zeros((H, W), np.float32)
    for x, y, v, s, a, p in F:
        px = (x-v*1.25*t+14*np.sin(t*1.3+p)) % (W*1.2)-W*.1; py = (y+v*t) % (H*1.2)-H*.1
        for X, Y, V in zip(px, py, v):
            n = int(3*s+2); x0, y0 = int(X), int(Y)
            if n < x0 < W-n-1 and n < y0 < H-n-1:
                sl = np.s_[y0-n:y0+n+1, x0-n:x0+n+1]; dx, dy = xx[sl]-X, yy[sl]-Y; u, w = (-dx*1.25+dy)/1.6, (dx+dy*1.25)/1.6
                o[sl] = np.maximum(o[sl], a*np.exp(-(u/(s*1.9))**2-(w/s)**2))
    return o
lum = lambda g: (g@np.array([.3, .59, .11], np.float32))[..., None]
mul = lambda g, c: g*np.array(c, np.float32)
def danger(g, t):
    b = np.stack([gaussian_filter(g[..., c], 5.5) for c in range(3)], -1); f = np.clip((near-.15)/.17, 0, 1)[..., None]; g = g*(1-f)+b*f
    g = lum(g)*.42+g*.58; g = mul(g, (1.04, .92, .86)); pulse = 1+.03*np.sin(t*5); return g*(1.08-.92*np.clip(rad*pulse-.28, 0, 1)**1.15)[..., None]
def storm(g, t):
    g = lum(g)*.62+g*.38; g = mul(g, (.70, .84, 1.06))*.86; g = (g-110)*1.1+106; sh = np.clip((cloud(t, 330, 60, -22)-.42)*3.2, 0, 1)[..., None]; g = g*(1-.42*sh)
    fog = np.clip((cloud(t+9, 210, 95, -35, 5)-.47)*2.6, 0, .58)[..., None]*np.clip((near-.02)/.13, .12, 1)[..., None]; g = g*(1-fog)+np.array([196, 208, 220], np.float32)*fog; g = g*(1-.45*np.clip(rad-.45, 0, 1))[..., None]
    s = snow(t)[..., None]; return g*(1-s)+np.array([246, 250, 255], np.float32)*s
def italy(g, t):
    sun = np.exp(-np.hypot((xx-W*1.02)/(W*.62), (yy-H*.34)/(H*.95))**2)[..., None]; g = (g-118)*1.1+120; g = mul(g, (1.05, .985, .84)); g = g*(.92+.16*sun)+np.array([34, 20, 2], np.float32)*sun
    return g*(1-.38*np.clip(rad-.6, 0, 1))[..., None]
def unknown(g, t):
    f = np.clip((np.hypot((xx-W*.37)/W, (yy-H*.5)/W)-.11)/.17, 0, 1)[..., None]; b = np.stack([gaussian_filter(g[..., c], 3) for c in range(3)], -1)
    return g*(1-f)+(mul(lum(b)*.75+b*.25, (.40, .44, .56)))*f
def over(e, full, clean):
    d = np.abs(full-clean).max(-1); m = binary_fill_holes(binary_closing(gaussian_filter(d, 1) > 9, iterations=5)); l, n = label(m); big = np.bincount(l.ravel()) > 9000; big[0] = False
    m = binary_erosion(big[l], iterations=2); k = np.clip(np.percentile(d[m], 60)/70, 0, 1) if m.any() else 0; a = gaussian_filter(m.astype(np.float32), .8)[..., None]*min(1, k*1.6); return e*(1-a)+full*a
def one(job):
    i, fu, cl = job; t = T0+i/30; full, clean = (np.frombuffer(b, np.uint8).reshape(H, W, 3).astype(np.float32) for b in (fu, cl)); g = clean
    for f, a, b, c, d in ((danger, 36.6, 38, 41.2, 42.6), (storm, 41.8, 43.6, 48.0, 50.4), (italy, 49.6, 53, 99, 100)):
        k = sm(t, a, b)*(1-sm(t, c, d))
        if k > .003: g = g*(1-k)+f(clean, t)*k
    return np.clip(over(g, full, clean), 0, 255).astype(np.uint8).tobytes()
def frames(p):
    q = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', p, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
    while len(b := q.stdout.read(W*H*3)) == W*H*3: yield b
if __name__ == '__main__':
    o = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', '30', '-i', '-', '-c:v', 'libx264', '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', D+'/moods.mp4'], stdin=subprocess.PIPE)
    keep = {int((t-T0)*30): n for t, n in ((39.8, 'danger'), (45.8, 'storm'), (54.9, 'italy'))}
    jobs = ((i, a, b) for i, (a, b) in enumerate(zip(frames(D+'/full.mp4'), frames(D+'/clean.mp4'))))
    with Pool(6) as p:
        for i, b in enumerate(p.imap(one, jobs, 2)):
            o.stdin.write(b)
            if i in keep: Image.frombytes('RGB', (W, H), b).save(f'{D}/mood-{keep[i]}.png')
    o.stdin.close(); o.wait(); n = 0
    for i, a in enumerate(frames(D+'/full.mp4')):
        if i in keep: Image.frombytes('RGB', (W, H), a).save(f'{D}/mood-{keep[i]}-before.png')
    fu, cl = next(frames(D+'/q-full.mp4')), next(frames(D+'/q-clean.mp4')); full, clean = (np.frombuffer(b, np.uint8).reshape(H, W, 3).astype(np.float32) for b in (fu, cl))
    Image.fromarray(np.clip(over(unknown(clean, 30), full, clean), 0, 255).astype(np.uint8)).save(D+'/mood-unknown.png'); Image.frombytes('RGB', (W, H), fu).save(D+'/mood-unknown-before.png')
