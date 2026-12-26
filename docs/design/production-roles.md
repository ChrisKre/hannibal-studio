# Design topic: production roles and their hand-offs

**Status: decided on 7 December 2026** ([decisions](../decisions.md), [#148](https://github.com/ChrisKre/hannibal-studio/issues/148)): the owner followed all eight recommendations in "Open questions" below. Since then: the storyboard format and its rounds are built, the way and the owner's yeses are on [workflow](../workflow.md) (17 Dec), and the Showrunner and Dramaturg runs were switched on on 22 Dec ([routines](../routines.md)). The page stays as the reasoning; where it says "recommendation", read "decided".

## The idea

Raised by the owner on 7 December 2026, in his words: *"I want them to work in workflow with defined routines."* A screenwriter picks up an episode and writes its script; Research fills the gaps the script finds; a map designer styles the map to match the script; a scene designer is "responsible for the final video: tracking roles, effects, pop-ups, moods", makes mock-ups or a storyboard, and gets the owner's feedback through "a story board in form of a canvas", recreated "whenever the designer releases the next iteration up to the final version"; Export renders "in highest resolution and quality possible". His questions: does the episode already describe its tone, or how is it set? Does the episode need a per-episode style document for the map designer, and who fills it? Where does the scene designer's reference live?

The coordinator recommended, and the owner accepted as the direction for this page: tone in two layers (series brief, then an optional line per episode); no style document per episode, the storyboard carries what an episode needs to look like; the storyboard as a tab on the existing episode page, versioned until he approves; the episode's state decides who works next; for the pilot every step by hand.

## What already exists, and what this page adds

Most of the chain was decided on 7 December ([episode-pages-and-pipeline](episode-pages-and-pipeline.md), [decisions](../decisions.md)): the episode file and its status, the episode pages, the visual brief, the 13 steps from outline to release and the owner's six yeses. This page does not reopen any of that. It adds four things:

1. **The roles as written instructions**: three drafts, one per craft, in [roles/](roles/).
2. **Tone**: where it is set and how the screenwriter reads it.
3. **The storyboard as the owner sees it**: the visual brief (#113) drawn as a board of beat cards with stills, in iterations with a version number, on the episode page.
4. **Who picks up what, when**: each role's queue read from the files, so the routines can be scheduled later without new rules.

### Roles are skills, not separate agents

[decisions](../decisions.md) (5 Dec, "one assistant with skills, not an agent for each craft") and [lanes](../lanes.md#roles) say each craft is a **skill of the one assistant**; only independent checks (`fact-verifier`, `fact-checker`) are separate agents, because a writer tends to confirm their own work. The roles below follow that:

| Owner's name | Skill (lane) | Its checker | Draft |
|---|---|---|---|
| Showrunner (added 8 Dec, [series-structure](series-structure.md)) | `showrunner` (Script), a weekly routine after one hand run | The owner on the Series tab; `npm run check` ([#234](https://github.com/ChrisKre/hannibal-studio/issues/234)) | [roles/showrunner.md](roles/showrunner.md) |
| Screenwriter | `script` (Script) | `fact-checker` agent, sentence by sentence | [roles/script.md](roles/script.md) |
| Map designer | `map` (Map) | The owner on stills; the map's tests | [roles/map.md](roles/map.md) |
| Scene designer | `scene` (Scene) | `npm run check` on source tags; `film-review` and a test viewer; the owner | [roles/scene.md](roles/scene.md) |
| Researcher | `research` (Research), exists | `fact-verifier` agent | [research skill](../../.claude/skills/research/SKILL.md) |
| Render engineer | Commands and tests (Export) | Identical renders, measured | none needed |

[plan](../plan.md#rules-that-decide-later-work) says a skill is written only after its work has been done once by hand. So the drafts live here, under `docs/design/`, and nothing loads them yet. Each moves to `.claude/skills/NAME/SKILL.md` after the pilot has done its step by hand and the owner has corrected the draft with what that showed.

## Tone

| Layer | Where | Says | Written by |
|---|---|---|---|
| Channel voice | The [series brief](../series-brief.md) ([#125](https://github.com/ChrisKre/hannibal-studio/issues/125), drafted 7 Dec) | Focus on battles and strategy; who carries the story; what to leave out; how much of the sources' disagreement to show; one paragraph in the owner's words as a sample | The owner; anything not his is marked as a proposal |
| Tones | [storytelling](../storytelling.md#tones) | The kinds of tone (dramatic, explaining, so far) and what each must beware of | Binding, corrected after each video |
| Episode | A new optional field `tone` on the episode file, one line, only where it differs from the brief | E.g. "dramatic, held back: the Rhône as a siege of water" | Script lane; the size rule makes the change big, so the owner sees every tone line |
| Part | An optional `tone` on a part of the outline | Where one part turns (the gorge ambush in a dramatic tone inside an explaining episode) | Script lane |

The tone never changes a fact, a number or how sure we are ([storytelling](../storytelling.md#tones)). The brief's lines marked as proposals hold until the owner changes them.

## The storyboard

**It is the visual brief** (`content/briefs/ID.json`, [#113](https://github.com/ChrisKre/hannibal-studio/issues/113)): one file per script, beat by beat. No second document. This page adds three things to the format #113 describes.

### 1. An episode header: the per-episode visual reference

The owner asked whether the map designer needs a style document per episode. **Recommendation: no.** [style.md](../style.md) is the one rulebook for the look; a second document per episode would drift from it. What an episode needs to look like goes into the **header of its brief**, written by the scene designer, choosing only from style.md:

| Header field | Says | Example (Rhône half) |
|---|---|---|
| `stages` | Which maps, with the extent each beat range needs | Campaign map (Spain to the Po); a new Rhône stage around the crossing |
| `theme` | Campaign theme and palette (A by default; the two alternatives only per scene, never mixed) | Hannibal |
| `light` | The rungs of the light ladder used, and where the hour comes from | Evening default; night for the crossing only where a fact gives night |
| `counters` | The units: kind of troops and side ([block style](../style.md#the-block-style), 26 Dec; before: worn or clean, plain or hero) | Carthage's foot and Numidian horse; the Volcae as Gauls |
| `standards` | Who is a portrait, who a round piece (26 Dec; before: which rank of standard) | Hannibal a portrait with his guard; Hanno a round piece |
| `needs` | What the ground lacks, each one an issue for the Map lane | Rhône stage with river width; boats and rafts as signs; the far bank's Gauls' camp |
| `effects` | Which effects from the catalogue the episode uses, and how often | Arrows once, at the crossing |
| `open` | Looks still open in style.md that this episode touches, with their issue | Whether standards stay (#143); tags in film (#145) |

So the map designer always has one place to look per episode, the scene designer fills it, and the owner sees it at the top of the storyboard tab.

### 2. Iterations with a version number

| Field | Means |
|---|---|
| `version` | 1, 2, 3 … Raised by every pull request that changes the brief |
| `fidelity` | `board` (cards and rough stills on the stage as it is), `animatic` (stills from the scene file at the beats' seconds, test voice timing), `film` (the draft film) |
| `changes` | Per version: what changed and which of the owner's comments (by issue) it answers |
| `approved` | `{ version, at }`, set only in a pull request the owner approves |
| Per beat `made_from` | The hash of the beat it was drawn from (as #113 asks), so the card says when the script moved on |

Fidelity rises with the iterations; the owner can stop it at any level. Version 1 is a `board` from the script draft, version 2 or 3 usually an `animatic` once the Map lane has delivered the ground, and the scene is built from the approved version.

### 3. On the episode page, as a board

A **Storyboard** tab on the existing "Episode pages" artifact ([#114](https://github.com/ChrisKre/hannibal-studio/issues/114), [content](../content.md#episode-pages)), beside the script, so each episode has one page:

- The header above (stages, theme, light, needs, open looks).
- A grid of **beat cards**, in script order: the still (or stills), the German text, what happens, camera, layers, effects, words on screen, time and weather with how sure, and the source tags (green: verified or compared fact; amber: unverified, DRAFT; red: invented, TEST; grey: guess or reconstruction said on screen).
- The version and fidelity at the top, a switch to the previous version's stills beside each card, and the `changes` list.
- **Comments on a card** (`on: "beat:ID"`) and **a tick per card**, saved in the page's store as today. An "approve version N" request works like the `locked` request: it opens a `needs-owner` issue, and only his approval of the pull request sets `approved`.

The owner asked for "a canvas". A board of cards in a tab gives the same: everything at a glance, a comment on any card. A free canvas (drag cards, draw on stills) is a bigger build; recommendation: the tab first, and a canvas only if the board proves too stiff.

**Stills are not in git** (renders are not). They are published with the page as its own files (`stills/EPISODE/vN/BEAT.jpg`), drawn by `npm run scene -- stills` or the map's stills from the files in git, so any version can be drawn again.

### The feedback loop

1. The scene designer opens a pull request with brief version N, draws its stills and republishes the page.
2. The owner comments on cards and ticks the ones that are fine.
3. He sends the round ("Send to the designer"). The Read run's step 7 turns the round into one `lane:scene` story, a `lane:map` story for the ground and a bug for render errors (`npm run storyboard -- round`; built 8 Dec, [#158](https://github.com/ChrisKre/hannibal-studio/issues/158), [content](../content.md#storyboard-feedback)). For the pilot, the thread does it by hand right away instead of waiting for the night.
4. The scene designer answers every comment in version N+1 in `changes[].replies` (`answered`, or `declined` with why; every must-change is answered or declined), marks the cards it changed (`changed_in`) and the ones he said to keep (`kept`), and tells him with `npm run storyboard -- note`.
5. When he is content, he asks for approval on the page; his approval of the pull request sets `approved`. Then the scene is built.

## Who picks up what: queues from the files

The episode's status alone cannot drive every role: a storyboard and a scene have their own states. Each role's queue is read from the files, so no extra status field can fall out of step with them. Later a command (`npm run due -- ROLE`, Harness lane) lists it; until then each step is started by hand.

| Role | Picks up an episode when | Does | Hands to |
|---|---|---|---|
| Showrunner | Weekly; or an episode becomes firm and has no series plan; or the owner has open comments on the Series tab | Series plan in `content/series/plan.json`: arcs, introductions, blocks per episode, ideas, research needs; a reply to every comment; continuity review of a new script | Screenwriter (the plan), Research (`research` needs as stories) |
| Screenwriter | It is firm ([production.json](../content.md#nightly-proposals-contentproductionjson-npm-run-proposals)), at `outline`, has parts, its question is approved and it has a series plan; or it is at `draft` and has open script comments | Script draft from the parts; gaps as `missing` questions and research stories; fact-checker; status `draft`, then `review` when nothing is unsupported | Research (gaps), scene designer (beats) |
| Researcher | A part names `missing`, a beat rests on a fact that is not verified, or the fact-checker found a sentence `partly` | Research stories into the queue; the Read run reads them; facts verified | Screenwriter: the beat can be written or firmed up |
| Scene designer | At `draft` or later and it has no brief; or the brief is older than its beats; or it has open storyboard comments | Brief version N+1 with stills; `needs` as Map issues | Map designer (needs), the owner (the board) |
| Map designer | An open `lane:map` issue from a brief's `needs`, oldest firm episode first | Stage, places, look elements, stills; within style.md, new looks only on the style sheet | Scene designer: the ground |
| Scene designer | The brief is approved | Scene file, stills, draft film with DRAFT and TEST marks; `film-review` | The owner in the preview (G4), Export |
| Export | The scene is approved (draft film), or the episode is `locked` (final) | Narration, frames, the highest-quality master and the DaVinci package | The owner, in DaVinci |

Script and storyboard run side by side once the script is a `draft`, as decided; a beat that changes only marks its card out of date.

### Export: "highest quality"

[decisions](../decisions.md) already fix the rendering rules (720 layout units on the short side, fixed encoder threads, identical renders). What "highest quality" means in numbers is open. Recommendation, to measure on the pilot: frames as lossless PNG at **3840 × 2160**, a master in a lossless or near-lossless editing codec for DaVinci (ProRes 422 HQ, layers with alpha in ProRes 4444), and the frame rate the owner picks (30 is half the render time of 60). The render time per minute at 4K decides whether it runs on the owner's PC or in the cloud.

## Lanes

Each role works only in its lane's folders ([lanes](../lanes.md#who-owns-what)) and asks another lane through an issue. This page changes one row: the Scene lane writes the brief's header, and the Map lane takes its `needs` as issues.

| Role | Writes | Never writes |
|---|---|---|
| Screenwriter | `content/scripts/`, `content/episodes/` (up to `review`; `tone`, `gaps`, questions), the pronunciation list | Facts, events, briefs, scenes, map |
| Map designer | `data/`, `src/map/`, the drawing of the ground in `src/web/`, stage stills; findings in the style's design pages | Scenes, briefs, `docs/style.md` rows the owner has not decided |
| Scene designer | `content/briefs/`, `content/scenes/`, the drawing of what moves in `src/scene/` and `src/web/` | Scripts, facts, the ground |
| Studio app | The storyboard tab in `src/app/` | Briefs' content |

**At most three lanes are active** (lifted on 15 Dec; the plan names the active lanes). The pilot needs Script, Research and Map first, then Scene and Studio app once a script draft exists. Which lanes to pause when is the owner's call (see the open questions).

## The pilot: the Rhône half of episode 4

All by hand, one step at a time, in threads, each step a pull request:

1. **Script** (Script lane): the Rhône parts of `ueber-die-alpen` as German beats, about 8 minutes, from the draft [script role](roles/script.md). Fact-checker. Gaps to Research.
2. **Research**: the gaps the script raised.
3. **Storyboard v1** (Scene lane): brief with header and beat cards, `board` fidelity, on the page. Needs to Map.
4. **Map**: the Rhône stage and what the needs list asks.
5. **Storyboard v2**, `animatic`: the owner's comments answered, stills on the new stage. Repeat until he approves.
6. **Scene and draft film**; the owner in the preview.
7. **Export**: one minute at the recommended quality, to measure the render time.

After each step, the draft role is corrected with what the step showed, and the owner reviews it. Only once the chain has run end to end are the routines scheduled.

## Open questions

| Question | Options | Recommendation |
|---|---|---|
| 1. Where do the role prompts live? | `.claude/skills/` now · drafts in `docs/design/roles/` until the pilot step has run by hand · separate agents in `.claude/agents/` | **Drafts now, skills after each pilot step**: the plan's rule, and one assistant with skills, as decided |
| 2. Where is the tone set? | Series brief only · brief plus an optional `tone` per episode and part · a tone per episode always | **Brief plus optional lines**: one voice, exceptions written down |
| 3. A style document per episode? | Yes, a file per episode · a header in the brief · nothing extra | **A header in the brief**: one file per episode, style.md stays the one rulebook |
| 4. What does the owner see the storyboard on? | A tab on the episode page · a separate canvas artifact · stills in a pull request | **A tab on the episode page**, a canvas only if the board proves too stiff |
| 5. Who drives the queue? | The episode status alone · queues read from the files · a new production status per role | **Queues from the files**: nothing to keep in step |
| 6. Which lanes run the pilot? | Script, Research, Map now, then Scene and Studio app · Scene now too, over the limit of three | **Script, Research, Map now**; switch Map or Research for Scene and Studio app once the script draft is checked |
| 7. Export quality | 1080p · 4K at 30 · 4K at 60 | **4K at 30**, measured on one minute of the pilot before it is fixed |
| 8. Does the storyboard need its own independent checker? | `npm run check` on source tags alone · a `picture-checker` agent like the fact-checker | **The check alone for now**; an agent once #145 settles what a picture may show |

## What it touches if decided

- New stories, one per lane: the `script` skill from the pilot (Script); the brief's header, versions and fidelity added to #113 (Scene); the storyboard tab (Studio app); `npm run due` (Harness); the episode's `tone` field and its check (Script, Harness); the 4K master (Export).
- [lanes](../lanes.md) (roles table, the brief header), [content](../content.md) (episode `tone`, brief fields), [routines](../routines.md) (storyboard comments in Read step 7; the roles' runs, later).

## Findings

None yet.
