/**
 * The element catalogue (#182, design page docs/design/scene-elements.md): every kind of thing a scene can show,
 * defined once. A cast list (content/briefs/) and a scene file (content/scenes/) may only name elements listed here.
 * Who and what are split: an element says what is drawn; a side says whose it is; an entity says which body it stands
 * for. `npm run elements` prints this list; the scene skill reads it from there.
 *
 * Pure data, no browser: the drawing functions are named by `draw` and live in src/web/frame.ts (`DRAW`).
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
  /** The function in src/web/frame.ts `DRAW` that draws it; `realms` is the painted layer of that name (src/web/painted.ts). */
  draw: string;
  status: Status;
  version: number;
  /** Where its look is decided or still open. */
  look: string;
  /** Default sound cues (#324), sparse by the owner's choice of 15 Dec: what a viewer expects to hear from it. */
  sounds?: ElementSound[];
}

/** Whose an element is. The colours are in the theme (src/web/theme.ts); `neutral` is nobody's. */
export const SIDES = ["carthage", "rome", "gauls", "neutral"] as const;
export type Side = (typeof SIDES)[number];

const MOVE = ["appear", "move", "fade"];
const COUNTER_SIZE = "15 units (column) or 19 (others) wider than 12 m a unit, up to 27 closer (docs/style.md); never true to scale";
const PROP_SIZE = "larger than life, like trees from far off; grows to 1.4 times close up; never a size or a count";
const SIGN_LOOK = "docs/style.md, Counters (decided)";
const REALM_LOOK = "docs/style.md, Realms on the campaign map (Gilded, decided 8 Dec); motion: docs/design/campaign-map-gilded.md";
const PROP_LOOK = "Painted miniature, proposal of storyboard v2; the 2.5D look of close-ups is parked until the owner's reference images (#167)";

export const ELEMENTS: readonly Element[] = [
  { id: "counter.foot", family: "counter", what: "A wood counter with crossed diagonals: a body of foot soldiers", stands_for: "A body the sources name (an army, a detachment, a people's line); never a number of men", count_means: "one-body", sides: ["carthage", "rome", "gauls"], params: [], verbs: [...MOVE, "turn", "rout", "fight", "crack", "die"], layer: "troops", scale: COUNTER_SIZE, draw: "counter", status: "draft", version: 3, look: SIGN_LOOK },
  { id: "counter.horse", family: "counter", what: "A wood counter with one diagonal: a body of horsemen", stands_for: "A body of horse the sources name", count_means: "one-body", sides: ["carthage", "rome", "gauls"], params: [], verbs: [...MOVE, "turn", "rout", "fight", "crack", "die"], layer: "troops", scale: COUNTER_SIZE, draw: "counter", status: "draft", version: 3, look: SIGN_LOOK },
  { id: "counter.column", family: "counter", what: "A smaller wood counter with one diagonal, in the marching column's colour: an army on the march", stands_for: "An army on the march, as one body; marks along a route show its length, not its men", count_means: "one-body", sides: ["carthage"], params: [], verbs: [...MOVE, "fall", "fight", "crack", "die"], layer: "troops", scale: COUNTER_SIZE, draw: "counter", status: "draft", version: 4, look: SIGN_LOOK },
  { id: "counter.hero", family: "counter", what: "A counter 1.3 times the size, a rim in the side's light colour, its name on a sheet below", stands_for: "The one body a close beat is about, named on screen", count_means: "one-body", sides: ["carthage", "rome", "gauls"], params: [{ name: "name", what: "The name on its sheet" }], verbs: MOVE, layer: "troops", scale: COUNTER_SIZE, draw: "heroCounter", status: "proposal", version: 2, look: "docs/style.md, Counters, hero state (decided); not yet placeable in a scene (#70)" },
  { id: "boat", family: "prop", what: "A river boat or a dugout canoe with its crew and oars, seen from above", stands_for: "Boats the sources name; a few drawn for many", count_means: "nothing", sides: ["carthage", "gauls", "neutral"], params: [{ name: "size", range: [0.6, 1.6], what: "1 a canoe, 1.5 a larger boat" }, { name: "facing", range: [0, 360], what: "Degrees from north towards east" }], verbs: ["appear", "move", "cross", "shuttle", "fade"], layer: "props", scale: PROP_SIZE, draw: "prop", status: "draft", version: 1, look: PROP_LOOK , sounds: [{ sound: "oars-steady", when: "moving" }] },
  { id: "ship", family: "prop", what: "A sea-going ship under a square sail with a stripe in the side's colour", stands_for: "A fleet the sources name; a few drawn for many", count_means: "nothing", sides: ["carthage", "rome"], params: [{ name: "facing", range: [0, 360], what: "Degrees from north towards east" }], verbs: ["appear", "move", "land", "fade"], layer: "props", scale: PROP_SIZE, draw: "prop", status: "draft", version: 1, look: PROP_LOOK , sounds: [{ sound: "ship-sea", when: "moving", gain: -20 }] },
  { id: "raft", family: "prop", what: "A small raft or craft crossing with a detachment", stands_for: "Rafts the sources name (Hanno's crossing)", count_means: "nothing", sides: ["carthage"], params: [{ name: "size", range: [0.6, 1], what: "Drawn as a small boat until its own look exists" }, { name: "facing", range: [0, 360], what: "Degrees from north towards east" }], verbs: ["appear", "cross", "fade"], layer: "props", scale: PROP_SIZE, draw: "prop", status: "proposal", version: 1, look: `${PROP_LOOK}; drawn as a small boat for now` , sounds: [{ sound: "wood-creak", when: "moving", gain: -18 }] },
  { id: "elephant", family: "prop", what: "An elephant from above, with a cloth in the side's colour", stands_for: "Elephants the sources name; the voice gives their number", count_means: "nothing", sides: ["carthage"], params: [{ name: "facing", range: [0, 360], what: "Degrees from north towards east" }], verbs: ["appear", "move", "cross", "fade"], layer: "props", scale: PROP_SIZE, draw: "prop", status: "draft", version: 1, look: PROP_LOOK , sounds: [{ sound: "elephant-trumpet", when: "once", seconds: 3.5 }] },
  { id: "horse", family: "prop", what: "A horse's head above the water with ripples: horses swimming", stands_for: "Horses the sources name as swimming or led; a few for many", count_means: "nothing", sides: ["carthage", "rome", "gauls"], params: [{ name: "facing", range: [0, 360], what: "Degrees from north towards east" }], verbs: ["appear", "swim", "fade"], layer: "props", scale: PROP_SIZE, draw: "prop", status: "draft", version: 1, look: PROP_LOOK , sounds: [{ sound: "horses-swimming", when: "shown", gain: -18 }] },
  { id: "camp", family: "sign", what: "A square camp: earth bank, palisade, tents in four blocks, a pennant in the side's colour", stands_for: "A camp the sources name; where it stood is usually not given and is then marked invented", count_means: "exact", sides: ["carthage", "rome", "gauls"], params: [], verbs: ["appear", "burn", "fade"], layer: "troops", scale: COUNTER_SIZE, draw: "camp", status: "proposal", version: 2, look: "Its own sign since element v2 (#220), a proposal" },
  { id: "arrow.move", family: "line", what: "An arched arrow that grows from a start to an end: where a body goes", stands_for: "A movement the sources give; the path drawn is a gesture, not a road", count_means: "none", sides: "any", params: [{ name: "grow", range: [0.5, 5], what: "Seconds to grow" }], verbs: ["grow"], layer: "effects", scale: "fixed width in units", draw: "arrow", status: "draft", version: 1, look: "Painted look (PR 154)" },
  { id: "fire", family: "effect", what: "Embers that flicker", stands_for: "Fire the sources name (a camp set on fire); embers only where a beat names fire (docs/style.md)", count_means: "nothing", sides: ["neutral"], params: [], verbs: ["appear", "fade"], layer: "effects", scale: "13 units in the painted look", draw: "fire", status: "draft", version: 1, look: "docs/style.md, Not in the style yet: embers only where a beat names fires" },
  { id: "flash", family: "effect", what: "A burst of light with short rays, then a ring with a dark edge that widens and fades: a strike", stands_for: "A blow the sources name, at a place they give or a place marked invented", count_means: "none", sides: "any", params: [{ name: "seconds", range: [0.5, 2], what: "How long it lasts" }], verbs: ["strike"], layer: "effects", scale: "fixed in units", draw: "flash", status: "draft", version: 2, look: "Painted look; burst and dark-edged ring since element v2 (#220)" },
  { id: "fight", family: "effect", what: "Two opposed counters close until their faces touch and rub slowly against each other; the loser's counter cracks more and more and fades to nothing the moment it dies", stands_for: "A clash the sources name (or a picture of one they imply, said in `assume`); who loses is what the sources say; never a number of dead", count_means: "none", sides: "any", params: [{ name: "dies", what: "Which of the loser's counters die; the rest keep their cracks" }], verbs: ["close", "rub", "crack", "die"], layer: "troops", scale: COUNTER_SIZE, draw: "counter", status: "draft", version: 1, look: "The owner's fight look (8 Dec, references in project files references/fighting/): slow, the voice explains while it runs" , sounds: [{ sound: "fight-clash", when: "fight" }] },
  { id: "volley", family: "effect", what: "Arrows that arc high from one body onto another, their shadows on the ground below, and stay stuck a moment", stands_for: "Shooting with bows the sources name; a few arrows drawn for many, never a count", count_means: "nothing", sides: "any", params: [{ name: "seconds", range: [1, 3], what: "Seconds in the air" }, { name: "arrows", range: [4, 30], what: "How many are drawn" }], verbs: ["shoot", "stick", "fade"], layer: "effects", scale: "fixed in units; the arc lifts with the distance", draw: "volley", status: "draft", version: 1, look: "The owner's fight look (8 Dec): arrows for fighting at a distance" },
  { id: "smoke", family: "effect", what: "A column of smoke that rises and thins", stands_for: "Smoke the sources name (a signal, a fire)", count_means: "none", sides: ["neutral"], params: [{ name: "seconds", range: [1, 10], what: "How long it rises" }], verbs: ["rise", "fade"], layer: "effects", scale: "fixed in units", draw: "smoke", status: "proposal", version: 1, look: "Proposal of storyboard v1" },
  { id: "night", family: "light", what: "The night grade over the evening rung", stands_for: "Night a fact gives, or marked as assumed", count_means: "none", sides: "any", params: [], verbs: ["fall", "lift"], layer: "light", scale: "the whole picture", draw: "light", status: "draft", version: 1, look: "docs/style.md, Light (decided)" },
  { id: "light", family: "light", what: "A rung of the light ladder: day, evening, golden", stands_for: "An hour a fact gives, or assumed (evening claims nothing)", count_means: "none", sides: "any", params: [{ name: "rung", values: ["day", "evening", "golden"], what: "The rung" }], verbs: ["change"], layer: "light", scale: "the whole picture", draw: "light", status: "draft", version: 1, look: "docs/style.md, Light (decided); by the hour is #146" },
  { id: "label", family: "word", what: "A name in capitals on the map, cream with a soft shadow", stands_for: "A place's name; a reckoned place says so in the words", count_means: "none", sides: "any", params: [], verbs: ["appear", "fade"], layer: "words", scale: "14 units", draw: "label", status: "draft", version: 1, look: "docs/style.md, Lettering" },
  { id: "caption", family: "word", what: "A short line on a sheet near the lower edge", stands_for: "What the voice does not say: where the sources disagree", count_means: "none", sides: "any", params: [], verbs: ["appear", "fade"], layer: "words", scale: "19 units", draw: "caption", status: "draft", version: 1, look: "docs/style.md, Sheets" },
  { id: "day-scroll", family: "word", what: "The date scroll top left: a day or a night", stands_for: "A day or night the sources count", count_means: "none", sides: "any", params: [], verbs: ["appear", "change", "fade"], layer: "words", scale: "height 34 units", draw: "scroll", status: "draft", version: 1, look: "docs/style.md, Sheets (position decided)" },
  // The realms of the campaign map (#214, the Gilded look, decided 8 Dec): drawn from the campaign's realm file
  // (data/map/realms/CAMPAIGN.json over data/map/borders.json) by the painted layer `realms`. Their edges, rim and
  // colours come from the data and the theme, not from a cast list. A scene shows them with `realms`, `grows` and
  // `spotlights` (docs/content.md, Realms in a scene).
  { id: "realm.plate", family: "sign", what: "A realm's ruled ground as a raised plate in its colour, a darker band inside the edge, a gold edge: solid where a fact fixes it, dashed for a reading, dotted where disputed", stands_for: "An area of the realm file and the facts it names, in the year shown; where its edge is a reading, the edge says so", count_means: "exact", sides: "any", params: [{ name: "area", what: "The area's id in the realm file" }, { name: "year", range: [1, 1000], what: "The year BC whose realms are shown" }], verbs: ["appear", "grow", "lift", "fade"], layer: "realms", scale: "true to the map: the ground it covers", draw: "realms", status: "draft", version: 2, look: REALM_LOOK },
  { id: "realm.ally", family: "sign", what: "An ally's ground hatched in a lighter shade of its patron's colour, with a thin pale edge and no plate", stands_for: "An allied area of the realm file and the facts it names, in the year shown", count_means: "exact", sides: "any", params: [{ name: "area", what: "The area's id in the realm file" }, { name: "year", range: [1, 1000], what: "The year BC whose realms are shown" }], verbs: ["appear", "grow", "fade"], layer: "realms", scale: "true to the map: the ground it covers", draw: "realms", status: "draft", version: 2, look: REALM_LOOK },
  { id: "realm.name", family: "word", what: "A realm's name in gold capitals, set into its plate", stands_for: "A name the realm file gives for the year shown", count_means: "none", sides: "any", params: [{ name: "year", range: [1, 1000], what: "The year BC whose realms are shown" }], verbs: ["appear", "fade"], layer: "realms", scale: "its size in the realm file, in layout units", draw: "realms", status: "draft", version: 2, look: REALM_LOOK },
  { id: "realm.spotlight", family: "light", what: "The world greys and darkens; the named realms' plates lift towards the light, their shadows falling further", stands_for: "A mood while the voice names a realm: it claims nothing", count_means: "none", sides: "any", params: [{ name: "on", what: "The areas or sides lifted, as the realm file names them" }], verbs: ["fall", "lift"], layer: "realms", scale: "the whole picture", draw: "realms", status: "draft", version: 2, look: REALM_LOOK },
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
