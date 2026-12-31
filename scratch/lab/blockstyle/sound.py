"""Quiet noises under the three clips, all made here.  sound.py crumble|towers|press VOICE.wav OUT.wav
The times are those of crumble.ts, towers.ts and crowd.ts, written here a second time: change both."""
import sys; sys.dont_write_bytecode = True
import numpy as np, wave
which, src, out = sys.argv[1:4]; w = wave.open(src); SR = w.getframerate(); v = np.frombuffer(w.readframes(w.getnframes()), '<i2') / 32768; n = len(v); t = np.arange(n) / SR; rng = np.random.default_rng(5)
def band(a, b): f = np.fft.rfft(rng.normal(size=n)); q = np.fft.rfftfreq(n, 1 / SR); return np.fft.irfft(f / np.sqrt(1 + (a / (q + 1)) ** 4) / np.sqrt(1 + (q / b) ** 4), n)
ip = lambda x, y: np.interp(t, x, y); unit = lambda q: q / np.abs(q).max()
def hit(s, at, f, long, loud, rough=.4):                # one block or cube that lands
    i = int(at * SR); k = np.arange(min(int(long * 5 * SR), n - i)) / SR
    if i >= 0 and len(k): s[i:i + len(k)] += loud * (np.sin(2 * np.pi * f * k * (1 - .15 * k / long / 5)) + rough * rng.normal(size=len(k))) * np.exp(-k / long)
s = np.zeros(n); bed = np.zeros(n)
if which == 'crumble':
    for _ in range(260): hit(s, 9.3 + 12.6 * rng.random() ** .9, rng.uniform(500, 1900), .012, rng.uniform(.1, 1) ** 2)      # cubes on stone
    for _ in range(170): hit(s, 27.4 + 4.6 * rng.random(), rng.uniform(300, 700), .016, rng.uniform(.2, .7), .15)              # and into their new places
    bed = unit(s) * .3 + unit(band(250, 900)) * .09 * (.6 + .4 * np.sin(t * .6) * np.sin(t * .37)) * ip([0, 1, 8.6, 9.4, 21.6, 22.4, 35, 36], [0, .3, .3, 1, 1, .35, .35, 0])
elif which == 'towers':
    for i, l in enumerate([37, 10, 9, 8, 4, 3, 6, 3, 3, 8]):
        for k in range(l): hit(s, 3.2 + .25 * i + (k + .75) / 3.6, 70 + 3 * k + 9 * i, .05, .9 if i == 0 else .35)              # layer on layer
    a = unit(s) * .2; s = np.zeros(n)
    for k in range(100): hit(s, 18.5 + 4.2 * ((k * .618) % 1) ** .8 + 1.5, rng.uniform(55, 110), .09, rng.uniform(.4, 1), .6)   # the hundred that fall
    bed = a + unit(s) * .24 + unit(band(60, 260)) * .05 * ip([0, 1, 24, 31, 33, 34], [0, .5, .5, 1, 1, 0])
else:
    press = ip([0, 6, 12, 17, 24, 32, 38, 40], [0, .15, .55, 1, .8, .5, .1, 0])
    for _ in range(420):
        at = 39 * rng.random()
        if rng.random() < np.interp(at, t[::200], press[::200]): hit(s, at, rng.uniform(180, 900), .02, rng.uniform(.2, 1) ** 2)   # wood on wood
    bed = unit(s) * .13 + unit(band(40, 130)) * .16 * press + unit(band(200, 700) * (1 + .5 * np.sin(t * 5.1) * np.sin(t * 1.7))) * .10 * press
m = v * .95 + bed; m = m / max(1, np.abs(m).max() / .97)
o = wave.open(out, 'wb'); o.setnchannels(1); o.setsampwidth(2); o.setframerate(SR); o.writeframes((m * 32767).astype('<i2').tobytes())
rms = lambda q: 20 * np.log10(np.sqrt((q ** 2).mean()) + 1e-9); print(which, 'voice', round(rms(v[np.abs(v) > .02]), 1), 'dB, bed', round(rms(bed), 1), 'dB, peak', round(np.abs(m).max(), 2))
