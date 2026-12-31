/**
 * The armies of the river scene (#977), put into the eleven-step scene of #975:
 * `node scratch/four-views/river.ts [SKETCH]` writes content/scenes/trial-river.json, a test scene, never committed (delete it afterwards).
 * SKETCH: content/sketches/rhone-probestueck.json of #975. Its camera, light, words, boats and land stay as they are; only troops change.
 *
 * What it shows: the fronts hand over to the fight and back (a unit of the battle names the group that stood there, with as many
 * figures), Hanno's men come out of the back rows, and on the way up men turn into blocks again.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { CLOSE } from "../../src/scene/block-ground.ts";
import { momentOf, type Pair, resolve } from "../../src/scene/model.ts";
import { pieceOf } from "../../src/scene/pieces.ts";
import { unitOnTrial, unitSize } from "../../src/scene/troop-views.ts";

const root = join(import.meta.dirname, "..", "..");
type Any = Record<string, any>; // A scene as it stands in its file.
const sketch: Any = JSON.parse(readFileSync(process.argv[2] ?? join(root, "content", "sketches", "rhone-probestueck.json"), "utf8"));
const why = "The river scene (#977): places, numbers and ways are the studio's guess; Livy 21.27-28 and Polybius 3.42-43 give the order of events.";
const START = "falle-boote";
const group = (id: string): Any => sketch.groups.find((g: Any) => g.id === id);
const r = Math.round;
const at = (p: Pair): Pair => [r(p[0]), r(p[1])];

// ---- Hannibal's 46 blocks: 38 of foot, 8 of horse ------------------------------------------------------------------------
// Front 3 x 6 and behind it, as its back rows, Hanno's 3 x 3; ten arrive late; Hannibal's own block; 2 x 4 of horse.
const SIDES = ["nord", "mitte", "sued"];
const fronts = SIDES.map((k) => ({ ...group(`h-front-${k}`), men: [{ at: START, foot: 6000, facts: ["army-at-the-rhone"] }], ranks: 2 }));
const horse = ["nord", "sued"].map((k) => group(`h-reiter-${k}`));
const volcae = ["v-front-nord", "v-front-mitte", "v-front-sued", "v-reiter"].map(group);
const inside = [1, 2, 3].map((k) => group(`v-lager-${k}`));

/** Where the units of the lines and the camp stand in a picture so wide: their middle, where they look, and how deep one rank is. */
function stood(km: number, lines: Any[], groups: Any[]): Record<string, { mid: Pair; looks: number; rank: number; deep: number }> {
  const script = { title: "s", beats: [{ id: "eins", text: "Wort Wort Wort", see: "s" }] };
  const still = (g: Any) => ({ ...g, facts: undefined, basis: "invented", keys: [{ at: "eins", seconds: 0, points: [[-5000, -12000]], facing: 0, alpha: 1 }], stands: undefined, afloat: undefined, banks: undefined, leader: undefined, men: g.men?.map((m: Any) => ({ ...m, at: "eins" })) });
  const file = { format: 1, title: "t", script: "s", stage: "rhone-crossing", timing: { words_per_minute: 60, pause: 0, tail: 0, how: "t" }, views: "trial", troops: [{ at: 0, look: "men" }], places: sketch.places, texts: [],
    camera: [{ at: "eins", look: [-6100, -12500], width_km: km }], groups: [...groups, group("lager-volcae")].map((g) => (g.element === "camp" ? { ...still(g), keys: [{ ...group("lager-volcae").keys[0], at: "eins" }] } : still(g))), lines };
  const s = resolve(JSON.parse(JSON.stringify(file)), script as never, null);
  const u = CLOSE.unit * ((km * 1000) / 1280) * unitSize((km * 1000) / 1280);
  return Object.fromEntries(momentOf(s, 1).marks.filter((m) => m.element !== "camp").map((m) => {
    const g = s.file.groups.find((q) => q.id === m.group)!;
    const [men, blocks] = (["men", "blocks"] as const).map((look) => unitOnTrial(pieceOf(g.element!, g.side!), look, g));
    return [m.group, { mid: [m.x, m.y], looks: m.facing, rank: blocks!.gap[0]! * u, deep: ((men!.ranks - 1) / 2) * men!.gap[0]! * u }];
  }));
}
/** The two fronts, and after the crossing "the picture from the start, sides changed": his army stands where the Volcae stood and looks back at the elephants. */
const row = (id: string, blocks: number) => ({ id, element: "counter.foot", side: "carthage", count: 1, blocks });
const third = SIDES.map((_, i) => ({ ...row(`hanno-${i + 1}`, 3), ranks: 1 }));
const first = SIDES.map((_, i) => row(`vorn-${i + 1}`, 9));
const FRONTS: Any[] = [{ ...sketch.lines[0], until: undefined, groups: ["h-reiter-nord", ["h-front-nord", "hanno-1"], ["h-front-mitte", "hanno-2"], ["h-front-sued", "hanno-3"], "h-reiter-sued"] }, { ...sketch.lines[1], until: undefined }];
/** A little inland: three units side by side are longer than the bank is straight. */
const inland = (p: Pair): Pair => [p[0] + 95, p[1] - 75];
const FAR: Any = { ...sketch.lines[1], until: undefined, front: sketch.lines[1].front.map(inland), middle: inland(sketch.lines[1].middle), groups: [3, 2, 1].map((k) => [`vorn-${k}`, `hanno-${k}`]), assume: why };
const [near, wide, home] = [stood(5, FRONTS, [...fronts, ...horse, ...third, ...volcae, ...inside]), stood(24, FRONTS, [...fronts, ...horse, ...third, ...volcae, ...inside]), stood(5, [FAR], [...first, ...third])];
/** So many metres ahead of a place, looking there. */
const ahead = (p: Pair, looks: number, m: number): Pair => [p[0] + m * Math.sin((looks * Math.PI) / 180), p[1] + m * Math.cos((looks * Math.PI) / 180)];

// ---- The battle ------------------------------------------------------------------------------------------------------------
/** The battle's own measure: metres to the right and ahead of its middle, and back. */
const [mid, turn] = [[-6370, -12970] as Pair, (129 * Math.PI) / 180];
const local = ([x, y]: Pair): Pair => {
  const [a, b] = [x - mid[0], y - mid[1]];
  return at([a * Math.cos(turn) - b * Math.sin(turn), a * Math.sin(turn) + b * Math.cos(turn)]);
};
const world = ([a, b]: Pair): Pair => at([mid[0] + a * Math.cos(turn) + b * Math.sin(turn), mid[1] - a * Math.sin(turn) + b * Math.cos(turn)]);
/** A unit of the battle stands where its group stands: its place there is that of its front rank. */
const unit = (id: string, of: string, blocks: number, files: number) => ({ id, group: of, blocks, files, at: local(ahead(near[of]!.mid, near[of]!.looks, near[of]!.deep)), facing: r(near[of]!.looks) - 129 });
const front = [unit("g1", "v-front-nord", 21, 7), unit("g2", "v-front-mitte", 21, 7), unit("g3", "v-front-sued", 21, 7), unit("gr", "v-reiter", 9, 3)];
const bodies = inside.map((g, i) => ({ ...unit(`t${i + 1}`, g.id, 4, 2), facing: 180 }));
/** Hanno's three units outside the picture of 5 km, where they come to on the way down, and before they fall on the Volcae. */
const HID: Pair[] = [[-2700, -12400], [-2700, -13300], [-2700, -14200]];
const NEAR: Pair[] = [[-4833, -13055], [-4760, -13346], [-4686, -13637]];
const hannos = HID.map((p, i) => ({ id: `h${i + 1}`, group: `hanno-${i + 1}`, blocks: 10, files: 5, at: local(p), facing: 127 }));
const landed = [1, 2, 3].map((k) => ({ id: `v${k}`, group: `vorn-${k}`, blocks: 25, files: 5 }));
const GATE: Pair[] = [[-5130, -12380], [-5330, -12240]];
const crowd = (when: string, units: string[], to: Pair[], more: object = {}) => ({ at: when, units, do: "march", to, pace: "charge", crowd: true, ...more });
/** The front's own middle, a step back from the water: the crowd presses forward by itself. */
const forward: Pair = [0, 1].map((k) => r(front.slice(0, 3).reduce((a, u) => a + u.at[k]! / 3, 0)) + (k ? 10 : 0)) as Pair;
const G = ["g1", "g2", "g3"];
/** Where they stand again when it is over, and the battle gives them back to their groups: their line on the far bank, at 5 km. */
const again = (of: string): Pair => local(ahead(home[of]!.mid, home[of]!.looks, home[of]!.deep));
/** The landed ones go a little inland first and turn there: turning at the edge would swing their rear ranks through the water. */
const close = (id: string, of: string, i: number) => ({ at: `uebergang-flucht +${((id[0] === "v" ? 6 : 8.5) + 0.1 * i).toFixed(1)}`, units: [id], do: "march", to: [...(id[0] === "v" ? [local(ahead(home[of]!.mid, home[of]!.looks, -330))] : []), again(of)], facing: r(home[of]!.looks) - 129, bends: "each" });
const battle = {
  ...sketch.battles[0], from: "uebergang-boote +0.5", until: "uebergang-lager +0.3", facts: ["gauls-caught-from-behind", "shouting-on-both-banks"],
  assume: `${why} That the Volcae break out through the middle of Hanno's men and run south in one stream is a guess too; Livy 21.28 only says they forced a way where it seemed open and scattered to their villages.`,
  units: [...front, ...bodies, ...hannos, ...landed],
  steps: [
    { at: "uebergang-boote +1", units: ["h1", "h2", "h3"], do: "march", to: [local(NEAR[1]!)], facing: 127 },
    // "sind sie ungeordnet aus ihrem Lager ans Wasser gestroemt": out by the gate towards the river; the front crowds to the edge.
    ...bodies.map((b, i) => crowd(`uebergang-boote +${12.1 + i}`, [b.id], [...GATE.map(local), local(([[-5700, -12500], [-5880, -12700], [-6040, -12900]] as Pair[])[i]!)])),
    crowd("uebergang-boote +18", G, [forward], { bends: "front" }),
    // The shouting behind them: they turn round. Some run back to their tents, the others face the enemy.
    crowd("uebergang-geschrei +2.8", G, [[0, 440]], { bends: "front" }),
    crowd("uebergang-geschrei +2.9", ["gr"], [[-560, 560]], { bends: "front" }),
    { at: "uebergang-kampf +9", units: G, do: "march", to: [[0, 430]], facing: 180, bends: "front" },
    crowd("uebergang-kampf +10.3", ["t1", "t2", "t3"], [[-700, 700]], { bends: "front" }),
    { ...sketch.battles[0].steps[0] },
    // The ring breaks in its middle.
    { at: "uebergang-kampf +38.4", units: ["h1", "h2"], do: "march", to: [[-440, 760]], facing: 180, bends: "front", pace: "charge" },
    { at: "uebergang-kampf +38.5", units: ["h3"], do: "march", to: [[470, 760]], facing: 180, bends: "front", pace: "charge" },
    // The victors close up again.
    ...[1, 2, 3].map((k, i) => close(`v${k}`, `vorn-${k}`, i)), ...[1, 2, 3].map((k, i) => close(`h${k}`, `hanno-${k}`, i + 3)),
  ],
  // One way out: they push Hanno's units apart in the middle and pour through, down the track and out of the picture towards their villages.
  ends: [
    { units: [...G, "gr"], at: "uebergang-kampf +39.9", how: "flee", haste: 1.6, ways: [[[60, 830], [120, 1250], [420, 1900], [800, 2900]]] },
    { units: ["t1", "t2", "t3"], at: "uebergang-kampf +40.4", how: "flee", haste: 1.6, ways: [[[-420, 1250], [250, 1700], [800, 2900]]] },
  ],
  losses: { g1: 5, g2: 5, g3: 4, v1: 0, v2: 0, v3: 0, h1: 0, h2: 0, h3: 0 },
};

// ---- Who stands where, before and after ------------------------------------------------------------------------------------
const back = "uebergang-lager +0.3";
const over = "uebergang-lager +10.2";
const there = { at: "uebergang-lager +17.2" };
const left = (river: string, facts: string[], when = START) => ({ at: when, river: "rhone", bank: river, facts });
const sure = ["hanno-sent-on-the-third-night", "livy-hanno-orders"];
const landedFacts = ["army-across-and-camped"];
const hanno = SIDES.map((k, i) => ({
  id: `hanno-${i + 1}`, element: "counter.foot", side: "carthage", count: 1, blocks: 3, ranks: 1, basis: "invented", for: "hanno", facts: sure,
  note: `Hanno's men, the back row of h-front-${k}. No source says how many they were: a guess of the studio (#977).`,
  banks: [left("right", sure), left("crossing", ["hanno-crosses-at-an-island"], "umweg-insel +13"), left("left", ["hanno-crosses-at-an-island"], "umweg-geteilt")],
  over: i === 1 ? "swims" : "rafts", // The Spaniards swim, the others go on rafts.
  stands: [{ from: back, to: "uebergang-lager +6", in: "others", why: "They close up behind the men who landed." }],
  keys: [
    { at: START, seconds: 0, points: [at(wide[`hanno-${i + 1}`]!.mid)], facing: r(wide[`hanno-${i + 1}`]!.looks), alpha: 1 },
    // After the fight he is one row of the front again.
    { at: back, seconds: 0, points: [at(home[`hanno-${i + 1}`]!.mid)], alpha: 1 },
  ],
}));
/** At the island: where Hanno's units wait on the near bank and rest on the far one. */
const ISLAND: Record<string, Pair[]> = { wait: [[7760, 13400], [7820, 12700], [7620, 12000]], rest: [[8300, 13380], [8350, 12700], [8320, 12000]] };
const go = (g: string, id: string, from: string, to: string, start: Pair, via: Pair[], more: object = {}) => ({ id: `${g}-${id}`, do: "march", group: g, from, to, start, via, assume: why, facts: sure, ...more });
const plus = (cue: string, s: number) => cue.replace(/[+-][\d.]+$/, (n) => (Number(n) + s < 0 ? "-" : "+") + Math.abs(Number(n) + s).toFixed(2));
const ways = hanno.flatMap(({ id, keys }, i) => {
  const late = 1.7 * i;
  const s = keys[0]!.points[0]!;
  return [
    // By night out of the back rows, one unit after the other, up the river and out of the picture.
    go(id, "geht", plus("falle-hanno +5.4", late), plus("falle-hanno +26.4", late), s, [ahead(s, wide["h-front-mitte"]!.looks, -700), [-9900, -10300], [-10700, -7600], [-10500, -6300], [-10100, -4800]], { vanish: { at: plus("falle-hanno +25.6", late), seconds: 0.8 } }),
    go(id, "hinauf", plus("umweg-insel +2", 0.9 * i), plus("umweg-insel +8.7", 1.1 * i), [-10100, -5200], [[-10000, -2200], [-9500, -1400]], { fade: 0.6, vanish: { at: plus("umweg-insel +7.4", 0.75 * i), seconds: 1 } }),
    go(id, "zur-insel", plus("umweg-insel +8.8", 1.2 * i), plus("umweg-insel +12.6", 1.2 * i), at([ISLAND.wait[i]![0] - 700, ISLAND.wait[i]![1] - 500]), [ISLAND.wait[i]!], { fade: 1, facts: ["hanno-crosses-at-an-island"] }),
    { ...go(id, "setzt-ueber", plus("umweg-insel +12.9", 1.2 * i), plus("umweg-insel +18.7", 1.2 * i), ISLAND.wait[i]!, [ISLAND.wait[i]!, ISLAND.rest[i]!]), do: "cross", facts: ["hanno-crosses-at-an-island"], how: "On rafts, and the Spaniards swimming on skins and shields.", vanish: { at: "umweg-geteilt +0.5", seconds: 1.5 } },
    // The fifth night, down the far bank, east of the wood; on the way down of the camera he halts outside its picture.
    go(id, "kommt", "uebergang-rauch +0.3", "uebergang-rauch +10.5", at([HID[i]![0] + 900, HID[i]![1] + 2700]), [at([HID[i]![0] + 300, HID[i]![1] + 1400]), HID[i]!], { facts: ["crossing-on-the-fifth-night"], fade: 1.2 }),
  ];
});
const vorn = SIDES.map((k, i) => ({
  id: `vorn-${i + 1}`, element: "counter.foot", side: "carthage", count: 1, blocks: 9, basis: "invented", for: "carthaginian-army", facts: ["gauls-caught-from-behind"],
  note: "The first men over the river: those of the front, and the late ones who filled its rows. How many is a guess.",
  banks: [left("right", sure), left("crossing", ["gauls-caught-from-behind"], "uebergang-boote +0.5"), left("left", landedFacts, "uebergang-kampf +16.2")],
  stands: [{ from: back, to: "uebergang-lager +6", in: "others", why: "They close up into one line." }],
  keys: [{ at: START, seconds: 0, points: [at(home[`vorn-${i + 1}`]!.mid)], alpha: 0 }, { at: back, seconds: 0, alpha: 1 }],
}));
const cross = (g: string, start: Pair, to: Pair) => ({ id: `${g}-setzt-ueber`, do: "cross", group: g, from: over, to: there.at, start, via: [start, to], assume: why, facts: landedFacts, how: "In boats and swimming, as the first ones did." });
const SOUTH: Pair = [-7150, -15700];
const across = (g: Any) => ({ ...g, banks: [left("right", sure), left("crossing", landedFacts, over), left("left", landedFacts, there.at)] });
const own = [
  // They cheer the rowers on from the bank, as the voice says, and are gone from it when the boats set their men ashore.
  ...fronts.map((g) => ({ ...g, keys: [g.keys[0], { at: "uebergang-kampf +16.3", seconds: 2, alpha: 0 }] })),
  ...horse.map((g) => across({ ...g, keys: [g.keys[0], { at: over, seconds: 0, points: [at(wide[g.id]!.mid)], facing: r(wide[g.id]!.looks) }] })),
  ...volcae.map((g) => ({ ...g, keys: [...g.keys.slice(0, 2), { at: "uebergang-boote +0.6", seconds: 0, alpha: 0 }] })),
  ...inside.map((g) => ({ ...g, keys: [g.keys[0], { at: "uebergang-boote +0.6", seconds: 0, alpha: 0 }] })),
  ...hanno, ...vorn,
  { ...group("h-nachzug"), men: [{ at: START, foot: 10000, facts: ["army-at-the-rhone"] }] },
  across(group("stab")),
];
const names = new Set(own.map((g) => g.id));
const out = /^(gallier|hanno|hanno-zug|vorn|v-lauf-.|v-reiter-flieht|floesse-insel|d-.*)$/;
const kept = sketch.groups.filter((g: Any) => !names.has(g.id) && !out.test(g.id)).map((g: Any) => (g.id === "elefanten" ? { ...g, size: 3 } : g));
const near16 = (keys: Any[]) => keys.flatMap((k) => (k.at === "umweg-insel +0.2" ? [k, { at: "umweg-insel +8.5", seconds: 4.5, look: [8300, 12400], width_km: 16 }, { at: "umweg-insel +19", seconds: 4.5, look: k.look, width_km: k.width_km }] : [k]));
const scene = {
  ...sketch, title: "Trial river (#977)", pictures: undefined, pages: undefined, sounds: undefined,
  groups: [...own, ...kept],
  lines: [
    { ...FRONTS[0], until: Object.fromEntries([...horse.map((g) => [g.id, over]), ...hanno.map((g, i) => [g.id, plus("falle-hanno +5.4", 1.7 * i)])]) }, FRONTS[1],
    { ...FAR, from: "uebergang-flucht +8" },
  ],
  intents: [...sketch.intents.filter((i: Any) => !out.test(i.group) && i.group !== "floesse-insel" && !["stab-setzt-ueber", "stab-drueben"].includes(i.id)), ...ways,
    cross("h-reiter-nord", at(wide["h-reiter-nord"]!.mid), at(wide["v-reiter"]!.mid)), cross("h-reiter-sued", at(wide["h-reiter-sued"]!.mid), SOUTH), cross("stab", [-8300, -11300], [-4350, -11600])],
  battles: [battle],
  // The way down takes 9.5 seconds instead of 5.6: the fronts close up in it, and faster nobody can follow them (pace check).
  // At the island one calm move in and one out, 6 seconds at 16 km between them: Studio_Lead's trial; the final points stand in the scene of #975.
  camera: near16(sketch.camera).map((k: Any) => (k.at === "uebergang-rauch +12.5" ? { ...k, at: "uebergang-rauch +10", seconds: 9.5 }  : k.at === "uebergang-lager +0.3" ? { ...k, seconds: 9.7 } : k)),
  troops: [sketch.troops[0], sketch.troops[1], { at: "uebergang-lager +4", look: "blocks", seconds: 1.8 }],
};
writeFileSync(join(root, "content", "scenes", "trial-river.json"), JSON.stringify(scene, null, 1));
