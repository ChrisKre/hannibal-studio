"""Quiet noises under a lab clip, all made here.  noise.py stars|rain|men|ring|shadow VOICE.wav OUT.wav"""
import sys, os; sys.dont_write_bytecode = True
import numpy as np, wave; from scipy.signal import butter, sosfilt, fftconvolve
kind, src, out = sys.argv[1:4]; w = wave.open(src); SR = w.getframerate(); v = np.frombuffer(w.readframes(w.getnframes()), '<i2') / 32768; n = len(v); t = np.arange(n) / SR; rng = np.random.default_rng(5)
band = lambda a, b: sosfilt(butter(2, [a, b], 'band', fs=SR, output='sos'), rng.normal(size=n)); ip = lambda x, y: np.interp(t, x, y); unit = lambda q: q / np.abs(q).max()
if kind == 'stars': bed = unit(band(180, 700) * (.6 + .4 * np.sin(t * .7) * np.sin(t * .31 + 1))) * .05 * ip([0, 2, 31, 33], [0, 1, 1, 0])
if kind == 'rain': bed = unit(band(900, 6500)) * .10 * ip([1.2, 4, 11, 14], [0, 1, 1, 0]) + unit(band(50, 420)) * .20 * ip([5, 18, 26, 28], [0, 1, 1, 0])
if kind == 'men':
    sys.argv = ['x', src, out]; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'men')); from clip import die
    h, _ = np.histogram(die, n, (0, n / SR)); k = np.arange(int(.09 * SR)) / SR; tick = np.sin(2 * np.pi * (190 * k + 500 * np.exp(-k * 90) / 90)) * np.exp(-k * 55)
    r = fftconvolve(h.astype(float), tick)[:n]; load = np.sqrt(fftconvolve(h.astype(float), np.hanning(SR // 2) / np.hanning(SR // 2).sum() * SR, 'same').clip(0) / 60 + 1); bed = r / load * .20; bed *= .32 / max(.32, np.abs(bed).max())
if kind == 'ring':      # the noise of the fight, as loud as there are men; silent for the last one, a low wind after
    sys.argv = ['x', src, out]; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ring')); from clip import dead, die, N
    alive = np.array([N - dead(s) for s in np.arange(0, n / SR + .1, .1)]); men = np.interp(t, np.arange(len(alive)) * .1, alive); lump = lambda f: np.interp(t * f, np.arange(int(n / SR * f) + 2), rng.uniform(.45, 1, int(n / SR * f) + 2))
    far = unit(band(70, 380) * lump(5)) * .16 + unit(band(700, 2400) * lump(11)**3) * .05; bed = far * np.sqrt(men / N) * ip([0, 3.2, 9, 36.4, 38.2, 49], [0, .10, 1, 1, 0, 0])
    k = np.arange(int(.35 * SR)) / SR; clank = sum(np.sin(2 * np.pi * f * k) for f in (1830, 2710, 4130)) * np.exp(-k * 22) * .3 + np.sin(2 * np.pi * 95 * k) * np.exp(-k * 18)
    for s in die[die < 20.5]: i = int(s * SR); j = min(n, i + len(k)); bed[i:j] += clank[:j - i] * .035
    i = int(40.45 * SR); k = np.arange(int(1.2 * SR)) / SR; bed[i:i + len(k)] += np.sin(2 * np.pi * 62 * k) * np.exp(-k * 6) * .35; bed += unit(band(160, 520) * lump(.8)) * .05 * ip([42, 45, 47.5, 49], [0, 1, 1, 0])
if kind == 'shadow':    # a low rumble while the shadow races, wind over sea and valley that dies down in the dark
    bed = unit(band(35, 130)) * .16 * ip([0, 3, 10, 11, 20.8, 22, 31, 32, 47, 49, 53, 54], [0, .8, 1, 0, 0, .8, 1, 0, 0, .8, .6, 0]) + unit(band(250, 1500) * (.6 + .4 * np.sin(t * .9) * np.sin(t * .37))) * .06 * ip([10.6, 11.6, 15, 17, 20.5, 21, 31.6, 32.6, 37, 40, 41], [0, 1, 1, .15, .15, 0, 0, 1, 1, .1, 0])
m = v * .95 + bed; m = m / max(1, np.abs(m).max() / .97); o = wave.open(out, 'wb'); o.setnchannels(1); o.setsampwidth(2); o.setframerate(SR); o.writeframes((m * 32767).astype('<i2').tobytes()); print(kind, 'peak', np.abs(m).max(), 'bed', np.abs(bed).max())
