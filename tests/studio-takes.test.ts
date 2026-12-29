/**
 * Takes and accept per object (#302, #259): a take is an operation batch on a scene, shown object by object; the owner's
 * picks from two takes go in as one batch; a session's changes are listed by object with who made them, and rejected
 * per object. An invented project in a temporary folder.
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, test } from "node:test";
import { type SceneFile, type Script } from "../src/scene/model.ts";
import { Studio } from "../src/studio/journal.ts";
import { type Context, fileText, type Op } from "../src/studio/ops.ts";
import { changedObjects, lockErrors, pickBatch, readTakes, rejectBatch, sessionChanges, type Take, takeObjects, takeResult, takeRoot } from "../src/studio/takes.ts";

const script: Script = {
  title: "t",
  beats: [
    { id: "eins", text: "Ein zwei drei vier fünf sechs.", see: "Boats wait" },
    { id: "zwei", text: "Sieben acht neun zehn elf zwölf.", see: "They put to sea" },
  ],
} as Script;
const scene = (more: Partial<SceneFile> = {}): SceneFile => ({
  format: 1, title: "t", script: "t", stage: "toy", timing: { words_per_minute: 120, pause: 0.5, tail: 1, how: "test" },
  places: { ford: { at: [2000, 2000], why: "chosen" } },
  camera: [{ at: "eins", look: [5000, 2500], width_km: 12 }],
  groups: [
    { id: "hanno", element: "counter.foot", side: "carthage", count: 3, basis: "source", keys: [{ at: "eins", line: [[1000, 1000], [1000, 2000]], alpha: 1 }] },
    { id: "boote", element: "boat", side: "carthage", count: 2, basis: "invented", size: 1.5, keys: [{ at: "eins", points: [[3000, 3000], [3100, 3000]], alpha: 1 }] },
  ],
  texts: [{ text: "Rhône", from: "eins", to: "zwei", kind: "label", on: [2500, 2500] }],
  ...more,
} as SceneFile);
const ctx: Context = { script: () => script };
const sha = (t: string) => createHash("sha256").update(t).digest("hex");

const made: string[] = [];
afterEach(() => {
  while (made.length) rmSync(made.pop()!, { recursive: true, force: true });
});
function project(a = scene()) {
  const root = mkdtempSync(join(tmpdir(), "hannibal-takes-"));
  made.push(root);
  for (const d of ["scenes", "scripts", "takes"]) mkdirSync(join(root, "content", d), { recursive: true });
  writeFileSync(join(root, "content", "scripts", "t.json"), JSON.stringify(script));
  writeFileSync(join(root, "content", "scenes", "a.json"), fileText(a));
  const take = (id: string, label: string, ops: Op[], more: Partial<Take> = {}) => {
    const t: Take = { format: 1, scene: "a", set: "pins-1", label, note: `take ${label}`, answers: ["c1"], seconds: [1, 4], base: sha(readFileSync(join(root, "content", "scenes", "a.json"), "utf8")), by: "agent", made: "2026-12-15", ops, ...more };
    writeFileSync(join(root, "content", "takes", `${id}.json`), JSON.stringify(t, null, 2));
  };
  return { root, take, read: () => JSON.parse(readFileSync(join(root, "content", "scenes", "a.json"), "utf8")) as SceneFile };
}

const A: Op[] = [
  { scene: "a", op: "move", target: "groups/boote", by: [0, 500] },
  { scene: "a", op: "move", target: "places/ford", by: [100, 0] },
];
const B: Op[] = [
  { scene: "a", op: "move", target: "groups/boote", by: [0, -500] },
  { scene: "a", op: "move", target: "groups/hanno", by: [200, 0] },
  { scene: "a", op: "key", target: "camera", key: { at: "zwei", look: [3000, 3000], width_km: 6 } },
];

test("Takes: a take is shown object by object, on the scene as it is now, and never changes the scene", () => {
  const p = project();
  p.take("t-a", "A", A);
  const before = readFileSync(join(p.root, "content", "scenes", "a.json"), "utf8");
  const [t] = readTakes(p.root);
  const r = takeResult(p.root, t!, ctx);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.warnings, []);
  assert.deepEqual(r.objects.map((o) => [o.object, o.how]), [["places/ford", "changed"], ["groups/boote", "changed"]]);
  assert.equal(readFileSync(join(p.root, "content", "scenes", "a.json"), "utf8"), before, "the scene file is untouched");
  // The scene changes after the take was made: it says so, and shows the take on the scene as it is.
  writeFileSync(join(p.root, "content", "scenes", "a.json"), fileText(scene({ title: "other" })));
  assert.match(takeResult(p.root, t!, ctx).warnings[0]!, /changed since this take was made/);
});

test("Takes: a take that touches what the owner locked, or locks, is an error; a broken one is named", () => {
  const locked = scene();
  (locked.groups[1] as { locked?: boolean }).locked = true;
  const p = project(locked);
  p.take("t-a", "A", A);
  p.take("t-b", "B", [{ scene: "a", op: "lock", target: "groups/hanno" }], { label: "B" });
  p.take("t-c", "C", A, { seconds: [], note: "" });
  const [a, b, c] = readTakes(p.root).map((t) => takeResult(p.root, t, ctx));
  assert.match(a!.errors.join(), /refused: .*groups\/boote is locked by the owner|locked by the owner/);
  assert.match(b!.errors.join(), /only the owner/);
  assert.deepEqual(c!.errors, ["says nothing about what it tries (note)", "has no seconds to compare at"]);
});

test("Takes: the owner keeps the boats from A, the general and the camera from B, the ford as it is, in one batch", () => {
  const p = project();
  p.take("t-a", "A", A);
  p.take("t-b", "B", B);
  const b = pickBatch(p.root, { set: "pins-1", picks: { "a:groups/boote": "A", "a:groups/hanno": "B", "a:camera": "B", "a:places/ford": null } }, ctx);
  assert.deepEqual(b.ops.map((o) => (o as { field: string }).field), ["camera", "groups"], "one set per field, in the file's order");
  const st = new Studio(p.root, { context: ctx, dir: join(p.root, ".studio", "session") });
  st.apply(b.ops, "agent", { note: b.note });
  const f = p.read();
  assert.deepEqual(f.groups.find((g) => g.id === "boote")!.keys[0]!.points, [[3000, 3500], [3100, 3500]]);
  assert.deepEqual(f.groups.find((g) => g.id === "hanno")!.keys[0]!.line, [[1200, 1000], [1200, 2000]]);
  assert.equal(f.camera.length, 2);
  assert.deepEqual(f.places!.ford!.at, [2000, 2000], "the ford stays as it was");
  assert.deepEqual(f.groups.map((g) => g.id), ["hanno", "boote"], "the groups keep their order");
  assert.match(st.history()[0]!.note!, /groups\/boote from take A/);
  // One undo takes the picks back whole.
  st.undo();
  assert.equal(fileText(p.read()), fileText(scene()));
  // A pick of something the take does not change, or of a take that is not there, is refused.
  assert.throws(() => pickBatch(p.root, { set: "pins-1", picks: { "a:texts": "A" } }, ctx), /does not change it/);
  assert.throws(() => pickBatch(p.root, { set: "pins-1", picks: { "a:camera": "C" } }, ctx), /no take C/);
});

test("Takes: objects added or removed by a take come and go with the pick", () => {
  const base = scene();
  const next = takeObjects(base, scene({ groups: [base.groups[0]!, { ...base.groups[1]!, id: "floesse" }] }), ["groups/boote", "groups/floesse"]);
  assert.deepEqual(next.groups.map((g) => g.id), ["hanno", "floesse"]);
  assert.deepEqual(changedObjects("a", base, next).map((o) => [o.object, o.how]), [["groups/boote", "removed"], ["groups/floesse", "added"]]);
});

test("Takes: the picture of a take is drawn from a copy of the project whose scene is the take's", () => {
  const p = project();
  p.take("t-b", "B", B);
  const r = takeResult(p.root, readTakes(p.root)[0]!, ctx);
  const tr = takeRoot(p.root, r.files!);
  try {
    assert.equal(JSON.parse(readFileSync(join(tr.dir, "content", "scenes", "a.json"), "utf8")).camera.length, 2);
    assert.ok(existsSync(join(tr.dir, "content", "scripts", "t.json")), "everything else is the project's own");
    assert.equal(p.read().camera.length, 1, "the project's scene is untouched");
  } finally {
    tr.done();
  }
  assert.ok(!existsSync(tr.dir));
});

test("Review (#259): what changed since the session began, object by object, with who; reject puts one object back", () => {
  const p = project();
  const st = new Studio(p.root, { context: ctx, dir: join(p.root, ".studio", "session") });
  st.apply([{ scene: "a", op: "move", target: "groups/boote", by: [0, 500] }], "agent");
  st.apply([{ scene: "a", op: "move", target: "places/ford", by: [50, 0] }], "owner");
  st.apply([{ scene: "a", op: "lock", target: "groups/hanno" }], "owner");
  // The ford moved by his hand is locked by it (#300). An edit from outside the journal on the locked general: named, and an error.
  const f = p.read();
  f.groups[0]!.count = 9;
  writeFileSync(join(p.root, "content", "scenes", "a.json"), fileText(f));
  const xs = sessionChanges(st);
  assert.deepEqual(xs.map((x) => [x.object, x.by.join("+"), x.locked]), [["places/ford", "owner", true], ["groups/hanno", "owner+outside", true], ["groups/boote", "agent", false]]);
  assert.equal(lockErrors(xs).length, 1);
  assert.match(lockErrors(xs)[0]!, /a:groups\/hanno is locked by the owner/);
  // Rejecting the boats puts them back; the ford keeps the owner's move. (The file changed outside, so the
  // session writes only after a discard or keep; here the outside edit is undone by hand first.)
  f.groups[0]!.count = 3;
  writeFileSync(join(p.root, "content", "scenes", "a.json"), fileText(f));
  const r = rejectBatch(st, ["a:groups/boote"]);
  st.apply(r.ops, "agent", { note: r.note });
  const now = p.read();
  assert.deepEqual(now.groups.find((g) => g.id === "boote")!.keys[0]!.points, [[3000, 3000], [3100, 3000]]);
  assert.deepEqual(now.places!.ford!.at, [2050, 2000]);
  assert.deepEqual(sessionChanges(st).map((x) => x.object), ["places/ford", "groups/hanno"]);
});
