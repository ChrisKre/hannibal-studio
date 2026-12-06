# Design topic: a canon of sources, and room for marked interpretation

**Status: open.** Nothing here is decided. This page collects the owner's idea, how it meets what is already built, and what has to be settled. It becomes a decision in [decisions.md](../decisions.md) only when the owner says so. Tracked by the discussion issue [#46](https://github.com/ChrisKre/hannibal-studio/issues/46).

**Until then nothing changes:** the fact-verifier, the fact-checker, [evidence.md](../evidence.md) and [storytelling.md](../storytelling.md) apply as they are. Agents add findings here; they do not build on the idea or decide it.

## The idea

Raised by the owner on 6 December 2026, while approving step 1.2b. In their words, not yet well defined:

1. **A canon of sources.** Several books, writers and historical figures, such as Polybius and Livy, are named as the sources of truth. Facts and scripts are checked against them.
2. **Room for enrichment.** The checker (and the writers) should not only police, but also be encouraged to explore: to find material that makes the story richer. Anything that is not a fact is clearly marked as **interpretation**.

The two pull in different directions on purpose: a stricter base, and more freedom on top of it, kept apart by a visible mark.

## What exists today

| Piece | What it does now | Where the idea touches it |
|---|---|---|
| Sources and passages | Any document in the library can support a fact. No writer ranks above another. "Ancient writers are evidence, not truth … where they disagree, keep both" ([evidence](../evidence.md#sources-and-documents)) | A canon would say *which* documents count, and perhaps in what order |
| `research` skill | Reads each passage against the original and a second translation, and reads the **rivals** (Livy, Strabo) for the same events | Already the place where other writers' material is found. Enrichment could start here |
| Rivals | Where another writer says something else, both are facts, linked by `disputed_by` | A canon does not remove rivals; it may decide which version a script tells first |
| `fact-verifier` | Judges a fact against **its own passages only**, from claim, hook and full passages | A canon could limit which passages may make a fact `verified` |
| `fact-checker` | Judges each script sentence against **the passages of its own beat**. A beat that rests on nothing must sound like a guess, a question, a transition or a label | "Check against the canon" could mean giving it more passages. "Interpretation" is close to today's guess |
| Contradictions | Only sources that disagree on something a video needs reach the owner, as `contradiction` issues | A default writer per topic would settle some disagreements without the owner; that is itself a decision |
| Draft and TEST content | Below verified is highlighted; draft facts stay `from memory`; invented TEST content lives apart and never reaches a published film ([evidence](../evidence.md#test-content), story #19) | Interpretation is neither: it is meant to be published, and marked |
| Honest wording | "Polybius says…", "He probably…", "Nobody knows…"; never words in someone's mouth ([storytelling](../storytelling.md#honest-wording)) | The voice already has words for interpretation. The files do not yet record it |

## Three kinds of statement

A way to hold the idea, for discussion only:

| Kind | Rests on | Told as | Who judges it |
|---|---|---|---|
| **Fact** | Canon passages, through a verified fact | Plainly, or "Polybius says…" | fact-verifier, then fact-checker |
| **Interpretation** | Named facts plus a stated reasoning (the ground, the season, what usually happened, a modern historian's reading) | Openly: "wahrscheinlich", "vermutlich", "so liest es …" | Not yet settled; see the questions |
| **Test content** | Nothing; invented to test components | Marked TEST, never published | Nobody: it never ships |

Interpretation is today's *guess* given a home: it names what it rests on and why, so it can be traced like a fact, and a viewer always hears that it is one.

## Open questions

| Question | Options to weigh | First suggestion (not decided) | Settled by |
|---|---|---|---|
| Which writers form the canon? | Polybius and Livy only · plus other ancient writers (Appian, Cassius Dio and Zonaras, Plutarch, Nepos, Strabo for places) · plus modern historians · plus the owner's own books | Start with Polybius and Livy, add a writer when a video needs him | Owner |
| One list, or tiers? | Flat list · tiers: ancient narrators, other ancient writers, modern historians, popular books (hints only) | Tiers, because evidence.md already treats them differently | Owner |
| What does "source of truth" mean when canon writers disagree? | Keep both (today) · a default writer per topic (e.g. Polybius for the Alps), with the other as a rival · the owner decides each case | Keep both; let a script name a default per video, written in the script | Owner |
| Do modern historians and the owner's books make a fact `verified`? | Yes, like ancient writers · only for judgements ("scholars think…"), never for events · leads only | For judgements and interpretation, naming the ancient writer they rest on | Owner, with Library lane progress |
| Does the fact-checker see more than its beat's passages? | No (today) · also the canon rivals on the same events, to catch one version told as the only one | Try it on planted errors in `tests/planted/` before changing the agent | Harness, measured |
| Who proposes enrichment? | `research` skill while reading rivals · the script writer · a separate scout role · the checker | `research` and script; checkers stay checkers, so judging stays independent | Owner |
| Where are ideas kept before a script uses them? | Hooks on facts · facts of kind `open question` · a new `content/ideas/` · issues | Hooks and open questions first; a new format only when a video needs it | Research lane |
| How is interpretation marked in files? | A new `rests_on` value (`interpretation`, with facts and a reasoning) · a field on the beat · only in the wording | A `rests_on` value naming its facts and reasoning | Harness, after the owner decides |
| How is it marked for the viewer? | Only in the voice · also on screen (a small mark) · in the description | Voice always; description lists interpretations with what they rest on | Owner |
| Who judges interpretation? | fact-checker: "rests on its facts and sounds like an interpretation" · a separate reviewer · the owner's sample | fact-checker, tested on planted over-claims first | Harness, measured |
| How much may a published video hold? | No limit · a share of sentences · per-video judgement | Per video, seen in the fact-checker report | Owner |

## What would have to change, once decided

Listed so the size of the change is visible; none of it is to be done now.

- [decisions.md](../decisions.md): the canon and its tiers, what "source of truth" means, the kinds of statement.
- [evidence.md](../evidence.md): which documents may support `verified`; interpretation beside guess.
- [storytelling.md](../storytelling.md): wording for interpretation.
- `.claude/agents/fact-checker.md` and `fact-verifier.md`, with `npm run script-packet` and `npm run packet`: the passages they get and the verdicts they give. Tested only on planted errors they were not tuned against.
- The `research` skill: how to look for enrichment and where to record it.
- `src/check/`: a new `rests_on` value, if chosen.

## Findings

- **6 Dec 2026, hand run of the daily fact routine ([#79](https://github.com/ChrisKre/hannibal-studio/issues/79)).** Goldsworthy (*The Punic Wars* p165) has snow building up on the path; Polybius 3.54.1 has it only around the heights. Written as a rival (`goldsworthy-snow-on-path` ↔ `snow-lying-on-summit`). **Interim ruling by the owner for this case only: Polybius rules** ([decisions](../decisions.md)). It shows two things for this topic: modern books add rivals that are retellings rather than new witnesses, and the files have no way to record a ruling, so a script that follows the ruling side still warns "disputed without saying so".

## How to work on it

Add findings here as work produces them: a script sentence that wanted more than its facts, a rival that made a better story, a guess the checker had trouble with, a writer the owner wants in the canon. When a question is answered, the owner decides, a row goes into [decisions.md](../decisions.md) with a link to #46, and the question leaves this table.
