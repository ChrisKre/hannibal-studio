/**
 * The block style's pieces (decided 26 December 2026, docs/style.md "The block style"). A piece with `built_as` is drawn
 * today as that element of the catalogue (elements.ts), which is what scenes and cast lists name. The others are planned:
 * no renderer draws them, so no scene and no cast list may name them. The Episode pages show the planned ones apart from
 * the elements in use, with test pictures of the prototype.
 */

export interface BlockElement {
  /** `block.NAME`; the prefix keeps the owner's comments on it apart from those on the catalogue's elements. */
  id: string;
  what: string;
  /** The evidence rule for this piece. */
  stands_for: string;
  moves: string;
  /** Facts (content/facts/) that name this kind of troops; empty with `without_fact`. */
  facts: string[];
  without_fact?: string;
  /** Ids of the catalogue it takes the place of. */
  replaces: string[];
  /** The catalogue's element that draws it today; without it the piece is planned. */
  built_as?: string;
  /** Test pictures in docs/style/blocks/, as NAME-VIEW.jpg. */
  views: string[];
}

const ZOOM = ["far", "middle", "close"];
const SIEGE = ["siege", "close"];
const NO_FACT = "No fact in the project names it yet";
const BODY = "A body the sources name; the number of blocks is never a number of men";

export const BLOCK_ELEMENTS: readonly BlockElement[] = [
  { id: "block.foot", what: "25 solid blocks in a closed square, one cross over all of them", stands_for: BODY, moves: "Slowly, in line; pushes. On the march it becomes a column by itself", facts: ["punic-line-at-cannae"], replaces: ["counter.foot", "counter.column"], built_as: "counter.foot", views: ZOOM },
  { id: "block.light", what: "12 small loose blocks, each with a dart: light troops with javelins", stands_for: BODY, moves: "Out in front, throw, fall back", facts: ["cannae-cavalry-fight-on-foot"], replaces: [], views: ZOOM },
  { id: "block.slingers", what: "12 small loose blocks, each with a stone: Balearic slingers", stands_for: BODY, moves: "As light troops; low, fast stones", facts: ["africa-spain-troop-exchange"], replaces: [], views: ZOOM },
  { id: "block.horse", what: "12 long blocks close together, one diagonal over all of them: heavy horse", stands_for: BODY, moves: "Fast, in a mass, round the flank", facts: ["hasdrubal-turns-on-the-rear"], replaces: ["counter.horse"], built_as: "counter.horse", views: ZOOM },
  { id: "block.numidians", what: "12 small long blocks, loose, a diagonal on each: Numidian horse", stands_for: BODY, moves: "Circle, throw, turn away, never close up", facts: ["numidians-keep-allied-horse-busy"], replaces: [], views: ZOOM },
  { id: "block.elephants", what: "4 large blocks with tusks", stands_for: "Elephants the sources name; four blocks are not four animals", moves: "Heavily; push others aside. The studio draws single elephants (`elephant`), not yet a body of them", facts: ["livy-column-order"], replaces: ["elephant"], views: ZOOM },
  { id: "block.baggage", what: "Small corded crates in a long double line", stands_for: "The baggage train the sources name", moves: "In a line; cannot fight", facts: ["column-attacked"], replaces: [], views: ZOOM },
  { id: "block.legion", what: "9 groups of 4 blocks with gaps like a chessboard, one cross over all of them", stands_for: BODY, moves: "In groups; the gaps close in the fight", facts: ["maniples-deeper-than-usual"], replaces: ["counter.foot"], built_as: "counter.foot", views: ZOOM },
  { id: "block.gauls", what: "25 blocks in uneven rows and heights, one cross over all of them", stands_for: `${BODY}. The unevenness is a drawing choice, not a fact`, moves: "Less in step than the others", facts: [], without_fact: "The uneven rows are invented for the picture", replaces: ["counter.foot"], built_as: "counter.foot", views: ZOOM },
  { id: "block.commander", what: "A portrait square in a gold frame, about three blocks wide, with eight small gold-rimmed guards; four on wide maps", stands_for: "A main character: Hannibal first. His guard is a guess and is marked as one", moves: "Rides with his guard; they stand in a ring when he halts and open it for a messenger", facts: [], without_fact: "No fact describes the guard; the face and the helmet are invented, not handed down", replaces: ["counter.hero"], built_as: "counter.hero", views: ["wide", "close", "scipio"] },
  { id: "block.person", what: "One round piece with a sign (messenger, scout, standard bearer, guide) or a letter for a named person", stands_for: "Exactly one person", moves: "Alone, faster than a unit", facts: [], without_fact: "Each use names the fact that puts this person there", replaces: [], views: ["close"] },
  // The siege of Saguntum (accepted 26 December 2026, docs/design/sieges-and-cities.md).
  { id: "block.wall", what: "A walled city on its real hill: a thick wall with a visible face, battlements and towers; units stand on it in one file", stands_for: "A city wall the sources name. Its course, height and thickness are invented where no source or dig gives them", moves: "A stretch of it tips outwards and leaves rubble; units go through the gap", facts: [], without_fact: `${NO_FACT}. Read Livy 21.7, 21.8 and 21.11 (three towers and the wall between them fall; stones set in clay)`, replaces: [], views: ["far", "middle", "close", "breach"] },
  { id: "block.ram", what: "A battering ram under a long shed, with a few blocks along its sides", stands_for: "A ram the sources name; the number of sheds is a drawing choice", moves: "Rolls slowly up to the wall, then swings; burns", facts: [], without_fact: `${NO_FACT}. Read Livy 21.7 and 21.8 (three rams)`, replaces: [], views: SIEGE },
  { id: "block.siege-tower", what: "A stepped wooden tower, higher than the wall, with four blocks on top", stands_for: "The movable tower the sources name", moves: "Pushed forward slowly by blocks behind it; engines on it shoot", facts: [], without_fact: `${NO_FACT}. Read Livy 21.11`, replaces: [], views: SIEGE },
  { id: "block.stone-thrower", what: "A wooden frame with one throwing arm, a block on each side", stands_for: "Stone-throwing engines the sources name (ballistae); the number is a drawing choice", moves: "Stands; the arm swings and a stone flies in a high curve", facts: [], without_fact: `${NO_FACT}. Read Livy 21.11. The shape is simplified and has no source yet`, replaces: [], views: SIEGE },
  { id: "block.bolt-thrower", what: "A wooden frame with a wide bow, a block on each side", stands_for: "Bolt-shooting engines the sources name (catapults); the number is a drawing choice", moves: "Stands; a bolt flies low and straight", facts: [], without_fact: `${NO_FACT}. Read Livy 21.11. The shape is simplified and has no source yet`, replaces: [], views: ["close"] },
  { id: "block.screen", what: "A wooden screen on two posts with a light block behind it", stands_for: "Cover for the besiegers", moves: "Carried forward, set down, stands", facts: [], without_fact: `${NO_FACT}. No passage has been found for screens of this kind; Livy 21.7 names sheds. Marked as invented until one is`, replaces: [], views: ["close"] },
  { id: "block.burning-javelin", what: "A javelin with a burning head and a trail of smoke", stands_for: "The falarica of the Saguntines, one throw at a time", moves: "Flies in a curve from the wall, sticks, sets fire to what it hits", facts: [], without_fact: `${NO_FACT}. Read Livy 21.8`, replaces: [], views: ["close"] },
];

/** The pieces nothing draws yet. */
export const PLANNED: readonly BlockElement[] = BLOCK_ELEMENTS.filter((b) => !b.built_as);
