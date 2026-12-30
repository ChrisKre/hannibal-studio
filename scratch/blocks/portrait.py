"""The portrait square of a main character, cut from the picture without background on their character sheet.

python3 scratch/blocks/portrait.py [--series NAME] [PERSON…]      (needs pillow, numpy)

What it does stands in data/block-style.json, "portraits": the picture (`from`, in the project files), the square of it that
shows close up (`near`) and on the campaign map (`far`), the side whose colour lies behind the head. A new person is a new
entry there and one run. `banner` is the cloth of whoever leads an army on the campaign map; someone nobody has drawn yet gets a letter.
With --series the leaders stand in series/NAME/data/series.json, `leaders`: name, side and the letter or two on the cloth.
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont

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


def banner(who):
    """The cloth of a commander's banner, cut to the shape of the side: the person, or the first letter of the name, before the side's colour."""
    b = style["banner"]
    p = LEADERS.get(who) or P["people"].get(who) or b["letters"][who]
    # A side of a series' own takes cloth and colours from the one it names, and may have a second colour in stripes.
    own = OWN.get(p["side"], {})
    of = own.get("of", p["side"])
    shape, k = b["cloth"][of], 2 * b["size"]
    line = [(x * k, y * k) for x, y in shape["outline"]]
    w, h = k, round(max(y for _, y in line))
    mark, top, dark = (rgb(style["sides"][of][c]) for c in ("mark", "top", "side"))
    left, up, n = (round(q * k) for q in b["head"])
    y, x = np.mgrid[0:h, 0:w] / k
    u = np.clip(np.hypot(x - 0.5, y - 0.51) / 0.69, 0, 1)[..., None]
    pic = Image.fromarray(((top * 0.55 + mark * 0.45) * (1 - u) + (dark * 0.4 + top * 0.6) * u).astype("uint8"))
    if "stripe" in own:
        # Two broad stripes beside the letter.
        band = np.asarray(pic).astype(float)
        red = rgb(style["sides"][own["stripe"]]["top"]) * 1.25
        for m in (0.17, 0.83):
            band[:, round((m - 0.085) * k):round((m + 0.085) * k)] = red
        pic = Image.fromarray(np.clip(band, 0, 255).astype("uint8"))
    if "from" in p:
        cut = Image.open(os.path.join(FILES, p["from"])).convert("RGBA")
        l, t, wide = (q * cut.width for q in p.get("banner", b["box"]))
        cut = cut.crop((round(l), round(t), round(l + wide), round(t + wide))).resize((n, n), Image.LANCZOS)
        alpha = cut.getchannel("A")
        pic.paste(Image.new("RGB", (n, n), P["ink"]), (left, up), alpha.filter(ImageFilter.MaxFilter(13)).filter(ImageFilter.GaussianBlur(6)))
        pic.paste(ImageEnhance.Contrast(ImageEnhance.Brightness(cut.convert("RGB")).enhance(b["brightness"])).enhance(1.08), (left, up), alpha)
    else:
        font = ImageFont.truetype(os.path.join(ROOT, "src", "web", "fonts", "Cinzel.ttf"), round((0.62 if len(p.get("letter", "D")) < 2 else 0.46) * n))
        font.set_variation_by_axes([800])
        ImageDraw.Draw(pic).text((left + n / 2, up + 0.53 * n), p.get("letter", p["name"][0]), font=font, fill=b["letter"], anchor="mm", stroke_width=round(0.017 * n), stroke_fill=P["ink"])
    d = ImageDraw.Draw(pic)
    for colour, wide in ((b["seam_colour"], b["border"] + b["seam"]), (tuple((dark * 0.55).astype(int)), b["border"])):
        d.line([*line, *line[:2]], fill=colour, width=round(2 * wide * k), joint="curve")
    # Soft folds, deeper towards the lower edge.
    fold = np.sin(x * 2 * np.pi * 2.6 + 0.6) + 0.4 * np.sin(x * 2 * np.pi * 6.1)
    pic = Image.fromarray(np.clip(np.asarray(pic) * (1 + b["fold"] * fold * (0.45 + 0.55 * y * k / h))[..., None], 0, 255).astype("uint8"))
    tail = round(shape.get("fringe", 0) * k)
    out, mask = Image.new("RGB", (w, h + tail)), Image.new("L", (w, h + tail), 0)
    out.paste(pic)
    d, m = ImageDraw.Draw(out), ImageDraw.Draw(mask)
    m.polygon(line, fill=255)
    if tail:
        s = w / 17
        for i in range(17):
            d.rectangle((i * s, h, (i + 1) * s, h + tail), fill=b["fringe"][i % 2])
            m.rectangle(((i + 0.1) * s, h, (i + 0.9) * s, h + tail), fill=255)
        d.rectangle((0, h, w, h + 0.02 * k), fill=P["ink"])
        m.rectangle((0, h, w, h + 0.02 * k), fill=255)
    out.putalpha(mask)
    path = os.path.normpath(os.path.join(ROOT, "data", "portraits", f"{who}-banner.webp"))
    out.resize((out.width // 2, out.height // 2), Image.LANCZOS).save(path, quality=88, method=6)
    print(path)


if __name__ == "__main__":
    named = [a for i, a in enumerate(sys.argv) if i and a != "--series" and sys.argv[i - 1] != "--series"]
    for who in named or [*LEADERS] or [*P["people"], *style["banner"]["letters"]]:
        for view in ("near", "far") if who in P["people"] and who not in LEADERS else ():
            draw(who, view)
        banner(who)
