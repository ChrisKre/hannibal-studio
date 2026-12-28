# Content formats

What exists now, and what `npm run check` enforces. Each entry is one JSON file named after its id. Formats grow only when a video needs more. [evidence.md](evidence.md) says why the rules are what they are.

## Facts, events and the library

Documents, sources, facts, events, entities, the reading queue, checks and verdicts: [facts and library](features/facts-and-library/README.md), exactly in its [formats](features/facts-and-library/formats.md).

## The series, beat sheets, scripts and episodes

The series plan, beat sheets, scripts, reviews and episode files: [series story](features/series-story/README.md), exactly in its [formats](features/series-story/formats.md).

## Episode pages, storyboard feedback

The owner's private page, what it saves, and how his comments reach the agents: [Episode pages](features/episode-pages/README.md), exactly in its [formats](features/episode-pages/formats.md).

## Films, cards and packaging

The film, its intro and chapter cards, titles, thumbnails and the public sources page: [film and packaging](features/film-and-packaging/README.md), exactly in its [formats](features/film-and-packaging/formats.md).

## Scenes: `content/scenes/ID.json`

What a scene file says, second by second, and battles worked out block by block: [scenes](features/scenes/README.md), exactly in its [formats](features/scenes/formats.md). What follows here is how the studio changes, keeps and compares scenes.

### Operations and the journal (`src/studio/`)

Editor and agent change scene files through the same named operations (#297), never by writing JSON by hand. `src/studio/ops.ts` is pure: `applyOp(files, op, who, ctx)` changes the scene files in memory and returns each change as `{ scene, path, old, new }`. The same operations on the same files give the same bytes. A scene is written as `JSON.stringify(file, null, 2)` with a newline at the end.

A target is a path into the file, segments joined by `/`. In a list a segment matches an element's `id`, otherwise it is an index from 0: `groups/hanno/keys/1`, `camera/0`, `places/crossing`, `texts/2`.

| Operation | Fields | Does |
|---|---|---|
| `new` | `scene`, `value` (a whole scene file) | A new scene: the agent's first pass from a brief (#300). Refused if the scene exists or holds anything locked; undo and discard take it away again |
| `move` | `target`, `to` (a place) or `by` (metres east, north) | A place's `at`, a camera key's `look`, a text's or flash's `on`, a text's `screen`, an arrow's two ends, a group key's `line` or `points` as a whole (a route key: its `shift`), or a whole group in every key and every place its intentions name (`start`, `at`, `via`) |
| `retime` | `target`, `at`/`from`/`to`/`seconds`, or `by` seconds | Sets times, or shifts them and keeps them written as beat plus offset (`"zwei +1.5"`). A group shifts with all its keys, `afloat` spans and intentions (`from`, `to`, `contact`, `vanish.at`); an intention with its `contact` and `vanish.at`. A keyed list stays in time order |
| `replace` | `target` (`groups/ID`), `element`, `side?` | Draws the group as another catalogue element and keeps place, times, side and evidence. A counter drops `size`, and the note says so |
| `key` | `target` (`camera`, `time`, `realms`, `moods`, `route/keys`, `snow/keys`, `groups/ID/keys`), `key` | Merges into the key with the same `at`, or puts it in time order |
| `fight`, `volley` | `fight` / `volley` as in the scene file | Adds one |
| `cut-to-stage` | `from`, `to`, `why` | This scene gets an `on_screen` span, and the other scenes of the same script that have spans give that time up |
| `lock`, `unlock` | `target` | **Owner only** |
| `add`, `remove`, `set` | `target` (a list or an object), `value`, `index?` / `field`, `value` (null removes it) | Anything else: a text, a group, a note, a fact on an element |

Every operation leaves a scene the renderer can read (`resolve` in `src/scene/model.ts`), or it is refused and changes nothing. An agent's operation that would change, reach into or remove a `"locked": true` object is refused. **The owner's hand is locked** (#299, #300): what the owner moves, retimes, replaces, keys, sets or adds gets `"locked": true`, so the agent's next pass leaves it.

`src/studio/journal.ts` (`Studio`) applies operations as a **batch**, all or none, and writes each one to the journal with who made it (`owner` or `agent`), when, and each old and new value. The journal lives in `.studio/session/`, outside git: `journal.json` holds the applied entries and the undone ones, and `snapshot.json` holds each touched scene's text and sha256 from its first touch. With `skipLocked`, an agent's operations on what the owner locked are left out and listed, and the rest of the batch applies: the agent's later pass over a scene the owner adjusted. **Undo** takes back the last batch whole, and **redo** applies it again. In the editor, undo asks before it takes back a batch the agent made (`undo({ by })`), and every action carries the sha256 of the scene file the page last saw: the server refuses one that rests on an older file, so trying again after a lost answer never makes a change twice. The page asks the server every second or two, loads a scene that changed, and says who changed it. The checks and refusals stay English in the command line and the files; the editor says them in German through `src/studio/german.ts`, so a new message gets a line there. **Discard** writes every touched scene back as it began and ends the session. **History** lists the entries, by scene or by author. A scene changed from outside since the journal last wrote it is never overwritten unasked; only `discard --force` puts it back.

**What the editor keeps.** The ground is worked out in a background worker (`src/web/block-worker.ts`) and kept while you edit; an edit only reads the scene again. Nothing drawn is saved to disk: `data/cache/painted` of the old look may be deleted. The sound is worked out in a thread of its own (`src/sound/thread.ts`), and so are the checks after an edit (`src/studio/checks.ts`).

**Studio tools** (#298): `npm run studio -- list`, `inspect SCENE [TARGET] [--at S]`, `op BATCH.json [--dry] [--note TEXT] [--skip-locked]`, `ready SCENE…` (whether the scene may go to the owner: the check, pace, ground on the built stage, one empire in one colour; and whether its brief is approved), `history`, `undo`, `redo`, `discard`, `check SCENE…`, `still SCENE S…` (into `renders/studio/`), `clip SCENE FROM TO [--fps N]` (frames and an mp4 where ffmpeg is). A batch is a list of operations, or `{ "note", "ops" }`. It applies as the agent's, all or none, then pace and ground are checked on what changed. You review the agent's batches with `history` before you keep the session. `--who owner` needs the owner's own terminal. `node src/studio/mcp.ts` serves the same tools to an agent over MCP (stdio). Through it everything is the agent's, so it can never unlock or change what the owner locked. Register it with `claude mcp add studio -- node src/studio/mcp.ts`.

### Takes: `content/takes/ID.json`

The agent's answers to the owner's pins (#302, decided 15 Dec 2026: pins and takes on the Episode pages first). A take is a branch of a scene written as an operation batch; it never changes the scene by itself. Types and functions in `src/studio/takes.ts`.

| Field | Means |
|---|---|
| `format` | 1 |
| `scene` | The scene the take changes (a cut may change other scenes of its script too) |
| `set` | Takes that answer the same pins share a set; the page shows them together |
| `label` | `A`, `B`, `C`… within the set |
| `note` | What the take tries, in one sentence for the owner |
| `answers` | The ids of the owner's comments (pins) it answers |
| `seconds` | Where to compare: each pin's second, and any other second the take changes |
| `base` | sha256 of the scene file the operations were made on; when the scene changed since, the take says so and is shown on the scene as it is now |
| `by`, `made` | `"agent"`, and the date |
| `ops` | The operations ([above](#operations-and-the-journal-srcstudio)); `lock` and `unlock` are refused |

- **Objects.** The owner keeps things one by one: each group (`groups/ID`), each named place (`places/NAME`), and every other field whole (`camera`, `texts`, `fights`, `on_screen`…), because lists without ids change their indexes. A pick names `SCENE:OBJECT`.
- `npm run studio -- takes [SET]` applies each take in memory to the scenes as they are and lists what it changes, object by object. A take is an error when its operations are refused, when it changes something the owner locked, or when the file is incomplete.
- `npm run studio -- take-stills SET [--clips]` draws the set at its seconds into `renders/takes/SET/`: `now-S.png` for the scene as it is and `LABEL-S.png` for each take, each take from a copy of the project whose scene is the take's (`takeRoot`), with the project's renderer. With `--clips`, also `LABEL.mp4`, a short low clip from a second before the first compared second to a second after the last. `npm run pages` copies them beside the page.
- **On the page**, a storyboard shows the takes on its scenes after the round box: the pins they answer, each second as an A/B frame (buttons switch between the scene as it is and each take, in the same place) and side by side, the clips, and a table of what each take changes, with a choice per thing: "as it is" or a take that changes it. "Keep my picks" saves a request `{ to: "take-picks", set, picks: { "SCENE:OBJECT": "A" | null }, at }` (as `notes/PAGE~req~take-picks~AT`).
- `npm run studio -- pick PICKS.json` (`{ set, picks, note? }`) applies the picks as one batch in the journal: per scene, one `set` per top-level field that changes, so undo takes the picks back whole. Whatever is "as it is" or not named stays. The designer then keeps the session in a pull request and writes back `issues/ID` `{ picks: { AT: { pr } } }`, so the page links it.

### What changed in a session (#259)

`npm run studio -- changes` lists every object changed since the session began (the last kept version) with who changed it: `owner` and `agent` from the journal, `outside` when no journal entry explains it (a plain edit). An object the owner locked that the agent or an outside edit changed is an error. `npm run studio -- reject SCENE:OBJECT…` puts those objects back as the session began, as one batch; accept is keeping the session.

### The owner's corrections teach the agent: `content/corrections/BRIEF.json` (#260)

When the owner keeps a session in the editor (#248), keep records his corrections in it and puts the files in the same commit as the scenes (`recordCorrections` in `src/studio/corrections.ts`); the editor says how many. `npm run studio -- corrections [--why TEXT]` does the same by hand. It adds the owner's corrections in it to the file of each brief the scene is drawn for: `{ format: 1, brief, corrections: [{ id, brief, version, scene, object, how, boxes, what, why?, at }] }`. A correction is one object and one kind: `hand` (the owner's own operations), `pick` (his picks from takes), `reject` (the agent's change he rejected) or `lock`. `boxes` are the storyboard feedback boxes it falls under (a move: `logic`; a retime: `pace`; a replace: `off-style`; the camera: `camera`; texts: `read-time`; a lock: `keep`; an edit of the owner's also gets `keep`, because it locks what it touches, #300); `what` lists the changes. Ids come from what changed and when, so recording the same session twice adds nothing; `--dry` shows them without writing.

- `npm run storyboard -- round STORE.json` adds the corrections no version has answered yet to the Scene issue of the brief's next round, under "What the owner corrected in the studio", with their ids among the issue's `comments`.
- A version answers a correction as it answers a comment: in `changes[].replies`, by the correction's id.
- `npm run storyboard -- lessons BRIEF` prints every correction on the brief as rules, grouped by box, the unanswered first. **The scene designer reads it before each new version** of a storyboard or scene, does not undo what the owner corrected, and does the same where the same thing comes up again.

## Voice, sound and music

Narration, the sound catalogue, sound cues, music per part and the mix: [voice and sound](features/voice-and-sound/README.md), their files in its [formats](features/voice-and-sound/formats.md).

## Storyboards, cast lists and elements

The visual brief of a script, the cast of each beat, and the catalogue of everything a scene may show: [storyboard and elements](features/storyboard-and-elements/README.md), exactly in its [formats](features/storyboard-and-elements/formats.md).

## Locked objects

Any object in `content/` with `"locked": true` belongs to the owner. The editing hook refuses to change or remove it, matching it by its `id`.
