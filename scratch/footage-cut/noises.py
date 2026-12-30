"""Small noises we made ourselves, from arithmetic alone: a gate that slams, a tick, a typewriter key, a lamp that clicks off, a low hum.  python3 noises.py OUT"""
import sys, wave
import numpy as np
SR = 48000; R = np.random.default_rng(7); OUT = sys.argv[1]
def save(name, x): x = x / np.abs(x).max() * 0.9; w = wave.open(f"{OUT}/{name}.wav", "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype("<i2").tobytes()); w.close()
def t(d): return np.arange(int(d * SR)) / SR
def low(x, f): k = np.fft.rfft(x); q = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(k / (1 + (q / f) ** 4), len(x))
def band(x, a, b): return low(x, b) - low(x, a)
def ring(d, fs, tau): s = t(d); return sum(a * np.sin(2 * np.pi * f * s + p) * np.exp(-s / (tau * (300 / f) ** 0.45)) for f, a, p in fs)
def room(x, d=1.6, wet=0.28):
    s = t(d); ir = R.standard_normal(len(s)) * np.exp(-s * 4.2); ir = low(ir, 2600); ir /= np.sqrt((ir ** 2).sum()); n = len(x) + len(ir); return np.pad(x, (0, n - len(x))) + wet * np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(ir, n), n)
def slam():
    x = np.zeros(int(2.6 * SR)); modes = [(f * (1 + 0.01 * i), 1 / (1 + i * 0.32), R.uniform(0, 6)) for i, f in enumerate([92, 147, 233, 318, 421, 566, 743, 987, 1312, 1718, 2240, 2915, 3680])]
    for at, g in [(0, 1), (0.085, 0.45), (0.19, 0.28), (0.33, 0.14)]: h = ring(1.9, modes, 0.42) + 1.6 * low(R.standard_normal(int(1.9 * SR)), 5000) * np.exp(-t(1.9) * 60) + 1.4 * np.sin(2 * np.pi * 58 * t(1.9)) * np.exp(-t(1.9) * 9); i = int(at * SR); x[i:i + len(h)] += g * h[:len(x) - i]
    # The mesh rattles on for a moment.
    for k in range(46): i = int((0.04 + 0.9 * R.random() ** 1.6) * SR); h = ring(0.09, [(R.uniform(2200, 6200), 1, 0), (R.uniform(1500, 3900), 0.7, 1)], 0.05); x[i:i + len(h)] += 0.2 * np.exp(-i / SR * 3) * h
    return room(x, 2.0, 0.35)
def creak(d=3.4):
    s = t(d); f = 310 + 70 * np.sin(2 * np.pi * 0.31 * s) + 46 * np.sin(2 * np.pi * 0.83 * s + 1); ph = 2 * np.pi * np.cumsum(f) / SR; stick = (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * np.cumsum(17 + 9 * np.sin(2 * np.pi * 0.4 * s)) / SR))) * 0.6 + 0.4
    return room(band((np.sin(ph) + 0.6 * np.sin(2.76 * ph) + 0.35 * np.sin(5.4 * ph)) * low(stick, 400) * (0.35 + 0.65 * np.abs(np.sin(2 * np.pi * 0.47 * s))) + 0.05 * R.standard_normal(len(s)), 250, 3000) * np.sin(np.pi * s / d) ** 0.6, 1.6, 0.4)
save("gate-slam", slam()); save("gate-creak", creak())
save("tick", room(ring(0.12, [(2100, 1, 0), (3350, 0.7, 1), (5200, 0.4, 2)], 0.02) + 0.5 * band(R.standard_normal(int(0.12 * SR)), 900, 6000) * np.exp(-t(0.12) * 170), 0.7, 0.2))
save("key", room(band(R.standard_normal(int(0.13 * SR)), 500, 6500) * np.exp(-t(0.13) * 95) + 0.5 * ring(0.13, [(780, 1, 0), (1930, 0.6, 0)], 0.03) + 0.7 * np.sin(2 * np.pi * 120 * t(0.13)) * np.exp(-t(0.13) * 60), 0.5, 0.18))
save("lamp-off", room(band(R.standard_normal(int(0.2 * SR)), 1200, 8000) * np.exp(-t(0.2) * 210) + 0.6 * ring(0.2, [(190, 1, 0), (430, 0.5, 0)], 0.05), 1.2, 0.4))
save("breath-low", low(R.standard_normal(12 * SR), 90) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.12 * t(12))) + 0.4 * np.std(low(R.standard_normal(SR), 90)) * np.sin(2 * np.pi * 49 * t(12)))
