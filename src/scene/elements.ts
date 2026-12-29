/**
 * The element catalogue (#182, design page docs/features/storyboard-and-elements/README.md): every kind of thing a scene can show,
 * defined once. A cast list (content/briefs/) and a scene file (content/scenes/) may only name elements listed here.
 * Who and what are split: an element says what is drawn; a side says whose it is; an entity says which body it stands
 * for. `npm run elements` prints this list; the scene skill reads it from there.
 *
 * Pure data, no browser; src/scene/blocks.ts says what is drawn of them.
 */

export type Family = "counter" | "prop" | "standard" | "sign" | "line" | "effect" | "word" | "light";
/** Where the look stands in the code. Approval is not a status: the owner releases an element by its canvas
 * (`npm run release`, src/scene/release.ts), and the release lapses when the canvas changes. */
export type Status = "proposal" | "draft" | "parked";

export interface Param {
  name: string;
  /** Inclusive range for a number, or the allowed values. */
  range?: [number, number];
  values?: string[];
  what: string;
}
/**
 * A default sound cue an element brings (#324): the agent places most sound by placing the picture. `when` says what
 * starts it: `moving` (while its marks move and are seen), `shown` (while they are seen), `once` (the first moment they
 * are seen while the scene is on screen, at most once per scene, for `seconds`), `fight` (over each fight).
 */
export interface ElementSound {
  sound: string;
  when: "moving" | "shown" | "once" | "fight";
  /** Decibels; the sound kind's level unless said (src/sound/plan.ts LEVELS). */
  gain?: number;
  /** For `once`: how long it sounds. */
  seconds?: number;
}
export interface Element {
  id: string;
  family: Family;
  what: string;
  /** The evidence rule for this kind of element. */
  stands_for: string;
  /** What a count of it means: `one-body` (one counter per body the sources name), `nothing` (a few drawn for many), `exact`, or `none` (not counted). */
  count_means: "one-body" | "nothing" | "exact" | "none";
  /** Which sides may own it; `any` for all. */
  sides: "any" | Side[];
  params: Param[];
  /** What it can do over time; each verb is one animation in the code. */
  verbs: string[];
  layer: "troops" | "props" | "standards" | "effects" | "words" | "light" | "realms";
  /** How its size follows the camera. */
  scale: string;
  status: Status;
  version: number;
  /** Where its look is decided or still open. */
  look: string;
  /** Default sound cues (#324), sparse by the owner's choice of 15 Dec: what a viewer expects to hear from it. */
  sounds?: ElementSound[];
}

/** Whose an element is. The colours are in data/block-style.json; `neutral` is nobody's. */
export const SIDES = ["carthage", "rome", "gauls", "neutral"] as const;
export type Side = (typeof SIDES)[number];

const MOVE = ["appear", "move", "fade"];
const COUNTER_SIZE = "keeps its size on the picture, smaller on wide pictures (data/block-style.json, `close` and `campaign`); never true to scale";
const PROP_SIZE = "larger than life; keeps its size on the picture, smaller on wide pictures; never a size or a count";
const UNIT_LOOK = "docs/style.md, the block style (decided 26 Dec)";
const REALM_LOOK = "docs/features/campaign-map/README.md (decided 26 Dec)";
const PROP_LOOK = "docs/style.md, the block style; its numbers in data/block-style.json, `close`, are a proposal";

export const ELEMENTS: readonly Element[] = [
  { id: "counter.foot", family: "counter", what: "A square of small blocks in the side's colour, crossed diagonals over them: a body of foot soldiers", stands_for: "A body the sources name (an army, a detachment, a people's line); never a number of men", count_means: "one-body", sides: ["carthage", "rome", "gauls"], params: [], verbs: [...MOVE, "turn", "rout", "fight", "crack", "die"], layer: "troops", scale: COUNTER_SIZE, status: "draft", version: 3, look: UNIT_LOOK },
  { id: "counter.horse", family: "counter", what: "A square of longer, higher blocks with one diagonal: a body of horsemen", stands_for: "A body of horse the sources name", count_means: "one-body", sides: ["carthage", "rome", "gauls"], params: [], verbs: [...MOVE, "turn", "rout", "fight", "crack", "die"], layer: "troops", scale: COUNTER_SIZE, status: "draft", version: 3, look: UNIT_LOOK },
  { id: "counter.column", family: "counter", what: "The blocks of a unit stretched into files along the way they came: an army on the march", stands_for: "An army on the march, as one body; marks along a route show its length, not its men", count_means: "one-body", sides: ["carthage"], params: [], verbs: [...MOVE, "fall", "fight", "crack", "die"], layer: "troops", scale: COUNTER_SIZE, status: "draft", version: 4, look: UNIT_LOOK },
  { id: "counter.hero", family: "counter", what: "The portrait of a named person on a leaning plate, a guard of eight gold-rimmed blocks round it, four on the campaign map", stands_for: "One person the sources name, `for` in the group; whose face it is nobody knows, and the guard is a guess", count_means: "one-body", sides: ["carthage", "rome", "gauls"], params: [], verbs: MOVE, layer: "troops", scale: COUNTER_SIZE, status: "draft", version: 3, look: "docs/style.md, main characters (decided 26 Dec); the drawing of the face is open (#446)" },
  { id: "boat", family: "prop", what: "A river boat or a dugout canoe with its crew and oars, a small model on the water", stands_for: "Boats the sources name; a few drawn for many", count_means: "nothing", sides: ["carthage", "gauls", "neutral"], params: [{ name: "size", range: [0.6, 1.6], what: "1 a canoe, 1.5 a larger boat" }, { name: "facing", range: [0, 360], what: "Degrees from north towards east" }], verbs: ["appear", "move", "cross", "shuttle", "fade"], layer: "props", scale: PROP_SIZE, status: "draft", version: 1, look: PROP_LOOK , sounds: [{ sound: "oars-steady", when: "moving" }] },
  { id: "ship", family: "prop", what: "A sea-going ship under a square sail in the side's colour, a small model on the water", stands_for: "A fleet the sources name; a few drawn for many", count_means: "nothing", sides: ["carthage", "rome"], params: [{ name: "facing", range: [0, 360], what: "Degrees from north towards east" }], verbs: ["appear", "move", "land", "fade"], layer: "props", scale: PROP_SIZE, status: "draft", version: 1, look: PROP_LOOK , sounds: [{ sound: "ship-sea", when: "moving", gain: -20 }] },
  { id: "raft", family: "prop", what: "A raft of tied logs with what it carries", stands_for: "Rafts the sources name (Hanno's crossing)", count_means: "nothing", sides: ["carthage"], params: [{ name: "size", range: [0.6, 1], what: "Drawn as a small boat until its own look exists" }, { name: "facing", range: [0, 360], what: "Degrees from north towards east" }], verbs: ["appear", "cross", "fade"], layer: "props", scale: PROP_SIZE, status: "proposal", version: 1, look: PROP_LOOK , sounds: [{ sound: "wood-creak", when: "moving", gain: -18 }] },
  { id: "elephant", family: "prop", what: "One large grey block with tusks and a cloth in the side's colour", stands_for: "Elephants the sources name; the voice gives their number", count_means: "nothing", sides: ["carthage"], params: [{ name: "facing", range: [0, 360], what: "Degrees from north towards east" }], verbs: ["appear", "move", "cross", "fade"], layer: "props", scale: PROP_SIZE, status: "draft", version: 1, look: PROP_LOOK , sounds: [{ sound: "elephant-trumpet", when: "once", seconds: 3.5 }] },
  { id: "horse", family: "prop", what: "A small dark block in the water with rings round it: a swimming horse, on a line where it is led", stands_for: "Horses the sources name as swimming or led; a few for many", count_means: "nothing", sides: ["carthage", "rome", "gauls"], params: [{ name: "facing", range: [0, 360], what: "Degrees from north towards east" }], verbs: ["appear", "swim", "fade"], layer: "props", scale: PROP_SIZE, status: "draft", version: 1, look: PROP_LOOK , sounds: [{ sound: "horses-swimming", when: "shown", gain: -18 }] },
  { id: "camp", family: "sign", what: "Rome's camp is a square with ditch, bank, four gates and streets, everyone else's an uneven palisade with tents as they came; the commander's tent and a pennant in the side's colour. A fire or blaze standing in it sets its tents alight", stands_for: "A camp the sources name; where it stood is usually not given and is then marked invented", count_means: "exact", sides: ["carthage", "rome", "gauls"], params: [], verbs: ["appear", "burn", "fade"], layer: "troops", scale: COUNTER_SIZE, status: "draft", version: 3, look: "docs/style.md, Ink plus depth: the owner's pick of 26 Dec (#418)" },
  { id: "arrow.move", family: "line", what: "An arched arrow that grows from a start to an end: where a body goes", stands_for: "A movement the sources give; the path drawn is a gesture, not a road", count_means: "none", sides: "any", params: [{ name: "grow", range: [0.5, 5], what: "Seconds to grow" }], verbs: ["grow"], layer: "effects", scale: "fixed width in units", status: "draft", version: 1, look: "docs/style.md" },
  { id: "fire", family: "effect", what: "Soft glowing flames without smoke, and the light they throw on the ground", stands_for: "Fire the sources name (a camp set on fire); embers only where a beat names fire (docs/style.md)", count_means: "nothing", sides: ["neutral"], params: [], verbs: ["appear", "fade"], layer: "effects", scale: PROP_SIZE, status: "draft", version: 2, look: "docs/style.md, Ink plus depth; only where a beat names fires" },
  { id: "blaze", family: "effect", what: "Flames with a column of smoke that rises from them and drifts east", stands_for: "Something the sources say burned; the wind is chosen", count_means: "nothing", sides: ["neutral"], params: [], verbs: ["appear", "fade"], layer: "effects", scale: PROP_SIZE, status: "draft", version: 1, look: "docs/style.md, Ink plus depth (#223)" },
  { id: "flash", family: "effect", what: "A burst of light with short rays, then a ring with a dark edge that widens and fades: a strike", stands_for: "A blow the sources name, at a place they give or a place marked invented", count_means: "none", sides: "any", params: [{ name: "seconds", range: [0.5, 2], what: "How long it lasts" }], verbs: ["strike"], layer: "effects", scale: "fixed in units", status: "draft", version: 2, look: "Burst and dark-edged ring since element v2 (#220)" },
  { id: "fight", family: "effect", what: "Two units close until their blocks touch and push slowly to and fro; the one that loses is pushed back, loosens and fades", stands_for: "A clash the sources name (or a picture of one they imply, said in `assume`); who loses is what the sources say; never a number of dead", count_means: "none", sides: "any", params: [{ name: "dies", what: "Which of the loser's counters die; the rest keep their cracks" }], verbs: ["close", "rub", "crack", "die"], layer: "troops", scale: COUNTER_SIZE, status: "draft", version: 1, look: "The owner's fight look (8 Dec, references in project files references/fighting/): slow, the voice explains while it runs" , sounds: [{ sound: "fight-clash", when: "fight" }] },
  { id: "volley", family: "effect", what: "Arrows that arc high from one body onto another, their shadows on the ground below, and stay stuck a moment", stands_for: "Shooting with bows the sources name; a few arrows drawn for many, never a count", count_means: "nothing", sides: "any", params: [{ name: "seconds", range: [1, 3], what: "Seconds in the air" }, { name: "arrows", range: [4, 30], what: "How many are drawn" }], verbs: ["shoot", "stick", "fade"], layer: "effects", scale: "fixed in units; the arc lifts with the distance", status: "draft", version: 1, look: "The owner's fight look (8 Dec): arrows for fighting at a distance; not drawn yet (#435)" },
  { id: "smoke", family: "effect", what: "A column of smoke that rises and thins", stands_for: "Smoke the sources name (a signal, a fire)", count_means: "none", sides: ["neutral"], params: [{ name: "seconds", range: [1, 10], what: "How long it rises" }], verbs: ["rise", "fade"], layer: "effects", scale: "fixed in units", status: "draft", version: 2, look: "docs/style.md, Ink plus depth" },
  { id: "night", family: "light", what: "Moonlight in place of the sun", stands_for: "Night a fact gives, or marked as assumed", count_means: "none", sides: "any", params: [], verbs: ["fall", "lift"], layer: "light", scale: "the whole picture", status: "draft", version: 1, look: "docs/style.md, Light (decided)" },
  { id: "light", family: "light", what: "A rung of the light ladder: day, evening, golden", stands_for: "An hour a fact gives, or assumed (evening claims nothing)", count_means: "none", sides: "any", params: [{ name: "rung", values: ["day", "evening", "golden"], what: "The rung" }], verbs: ["change"], layer: "light", scale: "the whole picture", status: "draft", version: 1, look: "docs/style.md, Light (decided); by the hour is #146" },
  { id: "label", family: "word", what: "A name in capitals on the map, cream with a soft shadow", stands_for: "A place's name; a reckoned place says so in the words", count_means: "none", sides: "any", params: [], verbs: ["appear", "fade"], layer: "words", scale: "14 units", status: "draft", version: 1, look: "docs/style.md, Lettering" },
  { id: "caption", family: "word", what: "A short line on a dark plate with a bronze line, near the lower edge", stands_for: "What the voice does not say: where the sources disagree", count_means: "none", sides: "any", params: [], verbs: ["appear", "fade"], layer: "words", scale: "19 units", status: "draft", version: 1, look: "docs/style.md, Lettering" },
  { id: "day-scroll", family: "word", what: "A day or a night on a dark plate, top left", stands_for: "A day or night the sources count", count_means: "none", sides: "any", params: [], verbs: ["appear", "change", "fade"], layer: "words", scale: "height 34 units", status: "draft", version: 1, look: "docs/style.md, Lettering (position decided)" },
  // Signs over the campaign map (#616): a scene's list `signs` (docs/features/campaign-map/formats.md). Their look is the
  // style in use, `signs.style` in data/block-style.json.
  { id: "sign.region", family: "word", what: "The name of a land in wide, faint capitals on its ground", stands_for: "A name of the time, when the narrator first says it; where the land ends it does not say", count_means: "none", sides: "any", params: [], verbs: ["appear", "fade"], layer: "words", scale: "fixed in units", status: "draft", version: 1, look: "docs/features/campaign-map/README.md, The toolkit; the style in data/block-style.json, `signs`" },
  { id: "sign.word", family: "word", what: "A strange word on a small plate with a line to the thing, and what it means under it", stands_for: "What a word means, or whose thing it is, as its fact says", count_means: "none", sides: "any", params: [], verbs: ["appear", "fade"], layer: "words", scale: "fixed in units", status: "draft", version: 1, look: "docs/features/campaign-map/README.md, The toolkit; the style in data/block-style.json, `signs`" },
  { id: "sign.intro", family: "word", what: "A card beside a commander's banner: his name and up to three short lines that come one after another", stands_for: "A person the first time he matters; each line has its own fact", count_means: "none", sides: "any", params: [], verbs: ["appear", "fade"], layer: "words", scale: "fixed in units", status: "draft", version: 1, look: "docs/features/campaign-map/README.md, The toolkit; the style in data/block-style.json, `signs`" },
  { id: "sign.number", family: "word", what: "One large number in the middle with a word under it, the map a little darker", stands_for: "A number as its fact gives it", count_means: "exact", sides: "any", params: [], verbs: ["appear", "fade"], layer: "words", scale: "fixed in units", status: "draft", version: 1, look: "docs/features/campaign-map/README.md, The toolkit; the style in data/block-style.json, `signs`" },
  { id: "sign.source", family: "word", what: "A paper card with what a source says and its passage under it", stands_for: "Who says so: a source, or a modern historian, in our words", count_means: "none", sides: "any", params: [], verbs: ["appear", "fade"], layer: "words", scale: "fixed in units", status: "draft", version: 1, look: "docs/features/campaign-map/README.md, The toolkit; the style in data/block-style.json, `signs`" },
  { id: "sign.speech", family: "word", what: "A bubble with a tail to whoever speaks, the source small under the words", stands_for: "What a source reports that someone said; quotation marks only for direct speech", count_means: "none", sides: "any", params: [], verbs: ["appear", "fade"], layer: "words", scale: "fixed in units", status: "draft", version: 1, look: "docs/features/campaign-map/README.md, The toolkit; the style in data/block-style.json, `signs`" },
  { id: "sign.thought", family: "word", what: "A cloud over whoever thinks, the source small under the words", stands_for: "What a source reports that someone believed; the map may show that it is wrong", count_means: "none", sides: "any", params: [], verbs: ["appear", "fade"], layer: "words", scale: "fixed in units", status: "draft", version: 1, look: "docs/features/campaign-map/README.md, The toolkit; the style in data/block-style.json, `signs`" },
  { id: "sign.question", family: "word", what: "The question in large letters on the darkened map", stands_for: "Nothing: it asks what the story asks now", count_means: "none", sides: "any", params: [], verbs: ["appear", "fade"], layer: "words", scale: "fixed in units", status: "draft", version: 1, look: "docs/features/campaign-map/README.md, The toolkit; the style in data/block-style.json, `signs`" },
  // The realms of the campaign map: drawn from the campaign's realm file (data/map/realms/CAMPAIGN.json over
  // data/map/borders.json), not from a cast list. A scene shows them with `realms`, `grows` and `spotlights`
  // (docs/features/scenes/formats.md, Realms in a scene).
  { id: "realm.plate", family: "sign", what: "A realm's ground in its colour, and along its edge small border blocks: close together where a fact fixes it, apart for a reading, far apart where disputed", stands_for: "An area of the realm file and the facts it names, in the year shown; where its edge is a reading, the edge says so", count_means: "exact", sides: "any", params: [{ name: "area", what: "The area's id in the realm file" }, { name: "year", range: [1, 1000], what: "The year BC whose realms are shown" }], verbs: ["appear", "grow", "lift", "fade"], layer: "realms", scale: "true to the map: the ground it covers", status: "draft", version: 2, look: REALM_LOOK },
  { id: "realm.ally", family: "sign", what: "An ally's ground, paler than its patron's", stands_for: "An allied area of the realm file and the facts it names, in the year shown", count_means: "exact", sides: "any", params: [{ name: "area", what: "The area's id in the realm file" }, { name: "year", range: [1, 1000], what: "The year BC whose realms are shown" }], verbs: ["appear", "grow", "fade"], layer: "realms", scale: "true to the map: the ground it covers", status: "draft", version: 2, look: REALM_LOOK },
  { id: "realm.name", family: "word", what: "A realm's name written on the map; the block style writes none, its cities carry theirs", stands_for: "A name the realm file gives for the year shown", count_means: "none", sides: "any", params: [{ name: "year", range: [1, 1000], what: "The year BC whose realms are shown" }], verbs: ["appear", "fade"], layer: "realms", scale: "its size in the realm file, in layout units", status: "draft", version: 2, look: REALM_LOOK },
  { id: "realm.spotlight", family: "light", what: "The world greys and darkens; the named realms' land, cities and units stay lit", stands_for: "A mood while the voice names a realm: it claims nothing", count_means: "none", sides: "any", params: [{ name: "on", what: "The areas or sides lifted, as the realm file names them" }], verbs: ["fall", "lift"], layer: "realms", scale: "the whole picture", status: "draft", version: 2, look: REALM_LOOK },
];

export function elementOf(id: string): Element {
  const e = ELEMENTS.find((x) => x.id === id);
  if (!e) throw new Error(`no element "${id}" in the catalogue (src/scene/elements.ts): ${ELEMENTS.map((x) => x.id).join(", ")}`);
  return e;
}

/** `npm run elements`: the catalogue as a table. `--json` for tools. */
export function elementsCommand(args: string[]): number {
  if (args.includes("--json")) {
    console.log(JSON.stringify({ sides: SIDES, elements: ELEMENTS }, null, 1));
    return 0;
  }
  const rows = ELEMENTS.map((e) => [e.id, e.family, e.status, `v${e.version}`, e.count_means, e.sides === "any" ? "any" : e.sides.join(" "), e.verbs.join(" "), e.params.map((p) => p.name).join(" ") || "-", e.what]);
  const head = ["element", "family", "status", "ver", "count", "sides", "verbs", "params", "what"];
  const w = head.map((h, i) => Math.min(i === 8 ? 200 : 28, Math.max(h.length, ...rows.map((r) => r[i]!.length))));
  const line = (r: string[]) => r.map((c, i) => (i === 8 ? c : c.padEnd(w[i]!))).join("  ");
  console.log(line(head));
  for (const r of rows) console.log(line(r));
  console.log(`\n${ELEMENTS.length} elements. Sides: ${SIDES.join(", ")}. Only released elements go into a film: the owner releases one by its canvas (npm run release), and the release lapses when the canvas changes.`);
  return 0;
}
