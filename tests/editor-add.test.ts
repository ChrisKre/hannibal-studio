/**
 * Adding a sign or a piece of writing by hand (#395): what each kind needs, when it stands, the line it becomes. The pure
 * parts first; the last test adds two in Chrome.
 */
import assert from "node:assert/strict";
import { cpSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, test } from "node:test";
import { type Pair, resolve, type SceneFile } from "../src/scene/model.ts";
import { SIGNS, signProblems } from "../src/kits/signs/index.ts";
import { addOps, counts, type Draft, idFor, KINDS, kindsFor, missing, newDraft, says, spanAt } from "../src/studio/add-ops.ts";
import { handEditProblems } from "../src/studio/evidence.ts";
import { Studio } from "../src/studio/journal.ts";
import type { Op } from "../src/studio/ops.ts";
import { startStudio } from "../src/studio/serve.ts";
import { drive } from "./drive.ts";
import { hasChrome, inventedProject, sceneFile, script } from "./invented.ts";

const made: string[] = [];
const servers: { close(): void }[] = [];
afterEach(() => {
  while (servers.length) servers.pop()!.close();
  while (made.length) rmSync(made.pop()!, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
});

/** Two parts of ten seconds, the first with two sentences of five. */
const five = Array(9).fill("Wort").join(" ");
const long = { ...script, beats: [{ ...script.beats[0]!, id: "eins", text: `${five} Ende. ${five} Schluss.`, facts: ["ein-fakt"] }, { ...script.beats[0]!, id: "zwei", text: `${five} ${five} Wort Ende.`, facts: [] }] };
const file = {
  ...sceneFile, stage: "campaign", title: "Karte", timing: { words_per_minute: 120, pause: 0, tail: 0, how: "test" }, places: {}, texts: [],
  groups: ["hinten", "vorn"].map((id, i) => ({ id, element: "counter.column", side: "carthage", count: 1, basis: "invented", facts: ["ein-fakt"], keys: [{ at: "eins", line: [[i * 12000 - 6000, 0], [i * 12000 - 6000, 0]], alpha: 1 }] })),
  camera: [{ at: "eins", look: [0, 0], width_km: 60 }],
} as unknown as SceneFile;
const scene = (f: SceneFile = file) => resolve(f, long, null);
const kind = (id: string) => KINDS.find((k) => k.id === id)!;

function project() {
  const dir = inventedProject(made);
  const path = join(dir, "content", "scenes", "h.json");
  writeFileSync(path, JSON.stringify(file));
  writeFileSync(join(dir, "content", "scripts", "s.json"), JSON.stringify(long));
  for (const other of ["s", "elsewhere", "broken"]) rmSync(join(dir, "content", "scenes", `${other}.json`));
  const studio = new Studio(dir);
  return { dir, now: () => JSON.parse(readFileSync(path, "utf8")) as SceneFile, apply: (ops: Op[]) => studio.apply(ops, "owner") };
}
/** A draft with everything its kind asks for. */
const full = (id: string): Draft => {
  const k = kind(id);
  return {
    ...newDraft(k), words: `Etwas ${id}`, facts: k.backing === "none" ? [] : ["ein-fakt"], why: k.place === "way" ? "gewählt" : "",
    ...(k.place === "way" ? { way: [[0, 0], [5000, 0], [9000, 3000]] as Pair[] } : k.place === "pair" ? { between: ["hinten", "vorn"] } : k.spot ? {} : { on: [100, 200] as Pair }),
    ...(says(k) ? { source: "Polybios" } : {}), ...(counts(k) ? { number: 12 } : {}), ...(id === "intro" ? { lines: [{ words: "Konsul", fact: "ein-fakt" }, { words: "", fact: "" }] } : {}),
  };
};

test("Every sign can be added; what a kind still needs is said, and complete ones pass the checks", () => {
  assert.deepEqual(kindsFor(true).filter((k) => k.list === "signs").map((k) => k.id).sort(), [...SIGNS].sort());
  assert.deepEqual(kindsFor(false).map((k) => k.id), ["label", "caption", "counter"]);
  for (const k of KINDS) {
    assert.ok(missing(newDraft(k)).length, `${k.id}: an empty one lacks something`);
    assert.deepEqual(missing(full(k.id)), [], k.id);
    const { now, apply } = project();
    apply(addOps(scene(), "h", full(k.id), 6));
    const [x] = (now() as unknown as Record<string, Record<string, unknown>[]>)[k.list]!;
    assert.equal(x!.locked, true, `${k.id}: the agent leaves it alone`);
    assert.deepEqual([signProblems(scene(now()), () => "about 12 men"), handEditProblems(now())], [[], []], k.id);
  }
  assert.ok(missing({ ...full("race"), between: ["hinten"] }).includes("wer vorn ist (Klick auf ihn)"));
  assert.ok(missing({ ...full("number"), number: undefined }).includes("die Zahl"));
  assert.ok(missing({ ...full("speech"), facts: [], why: "so gedacht" }).includes("ein Fakt"), "what someone said needs a source");
  assert.deepEqual(missing({ ...full("label"), facts: [], why: "der Name im Skript" }), []);
});

test("A sign stands for its sentence, writing for the whole part", () => {
  const s = scene();
  assert.deepEqual(spanAt(s, kind("word"), 2), { from: "eins", to: "eins +5", start: 0, end: 5 });
  assert.deepEqual(spanAt(s, kind("word"), 6), { from: "eins +5", to: "eins.end", start: 5, end: 10 });
  assert.deepEqual(spanAt(s, kind("caption"), 6), { from: "eins", to: "eins.end", start: 0, end: 10 });
});

test("Its name comes out of its words and is there only once", () => {
  const { now, apply } = project();
  assert.equal(idFor(scene(), "Über die Straße, und weiter noch"), "ueber-die-strasse-und");
  for (const t of [2, 6]) apply(addOps(scene(now()), "h", full("word"), t));
  assert.deepEqual(now().signs!.map((x) => x.id), ["etwas-word", "etwas-word-2"]);
});

test("In Chrome: a way and a day are added, seen before they are saved, and taken back one by one", { skip: !hasChrome() && "no Chrome" }, async () => {
  const { dir, now } = project();
  // The invented stage made ten times as wide.
  const map = join(dir, "data", "cache", "map", "campaign");
  cpSync(join(dir, "data", "cache", "map", "test"), map, { recursive: true });
  const larger = (name: string, change: (x: Record<string, never>) => object) => writeFileSync(join(map, name), JSON.stringify(change(JSON.parse(readFileSync(join(map, name), "utf8")))));
  larger("stage.json", (x) => ({ ...x, box: Object.fromEntries(Object.entries(x.box!).map(([side, v]) => [side, 10 * (v as number)])) }));
  larger("rivers.json", (x) => ({ ...x, lines: [] }));
  const before = readFileSync(join(dir, "content", "scenes", "h.json"), "utf8");
  const site = await startStudio(dir);
  servers.push(site.server);
  const p = await drive(`${site.url}?scene=h`, { made, servers });
  const press = (what: string) => p.until(what, () => p.value<boolean>(`(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.startsWith(${JSON.stringify(what)}) && !x.disabled && x.offsetParent); b?.click(); return !!b; })()`));
  const write = (label: string, text: string) => p.value(`(() => { const i = [...document.querySelectorAll('#add input')].find((x) => x.ariaLabel === ${JSON.stringify(label)}); i.value = ${JSON.stringify(text)}; i.dispatchEvent(new Event('input')); })()`);
  const says = (what: RegExp) => p.until(String(what), async () => what.test(await p.value<string>("document.querySelector('#add')?.innerText ?? ''")));
  const click = async (u: number, v: number) => {
    const at = await p.value<{ x: number; y: number }>(`(() => { const r = document.querySelector('#wrap canvas').getBoundingClientRect(); return { x: r.x + ${u} * r.width, y: r.y + ${v} * r.height }; })()`);
    await p.mouse("mousePressed", at.x, at.y);
    await p.mouse("mouseReleased", at.x, at.y);
  };
  try {
    await p.until("the page", () => p.value<boolean>("document.body.dataset.ready === '1'"));
    await p.value("(() => { const s = document.querySelector('#film input'); s.value = 7; s.dispatchEvent(new Event('input')); })()");
    await press("Dazu");
    await press("Geplanter Weg");
    await click(0.3, 0.6);
    await click(0.7, 0.3);
    await says(/2 Punkte gesetzt/);
    await write("Was er vorhat", "Hinüber");
    await write("Was an diesem Weg keine Quelle sagt", "gewählt");
    await says(/Es fehlt noch: ein Fakt\./);
    assert.equal(readFileSync(join(dir, "content", "scenes", "h.json"), "utf8"), before, "nothing is saved yet");
    await p.value("document.querySelector('#add input[type=checkbox]').click()");
    await press("Hinzufügen");
    await p.until("it is chosen", () => p.value<boolean>("studio.selected() === 'signs/hinueber'"));
    const x = now().signs![0]!;
    assert.deepEqual([x.sign, x.way!.length, x.facts, x.assume, x.from, x.to, x.locked], ["plan", 2, ["ein-fakt"], "gewählt", "eins +5", "eins.end", true]);

    // A second sign for the same sentence is named before it is added; Esc goes back without a trace.
    await press("Dazu");
    await press("Frage");
    await write("Frage", "Und dann?");
    await says(/Ein Zeichen je Satz/);
    await press("Abbrechen");
    await p.until("the form is gone", () => p.value<boolean>("!document.querySelector('#add')"));
    assert.equal(now().signs!.length, 1);

    // How far one is ahead: a click on each of the two.
    await press("Dazu");
    await press("Vorsprung");
    for (const id of ["hinten", "vorn"]) {
      const [u, v] = await p.value<[number, number]>(`(() => { const c = document.querySelector('#wrap canvas'), q = studio.at('groups/${id}')[0]; return [q.x / c.width, q.y / c.height]; })()`);
      await click(u, v);
    }
    await says(/Hinten: .+ Vorn: /);
    await press("Abbrechen");
    await p.until("no form", () => p.value<boolean>("!document.querySelector('#add')"));

    await press("Dazu");
    await press("Tag");
    await write("Wortlaut", "3. Nacht");
    await write("Ohne Fakt: warum, in einem Satz", "so zählt das Skript");
    await press("Hinzufügen");
    await p.until("the day", () => p.value<boolean>("studio.selected() === 'texts/0'"));
    assert.deepEqual([now().texts[0]!.kind, now().texts[0]!.from, now().texts[0]!.to], ["counter", "eins", "eins.end"]);
    await press("Zurück");
    await p.until("the day gone", () => !now().texts.length);
    assert.equal(now().signs!.length, 1);
    await p.until("the page has read it", () => p.value<boolean>("!studio.scene().file.texts.length"));
    await press("Zurück");
    await p.until("the way gone", () => !now().signs?.length);
  } finally {
    p.close();
  }
});
