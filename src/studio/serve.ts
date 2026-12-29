/**
 * `npm run studio [-- --no-open] [--light day|evening|golden]`
 *                       the editor on a free port: the scenes in content/scenes/, and each one with play, a time slider,
 *                       its beats, pan and zoom, and stills drawn by headless Chrome exactly as `npm run scene -- stills`
 *
 * Slice 1 of the scene editor (docs/features/scene-editor/README.md, stories E1 and E2, #247 and #248). Every change is an
 * operation (src/studio/ops.ts) applied by the owner through the session journal (src/studio/journal.ts): undo and
 * redo, discard back to how the files began, keep as a branch and a pull request (src/studio/keep.ts). A session left
 * open by a crash is still on disk; the page offers to resume or discard it.
 *
 *   GET  /scenes.json              the scene list
 *   GET  /checks?scene=            the scene's part of `npm run check` now: errors, warnings, and by object; worked out
 *                                  in a thread of its own (src/studio/checks.ts, #429)
 *   GET  /elements?scene=&target=  what a group could be drawn as instead: released first, drafts marked (#252)
 *   GET  /session?scene=           the session: open, steps, undone steps, touched scenes, scenes changed from outside, who
 *                                  made the last batches, and the scene file's sha256; the page asks every second or two (#388)
 *   POST /session/apply            {ops, note?} as one batch by the owner; with ?checks=later (also undo, redo, discard)
 *                                  the answer does not wait for the checks, and the page asks /checks itself (#369)
 *                                  with ?scene=&base=SHA the action is refused (409, stale) when that scene's file is no
 *                                  longer the one the page saw, so a change is never made twice or on something else (#387)
 *   POST /session/undo | /redo     the last batch back, or again; undo asks (409, theirs) before it takes back the
 *                                  agent's batch, and takes it with ?theirs=1 (#388)
 *   POST /session/discard[?force=1] every touched scene back as it began; refused (409) when one changed from outside
 *   POST /session/keep             {why?}: the branch edit/SCENE-DATE, pushed, and the pull request; the reason goes to
 *                                  the scene designer with the corrections (#400)
 *   GET  /session/changes          each thing changed since the session began, and by whom (#399)
 *   GET  /session/before?scene=&object=  the scene with that thing as the session found it, to compare
 *   POST /session/reject           {keys: ["SCENE:OBJECT"]}: those things back as the session found them
 *   GET  /takes?scene=             the agent's takes that change this scene, by set, with what each changes
 *   GET  /takes/scene?scene=&set=&label=  the scene as a take leaves it
 *   POST /session/pick             {set, picks}: the owner's picks, thing by thing (takes.ts)
 *   POST /water                    {stage, points, mpu}: the first of the places that is water, or null (#456)
 *   POST /still?scene=&t=          a still, as `npm run scene -- stills`
 *   GET  /notes?in=                the notes for the agent of "scenes/ID" or "map/campaign"; POST a step (note-format.ts),
 *                                  {send:true} hands them in as a pull request
 *   GET  /?map                     the campaign map over time (src/web/world.ts)
 *   GET  /sound/plan|stem?scene=   the scene's sound: plan, and a stem per track as WAV (#334, src/sound/serve.ts)
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createServer, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { join } from "node:path";
import { body, serveSite } from "../map/stills.ts";
import { notInBlocks } from "../scene/blocks.ts";
import { lightArg, lightQuery, LIGHTS, loadScene, needsThree, sceneSite, sceneStills } from "../scene/command.ts";
import { ELEMENTS } from "../scene/elements.ts";
import { shownSpans } from "../scene/shown.ts";
import { type DrawnGround, drawnGround, waterAt } from "../scene/ground-check.ts";
import { type Group, type Pair, type SceneFile, whoAndWhat } from "../scene/model.ts";
import { readCanvases, readReleases, releaseState } from "../scene/release.ts";
import { cutOf } from "../film/cut.ts";
import { soundRoute } from "../sound/serve.ts";
import { checksInThread } from "./checks.ts";
import { getThing } from "./inspect.ts";
import { type Entry, NotYours, Studio } from "./journal.ts";
import { asBefore, pickBatch, type Picks, readTakes, rejectBatch, sessionChanges, takeResult } from "./takes.ts";
import { checkScenes } from "./tools.ts";
import { keep, type Run } from "./keep.ts";
import { type NoteStep, noteStep } from "./note-format.ts";
import { handIn, readNotes, writeNotes } from "./notes.ts";
import { Refused } from "./ops.ts";
import { openPage } from "../scene/open.ts";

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
  /** When the film shows it: spans of seconds of its script. Null when it does not load, or the film's cut does not hold. */
  shown: [number, number][] | null;
}

/** Fills in when the film of each script shows which of its scenes (src/film/cut.ts). */
function withCut(list: (SceneEntry & { spans?: [number, number][] | null })[]): SceneEntry[] {
  for (const mine of Map.groupBy(list.filter((s) => s.seconds !== null), (s) => s.script).values()) {
    try {
      const { shots } = cutOf(mine.map((s) => ({ id: s.id, spans: s.spans ?? null, seconds: s.seconds! })));
      for (const s of mine) s.shown = shots.filter((x) => x.scene === s.id).map((x) => [x.from, x.to]);
    } catch {
      // The film's own command says what is wrong with the cut.
    }
  }
  return list.map(({ spans: _, ...s }) => s);
}

export function sceneList(root: string): SceneEntry[] {
  const dir = join(root, "content", "scenes");
  if (!existsSync(dir)) return [];
  return withCut(readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((f) => {
      const id = f.slice(0, -5);
      let file: Partial<SceneFile> = {};
      try {
        file = JSON.parse(readFileSync(join(dir, f), "utf8")) as SceneFile;
        const s = loadScene(root, id);
        const stage = join(root, "data", "cache", "map", s.file.stage, "stage.json");
        const problem = existsSync(stage) ? notInBlocks(s.file, (JSON.parse(readFileSync(stage, "utf8")) as { box: { cell: number } }).box.cell) : `stage ${s.file.stage} is not built. Run: npm run map -- build ${s.file.stage}`;
        return { id, title: s.file.title, stage: s.file.stage, script: s.file.script, seconds: s.seconds, beats: s.beats.length, problem, shown: null, spans: s.file.on_screen?.length ? shownSpans(s) : null };
      } catch (e) {
        return { id, title: file.title ?? id, stage: file.stage ?? "?", script: file.script ?? "?", seconds: null, beats: null, problem: (e as Error).message, shown: null };
      }
    }));
}

/** One batch as the page names it: who made it, its note, how many operations, and the first thing it changed. */
const batchLine = (entries: Entry[]) => {
  const e = entries[0]!;
  return { batch: e.batch, who: e.who, op: e.op.op, target: "target" in e.op ? e.op.target : null, scene: e.op.scene, note: e.note ?? null, operations: entries.length };
};

/** The session as the page shows it; with a scene, also its file's sha256 now. */
export function sessionState(studio: Studio, scene?: string) {
  const j = studio.journal();
  const snap = studio.snapshot();
  const batches = [...Map.groupBy(j.entries, (e) => e.batch).values()].map(batchLine);
  return {
    open: studio.open(),
    started: snap.started || null,
    steps: j.entries.length,
    batches: batches.length,
    redo: new Set(j.redo.map((e) => e.batch)).size,
    scenes: Object.keys(snap.files).sort(),
    outside: studio.changedOutside(),
    /** How many batches are the agent's; the rest are the owner's. */
    agent: batches.filter((b) => b.who === "agent").length,
    last: batches.slice(-5),
    sha: scene ? studio.sha(scene) : null,
  };
}

/** What the checks say about a scene now: its errors and warnings, and which object each one is about where it says. */
export interface Checks {
  errors: string[];
  warnings: string[];
  /** By target (`groups/ID`, `places/ID`, `texts/2` …): the problems that name it. */
  objects: Record<string, string[]>;
}

/** The object a problem names: `groups/ID: …`, `group ID …` (pace, ground), or none. */
export function problemTarget(text: string): string | null {
  const path = /^(places|groups|texts|arrows|flashes|signs|smoke|fights|volleys)\/([\w-]+)/.exec(text);
  if (path) return `${path[1]}/${path[2]}`;
  const named = /^(group|sign) ([\w-]+)/.exec(text);
  return named ? `${named[1]}s/${named[2]}` : null;
}

/** The agent's takes that change a scene, by set: what the page needs to show them in place and take them over (#399). */
export function takesOf(root: string, scene: string) {
  return [...Map.groupBy(readTakes(root).filter((t) => t.scene === scene), (t) => t.set)].map(([set, takes]) => ({
    set,
    takes: takes.sort((a, b) => a.label.localeCompare(b.label)).map((t) => {
      const r = takeResult(root, t);
      return { label: t.label, note: t.note, seconds: t.seconds, errors: r.errors, warnings: r.warnings, objects: r.objects.map(({ scene, object, how }) => ({ scene, object, how })) };
    }),
  }));
}

/** The scene's part of `npm run check` (evidence, realms, pace, ground where the stage is built, hand edits), by object (#253). */
export function sceneChecks(root: string, id: string): Checks {
  let p;
  try {
    [p] = checkScenes(root, [id]);
  } catch (e) {
    // A check that cannot run is an error of its own: it blocks keep, and says why.
    return { errors: [`the checks could not run: ${(e as Error).message}`], warnings: [], objects: {} };
  }
  const objects: Record<string, string[]> = {};
  for (const text of [...p!.errors, ...p!.warnings]) {
    const t = problemTarget(text);
    if (t) (objects[t] ??= []).push(text);
  }
  return { errors: p!.errors, warnings: p!.warnings, objects };
}

/** One element a group could be drawn as instead (#252). */
export interface Candidate {
  id: string;
  family: string;
  what: string;
  status: string;
  /** The owner's release of its look: released, lapsed (the canvas changed since) or unreleased. */
  release: string;
  /** Same family as the group's element now (a counter for a counter, a prop for a prop). */
  fits: boolean;
}

/** The elements a group may become, on its own side: released first, then by family fit, then by name. */
export function candidates(root: string, id: string, target: string): Candidate[] {
  const file = JSON.parse(readFileSync(join(root, "content", "scenes", `${id}.json`), "utf8")) as SceneFile;
  const g = getThing(file, target) as unknown as Group | null;
  if (!target.startsWith("groups/") || !g) throw new Refused(`replace: ${target} is not a group of ${id}`);
  const now = whoAndWhat(g);
  const family = ELEMENTS.find((e) => e.id === now.element)?.family;
  const [canvases, releases] = [readCanvases(root), readReleases(root)];
  const rank = (c: Candidate) => (c.release === "released" ? 0 : 2) + (c.fits ? 0 : 1);
  return ELEMENTS.filter((e) => e.id !== now.element)
    .filter((e) => {
      try {
        whoAndWhat({ ...g, kind: undefined as never, element: e.id, side: now.side });
        return true;
      } catch {
        return false;
      }
    })
    .map((e) => ({ id: e.id, family: e.family, what: e.what, status: e.status, release: releaseState(e.id, canvases, releases).state, fits: e.family === family }))
    .sort((a, b) => rank(a) - rank(b) || a.id.localeCompare(b.id));
}

export interface StudioServerOptions {
  /** One rung of the light ladder all through. */
  light?: string;
  /** Holds src/ (tests serve invented content with the real code). */
  code?: string;
  /** The journal's folder; `.studio/session` in the root unless said (tests). */
  journal?: string;
  /** How Keep runs git and gh, and whether it pushes and opens the pull request (tests). */
  keep?: { git?: Run; push?: boolean; pr?: boolean };
}

/** Starts the editor's server on a free port of 127.0.0.1. */
export async function startStudio(root: string, opts: StudioServerOptions = {}): Promise<{ server: Server; url: string; studio: Studio }> {
  const studio = new Studio(root, opts.journal ? { dir: opts.journal } : {});
  const checksOf = (scenes: string[]) => Object.fromEntries(scenes.map((id) => [id, sceneChecks(root, id)]));
  const send = (res: ServerResponse, status: number, value: unknown) => {
    res.statusCode = status;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify(value));
  };
  const site = sceneSite(root, "/web/studio.ts", opts.code ?? root);
  // The editor's pure modules (inspect.ts …) run in the page too.
  site.dirs.studio = join(opts.code ?? root, "src", "studio");
  const grounds = new Map<string, DrawnGround>();
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? "/", "http://localhost");
      if (req.method === "POST" && url.pathname === "/still") {
        // A still of this second, drawn by headless Chrome with the GPU off: the same call as `npm run scene -- stills`.
        const name = url.searchParams.get("scene") ?? "";
        const t = Number(url.searchParams.get("t"));
        if (!/^[\w-]+$/.test(name) || !existsSync(join(root, "content", "scenes", `${name}.json`))) throw new Error(`no scene "${name}"`);
        if (!Number.isFinite(t)) throw new Error("no second given");
        const light = url.searchParams.get("light");
        const written = await sceneStills(root, name, [Math.round(t * 1000) / 1000], undefined, undefined, light && LIGHTS.includes(light) ? light : undefined, url.searchParams.get("troops") ?? undefined, url.searchParams.get("signs") ?? undefined);
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify({ written: written.map((w) => `renders/scenes/${name}/${w}`) }));
        return;
      }
      if (url.pathname === "/session" && req.method === "GET") return send(res, 200, sessionState(studio, url.searchParams.get("scene") ?? undefined));
      if (req.method === "GET" && ["/session/changes", "/session/before", "/takes", "/takes/scene"].includes(url.pathname)) {
        const [scene, object] = [url.searchParams.get("scene") ?? "", url.searchParams.get("object")];
        try {
          if (url.pathname === "/session/changes") return send(res, 200, { changes: studio.open() ? sessionChanges(studio).map(({ scene, object, how, by, locked }) => ({ scene, object, how, by, locked })) : [] });
          if (url.pathname === "/session/before") return send(res, 200, asBefore(studio, scene, object ?? undefined));
          if (url.pathname === "/takes") return send(res, 200, { sets: takesOf(root, scene) });
          const take = readTakes(root).find((t) => t.set === url.searchParams.get("set") && t.label === url.searchParams.get("label"));
          const file = take && takeResult(root, take).files?.[scene];
          return file ? send(res, 200, file) : send(res, 404, { refused: "no such take of this scene" });
        } catch (e) {
          return send(res, 409, { refused: (e as Error).message });
        }
      }
      if (url.pathname === "/elements" && req.method === "GET") {
        const id = url.searchParams.get("scene") ?? "";
        if (!/^[\w-]+$/.test(id) || !existsSync(join(root, "content", "scenes", `${id}.json`))) return send(res, 404, { refused: `no scene "${id}"` });
        try {
          return send(res, 200, { candidates: candidates(root, id, url.searchParams.get("target") ?? "") });
        } catch (e) {
          return send(res, 409, { refused: (e as Error).message });
        }
      }
      // The first of these places that is water on the built stage, as the ground check sees it (#456).
      if (url.pathname === "/water" && req.method === "POST") {
        const { stage, points, mpu, sea } = JSON.parse((await body(req)).toString("utf8")) as { stage: string; points: Pair[]; mpu: number; sea?: boolean };
        if (!/^[\w-]+$/.test(stage)) return send(res, 404, { refused: `no stage "${stage}"` });
        try {
          const g = grounds.get(stage) ?? drawnGround(root, stage);
          grounds.set(stage, g);
          return send(res, 200, { at: points.find(([x, y]) => (sea ? g.sea(x, y) : waterAt(g, x, y, mpu))) ?? null });
        } catch (e) {
          return send(res, 409, { refused: (e as Error).message });
        }
      }
      // What the named facts say, for the questions whether they still hold.
      if (url.pathname === "/claims" && req.method === "GET") {
        const ids = (url.searchParams.get("facts") ?? "").split(",").filter((id) => /^[\w-]+$/.test(id) && existsSync(join(root, "content", "facts", `${id}.json`)));
        return send(res, 200, { claims: Object.fromEntries(ids.map((id) => [id, (JSON.parse(readFileSync(join(root, "content", "facts", `${id}.json`), "utf8")) as { claim: string }).claim])) });
      }
      if (url.pathname === "/checks" && req.method === "GET") {
        const id = url.searchParams.get("scene") ?? "";
        if (!/^[\w-]+$/.test(id) || !existsSync(join(root, "content", "scenes", `${id}.json`))) return send(res, 404, { refused: `no scene "${id}"` });
        return send(res, 200, { checks: { [id]: await checksInThread(root, id) } });
      }
      if (url.pathname.startsWith("/session/") && req.method === "POST") {
        const what = url.pathname.slice(9);
        const seen = url.searchParams.get("scene") ?? undefined;
        const state = () => sessionState(studio, seen);
        const checksNow = (scenes: string[]) => (url.searchParams.get("checks") === "later" ? {} : checksOf(scenes));
        try {
          const sent = (await body(req)).toString("utf8");
          const base = url.searchParams.get("base");
          if (seen && base && studio.sha(seen) !== base) return send(res, 409, { refused: "the scene changed since you saw it", stale: true, session: state() });
          if (what === "apply") {
            const given = JSON.parse(sent || "{}") as { ops?: unknown; note?: unknown };
            const outcome = studio.apply(given.ops as Parameters<Studio["apply"]>[0], "owner", typeof given.note === "string" && given.note ? { note: given.note } : {});
            return send(res, 200, { scenes: outcome.scenes, notes: outcome.entries.flatMap((e) => e.notes ?? []), checks: checksNow(outcome.scenes), session: state() });
          }
          if (what === "reject" || what === "pick") {
            // What he refuses goes back to what it was, so it carries no lock of his hand.
            const { note, ops } = what === "reject" ? rejectBatch(studio, (JSON.parse(sent || "{}") as { keys?: string[] }).keys ?? []) : pickBatch(root, JSON.parse(sent || "{}") as Picks);
            if (!ops.length) return send(res, 200, { scenes: [], session: state() });
            const outcome = studio.apply(ops, "owner", { note, lockOwner: false });
            return send(res, 200, { scenes: outcome.scenes, checks: checksNow(outcome.scenes), session: state() });
          }
          if (what === "undo" || what === "redo") {
            const outcome = what === "undo" ? studio.undo(url.searchParams.get("theirs") === "1" ? {} : { by: "owner" }) : studio.redo();
            return send(res, 200, { scenes: outcome?.scenes ?? [], checks: checksNow(outcome?.scenes ?? []), session: state() });
          }
          if (what === "discard") {
            const scenes = studio.discard({ force: url.searchParams.get("force") === "1" });
            return send(res, 200, { scenes, checks: checksNow(scenes), session: state() });
          }
          if (what === "keep") {
            // No keep while a touched scene breaks the checks (#253): errors block, warnings do not.
            const broken = Object.entries(checksOf(sessionState(studio).scenes)).filter(([, c]) => c.errors.length);
            if (broken.length) throw new Refused(`the checks find errors in ${broken.map(([id, c]) => `${id} (${c.errors.length})`).join(", ")}; fix them, undo, or discard`);
            const why = (JSON.parse(sent || "{}") as { why?: unknown }).why;
            return send(res, 200, { kept: keep(studio, { ...opts.keep, ...(typeof why === "string" && why.trim() ? { why: why.trim() } : {}) }), session: state() });
          }
        } catch (e) {
          if (e instanceof NotYours) return send(res, 409, { refused: e.message, theirs: batchLine(e.entries), session: state() });
          if (e instanceof Refused || e instanceof SyntaxError) return send(res, 409, { refused: e.message, session: state() });
          throw e;
        }
        return send(res, 404, { refused: `no session action "${what}"` });
      }
      // Notes for the agent, and what the owner chose to see of cities (docs/features/scene-editor/formats.md).
      if (url.pathname === "/notes") {
        const where = url.searchParams.get("in") ?? "";
        if (!/^(scenes|map)\/[\w-]+$/.test(where)) return send(res, 404, { refused: `no notes for "${where}"` });
        if (req.method === "GET") return send(res, 200, { book: readNotes(root, where) });
        try {
          const step = JSON.parse((await body(req)).toString("utf8")) as NoteStep;
          const book = noteStep(readNotes(root, where), step);
          writeNotes(root, book);
          return send(res, 200, { book, ...("send" in step ? { sent: handIn(root, where, opts.keep) } : {}) });
        } catch (e) {
          return send(res, 409, { refused: (e as Error).message });
        }
      }
      // The scene's sound (#334): its plan and stems, rendered from the files as they are now.
      if (req.method === "GET" && soundRoute(root, url, res)) return;
      if (req.method !== "GET") {
        res.statusCode = 405;
        res.end();
        return;
      }
      if (url.pathname === "/scenes.json") {
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify({ scenes: sceneList(root) }));
        return;
      }
      if (url.pathname === "/" && !url.search && opts.light) {
        // The page draws in the light the server was started in.
        res.statusCode = 302;
        res.setHeader("Location", `/?${lightQuery(opts.light).slice(1)}`);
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
  return { server, url: `http://127.0.0.1:${(server.address() as AddressInfo).port}/`, studio };
}

export async function serveStudio(root: string, args: string[]): Promise<number> {
  try {
    const { light, rest } = lightArg(args);
    const unknown = rest.filter((a) => a !== "--no-open");
    if (unknown.length) throw new Error(`studio takes --no-open and --light, not ${unknown.join(" ")}`);
    needsThree(sceneSite(root, ""));
    const { url, studio } = await startStudio(root, light ? { light } : {});
    const scenes = sceneList(root);
    console.log(`Studio at ${url}\n${scenes.length} scenes, ${scenes.filter((s) => !s.problem).length} ready to open. Stop with Ctrl+C.`);
    const session = sessionState(studio);
    if (session.open) console.log(`A session from ${session.started} is still open (${session.batches} changes to ${session.scenes.join(", ")}): the page offers to resume or discard it.`);
    for (const s of scenes.filter((s) => s.problem)) console.log(`  ${s.id}: ${s.problem}`);
    if (!rest.includes("--no-open") && process.env.npm_config_open !== "") openPage(url);
    await new Promise(() => {});
    return 0;
  } catch (e) {
    console.error((e as Error).message);
    return 1;
  }
}
