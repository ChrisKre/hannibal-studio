/**
 * Realms in a scene (#213, #214): the year shown, a realm gaining ground, the spotlight, and what the check says about
 * them. Invented realm files and scenes; the real realm file only for the catalogue's canvases.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import type { RealmFile } from "../src/map/realms.ts";
import { ELEMENTS } from "../src/scene/elements.ts";
import { GROW, momentOf, resolve, type SceneFile, type Script } from "../src/scene/model.ts";
import { realmTrackProblems } from "../src/scene/realm-track.ts";

const script: Script = {
  title: "Invented",
  beats: [
    { id: "eins", text: "Ein zwei drei vier fünf sechs.", see: "The realms appear" },
    { id: "zwei", text: "Sieben acht neun zehn elf zwölf.", see: "A realm gains ground" },
    { id: "drei", text: "Dreizehn vierzehn fünfzehn sechzehn siebzehn achtzehn.", see: "The spotlight on one realm" },
  ],
};
// 6 words at 120 a minute = 3 s, + 0.5: beats start at 0, 3.5, 7.
const base = (more: Partial<SceneFile>): SceneFile => ({
  format: 1, title: "t", script: "t", stage: "toy", timing: { words_per_minute: 120, pause: 0.5, tail: 1, how: "test" },
  camera: [{ at: "eins", look: [0, 0], width_km: 100 }], groups: [], texts: [], ...more,
});

const toy: RealmFile = {
  campaign: "toy",
  sides: { red: "rome", purple: "carthage" },
  areas: [
    { id: "red-home", side: "red", kind: "ruled", from: "300", facts: ["f"], why: "toy", round: { at: [0, 0], km: 50, edge: "firm" } },
    { id: "red-colony", side: "red", kind: "ruled", from: "218", facts: ["f"], why: "toy", round: { at: [1, 0], km: 10, edge: "approximate" } },
    { id: "purple-later", side: "purple", kind: "ruled", from: "200", facts: ["f"], why: "toy", round: { at: [2, 0], km: 10, edge: "approximate" } },
  ],
} as unknown as RealmFile;

test("Realms: the year of the last change; a new year fades in; null takes them away", () => {
  const s = resolve(base({ realms: [{ at: "eins", year: 218, campaign: "toy", seconds: 2 }, { at: "drei", year: null }] }), script, null);
  assert.equal(momentOf(s, 0).realms!.alpha, 0);
  assert.equal(momentOf(s, 1).realms!.alpha, 0.5);
  assert.deepEqual(momentOf(s, 3).realms, { campaign: "toy", year: 218, alpha: 1 });
  assert.equal(momentOf(s, 7.5).realms, null);
  // A scene without realms has none, and no grows or spotlight.
  const plain = momentOf(resolve(base({}), script, null), 1);
  assert.equal(plain.realms, null);
  assert.deepEqual(plain.grows, {});
  assert.equal(plain.spot, null);
  assert.throws(() => resolve(base({ realms: [{ at: "eins", year: 218.5 }] }), script, null), /whole number/);
  assert.throws(() => resolve(base({ realms: [{ at: "zwei", year: 218 }, { at: "eins", year: 217 }] }), script, null), /before the change above/);
});

test("Grow: hidden before it starts, then 0 to 1 over its seconds; it needs realms shown and an event", () => {
  const s = resolve(base({ realms: [{ at: "eins", year: 218 }], grows: [{ area: "red-colony", at: "zwei", event: "colony-founded" }] }), script, null);
  assert.equal(momentOf(s, 1).grows["red-colony"], 0);
  assert.equal(momentOf(s, 3.5 + GROW / 2).grows["red-colony"], 0.5);
  assert.equal(momentOf(s, 3.5 + GROW + 1).grows["red-colony"], 1);
  assert.throws(() => resolve(base({ grows: [{ area: "red-colony", at: "zwei", event: "e" }] }), script, null), /no realms are shown/);
  assert.throws(() => resolve(base({ realms: [{ at: "eins", year: 218 }], grows: [{ area: "red-colony", at: "zwei", event: "" }] }), script, null), /event/);
});

test("Spotlight: falls over its seconds from `from`, lifts before `to`; the strongest wins", () => {
  const s = resolve(base({ realms: [{ at: "eins", year: 218 }], spotlights: [{ on: ["red"], from: "drei", to: "drei.end", seconds: 1 }] }), script, null);
  assert.equal(momentOf(s, 6).spot, null);
  assert.equal(momentOf(s, 7.5).spot!.strength, 0.5);
  assert.deepEqual(momentOf(s, 8.5).spot, { on: ["red"], strength: 1 });
  assert.throws(() => resolve(base({ spotlights: [{ on: [], from: "eins", to: "zwei" }] }), script, null), /names the realms/);
  assert.throws(() => resolve(base({ spotlights: [{ on: ["red"], from: "zwei", to: "eins" }] }), script, null), /before "from"/);
});

test("Check: realm files, areas that hold in the year shown, events that exist, spotlights on areas or sides", () => {
  const read = (c: string) => (c === "toy" ? toy : null);
  const events = new Set(["colony-founded"]);
  const ok = base({ realms: [{ at: "eins", year: 218, campaign: "toy" }], grows: [{ area: "red-colony", at: "zwei", event: "colony-founded" }], spotlights: [{ on: ["red", "red-home"], from: "drei", to: "drei.end" }] });
  assert.deepEqual(realmTrackProblems(ok, read, events), []);
  const bad = base({
    realms: [{ at: "eins", year: 218, campaign: "toy" }, { at: "zwei", year: 218, campaign: "nowhere" }],
    grows: [{ area: "purple-later", at: "zwei", event: "colony-founded" }, { area: "red-colony", at: "zwei", event: "made-up" }, { area: "nothing", at: "zwei", event: "colony-founded" }],
    spotlights: [{ on: ["green"], from: "drei", to: "drei.end" }],
  });
  const p = realmTrackProblems(bad, read, events).join("\n");
  assert.match(p, /no realm file data\/map\/realms\/nowhere\.json/);
  assert.match(p, /purple-later: the area does not hold in 218/);
  assert.match(p, /no event "made-up"/);
  assert.match(p, /no area "nothing"/);
  assert.match(p, /"green" is neither an area nor a side/);
  assert.match(realmTrackProblems(base({ spotlights: [{ on: ["red"], from: "eins", to: "zwei" }] }), read, events).join(), /need realms shown/);
});

test("Catalogue: the realm elements, on the realms layer, drawn by the realms layer", () => {
  const ids = ELEMENTS.filter((e) => e.layer === "realms").map((e) => e.id);
  assert.deepEqual(ids, ["realm.plate", "realm.ally", "realm.name", "realm.spotlight"]);
  for (const id of ids) assert.equal(ELEMENTS.find((e) => e.id === id)!.draw, "realms");
  assert.ok(ELEMENTS.find((e) => e.id === "realm.plate")!.verbs.includes("grow"));
  assert.deepEqual(ELEMENTS.find((e) => e.id === "realm.spotlight")!.verbs, ["fall", "lift"]);
});

test("One empire, one colour: the theme's sides and realm plates follow their empire, and a drift is named", async () => {
  const { empireProblems, HANNIBAL } = await import("../src/web/theme.ts");
  assert.deepEqual(empireProblems(HANNIBAL), []);
  const drift = structuredClone(HANNIBAL);
  drift.realms!.colours.carthage = { plate: "#4b1f5c", ally: "#7d5a8c" };
  drift.sides.column = { fill: "#28543a", light: "#5b8a66" };
  const p = empireProblems(drift);
  assert.equal(p.length, 2);
  assert.match(p.join("\n"), /side column is #28543a/);
  assert.match(p.join("\n"), /realm plate carthage is #4b1f5c/);
});
