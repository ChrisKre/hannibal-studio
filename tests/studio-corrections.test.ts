/**
 * The owner's corrections teach the agent (#260): his hand edits, picks and rejects in a studio session become
 * corrections on the scene's storyboard, in the feedback boxes; the next round's Scene issue carries the unanswered
 * ones, and the lessons list all of them. An invented project in a temporary folder.
 */
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, test } from "node:test";
import { type Brief } from "../src/scene/brief.ts";
import { rounds } from "../src/scene/feedback.ts";
import { type SceneFile, type Script } from "../src/scene/model.ts";
import { correctionLine, lessons, openCorrections, readCorrections, recordCorrections, sessionCorrections } from "../src/studio/corrections.ts";
import { Studio } from "../src/studio/journal.ts";
import { type Context, fileText } from "../src/studio/ops.ts";
import { rejectBatch } from "../src/studio/takes.ts";

const script = { title: "t", beats: [{ id: "eins", text: "Ein zwei drei vier fünf sechs.", see: "x" }, { id: "zwei", text: "Sieben acht neun zehn elf zwölf.", see: "y" }] } as Script;
const scene = {
  format: 1, title: "t", script: "t", stage: "toy", timing: { words_per_minute: 120, pause: 0.5, tail: 1, how: "test" },
  places: { ford: { at: [2000, 2000], why: "chosen" } },
  camera: [{ at: "eins", look: [5000, 2500], width_km: 12 }],
  groups: [
    { id: "hanno", element: "counter.foot", side: "carthage", count: 3, basis: "source", keys: [{ at: "eins", line: [[1000, 1000], [1000, 2000]], alpha: 1 }] },
    { id: "boote", element: "boat", side: "carthage", count: 2, basis: "invented", size: 1.5, keys: [{ at: "eins", points: [[3000, 3000], [3100, 3000]], alpha: 1 }] },
  ],
  texts: [],
} as unknown as SceneFile;
const brief = { format: 1, script: "t", episode: "ep", scene: "a", version: 4, fidelity: "animatic", changes: [], approved: null, header: { stages: [], theme: "", light: "", counters: "", standards: "", effects: "", needs: [], open: [] }, beats: [] } as unknown as Brief;
const ctx: Context = { script: () => script };

const made: string[] = [];
afterEach(() => {
  while (made.length) rmSync(made.pop()!, { recursive: true, force: true });
});
function project() {
  const root = mkdtempSync(join(tmpdir(), "hannibal-corr-"));
  made.push(root);
  for (const d of ["scenes", "scripts", "briefs"]) mkdirSync(join(root, "content", d), { recursive: true });
  writeFileSync(join(root, "content", "scripts", "t.json"), JSON.stringify(script));
  writeFileSync(join(root, "content", "scenes", "a.json"), fileText(scene));
  writeFileSync(join(root, "content", "briefs", "s.json"), JSON.stringify(brief));
  let n = 0;
  const st = new Studio(root, { context: ctx, dir: join(root, ".studio", "session"), now: () => new Date(Date.UTC(2026, 11, 15, 10, 0, n++)) });
  return { root, st };
}

test("Corrections: the owner's hand, his rejects and his locks become corrections in boxes; the agent's own work does not", () => {
  const { root, st } = project();
  st.apply([{ scene: "a", op: "move", target: "groups/boote", by: [0, 400] }], "agent");
  // His hand would lock the general by itself (#300); here the lock comes later, by his own lock.
  st.apply([{ scene: "a", op: "move", target: "groups/hanno", by: [300, 0] }, { scene: "a", op: "retime", target: "groups/hanno", by: 1 }], "owner", { lockOwner: false });
  st.apply([{ scene: "a", op: "key", target: "camera", key: { at: "zwei", look: [3000, 3000], width_km: 6 } }], "owner");
  const r = rejectBatch(st, ["a:groups/boote"]);
  st.apply(r.ops, "agent", { note: r.note });
  st.apply([{ scene: "a", op: "lock", target: "groups/hanno" }], "owner");
  const cs = sessionCorrections(st, "Hanno kommt von Norden.");
  assert.deepEqual(cs.map((c) => [c.object, c.how, c.boxes.join("+")]), [
    ["groups/hanno", "hand", "logic+pace"],
    ["camera", "hand", "camera"],
    ["groups/boote", "reject", "logic"],
    ["groups/hanno", "lock", "keep"],
  ]);
  assert.ok(cs.every((c) => c.brief === "s" && c.version === 4 && c.why === "Hanno kommt von Norden."));
  // Recorded once: a second record of the same session adds nothing.
  assert.equal(recordCorrections(root, st, "Hanno kommt von Norden.").length, 4);
  assert.equal(recordCorrections(root, st, "Hanno kommt von Norden.").length, 0);
  assert.equal(readCorrections(root, "s").corrections.length, 4);
  assert.ok(existsSync(join(root, "content", "corrections", "s.json")));
});

test("Corrections: an owner's edit locks what it touches (#300), so the correction also says keep", () => {
  const { st } = project();
  st.apply([{ scene: "a", op: "move", target: "groups/hanno", by: [300, 0] }], "owner");
  const [c] = sessionCorrections(st);
  assert.deepEqual([c!.object, c!.how, c!.boxes.join("+")], ["groups/hanno", "hand", "logic+keep"]);
});

test("Corrections: the next round's Scene issue carries the unanswered ones; a version's reply answers one; lessons list all", () => {
  const { root, st } = project();
  st.apply([{ scene: "a", op: "move", target: "groups/hanno", by: [300, 0] }], "owner");
  st.apply([{ scene: "a", op: "key", target: "camera", key: { at: "zwei", look: [3000, 3000], width_km: 6 } }], "owner");
  const [hanno, cam] = recordCorrections(root, st);
  const fixes = { s: openCorrections(root, "s").map((c) => ({ id: c.id, line: correctionLine(c) })) };
  const docs = { episode: "ep", notes: { comments: [], requests: [{ to: "storyboard-round", brief: "s", version: 4, at: "2026-12-15T11:00:00Z" }] } };
  const [round] = rounds(docs, "https://example.invalid/page", fixes);
  const issue = round!.issues.find((i) => i.labels.includes("lane:scene"))!;
  assert.match(issue.body, /### What the owner corrected in the studio/);
  assert.match(issue.body, /\*\*a:groups\/hanno\*\*, changed by hand \(logic, keep\)/);
  assert.deepEqual(issue.comments, [hanno!.id, cam!.id]);
  // Version 5 answers the general's correction: only the camera stays open; the lessons still list both.
  const b = { ...brief, version: 5, changes: [{ version: 5, what: "x", answers: [], replies: [{ comment: hanno!.id, state: "answered" }] }] } as unknown as Brief;
  writeFileSync(join(root, "content", "briefs", "s.json"), JSON.stringify(b));
  assert.deepEqual(openCorrections(root, "s").map((c) => c.id), [cam!.id]);
  const text = lessons(root, "s");
  assert.match(text, /1 not answered yet/);
  assert.match(text, /## logic[^]*groups\/hanno/);
  assert.match(text, /## camera[^]*camera[^]*\(not answered yet\)/);
  assert.equal(lessons(root, "none"), "No corrections from the owner on none yet.");
  assert.equal(JSON.parse(readFileSync(join(root, "content", "corrections", "s.json"), "utf8")).format, 1);
});
