/**
 * The painted map saved on disk (#371), so that the editor opens a scene without painting its stage again:
 *
 *   GET  /painted?stage=ID               {key, files}: the key saved maps must have now, and what is saved under it
 *   GET  /painted/STAGE/KEY/FILE         one saved file
 *   POST /painted/STAGE/KEY/FILE         saves one, written by the editor's workers (src/web/paint-worker.ts)
 *
 * The key is a hash of the stage's built files and the code that paints them, so a saved map lapses when either
 * changes. Files lie in data/cache/painted/ (outside git, safe to delete). Stills and films never read them.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { join } from "node:path";
import { body } from "../map/stills.ts";

/** The code a painted sheet or tile follows from. */
const CODE = ["painted.ts", "ground-shapes.ts", "land.ts", "theme.ts", "ground.ts", "paint-worker.ts"];
const known = new Map<string, { stamp: string; key: string }>();

/** What a saved map of the stage must have been painted from; null when the stage is not built. */
export function paintedKey(root: string, code: string, stage: string): string | null {
  const dir = join(root, "data", "cache", "map", stage);
  const files = [...["stage.json", "relief.bin", "rivers.json"].map((f) => join(dir, f)), ...CODE.map((f) => join(code, "src", "web", f))];
  if (!files.every((f) => existsSync(f))) return null;
  const stamp = files.map((f) => ((s) => `${s.size}:${s.mtimeMs}`)(statSync(f))).join();
  const at = `${dir} ${code}`;
  const old = known.get(at);
  if (old?.stamp === stamp) return old.key;
  const h = createHash("sha256");
  for (const f of files) h.update(createHash("sha256").update(readFileSync(f)).digest());
  const key = h.digest("hex").slice(0, 16);
  known.set(at, { stamp, key });
  return key;
}

/** Leaves the stage's current maps and the last ones before them (another branch's, say); older ones go. */
function prune(dir: string, key: string): void {
  const old = readdirSync(dir).filter((d) => d !== key && /^[0-9a-f]{16}$/.test(d)).sort((a, b) => statSync(join(dir, b)).mtimeMs - statSync(join(dir, a)).mtimeMs);
  for (const d of old.slice(1)) rmSync(join(dir, d), { recursive: true, force: true });
}

/** Answers a /painted request; false when the address is not one of these. */
export async function paintedRoute(root: string, code: string, url: URL, req: IncomingMessage, res: ServerResponse): Promise<boolean> {
  if (url.pathname !== "/painted" && !url.pathname.startsWith("/painted/")) return false;
  const answer = (status: number, value: unknown) => {
    res.statusCode = status;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify(value));
    return true;
  };
  const m = /^\/painted\/([\w-]+)\/([0-9a-f]{16})\/([\w-]+\.(?:png|json))$/.exec(url.pathname);
  const stage = m ? m[1]! : (url.searchParams.get("stage") ?? "");
  const key = /^[\w-]+$/.test(stage) ? paintedKey(root, code, stage) : null;
  if (!key) return answer(404, { refused: `no built stage "${stage}"` });
  const home = join(root, "data", "cache", "painted", stage);
  if (!m) return req.method === "GET" && url.pathname === "/painted" ? answer(200, { key, files: existsSync(join(home, key)) ? readdirSync(join(home, key)).filter((f) => /\.(png|json)$/.test(f)) : [] }) : answer(404, { refused: "no such address" });
  // A page painted with other code or another build of the stage may not write into today's maps.
  if (m[2] !== key) return answer(409, { refused: "the stage or the painting code changed" });
  const file = join(home, key, m[3]!);
  if (req.method === "POST") {
    const data = await body(req);
    if (!existsSync(join(home, key))) {
      mkdirSync(join(home, key), { recursive: true });
      prune(home, key);
    }
    // Whole or not at all: a page closed mid-write leaves no half picture.
    writeFileSync(`${file}.part`, data);
    renameSync(`${file}.part`, file);
    return answer(200, {});
  }
  if (req.method !== "GET" || !existsSync(file)) return answer(req.method === "GET" ? 404 : 405, { refused: m[3] });
  res.setHeader("Content-Type", file.endsWith(".png") ? "image/png" : "application/json");
  res.end(readFileSync(file));
  return true;
}
