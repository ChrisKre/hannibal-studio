/**
 * `npm run studio -- …`: the studio tools on the command line (#298). Without a subcommand, the editor (#247).
 *
 *   list [--json]                                  every scene: stage, script, seconds, groups, locked objects
 *   inspect SCENE [TARGET] [--at SECONDS]          a scene's things with their targets, or one thing as written
 *                                                  (with --at, a group's marks as drawn then)
 *   op BATCH.json|- [--dry] [--note TEXT] [--skip-locked]
 *                                                  applies a batch of operations as the agent, all or none, and
 *                                                  checks pace and ground on what changed; with --skip-locked, the
 *                                                  operations on what the owner locked are left out and named
 *   ready SCENE…                                   whether a scene may go to the owner: check, pace, ground, colour
 *   history [SCENE] [--who owner|agent] [--json]   the journal, batch by batch
 *   undo | redo                                    the last batch back, or again
 *   discard [--force]                              every touched scene back as the session began
 *   check SCENE…                                   the project's checks for those scenes
 *   still SCENE SECONDS… [--size WxH]              stills into renders/studio/SCENE/
 *   clip SCENE FROM TO [--fps N] [--size WxH]      frames and a short mp4 into renders/studio/clips/
 *
 * A batch is `{ "note": "…", "ops": [ { "scene": "…", "op": "move", … }, … ] }` or a list of operations
 * (docs/content.md#operations-and-the-journal-srcstudio). From here the operations are the agent's; `--who owner`
 * needs the owner's own terminal, as `sign` does. The editor applies the owner's.
 */

import { readFileSync } from "node:fs";
import { Studio } from "./journal.ts";
import { type Op, Refused, type Who } from "./ops.ts";
import { applyBatch, checkScenes, clip, historyLines, inspect, listScenes, readiness, stills } from "./tools.ts";

/** `--name value` taken out of the arguments. */
function option(args: string[], name: string): string | undefined {
  const i = args.indexOf(name);
  if (i < 0) return undefined;
  const v = args[i + 1];
  if (v === undefined || v.startsWith("--")) throw new Refused(`${name} needs a value`);
  args.splice(i, 2);
  return v;
}
function flag(args: string[], name: string): boolean {
  const i = args.indexOf(name);
  if (i >= 0) args.splice(i, 1);
  return i >= 0;
}
function size(v: string | undefined): { w: number; h: number } | undefined {
  if (v === undefined) return undefined;
  const m = /^(\d+)x(\d+)$/.exec(v);
  if (!m) throw new Refused("--size takes WIDTHxHEIGHT, e.g. 1280x720");
  return { w: Number(m[1]), h: Number(m[2]) };
}

/** A batch from a file or standard input: a list of operations, or `{ note, ops }`. */
export function readBatch(text: string): { note?: string; ops: Op[] } {
  let v: unknown;
  try {
    v = JSON.parse(text);
  } catch (e) {
    throw new Refused(`the batch is not JSON: ${(e as Error).message}`);
  }
  if (Array.isArray(v)) return { ops: v as Op[] };
  const b = v as { note?: string; ops?: Op[]; who?: string };
  if (!b || !Array.isArray(b.ops)) throw new Refused('a batch is a list of operations, or { "note": "…", "ops": […] }');
  if (b.who && b.who !== "agent") throw new Refused('a batch cannot say who made it; the owner\'s operations come from the editor or from "--who owner" in his own terminal');
  return { note: b.note, ops: b.ops };
}

const print = (lines: string[]) => lines.forEach((l) => console.log(l));

export async function studioCommand(root: string, given: string[]): Promise<number> {
  const args = [...given];
  const sub = args[0] && !args[0].startsWith("--") ? args.shift()! : undefined;
  try {
    if (!sub || sub === "serve") {
      // The editor (#247), in its own module.
      const { serveStudio } = (await import("./serve.ts" as string)) as { serveStudio: (root: string, args: string[]) => Promise<number> };
      return await serveStudio(root, args);
    }
    if (sub === "list") {
      const json = flag(args, "--json");
      const scenes = listScenes(root);
      if (json) console.log(JSON.stringify(scenes, null, 1));
      else for (const s of scenes) console.log(`${s.id.padEnd(28)} ${s.stage.padEnd(15)} ${s.status.padEnd(6)} ${Number.isNaN(s.seconds) ? "does not load" : `${s.seconds.toFixed(1)} s`}  ${s.groups} groups${s.locked ? `, ${s.locked} locked` : ""}  on screen: ${s.on_screen}`);
      return 0;
    }
    if (sub === "inspect") {
      const at = option(args, "--at");
      const [scene, target] = args;
      if (!scene) throw new Refused("inspect SCENE [TARGET] [--at SECONDS]");
      const r = inspect(root, scene, target, at === undefined ? undefined : Number(at));
      if (r.outline) {
        print(r.beats.map((b) => `beat ${b.id.padEnd(22)} ${b.start.toFixed(2).padStart(7)} – ${b.end.toFixed(2).padStart(7)} s`));
        print(r.outline);
      } else console.log(JSON.stringify({ target: r.target, value: r.value, ...(r.marks ? { at: r.at, marks: r.marks } : {}) }, null, 1));
      return 0;
    }
    if (sub === "op" || sub === "apply") {
      const dry = flag(args, "--dry");
      const skipLocked = flag(args, "--skip-locked");
      const note = option(args, "--note");
      const who = (option(args, "--who") ?? "agent") as Who;
      if (who === "owner" && (!process.stdin.isTTY || !process.stdout.isTTY)) throw new Refused("--who owner needs the owner's own terminal, and refuses to run without one");
      if (who !== "owner" && who !== "agent") throw new Refused("--who is owner or agent");
      const file = args[0];
      if (!file) throw new Refused("op BATCH.json (or - for standard input) [--dry] [--note TEXT]");
      const batch = readBatch(readFileSync(file === "-" ? 0 : file, "utf8"));
      const r = applyBatch(root, batch.ops, who, { note: note ?? batch.note, dry, skipLocked });
      console.log(dry ? `Would apply, as ${who} (nothing written):` : `Batch ${r.batch}, as ${who}: ${r.scenes.join(", ") || "nothing changed"}`);
      print(r.lines);
      let errors = 0;
      for (const p of r.problems) {
        for (const e of p.errors) console.log(`error   ${p.scene}: ${e}`);
        for (const w of p.warnings) console.log(`warning ${p.scene}: ${w}`);
        errors += p.errors.length;
      }
      if (!dry) console.log(errors ? `${errors} problems to fix (npm run studio -- undo takes the batch back)` : "Pace and ground hold.");
      return errors ? 1 : 0;
    }
    if (sub === "history") {
      const json = flag(args, "--json");
      const who = option(args, "--who") as Who | undefined;
      const entries = new Studio(root).history({ scene: args[0], who });
      if (json) console.log(JSON.stringify(entries, null, 1));
      else print(entries.length ? historyLines(entries) : ["Nothing in the journal."]);
      return 0;
    }
    if (sub === "undo" || sub === "redo") {
      const st = new Studio(root);
      const r = sub === "undo" ? st.undo() : st.redo();
      console.log(r ? `${sub === "undo" ? "Took back" : "Applied again"} batch ${r.batch} (${r.entries.length} operations): ${r.scenes.join(", ")}` : `Nothing to ${sub}.`);
      return 0;
    }
    if (sub === "discard") {
      const back = new Studio(root).discard({ force: flag(args, "--force") });
      console.log(back.length ? `Back as the session began: ${back.join(", ")}` : "No session open.");
      return 0;
    }
    if (sub === "ready") {
      if (!args.length) throw new Refused("ready SCENE…");
      let blocked = 0;
      for (const id of args) {
        const r = readiness(root, id);
        console.log(r.ready ? `${id}: ready for the owner` : `${id}: not ready (${r.blockers.length})`);
        for (const b of r.blockers) console.log(`  fix: ${b}`);
        for (const n of r.notes) console.log(`  note: ${n}`);
        if (!r.ready) blocked++;
      }
      return blocked ? 1 : 0;
    }
    if (sub === "check") {
      if (!args.length) throw new Refused("check SCENE…");
      let errors = 0;
      for (const p of checkScenes(root, args)) {
        for (const e of p.errors) console.log(`error   ${p.scene}: ${e}`);
        for (const w of p.warnings) console.log(`warning ${p.scene}: ${w}`);
        if (!p.errors.length) console.log(`${p.scene}: no errors`);
        errors += p.errors.length;
      }
      return errors ? 1 : 0;
    }
    if (sub === "still") {
      const sz = size(option(args, "--size"));
      const [scene, ...times] = args;
      if (!scene || !times.length) throw new Refused("still SCENE SECONDS… [--size WxH]");
      print(await stills(root, scene, times.map(Number), sz));
      return 0;
    }
    if (sub === "clip") {
      const sz = size(option(args, "--size"));
      const fps = Number(option(args, "--fps") ?? 6);
      const [scene, from, to] = args;
      if (!scene || from === undefined || to === undefined) throw new Refused("clip SCENE FROM TO [--fps N] [--size WxH]");
      const r = await clip(root, scene, Number(from), Number(to), fps, sz);
      console.log(r.video ? r.video : `${r.frames.length} frames (no ffmpeg here, so no mp4): ${r.frames[0] ?? ""} …`);
      return 0;
    }
  } catch (e) {
    console.error((e as Error).message);
    return 1;
  }
  console.error("Usage: studio [serve] | list | inspect SCENE [TARGET] [--at S] | op BATCH.json [--dry] [--skip-locked] | ready SCENE… | history [SCENE] | undo | redo | discard [--force] | check SCENE… | still SCENE S… | clip SCENE FROM TO");
  return 1;
}
