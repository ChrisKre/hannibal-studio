import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { BLOCK_ELEMENTS } from "../src/scene/block-elements.ts";

const ROOT = join(import.meta.dirname, "..");
const read = (f: string) => readFileSync(join(ROOT, f), "utf8");
const style = JSON.parse(read("data/block-style.json"));

test("the style guide and data/block-style.json name the same colours", () => {
  const guide = read("docs/style.md");
  for (const [side, c] of Object.entries<Record<string, string>>(style.sides)) {
    const row = guide.split("\n").find((l) => l.toLowerCase().startsWith(`| ${side} | \``));
    assert.ok(row, `docs/style.md has no colour row for ${side}`);
    assert.deepEqual([...row.matchAll(/`(#[0-9a-f]{6})`/g)].map((m) => m[1]), [c.top, c.side, c.mark], side);
  }
});

test("one empire, one colour: every realm takes the colour of a side of the block style", () => {
  for (const f of readdirSync(join(ROOT, "data", "map", "realms"))) for (const side of Object.values(JSON.parse(read(`data/map/realms/${f}`)).sides as Record<string, string>)) assert.ok(style.sides[side], `${f}: ${side}`);
});

test("every kind of troops in data/block-style.json is a planned piece", () => {
  const ids = BLOCK_ELEMENTS.map((b) => b.id);
  for (const id of Object.keys(style.pieces).filter((k) => k !== "about")) assert.ok(ids.includes(id), id);
});

test("every main character has a side and both portraits", () => {
  for (const [who, p] of Object.entries<{ side: string }>(style.portraits.people)) {
    assert.ok(style.sides[p.side], `${who}: no side ${p.side}`);
    for (const view of ["near", "far"]) assert.ok(existsSync(join(ROOT, "data", "portraits", `${who}-${view}.jpg`)), `${who}-${view}.jpg is missing: python3 scratch/blocks/portrait.py ${who}`);
  }
});

test("the drawing code of the block style copies no side's colour", () => {
  const own = Object.values<Record<string, string>>(style.sides).flatMap((c) => [c.top, c.side, c.mark]);
  for (const f of ["scratch/blocks/engine.js", "scratch/blocks/troops.js", "scratch/blocks/campaign/map.js", "scratch/blocks/campaign/scenes.js", "scratch/blocks/saguntum/siege.js", "scratch/block-trial/look.ts", "scratch/block-trial/scene.ts", "src/scene/blocks.ts", "src/web/blocks.ts", "src/web/block-shapes.ts", "src/web/block-view.ts"]) {
    const text = read(f).toLowerCase();
    // Captions share the mark's cream; the tops and sides are what drifted.
    for (const c of own.filter((q) => !Object.values<Record<string, string>>(style.sides).some((s) => s.mark === q))) assert.ok(!text.includes(c), `${f} copies ${c}; take it from data/block-style.json`);
  }
});
