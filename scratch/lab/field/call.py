"""The sound of the trumpet film: the voice, and the field as Caesar hears it, then as the legions on the slope hear it.
   python call.py STAGE VOICE.wav OUT.wav
The second call is as much quieter and duller there as sound.py reckons for that place, and it comes as late. All noises are made here."""
import sys, wave, numpy as np
from sound import heights, loss
stage, src, out = sys.argv[1:4]; w = wave.open(src); SR = w.getframerate(); v = np.frombuffer(w.readframes(w.getnframes()), '<i2') / 32768; n = len(v); t = np.arange(n) / SR; rng = np.random.default_rng(7)
POST, EAR, CALLS = (400, 760), (-710, 1400), (7., 16.); SWITCH = 14.4
def soft(s, hz, order=2): f = np.fft.rfft(s); q = np.fft.rfftfreq(len(s), 1 / SR); return np.fft.irfft(f / np.sqrt(1 + (q / hz) ** (2 * order)), len(s))
def noise(a, b): f = np.fft.rfft(rng.normal(size=n)); q = np.fft.rfftfreq(n, 1 / SR); s = np.fft.irfft(f / np.sqrt(1 + (a / (q + 1)) ** 4) / np.sqrt(1 + (q / b) ** 4), n); return s / np.std(s) / 4
ip = lambda x, y: np.interp(t, x, y)
def tone(f, d):
    """A brass tone: the louder it swells, the brighter it gets; a little rough at the start."""
    k = np.arange(int(d * SR)) / SR; e = np.minimum(1, k / .07) * np.minimum(1, (d - k) / .12); p = 2 * np.pi * np.cumsum(f * (1 - .035 * np.exp(-k * 28) + .0035 * np.sin(2 * np.pi * 5.1 * k) * np.minimum(1, k / .5))) / SR
    s = sum(np.sin(h * p) * h ** -.75 * np.exp(-((h * f / 1900) ** 2) * (1.9 - .9 * e)) * e ** (1 + .16 * h) for h in range(1, 15)); return s * (1 + .05 * rng.normal(size=len(k)))
call = np.zeros(int(4.6 * SR))
for at, f, d in ((0, 233, .34), (.38, 233, .34), (.76, 349, .95), (1.78, 233, .34), (2.16, 349, 1.75)): s = tone(f, d); i = int(at * SR); call[i:i + len(s)] += s
call /= np.abs(call).max()
def put(at, s, g):
    o = np.zeros(n); i = int(at * SR); m = min(len(s), n - i); o[i:i + m] = s[:m] * g; return o
def heard(at):
    """The call in the open beside Caesar, with an answer from the slope opposite."""
    return put(at, call, .62) + put(at + 1.9, soft(call, 700), .07) + put(at + 3.1, soft(call, 450), .035)
z = heights(stage); L, land = loss(z, *POST, *EAR); far = float(np.hypot(POST[0] - EAR[0], POST[1] - EAR[1])); L, land = float(L), float(land)
late = far / 340; g = 10 ** (-L / 20); print(f'on the slope: {far:.0f} m away, {late:.1f} s late, {L:.0f} dB weaker, {land:.0f} of them from the land')
near = ip([0, SWITCH - .5, SWITCH + .5, 40], [1, 1, 0, 0]); slope = 1 - near
def steps(a, b, men, loud, pace=.54):
    """Many feet, out of step; mail and shields rattle."""
    s = np.zeros(n); k = np.arange(int(.09 * SR)) / SR
    for m in range(men):
        x = a + rng.uniform(0, pace); p = pace * rng.uniform(.96, 1.04); f = rng.uniform(80, 150); c = rng.uniform(.3, 1)
        while x < b:
            i = int((x + rng.normal(0, .02)) * SR)
            if 0 <= i < n - len(k): s[i:i + len(k)] += c * (np.sin(2 * np.pi * f * k) + .7 * rng.normal(size=len(k))) * np.exp(-k * 60)
            x += p
    return s / np.abs(s).max() * loud * ip([a, a + .5, b - .8, b], [0, 1, 1, 0])
def shouts(loud, seed):
    """Voices of a crowd: hoarse vowels, without words."""
    r = np.random.default_rng(seed); s = np.zeros(n)
    for _ in range(150):
        d = r.uniform(.3, .9); k = np.arange(int(d * SR)) / SR; f = r.uniform(110, 210) * (1 + .12 * np.sin(np.pi * k / d)); x = np.sin(2 * np.pi * np.cumsum(f) / SR); x = np.tanh(5 * x) * (1 + .5 * r.normal(size=len(k))); q = np.fft.rfftfreq(len(k), 1 / SR); a, b = r.uniform(500, 800), r.uniform(1000, 1500)
        x = np.fft.irfft(np.fft.rfft(x) * (np.exp(-((q - a) / 160) ** 2) + .6 * np.exp(-((q - b) / 220) ** 2)), len(k)) * np.sin(np.pi * k / d); i = int(r.uniform(0, n / SR - 1) * SR); s[i:i + len(k)] += x * r.uniform(.2, 1)
    return s / np.abs(s).max() * loud
wind = noise(150, 500) * .035 * (.7 + .3 * np.sin(t * .6))
bed = wind + near * (steps(.5, 8.4, 26, .11) + soft(shouts(.02, 3), 900)) + slope * (steps(13.8, 27, 60, .30, .42) + shouts(.17, 4) * ip([0, 14, 26, 29, 36, 40], [.7, .7, 1, 1.5, 1.5, .8]))
k = np.arange(int(.16 * SR)) / SR                               # javelins on shields and earth
for a in (28, 30.4, 32.8):
    for _ in range(34): bed += 0; i = int((a + 1.6 + rng.uniform(0, 2.4)) * SR); bed[i:i + len(k)] += rng.uniform(.02, .10) * (np.sin(2 * np.pi * rng.uniform(140, 420) * k) + .5 * rng.normal(size=len(k))) * np.exp(-k * 38)
horn = heard(CALLS[0]) + put(CALLS[1] + late, soft(call, 380), .62 * g)
a, b = int((CALLS[1] + late) * SR), int((CALLS[1] + late + 4) * SR); rms = lambda s: 20 * np.log10(np.sqrt(np.mean(s ** 2)) + 1e-9)
print('second call against the noise there:', round(rms(horn[a:b]) - rms(bed[a:b])), 'dB'); a, b = int(CALLS[0] * SR), int(CALLS[0] * SR) + 4 * SR; print('first call against the noise there:', round(rms(horn[a:b]) - rms(bed[a:b])), 'dB')
duck = 1 - .45 * np.clip(np.convolve(np.abs(v), np.ones(4000) / 4000, 'same') * 14, 0, 1)
m = (v * .9 + (bed + horn) * duck) * ip([0, .4, 39.2, 40], [0, 1, 1, 0]); m = np.tanh(m * 1.05); m *= .93 / np.abs(m).max()
o = wave.open(out, 'wb'); o.setnchannels(1); o.setsampwidth(2); o.setframerate(SR); o.writeframes((m * 32767).astype('<i2').tobytes())
