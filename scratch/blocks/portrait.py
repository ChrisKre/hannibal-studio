"""The portrait square of a main character, cut from the picture without background on their character sheet.

python3 scratch/blocks/portrait.py [--series NAME] [PERSON…]      (needs pillow, numpy)

What it does stands in data/block-style.json, "portraits": the picture (`from`, in the project files), the square of it that
shows close up (`near`) and on the campaign map (`far`), the side whose colour lies behind the head. A new person is a new
entry there and one run. `face` is the face on the banner of whoever leads an army on the campaign map; someone nobody has drawn yet
has a letter there, which the studio draws itself.
With --series the leaders stand in series/NAME/data/series.json, `leaders`: name, side and the letter or two on the cloth, or `from` for a face.
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
FILES = os.environ.get("PROJECT_FILES", "/mnt/project-files")
style = json.load(open(os.path.join(ROOT, "data", "block-style.json")))
P = style["portraits"]
SERIES = json.load(open(os.path.join(ROOT, "series", sys.argv[sys.argv.index("--series") + 1], "data", "series.json"))) if "--series" in sys.argv else None
LEADERS = SERIES.get("leaders", {}) if SERIES else {}
OWN = {s["id"]: s["colours"] for s in SERIES["sides"] if "colours" in s} if SERIES else {}
rgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)


def behind(side, n, glow):
    """The side's colour, brighter behind the head and dark at the rim, so that a crest in the same colour stands out."""
    y, x = np.mgrid[0:n, 0:n] / n
    u = np.clip(np.hypot(x - 0.5, y - 0.42) / 0.72, 0, 1)[..., None]
    mark, top, dark = rgb(side["mark"]), rgb(side["top"]), rgb(side["side"])
    near = top + (mark - top) * glow
    return Image.fromarray((near * (1 - u) + dark * u).astype("uint8"))


def draw(who, view):
    p, v, n = P["people"][who], P[view], P["size"] * 2
    left, top, size = p[view]
    whole = round(n / size)
    cut = Image.open(os.path.join(FILES, p["from"])).convert("RGBA").resize((whole, whole), Image.LANCZOS)
    im, alpha = cut.convert("RGB"), cut.getchannel("A")
    box = (round(left * whole), round(top * whole), round(left * whole) + n, round(top * whole) + n)
    im, alpha = im.crop(box), alpha.crop(box)
    pic = behind(style["sides"][p["side"]], n, v["glow"])
    # A soft dark edge round the head, then the head itself, a little harder than drawn: the square is small on the map.
    pic = Image.composite(Image.new("RGB", (n, n), P["ink"]), pic, alpha.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(3)))
    im = ImageEnhance.Color(ImageEnhance.Contrast(ImageEnhance.Brightness(im).enhance(p.get("brightness", {}).get(view, v["brightness"]))).enhance(P["contrast"])).enhance(1.1)
    pic.paste(im, (0, 0), alpha)
    d = ImageDraw.Draw(pic)
    f, k = round(n * v["frame_width"]), round(n * 0.012)
    d.rectangle((0, 0, n - 1, n - 1), outline=P["frame"], width=f)
    d.rectangle((0, 0, n - 1, n - 1), outline=P["ink"], width=k)
    d.rectangle((f - k, f - k, n - 1 - f + k, n - 1 - f + k), outline=P["ink"], width=k)
    path = os.path.normpath(os.path.join(ROOT, "data", "portraits", f"{who}-{view}.jpg"))
    os.makedirs(os.path.dirname(path), exist_ok=True)
    pic.resize((P["size"], P["size"]), Image.LANCZOS).save(path, quality=90)
    print(path)


def face(who):
    """The face on a commander's banner, before the side's colour: painted, not inked, so the comic's black lines get thin and brown."""
    b = style["banner"]
    p = LEADERS.get(who) or P["people"].get(who) or b["letters"][who]
    n = b["face"] * 2
    cut = Image.open(os.path.join(FILES, p["from"])).convert("RGBA")
    l, t, wide = (q * cut.width for q in p.get("banner", b["box"]))
    cut = cut.crop((round(l), round(t), round(l + wide), round(t + wide))).resize((n, n), Image.LANCZOS)
    pic = behind(style["sides"][OWN.get(p["side"], {}).get("of", p["side"])], n, 0.3)
    pic.paste(ImageEnhance.Brightness(cut.convert("RGB")).enhance(b["brightness"]), (0, 0), cut.getchannel("A"))
    # Closing takes the thin dark lines out; most of it is mixed in, and what is still dark turns to umber.
    closed = pic.filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.MinFilter(7)).filter(ImageFilter.MedianFilter(5))
    a = np.asarray(Image.blend(pic, closed, 0.62)).astype(float) / 255
    a = a + np.clip(0.34 - a.mean(2, keepdims=True), 0, 1) * np.array([0.30, 0.17, 0.10])
    path = os.path.normpath(os.path.join(ROOT, "data", "portraits", f"{who}-face.webp"))
    Image.fromarray((np.clip(a, 0, 1) * 255).astype("uint8")).resize((n // 2, n // 2), Image.LANCZOS).save(path, quality=92, method=6)
    print(path)


if __name__ == "__main__":
    named = [a for i, a in enumerate(sys.argv) if i and a != "--series" and sys.argv[i - 1] != "--series"]
    for who in named or [*LEADERS] or [*P["people"], *style["banner"]["letters"]]:
        for view in ("near", "far") if who in P["people"] and who not in LEADERS else ():
            draw(who, view)
        if "from" in (LEADERS.get(who) or P["people"].get(who) or style["banner"]["letters"][who]):
            face(who)
