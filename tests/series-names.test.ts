/**
 * The studio names no series (docs/features/shared-studio/README.md): no side, person or city of the series may stand in
 * the code that every series shares. `LEFT` counts the lines that still do; the list may only get shorter.
 */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const ROOT = join(import.meta.dirname, "..");
const read = (f: string) => JSON.parse(readFileSync(join(ROOT, f), "utf8"));
/** The folders every series shares. src/check, src/library, src/app and src/cli follow in a later step. */
const SHARED = ["scene", "web", "studio", "map", "film", "sound", "voice", "geo"];
/** Lines of code (not of comments) that still name something of a series. Moved one? Lower its number. */
const LEFT: Record<string, number> = {
  "src/map/stills.ts": 1,
  "src/map/world.ts": 1,
  "src/scene/battle.ts": 2,
  "src/scene/block-camps.ts": 1,
  "src/scene/block-elements.ts": 2,
  "src/scene/block-map.ts": 4,
  "src/scene/blocks.ts": 3,
  "src/scene/canvas.ts": 3,
  "src/scene/elements.ts": 2,
  "src/scene/model.ts": 15,
  "src/scene/release.ts": 1,
  "src/sound/catalogue.ts": 1,
  "src/studio/mcp.ts": 3,
  "src/studio/names.ts": 7,
  "src/studio/takes.ts": 2,
  "src/web/banners.ts": 1,
  "src/web/block-cities.ts": 8,
  "src/web/block-view.ts": 1,
  "src/web/blocks.ts": 4,
  "src/web/troops.ts": 1,
  "src/web/world.ts": 5,
};

function names(): RegExp {
  const series = read("data/series.json");
  const style = read("data/block-style.json");
  const all = [series.id, series.campaign, ...series.sides, ...series.cities.map((c: { id: string }) => c.id), ...Object.keys(style.portraits.people), ...Object.keys(style.banner.letters)];
  return new RegExp(`\\b(${[...new Set(all)].join("|")})\\b`, "i");
}
/** How many lines of code name one of them; a line that is only a comment does not count, nor does the environment's HANNIBAL_…. */
export const counted = (code: string, what: RegExp): number => code.split("\n").filter((l) => !/^\s*(\/\/|\/?\*)/.test(l) && what.test(l.replace(/\s\/\/ .*$/, ""))).length;

test("Counting: a name in the code counts, one in a comment does not", () => {
  const what = names();
  assert.equal(counted('const a = "carthage";\n// rome\n * hannibal\nconst b = 1; // rome\nif (s === "rome") {}\nprocess.env.HANNIBAL_ROOT;\nchrome();', what), 2);
});

test("The shared code names no series beyond what is still to move", () => {
  const what = names();
  const now: Record<string, number> = {};
  for (const dir of SHARED)
    for (const f of readdirSync(join(ROOT, "src", dir), { recursive: true, encoding: "utf8" }).filter((q) => q.endsWith(".ts")).sort()) {
      const n = counted(readFileSync(join(ROOT, "src", dir, f), "utf8"), what);
      if (n) now[`src/${dir}/${f}`] = n;
    }
  const wrong = [...new Set([...Object.keys(now), ...Object.keys(LEFT)])].filter((f) => (now[f] ?? 0) !== (LEFT[f] ?? 0));
  assert.deepEqual(wrong.map((f) => `${f}: ${now[f] ?? 0}, listed ${LEFT[f] ?? 0}`), [], "More than listed: put the name into data/series.json and ask for it through src/scene/settings.ts. Fewer: lower the number in this list.");
});
