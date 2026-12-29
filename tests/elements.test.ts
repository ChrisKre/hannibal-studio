/**
 * The element catalogue (#182) and cast lists (#185): who and what split, unknown elements refused, the counter rule,
 * evidence per entry. Invented briefs and groups with known answers.
 */
import style from "../data/block-style.json" with { type: "json" };
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { blockElementsOf, canvasPath, elementsOf, legacyOf } from "../src/app/pages.ts";
import { BLOCK_ELEMENTS } from "../src/scene/block-elements.ts";
import { NO_CANVAS, ZOOMS } from "../src/scene/canvas.ts";
import { type Brief, castHash, castProblems, type CastEntry } from "../src/scene/brief.ts";
import { elementOf, ELEMENTS } from "../src/scene/elements.ts";
import { SIDES } from "../src/scene/settings.ts";
import { GROUP_KINDS, KIND_ELEMENT, type Group, whoAndWhat } from "../src/scene/model.ts";

test("Catalogue: ids are unique, sides and params are well formed", () => {
  assert.equal(new Set(ELEMENTS.map((e) => e.id)).size, ELEMENTS.length);
  for (const e of ELEMENTS) {
    if (e.sides !== "any") for (const s of e.sides) assert.ok(SIDES.includes(s), `${e.id}: side ${s}`);
    assert.ok(e.verbs.length, `${e.id}: no verbs`);
    for (const p of e.params) if (p.range) assert.ok(p.range[0] <= p.range[1], `${e.id}.${p.name}`);
  }
  assert.throws(() => elementOf("dragon"), /no element "dragon" in the catalogue/);
});

const group = (g: Partial<Group>): Group => ({ id: "g", count: 1, basis: "invented", keys: [], ...g }) as Group;

test("Who and what: every old kind becomes an element and a side and back; unknown elements and wrong sides are refused", () => {
  for (const k of GROUP_KINDS) {
    const g = whoAndWhat(group({ kind: k }));
    assert.equal(g.element, KIND_ELEMENT[k].element);
    assert.equal(g.side, KIND_ELEMENT[k].side);
    // Named the new way, the drawing code gets the same kind back.
    const again = whoAndWhat(group({ element: g.element, side: g.side, ...(g.for ? { for: g.for } : {}) }));
    assert.equal(again.kind, k, `${k} via ${g.element}/${g.side}`);
  }
  assert.equal(whoAndWhat(group({ element: "counter.foot", side: "rome" })).kind, "romans");
  assert.equal(whoAndWhat(group({ element: "raft", side: "carthage" })).kind, "boats");
  assert.throws(() => whoAndWhat(group({ element: "dragon", side: "carthage" })), /no element "dragon"/);
  assert.throws(() => whoAndWhat(group({ element: "elephant", side: "rome" })), /cannot be on side "rome"/);
  assert.throws(() => whoAndWhat(group({ element: "caption", side: "neutral" })), /not drawn as a group/);
  assert.throws(() => whoAndWhat(group({ element: "counter.foot" })), /name an element and a side/);
});

const brief = (cast: CastEntry[], extra: object = {}): Brief =>
  ({ format: 1, script: "s", episode: "e", version: 1, fidelity: "board", changes: [], approved: null, header: {} as Brief["header"], beats: [{ id: "b", made_from: "", stage: "x", camera: { start: "", end: "", why: "" }, happens: "", layers: [], cast, time: { light: "day", hour: "", sure: "assumed" }, effects: [], words: [], sources: [], ...extra }] });
const army: CastEntry = { id: "heer", element: "counter.column", side: "carthage", do: ["move"], where: "west bank", facts: ["f1"] };
const texts = (b: Brief, fact?: (f: string) => boolean) => castProblems(b, fact).map((x) => `${x.level}: ${x.text}`);

test("Cast list: a good one passes; each broken rule is named", () => {
  assert.deepEqual(texts(brief([army])), []);
  const bad = texts(brief([
    { id: "a", element: "dragon", do: [], where: "x", facts: ["f1"] },
    { id: "b", element: "counter.foot", side: "gauls", count: 3, do: ["fly"], where: "", tag: "invented" },
    { id: "c", element: "boat", side: "carthage", count: 6, params: { size: 9, hue: 1 }, do: [], where: "bank", facts: ["nope"] },
    { id: "c", element: "elephant", side: "rome", do: [], where: "bank", tag: "invented", why: "picture" },
  ]), (f) => f === "f1");
  const has = (re: RegExp) => assert.ok(bad.some((x) => re.test(x)), `${re} in\n${bad.join("\n")}`);
  has(/error: .*a: no element "dragon"/);
  has(/error: .*b: a counter stands for one body; 3 bodies are 3 entries/);
  has(/error: .*b: "counter.foot" cannot "fly"/);
  has(/error: .*b: say in "where"/);
  has(/error: .*b: name the facts it rests on, or tag it/);
  has(/error: .*c: size 9 is outside 0.6–1.6/);
  has(/error: .*c: "boat" has no param "hue"/);
  has(/error: .*c: no fact "nope"/);
  has(/error: .*c: the id is used twice/);
  has(/error: .*"elephant" needs a side of carthage, not "rome"/);
  assert.deepEqual(texts(brief([{ ...army, do: [] }])), ["error: beat b: nothing in the cast does anything; a beat needs something visible that happens"]);
});

test("Cast list: more counters than the rule allows, and a cast changed since it was approved, are warnings", () => {
  const many = Array.from({ length: 9 }, (_, i) => ({ ...army, id: `k${i}`, element: "counter.foot" }));
  assert.deepEqual(texts(brief(many)), ["warning: beat b: 9 counters on screen, more than 8 (the counter rule, a proposal)"]);
  assert.deepEqual(texts(brief([army], { cast_approved: { hash: castHash([army]), at: "2026-12-08T10:00:00Z" } })), []);
  assert.deepEqual(texts(brief([{ ...army, where: "east bank" }], { cast_approved: { hash: castHash([army]), at: "2026-12-08T10:00:00Z" } })), ["warning: beat b: the cast changed since the owner approved it on 2026-12-08"]);
});

test("Canvases: every element but those marked has a scene that resolves, with each side and three stills", async () => {
  const { canvasOf, NO_CANVAS, ZOOMS } = await import("../src/scene/canvas.ts");
  const { momentOf, resolve } = await import("../src/scene/model.ts");
  for (const e of ELEMENTS) {
    const c = canvasOf(e);
    if (NO_CANVAS[e.id]) { assert.equal(c, null, e.id); continue; }
    assert.ok(c, `${e.id} has no canvas`);
    const s = resolve(c.scene, c.script, null);
    assert.deepEqual(c.stills.map((x) => x.zoom), ZOOMS.map((z) => z.id));
    if (e.family === "counter" || e.family === "prop" || e.id === "camp" || e.id === "fire") {
      // A portrait stands only on the side of a person who has one.
      const sides = e.id === "counter.hero" ? Object.values(style.portraits.people).map((p) => p.side) : e.sides === "any" ? SIDES : e.sides;
      for (const side of sides) assert.ok(s.file.groups.some((g) => g.element === e.id && g.side === side), `${e.id}: no ${side}`);
      // Every still shows the element on screen.
      for (const st of c.stills) assert.ok(momentOf(s, st.t).marks.some((m) => m.element === e.id && m.alpha > 0.9), `${e.id} at ${st.zoom}`);
    }
  }
});

test("Release: an element is released while its release names its version and its pictures; any change lapses it", async () => {
  const { mkdtempSync, mkdirSync, writeFileSync, rmSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const { picturesHash, readCanvases, recordCanvases, releaseProblems, releaseState } = await import("../src/scene/release.ts");
  const root = mkdtempSync(join(tmpdir(), "studio-release-"));
  try {
    const boat = ELEMENTS.find((e) => e.id === "boat")!;
    recordCanvases(root, { boat: { far: "a1", middle: "b2", close: "c3" } }, "2026-12-08T12:00:00Z");
    const c = readCanvases(root);
    assert.equal(c.elements.boat!.hash, picturesHash({ close: "c3", far: "a1", middle: "b2" }), "the hash does not depend on the order");
    assert.equal(releaseState("boat", c, []).state, "unreleased");
    const r = { element: "boat", version: boat.version, hash: c.elements.boat!.hash, at: "2026-12-08T12:05:00Z" };
    assert.equal(releaseState("boat", c, [r]).state, "released");
    // One picture changes: the release lapses.
    recordCanvases(root, { boat: { far: "a1", middle: "b2", close: "XX" } });
    assert.match(releaseState("boat", readCanvases(root), [r]).why, /canvas changed since the owner released it on 2026-12-08/);
    assert.equal(releaseState("boat", readCanvases(root), [{ ...r, version: boat.version + 1 }]).state, "lapsed");
    // The check names the lapsed release and a film that uses an unreleased element; a draft scene may.
    mkdirSync(join(root, "content", "releases"), { recursive: true });
    writeFileSync(join(root, "content", "releases", "boat.json"), JSON.stringify(r));
    mkdirSync(join(root, "content", "scenes"), { recursive: true });
    writeFileSync(join(root, "content", "scenes", "film.json"), JSON.stringify({ groups: [{ element: "boat" }, { kind: "fire" }] }));
    writeFileSync(join(root, "content", "scenes", "draft.json"), JSON.stringify({ status: "draft", groups: [{ element: "ship" }] }));
    const texts = releaseProblems(root).map((x) => `${x.where}: ${x.text}`);
    assert.ok(texts.some((t) => /^releases\/boat: lapsed: its canvas changed/.test(t)), texts.join("\n"));
    assert.ok(texts.some((t) => t === 'scenes/film: a film uses "boat", which the owner has not released'), texts.join("\n"));
    assert.ok(texts.some((t) => t === 'scenes/film: a film uses "fire", which the owner has not released'), texts.join("\n"));
    assert.ok(!texts.some((t) => t.includes("ship")), "a draft may use unreleased elements");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("Release: only the owner writes releases; the guard refuses edits and commands that reach for them", async () => {
  const { refuseCommand, refuseEdit } = await import("../src/check/guard.ts");
  assert.match(refuseEdit("content/releases/boat.json", undefined, "{}")!, /Only `npm run release` writes there/);
  const cmd = ["npm", "run", "release", "--", "boat"].join(" ");
  assert.match(refuseCommand(cmd)!, /the owner's command/);
  assert.match(refuseCommand(["echo {} >", "content/releases/boat.json"].join(" "))!, /belongs to the owner/);
  assert.equal(refuseCommand("npm run elements -- canvas boat"), undefined);
});

test("Placement in words: anchors and relations resolve on invented ground; the ground says what stands wrong", async () => {
  const { groundProblems, resolvePlacement } = await import("../src/scene/placement.ts");
  // A straight river flowing south along x = 0, 200 m wide, drawn from the sea (y = 0) 20 km north.
  const g = {
    named: { crossing: [30, 5000] as [number, number] },
    stem: Array.from({ length: 21 }, (_, i) => ({ x: 0, y: i * 1000, from: i * 1000 })),
    water: (x: number, y: number) => Math.abs(x) < 100 && y >= 0,
    cell: 20,
  };
  const east = resolvePlacement(g, { at: "crossing", side: "east-bank", inland_m: 300 });
  assert.ok(Math.abs(east.points[0]![0] - 400) <= 10 && east.points[0]![1] === 5000, `east bank: ${east.points[0]}`);
  assert.ok(resolvePlacement(g, { at: "crossing", side: "west-bank" }).points[0]![0] < -350);
  assert.deepEqual(resolvePlacement(g, { at: "river:12", side: "on-water" }).points, [[0, 12000]]);
  const up = resolvePlacement(g, { at: "crossing", side: "on-water", up_km: 2, line: { n: 3, along: "river", spacing_m: 100 } });
  assert.deepEqual(up.points, [[0, 6900], [0, 7000], [0, 7100]]);
  assert.match(up.steps.join("; "), /2 km upstream; on the water; a line of 3, 100 m apart, along the river/);
  assert.deepEqual(resolvePlacement(g, { at: "crossing", shift: { m: [50, -50], why: "clear of the label" } }).points, [[80, 4950]]);
  assert.throws(() => resolvePlacement(g, { at: "crossing", shift: { m: [50, 0], why: "" } }), /needs a reason/);
  assert.throws(() => resolvePlacement(g, { at: "ford" }), /no anchor "ford"/);
  assert.throws(() => resolvePlacement(g, { at: "river:25" }), /20.0 km long; 25.0 km lies beyond it/);
  // At sea: the nearest water with sea all round, here south of the coast at y = 0.
  const coast = { ...g, sea: (_x: number, y: number) => y < 0, water: (x: number, y: number) => y < 0 || (Math.abs(x) < 100 && y >= 0) };
  const fleet = resolvePlacement(coast, { at: "river:0", side: "at-sea", inland_m: 1000, line: { n: 3, along: "river", spacing_m: 500 } });
  assert.ok(fleet.points[1]![1] <= -999, `the middle ship has 1000 m of sea all round: ${fleet.points[1]}`);
  for (const [x, y] of fleet.points) assert.ok(coast.sea(x, y), `at sea: ${x}, ${y}`);
  assert.match(fleet.steps.join("; "), /at sea, the nearest open water with 1000 m of sea all round.*along the shore/);
  assert.throws(() => resolvePlacement({ ...g, sea: () => false }, { at: "crossing", side: "at-sea" }), /no open sea/);
  // A boat on land and a counter in the water are named; a counter that crosses may stand on the water.
  assert.deepEqual(groundProblems(g, "boat", [[0, 3000], [500, 3000]]), ["point 2 (500, 3000) is on land, but a boat floats"]);
  assert.equal(groundProblems(g, "counter.foot", [[0, 3000]]).length, 1);
  assert.equal(groundProblems(g, "counter.foot", [[0, 3000]], ["cross"]).length, 0);
});

test("The block style's pieces: each names facts that exist or says why not, has its test pictures, and stays out of the catalogue", () => {
  const root = join(import.meta.dirname, "..");
  const ids = new Set(ELEMENTS.map((e) => e.id));
  assert.equal(new Set(BLOCK_ELEMENTS.map((b) => b.id)).size, BLOCK_ELEMENTS.length);
  for (const b of BLOCK_ELEMENTS) {
    assert.ok(!ids.has(b.id) && b.id.startsWith("block."), `${b.id}: planned pieces keep their own names`);
    assert.ok(b.facts.length || b.without_fact, `${b.id}: facts or a reason`);
    for (const f of b.facts) assert.ok(existsSync(join(root, "content", "facts", `${f}.json`)), `${b.id}: no fact ${f}`);
    if (b.built_as) assert.ok(ids.has(b.built_as), `${b.id}: built as unknown ${b.built_as}`);
    for (const r of b.replaces) assert.ok(ids.has(r), `${b.id}: replaces unknown ${r}`);
  }
  for (const b of BLOCK_ELEMENTS) for (const v of b.views) assert.ok(existsSync(join(root, "docs", "style", "blocks", `${b.id.replace("block.", "")}-${v}.jpg`)), `${b.id}: the test picture ${v} is missing`);
  for (const b of blockElementsOf(root)) assert.equal(b.pictures.length, 1, `${b.id}: a planned piece shows one picture`);
});

test("The pages show an element as in use only if the studio draws it, planned pieces apart, the old look on its own page (#500)", () => {
  const root = join(import.meta.dirname, "..");
  const elements = elementsOf(root);
  assert.deepEqual(elements.filter((e) => !e.in_use).map((e) => e.id), Object.keys(NO_CANVAS).sort((a, b) => elements.findIndex((e) => e.id === a) - elements.findIndex((e) => e.id === b)));
  const planned = blockElementsOf(root).map((b) => b.id);
  assert.ok(planned.includes("block.ram") && !planned.includes("block.foot") && !planned.includes("block.commander"), "a built piece is no longer planned");
  const old = legacyOf(root)!;
  assert.ok(old.elements.length > 20);
  // A new picture never lands on an old one: the old ones exist nowhere else.
  const paths = new Set(old.elements.flatMap((e) => e.pictures.map((p) => p.file)));
  for (const e of ELEMENTS) for (const z of ZOOMS) assert.ok(!paths.has(canvasPath(e.id, e.version, z.id)));
});
