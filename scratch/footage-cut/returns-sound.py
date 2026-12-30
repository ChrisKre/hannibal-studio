"""The sound of the five returns to Rüterberg.  python3 returns-sound.py NOISES PICTURES OUT     PICTURES holds the clips of SET=returns"""
import os, subprocess, sys
from mix import mix
raw, pictures, out = sys.argv[1:4]; W = "wind-open.ogg"; os.makedirs(out, exist_ok=True)
def c(file, at, end, db, **k): return dict(file=file, at=at, end=end, db=db, **k)
def slam(at, db): return [c("raw:gate-slam.wav", at, at + 3, db, free=True, fade=1), c("impact-low.ogg", at, at + 3, db - 2, free=True)]
CUTS = {
    "zaun-1967": (10, [c(W, 0, 10, 0, **{"from": 12, "in": 1, "fade": 0.5}), c("river-current.ogg", 0, 10, -4, **{"in": 1, "fade": 0.5}), *[x for i, t in enumerate((1.4, 2.4, 3.3, 4.1)) for x in slam(t, -9 + i)], c("raw:gate-creak.wav", 5.9, 8.2, -14, free=True, fade=0.1), *slam(8.25, -3)]),
    "kontrolle": (9, [c("night-field.ogg", 0, 9, 5, **{"in": 1, "fade": 0.5}), c("river-current.ogg", 0, 9, 0, **{"in": 1, "fade": 0.5}), c("march-column.ogg", 0, 2.6, -14, **{"in": 0.2, "fade": 0.2}), c("raw:lamp-off.wav", 2.75, 4, -8, free=True), c("raw:lamp-off.wav", 4.5, 5.7, -10, free=True), c("raw:gate-creak.wav", 4.6, 5.5, -10, free=True, fade=0.2), *slam(8.2, -4)]),
    "morgen": (9, [c("night-field.ogg", 0, 9, 0, **{"in": 1, "fade": 0.5}), c(W, 0, 9, -4, **{"from": 12, "in": 1, "fade": 0.5}), c("raw:gate-creak.wav", 1.6, 5.0, -19, free=True, fade=0.8), c("music-immersed.mp3", 1.0, 9, -4, **{"from": 98, "in": 2, "fade": 0.6})]),
    "grenze-jahre": (25, [c(W, 0, 25, 0, **{"from": 10, "in": 1, "fade": 0.5}), c("river-current.ogg", 0, 25, -4, **{"in": 1, "fade": 0.5}), *[c("raw:key.wav", 1.45 + i * 0.32, 2.1 + i * 0.32, -8, free=True) for i in range(11)], c("wood-creak.ogg", 8.4, 13.4, -4, **{"in": 1, "fade": 1}), c("music-lost-time.mp3", 5.5, 14.0, -4, **{"from": 38, "in": 2, "fade": 0.2}), *[x for i, t in enumerate((14.2, 14.9, 15.6, 16.3)) for x in slam(t, -9 + i)], c("raw:gate-creak.wav", 17, 18.6, -14, free=True, fade=0.1), *slam(18.65, -4), *[x for t in (20.4, 21.1, 21.8, 22.5) for x in slam(t, -6)]]),
    "schild-jahre": (12, [c(W, 0, 12, 2, **{"from": 10, "in": 1, "fade": 0.5}), c("raw:lamp-off.wav", 2.6, 4, -9, free=True), c("wood-creak.ogg", 2.6, 3.9, -12, **{"in": 0.1, "fade": 0.3}), *slam(4.5, -10), c("music-lost-time.mp3", 5.2, 12, -4, **{"from": 38, "in": 1.5, "fade": 0.6})]),
}
for name, (end, clips) in CUTS.items():
    if not os.path.exists(f"{pictures}/{name}.mp4"): continue
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", f"anullsrc=r=48000:cl=mono:d={end}", f"{out}/quiet.wav"], check=True)
    mix(f"{out}/quiet.wav", clips, end, f"{out}/{name}.wav", raw=raw, lift=6, spoken=False)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", f"{pictures}/{name}.mp4", "-i", f"{out}/{name}.wav", "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", f"{out}/{name}.mp4"], check=True)
