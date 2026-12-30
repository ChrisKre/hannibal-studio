"""The sound of the whole film after the opening, hung on the spoken text.
  python3 film-sound.py VOICE.wav VOICE.json NOISES OUT.wav [--only CHAPTER] [--bed]
Starts at second 95, where the opening ends. Mixed chapter by chapter, so that a change costs one chapter; the voice is brought to its level once, over the whole film."""
import json, math, os, subprocess, sys
from mix import LEVEL, mix, SOUNDS
voice, js, raw, out = sys.argv[1:5]; S = json.load(open(js)); START = 95.0; END = S["seconds"] + 4; C = []
L = {(s["beat"], s["n"]): s for s in S["sentences"]}
def on(b, n=1): return L[(b, n)]["at"]
def off(b, n=None): return L[(b, n)]["end"] if n else max(s["end"] for s in S["sentences"] if s["beat"] == b)
def word(b, n, w): s = L[(b, n)]; i = s["text"].index(w); return s["at"] + (s["end"] - s["at"]) * i / len(s["text"])
def c(file, at, end, db, **k):
    if at >= END: return
    C.append(dict(file=file, at=round(max(at, START) - START, 3), end=round(min(end, END) - START, 3), db=db + LEVEL.get(file, 0), **k))
TRACK = {}
def loud(name, start, d):
    """RMS in dB of the piece of music that is heard. The recordings differ by 15 dB, so each piece is brought to the same height."""
    if name not in TRACK:
        import numpy as np
        raw_ = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-i", f"{SOUNDS}/music-{name}.mp3", "-ac", "1", "-ar", "8000", "-f", "s16le", "-"], capture_output=True, check=True).stdout; x = np.frombuffer(raw_, np.int16) / 32768; n = len(x) // 8000; TRACK[name] = [float(np.mean(x[i * 8000:(i + 1) * 8000] ** 2)) for i in range(n)]
    e = TRACK[name]; w = [e[int(start + i) % len(e)] for i in range(max(1, int(d)))]; return 10 * math.log10(sum(w) / len(w) + 1e-9)
def music(name, at, end, db, start=0, up=2, down=2):
    if end - at > 0.3: C.append(dict(file=f"music-{name}.mp3", at=round(at - START, 3), end=round(end - START, 3), db=round(db + min(16, -18 - loud(name, start, end - at)), 1), **{"from": start, "in": up, "fade": down, "loop": True}))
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
def bells(at, n, db, file="raw:lamp-off.wav", step=0.35): [lamp(at + i * step, db - i % 3) for i in range(n)]
def screw(at, n, db=-15): [c("raw:tick.wav", at + i * 0.13, at + i * 0.13 + 0.1, db, free=True) for i in range(n)]
def clock(at, end, db=-14):
    for i in range(int(end - at)): c("raw:tick.wav", at + i, at + i + 0.3, db, free=True)
def creak(at, d=1.4, db=-14): c("wood-creak.ogg", at, at + d, db, free=True, fade=0.4)
def splash(at, db=-14): c("water-splash-big.ogg", at, at + 2.2, db, free=True, fade=1.2)

# What a name says
u = on("schild-umdrehen"); creak(u + 0.2, 1.6, -11); air(W, u - 0.9, on("schild-bula") - 0.4, -11, 10); music("teller-of-the-tales", on("schild-boehlitz"), on("schild-bula-rund") + 0.2, -11, 0); slam(on("schild-boehlitz") + 0.4, -20)
c("fire-crackle.ogg", on("schild-bula") - 0.3, on("schild-bula-rund", 2) + 0.2, -17, loop=True, fade=1.5); hit(on("schild-bula-rund") + 1.0, -17)
l = on("schild-leute"); music("teller-of-the-tales", l - 0.2, on("schild-indizien") - 0.2, -12, 62); [creak(l + i * 1.3, 0.8, -20) for i in range(4)]
air(R, on("schild-bobritz") - 0.4, on("schild-linie") - 0.3, -11); air(N, on("schild-bobritz") - 0.4, on("schild-linie") - 0.3, -14); splash(on("schild-biber") + 0.9, -15)
music("river-of-io", on("schild-linie") - 0.3, on("schild-saum") - 0.3, -10, 60); c("fire-crackle.ogg", on("schild-linie"), on("schild-kante") + 1, -14, loop=True, fade=1); [c("fire-catch.ogg", on("schild-linie") + 1 + i * 1.7, on("schild-linie") + 2.4 + i * 1.7, -20, free=True) for i in range(3)]
music("teller-of-the-tales", on("schild-saum") - 0.3, on("schild-verstummt") - 0.4, -12, 110); air(N, on("schild-saum"), on("schild-verstummt"), -13); air(R, on("schild-wehningen") - 0.4, on("schild-verstummt"), -12); creak(on("schild-nachbarn") + 0.8, 1.2, -16)
c("camp-murmur.ogg", on("schild-verstummt") - 0.3, off("schild-verstummt"), -17, loop=True, fade=5); music("lost-time", on("schild-verstummt"), on("schild-westen") - 0.4, -11, 20); air(W, on("schild-uebrig") - 0.3, on("schild-westen") - 0.3, -10, 10)
w = on("schild-westen"); music("invariance", w - 0.2, on("schild-falle") - 0.2, -11, 0, up=0.4); [slam(w + 1.2 + i * 1.6, -23) for i in range(2)]; c("sea-shore.ogg", off("schild-westen") - 2.6, off("schild-westen") + 0.4, -14, fade=0.6)
music("the-descent", on("schild-falle") - 0.2, on("schild-haken") - 0.3, -13, 30); air(W, on("schild-stammbaum"), on("schild-haken"), -12, 10); c("raw:key.wav", off("schild-haken") + 0.3, off("schild-haken") + 1.2, -5, free=True)

# The attack
z = on("angriff-zurueck"); music("dark-times", z - 0.4, on("angriff-boden") - 0.4, -12, 20); paper(z - 0.2, -13); typing(z + 1, z + 3.4, 11, -21)
B = on("angriff-boden"); music("dark-times", B - 0.4, on("angriff-sorben") - 0.3, -10, 74); air(W, B - 0.5, on("angriff-zweck"), -11, 10); hit(B + 1, -10); hit(on("angriff-boden", 2) - 0.2, -13); c("scroll-turn.ogg", on("angriff-zweck") + 0.8, on("angriff-zweck") + 1.7, -14, free=True)
q = on("angriff-sorben"); cutoff = word("angriff-sorben", 2, "verbannt") + 0.2; c("camp-murmur.ogg", q - 0.3, cutoff, -15, loop=True, fade=0.15); music("teller-of-the-tales", q - 0.3, cutoff, -9, 34, up=0.6, down=0.12); lamp(cutoff, -8); air(N, cutoff, on("angriff-geheim") - 0.2, -13)
music("dark-times", on("angriff-geheim") - 0.1, on("angriff-naundorf") - 0.2, -13, 40); paper(on("angriff-geheim") + 0.2, -13); lamp(off("angriff-geheim") - 0.3, -9)
music("invariance", on("angriff-naundorf") - 0.2, on("angriff-wehrmacht") - 0.3, -11, 12, up=0.3); lamp(off("angriff-naundorf") - 0.4, -13); music("the-descent", on("angriff-wehrmacht") - 0.3, on("angriff-lichter") - 0.4, -13, 10); [paper(on("angriff-wehrmacht") + 1 + i * 2.2, -20) for i in range(3)]
g = on("angriff-lichter"); c("raw:breath-low.wav", g - 1.4, off("angriff-lichter"), -13, fade=1); music("interloper", g - 0.4, on("angriff-osten") - 0.6, -10, 0); e = off("angriff-lichter") - 0.2; f_ = on("angriff-osten") - 0.7
for i in range(26): t = e + (f_ - e) * (1 - (1 - i / 26) ** 1.7); lamp(t, -17 - i % 4 * 2)
hit(f_, -7); air(W, f_ + 0.3, on("angriff-146") - 0.4, -11, 10); music("lost-time", on("angriff-osten", 2) - 0.3, on("angriff-146") - 0.3, -12, 60)
h = on("angriff-146"); music("river-of-io", h - 0.3, on("angriff-wie") - 0.2, -11, 20); [lamp(h + 0.8 + i * 0.55, -17 - i % 3 * 3) for i in range(12)]; air(W, on("angriff-wie") - 0.4, on("werkstatt-druck") - 0.7, -11, 10); hit(on("angriff-wie") - 0.1, -13)

# How a village loses its name
D = on("werkstatt-druck"); creak(D + 0.1, 1.2, -13); clock(D - 0.3, on("werkstatt-auswahl") - 0.5, -15); music("dark-times", D, on("werkstatt-auswahl") - 0.3, -13, 100)
A = on("werkstatt-auswahl"); music("invariance", A - 0.2, on("werkstatt-freienhufen") - 0.2, -12, 40, up=0.4); [paper(word("werkstatt-auswahl", 2, n) - 0.25, -13) for n in ("Hirschfeld", "Hirschgrube", "Braunheide", "Braunfelde")]
[c("scroll-turn.ogg", on("werkstatt-unauffaellig") + 0.3 + i * 0.55, on("werkstatt-unauffaellig") + 0.8 + i * 0.55, -17, free=True) for i in range(9)]
F = on("werkstatt-freienhufen") - 0.3; [screw(F + 0.9 + i * 0.95, 6, -12) for i in range(4)]; air(N, F, on("werkstatt-luppa") - 0.3, -13); music("lost-time", off("werkstatt-freienhufen") + 0.4, on("werkstatt-luppa") - 0.3, -12, 38)
x = on("werkstatt-luppa"); music("invariance", x - 0.2, off("werkstatt-luppa", 3) + 0.1, -11, 0, up=0.3, down=0.15); slam(word("werkstatt-luppa", 2, "gestrichen") - 0.4, -14); k = word("werkstatt-luppa", 4, "streicht") - 0.1; [c("scroll-turn.ogg", k + i * 0.4, k + i * 0.4 + 0.42, -11, free=True) for i in range(4)]
G = on("werkstatt-gero"); slam(word("werkstatt-gero", 1, "wird") + 0.5, -14); music("dark-times", G + 1.5, on("werkstatt-nowawes") - 0.3, -10, 74); air(W, G - 0.3, on("werkstatt-nowawes") - 0.3, -13, 10)
music("lost-time", on("werkstatt-nowawes") - 0.3, off("werkstatt-nowawes") + 0.3, -12, 90); [creak(on("werkstatt-nowawes") + 0.4 + i * 0.95, 0.6, -22) for i in range(8)]; hit(word("werkstatt-nowawes", 3, "Babelsberg") - 0.1, -10)
b = on("werkstatt-biber"); air(R, b - 0.4, on("werkstatt-sturtzimil") - 0.3, -8); air(N, b - 0.4, on("werkstatt-sturtzimil") - 0.3, -11); music("teller-of-the-tales", b, on("werkstatt-da-ist-er") - 0.2, -13, 0); splash(on("werkstatt-da-ist-er") + 2.5, -10)
s1 = on("werkstatt-sturtzimil"); nm = word("werkstatt-sturtzimil", 2, "Sturtzimil") - 0.2; music("river-of-io", s1 - 0.2, nm - 0.1, -11, 0, down=0.12); paper(s1 + 0.3, -13); typing(nm + 0.1, nm + 1.3, 10, -9); c("scroll-turn.ogg", nm + 2.2, nm + 3.0, -8, free=True); music("dark-times", on("werkstatt-sturtzimil", 3) + 0.4, on("werkstatt-rueterberg") - 0.4, -13, 60)
r = on("werkstatt-rueterberg"); gone = word("werkstatt-rueterberg", 3, "wird") - 0.1; air(R, r - 0.4, on("werkstatt-haken") - 0.3, -9); air(N, r - 0.4, on("werkstatt-haken") - 0.3, -12); music("interloper", r - 0.4, gone, -11, 7, down=0.15); lamp(gone, -6); hit(gone + 0.9, -10); music("lost-time", off("werkstatt-rueterberg") + 0.3, on("werkstatt-haken") - 0.2, -10, 20); air(W, on("werkstatt-haken") - 0.4, on("nein-thueringen") - 1.0, -8, 10)

# Who said no
T = on("nein-thueringen"); music("river-of-io", T - 0.5, on("nein-gutachten") - 0.3, -10, 40); hit(T - 0.4, -11); [lamp(T + 1 + i * 0.4, -21) for i in range(9)]
P = on("nein-gutachten"); music("invariance", P - 0.2, on("nein-kleid") - 0.4, -11, 24, up=0.4); [paper(P + 0.9 + i * 0.85, -15 - i % 3) for i in range(11)]; slam(on("nein-kleid") - 0.8, -17)
K = on("nein-kleid"); music("teller-of-the-tales", K - 0.3, on("nein-karte") - 0.3, -12, 34); [c("scroll-turn.ogg", K + i * 1.15, K + 0.5 + i * 1.15, -22, free=True) for i in range(7)]; air(W, on("nein-kleid", 2) - 0.3, on("nein-kleid", 3) - 0.3, -10, 10); [lamp(on("nein-kleid", 3) + 2.3 + i * 0.3, -21) for i in range(10)]
music("lost-time", on("nein-karte") - 0.3, on("nein-guentersmark") - 0.3, -11, 20)
M = on("nein-guentersmark"); music("invariance", M - 0.2, on("nein-saultitz") - 0.3, -11, 0, up=0.3); slam(on("nein-guentersmark", 2) + 0.8, -15); cal = word("nein-guentersmark", 3, "neununddreißig") - 1.6; [c("scroll-turn.ogg", cal + i * 0.2, cal + i * 0.2 + 0.22, -15, free=True) for i in range(13)]; lamp(cal + 2.9, -8)
V = on("nein-saultitz"); air(N, V - 0.3, on("nein-helden") - 0.3, -13); c("camp-murmur.ogg", on("nein-saultitz", 2), on("nein-helden") - 0.4, -17, loop=True, fade=1, **{"in": 4}); music("teller-of-the-tales", V - 0.2, on("nein-helden") - 0.3, -11, 0); screw(word("nein-saultitz", 2, "zurückkommt") - 0.5, 8, -11)
creak(on("nein-helden") - 0.2, 1.6, -17); music("dark-times", on("nein-helden") - 0.2, on("nein-landraete") - 0.4, -12, 20); hit(word("nein-helden", 2, "völkisch") - 0.2, -10)
clock(on("nein-landraete") - 0.2, on("nein-schulterzucken") - 0.4, -14); music("river-of-io", on("nein-landraete") + 0.5, on("nein-schulterzucken") - 0.4, -13, 0); air(N, on("nein-schulterzucken") - 0.4, on("danach-stuertz") - 0.7, -10); air(W, on("nein-schulterzucken") - 0.4, on("danach-stuertz") - 0.7, -13, 10)

# After the war
o = on("danach-stuertz"); thunder = o + 4.0; [hit(thunder + i, -12 - 3 * i) for i in (0, 0.7, 5.2)]; c("raw:breath-low.wav", o - 0.4, o + 9, -13, fade=2); lamp(word("danach-stuertz", 2, "für tot") + 0.2, -7); air(W, o - 0.5, on("danach-quote") - 0.4, -10, 10)
Q = on("danach-quote"); music("river-of-io", Q - 0.3, on("danach-warum", 2) - 0.3, -10, 60); [lamp(Q + 0.6 + i * 0.24, -19 - i % 3) for i in range(18)]; [lamp(on("danach-quote", 2) + 1 + i * 1.1, -19) for i in range(3)]
Y = on("danach-warum", 2); air(N, Y - 0.2, on("danach-siegel") - 0.3, -10); creak(Y + 0.3, 1.5, -13); music("teller-of-the-tales", Y + 0.4, on("danach-siegel") - 0.3, -13, 34); screw(Y + 5.8, 7, -12)
J = on("danach-siegel"); creak(J, 1.3, -10); creak(word("danach-siegel", 1, "ob das") + 0.5, 1.2, -10); music("lost-time", on("danach-neue") - 0.3, on("danach-fuenfzehn") - 0.3, -10, 38); air(W, on("danach-neue") - 0.4, on("danach-fuenfzehn") - 0.3, -8, 10); c("march-column.ogg", on("danach-neue") - 0.2, on("danach-fuenfzehn") - 0.4, -22, loop=True, fade=1)
O = on("danach-fuenfzehn"); c("camp-murmur.ogg", O - 0.2, word("danach-fuenfzehn", 2, "Horka") - 0.4, -17, loop=True, fade=0.8); music("invariance", O - 0.1, on("danach-fuenfzehn", 3) - 0.3, -13, 4); paper(on("danach-fuenfzehn", 3) - 0.3, -11); slam(on("danach-fuenfzehn", 3) + 1.0, -11); slam(word("danach-fuenfzehn", 3, "so heißt") + 0.3, -12)
music("river-of-io", on("danach-wem") - 0.4, on("danach-junker") - 0.4, -10, 40); [hit(on("danach-wem", n) - 0.2, -14) for n in (2, 3, 4)]; air(R, on("danach-junker") - 0.4, on("danach-adlig") - 0.4, -10); music("invariance", on("danach-junker") - 0.2, on("danach-karl-marx") - 0.4, -12, 24)
ju = word("danach-junker", 2, "verliert"); [c("scroll-turn.ogg", ju + i * 0.45, ju + i * 0.45 + 0.45, -12, free=True) for i in range(5)]; fa = word("danach-adlig", 2, "wird") + 0.4; slam(fa, -17)
m = on("danach-karl-marx"); lamp(m + 1.2, -6); hit(m + 1.4, -8); c("crowd-shout.ogg", on("danach-karl-marx", 2) - 0.4, on("danach-karl-marx", 2) + 1.4, -18, fade=1); cs = word("danach-karl-marx", 2, "Vorher") - 0.45; c("crowd-shout.ogg", cs - 1.5, cs, -14, free=True, fade=0.05, **{"in": 0.3}); music("dark-times", m - 0.2, cs, -12, 74, down=0.1)
kr = on("danach-krockow"); st = on("danach-krockow", 3) + 0.3; music("invariance", kr - 0.2, st, -9, 24, up=0.4, down=0.08); n = 0
for i in range(1, 60):
    t = kr + (st - kr) * (i / 34) ** (1 / 2.1)
    if t < st - 0.05: c("scroll-turn.ogg", t - 0.1, t + 0.25, -13, free=True)
air(R, on("danach-haken") - 0.4, on("zaun-grenze") - 1.25, -9); slam(on("danach-haken", 2) - 0.1, -14); music("interloper", on("danach-haken"), on("zaun-grenze") - 1.25, -11, 7, down=0.8)

# The fence
Z = on("zaun-grenze"); air(R, Z - 1.0, on("zaun-1952") - 0.3, -10); music("interloper", Z - 0.6, on("zaun-1967") - 0.4, -10, 20); hit(on("zaun-grenze", 2) - 0.2, -10)
z5 = on("zaun-1952") - 0.3; air(W, z5, on("zaun-1988") - 0.3, -10, 10); [slam(z5 + 1.0 + i * 1.25, -21 + i % 2 * 2) for i in range(5)]; [lamp(on("zaun-1952", 2) + 1 + i * 0.9, -17) for i in range(5)]; creak(on("zaun-1952", 2) + 2, 2.5, -19)
z6 = on("zaun-1967") - 0.3; ra = (on("zaun-1967", 2) - 0.3 - z6) / 5.93; [slam(z6 + (a - 13.02) * ra, -10) for a in (14.2, 14.9, 15.6, 16.3)]; c("raw:gate-creak.wav", z6 + 4.0 * ra, z6 + 5.6 * ra, -10, free=True); slam(z6 + 5.7 * ra, -8)
z7 = on("zaun-1967", 3) - 0.2; c("raw:gate-creak.wav", z7 + 0.5, z7 + 4.4, -9, free=True); slam(z7 + 4.5 / 0.95, -4); air(N, z7 + 5, on("zaun-1988") - 0.3, -12)
z8 = on("zaun-1988") - 0.3; rb = (on("zaun-1988", 2) - 0.3 - z8) / 5.88; [slam(z8 + (a - 19.02) * rb, -8) for a in (20.4, 21.1, 21.8, 22.5)]; music("dark-times", z8, on("zaun-kosten") - 0.3, -10, 74); c("raw:gate-creak.wav", on("zaun-1988", 2) - 0.2, on("zaun-1988", 2) + 1.2, -14, free=True)
y = on("zaun-kosten"); c("raw:breath-low.wav", y - 0.6, y + 3, -10, fade=1.5); music("river-of-io", y - 0.2, on("zaun-antrag") - 0.3, -11, 60); hit(word("zaun-kosten", 1, "elf") - 0.2, -11)
v = on("zaun-antrag"); music("river-of-io", v - 0.3, on("blatt-raum") - 1.1, -13, 0); typing(v + 0.2, v + 1.0, 6, -14); typing(word("zaun-antrag", 1, "Hans"), word("zaun-antrag", 1, "Hans") + 1.2, 12, -18); typing(word("zaun-antrag", 1, "Einwohner") - 0.5, word("zaun-antrag", 1, "Einwohner") + 1.1, 15, -17); slam(word("zaun-antrag", 2, "bewilligt"), -12); paper(word("zaun-antrag", 2, "achten") - 0.5, -11)

# The sheet of paper
I = on("blatt-raum"); wait = off("blatt-warten"); ja = on("blatt-ja"); c("camp-murmur.ogg", I - 0.9, wait - 0.6, -18, loop=True, fade=1.2); music("interloper", I - 0.8, wait, -11, 7, down=1.2); hit(I - 0.8, -12); paper(on("blatt-schweiz", 2) - 0.3, -9)
clock(wait + 0.7, ja - 0.6, -8); [creak(ja - 0.4 + i * 0.3, 0.7, -17) for i in range(4)]; c("raw:breath-low.wav", ja + 0.2, on("blatt-republik"), -11, fade=1)
rp = on("blatt-republik"); music("immersed", rp - 0.4, on("blatt-noch-zu") - 0.6, -13, 0, up=1.2, down=1.5); hit(word("blatt-republik", 2, "Dorfrepublik") - 0.1, -10); bells(rp + 0.3, 9, -22)
mm = on("blatt-mauer"); c("crowd-shout.ogg", mm - 0.4, on("blatt-noch-zu") - 0.6, -17, loop=True, fade=1.5, **{"in": 1.5}); c("camp-murmur.ogg", mm - 0.5, on("blatt-noch-zu") - 0.6, -13, loop=True, fade=1.5)
nz = on("blatt-noch-zu"); air(W, nz - 0.5, on("blatt-wachen") + 1, -9, 10); air(N, nz - 0.3, on("blatt-titel") - 0.4, -11); slam(nz - 0.4, -12); music("interloper", nz, on("blatt-wachen") - 0.3, -13, 40)
wa = on("blatt-wachen") - 0.3; lamp(wa + 1.1, -7); c("raw:gate-creak.wav", wa + 1.3, wa + 3.4, -13, free=True)
tt = on("blatt-titel"); music("immersed", tt - 0.4, on("blatt-chemnitz", 2) - 0.2, -13, 40); [paper(on("blatt-chemnitz") + 0.3 + i * 0.68, -16) for i in range(8)]
we = word("blatt-chemnitz", 2, "wieder an") + 0.1; music("river-of-io", on("blatt-chemnitz", 2) - 0.2, we, -11, 60, down=0.3); lamp(we, -5); hit(we + 0.05, -5); music("immersed", we, on("ende-65") - 1.05, -11, 60, up=0.1, down=1); [lamp(we + 0.4 + i * 0.16, -20 - i % 3) for i in range(9)]

# The ending
en = on("ende-65"); music("river-of-io", en - 0.8, on("ende-rueterberg") - 0.3, -11, 40); hit(word("ende-65", 2, "146") - 0.2, -13); hit(word("ende-65", 2, "noch immer") - 0.2, -11)
er = on("ende-rueterberg"); air(R, er - 0.4, on("ende-kein-antrag") - 0.4, -10); music("lost-time", er - 0.3, on("ende-kein-antrag") - 0.4, -11, 20); clock(on("ende-kein-antrag") - 0.2, on("ende-zuhause") - 0.5, -16); air(W, on("ende-kein-antrag"), on("ende-zuhause") - 0.4, -14, 10)
zh = on("ende-zuhause"); music("teller-of-the-tales", zh - 0.3, on("ende-antwort") - 0.7, -12, 0); air(N, zh - 0.4, on("ende-antwort") + 3, -11); c("wind-open.ogg", zh + 1.5, zh + 6.5, -7, **{"in": 2.2, "fade": 2.5}); lamp(on("ende-zuhause", 2) - 0.1, -13); lamp(word("ende-liste", 2, "Bötzow") - 0.2, -10); lamp(word("ende-liste", 2, "Kartzow") - 0.2, -10)
an = on("ende-antwort"); lamp(an - 0.5, -9); music("immersed", on("ende-antwort", 2) + 0.2, on("ende-schluss") - 0.5, -12, 0, up=3, down=1.8); air(R, on("ende-bula") - 1, on("ende-du") - 0.3, -15); air(W, on("ende-du") - 0.4, off("ende-schluss") + 0.85, -9, 10); hit(off("ende-schluss") + 0.85, -9)
music("immersed", off("ende-schluss") + 2.2, S["seconds"] + 3.9, -14, 100, up=1.5, down=2)

# Mixed chapter by chapter. A bed that runs over a chapter's edge is cut there, so the music of a chapter ends before it.
EDGES = [START, on("schild-umdrehen") - 1.0, on("angriff-zurueck") - 1.0, on("werkstatt-druck") - 0.6, on("nein-thueringen") - 1.0, on("danach-stuertz") - 0.6, on("zaun-grenze") - 1.2, on("blatt-raum") - 1.0, on("ende-65") - 1.0, END]
only = int(sys.argv[sys.argv.index("--only") + 1]) if "--only" in sys.argv else None; level = out + ".voice.wav"; ff = ["ffmpeg", "-nostdin", "-y", "-v", "error"]
if not os.path.exists(level): subprocess.run([*ff, "-ss", str(START), "-i", voice, "-af", "loudnorm=I=-16:TP=-1.5,aresample=48000,aformat=channel_layouts=mono,apad", "-t", str(END - START), level], check=True)
names = []
for n, (a, b) in enumerate(zip(EDGES, EDGES[1:]), 1):
    a, b = round(a - START, 3), round(b - START, 3); name = f"{out}.{n}.wav"; names.append(name)
    if only not in (None, n): continue
    here = [{**x, "at": round(x["at"] - a, 3), "end": round(min(x["end"], b) - a, 3)} for x in C if a <= x["at"] < b - 0.05 and x["end"] - x["at"] > 0.05]; print(n, len(here), flush=True)
    subprocess.run([*ff, "-ss", str(a), "-i", level, "-t", str(b - a), name + ".v.wav"], check=True); mix(name + ".v.wav", here, round(b - a, 3), name, raw=raw, lift=11, solo="--bed" in sys.argv, spoken=False)
if only is None: open(out + ".txt", "w").write("".join(f"file '{os.path.abspath(n)}'\n" for n in names)); subprocess.run([*ff, "-f", "concat", "-safe", "0", "-i", out + ".txt", "-c", "copy", out], check=True)
