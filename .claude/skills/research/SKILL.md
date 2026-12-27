---
name: research
description: Turn ancient source passages into facts for the Hannibal studio — bring texts into the library, read them against the original language and a second translation, write facts with exact supporting words, rivals and open questions, and mark them compared. Use when a video needs facts, a fact needs fixing, or a script needs more than its facts say.
---

# Research: from passage to facts

Binding rules: [evidence.md](../../../docs/evidence.md). Formats: [facts and library](../../../docs/features/facts-and-library/formats.md). This skill is the working order, learned on Polybius 3.50–54 (step 1.2).

## 1. Get the texts in

For every passage the video needs, bring in **three witnesses** and the **rivals**:

| Witness | Why | Example |
|---|---|---|
| The translation we cite | Readable, cited by section | Paton's Polybius (LacusCurtius) |
| A second translation | Shows where a translator chose | Shuckburgh (Perseus `eng`) |
| The original text | Settles any difference | Büttner-Wobst's Greek (Perseus `grc`) |
| Rival writers on the same events | Where they differ, both are kept | Livy (Foster + Latin), Strabo (Jones + Greek) |

- Public-domain texts only, unless the owner brings others into `HANNIBAL_LIBRARY`. Before adding one, establish the licence **for the US and the EU**: the publication year, and the translator's death year from Wikidata (EU: 70 years after death). Write both into `meta.json`, with the reasoning. LacusCurtius marks public-domain pages with one `*` in the URL.
- Write `library/free/DOC/meta.json` with a `download` (pin Perseus URLs to a commit), run `npm run library -- rebuild DOC`, put the printed `sha256` into `meta.json`, run again. Then `npm run sources`.
- Never edit a passage file. If the extraction is wrong, fix `src/library/extract.ts` and add a test.

## 2. Read before writing

1. Read the cited translation **in full** for the whole range, not just the lines you think you need.
2. Mark every word that carries weight: names, numbers, days, places, landmarks, weather, who did what.
3. For each marked word, read the **original** and the **second translation** at that section. Different numbering between editions is normal: cite the cited translation's numbering, and note the difference in `meta.json`.
4. Read each rival's account of the same events and list where it differs.

What step 1.2 found by doing this, and would have missed otherwise:
- Paton's "along the bank of the **Isère**" (3.50.1): the Greek has only "the river". An editor's guess, which favours one family of routes.
- Paton's "defended by **bare rocks**" (3.53.5): the Greek λευκόπετρον is a **white rock**, the one landmark of the climb.
- Foster's "a **snow-storm**" (Livy 21.35.6): the Latin *nivis casus* is a fall of snow.
- Strabo 4.6.12 reports Polybius naming a pass "through the Taurini, which Hannibal crossed", so "Polybius never names the pass" was false as it stood.
- A line suspected to be invented ("the way down cost nearly as many men") was in Polybius 3.54.4. Check before calling anything unsupported.

## 3. Write the facts

One file per claim in `content/facts/`, with `"status": "placeholder"` until compared.

- **The claim is no larger than its words.** If you need "they marched along the Isère", and the words say "the river", the claim is "the river". Never widen a claim to fit a script.
- **Quote the shortest exact words** that carry the claim, several quotes if needed, each a substring of the passage. For the owner's books the words go into `HANNIBAL_LIBRARY/words/FACT.json`, never into the fact ([content](../../../docs/features/facts-and-library/formats.md#facts-contentfactsidjson)). Where a translation could mislead, quote the original as well (or only), and say so in the `hook`.
- **Rivals:** where another writer says something else, write that as its own fact and link both through `disputed_by`. Example: `view-of-italy` (Polybius: on the summit) and `livy-view-on-the-march` (Livy: a promontory, the next morning).
- **Open questions** are facts too (`"kind": "open question"`), with the words that raise them: what the text does not settle, what needs a modern scholar, what must be calculated (e.g. which days "the setting of the Pleiades" means: compute it, do not borrow a date from memory).
- **Hooks** say why a viewer would care, and are only as strong as the text. A hook may point out a translation's mistake when the library shows it.
- **Every fact gets an event.** Add it to the `facts` of the event it tells, or write a new event; if it fits none, say why in `content/unlinked.json` (`outside`). A fact without an event reaches no episode ([content](../../../docs/features/facts-and-library/formats.md#every-fact-has-an-event-contentunlinkedjson)).
- Never write modern scholarship as fact without its text in the library. "Scholars think…" needs a source like anything else.

## 4. Compare

```
npm run compare -- FACT…     refuses missing texts and words that are not in the passage; writes status and hash
npm run check                 everything still holds
npm run status                what is compared, what the owner has checked
```

Then read each claim once more against its quoted words, as the fact checker will: does the quote say **all** of the claim? If not, narrow the claim, quote more, or split it.

## 5. Report to the owner

List the new facts, the rivals, the open questions, and **every surprise**, above all where a translation differs from the original and where an earlier claim (from memory, or yours) turned out wrong. Only the owner sets `checked` (`npm run sign -- FACT`, in their terminal). Never do it, never touch `content/checks/`.
