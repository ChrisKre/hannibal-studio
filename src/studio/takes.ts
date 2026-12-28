/**
 * Takes and accept per object (#302, #259): the agent answers the owner's pins with one or more takes, each a branch of
 * the scene written as an operation batch; the owner compares them at the same seconds and keeps, object by object,
 * the take he likes or the scene as it was. The same per-object view shows what the agent changed in a studio session
 * since it began (the last kept version), with reject per object.
 *
 * A take is `content/takes/ID.json` (docs/features/scene-editor/formats.md#takes-contenttakesidjson). It never changes a scene by itself:
 * the scene changes only when the owner's picks are applied, as one batch in the journal (journal.ts).
 */

import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type SceneFile } from "../scene/model.ts";
import { stillName } from "../scene/still-name.ts";
import { Studio } from "./journal.ts";
import { applyAll, type Change, type Context, type Files, fileText, type Op, Refused, replay, type Seg, type Who } from "./ops.ts";

export interface Take {
  format: 1;
  /** The scene the take changes (a cut may also change other scenes of its script). */
  scene: string;
  /** Takes that answer the same pins share a set; the page shows them side by side. */
  set: string;
  /** A, B, C… within the set. */
  label: string;
  /** What this take tries, in a sentence, for the owner. */
  note: string;
  /** The owner's comments (pins) on the Episode pages that the set answers, by their page ids. */
  answers: string[];
  /** The seconds to compare at: each pin's second, and any other the take changes. */
  seconds: number[];
  /** sha256 of the scene file the operations were made on; when the scene changed since, the take says so. */
  base: string;
  by: "agent";
  made: string;
  ops: Op[];
}

const sha = (text: string) => createHash("sha256").update(text).digest("hex");
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const clone = <T>(v: T): T => (v === undefined ? v : (JSON.parse(JSON.stringify(v)) as T));
const lockedInside = (v: unknown): boolean => (Array.isArray(v) ? v.some(lockedInside) : isObj(v) ? v.locked === true || Object.values(v).some(lockedInside) : false);

// ---- Objects -------------------------------------------------------------------------------------------------------

/**
 * The things of a scene the owner accepts or rejects one by one: each group (`groups/ID`), each named place
 * (`places/NAME`), and every other field whole (`camera`, `texts`, `fights`, `on_screen`…). Lists without ids are one
 * object, because their indexes move when a take adds or removes an entry.
 */
export function objectsOf(f: SceneFile): Map<string, unknown> {
  const out = new Map<string, unknown>();
  for (const [k, v] of Object.entries(f)) {
    if (k === "groups" && Array.isArray(v)) for (const g of v as { id: string }[]) out.set(`groups/${g.id}`, g);
    else if (k === "places" && isObj(v)) for (const [n, p] of Object.entries(v)) out.set(`places/${n}`, p);
    else out.set(k, v);
  }
  return out;
}

/** The object a path in a scene file belongs to. */
export function objectOf(f: SceneFile | undefined, path: Seg[]): string {
  const [a, b] = path;
  if (a === "groups" && typeof b === "number" && f?.groups[b]) return `groups/${f.groups[b]!.id}`;
  if (a === "places" && typeof b === "string") return `places/${b}`;
  return String(a ?? "");
}

export interface ObjectChange {
  scene: string;
  object: string;
  /** added, removed or changed between the two versions. */
  how: "added" | "removed" | "changed";
  before?: unknown;
  after?: unknown;
  /** The owner locked it (in the version before or after): an agent's change to it is an error. */
  locked: boolean;
}

/** What differs between two versions of a scene, object by object, in the scene's own order. */
export function changedObjects(scene: string, a: SceneFile, b: SceneFile): ObjectChange[] {
  const x = objectsOf(a), y = objectsOf(b);
  const keys = [...x.keys(), ...[...y.keys()].filter((k) => !x.has(k))];
  return keys.flatMap((object) => {
    const before = x.get(object), after = y.get(object);
    if (same(before, after)) return [];
    const how = before === undefined ? "added" : after === undefined ? "removed" : "changed";
    return [{ scene, object, how, ...(before === undefined ? {} : { before }), ...(after === undefined ? {} : { after }), locked: lockedInside(before) || lockedInside(after) }];
  });
}

/**
 * `base` with the named objects taken from `source` (or removed, where `source` has none): groups keep the base's
 * order, a group new in the source goes at the end, in the source's order.
 */
export function takeObjects(base: SceneFile, source: SceneFile, objects: string[]): SceneFile {
  const out = clone(base) as unknown as Record<string, unknown>;
  const src = objectsOf(source);
  const pick = new Set(objects);
  for (const o of pick) {
    if (o.startsWith("groups/") || o.startsWith("places/")) continue;
    if (src.has(o)) out[o] = clone(src.get(o));
    else delete out[o];
  }
  const groups = base.groups.flatMap((g) => (pick.has(`groups/${g.id}`) ? (src.has(`groups/${g.id}`) ? [clone(src.get(`groups/${g.id}`))] : []) : [clone(g)]));
  for (const g of source.groups) if (pick.has(`groups/${g.id}`) && !base.groups.some((x) => x.id === g.id)) groups.push(clone(g));
  out.groups = groups;
  const places = clone(base.places ?? {}) as Record<string, unknown>;
  for (const o of pick) {
    if (!o.startsWith("places/")) continue;
    const n = o.slice("places/".length);
    if (src.has(o)) places[n] = clone(src.get(o));
    else delete places[n];
  }
  if (base.places || Object.keys(places).length) out.places = places;
  return out as unknown as SceneFile;
}

/**
 * The operations that turn `from` into `to`: one `set` on the file per top-level field that differs, so the journal
 * keeps who changed what and undo takes it back whole.
 */
export function setOps(scene: string, from: SceneFile, to: SceneFile): Op[] {
  const a = from as unknown as Record<string, unknown>, b = to as unknown as Record<string, unknown>;
  const keys = [...Object.keys(a), ...Object.keys(b).filter((k) => !(k in a))];
  return keys.filter((k) => !same(a[k], b[k])).map((k) => ({ scene, op: "set", target: "", field: k, value: k in b ? clone(b[k]) : null }) as Op);
}

// ---- Takes ---------------------------------------------------------------------------------------------------------

export const takesDir = (root: string) => join(root, "content", "takes");

/** Every take in content/takes/, by id. */
export function readTakes(root: string): (Take & { id: string })[] {
  const d = takesDir(root);
  if (!existsSync(d)) return [];
  return readdirSync(d).filter((f) => f.endsWith(".json")).sort().map((f) => ({ ...(JSON.parse(readFileSync(join(d, f), "utf8")) as Take), id: f.slice(0, -5) }));
}

/** What is wrong with a take file as written; empty when it can be shown. */
export function takeProblems(t: Take): string[] {
  const out: string[] = [];
  if (t.format !== 1) out.push("format is not 1");
  if (!t.scene) out.push("names no scene");
  if (!t.set) out.push("names no set");
  if (!/^[A-Z]$/.test(t.label ?? "")) out.push("label is not one letter A-Z");
  if (!t.note) out.push("says nothing about what it tries (note)");
  if (!Array.isArray(t.answers)) out.push("answers is not a list of comment ids");
  if (!Array.isArray(t.seconds) || !t.seconds.length || !t.seconds.every((s) => Number.isFinite(s) && s >= 0)) out.push("has no seconds to compare at");
  if (!/^[0-9a-f]{64}$/.test(t.base ?? "")) out.push("base is not the sha256 of the scene it was made on");
  if (t.by !== "agent") out.push('by is not "agent"');
  if (!Array.isArray(t.ops) || !t.ops.length) out.push("has no operations");
  else if (t.ops.some((o) => (o as { op: string }).op === "lock" || (o as { op: string }).op === "unlock")) out.push("locks or unlocks: only the owner does");
  return out;
}

/** The scene files a take's operations read: its scene and every scene of the same script (a cut changes those). */
function filesFor(st: Studio, scene: string): Files {
  const f = st.read(scene);
  return Object.fromEntries(st.scenes().filter((id) => id === scene || st.read(id).script === f.script).map((id) => [id, st.read(id)]));
}

export interface TakeResult {
  take: Take & { id: string };
  /** The scene files as the take leaves them; missing when the operations are refused. */
  files?: Files;
  objects: ObjectChange[];
  /** Refused, a lock touched, or a broken file: the take cannot be accepted as it is. */
  errors: string[];
  /** The scene changed since the take was made. */
  warnings: string[];
}

/** A take applied in memory to the scenes as they are now: what it would change, object by object. */
export function takeResult(root: string, take: Take & { id: string }, ctx?: Context): TakeResult {
  const st = new Studio(root, ctx ? { context: ctx } : {});
  const out: TakeResult = { take, objects: [], errors: takeProblems(take), warnings: [] };
  if (out.errors.length) return out;
  let files: Files;
  try {
    files = filesFor(st, take.scene);
  } catch (e) {
    out.errors.push((e as Error).message);
    return out;
  }
  if (sha(readFileSync(st.sceneFile(take.scene), "utf8")) !== take.base) out.warnings.push(`${take.scene} changed since this take was made: it is shown on the scene as it is now`);
  const work = clone(files);
  try {
    applyAll(work, take.ops, "agent", st.ctx);
  } catch (e) {
    out.errors.push(e instanceof Refused ? `refused: ${e.message}` : (e as Error).message);
    return out;
  }
  out.files = work;
  out.objects = Object.keys(files).flatMap((id) => changedObjects(id, files[id]!, work[id]!));
  for (const o of out.objects) if (o.locked) out.errors.push(`${o.scene}:${o.object} is locked by the owner, and the take changes it`);
  return out;
}

/** The takes of one set, in label order. */
export function takeSet(root: string, set: string): (Take & { id: string })[] {
  return readTakes(root).filter((t) => t.set === set).sort((a, b) => a.label.localeCompare(b.label));
}

/** The owner's picks for a set: for each object (`SCENE:OBJECT`), the label of the take he keeps, or null for the scene as it is. */
export interface Picks {
  set: string;
  picks: Record<string, string | null>;
  note?: string;
}

/**
 * The batch that puts the owner's picks into the scenes: for each scene, the objects picked from each take, as `set`
 * operations on the file. Objects picked as they are (null) and objects not named stay as they are.
 */
export function pickBatch(root: string, p: Picks, ctx?: Context): { note: string; ops: Op[]; kept: string[] } {
  const takes = takeSet(root, p.set);
  if (!takes.length) throw new Refused(`no takes in set "${p.set}" (content/takes/)`);
  const results = new Map(takes.map((t) => [t.label, takeResult(root, t, ctx)]));
  const st = new Studio(root, ctx ? { context: ctx } : {});
  const byScene = new Map<string, { label: string; object: string }[]>();
  const kept: string[] = [];
  for (const [key, label] of Object.entries(p.picks)) {
    const i = key.indexOf(":");
    if (i < 1) throw new Refused(`"${key}": a pick names SCENE:OBJECT`);
    const scene = key.slice(0, i), object = key.slice(i + 1);
    if (label === null) continue;
    const r = results.get(label);
    if (!r) throw new Refused(`"${key}": set "${p.set}" has no take ${label}`);
    if (r.errors.length) throw new Refused(`take ${label} cannot be accepted: ${r.errors.join("; ")}`);
    if (!r.objects.some((o) => o.scene === scene && o.object === object)) throw new Refused(`"${key}": take ${label} does not change it`);
    (byScene.get(scene) ?? byScene.set(scene, []).get(scene)!).push({ label, object });
    kept.push(`${key} from take ${label}`);
  }
  const ops: Op[] = [];
  for (const [scene, picks] of byScene) {
    const base = st.read(scene);
    let next = base;
    for (const label of [...new Set(picks.map((x) => x.label))].sort())
      next = takeObjects(next, results.get(label)!.files![scene]!, picks.filter((x) => x.label === label).map((x) => x.object));
    ops.push(...setOps(scene, base, next));
  }
  return { note: p.note ?? `The owner's picks from takes ${p.set}: ${kept.join("; ") || "nothing"}`, ops, kept };
}

// ---- What the agent changed in a session (#259) ---------------------------------------------------------------------

export interface SessionChange extends ObjectChange {
  /** Who changed it in this session, from the journal; "outside" when no entry explains it (a plain edit). */
  by: (Who | "outside")[];
}

/** Every object changed since the session began (the last kept version), with who changed it. */
export function sessionChanges(st: Studio): SessionChange[] {
  const snap = st.snapshot();
  const entries = st.journal().entries;
  return Object.entries(snap.files).flatMap(([scene, s]) => {
    const before = JSON.parse(s.text) as SceneFile;
    const now = st.read(scene);
    // The scene as the journal left it: what differs from it now was changed outside the journal.
    const journaled = { [scene]: JSON.parse(s.text) as SceneFile };
    replay(journaled, entries.flatMap((e) => e.changes.filter((c) => c.scene === scene)));
    const outside = new Set(changedObjects(scene, journaled[scene]!, now).map((o) => o.object));
    return changedObjects(scene, before, now).map((o) => {
      const by = new Set<Who | "outside">();
      for (const e of entries) for (const c of e.changes) if (c.scene === scene && touches(before, now, c, o.object)) by.add(e.who);
      if (outside.has(o.object) || !by.size) by.add("outside");
      return { ...o, by: [...by] };
    });
  });
}
/** Whether a journal change reaches an object (a whole-field change reaches every object in that field). */
function touches(before: SceneFile, now: SceneFile, c: Change, object: string): boolean {
  if (!c.path.length) return true;
  if (c.path.length === 1 && (object.startsWith(`${String(c.path[0])}/`) || object === c.path[0])) return true;
  return objectOf(before, c.path) === object || objectOf(now, c.path) === object;
}

/** An error per object the agent (or an edit from outside) changed although the owner locked it. */
export const lockErrors = (xs: SessionChange[]) => xs.filter((x) => x.locked && x.by.some((w) => w !== "owner")).map((x) => `${x.scene}:${x.object} is locked by the owner, and ${x.by.filter((w) => w !== "owner").join(" and ")} changed it`);

/** A scene as the session found it, or as it is now with only one object as it was then: the "before" of a comparison. */
export function asBefore(st: Studio, scene: string, object?: string): SceneFile {
  const snap = st.snapshot().files[scene];
  if (!snap) return st.read(scene);
  const then = JSON.parse(snap.text) as SceneFile;
  return object ? takeObjects(st.read(scene), then, [object]) : then;
}

/** The batch that puts the named objects (`SCENE:OBJECT`) back as they were when the session began. */
export function rejectBatch(st: Studio, keys: string[]): { note: string; ops: Op[] } {
  const snap = st.snapshot();
  const byScene = new Map<string, string[]>();
  for (const key of keys) {
    const i = key.indexOf(":");
    const scene = key.slice(0, i), object = key.slice(i + 1);
    if (i < 1 || !snap.files[scene]) throw new Refused(`"${key}": the session has not changed scene "${scene}"`);
    (byScene.get(scene) ?? byScene.set(scene, []).get(scene)!).push(object);
  }
  const ops: Op[] = [];
  for (const [scene, objects] of byScene) {
    const now = st.read(scene);
    ops.push(...setOps(scene, now, takeObjects(now, JSON.parse(snap.files[scene]!.text) as SceneFile, objects)));
  }
  return { note: `Rejected: ${keys.join(", ")}`, ops };
}

// ---- Pictures of takes ----------------------------------------------------------------------------------------------

/**
 * A project folder that is `root` except for the scenes, which are the given files: everything else is linked, so
 * the scene's stage, routes and code are the project's own. The renderer reads the take as if it were the scene.
 */
export function takeRoot(root: string, files: Files): { dir: string; done: () => void } {
  const dir = mkdtempSync(join(tmpdir(), "hannibal-take-"));
  for (const e of readdirSync(root)) if (e !== "content" && e !== "renders") symlinkSync(join(root, e), join(dir, e));
  mkdirSync(join(dir, "content"));
  for (const e of readdirSync(join(root, "content"))) if (e !== "scenes") symlinkSync(join(root, "content", e), join(dir, "content", e));
  cpSync(join(root, "content", "scenes"), join(dir, "content", "scenes"), { recursive: true });
  for (const [id, f] of Object.entries(files)) writeFileSync(join(dir, "content", "scenes", `${id}.json`), fileText(f));
  return { dir, done: () => rmSync(dir, { recursive: true, force: true }) };
}

/** Where a set's pictures are rendered: renders/takes/SET/LABEL-SECONDS.png, `now` for the scene as it is. */
export const takeStill = (set: string, label: string, t: number) => `renders/takes/${set}/${label}-${t}.png`;
/** Where a set's short clips are rendered: renders/takes/SET/LABEL.mp4. */
export const takeClip = (set: string, label: string) => `renders/takes/${set}/${label}.mp4`;

/**
 * Stills of a set at its seconds: the scene as it is (`now`) and each take that applies, into renders/takes/SET/.
 * Each take is drawn from a copy of the project whose scenes are the take's (takeRoot), with the project's own
 * renderer, so a take's frame follows from its files and the second alone, as a scene's does.
 */
export async function takeStills(root: string, set: string, size = { w: 1280, h: 720 }, clips = false): Promise<string[]> {
  const { sceneStills } = await import("../scene/command.ts");
  const { clip } = await import("./tools.ts");
  const takes = takeSet(root, set);
  if (!takes.length) throw new Refused(`no takes in set "${set}"`);
  const out = join(root, "renders", "takes", set);
  mkdirSync(out, { recursive: true });
  const seconds = [...new Set(takes.flatMap((t) => t.seconds))].sort((a, b) => a - b);
  const lines: string[] = [];
  const draw = async (r: string, scene: string, label: string) => {
    const tmp = mkdtempSync(join(tmpdir(), "hannibal-take-stills-"));
    try {
      if (clips) {
        // A short low clip around the seconds compared: a second before the first to a second after the last.
        const c = await clip(r, scene, Math.max(0, seconds[0]! - 1), seconds[seconds.length - 1]! + 1);
        if (c.video) {
          cpSync(c.video, join(root, takeClip(set, label)));
          lines.push(takeClip(set, label));
        } else lines.push(`no clip of ${label}: ffmpeg is not here`);
        if (r === root) rmSync(join(root, "renders", "studio", "clips"), { recursive: true, force: true });
      }
      await sceneStills(r, scene, seconds, size, tmp);
      for (const t of seconds) {
        // The name the renderer gives a still (stillName in src/web/render.ts).
        cpSync(join(tmp, stillName(scene, t)), join(root, takeStill(set, label, t)));
        lines.push(takeStill(set, label, t));
      }
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  };
  await draw(root, takes[0]!.scene, "now");
  for (const t of takes) {
    const r = takeResult(root, t);
    if (!r.files) {
      lines.push(`take ${t.label} not drawn: ${r.errors.join("; ")}`);
      continue;
    }
    const tr = takeRoot(root, r.files);
    try {
      await draw(tr.dir, t.scene, t.label);
    } finally {
      tr.done();
    }
  }
  return lines;
}
