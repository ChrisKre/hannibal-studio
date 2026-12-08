/**
 * The realms file (data/map/realms.json): every area names a side with a colour, a span of years, facts that exist,
 * an edge, a reason and a polygon; and which areas hold in a year.
 */
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { holds, type RealmArea, type Realms, softness } from "../src/web/painted.ts";
import { THEMES } from "../src/web/theme.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

test("Realms: every area of data/map/realms.json is complete, and its facts exist", () => {
  const r = JSON.parse(readFileSync(join(ROOT, "data", "map", "realms.json"), "utf8")) as Realms;
  const ids = new Set<string>();
  for (const a of r.areas) {
    assert.ok(!ids.has(a.id), `${a.id} twice`);
    ids.add(a.id);
    assert.ok(THEMES.hannibal!.sides[r.sides[a.side] ?? a.side], `${a.id}: side ${a.side} has no colour`);
    assert.ok(["ruled", "allied"].includes(a.kind), `${a.id}: kind`);
    assert.ok(["firm", "approximate", "disputed"].includes(a.edge), `${a.id}: edge`);
    assert.match(a.from, /^\d+$/);
    if (a.to !== undefined) assert.ok(Number(a.to) <= Number(a.from), `${a.id}: ends before it starts`);
    assert.ok(a.why.length > 20, `${a.id}: say why the shape is drawn so`);
    assert.ok(a.polygon.length >= 3 && a.polygon.every(([lon, lat]) => Math.abs(lon) <= 180 && Math.abs(lat) <= 90), `${a.id}: polygon`);
    for (const f of a.facts) assert.ok(existsSync(join(ROOT, "content", "facts", `${f}.json`)), `${a.id}: no fact ${f}`);
  }
});

test("Realms: which areas hold in a year BC, and how soft their edges are", () => {
  const a = (from: string, to?: string, edge: RealmArea["edge"] = "firm", facts: string[] = ["f"]): RealmArea => ({ id: "a", side: "rome", kind: "ruled", from, to, facts, edge, why: "", polygon: [] });
  assert.ok(holds(a("241"), 218));
  assert.ok(holds(a("218"), 218));
  assert.ok(!holds(a("218"), 219), "not before it begins");
  assert.ok(holds(a("263", "215"), 215));
  assert.ok(!holds(a("263", "215"), 214), "not after it ends");
  assert.equal(softness(a("241")), 0, "firm with a fact: sharp");
  assert.ok(softness(a("241", undefined, "firm", [])) > 0, "waiting for its facts: soft");
  assert.ok(softness(a("241", undefined, "disputed")) > softness(a("241", undefined, "approximate")));
});
