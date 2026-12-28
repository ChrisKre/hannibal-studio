# Design topic: the scene editor

**Status: open.** Decided so far: the Studio app lane builds it, stories under epic [#246](https://github.com/ChrisKre/hannibal-studio/issues/246) ([decisions](../decisions.md)). And on 25 December: it is for correcting, and for adding single things. The rest is open. **How it becomes easy to use, with its bugs and the next slices: [editor-usability](editor-usability.md)** (open). The owner's idea of 8 December 2026, with the Studio app lane's proposal, user stories and a plan. It becomes a decision in [decisions.md](../decisions.md) only when the owner says so. Builds on [agent-scene-authoring](../features/scenes/proposal.md) (open) and the 6 Dec decisions (a studio app like After Effects with GeoLayers, but simple; the editor in step 2).

**Since 26 December 2026** the elements to edit are units of blocks, round pieces and portraits in the [block style](../style.md#the-block-style) (built for the Rhône scenes). A unit stays one object, so moving, retiming, replacing and locking stay as described; new are a handle to turn and one to widen a unit. Where this page says "counter", read "unit".

## The owner's idea (8 December 2026)

A tool like After Effects with GeoLayers 3 to **correct a scene when the agent did not get it right**: play the scene, replace visual elements, work with keyframes. The editor works **directly on the files**, but a session's changes must be **discardable** ("in case I mess up and want to revert"). No whole globe: **several really good campaign maps and their close-ups**. The current campaign map ends at Tarentum and is too small for the war in the east (Macedon, Greece).

## Proposal in one paragraph

The editor is a page over the same scene file the agent writes (`content/scenes/ID.json`), drawn by the same renderer as stills and films, so what the owner sees is what renders. Every change goes into the file and runs the same checks (ground, one empire in one colour, evidence). What the owner touches is marked `locked`, so the agent leaves it alone. An editing **session** has undo and redo, **Discard** returns every file to how it was when the session began, and **Keep** turns the session into a branch and a pull request. Keyframes are pinned to beats, not to seconds, so they move when the narration changes. Maps stay flat stages: more campaign maps (an eastern one first), close stages where an episode needs them, and a continuous zoom between them.

## Principles

1. **One truth.** No project format of its own: the editor reads and writes `content/scenes/`, `content/briefs/` and nothing else of the content. Agent and owner edit the same files.
2. **Same pixels.** The editor draws with `src/web/frame.ts` and the stage builds; a still from the editor is byte-identical to `npm run scene -- stills`.
3. **Checks on every save.** The scene's part of `npm run check` runs after each change; errors show on the object and block **Keep**, warnings show and do not block.
4. **Evidence survives editing.** Anything that states something (a place, a count, a time, a fight) keeps its `facts` or `assume`. Moving a thing to a place no fact gives asks for a one-line `why` (as `places` already have). Hand edits never invent a citation.
5. **The owner's hand wins.** A changed object gets `"locked": true`; the agent's next pass leaves it and the guard refuses to change it. Unlock is one click, for the owner.
6. **Sessions are cheap to throw away.** Nothing reaches `main` without a pull request; a discarded session leaves no trace in the files.
7. **Runs on the owner's PC** (`npm run studio`), where the stages are built and Chrome runs; the Episode pages stay an Artifact until they move in.

## Sessions, undo and discard

- **Start**: opening a scene starts a session. The editor records each file it may touch (path and sha256) in `.studio/session/` (outside git, ignored).
- **Every change** is a step in a journal (object, field, old value, new value). Undo and redo walk the journal; each step writes the file at once, so the file on disk is always the current state.
- **Discard session**: writes every touched file back from the snapshot and clears the journal. If a file changed on disk from outside during the session (an agent, a `git pull`), the editor shows it and asks before overwriting.
- **Keep session**: commits the touched files on a branch `edit/SCENE-DATE` with a message listing the steps, and opens the pull request. `content/scenes/` is big under the size rule, so it waits for the owner, who made it; one click to approve.
- **Crash**: the journal is on disk; on the next start the editor offers to resume or discard.

## Keyframes

Scene times are already written as a beat and an offset (`"at": "die-insel +2.5"`). Keys follow the same rule:

- A key is `{ at: "BEAT +s", value, ease }`. When a real voice makes a beat longer, the keys inside it stretch with it.
- What can be keyed, in this order: the **camera** (centre, width), a group's **position** along its path or at its points, **labels, popups and captions** in and out, **light**. More only when a scene needs it.
- Eases: linear, ease in, ease out, ease in-out, hold. A curve editor comes later, if the owner asks for it.
- What the scene already moves by rule (a march along a route at its speed, a fight, a volley) stays a rule; a key overrides it only where set, and the inspector shows which.

## Replacing elements

Click an object, then **Replace**: a list from the element catalogue (`src/scene/elements.ts`) filtered to what fits (a counter by a counter, a prop by a prop), released elements first, drafts marked. The replacement keeps position, timing, side and evidence; params it does not have are dropped and listed. Side colours come from the theme's `empires` table, never from the editor.

## Maps: campaign maps and close-ups instead of a globe

| Need | How | Lane | Cost |
|---|---|---|---|
| The war in the east (Illyria, Macedon, Greece, the Aegean), and all of Sicily | A second campaign stage, `campaign-east`, same projection rules and Gilded realms | Map | About a week with its realms |
| Close-ups (each battle field, each crossing) | Close stages like `rhone-crossing`, built per brief `needs` | Map | Days each |
| Moving between them in one shot | A continuous zoom across nested stages (campaign, region, close) | Map + Scene | Days |
| A globe opener | Coarse world relief in the painted look, cut into a campaign map | Map | About a week; only if an episode asks |
| A seamless globe like Google Earth | Not proposed: slow, hard to make identical renders, and the series does not need it | — | Months |

## Built so far

- **E1** (#247): `npm run studio` (`src/studio/serve.ts`, page `src/web/studio.ts`) lists the scenes and opens any of them on its own built stage (the page fetches `/stages/STAGE/`), with the preview's play, slider, beats, pan and zoom; a still from the editor is the `scene -- stills` call, and a test checks the bytes are equal. Read only: editing starts with the operations layer (#297) and sessions (#248).
- **E2** (#248): the scene view is the editor's own page now (`src/web/editor.ts`; the preview stays read-only). Every change goes to the server as operations (`POST /session/apply`) and through the journal of #297 (`src/studio/journal.ts`); undo, redo (Ctrl+Z, Ctrl+Shift+Z), Discard (asks again when a scene changed from outside) and Keep (`src/studio/keep.ts`: one commit on `edit/SCENE-DATE` made beside the checkout, pushed, `gh pr create` or the compare page; the kept files are staged so that pulling main later goes through). A session left open by a crash is offered back on the next start: resume or discard. The owner's edits are not locked by themselves; locking after a hand edit comes with the gestures (#250).
- **E3** (#249): the inspector and the layer list (`src/studio/inspect.ts`, pure, shared by page and tests): element, side, times as written and in seconds, facts, assume, why, locked; a click on the picture selects the nearest thing.
- **E4** (#250): dragging the selected thing moves it (a group whole, with Alt only its key at that second; a caption to its new spot), with the lock, as one undo step.
- **E5** (#251): times as handles on a bar of the beats, and −0,5 / +0,5 / jetzt per time; always written as beat + offset.
- **E6** (#252): Ersetzen in the inspector lists what a group may become on its side (`/elements`), a counter for a counter first, released looks first, drafts marked; the `replace` operation keeps place, times, side and evidence and names dropped params.
- **E7** (#253): after every change the scene's part of `npm run check` runs (`checkScenes` of #298); errors and warnings in a panel and on the object; Keep is disabled and refused by the server while there are errors.
- **E8** (#254): a locked thing must say what backs it (facts, assume, why or without_fact), a check in `npm run check` (`src/studio/evidence.ts`); before a hand edit of a thing nothing backs, the editor asks for a one-line why, and for a thing with facts whether they still hold at the new place. It never writes a fact or a citation.
- **E9** (#255): the timeline under the picture (`src/web/timeline.ts`): beats as a ruler, a track per object (camera, light, moods and realms one track of keys each), the second as a line; click to go there or to select, drag a key or a bar's end to retime, zoom with the buttons or Ctrl and the wheel.
- **E10** (#256): "◆ Kamera hier" writes the picture as it stands (free camera) as a camera key with `keyHere` (`src/scene/keys.ts`), at beat + offset, with an ease and seconds to get there, locked.
- **E11** (#257): "◆ Schlüssel hier" on a group keys its marks where they stand at that second, overriding the rule from there; the inspector says what moves it now (`whatMoves`). Words' in and out are their from and to (E5).
- **E12** (#258): the ease of each camera key in the inspector; new keys take the ease picked beside "Kamera hier".
- **Repairs** (#384 to #388, 26 December): the scene opens in the film's camera where it is first on screen; only a drag or the wheel begins the free view, which the picture names, and Play goes back to the film (Shift + Play or Shift + space stays; C switches). The wheel's limits follow the stage (`src/web/free-view.ts`). "ganz" fits any length, the camera is the first track. Notices over the picture stay until read. The page shows the agent's changes, and undo asks before it takes them back.

## User stories

Proposed stories, all for the owner. Slices go in order; each slice is usable on its own.

### Slice 1: correction mode

| # | Story | Accepted when |
|---|---|---|
| E1 | As the owner, I open any scene in the editor and play it, scrub it and jump to a beat, so that I see what the agent made | `npm run studio` lists the scenes; play, slider and beats work as in the preview; a still from the editor equals `scene -- stills` byte for byte |
| E2 | As the owner, I edit in a session I can undo step by step, discard whole, or keep, so that a mistake never costs me | Undo/redo for every change; Discard returns every touched file to its sha256 at start; Keep makes a branch and a pull request; a test kills the editor mid-session and resumes |
| E3 | As the owner, I click a thing on the map or in a layer list and see what it is, which facts back it, and whether it is locked | The inspector shows element, side, times, facts/assume, why, locked |
| E4 | As the owner, I drag a place, counter or label to where it belongs | The file gets the new metres and `locked`; the ground check runs at once and marks a boat on land |
| E5 | As the owner, I move when something starts or ends | Times are written as beat + offset; the beat list and stills follow |
| E6 | As the owner, I replace an element with another from the catalogue | Filtered list, released first; position, timing, side and evidence kept; dropped params listed |
| E7 | As the owner, I see the checks on every change and cannot keep a session that breaks them | Errors on the object and in a panel; Keep disabled while there are errors |
| E8 | As the owner, I cannot make a hand edit that silently claims something no source says | Moving a fact-backed place, or adding a thing that states something, asks for facts or a `why`; the check refuses it otherwise |

### Slice 2: keyframes

| # | Story | Accepted when |
|---|---|---|
| E9 | As the owner, I see a timeline with a track per object and the beats above it | Tracks for camera, groups, labels, light; beats as markers; zoom on the timeline |
| E10 | As the owner, I frame the camera by panning and zooming and press "key here" | Camera keys `{at, value, ease}` in the scene; play goes through them; stills match |
| E11 | As the owner, I key a group's position and a label's in and out | Keys override the rule only where set; the inspector says which |
| E12 | As the owner, I pick an ease per key | Linear, in, out, in-out, hold; a curve editor only if asked |

### Slice 3: agent and editor together

| # | Story | Accepted when |
|---|---|---|
| E13 | As the owner, I see what the agent changed since my last session and accept or reject it per object | A diff list per object against the last kept version; reject restores that object |
| E14 | As the owner, my corrections teach the agent | Each kept session adds its corrections to the brief's round as feedback (the storyboard boxes), so the scene skill learns from them |

### Map stories (Map lane, alongside)

| # | Story | Accepted when |
|---|---|---|
| M1 | As the owner, I have a campaign map of the east: the Adriatic, Illyria, Macedon, Greece, the Aegean | Stage `campaign-east` built, realms for 215 BC, stills in the painted look |
| M2 | As the owner, a shot can zoom from a campaign map into a close stage without a cut | One scene moves across two stages; frames are identical on rerun |
| M3 | As the owner, each battle an episode shows has its own close stage | Built from the brief's `needs`, one per episode as it comes |

## Plan

1. **Settle the open questions** of [agent-scene-authoring](../features/scenes/proposal.md) that the editor depends on. Proposed answers: the editor is for **correcting** what the agent made (building by hand later, if at all); locked hand edits; corrections flow back as feedback (E14).
2. **Lane** (decided 8 Dec): the Studio app lane already owns "the page the owner works in: play button and timeline, scene list, inspector, saving to the scene files" ([lanes](../lanes.md)), so no new lane is needed; it restarts with the editor as its work. Map takes M1 to M3. Which lane pauses, or whether four may run, is the owner's choice.
3. **Slice 1** (E1 to E8), from the preview page: about two weeks. Owner gate: he corrects one real scene (the Rhône pilot) with it.
4. **Slice 2** (E9 to E12): about two weeks, shaped by what he did by hand in slice 1.
5. **Slice 3** (E13, E14): after the scene skill exists.

## What is not proposed

A globe like Google Earth; an After Effects plugin or export; a second project format; editing facts or scripts in the editor (those stay with Research and Script, through their files and checks); the final cut, which stays in DaVinci.

The big picture these stories fit into: [studio-vision](studio-vision.md) (open).

## How to work on it

Add findings here. When the owner decides, the decision goes into [decisions.md](../decisions.md) and the stories become GitHub issues with the `lane:studio-app` (or `lane:map`) label, `ready` only from him.
