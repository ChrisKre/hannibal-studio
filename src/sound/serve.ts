/**
 * The sound of a scene for the preview and the editor (#334), served from the same plan and stems as the master:
 *
 *   GET /sound/plan?scene=ID[&take=T]               the plan: clips, take, placeholders, and the takes to pick from
 *   GET /sound/stem?scene=ID&track=voice|sound|music[&take=T]   one stem as 16-bit WAV
 *
 * Stems are rendered once per plan and kept while the plan stays the same (a scene edited in the editor makes a new plan).
 */
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import type { ServerResponse } from "node:http";
import { join } from "node:path";
import { musicTakes, type SoundPlan, soundPlan, type Track, TRACKS } from "./plan.ts";
import { renderStems, type Stems, wav } from "./render.ts";

const kept = new Map<string, Stems>();

/** The stems of a plan, rendered once while the plan stays the same. */
export function stemsOf(root: string, plan: SoundPlan): Stems {
  const key = createHash("sha256").update(root).update(JSON.stringify(plan)).digest("hex");
  let s = kept.get(key);
  if (!s) {
    s = renderStems(root, plan);
    kept.set(key, s);
    // A few scenes and takes at once; the oldest goes first.
    while (kept.size > 6) kept.delete(kept.keys().next().value!);
  }
  return s;
}

/** Answers a /sound/ request; false when the address is not one of these. */
export function soundRoute(root: string, url: URL, res: ServerResponse): boolean {
  if (!url.pathname.startsWith("/sound/")) return false;
  const scene = url.searchParams.get("scene") ?? "";
  const take = url.searchParams.get("take") || undefined;
  const fail = (status: number, why: string) => {
    res.statusCode = status;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ refused: why }));
    return true;
  };
  if (!/^[\w-]+$/.test(scene) || !existsSync(join(root, "content", "scenes", `${scene}.json`))) return fail(404, `no scene "${scene}"`);
  let plan: SoundPlan;
  try {
    plan = soundPlan(root, scene, take);
  } catch (e) {
    return fail(409, (e as Error).message);
  }
  if (url.pathname === "/sound/plan") {
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ plan, takes: musicTakes(root, plan.script) }));
    return true;
  }
  if (url.pathname === "/sound/stem") {
    const track = url.searchParams.get("track") as Track;
    if (!TRACKS.includes(track)) return fail(404, `no track "${track}": ${TRACKS.join(", ")}`);
    res.setHeader("Content-Type", "audio/wav");
    res.end(wav(stemsOf(root, plan)[track], plan.rate));
    return true;
  }
  return fail(404, `no sound address ${url.pathname}`);
}
