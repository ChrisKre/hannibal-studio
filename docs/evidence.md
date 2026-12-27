# Evidence

How the project says how sure it is. Three things are kept apart: whether an entry was **checked** (status), how well the ancient writers **support** it (grade), and where an object in a scene **comes from** (basis).

## Status

| Status | Meaning |
|---|---|
| `placeholder` | Something must still be put here |
| `from memory` | Written without a source to hand, and not checked |
| `imported` | Taken from a dataset, and not compared with a source by a person |
| `compared` | An assistant has compared it with a text in the project, and names the passage and the words that support it. It stores a hash of the claim, the words and the passage, and lapses when any of them changes. This is refused while the text is missing |
| `verified` | The separate fact-verifier agent has judged it supported by its passages, seeing only the claim, the hook and the full passages. Recorded in `content/verdicts/`, it lapses like `compared` |
| `checked` | A person has compared it with a source |

`verified` is not written into the fact: `npm run verdict` records the verifier's report, and nothing else writes `content/verdicts/`. A verdict of `unsupported` blocks a commit until the fact is narrowed, researched again or withdrawn. The owner checks a random sample of each video's facts, and resolves contradictions raised as GitHub issues ([decisions](decisions.md)).

Only a person may set `checked`. It is not written into the fact: the owner runs `npm run sign -- FACT` in their own terminal, which shows the claim beside its passages and writes `content/checks/FACT.json` with the same hash. A check lapses like `compared` does. `npm run check`, the editing hooks and the pre-commit hook all enforce this. The formats are in [content.md](content.md).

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

A fact is one claim, in `content/facts`. It knows nothing of videos, so it can serve many. Its fields are in [content.md](content.md).

- **The hook** says why a viewer would care. It must be as true as the claim.
- **Rivals** say something else about the same thing, and name each other.
- **Each number has one home.** A rival writer's number stands in its own fact.

The beats of a script, and captions and notes in a scene, name the `facts` they rest on. `npm run uses -- FACT` shows where a fact is used, and the evidence lens of `npm run preview` shows what each thing in a picture rests on.

## Sources and documents

A **source** in `content/sources` is one passage, such as Polybius 3.50-56. A **document** is a whole book or article in the library, from which sources take their passages. How a document comes in: [content.md](features/facts-and-library/formats.md#documents-library).

- Free texts lie in `library/free`, which is in git. The owner's books lie in the private library (`HANNIBAL_LIBRARY`), outside git. From them, a source only gets the document's name and the pages. The words stay in the library.
- **Scanned pages** are read by machine and contain mistakes, and every passage from them says so.
- An assistant may download public-domain texts itself (since 5 December 2026), recording the address, edition, translator, licence and a hash. Until a text is here, no quotation or citation is ever invented.
- Write down the translator, the edition and the licence of every text. The words of Polybius are free, but a modern translation of them may not be.
- Ancient writers are evidence, not truth. Polybius wrote some two generations after the events, and Livy almost two centuries. Where they disagree, keep both.
- Modern historians are sources too. They judge and compare, but they are not witnesses: name the ancient writer or the find that they rest on.
- A later road, a modern map or a popular book is a hint and never the only support for a claim.
- Never put a document under copyright into git, and never copy long passages from one into `content/`.
