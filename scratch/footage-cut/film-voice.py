"""The voice of the whole film with more room in it.  python3 film-voice.py FILM-B.wav FILM-B.json OUT     (OUT.wav and OUT.json)
GAPS: after which sentence how many more seconds of silence. No word changes, only the time between words."""
import json, subprocess, sys
wav, js, out = sys.argv[1:4]
GAPS = {("schild-frage", 1): 7.2}  # the silence after the question, and the title
d = json.load(open(js)); s = d["sentences"]; cuts = []; add = 0.0
for i, q in enumerate(s):
    q["at"] = round(q["at"] + add, 3); q["end"] = round(q["end"] + add, 3)
    g = GAPS.get((q["beat"], q["n"]))
    if g: cuts.append((q["end"] - add + 0.25, g)); add += g
d["seconds"] = round(d["seconds"] + add, 3); json.dump(d, open(out + ".json", "w"), ensure_ascii=False)
f = []; names = ""; a = 0.0
for i, (c, g) in enumerate(cuts): f += [f"[0:a]atrim={a}:{c},asetpts=PTS-STARTPTS[a{i}]", f"anullsrc=r=48000:cl=mono,atrim=0:{g}[g{i}]"]; names += f"[a{i}][g{i}]"; a = c
f.append(f"[0:a]atrim={a},asetpts=PTS-STARTPTS[z]"); n = 2 * len(cuts) + 1
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", wav, "-filter_complex", ";".join(f).replace("[0:a]atrim", "[0:a]aresample=48000,aformat=channel_layouts=mono,atrim") + f";{names}[z]concat=n={n}:v=0:a=1[a]", "-map", "[a]", out + ".wav"], check=True)
