# Map video studio

**Goal.** Animated map videos in German for YouTube, entertaining and true. The promise: every sentence can be traced to a source, or is openly marked as a guess. The videos are the product; the studio serves them.

**First, find your series and open its start page.** It names the story blueprint, the look, the units, the files, and what does not belong there. Another series' blueprint, look and units never apply.

| Series | Start page | In a command |
|---|---|---|
| Hannibal, the Second Punic War | [start page](series/hannibal/README.md) | nothing to add |
| Caesar, Gaul and the civil war | [start page](series/caesar/README.md) | `--series caesar` |
| Map explainers, such as the place names | [start page](series/explainer/README.md) | `--series explainer` |
| Stuttgart, a trial of one minute | [start page](series/stuttgart/README.md) | `--series stuttgart` |

The task or your project says which series it is; if neither does, ask. Work on the shared studio needs none.

**Then:** `npm run status` (where we are), [plan](docs/plan.md), [handover](docs/handover.md). [Decisions that hold](docs/decisions.md) are binding. How an episode is made, which routine does what and where the owner says yes: [workflow](docs/workflow.md). The files: [content/README.md](content/README.md).

## Commands

Node 22.18 or later runs the TypeScript directly; `npm ci` installs the packages. Stills and films need Google Chrome (or `CHROME` set to its path). **All commands: [docs/commands.md](docs/commands.md).** Every day:

- `npm run check [-- FILE…]`: the evidence rules, the links and tables of the docs.
- `npm test`: quick tests.
- `npm run status`: the step, open questions, what waits for the owner's yes.
- `npm run find`, `timeline`, `uses`: ask the facts and events.

## Evidence rules

- Work in this order: source text, fact, beat sheet, script, scene. If a script needs more than a fact says, go back to the source. Never widen a fact to fit.
- A fact names its passage and the words that support it. Words from texts under copyright stay in the private library (`HANNIBAL_LIBRARY`), outside git.
- `compared` and `checked` are refused without a source text. Both store a hash of claim, words and passage, and lapse when any changes.
- **Only the owner sets `checked`.** Never write `content/checks/` or `content/releases/`, never run `sign` or `release`, never set a status to `checked`.
- **Only the `fact-verifier` agent judges facts** (`verified`). It gets `npm run packet` and nothing else; its report goes in through `npm run verdict`. Never write a verdict yourself, never verify a fact you wrote in the same context.
- **Only the `fact-checker` agent judges scripts**, sentence by sentence. It gets `npm run script-packet` and nothing else; its report goes in through `npm run review`. Never write a review yourself, never check a script you wrote in the same context. Test it only on errors it has not been tuned against (`tests/planted/`).
- Fix what agents can fix (narrow, research again, write a rival). Raise to the owner **only contradictions**: sources that disagree on something a video needs, or a dispute the agents cannot settle. Raise them as GitHub issues labelled `contradiction`, quoting both passages.
- Warn when a script uses a disputed fact without saying so.
- **Never invent a quotation or a citation.** If a source is missing, stop and ask the owner.
- Never change an object marked `"locked": true`.

## Building rules

- Thinnest path to a finished film, then widen it. No feature without a video that needs it now.
- One language: TypeScript. A second one needs a measurement.
- A frame follows from the scene file and its second alone; only a fight may be worked out from its first second, in fixed steps. The same input gives the same map and the same film on the same setup.
- Every beat names something visible that happens. A camera move alone does not count.
- Test against held-out data, never against data used for fitting. Tests use temporary folders and free ports.
- Rendering: fixed encoder threads; layout at 720 units on the short side; Chrome with `--font-render-hinting=none --disable-lcd-text`, GPU off (only `film --card` uses it); frames leave the browser as Blobs.
- Never skip hooks (`--no-verify`).
- **No hook runs in a project's cloud thread.** The guard that refuses forbidden edits and commands, the check after each edit and the status at the start work only on the owner's PC and in sessions outside a project. So keep the rules yourself, and run `npm run check -- FILE` after you change a content file.

## Working in parallel

Details in [lanes](docs/lanes.md).

- **Work starts on the owner's word.** When he says "do it" in a chat, find the issue (story, bug, contradiction, chore) or create it, and begin. Never start a story nobody asked for. **Every pull request links its issue.** Milestones are videos.
- **Lanes are labels** (Library, Research, Script, Map, Scene, Studio app, Export, Harness): they show which area is touched and who is asked about it. A thread may touch several; it says so on its issue, and keeps out of files another open pull request changes.
- **Branch, commit and open a pull request** with the template filled in. Never push to `main`, never merge. A `small` pull request merges itself when the check passes; a big one waits for the owner ([size rule](docs/lanes.md#workflow)).
- **The repo is the source of truth.** An issue that decides or teaches something closes only through a pull request that writes the outcome into a file: a decision as one line in [decisions](docs/decisions.md) and a [file of its own](docs/decisions/2026-12-30-one-file-per-decision.md), status into the [plan](docs/plan.md).
- **Open ideas are `discussion` issues**, mirrored in a page marked open. Add findings there; never decide one, build on it or treat it as a rule.
- **Shared files have one writer** ([which](docs/lanes.md#shared-files)). Do not edit `docs/handover.md` or the "Built" part of `docs/plan.md` unless your pull request ends a plan step or the owner asks.

## Writing docs

- One folder per feature, `docs/features/NAME/`: `README.md` (only what is true now, in plain words), `formats.md` (exact formats), `proposal.md` (only what is open), `evidence/` (proof that it works, and how to make it again). The pattern is [voice and sound](docs/features/voice-and-sound/README.md).
- What holds for one series stands on its start page or behind it, with the same headings on each (`npm run check` looks).
- A rule stands in one place; other pages link to it. What is out is deleted: git keeps the history.

## Done

A change is done when `npm run check` and `npm test` pass. A step is done when its criteria in [docs/plan.md](docs/plan.md) are met **and the owner approves**. Stop at each gate; other work goes on. At the end of every session, write the **Handover** section of your pull request. Say plainly what is unverified, what failed and what was skipped.

## Read before

Your series' start page comes first and says which of these pages do not apply. **Read the sections named, not the whole page,** and the rest only when the task needs it. Every line in [decisions](docs/decisions.md) binds whoever works on its subject.

| Task | Read |
|---|---|
| Anything | Decisions: [the channel](docs/decisions.md#the-channel), [truth](docs/decisions.md#truth), [working together](docs/decisions.md#working-together). Before your first pull request: [how work arrives](docs/lanes.md#workflow) |
| Research, facts, sources | The `research` skill; [evidence](docs/evidence.md) (binding), [facts and library](docs/features/facts-and-library/README.md) |
| Beat sheets, scripts | The blueprint your start page names, and [storytelling](docs/storytelling.md) (binding); [evidence](docs/evidence.md); decisions: [from a book to a film](docs/decisions.md#from-a-book-to-a-film). Then the skill of your own role: [`dramaturg`](.claude/skills/dramaturg/SKILL.md) for a beat sheet, [`screenwriter`](.claude/skills/screenwriter/SKILL.md) for a script. The owner says [one yes to both](docs/workflow.md#the-owners-four-yeses-per-episode), after he has heard the script; a new style starts with one script |
| Episodes, statuses, the visual brief | [workflow](docs/workflow.md); [content formats](docs/features/series-story/formats.md#episodes-contentepisodesidjson); storyboards: [storyboard and elements](docs/features/storyboard-and-elements/README.md), starting with [the open ideas](docs/features/storyboard-and-elements/README.md#the-first-step-the-open-ideas) |
| Any picture, map, troops, mock-up | The look your start page names; decisions: [the look](docs/decisions.md#the-look). For the block style: [style guide](docs/style.md), drawn with the film's own code, storyboards too ([how](docs/features/storyboard-and-elements/README.md#how-a-cards-picture-is-drawn)); never start your own |
| How the code draws blocks, and what it cannot yet | [renderer](docs/features/renderer/README.md), [effects](docs/features/effects/README.md) |
| Fights, how units move, meet, look in battle and stand on walls | Decisions: [battles](docs/decisions.md#battles); [encounters](docs/features/encounters/README.md), exactly in its [formats](docs/features/encounters/formats.md) |
| The campaign map, sieges, adventure scenes | Decisions: [the campaign map](docs/decisions.md#the-campaign-map); [campaign map](docs/features/campaign-map/README.md), [sieges](docs/features/sieges/README.md), [adventure scenes](docs/features/adventure-scenes/README.md) |
| Map, terrain, rivers | Decisions: [ground and rivers](docs/decisions.md#ground-and-rivers); [map and terrain](docs/features/map-and-terrain/README.md); `data/map/*.json`, `data/provenance.json` |
| Scenes, camera, films | [scenes](docs/features/scenes/README.md); [routes](docs/routes.md) (old build, strong starting point) |
| The engine, the editor, effects: what every series shares, and what belongs to one | [shared studio](docs/features/shared-studio/README.md) |
| Building a scene | The `scene-build` skill, and the rows above only for what the scene shows |
| The scene editor, operations, takes, corrections | [scene editor](docs/features/scene-editor/README.md), exactly in its [formats](docs/features/scene-editor/formats.md) |
| Voice, sound, music, the mix | [voice and sound](docs/features/voice-and-sound/README.md) |
| Marches | `docs/history/code/travel.rs.txt` (keep its numbers) |
| Why the last build failed | [step-0-report](docs/step-0-report.md), [the old plan](docs/history/plan.md) |
