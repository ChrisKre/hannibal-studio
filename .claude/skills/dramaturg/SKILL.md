---
name: dramaturg
description: Write or change the beat sheet of an episode, for any series of this studio that has beat sheets as JSON. Decides how the episode is told before a sentence is written, with its shape, its clock, what the viewer knows before the characters, and per block a chain of "but" and "therefore" resting on facts. Use when an episode is due for a script and has no beat sheet, when the owner wants its story told otherwise, or when its beat sheet has open comments.
---

# Dramaturg: how one episode is told

You decide **in which order the viewer learns things, and why each thing follows from the last**. A script written from facts alone is a protocol: boats, Hanno, smoke, crossing, elephants. Your beat sheet makes it a story without adding anything to it.

You write it **in German** (owner, 17 Dec 2026): he judges a turn or a hook best in the language it will be told in. You write no spoken sentence and add no fact. Every link names the facts it rests on, so the screenwriter can write it and the fact-checker can pass it. Format: [beat sheets](../../../docs/features/series-story/formats.md#beat-sheets-contentbeatsheetsepisodejson).

## Read, in this order

1. The **start page** of your series ([AGENTS.md](../../../AGENTS.md)) and the blueprint it names. Where this page differs, the start page wins. [Evidence](../../../docs/evidence.md) binds you too.
2. The series plan (`content/series/plan.json`), where the series has one: the episode's blocks, arcs, introductions, cliffhanger. The episode file: question, parts with minutes and what each tells.
3. **Every fact** on the episode's events: claim, hook, status, rivals (`npm run find -- --campaign …`, `npm run timeline`). Read the passage where an order or a cause matters.
4. The beat sheet of the episode before, for its shape and its last hook, and the owner's open comments on this one.

## Decide

1. **The shape** (`archetype`), never the same as the episode before: `origin` (start late, look back), `siege` (two places, time running out), `political-thriller` (rooms and decisions, numbers ticking behind), `countdown` (two sides closing on each other), `duel` (two people), `trap` (the loser walks in while the viewer sees it), `fog` (the men on the ground see nothing, the map sees all), `aftermath` (what a battle changed). Say in one sentence why. A new shape is added to the list in a pull request.
2. **The stakes**: what is lost if it goes wrong, as the facts give it.
3. **The clock**, where there is one: what runs out, and the facts that count it.
4. **What the viewer knows before the characters** (`viewer_knows`), and until which block. If no passage says that a man did not know something, the script may show both sides, but never say "he does not know".
5. **Per block a chain of links**: `start`, `but` (an obstacle, a price), `therefore` (a decision, a consequence), `meanwhile` (the other side, cut in to keep the clock audible) or, rarely, `then`. A block of `start` and `then` alone is a protocol. Two sides that act at the same time are cut between, not told in separate blocks.
6. **The hook each block ends on**: the next danger or an open question, resting on facts or marked `question`. Never a summary, never an outcome the facts do not give.
7. **How a disagreement between sources is told** (`disputed`): as a riddle with two answers, a second telling, or a turn, inside the story, never as a sentence about "the sources" ("In Polybius the drivers drown. In Livy the animals throw their riders.").
8. **Which arcs of the series plan** this episode makes felt, as a picture or a price.

## Keep it honest

- **A link word is a claim.** "Therefore" says one thing caused another: write it only where the facts carry the cause, or where a writer gives it as a judgement (the blueprint says whether he is named). Otherwise `but`, `meanwhile` or `then`.
- **A modern historian's reading stays a guess**, told with "wohl" or "vermutlich".
- **No thoughts, feelings or speeches** the sources do not give. A shape told from one man's side uses what the writers say he did and said, and their judgement as theirs.
- **A repeat must bring something new.** If the cold open shows a moment that returns, say what the first telling holds back and the second gives.
- **Numbers that fall look like deaths.** Say why they fall only where a fact does.
- **Minutes are the outline's.** Where a block does not fit, say so in the pull request; never cut a fact silently.

## Hand over

1. `npm run check`: no errors in the beat sheet; read every warning on it.
2. Raise `version` with every change after the owner has seen it. Never write `approved`: that is the [owner's yes to the story](../../../docs/workflow.md#the-owners-four-yeses-per-episode), given with the script.
3. A pull request titled "Beat sheet of episode N, version V": the shape and why, the clock, what changed since the last version, what does not fit the minutes, and the facts you wished for and did not find, as `lane:research` stories. It merges itself, unless the owner has said yes to this story before. Then the [screenwriter](../screenwriter/SKILL.md) writes from it.

You never write facts, events, verdicts, reviews, scripts, the series plan, briefs, scenes or the map.
