/**
 * `npm run sound -- plan SCENE [--take T]`             what the scene sounds like: its clips by track, the take, placeholders
 * `npm run sound -- cues SCENE`                       the scene's sound cues (#324): the elements' defaults with their
 *                                                      auto: ids, the hand cues, what makes each sound, and problems
 * `npm run sound -- wav SCENE OUT.wav [--take T] [--mute TRACK…]`   the mix as 16-bit WAV (the stems the pages play)
 * `npm run sound -- music SCRIPT`                      the music per part (#325): each section, its mood, its takes, what plays
 * `npm run sound -- pick BRIEF SCENE TAKE [--part SECTION…] [--why TEXT]` records the owner's music pick from the sound review (#328) in
 *                                                      content/corrections/BRIEF.json: the scene plays it from then on
 * `npm run sound -- lessons`                           every sound correction of the owner's, on every storyboard: the
 *                                                      defaults for later episodes (#260)
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { type Correction, correctionsFile, readCorrections } from "../studio/corrections.ts";
import { type Brief } from "../scene/brief.ts";
import { musicTakes, soundPlan, type Track, TRACKS } from "./plan.ts";
import { musicPath, musicPicks, musicProblems, readMusic, recordPick, sectionId, sectionsPlayed } from "./music.ts";
import { mixdown, renderStems, wav } from "./render.ts";
import { loadScene } from "../scene/command.ts";
import { readSounds } from "./catalogue.ts";
import { cueProblems, sceneCues } from "./cues.ts";

const flagValue = (args: string[], name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};

/** Records a music pick as the owner's correction; the same pick twice is kept once. */
export function recordMusicPick(root: string, brief: string, scene: string, take: string, why?: string, at = new Date().toISOString(), sections: string[] = []): Correction {
  const file = join(root, "content", "briefs", `${brief}.json`);
  if (!existsSync(file)) throw new Error(`no brief content/briefs/${brief}.json`);
  const b = JSON.parse(readFileSync(file, "utf8")) as Brief;
  if (b.scene !== scene && !b.beats.some((x) => x.scene === scene)) throw new Error(`storyboard ${brief} does not draw the scene ${scene}`);
  const takes = musicTakes(root, b.script);
  if (!takes.some((t) => t.id === take) || take === "picked") throw new Error(`no music take "${take}": ${takes.filter((t) => t.id !== "picked").map((t) => t.id).join(", ")}`);
  // Music per part (#325): the pick goes on the episode, for the sections named or all of them.
  const music = readMusic(root, b.script);
  if (music) recordPick(root, music, take, sections, why, at);
  else if (sections.length) throw new Error(`the script ${b.script} has no music per part (content/music/${b.script}.json): a pick is for the whole scene`);
  const corrections = readCorrections(root, brief);
  const was = corrections.corrections.filter((c) => c.object === "music" && c.scene === scene && c.how === "pick").at(-1);
  if (was && was.what.includes(`music take ${take}`) && !sections.length && !music) return was;
  const c: Correction = { id: `k-music-${scene}-${take}-${at.slice(0, 10)}`, brief, version: b.version, scene, object: "music", how: "pick", boxes: ["sound"], what: [`music take ${take}`, ...sections.map((x) => `for ${x}`)], ...(why ? { why } : {}), at };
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
    if (sub === "cues" && a) {
      const s = loadScene(root, a);
      const sounds = readSounds(root);
      const len = new Map(sounds.map((x) => [x.id, x.seconds]));
      const cues = sceneCues(s, (id) => len.get(id));
      console.log(`${a}: ${cues.length} cues (${cues.filter((c) => c.from === "element").length} from elements, ${cues.filter((c) => c.from === "hand").length} by hand), heard only while the scene is on screen`);
      for (const c of cues) console.log(`  ${c.start.toFixed(2).padStart(7)} – ${c.end.toFixed(2).padStart(7)} s  ${c.sound.padEnd(18)} ${c.gain !== undefined ? `${c.gain} dB` : "level"}  ${c.from === "hand" ? "hand" : "element"}: ${c.cause}${c.why ? ` — why: ${c.why}` : ""}
${" ".repeat(22)}${c.ids.join(" ")}`);
      const problems = cueProblems(s, sounds);
      for (const p of problems) console.log(`${p.level}: ${p.text}`);
      return problems.some((p) => p.level === "error") ? 1 : 0;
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
    if (sub === "music" && a) {
      const m = readMusic(root, a);
      if (!m) throw new Error(`no music per part for ${a}: content/music/${a}.json`);
      const s = loadScene(root, readdirSync(join(root, "content", "scenes")).map((f) => f.slice(0, -5)).find((id) => JSON.parse(readFileSync(join(root, "content", "scenes", `${id}.json`), "utf8")).script === a) ?? a);
      const picks = musicPicks(root, m.episode);
      const played = sectionsPlayed(m, s.beats, s.seconds, undefined, picks);
      console.log(`${a}: music per part of episode ${m.episode} (${musicPath(root, a).slice(root.length + 1)})`);
      for (const [i, x] of m.sections.entries()) {
        const p = played[i]!;
        console.log(`  ${p.start.toFixed(1).padStart(6)} – ${p.end.toFixed(1).padStart(6)} s  ${sectionId(x).padEnd(28)} ${x.mood}${x.mark ? `\n${" ".repeat(20)}marked beat: ${x.mark}` : ""}`);
        x.takes.forEach((t, k) => console.log(`${" ".repeat(20)}${"ABC"[k]} ${t}${p.sound === t ? `  <- plays (${p.from})` : ""}`));
      }
      const parts = (JSON.parse(readFileSync(join(root, "content", "episodes", `${m.episode}.json`), "utf8")) as { parts?: { id: string }[] }).parts?.map((x) => x.id) ?? [];
      const problems = musicProblems(m, s.beats, parts, readSounds(root), picks);
      for (const p of problems) console.log(`error: ${p}`);
      return problems.length ? 1 : 0;
    }
    if (sub === "pick" && a && b && c) {
      const i = args.indexOf("--part");
      const sections: string[] = [];
      for (let j = i + 1; i >= 0 && j < args.length && !args[j]!.startsWith("--"); j++) sections.push(args[j]!);
      const k = recordMusicPick(root, a, b, c, flagValue(args, "--why"), undefined, sections);
      console.log(`${k.id}: ${b} plays music take ${c}${sections.length ? ` in ${sections.join(", ")}` : ""} (content/corrections/${a}.json${readMusic(root, JSON.parse(readFileSync(join(root, "content", "briefs", `${a}.json`), "utf8")).script) ? "; the pick per part is on the episode" : ""})`);
      return 0;
    }
    if (sub === "lessons") {
      console.log(soundLessons(root));
      return 0;
    }
  } catch (e) {
    console.error((e as Error).message);
    return 1;
  }
  console.error("Usage: npm run sound -- plan SCENE [--take T] | cues SCENE | music SCRIPT | wav SCENE OUT.wav [--take T] [--mute TRACK…] | pick BRIEF SCENE TAKE [--part SECTION…] [--why TEXT] | lessons");
  return 1;
}
