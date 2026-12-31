/**
 * `npm run scene -- stills SCENE [T…]`       stills at those seconds (or three in every beat) into renders/scenes/SCENE
 *                                            as the film draws them
 *      `--light day|evening|golden`          one rung of the light ladder all through, whatever the time track says
 *      `--signs studio|stone|book`           the signs in that style, whichever is in use (#616)
 *      `--size 1280x720`                     a picture size other than 1920x1080
 * `npm run scene -- times SCENE`             the beats and their times
 * `npm run scene -- stops SCRIPT`            where every army stops, as a table and as maps into renders/stops
 */
import style from "../../data/block-style.json" with { type: "json" };
import { campsOf } from "./camps.ts";
import { MEN, menProblems, menSpans } from "./men-check.ts";
import { shownSpans } from "./shown.ts";
import { drawnNow, drawnState, looksAt, spansText, writeDrawn } from "./drawn.ts";
import { bankTable } from "./banks.ts";
import { readStops, stopProblems, stopsContext } from "./stops.ts";
import { stopsMaps, stopsTable } from "./stops-map.ts";
import { checkGround, placementProblems } from "./stand-check.ts";
import { STEP } from "./ground-check.ts";
import { PACE, paceProblems, paceSpans } from "./pace-check.ts";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { readStage } from "../map/ground-pack.ts";
import { drawInChrome, type Site } from "../map/stills.ts";
import { readWorld, worldFacts } from "../check/world.ts";
import { type VoiceFile, voiceSeconds } from "../voice/lengths.ts";
import { beatTimes, resolve, type RouteFile, type Scene, type SceneFile, type Script, stageNamed, TROOPS } from "./model.ts";

export const LIGHTS = ["day", "evening", "golden"];

/**
 * The `--light` of a command line, and the rest of it. Without the `--` (PowerShell drops it before npm sees it) npm takes
 * `--light day` as an option of its own: the script gets `day` as a bare word and `npm_config_light=true` in its environment.
 */
export function lightArg(given: string[], env: Record<string, string | undefined> = process.env): { light?: string; rest: string[] } {
  const rest = [...given];
  // The painted and fresco looks went on 26 Dec 2026 (#458); an old command line hears it instead of getting another picture.
  if (["look", "layer", "counters"].some((k) => rest.includes(`--${k}`) || env[`npm_config_${k}`] !== undefined)) throw new Error("there is one look, the block style: --look, --layer and --counters are gone");
  const i = rest.indexOf("--light");
  if (i < 0 && env.npm_config_light !== "true") return { rest };
  const at = i < 0 ? rest.findIndex((a) => LIGHTS.includes(a)) : i + 1;
  const light = rest[at];
  if (!light || !LIGHTS.includes(light)) throw new Error(`--light takes one of: ${LIGHTS.join(", ")}`);
  rest.splice(i < 0 ? at : i, i < 0 ? 1 : 2);
  return { light, rest };
}
/** Troops in one look all through (#551); the scene file stays as it is. */
export const troopsQuery = (troops?: string | null) => (troops && (TROOPS as readonly string[]).includes(troops) ? `&troops=${troops}` : "");
/** Signs in one style (#616): the names stand under `signs.styles` in data/block-style.json. */
export const SIGN_STYLES = Object.keys(style.signs.styles);
export const signsQuery = (signs?: string | null) => (signs && SIGN_STYLES.includes(signs) ? `&signs=${signs}` : "");
/** Takes `--signs NAME` out of a command line; where npm took the `--signs` for itself, the name is a bare word. */
export function signsArg(rest: string[], env: Record<string, string | undefined> = process.env): string | undefined {
  const i = rest.indexOf("--signs");
  if (i < 0 && env.npm_config_signs !== "true") return undefined;
  const at = i < 0 ? rest.findIndex((a) => SIGN_STYLES.includes(a)) : i + 1;
  const signs = rest[at];
  if (!signs || !SIGN_STYLES.includes(signs)) throw new Error(`--signs takes one of: ${SIGN_STYLES.join(", ")}`);
  rest.splice(i < 0 ? at : i, i < 0 ? 1 : 2);
  return signs;
}
export const lightQuery = (light?: string | null) => (light && LIGHTS.includes(light) ? `&light=${light}` : "");

const read = <T>(file: string): T => JSON.parse(readFileSync(file, "utf8")) as T;

/** `folder`: `sketches` for a scene of a storyboard (src/scene/sketches.ts). */
export function loadScene(root: string, name: string, folder: "scenes" | "sketches" = "scenes"): Scene {
  const file = join(root, "content", folder, `${name}.json`);
  if (!existsSync(file)) throw new Error(`no scene content/${folder}/${name}.json`);
  const scene = read<SceneFile>(file);
  const script = read<Script>(join(root, "content", "scripts", `${scene.script}.json`));
  // Named places may be the stage's marks and places: from the built stage, or else from its small map in git.
  const stage = readStage(root, scene.stage);
  const named = stage ? stageNamed(stage) : {};
  // Beat lengths from the narration where it exists and still matches the script (#116).
  const voiceFile = join(root, "content", "voice", `${scene.script}.json`);
  const seconds = scene.timing.voice && existsSync(voiceFile) ? voiceSeconds(script, read<VoiceFile>(voiceFile), scene.timing.pause) : {};
  if (!scene.route) return resolve(scene, script, null, seconds, named);
  const routeFile = join(root, "data", "map", `${scene.stage}.route.${scene.route.id}.json`);
  if (!existsSync(routeFile)) throw new Error(`route ${scene.route.id} is not built. Run: npm run map -- route ${scene.stage}`);
  return resolve(scene, script, read<RouteFile>(routeFile), seconds, named);
}

/**
 * What the pages are served from. Only reading; the content folder is the project's own. `code` holds src/; a series
 * with a folder of its own, or a test, has its content elsewhere. `stages` holds every built stage, so that one page can show scenes on several.
 */
export function sceneSite(root: string, entry: string, code = join(import.meta.dirname, "..", "..")): Site {
  // The settings of the series, where its folder has its own.
  const settings = (f: string) => [root, code].map((d) => join(d, "data", f)).find((f) => existsSync(f)) ?? join(code, "data", f);
  return {
    dirs: { web: join(code, "src", "web"), scene: join(code, "src", "scene"), kits: join(code, "src", "kits"), voice: join(code, "src", "voice"), geo: join(code, "src", "map"), stages: join(root, "data", "cache", "map"), data: join(root, "data", "map"), content: join(root, "content"), three: join(code, "node_modules", "three"), portraits: join(code, "data", "portraits") },
    files: Object.fromEntries([...["block-style.json", "battle-tempo.json"].map((f) => [`/data/${f}`, join(code, "data", f)]), ...["series.json", "city-plans.json", "growth.json"].map((f) => [`/data/${f}`, settings(f)])]),
    // Who held what, from the events as they are now (#522).
    made: { "/world.json": () => readWorld(root), "/facts.json": () => worldFacts(root) },
    entry,
  };
}

/** Refuses where the drawing library is missing: a checkout that has not run `npm ci` since it was added. */
export function needsThree(site: Site): void {
  if (!existsSync(join(site.dirs.three!, "build", "three.module.js"))) throw new Error("three.js is not installed, and the studio draws with it. Run: npm ci");
}

/** Draws nothing where somebody stands wrong (#631), in a film, a still or a trial: it is repaired first, or the scene says why. */
export function needsRoom(root: string, name: string, s: Scene, seconds: readonly number[]): void {
  if (!placementProblems(root, s, seconds).problems.length) return;
  // A single second cannot tell a man who passes a ditch from one who stands in it: the whole scene decides, by the rule of the check.
  const { problems } = placementProblems(root, s);
  if (problems.length) throw new Error(`scene ${name} is not drawn, somebody stands where nobody can stand: ${problems.join("; ")}`);
}

/** Three moments in every beat: early, middle, late. */
export const beatStills = (s: Scene) => s.beats.flatMap((b) => [0.3, 0.65, 0.95].map((f) => Math.round((b.start + f * (b.end - b.start)) * 10) / 10));

export async function sceneStills(root: string, name: string, times: number[], size = { w: 1920, h: 1080 }, out = join(root, "renders", "scenes", name), light?: string, troops?: string, signs?: string): Promise<string[]> {
  const s = loadScene(root, name);
  if (!existsSync(join(root, "data", "cache", "map", s.file.stage, "stage.json"))) throw new Error(`stage ${s.file.stage} is not built. Run: npm run map -- build ${s.file.stage}`);
  const site = sceneSite(root, "/web/render.ts");
  needsThree(site);
  needsRoom(root, name, s, times);
  const query = `scene=${encodeURIComponent(name)}&t=${times.join(",")}&w=${size.w}&h=${size.h}${lightQuery(light)}${troopsQuery(troops)}${signsQuery(signs)}`;
  return drawInChrome(site, out, query);
}

export async function scene(root: string, args: string[]): Promise<number> {
  try {
    const { light, rest } = lightArg(args);
    const signs = signsArg(rest);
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
      // Ships on water, troops on land and with room of their own, over all the scene shows (ground-check.ts, stand-check.ts).
      const s = loadScene(root, name);
      const { problems, notes } = placementProblems(root, s);
      for (const p of [...problems, ...notes.map((n) => `note: ${n}`)]) console.log(p);
      console.log(problems.length ? `${problems.length} groups stand wrong` : `everyone stands where they can stand, ${s.seconds.toFixed(1)} s checked`);
      return problems.length ? 1 : 0;
    }
    if (sub === "banks" && name) {
      // Who stands on which bank of which river, from when on and by what: to be read against the script and its facts (banks.ts).
      const s = loadScene(root, name);
      for (const r of s.file.rivers ?? []) if (r.either) console.log(`${r.name}: no bank is said. ${r.either}`);
      const lines = bankTable(s);
      for (const l of lines) console.log(l);
      if (!lines.length) console.log("this scene says of nobody on which bank of a river he stands");
      return 0;
    }
    if (sub === "stops" && name) {
      // Where every army stops, on what ground and by what, and what the film before handed over (stops.ts): a table and the maps for the owner.
      const f = readStops(root, name);
      if (!f) throw new Error(`no stops content/stops/${name}.json`);
      const fact = (id: string) => existsSync(join(root, "content", "facts", `${id}.json`));
      const c = stopsContext(root, f.stage, { world: readWorld(root), fact, scene: (id, folder) => loadScene(root, id, folder) });
      for (const l of stopsTable(f, c)) console.log(l);
      const entity = (id: string) => {
        const file = join(root, "content", "entities", `${id}.json`);
        return existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as { name: string }).name : id;
      };
      const out = join(root, "renders", "stops");
      mkdirSync(out, { recursive: true });
      for (const m of stopsMaps(f, c, entity)) {
        writeFileSync(join(out, `${name}-${m.of}.svg`), m.svg);
        console.log(`renders/stops/${name}-${m.of}.svg`);
      }
      const problems = stopProblems(f, c);
      for (const p of problems) console.log(`! ${p}`);
      console.log(problems.length ? `${problems.length} problems` : `${f.stops.length} stops, all in order`);
      return problems.length ? 1 : 0;
    }
    if (sub === "camps" && name) {
      // Which halts could be camps, by the script's list of stops (camps.ts); the last line is a batch for the studio.
      const s = loadScene(root, name);
      const claim = (id: string) => ((file) => (existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as { claim: string }).claim : ""))(join(root, "content", "facts", `${id}.json`));
      const list = campsOf(name, s, readStops(root, s.file.script), (id) => /palisade|entrench|rampart|fortif/i.test(claim(id)));
      for (const q of list) console.log(`${q.from.toFixed(1)}–${q.to.toFixed(1)} s  ${q.group}: ${q.entry ? `camp, ${q.entry.built ? "stands already" : "is built"}, ${q.entry.palisade ? "with" : "without"} a palisade` : q.why}`);
      const ops = list.flatMap((q) => (q.entry ? [{ op: "add", scene: name, target: "halts", value: q.entry }] : []));
      if (ops.length) console.log(JSON.stringify({ note: "Camps from the list of stops", ops }));
      return 0;
    }
    if (sub === "changed") {
      // Which finished scenes the code draws differently than when they were last looked at (drawn.ts).
      const dir = join(root, "data", "drawn");
      const names = name ? [name] : existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5)) : [];
      let n = 0;
      for (const id of names) {
        const { state, spans } = drawnState(root, id, loadScene(root, id));
        if (state === "none") console.log(`${id}: no record yet; npm run scene -- seen ${id} makes one`);
        else if (state === "same") console.log(`${id}: draws what it drew`);
        else n++, console.log(`${id}: ${state === "rewritten" ? "the scene itself was changed; drawn differently" : "the code draws it differently"} at ${spansText(spans) || "no second"}. Look at it again: npm run scene -- seen ${id}`);
      }
      return n ? 1 : 0;
    }
    if (sub === "seen" && name) {
      // The changed seconds are measured and drawn, then the record is written: whoever runs this looks at the stills.
      const s = loadScene(root, name);
      const { state, spans, now } = drawnState(root, name, s);
      if (state === "same") return console.log(`${name}: draws what it drew, nothing to look at`), 0;
      const problems = [...placementProblems(root, s).problems, ...menProblems(s, menSpans(s, checkGround(root, s.file.stage).on))];
      for (const p of problems) console.log(p);
      if (problems.length) return console.error(`${name}: ${problems.length} faults; nothing is written down until they are repaired`), 1;
      const times = looksAt(state === "none" ? shownSpans(s).map(([a, b]) => [Math.ceil(a), Math.floor(b)] as [number, number]) : spans);
      // `--film`: the new film or clip has been looked through instead. A few stills at a time, so that a slow computer gets through.
      const film = more.includes("--film");
      for (let i = 0; !film && i < times.length; i += 6) for (const line of await sceneStills(root, name, times.slice(i, i + 6), { w: 1280, h: 720 })) console.log(`renders/scenes/${name}/${line}`);
      writeDrawn(root, name, now ?? drawnNow(root, s));
      console.log(`${film ? "Seen in the film" : `${times.length} stills: look at each of them`}${state === "none" ? "" : ` (changed: ${spansText(spans) || "nothing that is drawn"})`}. The record data/drawn/${name}.json goes into the same pull request, with a before and after for the owner.`);
      return 0;
    }
    if (sub === "men" && name) {
      // Man by man, as they are drawn: jumps, men on the water or in one another, whirling, feet that slide (men-check.ts).
      const s = loadScene(root, name);
      const [from, to] = more.map(Number);
      const spans = shownSpans(s).map(([a, b]) => [Math.max(a, from ?? a), Math.min(b, to ?? b)] as const).filter(([a, b]) => b > a);
      const problems = menProblems(s, menSpans(s, checkGround(root, s.file.stage).on, spans));
      for (const p of problems) console.log(p);
      console.log(problems.length ? `${problems.length} faults of single men` : `every man goes soundly, ${spans.reduce((n, [a, b]) => n + b - a, 0).toFixed(1)} s checked every ${MEN.look} s`);
      return problems.length ? 1 : 0;
    }
    if (sub === "stills" && name) {
      const s = loadScene(root, name);
      // `--size 1280x720` draws smaller pictures, e.g. for the storyboard on the episode page; layout stays 720 units.
      const at = more.indexOf("--size");
      const size = at >= 0 ? /^(\d+)x(\d+)$/.exec(more.splice(at, 2)[1] ?? "") : null;
      if (at >= 0 && !size) throw new Error("--size takes WIDTHxHEIGHT, e.g. 1280x720");
      const times = more.length ? more.map(Number) : beatStills(s);
      for (const line of await sceneStills(root, name, times, size ? { w: Number(size[1]), h: Number(size[2]) } : undefined, undefined, light, undefined, signs)) console.log(`renders/scenes/${name}/${line}`);
      return 0;
    }
  } catch (e) {
    console.error((e as Error).message);
    return 1;
  }
  console.error("Usage: scene times SCENE | scene ground SCENE | scene banks SCENE | scene stops SCRIPT | scene camps SCENE | scene pace SCENE | scene men SCENE [FROM TO] | scene changed [SCENE] | scene seen SCENE [--film] | scene stills SCENE [SECONDS…] [--light day|evening|golden] [--signs STYLE] [--size WxH]");
  return 1;
}

export { beatTimes };
