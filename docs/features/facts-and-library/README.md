# Facts and library

**Every sentence of a film rests on a fact, and every fact on a passage in a real text. This is where the texts are kept, read and judged.**

```mermaid
flowchart LR
  A[A text in the library] --> B[Fact: one claim with its passage and words]
  B --> C[Compared by the researcher]
  C --> D[Verified by an agent that sees only the passages]
  D --> E[Event: who, where, when]
  E --> F[Beat sheet and script]
  D --> G[Signed by you before a release]
```

| | |
|---|---|
| **State** | Built and in use: 492 facts, 489 of them verified, none signed by you yet ([evidence](evidence/README.md)). The nightly runs that read and verify are off since 20 December |
| **Still open** | [proposal.md](proposal.md): the canon of sources, three books waiting for their gate, how often the verifier errs |
| **Decided in** | [decisions](../../decisions.md#truth) and [the library](../../decisions.md#the-library) |

## What there is

1. **The library.** Fourteen free texts (Polybius, Livy, Appian and Strabo, in translation and in Greek or Latin) lie in git. Your six books lie in the private library, never in git.
2. **Facts.** One claim each, with the exact words that support it. Where writers disagree, both facts stay and name each other.
3. **Events, people and places.** An event joins what every source tells about the same moment, with place and time and how sure they are.
4. **The queue.** Which pages are read next, in your order.

## What you do

| When | You | Where |
|---|---|---|
| A new book arrives | Compare about ten pages with their pictures: may it be read? | A gate issue per book, with a page to tick |
| Whenever you like | Change the order of what is read next | `content/queue.json`, or say it in a thread |
| Two sources disagree on something a film needs | Decide | A GitHub issue labelled `contradiction` |
| Before a release | Sign the questionable facts and about ten others | `npm run sign -- FACT` in your own terminal |

## Rules

The binding page is [evidence](../../evidence.md): what each status means and who may set it. The ones that matter most:

- **Without a text there is no fact.** A quotation or a citation is never invented.
- **Who writes a fact never judges it.** The verifier sees the claim and the passages, not the reasoning.
- **Any change makes the judgement lapse.** Status and verdict store a hash of claim, words and passage.
- **Your books are cited by page.** Their words stay in the private library.
- **Where an ancient place lies today is a claim of its own**, with how sure it is.
- **Every fact belongs to an event, a person or a place**, or says why not. Otherwise it reaches no episode.
- **The files in git are the truth.** The index behind the questions is rebuilt each time.

## How it is made

| Step | Command | Code | Format |
|---|---|---|---|
| Bring in a text | `npm run library` | `src/library/` | [Documents](formats.md#documents-library) |
| See what is read next | `npm run queue` | `src/check/reading.ts` | [Queue](formats.md#queue-contentqueuejson) |
| Write and compare facts | The `research` skill, `npm run compare` | `src/check/content.ts` | [Facts](formats.md#facts-contentfactsidjson) |
| Have them judged | `npm run packet`, the `fact-verifier` agent, `npm run verdict` | `.claude/agents/fact-verifier.md` | [Verdicts](formats.md#verdicts-contentverdictsidjson) |
| Ask the files | `npm run find`, `timeline`, `uses` | `src/check/query.ts` | [Questions](formats.md#asking-the-files-find-timeline-uses) |

What the scheduled runs do with it, step by step: [routines](../../routines.md).

## Other features

- **Needs:** nothing in the studio. It is the ground everything else stands on.
- **Used by:** the [series story](../series-story/README.md) (beat sheets and scripts), [scenes](../scenes/formats.md#scenes-contentscenesidjson) and the [map](../map-and-terrain/README.md) (places, dates, borders), the sources page of [film and packaging](../film-and-packaging/README.md).
