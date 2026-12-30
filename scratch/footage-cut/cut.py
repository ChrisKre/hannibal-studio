"""Scene 11 of the place names film with real pictures, film and sound. A test outside the engine.
  python3 cut.py RAW SCENE.mp4 OUT            all shots, the sound, and the films sound-only.mp4 and footage.mp4 in OUT
  python3 cut.py RAW SCENE.mp4 OUT --still    the middle frame of every shot, to look at
  python3 cut.py RAW SCENE.mp4 OUT --sound    only sound-only.mp4: the old picture with music and noises
RAW holds the files of sources.json under their short names."""
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
from mix import LEVEL, mix
RAW, SCENE, OUT = sys.argv[1:4]; STILL = "--still" in sys.argv
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, "../.."); W, H, FPS = 1920, 1080, 30
FONT = f"{HERE}/../data-clips/node_modules/@fontsource/barlow-semi-condensed/files/barlow-semi-condensed-latin-%d-normal.woff2"
SRC = {s["name"]: s for s in json.load(open(f"{HERE}/sources.json"))}
INSERT_AT, INSERT = 83.3, 6.0  # the film holds its breath here: the border opens, and nobody speaks
END = 122.4
# Night: colours nearly gone, blue in the dark, a dark edge, grain. "warm" lets the colour live, for the sign and the evening.
GRADE = {"night": "eq=saturation=0.30:contrast=1.12:brightness=-0.10:gamma=0.86,colorbalance=rs=-.05:bs=.08:bm=.03,vignette=PI/4.2,noise=alls=9:allf=t",
         "warm": "eq=saturation=0.85:contrast=1.08:brightness=-0.06:gamma=0.90,vignette=PI/4.4,noise=alls=7:allf=t",
         "bw": "eq=contrast=1.06:brightness=-0.04:gamma=0.94,colorbalance=rs=-.02:bs=.04,vignette=PI/4.6,noise=alls=8:allf=t",
         "tape": "eq=saturation=0.70:contrast=1.08:brightness=-0.03,vignette=PI/4.8,noise=alls=5:allf=t"}
# start in the scene's own seconds; what; from view to view: centre x, centre y, width, each a share of the picture; grade; what is seen
S = json.load(open(f"{HERE}/shots.json"))
def credit(n): s = SRC[n]; return f"{s['kind']}: {s['by']}, {s['licence']}"
def esc(t): return t.replace("\\", "\\\\").replace(":", "\\:").replace("'", "’").replace(",", "\\,")
def text(shot, d):
    if not shot.get("label"): return ""
    a = f"alpha='min(1,t/0.4)*min(1,max(0,({d}-t)/0.25))'"
    return (f",drawtext=fontfile={FONT % 600}:text='{esc(shot['label'])}':fontcolor=white:fontsize=40:x=64:y=950:shadowx=2:shadowy=2:shadowcolor=black@0.8:{a}"
            f",drawtext=fontfile={FONT % 500}:text='{esc(credit(shot['src']))}':fontcolor=white@0.75:fontsize=23:x=64:y=1004:shadowx=1:shadowy=1:shadowcolor=black@0.8:{a}")
def shift(t): return t + INSERT if t >= INSERT_AT else t
def render(i):
    shot = S[i]; a = shift(shot["at"]); b = shift(S[i + 1]["at"]) if i + 1 < len(S) else END + INSERT
    n = round(b * FPS) - round(a * FPS); d = n / FPS; out = f"{OUT}/shot{i:02d}.{'jpg' if STILL else 'mp4'}"; src = shot["src"]
    enc = ["-frames:v", "1", "-q:v", "3", out] if STILL else ["-frames:v", str(n), "-an", "-c:v", "libx264", "-threads", "2", "-preset", "veryfast", "-crf", "17", "-pix_fmt", "yuv420p", "-r", str(FPS), out]
    ff = ["ffmpeg", "-y", "-v", "error"]
    fade = ",fade=t=in:d=0.6" if shot.get("fade") else ""
    if src == "scene": subprocess.run(ff + ["-ss", str(shot["at"] + (d / 2 if STILL else 0)), "-i", SCENE, "-vf", f"fps={FPS},setsar=1", *enc], check=True); return
    if src == "black": subprocess.run(ff + ["-f", "lavfi", "-i", f"color=black:s={W}x{H}:r={FPS}:d={d}", *enc], check=True); return
    look = GRADE[shot["grade"]] + text(shot, d) + fade; path = f"{RAW}/{src}.{SRC[src]['ext']}"
    if SRC[src]["kind"] == "Film":
        z = shot.get("zoom", 1)
        subprocess.run(ff + ["-ss", str(shot["from"] + (d / 2 if STILL else 0)), "-i", path, "-vf", f"yadif=deint=interlaced,fps={FPS},scale={round(W*z/2)*2}:{round(H*z/2)*2}:force_original_aspect_ratio=increase:flags=lanczos,crop={W}:{H},setsar=1,{look}", *enc], check=True); return
    im = Image.open(path).convert("RGB"); (x0, y0, w0), (x1, y1, w1) = shot["view"]; small = min(w0, w1)
    k = min(1, W * 1.15 / (im.width * small)); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS) if k < 1 else im
    p = subprocess.Popen(ff + ["-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-vf", look, *enc], stdin=subprocess.PIPE)
    for f in ([n // 2] if STILL else range(n)):
        q = f / max(1, n - 1); q = q * 0.6 + (q * q * (3 - 2 * q)) * 0.4
        w = (w0 + (w1 - w0) * q) * im.width; h = w * H / W; cx = (x0 + (x1 - x0) * q) * im.width; cy = (y0 + (y1 - y0) * q) * im.height
        if h > im.height: h = im.height; w = h * W / H
        cx = min(max(cx, w / 2), im.width - w / 2); cy = min(max(cy, h / 2), im.height - h / 2)
        p.stdin.write(im.transform((W, H), Image.EXTENT, (cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2), Image.BICUBIC).tobytes())
    p.stdin.close(); assert p.wait() == 0
def sound(footage):
    """The same music and air for both versions; the crowd of 1989 is heard only where it is seen."""
    q = shift if footage else (lambda t: t); clips = []
    for c in json.load(open(f"{HERE}/sound.json")):
        if c.get("only") == "footage" and not footage: continue
        clips.append({**c, "db": c["db"] + LEVEL.get(c["file"], 0), "at": c["out"] if "out" in c else q(c["at"]), "end": c["out_end"] if "out_end" in c else q(c["end"])})
    return mix(SCENE, clips, END + (INSERT if footage else 0), f"{OUT}/{'footage' if footage else 'sound-only'}.wav", raw=RAW, gap=(INSERT_AT, INSERT) if footage else None, lift=8)
if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True); end = ["-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart"]
    if not STILL: subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", SCENE, "-i", sound(False), "-map", "0:v", "-map", "1:a", "-t", str(END), "-c:v", "copy", *end, f"{OUT}/sound-only.mp4"], check=True)
    if "--sound" in sys.argv: sys.exit()
    with ThreadPoolExecutor(3) as pool: list(pool.map(render, range(len(S))))
    if STILL: sys.exit()
    open(f"{OUT}/list.txt", "w").writelines(f"file 'shot{i:02d}.mp4'\n" for i in range(len(S)))
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-i", f"{OUT}/list.txt", "-i", sound(True), "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p", *end, f"{OUT}/footage.mp4"], check=True)
