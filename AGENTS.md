# Hannibal studio

**Goal.** Animated map videos about the Second Punic War for a German-language YouTube channel, entertaining and true. The promise: every sentence can be traced to a source, or is openly marked as a guess. The channel is the product; the studio serves it.

**Where we are:** `npm run status`, then [docs/plan.md](docs/plan.md) and [docs/handover.md](docs/handover.md). **How an episode is made and where the owner says yes:** [docs/workflow.md](docs/workflow.md); the files: [content/README.md](content/README.md).

## Commands

Node 22.18 or later runs the TypeScript directly. `npm ci` installs the packages for reading books (`pdfjs-dist`; `tesseract.js` with its English model for text recognition) and for the voice (`sherpa-onnx-node`) and for drawing blocks (`three`); every command but `library add`, `library pages`, `voice` and `studio` runs without them. Stills and films need Google Chrome (or `CHROME` set to its path).

| Command | Does |
|---|---|
| `npm run check [-- FILE…]` | The evidence rules, for all content or the given files |
| `npm run status` | Current step, open questions, what is not checked, what waits for the owner's yes, each episode's status and what it still needs |
| `npm run queue [-- N]` | What the Read routine reads next, in the owner's order (`content/queue.json`), what is blocked and why, and how much of each book is read (`content/reading/`) |
| `npm test` | Quick tests (temporary folders, free ports) |
| `npm run compare -- FACT…` | Marks facts compared: refused without the texts, or if a quoted word is not in its passage |
| `npm run packet -- --unverified` | What the fact-verifier gets: claims, hooks, full passages, no quoted words; events' places and times with the passages behind them |
| `npm run verdict -- FILE` | Records the fact-verifier's report |
| `npm run script-packet -- SCRIPT\|FILE` | What the fact-checker gets: a script's sentences and the full passages its beats rest on; no names, claims or quoted words. Use `npm run -s` when writing it to a file |
| `npm run review -- FILE` | Records the fact-checker's report on a script |
| `npm run find -- [--place P] [--who E] [--topic T] [--campaign C] [--day 1-9] [--from 218-09] [--to 218-12] [--json]` | Events with their facts, time, place and people, from a query index built in memory each run; with `--place` or `--who`, the entity's own facts ([content](docs/content.md#asking-the-files-find-timeline-uses)) |
| `npm run timeline -- [same filters]` | Events in story order, one line each |
| `npm run uses -- FACT…` | Which events, entities, script beats and episodes name a fact |
| `npm run seen -- EPISODE [outline\|script]` | Records that an episode's outline or script has seen the facts now on its events; until then the check names the new ones ([content](docs/content.md#episodes-contentepisodesidjson)) |
| `npm run proposals [-- --json]` | Tonight's work for the Propose run: each episode new facts have not reached, with the facts, whether it is firm and whether its proposal merges itself; events no episode tells ([content](docs/content.md#nightly-proposals-contentproductionjson-npm-run-proposals)) |
| `npm run sources` | A source entry for every passage in the free library |
| `npm run library -- rebuild [DOC]` | Rebuilds the passages of free documents from their recorded, hashed downloads |
| `npm run library -- add DOC INFO.json` | Registers one of the owner's books in `HANNIBAL_LIBRARY`: details, every file hashed, printed pages, splits and duplicates ([content](docs/content.md#documents-library)) |
| `npm run library -- pages DOC [--ocr]` | A registered book's text layer as one passage per printed page (`p162.txt`), raw pages beside them, and a quality report; `--ocr` reads pages without a text layer by text recognition |
| `npm run map -- fetch\|build\|route\|stills [STAGE]` | Map inputs from `data/provenance.json`, a stage's relief and rivers (`alps`, `rhone`, `rhone-crossing`, `campaign`), routes as least-cost paths, stills from headless Chrome in the block style (`--light day\|evening\|golden`, `--realms YEAR`); `map -- upriver STAGE KM…` gives places a distance up the river from the sea; `map -- sites` writes `data/sites/` from the Pleiades gazetteer. What on the map no fact backs: [map](docs/map.md#what-no-fact-backs) |
| `npm run scene -- times\|ground\|pace\|stills SCENE [--light day\|evening\|golden]` | A scene's beats and their times; `ground`: every ship on water and every counter on land, 0.1 s by 0.1 s; `pace`: no visible move faster than the eye can follow ([content](docs/content.md#scenes-contentscenesidjson)); stills of its seconds from headless Chrome into `renders/scenes/` ([content](docs/content.md#scenes-contentscenesidjson)). In the block style, as the film ([block-drawing](docs/block-drawing.md)) |
| `npm run voice -- list\|beats SCRIPT [--voice V] [--final]\|samples SCRIPT BEAT…` | The studio's German voice: speech per beat into `renders/voice/SCRIPT/`, the lengths into `content/voice/SCRIPT.json` (a scene with `"timing": {"voice": true}` takes its beat times from them), the voices and their licences, the same beats in every voice ([content](docs/features/voice-and-sound/formats.md#narration-contentvoice-and-contentpronunciationjson)) |
| `npm run film -- SCRIPT [--from S] [--to S] [--size 3840x2160] [--workers N] [--card]` | The film of a script in the block style: its scenes cut by `on_screen`, chunks drawn by parallel headless Chrome workers and encoded with fixed threads, joined into one mp4 in `renders/films/` with a timing report; the same bytes with any number of workers; `--card` measures with the graphics card and marks the film TEST. `film -- cards EPISODE [CARD…]`: the intro takes, title, chapter cards and end screen ([content](docs/content.md#films-npm-run-film-15-332)) |
| `npm run preview [-- SCENE]` | The read-only preview page on a free port: the stage with pan and zoom, a time slider, play, the beats, stills of any second; the evidence lens (a switch that colours the picture by fact, reckoned, assumed, invented; click a thing for its facts and passages, never in the film) |
| `npm run studio [-- --no-open]` | The scene editor on a free port, in blocks: every scene in `content/scenes/` with why some cannot open; each one with play, the time slider, its beats, pan and zoom and stills equal to `scene -- stills`; the inspector, a timeline, dragging, retiming, replacing and keying things, a session with undo, redo, discard and keep (a branch `edit/SCENE-DATE` and a pull request) ([scene-editor](docs/design/scene-editor.md)) |
| `npm run studio -- list\|inspect SCENE [TARGET] [--at S]\|op BATCH.json [--dry] [--skip-locked]\|ready SCENE\|history\|undo\|redo\|discard [--force]\|check SCENE\|still SCENE S…\|clip SCENE FROM TO\|takes [SET]\|take-stills SET\|pick PICKS.json\|changes\|reject SCENE:OBJECT…\|corrections [--why TEXT]` | The agent's tools: scenes, things and their targets, operations applied as one batch and journaled with who made them (locked objects refused, or left out with `--skip-locked`), `ready`: may the scene go to the owner, undo and discard, stills and short clips; the agent's takes compared and kept object by object, what a session changed with reject per object, and the owner's corrections recorded for the scene designer ([content](docs/content.md#takes-contenttakesidjson)); `node src/studio/mcp.ts` serves the same tools over MCP ([content](docs/content.md#operations-and-the-journal-srcstudio)) |
| `npm run pages -- OUT [--no-sound]` | The episode pages and the series overview: `index.html` and `data/pages.json` in OUT, to publish as the private Artifact page "Episode pages" ([content](docs/content.md#episode-pages)); each storyboard's sound as a mix per music take in `sound/` |
| `npm run sound -- plan SCENE\|cues SCENE\|music SCRIPT\|wav SCENE OUT.wav\|pick BRIEF SCENE TAKE [--part SECTION…]\|lessons\|mix SCRIPT [--from S] [--to S] [--onto FILM.mp4]` | A scene's sound plan (voice, sound, music on its beats; placeholders until the real parts exist), its sound cues with the elements' defaults ([content](docs/content.md#scenes-contentscenesidjson)), a script's music per part with its takes ([content](docs/features/voice-and-sound/formats.md#music-per-part-contentmusicscriptjson-325)), its mix as WAV, the owner's music pick recorded on the episode and as a correction, and every sound correction as rules ([content](docs/features/voice-and-sound/formats.md#sound-while-editing-and-in-review-334-328)); `mix`: the script's sound cut as the film, at −14 LUFS, measured (loudness, true peak, music under every sentence, silences, clipping, sounds mid-word) and fixed, the rest found, into `renders/mix/`; `--onto` lays it under a film as the review cut with its report ([content](docs/features/voice-and-sound/formats.md#the-mix-and-its-measures-npm-run-sound----mix-script-326)) |
| `npm run package -- EPISODE OUT [--no-thumbnails]` | Packaging (#335): the sheet of three titles and three thumbnails the owner picks from (`index.html`), the thumbnails drawn from scene stills (`thumbnails/`), the public sources page (`quellen/index.html`: every sentence with its passages, free texts quoted, the owner's books by page, guesses marked) and the description line that links it ([content](docs/content.md#packaging-titles-thumbnails-and-the-sources-page)) |
| `npm run elements [-- --json]` | The element catalogue (`src/scene/elements.ts`): every thing a scene or a cast list may show, with its family, status, sides, verbs and what it stands for; `elements -- canvas [ID…]` draws each one alone, far, middle and close, into `renders/elements/` for the Elements page ([content](docs/content.md#elements)) |
| `npm run place -- BRIEF` | Resolves a storyboard's placements in words (anchor, bank, upstream, line) to stage metres on the built stage, and names what stands on the wrong ground ([content](docs/content.md#cast-lists)) |
| `npm run storyboard -- round STORE.json\|note BRIEF\|lessons BRIEF\|series STORE.json` | The owner's storyboard feedback rounds as issue drafts by lane, from the page's store, with his studio corrections not yet answered; the corrections as rules for the scene designer before each version; the message for the owner when a brief version is published; the night's one issue for the showrunner from the owner's series plan comments ([content](docs/content.md#storyboard-feedback)) |
| `npm run sign -- FACT` | **Owner only.** Marks a fact checked; needs their own terminal |
| `npm run release -- ELEMENT\|sound:ID [NOTE]` | **Owner only.** Releases an element's look as its canvas shows it now, or a sound as its file sounds now (`content/releases/`); the release lapses when the canvas or the file changes ([content](docs/content.md#elements), [sounds](docs/features/voice-and-sound/formats.md#sounds-contentsoundsidjson)) |
| `npm run sounds [-- --json\|record ID…\|fetch [ID…]\|freesound ID PAGE]` | The sound catalogue (`content/sounds/`): every sound and music track with its source and a licence that allows monetized videos; `record` hashes a file after it was placed or changed, `fetch` downloads shared files from their recorded address, `freesound` takes a sound from its Freesound page into an entry ([content](docs/features/voice-and-sound/formats.md#sounds-contentsoundsidjson)) |
| `npm run size < FILES.json` | The size rule: `small` or `big` for a pull request's changed files (CI runs it) |

## Evidence rules

- Work in this order: source text, fact, beat sheet, script, scene. If a script needs more than a fact says, go back to the source. Never widen a fact to fit.
- A fact names its passage and the words that support it. Words from texts under copyright stay in the private library (`HANNIBAL_LIBRARY`), outside git.
- `compared` and `checked` are refused without a source text. Both store a hash of claim, words and passage, and lapse when any changes.
- **Only the owner sets `checked`.** Never write `content/checks/`, never run `sign`, never set a status to `checked`.
- **Only the `fact-verifier` agent judges facts** (`verified`). It gets `npm run packet` and nothing else; its report goes in through `npm run verdict`. Never write a verdict yourself, never verify a fact you wrote in the same context.
- **Only the `fact-checker` agent judges scripts**, sentence by sentence. It gets `npm run script-packet` and nothing else; its report goes in through `npm run review`. Never write a review yourself, never check a script you wrote in the same context. Test it only on errors it has not been tuned against (`tests/planted/`).
- Fix what agents can fix (narrow, research again, write a rival). Raise to the owner **only contradictions**: sources that disagree on something a video needs, or a dispute the agents cannot settle. Raise them as GitHub issues labelled `contradiction`, quoting both passages.
- Warn when a script uses a disputed fact without saying so.
- **Never invent a quotation or a citation.** If a source is missing, stop and ask the owner.
- Never change an object marked `"locked": true`.

## Building rules

- Thinnest path to a finished film, then widen it. No feature without a video that needs it now.
- One language: TypeScript. A second one needs a measurement ([decisions](docs/decisions.md)).
- A frame follows from the scene file and its second alone; only a fight may be worked out from its first second, in fixed steps ([decisions](docs/decisions.md), 27 Dec). The same input gives the same map and the same film on the same setup.
- Every beat names something visible that happens. A camera move alone does not count.
- Test against held-out data, never against data used for fitting. Tests use temporary folders and free ports.
- Rendering: fixed encoder threads; layout at 720 units on the short side; Chrome with `--font-render-hinting=none --disable-lcd-text`, GPU off; frames leave the browser as Blobs.
- Never skip hooks (`--no-verify`).

## Working in parallel

Details in [lanes](docs/lanes.md).

- **Lanes are labels** (Library, Research, Script, Map, Scene, Studio app, Export, Harness): they show which area an issue or a pull request touches and who is asked about it. None is switched on or off. A thread may touch several; it says so on its issue, and keeps out of files another open pull request changes.
- **Work starts on the owner's word.** When he says "do it" in a chat, find the issue (story, bug, contradiction, chore) or create it, and begin. Never start a story nobody asked for. **Every pull request links its issue.** Milestones are videos.
- **Branch, commit and open a pull request** with the template filled in. Never push to `main`, never merge (the shell guard refuses both). CI sizes every pull request: a `small` one merges itself when the check passes; a big one is labelled `owner-review` and waits for the owner ([lanes](docs/lanes.md#workflow)).
- **The repo is the source of truth.** An issue that decides or teaches something closes only through a pull request that writes the outcome into a file: decisions into [decisions](docs/decisions.md), status into [plan](docs/plan.md), open design questions into `docs/design/`.
- **Open ideas are `discussion` issues**, mirrored in a `docs/design/` page marked open. Add findings there; never decide one, build on it or treat it as a rule ([lanes](docs/lanes.md#workflow)).
- **Shared files have one writer** ([lanes](docs/lanes.md#shared-files)). Do not edit `docs/handover.md` or the "Built" part of `docs/plan.md` unless your pull request ends a plan step or the owner asks; the weekly Product owner run rewrites both in a pull request of its own (off for now).

## Done

A change is done when `npm run check` and `npm test` pass. A step is done when its criteria in [docs/plan.md](docs/plan.md) are met **and the owner approves**. Stop at each gate; other work goes on. At the end of every session, write the **Handover** section of your pull request; who rewrites [docs/handover.md](docs/handover.md): [lanes](docs/lanes.md#shared-files). Say plainly what is unverified, what failed and what was skipped.

## Read before

| Task | Read |
|---|---|
| Anything | [vision](docs/vision.md), [decisions](docs/decisions.md) (binding), [workflow](docs/workflow.md), [lanes](docs/lanes.md) |
| Scenes made by an agent, the editor | [agent-scene-authoring](docs/design/agent-scene-authoring.md) (open, not decided) |
| Fights, how units move and look in battle | [battle-and-units](docs/design/battle-and-units.md) (open, not decided) |
| Research, facts, sources | The `research` skill; [evidence](docs/evidence.md) (binding), [content formats](docs/content.md); [fact-sources-and-enrichment](docs/design/fact-sources-and-enrichment.md) (open, not decided) |
| Scripts | [series brief](docs/series-brief.md), [storytelling](docs/storytelling.md) (binding); the episode's beat sheet (`content/beatsheets/`), approved by the owner before a script is written: [dramaturg](docs/design/roles/dramaturg.md), [screenwriter](docs/design/roles/script.md) |
| Episodes, statuses, the visual brief, the way from script to release | [workflow](docs/workflow.md); [content formats](docs/content.md#episodes-contentepisodesidjson); [production-roles](docs/design/production-roles.md) (decided 7 Dec, largely built) |
| Scenes, camera, films | [content formats](docs/content.md#scenes-contentscenesidjson) (scenes, films); [routes](docs/routes.md) (old build, strong starting point) |
| Map, terrain, rivers | [map](docs/map.md); `data/map/*.json`, `data/provenance.json` |
| Any picture, map, troops, mock-up | [style guide](docs/style.md): one look, the block style (decided 26 Dec, built for the Rhône crossing). Draw it with the kit in [scratch/blocks](scratch/blocks/README.md) and the numbers in `data/block-style.json`; never start your own |
| How the code draws blocks, and what it cannot yet | [block-drawing](docs/block-drawing.md) |
| Voice, sound, music, the mix | [voice and sound](docs/features/voice-and-sound/README.md) |
| Marches | `docs/history/code/travel.rs.txt` (keep its numbers) |
| Why the last build failed | [step-0-report](docs/step-0-report.md), [the old plan](docs/history/plan.md) |
