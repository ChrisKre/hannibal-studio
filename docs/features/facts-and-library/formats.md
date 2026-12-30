# Facts and library: the exact formats

What this feature is and what holds: [README](README.md). Each entry is one JSON file named after its id. "Checked" says whether `npm run check` enforces a rule. Why the rules are what they are: [evidence](../../evidence.md).

## Documents: `library/`

A whole book, article or edition.

- **Free** (public domain, or a licence that allows passing it on): `library/free/DOC/`, in git. It needs `meta.json` with `author`, `title`, `translator`, `edition`, `licence` and `url`, plus `sha256` of the download where there is one.
- **Private** (under copyright): the folder named by the environment variable `HANNIBAL_LIBRARY`, outside the repository, laid out the same way. Its words never enter git.
- A passage is a plain text file in the document's folder, named after how it is cited: `3.54.txt`, or `p12-15.txt` for pages. Sections inside it are marked `[1]`, `[2]` …
- A free document downloaded from the web records it in `meta.json` under `download`: `url` (pinned to a commit where possible), `sha256`, `format` (`lacuscurtius`, `perseus-tei`, `gutenberg-dio` for Foster's Cassius Dio, `gutenberg-numbered` for a Gutenberg book in numbered paragraphs (Torr), where a passage is a paragraph, or `pdf-article` for a journal article as PDF, where a passage is a printed page, `pdf` gives the first page's number and the size of the body type, and headings and notes in other sizes are dropped), `book` and `chapters`, and for a file that holds several books, `more`: further stretches as `{ "book", "chapters" }` (#107). `unit` (`letter` or `fragment`, Perseus only) says what `chapters` counts where a work has no chapters: Cicero's letters, Appian's fragments. `npm run library -- rebuild` downloads into `data/cache/`, refuses a download whose hash has changed, and writes only the author's or translator's words. Web editors' notes, conversions, headings and page numbers are dropped. Never edit a passage by hand.
- **The owner's books** are registered with `npm run library -- add DOC INFO.json` (needs `HANNIBAL_LIBRARY`; in cloud sessions the project's cloud folder, the library's master copy). `INFO.json` holds what the title and copyright pages say, never what the PDF's own metadata claims: `author`, `title`, `publisher`, `year`, `language`, `kind` (`modern scholarship`, `ancient text in translation`, `thesis`, `popular`) and `licence` are required; `subtitle`, `place`, `edition`, `isbn`, `series` and `editions` (the same text under another title) are optional. `files` lists every file the book came in, relative to the library, each with `printed` ranges (`{ "pdf": [13, 416], "first": 9 }`: PDF page 13 is printed page 9) and a `note`. The command writes `DOC/meta.json` with each file's `sha256`, size, format, PDF pages and pages without text, and lists pages that are the same in two files (splits and duplicates). Files are never changed; text extractions without page breaks are marked as search aids, never cited. It refuses to change an existing registration without `--replace`. It also names the book in `library/private.json` (id, author, title, year: never words), which is committed.
- **Where the private library is not** (GitHub's checks): compared facts whose source is a book named in `library/private.json` are counted in one warning, "not judged here", and their hash, check, verdict and review are not judged there. A verdict or review that exists is then never called missing or lapsed, and `npm run status` says in its first line whether the library was found. `packet` and `script-packet` say what they cannot pack. Where `HANNIBAL_LIBRARY` is set (cloud sessions, the owner's PC, the pre-commit hook there) the full check runs as for any fact. A book named nowhere is still an error.
- `npm run library -- pages DOC` turns the book's cited file (the first PDF in `files` with printed ranges) into one passage per printed page, `p162.txt`, and keeps what the PDF said in `raw/p162.txt`. Cleaning removes running heads, the page number and words split at line ends; note numbers stay, marked `[^35]`; years before "BC" or "AD", days before a month and the end of "32,000" are not taken for notes. Lines of a plan, map, table or caption on a text page are kept out of the passage, in `fig/p162.txt`: told apart from the text column by where pdfjs says each piece of text stands and how large it is set (small type, wide gaps between words, outside the column, or a short line away from the column's lines); `pages.json` lists such pages under `figures`. When a scan's text layer ends a line after every word (Walbank's Commentary, vol. 3), the words on one baseline are joined to lines first. Pages read by text recognition stay whole. Pages without a text layer (maps, plates) are listed, not written. `pages.json` gives each page's quality (the share of its words that the book uses on at least two pages) and lists pages below 0.95 for a look before facts rest on them. A file changed since it was registered is refused.
- `npm run library -- pages DOC --ocr` also reads pages without a text layer (scans, pages printed from a web reader) by text recognition: each page is drawn at 2.5 times its size in points and read by `tesseract.js` with its English model, both pinned. What a browser printed around the page (the address line, "166 von 412 23.12.2025") is removed before cleaning. Such pages carry `"read": "recognition"` and a `confidence` (0-100); `pages.json` names the engine and lists pages below 85 under `low_confidence`. Results are kept per PDF page in `DOC/ocr/` with the file's hash and the engine, so a second run reads nothing again.
- **E-books without printed pages** are cited by chapter and section (#63): `c7.3` is chapter 7, section 3; `c7.0` is a chapter's opening before its first section heading; a part outside the numbered chapters keeps a name of lower-case letters (`intro`, `concl`). The cited file's entry in `INFO.json` names the book's own marks instead of `printed` ranges: `"chapters": { "pdf": [22, 232], "numbers": "roman", "sections": "numerals" }` (chapter numbers `roman` or `arabic` alone on a line, title in capitals below; sections a Roman numeral alone on a line, or a `headings` line in capitals) and `"parts": [{ "name": "intro", "pdf": [17, 21] }]`. `npm run library -- pages DOC` then writes `c7.3.txt` and `raw/c7.3.txt`. Numbers must come in order, so a stray "13" in the text is not taken for a chapter; part title pages ("PART TWO") are left out. Hyphens at line ends stay (in these e-books they are the author's); note numbers are marked `[^35]` only where they follow the chapter's count, so "3,000" and "in 241." are not taken for notes; figure captions leave the text. `passages.json` gives each passage its heading, its PDF pages (a pointer to find it, never cited), its quality, the chapter titles, the captions and the pages left out. The quality line was set for pages: a long section scores lower because its names stand nowhere else.
- `notes` in `meta.json` record what the text itself does not say: emendations, numbering that differs between editions.

## Sources: `content/sources/ID.json`

One passage of one document.

```json
{ "document": "polybius-paton", "passage": "3.54" }
```

## Facts: `content/facts/ID.json`

One claim.

```json
{
  "claim": "Hannibal showed his men the plain of the Po from the top of the pass",
  "kind": "event",
  "sources": [{ "source": "polybius-3-54", "words": "the exact words in the passage" }],
  "status": "compared",
  "compared": { "hash": "…" },
  "disputed_by": [],
  "when": "late Oct or early Nov 218 BC",
  "hook": "Why a viewer would care, as true as the claim"
}
```

| Rule | Checked |
|---|---|
| `kind` is one of `number`, `event`, `date`, `place`, `person`, `disagreement`, `open question` | yes |
| `status` is one of `placeholder`, `from memory`, `imported`, `compared`. Never `checked` | yes |
| `words` must stand in the passage (spacing, case and curly quotes ignored) | yes, for free documents |
| A private document's `words` are not written here. They are kept in the private library, `HANNIBAL_LIBRARY/words/FACT.json` (`{ "fact": "FACT", "words": { "SOURCE": ["…"] } }`), must stand on the page, and are covered by the hash where the library is; `compare` refuses a book fact without them | yes, where the library is |
| `compared` needs every passage's text, `words` from each free source, and `compared.hash` equal to the current hash | yes. The check prints the hash to use |
| `disputed_by` names facts that name this one back | yes |
| `ruling` records the owner's ruling that videos follow this fact over some of its rivals ([#83](https://github.com/ChrisKre/hannibal-studio/issues/83)): `{ "over": ["RIVAL"], "by": "owner", "decision": "decisions.md#HEADING" }`, a heading of the [log](../../decisions/2026-12.md). `over` names rivals from `disputed_by` that do not rule back; `decision` names a heading in [decisions.md](../../decisions.md) that records the owner's ruling. Adding, changing or removing a ruling makes a pull request big, so it waits for the owner | yes |

The hash covers the claim, each source's id and words, and each passage's full text. Change any of them and `compared` lapses, which is an error until the fact is compared again or set back.

## Events: `content/events/ID.json`

Something that happened once, told by the facts of every source that tell it ([decisions](../../decisions.md), 7 December 2026). Facts stay as they are; an event only points at them. Its place and time are claims too, and often weaker ones than its facts.

```json
{
  "title": "Hannibal takes the Allobroges' town",
  "facts": ["town-taken"],
  "who": ["hannibal", "allobroges"],
  "where": { "place": "allobrogian-town", "sure": "stated", "from": ["town-taken"] },
  "there": [{ "who": "hannibal", "from": ["town-taken"] }],
  "when": {
    "clock": { "campaign": "alps", "day": 1, "of": 15, "sure": "reckoned" },
    "date": { "from": "218-10-10", "to": "218-10-30", "sure": "reckoned" },
    "part": "evening",
    "from": ["town-taken", "nine-days-up", "pleiades-setting"]
  },
  "after": ["alps-allobroges-ambush"],
  "before": ["alps-rest-day"],
  "part_of": "alps-crossing",
  "disputed_by": [],
  "topics": ["supply"]
}
```

| Rule | Checked |
|---|---|
| `title`, and `facts`: every source's fact that tells it. An event no fact tells yet is a warning (a skeleton may come first); it cannot be told in a script until one does | yes |
| Every fact named in `facts`, `where.from` and `when.from` exists; `who` and `where.place` name entities, and `where.place` is a `place` | yes |
| `sure` (on `where`, `when.clock` and `when.date`) is `stated` (a source says it), `reckoned` (counted from stated facts) or `guessed` (a historian's reading or ours). `stated` and `reckoned` need `from`: the facts that say it, or that it is counted from. A script says "etwa", "wohl" where it is not `stated` | yes; whether it holds is the verifier's |
| `there` names those of `who` whom the event's own facts put **at `where.place`, at that time**, each with the facts that say so (`from`, all of them facts of this event). It needs `where`. A letter, an envoy or an order given from afar does not count, nor does a people's army where only its general is named. Left out means nobody has judged it yet; `[]` means judged, and no source puts any of them there. The list is complete for named persons: whoever of `who` is missing from it was not seen there by any of its passages. The campaign map with the slider shows commanders by it | yes; whether they stood there is the verifier's |
| `when` has a `clock` (`campaign`, `day` as a number or `[first, last]` from 1, `of`), a `date`, or both. `part` is `dawn`, `morning`, `midday`, `afternoon`, `evening` or `night`, written only where a source says it | yes |
| **Dates are years before Christ**: `"218"`, `"218-10"`, `"218-10-24"` is 218 BC (Julian calendar, as modern books give it). `to` may not come before `from` | yes |
| `after`, `before`, `part_of` and `disputed_by` name other events; `disputed_by` is named back (rival places or times, as for facts) | yes |
| `after` and `before` never go round in a circle, nor `part_of`; an event `after` another may not be dated, or counted on the same campaign clock, wholly before it | yes |
| An event's id is not also a fact's | yes |
| `topics` is a list of words. Which words is open ([#58](https://github.com/ChrisKre/hannibal-studio/issues/58)) | only that it is a list |

### What an event changes

An event may say what it changes about a place or an area of the campaign map (`changes`, #522). Nothing else changes who holds a thing; the state after an event is the beginning with every change up to it, in story order (`src/map/world.ts`).

```json
"changes": [
  { "place": "capua", "holder": "carthage", "facts": ["capua-treaty"] },
  { "place": "saguntum", "besieged": true, "by": "carthage", "facts": ["FACT"] },
  { "area": "lucania", "holder": "carthage", "kind": "allied", "facts": ["livy-peoples-who-went-over"] }
]
```

| Rule | Checked |
|---|---|
| Each change names one `place` (an entity) or one `area` (`data/map/realms/`), once per event, and says at least one of `holder`, `kind` (`ruled`, `allied`: the land of an ally) and `besieged`. What it leaves out stays; a new holder ends a siege | yes |
| `holder` is a key of the realm file's `sides`, or a place that stands for itself (`syracuse`) | yes |
| `by`: who besieges; only with `"besieged": true`, and another side than the holder. Without it the city has no ring | yes |
| `facts`: the facts that say so. They exist | yes; whether they say it is the verifier's |
| A change to what already was is a warning | yes |
| `begins` on a place entity, or on an area, says how it stood before: `{ "holder", "kind", "facts" }`, or `assume` with the reason where no fact says it. An area without `begins` has no holder until an event gives it one | yes |
| An event without a date stands in the story order beside what it follows or belongs to (`after`, `part_of`); by year it changes nothing, so give an event with `changes` a date | no |

### Every fact has an event: `content/unlinked.json`

Built in [#122](https://github.com/ChrisKre/hannibal-studio/issues/122) ([design](../series-story/README.md)). A fact reaches the episodes only through an event, so **every fact is named by an event** (in its `facts`, or in `from` of its place or time), or by an entity (a fact about a place or a person: where it is, what it was called). The Read run links each new fact it writes to the event it tells, or writes a new event; a fact that fits none is listed here with the reason, and the run's digest repeats it.

```json
{
  "backfill": ["carpetani-turn-back"],
  "outside": { "polybius-no-divine-guide": "About how other historians wrote, not about anything that happened" }
}
```

| Rule | Checked |
|---|---|
| A fact no event or entity names, and this file does not list, is a warning: add it to an event, write a new event, or give the reason under `outside` | yes |
| `backfill` lists the facts that had no event when #122 was built (7 December 2026), once. Link each, then take it off; nothing new goes on it | yes: a listed fact that an event or entity names now is a warning |
| `outside` gives each fact that fits no event a reason in words | yes: an empty reason, or a name that is not a fact, is an error |

## Entities: `content/entities/ID.json`

A person, people, place or unit, with one id that events, the map and the army card share.

```json
{
  "kind": "place",
  "name": "the Allobroges' town",
  "names": { "polybius": "the town the enemy had issued from", "livy": "castellum, caput eius regionis" },
  "identified_as": [{ "site": "grenoble", "fact": "hoyos-town-may-be-grenoble", "sure": "guessed", "route": "isere" }],
  "facts": ["allobroges-hold-the-road", { "fact": "hannibal-aged-29", "at": "alps-crossing" }, { "fact": "saguntum-friend-of-rome", "from": "220", "to": "219" }]
}
```

| Rule | Checked |
|---|---|
| `kind` is `person`, `people`, `place` or `unit`; `name` is what the studio calls it; `names` maps a writer to what that writer calls it | yes |
| `facts` are facts about it, each a fact id or `{ "fact", "at": EVENT, "from", "to" }` for the time it holds (age, office, command, allegiance, a count). Between two values the gap is unknown | yes |
| `identified_as` (places only): where it is on today's map. **An identification is a claim**, usually a modern one: it rests on a `fact` (kind `place`) with its passage, and says how sure it is: `certain`, `likely`, `guessed` or `disputed` (with rivals beside it). At most one is `certain`. The map draws a place firmly only when it is `certain`; `route` names the route on which an identification holds | yes |

## Sites: `data/sites/ID.json`

A spot on today's map: map data with provenance, like the heights in [provenance](../../../data/provenance.json), **never cited to an ancient writer**.

```json
{ "name": "Grenoble", "point": [5.724, 45.188], "from": { "gazetteer": "pleiades", "id": "…", "url": "…", "licence": "…" } }
```

Exactly one of `point` (`[lon, lat]` in degrees), `line` or `area` (lists of them); `from` with `gazetteer`, `id` or `url`, and `licence`. Checked. The Map lane writes them from the Pleiades gazetteer with `npm run map -- sites` ([map](../map-and-terrain/formats.md#place-names)); `from.precision` is Pleiades' word on how precise the point is.

## Asking the files: `find`, `timeline`, `uses`

A query index is built from the files on every run, in memory. It is never edited and never committed; agents read through it and write only files, through pull requests. Add `--json` for agents.

| Command | Answers |
|---|---|
| `npm run find -- --place allobrogian-town` | Every event there, with its time, people, order and facts (claim, status, verifier, rivals, what its time is reckoned from); and the place's own facts and identifications |
| `npm run find -- --who allobroges`, `--topic supply` | The same, by person, people or unit, or by topic |
| `npm run timeline -- --campaign alps --day 1-9` | Events in story order, one line each: `after`/`before` first, then date, the whole before its parts, then day. `--campaign` also matches events `part_of` an event of that id |
| `npm run timeline -- --from 218-09 --to 218-12` | Events whose date overlaps the span (years before Christ) |
| `npm run uses -- town-taken` | Which events, entities, script beats and episodes name a fact, so that a change to it can be followed; published episodes first, by the facts they listed at release |

## Queue: `content/queue.json`

What the Read routine reads, in the owner's order ([routines](../../routines.md#read-daily)). The owner writes it, or a pull request he asked for.

```json
{
  "readable": { "goldsworthy-punic-wars-2000": "#26" },
  "entries": [
    { "tier": "now", "document": "polybius-paton", "passages": ["3.49"], "campaign": "hannibal", "video": "2 Alps video", "why": "…" },
    { "tier": "now", "document": "goldsworthy-punic-wars-2000", "passages": "p158-p170", "campaign": "hannibal", "video": "2 Alps video", "why": "…" }
  ]
}
```

| Rule | Checked |
|---|---|
| `readable` names the owner's books whose gate is approved, each with its gate issue. Free documents need none | Names must be registered books |
| Each entry has a `tier` (`now`, `next`, `background`), a `document`, and `passages`: a list of passage names or one range of printed pages, `"p158-p170"` | yes |
| `npm run queue` lists the next passages: `now`, then `next`; `background` entries, then every unread passage of every readable book, only while `now` and `next` have nothing left. A passage missing from the library, or from a book not in `readable`, is listed as blocked with the reason | |

## Reading log: `content/reading/DOC.json`

What the Read routine has read of one document. Only the routine writes it. No words of a book.

```json
{ "document": "goldsworthy-punic-wars-2000",
  "passages": { "p164": { "date": "2026-12-06", "hash": "…", "facts": ["goldsworthy-no-missiles"], "covered": ["town-taken"], "note": "Endnote 39: Polybius 3.50.1-51.13" } } }
```

| Rule | Checked |
|---|---|
| Each passage read has a `date`, the `hash` (sha256) of its text when read, the `facts` written from it and the facts that already `covered` it | Dates and fact ids |
| A passage whose text has changed since (a better text recognition) counts as unread again | A warning, where the text is |

## Checks: `content/checks/ID.json`

Written only by the owner's `npm run sign -- ID`, never by hand or by an assistant.

```json
{ "fact": "ID", "hash": "…", "date": "2026-12-05" }
```

A check whose hash no longer matches has lapsed: a warning, and the fact counts as unchecked.

## Verdicts: `content/verdicts/ID.json`

Written only by `npm run verdict FILE`, from the fact-verifier's report. Never by hand.

```json
{ "fact": "ID", "hash": "…", "verdict": "supported", "reason": "3.53.9 says so.", "by": "fact-verifier", "date": "2026-12-05" }
```

- `npm run packet -- --unverified` (or `-- FACT…`) gives the verifier each fact's claim, hook and the full text of its passages, but not the quoted words. Each passage says whether it is `free` or `private` (`access`).
- **A reason never quotes the owner's books.** Where the private library is, `npm run verdict` refuses, and the check reports as an error, a reason that copies ten or more words in a row (a sentence, not a phrase) from a private passage of its fact. The verifier names the page and paraphrases.
- The hash covers the claim, the quoted words, the passages and the hook. If any changes, the verdict lapses (a warning), and the fact is no longer `verified`.
- `unsupported` is an error until the fact changes. `partly` is a warning.

**Events:** the verifier judges an event's place and time too ([decisions](../../decisions.md), 7 December 2026). `npm run packet -- EVENT` (and `--unverified`, for every event whose facts' passages are all here) gives each event's title, people, place (its name and what each writer calls it), `where`, `when` with how sure each is, who stood `there` (if the event says), and the passages: those that tell it, and those its place and time are said or reckoned from. Not the facts' claims or quoted words. The report holds `{ "event", "hash", "verdict", "reason" }` beside the facts' entries; `npm run verdict` writes `content/verdicts/events/ID.json`. Its hash covers the title, who, where, when, `there`, the place's names, and the hash of every fact the event names, so it lapses when any changes. The same rules on quoting the owner's books hold.
