# Content formats

What exists now, and what `npm run check` enforces. Each entry is one JSON file named after its id. Formats grow only when a video needs more. [evidence.md](evidence.md) says why the rules are what they are.

## Documents: `library/`

A whole book, article or edition.

- **Free** (public domain, or a licence that allows passing it on): `library/free/DOC/`, in git. It needs `meta.json` with `author`, `title`, `translator`, `edition`, `licence` and `url`, plus `sha256` of the download where there is one.
- **Private** (under copyright): the folder named by the environment variable `HANNIBAL_LIBRARY`, outside the repository, laid out the same way. Its words never enter git.
- A passage is a plain text file in the document's folder, named after how it is cited: `3.54.txt`, or `p12-15.txt` for pages. Sections inside it are marked `[1]`, `[2]` …
- A free document downloaded from the web records it in `meta.json` under `download`: `url` (pinned to a commit where possible), `sha256`, `format` (`lacuscurtius` or `perseus-tei`), `book` and `chapters`, and for a Perseus file that holds every book, `more`: further stretches as `{ "book", "chapters" }` (#107). `npm run library -- rebuild` downloads into `data/cache/`, refuses a download whose hash has changed, and writes only the author's or translator's words. Web editors' notes, conversions, headings and page numbers are dropped. Never edit a passage by hand.
- **The owner's books** are registered with `npm run library -- add DOC INFO.json` (needs `HANNIBAL_LIBRARY`; in cloud sessions the project's cloud folder, the library's master copy). `INFO.json` holds what the title and copyright pages say, never what the PDF's own metadata claims: `author`, `title`, `publisher`, `year`, `language`, `kind` (`modern scholarship`, `ancient text in translation`, `thesis`, `popular`) and `licence` are required; `subtitle`, `place`, `edition`, `isbn`, `series` and `editions` (the same text under another title) are optional. `files` lists every file the book came in, relative to the library, each with `printed` ranges (`{ "pdf": [13, 416], "first": 9 }`: PDF page 13 is printed page 9) and a `note`. The command writes `DOC/meta.json` with each file's `sha256`, size, format, PDF pages and pages without text, and lists pages that are the same in two files (splits and duplicates). Files are never changed; text extractions without page breaks are marked as search aids, never cited. It refuses to change an existing registration without `--replace`. It also names the book in `library/private.json` (id, author, title, year: never words), which is committed.
- **Where the private library is not** (GitHub's checks): a compared fact whose source is a book named in `library/private.json` is reported as "comparable only where the private library is", a warning, and its hash, check, verdict and review are not judged there. Where `HANNIBAL_LIBRARY` is set (cloud sessions, the owner's PC, the pre-commit hook there) the full check runs as for any fact. A book named nowhere is still an error.
- `npm run library -- pages DOC` turns the book's cited file (the first PDF in `files` with printed ranges) into one passage per printed page, `p162.txt`, and keeps what the PDF said in `raw/p162.txt`. Cleaning removes running heads, the page number and words split at line ends; note numbers stay, marked `[^35]`. Lines of a plan, map, table or caption on a text page are kept out of the passage, in `fig/p162.txt`: told apart from the text column by where pdfjs says each piece of text stands and how large it is set (small type, wide gaps between words, outside the column, or a short line away from the column's lines); `pages.json` lists such pages under `figures`. Pages read by text recognition stay whole. Pages without a text layer (maps, plates) are listed, not written. `pages.json` gives each page's quality (the share of its words that the book uses on at least two pages) and lists pages below 0.95 for a look before facts rest on them. A file changed since it was registered is refused.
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
| `ruling` records the owner's ruling that videos follow this fact over some of its rivals ([#83](https://github.com/ChrisKre/hannibal-studio/issues/83)): `{ "over": ["RIVAL"], "by": "owner", "decision": "decisions.md#HEADING" }`. `over` names rivals from `disputed_by` that do not rule back; `decision` names a heading in [decisions.md](decisions.md) that records the owner's ruling. Adding, changing or removing a ruling makes a pull request big, so it waits for the owner | yes |

The hash covers the claim, each source's id and words, and each passage's full text. Change any of them and `compared` lapses, which is an error until the fact is compared again or set back.

## Events: `content/events/ID.json`

Something that happened once, told by the facts of every source that tell it ([decisions](decisions.md), 7 December 2026; [design](design/fact-context.md)). Facts stay as they are; an event only points at them. Its place and time are claims too, and often weaker ones than its facts.

```json
{
  "title": "Hannibal takes the Allobroges' town",
  "facts": ["town-taken"],
  "who": ["hannibal", "allobroges"],
  "where": { "place": "allobrogian-town", "sure": "stated", "from": ["town-taken"] },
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
| `when` has a `clock` (`campaign`, `day` as a number or `[first, last]` from 1, `of`), a `date`, or both. `part` is `dawn`, `morning`, `midday`, `afternoon`, `evening` or `night`, written only where a source says it | yes |
| **Dates are years before Christ**: `"218"`, `"218-10"`, `"218-10-24"` is 218 BC (Julian calendar, as modern books give it). `to` may not come before `from` | yes |
| `after`, `before`, `part_of` and `disputed_by` name other events; `disputed_by` is named back (rival places or times, as for facts) | yes |
| `after` and `before` never go round in a circle, nor `part_of`; an event `after` another may not be dated, or counted on the same campaign clock, wholly before it | yes |
| An event's id is not also a fact's | yes |
| `topics` is a list of words. Which words is open ([#58](https://github.com/ChrisKre/hannibal-studio/issues/58)) | only that it is a list |

### Every fact has an event: `content/unlinked.json`

Built in [#122](https://github.com/ChrisKre/hannibal-studio/issues/122) ([design](design/series-outline.md#keeping-the-outline-current-decided-7-december-2026-121)). A fact reaches the episodes only through an event, so **every fact is named by an event** (in its `facts`, or in `from` of its place or time), or by an entity (a fact about a place or a person: where it is, what it was called). The Read run links each new fact it writes to the event it tells, or writes a new event; a fact that fits none is listed here with the reason, and the run's digest repeats it.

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

A spot on today's map: map data with provenance, like the heights in [provenance](../data/provenance.json), **never cited to an ancient writer**.

```json
{ "name": "Grenoble", "point": [5.724, 45.188], "from": { "gazetteer": "pleiades", "id": "…", "url": "…", "licence": "…" } }
```

Exactly one of `point` (`[lon, lat]` in degrees), `line` or `area` (lists of them); `from` with `gazetteer`, `id` or `url`, and `licence`. Checked. The Map lane writes them from the Pleiades gazetteer with `npm run map -- sites` ([map](map.md#place-names)); `from.precision` is Pleiades' word on how precise the point is.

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

What the Read routine reads, in the owner's order ([routines](routines.md#read-daily)). The owner writes it, or a pull request he asked for.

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

**Events:** the verifier judges an event's place and time too ([decisions](decisions.md), 7 December 2026). `npm run packet -- EVENT` (and `--unverified`, for every event whose facts' passages are all here) gives each event's title, people, place (its name and what each writer calls it), `where`, `when` with how sure each is, and the passages: those that tell it, and those its place and time are said or reckoned from. Not the facts' claims or quoted words. The report holds `{ "event", "hash", "verdict", "reason" }` beside the facts' entries; `npm run verdict` writes `content/verdicts/events/ID.json`. Its hash covers the title, who, where, when, the place's names, and the hash of every fact the event names, so it lapses when any changes. The same rules on quoting the owner's books hold.

## Scripts: `content/scripts/ID.json`

```json
{
  "title": "Über die Alpen",
  "language": "de",
  "beats": [
    { "id": "ambush", "text": "…", "see": "What the viewer sees happen", "facts": ["…"], "says_disputed": false },
    { "id": "bridge", "text": "…", "see": "…", "without_fact": "transition" }
  ]
}
```

| Rule | Checked |
|---|---|
| Every beat has its own `id` and a `see`: something visible that happens. A camera move alone does not count | `see` must exist. Whether it is an event is judged by the owner and the test viewer |
| A beat names `facts`, or `without_fact`: `guess`, `question`, `transition` or `label` | yes |
| A fact that is not `compared` gives a warning | yes |
| A disputed fact gives a warning unless the beat says so and sets `says_disputed`, or the owner has ruled it over every rival (`ruling`). The overruled side still warns | yes |
| **A beat may last longer than its words** (`pace`, decided 27 Dec 2026, [#510](https://github.com/ChrisKre/hannibal-studio/issues/510)): `"pace": { "seconds": 82, "sentences": [1, 4.6, 13, 38.5, 68.6] }` gives the beat's whole length and the second at which each sentence begins; between them the picture tells the story alone. The length holds whatever the voice does, and offsets into the beat are plain seconds. `voice -- beats` writes one file per sentence (`BEAT.1.wav`, `BEAT.2.wav`, …) and says when one is longer than its room. It is timing, not content: a review does not lapse by it | One beginning per sentence, each with room for its words at 130 a minute |

## Narration: `content/voice/` and `content/pronunciation.json`

The studio's German voice (#116). `npm run voice -- beats SCRIPT` speaks every beat of a script and writes:

- `renders/voice/SCRIPT/BEAT.wav` (outside git): 16-bit PCM WAV, mono, one per beat; the players in the preview, the editor and the Episode pages read these. `renders/voice/SCRIPT/voice.json` beside them is a copy of the lengths.
- `content/voice/SCRIPT.json` (in git): per beat the script's text as it was spoken, what the engine read (`spoken`) and the speech's `seconds` without the pause; the voice, its settings and `stage` (`draft`, or `final` with `--final`, refused unless the script's episode is `locked`).

| File | Holds |
|---|---|
| `content/voice/voice.json` | The studio's voice (`voice`, an id from `src/voice/voices.ts`), whether the owner picked it (`owner_picked`) and why |
| `content/pronunciation.json` | Kept by the Script lane: `words`, a written word → how the engine should read it; applied to whole words before speaking, never to the script |

The voices are free Piper voices run by sherpa-onnx (an npm package), from recorded, hashed downloads into `data/cache/voices/`; each licence allows videos that earn money (`npm run voice -- list`). Speech is cached by engine, voice, settings and words (`renders/voice/cache/`), so the same script and settings give the same audio; the lengths come out the same on every run even without the cache (noise held near zero). `npm run voice -- samples SCRIPT BEAT…` speaks the same beats in every voice, for the owner to compare.

A scene takes its beat lengths from the voice when its `timing` says `"voice": true`: each beat lasts its speech plus `pause`. A beat whose text changed since it was spoken keeps its word-count length until `voice -- beats` is run again. Without `voice`, beats last their words at `words_per_minute`, as before.

## Reviews: `content/reviews/SCRIPT.json`

Written only by `npm run review FILE`, from the fact-checker's report on one script. Never by hand.

```json
{ "script": "ID", "hash": "…", "by": "fact-checker", "date": "2026-12-05",
  "sentences": [{ "beat": "ambush", "n": 1, "text": "…", "verdict": "supported", "reason": "3.51.4 says so." }] }
```

- `npm run -s script-packet -- SCRIPT` gives the checker each beat's sentences and the full text of every passage behind the facts the beat names. It leaves out the script's id and title, the facts' claims and the quoted words, and the `see` lines: pictures are checked with the scene. `-- FILE` makes the same packet for a copy outside `content/`, such as a planted test.
- Sentences are split after `.`, `!`, `?` or `…` before a capital letter. Every sentence must be judged, or the report is refused. The script is found by its hash.
- The hash covers every beat's id, sentences and `without_fact`, and the sources and passages behind its facts. If any changes, the review lapses (a warning).
- `unsupported` is an error until the sentence changes. `partly` is a warning.

## Episodes: `content/episodes/ID.json`

One video, with its status (decided 7 December 2026 on [#110](https://github.com/ChrisKre/hannibal-studio/issues/110), [design](design/episode-pages-and-pipeline.md); built in #112). The status lives here, not on the script: an episode has one status, even with several script drafts. The fields below are what the check needs; the series outline ([#107](https://github.com/ChrisKre/hannibal-studio/issues/107)) may add more, such as files for threads.

```json
{
  "number": 4,
  "title": "Über die Alpen",
  "span": { "from": "218-10", "to": "218-11" },
  "question": "How did an army with elephants cross the Alps before winter?",
  "events": ["rhone-crossing", "alps-into-the-plain"],
  "threads": ["elephants", "scipio-learns"],
  "script": "alpen-a",
  "brief": "alpen-a",
  "scene": "alpen-a",
  "status": "draft",
  "sample": ["…"],
  "published": { "date": "2027-01-31", "url": "https://…", "facts": ["…"] },
  "seen": { "outline": ["…"], "script": ["…"] }
}
```

| Status | Means | Checked |
|---|---|---|
| `outline` | A span, a question and its events; no script yet | `number` (unique, from 0), `title`, `span` (years before Christ, as for events), `question`. `events`, `script`, `brief` and `scene` must exist where named; `threads` are words until #107 |
| `draft` | A script exists. Facts may be unverified, beats missing: the video can be built, every frame marked DRAFT (and TEST where invented) | `script` names a script. A warning when the checks allow `review` |
| `review` | The owner has said yes to the Film; the fact-checker has judged every sentence of the script as it is now; none is `unsupported` | The review is current and has no `unsupported` sentence |
| `locked` | The owner approved the script, every questionable fact and the sample. A change to the script lapses its review, which is an error until it is `review` again | All of `review`; every **questionable** fact the script and scene name is `checked`; `sample` lists at least 10 of the other facts they name (all of them, if fewer), each `checked` |
| `published` | The video is online | `published.date`, `published.url` (https) and `published.facts`: every fact the video used, frozen at release |

- **Questionable facts** ([decisions](decisions.md), 6 December 2026): a rival (`disputed_by`); one modern book alone (every source is the same one of the owner's books); the verifier ever found it `partly` or `unsupported` (`npm run verdict` keeps `"doubted": true` on the verdict once it has); a source page read by text recognition (from the book's `pages.json`, where the library is). Interpretations are not marked in the format yet ([#46](https://github.com/ChrisKre/hannibal-studio/issues/46)), so they are not found.
- **The facts an episode uses** are those its script's beats name and those its scene names anywhere under a `facts` key.
- **Where the private library is not** (GitHub's checks), facts from the owner's books cannot be judged for `locked`: a warning, as for their checks.
- **Who moves it:** the Script lane up to `draft`; `review` comes in the pull request of the owner's yes to the Film (26 Dec 2026; until then `npm run status` says "ready for review"); `locked` and `published` only the owner. The size rule makes every change in `content/episodes/` big, so a status change waits for him.
- **After release:** a published episode is found by `npm run uses` through `published.facts`. A fact it used that has changed since the owner signed it, or no longer exists, is a warning on the episode: does the video need a correction note?
- **The series outline** ([#107](https://github.com/ChrisKre/hannibal-studio/issues/107), [design](design/series-outline.md), open) adds fields the check does not judge yet: `sets_up` and `pays_off` (`[{ "thread", "events", "recalls": [EPISODE] }]`), `gaps` (what the library lacks for the span, in words) and `note`. Threads stay words.
- **The outline in parts** (built for the Alps video, [#28](https://github.com/ChrisKre/hannibal-studio/issues/28)): `parts` is a list of `{ "id", "title", "minutes", "tells", "events", "questions": [{ "ask", "facts", "missing" }] }`. A part's events must be the episode's events or part of one; a question names the facts that answer it, or says what is `missing` (a passage and the research story), or both. A part that names a disputed fact without its rival is a warning: the video must say that the sources disagree.
- `npm run status` lists the episodes in order, with their status and what each still needs for the next one.
- **What new facts have not reached** (built in [#123](https://github.com/ChrisKre/hannibal-studio/issues/123)): `seen.outline` and `seen.script` list the facts on the episode's events (with the events that are `part_of` them) when its outline and its script were last looked at. A fact added to those events since, or taken off them, makes that part stale: a warning in `npm run check` and a `stale:` line in `npm run status`, naming the facts, until a pull request handles them and runs `npm run seen -- EPISODE outline` (or `script`), which writes the list again. The script counts once the episode names one; an episode without `seen` has seen nothing. `locked` and `published` episodes are not marked: their correction warnings above cover them. Never run `seen` only to silence the warning: the run that proposes the changes ([#124](https://github.com/ChrisKre/hannibal-studio/issues/124)) does, in the pull request that handles them.

### Nightly proposals: `content/production.json`, `npm run proposals`

Built in [#124](https://github.com/ChrisKre/hannibal-studio/issues/124), as decided by the owner on 7 December 2026 ([decisions](decisions.md)).

- `content/production.json` names the episode in production: `{ "episode": "ueber-die-alpen" }`. It and the next three by number are **firm**: a change to them needs the owner. The file is the owner's (the size rule makes it big). Without it, every episode counts as firm. The check refuses a name that is not an episode.
- `npm run proposals [-- --json]` lists tonight's work for the Propose run ([routines](routines.md#propose-daily-after-read)): every episode whose outline or script has not seen the facts on its events, with the new facts, the events that carry them, the kind of proposal (`outline`, `script`, `correction`) and why it waits for the owner, if it does; and every **event that no episode tells** (also a warning in `npm run check`), so that a new event from Read finds its episode.
- **Outline-only changes merge themselves** ([lanes](lanes.md#workflow)): a change to an episode file that is at `outline` before and after, is not firm, and touches only `events`, `gaps` and `seen` is small. A new or removed episode, any other key (title, question, number, threads, parts, note), a firm episode or any later status is big.

## Series plan: `content/series/plan.json`

The showrunner's plan for the series as one story ([#232](https://github.com/ChrisKre/hannibal-studio/issues/232); decided by the owner on 8 Dec 2026, [decisions](decisions.md); [design](design/series-structure.md), [role](design/roles/showrunner.md)). One file; **the showrunner is its one writer**. The screenwriter reads an episode's part of it before writing beats; the Episode pages show it ([#233](https://github.com/ChrisKre/hannibal-studio/issues/233)); `npm run check` judges it ([#234](https://github.com/ChrisKre/hannibal-studio/issues/234)). It writes no beats and no claims: every entry names the facts it would rest on, or says what is missing in `gap`.

```json
{
  "run": "hand-1", "date": "2026-12-08", "note": "…",
  "arcs": [{ "id": "37-elefanten", "title": "37 Elefanten", "thread": "elephants", "tells": "…",
             "steps": [{ "episode": "ueber-die-alpen", "what": "…", "facts": ["elephants-thirty-seven"], "gap": "…" }] }],
  "introductions": [{ "id": "publius-scipio", "entity": "publius-scipio", "name": "…", "episode": "ueber-die-alpen", "keep": true, "facts": ["scipio-consul"], "gap": "…" }],
  "episodes": { "ueber-die-alpen": { "blocks": [
    { "id": "recap", "kind": "recap", "minutes": 1.25, "what": "…", "facts": ["…"], "recalls": ["krieg-in-der-toga"],
      "part": "wie-er-herkam", "new_part": true, "entity": "…", "arc": "…", "gap": "…" } ] } },
  "ideas": [{ "id": "…", "what": "…", "episodes": ["…"], "facts": ["…"], "state": "open" }],
  "research": [{ "id": "sempronius", "ask": "…", "for": ["ticinus", "trebia"], "passage": "Polybius 3.68-3.71" }],
  "replies": [{ "comment": "COMMENT-ID", "state": "answered", "why": "…", "changed_in": "hand-2" }]
}
```

- **Ids are stable**: the owner's comments on the pages attach to `series:ARC`, `series:EPISODE:BLOCK` and `series:idea:ID`. A block's id is its kind, with `-2`, `-3` for a second of the same kind in an episode. Renaming an id orphans its comments; the showrunner keeps them.
- **Block kinds**: `cold-open`, `title`, `series-opening` (episode 1, instead of a recap), `recap`, `introduction`, `setup`, `callback`, `flashback`, `meanwhile`, `cliffhanger`. `minutes` on frame blocks (cold open, title, recap, cliffhanger); blocks inside a part have none and count against the part. `part` names the episode's part where it has `parts`; `new_part` marks a part the plan asks for and the outline does not have yet (the showrunner proposes it; the outline changes in a pull request the owner approves).
- `recalls` names earlier episodes a recap or callback draws on; `arc` ties a block to an arc; `entity` to the person introduced.
- **Introductions**: `keep` true for a name the viewer must keep (at most three new ones an episode, [series brief](series-brief.md)), false for one said once. `entity` where the entity exists, else `name` and a `gap`.
- **Replies** answer the owner's comments, one per comment: `answered` (with `changed_in`, the run that changed it), `declined` (with `why`) or `open`.
- `research` lists the facts the plan needs and does not have, for research stories in the episode's milestone.

**`npm run check` judges it** (`src/check/series.ts`, [#234](https://github.com/ChrisKre/hannibal-studio/issues/234)):

| Error | Warning |
|---|---|
| A fact, entity, event, episode, arc or part it names does not exist (a part may be missing when `new_part` is set); a block kind not in the list; an id used twice among arcs, introductions, ideas, research or one episode's blocks; a reply to a comment answered twice, with another state, `declined` without `why` or `answered` without `changed_in`; an introduction with neither `entity` nor `name` and `gap` | A person introduced in two episodes (in `introductions` or by a block's `entity`); a person named in a script beat of an earlier episode than the one that introduces them (their name or a source's name for them, whole words); a `setup` without an `arc`, or whose arc no later episode carries (a block or an arc step); `recalls` naming an episode that does not come before; frame blocks in a part longer than the part; an episode past about 20 minutes (over 22: its parts' minutes plus frame blocks outside them); a firm episode with no blocks in the plan |

`npm run status` says under each episode whether the plan has blocks for it and how many of the owner's series comments on it are `open` in `replies`.

## Beat sheets: `content/beatsheets/EPISODE.json`

How one episode is told, decided before its script is written (owner, 17 Dec 2026, [decisions](decisions.md); [role](design/roles/dramaturg.md); the owner's first yes, [workflow](workflow.md)). One file per episode, named as the episode; **the dramaturg is its one writer**. It holds no spoken sentence and no claim of its own: every link names the facts it rests on.

```json
{
  "episode": "ueber-die-alpen", "version": 1, "date": "2026-12-17", "language": "de", "covers": "…",
  "approved": { "version": 1, "at": "2026-12-18" },
  "archetype": "countdown", "why": "…", "stakes": "…",
  "clock": { "what": "…", "facts": ["scipio-lands-at-massalia"] },
  "viewer_knows": [{ "what": "…", "facts": ["scipio-thinks-hannibal-far"], "until": "rom-ist-da" }],
  "arcs": ["37-elefanten"],
  "blocks": [{
    "id": "der-fluss", "part": "der-fluss", "place": "…",
    "chain": [
      { "link": "start", "what": "…", "facts": ["rhone-crossing-place"] },
      { "link": "but", "what": "…", "facts": ["volcae-hold-the-far-bank"] },
      { "link": "therefore", "what": "…", "without_fact": "guess" }
    ],
    "disputed": { "facts": ["…"], "how": "Two tellings, each writer named once" },
    "hook": { "what": "…", "facts": ["…"] }
  }]
}
```

- **Its words are German** (`"language": "de"`; owner, 17 Dec 2026): `covers`, `why`, `stakes`, every `what`, `place` and `how` are written in the language the episode is told in, so the owner judges the turns and hooks as they will sound. They are still plans, not spoken sentences. Ids, link words and archetypes stay as in the lists.
- **`archetype`** is the episode's shape: `origin`, `siege`, `political-thriller`, `countdown`, `duel`, `trap`, `fog`, `aftermath` (the list is in `src/check/beatsheet.ts`; a new shape is added there).
- **`chain`**: how the block is told, link by link. `link` says how each follows from the one before: `start`, `but`, `therefore`, `meanwhile` (the other side, cut in), or `then` (it only comes next). A link names `facts`, or `without_fact`: `guess`, `question` or `transition`.
- **`viewer_knows`**: what the viewer is shown before the people in the story know it, and the block where that ends.
- **`disputed`**: how a disagreement between sources is told in the block. A disputed fact is always told as disputed ([evidence](evidence.md)); `how` says in which form.
- **`hook`**: what the block ends on: the next danger, or an open question.
- **`version`** rises with every change the owner has seen. **`approved`** is set only in the pull request the owner merges ("Yes: story of episode N"); it names the version he said yes to. The size rule makes every change in `content/beatsheets/` big.
- A block's `id` is stable: the owner's comments attach to it. The title card has no block.

**`npm run check` judges it** (`src/check/beatsheet.ts`):

| Error | Warning |
|---|---|
| The file's episode does not exist, or the file names another; an archetype or link not in the list; a part, fact or arc that does not exist; a link without `what`, or with neither `facts` nor `without_fact`; a second `start` in a block; a block id used twice; `viewer_knows` until a block that is not there; `approved` naming a version that does not exist | A block with no `but` and no `therefore` (a protocol); a block without a hook; a disputed fact in a block whose `disputed` does not name it and say how; a `countdown` without a clock; the same archetype as the episode before; an episode with a script whose sheet is not approved as it is now |

`npm run status` lists under "Waiting for your yes" every sheet that is new or changed since the owner's yes.

## Episode pages

One private Artifact page, "Episode pages" ([#114](https://github.com/ChrisKre/hannibal-studio/issues/114), built 7 Dec 2026), holds the **series overview** (`#` alone) and **one page per episode** (`#ID`, e.g. `#ueber-die-alpen`). `npm run pages -- OUT` builds it from the files alone (`src/app/pages.ts`, page code in `src/app/episode-page.html`); the files stay the truth, and the page is published again after a change ([routines](routines.md#read-daily), step 7).

| Where | Shows |
|---|---|
| Overview | Every episode: number, title, span, status, length, facts still to approve (questionable, not signed), open questions, setups no later episode pays off yet (`sets_up` without a later `pays_off` that `recalls` it) |
| Episode, top | Status on the way `outline` → `published`, what it still needs for the next one (as `npm run status`), what new facts have not reached it, counts (parts or beats, facts, not yet verified, questionable, open questions) and length (the parts' minutes, or the script's words at 130 a minute) |
| Episode, body | With a script: each beat's sentences underlined by the fact-checker's verdict (only while its review is current), what is seen, its facts. Without one: the outline's parts, their events (place and time, how sure) and questions with the facts that answer them or what is missing. Each fact with its status (`checked`, `verified`, `verifier: partly`, `compared`, …) and its warnings: questionable and why, a rival, a disputed fact the beat does not say is disputed, a guess |
| Episode, side panel | Open questions and what the library lacks, threads with what it sets up (and where it is paid off) and calls back to, what the checks say about it, links to the episode file, script, brief, scene, the issues its notes name, and its pull requests; the status request |
| Series plan (`#series`, [#233](https://github.com/ChrisKre/hannibal-studio/issues/233)) | The showrunner's plan (`content/series/plan.json`, [series plan](#series-plan-contentseriesplanjson)), linked from the overview and every episode: arcs as rows across the episodes they touch, then each arc with its steps and facts; who is introduced where (to keep or said once); setups nothing pays off yet (an outline's `sets_up` without a later `pays_off`, and the plan's `setup` blocks whose arc has no later step); ideas not yet placed; what the plan needs from research; each planned episode's blocks and frame minutes. Plan entries that name an episode with no file are listed in red. Without the file the tab is not shown |
| Episode, Series plan tab (`#ID/series`) | The episode's blocks in the order they play (kind, minutes or "inside a part", the part or the new part proposed, what, the episodes a recap or callback draws on, its arc, its facts and gaps); beside them who is introduced, the arcs through it, its threads, ideas that touch it, research it needs |

**What it holds:** claims, ids, statuses and the episode's own words. Never a passage's text or the words a fact quotes, so a private book's words never reach the page. **What the owner writes there** (comments on a part, beat, fact, the episode or the series; ticks; a request for `locked` or `published`) stays in the page's store until the Read run turns it into issues; a tick is a note, not a signature, and a request changes no status. The visual brief and stills are not shown yet: they come with #113 and the episode's scene. The page moves into the studio app once the editor exists (#34).

## Packaging: titles, thumbnails and the sources page

Built in [#335](https://github.com/ChrisKre/hannibal-studio/issues/335) ([finished film](design/finished-film.md)). An episode file may hold `packaging`: what a viewer sees before and beside the film.

```json
"packaging": {
  "titles": [{ "id": "a", "text": "37 Elefanten, ein Fluss voller Feinde", "facts": ["elephants-thirty-seven"], "why": "…" }],
  "thumbnails": [{ "id": "a", "scene": "rhone-uebergang-nah", "at": 458, "light": "golden", "focus": [0.5, 0.5], "zoom": 2, "words": "37 Elefanten", "line": "über die Rhône", "facts": ["elephants-thirty-seven"], "why": "…" }],
  "picked": { "title": "a", "thumbnail": "b" },
  "sources_url": "https://…"
}
```

- **Three of each** for the owner to pick from (a warning otherwise). The agent writes the options; `picked` records the owner's pick when he says it.
- **A title and a thumbnail's words are claims.** Each names its `facts`, or sets `without_fact` to `question` or `label`, like a beat. A disputed fact is a warning: a title cannot say that the sources disagree. A title over 100 characters is an error (YouTube's limit), over 60 a warning (what search shows). A thumbnail with more than four words is a warning.
- **A thumbnail** is the scene's still at `at` seconds in the film's look (`light` optional), cropped around `focus` (fractions of the picture) by `zoom` (1 to 4), with `words` in gold Cinzel and an optional smaller `line`. 1280×720, drawn in headless Chrome like every still.
- **`npm run package -- EPISODE OUT`** writes the options sheet `index.html` with `thumbnails/ID.png` (big and at phone size), the sources page `quellen/index.html` and `beschreibung-quellen.txt`, the line the description draft (#327) carries (`sourcesLine` in `src/app/packaging.ts`). `--no-thumbnails` skips Chrome. It refuses while the packaging fails the check.
- **The sources page** is public and German: each beat's sentences as spoken, then the facts they rest on, each with its citations. A **free text** is cited with author, passage and translator, linked to its edition, and the fact's supporting words are quoted. **The owner's books** are cited by author, title, year and page, never quoted: the fact's claim stands as the channel's paraphrase, and where the library is visible a claim that copies ten or more words of its page is left out and named. Beats without facts are marked (`guess` as Vermutung, question, transition, label), a disputed fact and a beat that says the sources disagree are marked. The page carries an **ENTWURF** banner while the fact-checker's review is missing or lapsed, a sentence is not fully supported, a fact is unverified, or the owner's books could not be compared with their pages. The page lives on GitHub Pages, from a small public repository of its own (decided 15 Dec, [decisions](decisions.md)); `sources_url` is set when the episode's page is published there.

## Scenes: `content/scenes/ID.json`

What is seen, second by second, for one script on one stage. `src/scene/model.ts` turns it into a moment: `momentOf(scene, second)` gives everything a frame needs (camera, route drawn so far, moods, marks, flashes, snow, texts, arrows), from the file and the second alone. `npm run scene -- times ID` prints the beats and their times; `npm run preview` shows it; `npm run scene -- stills ID [SECONDS…]` draws stills in headless Chrome (GPU off) into `renders/scenes/ID/`; in the block style, named `ID-blocks-…png`.

```json
{
  "format": 1, "title": "…", "script": "…", "stage": "alps",
  "timing": { "words_per_minute": 130, "pause": 0.6, "tail": 1.5, "how": "…", "voice": true },
  "route": { "id": "col-clapier", "keys": [{ "at": "sperre +0.2", "seconds": 1.6, "to": 0.4 }] },
  "camera": [{ "at": "angriff +1", "seconds": 5, "look": { "route": 0.2 }, "width_km": 10 }],
  "moods": [{ "at": "angriff +1.4", "seconds": 1.5, "mood": "danger", "strength": 1, "on": { "route": 0.2 }, "radius_km": 2.5 }],
  "groups": [{ "id": "column", "kind": "column", "count": 26, "basis": "source", "facts": ["column-attacked"], "keys": [{ "at": "angriff", "along": [0.05, 0.22], "alpha": 1 }] }],
  "falls": [{ "group": "column", "mark": 9, "at": "angriff +2.6" }],
  "flashes": [{ "at": "angriff +2.2", "on": { "route": 0.14, "across": 60 }, "facts": ["column-attacked"] }],
  "snow": { "above_m": 2750, "soft_m": 150, "around": { "route": 1 }, "radius_km": 10, "keys": [], "facts": ["snow-lying-on-summit"], "why": "…" },
  "texts": [{ "text": "Tag 9", "kind": "counter", "from": "passhoehe +3", "to": "poebene.end +1.5", "screen": [0.07, 0.1], "facts": ["nine-days-up"] }],
  "arrows": [{ "from": { "route": 1 }, "to": [20000, -3000], "at": "poebene +0.8", "grow": 2.2, "facts": ["view-of-italy"] }]
}
```

| Rule | Checked |
|---|---|
| **Times** count from the script's beats: `"angriff"` (its start), `"angriff +1.5"`, `"angriff.end -1"`, or plain seconds. A beat lasts its words at `words_per_minute` plus `pause`; the last is held `tail` more. Real speech lengths replace the count beat by beat (step 2) | Unknown beats are refused |
| **Times** stretch with their beat (#256): an offset (`"angriff +1.5"`, `"angriff.end -1"`) counts seconds at the scene's pace, so when a real voice makes a beat longer or shorter, a key two thirds into it stays two thirds into it. Beats from word counts are not stretched | |
| **Changes** (`camera`, `route.keys`, `moods`, group `keys`, `snow.keys`, `time`, `realms`) each start `at` and take `seconds` (0 or none: a cut), or last `until` a time instead (it stretches with the beats), from where the change before left off. `ease` (#258) says how: `in-out` (the default, starts and stops gently), `linear`, `in` (starts gently), `out` (stops gently), `hold` (keeps the value before until the end, then jumps). Each list must be in time order | Both `seconds` and `until`, `until` before `at`, an unknown ease |
| **Intentions** `intents` (#299, `src/scene/intents.ts`): what a group does, in words the compiler turns into motion: `[{ id, do, group, from, to?, start?, via?, at?, target?, contact?, loser?, dies?, trips?, facing?, fade?, alpha?, vanish?, days?, facts?, assume? }]`. `do` is `march`, `cross`, `attack`, `retreat`, `hold` or `camp`. A place (`start`, `at`, an entry of `via`) is a place of the scene, a `{ line: [A, B] }` the marks spread along, or `{ points }`, one per mark; one place moves a multi-mark group as it stands. `start` is a cut at `from`; a march, crossing or retreat goes through `via` and arrives at its last place at `to`, at one speed (the first leg starts gently, the last stops gently); a crossing is `afloat` throughout (boats, rafts and ships are wet anyway), goes back and forth `trips` times and turns a prop's bow; an attack marches through `via` to `contact` and fights its `target` until `to` (a `fights` entry; `loser` the target unless said, `dies` all its marks unless said); a retreat thins away over its whole length; a hold or camp stands `at` a place (a camp only for a camp sign). A group seen for the first time fades in over 0.8 s; `fade` and `alpha` fade it to a strength, `vanish` (seconds from `to`, or `{ at, seconds }`) fades it out. Props without `facing` point the way they move. Compiled keys and fights live in memory only: the file keeps the intents. Keys in the group's own `keys` are hand keys: they fold after the compiled ones and override them only where they are set (a key that sets `alpha` leaves the path alone; one that sets `points` holds until the next intent moves the group from there). `days` is the story's days for a march, retreat or attack: 50 km a day or more is named (the old march check) | An intent that names no group or target, overlaps another of its group, a march without `via` and `to`, a camp that is not a camp sign, an attack without facts or `assume`, or one that marches without `contact` |
| **Texts** fade in at `from` and out at `to` over `fade_in` and `fade_out` seconds (half a second unless said; 0 is a cut, #257) | |
| **Places** are stage metres `[east, north]`, or `{ "route": f, "across": m }`: a fraction of the route's length, and metres across it towards the higher ground (negative: the lower side) | |
| **The route** is a built reconstruction (`data/map/STAGE.route.ID.json`, [map](map.md#routes)), drawn with short dashes and labelled by a `route-label` text | The file must exist |
| **Groups** are signs, not soldiers: `count` marks spread `along` a stretch of the route. A count of marks is never a number of men or animals; the one exception, decided 27 December and not built, is the campaign map, where one block will stand for 1,000 men ([#502](https://github.com/ChrisKre/hannibal-studio/issues/502)). `basis` is `source` when the facts named say it was there | |
| **Falls**: a mark goes over the edge to the lower side and is gone after 1.6 s. Use them only where a fact says animals or men were lost that way | |
| **Snow, night, dates and weather** are claims ([storytelling](storytelling.md#honest-pictures)) and name their facts. Moods (`danger`, `relief`) claim nothing | |
| **Texts**: `route-label`, `label` (a name on the ground, e.g. a reckoned place), `counter` (on screen, e.g. a day), `caption` (a short line, e.g. where the sources disagree). Each names `facts` or `without_fact` | |
| **Without a route** (since the Rhône pilot): leave out `route`. Places are then stage metres or **names**: a key of the scene's `places` (`{ "at": [east, north], "why": "…" }`, every one with its reason) or a mark or place of the stage (`data/map/STAGE.json`), written `"crossing"` or `{ "place": "crossing", "shift": [east, north] }`. A group's key takes `line: [from, to]` and spreads its marks evenly between them. `near` in older scene files listed places for the painted look; nothing reads it any more | An unknown name is refused |
| **Block style** (26 Dec 2026, drawn for the Rhône scenes and the campaign map in the editor, [block-drawing](block-drawing.md)): troops become units of blocks ([style](style.md#the-block-style)). A group stays one object with the same fields, and the trial drew `rhone-uebergang-nah` from its unchanged file. Planned, no field yet: the kind of troops, a front width, a facing for units, and the intentions form line, give way, break, hide, circle and throw ([square-formations](design/square-formations.md#what-it-changes-in-making-a-scene)). Until then the rows below hold | |
| **Counter rule** (proposal of the Rhône storyboard v2, the owner decides): one counter per body the sources name (an army, a detachment, a people's line), a line of at most three for one body, at most about eight counters on screen. Boats, ships, horses and elephants are **props**: drawn as small objects pointing by `facing` (degrees from north), sized by the group's `size`, larger than life and never a count | |
| **Who and what** (#182): a group names an `element` of the catalogue (`npm run elements`: `counter.foot`, `counter.horse`, `counter.column`, `counter.hero`, `boat`, `ship`, `raft`, `elephant`, `horse`, `camp`, `fire`), a `side` (`carthage`, `rome`, `gauls`, `neutral`) and, optionally, `for`: the body it stands for (an entity or a name the sources give). `counter.hero` needs `for`: the person whose portrait is drawn (`portraits` in `data/block-style.json`), on that person's side, once in a scene; its `count` is 1. The old `kind` (`column`, `carthaginians`, `hanno`, `allobroges`, `gauls`, `romans`, `boats`, `ships`, `elephants`, `horses`, `fire`) still works and is read as an element and a side (`KIND_ELEMENT` in `src/scene/model.ts`). Boat and elephant signs and Roman red are proposals of the Rhône storyboard, not yet in [style](style.md) | An element not in the catalogue, not drawn as a group, or on a side it may not have is refused; a portrait of someone without a picture, or a second one of the same person, too |
| **Time track** `time`: `{ at, seconds, light, hour, facts \| assume }`, `light` one of `day`, `evening`, `golden`, `night`. The light moves to that step over `seconds`; night is the evening rung under the night mood. Each step names the facts that give the hour or says in `assume` why it is assumed. A scene without one is in evening light, which claims nothing. The sun stays in the west for now ([#146](https://github.com/ChrisKre/hannibal-studio/issues/146)) | Steps without facts or `assume` are refused |
| **Smoke** `smoke`: `{ at, on, seconds, facts }`, a column that rises for its seconds and thins over two more | |
| `status: "draft"` marks a scene drawn for a storyboard's animatic before its brief is approved | |
| **Realms** `realms` (#213, [how blocks draw them](block-drawing.md#the-campaign-map)): `{ at, seconds, year, campaign }`, from this change on the realms of a year BC from `data/map/realms/CAMPAIGN.json` (`hannibal` unless said) over `data/map/borders.json`; `year: null` takes them away; a new year fades in over `seconds`. The areas claim what their own facts say; the year claims nothing more. | A realm file that does not exist |
| **A realm gains ground** `grows`: `{ area, at, seconds, event }`. The area is not drawn before `at`; in the first half of `seconds` (4 unless said) its gold edge draws itself along its border, in the second its plate fills from the edge inward. `event` names the event in `content/events/` that drives it (the realms routine, [#202](https://github.com/ChrisKre/hannibal-studio/issues/202)): never a picture alone | An event that does not exist, an area the realm file does not hold in a year the scene shows, a grow while no realms are shown |
| **On screen** `on_screen`: `[{ from, to, why }]`, when this scene is in the film if not always. A script told on two stages has a scene per stage (the Rhône pilot: `rhone-uebergang` on `rhone`, `rhone-uebergang-karte` on `campaign`); the one with `on_screen` is cut in for its spans, the other fills the rest. Both use the same `timing`, so they share the script's clock. A brief card that cuts shows a second picture: `also: { scene, still, why }` | Spans out of order or without `why` |
| **Each mark its own place** `points` on a group key: one place per mark (`count` of them) in place of a `line`; what code writes when it puts every mark on its ground, e.g. the Rhône boats on the river as drawn (8 Dec 2026) | `points` must give one place per mark |
| **Fights** `fights`: `[{ a, b, from, to, loser, dies?, facts \| assume }]`, a contact fight between two groups. Each mark fights the nearest living foe; the `loser`'s marks crack, and those in `dies` (all unless said) die one after another through the fight's last two thirds and fade; the dead stay gone | A group not in the scene, a loser that is neither side, `to` before `from`, neither facts nor assume |
| **Battles** `battles` ([#510](https://github.com/ChrisKre/hannibal-studio/issues/510), [below](#battles-block-by-block)): a fight worked out block by block at the tempo of `data/battle-tempo.json`; while it lasts, its blocks stand in for the marks of its groups. `fights` stays for a quick clash of two counters | See below |
| **Volleys** `volleys`: `[{ at, shooters, target \| on, seconds?, arrows?, facts \| assume }]`, arrows from one group onto another group's marks or a place; 1.8 s in the air and 14 arrows unless said; a count claims nothing | Both or neither of target and on, neither facts nor assume |
| **Highlights** `highlights`: `[{ points, from, to, seconds?, why }]`, a warm glow that runs along a line of places (a river as drawn) in `seconds` (3 unless said), breathes while the voice names it and fades by `to`; a gesture, it claims no more than its line (storyboard v7: the Rhône in der-fluss) | Fewer than two places, `to` before `from`, no `why` |
| **A card on another scene** `scene` on a brief beat: the card's still is drawn from that scene, not the brief's (storyboard v8: rom's river mouth on the wide stage while the rest plays on the 20 m crossing stage); `npm run place` sees the card through that scene's camera | |
| **Ships on water, troops on land** (the owner's rule, 8 Dec 2026): every mark in the picture, while the scene is on screen, is followed every 0.1 s and the ground under its centre looked up on the built stage, by the check's own measure: sea and lake cells; a river as its smoothed line, as wide as the check reckons it at that camera; the block style draws its own width, so a mark near a bank can differ (on the Rhône stage at 12–20 km about 130 m); close up on a stage with real banks (cells ≤ 30 m), the river cells. Boats, ships, rafts and swimming horses must be on water; counters, columns, camps, fire and elephants on land, unless the group says `afloat`: `[{ from, to, why }]`, the seconds it is carried or swims. `npm run scene -- ground SCENE` prints it (`src/scene/ground-check.ts`) | `npm run check`: an error per group on the wrong ground, with its seconds, beat and place; a warning "ground not checked" where the stage is not built (CI: stages are not in git) |
| **Pace** (the owner's feedback on film cut 1, 9 Dec 2026): every mark in the picture, while the scene is on screen and not faded out, is followed every 0.1 s; its move over the ground, in layout units on screen at that camera, may be at most `PACE.max` (32) a second ([style](style.md#pace-film-cut-1-9-dec)). A long march fades out and in rather than race. `npm run scene -- pace SCENE` prints it (`src/scene/pace-check.ts`) | `npm run check`: an error per group and span, with its top speed and beat (a warning for the step-1 film `alpen-30s-a`) |
| **Sound cues** `sounds`: `[{ id?, sound, at, until? \| seconds?, gain?, why? }]` and `{ id: "auto:…", off: true }` (#324): a sound of the catalogue from `at` until `until` (or for `seconds`, or for the sound's own length), at `gain` dB (the kind's level unless said: effects −14, ambience −24, stings −12). Times are beats with offsets, so cues stretch with the beats like keys. **Elements bring default cues** (`sounds` in `src/scene/elements.ts`): a boat rows (`oars-steady`) and a ship sails (`ship-sea`) and a raft creaks (`wood-creak`) while it moves, a horse swims (`horses-swimming`) while seen, an elephant trumpets once per scene at most, a fight clashes; counters bring nothing (sparse, decided 15 Dec). A default's id is `auto:SOUND:GROUP` (`auto:SOUND` for a once-per-scene one, `auto:SOUND:A-B` for a fight); a hand cue with that id replaces it, `off: true` takes it away. A scene is heard only while it is on screen; the same element sound from several groups at once is one stretch. **No sound starts inside a word** (the mix's finding of 16 Dec): the plan hears its own voice as the mix does (after the narrator's compression) and moves a cue's start, and a change of music, to the nearest pause within 1.5 s, before or after the word; a sound that comes in with a cut moves only later, and none moves before its scene comes on screen (`src/sound/words.ts`; the plan lists what moved in `moved`). A sound marked `gesture` in the catalogue (the battle horn) needs `why`, like a highlight. The agent adds, retimes (`until` too) and removes cues with the studio operations `add`, `retime`, `remove` on `sounds`. `npm run sound -- cues SCENE` lists every cue with its id and what makes it sound (`src/sound/cues.ts`) | `until` before `at`, both `seconds` and `until`, `off` on an id that is not `auto:`; `npm run check`: a sound not in the catalogue or still wanted, a gesture without `why`, an `auto:` id no element brings (errors); a default whose sound has no file yet plays a placeholder (warning) |
| **Spotlight** `spotlights`: `{ on, from, to, seconds }`: the world greys and darkens and the plates of `on` (area ids or the realm file's sides) lift, their shadows falling further, while the voice names them; it falls and lifts over `seconds` (1 unless said). A mood: it claims nothing | A name that is neither an area nor a side |

`npm run scene -- stills SCENE T… --size 1280x720` draws smaller pictures, for the storyboard.

### Battles, block by block

`src/scene/battle.ts` works a battle out once from its first second, in fixed steps of 1/30 s: every block walks to its own place as a heavy body, strikes, gives way, falls and is replaced by the one behind it. The scene says **what** happens; how fast a block walks, turns, strikes and falls is in `data/battle-tempo.json` alone, counted in block lengths. The same file gives the same film.

```json
"battles": [{
  "id": "am-ufer", "from": "von-hinten", "until": "numidier",
  "at": [-6370, -12970], "ahead": 129,
  "facts": ["gauls-caught-from-behind"], "assume": "How many units, where they stand, who falls.",
  "units": [
    { "id": "g1", "group": "gallier", "blocks": 25, "files": 5, "at": [-300, 430], "facing": 180 },
    { "id": "v1", "group": "vorn", "blocks": 25, "files": 5 }
  ],
  "steps": [
    { "at": "von-hinten +4", "units": ["v1"], "do": "land", "from": ["boote-1"], "form": [[-300, 335]] },
    { "at": "von-hinten +24.5", "units": ["v1"], "do": "attack", "on": ["g1"] },
    { "at": "von-hinten +30", "units": ["g1"], "do": "lose", "blocks": 7, "until": "von-hinten +69" },
    { "at": "von-hinten +69", "units": ["g1"], "do": "flee", "ways": [[[650, 570], [950, 1500]]] }
  ]
}]
```

- **Places** inside a battle are metres `[to the right, ahead]` of its middle `at`, looking `ahead` (degrees from north towards east); a unit's `at` is the middle of its front rank and may also be `{ "place": … }`. `facing` counts from `ahead`: 180 looks back.
- **Steps**, in time order: `march` `to` places (`pace`: `walk` or `charge`); `attack` `on` foes, the first unit at the first foe and so on; `split`: the last `ranks` turn round and are units of their own (`as`); `give` ground by `lengths` until then (below 0: gain it), whoever fights them follows; `lose` so many `blocks` until then, one here, one there; `flee` along the nearest of `ways`, each block for itself; `land` out of the marks of the groups in `from` once these lie still, and `form` up.
- **The fallen** lie where they fell, flat and dark, until the battle's `until` (the scene's end unless said). Put `until` on a cut, so that nothing vanishes before the viewer's eyes.
- **What it claims.** `facts` say that the fight took place; `assume` always says what the picture adds. No number of blocks is a number of men, and a fallen block is not a counted loss. Only the ratio between the armies is right, where the sources give one.
- **The check** names a loss before the lines have met, an attack that never arrives, and blocks standing in the water (those just landing have 6 s to get ashore). A battle that cannot be read is refused when the scene loads.
- **Sound.** The clash plays from the first contact until the foe breaks (`auto:fight-clash:ID`).

### Operations and the journal (`src/studio/`)

Editor and agent change scene files through the same named operations (#297), never by writing JSON by hand. `src/studio/ops.ts` is pure: `applyOp(files, op, who, ctx)` changes the scene files in memory and returns each change as `{ scene, path, old, new }`. The same operations on the same files give the same bytes. A scene is written as `JSON.stringify(file, null, 2)` with a newline at the end.

A target is a path into the file, segments joined by `/`. In a list a segment matches an element's `id`, otherwise it is an index from 0: `groups/hanno/keys/1`, `camera/0`, `places/crossing`, `texts/2`.

| Operation | Fields | Does |
|---|---|---|
| `new` | `scene`, `value` (a whole scene file) | A new scene: the agent's first pass from a brief (#300). Refused if the scene exists or holds anything locked; undo and discard take it away again |
| `move` | `target`, `to` (a place) or `by` (metres east, north) | A place's `at`, a camera key's `look`, a text's or flash's `on`, a text's `screen`, an arrow's two ends, a group key's `line` or `points` as a whole (a route key: its `shift`), or a whole group in every key and every place its intentions name (`start`, `at`, `via`) |
| `retime` | `target`, `at`/`from`/`to`/`seconds`, or `by` seconds | Sets times, or shifts them and keeps them written as beat plus offset (`"zwei +1.5"`). A group shifts with all its keys, `afloat` spans and intentions (`from`, `to`, `contact`, `vanish.at`); an intention with its `contact` and `vanish.at`. A keyed list stays in time order |
| `replace` | `target` (`groups/ID`), `element`, `side?` | Draws the group as another catalogue element and keeps place, times, side and evidence. A counter drops `size`, and the note says so |
| `key` | `target` (`camera`, `time`, `realms`, `moods`, `route/keys`, `snow/keys`, `groups/ID/keys`), `key` | Merges into the key with the same `at`, or puts it in time order |
| `fight`, `volley` | `fight` / `volley` as in the scene file | Adds one |
| `cut-to-stage` | `from`, `to`, `why` | This scene gets an `on_screen` span, and the other scenes of the same script that have spans give that time up |
| `lock`, `unlock` | `target` | **Owner only** |
| `add`, `remove`, `set` | `target` (a list or an object), `value`, `index?` / `field`, `value` (null removes it) | Anything else: a text, a group, a note, a fact on an element |

Every operation leaves a scene the renderer can read (`resolve` in `src/scene/model.ts`), or it is refused and changes nothing. An agent's operation that would change, reach into or remove a `"locked": true` object is refused. **The owner's hand is locked** (#299, #300): what the owner moves, retimes, replaces, keys, sets or adds gets `"locked": true`, so the agent's next pass leaves it.

`src/studio/journal.ts` (`Studio`) applies operations as a **batch**, all or none, and writes each one to the journal with who made it (`owner` or `agent`), when, and each old and new value. The journal lives in `.studio/session/`, outside git: `journal.json` holds the applied entries and the undone ones, and `snapshot.json` holds each touched scene's text and sha256 from its first touch. With `skipLocked`, an agent's operations on what the owner locked are left out and listed, and the rest of the batch applies: the agent's later pass over a scene the owner adjusted. **Undo** takes back the last batch whole, and **redo** applies it again. In the editor, undo asks before it takes back a batch the agent made (`undo({ by })`), and every action carries the sha256 of the scene file the page last saw: the server refuses one that rests on an older file, so trying again after a lost answer never makes a change twice. The page asks the server every second or two, loads a scene that changed, and says who changed it. The checks and refusals stay English in the command line and the files; the editor says them in German through `src/studio/german.ts`, so a new message gets a line there. **Discard** writes every touched scene back as it began and ends the session. **History** lists the entries, by scene or by author. A scene changed from outside since the journal last wrote it is never overwritten unasked; only `discard --force` puts it back.

**What the editor keeps.** The ground is worked out in a background worker (`src/web/block-worker.ts`) and kept while you edit; an edit only reads the scene again. Nothing drawn is saved to disk: `data/cache/painted` of the old look may be deleted. The sound is worked out in a thread of its own (`src/sound/thread.ts`), and so are the checks after an edit (`src/studio/checks.ts`).

**Studio tools** (#298): `npm run studio -- list`, `inspect SCENE [TARGET] [--at S]`, `op BATCH.json [--dry] [--note TEXT] [--skip-locked]`, `ready SCENE…` (whether the scene may go to the owner: the check, pace, ground on the built stage, one empire in one colour; and whether its brief is approved), `history`, `undo`, `redo`, `discard`, `check SCENE…`, `still SCENE S…` (into `renders/studio/`), `clip SCENE FROM TO [--fps N]` (frames and an mp4 where ffmpeg is). A batch is a list of operations, or `{ "note", "ops" }`. It applies as the agent's, all or none, then pace and ground are checked on what changed. You review the agent's batches with `history` before you keep the session. `--who owner` needs the owner's own terminal. `node src/studio/mcp.ts` serves the same tools to an agent over MCP (stdio). Through it everything is the agent's, so it can never unlock or change what the owner locked. Register it with `claude mcp add studio -- node src/studio/mcp.ts`.

### Takes: `content/takes/ID.json`

The agent's answers to the owner's pins (#302, decided 15 Dec 2026: pins and takes on the Episode pages first). A take is a branch of a scene written as an operation batch; it never changes the scene by itself. Types and functions in `src/studio/takes.ts`.

| Field | Means |
|---|---|
| `format` | 1 |
| `scene` | The scene the take changes (a cut may change other scenes of its script too) |
| `set` | Takes that answer the same pins share a set; the page shows them together |
| `label` | `A`, `B`, `C`… within the set |
| `note` | What the take tries, in one sentence for the owner |
| `answers` | The ids of the owner's comments (pins) it answers |
| `seconds` | Where to compare: each pin's second, and any other second the take changes |
| `base` | sha256 of the scene file the operations were made on; when the scene changed since, the take says so and is shown on the scene as it is now |
| `by`, `made` | `"agent"`, and the date |
| `ops` | The operations ([above](#operations-and-the-journal-srcstudio)); `lock` and `unlock` are refused |

- **Objects.** The owner keeps things one by one: each group (`groups/ID`), each named place (`places/NAME`), and every other field whole (`camera`, `texts`, `fights`, `on_screen`…), because lists without ids change their indexes. A pick names `SCENE:OBJECT`.
- `npm run studio -- takes [SET]` applies each take in memory to the scenes as they are and lists what it changes, object by object. A take is an error when its operations are refused, when it changes something the owner locked, or when the file is incomplete.
- `npm run studio -- take-stills SET [--clips]` draws the set at its seconds into `renders/takes/SET/`: `now-S.png` for the scene as it is and `LABEL-S.png` for each take, each take from a copy of the project whose scene is the take's (`takeRoot`), with the project's renderer. With `--clips`, also `LABEL.mp4`, a short low clip from a second before the first compared second to a second after the last. `npm run pages` copies them beside the page.
- **On the page**, a storyboard shows the takes on its scenes after the round box: the pins they answer, each second as an A/B frame (buttons switch between the scene as it is and each take, in the same place) and side by side, the clips, and a table of what each take changes, with a choice per thing: "as it is" or a take that changes it. "Keep my picks" saves a request `{ to: "take-picks", set, picks: { "SCENE:OBJECT": "A" | null }, at }` (as `notes/PAGE~req~take-picks~AT`).
- `npm run studio -- pick PICKS.json` (`{ set, picks, note? }`) applies the picks as one batch in the journal: per scene, one `set` per top-level field that changes, so undo takes the picks back whole. Whatever is "as it is" or not named stays. The designer then keeps the session in a pull request and writes back `issues/ID` `{ picks: { AT: { pr } } }`, so the page links it.

### What changed in a session (#259)

`npm run studio -- changes` lists every object changed since the session began (the last kept version) with who changed it: `owner` and `agent` from the journal, `outside` when no journal entry explains it (a plain edit). An object the owner locked that the agent or an outside edit changed is an error. `npm run studio -- reject SCENE:OBJECT…` puts those objects back as the session began, as one batch; accept is keeping the session.

### The owner's corrections teach the agent: `content/corrections/BRIEF.json` (#260)

When the owner keeps a session in the editor (#248), keep records his corrections in it and puts the files in the same commit as the scenes (`recordCorrections` in `src/studio/corrections.ts`); the editor says how many. `npm run studio -- corrections [--why TEXT]` does the same by hand. It adds the owner's corrections in it to the file of each brief the scene is drawn for: `{ format: 1, brief, corrections: [{ id, brief, version, scene, object, how, boxes, what, why?, at }] }`. A correction is one object and one kind: `hand` (the owner's own operations), `pick` (his picks from takes), `reject` (the agent's change he rejected) or `lock`. `boxes` are the storyboard feedback boxes it falls under (a move: `logic`; a retime: `pace`; a replace: `off-style`; the camera: `camera`; texts: `read-time`; a lock: `keep`; an edit of the owner's also gets `keep`, because it locks what it touches, #300); `what` lists the changes. Ids come from what changed and when, so recording the same session twice adds nothing; `--dry` shows them without writing.

- `npm run storyboard -- round STORE.json` adds the corrections no version has answered yet to the Scene issue of the brief's next round, under "What the owner corrected in the studio", with their ids among the issue's `comments`.
- A version answers a correction as it answers a comment: in `changes[].replies`, by the correction's id.
- `npm run storyboard -- lessons BRIEF` prints every correction on the brief as rules, grouped by box, the unanswered first. **The scene designer reads it before each new version** of a storyboard or scene, does not undo what the owner corrected, and does the same where the same thing comes up again.

### Sound while editing and in review (#334, #328)

The finished film's sound ([finished-film](design/finished-film.md)) is heard while the scene is made, before its parts exist. `src/sound/plan.ts` lays a scene's **sound plan** on its beats: three tracks, `voice` (the studio's voice per beat from `renders/voice/SCRIPT/BEAT.wav`, 16-bit PCM, where #116 has made it, else a placeholder murmur over the beat's spoken stretch), `sound` (the scene's cues, below the scenes table: each from its file in the sound catalogue, looped with a crossfade when the cue is longer than the file, faded in and out, as loud at its peak as every other sound before its gain; Ogg files decoded by ffmpeg with one thread and bit-exact flags; a placeholder where a sound has no file yet) and `music` (the script's music per part, below; one bed from a placeholder take, `ruhig`, `draengend` or `dunkel`, where the script has none), with levels to start from and the music ducked 12 dB under every voice clip. `src/sound/render.ts` renders a stem per track; placeholders come from a seed, so the same plan gives the same bytes. The plan says which tracks are still placeholders, and every player says so.

- **Preview and editor** (`npm run preview`, `npm run studio`): a sound bar under the play bar. Play starts the stems at the slider's second and the picture follows the sound's clock; dragging the slider, the timeline or the arrow keys plays a quarter-second snippet; Stimme, Geräusche and Musik mute a track; the music take can be switched while playing. The server gives `GET /sound/plan?scene=` and `GET /sound/stem?scene=&track=` (WAV), rendered once per plan; an edit that changes the beats renders again.
- **Episode pages** (Storyboard tab, "Listen"): the storyboard's scene as a mix per music take (`sound/SCENE/TAKE-HASH.mp4` beside the page, AAC from ffmpeg; `npm run pages -- OUT --no-sound` leaves them out), with the beat and its still at the second. Switching the take keeps the second, so takes are heard side by side. **Comment on this second** opens the feedback form of the beat at that second with "Voice or sound problem" ticked; the comment carries `t: [s, s]` and `heard: { scene, take }`. **Use this music** saves a request `{ to: "music-pick", brief, version, scene, take, at }`. Both go with the next round: the round's Export issue lists the heard seconds and, under "Music picked", the last pick per scene.
- **Picks become defaults** (#260): Export records a pick with `npm run sound -- pick BRIEF SCENE TAKE [--why TEXT]`, a correction `{ object: "music", how: "pick", boxes: ["sound"], what: ["music take TAKE"] }` in `content/corrections/BRIEF.json`. A scene plays the take picked for it; a scene without a pick plays the take picked most often anywhere. `npm run sound -- lessons` prints every sound correction on every storyboard. `npm run sound -- plan SCENE` lists the clips; `npm run sound -- wav SCENE OUT.wav [--take T] [--mute TRACK…]` writes the mix.

Cues in the scene file (#324) and music per part (#325) are built: see the scenes table and the next section.

### Music per part: `content/music/SCRIPT.json` (#325)

The agent proposes the music of a script part by part; the owner picks by ear. `src/sound/music.ts`.

- **The file**: `{ format: 1, script, episode, why, sections: [{ part, from, mood, takes, mark? }] }`. A section starts at the beat `from` and lasts until the next section. The first section of a part starts the part; another section of the same part is a **marked beat**, where the music may change inside the part, and says why in `mark`. Music changes nowhere else. `mood` is the part's mood in words, from the series brief and the episode's tone; `why` says how the moods were chosen. `takes` are two or three music sounds of the catalogue, the best first.
- **Takes**: take A plays every section's first track, B the second, C the third (the last a section has, where it has fewer), so the takes are heard side by side at the same second in the preview, the editor and the Episode pages (a mix per take). Once the owner has picked, `picked` plays each section's pick (the first take where none) and is the default.
- **The owner's pick is on the episode**: `music.picks` in `content/episodes/ID.json`, `[{ section, sound, at, why? }]` (a section's id is its part, or `part@beat` for a marked beat; the last pick per section wins). Export records it with `npm run sound -- pick BRIEF SCENE TAKE [--part SECTION…] [--why TEXT]`: the track that take plays, in the sections named or in all of them.
- **In the plan**: neighbouring sections with the same track are one clip (the music does not restart); two tracks cross over 2 s at the boundary; a section longer than its track loops it with a crossfade; the music fades in at the start and out at the end, and ducks 12 dB under every sentence of the voice, coming up in the pauses. Music files are decoded like the cues (ffmpeg, one thread, bit-exact), so the same picks give the same bytes.
- `npm run sound -- music SCRIPT` lists the sections with their seconds, moods, takes and what plays. **The check** refuses a section off the script's beats or out of order, a first section that is not the script's first beat, a part not the episode's, out of its order or skipped, a change inside a part without `mark`, fewer than two or more than three takes, a take that is not a music sound of the catalogue or is still wanted, and a pick on the episode for no section or not one of its takes.
- **Where the music comes from**: open licences for now (the owner, 15 Dec): Kevin MacLeod's tracks from incompetech.com under CC BY 4.0, in `content/sounds/` as `music-*` with their credit lines.

### The mix and its measures: `npm run sound -- mix SCRIPT` (#326)

The whole script's sound, rendered from its scene files, its voice files and its music by fixed code (`src/sound/mix.ts`), then measured as a viewer would hear it (`src/sound/measure.ts`) and fixed before the owner listens.

- **Rendering.** The scenes are cut as the film cuts them (`on_screen`, src/film/cut.ts); each scene's sound plan is rendered at 48 kHz (voice files resampled by windowed sinc) and every shot takes its stretch, the two scenes crossing over 20 ms at a cut. The voice runs on the script's clock in every scene. The mix is mono, played on both channels, and measured that way. Two renders give the same WAV bytes on the same setup (the report's `wav_sha256`).
- **Measures** (`TARGETS` in `src/sound/measure.ts`; numbers checked on the Rhône half, 16 Dec): integrated loudness after ITU-R BS.1770-4 / EBU R128 (the K filter, 400 ms blocks, both gates; within 0.05 LU of ffmpeg's `ebur128` on the Rhône half), aim −14 ± 1 LUFS; true peak 4× oversampled, the WAV at most −2.5 dBTP so that the AAC file stays below −1 dBTP (the encoder raised the Rhône half's peak by 0.95 dB); the limiter at most 6 dB deep; per **sentence** (a beat's voice split at its longest pauses, one fewer than its sentences) the music at least 15 LU and music and sounds together at least 10 LU under the voice, both measured over the spoken frames; silences below −45 LUFS longer than 1 s (none can be planned yet, so every one is found); clipping; a sound or a change of music that starts mid-word (speech within 40 ms on both sides); a voice file clipped where it was made; sounds per minute.
- **Fixed by code**, each line in the report: the voice evened out as a narrator's chain does (3:1 above 6 dB under its loud frames, 2 ms in, 60 ms out, made up to its own loudness again; on the Rhône half it took the limiter from 6.2 to 4.75 dB deep); a sentence whose music or bed sits too close is lowered under that sentence (0.3 s ramps) until the margin holds; the whole mix is brought to −14 LUFS and a true-peak limiter (5 ms ahead, 100 ms release) holds the peaks.
- **Left to fix** are findings with a second and what to change in the files (move a cue out of a word, close a gap in the beats). The command exits with 2 while any is left.
- **Output**: `renders/mix/SCRIPT[-FROM-TO]/mix.wav`, `report.json` (`MixReport`) and `report.md`. `--from S --to S` mixes and measures a part; `--take T` plays one music take everywhere.
- **The review cut**: `--onto renders/films/FILM.mp4` takes the film's span from its `report.json`, lays the mix under the picture (picture copied, AAC 192 kbit/s, the mono mix on both channels at full level, one thread, bit-exact flags: the same file twice) as `FILM-sound.mp4`, measures the encoded sound again (`encoded` in the report) and writes the report beside it as `FILM-sound.mix.md`, to be shown with the cut.
- The report names the tracks that are still placeholders (a sound without a file yet, the voice where #116 has not made it).

## Films: `npm run film` (#15, #332)

`npm run film -- SCRIPT [--from S] [--to S] [--size 3840x2160] [--fps 30] [--workers N] [--chunk FRAMES] [--out FILE] [--card]` renders the film of a script into `renders/films/` (outside git), silent, at 4K and 30 frames a second unless said, in the [block style](block-drawing.md). Code: `src/film/` (cut and chunks pure in `cut.ts`, the runner in `film.ts`), the page `src/web/film.ts`.

- **The cut.** The scenes that tell the script (`"script"`) are cut by their `on_screen` spans; the one scene without spans fills the rest. Overlapping spans, a gap no scene fills, or two scenes without spans are refused. Frame `i` shows second `i / fps` of the script's clock.
- **Chunks.** Runs of frames of one scene, cut at every change of scene and every `--chunk` frames (300 unless said) counted from the film's first frame. They follow from the scenes and the frame rate only, never from `--workers`.
- **Workers.** Each worker is one headless Chrome (GPU off, the rendering flags of AGENTS.md) that asks for a chunk, draws its frames from the scene file and the second alone, and sends each frame out as a Blob of raw pixels; its encoder (ffmpeg, libx264, one thread, fixed settings, bt709, a key frame at the chunk's start) writes the chunk. Workers take the chunks of one scene in a row, so a page paints a stage as seldom as it can.
- **Join.** The chunks are joined in film order without encoding again (ffmpeg's concat, `-c copy`). No frame is dropped or doubled at a border, and the frames on both sides are the ones a single run encodes, so a border cannot show.
- **The same bytes.** One worker and eight give the same file on the same setup (`tests/film.test.ts` renders with one and three).
- **DRAFT.** While a scene of the cut is a `draft`, every frame carries a red DRAFT mark at the top right. Facts below verified and test content are checked by the release command (#327), not here.
- **`--card` measures.** It draws with the machine's graphics card and marks every frame TEST: films stay off the card until the owner decides ([decisions](decisions.md), 26 Dec). To test a machine, render the same seconds twice with a restart in between and compare the `sha256` in the reports; `drawn_by` says what drew.
- **The report.** `FILM.report.json` beside the film: the shots, frames, chunks, workers, wall time, seconds of rendering per minute of film, the machine (cores, memory, Chrome, ffmpeg) and the film's sha256.

### What a 4K minute costs

**In blocks**, measured 26 Dec 2026 on seconds 118 to 120 of the Rhône film (campaign map, cut, river mouth), cloud container with 4 cores and 16 GB, no graphics card. Short samples: the numbers are rough.

| | 1920 × 1080 | 3840 × 2160 |
|---|---|---|
| Sample | 60 frames, 1 worker and 3 | 6 frames, 2 workers |
| A frame per worker | 2.2 s alone, 2.5 s beside two others | about 7 s |
| 20 minutes, reckoned | about 8 to 9 hours with 3 workers | about 36 hours with 2 workers |
| Memory | not measured | 4.2 GB for both browsers |

One worker and three gave the same file. **So a 20-minute film at 4K does not fit into one night on this machine without a card.** The owner's PC was not measured: with its card the trial drew a 4K picture in about 29 ms ([trial](design/block-renderer-trial.md)), without it nobody knows.

### Cards: `npm run film -- cards EPISODE [CARD…]` (#333)

Every episode opens and ends the same way, made from its episode file and the series outline alone (`src/scene/cards.ts`, drawn by `src/web/cards.ts`). A card is a short scene on the campaign stage: the scenes' renderer draws the map (in blocks, without the cities' names behind large letters, the realms of 218 BC, a slow camera move), and the card's words stand on top in the theme's letters. It claims nothing: the words are the episode's own number, title and part titles.

| Card | Length | What it shows |
|---|---|---|
| `intro` | 6 s | The intro sting of every episode: take C (the owner's pick, 16 Dec, for now). `film -- cards EPISODE intro-a intro-b intro-c` draws the three takes to compare: (a) HANNIBAL in gold closing up, a gold rule drawing under it; (b) a sheet unrolling with the name in ink; (c) the golden light, the rule first, the letters rising one by one |
| `title` | 5 s | "Folge N" over the episode's title in gold |
| `chapter-PART` | 3 s | A sheet in the lower left: "Kapitel N" and the part's title, for every part but the cold open and the title |
| `end` | 20 s | "Nächste Folge", the next episode's title and number (by `number` in `content/episodes/`) in the upper left; the boxes YouTube's end-screen elements take stay free (`END_FREE`: two videos on the right, subscribe at the lower left; our layout, placed by hand in YouTube Studio) |

Each card goes to `renders/films/cards-EPISODE/CARD.mp4` with its report. The release master (#327) places them between the shots.

## Briefs: `content/briefs/ID.json`

The visual brief, the storyboard of one script ([#113](https://github.com/ChrisKre/hannibal-studio/issues/113), [production-roles](design/production-roles.md#the-storyboard)); first written for the Rhône pilot (`rhone-uebergang`). Types in `src/scene/brief.ts`.

| Field | Says |
|---|---|
| `script`, `episode`, `scene` | What it boards, which episode page shows it, and the scene its stills are drawn from |
| `version`, `fidelity`, `changes`, `approved` | Raised by every pull request that changes it; `board`, `animatic` or `film`; what each version changed, which issues it answers (`answers`) and, in `replies`, each of the owner's storyboard comments by its page id with `state` `answered`, `declined` (with `why`, required) or `open`; set only in a pull request the owner approves |
| `header` | `stages`, `theme`, `light`, `counters` (from the block style on: the units, their kinds and sides), `standards` (from the block style on: who is a portrait, who a round piece), `effects`, `needs` (what the ground lacks), `open` (looks still open in style.md) |
| `beats[]` | Per beat: `made_from` (`beatHash` of the beat's text, `see`, facts and `without_fact`: the card says when the script moved on), `stage`, `still` (the scene's second drawn for the card), `camera` (`start`, `end`, `why`), `happens`, `layers`, `cast` (below; the old free-text `units` of versions 1 and 2 still reads), `cast_approved`, `time` (`light`, `hour`, `sure`: `fact` with `facts` or `assumed` with `why`), `effects`, `words` (on screen), `sound`, and `sources`: each element with its tag, `fact`, `reckoned` (worked out from facts, said on screen), `assumed` or `invented` (for the picture only), and its facts or why; `changed_in` (the version whose drawing last changed the card) and `kept` (the owner said keep it: later versions leave it alone unless its beat changes) |

The episode page shows it as the **Storyboard** tab: the header, then a card per beat with its still, a tick and comments (`on: "board:BEAT"`, and `"board"` for the whole board). `npm run pages -- OUT` copies each card's still from `renders/scenes/SCENE/` to `OUT/stills/EPISODE/vVERSION/BEAT.png` when it has been drawn; publish with `publish_files` in patch mode so the earlier versions' stills stay, because a card with `changed_in` equal to the version shows the previous version's still beside its own. `npm run check` refuses a decline without `why` and a `changed_in` that is not a version (`replyProblems`). Not built yet: the rest of the brief's check and the size rule's treatment of `content/briefs/` as big (#113).

### Cast lists

A card's `cast` lists everything on screen in its beat, one entry per thing (#185, [scene-elements](design/scene-elements.md)). The owner approves the cast as text before any still is drawn.

| Field | Meaning |
|---|---|
| `id` | The thing's name in the beat; the same thing keeps its id across beats (`heer`, `boote`) |
| `element`, `side` | An element of the catalogue and whose it is; `side` may be left out only where the element has one side or any |
| `count` | How many are drawn, 1 by default. A counter (`count_means: one-body`) is always 1: two bodies are two entries. For props a count is never a number |
| `for` | The body it stands for: an entity (`content/entities/`) or a name the sources give |
| `params` | The element's parameters, within their ranges (`size`, `facing`, `seconds`) |
| `do` | Verbs of its element (`appear`, `move`, `cross`, `rout`…); an empty list: it stands there. At least one entry of a beat must do something |
| `where` | Where, in words, for the owner: a named place, a bank, a relation to another entry |
| `place` | The same place in words the code reads (#187, `src/scene/placement.ts`): `at` an anchor (a place of the scene or the stage, or `river:KM`, KM up the stage's main river from the sea), `side` (`east-bank`, `west-bank`, `on-water`, or `at-sea`: the nearest open sea, joined to the stage's edge so a lagoon does not count, with `inland_m` of sea all round, 1000 when left out), `up_km` (up the river, negative down), `inland_m` (from the water's edge on a bank, 300 when left out), `line` (`n`, `along`: `river` or `across`, `spacing_m`), `shift` (`m`: metres east and north, only with `why`). `npm run place -- BRIEF` resolves every placement on the built stage, step by step, and names what stands wrong: a boat, ship, raft or swimming horse on land, a counter, camp, fire or elephant in the water (unless it crosses); a point outside the card's picture (the scene's camera at the card's `still`); two entries closer than a counter's footprint (14 layout units) at that camera (smoke, flashes, fire and camps may sit on what they mark). On the Storyboard tab, "Show where each thing is placed" draws each entry's points over the still, its id at the first, its words and problems on hover, and the problems along the bottom. The designer never writes a coordinate |
| `facts`, or `tag` + `why` | What it rests on: facts, or `reckoned`, `assumed` or `invented` with the reason |

`cast_approved` is `{ hash, at }`: the designer writes it from the owner's tick "Cast is right" on the card (`on: "cast:BEAT"` in the page's store), with `castHash` of the cast then. `npm run check` (`castProblems`) refuses elements, sides, verbs and params the catalogue does not have, a counter counted as more than one body, an entry with neither facts nor a tag and a reason, an unknown fact and a beat where nothing does anything; it warns at more than eight counters in a beat (the counter rule, a proposal), at parked elements and at a cast changed since it was approved.

## Elements

`src/scene/elements.ts` is the catalogue of everything a scene or a cast list may show (#182): per element its `family` (counter, prop, sign, line, effect, word, light), what it is and stands for, what a count of it means, its sides, params and verbs, its layer and scale, the drawing function in `src/web/frame.ts`, a `status` (`proposal`, `draft`, `parked`; approval is the owner's release, below), a `version` and where its look is decided. `npm run elements` prints it; `--json` for tools.

**The block style's pieces** stand beside it in `src/scene/block-elements.ts`, with test pictures from the prototype (`docs/style/blocks/`) and what each rests on. A piece with `built_as` is drawn today as that catalogue element, which is what a scene names. The others are planned: no renderer draws them, and no scene and no cast list can name them.

**In use** means: the studio draws it today and a scene may name it ([#500](https://github.com/ChrisKre/hannibal-studio/issues/500)). The Episode pages' **Visual elements** shows those; the planned pieces, and the elements the renderer does not draw at the moment (`NO_CANVAS` in `src/scene/canvas.ts`), stand apart at its end. The painted look's elements are on a page of their own, **Old elements** (`#legacy`), from `content/elements/legacy.json`: a record for the owner, and no agent takes anything on it as a model. Their pictures exist only on the published pages, at `stills/elements/`; never remove them there or publish over them.

**Canvases** (#183): `npm run elements -- canvas [ID…]` draws each element alone with the film's own renderer (`src/scene/canvas.ts`): an ordinary scene made in a temporary folder on open ground east of the Rhône crossing (stage `rhone`, which must be built), cut three times, `far` (40 km wide), `middle` (12 km) and `close` (3 km), with the element on every side it may have, the ends of its `size` and its four facings in rows below, each cell named. Flashes, smoke and arrows are struck or grown just before the picture; `light` shows day, evening and golden, `night` evening then night. The pictures go to `renders/elements/ID/ZOOM.png` (not in git) with their hashes; `npm run pages` puts them as WebP at `stills/canvas/ID/vVERSION/ZOOM.webp` beside the page (ffmpeg needed), and the Episode pages show them on the **Visual elements** page (`#elements`, `#elements/ID`): the overview (status, version, where used, comments), then a card per element with its canvas, a tick "Looks right" and comments (`on: "element:ID"` in the store's `episodes/elements`; read by hand until the Read run reads them). The realm elements (`realm.plate`, `realm.ally`, `realm.name`, `realm.spotlight`, #214) are drawn on the `campaign` stage instead, at the 218 BC snapshot, cut at the whole western Mediterranean, Italy and a close place of their own; the spotlight's cuts lift Carthage, Rome and Roman Italy (a realm element is skipped while that stage is not built). `day-scroll`, `volley` and `realm.name` have none: nothing draws them at the moment. Props now take the colour of their side (`neutral` is plain wood, a proposal). Each run records the pictures' sha256 in `content/elements/canvases.json` (in git), with a hash of the drawing code they were drawn with (`DRAWING_CODE` in `src/scene/release.ts`). The canvases are the same bytes on the same setup, so a redraw without a change of code gives the same hashes. Not built yet: each verb as a short loop, the history of versions side by side.

**Release** (#184): the owner approves an element's look with `npm run release -- ELEMENT [NOTE]` in his own terminal (it refuses to run without one, and the guard refuses it and `content/releases/` to assistants). It shows the element's pictures and their hashes, asks for the element's name, and writes `content/releases/ELEMENT.json` (`element`, `version`, `hash` of its pictures, `at`, `note`). An element is **released** while its release names the catalogue's version and the pictures in `canvases.json`; a changed picture or a new version makes it **lapsed**, and it goes back to the owner. A tick "Looks right" on the page is a note, not a release. `npm run check` warns at a lapsed release, at canvases drawn with older drawing code or another version, and at a scene that is not a `draft` (a film) using an element not released; the last becomes an error when the first film of the Alps video is cut. The Elements page shows each element's release state and the command.

### Sounds (`content/sounds/ID.json`)

The sound catalogue (#323, [finished-film](design/finished-film.md)): every sound effect, ambience, sting and music track a film may use. A sound is treated like a source: recorded, hashed, licensed, released. `npm run sounds` lists it (`--json` for tools); the code is `src/sound/catalogue.ts`.

- **An entry**, one file per sound: `id` (the file's name), `kind` (`effect`, `ambience`, `sting`, `music`), `what` (what one hears), `stands_for` (what it stands for in a film), `status` (`wanted`, `proposal`, `draft`; approval is the owner's release), `version`, music's `mood` and `tempo` (beats per minute, 0 for free time), `gesture` (a sound that suggests something no source says, such as a battle horn, #324), `for` (the scenes it was wanted for), `note`; once it has a file: `file` (`ID.EXT`), `library`, `sha256`, `seconds`, `source` (`site`, `page`, `download`, `author`, `title`, `fetched`, and for a paid library or a generator its plan's `terms`), `licence`, `credit` (the description's line when the licence asks for one).
- **A wanted sound** has no file yet: it says what is needed and for what. Nothing may use it.
- **Where the file lives**: `content/sounds/files/ID.EXT` (in git) when its licence lets the file be shared; `HANNIBAL_LIBRARY/sounds/ID.EXT` with `"library": true` when it does not (a paid library). Like the books, a render that needs such a file needs the private library.
- **Licences** are judged once, in `LICENCES` in `src/sound/catalogue.ts`: CC0, public domain, CC BY 3.0 and 4.0 and the studio's own are allowed; CC BY-SA (set to pictures it is an adaptation, so the whole video would be BY-SA), CC BY-NC and Sampling+ are refused. A licence not in the list is refused until someone reads it and adds it.
- **The check** refuses a sound without a licence that allows videos that earn money, without its source, a licence that asks for credit without `credit`, a file that changed since it was hashed, a missing file, a shared file whose licence forbids sharing, and any file in `content/sounds/files/` that no entry names. A file in the private library is named as not checked where HANNIBAL_LIBRARY is not set.
- **Taking a sound**: write the entry first (`wanted`), then `npm run sounds -- freesound ID PAGE` reads a Freesound sound page (author, title, licence; refused if the licence does not allow monetized videos), downloads its high-quality preview (Ogg Vorbis, about 192 kbit/s; the original needs a Freesound login) and records it; for any other source place the file and run `npm run sounds -- record ID`, which hashes it, records its length and raises the version when the file changed. `npm run sounds -- fetch [ID…]` downloads shared files that are missing from their recorded address and refuses one whose bytes differ from the hash.
- **Release**: the owner releases a sound as he hears it with `npm run release -- sound:ID [NOTE]` in his own terminal (it refuses without one; the guard refuses it and `content/releases/` to assistants). It writes `content/releases/sounds/ID.json` (`sound`, `version`, `sha256`, `at`, `note`). A new file or version makes it **lapsed**, and the check warns.
- **The Sounds page** (`#sounds` on the Episode pages, beside the Elements page): every sound with a player (an MP3 copy made by `npm run pages`, which every phone plays), what it is and stands for, its source, licence, credit and release state, a tick "Sounds right" and comments (`on: "sound:ID"`, page `sounds`).

### Storyboard feedback

Decided by the owner on 8 Dec 2026 ([#158](https://github.com/ChrisKre/hannibal-studio/issues/158)); the boxes live in one list, `BOXES` in `src/scene/feedback.ts`, which the page reads through `data/pages.json`. The tab opens directly at `#ID/storyboard`.

- **Per card**, "Feedback" opens a form: boxes in six groups (Keep; True to the sources; Story and clarity; Look; Motion and timing; Technical, shown only from `animatic` on), each saying what the designer does with it; Pace asks too fast or too slow; **Must change** or **Suggestion**; **About**: the whole card or one element its "Rests on" names; at `animatic` and `film`, **from** and **to** in the scene's seconds (prefilled with the beat's span); free text. A comment needs a box or text.
- Saved like other comments (since 8 Dec 2026 as their own document under `notes/`, see below), with more fields: `{ id, on: "board:BEAT", text, at, boxes, choice?, must, element?, t?: [from, to], brief, version }`.
- **Pins** (#301, decided 15 Dec 2026: pins and takes on the Episode pages first): "Pin a spot" on a card's picture (its still, or its second picture), then a tap on the spot, on the phone or the desktop. The pin goes with that card's feedback comment as `pin: { scene, t, at: [east, north] (stage metres), frac: [across, down] (0 to 1), picture: "still" | "also" }`: the scene and second of the picture, and the stage point the scene's camera saw under the tap (`pinPoint` in `src/scene/feedback.ts`; the page runs the same sum, a test holds them together). The page data gives each picture its camera (`view`, `also_view`); a picture whose scene cannot be loaded when the page is built takes no pins. Saved pins are drawn on the picture, numbered, for everyone who opens the page; they go to the designer with the round like any comment, and the round's issue names each pin's scene, second and stage point. `storyboard round` names a broken pin.
- **A round** ends with "Send to the designer": a request `{ to: "storyboard-round", brief, version, at }`. Comments wait on the page, marked "not sent yet", until then.
- Each comment then shows its state: not sent, sent, in issue #N, and once a version answers it, `answered in vN`, `declined in vN: why`, or `still open`. Comments on cards that no longer exist are listed above the board. Cards show "changed in vN" and "kept".
- **Where the page saves (since 8 Dec 2026):** each comment, tick and request is its own document, `notes/PAGE~KEY` = `{ page, kind: "comment" | "tick" | "request", on? (a tick's), item, saved }` (KEY: the comment's id, `tick~ON`, or `req~TO~AT`). The page never rewrites a whole `episodes/ID` document any more, so one save cannot overwrite another, and it loads with three reads (`episodes`, `issues`, `notes`), because dozens of reads at once can trip the store's rate limit; that is the likely reason the owner's storyboard feedback of 8 Dec never arrived. The older `episodes/ID` documents stay and are read as before; a page's notes are both together. A save that fails names the store's error code on screen, with Retry.
- **The series plan** (#233): each arc, block and idea has a comment box and a tick **Agree**, saved like the storyboard's as `notes/series~KEY` with page `series`, whichever page they were written on, on `series:ARC`, `series:EPISODE:BLOCK` or `series:idea:ID`. Under each comment the page shows the issue it went into and the showrunner's answer from the plan's `replies` (answered, with the run that changed it, or declined, with why). `npm run storyboard -- series STORE.json [DATE]` drafts the night's one issue for the showrunner (`{ title, labels, body, comments, ticks }`, or `null` when nothing is new; STORE.json is `{ notes: <episodes/series>, issues: <issues/series>, items: <every document of notes/> }`): every series comment not yet in `issues/series`, grouped by arcs, episode blocks and ideas, with the plan's names and a link to the place on the page, and the ticks not yet listed. A comment on the whole overview (`on: "series"`) is about renaming, merging or reordering episodes and follows the general rule.
- `npm run storyboard -- round STORE.json` turns the open rounds into issue drafts (`[{ request, issues: [{ title, labels, body, comments }], kept }]`): one story per lane with work (Scene; Map for `wrong-ground`; Export for `sound`), must-change first and grouped by box, the Scene one listing the cards to keep; one `bug` for `render-bug`. STORE.json is `{ episode, notes: <episodes/ID>, issues: <issues/ID>, items: <every document of notes/> }`; the command adds the episode's `notes/` items to its old document (`pageNotes` in `src/scene/feedback.ts`). A round takes the brief's board comments saved before its request and not yet in an issue.
- `npm run storyboard -- lessons BRIEF` prints the owner's studio corrections on the brief as rules ([above](#the-owners-corrections-teach-the-agent-contentcorrectionsbriefjson-260)).
- `npm run storyboard -- note BRIEF` prints the message for the owner when a version is published: answered, declined (with why) and open counts, changed cards, what changed, and the link to the tab.

## Locked objects

Any object in `content/` with `"locked": true` belongs to the owner. The editing hook refuses to change or remove it, matching it by its `id`.
