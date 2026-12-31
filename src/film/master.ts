/**
 * `npm run master -- EPISODE [--upload] [--no-picture] [--card] [--workers N] [--size WxH]`
 *      the finished film of an episode in one go (#327): its scenes with the title card, the chapter cards and the end screen
 *      between them, the mix on the same clock, subtitles, chapters and the description, into renders/master/.
 *
 * Without `--upload` it is a **review cut**, possible at any time: small, DRAFT on every frame, with the list of what
 * still keeps it from YouTube. `--upload` makes the 4K file without a mark, and only when that list is empty: open
 * facts, drafts and licences warn until then and hold back this step alone. It uploads nothing.
 * `--no-picture` leaves the film out: everything else in a minute or two instead of hours.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { cpus } from "node:os";
import { join } from "node:path";
import { packagingProblems, type Packaging, sourcesData, sourcesLine } from "../app/packaging.ts";
import { Project, type Script } from "../check/content.ts";
import { type Episode, episodeNeeds } from "../check/episodes.ts";
import { readWorld } from "../check/world.ts";
import { cardsOf, type EpisodeLike, nextEpisode } from "../scene/cards.ts";
import { loadScene, needsThree, sceneSite } from "../scene/command.ts";
import type { SceneFile } from "../scene/model.ts";
import { readCanvases, readReleases, releaseState } from "../scene/release.ts";
import { LICENCES, readSoundReleases, readSounds, soundReleaseState } from "../sound/catalogue.ts";
import { sentencesOf } from "../sound/measure.ts";
import { measureEncoded, mix, type Mix, muxArgs, reportText, type Sentence } from "../sound/mix.ts";
import { readMusic } from "../sound/music.ts";
import { wav } from "../sound/render.ts";
import { VOICES } from "../voice/voices.ts";
import { type Chunk } from "./cut.ts";
import { canDraw, needsStage, option, renderJobs, scriptCut } from "./film.ts";
import { type Chapter, chapterProblems, chaptersOf, type Cue, description, DESCRIPTION_MAX, masterJobs, type PartStart, placeCards, srt, stamp, subtitles } from "./timeline.ts";

const json = <T>(...path: string[]): T | undefined => (existsSync(join(...path)) ? (JSON.parse(readFileSync(join(...path), "utf8")) as T) : undefined);

/** Where each part of the episode starts in its script: at its first section of the music, the one file that names both. */
export function partStarts(root: string, id: string, e: Episode, script: string, scene: string): PartStart[] {
  const m = readMusic(root, script);
  const beats = loadScene(root, scene).beats;
  return (e.parts ?? []).map((p) => {
    const from = m?.episode === id ? m.sections.find((s) => s.part === p.id)?.from : undefined;
    return { id: p.id, title: p.title, block: (p as { block?: string }).block, at: beats.find((b) => b.id === from)?.start ?? null };
  });
}

/** The sentences as they are heard, with their words: where the pauses do not show every sentence, the beat's words are spread over its speech. */
export function heard(sentences: Sentence[], textOf: (beat: string) => string): Cue[] {
  const beats = [...new Set(sentences.map((s) => s.beat))];
  return beats.flatMap((b) => {
    const mine = sentences.filter((s) => s.beat === b), texts = sentencesOf(textOf(b));
    if (texts.length === mine.length) return mine.map((s, i) => ({ from: s.from, to: s.to, text: texts[i]! }));
    const [from, to, all] = [mine[0]!.from, mine[mine.length - 1]!.to, texts.join("").length];
    let done = 0;
    return texts.map((text) => ({ from: from + ((to - from) * done) / all, to: from + ((to - from) * (done += text.length)) / all, text }));
  });
}

/** The credits the licences ask for: every sound that is heard, the voice, the data under every map that is seen. */
export function creditsOf(root: string, used: Set<string>, voice: string | undefined, stages: Iterable<string>): string[] {
  const sounds = readSounds(root).filter((s) => used.has(s.id) && s.licence && LICENCES[s.licence]?.credit).map((s) => s.credit ?? `${s.source?.title ?? s.id} by ${s.source?.author}, ${LICENCES[s.licence!]!.name}`);
  const datasets = Object.values(json<{ datasets: Record<string, { attribution?: string[]; files: { id: string }[] }> }>(root, "data", "provenance.json")?.datasets ?? {});
  const inputs = new Set([...stages].flatMap((s) => Object.keys(json<{ inputs?: Record<string, string> }>(root, "data", "map", `${s}.build.json`)?.inputs ?? {})));
  // The names of places on a map come from a gazetteer that is no input of its build.
  if ([...stages].some((s) => json<{ places?: { from?: string }[] }>(root, "data", "map", `${s}.build.json`)?.places?.some((x) => x.from?.startsWith("pleiades")))) inputs.add("pleiades/places");
  const maps = datasets.filter((d) => d.files.some((f) => inputs.has(f.id))).flatMap((d) => d.attribution ?? []);
  return [...sounds, VOICES.find((v) => v.id === voice)?.credit ?? "", ...maps].filter(Boolean);
}

/** What keeps the film from YouTube, as plain sentences; [] when it may go up. */
export function uploadNeeds(p: Project, id: string, e: Episode, scenes: Record<string, SceneFile>, m: Mix): string[] {
  const root = p.root, out: string[] = [];
  const count = (ids: string[], one: string) => ids.length && out.push(`${one}: ${ids.join(", ")}`);
  count(Object.keys(scenes).filter((s) => scenes[s]!.status === "draft"), "scenes that are still drafts");
  if (!["locked", "published"].includes(e.status)) out.push(`the owner's yes to the Release: the episode is "${e.status}", not "locked"`);
  out.push(...episodeNeeds(p, { ...e, status: "review" }).needs);
  const [canvases, releases] = [readCanvases(root), readReleases(root)];
  const elements = new Set(Object.values(scenes).flatMap((s) => s.groups.map((g) => g.element).filter((x): x is NonNullable<typeof x> => !!x)));
  count([...elements].filter((x) => releaseState(x, canvases, releases).state !== "released").sort(), "elements the owner has not released");
  const heardIds = soundsIn(m), of = new Map(readSounds(root).map((s) => [s.id, s])), ears = readSoundReleases(root);
  count(heardIds.filter((x) => !LICENCES[of.get(x)?.licence ?? ""]?.monetized), "sounds without a licence for videos that earn money");
  count(heardIds.filter((x) => of.has(x) && soundReleaseState(of.get(x)!, ears).state !== "released"), "sounds the owner has not released by ear");
  count(m.report.placeholders, "tracks that are still placeholders");
  if (json<{ stage?: string }>(root, "content", "voice", `${e.script}.json`)?.stage !== "final") out.push("the final voice (npm run voice -- beats SCRIPT --final)");
  out.push(...m.report.findings.map((f) => `sound${f.at === null ? "" : ` at ${stamp(f.at)}`}: ${f.what}`));
  out.push(...packagingProblems(p, e).filter((x) => x.level === "error").map((x) => x.text));
  if (!sourcesLine(e)) out.push('the address of the public sources page ("packaging.sources_url")');
  out.push(...sourcesData(p, id).draft.map((x) => `the sources page is a draft: ${x}`));
  return out;
}
const soundsIn = (m: Mix) => [...new Set(m.clips.map((c) => c.cue?.sound).filter((x): x is string => !!x))].sort();

/** The sheet beside the film: may it go up, what is in the folder, what is left to do by hand. */
function sheet(id: string, e: Episode, o: { files: string[]; needs: string[]; notes: string[]; chapters: Chapter[]; seconds: number }): string {
  const pk = e.packaging as Packaging | undefined;
  const title = pk?.titles.find((t) => t.id === pk.picked?.title)?.text;
  return [
    `# Episode ${e.number}, ${id}: ${stamp(o.seconds)}`, "",
    o.needs.length ? `**Not for YouTube yet: ${o.needs.length} thing${o.needs.length === 1 ? "" : "s"} missing.**` : "**Ready to upload.**", "",
    `Title: ${title ?? "not picked yet"}`, `Thumbnail: ${pk?.picked?.thumbnail ? `option ${pk.picked.thumbnail} (npm run package)` : "not picked yet"}`, "",
    "## Files", "", ...o.files.map((f) => `- ${f}`), "",
    ...(o.needs.length ? ["## Missing before the upload", "", ...o.needs.map((n) => `- ${n}`), ""] : []),
    ...(o.notes.length ? ["## To know", "", ...o.notes.map((n) => `- ${n}`), ""] : []),
    "## Chapters", "", ...o.chapters.map((c) => `- ${stamp(c.at)} ${c.title}`), "",
  ].join("\n");
}

/** `fps`: 30 for every film; the tests draw fewer. */
export async function master(root: string, args: string[], fps = 30): Promise<number> {
  try {
    const rest = [...args];
    const flag = (name: string) => rest.includes(name) && !!rest.splice(rest.indexOf(name), 1);
    const [upload, noPicture, card] = [flag("--upload"), flag("--no-picture"), flag("--card")];
    const size = /^(\d+)x(\d+)$/.exec(option(rest, "--size") ?? (upload ? "3840x2160" : "1280x720"));
    const workers = Number(option(rest, "--workers") ?? Math.max(1, Math.min(4, cpus().length)));
    const [id, ...more] = rest;
    if (!id || more.length || !size || !(workers >= 1)) throw new Error("Usage: master EPISODE [--upload] [--no-picture] [--card] [--workers N] [--size WxH]");
    const [w, h] = [Number(size[1]), Number(size[2])];
    if (upload && (noPicture || h < 2160)) throw new Error("--upload makes the whole film in 4K: leave out --no-picture and a smaller --size");
    const p = new Project(root);
    const e = p.read<Episode>("episodes", id);
    if (!e) throw new Error(`There is no episode called "${id}".`);
    const script = e.script && p.read<Script>("scripts", e.script);
    if (!e.script || !script) throw new Error(`Episode "${id}" has no script yet.`);

    // One clock for picture, sound and words: the script's, with the cards put in.
    const cut = scriptCut(root, e.script);
    const parts = partStarts(root, id, e, e.script, cut.ids[0]!);
    const all = p.ids("episodes").map((x) => p.read<EpisodeLike>("episodes", x)!);
    const placed = placeCards(cardsOf({ parts: [], ...e } as EpisodeLike, nextEpisode(e as unknown as EpisodeLike, all), readWorld(root).steps), parts, cut.seconds);
    const jobs = masterJobs(cut.shots, placed, fps, fps * 10);
    const scenes = Object.fromEntries(cut.ids.map((s, i) => [s, cut.scenes[i]!]));
    const stages = new Set([...cut.scenes.map((s) => s.stage), ...placed.map((x) => x.card.stage)]);
    if (!noPicture) {
      canDraw(root, cut.ids, cut.scenes, jobs.filter((j): j is Chunk => "scene" in j), fps);
      for (const s of stages) needsStage(root, s);
    }
    const m = mix(root, e.script, { gaps: placed });
    const chapters = chaptersOf(parts, placed);
    const needs = uploadNeeds(p, id, e, scenes, m);
    const print = (title: string, xs: string[]) => xs.length && console.log(`${title}\n${xs.map((x) => `  - ${x}`).join("\n")}`);
    if (upload && needs.length) {
      print(`No upload file: ${needs.length} missing. A review cut works at any time: npm run master -- ${id}`, needs);
      return 1;
    }

    const name = upload ? id : `${id}-draft`;
    const out = join(root, "renders", "master", name);
    mkdirSync(out, { recursive: true });
    const film = join(out, `${name}.mp4`);
    // An older film never stays beside newer words.
    rmSync(film, { force: true });
    writeFileSync(join(out, "mix.wav"), wav(m.samples, m.report.rate));
    let report = m.report;
    const files = [`untertitel.de.srt: the German subtitles`, `beschreibung.txt: the description with chapters and credits`, `mix.md: the sound, measured`];
    const texts = new Map(script.beats.map((b) => [b.id, b.text ?? ""]));
    const textOf = (beat: string) => {
      // A beat with a pace of its own is spoken sentence by sentence: BEAT.1, BEAT.2 (src/sound/plan.ts).
      const [, of, n] = /^(.+)\.(\d+)$/.exec(beat) ?? [];
      return texts.get(beat) ?? sentencesOf(texts.get(of ?? "") ?? "")[Number(n) - 1] ?? "";
    };
    writeFileSync(join(out, "untertitel.de.srt"), srt(subtitles(heard(report.sentences, textOf))));
    const words = description({ question: e.question, sources: sourcesLine(e), chapters, credits: creditsOf(root, new Set(soundsIn(m)), json<{ voice?: string }>(root, "content", "voice", `${e.script}.json`)?.voice, stages) });
    writeFileSync(join(out, "beschreibung.txt"), words);
    const untold = parts.filter((x) => x.at === null);
    const notes = [
      ...chapterProblems(chapters, report.seconds),
      ...(words.length > DESCRIPTION_MAX ? [`the description has ${words.length} characters; YouTube allows ${DESCRIPTION_MAX}`] : []),
      ...(untold.length ? [`parts without a chapter, because the script does not tell them or content/music/${e.script}.json does not say where they start: ${untold.map((x) => x.id).join(", ")}`] : []),
    ];
    if (!noPicture) {
      const site = sceneSite(root, "/web/film.ts");
      needsThree(site);
      const silent = join(out, "silent.mp4"), part = join(out, "part.mp4");
      const r = await renderJobs(root, site, jobs, silent, { w, h, fps, workers, chunk: fps * 10, card, mark: upload ? undefined : "DRAFT" });
      execFileSync("ffmpeg", muxArgs(silent, join(out, "mix.wav"), part));
      rmSync(silent);
      report = measureEncoded(report, part, `${name}.mp4`);
      if (upload && !report.ok) throw new Error(`The sound is out of range once encoded, so there is no upload file (${part}): ${report.findings.map((f) => f.what).join("; ")}`);
      renameSync(part, film);
      files.unshift(`${name}.mp4: ${w}x${h}, ${fps} pictures a second, H.264 with AAC${upload ? "" : ", DRAFT on every picture"}; drawn in ${Math.round(r.wall / 60)} min by ${r.drawnBy}`);
    }
    rmSync(join(out, "mix.wav"));
    writeFileSync(join(out, "mix.md"), reportText(report));
    writeFileSync(join(out, "check.md"), sheet(id, e, { files, needs, notes, chapters, seconds: report.seconds }));
    console.log(`${out.slice(root.length + 1)}/  ${stamp(report.seconds)}, ${placed.length} cards, ${chapters.length} chapters, ${report.loudness.integrated} LUFS`);
    print("Files (and check.md, this list):", files);
    print(`Not for YouTube yet, ${needs.length} missing:`, needs);
    print("To know:", notes);
    return 0;
  } catch (e) {
    console.error((e as Error).message);
    return 1;
  }
}
