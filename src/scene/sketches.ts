/**
 * The pictures of a storyboard, for every series: `npm run storyboard -- draw SCRIPT [BEAT…]`
 * (docs/features/storyboard-and-elements/README.md#the-pictures). A sketch is an ordinary scene file in content/sketches/,
 * drawn by the film's own renderer, so a card always has the look that the film has today. A storyboard has a sketch per
 * map or view, as many as it needs; together they show its beats.
 */
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { availableParallelism, tmpdir } from "node:os";
import { join } from "node:path";
import { drawInChrome } from "../map/stills.ts";
import type { Brief } from "./brief.ts";
import { loadScene, needsThree, sceneSite, troopsQuery } from "./command.ts";
import { type Scene, type SceneFile, type Script, timeOf, TROOPS } from "./model.ts";
import { placementProblems } from "./stand-check.ts";

/** A sketch is a scene file and may say which moments it draws. */
export interface SketchFile extends SceneFile {
  /** Times as a scene writes them ("beat", "beat +4", "beat.end -1"), in place of one picture for each beat the camera names. */
  pictures?: string[];
}
export interface Picture {
  sketch: string;
  beat: string;
  t: number;
  /** The card's file without its ending: the beat, `BEAT-2` for its second picture. */
  name: string;
}

/** How far into its beat a card's picture is taken: what happens in it has happened by then, and nothing has left yet. */
export const INTO = 0.7;

/** The beat a time of a scene names; none for plain seconds. */
const beatOf = (when: string | number) => /^\s*([\w-]+?)(\.end)?\s*([+-]\s*[\d.]+)?\s*$/.exec(String(when))?.[1];

/** The moments a sketch draws, in its order: its `pictures`, or one for each beat named in `at` of its camera. */
export function picturesOf(id: string, s: Scene): Omit<Picture, "name">[] {
  const asked = (s.file as unknown as SketchFile).pictures;
  const known = (when: string | number) => s.beats.find((b) => b.id === beatOf(when));
  const ms = (t: number) => Math.round(t * 1000) / 1000;
  if (asked)
    return asked.map((when) => {
      const b = known(when);
      if (!b) throw new Error(`sketch ${id}: the picture "${when}" names no beat of the script`);
      const t = when.trim() === b.id ? b.start + INTO * (b.end - b.start) : timeOf(when, s.beats);
      if (t < b.start || t > b.end) throw new Error(`sketch ${id}: the picture "${when}" lies outside its beat`);
      return { sketch: id, beat: b.id, t: ms(t) };
    });
  const beats = new Set(s.file.camera.flatMap((k) => known(k.at) ?? []));
  return [...beats].map((b) => ({ sketch: id, beat: b.id, t: ms(b.start + INTO * (b.end - b.start)) }));
}

/** Every picture of a storyboard with the name of its card's file. A card has room for two. */
export function named(pictures: Omit<Picture, "name">[]): Picture[] {
  const seen = new Map<string, string[]>();
  return pictures.map((p) => {
    const before = seen.get(p.beat) ?? [];
    seen.set(p.beat, [...before, p.sketch]);
    if (before.length > 1) throw new Error(`beat ${p.beat} has more than two pictures (sketches ${[...new Set([...before, p.sketch])].join(", ")}); a card shows two`);
    return { ...p, name: before.length ? `${p.beat}-2` : p.beat };
  });
}

/** The sketches of a script, by name. */
export function sketchesOf(root: string, script: string): string[] {
  const dir = join(root, "content", "sketches");
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => f.endsWith(".json")).sort().filter((f) => (JSON.parse(readFileSync(join(dir, f), "utf8")) as SketchFile).script === script).map((f) => f.slice(0, -5));
}

/** Draws one sketch at these seconds: the file of each second. */
async function drawSketch(root: string, id: string, times: number[], out: string, troops?: string): Promise<Map<number, string>> {
  const site = sceneSite(root, "/web/render.ts");
  // The page asks for a scene; it gets the sketch.
  site.files = { ...site.files, [`/content/scenes/${id}.json`]: join(root, "content", "sketches", `${id}.json`) };
  needsThree(site);
  const lines = await drawInChrome(site, out, `scene=${encodeURIComponent(id)}&t=${times.join(",")}&w=1280&h=720&as=jpg${troopsQuery(troops)}`);
  return new Map(times.map((t, i) => [t, join(out, lines[i]!.split(" ")[0]!)]));
}

function option(args: string[], name: string): string | undefined {
  const i = args.indexOf(name);
  if (i < 0) return undefined;
  const [, v] = args.splice(i, 2);
  if (!v || v.startsWith("--")) throw new Error(`${name} needs a value`);
  return v;
}

/** `draw SCRIPT [BEAT…] [--version N] [--troops blocks|men]`: into renders/boards/SCRIPT/vN/, where the episode pages look. */
export async function drawStoryboard(root: string, given: string[]): Promise<number> {
  const tmp = mkdtempSync(join(tmpdir(), "studio-sketch-"));
  try {
    const args = [...given];
    const [asked, troops] = [option(args, "--version"), option(args, "--troops")];
    if (asked && !/^[1-9]\d*$/.test(asked)) throw new Error("--version takes a whole number, e.g. 2");
    if (troops && !(TROOPS as readonly string[]).includes(troops)) throw new Error(`--troops takes one of: ${TROOPS.join(", ")}`);
    const [script, ...only] = args;
    if (!script) throw new Error("draw SCRIPT [BEAT…] [--version N] [--troops blocks|men]");
    const file = join(root, "content", "scripts", `${script}.json`);
    if (!existsSync(file)) throw new Error(`no script content/scripts/${script}.json`);
    const ids = sketchesOf(root, script);
    if (!ids.length) throw new Error(`no sketch in content/sketches/ is of the script ${script}. A sketch is a scene file: docs/features/storyboard-and-elements/README.md, "The pictures"`);
    const beats = (JSON.parse(readFileSync(file, "utf8")) as Script).beats.map((b) => b.id);
    for (const b of only) if (!beats.includes(b)) throw new Error(`the script ${script} has no beat "${b}"`);
    const scenes = new Map(ids.map((id) => [id, loadScene(root, id, "sketches")]));
    for (const s of scenes.values()) if (!existsSync(join(root, "data", "cache", "map", s.file.stage, "stage.json"))) throw new Error(`stage ${s.file.stage} is not built. Run: npm run map -- build ${s.file.stage}`);
    const all = named(ids.flatMap((id) => picturesOf(id, scenes.get(id)!)));
    const pictures = only.length ? all.filter((p) => only.includes(p.beat)) : all;
    const briefFile = join(root, "content", "briefs", `${script}.json`);
    const version = asked ? Number(asked) : existsSync(briefFile) ? (JSON.parse(readFileSync(briefFile, "utf8")) as Brief).version : 1;
    const out = join(root, "renders", "boards", script, `v${version}`);
    mkdirSync(out, { recursive: true });
    // A few pictures to a browser, a few browsers at a time: a picture takes some seconds without a graphics card.
    const jobs = ids.flatMap((id) => {
      const mine = pictures.filter((p) => p.sketch === id);
      return Array.from({ length: Math.ceil(mine.length / 5) }, (_, i) => mine.slice(i * 5, i * 5 + 5));
    });
    const work = async () => {
      for (let job = jobs.shift(); job; job = jobs.shift()) {
        const dir = mkdtempSync(join(tmp, "p-"));
        const files = await drawSketch(root, job[0]!.sketch, [...new Set(job.map((p) => p.t))], dir, troops);
        for (const p of job) {
          // The pages take a .jpg before a .png, so an older .png of the card cannot win.
          copyFileSync(files.get(p.t)!, join(out, `${p.name}.jpg`));
          console.log(`renders/boards/${script}/v${version}/${p.name}.jpg  (${p.sketch}, ${p.t} s)`);
        }
      }
    };
    await Promise.all(Array.from({ length: Math.min(3, Math.max(1, availableParallelism() - 1)) }, work));
    // A sketch places troops roughly: what the film would be refused for is said, and the scene has to repair it.
    for (const [id, s] of scenes) {
      const times = pictures.filter((p) => p.sketch === id).map((p) => p.t);
      for (const p of times.length ? placementProblems(root, s, times).problems : []) console.log(`note ${id}: ${p}`);
    }
    const without = beats.filter((b) => !all.some((p) => p.beat === b));
    console.log(`${pictures.length} pictures of ${script}, version ${version}. ${without.length ? `No sketch shows: ${without.join(", ")}` : "Every beat has one."}`);
    return 0;
  } catch (e) {
    console.error((e as Error).message);
    return 1;
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}
