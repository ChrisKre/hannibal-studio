/**
 * Passages out of editions, and their rebuilding from recorded downloads. The markup imitates the real sites;
 * the words are invented and must never reach library/.
 */
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, test } from "node:test";
import { articlePages, gutenbergDio, gutenbergNumbered, lacusCurtius, perseusTei } from "../src/library/extract.ts";
import { cachePath, rebuild } from "../src/library/fetch.ts";

const made: string[] = [];
afterEach(() => {
  while (made.length) rmSync(made.pop()!, { recursive: true, force: true });
});

const LACUS = `<P CLASS="justify">
<A CLASS="chapter" NAME="7">7</A>
<A CLASS="sec" NAME="7.1">1</A> Fictus marched <A CLASS="conversion"
onMouseOver="return Ebox('9 km',WIDTH,72)" onMouseOut="nd();">•</A>fifty stades along the Invented&#8288;<A CLASS="ref" ID="ref3" HREF="#note3">3</A> river.
<A CLASS="sec" NAME="7.2">2</A> The sheep were
</P><P CLASS="justify"><A ID="p12"><SPAN CLASS="pagenum"> p12 </SPAN></A>cold.</P>
<P CLASS="justify"><A CLASS="chapter" NAME="8">8</A>
<A CLASS="sec" NAME="8.1">1</A> Then came the snow&nbsp;and the end.</P>
<A CLASS="note" ID="note3">3</A> The editor says the book has only "the river".`;

test("LacusCurtius: only the translator's words, with section numbers, and no editor's additions", () => {
  const c = lacusCurtius(LACUS, 7, 8);
  assert.equal(c.get(7), "[1] Fictus marched fifty stades along the Invented river. [2] The sheep were cold.\n");
  assert.equal(c.get(8), "[1] Then came the snow and the end.\n");
  assert.equal(lacusCurtius(LACUS, 8, 8).size, 1);
  // A page that is one chapter, with sections only (as in Strabo).
  const page = `<P><A CLASS="sec" NAME="6.1">1</A> One. <A CLASS="Tsec" NAME="T201a">C201</A><A CLASS="sec" NAME="6.2">2</A> Two.</P><HR>notes`;
  assert.equal(lacusCurtius(page, 6, 6).get(6), "[1] One. [2] Two.\n");
});

const TEI = `<text><body>
<div n="2" subtype="book" type="textpart"><div n="1" subtype="chapter" type="textpart"><p>Not this book.</p></div></div>
<div type="textpart" subtype="book" n="3">
 <div n="7" type="textpart" subtype="chapter"><head>A title an editor added</head>
  <div type="textpart" subtype="section" n="1"><p>Fictus marched<note>A translator's <note>marginal</note> aside.</note> on.</p></div>
  <div subtype="section" n="2" type="textpart"><p>The sheep
  were cold.</p></div>
 </div>
 <div type="textpart" subtype="chapter" n="8"><p>No sections here.</p><p>A second paragraph<pb n="5"/>, cut by a page.</p></div>
</div></body></text>`;

test("Perseus TEI: book, chapter and section in any attribute order; notes and editors' titles dropped", () => {
  const c = perseusTei(TEI, 3, 7, 8);
  assert.equal(c.get(7), "[1] Fictus marched on. [2] The sheep were cold.\n");
  assert.equal(c.get(8), "No sections here.\n\nA second paragraph, cut by a page.\n");
  assert.equal(perseusTei(TEI, 4, 1, 9).size, 0);
});

test("Perseus TEI: book 0 reads a work without books, and is refused where the file has books", () => {
  const flat = `<text><body><div type="translation">
 <div n="2" type="textpart" subtype="chapter"><div type="textpart" subtype="section" n="5"><p>Fictus sailed.</p></div><div type="textpart" subtype="section" n="6"><p>He landed.</p></div></div>
 <div n="3" type="textpart" subtype="chapter"><div type="textpart" subtype="section" n="7"><p>Nothing else.</p></div></div>
</div></body></text>`;
  const c = perseusTei(flat, 0, 2, 3);
  assert.equal(c.get(2), "[5] Fictus sailed. [6] He landed.\n");
  assert.equal(c.get(3), "[7] Nothing else.\n");
  assert.equal(perseusTei(TEI, 0, 7, 8).size, 0);
});

test("Perseus TEI: letters, with the book in the number or above it, and fragments in Roman numerals", () => {
  const div = (subtype: string, n: string, body: string): string => `<div type="textpart" subtype="${subtype}" n="${n}">${body}</div>`;
  const joined = div("letter", "7_5", "<p>To Fictus.</p>") + div("letter", "2_5", "<p>Another book.</p>") + div("letter", "7_6", "<p>Again.</p>") + div("letter", "7_7a", "<p>A half.</p>");
  const c = perseusTei(joined, 7, 5, 7, "letter");
  assert.deepEqual([...c], [[5, "To Fictus.\n"], [6, "Again.\n"]]);
  const nested = div("book", "2", div("letter", "5", "<p>Another book.</p>")) + div("book", "7", div("letter", "5", div("section", "1", "<p>Salve.</p>")));
  assert.deepEqual([...perseusTei(nested, 7, 1, 9, "letter")], [[5, "[1] Salve.\n"]]);
  const fragments = div("fragment", "IX", "<p>Nine.</p>") + div("fragment", "XVIII", "<p>Eighteen.</p>") + div("fragment", "XXI", "<p>More.</p>");
  assert.deepEqual([...perseusTei(fragments, 0, 9, 18, "fragment")], [[9, "Nine.\n"], [18, "Eighteen.\n"]]);
  assert.equal(perseusTei(fragments, 0, 9, 18).size, 0);
});

test("Gutenberg's Dio: chapters by book, without dates, footnote numbers and the contents before the next book", () => {
  const txt = "(_BOOK 38, X_.)\r\n\r\n[B.C. 59 (_a.u._ 695)]\r\n\r\n[-1-] Fictus[29] went\r\nhome. [-2-]He _slept_.\r\n\r\nDIO'S ROMAN HISTORY\r\n\r\n39\r\n\r\nHow it goes on (chapters 1-2).\r\n\r\n(_BOOK 39, X_.)\r\n\r\n[-1-] He woke.\r\n\r\n*** END OF THE EBOOK";
  assert.deepEqual([...gutenbergDio(txt, 38, 1, 9)], [[1, "Fictus went home.\n"], [2, "He slept.\n"]]);
  assert.deepEqual([...gutenbergDio(txt, 39, 1, 9)], [[1, "He woke.\n"]]);
  assert.equal(gutenbergDio(txt, 40, 1, 9).size, 0);
});

test("a numbered Gutenberg book: one passage per number in order, without the printer and Gutenberg's words", () => {
  const txt = "*** START OF\r\n\r\n1. Fictus _went_\r\nhome in\r\n7. The rest.\r\n\r\n   *   *   *\r\n\r\n2. He slept: see\r\n1. above.\r\n\r\n[Illustration]\r\n\r\nCAMBRIDGE: PRINTED BY NOBODY\r\n\r\n3. No.\r\n";
  assert.deepEqual([...gutenbergNumbered(txt, 1, 9)], [[1, "Fictus went home in 7. The rest.\n"], [2, "He slept: see 1. above.\n"]]);
});

test("a PDF article: printed pages, only the body's type, words across a note number kept in order", () => {
  const w = (str: string, size: number) => ({ str, size, x0: 0, x1: 1, y: 1 });
  const page = (...lines: ReturnType<typeof w>[][]) => ({ width: 1, height: 1, lines: lines.map((words) => ({ text: "", words })) });
  const pages = [page([w("Head 151", 9)], [w("Fictus went", 10.3), w("3", 6), w("home and", 10.3)], [w("slept.", 10.3)], [w("3 A note.", 7.5)]), page([w("Next.", 10.3)])];
  assert.deepEqual([...articlePages(pages, 151, 10.3, 151, 151)], [[151, "Fictus went home and slept.\n"]]);
});

test("a free document is rebuilt from its recorded download, and a changed download is refused", async () => {
  const root = mkdtempSync(join(tmpdir(), "hannibal-lib-"));
  made.push(root);
  const url = "https://example.invalid/fictus.xml";
  const put = (p: string, s: string) => {
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, s);
  };
  put(cachePath(root, url), TEI);
  const meta = (sha256?: string) =>
    put(join(root, "library/free/fictus/meta.json"), JSON.stringify({ download: { url, sha256, format: "perseus-tei", book: 3, chapters: [7, 8] } }));
  meta();
  put(join(root, "library/free/fictus/3.99.txt"), "left over");
  const said = await rebuild(root, "fictus", { offline: true });
  assert.match(said, /2 passages, 3.7–3.8\n {2}record in meta.json: "sha256": "[0-9a-f]{64}"/);
  assert.equal(readFileSync(join(root, "library/free/fictus/3.7.txt"), "utf8"), "[1] Fictus marched on. [2] The sheep were cold.\n");
  assert.throws(() => readFileSync(join(root, "library/free/fictus/3.99.txt")), /ENOENT/);
  const hash = said.match(/"sha256": "(\w+)"/)![1]!;
  meta(hash);
  assert.match(await rebuild(root, "fictus", { offline: true }), /^fictus: 2 passages/);
  put(cachePath(root, url), TEI.replace("cold", "warm"));
  await assert.rejects(rebuild(root, "fictus", { offline: true }), /the download has changed since it was recorded/);
  meta(undefined);
  put(join(root, "library/free/fictus/meta.json"), JSON.stringify({ download: { url, format: "perseus-tei", book: 3, chapters: [7, 9] } }));
  await assert.rejects(rebuild(root, "fictus", { offline: true }), /chapters 9 were not found/);
});

test("a download may name more books and ranges; every one must be found", async () => {
  const root = mkdtempSync(join(tmpdir(), "hannibal-lib-"));
  made.push(root);
  const url = "https://example.invalid/fictus-more.xml";
  mkdirSync(dirname(cachePath(root, url)), { recursive: true });
  writeFileSync(cachePath(root, url), TEI);
  const meta = (more: unknown) => {
    mkdirSync(join(root, "library/free/fictus"), { recursive: true });
    writeFileSync(join(root, "library/free/fictus/meta.json"), JSON.stringify({ download: { url, format: "perseus-tei", book: 3, chapters: [8, 8], more } }));
  };
  meta([{ book: 2, chapters: [1, 1] }]);
  assert.match(await rebuild(root, "fictus", { offline: true }), /^fictus: 2 passages, 3.8–3.8, 2.1–2.1\n/);
  assert.equal(readFileSync(join(root, "library/free/fictus/2.1.txt"), "utf8"), "Not this book.\n");
  assert.equal(readFileSync(join(root, "library/free/fictus/3.8.txt"), "utf8"), "No sections here.\n\nA second paragraph, cut by a page.\n");
  meta([{ book: 2, chapters: [1, 2] }]);
  await assert.rejects(rebuild(root, "fictus", { offline: true }), /chapters 2.2 were not found/);
});
