# Design topic: bringing the owner's books in, and labels on facts

**Status: decided on 6 December 2026** (see [decisions.md](../decisions.md), #49). The process sections below are the starting design for the Library stories, not rules; the decisions are. This page holds the survey of the owner's first books, a first proposal for how books become passages, and the questions the owner has raised about fact labels and web sources. It becomes a decision in [decisions.md](../decisions.md) only when the owner says so. Tracked by the discussion issue [#49](https://github.com/ChrisKre/hannibal-studio/issues/49). Related: [fact-sources-and-enrichment](fact-sources-and-enrichment.md) (#46) decides *which* sources count; this page is about *how* they come in and are found.

**Until then nothing changes:** [evidence.md](../evidence.md) and [content.md](../content.md) apply as they are. The Library stories #22-#25 stay as written; this page may change their criteria once decided.

## The owner's books (survey, 6 December 2026)

Seven files on disk make four books and one thesis. All are modern scholarship in English and under copyright; none is an ancient text in translation (those come free: Polybius, Livy, Strabo are already in `library/free/`).

| Book | Edition | Files | Text | Pages cited by |
|---|---|---|---|---|
| Adrian Goldsworthy, *The Punic Wars* | Cassell, London 2000. ISBN 0-304-35284-5 | One PDF of 424 pages (a scan with a recognised text layer), plus four parts that are exact page splits of it (1-28, 29-40, 147-165, 166-424) and two text extractions (1-146, 41-146) | Recognised text, good: a few errors (`Funic` 4 times against 630 `Punic`, `gn atest`), note numbers run into the text, words split at line ends, running heads | Printed page = PDF page − 4 in the body (checked on pages 46, 162, 200) |
| Adrian Goldsworthy, *The Fall of Carthage: The Punic Wars 265-146 BC* | Cassell Military Paperbacks 2003. ISBN 0-304-36642-0. "First published … in 2000 as *The Punic Wars*" | One PDF of 412 pages, printed from a web page viewer (browser header and footer on each page) | **No text layer.** Images at about 180 dpi, clean and readable: needs text recognition | **Same text and same page numbers as the 2000 edition** (checked: the Gerunium passage is on page 200 in both) |
| Adrian Goldsworthy, *Roman Warfare* | Cassell History of Warfare, London 2000 | One PDF of 225 pages (a scan with a recognised text layer) | Recognised text, good; maps and pictures on 34 pages without text | Printed page = PDF page (checked on 50, 150) |
| Dexter Hoyos, *Hannibal's Dynasty: Power and politics in the western Mediterranean, 247-183 BC* | Routledge, London and New York 2003; the Taylor & Francis e-Library edition. Print ISBN 0-415-29911-X, e-book ISBN 0-203-41782-8 | PDF parts 1-61 and 62-111; pages 112-335 **only as a text extraction**; one text extraction of the whole | Born-digital, clean | E-library page numbers, which may differ from the print edition: to be checked |
| Dexter Hoyos, *Mastering the West: Rome and Carthage at War* | Oxford University Press 2015, series Ancient Warfare and Civilization. ISBN 978-0-19-986010-4, eISBN 978-0-19-939174-5 | PDF parts 1-79, 80-165, 166-247, made from the e-book; one text extraction of the whole | Born-digital, clean; 20 pages of maps and figures | **No printed page numbers**: the PDF's pages are not the book's. Chapter and PDF page, or the print edition's pages if the owner has it |
| Amish B. Smith, *The War That Made Rome An Empire: The Second Punic War and Its Enduring Social Impact* | MA thesis, University of Idaho, December 2023 | Only a text extraction | Clean | Pages are lost in the extraction; the PDF is needed |

What the survey shows:

- **A book is not a file.** One book arrives as a whole PDF, as page splits, as a second edition under another title and as text extractions, all overlapping. The page splits are byte-for-byte the same text as the whole; they add nothing once the whole is there.
- **The text extractions cannot be cited.** They lost the page breaks, so no sentence in them has a page. They are useful for quick searching only; the passages must come from the PDFs.
- **Two copies of one book help.** *The Fall of Carthage* has the same pages as *The Punic Wars*: one copy's recognised text can be proofread against the other's images, which is what gate G6 asks ("about 10 pages compared with their images").
- **Endnotes are the most valuable part.** Goldsworthy and Hoyos name the ancient passage behind each claim in their notes (pages 369-391 in Goldsworthy). [evidence.md](../evidence.md#sources-and-documents) asks that a modern historian's claim name the ancient writer it rests on: the notes give exactly that link.
- **E-books have no pages of their own.** *Mastering the West* must be cited by chapter, or by the print edition.
- **The PDF metadata is unreliable.** One title field holds a web address and one author field holds the name of whoever printed it. Book details come from the title and copyright pages, not from the file.

## A first proposal for the process

For discussion; nothing built. Everything below happens in the private library (`HANNIBAL_LIBRARY`), never in git.

1. **Drop.** Any file goes into `inbox/` unchanged: whole PDFs, parts, scans, photos, Word, text. Nothing is renamed or edited.
2. **Register** (story #22). `npm run library -- add` asks for, or reads from the title and copyright pages, the book's details and writes `books/ID/meta.json`: author, title, subtitle, publisher, place, year, edition, ISBNs, series, language, kind (ancient text in translation, modern scholarship, thesis, popular), licence, and an `editions` list where one text appeared under two titles. Each file gets an entry: its name, `sha256`, PDF pages, which printed pages it covers, how it got its text (born-digital, recognised, none) and a note on quality. The original files are kept, hashed, and never changed.
3. **Assemble.** A book's pages are taken from its files in an order the owner can see: the best witness for each printed page (born-digital before recognised, recognised before none). Page splits and duplicates are found by comparing text page by page and are listed, not deleted.
4. **Extract** (stories #24, #25). Per printed page: the raw text as read, and a clean text with running heads, page numbers and line-end splits removed and note numbers marked. Recognition with tesseract.js for pages without text, as #25 planned.
5. **Score.** Each page gets a quality figure (share of known words, recognition confidence). Pages below the line are listed. The owner compares about ten pages with their images before research uses the book (G6).
6. **Passages.** A page is a passage, `p162.txt`, as [content.md](../content.md#documents-library) already allows. Endnotes become passages of their own (`n5-35.txt` for chapter 5, note 35) and each note number in a page points to its note. Where a note names an ancient passage ("Polybius 3.54"), the link is recorded so Research can go to the free text.
7. **Search.** A local full-text index over all passages, free and private: `npm run library -- search "Gerunium"` gives document, page and the line.

Open points in the process:

- **Tools in TypeScript.** Reading PDF text layers needs a PDF reader (`pdfjs-dist` is the candidate); recognition needs `tesseract.js`. Both are packages, and the studio has none today. The survey above used the system's `pdftotext`, which is not part of the studio.
- **E-book pages.** Cite *Mastering the West* by chapter and PDF page with a note that the pages are the e-book's, or ask the owner for the print pages.
- **The thesis.** Is it published open access by its university? Then it can live in `library/free/` like the ancient texts. Its PDF is needed either way.

## Where the books live

**Decided by the owner on 6 December 2026: A and B combined** — the project's cloud folder, plus a copy on the PC. Recorded in [decisions.md](../decisions.md). The table stays as the reasoning.

| Option | Who can read them | Against |
|---|---|---|
| **A. The owner's PC only** (`HANNIBAL_LIBRARY`), as decided on 6 December | Sessions on the PC (Remote Control) | Cloud threads cannot read the books; research on them waits for the PC |
| **B. The project's shared folder in the cloud** (where the owner has now uploaded them), used as `HANNIBAL_LIBRARY` by cloud sessions | Every thread in this project; not GitHub, not CI | The books live on a cloud service, not only on the PC; the folder is a network drive, slow for many small files |
| **C. A second private GitHub repository** | Whoever has the repository | Full copyrighted texts in git history, which cannot be cleaned; ruled out by [content.md](../content.md#documents-library) ("its words never enter git") |

A and B can be combined: originals and extracted pages in the cloud folder, a copy on the PC for offline work. In every option, GitHub holds only the book's details and page numbers (`content/sources/`), and CI reports a private source as "comparable only where the library is" (story #18).

## Labels on facts

Today every fact has a `kind`: `number`, `event`, `date`, `place`, `person`, `disagreement`, `open question`. That says *what sort of statement* it is. The owner's question is about *what it is about*: weather, troops, supply, terrain. That is a second, separate axis.

| Question | Options to weigh | First suggestion (not decided) |
|---|---|---|
| Do facts need topic labels? | No, full-text search is enough · yes, a short fixed list · free tags | A fixed list in one file, which the check enforces; a label is added only when a video needs it. Free tags drift ("troops", "army", "soldiers") |
| Which labels? | Start list: `weather` (season, snow, cold), `terrain` (passes, rivers, roads), `army` (sizes, units, losses), `elephants`, `cavalry`, `supply` (food, forage, pack animals), `peoples` (tribes, allies), `command` (decisions, speeches), `politics`, `navy` | Start with what the Alps video asks for and grow from there |
| Also people, peoples and places? | As labels · as their own fields (`who`, `where`), linked to the map's places | Fields, because the map and the army card need them as data, not as words |
| Structured numbers for troops? | Only in the claim · also a field such as `{ "count": 20000, "of": "infantry", "side": "carthage" }` | A field, when the army card needs it (step 2) |
| Labels on book passages too? | Only facts carry labels · passages labelled by an agent while reading | Only facts. Passages are found by full-text search; a label on a passage is a guess about a page nobody has read yet |
| Who sets labels, who checks them? | The researcher who writes the fact · the fact-verifier too | The researcher. The check only enforces the list; the verifier judges the claim, not the label |
| How does one search? | `npm run find -- --label weather --where alps --when 218` · a filter in the preview page | The command first, the studio app later |

## Web pages and other sources

[evidence.md](../evidence.md#sources-and-documents) already says that modern historians are sources that judge but are not witnesses, and that a popular book or page is a hint and never the only support. For web pages that leaves:

| Question | First suggestion (not decided) |
|---|---|
| How is a page kept? | Like a free download: the address, the date read, a saved copy with its `sha256` (and an archive link), author and site in `meta.json`. A page changes or vanishes; the saved copy is what the fact cites |
| Free or private? | Free (`library/free/`) when its licence allows passing it on (old translations on LacusCurtius or Perseus, CC-licensed texts); otherwise private, like a book |
| What may a web page support? | Ancient texts and scholarly articles as today's documents; encyclopedias, blogs and videos as leads only: they point to the ancient passage, which is then cited |
| Images, maps, reconstructions | Out of scope until a video needs them; their licences differ from the text's |

## Images and maps

Raised by the owner on 6 December 2026, with two modern maps of 218 BC (a reference-style map "Rome and Carthage at the Beginning of the Second Punic War" and a World History Encyclopedia map of the whole war). The use case: the borders of each side, such as Rome in red.

**What a modern map is.** A historian's or illustrator's reading, not a witness. Both maps say so themselves ("shown approximately", "route debated"). No ancient writer draws a border; Polybius and Livy name places that belonged to, were allied with or went over to a side. So a map gives two things: **leads** (Sardinia is Roman in 218, so find the passage that says so) and **a drawn reading of the ground** (where a line runs), which is interpretation in the sense of [#46](fact-sources-and-enrichment.md), never a fact by itself.

**A first test (6 December, scratch code, not the studio).** On the first map: colour picking found the red and the purple areas (with the legend boxes, which a real run masks out); ten cities with known positions fitted the map to longitude and latitude, and leaving each city out in turn put it back within 17-41 km. The fitting points were picked by hand; the map's own grid lines would do better. The two maps disagree already: the first colours all of North Africa down to the desert as Carthaginian, the second a coastal band, with Numidia as a kingdom of its own. Each disagreement is exactly what a video must either show as uncertain or settle from the texts.

**A process, for discussion.**

1. An image is a document like a book: `meta.json` with author, publisher or site, date, licence, address and `sha256`; kind (modern map, battle plan, photo of a find, reconstruction, old atlas).
2. Fit it to the earth: control points (grid lines, or places whose position the studio already knows), a fitted transform, and the error left over, measured on points left out of the fit.
3. Read it: colour areas into outlines (legend colours as keys, hatching closed up, labels filled in), symbols and labels into points with names. Lettering by text recognition or by an AI model reading the image; every name read is checked against the places list.
4. Cite a region: a passage of an image is a box on it (`{ "document": "…", "region": [x, y, w, h] }`) with what was read there. The fact-verifier can be given the cropped image beside the text (its Read tool shows images).
5. Never let the map's coast or rivers in: outlines are clipped to the studio's own coast and rivers from the heights. We always draw our own map; their images never appear in a video.
6. Compare readings: where several maps agree, the line is drawn firmly; where they differ, the difference is the uncertainty, shown softly.

**Other images with facts in them.**

| Kind | What it can give | Weight |
|---|---|---|
| Maps and battle plans in the owner's books (e.g. *Mastering the West*, map 9, Trasimene) | Positions, deployments, phases, routes | The historian's reading; the notes name the ancient passages |
| Old atlases (19th-century, public domain) | Borders, ancient names, peoples' areas | Older scholarship; free to keep |
| Coins (Barcid silver from Spain, with elephants and heads) | What an elephant or a war elephant looked like; dates | Archaeological evidence, with a museum's record |
| Finds and site plans (weapons, armour, Carthage's harbours, camps) | How troops and towns looked, sizes | Evidence, with an excavation report |
| Photos and satellite images of passes and battlefields | The ground today, snow, slopes | The ground, not the past; heights the studio already has |
| Tables and charts in books (army sizes, chronologies) | Numbers in a form scripts need | As the book |
| Paintings and reconstructions (Turner, modern illustrators) | How later people imagined it | None as evidence; useful for the look |

**Open points.** Licences differ per image and must be recorded before anything is read; an AI model reading a map needs the same independent check as any fact; the studio has no image reading in TypeScript yet (PNG decoding can use `node:zlib`, as the GeoTIFF reader does; JPEG needs a package).

## Images inside books

Raised by the owner on 6 December 2026: the books hold maps, plans and pictures too.

1. **Find them.** The book's own list of maps and figures (Goldsworthy has one in the front matter; Hoyos numbers "MAP 9", "FIGURE 8.1") gives the inventory with pages. Pages with little text and a large picture are flagged as well, so nothing unlisted is missed.
2. **Take them out.** From born-digital PDFs the embedded image is taken as it is; from scans the page is rendered at full resolution and the figure cropped. The caption is read from the text layer (or by recognition) and kept with it.
3. **Cite them like a page.** A figure is a passage of the book: `fig-map9` with its page, caption and crop. The book's `meta.json` covers author and licence; nothing new to register.
4. **Read them** as in "Images and maps" above: fitted to the earth if it is a map, colours and symbols read, compared with other maps.
5. **Weight.** A book's map is the historian's own reading, and the text and notes around it often say what it rests on ("after Polybius 3.56"). That makes it a better lead than a web map, but still a reading: the fact rests on the ancient passage the book names.

## Web pages around images

Raised by the owner on 6 December 2026, with four map links and a page that shows maps among its text (a miniatures maker's blog on the Punic Wars).

**What such a page holds:** the image, its caption, alt text and credit, a link to where the image came from, and the page's own text with claims. The blog page credits one of its maps to the Department of History, United States Military Academy, by way of Wikimedia Commons.

**A process, for discussion.**

1. **Keep the page.** A saved copy with address, date read and `sha256`, like any web document; author and date if the page gives them.
2. **Take each image with its context:** caption, alt text, credit, and the link to its origin.
3. **Go to the origin.** A reseller or blog copy is replaced by the original (Commons, the atlas, the museum), which usually states author, date and licence. The original is what gets registered and read.
4. **The page's text gives leads, not facts.** Each claim is a pointer to the ancient passage that would support it. Example from the blog (as read by the page tool on 6 December, to be checked against the saved copy): Hannibal reaches Italy with a single elephant. Polybius (3.74) says that all the elephants but one died after the Trebia, in the winter of 218/217, and Livy (22.2) has Hannibal riding the one survivor through the marshes in spring 217. The blog seems to fold two moments into one, which is exactly why a popular page is never the support.
5. **Licences.** Recorded per image before anything is read. The World History Encyclopedia map (by Simeon Netchev, 31 May 2022) states no licence on its page; Commons files carry theirs. We read and compare; we never show their images.

**Access from the cloud (tested 6 December).** Direct downloads from these hosts (Wikimedia, worldhistory.org, the shop CDNs, the university's PDF server) are refused by the cloud environment's network rules. The page-reading tool can read text pages (it read the blog and the World History Encyclopedia image page) but not images or PDFs. Until the network rules allow those hosts, the owner downloads images and PDFs and drops them into the library's `inbox/`.

## Answers so far (6 December 2026)

- **Print pages:** cite by printed page where the print edition is known; otherwise by chapter and section, never by the PDF's own page number.
- **The thesis** is published by the University of Idaho library (Amish Smith, MA in History, December 2023), labelled "In Copyright – Educational Use Permitted" (rightsstatements.org InC-EDU). So it belongs in the private library, not `library/free/`. Its PDF is at the library's ETD server (`objects.lib.uidaho.edu/etd/pdf/Smith_idaho_0089N_12746.pdf`); the owner downloads it, because the cloud cannot.

## Findings from the first runs (6 December 2026)

All five books registered with `library add`; passages written with `library pages` where the book allows. In the cloud library (`/mnt/project-files/library`).

| Book | Registered | Passages | What it showed |
|---|---|---|---|
| *The Punic Wars* (2000) | 7 files, splits found | 395 (printed 9-412) | Clean body text. Maps inside text pages are read as text: printed page 201 starts with the Cannae plan's labels ("SERVUJUS GEMINUS", "LS3"). En dashes come out as hyphens |
| *Roman Warfare* (2000) | 1 file | 186 (printed 10-224), 29 pages without text | Battle plans, tables and captions sit among the text and are read into it (p100: the Pharsalus plan's unit labels; p196: a table of provinces); a note mark was even set inside a plan. Drop capitals split words ("I N 418"). A misread running head ("ROMA WARFARE") stays. Quality median 0.954, so 77 pages fall below 0.95: the line has to differ per book, or the measure has to ignore plan and table text |
| *The Fall of Carthage* (2003) | 1 file, images only | 402 by text recognition (#25), printed 4-412 | See "Text recognition" below |
| *Hannibal's Dynasty* (2003) | 2 PDF parts (1-111) and 2 text extractions | none | No printed page numbers anywhere: neither on the pages nor as PDF page labels. Pages 112-335 exist only as text without page breaks. Needs passages by chapter and section, and the PDF of 112-335 |
| *Mastering the West* (2015) | 3 PDF parts, 1 text extraction | none | The same: an e-book without printed pages. Chapters are marked by a number alone on a page ("7", "8"), maps as "MAP 9", figures as "FIGURE A.2" |

What follows from them, as stories to write:

1. **Plans, maps and tables apart from the text.** Built in #62 for text layers (`fig/p<printed>.txt`); recognised pages not yet. On text pages, lines that belong to a figure (short, scattered, small type, or below a "MAP"/"FIGURE" caption) go into their own file per page, not into the passage. pdfjs gives each piece of text its position and size, which is enough to tell them apart. Without this, a fact can quote a map label as if the author had written it.
2. **Passages by chapter and section for e-books**, as decided: `c7.3` for chapter 7, section 3, with the PDF page kept as a pointer only.
3. **A quality line per book**, or a measure that leaves plan and table text out.
4. Owner: the PDF of *Hannibal's Dynasty* pages 112-335, added to the project's files rather than attached in chat.

## Text recognition on *The Fall of Carthage* (#25, 6 December 2026)

`library pages goldsworthy-fall-of-carthage-2003 --ocr`: tesseract.js 7.0.0 with the English model (4.0.0 best_int), pages drawn at about 300 dpi. 412 PDF pages, 402 passages, 10 pages without text (cover, plates, maps). About 12 minutes in the cloud with 4 readers (1.7 s a page); a second run takes seconds, from the cache.

Measured against the text layer of *The Punic Wars*, which has the same printed pages: the words of each page compared in order.

| | Words that differ |
|---|---|
| Body pages (9-392), median page | 1.5 % |
| Body pages, 9 in 10 pages below | 5.0 % |
| All 395 pages, all words | 5.9 % (the index, 393-412, is read column by column in another order) |

The difference is two misreadings, not one: where one side holds a word the books use elsewhere and the other does not, recognition is wrong about three times as often (546) as the old text layer (166: "frequentiy", "apparendy", "kiiled"). So the old layer is the better text, and recognition is a second witness that finds its errors.

What went wrong, and what was done:

- **The browser's print**: each page carries "Firefox" and the reader's web address at the top and "166 von 412 23.12.2025, 22:54" at the bottom. Removed before cleaning, also when "von 412" is misread.
- **The gutter's shadow** is read as marks beside the text ("|", "[", "i", "f", "il") on most pages. Words are kept with their place on the page; short words outside the text column are dropped. This took the median page from 4.5 % to 1.6 %.
- **"e" read as "c"** ("arca", "socicties", "cither") at the scans' own 180 dpi. Drawn at 300 dpi, most went; some remain ("casily", "areca").
- **Note numbers** are small and often lost or misread ("4!" for 41, "#2" for 42). Endnote links (#55) should use the text layer where there is one.
- **Pages to look at**: 33 pages fall below a confidence of 85, among them the worst-measured pages (238, 280: maps and plans read as text). Both books share the problem of plans read as text (#62).

## Open questions for the owner

1. ~~Where do the books live?~~ Decided: the cloud folder plus a PC copy.
2. ~~Packages?~~ Decided: yes, `pdfjs-dist` and `tesseract.js` ([decisions](../decisions.md)).
3. ~~Topic labels?~~ Decided: yes, a fixed list, with `who` and `where` as fields ([decisions](../decisions.md)).
4. ~~Print pages?~~ Decided: printed page where known, else chapter and section.
5. ~~The thesis?~~ In copyright, educational use permitted: private library. PDF still to come.
6. ~~Images first?~~ Decided: later, after G6 on *The Punic Wars*.
7. ~~Which book first?~~ Decided: *The Punic Wars* (good text layer, printed pages known, a second copy to proofread against, and the march over the Alps on printed pages 162-167, at the end of chapter 6 "Causes of the Second Punic War", 143-166, and the start of chapter 7 "Invasion").

## How to work on it

Add findings here as work produces them. When the owner answers a question, a row goes into [decisions.md](../decisions.md) with a link to the discussion issue, the Library stories are updated, and the question leaves this page.
