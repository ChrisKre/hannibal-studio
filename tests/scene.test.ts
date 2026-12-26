/**
 * The scene: beat times, the route over the ground, moments from the scene file and the second alone, and frames that
 * come out byte for byte the same. Invented data with known answers, in temporary folders, on free ports.
 */
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, test } from "node:test";
import { buildFrom, Grid, type StageConfig } from "../src/map/build.ts";
import { chromePath, drawInChrome } from "../src/map/stills.ts";
import { leastCost, lineOf, tobler } from "../src/map/route.ts";
import { sceneSite } from "../src/scene/command.ts";
import { along, beatTimes, FALL, momentOf, resolve as resolveScene, type RouteFile, type SceneFile, type Script, timeOf, words } from "../src/scene/model.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const made: string[] = [];
afterEach(() => {
  while (made.length) rmSync(made.pop()!, { recursive: true, force: true });
});
const temp = () => {
  const d = mkdtempSync(join(tmpdir(), "studio-scene-"));
  made.push(d);
  return d;
};

const script: Script = {
  title: "Invented",
  beats: [
    { id: "eins", text: "Ein zwei drei vier – fünf sechs.", see: "Marks appear" },
    { id: "zwei", text: "Sieben acht neun zehn elf zwölf dreizehn.", see: "Marks fall" },
  ],
};
const timing = { words_per_minute: 120, pause: 0.5, tail: 1, how: "test" };

test("Beat times: words at the pace plus a pause; a known length replaces the count", () => {
  assert.equal(words("Ein zwei – drei: vier."), 4);
  const b = beatTimes(script, timing);
  // 6 words at 120 a minute = 3 s, + 0.5; then 7 words = 3.5 s, + 0.5.
  assert.deepEqual(b.map((x) => [x.id, x.start, x.end, x.words]), [["eins", 0, 3.5, 6], ["zwei", 3.5, 7.5, 7]]);
  const real = beatTimes(script, timing, { eins: 5 });
  assert.deepEqual(real.map((x) => [x.start, x.end]), [[0, 5], [5, 9]]);
  assert.equal(timeOf("zwei", b), 3.5);
  assert.equal(timeOf("zwei +1.25", b), 4.75);
  assert.equal(timeOf("eins.end -0.5", b), 3);
  assert.equal(timeOf("2.5", b), 2.5);
  assert.throws(() => timeOf("drei", b), /names no beat/);
});

/** Two valleys left and right of a ridge 1000 m high, with a notch 300 m deep in the middle; a lake at the bottom left. */
function ridge(w: number, h: number): { z: Float32Array; water: Uint8Array } {
  const z = new Float32Array(w * h).map((_, c) => {
    const [x, y] = [c % w, Math.floor(c / w)];
    const across = 1 - Math.abs(x - w / 2) / (w / 2);
    return 500 + 1000 * across ** 2 - 300 * across ** 2 * Math.exp(-((y - h * 0.7) ** 2) / 20);
  });
  const water = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (x >= 2 && x <= 8 && y >= 8 && y <= 14) water[y * w + x] = 2;
  return { z, water };
}

test("Route: the quickest way crosses the ridge at the notch, goes round a lake, and is the same every time", () => {
  const [w, h, cell] = [60, 40, 50];
  const { z, water } = ridge(w, h);
  const from = 11 * w + 1;
  const to = 11 * w + (w - 2);
  const rules = { lakes: "impassable" as const, riverFactor: 5 };
  const a = leastCost(z, water, w, h, cell, from, to, rules);
  const b = leastCost(z, water, w, h, cell, from, to, rules);
  assert.deepEqual(a, b);
  const top = a.cells.find((c) => c % w === w / 2)!;
  // The notch is at row 28 (0.7 of 40); a straight crossing at row 11 would climb 300 m more.
  assert.ok(Math.abs(Math.floor(top / w) - 28) <= 2, `crossed at row ${Math.floor(top / w)}`);
  assert.ok(!a.cells.some((c) => water[c] === 2), "the way goes through the lake");
  // Tobler: 6 km/h on a 5 % descent, slower both ways.
  assert.ok(Math.abs(tobler(-0.05) - 6) < 1e-12 && tobler(0) < 6 && tobler(-0.2) < 6);
});

test("Route: the higher side is the side the ground rises to", () => {
  // A plane rising to the north; a way straight east along it.
  const [w, h, cell] = [40, 20, 50];
  const g = new Grid({ west: 0, east: w * cell, south: 0, north: h * cell, cell });
  const z = new Float32Array(w * h).map((_, c) => 1000 + (h - Math.floor(c / w)) * 20);
  const cells = Array.from({ length: 30 }, (_, i) => 10 * w + 5 + i);
  const line = lineOf(cells, g, z, 200);
  for (const [hx, hy] of line.high) assert.ok(hy > 0.99 && Math.abs(hx) < 0.01, `high side ${hx}, ${hy}`);
  assert.ok(Math.abs(line.length - 29 * cell) < 1);
});

/** A straight route east, 10 km, with the high ground to the north. */
const route: RouteFile = {
  id: "r",
  label: "test",
  grade: "reconstructed",
  points: Array.from({ length: 11 }, (_, i) => [-5000 + 1000 * i, 0, 1000 + 100 * i, 1000 * i] as [number, number, number, number]),
  high: Array.from({ length: 11 }, () => [0, 1] as [number, number]),
  length: 10000,
};

const sceneFile: SceneFile = {
  format: 1,
  title: "Invented",
  script: "s",
  stage: "test",
  timing,
  route: { id: "r", keys: [{ at: "eins", seconds: 2, to: 1 }] },
  camera: [
    { at: "eins", look: { route: 0 }, width_km: 4 },
    { at: "zwei", seconds: 2, look: { route: 1 }, width_km: 16 },
  ],
  moods: [{ at: "eins +1", seconds: 1, mood: "danger", strength: 1, on: { route: 0.5 }, radius_km: 1 }],
  groups: [{ id: "g", kind: "column", count: 3, basis: "invented", keys: [{ at: "eins", along: [0.2, 0.4], alpha: 1 }, { at: "zwei", seconds: 2, along: [0.5, 0.7] }] }],
  falls: [{ group: "g", mark: 1, at: "eins +2" }],
  flashes: [{ at: "eins +1", on: { route: 0.3 } }],
  snow: { above_m: 1500, soft_m: 100, around: { route: 1 }, radius_km: 3, keys: [{ at: "zwei +1", seconds: 1, strength: 1 }], facts: [], why: "test" },
  texts: [{ text: "Tag 9", kind: "counter", from: "eins +0.5", to: "zwei.end", screen: [0.1, 0.1], without_fact: "label" }],
  arrows: [{ from: { route: 1 }, to: [4000, -3000], at: "zwei", grow: 1 }],
};

test("Moment: follows from the scene and the second alone, in any order, with known answers", () => {
  const s = resolveScene(sceneFile, script, route);
  assert.equal(s.seconds, 8.5);
  const seconds = [0, 0.7, 1.5, 2.3, 3.5, 4.5, 5.5, 7.5, 8.5];
  const forward = seconds.map((t) => JSON.stringify(momentOf(s, t)));
  const backward = [...seconds].reverse().map((t) => JSON.stringify(momentOf(s, t))).reverse();
  assert.deepEqual(forward, backward);
  // Camera: at rest on the start, then halfway (by time) to the end, with the width growing by the same factor.
  const m0 = momentOf(s, 0);
  assert.deepEqual([m0.view.x, m0.view.y, m0.view.mpu], [-5000, 0, 4000 / 1280]);
  const mid = momentOf(s, 4.5);
  assert.ok(Math.abs(mid.view.x - 0) < 1e-6 && Math.abs(mid.view.mpu - 8000 / 1280) < 1e-9, JSON.stringify(mid.view));
  // A mark goes over the edge to the lower side (south), and is gone once its fall is over.
  const falling = momentOf(s, 2 + FALL.seconds / 2).marks.find((k) => k.index === 1)!;
  assert.ok(falling.falling > 0 && falling.y < 0 && falling.from && falling.from[1] === 0, JSON.stringify(falling));
  assert.equal(momentOf(s, 2 + FALL.seconds + 0.01).marks.filter((k) => k.group === "g").length, 2);
  assert.equal(along(route, 0.25).x, -2500);
  assert.throws(() => resolveScene({ ...sceneFile, camera: [sceneFile.camera[1]!, sceneFile.camera[0]!] }, script, route), /comes before/);
});

/** An invented stage with the test scene on it, built as the real one is: a ridge with a notch. */
function inventedSite(): { dir: string; mapDir: string } {
  const dir = temp();
  // An invented stage: a ridge with a notch, built as the real one is.
  const step = 1 / 1200;
  const [width, height] = [360, 240];
  const z = new Float32Array(width * height).map((_, c) => {
    const [x, y] = [(c % width) / width, Math.floor(c / width) / height];
    return 2000 - 1600 * Math.abs(x - 0.5) * 2 - 300 * Math.exp(-((y - 0.5) ** 2) / 0.01) + 200 * y;
  });
  const cfg: StageConfig = {
    projection: { lon0: 7.05, lat0: 45.0, k0: 1 },
    stage: { west: -6000, east: 6000, south: -3375, north: 3375, cell: 50 },
    water: { west: -9000, east: 9000, south: -6000, north: 6000, cell: 100, riverKm2: 1, plain: { radius: 500, relief: 20, km2: 50 } },
    tiles: [],
    saddle: { start: "invented", radius: 3000, minDepth: 50 },
    relief: { azimuth: 315, altitude: 45, flat: 160, top: 4000 },
  };
  const built = buildFrom(cfg, { width, height, west: 6.9, north: 45.1, step, z, water: new Uint8Array(width * height) }, { lon: 7.05, lat: 45.0 });
  const mapDir = join(dir, "data", "cache", "map", "test");
  mkdirSync(mapDir, { recursive: true });
  for (const [k, v] of Object.entries(built.outputs)) writeFileSync(join(mapDir, k), v);
  for (const sub of ["content/scenes", "content/scripts", "data/map"]) mkdirSync(join(dir, sub), { recursive: true });
  writeFileSync(join(dir, "content", "scenes", "s.json"), JSON.stringify(sceneFile));
  writeFileSync(join(dir, "content", "scripts", "s.json"), JSON.stringify(script));
  writeFileSync(join(dir, "data", "map", "test.route.r.json"), JSON.stringify(route));
  return { dir, mapDir };
}

test("Frames: the same second drawn twice, and in two runs of headless Chrome (GPU off), gives the same bytes", { skip: !hasChrome() && "Chrome not found" }, async () => {
  const { dir, mapDir } = inventedSite();
  const site = sceneSite(dir, "test", "/web/render.ts", ROOT);
  // 2.6 s: a mark falling, the danger mood breathing, a text; 6 s: the camera moving, the arrow, snow coming.
  const query = "scene=s&t=2.6,6,2.6&w=640&h=360";
  const a = await drawInChrome(ROOT, mapDir, join(dir, "a"), query, 120000, site);
  const b = await drawInChrome(ROOT, mapDir, join(dir, "b"), query, 120000, site);
  assert.equal(a.length, 3);
  assert.equal(a[0], a[2], "the same second drawn twice in one page differs");
  assert.notEqual(a[0], a[1]);
  assert.deepEqual(a, b);
  assert.ok(existsSync(join(dir, "a", "s-2s600.png")));
});

test("Painted look: the same second gives the same bytes twice and in two runs; it differs from fresco and by light; a layer draws alone", { skip: !hasChrome() && "Chrome not found" }, async () => {
  const { dir, mapDir } = inventedSite();
  const site = sceneSite(dir, "test", "/web/render.ts", ROOT);
  const hashOf = (line: string) => line.split(" ")[1];
  const query = "scene=s&t=2.6,6,2.6&w=640&h=360&look=painted";
  const a = await drawInChrome(ROOT, mapDir, join(dir, "a"), query, 120000, site);
  const b = await drawInChrome(ROOT, mapDir, join(dir, "b"), query, 120000, site);
  assert.equal(a.length, 3);
  assert.equal(a[0], a[2], "the same second drawn twice in one page differs");
  assert.notEqual(hashOf(a[0]!), hashOf(a[1]!));
  assert.deepEqual(a, b);
  assert.ok(existsSync(join(dir, "a", "s-painted-2s600.png")));
  const one = async (extra: string) => hashOf((await drawInChrome(ROOT, mapDir, join(dir, "c"), `scene=s&t=2.6&w=640&h=360${extra}`, 120000, site))[0]!);
  const [fresco, golden, woods, ground] = [await one(""), await one("&look=painted&light=golden"), await one("&look=painted&layer=woods"), await one("&look=painted&layer=ground")];
  // The other counter style, and the sheet of every sign (counters, hero state, standards, sheets, lettering), twice.
  const [worn, signs, signsAgain] = [await one("&look=painted&counters=wood-worn"), await one("&look=painted&signs=1"), await one("&look=painted&signs=1")];
  assert.equal(signs, signsAgain, "the sign sheet differs between two runs");
  const all = [hashOf(a[0]!), fresco, golden, woods, ground, worn, signs];
  assert.equal(new Set(all).size, all.length, "fresco, the rungs, the single layers, the counter styles and the sign sheet must be different pictures");
  await assert.rejects(drawInChrome(ROOT, mapDir, join(dir, "d"), "scene=s&t=1&w=64&h=36&counters=wood-worn", 120000, site), /go with --look painted/);
  assert.ok(existsSync(join(dir, "c", "s-painted-golden-2s600.png")) && existsSync(join(dir, "c", "s-painted-woods-2s600.png")));
  await assert.rejects(drawInChrome(ROOT, mapDir, join(dir, "d"), "scene=s&t=1&w=64&h=36&light=day", 120000, site), /fresco has one light/);
});

test("Painted look: the command's options; land and woods are the layers marked invented", async () => {
  const { FILM_LOOK, lookArgs, lookQuery, LAYER_IDS } = await import("../src/scene/command.ts");
  assert.deepEqual(lookArgs(["stills", "s", "2", "--look", "painted", "--light", "day"]), { look: { look: "painted", light: "day" }, rest: ["stills", "s", "2"] });
  assert.deepEqual(lookArgs(["stills", "s", "--look", "fresco"]).look, {});
  assert.equal(lookQuery({}), "");
  assert.equal(lookQuery({ look: "painted", layer: "woods" }), "&look=painted&layer=woods");
  assert.throws(() => lookArgs(["--light", "day"], {}), /goes with --look blocks or --look painted/);
  assert.throws(() => lookArgs(["--look", "mosaic"], {}), /fresco, painted/);
  assert.deepEqual(lookArgs(["--look", "painted", "--counters", "wood-worn", "--signs"]).look, { look: "painted", counters: "wood-worn", signs: true });
  assert.throws(() => lookArgs(["--counters", "wood-worn"], {}), /go with --look painted/);
  // Without the `--` (PowerShell drops it) npm keeps the options: the values arrive as bare words, the names in the environment.
  const kept = { npm_config_look: "true", npm_config_light: "true", npm_config_signs: "true" };
  assert.deepEqual(lookArgs(["stills", "s", "2", "painted", "day"], kept), { look: { look: "painted", light: "day", signs: true }, rest: ["stills", "s", "2"] });
  assert.deepEqual(lookArgs(["rhone-uebergang", "painted"], { npm_config_look: "true" }), { look: { look: "painted" }, rest: ["rhone-uebergang"] });
  assert.deepEqual(lookArgs(["s", "--look", "painted"], { npm_config_look: "true" }).rest, ["s"]);
  assert.throws(() => lookArgs(["s"], { npm_config_look: "true" }), /--look takes one of/);
  assert.deepEqual(lookArgs(["s", "2"], {}), { look: {}, rest: ["s", "2"] });
  // The film's look is blocks: films, stills and the editor draw it unless told otherwise; a light goes with it, layers do not.
  assert.equal(FILM_LOOK, "blocks");
  assert.deepEqual(lookArgs(["stills", "s"], {}, FILM_LOOK).look, { look: "blocks" });
  assert.deepEqual(lookArgs(["stills", "s", "--light", "day"], {}, FILM_LOOK).look, { look: "blocks", light: "day" });
  assert.deepEqual(lookArgs(["stills", "s", "--layer", "woods"], {}, FILM_LOOK).look, { look: "painted", layer: "woods" });
  assert.throws(() => lookArgs(["s", "--look", "blocks", "--layer", "woods"], {}), /goes with --look painted/);
  assert.deepEqual(lookArgs(["stills", "s", "--look", "fresco"], {}, FILM_LOOK).look, {});
  assert.deepEqual(lookArgs(["stills", "s", "fresco"], { npm_config_look: "true" }, FILM_LOOK).look, {});
  assert.throws(() => lookArgs(["s", "--look", "fresco", "--light", "day"], {}, FILM_LOOK), /goes with --look blocks or --look painted/);
  assert.throws(() => lookArgs(["--look", "painted", "--counters", "bronze"]), /wood-worn, wood-clean/);
  const { counterSize } = await import("../src/web/signs.ts");
  assert.deepEqual([counterSize(40, true), counterSize(40, false)], [15, 19]);
  assert.ok(Math.abs(counterSize(6.5, false) - 25.65) < 1e-9 && counterSize(3, false) === counterSize(6.5, false));
  const { createHash } = await import("node:crypto");
  const readme = readFileSync(join(ROOT, "src", "web", "fonts", "README.md"), "utf8");
  for (const f of (await import("../src/web/theme.ts")).HANNIBAL.fonts.files) {
    const sha = createHash("sha256").update(readFileSync(join(ROOT, "src", "web", "fonts", f.file))).digest("hex");
    assert.ok(readme.includes(sha), `${f.file} is not the file its README records`);
  }
  const { LAYERS } = await import("../src/web/painted.ts");
  assert.deepEqual(LAYERS.map((l) => l.id), LAYER_IDS);
  assert.deepEqual(LAYERS.filter((l) => l.invented).map((l) => l.id), ["land", "woods"]);
  const { HANNIBAL, RUNGS } = await import("../src/web/theme.ts");
  assert.equal(HANNIBAL.light, "evening");
  for (const r of RUNGS) assert.ok(HANNIBAL.lights[r].sun[0] < 0, `${r}: the sun stands in the west`);
});

function hasChrome(): boolean {
  try {
    chromePath();
    return true;
  } catch {
    return false;
  }
}

test("A scene without a route: named places, groups on a line, the light track and smoke, from the second alone", () => {
  const file: SceneFile = {
    format: 1,
    title: "Invented, no route",
    script: "s",
    stage: "test",
    timing,
    places: { ford: { at: [1000, 2000], why: "test" } },
    time: [
      { at: "eins", light: "evening", hour: "invented", assume: "test" },
      { at: "zwei", seconds: 2, light: "night", hour: "invented night", facts: ["f"] },
    ],
    camera: [{ at: "eins", look: "ford", width_km: 10 }, { at: "zwei", seconds: 1, look: { place: "mark", shift: [100, 0] }, width_km: 10 }],
    groups: [{ id: "boats", kind: "boats", count: 3, basis: "invented", keys: [{ at: "eins +1", line: ["ford", { place: "ford", shift: [2000, 0] }], alpha: 1 }] }],
    smoke: [{ at: "zwei", on: "ford", seconds: 2 }],
    texts: [],
  };
  const s = resolveScene(file, script, null, {}, { mark: [-500, 0] });
  // Before its first place a group stands nowhere; then its marks spread evenly along the line.
  assert.equal(momentOf(s, 0.5).marks.length, 0);
  assert.deepEqual(momentOf(s, 2).marks.map((k) => [k.x, k.y]), [[1000, 2000], [2000, 2000], [3000, 2000]]);
  // The stage's mark, shifted; the scene's own place.
  assert.deepEqual([momentOf(s, 0).view.x, momentOf(s, 6).view.x], [1000, -400]);
  // Evening, then night coming in over two seconds: the evening rung under a growing night mood.
  const dusk = momentOf(s, 4.5);
  assert.equal(dusk.light.rung, "evening");
  assert.ok(Math.abs(dusk.moods.find((m) => m.mood === "night")!.strength - 0.5) < 1e-9);
  assert.equal(momentOf(s, 6).light.hour, "invented night");
  assert.equal(momentOf(s, 1).moods.length, 0);
  // Smoke rises for its seconds and thins over two more.
  assert.deepEqual([momentOf(s, 3).smoke.length, momentOf(s, 5).smoke[0]!.fade, momentOf(s, 7.5).smoke.length], [0, 1, 0]);
  assert.deepEqual(JSON.stringify(momentOf(s, 5)), JSON.stringify(momentOf(resolveScene(file, script, null, {}, { mark: [-500, 0] }), 5)));
  // Refused: a place nobody names, an hour without facts or an assumption, a group kind nobody draws.
  assert.throws(() => resolveScene({ ...file, camera: [{ at: "eins", look: "nowhere", width_km: 1 }] }, script, null), /no place "nowhere"/);
  assert.throws(() => resolveScene({ ...file, time: [{ at: "eins", light: "day", hour: "noon" }] }, script, null, {}, { mark: [0, 0] }), /name the facts/);
  assert.throws(() => resolveScene({ ...file, groups: [{ ...file.groups[0]!, kind: "dragons" as never }] }, script, null, {}, { mark: [0, 0] }), /no kind "dragons"/);
});

test("Storyboard: a card knows when its beat changed, and the board finds its stills", async () => {
  const { beatHash } = await import("../src/scene/brief.ts");
  const { boardsOf, stillPath } = await import("../src/app/pages.ts");
  const root = mkdtempSync(join(tmpdir(), "board-"));
  try {
    const beats = [{ id: "eins", text: "Ein Satz.", see: "x", facts: ["f"] }, { id: "zwei", text: "Noch einer.", see: "y" }];
    mkdirSync(join(root, "content", "scripts"), { recursive: true });
    mkdirSync(join(root, "content", "briefs"), { recursive: true });
    mkdirSync(join(root, "renders", "scenes", "sc"), { recursive: true });
    writeFileSync(join(root, "content", "scripts", "s.json"), JSON.stringify({ title: "t", beats }));
    writeFileSync(join(root, "renders", "scenes", "sc", "sc-painted-2s500.png"), "png");
    const card = (id: string, made: string, still?: number) => ({ id, made_from: made, stage: "x", still, camera: { start: "", end: "", why: "" }, happens: "", layers: [], units: [], time: { light: "evening", hour: "", sure: "assumed" }, effects: [], words: [], sources: [] });
    const brief = { format: 1, script: "s", episode: "ep", version: 2, fidelity: "animatic", scene: "sc", changes: [], approved: null, header: {}, beats: [card("eins", beatHash(beats[0]!), 2.5), card("zwei", "000000000000", 9)] };
    writeFileSync(join(root, "content", "briefs", "s.json"), JSON.stringify(brief));
    const [b] = boardsOf(root, "ep");
    assert.deepEqual(b!.beats.map((x) => [x.out_of_date, x.still_file, x.text]), [[false, stillPath("ep", 2, "eins"), "Ein Satz."], [true, null, "Noch einer."]]);
    assert.deepEqual(boardsOf(root, "other"), []);
    assert.notEqual(beatHash(beats[0]!), beatHash({ ...beats[0]!, text: "Ein anderer Satz." }));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
