/**
 * The studio tools as an MCP server (#298): `node src/studio/mcp.ts`, JSON-RPC over standard input and output, one
 * message per line. The same functions as `npm run studio -- …` (tools.ts). Whatever comes through here is the
 * agent's: there is no way to act as the owner, so locked objects stay refused.
 *
 * To use it from Claude Code on the owner's PC: `claude mcp add studio -- node src/studio/mcp.ts` in the repository.
 */

import { createInterface } from "node:readline";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Studio } from "./journal.ts";
import { allNotes, answerNote, noteLines } from "./notes.ts";
import { type Op } from "./ops.ts";
import { applyBatch, checkScenes, clip, historyLines, inspect, listScenes, readiness, stills } from "./tools.ts";

const ROOT = process.env.HANNIBAL_ROOT ? resolve(process.env.HANNIBAL_ROOT) : resolve(dirname(fileURLToPath(import.meta.url)), "../..");

const str = (description: string) => ({ type: "string", description });
const num = (description: string) => ({ type: "number", description });

export const TOOLS = [
  { name: "list_scenes", description: "Every scene: id, stage, script, seconds, groups, locked objects, when it is on screen.", inputSchema: { type: "object", properties: {} } },
  {
    name: "inspect", description: "A scene's beats and every thing in it with the target that names it in an operation; with a target, that thing as written; with at (seconds) and a group target, where its marks stand then.",
    inputSchema: { type: "object", properties: { scene: str("Scene id"), target: str('e.g. "groups/hanno", "camera/0", "places/crossing"'), at: num("Seconds into the scene") }, required: ["scene"] },
  },
  {
    name: "apply", description: "Applies a batch of operations (docs/features/scene-editor/formats.md#operations-and-the-journal-srcstudio) as the agent, all or none, journaled; then checks pace and ground. dry: say what would change, write nothing. Locked objects are refused.",
    inputSchema: { type: "object", properties: { ops: { type: "array", items: { type: "object" }, description: 'Operations, e.g. {"scene":"rhone-uebergang","op":"move","target":"groups/hanno/keys/1","by":[200,0]}' }, note: str("What the batch is for"), dry: { type: "boolean" }, skip_locked: { type: "boolean", description: "Leave out (and name) operations on what the owner locked instead of refusing the batch: for a later pass over a scene he adjusted" } }, required: ["ops"] },
  },
  { name: "history", description: "The journal, batch by batch: who, when, what.", inputSchema: { type: "object", properties: { scene: str("Only this scene"), who: { type: "string", enum: ["owner", "agent"] } } } },
  { name: "undo", description: "Takes the last batch back.", inputSchema: { type: "object", properties: {} } },
  { name: "ready", description: "Whether a scene may go to the owner: what to fix first (check, pace, ground, colour) and what he should know.", inputSchema: { type: "object", properties: { scene: str("Scene id") }, required: ["scene"] } },
  { name: "check", description: "The project's checks for these scenes.", inputSchema: { type: "object", properties: { scenes: { type: "array", items: { type: "string" } } }, required: ["scenes"] } },
  { name: "notes", description: "The owner's notes that wait for the agent, on scenes and on the campaign map, and what he chose to see of cities.", inputSchema: { type: "object", properties: {} } },
  { name: "answer_note", description: "Answers one of the owner's notes: what you did, in a German sentence, and what holds it (\"batch 12\", \"takes SET\", a pull request's address). He keeps or refuses it.", inputSchema: { type: "object", properties: { in: str("scenes/ID or map/STAGE"), note: str("The note's id"), text: str("What you did"), what: str("What holds it") }, required: ["in", "note", "text"] } },
  { name: "still", description: "Stills of a scene at these seconds (as the film draws them), as files in renders/studio/.", inputSchema: { type: "object", properties: { scene: str("Scene id"), seconds: { type: "array", items: { type: "number" } } }, required: ["scene", "seconds"] } },
  { name: "clip", description: "A short low-resolution clip from one second to another: frames and, where ffmpeg is, an mp4.", inputSchema: { type: "object", properties: { scene: str("Scene id"), from: num("Start, seconds"), to: num("End, seconds"), fps: num("Frames a second, 6 unless said") }, required: ["scene", "from", "to"] } },
];

type Args = Record<string, unknown>;

/** One tool call, as text for the agent. */
export async function callTool(root: string, name: string, a: Args): Promise<string> {
  switch (name) {
    case "list_scenes":
      return JSON.stringify(listScenes(root), null, 1);
    case "inspect":
      return JSON.stringify(inspect(root, String(a.scene), a.target === undefined ? undefined : String(a.target), a.at === undefined ? undefined : Number(a.at)), null, 1);
    case "apply": {
      const r = applyBatch(root, a.ops as Op[], "agent", { note: a.note as string | undefined, dry: a.dry === true, skipLocked: a.skip_locked === true });
      return [a.dry ? "Would apply (nothing written):" : `Batch ${r.batch}: ${r.scenes.join(", ")}`, ...r.lines, ...r.problems.flatMap((p) => [...p.errors.map((e) => `error ${p.scene}: ${e}`), ...p.warnings.map((w) => `warning ${p.scene}: ${w}`)])].join("\n");
    }
    case "history":
      return historyLines(new Studio(root).history({ scene: a.scene as string | undefined, who: a.who as "owner" | "agent" | undefined })).join("\n") || "Nothing in the journal.";
    case "undo": {
      const r = new Studio(root).undo();
      return r ? `Took back batch ${r.batch}: ${r.scenes.join(", ")}` : "Nothing to undo.";
    }
    case "ready":
      return JSON.stringify(readiness(root, String(a.scene)), null, 1);
    case "notes":
      return noteLines(allNotes(root)).join("\n");
    case "answer_note":
      answerNote(root, String(a.in), String(a.note), String(a.text ?? ""), a.what === undefined ? undefined : String(a.what));
      return `Answered ${a.note}.`;
    case "check":
      return JSON.stringify(checkScenes(root, a.scenes as string[]), null, 1);
    case "still":
      return (await stills(root, String(a.scene), (a.seconds as number[]).map(Number))).join("\n");
    case "clip": {
      const r = await clip(root, String(a.scene), Number(a.from), Number(a.to), a.fps === undefined ? 6 : Number(a.fps));
      return r.video ?? `${r.frames.length} frames:\n${r.frames.join("\n")}`;
    }
  }
  throw new Error(`no tool "${name}"`);
}

interface Request {
  jsonrpc: "2.0";
  id?: number | string;
  method: string;
  params?: { name?: string; arguments?: Args; protocolVersion?: string };
}

/** Answers one message; undefined for a notification. */
export async function answer(root: string, m: Request): Promise<object | undefined> {
  const ok = (result: object) => ({ jsonrpc: "2.0", id: m.id, result });
  if (m.id === undefined) return undefined;
  if (m.method === "initialize") return ok({ protocolVersion: m.params?.protocolVersion ?? "2025-06-18", capabilities: { tools: {} }, serverInfo: { name: "hannibal-studio", version: "1" } });
  if (m.method === "ping") return ok({});
  if (m.method === "tools/list") return ok({ tools: TOOLS });
  if (m.method === "tools/call") {
    try {
      return ok({ content: [{ type: "text", text: await callTool(root, m.params?.name ?? "", m.params?.arguments ?? {}) }] });
    } catch (e) {
      return ok({ content: [{ type: "text", text: (e as Error).message }], isError: true });
    }
  }
  return { jsonrpc: "2.0", id: m.id, error: { code: -32601, message: `no method ${m.method}` } };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  // Standard output carries the protocol alone: anything a tool prints goes to standard error.
  const write = process.stdout.write.bind(process.stdout);
  console.log = (...x: unknown[]) => console.error(...x);
  const lines = createInterface({ input: process.stdin });
  lines.on("line", async (line) => {
    if (!line.trim()) return;
    let m: Request;
    try {
      m = JSON.parse(line) as Request;
    } catch {
      write(JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "not JSON" } }) + "\n");
      return;
    }
    const a = await answer(ROOT, m);
    if (a) write(JSON.stringify(a) + "\n");
  });
}
