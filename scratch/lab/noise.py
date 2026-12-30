"""Quiet noises under a lab clip, all made here.  noise.py stars|rain|men VOICE.wav OUT.wav"""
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
m = v * .95 + bed; m = m / max(1, np.abs(m).max() / .97); o = wave.open(out, 'wb'); o.setnchannels(1); o.setsampwidth(2); o.setframerate(SR); o.writeframes((m * 32767).astype('<i2').tobytes()); print(kind, 'peak', np.abs(m).max(), 'bed', np.abs(bed).max())
