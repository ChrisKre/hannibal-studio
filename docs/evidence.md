# Evidence

How the project says how sure it is. Three things are kept apart: whether an entry was **checked** (status), how well the ancient writers **support** it (grade), and where an object in a scene **comes from** (basis).

## Status

| Status | Meaning |
|---|---|
| `placeholder` | Something must still be put here |
| `from memory` | Written without a source to hand, and not checked |
| `imported` | Taken from a dataset by `./studio import`, and not compared with a source by a person |
| `compared` | An assistant has compared it with a text in the project, and names the passage and the words that support it. It stores a hash of the claim, the words and the passage, and lapses when any of them changes. This is refused while the text is missing |
| `verified` | The separate fact-verifier agent has judged it supported by its passages, seeing only the claim, the hook and the full passages. Recorded in `content/verdicts/`, it lapses like `compared` |
| `checked` | A person has compared it with a source |

`verified` is not written into the fact: `npm run verdict` records the verifier's report, and nothing else writes `content/verdicts/`. A verdict of `unsupported` blocks a commit until the fact is narrowed, researched again or withdrawn. The owner checks a random sample of each video's facts, and resolves contradictions raised as GitHub issues ([decisions](decisions.md)).

Only a person may set `checked`. It is not written into the fact: the owner runs `npm run sign -- FACT` in their own terminal, which shows the claim beside its passages and writes `content/checks/FACT.json` with the same hash. A check lapses like `compared` does. `npm run check`, the editing hooks and the pre-commit hook all enforce this. The formats are in [content.md](content.md).

> Commands written as `./studio …` below describe the old build. The current commands are in [AGENTS.md](../AGENTS.md).

A status and a grade do not replace each other. A stop can be `attested` and still `from memory`: we remember that a writer names it, and nobody has looked.

## Grades for stops and routes

Every stop and every route has one, and the map shows it:

| Grade | Meaning | Line |
|---|---|---|
| `attested` | An ancient writer names it | Solid |
| `probable` | It follows from the places, the dates and the ground | Long dashes |
| `reconstructed` | Our best line between known points | Short dashes |
| `disputed` | Scholars defend different answers | Dots, with the rival routes shown faintly |

## Basis of objects in a scene

`basis` says where an object comes from: `source`, `typical` for the period, or `invented`.

## Test content

Scripts, scenes and films may be made before their facts are verified, and with invented test content, so that components can be tested. Decided 6 Dec 2026 ([decisions](decisions.md)); the rules are built in story #19.

- **Below verified is highlighted** wherever it appears: in the check (a warning), the preview and the editor (a mark on the beat or popup), and in films (a visible DRAFT mark).
- **Draft facts** an assistant writes from memory keep status `from memory` and no quotation; Research picks them up. They are never presented as sourced.
- **Invented test content** (facts, scripts, scenes for testing camera, moods and effects anywhere on the map) lives apart, is marked TEST on screen, and a real script or scene must not cite it.
- **Publishing needs real facts:** a film for YouTube has no DRAFT or TEST content. Verified facts the owner has not signed may appear in drafts; before release, the owner approves every questionable fact the video uses (decided 6 Dec 2026, [decisions](decisions.md); questionable are facts with a rival, resting on one modern book alone, ever found `partly` or `unsupported`, read by text recognition, or interpretations). The "Done when" of each video in [plan.md](plan.md) is unchanged.

## Facts

A fact is one claim, in `content/facts`. It knows nothing of videos, so it can serve many.

```json
{
  "claim": "Hannibal reached Italy with {foot} foot and {horse} horse",
  "kind": "number",
  "number_from": "armies/hannibal/taurini",
  "when": "autumn 218 BC",
  "where": ["places/taurini"],
  "sources": [{ "source": "polybius-3-50", "passage": "3.56" }],
  "disputed_by": ["arrival-numbers-disputed"],
  "hook": "The number comes from Hannibal himself, from an inscription that he put up",
  "status": "from memory"
}
```

| Field | Meaning |
|---|---|
| `claim` | One sentence. `{foot}`, `{horse}`, `{elephants}` and `{men}` are filled in from `number_from` |
| `kind` | `number`, `event`, `date`, `place`, `person`, `disagreement` or `open question` |
| `number_from` | The army's stop that holds the number |
| `when`, `until` | When it happened, or between which dates it must have happened |
| `where` | Places, events, routes and armies that it belongs to. `at` and `within_km` give a position where none fits |
| `sources` | Who says so, and where exactly |
| `disputed_by` | Facts that say something else. They name each other |
| `hook` | Why a viewer would care. It must be as true as the claim |

**Each number has one home.** A number that the map uses is kept at the army's stop, and cards are filled from there. The fact points to it and must not repeat it. A number that the map does not use, such as a rival writer's, is written in its fact.

`./studio check` finds facts that do not fit: a passage outside the source's range, a date when the army was elsewhere, a rival that does not answer, a number that does not exist.

## From a video back to its sources

The beats of a script, and captions and notes in a scene, name the `facts` they rest on, and the numbers on a card are traced by themselves. `./studio claims SCENE` shows every claim with its facts, and which of them rest on nothing. The editor shows the same under *Facts* in a scene. [scenes.md](scenes.md#what-a-scene-rests-on) describes the fields.

```
./studio facts --near taurini --when "Oct 218 BC"     what is known near a place at a time
./studio facts elephants --json                       for an assistant to read
./studio claims alps-crossing                         what a video says, and why
./studio todo                                         what is from memory, missing or known to be wrong
```

## Sources and documents

A **source** in `content/sources` is one passage, such as Polybius 3.50-56. A **document** is a whole book or article in the library, from which sources take their passages.

```
./studio library add polybius.pdf --author Polybius --title Histories --edition "TRANSLATOR, YEAR" --licence "WHO ALLOWS WHAT" --free
./studio library show polybius-histories 3.54        read a passage, or pages: p12-15
./studio library find elephants rafts                look for words in all documents
./studio library fill                                give every source without a text its passage
```

- It reads PDF, e-book (`.epub`), plain text and web pages. It finds books and chapters by their numbers. Where that fails, cite pages.
- **Only with `--free`** does a document go to `library/free`, which is in git. All others lie in `library/private`, which git ignores. From them, a source only gets the document's name and the pages. The words stay in the library.
- **Scanned pages** are read by machine with `--scans`, and contain mistakes. The picture of each such page is kept in the document's folder, and every passage from it says so.
- If a file holds a single book that never says its number, add `--book 3`.
- It needs `poppler-utils`, `tesseract-ocr` and `unzip`. Documents come from elsewhere, so they are only read, and never run.

After `fill`, compare the facts that use the source with its words, correct them, and set them to `compared`.

No real texts are in the project yet. Since 5 December 2026 the assistant may download public-domain texts itself, recording the address, edition, translator, licence and a hash in the document's `meta.json`. Texts under copyright the owner brings, into the private library outside git. Until a text is here, no quotation or citation is ever invented.

- Write down the translator, the edition and the licence of every text. The words of Polybius are free, but a modern translation of them may not be.
- Ancient writers are evidence, not truth. Polybius wrote some two generations after the events, and Livy almost two centuries. Where they disagree, keep both.
- Modern historians are sources too. They judge and compare, but they are not witnesses: name the ancient writer or the find that they rest on.
- A later road, a modern map or a popular book is a hint and never the only support for a claim.
- Never put a document under copyright into git, and never copy long passages from one into `content/`.
