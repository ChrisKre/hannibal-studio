/**
 * `npm run scene -- stills SCENE [T…]`       stills at those seconds (or three in every beat) into renders/scenes/SCENE
 *      `--look blocks`                       in the block style (docs/style.md); the film still draws the painted look
 *      `--look fresco`                       in the old fresco look instead of the painted one (docs/style.md)
 *      `--light day|evening|golden`          a rung of the light ladder other than the theme's own
 *      `--layer woods`                       one painted layer alone, without the signs
 *      `--counters wood-worn|wood-clean`     the counter style, where the theme's own is not wanted
 *      `--signs`                             a sheet of every sign over the frame
 *      `--size 1280x720`                     a picture size other than 1920x1080
 * `npm run scene -- times SCENE`             the beats and their times
 */
import { drawnGround, groundProblems, groundSpans, STEP } from "./ground-check.ts";
import { PACE, paceProblems, paceSpans } from "./pace-check.ts";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { drawInChrome, type Site } from "../map/stills.ts";
import { type VoiceFile, voiceSeconds } from "../voice/lengths.ts";
import { beatTimes, resolve, type RouteFile, type Scene, type SceneFile, type Script, stageNamed } from "./model.ts";

/** The look a command asks for. Fresco unless `--look painted`; the page refuses what it does not know. */
export interface LookArgs {
  look?: string;
  light?: string;
  layer?: string;
  counters?: string;
  signs?: boolean;
}
export const LOOKS = ["fresco", "painted", "blocks"];
export const LIGHTS = ["day", "evening", "golden"];
export const COUNTERS = ["wood-worn", "wood-clean"];
export const LAYER_IDS = ["ground", "land", "rivers", "path", "woods", "realms", "snow", "light", "paper"];
/**
 * What npm kept for itself. Without the `--` (PowerShell drops it before npm sees it), npm takes `--look painted` as
 * an option of its own: the script gets `painted` as a bare word and `npm_config_look=true` in its environment. The
 * values of the four options do not overlap, so each bare word can be given back to its option.
 */
function swallowed(args: string[], env: Record<string, string | undefined>): string[] {
  const out = [...args];
  for (const [name, known] of [["look", LOOKS], ["light", LIGHTS], ["layer", LAYER_IDS], ["counters", COUNTERS]] as const) {
    if (env[`npm_config_${name}`] !== "true" || out.includes(`--${name}`)) continue;
    const i = out.findIndex((a) => known.includes(a));
    if (i < 0) throw new Error(`--${name} takes one of: ${known.join(", ")}`);
    out.push(`--${name}`, ...out.splice(i, 1));
  }
  if (env.npm_config_signs === "true" && !out.includes("--signs")) out.push("--signs");
  return out;
}

/** The look the film is made in (owner, 7 Dec 2026): what a scene's stills and the preview draw unless told `--look fresco`. */
export const FILM_LOOK = "painted";

/** The look the editor opens in (owner, 26 Dec 2026): blocks, and painted for a scene blocks cannot draw yet. */
export const EDITOR_LOOK = "blocks";

/** The options of a command line. `unlessSaid` is the look when no `--look` is given; without it that is fresco. */
export function lookArgs(given: string[], env: Record<string, string | undefined> = process.env, unlessSaid?: string): { look: LookArgs; rest: string[] } {
  const args = swallowed(given, env);
  const look: LookArgs = {};
  if (unlessSaid && !args.includes("--look")) look.look = unlessSaid;
  const rest: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i]!;
    if (a === "--signs") look.signs = true;
    else if (a === "--look" || a === "--light" || a === "--layer" || a === "--counters") {
      const v = args[++i];
      const known = a === "--look" ? LOOKS : a === "--light" ? LIGHTS : a === "--layer" ? LAYER_IDS : COUNTERS;
      if (!v || !known.includes(v)) throw new Error(`${a} takes one of: ${known.join(", ")}`);
      look[a.slice(2) as "look" | "light" | "layer" | "counters"] = v;
    } else rest.push(a);
  }
  if (look.look === "fresco") delete look.look;
  if (look.look === "blocks") {
    // An option of the painted look asks for it, where nobody said blocks.
    const other = (["light", "layer", "counters", "signs"] as const).find((k) => look[k]);
    if (other && args.includes("--look")) throw new Error(`--${other} goes with --look painted`);
    if (other) look.look = "painted";
  }
  if (look.light && !look.look) throw new Error("fresco has one light; --light goes with --look painted");
  if ((look.counters || look.signs) && !look.look) throw new Error("wood counters and the sign sheet belong to the painted look; --counters and --signs go with --look painted");
  if (look.layer && !look.look) throw new Error("fresco is not drawn in layers; --layer goes with --look painted");
  return { look, rest };
}
export const lookQuery = (l: LookArgs) => (l.look ? `&look=${l.look}${l.light ? `&light=${l.light}` : ""}${l.layer ? `&layer=${l.layer}` : ""}${l.counters ? `&counters=${l.counters}` : ""}${l.signs ? "&signs=1" : ""}` : "");

const read = <T>(file: string): T => JSON.parse(readFileSync(file, "utf8")) as T;

export function loadScene(root: string, name: string): Scene {
  const file = join(root, "content", "scenes", `${name}.json`);
  if (!existsSync(file)) throw new Error(`no scene content/scenes/${name}.json`);
  const scene = read<SceneFile>(file);
  const script = read<Script>(join(root, "content", "scripts", `${scene.script}.json`));
  // Named places may be the stage's marks and places: from the built stage, or else from its file (marks only, in degrees, are not read).
  const built = join(root, "data", "cache", "map", scene.stage, "stage.json");
  const named = existsSync(built) ? stageNamed(read(built)) : {};
  // Beat lengths from the narration where it exists and still matches the script (#116).
  const voiceFile = join(root, "content", "voice", `${scene.script}.json`);
  const seconds = scene.timing.voice && existsSync(voiceFile) ? voiceSeconds(script, read<VoiceFile>(voiceFile), scene.timing.pause) : {};
  if (!scene.route) return resolve(scene, script, null, seconds, named);
  const routeFile = join(root, "data", "map", `${scene.stage}.route.${scene.route.id}.json`);
  if (!existsSync(routeFile)) throw new Error(`route ${scene.route.id} is not built. Run: npm run map -- route ${scene.stage}`);
  return resolve(scene, script, read<RouteFile>(routeFile), seconds, named);
}

/** What a scene page is served from. Only reading; the content folder is the project's own.  `code` holds src/ (tests serve invented content with the real code).
 * `stages` holds every built stage, so that one server can show scenes on different stages; `map` is the scene's own. */
export function sceneSite(root: string, stage: string, entry: string, code = root): Site {
  return {
    dirs: { web: join(code, "src", "web"), scene: join(code, "src", "scene"), voice: join(code, "src", "voice"), geo: join(code, "src", "map"), map: join(root, "data", "cache", "map", stage), stages: join(root, "data", "cache", "map"), data: join(root, "data", "map"), content: join(root, "content"), three: join(code, "node_modules", "three") },
    files: { "/data/block-style.json": join(code, "data", "block-style.json") },
    entry,
  };
}

/** Refuses where the block style's drawing library is missing: a checkout that has not run `npm ci` since it was added. */
export function needsThree(site: Site): void {
  if (!existsSync(join(site.dirs.three!, "build", "three.module.js"))) throw new Error("three.js is not installed, and blocks are drawn with it. Run: npm ci");
}

/** Three moments in every beat: early, middle, late. */
export const beatStills = (s: Scene) => s.beats.flatMap((b) => [0.3, 0.65, 0.95].map((f) => Math.round((b.start + f * (b.end - b.start)) * 10) / 10));

export async function sceneStills(root: string, name: string, times: number[], size = { w: 1920, h: 1080 }, out = join(root, "renders", "scenes", name), look: LookArgs = {}): Promise<string[]> {
  const s = loadScene(root, name);
  if (!existsSync(join(root, "data", "cache", "map", s.file.stage, "stage.json"))) throw new Error(`stage ${s.file.stage} is not built. Run: npm run map -- build ${s.file.stage}`);
  const site = sceneSite(root, s.file.stage, "/web/render.ts");
  if (look.look === "blocks") needsThree(site);
  const query = `scene=${encodeURIComponent(name)}&t=${times.join(",")}&w=${size.w}&h=${size.h}${lookQuery(look)}`;
  return drawInChrome(root, site.dirs.map!, out, query, 300000, site);
}

export async function scene(root: string, args: string[]): Promise<number> {
  try {
    const { look, rest } = lookArgs(args, process.env, FILM_LOOK);
    const [sub, name, ...more] = rest;
    if (sub === "times" && name) {
      const s = loadScene(root, name);
      for (const b of s.beats) console.log(`${b.id.padEnd(10)} ${b.start.toFixed(2).padStart(6)} – ${b.end.toFixed(2).padStart(6)} s  ${String(b.words).padStart(2)} words  ${b.text}`);
      console.log(`${"".padEnd(10)} ${s.seconds.toFixed(2).padStart(15)} s in all (timing: ${s.file.timing.words_per_minute} words a minute, pause ${s.file.timing.pause} s, held ${s.file.timing.tail} s at the end)`);
      return 0;
    }
    if (sub === "pace" && name) {
      // Troops at a pace the eye can follow, every 0.1 s of what the scene shows (src/scene/pace-check.ts).
      const s = loadScene(root, name);
      const problems = paceProblems(s, paceSpans(s));
      for (const p of problems) console.log(p);
      console.log(problems.length ? `${problems.length} moves too fast` : `every visible move at most ${PACE.max} units a second, ${s.seconds.toFixed(1)} s checked every ${STEP} s`);
      return problems.length ? 1 : 0;
    }
    if (sub === "ground" && name) {
      // Ships on water, troops on land, every 0.1 s of what the scene shows (src/scene/ground-check.ts).
      const s = loadScene(root, name);
      const problems = groundProblems(s, groundSpans(s, drawnGround(root, s.file.stage)));
      for (const p of problems) console.log(p);
      console.log(problems.length ? `${problems.length} groups on the wrong ground` : `every float on water and every counter on land, ${s.seconds.toFixed(1)} s checked every ${STEP} s`);
      return problems.length ? 1 : 0;
    }
    if (sub === "stills" && name) {
      const s = loadScene(root, name);
      // `--size 1280x720` draws smaller pictures, e.g. for the storyboard on the episode page; layout stays 720 units.
      const at = more.indexOf("--size");
      const size = at >= 0 ? /^(\d+)x(\d+)$/.exec(more.splice(at, 2)[1] ?? "") : null;
      if (at >= 0 && !size) throw new Error("--size takes WIDTHxHEIGHT, e.g. 1280x720");
      const times = more.length ? more.map(Number) : beatStills(s);
      for (const line of await sceneStills(root, name, times, size ? { w: Number(size[1]), h: Number(size[2]) } : undefined, undefined, look)) console.log(`renders/scenes/${name}/${line}`);
      return 0;
    }
  } catch (e) {
    console.error((e as Error).message);
    return 1;
  }
  console.error("Usage: scene times SCENE | scene ground SCENE | scene pace SCENE | scene stills SCENE [SECONDS…] [--look blocks | --look fresco | --light day|evening|golden | --layer LAYER | --counters wood-worn|wood-clean | --signs]");
  return 1;
}

export { beatTimes };
