/**
 * The block style's pieces (decided 26 December 2026, docs/style.md "The block style"), planned and not built: no
 * renderer draws them, so no scene and no cast list may name them. Each moves into the catalogue (elements.ts) when it is
 * built. The Episode pages show them for the owner's comments, with test pictures of the prototype.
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
  /** Test pictures in docs/style/blocks/, as NAME-VIEW.jpg. */
  views: string[];
}

const ZOOM = ["far", "middle", "close"];
const BODY = "A body the sources name; the number of blocks is never a number of men";

export const BLOCK_ELEMENTS: readonly BlockElement[] = [
  { id: "block.foot", what: "25 solid blocks in a closed square, one cross over all of them", stands_for: BODY, moves: "Slowly, in line; pushes. On the march it becomes a column by itself", facts: ["punic-line-at-cannae"], replaces: ["counter.foot", "counter.column"], views: ZOOM },
  { id: "block.light", what: "12 small loose blocks, each with a dart: light troops with javelins", stands_for: BODY, moves: "Out in front, throw, fall back", facts: ["cannae-cavalry-fight-on-foot"], replaces: [], views: ZOOM },
  { id: "block.slingers", what: "12 small loose blocks, each with a stone: Balearic slingers", stands_for: BODY, moves: "As light troops; low, fast stones", facts: ["africa-spain-troop-exchange"], replaces: [], views: ZOOM },
  { id: "block.horse", what: "12 long blocks close together, one diagonal over all of them: heavy horse", stands_for: BODY, moves: "Fast, in a mass, round the flank", facts: ["hasdrubal-turns-on-the-rear"], replaces: ["counter.horse"], views: ZOOM },
  { id: "block.numidians", what: "12 small long blocks, loose, a diagonal on each: Numidian horse", stands_for: BODY, moves: "Circle, throw, turn away, never close up", facts: ["numidians-keep-allied-horse-busy"], replaces: [], views: ZOOM },
  { id: "block.elephants", what: "4 large blocks with tusks", stands_for: "Elephants the sources name; four blocks are not four animals", moves: "Heavily; push others aside. How one looks on a raft is open", facts: ["livy-column-order"], replaces: ["elephant"], views: ZOOM },
  { id: "block.baggage", what: "Small corded crates in a long double line", stands_for: "The baggage train the sources name", moves: "In a line; cannot fight", facts: ["column-attacked"], replaces: [], views: ZOOM },
  { id: "block.legion", what: "9 groups of 4 blocks with gaps like a chessboard, one cross over all of them", stands_for: BODY, moves: "In groups; the gaps close in the fight", facts: ["maniples-deeper-than-usual"], replaces: ["counter.foot"], views: ZOOM },
  { id: "block.gauls", what: "25 blocks in uneven rows and heights, one cross over all of them", stands_for: `${BODY}. The unevenness is a drawing choice, not a fact`, moves: "Less in step than the others", facts: [], without_fact: "The uneven rows are invented for the picture", replaces: ["counter.foot"], views: ZOOM },
  { id: "block.commander", what: "A portrait square in a gold frame, about three blocks wide, with eight small gold-rimmed guards; four on wide maps", stands_for: "A main character: Hannibal first. His guard is a guess and is marked as one", moves: "Rides with his guard; they stand in a ring when he halts and open it for a messenger", facts: [], without_fact: "No fact describes the guard, and the face is drawn, not handed down", replaces: ["counter.hero"], views: ["wide", "close"] },
  { id: "block.person", what: "One round piece with a sign (messenger, scout, standard bearer, guide) or a letter for a named person", stands_for: "Exactly one person", moves: "Alone, faster than a unit", facts: [], without_fact: "Each use names the fact that puts this person there", replaces: ["counter.hero"], views: ["close"] },
];

/** The block pieces that take the place of a catalogue element. */
export const replacedBy = (element: string): string[] => BLOCK_ELEMENTS.filter((b) => b.replaces.includes(element)).map((b) => b.id);
