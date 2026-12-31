/**
 * The close view of Hannibal's camp by the Rhône for the script `rhone-uebergang-d`: writes the batch that makes the scene.
 *
 *   node scratch/halt/rhone-camp.ts > BATCH.json && npm run studio -- op BATCH.json
 *
 * Polybius: the camp by the river that night (3.44), its palisade, and the march out of it at first light (3.45).
 * The seconds are the clock of the film as the voice makes it; they are written as beat plus offset.
 */
import { resolve } from "node:path";
import { loadScene } from "../../src/scene/command.ts";

type P = [number, number];
const beats = loadScene(resolve(import.meta.dirname, "..", ".."), "rhone-am-fluss").beats;
/** An offset stretches with its beat when the voice is longer than planned, so it is reckoned back. */
const s = (t: number) => {
  const b = beats.filter((b) => b.start <= t + 0.01).at(-1)!;
  const d = Math.round(((t - b.start) / (b.end - b.start)) * b.planned * 100) / 100;
  return d > 0.02 ? `${b.id} +${d}` : b.id;
};
const C: P = [-5500, -13200];
const on = ([x, y]: P): P => [C[0] + x, C[1] + y];
const line = (p: P) => [on(p), on(p)];
const T = { from: 392, done: 416, sleep: 504.5, wake: 508, to: 522 };
const PACE = 40;
const GATE: P = [330, 262];
const left = ["army-across-and-camped", "rhone-camp-has-a-palisade"];
const banks = (facts: string[]) => [{ at: s(T.from - 19), river: "rhone", bank: "left", facts }];
/** `by`: a place on the way to the gate, for a column that would have to turn on the spot. */
const foot = (n: number, stand: P, wait: number, by?: P) => {
  const first = by ? Math.hypot(stand[0] - by[0], stand[1] - by[1]) / PACE : 0;
  const start = by ?? stand;
  const way = first + Math.hypot(start[0] - GATE[0], start[1] - GATE[1]) / PACE;
  const off = T.to + wait;
  return {
    id: `fuss-${n}`, element: "counter.column", side: "carthage", count: 1, size: 1.3, basis: "source", facts: left, for: "carthaginian-army",
    note: "A part of Hannibal's foot. That the foot camped here and marched out at first light is Polybius's; who stood where is chosen.", banks: banks(left),
    keys: [
      { at: s(T.from - 19), line: line([stand[0] - 416, stand[1] - 312]), alpha: 1 },
      { at: s(T.from - 19), seconds: 13, line: line(stand), ease: "linear" },
      { at: s(off), line: line(stand) },
      ...(by ? [{ at: s(off), seconds: Math.round(first * 100) / 100, line: line(by), ease: "linear" }] : []),
      { at: s(off + first), seconds: Math.round((way - first) * 100) / 100, line: line(GATE), ease: "linear" },
      { at: s(off + way), seconds: 30, line: line([GATE[0] + 0.72 * 30 * PACE, GATE[1] + 0.69 * 30 * PACE]), ease: "linear" },
    ],
  };
};
const horse = (id: string, note: string, keys: object[]) => ({ id, element: "counter.horse", side: "carthage", count: 1, size: 1.3, basis: "source", facts: ["cavalry-screen-toward-the-sea"], for: "carthaginian-cavalry", note, banks: banks(["army-across-and-camped"]), keys });
const scene = {
  format: 1, title: "Hannibals Lager am Fluss, ganz nah", script: "rhone-uebergang-d", stage: "rhone-crossing", status: "draft",
  timing: { words_per_minute: 130, pause: 0.6, tail: 1.5, voice: true, how: "Each beat lasts its speech (content/voice/rhone-uebergang-d.json) plus a pause of 0.6 s; the fight keeps the length its `pace` in the script gives." },
  places: { lager: { at: C, why: "Where the scene `rhone-am-fluss` has the camp, moved some 600 m towards the river so that the picture shows both. Polybius: by the river itself; the spot is chosen." } },
  camera: [{ at: s(T.from - 4), look: on([-190, -40]), width_km: 1.75 }],
  rivers: [{ id: "rhone", name: "Rhône", through: [-7215, -13695] }],
  troops: [{ at: 0, look: "men" }],
  time: [
    { at: s(405.07), light: "evening", hour: "Abend", assume: "Polybius: they camped that night by the river; evening light for the work before it is chosen." },
    { at: s(417.09), seconds: 0, light: "day", hour: "Stunde unbekannt", assume: "The assembly and the council have no hour; day claims nothing here." },
    { at: s(494), seconds: 7, light: "evening", hour: "Abend", assume: "Before the sunrise of the march out lies the evening." },
    { at: s(501.5), seconds: 3.5, light: "night", hour: "Nacht", assume: "The night before the march out." },
    { at: s(511), seconds: 7, light: "golden", hour: "Sonnenaufgang", facts: ["cavalry-screen-toward-the-sea"] },
  ],
  groups: [
    foot(1, [140, 125], 0), foot(2, [-130, 125], 0.6), foot(3, [140, -125], 8.8, [200, -80]), foot(4, [-130, -125], 11.4),
    horse("wache", "Horse that rides before the camp, on the side of the sea. The guard is a guess; that horse stood there at sunrise is Polybius's.", [{ at: s(T.from - 4), line: line([-130, -425]), alpha: 1 }, { at: s(T.to + 0.5), line: line([-130, -425]) }, { at: s(T.to + 0.5), seconds: 3, line: line([-130, -485]), ease: "linear" }]),
    horse("schirm", "More of the horse that Hannibal posts towards the sea at sunrise. Where it came from is chosen.", [
      { at: s(511), line: line([760, -440]), alpha: 1 }, { at: s(511), seconds: 13, line: line([260, -415]), ease: "linear" }, { at: s(524), seconds: 3, line: line([260, -485]), ease: "linear" }]),
  ],
  halts: [{ groups: ["fuss-1", "fuss-2", "fuss-3", "fuss-4"], patrol: ["wache"], on: C, from: s(T.from), done: s(T.done), sleep: s(T.sleep), wake: s(T.wake), to: s(T.to), wood: [on([-640, 40]), on([-660, -70])], gates: [50, 232], palisade: true, facts: left, assume: "The ditch, the shape of the line, its gates and who does which work are guesses: no source gives the plan of this camp." }],
  texts: [], intents: [],
  signs: [
    { id: "schlacht", sign: "thought", from: "entscheidung-wahl +2.5", to: "entscheidung-rat -0.1", words: "Erst die Schlacht?", on: on([47, -58]), source: "Hannibal", facts: ["boii-urge-no-battle"], beside: "left", of: "carthage" },
    { id: "erst-italien", sign: "word", from: "entscheidung-rat +0.3", to: s(514), words: "Erst Italien", on: on([47, -58]), beside: "right", facts: ["boii-urge-no-battle"] },
  ],
  sounds: [
    { sound: "river-current", at: "entscheidung-wahl", until: "entscheidung-abzug.end", gain: -30 },
    { sound: "fire-crackle", at: "entscheidung-wahl", until: "entscheidung-abzug", gain: -28 },
  ],
  on_screen: [{ from: "entscheidung-wahl", to: "elefanten-floesse", why: "Hannibal hesitates in his camp, and at sunrise the foot marches out of it." }],
};
console.log(JSON.stringify({ note: "Hannibal's camp by the Rhône, close (#898)", ops: [{ op: "new", scene: "rhone-lager", value: scene }] }));
