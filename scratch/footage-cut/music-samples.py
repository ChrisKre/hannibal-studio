"""Five pieces of music, each under 20 seconds of the rough cut, to choose by ear.  python3 music-samples.py SCENES OUT"""
import os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from mix import mix
scenes, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True); D = 20
FONT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../data-clips/node_modules/@fontsource/barlow-semi-condensed/files/barlow-semi-condensed-latin-600-normal.woff2")
# piece, scene, its second, where in the piece, level that brings it to a common height
LIST = [("River of Io", 2, 40, 60, -8), ("Invariance", 3, 0, 60, 2), ("Teller of the Tales", 4, 0, 0, -3), ("Lost Time", 10, 34, 30, 0), ("Immersed", 12, 34, 98, 1)]
def one(a):
    i, (name, n, at, start, db) = a; slug = name.lower().replace(" ", "-"); s = f"{out}/{i}"; subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", str(at), "-t", str(D), "-i", f"{scenes}/szene-{n}.mp4", "-vn", f"{s}v.wav"], check=True)
    mix(f"{s}v.wav", [dict(file=f"music-{slug}.mp3", at=0, end=D, db=db, **{"from": start, "in": 0.8, "fade": 1.2})], D, f"{s}.wav", lift=8)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", str(at), "-t", str(D), "-i", f"{scenes}/szene-{n}.mp4", "-i", f"{s}.wav", "-map", "0:v", "-map", "1:a", "-vf", f"scale=1280:-2,fps=30,drawbox=x=0:y=0:w=iw:h=64:color=black@0.75:t=fill,drawtext=fontfile={FONT}:text='{i + 1}  {name}':fontcolor=white:fontsize=34:x=32:y=16,fade=t=in:d=0.4,fade=t=out:st={D - 0.5}:d=0.5", "-c:v", "libx264", "-threads", "2", "-preset", "veryfast", "-crf", "21", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", f"{s}.mp4"], check=True)
with ThreadPoolExecutor(3) as pool: list(pool.map(one, enumerate(LIST)))
open(f"{out}/list.txt", "w").writelines(f"file '{i}.mp4'\n" for i in range(len(LIST)))
subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-i", f"{out}/list.txt", "-c", "copy", "-movflags", "+faststart", f"{out}/music-samples.mp4"], check=True)
