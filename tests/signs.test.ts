/** Signs over the campaign map (#616): what is refused, what is warned of, where they stand, and the look that can be switched. Invented scenes. */
import assert from "node:assert/strict";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, test } from "node:test";
import { momentOf, resolve, type SceneFile, type Script } from "../src/scene/model.ts";
import { curve, numbersIn, partOf, type Sign, sentenceTimes, signProblems, SIGNS } from "../src/kits/signs/index.ts";
import { applyOp } from "../src/studio/ops.ts";
import { look, painterOf, SIGN_FONTS, SIGN_STYLE, SIGN_STYLES } from "../src/kits/signs/look.ts";
import { groupStand, signsOnMen } from "../src/scene/blocks.ts";
import { boxBeside, offPole } from "../src/kits/signs/draw.ts";
import { hang } from "../src/kits/signs/strip.ts";
import { tells, TOLD } from "../src/kits/signs/told.ts";
import { wholeMap } from "../src/kits/signs/whole.ts";
import type { Footing } from "../src/scene/block-ground.ts";
import { startStudio } from "../src/studio/serve.ts";
import { drive } from "./drive.ts";
import { hasChrome, inventedProject, sceneFile } from "./invented.ts";
import style from "../data/block-style.json" with { type: "json" };

const made: string[] = [];
const servers: { close(): void }[] = [];
afterEach(() => {
  while (servers.length) servers.pop()!.close();
  while (made.length) rmSync(made.pop()!, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
});

const script: Script = {
  title: "Invented",
  beats: [
    { id: "eins", text: "Ein zwei drei. Vier fünf sechs.", see: "" },
    { id: "zwei", text: "Sieben acht neun zehn elf zwölf.", see: "" },
  ],
};
// 6 words at 120 a minute = 3 s, + 0.5: beats start at 0 and 3.5; the second sentence of the first at 1.5.
const scene = (signs: Partial<Sign>[], more: Partial<SceneFile> = {}) => resolve({
  format: 1, title: "t", script: "t", stage: "toy", timing: { words_per_minute: 120, pause: 0.5, tail: 1, how: "test" },
  camera: [{ at: "eins", look: [0, 0], width_km: 100 }], texts: [],
  groups: [{ id: "heer", element: "counter.foot", side: "rome", count: 2, basis: "invented", keys: [{ at: "eins", points: [[0, 0], [1000, 0]], alpha: 1 }, { at: "zwei", seconds: 2, points: [[10000, 0], [11000, 0]] }] }],
  signs: signs as Sign[], ...more,
} as SceneFile, script, null);
const ok: Sign = { id: "a", sign: "word", from: "eins", to: "eins +1.4", on: [0, 0], words: "Wort", facts: ["f"] };
const facts: Record<string, string> = { f: "Polybius counts thirty-seven elephants and about 38,000 foot in 218 BC" };
const says = (signs: Partial<Sign>[]) => signProblems(scene(signs), (id) => facts[id] ?? null).map((x) => `${x.level}: ${x.text}`);

test("Signs: a sign that cannot be read is refused, and says why", () => {
  scene([ok]);
  for (const [bad, why] of [
    [{ id: undefined }, /needs an "id"/],
    [{ sign: "pop-up" }, /no sign "pop-up"/],
    [{ to: "eins" }, /"to" comes before/],
    [{ words: " " }, /has no "words"/],
    [{ screen: [0.5, 0.5] }, /not both/],
    [{ on: undefined }, /what it hangs on/],
    [{ on: { group: "niemand" } }, /no group "niemand"/],
    [{ on: "nirgends" }, /nirgends/],
    [{ beside: "behind" }, /no side "behind"/],
    [{ of: "etruria" }, /no side "etruria"/],
    [{ number: 3 }, /"number" belongs/],
    [{ sign: "number" }, /"number" belongs/],
    [{ sign: "speech" }, /who says so/],
    [{ sign: "thought", on: undefined, screen: [0.5, 0.5], source: "x" }, /whoever says it/],
    [{ sign: "intro" }, /one to 3 lines/],
    [{ sign: "letter" }, /has a "way", not a place/],
    [{ sign: "plan", on: undefined }, /two points/],
    [{ sign: "plan", on: undefined, way: [[0, 0]] }, /two points/],
    [{ sign: "plan", on: undefined, way: [[0, 0], [0, 0]] }, /are the same/],
    [{ sign: "letter", on: undefined, way: [[0, 0], "nirgends"] }, /nirgends/],
    [{ way: [[0, 0], [1, 1]] }, /belongs to letter and plan/],
    [{ between: ["heer", "heer"] }, /belongs to race/],
    [{ sign: "race", number: 3 }, /not at a place/],
    [{ sign: "race", on: undefined, number: 3 }, /two groups/],
    [{ sign: "race", on: undefined, number: 3, between: ["heer", "heer"] }, /two groups/],
    [{ sign: "race", on: undefined, number: 3, between: ["heer", "niemand"] }, /no group "niemand"/],
    [{ sign: "inset", on: undefined }, /what it hangs on|corner/],
    [{ sign: "inset" }, /corner/],
  ] as [object, RegExp][]) assert.throws(() => scene([{ ...ok, ...bad } as Sign]), why, JSON.stringify(bad));
  assert.throws(() => scene([ok, ok]), /twice/);
});

test("Signs: they come and go with their time, go along with their group and know its side", () => {
  const s = scene([{ ...ok, from: "zwei", to: "zwei.end", on: { group: "heer" } }, { ...ok, id: "b" }]);
  assert.deepEqual(momentOf(s, 0).signs.map((x) => x.sign.id), ["b"]);
  assert.deepEqual(momentOf(s, 1.4).signs, []);
  const now = momentOf(s, 5.5).signs[0]!;
  assert.deepEqual([now.at, now.first, now.of, now.age], [[10500, 0], [500, 0], "rome", 2]);
});

test("Signs: a letter goes through its points and rests at the end, a plan grows to its goal, and each point can be moved", () => {
  const way = [[0, 0], [10000, 0], [10000, 20000]] as [number, number][];
  const s = scene([{ ...ok, sign: "letter", on: undefined, way, from: "eins", to: "eins +2" }, { ...ok, id: "b", sign: "plan", on: undefined, way, from: "zwei", to: "zwei +2" }]);
  const line = curve(way);
  for (const p of way) assert.ok(line.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-6), String(p));
  assert.ok(line.every((p) => p[0] > -2000 && p[0] < 13000 && p[1] > -2000 && p[1] < 21000), "stays by its points");
  const now = (t: number) => momentOf(s, t).signs[0]!;
  assert.deepEqual([now(0).at, now(0).gone], [[0, 0], 0]);
  assert.ok(now(0.6).at![0] > 1000 && now(0.6).gone! < now(0.9).gone!);
  assert.deepEqual([now(1.41).at, now(1.9).at, now(1.9).gone], [way[2], way[2], 1]);
  assert.deepEqual(now(0.2).first, now(1.9).first, "the words keep their side");
  assert.deepEqual([now(3.6).at, now(4.8).gone], [way[2], 1]);
  assert.deepEqual(partOf([[0, 0], [10, 0], [10, 10]], 0.75), [[0, 0], [10, 0], [10, 5]]);
  const file = { ...s.file, signs: [{ ...ok, sign: "letter", on: undefined, way }] } as SceneFile;
  const files = { t: structuredClone(file) };
  applyOp(files, { op: "move", scene: "t", target: "signs/a/way/1", by: [5, 7] }, "agent", { script: () => script });
  assert.deepEqual(files.t.signs![0]!.way, [[0, 0], [10005, 7], [10000, 20000]]);
});

test("Signs: a race stands between two groups, goes with both and needs a number a fact gives", () => {
  const groups = [scene([]).file.groups[0]!, { ...scene([]).file.groups[0]!, id: "voraus", keys: [{ at: "eins", points: [[0, 8000]], alpha: 1 }], count: 1 }] as SceneFile["groups"];
  const race: Partial<Sign> = { ...ok, sign: "race", on: undefined, between: ["heer", "voraus"], number: 37, from: "zwei", to: "zwei.end" };
  const s = scene([race], { groups });
  const now = (t: number) => momentOf(s, t).signs[0]!;
  assert.deepEqual([now(3.5).span, now(3.5).at, now(3.5).gone], [[[500, 0], [0, 8000]], [250, 4000], 0]);
  assert.deepEqual([now(5.5).span, now(5.5).first, now(5.5).gone], [[[10500, 0], [0, 8000]], [250, 4000], 1]);
  const problems = (n: number) => signProblems(scene([{ ...race, number: n }], { groups }), (id) => facts[id] ?? null).map((x) => x.text);
  assert.deepEqual(problems(37), []);
  assert.match(problems(3)[0]!, /gives the number/);
  assert.throws(() => scene([{ ...race, number: undefined }], { groups }), /"number" belongs/);
});

test("Signs: the check wants facts, and a number its fact gives", () => {
  assert.deepEqual(says([ok]), []);
  assert.match(says([{ ...ok, facts: [] }])[0]!, /^error: sign a: rests on nothing/);
  assert.match(says([{ ...ok, facts: ["g"] }])[0]!, /^error: .*no fact "g"/);
  assert.match(says([{ ...ok, sign: "source", source: "Polybios", facts: undefined, assume: "so" }])[0]!, /^error: .*needs a fact/);
  const plan = { ...ok, sign: "plan" as const, on: undefined, way: [[0, 0], [9, 9]] as [number, number][] };
  assert.match(says([plan])[0]!, /^error: .*of its way no source gives/);
  assert.deepEqual(says([{ ...plan, assume: "chosen" }]), []);
  assert.match(says([{ ...plan, facts: undefined, assume: "chosen" }])[0]!, /^error: .*needs a fact/);
  const number = { ...ok, sign: "number" as const };
  for (const n of [37, 38000, 218]) assert.deepEqual(says([{ ...number, number: n }]), [], String(n));
  for (const n of [38, 7, 40000]) assert.match(says([{ ...number, number: n }])[0]!, /gives the number/, String(n));
  assert.match(says([{ ...ok, sign: "intro", lines: [{ words: "x", facts: [] }] }])[0]!, /names no fact/);
  assert.match(says([{ ...ok, words: "„Wort“" }])[0]!, /^warning: .*direct speech/);
  assert.deepEqual(says([{ id: "q", sign: "question", from: "eins", to: "eins +1.4", words: "Was nun?" }]), []);
  assert.deepEqual(says([{ id: "k", sign: "inset", from: "eins", to: "eins +1.4", words: "Die Mündung", screen: [0.87, 0.2] }]), [], "where we are claims nothing");
  assert.deepEqual([...numbersIn("fifteen days, 12,000 men and 300 horse")].sort((a, b) => a - b), [15, 300, 12000]);
});

test("Signs: a small map shows sea, land, mountains and the coast of the whole stage, and no ponds", () => {
  const { sea, land, high } = style.signs.ways.inset;
  // Sea in the west, land in the east with a mountain and a pond.
  const on: Footing = { map: true, height: () => 0, shore: (x, y) => (Math.hypot(x - 60, y + 20) < 2 ? -1 : x - 30), high: (x) => x > 80 };
  const m = wholeMap(on, { west: 0, north: 0, w: 100, h: 50, cell: 1 }, 100);
  const at = (x: number, y: number) => m.ink[y * m.w + x]!;
  assert.deepEqual([m.w, m.h], [100, 50]);
  for (const [x, y, k] of [[10, 10, sea], [30, 10, 1], [45, 10, land], [60, 20, land], [90, 10, high]] as const) assert.ok(Math.abs(at(x, y) - k) < 1e-6, `${x}, ${y}: ${at(x, y)}`);
});

test("Signs: one a sentence, gone with it, never a fourth at once", () => {
  const s = scene([]);
  assert.deepEqual(sentenceTimes(s.beats, 0.5).map((x) => [x.beat, x.n, x.from, x.to]), [["eins", 1, 0, 1.5], ["eins", 2, 1.5, 3.5], ["zwei", 1, 3.5, 7]]);
  assert.match(says([ok, { ...ok, id: "b", from: "eins +0.5" }])[0]!, /b: begins in the same sentence as a/);
  assert.deepEqual(says([ok, { ...ok, id: "b", from: "eins +1.6", to: "eins.end" }]), []);
  assert.match(says([{ ...ok, to: "zwei.end" }])[0]!, /stays 5\.5 s after its sentence/);
  assert.ok(says(["a", "b", "c", "d"].map((id) => ({ ...ok, id }))).some((x) => /d: more than 3 signs at once/.test(x)));
});

test("Signs: a box stands on the first side with room and stays inside the picture", () => {
  const size = { w: 200, h: 100 };
  const at = (x: number, y: number) => ({ x, y, w: 0, h: 0 });
  const beside = (x: number, y: number) => boxBeside(size, at(x, y), ["right", "left"], 20, 1280, 720, 18);
  assert.deepEqual(beside(400, 300), { ...size, x: 420, y: 250, side: "right" });
  assert.deepEqual(beside(1200, 300), { ...size, x: 980, y: 250, side: "left" });
  assert.equal(beside(400, 5).y, 18);
});

test("Signs: the look is one name; a style may give each side its own, and every style in use is whole", () => {
  const own = style.signs.styles.studio;
  const styles = { studio: own, other: { ...own, what: "other" }, sides: { what: "s", by: { rome: "other", none: "studio" } } } as unknown as Parameters<typeof look>[2];
  assert.equal(look("rome", "other", styles).what, "other");
  assert.equal(look("rome", "sides", styles).what, "other");
  assert.equal(look("carthage", "sides", styles).what, own.what);
  assert.equal(look(undefined, "sides", styles).what, own.what);
  assert.throws(() => look(undefined, "marble", styles), /no style "marble"/);
  const mix = { ...styles, mix: { what: "m", by_sign: { speech: "sides", none: "studio" } } } as unknown as typeof styles;
  assert.equal(look("rome", "mix", mix, "speech").what, "other");
  assert.equal(look("rome", "mix", mix, "number").what, own.what);
  for (const id of Object.keys(SIGN_STYLES)) for (const who of ["rome", "carthage", "gauls", undefined]) for (const kind of SIGNS) {
    const l = look(who, id, undefined, kind);
    assert.ok(l.surfaces.bubble.fill && l.name, id);
    if (l.painter) assert.ok(painterOf(l) && l.material!.base, id);
    // Every typeface a style asks for lies in the repo with its licence.
    for (const t of Object.values(l.lettering)) assert.ok(["Cinzel", "Alegreya Sans"].includes(t.font) || SIGN_FONTS[t.font], t.font);
  }
  for (const f of Object.values(SIGN_FONTS)) for (const n of [f.file, f.file.replace(".ttf", "-OFL.txt")]) assert.ok(existsSync(join("src/web/fonts", n)), n);
});

test("Signs: a command line and a page's address try a style on", async () => {
  const { signsArg, signsQuery } = await import("../src/scene/command.ts");
  const { lookOf } = await import("../src/web/scene-load.ts");
  const line = ["stills", "s", "2", "--signs", "stone"];
  assert.equal(signsArg(line, {}), "stone");
  assert.deepEqual(line, ["stills", "s", "2"]);
  assert.equal(signsArg(["stills", "s", "book"], { npm_config_signs: "true" }), "book");
  assert.throws(() => signsArg(["--signs", "marble"], {}), /--signs takes one of: studio, stone, book/);
  assert.deepEqual([signsQuery(), signsQuery("book"), signsQuery("marble")], ["", "&signs=book", ""]);
  assert.equal(lookOf(new URLSearchParams("signs=stone")).signs, "stone");
  assert.throws(() => lookOf(new URLSearchParams("signs=marble")), /no style of signs "marble"/);
});

test("Signs: a film keeps a style of its own; the owner's choice locks nothing", () => {
  const f = scene([]).file as SceneFile;
  assert.throws(() => resolve({ ...f, sign_style: "marble" }, script, null), /no style "marble"/);
  const files = { a: { ...f }, b: { ...f } };
  for (const id of ["a", "b"]) applyOp(files, { op: "set", scene: id, target: "", field: "sign_style", value: "stone" }, "owner", { script: () => script });
  assert.deepEqual([files.a.sign_style, files.b.sign_style, files.a.locked], ["stone", "stone", undefined]);
});

test("Editor in Chrome: a style of signs is tried on without touching a file, then kept for every scene of the film", { skip: !hasChrome() && "Chrome not found" }, async () => {
  const dir = inventedProject(made);
  const file = (id: string) => join(dir, "content", "scenes", `${id}.json`);
  const sign = { id: "frage", sign: "question", from: "eins", to: "eins +2", words: "Und nun?" };
  for (const id of ["f", "g"]) writeFileSync(file(id), JSON.stringify({ ...sceneFile, ...(id === "f" ? { signs: [sign] } : {}) }));
  const kept = () => ["f", "g"].map((id) => (JSON.parse(readFileSync(file(id), "utf8")) as SceneFile).sign_style);
  const { server, url } = await startStudio(dir);
  servers.push(server);
  const p = await drive(`${url}?scene=f`, { made, servers });
  const button = `[...document.querySelectorAll("button")].find((b) => b.textContent.includes("Im ganzen Film so"))`;
  const first = `document.querySelector("#signs").options[0].textContent`;
  assert.equal(await p.value(first), `Zeichen wie im Film (${SIGN_STYLES[SIGN_STYLE]})`);
  assert.equal(await p.value(`${button}.hidden`), true);
  await p.value(`(() => { const s = document.querySelector("#signs"); s.value = "book"; s.dispatchEvent(new Event("change")); })()`);
  assert.equal(await p.value(`${button}.hidden`), false);
  assert.deepEqual(kept(), [undefined, undefined]);
  await p.value(`${button}.click()`);
  await p.until("the style in both scenes", () => kept().join() === "book,book");
  await p.until("the picker back on the film", () => p.value<boolean>(`document.querySelector("#signs").value === "" && ${button}.hidden && ${first} === "Zeichen wie im Film (Buch)"`));
  p.close();
});

test("Signs: the ribbon draws every sign but a land's name and the small map; every other style keeps its plates", () => {
  for (const id of Object.keys(SIGN_STYLES)) for (const kind of SIGNS) {
    const l = look("carthage", id, undefined, kind);
    assert.equal(tells(l, kind) !== undefined, l.told !== undefined && kind !== "region" && kind !== "inset", `${id} ${kind}`);
    if (l.told) assert.ok(l.told in TOLD, `${id}: ${l.told}`);
  }
  assert.equal(look(undefined).told, "ribbon", "the owner's pick of 30 December 2026");
});

test("Signs: a ribbon in the wind follows from its second alone and never strays far from its place", () => {
  const wave = { held: 1.4, free: 3.6, long: 330, pass: 3.4, bend: 5 };
  for (let t = 0; t < 20; t += 0.37) for (let x = 0; x <= 400; x += 25) {
    const y = hang(wave, 0, 400, t, 5)(x);
    assert.equal(y, hang(wave, 0, 400, t, 5)(x));
    assert.ok(Math.abs(y) < 12, `${t} s, ${x}: ${y}`);
  }
});

test("what a commander says leaves the top of his pole, over his flag, and stands beside him where the picture ends", () => {
  const now = (beside?: "left" | "right" | "above" | "below", first: [number, number] = [600, 500]) => ({ sign: { id: "a", sign: "speech", ...(beside ? { beside } : {}) }, at: [600, 500], first, age: 1, left: 1 }) as unknown as SignNow;
  const size = { w: 300, h: 80 };
  const put = (n: SignNow, pole: [number, number]) => offPole(n, size, [600, 500], pole, 1, (p) => [p[0], p[1]], 1280, 24);
  const right = put(now(), [600, 300])!;
  assert.deepEqual(right.tip, [600, 300]);
  assert.ok(right.x > 600 && right.y + right.h < 300, "to the right and above the flag");
  const left = put(now("left"), [600, 300])!;
  assert.ok(left.on === "left" && left.x + left.w < 600);
  assert.equal(put(now(), [600, 90]), null, "no room above");
  assert.equal(put(now(), [1000, 300]), null, "no room to the right");
  assert.equal(put(now("below"), [600, 300]), null, "the scene wants it below");
  // It came where there was no room, and stays beside the banner though its army has walked on.
  assert.equal(put(now(undefined, [1000, 500]), [600, 300]), null);
});

test("a sign of a unit without a commander hangs on its men as drawn; the banner keeps the signs of an army that has one", () => {
  const long = { id: "s", title: "S", language: "de", words_per_minute: 120, beats: [{ id: "eins", text: Array(40).fill("Wort").join(" ") }] } as unknown as Script;
  const f = {
    ...sceneFile, stage: "campaign", script: "s", timing: { words_per_minute: 120, pause: 0, tail: 0, how: "test" },
    camera: [{ at: "eins", look: [0, 0], width_km: 205 }], places: {}, texts: [], troops: [{ at: "eins", look: "men" }], intents: [],
    groups: [{ id: "reiter", element: "counter.horse", side: "rome", count: 1, basis: "invented", facts: ["ein-fakt"], men: [{ at: "eins", few: true, facts: ["ein-fakt"] }], keys: [{ at: "eins", line: [[0, 0], [0, 0]], alpha: 1 }, { at: "eins +5", seconds: 5, line: [[30000, 0], [30000, 0]] }] }],
    signs: [{ id: "a", sign: "word", from: "eins +1", to: "eins +12", words: "Reiter", on: { group: "reiter" }, assume: "test" }],
  } as unknown as SceneFile;
  const s = resolve(f, long, null);
  const flat: Footing = { map: true, height: () => 0, shore: () => 12800 };
  for (const t of [2, 7, 11]) {
    const m = momentOf(s, t);
    const [n] = signsOnMen(s, flat, m, m.view, () => false);
    const men = groupStand(s, flat, "reiter", t, m.view)!;
    assert.deepEqual(n!.men, men);
    for (const i of [0, 1] as const) assert.ok(n!.at![i] >= men[0][i] && n!.at![i] <= men[1][i], `${t} s: among its men`);
    assert.ok(Math.hypot(n!.at![0] - m.signs[0]!.at![0], n!.at![1] - m.signs[0]!.at![1]) > 1000, `${t} s: they stand beside the unit's place`);
    assert.deepEqual(signsOnMen(s, flat, m, m.view, () => true), m.signs, "beside the banner");
  }
  const first = (t: number) => ((m) => signsOnMen(s, flat, m, m.view, () => false)[0]!.first)(momentOf(s, t));
  assert.deepEqual(first(2), first(11), "it keeps the side it came on");
});
