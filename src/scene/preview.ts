/**
 * `npm run preview [-- SCENE] [--no-open] [--look fresco | --light day|evening|golden]`
 *                                           the preview page on a free port: the stage with pan and zoom, the scene
 *                                            with a time slider and its beats, stills through headless Chrome
 */
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { type Fact, Project } from "../check/content.ts";
import { serveSite } from "../map/stills.ts";
import { soundRoute } from "../sound/serve.ts";
import { loadScene, type LookArgs, COUNTERS, LIGHTS, lookQuery, sceneSite, sceneStills } from "./command.ts";

function open(url: string): void {
  const [cmd, args] = process.platform === "win32" ? ["cmd", ["/c", "start", "", url]] : process.platform === "darwin" ? ["open", [url]] : ["xdg-open", [url]];
  spawn(cmd, args as string[], { stdio: "ignore", detached: true }).unref();
}

/** A fact for the lens: its claim, status and rivals, and each source with its words and the passage's text. */
export function lensFact(p: Project, id: string): { id: string; claim: string; status: string; rivals: string[]; sources: { source: string; words: string; passage: string | null }[] } {
  const f = /^[\w-]+$/.test(id) ? p.read<Fact>("facts", id) : undefined;
  if (!f) return { id, claim: "(kein solcher Fakt)", status: "missing", rivals: [], sources: [] };
  return { id, claim: f.claim, status: f.status, rivals: f.disputed_by ?? [], sources: (f.sources ?? []).map((s) => ({ source: s.source, words: s.words ?? "", passage: p.passageText(s.source) ?? null })) };
}

export async function preview(root: string, name: string, opts: { open: boolean; look?: LookArgs }): Promise<number> {
  const s = loadScene(root, name);
  const site = sceneSite(root, s.file.stage, "/web/preview.ts");
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? "/", "http://localhost");
      // A still of this second, drawn by headless Chrome with the GPU off: what the film will show.
      if (req.method === "POST" && url.pathname === "/still") {
        const t = Number(url.searchParams.get("t"));
        if (!Number.isFinite(t)) throw new Error("no second given");
        // The page says which look it shows; anything else is fresco.
        const light = url.searchParams.get("light");
        const counters = url.searchParams.get("counters");
        const lit = light && LIGHTS.includes(light) ? { light } : {};
        const look: LookArgs = url.searchParams.get("look") === "blocks" ? { look: "blocks", ...lit } : url.searchParams.get("look") === "painted" ? { look: "painted", ...lit, ...(counters && COUNTERS.includes(counters) ? { counters } : {}) } : {};
        const written = await sceneStills(root, name, [Math.round(t * 1000) / 1000], undefined, undefined, look);
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify({ written: written.map((w) => `renders/scenes/${name}/${w}`) }));
        return;
      }
      // The evidence lens (#307): a fact with each passage it names and its supporting words. Read from this
      // machine's library; the page is local and the words never leave it.
      if (req.method === "GET" && url.pathname === "/lens/fact") {
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify(lensFact(new Project(root), url.searchParams.get("id") ?? "")));
        return;
      }
      // The scene's sound (#334): its plan and stems, the same the master is made from.
      if (req.method === "GET" && soundRoute(root, url, res)) return;
      if (req.method !== "GET") {
        res.statusCode = 405;
        res.end();
        return;
      }
      if (url.pathname === "/" && !url.searchParams.has("scene")) {
        res.statusCode = 302;
        res.setHeader("Location", `/?scene=${encodeURIComponent(name)}${lookQuery(opts.look ?? {})}`);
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
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/?scene=${encodeURIComponent(name)}${lookQuery(opts.look ?? {})}`;
  console.log(`Preview of ${name} (${s.seconds} s) at ${url}\nStop with Ctrl+C.`);
  if (opts.open) open(url);
  await new Promise(() => {});
  return 0;
}
