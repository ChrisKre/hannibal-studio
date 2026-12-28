/**
 * The owner's corrections teach the agent (#260): what the owner changed by hand in a studio session, the takes he
 * picked and the agent's changes he rejected become feedback on the storyboard of the scene, in the boxes of the
 * owner's storyboard feedback (src/scene/feedback.ts), kept in git as `content/corrections/BRIEF.json`.
 *
 * They reach the scene designer two ways: the next feedback round's Scene issue lists the ones no version has answered
 * yet, and `npm run storyboard -- lessons BRIEF` prints all of them as rules to read before the next version.
 * A version answers a correction as it answers a comment, in its `changes[].replies`, by the correction's id.
 */

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { type Brief } from "../scene/brief.ts";
import { type SceneFile } from "../scene/model.ts";
import { type Entry, Studio } from "./journal.ts";
import { describe, type Op } from "./ops.ts";
import { objectOf } from "./takes.ts";

export interface Correction {
  /** k- and a hash of scene, object, what and when: the same session recorded twice gives the same ids. */
  id: string;
  brief: string;
  /** The brief's version the owner corrected. */
  version: number;
  scene: string;
  object: string;
  /** How: by hand in the editor, a pick from a take, or a rejected change of the agent's. */
  how: "hand" | "pick" | "reject" | "lock";
  /** Storyboard feedback boxes (feedback.ts BOXES) the correction falls under. */
  boxes: string[];
  /** What changed, a line per change. */
  what: string[];
  /** The owner's reason, when he gave one. */
  why?: string;
  at: string;
}
export interface CorrectionsFile {
  format: 1;
  brief: string;
  corrections: Correction[];
}

/** The box an operation falls under: where things stand, when they move, how they look, what the camera does. */
export function boxesOf(op: Op, object: string): string[] {
  if (object === "camera" || object === "on_screen") return ["camera"];
  if (object === "texts") return ["read-time"];
  switch (op.op) {
    case "move":
      return ["logic"];
    case "retime":
      return ["pace"];
    case "replace":
      return ["off-style"];
    case "lock":
      return ["keep"];
    // Something was missing, or something was too much: the picture did not show what is told.
    case "add":
    case "remove":
      return ["mismatch"];
    case "fight":
    case "volley":
      return ["unclear"];
    case "set":
      // Picks and rejects come as whole fields: where things stand.
      return object.startsWith("groups/") || object.startsWith("places/") || op.target.startsWith("battles/") ? ["logic"] : [];
    case "key":
      return op.target.startsWith("groups/") ? ["logic"] : op.target === "time" || op.target === "moods" ? ["off-style"] : [];
    default:
      return [];
  }
}

/** Whose choice an entry carries: the owner's own hand, or the owner's picks and rejects applied by the agent. */
function howOf(e: Entry): Correction["how"] | null {
  if (e.op.op === "lock") return e.who === "owner" ? "lock" : null;
  if (e.op.op === "unlock") return null;
  // Picked and refused in the editor by himself, or by the agent on his word.
  if (e.note?.startsWith("The owner's picks")) return "pick";
  if (e.note?.startsWith("Rejected:")) return "reject";
  return e.who === "owner" ? "hand" : null;
}

const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
};

/** The briefs a scene is drawn for: the brief's own scene, or a card's. */
export function briefsOf(root: string, scene: string): { id: string; brief: Brief }[] {
  const d = join(root, "content", "briefs");
  if (!existsSync(d)) return [];
  return readdirSync(d).filter((f) => f.endsWith(".json")).sort().map((f) => ({ id: f.slice(0, -5), brief: JSON.parse(readFileSync(join(d, f), "utf8")) as Brief }))
    .filter(({ brief: b }) => b.scene === scene || b.beats.some((x) => x.scene === scene));
}

/** The owner's corrections in the session's journal, one per object and kind, for each brief of the scene. */
export function sessionCorrections(st: Studio, why?: string): Correction[] {
  const snap = st.snapshot();
  const by = new Map<string, Correction>();
  for (const e of st.journal().entries) {
    const how = howOf(e);
    if (!how) continue;
    for (const c of e.changes) {
      const before = snap.files[c.scene] ? (JSON.parse(snap.files[c.scene]!.text) as SceneFile) : undefined;
      const object = objectOf(before, c.path) || ("target" in e.op && e.op.target) || "file";
      for (const { id: brief, brief: b } of briefsOf(st.root, c.scene)) {
        const key = `${brief}|${c.scene}|${object}|${how}`;
        const x = by.get(key) ?? { id: "", brief, version: b.version, scene: c.scene, object, how, boxes: [], what: [], ...(why ? { why } : {}), at: e.when };
        // An owner's edit locks what it touches (#300): that lock says "keep this", not a change of its own.
        const lockOnly = how === "hand" && c.path[c.path.length - 1] === "locked";
        const lockedNow = (v: unknown) => typeof v === "object" && v !== null && (v as { locked?: boolean }).locked === true;
        const boxes = lockOnly ? ["keep"] : [...boxesOf(e.op, object), ...(how === "hand" && lockedNow(c.new) && !lockedNow(c.old) ? ["keep"] : [])];
        for (const box of boxes) if (!x.boxes.includes(box)) x.boxes.push(box);
        if (!lockOnly) x.what.push(describe(c).replace(`${c.scene}/`, ""));
        x.at = e.when;
        by.set(key, x);
      }
    }
  }
  return [...by.values()].map((x) => ({ ...x, what: x.what.slice(0, 12), id: `k-${hash(`${x.scene}|${x.object}|${x.how}|${x.what.join("\n")}|${x.at}`)}` }));
}

export const correctionsFile = (root: string, brief: string) => join(root, "content", "corrections", `${brief}.json`);

export function readCorrections(root: string, brief: string): CorrectionsFile {
  const f = correctionsFile(root, brief);
  return existsSync(f) ? (JSON.parse(readFileSync(f, "utf8")) as CorrectionsFile) : { format: 1, brief, corrections: [] };
}

/**
 * Adds the session's corrections to each brief's file (for a kept session, #248). A correction already there (the
 * same id) is not added twice. Returns what was added.
 */
export function recordCorrections(root: string, st: Studio, why?: string): Correction[] {
  const added: Correction[] = [];
  const byBrief = new Map<string, Correction[]>();
  for (const c of sessionCorrections(st, why)) (byBrief.get(c.brief) ?? byBrief.set(c.brief, []).get(c.brief)!).push(c);
  for (const [brief, cs] of byBrief) {
    const file = readCorrections(root, brief);
    const have = new Set(file.corrections.map((c) => c.id));
    const fresh = cs.filter((c) => !have.has(c.id));
    if (!fresh.length) continue;
    file.corrections.push(...fresh);
    mkdirSync(join(root, "content", "corrections"), { recursive: true });
    writeFileSync(correctionsFile(root, brief), JSON.stringify(file, null, 2) + "\n");
    added.push(...fresh);
  }
  return added;
}

/** The corrections no version of the brief has answered yet (by id in `changes[].replies`). */
export function openCorrections(root: string, brief: string, b?: Brief): Correction[] {
  const br = b ?? (JSON.parse(readFileSync(join(root, "content", "briefs", `${brief}.json`), "utf8")) as Brief);
  const said = new Set(br.changes.flatMap((c) => (c.replies ?? []).map((r) => r.comment)));
  return readCorrections(root, brief).corrections.filter((c) => !said.has(c.id));
}

const HOW = { hand: "changed by hand", pick: "picked from a take", reject: "rejected the agent's change to", lock: "locked" } as const;

/** One line per correction, for an issue or the lessons. */
export function correctionLine(c: Correction, check = true): string {
  const head = `${check ? "- [ ] " : "- "}**${c.scene}:${c.object}**, ${HOW[c.how]}${c.boxes.length ? ` (${c.boxes.join(", ")})` : ""}, v${c.version} (correction \`${c.id}\`)`;
  const why = c.why ? `\n  > ${c.why}` : "";
  return `${head}${why}\n${c.what.slice(0, 4).map((w) => `  - ${w}`).join("\n")}`;
}

/**
 * The lessons for the scene designer before the next version of a brief: every correction so far, grouped by box,
 * as rules, the open ones first. A rule is what the owner did, not a guess at why; his reason where he gave one.
 */
export function lessons(root: string, brief: string): string {
  const all = readCorrections(root, brief).corrections;
  if (!all.length) return `No corrections from the owner on ${brief} yet.`;
  const open = new Set(openCorrections(root, brief).map((c) => c.id));
  const groups = [...new Set(all.flatMap((c) => (c.boxes.length ? c.boxes : ["other"])))];
  const out = [`# What the owner corrected on ${brief}`, "", `Read these before the next version: do not undo them, and do the same where the same thing comes up again. ${open.size} not answered yet (answer each in the version's \`changes[].replies\`, by its id).`];
  for (const g of groups) {
    const xs = all.filter((c) => (c.boxes.length ? c.boxes.includes(g) : g === "other")).sort((a, b) => Number(open.has(b.id)) - Number(open.has(a.id)) || a.at.localeCompare(b.at));
    out.push("", `## ${g}`, "", ...xs.map((c) => correctionLine(c, false) + (open.has(c.id) ? "\n  - (not answered yet)" : "")));
  }
  return out.join("\n");
}
