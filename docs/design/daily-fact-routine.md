# Design topic: a daily routine that turns the library into facts

**Status: open.** Nothing here is decided except the one row marked *decided*, which is recorded in [decisions.md](../decisions.md). This page collects the owner's idea, how it meets what is already built, a first proposal, and what has to be settled. Tracked by the discussion issue [#79](https://github.com/ChrisKre/hannibal-studio/issues/79). Related: [fact-sources-and-enrichment](fact-sources-and-enrichment.md) (#46, which sources count), [book-ingest-and-fact-labels](book-ingest-and-fact-labels.md) (#49, how books come in).

**Until then nothing changes:** [routines.md](../routines.md) (Verify daily, Grow weekly, Build not switched on), the size rule and story #29 apply as they are. Nothing is scheduled and no facts are extracted for this page. Agents add findings here; they do not build on the idea or decide it.

## The idea

Raised by the owner on 6 December 2026, in their words: *"a routine that reads the parsed books and writes facts in the knowledge base … I'd like to have these routines run daily, so we can have it parse everything over time. New campaigns (e.g. Caesar, or others) will require new books and facts. It should end in a big knowledge base which learns over time. But we need to be able to set priorities for the video creation."*

Three wishes, then:

1. **Daily and unattended**, until the whole library has been read.
2. **Priorities the owner sets**, so the video being made is never starved by background reading.
3. **A knowledge base that outlives one war**: Caesar, or any later campaign, adds books and facts to the same base.

## Decided

| Decision | Recorded |
|---|---|
| **Verified facts the owner has not signed may be used in video drafts. Before a video is released, the owner approves every questionable fact it uses.** What counts as questionable is still open (below) | [decisions.md](../decisions.md), 6 Dec 2026 |

## What exists today

| Piece | What it does now | Where the idea touches it |
|---|---|---|
| Library | *The Punic Wars* (395 printed pages), *Roman Warfare* (186) and the Smith thesis (89) are passages, one per printed page, in `HANNIBAL_LIBRARY` (the project's cloud folder). *The Fall of Carthage* is a second copy of *The Punic Wars* (a proofreading witness, not new text). Both Hoyos books wait for chapter passages (#63) | About 670 unique pages to read now |
| Grow, weekly | Brings in one bounded range of free ancient text for the next video, writes about 30 facts, verifies them in the same run | The new routine is Grow made daily, fed by a queue, and reading the owner's books too |
| Verify, daily | Verifies unverified facts, fixes `partly`, looks for unlinked rivals | Stays; the new routine's facts pass through the same verifier |
| Size rule | A pull request with more than 30 facts, a withdrawn fact or a `contradiction` label waits for the owner | 30 facts a run keeps a daily pull request `small` |
| Decision of 5 Dec | "Routines grow the knowledge base for the videos on the plan, not at large" | Background reading of whole books reverses it; needs the owner's word |
| Story #29 (`ready`) | Facts that cite book and printed page, compared and verified where the library is | The first hand run of this routine is #29's work |
| Owner's review | 8 hours a week; signs `checked` in his own terminal; a random sample of about 10 facts per video | Review time, not machine time, is the limit; see the estimate |

## Estimate

Rough, not measured; the hand run (below) gives real numbers.

| | Low | High |
|---|---|---|
| Unique pages parsed now | 670 | 670 |
| Of which new to the knowledge base (hand run: 14 of about 35 statements) | about 40 % | |
| Facts per page | 3 | 8 |
| Facts | about 2,000 | about 5,000 |
| Runs at 30 facts a day | about 70 days | about 170 days |
| Machine time, drafting plus verifier | about 15 h | about 30 h |

Before the hand run: the present library becomes facts in roughly **two to six months** of daily runs. The hand run suggests fewer new facts (see findings), so less, without the owner reviewing them. Each new campaign adds its own books on top. Reviewing every fact would take the owner far longer than that, which is why the design separates growing the base from approving it.

## Findings from the hand run (6 December 2026)

One run by hand from a thread, as the rollout below asks, on *The Punic Wars* pp. 163–165 (the Island to the summit, for the Alps video). It wrote 14 facts, in the same pull request as this page. Nothing was scheduled.

| What | Result |
|---|---|
| **Library reachable** | Yes from a project thread: the cloud folder is mounted there and `HANNIBAL_LIBRARY` works. The two scheduled tasks that exist (Verify, Grow) are attached to the repository with **no folders**, so a run like them most likely cannot read the books. Not tested, because nothing was to be scheduled |
| **Yield** | 3 pages, about 35 statements. **20 were already facts**: pp. 164–165 retell Polybius 3.50–53, which is in the library with 33 facts (Goldsworthy's endnotes 39 and 40 say so). 14 new facts: 8 are Goldsworthy's own judgements (a date "probably" early November, the Island's place contested, the rearguard "probably Libyan"), 3 rest on Polybius 3.49 which the library lacks (endnote 38), 3 are also in Livy 21.31, which is there |
| **Verifier, round 1** | 6 supported, 8 partly. **Every claim was supported; every `partly` came from the hook** going beyond the page (one real error: "the last stop before the mountains", which Livy 21.31.9 contradicts) |
| **Round 2**, after one fix of the hooks | 7 of 8 supported |
| **Round 3**, a fresh verifier on all 14 | 11 supported, 3 partly. **Four verdicts changed between rounds on the same text**, all on hooks (three supported became partly, one partly became supported). The verifier is not stable at the edge of a hook |
| **Book's words in git** | Round 1's reasons quoted whole sentences of the book into `content/verdicts/`, which is in git. Thrown away before committing; round 3 was told to paraphrase the book and did. Needs a lasting fix (verifier instructions, or the packet marking private passages) |
| **Compare checks no words for books** | A fact from a private book stores no words, so `compare` only checks that the page exists. The run kept the supporting words in a reading log in the private library (`reading/goldsworthy-punic-wars-2000.json`), which no command reads yet |
| **Differences from Polybius** | Goldsworthy has snow building up **on the path** (Polybius 3.54.1: around the heights, as decided in #39); places Braneus outside the Allobroges (Livy puts him among them); has the summit speech promise loot (Polybius: friendly Gauls, where Rome lay). The snow one was written as a fact but **not linked as a rival** to `snow-lying-on-summit`, because that fact is used by the approved script and a link would add a warning there |
| **Time** | About 25 minutes of agent work for 3 pages, three verifier runs of under a minute each (about 20,000 tokens each) |

What it changes in the proposal:

- **Read the ancient text first, the modern book second.** Where an endnote names a passage already in the library, the page is mostly a retelling: the routine should take from it only the historian's own judgements, and record the rest as covered. Where the note names a passage the library lacks (here Polybius 3.49), the queue should first bring in that passage, as Grow does today.
- **The estimate of 2,000–5,000 facts is too high** for books that retell texts we have. On these pages, 14 of about 35 statements were new. Narrative chapters on the Alps or Cannae will be similar; background chapters (Roman politics, the army) less so.
- **Finding duplicates needs search.** With 33 facts the run read them all; with thousands it needs `npm run find` by topic and place (#58) before writing.
- **Hooks are the weak point.** A rule for the routine: the hook says only what the passages say; colour belongs in the script. The stop rule should count **claims** found partly or unsupported, not hooks, or round 1 (8 of 14) would have stopped the run.
- **Book facts lack a kind for a historian's judgement.** They were written as `event`, `date` or `person` with "Goldsworthy argues…"; that is #46's question (interpretation).
- **Two fixes before scheduling** (Harness): the verifier must not quote private books, and compare must check a book fact's words in the private library.
- `content/sources/` entries for book pages were written by hand; `npm run sources` covers only free documents.

## A first proposal

For discussion; nothing built.

### 1. The queue: what to read next

One file the owner controls, `content/queue.json` (name open), lists reading tasks in order. Each entry names a **document and a range** (printed pages, or chapter and section), the **campaign** and **video** it serves, a **tier**, and why.

| Tier | Holds | Who adds it |
|---|---|---|
| `now` | The pages the video in production needs (today: the Alps video, *The Punic Wars* roughly pp. 150–180, plus the Polybius and Livy ranges Grow already lists) | The owner, or a pull request he asks for |
| `next` | The next video or campaign (Cannae; later Caesar) | The owner |
| `background` | Every registered page not yet read, book by book | Filled in by the routine from the library, at the bottom |

A run always takes the first unread entry. A new campaign is a new block of entries plus its books in the library; nothing else changes. The owner reorders by moving lines, or by telling a thread, which opens a pull request.

### 2. The reading log: what has been read

The routine records each page it has read in a log (`content/reading/DOC.json`, name open): passage, its hash, date, facts written, or "nothing usable" with a reason (front matter, index, a map). The queue says what is wanted; the log says what is done. This keeps the two writers apart (owner and routine) and means a page with no facts is not read twice. If a passage's hash changes (a better text recognition), its page goes back into the queue.

### 3. One daily run

1. Read [AGENTS.md](../../AGENTS.md). **Stop** if the library cannot be read, or if yesterday's pull request is still open.
2. Take the next entries from the queue until about **30 facts** are drafted (the size rule's limit), with the `research` skill: printed page, topic labels (#58), quoted words kept in the private library.
3. **Modern books name their ancient writer.** Where the book's endnote (#55) points to Polybius or Livy and the free text is in the library, the fact cites that passage too; otherwise it is written as the historian's reading ("Goldsworthy argues…"). How far such facts count is #46's question, so the routine follows today's [evidence](../evidence.md#sources-and-documents) rules until it is settled.
4. **Against the base:** before writing a fact, look for one that already says it. Same claim from another source: add the source to the existing fact (corroboration), not a second fact. Different number, day, place or order: write a rival and link both with `disputed_by`.
5. `npm run compare`, then a fresh `fact-verifier` on its packet, as in Verify. Fix `partly` once; withdraw or leave as an open question otherwise.
6. Update the reading log and the per-book statistics.
7. `npm run check` and `npm test`; open one pull request labelled `routine`. Its body is the **daily digest**.

### 4. The daily digest

The pull request body, short: pages read, facts added (by topic and campaign), rivals linked, facts withdrawn, verifier rejections by book, contradictions raised, what is next in the queue, and the coverage so far (pages read of pages registered). `npm run status` shows the same coverage. If nothing needs the owner, the pull request merges itself and the digest is just a record.

### 5. What reaches the owner

Only what needs him, as today: `contradiction` issues where two sources disagree on something a **planned video** needs. Disagreements found in background reading become rivals and open questions; they reach the owner only when a video starts to need them. A pull request with a withdrawn fact or a contradiction waits, as the size rule already says.

### 6. Trust levels and release

| Level | Given by | Enough for |
|---|---|---|
| `compared` | The researcher, with passage and words | Nothing visible; only a step |
| `verified` | The independent fact-verifier | The knowledge base, search, **video drafts** (decided) |
| `checked` | The owner, `npm run sign` | Release, for every **questionable** fact the video uses (decided); plus the random sample of about 10 |

Before release, a command lists the facts a video uses that are verified but questionable and not yet `checked`, so the owner signs exactly those (built when the Alps video nears release, not now).

### 7. Learning over time

- **Per-book rejection rate.** How often the verifier finds a book's facts `partly` or `unsupported`, and how often its text recognition was wrong. A book that stands out is read more slowly or flagged to the owner.
- **Verifier errors.** Each fact the owner disagrees with in his sample or release check is a verifier error: recorded, and the verifier's instructions corrected, tested on planted errors it was not tuned against (as today).
- **Corroboration.** A fact named by several sources becomes visibly stronger; a fact from one modern book alone stays weaker.
- **Findings.** Surprises go into facts' hooks and `docs/findings/`, so a script writer finds them.

### 8. Guard rails

- A book is read only after its own gate, like G6 for *The Punic Wars*. *Roman Warfare*, the thesis and the Hoyos books need theirs, or the owner extends G6 to them.
- No quoted words from books under copyright in git, ever; only document, page and claim.
- **Stop and say so** if the verifier rejects more than a set share of a run's facts (first guess: 20 %), if a page's quality is below the line, or if the library's manifest does not match.
- At most one open pull request from this routine; never more than about 30 facts a run.
- Never `content/checks/`, `content/scripts/`, `content/scenes/`; never `checked`; never a verdict written by hand.

### 9. Rollout

1. The owner settles the open questions he wants settled first.
2. **One hand run** from a thread on a small `now` chunk (#29: a few pages of *The Punic Wars* for the Alps video). It measures facts per page, minutes and tokens per run, verifier rejections; the owner looks at the result. **Done 6 Dec** (findings above).
3. The two Harness fixes the run found: no book words in verdicts, and compare checking book words in the private library. Then a one-off scheduled task in this project, to see whether it can read the library.
4. Only then is the routine scheduled, beside Verify, replacing Grow. Build stays as it is.

## Open questions

| Question | Options to weigh | First suggestion (not decided) | Settled by |
|---|---|---|---|
| Where does the routine run, so it can read the library? | A scheduled task in this project, which may see the cloud folder · a scheduled task on the repository like Verify and Grow, which has no folders attached · the owner's PC mirror (PC must be on) | A one-off scheduled task in this project, as a test; the PC only if it cannot read the folder | Harness, measured |
| Background reading of whole books, or only what videos need? | Videos only (decision of 5 Dec) · background at the bottom of the queue (owner's wish) | Background at the bottom, only while `now` and `next` are empty | Owner |
| What counts as a **questionable** fact before release? | Every unsigned fact · only some: disputed (`disputed_by`), resting on one modern book alone, ever judged `partly`, read by text recognition, numbers and dates, interpretations (#46) | The listed kinds; everything else is covered by the random sample | Owner |
| How many facts a day? | 30 (the size rule) · more, with the size rule raised for `routine` pull requests · two runs a day | 30, until the hand run shows the verifier's reports stay readable | Owner, after the hand run |
| CI cannot read the books, so it cannot compare their facts. Is the routine's own check in the library enough for a pull request to merge itself? | Yes, with the check's output in the digest · no: book facts always wait for the owner (then nothing scales) · Verify re-checks them the next day in the library | Yes, with the output in the digest and Verify as a second pass | Owner |
| How are facts from modern historians written while #46 is open? | As the historian's reading only · as events when an endnote names the ancient passage · leads only, never facts | Historian's reading, plus the ancient passage where the endnote gives it | Owner, through #46 |
| How do campaigns live side by side? | One flat `content/facts/` with a `campaign` field · a folder per campaign · topic labels only | A `campaign` field, added when the second campaign starts | Research, when needed |
| Which gate lets a book be read? | One gate per book, like G6 · G6 extended to every book with a text layer · recognised books need their own | Per book, ten pages compared, as G6 | Owner |
| Where does the queue live, and who writes it? | A file in git (owner writes, routine reads) · GitHub issues · a milestone per tier | A file in git; the reading log is the routine's own file | Harness |
| What happens to a page whose facts were withdrawn? | Back into the queue · marked "read, nothing kept" | Marked, with the reason; read again only when the text changes | Research |

## What would have to change, once decided

Listed so the size of the change is visible; none of it is to be done now.

- [routines.md](../routines.md): the new routine, replacing Grow; Verify unchanged.
- [decisions.md](../decisions.md): background reading (if chosen), what is questionable, facts per day, where it runs.
- [content.md](../content.md): the queue and the reading log; a `campaign` field when needed.
- `npm run status`: coverage of the library. A release command listing questionable facts, before the Alps video is released.
- The `research` skill: reading a modern book with its endnotes, corroboration before writing.
- `.github/` and the size rule only if the facts-per-day limit changes.

## How to work on it

Add findings here as work produces them: numbers from the hand run, a page type the routine cannot read, a duplicate it missed, a rejection rate that stands out. When a question is answered, the owner decides, a row goes into [decisions.md](../decisions.md) with a link to #79, and the question leaves this table.
