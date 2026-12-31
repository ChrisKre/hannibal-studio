/**
 * The river scene in eleven steps (#975, a trial): `node scratch/river-scene/make.ts` writes the pauses into the script
 * `rhone-probestueck` and the scene into content/sketches/rhone-probestueck.json. Every cue hangs on a spoken word, so after a new
 * voice: `npm run voice -- beats rhone-probestueck`, then this again. A word's second is reckoned from the letters before it.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..", "..");
const read = (p: string) => JSON.parse(readFileSync(join(root, p), "utf8"));
const write = (p: string, v: unknown) => writeFileSync(join(root, p), `${JSON.stringify(v, null, 2)}\n`);
type P = [number, number];
const ID = "rhone-probestueck";
const script = read(`content/scripts/${ID}.json`), voice = read(`content/voice/${ID}.json`);

/** Seconds of silence: before each sentence of a beat, then after the last. The voice needs the rest. */
const SILENT: Record<string, number[]> = {
  "falle-boote": [0.4, 0, 0, 0.6], "falle-volcae": [0.6, 0, 0, 1], "falle-hanno": [1.5, 0.2, 0.2, 0, 0.5], "umweg-insel": [1, 0.3, 0.3, 1],
  "umweg-geteilt": [1, 0, 3.5], "uebergang-rauch": [0.8, 1, 4], "uebergang-boote": [0.3, 0, 0, 0, 0.5], "uebergang-geschrei": [0.2, 0.2, 2],
  "uebergang-kampf": [0.4, 0.5, 3, 2.5, 2], "uebergang-flucht": [0.5, 0.8, 1.5], "uebergang-lager": [1, 0.5, 4],
};
const sentences = (t: string) => t.match(/[^.!?]+[.!?]+/g)!.map((s) => s.trim());
interface Said { text: string; at: number; lasts: number }
const said: Record<string, Said[]> = {}, length: Record<string, number> = {};
const round = (v: number) => Math.round(v * 100) / 100;
for (const b of script.beats) {
  const all = sentences(b.text), letters = all.reduce((a, s) => a + s.length, 0);
  const spoken = voice.beats.find((q: { id: string }) => q.id === b.id).seconds;
  let t = 0;
  said[b.id] = all.map((text, i) => {
    t += SILENT[b.id]![i]!;
    const lasts = (spoken * text.length) / letters, at = round(t);
    // The check wants room for 130 words a minute; the voice may be faster.
    t += Math.max(lasts + 0.35, (text.split(/\s+/).length / 130) * 60 + 0.05);
    return { text, at, lasts };
  });
  length[b.id] = Math.ceil((t + SILENT[b.id]!.at(-1)!) * 10) / 10;
  b.pace = { seconds: length[b.id], sentences: said[b.id]!.map((s) => s.at) };
}
write(`content/scripts/${ID}.json`, script);

/** The moment a word of a beat is said, and so many seconds after it. */
function on(beat: string, word: string, plus = 0): string {
  const s = said[beat]!.find((q) => q.text.includes(word));
  if (!s) throw new Error(`${beat} does not say "${word}"`);
  return at(beat, s.at + (s.lasts * s.text.indexOf(word)) / s.text.length + plus);
}
const at = (beat: string, s = 0) => (Math.abs(s) < 0.005 ? beat : `${beat} ${s < 0 ? "-" : "+"}${round(Math.abs(s))}`);
const end = (beat: string, s = 0) => at(beat, length[beat]! + s);

const START = "falle-boote", ORDER = on("uebergang-rauch", "befiehlt"), DOWN = 5.6;
/** All are men and the picture is 5 km wide: the battle's own units take over. */
const HAND = on("uebergang-rauch", "befiehlt", DOWN + 0.2);
const LAND = on("uebergang-kampf", "aus den Booten", -1.5);

/** Places, rivers and the frame of the trial; boats, battle and their ways are the film's own. */
const old = read("content/sketches/rhone-probestueck.json"), film = read("content/scenes/rhone-am-fluss.json");
const guess = "The reference piece (#975): where it stands and which way it takes is the studio's guess.";
const V = ["volcae-hold-the-far-bank"], H = ["army-at-the-rhone"], HAN = ["hanno-sent-on-the-third-night", "livy-hanno-orders"], BACK = ["gauls-caught-from-behind"], OVER = ["army-across-and-camped"];
const bank = (side: "left" | "right" | "crossing", from: string, facts: string[]) => ({ at: from, river: "rhone", bank: side, facts });
const key = (when: string, p: P[], facing?: number, alpha = 1, seconds = 0) => ({ at: when, seconds, points: p, ...(facing === undefined ? {} : { facing }), alpha });
const gone = (when: string, seconds = 0) => ({ at: when, seconds, alpha: 0 });
interface G { id: string; el: string; side: string; more?: object; keys?: object[]; banks?: object[]; facts?: string[]; count?: number; why?: string; stands?: object[] }
const group = (g: G) => ({
  id: g.id, element: g.el, side: g.side, count: g.count ?? 1, basis: "invented", note: g.why ?? guess, facts: g.facts ?? (g.side === "gauls" ? V : H),
  for: g.side === "gauls" ? "volcae" : g.id.startsWith("hanno") ? "hanno" : "carthaginian-army",
  banks: g.banks ?? [bank(g.side === "gauls" ? "left" : "right", START, g.side === "gauls" ? V : HAN)],
  ...(g.stands ? { stands: g.stands } : {}), ...g.more, keys: g.keys ?? [],
});
const all = (why: string) => [{ from: START, to: end("uebergang-lager"), in: "others", why }];

/** Hannibal's front, and the Volcae's: the lines place them (troop-lines.ts). `stand`: where they come to stand 24 km wide, `face` their look there. */
const FRONT = [["h-reiter-nord", "counter.horse", { men: [{ at: START, horse: 4000, facts: H }], ranks: 2 }], ["h-front-nord", "counter.foot", { men: [{ at: START, foot: 9000, facts: H }] }], ["h-front-mitte", "counter.foot", { men: [{ at: START, foot: 9000, facts: H }] }], ["h-front-sued", "counter.foot", { men: [{ at: START, foot: 9000, facts: H }] }], ["h-reiter-sued", "counter.horse", { men: [{ at: START, horse: 4000, facts: H }], ranks: 2 }]] as const;
const WALL = [
  { id: "v-front-sued", el: "counter.foot", blocks: 8, stand: [-6816, -14632] as P, face: -67, way: [[-4000, -15900]] as P[] },
  { id: "v-front-mitte", el: "counter.foot", blocks: 8, stand: [-6082, -13427] as P, face: -52, way: [[-3400, -15200]] as P[] },
  { id: "v-front-nord", el: "counter.foot", blocks: 8, stand: [-5314, -12194] as P, face: -65, way: [[-2900, -14200]] as P[] },
  { id: "v-reiter", el: "counter.horse", blocks: 4, stand: [-4747, -11092] as P, face: -81, way: [[-1500, -13800]] as P[] },
];
const IN = on("falle-volcae", "wie eine Mauer", 1.5);
const walk = (id: string, name: string, from: string, to: string, start: P | { points: P[] }, via: (P | { points: P[] })[], more: object = {}) => ({ id: name, do: "march", group: id, from, to, start, via, assume: guess, ...more });

const comes = WALL.map((w, i) => {
  const r = (w.face * Math.PI) / 180, back: P = [Math.round(w.stand[0] - Math.sin(r) * 900), Math.round(w.stand[1] - Math.cos(r) * 900)];
  return walk(`${w.id}-kommt`, `${w.id}-zieht-ein`, START, IN, ([[-2100, -16500], [-900, -17900], [700, -16700], [800, -15000]] as P[])[i]!, [...w.way, back, w.stand], { fade: 0, vanish: { at: IN, seconds: 0 } });
});

const HANNO_ROW: P = [-8750, -12250];
const boat = (id: string) => film.groups.find((g: { id: string }) => g.id === id);
const oldWay = (id: string) => film.intents.find((i: { id: string }) => i.id === id);
const fight = film.battles[0];

const groups = [
  ...FRONT.map(([id, el, more]) => group({ id, el, side: "carthage", more, stands: all("A closed front: side by side with the next unit."), keys: [key(START, [[-7000, -12000]], 119), gone(at("uebergang-lager", -0.4), 1)] })),
  ...WALL.map((w) => group({ id: w.id, el: w.el, side: "gauls", more: { blocks: w.blocks, ranks: 2 }, keys: [key(START, [w.stand], w.face, 0), key(IN, [w.stand], w.face, 1), ...(w.id === "v-reiter" ? [gone(on("uebergang-flucht", "brechen sie"), 0)] : [gone(HAND)])], stands: all("A closed front: side by side with the next unit.") })),
  ...WALL.map((w) => group({ id: `${w.id}-kommt`, el: w.el, side: "gauls", more: { blocks: w.blocks, ranks: 2 }, stands: all("On the road, one behind the other.") })),
  group({ id: "v-reiter-flieht", el: "counter.horse", side: "gauls", more: { blocks: 4, ranks: 2 } }),
  ...[1, 2, 3].map((n) => group({ id: `v-lager-${n}`, el: "counter.foot", side: "gauls", more: { blocks: 1, inside: { camp: "lager-volcae", at: ([[-0.4, 0.34], [-0.27, -0.53], [0.33, -0.5]] as P[])[n - 1] } }, keys: [key(START, [[-4700, -12700]], -51), gone(on("uebergang-boote", "Schon als"))] })),
  ...[1, 2, 3].map((n) => group({ id: `v-lauf-${n}`, el: "counter.foot", side: "gauls", facts: BACK, more: { blocks: 1 } })),
  // Hannibal himself, whose banner the viewer follows: a small guard behind his front.
  group({ id: "stab", el: "counter.foot", side: "carthage", more: { men: [{ at: START, foot: 1000, assume: "His guard: a sign, not a number." }], leader: { person: "hannibal", number: false, keys: [
    { at: on("falle-volcae", "das sieht Hannibal", -0.4), seconds: 2, show: "large" }, { at: on("falle-hanno", "In der dritten"), seconds: 2, show: "small" },
    { at: on("umweg-geteilt", "Hannibal", 1), seconds: 2, show: "large" }, { at: ORDER, seconds: 2, show: "small" }] } }, keys: [], banks: [bank("right", START, HAN), bank("left", at("uebergang-lager", 2), OVER)] }),
  group({ id: "hanno-zug", el: "counter.foot", side: "carthage", facts: HAN, more: { blocks: 6, leader: { person: "hanno", number: false, keys: [{ at: START, seconds: 0, show: "hidden" }, { at: on("falle-hanno", "Hanno"), seconds: 1, show: "small" }] } }, banks: [bank("right", START, HAN), { ...bank("crossing", on("umweg-insel", "während"), ["hanno-crosses-at-an-island"]) }, bank("left", at("umweg-geteilt"), ["hanno-crosses-at-an-island"])] }),
  group({ id: "h-nachzug", el: "counter.column", side: "carthage", more: { men: [{ at: START, foot: 11000, facts: H }], chain: { track: 0, wagon_after: 4 } }, keys: [key(START, [[-14900, -13900]], 60), { at: START, seconds: 40, points: [[-12500, -10900]], ease: "linear" }, gone(at("umweg-insel"), 2)] }),
  group({ id: "lager-hannibal", el: "camp", side: "carthage", keys: [key(START, [old.places["near-camp"].at])] }),
  group({ id: "lager-volcae", el: "camp", side: "gauls", facts: BACK, keys: [key(START, [old.places["volcae-camp"].at])] }),
  { ...boat("feuer"), keys: [{ at: on("uebergang-geschrei", "Ihr Lager"), seconds: 1.2, points: [old.places["volcae-camp"].at], alpha: 1 }, gone(at("uebergang-lager", 1), 3)] },
  group({ id: "elefanten", el: "elephant", side: "carthage", count: 4, more: { size: 5 }, facts: ["elephants-thirty-seven"], why: "A sign for the thirty-seven, not a count. Where they stood is the studio's guess.", keys: [key(START, [[-9700, -12900], [-10500, -13500], [-9600, -14100], [-11300, -13000]], 110)] }),
  ...["boote-1", "boote-2", "boote-3", "grosse-boote", "pferde", "vorn", "hanno", "gallier"].map((id) => ({ ...boat(id), ...(id === "grosse-boote" ? { stands: all("50 km wide the boats lie close.") } : id === "gallier" ? { banks: [bank("left", START, V)] } : id === "hanno" ? { banks: [bank("left", START, BACK)] } : id === "vorn" ? { banks: [bank("right", START, HAN), bank("crossing", "uebergang-boote", BACK), bank("left", LAND, BACK)] } : {}) })),
  group({ id: "floesse-insel", el: "raft", side: "carthage", count: 2, facts: ["hanno-crosses-at-an-island"], more: { size: 0.4 } }),
  // The army on the far bank at the end.
  ...([["d-nord", [-5000, -11200], -110], ["d-mitte", [-5300, -12500], -110], ["d-sued", [-6200, -14200], -110]] as [string, P, number][]).map(([id, p, f]) => group({ id, el: "counter.foot", side: "carthage", facts: OVER, more: { men: [{ at: START, foot: 9000, facts: H }] }, banks: [bank("left", START, OVER)], keys: [key(START, [p], f, 0), { at: at("uebergang-lager", 2.6), seconds: 1.5, alpha: 1 }] })),
];

const shifted = (id: string, from: string, to?: string) => ({ ...oldWay(id), from, ...(to ? { to } : {}) });
const intents = [
  ...comes,
  // Hannibal's guard: behind the middle, then at the water.
  { id: "stab-steht", do: "hold", group: "stab", from: START, at: [-9350, -10700], fade: 0 },
  walk("stab", "stab-ans-ufer", on("umweg-geteilt", "Hannibal"), on("umweg-geteilt", "Hannibal", 2.5), [-9350, -10700], [[-8900, -10900]]),
  walk("stab", "stab-mit-hinunter", ORDER, HAND, [-8900, -10900], [[-8300, -11300]]),
  // Hanno: out of the rear, up the river, over at the island, a day's rest, back on the far side.
  { id: "hanno-in-der-reihe", do: "hold", group: "hanno-zug", from: START, at: HANNO_ROW, fade: 0 },
  walk("hanno-zug", "hanno-geht", on("falle-hanno", "schickt er"), end("falle-hanno"), HANNO_ROW, [[-10500, -11600], [-10900, -8900], [-10500, -6300], [-10100, -5200]], { facts: HAN }),
  walk("hanno-zug", "hanno-hinauf", at("umweg-insel", 2), at("umweg-insel", 9.2), [-10100, -5200], [[-10000, -2200], [-9200, -900]], { facts: ["hanno-crosses-at-an-island"], vanish: { at: at("umweg-insel", 8.2), seconds: 1 } }),
  walk("hanno-zug", "hanno-zur-insel", at("umweg-insel", 9.6), at("umweg-insel", 13.5), [4900, 11200], [[6800, 12700]], { facts: ["hanno-crosses-at-an-island"], fade: 1 }),
  { id: "floesse-da", do: "hold", group: "floesse-insel", from: on("umweg-insel", "Flöße"), at: { points: [[8000, 12400], [8000, 13000]] }, facing: 90, fade: 1, vanish: { at: on("umweg-insel", "einen Tag lang", 1), seconds: 1 }, facts: ["hanno-crosses-at-an-island"] },
  { ...walk("hanno-zug", "hanno-setzt-ueber", on("umweg-insel", "während"), on("umweg-insel", "Hanno lässt", -0.3), [6800, 12700], [[6800, 12700], [9500, 12000]], { facts: ["hanno-crosses-at-an-island"], how: "On rafts, and the Spaniards swimming on skins and shields." }), do: "cross", vanish: { at: at("umweg-geteilt", 0.5), seconds: 2 } },
  walk("hanno-zug", "hanno-kommt-zurueck", at("uebergang-rauch", 0.3), ORDER, [-1000, -8000], [[-1300, -9700], [-1900, -11500]], { facts: ["crossing-on-the-fifth-night"], fade: 1.2 }),
  { id: "hanno-wartet-draussen", do: "hold", group: "hanno-zug", from: at("uebergang-boote", 0.1), vanish: { at: at("uebergang-boote", 3), seconds: 0 } },
  walk("hanno", "hanno-greift-an", at("uebergang-geschrei", -14), at("uebergang-kampf", -0.1), { points: [[-3080, -13120], [-3010, -13410], [-2940, -13700]] }, [{ points: [[-4833, -13185], [-4760, -13476], [-4686, -13767]] }], { facts: BACK, fade: 0 }),
  // The Volcae: the battle's own men, where the front stood; at the shouting they fall back a little.
  { id: "volcae-stehen", do: "hold", group: "gallier", from: HAND, at: { points: [[-5988, -12741], [-6168, -12975], [-6353, -13200]] }, fade: 0 },
  walk("gallier", "volcae-weichen", at("uebergang-geschrei", 0.8), at("uebergang-geschrei", 7.6), { points: [[-5988, -12741], [-6168, -12975], [-6353, -13200]] }, [{ points: [[-5847, -13007], [-6036, -13241], [-6225, -13474]] }], { facts: BACK }),
  // The last men in the camp run to the water, then back to their tents.
  ...([[[-4860, -12564], [-5480, -12250]], [[-4808, -12912], [-5400, -12480]], [[-4568, -12900], [-5250, -12700]]] as [P, P][]).flatMap(([from, to], i) => {
    const id = `v-lauf-${i + 1}`, tent: P = [-5230 + 40 * i, -12480 - 170 * i];
    return [
      walk(id, `${id}-ans-wasser`, on("uebergang-boote", "Schon als"), on("uebergang-boote", "Schon als", 11), from, [to], { facts: ["shouting-on-both-banks"], fade: 0 }),
      walk(id, `${id}-zurueck`, on("uebergang-kampf", "laufen zurück", 0.4 * i), on("uebergang-kampf", "laufen zurück", 5), to, [tent], { facts: BACK }),
      walk(id, `${id}-flieht`, on("uebergang-kampf", "zurückgeworfen", i), end("uebergang-flucht"), tent, [[-5000 + 100 * i, -11700]], { facts: BACK, vanish: { at: end("uebergang-flucht", -1), seconds: 1 } }),
    ];
  }),
  walk("v-reiter-flieht", "reiter-fliehen", on("uebergang-flucht", "brechen sie"), end("uebergang-flucht"), [-5851, -12547], [[-5520, -12250], [-5300, -11950]], { facts: BACK, fade: 0, vanish: { at: end("uebergang-flucht", -0.6), seconds: 0.6 } }),
  // 50 km wide the three large boats would be one spot.
  { id: "grosse-boote-weit", do: "hold", group: "grosse-boote", from: at("umweg-insel", 1), vanish: { at: at("umweg-insel", 1), seconds: 2 } },
  { ...oldWay("grosse-boote-warten"), id: "grosse-boote-wieder", from: on("umweg-geteilt", "Hannibal", 1), fade: 2 },
  { id: "stab-setzt-ueber", do: "hold", group: "stab", from: at("uebergang-lager", 0), vanish: { at: at("uebergang-lager", 0), seconds: 1 } },
  // Under the changing light the battle's men make room for the army that has come over.
  ...["gallier", "hanno"].map((g) => ({ id: `${g}-ab`, do: "hold", group: g, from: at("uebergang-lager", 2.6), vanish: { at: at("uebergang-lager", 2.6), seconds: 0 } })),
  walk("stab", "stab-drueben", at("uebergang-lager", 3), at("uebergang-lager", 5), [-4000, -12000], [[-4150, -12050]], { fade: 1.2 }),
  // Boats: bought first, then built.
  shifted("boote-1-warten", on(START, "Boote ab")), shifted("boote-2-warten", on(START, "Bau von neuen")), shifted("boote-3-warten", on(START, "unzählige")), shifted("grosse-boote-warten", on(START, "Nach zwei Tagen")),
  shifted("boote-1-ueberfahrt", at("uebergang-boote", 0.5), LAND), shifted("boote-2-ueberfahrt", at("uebergang-boote", 0.8), LAND), shifted("boote-3-ueberfahrt", at("uebergang-boote", 1.1), LAND), shifted("grosse-boote-fahren", at("uebergang-boote", 0.1), on("uebergang-boote", "hinterher", 4)),
  shifted("pferde-im-wasser", on("uebergang-boote", "Viele Pferde", -1)),
  { ...shifted("pferde-schwimmen", on("uebergang-boote", "Viele Pferde"), LAND), vanish: { at: LAND, seconds: 2 } },
].map((i) => (String(i.id).endsWith("-warten") && i.group !== "stab" ? { ...i, fade: 1 } : i));

const battle = {
  ...fight, from: "uebergang-kampf", until: at("uebergang-lager", 2.6),
  units: fight.units.filter((u: { id: string }) => u.id !== "k1"),
  steps: [{ ...fight.steps[0], at: LAND }],
  meet: [{ ...fight.meet[0], contact: at("uebergang-kampf", 20.6) }, { ...fight.meet[1], contact: at("uebergang-kampf", 26.2) }],
  ends: [{ ...fight.ends[0], at: on("uebergang-flucht", "brechen sie") }],
};

const WIDE = 24, FAR: P = [1500, 900];
const camera = [
  { at: START, look: [-4900, -12000], width_km: WIDE },
  { at: at(START, 4), seconds: length[START]! + 14, look: [-4300, -12000], width_km: WIDE },
  { at: at("umweg-insel", 0.2), seconds: 4.5, look: FAR, width_km: 50 },
  { at: on("umweg-geteilt", "Währenddessen", -0.6), seconds: 5, look: [-4600, -12000], width_km: WIDE },
  { at: ORDER, seconds: DOWN, look: [-6250, -12500], width_km: 5 },
  { at: at("uebergang-boote", 1), seconds: length["uebergang-boote"]! - 2, look: [-6100, -12560], width_km: 5 },
  { at: on("uebergang-geschrei", "Geschrei"), seconds: 1.4, look: [-5600, -12800], width_km: 5 },
  { at: on("uebergang-kampf", "Einige"), seconds: 22, look: [-5650, -12950], width_km: 4.4 },
  { at: at("uebergang-lager", 0.3), seconds: 4, look: [-6600, -12200], width_km: WIDE },
];

const time = [
  { at: START, light: "day", hour: "Tag", assume: "No source gives the hour; boats are built by day." },
  { at: at("falle-hanno", 0.1), seconds: 1.8, light: "night", hour: "3. Nacht", facts: HAN },
  { at: on("umweg-insel", "Dort fällen", -0.8), seconds: 3, light: "golden", hour: "Morgen", assume: "They marched by night (Livy 21.27); that it is morning at the island is ours." },
  { at: on("umweg-insel", "Hanno lässt", -1), seconds: 2, light: "day", hour: "Ruhetag", facts: ["hanno-crosses-at-an-island", "livy-hanno-orders"] },
  { at: on("umweg-geteilt", "Hannibal", 1), seconds: 4, light: "evening", hour: "Abend", assume: "He waits; the hour is ours." },
  { at: at("uebergang-rauch", 0), seconds: 1.2, light: "night", hour: "5. Nacht", facts: ["crossing-on-the-fifth-night"] },
  { at: on("uebergang-rauch", "Dann steigt", -0.6), seconds: 3, light: "golden", hour: "vor Sonnenaufgang", facts: ["crossing-on-the-fifth-night"] },
  { at: at("uebergang-boote", 8), seconds: 10, light: "day", hour: "Morgen", assume: "The crossing follows the fifth night." },
  { at: at("uebergang-lager", 1), seconds: 5, light: "evening", hour: "Abend", facts: OVER },
];

const label = (text: string, from: string, to: string, p: P, facts: string[]) => ({ text, kind: "label", from, to, on: p, facts });
const arrow = read("docs/features/map-and-terrain/evidence/hanno-way.json").arrow.plans;
arrow[0].points.splice(0, 2, [-7250, -9900], [-8350, -8750]);
Object.assign(arrow[0], { at: on("falle-hanno", "Weit oberhalb"), until: at("umweg-insel", 0.9), grow: 3 });
Object.assign(arrow[1], { at: on("falle-hanno", "auf der anderen Seite"), until: at("umweg-insel", 0.9), grow: 4 });

const river = (at0: string, until: string, gain: number) => ({ sound: "river-current", at: at0, until, gain });
const scene = {
  format: 1, title: "Probestück: die Szene am Fluss in elf Schritten (#975, ein Versuch)", script: ID, stage: "rhone-crossing", status: "draft", views: "trial",
  timing: { words_per_minute: 130, pause: 0.6, tail: 1.5, voice: true, how: "Made by scratch/river-scene/make.ts: every cue hangs on a spoken word." },
  places: old.places, rivers: old.rivers, land: read("docs/features/map-and-terrain/evidence/closer-view-land.json").land,
  pictures: script.beats.map((b: { id: string }) => ({ beat: b.id, at: { "falle-boote": 18.5, "falle-volcae": 20, "falle-hanno": 26, "umweg-insel": 19, "umweg-geteilt": 8, "uebergang-rauch": 11, "uebergang-boote": 22, "uebergang-geschrei": 6, "uebergang-kampf": 30, "uebergang-flucht": 6, "uebergang-lager": 15 }[b.id] })),
  camera, groups, intents, battles: [battle],
  lines: [
    { groups: FRONT.map((f) => f[0]), front: [[-5850, -9500], [-5900, -10500], [-6100, -11500], [-6480, -12500], [-7180, -13500], [-7750, -14700], [-7900, -15600]], middle: [-6530, -12600], faces: [-4700, -12700], assume: guess },
    { groups: WALL.map((w) => w.id), front: [[-7550, -15300], [-7440, -14500], [-6800, -13500], [-5950, -12500], [-5460, -11500], [-5300, -10000]], middle: [-6200, -12830], faces: [-8000, -11900], assume: guess },
  ],
  troops: [{ at: 0, look: "blocks" }, { at: at("uebergang-rauch", said["uebergang-rauch"]![1]!.at + 2.6), look: "men", seconds: 1.8 }, { at: at("uebergang-lager", 2.6), look: "blocks" }],
  plans: arrow, pages: [], flashes: [], time,
  smoke: [{ at: on("uebergang-rauch", "Rauch auf", -0.8), on: [-2300, -10900], seconds: 6, facts: ["smoke-signal"] }],
  texts: [
    label("Rhône", at(START, 1), end("falle-hanno"), [-4300, -7600], V), label("Volcae", on("falle-volcae", "Volcae"), end("falle-hanno"), [-4300, -15900], V),
    label("Rhône", on("umweg-geteilt", "Fluss"), ORDER, [-4300, -7600], V),
    label("37 Elefanten", on("uebergang-lager", "siebenunddreißig"), end("uebergang-lager"), [-9700, -14650], ["elephants-thirty-seven"]),
  ],
  sounds: [
    river(START, on("falle-hanno", "Darum"), -28), river(on("falle-hanno", "Darum"), end("umweg-insel"), -32), river("umweg-geteilt", ORDER, -24), river(ORDER, end("uebergang-lager"), -28),
    { id: "auto:elephant-trumpet", off: true },
    { sound: "wood-creak", at: on(START, "Bau von neuen"), until: end(START), gain: -26 },
    { sound: "camp-murmur", at: on("falle-volcae", "Volcae"), until: end("falle-volcae"), gain: -24 },
    { sound: "night-field", at: at("falle-hanno", 0.5), until: on("umweg-insel", "Dort fällen"), gain: -28 },
    { sound: "march-column", at: on("falle-hanno", "schickt er", 0.6), until: on("falle-hanno", "Weit oberhalb"), gain: -28 },
    { sound: "march-column", at: at("umweg-insel", 1.4), until: at("umweg-insel", 9), gain: -28 },
    { sound: "wood-creak", at: on("umweg-insel", "Dort fällen"), until: on("umweg-insel", "während"), gain: -24 },
    { sound: "paddles-splash", at: on("umweg-insel", "während"), until: on("umweg-insel", "Hanno lässt"), gain: -26 },
    { sound: "fire-crackle", at: on("uebergang-rauch", "Rauch auf"), until: ORDER, gain: -32 },
    { sound: "crowd-shout", at: on("uebergang-boote", "Vom einen Ufer"), until: end("uebergang-boote"), gain: -22 },
    { sound: "crowd-shout", at: on("uebergang-geschrei", "Geschrei"), until: at("uebergang-kampf", 1), gain: -16 },
    { sound: "fire-crackle", at: on("uebergang-geschrei", "Ihr Lager", 0.5), until: end("uebergang-flucht"), gain: -20 },
    { sound: "elephant-trumpet", at: on("uebergang-lager", "Elefanten", 0.8), gain: -20 },
  ],
};
write("content/sketches/rhone-probestueck.json", scene);
const starts = script.beats.reduce((a: [string, number][], b: { id: string }) => [...a, [b.id, (a.at(-1)?.[1] ?? 0) + (a.length ? length[a.at(-1)![0]]! : 0)]], [] as [string, number][]);
console.log(starts.map(([b, s]: [string, number]) => `${b} ${s.toFixed(1)}`).join("\n"), "\nall", Object.values(length).reduce((x, y) => x + y, 0).toFixed(1));
