"""The sound of the opening.  python3 opening-sound.py VOICE.wav NOISES OUT.wav [--bed: without the voice, to measure]"""
import json, sys
from mix import LEVEL, mix
voice, raw, out = sys.argv[1:4]; END = 95; LIFT = 8; C = []
def c(file, at, end, db, **k): db += LEVEL.get(file, 0); C.append(dict(file=file, at=at, end=end, db=db, **k))
W = "wind-open.ogg"
# The gate
c("night-field.ogg", 0, 17.4, -12, **{"in": 1, "fade": 0.6}); c("river-current.ogg", 0, 17.4, -14, **{"in": 1, "fade": 0.6}); c(W, 0, 17.5, -8, **{"from": 12, "in": 0.5, "fade": 0.3})
c("raw:gate-creak.wav", 1.0, 4.5, -16, fade=0.1, free=True); c("raw:gate-slam.wav", 4.5, 8.8, -3, free=True, fade=1); c("impact-low.ogg", 4.5, 7.6, -4, free=True)
for t in (5.6, 6.4, 7.1, 7.7): c("raw:lamp-off.wav", t, t + 1.4, -20, free=True)
c("music-interloper.mp3", 7.4, 17.3, -7, **{"in": 2.5, "fade": 0.12}); c("raw:lamp-off.wav", 16.4, 17.8, -11, free=True)
# The date, the way to the meeting
for i in range(16): c("raw:key.wav", 18.0 + i * 1.5 / 16, 18.0 + i * 1.5 / 16 + 0.6, -15 - (i * 7 % 5), free=True)
c("raw:breath-low.wav", 17.6, 29.5, -20, fade=1); c("march-column.ogg", 22, 26, -22, **{"in": 0.8, "fade": 1}); c("music-interloper.mp3", 21.0, 48.55, -7, **{"from": 13.6, "in": 1.5, "fade": 0.08})
c("camp-murmur.ogg", 24.6, 35.0, -13, **{"in": 1.5, "fade": 1.2}); c("wood-creak.ogg", 26, 45, -24, **{"in": 1, "fade": 1})
c("impact-low.ogg", 28.9, 32, -12, free=True); c("scroll-turn.ogg", 36.8, 38.2, -14, free=True); c("scroll-turn.ogg", 38.4, 39.8, -20, free=True)
# Nobody knows what tomorrow brings: only the clock
for i in range(6): c("raw:tick.wav", 45.75 + i, 46.6 + i, -13 if i < 3 else -8, free=True)
c("scroll-turn.ogg", 50.45, 51.8, -9, free=True); c("impact-low.ogg", 51.7, 54.8, -7, free=True)
# The road, the sign, the older name
c(W, 51.8, 73, -5, **{"from": 10, "in": 0.6, "fade": 1, "loop": True}); c("raw:breath-low.wav", 52, 63.9, -20, **{"in": 1, "fade": 2}); c("music-dark-times.mp3", 57.6, 74.6, -4, **{"from": 13, "in": 2.5, "fade": 2})
c("map-draw.ogg", 65.0, 66.7, -15, free=True); c("raw:lamp-off.wav", 68.4, 69.7, -9, free=True)
# Thousands go out, faster and faster, then nothing
c("music-crusade.mp3", 72.6, 84.62, -10, **{"from": 87, "in": 2, "fade": 0.06})
n = 34
for i in range(n): o = (i + 0.5) / n; t = 75.4 + 8.8 * (1 - (1 - o) ** 1.7); c("raw:lamp-off.wav", round(t, 3), round(t + 1.2, 3), -19 + (i * 5 % 7) - 3, free=True)
c("raw:lamp-off.wav", 84.62, 86, -5, free=True); c(W, 85.4, 94.8, -13, **{"from": 14, "in": 0.5, "fade": 1}); c("raw:lamp-off.wav", 90.1, 91.5, -9, free=True); c("impact-low.ogg", 90.95, 94, -4, free=True); c("music-interloper.mp3", 90.9, 94.9, -11, **{"from": 30, "in": 0.4, "fade": 1.4})
mix(voice, C, END, out, raw=raw, lift=LIFT, solo="--bed" in sys.argv)
