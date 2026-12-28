"""The portrait square of a main character, cut from the picture without background on their character sheet.

python3 scratch/blocks/portrait.py [PERSON…]      (needs pillow, numpy)

What it does stands in data/block-style.json, "portraits": the picture (`from`, in the project files), the square of it that
shows close up (`near`) and on the campaign map (`far`), the side whose colour lies behind the head. A new person is a new
entry there and one run. `bust` is the same person without square and frame, for the head of an army on the campaign map.
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
FILES = os.environ.get("PROJECT_FILES", "/mnt/project-files")
style = json.load(open(os.path.join(ROOT, "data", "block-style.json")))
P = style["portraits"]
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


def bust(who):
    """Head and shoulders without a background, running out at the lower edge."""
    p, b = P["people"][who], P["bust"]
    cut = Image.open(os.path.join(FILES, p["from"])).convert("RGBA")
    (w, h), (left, top, wide) = b["size"], b["box"]
    n = wide * cut.width
    box = (round(left * cut.width), round(top * cut.width), round(left * cut.width + n), round(top * cut.width + n * h / w))
    pic = np.array(cut.crop(box).resize((w, h), Image.LANCZOS)).astype(float)
    pic[..., 3] *= np.clip((h - np.arange(h)) / (b["fade"] * h), 0, 1)[:, None]
    path = os.path.normpath(os.path.join(ROOT, "data", "portraits", f"{who}-bust.png"))
    Image.fromarray(pic.astype("uint8")).quantize(255, method=Image.Quantize.FASTOCTREE).save(path, optimize=True)
    print(path)


if __name__ == "__main__":
    for who in sys.argv[1:] or P["people"]:
        for view in ("near", "far"):
            draw(who, view)
        bust(who)
