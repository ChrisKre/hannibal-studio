"""Films a function frame(second) -> float image (H, W, 3) in 0..1, on several processes.  Also draws words."""
import subprocess, os, sys, numpy as np
from multiprocessing import Process
from functools import lru_cache
from PIL import Image, ImageDraw, ImageFont, ImageFilter
W, H, FPS = 1920, 1080, 30
F = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../src/web/fonts/')
def ease(t, a, b): x = np.clip((t - a) / (b - a), 0, 1); return float(x * x * (3 - 2 * x))
@lru_cache(4000)
def _word(text, font, size, track):
    f = ImageFont.truetype(F + font, size); w = int(sum(f.getlength(c) + track for c in text)) + 40; im = Image.new('L', (w, size * 2 + 20)); d = ImageDraw.Draw(im); x = 20.
    if track == 0: d.text((20, 10), text, 255, font=f)
    else:
        for c in text: d.text((x, 10), c, 255, font=f); x += f.getlength(c) + track
    sh = im.filter(ImageFilter.GaussianBlur(size * .18 + 3)); return np.asarray(im, 'f4') / 255, np.asarray(sh, 'f4') / 255, w - 40
def word(img, text, x, y, size, a=1., col=(.93, .89, .80), font='Alegreya.ttf', anchor='l', track=0, shade=.75):
    """x, y: left (or middle, right) and the top of the line."""
    if a <= .003: return
    m, s, w = _word(text, font, size, track); x = int(x - 20 - {'l': 0, 'm': w / 2, 'r': w}[anchor]); y = int(y - 10); h, k = m.shape
    y0, y1, x0, x1 = max(y, 0), min(y + h, H), max(x, 0), min(x + k, W)
    if y1 <= y0 or x1 <= x0: return
    q = np.s_[y0 - y:y1 - y, x0 - x:x1 - x]; p = img[y0:y1, x0:x1]; p *= 1 - np.minimum(s[q] * 1.6, 1)[..., None] * shade * a; mm = m[q][..., None] * a; p[:] = p * (1 - mm) + np.array(col, 'f4') * mm
def splat(img, x, y, c, r):                      # soft round lights: c is (n, 3)
    k = int(np.ceil(r * 3)); ix, iy = np.floor(x).astype(int), np.floor(y).astype(int); fx, fy = x - ix, y - iy
    for b in range(-k, k + 1):
        for a in range(-k, k + 1):
            g = np.exp(-((a - fx)**2 + (b - fy)**2) / (2 * r * r)); X, Y = ix + a, iy + b; ok = (X >= 0) & (X < W) & (Y >= 0) & (Y < H) & (g > .01)
            np.add.at(img, (Y[ok], X[ok]), c[ok] * g[ok, None])
def u8(img): return (np.clip(img, 0, 1) * 255 + .5).astype('u1')
def film(frame, out, secs, wav=None, workers=4):
    if '--at' in sys.argv:
        for t in sys.argv[sys.argv.index('--at') + 1].split(','): Image.fromarray(u8(frame(float(t)))).save(f'{out}-{t}.jpg', quality=93)
        return
    N = int(secs * FPS); parts = [f'{out}.{i}.mp4' for i in range(workers)]
    def run(i):
        ff = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-crf', '17', '-preset', 'medium', '-threads', '1', '-pix_fmt', 'yuv420p', parts[i]], stdin=subprocess.PIPE)
        for n in range(N * i // workers, N * (i + 1) // workers): ff.stdin.write(u8(frame(n / FPS)).tobytes())
        ff.stdin.close(); ff.wait()
    ps = [Process(target=run, args=(i,)) for i in range(workers)]; [p.start() for p in ps]; [p.join() for p in ps]
    open(f'{out}.txt', 'w').write('\n'.join(f"file '{os.path.abspath(p)}'" for p in parts))
    a = ['-i', wav, '-c:a', 'aac', '-b:a', '160k', '-af', 'apad', '-shortest'] if wav else []
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', f'{out}.txt', *a, '-c:v', 'copy', '-movflags', '+faststart', out], check=True); [os.remove(p) for p in parts + [f'{out}.txt']]
