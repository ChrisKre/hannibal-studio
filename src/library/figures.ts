/**
 * Plans, maps and tables apart from the text (story #62). A scanned book's text layer reads a battle plan's labels
 * ("SERVUJUS GEMINUS", "Line of River Aufidus") and a table's cells as if they were lines of the text. They are
 * the author's too, but they make no sense without the picture, and a fact must never quote one as if it stood
 * in the text. So such lines leave the passage and are kept beside it, in `fig/p<printed>.txt`.
 *
 * Told apart by where pdfjs says each piece of text stands and how large it is set, against the page's own text
 * column, never against fixed sizes: notes pages are set smaller than the body and must stay whole.
 */
import type { Layout, Line, Placed } from "./pdf.ts";

/** A gap between two words wider than this many type heights parts the cells of a table or the labels of a plan. */
const GAP = 2.5;
/** Lines at least this share of the widest one wide measure the column. */
const LONG = 0.75;
/**
 * A line that ends near the column's right edge and is at least this share of the widest
 * wide is a column line: text set around a picture runs narrower (Roman Warfare p23 has lines of 0.6).
 */
const FULL = 0.4;
/**
 * Type smaller than this share of the column's is a label or a caption. Recognised text layers give each word its
 * own height, off by a quarter now and then: a paragraph's last line in The Punic Wars p236 measures 0.72.
 */
const SMALL = 0.7;
/** The same for a short line at the column's left next to a column line: The Punic Wars p260 has "allies. 18" at 0.68. */
const SHORT = 0.6;
/** Type larger than this share of the column's is a heading, kept when it stands inside the column. */
const LARGE = 1.25;
/** A page needs at least this many column lines before anything is taken from it: else no column can be told. */
const MIN_LINES = 3;

const median = (xs: number[]): number => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? s[Math.floor(s.length / 2)] : 0;
};

interface Measured {
  line: Line;
  x0: number;
  x1: number;
  y: number;
  size: number;
  /** No gap in it wider than GAP type heights. */
  joined: boolean;
}

function measure(line: Line): Measured | undefined {
  const ws: Placed[] = line.words;
  if (!ws.length) return undefined;
  const size = median(ws.map((w) => w.size));
  // Gaps are judged without specks of one mark at either end ("adapt. >"): a scan's dust is no table cell.
  const marks = [...ws].sort((a, b) => a.x0 - b.x0);
  while (marks.length > 1 && marks[0].str.trim().length <= 1) marks.shift();
  while (marks.length > 1 && marks.at(-1)!.str.trim().length <= 1) marks.pop();
  const byX = marks;
  // The baseline of its longest word: a comma or a speck may sit higher or lower.
  const longest = ws.reduce((a, b) => (b.str.trim().length > a.str.trim().length ? b : a));
  let joined = true;
  for (let i = 1; i < byX.length; i++) if (byX[i].x0 - byX[i - 1].x1 > GAP * size) joined = false;
  return { line, x0: byX[0].x0, x1: Math.max(...ws.map((w) => w.x1)), y: longest.y, size, joined };
}

export interface Split {
  /** The page's text without the figure's lines, in the file's order. */
  text: string;
  /** The lines taken out, in the file's order; empty when none. Marks without a letter or digit are in neither. */
  figure: string;
}

/**
 * Splits a page into its text column and the lines of a plan, map, table or caption on it. A line stays in the
 * text when `keep` says so (the running head, the page number: cleaning removes those later) or when it is a line
 * of the column: set at the column's size or larger, without wide gaps, inside the column, and either most of the
 * column wide, or a heading, or a short line (a paragraph's last, an indented first) next to a full one at the
 * column's line spacing. Everything else is a figure's.
 */
export function splitFigures(page: Layout, keep: (text: string, index: number) => boolean = () => false): Split {
  const measured = page.lines.map(measure);
  const joined = measured.filter((m): m is Measured => !!m?.joined);
  const widest = Math.max(0, ...joined.map((m) => m.x1 - m.x0));
  const long = joined.filter((m) => m.x1 - m.x0 >= LONG * widest);
  const all = page.lines.map((l) => l.text).join("");
  if (long.length < MIN_LINES) return { text: all, figure: "" };

  const size = median(long.map((m) => m.size));
  const left = median(long.map((m) => m.x0));
  const right = median(long.map((m) => m.x1));
  // Ragged text (the notes) ends lines short of and beyond the median: the column runs to its longest line.
  const edge = Math.max(...long.map((m) => m.x1));
  const ys = long.map((m) => m.y).sort((a, b) => b - a);
  const leading = median(ys.slice(1).map((y, i) => ys[i] - y).filter((d) => d > 0 && d < 3 * size)) || 1.5 * size;
  // Notes hang their numbers a little left of the column ("10 Lonchophoroi").
  const inColumn = (m: Measured): boolean => m.x0 >= left - 2.5 * size && m.x1 <= edge + size;
  const fits = (m: Measured): boolean => m.joined && m.size >= SMALL * size;
  // A full line may start further left: a drop capital opens a chapter ("rT1HE FIRST PUNIC WAR").
  const isLong = (m: Measured): boolean =>
    fits(m) && m.x1 - m.x0 >= FULL * widest && m.x1 >= right - 2 * size && m.x1 <= edge + size && m.x0 >= left - 3 * size;
  const near = (a: Measured, b: Measured): boolean => {
    const d = Math.abs(a.y - b.y);
    return d > 0.6 * leading && d < 1.6 * leading;
  };

  // Full lines and headings first; then short lines (a paragraph's end, a one-line note, a first line indented by
  // a few letters) that start where a column line one line's spacing away starts, or near the column's left,
  // until none is added.
  const inText = new Set<Measured>();
  for (const m of measured) if (m && isLong(m)) inText.add(m);
  // Headings are kept, but lines are not added for standing next to one: a plan's big letters ("oV)") are no heading.
  const heading = (m: Measured): boolean => fits(m) && inColumn(m) && m.size > LARGE * size && (m.line.text.match(/\p{L}/gu) ?? []).length >= 3;
  for (let added = true; added; ) {
    added = false;
    for (const m of measured) {
      if (!m || inText.has(m) || !m.joined || !inColumn(m)) continue;
      const atLeft = Math.abs(m.x0 - left) <= 2 * size;
      // Recognised heights wobble most on short lines: one that starts at the column's left may be set smaller.
      if (m.size < (atLeft ? SHORT : SMALL) * size) continue;
      const follows = (t: Measured): boolean =>
        // The rest of a column line that the file broke in two ("Flaminius ," + "land bill, 2. 21. 7-9").
        Math.abs(t.y - m.y) < 0.3 * size ||
        (near(t, m) && (m.x0 <= left + 3 * size || Math.abs(m.x0 - t.x0) <= 3 * size));
      if ([...inText].some(follows)) {
        inText.add(m);
        added = true;
      }
    }
  }
  // A short number (a misread page number, "170" for 370) stays where it was: cleaning judges it. Marks without
  // a letter or digit (".?" in the Cannae plan) and a plan's "IX" are no text.
  const number = (l: Line): boolean => /^\d{1,4}$/.test(l.text.replace(/\s+/g, ""));

  let text = "";
  let figure = "";
  page.lines.forEach((l, i) => {
    const m = measured[i];
    if (!m || keep(l.text, i) || number(l) || inText.has(m) || heading(m)) text += l.text;
    // Marks without a letter or digit are dust, neither text nor figure: only the raw page keeps them.
    else if (/[\p{L}\p{N}]/u.test(l.text)) figure += l.text.endsWith("\n") ? l.text : `${l.text}\n`;
  });
  return { text, figure };
}
