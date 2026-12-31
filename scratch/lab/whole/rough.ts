/**
 * The rough cut of a script that has no scenes yet: every beat's storyboard picture for as long as its voice lasts, with a slow
 * push in, and STORYBOARD in the corner. A beat without a picture shows what it is meant to show, in words. So the cut is always whole.
 * First: npm run voice -- beats SCRIPT --speed 0.62, npm run storyboard -- draw SCRIPT
 * node scratch/lab/whole/rough.ts ROOT SCRIPT VERSION FPS WxH OUT.mp4 [MUSIC.ogg]
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
const [r, script, version, fps, size, out, music] = process.argv.slice(2);
if (!out) throw new Error("Usage: node rough.ts ROOT SCRIPT VERSION FPS WxH OUT.mp4 [MUSIC]");
const root = resolve(r!), [W, H] = size!.split("x").map(Number) as [number, number], F = Number(fps), PAUSE = 0.6;
const json = (p: string) => JSON.parse(readFileSync(join(root, p), "utf8"));
const see = new Map<string, string>(json(`content/scripts/${script}.json`).beats.map((b: { id: string; see: string }) => [b.id, b.see]));
const beats: { id: string; seconds: number }[] = json(`content/voice/${script}.json`).beats;
const tmp = mkdtempSync(join(tmpdir(), "rough-")), boards = join(root, "renders/boards", script!, `v${version}`), ff = (a: string[]) => execFileSync("ffmpeg", ["-v", "error", "-y", ...a]);
const font = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", missing: string[] = [];
const enc = ["-c:v", "libx264", "-crf", "20", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-ac", "2"];
let at = 0;
const times = beats.map((b, i) => {
  const pics = [join(boards, `${b.id}.jpg`), join(boards, `${b.id}-2.jpg`)].filter(existsSync), n = Math.max(1, Math.round((b.seconds + PAUSE) * F));
  const file = join(tmp, `${i}.mp4`), mark = `drawtext=fontfile=${font}:text='STORYBOARD':x=w-tw-24:y=20:fontsize=${H / 36}:fontcolor=white@.85:box=1:boxcolor=black@.45:boxborderw=8`;
  const part = Math.floor(n / Math.max(1, pics.length));
  const push = (k: number, frames: number) => `[${k}:v]scale=${W * 2}:-1,zoompan=z='1+0.05*on/${frames}':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=${frames}:s=${W}x${H}:fps=${F},setsar=1[p${k}]`;
  const voice = join(root, "renders/voice", script!, `${b.id}.wav`);
  if (pics.length) {
    const len = pics.map((_, k) => (k < pics.length - 1 ? part : n - part * (pics.length - 1)));
    ff([...pics.flatMap((p) => ["-i", p]), "-i", voice, "-filter_complex", `${pics.map((_, k) => push(k, len[k]!)).join(";")};${pics.map((_, k) => `[p${k}]`).join("")}concat=n=${pics.length}:v=1[c];[c]${mark}[v];[${pics.length}:a]apad[a]`, "-map", "[v]", "-map", "[a]", "-t", String(n / F), ...enc, file]);
  } else {
    missing.push(b.id);
    writeFileSync(join(tmp, "see.txt"), (see.get(b.id) ?? b.id).replace(/(.{1,46})(\s|$)/g, "$1\n"));
    ff(["-f", "lavfi", "-i", `color=0x191310:s=${W}x${H}:r=${F}`, "-i", voice, "-filter_complex", `[0:v]drawtext=fontfile=${font}:textfile=${join(tmp, "see.txt")}:x=(w-tw)/2:y=(h-th)/2:fontsize=${H / 22}:line_spacing=12:fontcolor=0xe8cf9a,${mark}[v];[1:a]apad[a]`, "-map", "[v]", "-map", "[a]", "-t", String(n / F), ...enc, file]);
  }
  const from = at;
  at += n / F;
  return { id: b.id, from, to: at, pictures: pics.length };
});
writeFileSync(join(tmp, "list.txt"), beats.map((_, i) => `file '${join(tmp, `${i}.mp4`)}'`).join("\n"));
const joined = join(tmp, "all.mp4");
ff(["-f", "concat", "-safe", "0", "-i", join(tmp, "list.txt"), "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", joined]);
if (music) ff(["-i", joined, "-stream_loop", "-1", "-i", music, "-filter_complex", `[1:a]volume=-19dB,afade=t=in:d=3,afade=t=out:st=${at - 5}:d=5[m];[0:a][m]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[a]`, "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-t", String(at), out]);
else ff(["-i", joined, "-c", "copy", out]);
writeFileSync(`${out}.json`, JSON.stringify(times));
console.log(`${out}: ${Math.floor(at / 60)}:${String(Math.round(at % 60)).padStart(2, "0")}, ${beats.length} beats, ${missing.length ? `in words only: ${missing.join(", ")}` : "every beat has a picture"}`);
