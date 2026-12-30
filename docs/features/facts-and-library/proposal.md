# Facts and library: what is open

Nothing here is decided. When a point is settled it goes into the [decisions](../../decisions.md) and the [README](README.md), and it leaves this page.

| Question | Now | Who |
|---|---|---|
| Which writers count as the canon, and how is interpretation marked? | [Below](#a-canon-of-sources-and-room-for-marked-interpretation-46), eleven questions ([#46](https://github.com/ChrisKre/hannibal-studio/issues/46)) | The owner |
| Three books wait for their gate: *Roman Warfare*, the Smith thesis, *Hannibal's War* | Not read by the routine until then; *Hannibal's War* only by hand where the owner asked for it ([#84](https://github.com/ChrisKre/hannibal-studio/issues/84), [#85](https://github.com/ChrisKre/hannibal-studio/issues/85), [#732](https://github.com/ChrisKre/hannibal-studio/issues/732)) | The owner: ten pages each |
| When do Read and Verify run again? | Off since 20 December | The owner |
| How often is the verifier wrong? | Unknown: the owner's sample has not been taken, no fact is signed. The command that draws it is not built ([#37](https://github.com/ChrisKre/hannibal-studio/issues/37)) | Harness, then the owner |
| Topic labels on facts, from a fixed list | Decided on 6 December, not built ([#58](https://github.com/ChrisKre/hannibal-studio/issues/58)). Events carry free words meanwhile | Harness |
| Invented test content, kept apart and marked TEST | Decided, waits for a film that needs it ([#19](https://github.com/ChrisKre/hannibal-studio/issues/19)) | Harness |
| Maps and plans in books | [Below](#maps-and-pictures-as-sources-77) ([#77](https://github.com/ChrisKre/hannibal-studio/issues/77)) | Library |
| Status and check without the private library look worse than they are | Not started ([#377](https://github.com/ChrisKre/hannibal-studio/issues/377)) | Harness |

## Maps and pictures as sources (#77)

Raised by the owner on 6 December 2026. Decided: maps are read as leads, never as facts, and the studio always draws its own. How they are read is a proposal:

- **A modern map is a historian's reading, not a witness.** No ancient writer draws a border. A map says where to look ("Sardinia is Roman in 218"), and the passage has to be found. Two modern maps of 218 BC already disagreed on North Africa.
- **A figure is cited like a page:** `fig-map9` with its page, caption and crop. The text and notes around it often name the ancient passage it rests on.
- **Reading a map:** fit it to the earth with places whose position is known, measure the error on places left out of the fit (a first test gave 17 to 41 km), turn coloured areas into outlines, clip them to the studio's own coast.
- **A picture from a web page** is followed to its origin (museum, atlas, Commons); licence and address are recorded before anything is read. The page's own text gives leads only.
- **What pictures can prove:** coins, finds and excavation plans are evidence with a record; old atlases are older scholarship; paintings and modern reconstructions prove nothing.

## A canon of sources, and room for marked interpretation (#46)

The owner's open idea, as a discussion ([#46](https://github.com/ChrisKre/hannibal-studio/issues/46)). Until he decides, the fact-verifier, the fact-checker, [evidence](../../evidence.md) and [storytelling](../../storytelling.md) apply as they are. Agents add findings here; they do not decide the idea or build on it.

### The idea

Raised by the owner on 6 December 2026, while approving step 1.2b. In their words, not yet well defined:

1. **A canon of sources.** Several books, writers and historical figures, such as Polybius and Livy, are named as the sources of truth. Facts and scripts are checked against them.
2. **Room for enrichment.** The checker (and the writers) should not only police, but also be encouraged to explore: to find material that makes the story richer. Anything that is not a fact is clearly marked as **interpretation**.

The two pull in different directions on purpose: a stricter base, and more freedom on top of it, kept apart by a visible mark.

### What exists today

| Piece | What it does now | Where the idea touches it |
|---|---|---|
| Sources and passages | Any document in the library can support a fact. No writer ranks above another. "Ancient writers are evidence, not truth … where they disagree, keep both" ([evidence](../../evidence.md#sources-and-documents)) | A canon would say *which* documents count, and perhaps in what order |
| `research` skill | Reads each passage against the original and a second translation, and reads the **rivals** (Livy, Strabo) for the same events | Already the place where other writers' material is found. Enrichment could start here |
| Rivals | Where another writer says something else, both are facts, linked by `disputed_by` | A canon does not remove rivals; it may decide which version a script tells first |
| `fact-verifier` | Judges a fact against **its own passages only**, from claim, hook and full passages | A canon could limit which passages may make a fact `verified` |
| `fact-checker` | Judges each script sentence against **the passages of its own beat**. A beat that rests on nothing must sound like a guess, a question, a transition or a label | "Check against the canon" could mean giving it more passages. "Interpretation" is close to today's guess |
| Contradictions | Only sources that disagree on something a video needs reach the owner, as `contradiction` issues | A default writer per topic would settle some disagreements without the owner; that is itself a decision |
| Draft and TEST content | Below verified is highlighted; draft facts stay `from memory`; invented TEST content lives apart and never reaches a published film ([evidence](../../evidence.md#test-content), story #19) | Interpretation is neither: it is meant to be published, and marked |
| Honest wording | "Polybius says…", "He probably…", "Nobody knows…"; never words in someone's mouth ([storytelling](../../storytelling.md#honest-wording)) | The voice already has words for interpretation. The files do not yet record it |

### Three kinds of statement

A way to hold the idea, for discussion only:

| Kind | Rests on | Told as | Who judges it |
|---|---|---|---|
| **Fact** | Canon passages, through a verified fact | Plainly, or "Polybius says…" | fact-verifier, then fact-checker |
| **Interpretation** | Named facts plus a stated reasoning (the ground, the season, what usually happened, a modern historian's reading) | Openly: "wahrscheinlich", "vermutlich", "so liest es …" | Not yet settled; see the questions |
| **Test content** | Nothing; invented to test components | Marked TEST, never published | Nobody: it never ships |

Interpretation is today's *guess* given a home: it names what it rests on and why, so it can be traced like a fact, and a viewer always hears that it is one.

### Open questions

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

### Findings

- **6 Dec 2026, hand run of the daily fact routine ([#79](https://github.com/ChrisKre/hannibal-studio/issues/79)).** Goldsworthy (*The Punic Wars* p165) has snow building up on the path; Polybius 3.54.1 has it only around the heights. Written as a rival (`goldsworthy-snow-on-path` ↔ `snow-lying-on-summit`). **Interim ruling by the owner for this case only: Polybius rules** ([decisions](../../decisions.md)). It shows two things for this topic: modern books add rivals that are retellings rather than new witnesses, and the files have no way to record a ruling, so a script that follows the ruling side still warns "disputed without saying so".
