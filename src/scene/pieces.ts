/**
 * The kinds of units and how their blocks stand, from `pieces` in data/block-style.json. A scene that shows its troops only as
 * blocks gets the large make of each kind (`large` there; owner, 30 December 2026): fewer, larger blocks that read from 4 km.
 * Everywhere else, small men included, the numbers stay as they were, or every fight already made would run differently.
 */
import style from "../../data/block-style.json" with { type: "json" };
import { lookOfSide } from "./settings.ts";

export interface Piece {
  files: number;
  ranks: number;
  /** From middle to middle: along the march, across. */
  gap: number[];
  /** Length, width, height. */
  block: number[];
  mark: string;
  /** The sign on every block, not on the front row alone. */
  each?: boolean;
  /** Open order: how far a block may stand off its place; its blocks keep their own distance in a fight too. */
  loose?: number;
  groups_of?: number;
}
const LARGE = ".large";
export const PIECES: Record<string, Piece> = Object.fromEntries(
  Object.entries(style.pieces as unknown as Record<string, Piece & { large?: Partial<Piece> }>)
    .filter(([, p]) => Array.isArray(p.block))
    .flatMap(([id, { large, ...p }]) => [[id, p], [id + LARGE, { ...p, ...large }]]),
);
/** The kind of a piece, whatever its make. */
export const kindOfPiece = (piece: string): string => (piece.endsWith(LARGE) ? piece.slice(0, -LARGE.length) : piece);
/** The make of a piece in a scene that shows its troops alive (`showsAlive`), or as blocks from beginning to end. */
export const madeFor = (piece: string, alive: boolean): string => (alive ? piece : kindOfPiece(piece) + LARGE);
/** The kind of unit a counter of the catalogue is drawn as. Which kind of horse is not said by a scene file yet. */
export const pieceOf = (element: string, side: string): string => (element === "counter.horse" ? "block.horse" : lookOfSide(side).foot);
