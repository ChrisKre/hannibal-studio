/**
 * `npm run sound -- plan SCENE [--take T]`             what the scene sounds like: its clips by track, the take, placeholders
 * `npm run sound -- wav SCENE OUT.wav [--take T] [--mute TRACK…]`   the mix as 16-bit WAV (the stems the pages play)
 * `npm run sound -- pick BRIEF SCENE TAKE [--why TEXT]` records the owner's music pick from the sound review (#328) in
 *                                                      content/corrections/BRIEF.json: the scene plays it from then on
 * `npm run sound -- lessons`                           every sound correction of the owner's, on every storyboard: the
 *                                                      defaults for later episodes (#260)
 * `npm run sound -- mix SCRIPT [--from S] [--to S] [--take T] [--onto FILM.mp4]`
 *                                                      the script's mix (#326, src/sound/mix.ts) into renders/mix/: the
 *                                                      WAV, its measures and fixes (report.json, report.md); `--onto` lays
 *                                                      it under a film (its span from the film's report) as FILM-sound.mp4
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { type Correction, correctionsFile, readCorrections } from "../studio/corrections.ts";
import { type Brief } from "../scene/brief.ts";
import { MUSIC_TAKES, soundPlan, type Track, TRACKS } from "./plan.ts";
import { mixdown, renderStems, wav } from "./render.ts";
import { measureEncoded, mix, muxArgs, reportText } from "./mix.ts";
import { execFileSync } from "node:child_process";

const flagValue = (args: string[], name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};

/** Records a music pick as the owner's correction; the same pick twice is kept once. */
export function recordMusicPick(root: string, brief: string, scene: string, take: string, why?: string, at = new Date().toISOString()): Correction {
  const file = join(root, "content", "briefs", `${brief}.json`);
  if (!existsSync(file)) throw new Error(`no brief content/briefs/${brief}.json`);
  const b = JSON.parse(readFileSync(file, "utf8")) as Brief;
  if (b.scene !== scene && !b.beats.some((x) => x.scene === scene)) throw new Error(`storyboard ${brief} does not draw the scene ${scene}`);
  if (!MUSIC_TAKES.some((t) => t.id === take)) throw new Error(`no music take "${take}": ${MUSIC_TAKES.map((t) => t.id).join(", ")}`);
  const corrections = readCorrections(root, brief);
  const was = corrections.corrections.filter((c) => c.object === "music" && c.scene === scene && c.how === "pick").at(-1);
  if (was && was.what.includes(`music take ${take}`)) return was;
  const c: Correction = { id: `k-music-${scene}-${take}-${at.slice(0, 10)}`, brief, version: b.version, scene, object: "music", how: "pick", boxes: ["sound"], what: [`music take ${take}`], ...(why ? { why } : {}), at };
  corrections.corrections.push(c);
  mkdirSync(dirname(correctionsFile(root, brief)), { recursive: true });
  writeFileSync(correctionsFile(root, brief), JSON.stringify(corrections, null, 2) + "\n");
  return c;
}

/** The owner's sound corrections on every storyboard, oldest first. */
export function soundLessons(root: string): string {
  const dir = join(root, "content", "corrections");
  const all = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".json")).flatMap((f) => readCorrections(root, f.slice(0, -5)).corrections).filter((c) => c.boxes.includes("sound")) : [];
  if (!all.length) return "No sound corrections from the owner yet.";
  all.sort((a, b) => a.at.localeCompare(b.at));
  return ["# What the owner chose about sound", "", "Start every scene from these: do not undo them, and do the same where the same thing comes up again.", "", ...all.map((c) => `- **${c.scene}:${c.object}** (${c.brief} v${c.version}, ${c.at.slice(0, 10)}): ${c.what.join("; ")}${c.why ? ` — "${c.why}"` : ""}`)].join("\n");
}

export function soundCommand(root: string, args: string[]): number {
  try {
    const [sub, a, b, c] = args;
    if (sub === "plan" && a) {
      const p = soundPlan(root, a, flagValue(args, "--take"));
      console.log(`${p.scene}: ${p.seconds.toFixed(1)} s, music take ${p.take} (${p.take_from})${p.placeholders.length ? `; placeholders: ${p.placeholders.join(", ")}` : ""}`);
      for (const k of p.clips) console.log(`  ${k.track.padEnd(6)} ${k.start.toFixed(2).padStart(7)} – ${k.end.toFixed(2).padStart(7)} s  ${String(k.gain).padStart(4)} dB  ${k.id}  ${"file" in k.source ? k.source.file : `placeholder ${k.source.placeholder.kind}`}`);
      return 0;
    }
    if (sub === "wav" && a && b) {
      const p = soundPlan(root, a, flagValue(args, "--take"));
      const i = args.indexOf("--mute");
      const muted = (i >= 0 ? args.slice(i + 1).filter((x) => !x.startsWith("--")) : []) as Track[];
      for (const m of muted) if (!TRACKS.includes(m)) throw new Error(`no track "${m}": ${TRACKS.join(", ")}`);
      writeFileSync(resolve(b), wav(mixdown(renderStems(root, p), muted), p.rate));
      console.log(`${b}: ${p.seconds.toFixed(1)} s, music take ${p.take}${muted.length ? `, without ${muted.join(", ")}` : ""}`);
      return 0;
    }
    if (sub === "pick" && a && b && c) {
      const k = recordMusicPick(root, a, b, c, flagValue(args, "--why"));
      console.log(`${k.id}: ${b} plays music take ${c} (content/corrections/${a}.json)`);
      return 0;
    }
    if (sub === "mix" && a) {
      const onto = flagValue(args, "--onto");
      let from = flagValue(args, "--from"), to = flagValue(args, "--to");
      if (onto) {
        const rep = resolve(onto).replace(/\.mp4$/, ".report.json");
        if (!existsSync(resolve(onto))) throw new Error(`no film ${onto}`);
        if (existsSync(rep) && from === undefined && to === undefined) {
          const r = JSON.parse(readFileSync(rep, "utf8")) as { from?: number; to?: number };
          [from, to] = [r.from === undefined ? undefined : String(r.from), r.to === undefined ? undefined : String(r.to)];
        }
      }
      const m = mix(root, a, { from: from === undefined ? undefined : Number(from), to: to === undefined ? undefined : Number(to), take: flagValue(args, "--take") });
      let r = m.report;
      const tag = from !== undefined || to !== undefined ? `-${r.from.toFixed(1)}-${r.to.toFixed(1)}` : "";
      const dir = join(root, "renders", "mix", `${a}${tag}`);
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, "mix.wav"), wav(m.samples, r.rate));
      let film = "";
      if (onto) {
        const out = resolve(onto).replace(/\.mp4$/, "-sound.mp4");
        execFileSync("ffmpeg", muxArgs(resolve(onto), join(dir, "mix.wav"), out));
        film = out.startsWith(root) ? out.slice(root.length + 1) : out;
        r = measureEncoded(r, out, basename(out));
        writeFileSync(out.replace(/\.mp4$/, ".mix.md"), reportText(r));
      }
      writeFileSync(join(dir, "report.json"), JSON.stringify(r, null, 2) + "\n");
      writeFileSync(join(dir, "report.md"), reportText(r));
      console.log(`renders/mix/${a}${tag}/mix.wav  ${r.seconds} s, ${r.loudness.integrated} LUFS, true peak ${r.loudness.true_peak} dBTP, ${r.fixed.length} fixed, ${r.findings.length} left to fix${r.placeholders.length ? `; placeholders: ${r.placeholders.join(", ")}` : ""}`);
      if (film) console.log(`${film}  with the mix: ${r.encoded!.integrated} LUFS, true peak ${r.encoded!.true_peak} dBTP; the report beside it (.mix.md)`);
      for (const f of r.findings) console.log(`  ${f.at === null ? "" : `${f.at.toFixed(1)} s  `}${f.kind}: ${f.what}`);
      return r.findings.length ? 2 : 0;
    }
    if (sub === "lessons") {
      console.log(soundLessons(root));
      return 0;
    }
  } catch (e) {
    console.error((e as Error).message);
    return 1;
  }
  console.error("Usage: npm run sound -- plan SCENE [--take T] | wav SCENE OUT.wav [--take T] [--mute TRACK…] | pick BRIEF SCENE TAKE [--why TEXT] | lessons | mix SCRIPT [--from S] [--to S] [--take T] [--onto FILM.mp4]");
  return 1;
}
