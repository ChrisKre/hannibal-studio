"""Turns the events of the war into sound. Every tone is made here, no sample and no licence.  score.py EVENTS.json OUT_DIR SECONDS_A_YEAR
Rules (the same for every event): what happened chooses the instrument; how far north it lies the height of the tone; how far west or east,
left or right; and the more cities Carthage holds of those we follow, the darker the long chord underneath."""
import sys, json, numpy as np
from scipy.ndimage import uniform_filter1d
from scipy.signal import fftconvolve, butter, sosfilt
src, out, per = sys.argv[1], sys.argv[2], float(sys.argv[3]); SR = 44100; rng = np.random.default_rng(218)
d = json.load(open(src)); ev = d['events']; hold = {c['id']: c['holder'] for c in d['cities']}
LEAD, TAIL = 2.0, 5.0; YEARS = list(range(218, 200, -1)); DUR = LEAD + per * len(YEARS) + TAIL; N = int(DUR * SR)
SLOTS = 32; dt = per / SLOTS
SCALE = [0, 3, 5, 7, 10]                                                     # minor, five tones, on D
def tone(lat): k = int(np.clip((lat - 34) / 12, 0, .999) * 13); return 146.83 * 2 ** ((SCALE[k % 5] + 12 * (k // 5)) / 12)
t_ = lambda s: np.arange(int(s * SR)) / SR
def bell(f): t = t_(3.2); return sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * q) for r, a, q in ((1, .6, 1.6), (2.0, .5, 2.2), (2.76, .35, 3), (5.4, .18, 5), (8.9, .08, 8)))
def pluck(f, s=1.4):
    n = int(SR / f); b = rng.uniform(-1, 1, n); y = np.zeros(int(s * SR)); y[:n] = b
    for i in range(n, len(y), n): m = min(n, len(y) - i); p = y[i - n:i]; y[i:i + m] = (.5 * (p + np.roll(p, 1)) * .985)[:m]
    return y * .5
def drum(): t = t_(1.5); f = 48 + 60 * np.exp(-t * 26); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 4.2) * 1.5 + sosfilt(butter(2, 900, 'low', fs=SR, output='sos'), rng.normal(size=len(t))) * np.exp(-t * 34) * .9
def anvil(f): t = t_(1.0); return sum(np.sin(2 * np.pi * f * r * t) * np.exp(-t * 7) for r in (3.1, 4.7, 7.3)) * .22 + drum()[:len(t)] * .35
def horn(f): t = t_(2.4); e = np.clip(t / .35, 0, 1) * np.clip((2.4 - t) / 1.2, 0, 1); return sum(np.sin(2 * np.pi * f / 2 * k * t) / k ** 1.4 for k in range(1, 8)) * e * .4
def tick(): t = t_(.09); return sosfilt(butter(2, [1500, 5200], 'band', fs=SR, output='sos'), rng.normal(size=len(t))) * np.exp(-t * 70) * .5
L, R = np.zeros(N), np.zeros(N); score = []
GAIN = dict(battle=.75, turn=.34, siege=.5, ship=.4, rome=.42, other=.34, unplaced=.16)
for yi, y in enumerate(YEARS):
    es = [e for e in ev if e['year'] == y]; n = len(es)
    for i, e in enumerate(es):
        slot = int(i * SLOTS / max(n, 1)); at = LEAD + yi * per + slot * dt; k = e['kind']
        lon, lat = e.get('at', (9, 40)); f = tone(lat)
        s = {'battle': drum, 'turn': lambda: bell(f * (1 if not e['turns'] or e['turns'][0]['holder'] != 'carthage' else .5)), 'siege': lambda: anvil(f), 'ship': lambda: horn(f), 'rome': lambda: pluck(f * 2) + np.pad(pluck(f * 3, 1.2), (0, int(1.4 * SR) - int(1.2 * SR))) * .6, 'other': lambda: pluck(f), 'unplaced': tick}[k]()
        p = np.clip((lon + 4) / 24, .05, .95) if 'at' in e else .5; a = int(at * SR); s = s[:N - a] * GAIN[k]
        L[a:a + len(s)] += s * np.cos(p * np.pi / 2); R[a:a + len(s)] += s * np.sin(p * np.pi / 2)
        for c in e['turns']: hold[c['place']] = c['holder']
        score.append(dict(at=round(at, 3), year=y, kind=k, place=e.get('at'), title=e['title'], turns=e['turns'], carthage=sum(v == 'carthage' for v in hold.values())))
t = np.arange(N) / SR; c = np.interp(t, [0] + [s['at'] for s in score] + [DUR], [score[0]['carthage']] + [s['carthage'] for s in score] + [score[-1]['carthage']])
lo, hi = c.min(), c.max(); w = uniform_filter1d((c - lo) / max(hi - lo, 1), SR); env = np.clip(t / 2.5, 0, 1) * np.clip((DUR - t) / 4.5, 0, 1)
def pad(f, det): return sum(np.sin(2 * np.pi * f * k * (1 + det) * t + k) / k ** 1.7 for k in range(1, 7)) * (1 + .15 * np.sin(2 * np.pi * .13 * t + det * 900))
light = [73.42, 110.0, 146.83, 185.0, 220.0]; dark = [36.71, 73.42, 77.78, 110.0, 116.54]
for side, det in ((L, .0011), (R, -.0011)):
    side += env * .030 * ((1 - w) * sum(pad(f, det) for f in light) + w * 1.5 * sum(pad(f, det) for f in dark))
ir = rng.normal(size=(2, int(2.6 * SR))) * np.exp(-np.arange(int(2.6 * SR)) / SR * 2.6); ir = sosfilt(butter(1, 4200, 'low', fs=SR, output='sos'), ir); ir /= np.sqrt((ir ** 2).sum(1))[:, None]
x = np.stack([L, R]); x = x + .28 * np.stack([fftconvolve(x[i], ir[i])[:N] for i in (0, 1)]); x = np.tanh(x * 1.05 / np.percentile(np.abs(x), 99.9)) * .88
import wave
with wave.open(f'{out}/war.wav', 'wb') as f: f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes((x.T * 32767).astype('<i2').tobytes())
json.dump(dict(lead=LEAD, per=per, years=YEARS, duration=DUR, score=score, cities=d['cities']), open(f'{out}/score.json', 'w'))
print('seconds', DUR, 'sounds', len(score), 'cities of Carthage', int(lo), 'to', int(hi))
for y in YEARS: q = [s for s in score if s['year'] == y]; print(y, len(q), q[-1]['carthage'] if q else '')
