"""The sound of the whole film after the opening, hung on the spoken text.
  python3 film-sound.py VOICE.wav VOICE.json NOISES OUT.wav [--to SECOND] [--bed]      starts at second 95, where the opening ends"""
import json, subprocess, sys
from mix import LEVEL, mix
voice, js, raw, out = sys.argv[1:5]; S = json.load(open(js)); START = 95.0; END = float(sys.argv[sys.argv.index("--to") + 1]) if "--to" in sys.argv else S["seconds"] + 4; C = []
L = {(s["beat"], s["n"]): s for s in S["sentences"]}
def on(b, n=1): return L[(b, n)]["at"]
def off(b, n=1): return L[(b, n)]["end"]
def word(b, n, w): s = L[(b, n)]; i = s["text"].index(w); return s["at"] + (s["end"] - s["at"]) * i / len(s["text"])
def c(file, at, end, db, **k):
    if at >= END: return
    C.append(dict(file=file, at=round(max(at, START) - START, 3), end=round(min(end, END) - START, 3), db=db + LEVEL.get(file, 0), **k))
def music(name, at, end, db, start=0, up=2, down=2): c(f"music-{name}.mp3", at, end, db, **{"from": start, "in": up, "fade": down, "loop": True})
def air(file, at, end, db, start=0): c(file, at, end, db, **{"from": start, "in": 1, "fade": 1, "loop": True})
def hit(at, db=-8): c("impact-low.ogg", at, at + 3, db, free=True)
def lamp(at, db=-12): c("raw:lamp-off.wav", at, at + 1.3, db, free=True)
def slam(at, db=-6): c("raw:gate-slam.wav", at, at + 3, db, free=True, fade=1); c("impact-low.ogg", at, at + 3, db - 2, free=True)
def typing(at, end, n, db=-13):
    for i in range(n): t = at + (end - at) * i / n; c("raw:key.wav", t, t + 0.6, db - (i * 7 % 5), free=True)
def paper(at, db=-13): c("scroll-turn.ogg", at, at + 1.4, db, free=True)
W, N, R = "wind-open.ogg", "night-field.ogg", "river-current.ogg"

# The letter
typing(95.35, 95.35 + 17 * 0.27, 17); paper(100.8); t = word("brief-stuertz", 2, "geheimen"); slam(t, -15)
music("dark-times", 95.3, on("brief-verschwinden", 2) - 0.1, -12, 20); air(W, on("brief-stuertz", 3) - 0.3, on("brief-verschwinden") - 0.2, -14, 10); hit(on("brief-stuertz", 3) - 0.2, -13)
hit(word("brief-verschwinden", 1, "nach"), -14); q = on("brief-verschwinden", 2) - 0.2
air(R, q, on("brief-wendisch") - 0.2, -10); air(N, q, on("brief-listen") - 0.2, -12); [lamp(word("brief-verschwinden", 3, "Dörfer") + 0.6 + i * 0.5, -21) for i in range(5)]
music("lost-time", q + 0.3, on("brief-listen") - 0.1, -11, 38); hit(on("brief-wendisch") - 0.1, -15)
d = on("brief-listen") - 0.2; music("invariance", d, on("brief-antwort") + 0.5, -11, 4, up=0.3, down=1.5)
for i in range(8): a = d + 0.45 + i * 0.62 * 1.1; slam(a, -22) if a < on("brief-listen", 2) - 0.4 else None; paper(a - 0.1, -24) if a < on("brief-listen", 2) - 0.4 else None
c("map-draw.ogg", on("brief-listen", 2) - 0.1, on("brief-antwort") - 0.4, -13, free=True, fade=0.3)
air(W, on("brief-antwort") - 0.3, on("brief-antwort", 4) - 0.3, -10, 10); music("dark-times", on("brief-antwort") - 0.2, on("brief-antwort", 4) - 0.2, -13, 60)
lamp(word("brief-antwort", 3, "w"), -12); a = word("brief-antwort", 4, "Ich"); typing(a, off("brief-antwort", 4), 30, -17)
f = on("brief-frage"); lamp(f + 0.3, -10); air(W, f - 0.3, on("spur-karte") - 0.6, -8, 10); music("river-of-io", f, on("spur-hinsehen") + 2, -12, 0, up=1.5)
# The map
c("raw:breath-low.wav", on("spur-karte") - 1.6, on("spur-suche") - 0.5, -14, fade=1.5); hit(on("spur-karte") - 1.1, -12); lamp(on("spur-suche") - 0.2, -10)
for i in range(12): lamp(word("spur-suche", 1, "ow") + i * 0.17, -26 + i % 3 * 2)
for i in range(12): lamp(word("spur-suche", 2, "itz") + i * 0.17, -26 + i % 3 * 2)
hit(on("spur-licht"), -10); music("river-of-io", on("spur-hinsehen"), on("spur-zweifel"), -10, 40); air(W, on("spur-hinsehen") - 0.5, on("spur-zweifel"), -10, 10)
music("invariance", on("spur-zweifel"), on("spur-ddr") + 1, -10, 24, up=0.3); [lamp(on("spur-zweifel") + 0.2 + i * 0.35, -20) for i in range(4)]
c("map-draw.ogg", on("spur-strich"), on("spur-strich") + 2.4, -11, free=True); hit(word("spur-probe", 2, "fünfundneunzig") + 0.4, -8)
slam(on("spur-ddr") + 0.4, -16); music("teller-of-the-tales", on("spur-ddr") + 1, on("spur-merken") + 1.5, -13, 10)
air(W, on("spur-merken") - 0.5, on("schild-umdrehen") - 0.8, -5, 10); music("interloper", on("spur-merken", 2), on("schild-umdrehen") - 1.0, -11, 7, down=1)
for i in range(9): c("scroll-turn.ogg", on("spur-merken", 2) + 0.3 + i * 0.52, on("spur-merken", 2) + 0.75 + i * 0.52, -21 - i, free=True)

cut = out + ".voice.wav"; subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", str(START), "-i", voice, "-t", str(END - START), cut], check=True)
mix(cut, [x for x in C if x["end"] - x["at"] > 0.05], round(END - START, 3), out, raw=raw, lift=11, solo="--bed" in sys.argv)
