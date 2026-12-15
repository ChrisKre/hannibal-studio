/**
 * `npm run studio [-- --no-open] [--look fresco | --light day|evening|golden]`
 *                       the editor on a free port: the scenes in content/scenes/, and each one with play, a time slider,
 *                       its beats, pan and zoom, and stills drawn by headless Chrome exactly as `npm run scene -- stills`
 *
 * Slice 1 of the scene editor (docs/design/scene-editor.md, story E1, #247). It grows out of the preview page: the scene
 * page is the preview's, served for any scene on any built stage. Nothing here writes content; editing comes with the
 * operations layer (src/studio/ops.ts, #297) and sessions (#248).
 */
import { spawn } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { join } from "node:path";
import { serveSite } from "../map/stills.ts";
import { COUNTERS, FILM_LOOK, LIGHTS, loadScene, type LookArgs, lookArgs, lookQuery, sceneSite, sceneStills } from "../scene/command.ts";
import type { SceneFile } from "../scene/model.ts";

/** One line of the scene list: what the scene is, and whether it can be shown now (and if not, why). */
export interface SceneEntry {
  id: string;
  title: string;
  stage: string;
  script: string;
  seconds: number | null;
  beats: number | null;
  /** Why the scene cannot be opened, as the command line would say it; null when it can. */
  problem: string | null;
}

export function sceneList(root: string): SceneEntry[] {
  const dir = join(root, "content", "scenes");
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((f) => {
      const id = f.slice(0, -5);
      let file: Partial<SceneFile> = {};
      try {
        file = JSON.parse(readFileSync(join(dir, f), "utf8")) as SceneFile;
        const s = loadScene(root, id);
        const built = existsSync(join(root, "data", "cache", "map", s.file.stage, "stage.json"));
        return { id, title: s.file.title, stage: s.file.stage, script: s.file.script, seconds: s.seconds, beats: s.beats.length, problem: built ? null : `stage ${s.file.stage} is not built. Run: npm run map -- build ${s.file.stage}` };
      } catch (e) {
        return { id, title: file.title ?? id, stage: file.stage ?? "?", script: file.script ?? "?", seconds: null, beats: null, problem: (e as Error).message };
      }
    });
}

/** The look a still is asked for in: what the page shows. Anything the page does not know is fresco. */
function stillLook(q: URLSearchParams): LookArgs {
  if (q.get("look") !== "painted") return {};
  const [light, counters] = [q.get("light"), q.get("counters")];
  return { look: "painted", ...(light && LIGHTS.includes(light) ? { light } : {}), ...(counters && COUNTERS.includes(counters) ? { counters } : {}) };
}

/** Starts the editor's server on a free port of 127.0.0.1. `code` holds src/ (tests serve invented content with the real code). */
export async function startStudio(root: string, opts: { look?: LookArgs; code?: string } = {}): Promise<{ server: Server; url: string }> {
  const look = opts.look ?? { look: FILM_LOOK };
  const site = sceneSite(root, "none", "/web/studio.ts", opts.code ?? root);
  delete site.dirs.map;
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? "/", "http://localhost");
      if (req.method === "POST" && url.pathname === "/still") {
        // A still of this second, drawn by headless Chrome with the GPU off: the same call as `npm run scene -- stills`.
        const name = url.searchParams.get("scene") ?? "";
        const t = Number(url.searchParams.get("t"));
        if (!/^[\w-]+$/.test(name) || !existsSync(join(root, "content", "scenes", `${name}.json`))) throw new Error(`no scene "${name}"`);
        if (!Number.isFinite(t)) throw new Error("no second given");
        const written = await sceneStills(root, name, [Math.round(t * 1000) / 1000], undefined, undefined, stillLook(url.searchParams));
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify({ written: written.map((w) => `renders/scenes/${name}/${w}`) }));
        return;
      }
      if (req.method !== "GET") {
        res.statusCode = 405;
        res.end();
        return;
      }
      if (url.pathname === "/scenes.json") {
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify({ scenes: sceneList(root), look: lookQuery(look) }));
        return;
      }
      if (url.pathname === "/" && !url.search && look.look) {
        // The page draws in the look the server was started in.
        res.statusCode = 302;
        res.setHeader("Location", `/?${lookQuery(look).slice(1)}`);
        res.end();
        return;
      }
      serveSite(site, req, res);
    } catch (e) {
      res.statusCode = 500;
      res.end(String((e as Error).message ?? e));
    }
  });
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  return { server, url: `http://127.0.0.1:${(server.address() as AddressInfo).port}/` };
}

function open(url: string): void {
  const [cmd, args] = process.platform === "win32" ? ["cmd", ["/c", "start", "", url]] : process.platform === "darwin" ? ["open", [url]] : ["xdg-open", [url]];
  spawn(cmd, args as string[], { stdio: "ignore", detached: true }).unref();
}

export async function serveStudio(root: string, args: string[]): Promise<number> {
  try {
    const { look, rest } = lookArgs(args, process.env, FILM_LOOK);
    const unknown = rest.filter((a) => a !== "--no-open");
    if (unknown.length) throw new Error(`studio takes --no-open and the look options, not ${unknown.join(" ")}`);
    const { url } = await startStudio(root, { look });
    const scenes = sceneList(root);
    console.log(`Studio at ${url}\n${scenes.length} scenes, ${scenes.filter((s) => !s.problem).length} ready to open. Stop with Ctrl+C.`);
    for (const s of scenes.filter((s) => s.problem)) console.log(`  ${s.id}: ${s.problem}`);
    if (!rest.includes("--no-open") && process.env.npm_config_open !== "") open(url);
    await new Promise(() => {});
    return 0;
  } catch (e) {
    console.error((e as Error).message);
    return 1;
  }
}
