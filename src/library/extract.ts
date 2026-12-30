/**
 * Passages out of downloaded editions. Only the words of the author or translator are kept:
 * a web editor's notes, conversions, headings and page numbers are dropped, because they are not the source.
 *
 * A passage is one chapter, with its sections marked "[1]", "[2]" …, so a fact can say exactly where its words stand.
 */
import type { Layout } from "./pdf.ts";

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", shy: "", mdash: "—", ndash: "–", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", hellip: "…" };

export function decode(s: string): string {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&([a-z]+);/gi, (m, n: string) => ENTITIES[n.toLowerCase()] ?? m)
    .replace(/[⁠­]/g, ""); // word joiners and soft hyphens are typesetting, not words
}

/**
 * Paragraphs separated by one blank line, spaces collapsed inside them.
 * A "paragraph" that starts in lower case is the rest of a sentence cut by a printed page, and is joined back.
 */
function tidy(s: string): string {
  const paras = s
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s+/g, " ").trim())
    .filter(Boolean);
  const out: string[] = [];
  for (const p of paras) {
    if (out.length && /^\p{Ll}/u.test(p)) out[out.length - 1] += ` ${p}`;
    else out.push(p);
  }
  return `${out.join("\n\n")}\n`;
}

export type Chapters = Map<number, string>;

/** Removes what the LacusCurtius editor added, and keeps section numbers as "[n]". */
function lacusCurtiusBody(body: string): string {
  return tidy(
    decode(
      body
        .replace(/<A CLASS="(conversion|ref)"[\s\S]*?<\/A>/gi, "") // the web editor's unit conversions and note markers
        .replace(/<A ID="p\d+">\s*<SPAN CLASS="pagenum">[\s\S]*?<\/SPAN>\s*<\/A>/gi, "") // printed page numbers
        .replace(/<SPAN CLASS="pagenum">[\s\S]*?<\/SPAN>/gi, "")
        .replace(/<A CLASS="Tsec"[\s\S]*?<\/A>/gi, "") // Casaubon's page numbers, in Strabo
        .replace(/<A CLASS="sec" NAME="\d+\.(\d+)">\s*\d+\s*<\/A>/gi, " [$1] ")
        .replace(/<\/?P\b[^>]*>/gi, "\n\n")
        .replace(/<[^>]+>/g, ""),
    ),
  );
}

/** Where the text of a LacusCurtius page ends and the editor's notes begin. */
function lacusCurtiusEnd(html: string): number {
  const i = html.search(/<A CLASS="note"|<HR|<\/BODY>/i);
  return i < 0 ? html.length : i;
}

/**
 * LacusCurtius (penelope.uchicago.edu/Thayer) pages.
 * Polybius: `<A CLASS="chapter" NAME="50">` and `<A CLASS="sec" NAME="50.1">`.
 * Strabo: one page per chapter, with sections only (`NAME="6.12"`). Pass the page's chapter as both `from` and `to`.
 */
export function lacusCurtius(html: string, from: number, to: number): Chapters {
  const out: Chapters = new Map();
  const end = lacusCurtiusEnd(html);
  const starts = [...html.matchAll(/<A CLASS="chapter" NAME="(\d+)">\s*\d+\s*<\/A>/gi)].map((m) => ({ n: Number(m[1]), at: m.index!, end: m.index! + m[0].length }));
  if (!starts.length) {
    const first = html.search(new RegExp(`<A CLASS="sec" NAME="${from}\\.1"`, "i"));
    if (first >= 0 && from === to) out.set(from, lacusCurtiusBody(html.slice(first, end)));
    return out;
  }
  for (const [i, s] of starts.entries()) {
    if (s.n < from || s.n > to) continue;
    out.set(s.n, lacusCurtiusBody(html.slice(s.end, starts[i + 1]?.at ?? end)));
  }
  return out;
}

/** The attributes of a tag, in any order. */
function attrs(tag: string): Record<string, string> {
  return Object.fromEntries([...tag.matchAll(/([\w:-]+)="([^"]*)"/g)].map((m) => [m[1]!, m[2]!]));
}

/** Without the notes of translators and encoders. A note may hold a note (Shuckburgh's Polybius 6.34), so the innermost go first. */
function withoutNotes(xml: string): string {
  const inner = /<note\b[^>]*>(?:(?!<note\b)[\s\S])*?<\/note>/g;
  for (let before = ""; before !== xml; ) {
    before = xml;
    xml = xml.replace(inner, "");
  }
  return xml;
}

/** The letter's number in `7_5` when the book is 7; NaN for another book or any other form. */
const joinedNumber = (n: string | undefined, book: number): number => {
  const m = /^(\d+)_(\d+)$/.exec(n ?? "");
  return m && Number(m[1]) === book ? Number(m[2]) : NaN;
};

const NUMERALS: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100 };
const fromRoman = (s: string | undefined): number =>
  /^[IVXLC]+$/.test(s ?? "") ? [...s!].reduce((sum, c, i, all) => sum + (NUMERALS[c]! < (NUMERALS[all[i + 1] ?? ""] ?? 0) ? -NUMERALS[c]! : NUMERALS[c]!), 0) : NaN;

/**
 * Perseus TEI (github.com/PerseusDL): `<div type="textpart" subtype="book|chapter|section" n="…">`, attributes in any order.
 * Book 0 is a work without books (Appian's Iberica: chapters and sections only); it is refused where the file has books.
 *
 * `unit` says what stands in place of the chapter: a `letter` (Cicero, where some files write book and letter in one
 * number, `n="7_5"`) or a `fragment` (Appian's Gallic History, numbered in Roman numerals). A letter whose number has a
 * letter or a second number behind it (`4_8a`) is not read: it needs a name of its own first.
 */
export type Unit = "chapter" | "letter" | "fragment";

export function perseusTei(xml: string, book: number, from: number, to: number, unit: Unit = "chapter"): Chapters {
  const out: Chapters = new Map();
  const divs = [...xml.matchAll(/<div\b[^>]*>/g)].map((m) => ({ a: attrs(m[0]), at: m.index!, end: m.index! + m[0].length }));
  const hasBooks = divs.some((d) => d.a.subtype === "book");
  // Book and letter in one number: every letter of the file is a candidate, and its number names the book.
  const joined = unit === "letter" && !hasBooks && book > 0;
  const b = joined ? { at: -1 } : book === 0 ? (hasBooks ? undefined : { at: -1 }) : divs.find((d) => d.a.subtype === "book" && d.a.n === String(book));
  if (!b) return out;
  const bookEnd = joined || book === 0 ? xml.length : (divs.find((d) => d.at > b.at && d.a.subtype === "book")?.at ?? xml.length);
  const chapters = divs.filter((d) => d.a.subtype === unit && d.at > b.at && d.at < bookEnd);
  for (const [i, c] of chapters.entries()) {
    const n = joined ? joinedNumber(c.a.n, book) : unit === "fragment" ? fromRoman(c.a.n) : Number(c.a.n);
    if (!(n >= from && n <= to)) continue;
    let body = withoutNotes(xml.slice(c.end, chapters[i + 1]?.at ?? bookEnd))
      .replace(/<head\b[\s\S]*?<\/head>/g, ""); // chapter titles added by editors
    // With sections, every section is its own <p> in TEI, which says nothing about printed paragraphs: run them on.
    const sections = /subtype="section"/.test(body);
    body = body
      .replace(/<div\b[^>]*>/g, (tag) => {
        const a = attrs(tag);
        return a.subtype === "section" ? ` [${a.n}] ` : " ";
      })
      .replace(/<\/?p\b[^>]*>/g, sections ? " " : "\n\n")
      .replace(/<[^>]+>/g, "");
    out.set(n, tidy(decode(body)));
  }
  return out;
}

/**
 * H. B. Foster's Cassius Dio at Project Gutenberg, in plain text (`Dio's Rome`): books start at `(_BOOK 38, …`, chapters at
 * `[-1-]`, often in the middle of a paragraph. Dates in the margin, footnote numbers and the contents before each book are
 * the translator's or the publisher's and are dropped.
 */
export function gutenbergDio(txt: string, book: number, from: number, to: number): Chapters {
  const out: Chapters = new Map();
  const text = txt.replace(/\r\n/g, "\n");
  const start = new RegExp(`^\\(_BOOK ${book}, [^\\n]*$`, "m").exec(text);
  if (!start) return out;
  const rest = text.slice(start.index + start[0].length);
  const end = rest.search(/^\s*DIO'S ROMAN HISTORY\s*$|^\(_BOOK \d|^FOOTNOTES|^\[Footnote|^\*\*\* END OF/m);
  const body = end < 0 ? rest : rest.slice(0, end);
  const marks = [...body.matchAll(/\[-(\d+)-\]/g)];
  for (const [i, m] of marks.entries()) {
    const n = Number(m[1]);
    if (n < from || n > to) continue;
    const words = body
      .slice(m.index! + m[0].length, marks[i + 1]?.index ?? body.length)
      .replace(/\[(?:\d+|B\.C\.[^\]]*|_sic_)\]/g, "")
      .replace(/_/g, "");
    out.set(n, tidy(words));
  }
  return out;
}

/** A plain Gutenberg book in numbered paragraphs ("71. On questions of this sort …", Torr): each number is one passage. */
export function gutenbergNumbered(txt: string, from: number, to: number): Chapters {
  const out: Chapters = new Map();
  const text = txt.replace(/\r\n/g, "\n").replace(/^\[Illustration[^\]]*\]$/gm, "");
  const end = text.search(/^[A-Z ]+: PRINTED BY |^Transcriber.s note|^\*\*\* END OF/m); // the printer's line, then Gutenberg's own words
  const body = end < 0 ? text : text.slice(0, end);
  // Numbers come in order, so "35. If the tributary" at a line's start inside a paragraph opens nothing.
  let next = 1;
  const marks = [...body.matchAll(/^(\d+)\. /gm)].filter((m) => Number(m[1]) === next && ++next);
  for (const [i, m] of marks.entries()) {
    const n = Number(m[1]);
    if (n < from || n > to) continue;
    out.set(n, tidy(body.slice(m.index! + m[0].length, marks[i + 1]?.index ?? body.length).replace(/^\s*(?:\*\s+)+\*\s*$/gm, "").replace(/_/g, "")));
  }
  return out;
}

/** The body of a born-digital article, one passage per printed page: running heads, notes and note numbers are set smaller and drop out. */
export function articlePages(pages: Layout[], first: number, size: number, from: number, to: number): Chapters {
  const out: Chapters = new Map();
  for (const [i, page] of pages.entries()) {
    const n = first + i;
    if (n < from || n > to) continue;
    const lines = page.lines.map((l) => l.words.filter((w) => Math.abs(w.size - size) < 0.2).map((w) => w.str).join(" "));
    out.set(n, tidy(lines.filter((l) => l.trim()).join("\n")));
  }
  return out;
}
