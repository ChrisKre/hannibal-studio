/**
 * `npm run scene -- stills SCENE [T…]`       stills at those seconds (or three in every beat) into renders/scenes/SCENE
 * `npm run scene -- times SCENE`             the beats and their times
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { drawInChrome, type Site } from "../map/stills.ts";
import { beatTimes, resolve, type RouteFile, type Scene, type SceneFile, type Script } from "./model.ts";

const read = <T>(file: string): T => JSON.parse(readFileSync(file, "utf8")) as T;

export function loadScene(root: string, name: string): Scene {
  const file = join(root, "content", "scenes", `${name}.json`);
  if (!existsSync(file)) throw new Error(`no scene content/scenes/${name}.json`);
  const scene = read<SceneFile>(file);
  const script = read<Script>(join(root, "content", "scripts", `${scene.script}.json`));
  const routeFile = join(root, "data", "map", `${scene.stage}.route.${scene.route.id}.json`);
  if (!existsSync(routeFile)) throw new Error(`route ${scene.route.id} is not built. Run: npm run map -- route ${scene.stage}`);
  return resolve(scene, script, read<RouteFile>(routeFile));
}

/** What a scene page is served from. Only reading; the content folder is the project's own.  `code` holds src/ (tests serve invented content with the real code). */
export function sceneSite(root: string, stage: string, entry: string, code = root): Site {
  return {
    dirs: { web: join(code, "src", "web"), scene: join(code, "src", "scene"), map: join(root, "data", "cache", "map", stage), data: join(root, "data", "map"), content: join(root, "content") },
    entry,
  };
}

/** Three moments in every beat: early, middle, late. */
export const beatStills = (s: Scene) => s.beats.flatMap((b) => [0.3, 0.65, 0.95].map((f) => Math.round((b.start + f * (b.end - b.start)) * 10) / 10));

export async function sceneStills(root: string, name: string, times: number[], size = { w: 1920, h: 1080 }, out = join(root, "renders", "scenes", name)): Promise<string[]> {
  const s = loadScene(root, name);
  if (!existsSync(join(root, "data", "cache", "map", s.file.stage, "stage.json"))) throw new Error(`stage ${s.file.stage} is not built. Run: npm run map -- build ${s.file.stage}`);
  const site = sceneSite(root, s.file.stage, "/web/render.ts");
  const query = `scene=${encodeURIComponent(name)}&t=${times.join(",")}&w=${size.w}&h=${size.h}`;
  return drawInChrome(root, site.dirs.map!, out, query, 300000, site);
}

export async function scene(root: string, args: string[]): Promise<number> {
  const [sub, name, ...more] = args;
  try {
    if (sub === "times" && name) {
      const s = loadScene(root, name);
      for (const b of s.beats) console.log(`${b.id.padEnd(10)} ${b.start.toFixed(2).padStart(6)} – ${b.end.toFixed(2).padStart(6)} s  ${String(b.words).padStart(2)} words  ${b.text}`);
      console.log(`${"".padEnd(10)} ${s.seconds.toFixed(2).padStart(15)} s in all (timing: ${s.file.timing.words_per_minute} words a minute, pause ${s.file.timing.pause} s, held ${s.file.timing.tail} s at the end)`);
      return 0;
    }
    if (sub === "stills" && name) {
      const s = loadScene(root, name);
      const times = more.length ? more.map(Number) : beatStills(s);
      for (const line of await sceneStills(root, name, times)) console.log(`renders/scenes/${name}/${line}`);
      return 0;
    }
  } catch (e) {
    console.error((e as Error).message);
    return 1;
  }
  console.error("Usage: scene times SCENE | scene stills SCENE [SECONDS…]");
  return 1;
}

export { beatTimes };
