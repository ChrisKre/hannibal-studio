/**
 * The studio tools (#298): what the agent uses to look into scenes and change them, the same operations the editor
 * makes (ops.ts), written to the same journal (journal.ts). The command line (cli.ts) and the MCP server (mcp.ts)
 * are two doors to these functions. Each returns plain data; printing is the door's business.
 */

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { checkProject, type Issue } from "../check/content.ts";
import { loadScene, sceneStills } from "../scene/command.ts";
import { readStage } from "../map/ground-pack.ts";
import { menProblems, menSpans } from "../scene/men-check.ts";
import { checkGround, placementProblems } from "../scene/stand-check.ts";
import { momentOf, type SceneFile } from "../scene/model.ts";
import { paceProblems, paceSpans } from "../scene/pace-check.ts";
import { type Entry, type Outcome, Studio } from "./journal.ts";
import { noteLines, readNotes } from "./notes.ts";
import { describe, getAt, type Op, pathOf, Refused, type Who } from "./ops.ts";
import { KITS } from "../kits/index.ts";

export interface SceneSummary {
  id: string;
  title: string;
  stage: string;
  script: string;
  status: string;
  seconds: number;
  groups: number;
  locked: number;
  /** The parts of the script's time this scene is on screen, or "always". */
  on_screen: string;
}

const countLocked = (v: unknown): number =>
  Array.isArray(v) ? v.reduce((n, x) => n + countLocked(x), 0) : v && typeof v === "object" ? (((v as { locked?: boolean }).locked === true ? 1 : 0) + Object.values(v).reduce((n: number, x) => n + countLocked(x), 0)) : 0;

/** Every scene with what it is on and how long it runs. */
export function listScenes(root: string): SceneSummary[] {
  const st = new Studio(root);
  return st.scenes().map((id) => {
    const f = st.read(id);
    let seconds = NaN;
    try {
      seconds = loadScene(root, id).seconds;
    } catch {
      // A scene that does not load is named by the check.
    }
    return {
      id, title: f.title, stage: f.stage, script: f.script, status: f.status ?? "film", seconds, groups: f.groups.length, locked: countLocked(f),
      on_screen: f.on_screen ? f.on_screen.map((s) => `${s.from}–${s.to}`).join(", ") : "always",
    };
  });
}

/** One line per thing in a scene, with the target that names it in an operation. */
function outline(f: SceneFile): string[] {
  const lock = (o: { locked?: boolean }) => (o.locked ? " [locked]" : "");
  const out: string[] = [];
  for (const [k, v] of Object.entries(f.places ?? {})) out.push(`places/${k}: at ${JSON.stringify(v.at)}${lock(v)}`);
  f.camera.forEach((k, i) => out.push(`camera/${i}: at "${k.at}" look ${JSON.stringify(k.look)} ${k.width_km} km${lock(k)}`));
  for (const g of f.groups) {
    out.push(`groups/${g.id}: ${g.element} ${g.side ?? ""} ×${g.count} (${g.basis})${lock(g)}`.replace("  ", " "));
    g.keys.forEach((k, i) => out.push(`  groups/${g.id}/keys/${i}: at "${k.at}"${k.seconds ? ` over ${k.seconds} s` : ""}${k.line ? " line" : ""}${k.points ? " points" : ""}${k.along ? ` along ${JSON.stringify(k.along)}` : ""}${k.alpha !== undefined ? ` alpha ${k.alpha}` : ""}${lock(k)}`));
  }
  f.texts.forEach((x, i) => out.push(`texts/${i}: "${x.text}" ${x.kind} ${x.from}–${x.to}${lock(x)}`));
  for (const [list, what] of [["fights", (x: { a: string; b: string; from: string }) => `${x.a} against ${x.b} from "${x.from}"`], ["battles", (x: { id: string; from: string; until?: string }) => `${x.id} from "${x.from}"${x.until ? ` until "${x.until}"` : ""}`], ...KITS.map((k) => [k.list, (x: Record<string, string>) => `${(k.groups?.(x) ?? []).map((g) => `${g} `).join("at ")}${k.times[0]} "${x[k.times[0]]}"`] as const), ["time", (x: { at: string; light: string }) => `at "${x.at}" ${x.light}`], ["moods", (x: { at: string; mood: string }) => `at "${x.at}" ${x.mood}`], ["troops", (x: { at: string; look: string }) => `at "${x.at}" ${x.look}`], ["realms", (x: { at: string; year: number | null }) => `at "${x.at}" ${x.year}`], ["sounds", (x: { id?: string; sound?: string; at?: string; until?: string; off?: boolean }) => (x.off ? `${x.id} off` : `${x.sound} at "${x.at}"${x.until ? ` until "${x.until}"` : ""}${x.id ? ` (${x.id})` : ""}`)]] as const)
    ((f as unknown as Record<string, Record<string, unknown>[]>)[list] ?? []).forEach((x, i) => out.push(`${list}/${i}: ${(what as (x: never) => string)(x as never)}${lock(x)}`));
  (f.on_screen ?? []).forEach((x, i) => out.push(`on_screen/${i}: ${x.from}–${x.to}${lock(x as { locked?: boolean })}`));
  return out;
}

export interface Inspection {
  scene: string;
  target?: string;
  /** The object in the file, as written. */
  value?: unknown;
  /** Without a target: every thing in the scene with its target. */
  outline?: string[];
  beats: { id: string; start: number; end: number; text: string }[];
  /** With `at`: where a group's marks stand then, in stage metres, and how visible they are. */
  marks?: { index: number; x: number; y: number; alpha: number }[];
  at?: number;
}

/** A scene, or one thing in it; with `at` seconds, a group's marks as drawn then. */
export function inspect(root: string, scene: string, target?: string, at?: number): Inspection {
  const st = new Studio(root);
  const f = st.read(scene);
  const s = loadScene(root, scene);
  const beats = s.beats.map((b) => ({ id: b.id, start: b.start, end: b.end, text: b.text }));
  if (!target) return { scene, outline: [...outline(f), ...noteLines([readNotes(root, `scenes/${scene}`)], true)], beats };
  const path = pathOf(f, target);
  const out: Inspection = { scene, target, value: getAt(f, path), beats };
  if (at !== undefined && path[0] === "groups") {
    const id = f.groups[path[1] as number]!.id;
    out.at = at;
    out.marks = momentOf(s, at).marks.filter((m) => m.group === id).map((m) => ({ index: m.index, x: Math.round(m.x), y: Math.round(m.y), alpha: Math.round(m.alpha * 100) / 100 }));
  }
  return out;
}

export interface Problems {
  scene: string;
  errors: string[];
  warnings: string[];
}

/** The scene's checks: the project check for its file (evidence, realms, pace, ground where the stage is built). */
export function checkScenes(root: string, scenes: string[]): Problems[] {
  const issues: Issue[] = checkProject(root, scenes.map((id) => `content/scenes/${id}.json`));
  return scenes.map((id) => {
    const mine = issues.filter((i) => i.where === `scenes/${id}` || i.where.startsWith(`scenes/${id} `));
    return { scene: id, errors: mine.filter((i) => i.level === "error").map((i) => i.text), warnings: mine.filter((i) => i.level === "warning").map((i) => i.text) };
  });
}

/** Pace and ground for scenes just changed, quickly: what an agent should fix before anyone looks. */
export function quickProblems(root: string, scenes: string[]): Problems[] {
  return scenes.map((id) => {
    const out: Problems = { scene: id, errors: [], warnings: [] };
    try {
      const s = loadScene(root, id);
      out.errors.push(...paceProblems(s, paceSpans(s)));
      if (readStage(root, s.file.stage)) out.errors.push(...placementProblems(root, s).problems);
      else out.warnings.push(`ground not checked: stage ${s.file.stage} is not built here`);
    } catch (e) {
      out.errors.push((e as Error).message);
    }
    return out;
  });
}

export interface Readiness {
  scene: string;
  ready: boolean;
  /** What stands in the way: each must be fixed before the owner is asked to look. */
  blockers: string[];
  /** What the owner should know when he looks. */
  notes: string[];
}

/**
 * Whether the agent may hand a scene to the owner (#300): the project's check for it, pace, ground (which needs the
 * built stage: a scene whose ground was not looked at is not ready), every single man (men-check.ts), one empire in one colour, and whether its brief is
 * approved. The agent fixes every blocker itself first.
 */
export function readiness(root: string, scene: string): Readiness {
  const out: Readiness = { scene, ready: false, blockers: [], notes: [] };
  let file: SceneFile;
  try {
    file = loadScene(root, scene).file as SceneFile;
  } catch (e) {
    out.blockers.push(`does not load: ${(e as Error).message}`);
    return out;
  }
  const [checked] = checkScenes(root, [scene]);
  out.blockers.push(...checked!.errors.map((e) => `check: ${e}`));
  const [quick] = quickProblems(root, [scene]);
  for (const e of quick!.errors) if (!out.blockers.includes(`check: ${e}`)) out.blockers.push(e);
  // Man by man takes a while, so only a scene that is sound otherwise is measured.
  if (readStage(root, file.stage) && !out.blockers.length) {
    const s = loadScene(root, scene);
    out.blockers.push(...menProblems(s, menSpans(s, checkGround(root, file.stage).on)));
  }
  if (!readStage(root, file.stage)) out.blockers.push(`ground not checked: stage ${file.stage} is not built here (npm run map -- build ${file.stage})`);
  const briefFile = join(root, "content", "briefs", `${file.script}.json`);
  if (!existsSync(briefFile)) out.notes.push(`no brief content/briefs/${file.script}.json: the scene was not made from an approved storyboard`);
  else {
    const b = JSON.parse(readFileSync(briefFile, "utf8")) as { approved: { version: number } | null; version: number };
    if (!b.approved) out.notes.push(`the brief (v${b.version}) is not approved yet: the scene stays a draft`);
    else if (b.approved.version !== b.version) out.notes.push(`the owner approved brief v${b.approved.version}; it is at v${b.version} now`);
  }
  const locked = countLocked(file);
  if (locked) out.notes.push(`${locked} objects locked by the owner, kept as he left them`);
  out.ready = out.blockers.length === 0;
  return out;
}

export interface Applied extends Outcome {
  lines: string[];
  problems: Problems[];
}

/** Applies a batch of operations by `who`, and checks pace and ground on what changed. */
export function applyBatch(root: string, ops: Op[], who: Who, opts: { note?: string; dry?: boolean; dir?: string; skipLocked?: boolean } = {}): Applied {
  const st = new Studio(root, opts.dir ? { dir: opts.dir } : {});
  const out = st.apply(ops, who, opts);
  const lines = [
    ...out.entries.flatMap((e) => [`${e.seq}. ${e.op.op} ${"target" in e.op ? e.op.target : e.op.scene}`, ...(e.op.op === "new" ? ["   a new scene"] : e.changes.map((c) => `   ${describe(c)}`)), ...(e.notes ?? []).map((n) => `   note: ${n}`)]),
    ...(out.skipped ?? []).map((x) => `left out (the owner's): ${x.why}`),
  ];
  return { ...out, lines, problems: opts.dry ? [] : quickProblems(root, out.scenes) };
}

/** The journal, one batch per block: who, when, note, and what each operation changed. */
export function historyLines(entries: Entry[]): string[] {
  const out: string[] = [];
  let batch = -1;
  for (const e of entries) {
    if (e.batch !== batch) {
      batch = e.batch;
      out.push(`batch ${e.batch}, ${e.who}, ${e.when}${e.note ? `: ${e.note}` : ""}`);
    }
    out.push(`  ${e.seq}. ${e.op.op} ${"target" in e.op ? e.op.target : e.op.scene} (${e.changes.length} change${e.changes.length === 1 ? "" : "s"})`);
  }
  return out;
}

/** Stills of a scene at seconds, into renders/studio/SCENE/. */
export async function stills(root: string, scene: string, times: number[], size = { w: 1280, h: 720 }): Promise<string[]> {
  const out = join(root, "renders", "studio", scene);
  const lines = await sceneStills(root, scene, times, size, out);
  return lines.map((l) => `renders/studio/${scene}/${l}`);
}

/**
 * A short clip: stills every 1/fps seconds from `from` to `to`, then, if ffmpeg is there, an mp4 of them at that rate
 * (renders/studio/clips/SCENE-FROM-TO.mp4). Low resolution unless said: it is for looking, not for the film.
 */
export async function clip(root: string, scene: string, from: number, to: number, fps = 6, size = { w: 640, h: 360 }): Promise<{ frames: string[]; video?: string }> {
  if (!(to > from)) throw new Refused("clip: the end comes after the start");
  if ((to - from) * fps > 600) throw new Refused("clip: at most 600 frames; shorten it or lower --fps");
  const times = Array.from({ length: Math.floor((to - from) * fps) + 1 }, (_, i) => Math.round((from + i / fps) * 1000) / 1000);
  const dir = join(root, "renders", "studio", "clips", `${scene}-${from}-${to}`);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const lines = await sceneStills(root, scene, times, size, dir);
  const names = lines.map((l) => l.split(" ")[0]!);
  const frames = names.map((n) => join(dir, n));
  try {
    const video = join(root, "renders", "studio", "clips", `${scene}-${from}-${to}.mp4`);
    // Frames in the order of their times; fixed threads, so the same frames give the same file.
    const list = join(dir, "frames.txt");
    writeFileSync(list, frames.map((f) => `file '${f}'\nduration ${1 / fps}`).join("\n") + "\n");
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", list, "-r", String(fps), "-threads", "1", "-pix_fmt", "yuv420p", "-c:v", "libx264", video]);
    return { frames, video };
  } catch {
    return { frames };
  }
}
