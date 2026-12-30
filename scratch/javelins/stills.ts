/**
 * Test pictures of volleys, drawn by the studio itself: javelins on the slope, shields nailed together and thrown away, at the ring of wagons, at the Rhône.
 *
 *   HANNIBAL_ROOT=/tmp/javelins node scratch/javelins/stills.ts OUT [NAME…]      (AT=6.2,7 other seconds, SMALL=1 quicker)
 *
 * Needs the stages built (`npm run map -- build battlefield --series caesar`, and `rhone-geneva`). Where anyone stands, how many
 * and who falls are guesses, to show that the studio can draw the storyboard cards `hang-speere` with its shields, `wagen-wall` and the night on the Rhône; nothing here is a scene of the episode.
 */
import { copyFileSync, existsSync, mkdirSync, symlinkSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const ROOT = process.env.HANNIBAL_ROOT!;
const SERIES = resolve(import.meta.dirname, "..", "..", "series", "caesar", "data");
for (const d of ["content/scenes", "content/scripts", "data/cache"]) mkdirSync(join(ROOT, d), { recursive: true });
copyFileSync(join(SERIES, "series.json"), join(ROOT, "data", "series.json"));
for (const [from, to] of [["cache/map", "cache/map"], ["map", "map"]] as const) if (!existsSync(join(ROOT, "data", to))) symlinkSync(join(SERIES, from), join(ROOT, "data", to));

type P = [number, number];
const one = (p: P): [P, P] => [p, p];
const group = (id: string, element: string, side: string, at: P, facing: number, more: object = {}) => ({ id, element, side, count: 1, basis: "invented", keys: [{ at: "a", line: one(at), alpha: 1, facing }], ...more });
const view = (stage: string, look: P, width_km: number, light: string, groups: object[], more: object = {}) => ({ stage, time: [{ at: "a", light, hour: light, assume: "test" }], troops: [{ at: "a", look: "men" }], camera: [{ at: "a", look, width_km }], groups, ...more });
const PILA = { weapon: "pilum", facts: ["javelins-pin-the-shields"] };
const GUESS = "how many units, where they stand and who falls";
const row = (id: string, g: string, xs: number[], y: number, facing: number) => xs.map((x, i) => ({ id: `${id}${i}`, group: g, blocks: 25, files: 5, at: [x, y], facing }));

const SCENES: Record<string, { file: object; at: number[] }> = {
  // `hang-speere`: down the slope into the closed line, then with swords into the gaps.
  hang: {
    at: [3.4, 4.6, 5.6, 7.5, 14],
    file: view("battlefield", [-750, 50], 4, "day", [group("rom", "counter.foot", "rome", [-1300, 50], 90), group("helv", "counter.foot", "helvetii", [-650, 50], 270)], {
      battles: [{
        id: "hang", from: "a", at: [-1000, 50], ahead: 90, version: 1, assume: GUESS,
        units: [...row("r", "rom", [-430, -145, 145, 430], -190, 0), ...row("h", "helv", [-430, -145, 145, 430], 260, 180)],
        steps: [], meet: [{ units: ["r0", "r1", "r2", "r3"], on: ["h0", "h1", "h2", "h3"], contact: "a +13" }],
      }],
      volleys: [{ at: "a +2.6", shooters: "rom", target: "helv", count: 110, over: 1.6, stuck: 9, ...PILA }],
    }),
  },
  // The same with the shields: nailed together in pairs, shaken, thrown away before the lines meet.
  schilde: {
    at: [5.6, 7, 9, 12, 18],
    file: view("battlefield", [-750, 50], 4, "day", [group("rom", "counter.foot", "rome", [-1300, 50], 90), group("helv", "counter.foot", "helvetii", [-650, 50], 270)], {
      battles: [{
        id: "hang", from: "a", at: [-1000, 50], ahead: 90, version: 1, assume: GUESS,
        units: [...row("r", "rom", [-430, -145, 145, 430], -190, 0), ...row("h", "helv", [-430, -145, 145, 430], 260, 180)],
        steps: [], meet: [{ units: ["r0", "r1", "r2", "r3"], on: ["h0", "h1", "h2", "h3"], contact: "a +15" }],
      }],
      volleys: [{ at: "a +2.6", shooters: "rom", target: "helv", count: 130, over: 1.6, stuck: 7, pins: 0.75, holds: 3.5, ...PILA }],
    }),
  },
  // From near, a side with round shields and one with a stripe; the men then walk off and leave the shields.
  "schilde-nah": {
    at: [5.4, 6.5, 8, 11, 16],
    file: view("battlefield", [-800, 50], 1.6, "day", [
      group("r", "counter.foot", "rome", [-1150, 50], 90),
      { ...group("h", "counter.foot", "aedui", [-700, 50], 270), keys: [{ at: "a", line: one([-700, 50]), alpha: 1, facing: 270 }, { at: "a +11", seconds: 9, line: one([-450, 50]), facing: 270 }] },
    ], { volleys: [{ at: "a +1.8", shooters: "r", target: "h", count: 60, pins: 0.8, ...PILA }] }),
  },
  // `wagen-wall`: from the wagons and from between their wheels.
  wagen: {
    at: [6, 9, 14],
    file: view("battlefield", [1200, -250], 4, "night", [group("burg", "wagon-ring", "helvetii", [1650, -250], 270), group("rom", "counter.foot", "rome", [700, -250], 90), group("licht", "fire", "neutral", [1700, -250], 0), group("licht2", "fire", "neutral", [500, 330], 0)], {
      battles: [{
        id: "burg", from: "a", at: [1650, -250], ahead: 90, version: 1, assume: GUESS, walls: [{ group: "burg", until: "b +15" }],
        units: row("r", "rom", [-300, 0, 300], -1150, 0),
        steps: [{ do: "march", at: "a +0.5", units: ["r0", "r1", "r2"], to: [[-300, -900], [0, -900], [300, -900]] }],
      }],
      volleys: [{ at: "a +2", shooters: "burg", target: "rom", weapon: "javelin", count: 90, over: 14, facts: ["battle-until-deep-night"] }],
    }),
  },
  // The night on the Rhône: from the bank onto the boats, by night.
  rhone: {
    at: [5, 8],
    file: view("rhone-geneva", [-1750, 350], 5, "night", [
      ...([[-1550, 170], [-3030, -460]] as const).map(([x, y], i) => group(`r${i}`, "counter.foot", "rome", [x, y], 0)),
      ...([[-1000, 1180], [-1250, 840], [-1500, 760], [-2000, 600], [-2250, 640], [-2750, 780]] as const).map(([a, b], i) => group(`f${i}`, "boat", "helvetii", [a, b], 180, { afloat: [{ from: "a", to: "c.end", why: "boat" }] })),
      group("feuer", "fire", "neutral", [-1130, 370], 0),
    ], {
      ramparts: [{ side: "rome", points: [[500, 1900], [250, 1250], [-500, 800], [-1500, 150], [-2800, -250], [-3300, -700], [-3700, -1700]], from: "a", to: "c.end", forts: [0.3], facts: ["wall-from-the-lake-to-the-jura"], assume: "where it ran there" }],
      volleys: [2, 3, 1].map((f, i) => ({ at: `a +${2 + i}`, shooters: "r0", target: `f${f}`, weapon: "javelin", count: 24, over: 5, facts: ["helvetii-fail-at-the-rhone"] })),
    }),
  },
  // From near, to look at how it is made: javelins, arrows, and onto a place.
  nah: {
    at: [2.6, 3.4, 5, 8],
    file: view("battlefield", [-900, 50], 1.6, "day", [group("r", "counter.foot", "rome", [-1150, 50], 90), group("h", "counter.foot", "helvetii", [-700, 50], 270)], { volleys: [{ at: "a +1.8", shooters: "r", target: "h", count: 60, ...PILA }] }),
  },
  pfeile: {
    at: [3, 5],
    file: view("battlefield", [-900, 50], 2.4, "day", [group("r", "counter.foot", "helvetii", [-1300, 50], 90), group("h", "counter.foot", "rome", [-600, 50], 270)], { troops: [{ at: "a", look: "blocks" }], volleys: [{ at: "a +2", shooters: "r", target: "h", assume: "test" }, { at: "a +2", shooters: "h", on: [-950, -150], weapon: "javelin", count: 20, assume: "test" }] }),
  },
};

writeFileSync(join(ROOT, "content", "scripts", "test.json"), JSON.stringify({ title: "Test", language: "de", beats: ["a", "b", "c"].map((id) => ({ id, text: `${Array(40).fill("wort").join(" ")}.`, see: "…", without_fact: "label" })) }));
const BASE = { format: 1, script: "test", timing: { words_per_minute: 120, pause: 0, tail: 0, how: "test" }, moods: [], texts: [], falls: [], flashes: [], arrows: [] };
const [out, ...only] = process.argv.slice(2);
const { sceneStills } = await import("../../src/scene/command.ts");
const size = process.env.SMALL ? { w: 1280, h: 720 } : { w: 1920, h: 1080 };
for (const [name, { file, at }] of Object.entries(SCENES).filter(([k]) => !only.length || only.includes(k))) {
  writeFileSync(join(ROOT, "content", "scenes", `${name}.json`), JSON.stringify({ ...BASE, title: name, ...file }));
  console.log(name, await sceneStills(ROOT, name, process.env.AT ? process.env.AT.split(",").map(Number) : at, size, join(out!, name)));
}
