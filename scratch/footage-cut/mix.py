"""Lays music, air and noises under a voice: the beds step back while someone speaks, what is marked "free" stands beside the voice at its own level."""
import os, subprocess
SOUNDS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../content/sounds/files")
# dB that bring the quiet recordings to a common height
LEVEL = {"music-interloper.mp3": 7, "music-dark-times.mp3": 9, "music-crusade.mp3": 2, "wind-open.ogg": 9, "night-field.ogg": 12, "river-current.ogg": 6, "camp-murmur.ogg": -2, "raw:tick.wav": 9, "raw:key.wav": 5}
def mix(voice, clips, end, out, raw="", gap=None, lift=0, solo=False, spoken=True):
    """voice: a file with sound. clips: file, at, end, db, from, in, fade, free, loop. gap: (second, length) of a hole cut into the voice. lift: dB added to all beds. solo: leave the voice out, to measure the rest. spoken=False: the voice file is silence, for a picture without words."""
    norm = ",loudnorm=I=-16:TP=-1.5,aresample=48000" if spoken else ""; ins = ["-i", voice]; f = []; beds = []; tops = []
    if gap: a, d = gap; f.append(f"[0:a]aresample=48000,aformat=channel_layouts=mono,asplit[v0][v1];[v0]atrim=0:{a},asetpts=PTS-STARTPTS[va];[v1]atrim={a},asetpts=PTS-STARTPTS[vb];anullsrc=r=48000:cl=mono,atrim=0:{d}[hole];[va][hole][vb]concat=n=3:v=0:a=1,apad,atrim=0:{end},asplit[voice][key]")
    else: f.append(f"[0:a]aresample=48000,aformat=channel_layouts=mono{norm},apad,atrim=0:{end},asplit[voice][key]")
    for c in clips:
        path = f"{raw}/{c['file'][4:]}" if c["file"].startswith("raw:") else f"{SOUNDS}/{c['file']}"; i = sum(x in ("-i",) for x in ins); ins += (["-stream_loop", "-1"] if c.get("loop") else []) + ["-i", path]; d = round(c["end"] - c["at"], 3); s = c.get("from", 0)
        f.append(f"[{i}:a]aresample=48000,aformat=channel_layouts=mono,atrim={s}:{s + d},asetpts=PTS-STARTPTS,volume={c['db']}dB,afade=t=in:d={c.get('in', 0.01)},afade=t=out:st={max(0, round(d - c.get('fade', 0.3), 3))}:d={c.get('fade', 0.3)},adelay={round(c['at'] * 1000)}[s{i}]"); (tops if c.get("free") else beds).append(f"[s{i}]")
    f.append(f"{''.join(beds)}amix=inputs={len(beds)}:normalize=0,apad,atrim=0:{end}[bed0];[bed0]volume={lift}dB[bed1];[bed1][key]sidechaincompress=threshold=0.02:ratio=5:attack=60:release=700[bed]")
    f.append(f"[voice]volume={0 if solo else 1}[v];[v][bed]{''.join(tops)}amix=inputs={2 + len(tops)}:normalize=0:duration=longest,atrim=0:{end},alimiter=limit=0.80:level=false[a]")
    subprocess.run(["ffmpeg", "-y", "-v", "error", *ins, "-filter_complex", ";".join(f), "-map", "[a]", "-ac", "2", "-ar", "48000", out], check=True); return out
