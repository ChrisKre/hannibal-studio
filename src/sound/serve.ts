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
import { Worker } from "node:worker_threads";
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

/** What a /sound/ request is answered with. */
export interface SoundAnswer {
  status: number;
  type: string;
  data: string | Uint8Array;
}

/** Works out the answer to a /sound/ request. A plan takes seconds and its stems more, so servers use soundRoute. */
export function soundAnswer(root: string, url: URL): SoundAnswer {
  const json = (status: number, value: unknown): SoundAnswer => ({ status, type: "application/json", data: JSON.stringify(value) });
  const fail = (status: number, why: string) => json(status, { refused: why });
  const scene = url.searchParams.get("scene") ?? "";
  const take = url.searchParams.get("take") || undefined;
  if (!/^[\w-]+$/.test(scene) || !existsSync(join(root, "content", "scenes", `${scene}.json`))) return fail(404, `no scene "${scene}"`);
  let plan: SoundPlan;
  try {
    plan = soundPlan(root, scene, take);
  } catch (e) {
    return fail(409, (e as Error).message);
  }
  if (url.pathname === "/sound/plan") return json(200, { plan, takes: musicTakes(root, plan.script) });
  if (url.pathname === "/sound/stem") {
    const track = url.searchParams.get("track") as Track;
    if (!TRACKS.includes(track)) return fail(404, `no track "${track}": ${TRACKS.join(", ")}`);
    return { status: 200, type: "audio/wav", data: wav(stemsOf(root, plan)[track], plan.rate) };
  }
  return fail(404, `no sound address ${url.pathname}`);
}

// ---- One thread for the sound, so that the server goes on answering the page while it is worked out (#369) ----------

let thread: Worker | null = null;
let asked = 0;
const waiting = new Map<number, (a: SoundAnswer) => void>();

function soundThread(): Worker {
  if (thread) return thread;
  const w = new Worker(new URL("./thread.ts", import.meta.url));
  thread = w;
  w.on("message", (m: { id: number; answer: SoundAnswer }) => {
    waiting.get(m.id)?.(m.answer);
    waiting.delete(m.id);
  });
  w.on("error", (e) => {
    thread = null;
    for (const done of waiting.values()) done({ status: 500, type: "text/plain", data: `sound: ${e.message}` });
    waiting.clear();
  });
  // The server decides when the process ends, not the thread.
  w.unref();
  return w;
}

/** Answers a /sound/ request, from the sound's thread; false when the address is not one of these. */
export function soundRoute(root: string, url: URL, res: ServerResponse): boolean {
  if (!url.pathname.startsWith("/sound/")) return false;
  const id = ++asked;
  waiting.set(id, (a) => {
    res.statusCode = a.status;
    res.setHeader("Content-Type", a.type);
    res.end(a.data);
  });
  soundThread().postMessage({ id, root, url: url.href });
  return true;
}
