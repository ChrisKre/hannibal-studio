/** A series with a folder of its own (series/NAME/, #627): its settings, its pages, its guards. Invented, in a temporary folder. */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { refuseCommand, refuseEdit } from "../src/check/guard.ts";
import { classify } from "../src/check/size.ts";
import { seriesIn } from "../src/cli/series.ts";
import { sceneSite } from "../src/scene/command.ts";
import { TITLE } from "../src/scene/settings.ts";

const REPO = join(import.meta.dirname, "..");
const repo = mkdtempSync(join(tmpdir(), "series-"));
const home = join(repo, "series", "goats");
after(() => rmSync(repo, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }));
mkdirSync(join(home, "data"), { recursive: true });
mkdirSync(join(repo, "series", "no-settings"));
const german = { sides: { shepherds: "Hirten" }, whose: {}, people: {}, pieces: {}, on_the_map: {} };
writeFileSync(join(home, "data", "series.json"), JSON.stringify({ id: "goats", title: "Ziegen", sides: [{ id: "shepherds", foot: "block.foot", men: "spearman", camp: "square", sign: "eagle" }], others_look_like: "shepherds", realms: [], may_own: {}, campaign: "", german, cities: [] }));
const studio = (args: string[], root?: string) => spawnSync(process.execPath, [join(REPO, "src/cli/studio.ts"), ...args], { encoding: "utf8", env: { ...process.env, HANNIBAL_ROOT: root ?? "" } });

test("Series folder: it is found by its settings, and a command there knows its sides and not Hannibal's", () => {
  assert.deepEqual(seriesIn(repo), ["goats"]);
  assert.deepEqual(seriesIn(join(repo, "nowhere")), []);
  const camp = (r: { stdout: string }) => (JSON.parse(r.stdout) as { elements: { id: string; sides: string[] }[] }).elements.find((e) => e.id === "camp")!.sides;
  assert.deepEqual(camp(studio(["elements", "--json"], home)), ["shepherds"]);
  assert.ok(!camp(studio(["elements", "--json"])).includes("shepherds"));
  const r = studio(["status", "--series", "no-such-series"]);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /No series "no-such-series"/);
});

test("Series folder: its pages get its own settings and content, the code and the block style are the studio's", () => {
  const read = (f: string) => JSON.parse(readFileSync(f, "utf8"));
  const site = sceneSite(home, "/web/studio.ts");
  assert.equal(read(site.files!["/data/series.json"]!).title, "Ziegen");
  // What it has no file for is the studio's.
  assert.equal(site.files!["/data/city-plans.json"], join(REPO, "data", "city-plans.json"));
  assert.equal(site.files!["/data/block-style.json"], join(REPO, "data", "block-style.json"));
  assert.deepEqual([site.dirs.content, site.dirs.web], [join(home, "content"), join(REPO, "src", "web")]);
  assert.equal(read(sceneSite(REPO, "").files!["/data/series.json"]!).title, TITLE);
});

test("Series folder: the owner's folders and locked objects are guarded there too, and its size follows the same rules", () => {
  for (const d of ["checks", "releases", "verdicts", "reviews"]) assert.ok(refuseEdit(`series/goats/content/${d}/a.json`, undefined, "{}"), d);
  const locked = '{"groups":[{"id":"a","locked":true}]}';
  assert.match(refuseEdit("series/goats/content/scenes/a.json", locked, '{"groups":[]}')!, /locked/);
  assert.equal(refuseEdit("series/goats/content/scenes/a.json", '{"a":1}', '{"a":2}'), undefined);
  for (const c of ["node src/cli/studio.ts --series goats sign a", "npm run release -- --series goats x"]) assert.ok(refuseCommand(c), c);
  const file = (filename: string, additions = 5) => ({ filename, status: "modified", additions, deletions: 0 });
  for (const f of ["content/scripts/a.json", "content/scenes/a.json", "content/episodes/a.json"]) assert.equal(classify([file(`series/goats/${f}`)], () => "{}").size, "big", f);
  assert.equal(classify([file("series/goats/content/facts/a.json", 900)], () => "{}").size, "small");
  assert.equal(classify([file("series/goats/data/map/a.json", 900)]).size, "big");
});
