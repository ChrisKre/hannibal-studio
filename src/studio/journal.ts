/**
 * The journal (#297): every applied operation, with who made it, when, and each value before and after. Undo, redo,
 * discard and history all run on it, for the editor's sessions (#248) and the agent's studio tools (#298) alike.
 *
 * It lives in a folder outside git (`.studio/session/` unless told): `journal.json` with the applied entries and the
 * undone ones (redo), and `snapshot.json` with each touched file's text and sha256 when the session first touched it.
 * Every step writes the scene files at once, so the files on disk are always the current state. A file that changed
 * from outside since the journal last wrote it (an agent's plain edit, a git pull) is never overwritten unasked.
 */

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { type RouteFile, type SceneFile, type Script, stageNamed } from "../scene/model.ts";
import { applyOp, type Change, type Context, type Files, fileText, Locked, type Op, Refused, replay, type Who } from "./ops.ts";

export interface Entry {
  seq: number;
  /** Operations applied together share a batch: the agent's batch, or one gesture of the editor. Undo takes a batch back whole. */
  batch: number;
  who: Who;
  /** ISO time. */
  when: string;
  note?: string;
  op: Op;
  changes: Change[];
  notes?: string[];
}
interface JournalFile {
  format: 1;
  entries: Entry[];
  /** Undone entries, the most recently undone batch last. */
  redo: Entry[];
}
interface Snapshot {
  format: 1;
  started: string;
  /** Each touched scene: its file in the repository, its text and sha256 when first touched, and its sha256 as last written. */
  files: Record<string, { file: string; sha256: string; text: string | null; current: string }>;
}

const sha = (text: string) => createHash("sha256").update(text).digest("hex");
/** What a scene's file is now, by sha256; "" when there is no file (a scene made in the session, then undone). */
const shaOf = (file: string) => (existsSync(file) ? sha(readFileSync(file, "utf8")) : "");

/** Writes a file whole or not at all: a crash leaves the old one or the new one, never half. */
function writeWhole(file: string, text: string): void {
  mkdirSync(dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  writeFileSync(tmp, text);
  renameSync(tmp, file);
}

/** What the operations need, read from the project: scripts, built stages' named places, routes. */
export function projectContext(root: string): Context {
  const read = <T>(f: string): T => JSON.parse(readFileSync(f, "utf8")) as T;
  return {
    script: (id: string) => {
      const f = join(root, "content", "scripts", `${id}.json`);
      if (!existsSync(f)) throw new Refused(`no script content/scripts/${id}.json`);
      return read<Script>(f);
    },
    stage: (id: string) => {
      const f = join(root, "data", "cache", "map", id, "stage.json");
      return existsSync(f) ? stageNamed(read(f)) : {};
    },
    route: (stage: string, id: string) => {
      const f = join(root, "data", "map", `${stage}.route.${id}.json`);
      return existsSync(f) ? read<RouteFile>(f) : null;
    },
  };
}

export interface StudioOptions {
  /** The journal's folder; `.studio/session` in the root unless said. */
  dir?: string;
  /** The clock, for tests. */
  now?: () => Date;
  context?: Context;
}

/** An undo of a batch somebody else made, not yet allowed (#388). */
export class NotYours extends Refused {
  readonly entries: Entry[];
  constructor(entries: Entry[]) {
    super(`the last step is the ${entries[0]!.who}'s, not yours; say that it may be taken back`);
    this.entries = entries;
  }
}

export interface Outcome {
  batch: number;
  entries: Entry[];
  /** Operations left out because they would change what the owner locked (with `skipLocked`). */
  skipped?: { op: Op; why: string }[];
  /** Scenes written. */
  scenes: string[];
}

export class Studio {
  readonly root: string;
  readonly dir: string;
  readonly ctx: Context;
  private readonly now: () => Date;

  constructor(root: string, opts: StudioOptions = {}) {
    this.root = root;
    this.dir = opts.dir ?? join(root, ".studio", "session");
    this.now = opts.now ?? (() => new Date());
    this.ctx = opts.context ?? projectContext(root);
  }

  sceneFile = (id: string) => join(this.root, "content", "scenes", `${id}.json`);

  /** The scenes in content/scenes/, by id. */
  scenes(): string[] {
    const d = join(this.root, "content", "scenes");
    return existsSync(d) ? readdirSync(d).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5)).sort() : [];
  }

  read(id: string): SceneFile {
    const f = this.sceneFile(id);
    if (!/^[\w-]+$/.test(id) || !existsSync(f)) throw new Refused(`no scene content/scenes/${id}.json`);
    return JSON.parse(readFileSync(f, "utf8")) as SceneFile;
  }

  journal(): JournalFile {
    const f = join(this.dir, "journal.json");
    return existsSync(f) ? (JSON.parse(readFileSync(f, "utf8")) as JournalFile) : { format: 1, entries: [], redo: [] };
  }
  snapshot(): Snapshot {
    const f = join(this.dir, "snapshot.json");
    return existsSync(f) ? (JSON.parse(readFileSync(f, "utf8")) as Snapshot) : { format: 1, started: "", files: {} };
  }
  /** Whether a session is open: something was applied and not yet discarded or kept. */
  open = () => existsSync(join(this.dir, "snapshot.json"));

  /** Scenes whose file changed since the journal last wrote it. */
  changedOutside(): string[] {
    const snap = this.snapshot();
    return Object.entries(snap.files)
      .filter(([, s]) => shaOf(join(this.root, s.file)) !== s.current)
      .map(([id]) => id);
  }

  /** A scene's file as it is now, by sha256; "" when there is none. */
  sha(id: string): string {
    return /^[\w-]+$/.test(id) ? shaOf(this.sceneFile(id)) : "";
  }

  private guardOutside(ids: string[]): void {
    const changed = this.changedOutside().filter((id) => ids.includes(id));
    if (changed.length) throw new Refused(`changed outside the session since it last wrote them: ${changed.join(", ")}. Discard the session (studio discard --force), or keep it and start again`);
  }

  /** The scenes an operation reads: its own, and for a cut, every scene of the same script. */
  private touches(ops: Op[]): string[] {
    const ids = new Set<string>();
    for (const op of ops) {
      ids.add(op.scene);
      if (op.op === "new") {
        if (existsSync(this.sceneFile(op.scene))) throw new Refused(`new: the scene ${op.scene} exists; change it with operations`);
        continue;
      }
      if (ids.has(op.scene) && ops.some((o) => o.op === "new" && o.scene === op.scene)) continue;
      const f = this.read(op.scene);
      if (op.op === "cut-to-stage") for (const id of this.scenes()) if (this.read(id).script === f.script) ids.add(id);
    }
    return [...ids].sort();
  }

  /**
   * Applies operations by `who` as one batch: all of them or, if one is refused, none. With `dry`, says what would
   * change and writes nothing.
   */
  apply(ops: Op[], who: Who, opts: { note?: string; dry?: boolean; skipLocked?: boolean; lockOwner?: boolean } = {}): Outcome {
    if (!Array.isArray(ops) || !ops.length) throw new Refused("no operations to apply");
    const ids = this.touches(ops);
    this.guardOutside(ids);
    const files: Files = Object.fromEntries(ids.filter((id) => existsSync(this.sceneFile(id))).map((id) => [id, this.read(id)]));
    const j = this.journal();
    const seq0 = j.entries.length ? j.entries[j.entries.length - 1]!.seq : 0;
    const batch = Math.max(0, ...j.entries.map((e) => e.batch), ...j.redo.map((e) => e.batch)) + 1;
    const when = this.now().toISOString();
    const entries: Entry[] = [];
    const skipped: { op: Op; why: string }[] = [];
    const work = JSON.parse(JSON.stringify(files)) as Files;
    ops.forEach((op, i) => {
      try {
        const a = applyOp(work, op, who, this.ctx, { lockOwner: opts.lockOwner });
        entries.push({ seq: seq0 + entries.length + 1, batch, who, when, ...(opts.note ? { note: opts.note } : {}), op, changes: a.changes, ...(a.notes.length ? { notes: a.notes } : {}) });
      } catch (e) {
        // The agent's next pass keeps the owner's hand: an operation on what he locked is left out, and said.
        if (e instanceof Locked && opts.skipLocked) return void skipped.push({ op, why: e.message });
        if (e instanceof Refused) throw new Refused(ops.length > 1 ? `operation ${i + 1} of ${ops.length} (${op.op}): ${e.message}` : e.message);
        throw e;
      }
    });
    const scenes = [...new Set(entries.flatMap((e) => e.changes.map((c) => c.scene)))].sort();
    if (opts.dry || !entries.length) return { batch, entries, scenes, skipped };
    const snap = this.snapshot();
    snap.started ||= when;
    for (const id of scenes) {
      if (!snap.files[id]) {
        const f = this.sceneFile(id);
        const text = existsSync(f) ? readFileSync(f, "utf8") : null;
        snap.files[id] = { file: `content/scenes/${id}.json`, sha256: text === null ? "" : sha(text), text, current: text === null ? "" : sha(text) };
      }
    }
    // The journal first, then the files: a crash between them is seen as a change from outside, and asked about.
    j.entries.push(...entries);
    j.redo = [];
    this.write(scenes, work, snap);
    this.save(j, snap);
    return { batch, entries, scenes, skipped };
  }

  /** Writes the scenes as they are in `files`, or takes away those that are not there, and notes their sha256. */
  private write(ids: string[], files: Files, snap: Snapshot): void {
    for (const id of ids) snap.files[id]!.current = files[id] ? sha(fileText(files[id]!)) : "";
    for (const id of ids) {
      if (files[id]) writeWhole(this.sceneFile(id), fileText(files[id]!));
      else rmSync(this.sceneFile(id), { force: true });
    }
  }

  private save(j: JournalFile, snap: Snapshot): void {
    writeWhole(join(this.dir, "journal.json"), JSON.stringify(j, null, 1) + "\n");
    writeWhole(join(this.dir, "snapshot.json"), JSON.stringify(snap, null, 1) + "\n");
  }

  /** Puts a batch's changes into the files, forwards or back. */
  private step(entries: Entry[], back: boolean): { ids: string[]; files: Files; snap: Snapshot } {
    const changes = entries.flatMap((e) => e.changes);
    const ids = [...new Set(changes.map((c) => c.scene))].sort();
    this.guardOutside(ids);
    const files: Files = Object.fromEntries(ids.filter((id) => existsSync(this.sceneFile(id))).map((id) => [id, this.read(id)]));
    replay(files, changes, back);
    return { ids, files, snap: this.snapshot() };
  }

  /**
   * Takes the last batch back. Undefined if there is nothing to undo. With `by`, a batch somebody else made is refused
   * (`NotYours`): the editor asks the owner before it takes back what the agent did (#388).
   */
  undo(opts: { by?: Who } = {}): Outcome | undefined {
    const j = this.journal();
    const last = j.entries[j.entries.length - 1];
    if (!last) return undefined;
    const entries = j.entries.filter((e) => e.batch === last.batch);
    if (opts.by && last.who !== opts.by) throw new NotYours(entries);
    const { ids, files, snap } = this.step(entries, true);
    j.entries = j.entries.filter((e) => e.batch !== last.batch);
    j.redo.push(...entries);
    this.write(ids, files, snap);
    this.save(j, snap);
    return { batch: last.batch, entries, scenes: ids };
  }

  /** Applies the last undone batch again. */
  redo(): Outcome | undefined {
    const j = this.journal();
    const last = j.redo[j.redo.length - 1];
    if (!last) return undefined;
    const entries = j.redo.filter((e) => e.batch === last.batch);
    const { ids, files, snap } = this.step(entries, false);
    j.redo = j.redo.filter((e) => e.batch !== last.batch);
    j.entries.push(...entries);
    this.write(ids, files, snap);
    this.save(j, snap);
    return { batch: last.batch, entries, scenes: ids };
  }

  /**
   * Returns every touched scene to its text when the session began and ends the session. A scene changed from outside
   * is refused unless `force`; then it too goes back.
   */
  discard(opts: { force?: boolean } = {}): string[] {
    if (!this.open()) return [];
    const changed = this.changedOutside();
    if (changed.length && !opts.force) throw new Refused(`changed outside the session: ${changed.join(", ")}. Discard with --force to put them back too`);
    const snap = this.snapshot();
    for (const s of Object.values(snap.files)) {
      if (s.text === null) rmSync(join(this.root, s.file), { force: true });
      else writeWhole(join(this.root, s.file), s.text);
    }
    this.end();
    return Object.keys(snap.files).sort();
  }

  /** Forgets the session and leaves the files as they are (after a keep, #248). */
  end(): void {
    rmSync(this.dir, { recursive: true, force: true });
  }

  /** The applied entries, oldest first, optionally of one scene or one author. */
  history(filter: { scene?: string; who?: Who } = {}): Entry[] {
    return this.journal().entries.filter((e) => (!filter.scene || e.changes.some((c) => c.scene === filter.scene) || e.op.scene === filter.scene) && (!filter.who || e.who === filter.who));
  }
}
