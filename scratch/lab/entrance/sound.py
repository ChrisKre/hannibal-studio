"""Quiet noises under the entrance, all made here.  sound.py VOICE.wav OUT.wav [FROM TO]  (FROM TO cuts seconds out)"""
import sys; sys.dont_write_bytecode = True
import numpy as np, wave
src, out = sys.argv[1:3]; w = wave.open(src); SR = w.getframerate(); v = np.frombuffer(w.readframes(w.getnframes()), '<i2') / 32768; n = len(v); t = np.arange(n) / SR; rng = np.random.default_rng(5)
def band(a, b): f = np.fft.rfft(rng.normal(size=n)); q = np.fft.rfftfreq(n, 1 / SR); return np.fft.irfft(f / np.sqrt(1 + (a / (q + 1)) ** 4) / np.sqrt(1 + (q / b) ** 4), n)
ip = lambda x, y: np.interp(t, x, y); unit = lambda q: q / np.abs(q).max()
bed = np.zeros(n); k = np.arange(int(.12 * SR)) / SR
def hoofs(a, b, horses, loud, near):                     # a gallop: three beats and a gap, each horse in its own time
    s = np.zeros(n)
    for h in range(horses):
        at = a + rng.uniform(0, .5); step = rng.uniform(.44, .52); f = rng.uniform(70, 120)
        while at < b:
            for d in (0, .11, .2):
                i = int((at + d + rng.normal(0, .006)) * SR)
                if i + len(k) < n: s[i:i + len(k)] += rng.uniform(.6, 1) * (np.sin(2 * np.pi * f * k) + near * rng.normal(size=len(k)) * .35) * np.exp(-k * 45)
            at += step
    return unit(s) * loud * ip([a, a + .8, b - 1.5, b], [0, 1, 1, 0])
bed += hoofs(12, 21, 1, .16, 1) + hoofs(15.6, 27, 22, .15, .5)
bed += unit(band(300, 1100)) * .05 * (.6 + .4 * np.sin(t * .7) * np.sin(t * .31 + 1)) * ip([0, 2, 12, 28, 31, 47, 49], [0, .7, .5, .5, 1, 1, 0])
x = t - 36.9; bed += np.where(x > 0, np.sin(2 * np.pi * 58 * x) * np.exp(-np.clip(x, 0, 9) * 1.6), 0) * .22    # one deep drum on his name
m = v * .95 + bed; m = m / max(1, np.abs(m).max() / .97)
if len(sys.argv) > 3: a, b = (int(float(q) * SR) for q in sys.argv[3:5]); m = m[a:b]
o = wave.open(out, 'wb'); o.setnchannels(1); o.setsampwidth(2); o.setframerate(SR); o.writeframes((m * 32767).astype('<i2').tobytes()); print('peak', np.abs(m).max(), 'bed', np.abs(bed).max(), 'seconds', len(m) / SR)
