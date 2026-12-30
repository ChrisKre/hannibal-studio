# Series story: the exact formats

What this feature is and what holds: [README](README.md). The files stand here in the order they are written: the plan of the series, an episode's beat sheet, its script, the review of the script, and the episode file that ties them together. "Checked" says whether `npm run check` enforces a rule.

## Series plan: `content/series/plan.json`

The showrunner's plan for the series as one story ([#232](https://github.com/ChrisKre/hannibal-studio/issues/232); decided by the owner on 8 Dec 2026, [decisions](../../decisions.md); [role](../../design/roles/showrunner.md)). One file; **the showrunner is its one writer**, except for `ideas`, which anyone may add to. The screenwriter reads an episode's part of it before writing beats; the Episode pages show it ([#233](https://github.com/ChrisKre/hannibal-studio/issues/233)); `npm run check` judges it ([#234](https://github.com/ChrisKre/hannibal-studio/issues/234)). It writes no beats and no claims: every entry names the facts it would rest on, or says what is missing in `gap`.

```json
{
  "run": "hand-1", "date": "2026-12-08", "note": "…",
  "arcs": [{ "id": "37-elefanten", "title": "37 Elefanten", "thread": "elephants", "tells": "…",
             "steps": [{ "episode": "ueber-die-alpen", "what": "…", "facts": ["elephants-thirty-seven"], "gap": "…" }] }],
  "introductions": [{ "id": "publius-scipio", "entity": "publius-scipio", "name": "…", "episode": "ueber-die-alpen", "keep": true, "facts": ["scipio-consul"], "gap": "…" }],
  "episodes": { "ueber-die-alpen": { "blocks": [
    { "id": "recap", "kind": "recap", "minutes": 1.25, "what": "…", "facts": ["…"], "recalls": ["krieg-in-der-toga"],
      "part": "wie-er-herkam", "new_part": true, "entity": "…", "arc": "…", "gap": "…" } ] } },
  "ideas": [{ "id": "…", "what": "…", "episodes": ["…"], "facts": ["…"], "state": "open", "issue": 807 }],
  "research": [{ "id": "sempronius", "ask": "…", "for": ["ticinus", "trebia"], "passage": "Polybius 3.68-3.71" }],
  "replies": [{ "comment": "COMMENT-ID", "state": "answered", "why": "…", "changed_in": "hand-2" }]
}
```

- **Ids are stable**: the owner's comments on the pages attach to `series:ARC`, `series:EPISODE:BLOCK` and `series:idea:ID`. A block's id is its kind, with `-2`, `-3` for a second of the same kind in an episode. Renaming an id orphans its comments; the showrunner keeps them.
- **Block kinds**: `cold-open`, `title`, `series-opening` (episode 1, instead of a recap), `recap`, `introduction`, `setup`, `callback`, `flashback`, `meanwhile`, `cliffhanger`. `minutes` on frame blocks (cold open, title, recap, cliffhanger); blocks inside a part have none and count against the part. `part` names the episode's part where it has `parts`; `new_part` marks a part the plan asks for and the outline does not have yet (the showrunner proposes it; the outline changes in a pull request the owner approves).
- `recalls` names earlier episodes a recap or callback draws on; `arc` ties a block to an arc; `entity` to the person introduced.
- **Introductions**: `keep` true for a name the viewer must keep (at most three new ones an episode, [series brief](../../series-brief.md)), false for one said once. `entity` where the entity exists, else `name` and a `gap`.
- **Ideas** wait for their episodes. `state` is `open`, `partly told`, `told` or `dropped`; `issue` where an issue describes it, as for the ideas of the [lab](../../lab/ideas.md). The storyboard of each episode an `open` idea names [answers it](../storyboard-and-elements/README.md#the-first-step-the-open-ideas). It becomes `told` when its episodes tell it.
- **Replies** answer the owner's comments, one per comment: `answered` (with `changed_in`, the run that changed it), `declined` (with `why`) or `open`.
- `research` lists the facts the plan needs and does not have, for research stories in the episode's milestone.

**`npm run check` judges it** (`src/check/series.ts`, [#234](https://github.com/ChrisKre/hannibal-studio/issues/234)):

| Error | Warning |
|---|---|
| A fact, entity, event, episode, arc or part it names does not exist (a part may be missing when `new_part` is set); a block kind not in the list; an id used twice among arcs, introductions, ideas, research or one episode's blocks; a reply to a comment answered twice, with another state, `declined` without `why` or `answered` without `changed_in`; an introduction with neither `entity` nor `name` and `gap` | A person introduced in two episodes (in `introductions` or by a block's `entity`); a person named in a script beat of an earlier episode than the one that introduces them (their name or a source's name for them, whole words); a `setup` without an `arc`, or whose arc no later episode carries (a block or an arc step); `recalls` naming an episode that does not come before; frame blocks in a part longer than the part; an episode past about 20 minutes (over 22: its parts' minutes plus frame blocks outside them); a firm episode with no blocks in the plan |

`npm run status` says under each episode whether the plan has blocks for it and how many of the owner's series comments on it are `open` in `replies`.

## Beat sheets: `content/beatsheets/EPISODE.json`

How one episode is told, decided before its script is written (owner, 17 Dec 2026, [decisions](../../decisions.md); [role](../../../.claude/skills/dramaturg/SKILL.md); the owner says yes to it together with its script, [workflow](../../workflow.md#the-owners-four-yeses-per-episode)). One file per episode, named as the episode; **the dramaturg is its one writer**. It holds no spoken sentence and no claim of its own: every link names the facts it rests on.

```json
{
  "episode": "ueber-die-alpen", "version": 1, "date": "2026-12-17", "language": "de", "covers": "…",
  "approved": { "version": 1, "script": "rhone-a", "at": "2026-12-30" },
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
- **`disputed`**: how a disagreement between sources is told in the block. A disputed fact is always told as disputed ([evidence](../../evidence.md)); `how` says in which form.
- **`hook`**: what the block ends on: the next danger, or an open question.
- **`version`** rises with every change the owner has seen. **`approved`** is set only in the pull request the owner merges ("Yes: story of episode N"); it names the version he said yes to and the `script` he heard with it. Without `script` the yes is from before 30 December 2026 and holds for the sheet. The size rule makes a sheet that has a yes, or gets one, big; any other merges itself.
- A block's `id` is stable: the owner's comments attach to it. The title card has no block.

**`npm run check` judges it** (`src/check/beatsheet.ts`):

| Error | Warning |
|---|---|
| The file's episode does not exist, or the file names another; an archetype or link not in the list; a part, fact or arc that does not exist; a link without `what`, or with neither `facts` nor `without_fact`; a second `start` in a block; a block id used twice; `viewer_knows` until a block that is not there; `approved` naming a version that does not exist | A block with no `but` and no `therefore` (a protocol); a block without a hook; a disputed fact in a block whose `disputed` does not name it and say how; a `countdown` without a clock; the same archetype as the episode before; a story the owner said yes to whose sheet has a new version, or whose episode names another script |

`npm run status` lists under "Waiting for your yes" every script whose story has no yes yet, or changed since.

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
| A disputed fact is told as disputed, and the beat sets `says_disputed`. It needs no word if the owner has ruled it over every rival (`ruling`), or if the beat tells nothing of what is disputed, tells it as a guess ("wohl"), or an earlier beat has told the dispute: then `"dispute_not_told": { "FACT": "the reason, in one sentence" }` | One warning per script lists the rest, beat by beat. It holds nothing back until release: only `locked` needs all of them settled |
| **A beat may last longer than its words** (`pace`, decided 27 Dec 2026, [#510](https://github.com/ChrisKre/hannibal-studio/issues/510)): `"pace": { "seconds": 82, "sentences": [1, 4.6, 13, 38.5, 68.6] }` gives the beat's whole length and the second at which each sentence begins; between them the picture tells the story alone. The length holds whatever the voice does, and offsets into the beat are plain seconds. `voice -- beats` writes one file per sentence (`BEAT.1.wav`, `BEAT.2.wav`, …) and says when one is longer than its room. It is timing, not content: a review does not lapse by it | One beginning per sentence, each with room for its words at 130 a minute |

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

One video, with its status (decided 7 December 2026 on [#110](https://github.com/ChrisKre/hannibal-studio/issues/110); built in #112). The status lives here, not on the script: an episode has one status, even with several script drafts. The fields below are what the check needs; the series outline ([#107](https://github.com/ChrisKre/hannibal-studio/issues/107)) may add more, such as files for threads.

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
| `locked` | The owner approved the script, every questionable fact and the sample. A change to the script lapses its review, which is an error until it is `review` again | All of `review`; no disputed fact is told as plain; every **questionable** fact the script and scene name is `checked`; `sample` lists at least 10 of the other facts they name (all of them, if fewer), each `checked` |
| `published` | The video is online | `published.date`, `published.url` (https) and `published.facts`: every fact the video used, frozen at release |

- **Questionable facts** ([decisions](../../decisions.md), 6 December 2026): a rival (`disputed_by`); one modern book alone (every source is the same one of the owner's books); the verifier ever found it `partly` or `unsupported` (`npm run verdict` keeps `"doubted": true` on the verdict once it has); a source page read by text recognition (from the book's `pages.json`, where the library is). Interpretations are not marked in the format yet ([#46](https://github.com/ChrisKre/hannibal-studio/issues/46)), so they are not found.
- **The facts an episode uses** are those its script's beats name and those its scene names anywhere under a `facts` key.
- **Where the private library is not** (GitHub's checks), facts from the owner's books cannot be judged for `locked`: a warning, as for their checks.
- **Who moves it:** the Script lane up to `draft`; `review` comes in the pull request of the owner's yes to the Film (26 Dec 2026; until then `npm run status` says "ready for review"); `locked` and `published` only the owner. The size rule makes every change in `content/episodes/` big, so a status change waits for him.
- **After release:** a published episode is found by `npm run uses` through `published.facts`. A fact it used that has changed since the owner signed it, or no longer exists, is a warning on the episode: does the video need a correction note?
- **The series outline** ([#107](https://github.com/ChrisKre/hannibal-studio/issues/107)) adds fields the check does not judge yet: `sets_up` and `pays_off` (`[{ "thread", "events", "recalls": [EPISODE] }]`), `gaps` (what the library lacks for the span, in words) and `note`. Threads stay words.
- **The outline in parts** (built for the Alps video, [#28](https://github.com/ChrisKre/hannibal-studio/issues/28)): `parts` is a list of `{ "id", "title", "minutes", "tells", "events", "questions": [{ "ask", "facts", "missing" }] }`. A part's events must be the episode's events or part of one; a question names the facts that answer it, or says what is `missing` (a passage and the research story), or both. A part that names a disputed fact without its rival is a warning: the video must say that the sources disagree.
- `npm run status` lists the episodes in order, with their status and what each still needs for the next one.
- **What new facts have not reached** (built in [#123](https://github.com/ChrisKre/hannibal-studio/issues/123)): `seen.outline` and `seen.script` list the facts on the episode's events (with the events that are `part_of` them) when its outline and its script were last looked at. A fact added to those events since, or taken off them, makes that part stale: a warning in `npm run check` and a `stale:` line in `npm run status`, naming the facts, until a pull request handles them and runs `npm run seen -- EPISODE outline` (or `script`), which writes the list again. The script counts once the episode names one; an episode without `seen` has seen nothing. `locked` and `published` episodes are not marked: their correction warnings above cover them. Never run `seen` only to silence the warning: the run that proposes the changes ([#124](https://github.com/ChrisKre/hannibal-studio/issues/124)) does, in the pull request that handles them.

### Nightly proposals: `content/production.json`, `npm run proposals`

Built in [#124](https://github.com/ChrisKre/hannibal-studio/issues/124), as decided by the owner on 7 December 2026 ([decisions](../../decisions.md)).

- `content/production.json` names the episode in production: `{ "episode": "ueber-die-alpen" }`. It and the next three by number are **firm**: a change to them needs the owner. The file is the owner's (the size rule makes it big). Without it, every episode counts as firm. The check refuses a name that is not an episode.
- `npm run proposals [-- --json]` lists tonight's work for the Propose run ([routines](../../routines.md#propose-daily-after-read)): every episode whose outline or script has not seen the facts on its events, with the new facts, the events that carry them, the kind of proposal (`outline`, `script`, `correction`) and why it waits for the owner, if it does; and every **event that no episode tells** (also a warning in `npm run check`), so that a new event from Read finds its episode.
- **Outline-only changes merge themselves** ([lanes](../../lanes.md#workflow)): a change to an episode file that is at `outline` before and after, is not firm, and touches only `events`, `gaps` and `seen` is small. A new or removed episode, any other key (title, question, number, threads, parts, note), a firm episode or any later status is big.
