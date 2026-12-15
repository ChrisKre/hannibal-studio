/**
 * The operation layer (#297): named operations on scene files, the journal with who made each change, undo, redo,
 * discard, history and locks. An invented project in a temporary folder: one script, two scenes on two stages.
 */
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { type SceneFile, type Script } from "../src/scene/model.ts";
import { Studio } from "../src/studio/journal.ts";
import { applyOp, type Context, diff, type Files, fileText, type Op, Refused, replay, shiftTime } from "../src/studio/ops.ts";

const script: Script = {
  title: "t",
  beats: [
    { id: "eins", text: "Ein zwei drei vier fünf sechs.", see: "Boats wait" },
    { id: "zwei", text: "Sieben acht neun zehn elf zwölf.", see: "They put to sea" },
    { id: "drei", text: "Dreizehn vierzehn fünfzehn sechzehn siebzehn achtzehn.", see: "They land" },
  ],
} as Script;
// 6 words at 120 a minute = 3 s, + 0.5 pause: beats at 0, 3.5 and 7; 11.5 s in all.
const scene = (more: Partial<SceneFile> = {}): SceneFile => ({
  format: 1, title: "t", script: "t", stage: "toy", timing: { words_per_minute: 120, pause: 0.5, tail: 1, how: "test" },
  places: { ford: { at: [2000, 2000], why: "chosen" } },
  camera: [{ at: "eins", look: [5000, 2500], width_km: 12 }, { at: "drei", seconds: 2, look: "ford", width_km: 6 }],
  groups: [
    { id: "hanno", element: "counter.foot", side: "carthage", count: 3, basis: "source", keys: [{ at: "eins", line: [[1000, 1000], [1000, 2000]], alpha: 1 }, { at: "zwei", seconds: 2, line: ["ford", { place: "ford", shift: [0, 900] }] }] },
    { id: "boote", kind: "boats", count: 2, basis: "invented", size: 1.5, keys: [{ at: "eins", points: [[3000, 3000], [3100, 3000]], alpha: 1 }] },
    { id: "gallier", element: "counter.foot", side: "gauls", count: 2, basis: "invented", keys: [{ at: "eins", line: [[4000, 1000], [4000, 1500]], alpha: 1 }] },
  ],
  texts: [{ text: "Rhône", from: "eins", to: "zwei", kind: "label", on: [2500, 2500] }],
  ...more,
} as SceneFile);
const ctx: Context = { script: () => script };
const files = (): Files => ({ a: scene(), b: scene({ stage: "near", on_screen: [{ from: "eins", to: "drei", why: "close" }] }) });

const ops: Op[] = [
  { scene: "a", op: "move", target: "groups/hanno/keys/0", by: [100, -50] },
  { scene: "a", op: "move", target: "places/ford", to: [2100, 2050] },
  { scene: "a", op: "retime", target: "groups/hanno", by: 1.5 },
  { scene: "a", op: "replace", target: "groups/boote", element: "raft" },
  { scene: "a", op: "key", target: "camera", key: { at: "zwei +1", look: [4000, 2000], width_km: 8, seconds: 1 } },
  { scene: "a", op: "fight", fight: { a: "hanno", b: "gallier", from: "drei", to: "drei +3", loser: "gallier", assume: "test" } },
  { scene: "a", op: "volley", volley: { at: "zwei", shooters: "gallier", target: "hanno", assume: "test" } },
  { scene: "a", op: "cut-to-stage", from: "zwei", to: "zwei +2", why: "the river up close" },
  { scene: "a", op: "add", target: "texts", value: { text: "Furt", from: "drei", to: "drei +2", kind: "label", on: "ford" } },
  { scene: "a", op: "set", target: "groups/gallier", field: "note", value: "on the far bank" },
];

test("Ops: the same operations on the same files give the same bytes, twice", () => {
  const run = () => {
    const f = files();
    for (const op of ops) applyOp(f, op, "agent", ctx);
    return Object.values(f).map(fileText).join("");
  };
  assert.equal(run(), run());
});

test("Ops: each operation does what it says", () => {
  const f = files();
  for (const op of ops) applyOp(f, op, "agent", ctx);
  const a = f.a!;
  const hanno = a.groups[0]!;
  assert.deepEqual(hanno.keys[0]!.line, [[1100, 950], [1100, 1950]], "moved by metres");
  assert.deepEqual(a.places!.ford!.at, [2100, 2050], "a named place moved");
  assert.deepEqual(hanno.keys.map((k) => k.at), ["eins +1.5", "zwei +1.5"], "the group's keys moved later");
  assert.equal(a.groups[1]!.element, "raft");
  assert.equal(a.groups[1]!.kind, "boats", "the old kind follows the new element");
  assert.deepEqual(a.camera.map((k) => k.at), ["eins", "zwei +1", "drei"], "a new key goes in time order");
  assert.equal(a.fights!.length, 1);
  assert.equal(a.volleys!.length, 1);
  assert.deepEqual(a.on_screen, [{ from: "zwei", to: "zwei +2", why: "the river up close" }]);
  assert.deepEqual(f.b!.on_screen, [{ from: "eins", to: "zwei", why: "close" }, { from: "zwei +2", to: "drei", why: "close" }], "the other scene gives the time up");
  assert.equal(a.texts.length, 2);
  assert.equal(a.groups[2]!.note, "on the far bank");
});

test("Ops: a key at a time that has one merges into it", () => {
  const f = files();
  applyOp(f, { scene: "a", op: "key", target: "groups/hanno/keys", key: { at: "zwei", alpha: 0.5 } }, "agent", ctx);
  assert.equal(f.a!.groups[0]!.keys.length, 2);
  assert.equal(f.a!.groups[0]!.keys[1]!.alpha, 0.5);
  assert.equal(f.a!.groups[0]!.keys[1]!.seconds, 2);
});

test("Ops: a change the renderer cannot read is refused and changes nothing", () => {
  const f = files();
  const before = fileText(f.a!);
  assert.throws(() => applyOp(f, { scene: "a", op: "retime", target: "camera/1", at: "vier" }, "agent", ctx), Refused);
  assert.throws(() => applyOp(f, { scene: "a", op: "fight", fight: { a: "hanno", b: "niemand", from: "drei", to: "drei +1", loser: "hanno", assume: "x" } }, "agent", ctx), /names no group/);
  assert.throws(() => applyOp(f, { scene: "a", op: "fight", fight: { a: "hanno", b: "gallier", from: "drei", to: "drei +1", loser: "hanno" } }, "agent", ctx), /facts/);
  assert.throws(() => applyOp(f, { scene: "a", op: "replace", target: "groups/hanno", element: "ship", side: "gauls" }, "agent", ctx), Refused);
  assert.throws(() => applyOp(f, { scene: "a", op: "move", target: "groups/hanno/keys/0", to: "nowhere" }, "agent", ctx), Refused);
  assert.throws(() => applyOp(f, { scene: "a", op: "remove", target: "groups" }, "agent", ctx), Refused);
  assert.throws(() => applyOp(f, { scene: "a", op: "jump" } as never, "agent", ctx), /no operation/);
  assert.equal(fileText(f.a!), before);
});

test("Locks: the agent cannot change, reach into or remove what the owner locked; only the owner locks and unlocks", () => {
  const f = files();
  assert.throws(() => applyOp(f, { scene: "a", op: "lock", target: "groups/hanno" }, "agent", ctx), /owner/);
  applyOp(f, { scene: "a", op: "lock", target: "groups/hanno" }, "owner", ctx);
  assert.equal(f.a!.groups[0]!.locked, true);
  for (const op of [
    { scene: "a", op: "move", target: "groups/hanno/keys/0", by: [1, 1] },
    { scene: "a", op: "retime", target: "groups/hanno", by: 1 },
    { scene: "a", op: "key", target: "groups/hanno/keys", key: { at: "drei", alpha: 0 } },
    { scene: "a", op: "remove", target: "groups/hanno" },
    { scene: "a", op: "set", target: "groups/hanno", field: "count", value: 4 },
    { scene: "a", op: "unlock", target: "groups/hanno" },
  ] as Op[])
    assert.throws(() => applyOp(f, op, "agent", ctx), Refused, op.op);
  // The rest of the scene stays the agent's.
  applyOp(f, { scene: "a", op: "move", target: "groups/gallier/keys/0", by: [10, 0] }, "agent", ctx);
  // A locked key inside an unlocked list: removing the list's group would remove it.
  applyOp(f, { scene: "a", op: "lock", target: "groups/gallier/keys/0" }, "owner", ctx);
  assert.throws(() => applyOp(f, { scene: "a", op: "remove", target: "groups/gallier" }, "agent", ctx), /locked/);
  // The owner's hand may change it, and unlock it.
  applyOp(f, { scene: "a", op: "move", target: "groups/hanno/keys/0", by: [1, 1] }, "owner", ctx);
  applyOp(f, { scene: "a", op: "unlock", target: "groups/hanno" }, "owner", ctx);
  assert.equal(f.a!.groups[0]!.locked, undefined);
});

test("Ops: changes replayed backwards give the bytes back, a field added or removed included", () => {
  const f = files();
  const before = fileText(f.a!);
  const all = ops.flatMap((op) => applyOp(f, op, "agent", ctx).changes);
  replay(f, all, true);
  assert.equal(fileText(f.a!), before);
  assert.deepEqual(diff("x", { o: { a: 1, b: 2 } }, { o: { a: 1, c: 2 } }), [{ scene: "x", path: ["o"], old: { a: 1, b: 2 }, new: { a: 1, c: 2 } }], "a field added or removed changes its object whole, so undo keeps the order");
});

test("Times: a shift keeps the beat and its end, and drops a zero offset", () => {
  assert.equal(shiftTime("zwei", 1.5), "zwei +1.5");
  assert.equal(shiftTime("zwei +1.5", -1.5), "zwei");
  assert.equal(shiftTime("zwei.end -1", -0.25), "zwei.end -1.25");
  assert.equal(shiftTime("3", 2), "5");
});

function project(): string {
  const root = mkdtempSync(join(tmpdir(), "studio-"));
  mkdirSync(join(root, "content", "scenes"), { recursive: true });
  mkdirSync(join(root, "content", "scripts"), { recursive: true });
  writeFileSync(join(root, "content", "scripts", "t.json"), JSON.stringify(script));
  for (const [id, f] of Object.entries(files())) writeFileSync(join(root, "content", "scenes", `${id}.json`), fileText(f));
  return root;
}
const text = (root: string, id: string) => readFileSync(join(root, "content", "scenes", `${id}.json`), "utf8");
const clock = () => {
  let n = 0;
  return () => new Date(Date.UTC(2026, 11, 15, 10, 0, n++));
};

test("Journal: every operation is written with who, when and old and new values; undo, redo and history run on it", () => {
  const root = project();
  try {
    const st = new Studio(root, { now: clock() });
    const [a0, b0] = [text(root, "a"), text(root, "b")];
    const one = st.apply(ops.slice(0, 2), "agent", { note: "first pass" });
    assert.equal(one.batch, 1);
    assert.deepEqual(one.entries.map((e) => [e.seq, e.who, e.when, e.note]), [[1, "agent", "2026-12-15T10:00:00.000Z", "first pass"], [2, "agent", "2026-12-15T10:00:00.000Z", "first pass"]]);
    assert.deepEqual(one.entries[1]!.changes, [{ scene: "a", path: ["places", "ford", "at", 0], old: 2000, new: 2100 }, { scene: "a", path: ["places", "ford", "at", 1], old: 2000, new: 2050 }]);
    const two = st.apply([ops[7]!], "owner");
    assert.deepEqual(two.scenes, ["a", "b"], "a cut changes both scenes of the script");
    assert.deepEqual(st.history().map((e) => [e.batch, e.who, e.op.op]), [[1, "agent", "move"], [1, "agent", "move"], [2, "owner", "cut-to-stage"]]);
    assert.deepEqual(st.history({ who: "owner" }).map((e) => e.seq), [3]);
    const a1 = text(root, "a");
    assert.equal(st.undo()!.batch, 2, "undo takes the last batch back whole");
    assert.equal(text(root, "b"), b0);
    assert.equal(st.undo()!.batch, 1);
    assert.equal(text(root, "a"), a0, "back to the bytes it began with");
    assert.equal(st.undo(), undefined);
    st.redo();
    st.redo();
    assert.equal(text(root, "a"), a1);
    assert.equal(st.history().length, 3);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("Journal: a refused batch writes nothing; a dry run says what would change and writes nothing", () => {
  const root = project();
  try {
    const st = new Studio(root, { now: clock() });
    const a0 = text(root, "a");
    assert.throws(() => st.apply([ops[0]!, { scene: "a", op: "retime", target: "camera/1", at: "vier" }], "agent"), /operation 2 of 2/);
    assert.equal(text(root, "a"), a0);
    assert.equal(st.open(), false);
    const dry = st.apply([ops[0]!], "agent", { dry: true });
    assert.equal(dry.entries[0]!.changes.length, 4);
    assert.equal(text(root, "a"), a0);
    assert.equal(st.history().length, 0);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("Journal: discard puts every touched file back as it began; a change from outside is never overwritten unasked", () => {
  const root = project();
  try {
    const st = new Studio(root, { now: clock() });
    const [a0, b0] = [text(root, "a"), text(root, "b")];
    st.apply(ops, "agent");
    assert.notEqual(text(root, "a"), a0);
    // Someone edits a scene by hand while the session is open.
    writeFileSync(join(root, "content", "scenes", "b.json"), text(root, "b").replace('"close"', '"nah"'));
    assert.deepEqual(st.changedOutside(), ["b"]);
    assert.throws(() => st.apply([ops[7]!], "agent"), /changed outside/);
    assert.throws(() => st.undo(), /changed outside/);
    assert.throws(() => st.discard(), /--force/);
    assert.deepEqual(st.discard({ force: true }), ["a", "b"]);
    assert.equal(text(root, "a"), a0);
    assert.equal(text(root, "b"), b0);
    assert.equal(st.open(), false);
    // A new journal on the same folder starts from nothing, and a restart picks up an open one.
    st.apply([ops[0]!], "agent");
    assert.equal(new Studio(root, { now: clock() }).history().length, 1, "the journal survives a restart");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("Owner's hand: what the owner moves, retimes, keys, replaces or adds is locked; lock and remove lock nothing", () => {
  const f = files();
  applyOp(f, { scene: "a", op: "move", target: "groups/hanno/keys/0", by: [10, 0] }, "owner", ctx);
  assert.equal(f.a!.groups[0]!.keys[0]!.locked, true, "the key moved");
  assert.equal(f.a!.groups[0]!.locked, undefined, "not the whole group");
  applyOp(f, { scene: "a", op: "key", target: "camera", key: { at: "zwei", look: [4000, 2000], width_km: 8 } }, "owner", ctx);
  assert.equal(f.a!.camera.find((k) => k.at === "zwei")!.locked, true);
  applyOp(f, { scene: "a", op: "retime", target: "camera/0", by: 0.5 }, "owner", ctx);
  assert.equal(f.a!.camera.find((k) => k.at === "eins +0.5")!.locked, true, "found after the list is sorted again");
  applyOp(f, { scene: "a", op: "replace", target: "groups/boote", element: "raft" }, "owner", ctx);
  assert.equal(f.a!.groups[1]!.locked, true);
  applyOp(f, { scene: "a", op: "add", target: "texts", value: { text: "Furt", from: "drei", to: "drei +2", kind: "label", on: "ford" } }, "owner", ctx);
  assert.equal(f.a!.texts[1]!.locked, true);
  applyOp(f, { scene: "a", op: "remove", target: "texts/0" }, "owner", ctx);
  assert.equal(f.a!.texts.length, 1);
  const g = files();
  applyOp(g, { scene: "a", op: "move", target: "places/ford", by: [1, 1] }, "owner", ctx, { lockOwner: false });
  assert.equal(g.a!.places!.ford!.locked, undefined, "the editor may switch it off");
});

test("Intentions move and retime with their group; an intention retimed alone takes its contact and fade along", () => {
  const f = files();
  (f.a as unknown as { intents: unknown[] }).intents = [
    { id: "steht", do: "hold", group: "gallier", from: "eins", at: { line: [[4000, 1000], [4000, 1500]] } },
    { id: "kampf", do: "attack", group: "gallier", from: "zwei", contact: "zwei +1", to: "drei", via: ["ford"], target: "hanno", vanish: { at: "drei +1" }, assume: "test" },
  ];
  const before = fileText(f.a!);
  applyOp(f, { scene: "a", op: "retime", target: "groups/gallier", by: 0.5 }, "agent", ctx);
  applyOp(f, { scene: "a", op: "move", target: "groups/gallier", by: [100, 0] }, "agent", ctx);
  const [hold, attack] = (f.a as unknown as { intents: Record<string, unknown>[] }).intents;
  assert.equal(hold!.from, "eins +0.5");
  assert.deepEqual(hold!.at, { line: [[4100, 1000], [4100, 1500]] });
  assert.deepEqual([attack!.from, attack!.contact, attack!.to, attack!.vanish], ["zwei +0.5", "zwei +1.5", "drei +0.5", { at: "drei +1.5" }]);
  assert.deepEqual(attack!.via, [{ place: "ford", shift: [100, 0] }]);
  applyOp(f, { scene: "a", op: "retime", target: "intents/kampf", by: -0.5 }, "agent", ctx);
  assert.deepEqual([attack!.from, attack!.contact, attack!.to, attack!.vanish], ["zwei", "zwei +1", "drei", { at: "drei +1" }]);
  assert.notEqual(fileText(f.a!), before);
});

test("Journal: a new scene, undone and discarded, leaves no file; the agent's later pass skips what the owner locked", () => {
  const root = project();
  try {
    const st = new Studio(root, { now: clock() });
    assert.throws(() => st.apply([{ scene: "a", op: "new", value: scene() }], "agent"), /exists/);
    st.apply([{ scene: "c", op: "new", value: scene({ title: "neu" }) }, { scene: "c", op: "move", target: "places/ford", by: [5, 5] }], "agent", { note: "first pass" });
    assert.equal(st.read("c").title, "neu");
    assert.deepEqual(st.read("c").places!.ford!.at, [2005, 2005]);
    st.undo();
    assert.equal(st.scenes().includes("c"), false, "undo takes the new scene away");
    st.redo();
    assert.equal(st.read("c").title, "neu");
    // The owner adjusts; the agent's next pass leaves his hand and does the rest.
    st.apply([{ scene: "c", op: "move", target: "groups/hanno/keys/0", by: [50, 0] }], "owner");
    const pass: Op[] = [{ scene: "c", op: "move", target: "groups/hanno/keys/0", by: [-50, 0] }, { scene: "c", op: "move", target: "groups/gallier/keys/0", by: [20, 0] }];
    assert.throws(() => st.apply(pass, "agent"), /locked by the owner/);
    const r = st.apply(pass, "agent", { skipLocked: true });
    assert.equal(r.entries.length, 1);
    assert.equal(r.skipped!.length, 1);
    assert.match(r.skipped![0]!.why, /locked by the owner/);
    assert.deepEqual(st.read("c").groups[0]!.keys[0]!.line, [[1050, 1000], [1050, 2000]], "his hand stays");
    assert.deepEqual(st.discard(), ["c"]);
    assert.equal(st.scenes().includes("c"), false, "discard takes the new scene away");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
