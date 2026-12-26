# Design topic: the series as one story (recaps, introductions, flashbacks, transitions, callbacks)

**Status: direction decided, 8 December 2026** ([#226](https://github.com/ChrisKre/hannibal-studio/issues/226), closed 26 December; the Showrunner works by it, [routines](../routines.md#showrunner-weekly)). The owner liked the direction and answered five questions on 8 Dec 2026 ([below](#the-owners-answers-8-dec-2026)); the rest is a proposal. Nothing is a rule until it is written into [decisions](../decisions.md) and moved into the [series brief](../series-brief.md) and the [script role](roles/script.md). It sits beside the campaign-map storytelling toolkit (open, Map lane): the toolkit says *how the map tells*, this page says *what the series tells across episodes*.

## Where we are

| What exists | Where |
|---|---|
| "Threads and callbacks between episodes" as one line | [series brief](../series-brief.md), Series |
| 9 threads, `sets_up` / `pays_off` with `recalls` per episode, a series question | [series outline](series-outline.md), `content/episodes/*.json` |
| "Ends on what it changed, and hands over to the next episode through a thread" | series brief, What an episode does, line 5 |
| Parts with `minutes` (only episode 4 has parts) | `content/episodes/ueber-die-alpen.json` |

What does **not** exist: openings beyond "start with a danger", recaps, introductions of people, flashbacks, transitions, how a callback sounds in a script, and any time budget for them. The screenwriter reads the episode's own threads but is never told to look at the episode before or after. The researcher works event by event and has no idea a recap or a callback will need facts too.

## The rule

**Every episode is its own story with its own shape.** There is no template and no fixed order: each episode chooses which blocks come first. The only constant is that something gripping happens in the first 30 seconds. What episodes share is a **set of building blocks** (below), each with a typical length. An episode picks the blocks it needs, orders them, and gives each its minutes in its `parts`. A block that an episode does not need is left out.

Every block is made of ordinary beats and follows the evidence rules: a recap sentence or a callback rests on facts exactly as any other sentence, and the fact-checker judges it the same way.

## The building blocks

| Block | German working name | Does | Typical length | Rests on |
|---|---|---|---|---|
| **Cold open** | Einstieg | The danger or decision of *this* episode, in its first 30 seconds (already in the series brief) | 0.5–1.5 min | the episode's own facts |
| **Title card** | Vorspann | Series name, episode number and title, the episode's question on screen. Same every episode, so the series is recognised (owner: yes) | 10–15 s | nothing (a label) |
| **Recap** | Was bisher geschah | Only what *this* episode needs from earlier ones: where we are, who stands where, with what strength, which threads are open. Not a summary of the last episode. Doubles as the way in for a viewer who starts here | 0.75–2 min; longer after a jump in time or place | facts already used by earlier episodes (or their events, if those episodes have no script yet) |
| **Introduction** | Vorstellung | A person, people or place that matters from now on, the first time the series meets them: name, role, side, one picture (banner, realm). Later episodes only re-identify in half a sentence ("Scipio, der Konsul, der an der Rhône zu spät kam") | 10–30 s each | an entity fact: who this is, office, family |
| **Setup** | Saat | A beat that plants a thread the viewer should remember ("Diese 37 Elefanten…"). Looks ahead only as far as a fact goes | inside a part | the event the outline names in `sets_up` |
| **Callback** | Rückverweis | A sentence that points back to an earlier episode's setup, so the viewer feels the arc ("An der Rhône waren es 37. Jetzt lebt noch einer.") | 5–20 s, inside a part | facts on both ends: the setup's and the payoff's |
| **Flashback** | Rückblende | A jump back in time inside an episode, clearly marked in words ("Neunzehn Jahre vorher …") and in the picture. The look may differ per episode (owner): the year scroll turns back and the realms of that year return, or a dream-like blur, or another way the scene designer proposes. For a moment that only makes sense now (the oath, when Hannibal is called home) | 0.5–1.5 min | the earlier event's facts |
| **Meanwhile** | Unterdessen | A cut to another front or the other side, usually through the campaign map: zoom out, the other banner, zoom in | 10–30 s | facts for the other front |
| **Cliffhanger** | Cliffhanger | The last beat: the next danger, left open. No preview of the next episode (owner). It may name only what the facts name (a Roman army waiting, a pass closing), never how it ends | 15–45 s | the next episode's first event |

**Budget.** The frame (cold open, title, recap, cliffhanger) is about 2 to 4 minutes of a 20-minute episode; the story keeps at least 16. Introductions, setups, callbacks, flashbacks and meanwhile cuts live inside the parts and count against the part's `minutes`. The first episode has no recap but a longer opening that sets out the series question; an episode after a long jump (Spain, Sicily, Africa) gets a longer recap.

**Spoken pace** stays at about 130 German words a minute: a 2-minute recap is about 260 words.

## What changes in the files (proposal, not built)

Small additions, all optional, so nothing breaks:

1. **A part may carry a `block`**: `"recap"`, `"cold-open"`, `"title"`, `"flashback"`, `"meanwhile"`, `"cliffhanger"`. A recap or flashback part also names `recalls: [EPISODE…]`. Parts without `block` are story.
2. **A beat may carry `series`** with one of `introduces: ENTITY`, `sets_up: THREAD`, `recalls: { episode, thread }`.
3. **Later, one check** (a story for the Harness lane, only once two episodes use it): a person is introduced once in the series, before their name is used without one; every `sets_up` a script plants is paid off by a later episode's `recalls`, or listed as open (the Episode pages overview already shows open setups per outline).
4. **Staleness comes for free**: recap and callback beats name facts, so `npm run uses` and the `seen` warnings already find them when a fact changes.

## How episode 4 would use it

Episode 4 "Über Rhône und Alpen" today: 13 parts, 19.75 minutes, no recap, no title card. Only the Rhône crossing passage (`der-fluss`, `hanno`, about 260 words) is scripted; the other parts are outline. So the blocks change the **plan** of the episode, not a finished script: two parts are added, the rest keep their minutes, and the scripted passage gains one introduction.

Every part, with its start time once the title card and the recap are in:

| Start | Part | Minutes | Series block | What it adds |
|---|---|---|---|---|
| 0:00 | `einstieg` 37 Elefanten | 1 | Cold open | As it is: elephants, a guarded river, the Alps, a consul on the way |
| 1:00 | *(new)* Vorspann | 0.25 | Title card | Series name, "Folge 4 · Über Rhône und Alpen" and the question |
| 1:15 | *(new)* `wie-er-herkam` Wie er hierher kam | 1.25 | Recap of 1–3 | Campaign map, 218: one sentence on the oath, one on Saguntum and the declaration of war, then Hannibal's banner from New Carthage over the Ebro and the Pyrenees, strength falling from 90,000 foot to 50,000; the camera dives at the Rhône (the toolkit's map moment 1). About 160 words |
| 2:30 | `der-fluss` Der Fluss | 1.5 | Introduction | Publius Cornelius Scipio, consul (`scipio-consul`): his banner at Pisa. The only change to the scripted passage |
| 4:00 | `hanno` Hanno flussaufwärts | 2 | — | Hanno is named, not introduced as someone to keep |
| 6:00 | `rom-ist-da` Rom ist da | 1.25 | — | |
| 7:15 | `elefanten-auf-floessen` Elefanten auf Flößen | 1.5 | Setup `elephants` | The count the viewer should keep: 37 |
| 8:45 | `drei-tage-zu-spaet` Drei Tage zu spät | 0.75 | Meanwhile, introduction, setups `scipio-learns`, `spain` | Gnaeus Scipio introduced as the brother sent to Spain; two sea arrows part (paid off in 15) |
| 9:30 | `warum-die-alpen` Warum über die Berge? | 1.25 | — | |
| 10:45 | `die-insel` Die Insel und die zwei Brüder | 1 | — | |
| 11:45 | `die-erste-falle` Die erste Falle | 2 | — | |
| 13:45 | `die-zweite-falle` Olivenzweige | 2 | — | |
| 15:45 | `gipfel` Der Gipfel | 1.75 | — | |
| 17:30 | `der-abgerutschte-weg` Der abgerutschte Weg | 2 | — | |
| 19:30 | `was-uebrig-blieb` Was übrig blieb | 1.75 | Callback, setup `who-tells-it`, cliffhanger | Strength: 90,000 at the Ebro (recap), 38,000 at the Rhône, 20,000 in the plain, one picture for the losses of episodes 3 and 4. Last beat, the cliffhanger: "Im Tal wartet schon ein römisches Heer", led by the consul who came three days too late (`scipio-waits-in-the-po-valley`) |
| 21:15 | end | | | |

**Length:** with recap and title the episode runs about 21¼ minutes; the frame counts inside the target, and 21 is fine (owner).

**Names:** the Rhône half alone brings Scipio, Gnaeus, Hanno, the Volcae, Magilus; the Alps add the Allobroges, Insubres and Taurini. The brief allows three names a viewer must keep. Proposal: introduce only Publius and Gnaeus Scipio as keepers; everyone else is said once and not expected to be remembered.

## What the researcher needs to do

Nothing changes in how facts are made. What changes is *which* facts are asked for:

1. **Recaps need facts from earlier episodes, even before those are scripted.** Episode 4's recap rests on episodes 1 to 3, which are only outlines. The facts exist (`oath-at-the-altar`, the facts on the Saguntum events and on `war-declared-at-carthage`, `army-at-the-ebro`, `army-over-the-pyrenees`, `polybius-march-distances`), but each recap is a research question like any other: when a screenwriter's recap names a gap, it becomes a `lane:research` story in the episode's milestone, as now.
2. **Introductions need entity facts**: for every person who is introduced, a fact that says who they are (office, family, side), with a passage. Entities exist for most (`hannibal`, `gnaeus-scipio`, …); the fact about the office or the relation is what is often missing (the pilot already lost "Konsul Scipio" this way).
3. **Callbacks need both ends.** A thread's setup and its payoff must each rest on a fact, and the two facts must speak of the same thing (37 elephants at the Rhône, one left after the Trebia). The Read run can check that every `sets_up` / `pays_off` pair in the outline has a fact on both events.
4. **Time between episodes.** "Zwei Jahre später" or "im selben Sommer" in a recap or meanwhile cut is a claim. Years on events are guessed today; the researcher marks which gaps between neighbouring episodes a sentence will need, so that a chronology (Goldsworthy is in the library) gets read for those first.
5. **Where everybody is.** A recap after a front change needs "who stands where" for the other side too (Hasdrubal in Spain while Hannibal is in Italy). The nightly Propose run already lists events no episode tells; those often are exactly the meanwhile facts.

## What the screenwriter does differently

- Reads the **previous and the next episode's** files (and scripts, where they exist), not only its own.
- Plans the episode's blocks and their minutes **before** writing beats, in `parts`, and says in the pull request why it chose them.
- Marks introductions, setups and callbacks on the beats (`series`), so the series can be checked as a whole.
- Writes the recap fresh for each episode: what *this* episode needs, never a copy of the last episode's ending.

## A showrunner for the series (owner's idea, 8 Dec)

The screenwriter looks at one episode at a time; nobody looks after the arc. The owner proposed a second role that looks at the whole campaign and suggests and orchestrates hooks and callbacks. Draft: [roles/showrunner.md](roles/showrunner.md).

| | Showrunner | Screenwriter |
|---|---|---|
| Looks at | All episodes | One episode |
| Before a script | Series plan in the episode file: blocks and minutes, what the recap carries, who is introduced, threads planted and paid off, the cliffhanger | Reads the plan |
| Writes | Outline fields (`parts` blocks, `sets_up`, `pays_off`), issues | The beats |
| After a script | Continuity review: recap matches earlier scripts, introductions once, setups paid off | Fixes what the review finds |
| New facts | Proposes new callbacks and threads across episodes | Uses them in beats |

It starts small: episode 4's series plan (recap of 1 to 3, cliffhanger into 5) and one page of all threads. Like the other roles it stays a draft until it has been used by hand and the owner has corrected it.

## When the showrunner acts

The order of work per episode is decided ([episode-pages-and-pipeline](episode-pages-and-pipeline.md#part-3-from-script-to-published-video)); the showrunner adds two steps to it and a weekly run over the whole series:

| When | Step | Showrunner does | Then |
|---|---|---|---|
| An episode becomes firm (`content/production.json`) | between 0 (outline) and 1 (script) | **Series plan**: blocks and minutes in `parts`, what the recap carries, who is introduced, threads, the cliffhanger | The owner approves the plan with the question; the screenwriter writes beats |
| The script has passed the fact-checker | after 2 (script check), beside 3 (storyboard) | **Continuity review** against the earlier episodes | Findings as a `lane:script` issue |
| Weekly, the Showrunner routine (after the hand run) | over the whole series | Refines the series plan from the week's facts and Propose changes: new callbacks, threads and transitions; open setups no episode pays off; people introduced twice | A pull request; changes to firm episodes wait for the owner |

**Who starts what** (owner, 8 Dec: [decisions](../decisions.md)). The showrunner becomes a **weekly routine** that builds and refines the series plan from the facts and the Propose run's changes; the screenwriter takes its input. It is defined and scheduled only after **one run by hand** (episodes 1 to 7, episode 4 in full) that the owner has seen. Until then the rows above are done by hand in a thread.

## The series plan in the workflow (owner, 8 Dec: stories)

The owner asked that the series plan be linked from the Episode pages, be part of the whole production chain, and that he can talk to the showrunner about it, with his feedback written down and handed over. Proposal, in three stories:

| Piece | Story | Lane |
|---|---|---|
| **The plan's home** (built, [content](../content.md#series-plan-contentseriesplanjson)): `content/series/plan.json` (arcs, introductions, blocks per episode, ideas, replies to the owner's comments), the showrunner its one writer; the series plan as a step between outline and script in [episode-pages-and-pipeline](episode-pages-and-pipeline.md) and [production-roles](production-roles.md); the weekly Showrunner routine in [routines](../routines.md); the script role reads the plan first | [#232](https://github.com/ChrisKre/hannibal-studio/issues/232) | Script |
| **On the Episode pages**: a Series tab (arcs across episodes, introductions, open setups, ideas), each episode's part of the plan on its page, comments and ticks per arc, block and idea in the store; the Read run turns open series comments into one issue for the showrunner each night, and the plan's `replies` answer each comment (`answered`, or `declined` with why) | [#233](https://github.com/ChrisKre/hannibal-studio/issues/233) | Studio app |
| **The check**: what the plan names exists; people introduced twice or named too early; setups never paid off; blocks past the episode's minutes; firm episodes without a plan | [#234](https://github.com/ChrisKre/hannibal-studio/issues/234) | Harness |

The feedback loop is the storyboard's ([#158](https://github.com/ChrisKre/hannibal-studio/issues/158)): the owner comments on the page, the night run (or the thread at once, when he says so) files it, the showrunner's next run answers every comment in the plan and the page shows the answer.

## How it is put into practice

No new routine. Three layers, all on what exists:

1. **Rules in text.** The blocks go into the series brief and the script role (later the `script` skill); the research skill learns which facts recaps, introductions and callbacks need. Whenever an episode gets its script (by hand in the pilot, later by a routine), the screenwriter first chooses the episode's blocks and their minutes in `parts`, then writes the beats.
2. **Small markers in the files**: `block` on a part, `series` on a beat (above). The Episode pages can then show the series as a whole: who is introduced where, which setups still wait for their payoff.
3. **The night runs keep it in step.** A recap or callback names facts, so when a fact changes the Propose run already reaches the beats that use it. Later one check in `npm run check` warns about a person introduced twice or a setup never paid off.

## The owner's answers (8 Dec 2026)

| Question | Answer |
|---|---|
| Hook or recap first? | Not a template question: each episode chooses its order |
| Does the frame count inside the 20 minutes? | Inside, as a target; episode 4 may run to about 21 |
| A title card every episode? | Yes, 10–15 seconds, same design, the episode's question on screen |
| How does a flashback look? | The year scroll with the realms of that year is one way; others too, such as a dream-like blur |
| Handoff question or "next time" preview? | No previews; a cliffhanger rather than a question |

## Still open

- The file fields (`block`, `series`) and the series check: a story each, once two episodes use the blocks.
- Flashback looks: drawn as options for the owner when the first flashback is storyboarded.
- The showrunner role: its first use by hand on episode 4, then the owner's corrections.
- Moving the blocks into the series brief and the script role, and the research tasks into the research skill: after episode 4's full script has used them.
