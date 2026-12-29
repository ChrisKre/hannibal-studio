# Scene editor: exact formats

How the owner's hand and the agent change a scene file, how that can be taken back, and what is kept from it. The scene file itself: [scenes](../scenes/formats.md#scenes-contentscenesidjson). In plain words: [README](README.md).

## Operations and the journal (`src/studio/`)

Editor and agent change scene files through the same named operations (#297), never by writing JSON by hand. `src/studio/ops.ts` is pure: `applyOp(files, op, who, ctx)` changes the scene files in memory and returns each change as `{ scene, path, old, new }`. The same operations on the same files give the same bytes. A scene is written as `JSON.stringify(file, null, 2)` with a newline at the end.

A target is a path into the file, segments joined by `/`. In a list a segment matches an element's `id`, otherwise it is an index from 0: `groups/hanno/keys/1`, `camera/0`, `places/crossing`, `texts/2`.

| Operation | Fields | Does |
|---|---|---|
| `new` | `scene`, `value` (a whole scene file) | A new scene: the agent's first pass from a brief (#300). Refused if the scene exists or holds anything locked; undo and discard take it away again |
| `move` | `target`, `to` (a place) or `by` (metres east, north) | A place's `at`, a camera key's `look`, a text's or flash's `on`, a text's `screen`, an arrow's two ends, a battle as a whole, a unit of a battle where it starts or lands (`battles/N/units/ID`), the last place of a battle's march (`battles/N/steps/I`; these three only `by`), a group key's `line` or `points` as a whole (a route key: its `shift`), one place of an intention (`intents/ID/start`, `/at`, `/via/N`; this locks the intention), or a whole group in every key and every place its intentions name (`start`, `at`, `via`) |
| `retime` | `target`, `at`/`from`/`to`/`until`/`contact`/`seconds`, or `by` seconds | Sets times, or shifts them and keeps them written as beat plus offset (`"zwei +1.5"`). A group shifts with all its keys, `afloat` spans and intentions (`from`, `to`, `contact`, `vanish.at`); an intention with its `contact` and `vanish.at`. A battle shifts with everything in it. A keyed list and a battle's `steps` stay in time order |
| `replace` | `target` (`groups/ID`), `element`, `side?` | Draws the group as another catalogue element and keeps place, times, side and evidence. A counter drops `size`, and the note says so |
| `key` | `target` (`camera`, `time`, `realms`, `moods`, `route/keys`, `snow/keys`, `groups/ID/keys`, `groups/ID/orders`, `groups/ID/leader/keys`), `key` | Merges into the key with the same `at`, or puts it in time order. The last two lists are made if the group has none. A camera key's `nearer` is the owner's yes: refused from the agent |
| `fight`, `volley` | `fight` / `volley` as in the scene file | Adds one |
| `cut-to-stage` | `from`, `to`, `why` | This scene gets an `on_screen` span, and the other scenes of the same script that have spans give that time up |
| `lock`, `unlock` | `target` | **Owner only** |
| `add`, `remove`, `set` | `target` (a list or an object), `value`, `index?` / `field`, `value` (null removes it) | Anything else: a text, a group, a note, a fact on an element. `add` to `groups/ID/afloat` makes the list if there is none |

Every operation leaves a scene the renderer can read (`resolve` in `src/scene/model.ts`), or it is refused and changes nothing. An agent's operation that would change, reach into or remove a `"locked": true` object is refused. **The owner's hand is locked** (#299, #300): what the owner moves, retimes, replaces, keys, sets or adds gets `"locked": true`, so the agent's next pass leaves it.

`src/studio/journal.ts` (`Studio`) applies operations as a **batch**, all or none, and writes each one to the journal with who made it (`owner` or `agent`), when, and each old and new value. The journal lives in `.studio/session/`, outside git: `journal.json` holds the applied entries and the undone ones, and `snapshot.json` holds each touched scene's text and sha256 from its first touch. With `skipLocked`, an agent's operations on what the owner locked are left out and listed, and the rest of the batch applies: the agent's later pass over a scene the owner adjusted. **Undo** takes back the last batch whole, and **redo** applies it again. In the editor, undo asks before it takes back a batch the agent made (`undo({ by })`), and every action carries the sha256 of the scene file the page last saw: the server refuses one that rests on an older file, so trying again after a lost answer never makes a change twice. The page asks the server every second or two, loads a scene that changed, and says who changed it. The checks and refusals stay English in the command line and the files; the editor says them in German through `src/studio/german.ts`, so a new message gets a line there. **Discard** writes every touched scene back as it began and ends the session. **History** lists the entries, by scene or by author. A scene changed from outside since the journal last wrote it is never overwritten unasked; only `discard --force` puts it back.

**What the editor keeps.** The ground is worked out in a background worker (`src/web/block-worker.ts`) and kept while you edit; an edit only reads the scene again. A fight that changed is worked out in a worker of its own (`src/web/films.ts`) and kept, so taking a step back shows at once; a reason or a lock asks for no new one. The worker keeps the fight's state at every second of its last twelve runs (`Runs` in `src/scene/battle.ts`) and goes on from the first step that differs; the result is the same to the last bit. Nothing drawn is saved to disk: `data/cache/painted` of the old look may be deleted. The sound is worked out in a thread of its own (`src/sound/thread.ts`), and so are the checks after an edit (`src/studio/checks.ts`).

**Studio tools** (#298): `npm run studio -- list`, `inspect SCENE [TARGET] [--at S]`, `op BATCH.json [--dry] [--note TEXT] [--skip-locked]`, `ready SCENE…` (whether the scene may go to the owner: the check, pace, ground on the built stage, one empire in one colour; and whether its brief is approved), `history`, `undo`, `redo`, `discard`, `check SCENE…`, `still SCENE S…` (into `renders/studio/`), `clip SCENE FROM TO [--fps N]` (frames and an mp4 where ffmpeg is). A batch is a list of operations, or `{ "note", "ops" }`. It applies as the agent's, all or none, then pace and ground are checked on what changed. You review the agent's batches with `history` before you keep the session. `--who owner` needs the owner's own terminal. `node src/studio/mcp.ts` serves the same tools to an agent over MCP (stdio). Through it everything is the agent's, so it can never unlock or change what the owner locked. Register it with `claude mcp add studio -- node src/studio/mcp.ts`.

## What the page asks the server for

`src/studio/serve.ts`, only on the owner's own computer. Every change goes through the journal as the owner's, with the sha256 of the scene the page last saw.

| Route | Gives or does |
|---|---|
| `GET /session/changes` | What changed since the session began, thing by thing, as `studio -- changes` |
| `GET /session/before?scene=ID&object=OBJECT` | The scene as it is, with that one thing as it was at the start |
| `POST /session/reject` `{ keys: ["SCENE:OBJECT"] }` | Puts those things back, as `studio -- reject` |
| `GET /claims?facts=a,b` | What these facts say, by id; the words question shows it |
| `GET /takes?scene=ID`, `GET /takes/scene?scene=ID&set=SET&label=A` | The agent's takes of a scene, and the scene as one take leaves it |
| `POST /session/pick` `{ set, picks }` | Applies the owner's picks, as `studio -- pick` |
| `POST /session/keep` `{ why? }` | Hands in; `why` goes on each correction |
| `POST /water` `{ stage, points, mpu, sea? }` | `{ at }`: the first of these places that is water, or null; with `sea: true` only the sea counts |
| `GET /notes?in=scenes/ID`, `POST /notes?in=…` | The notes ([below](#notes-for-the-agent-contentnotes)) |

What the owner refuses or picks is not locked by it, unlike what he changes by hand.

## Units of a fight and their deeds

A unit of a battle is a thing of its own on the page: `battles/N/units/ID`, belonging to `groups/ID`. The editor changes it through the operations above; `src/studio/unit-ops.ts` makes them, one batch for one pull:

| By hand | Operation |
|---|---|
| Move a unit | `move` on the unit; where a march led it there, on the march: all who marched together move together |
| Turn it | `set facing` on the unit, on its landing or on its march |
| Front, kind of troops | `set files`, `set piece` on the unit, for the whole battle |
| A new way, or another one | `add` a `march` to `steps`; `set to` on the march |
| How it takes the bends | `set bends`; from one of its places on, the march is cut in two |
| A bar, or one of its ends | `retime` on the step, the meeting (`contact`) or the end it follows from. A march keeps its pace, so its end moves the whole march |
| Give way, push | `add` a `give` step with `why` |
| Withdraw, flee | `add` to `ends` with `why`; an earlier end of the same unit goes |
| A way that ends on a foe | `add` to `meet`: `units`, `on`, `from` (left out for his front), `contact`, `why`. The march it was loses its last place, or is removed when nothing is left of it. A battle without a `version` gets `version` 1 |
| From which side | `set from` on the meeting |
| Another version | `set version` on the battle |
| One unit for itself | It is taken out of the step or end and gets a copy of its own |

Units, steps, meetings and ends may carry `locked`, steps, meetings and ends also `why`. A locked `ends`, `give` or `flee` without `why` is an error of the check. A deed that only the battle's version makes has no line in the file, so its bar cannot be pulled. 

**The way onto a foe** (`src/scene/foe-hand.ts`). A foe is a unit of another side in the same battle that has not broken. Coming from within 50° of where he looks strikes his front, from more than 130° his rear, else his flank. Several units take him and those beside him in his line, in the order they stand in; at a flank all of them go at the one. The second of the first touch is an estimate from the length of the way; the encounter then finds when they set off. The editor refuses an attack that would touch less than a second before the battle ends or one of them breaks.

Units that would stand in one another where the file puts them are named by the check too (`crowded` in `src/scene/unit-hand.ts`).

`battleDeeds(scene, N)` in `src/scene/deeds.ts` says what each unit does from when to when: `stand`, `land`, `march`, `attack`, `fight`, `push`, `give`, `flee`. It reads the steps the battle is worked out from and who touched whom, and writes nothing. The deeds of a unit follow each other without a gap. Ground given or gained of less than a quarter of a block is left out, because nobody sees it.

## Armies on the campaign map

An army is a group with `men` ([format](../scenes/formats.md#scenes-contentscenesidjson)); it is one thing on the page, `groups/ID`. `src/scene/army-hand.ts` reads its **ways** (an intention `march`, or a hand key that leads from one place to another) and its **halts** between them. `src/studio/army-ops.ts` makes the operations, one batch for one pull:

| By hand | Operation |
|---|---|
| Move it where it halts | `move` on every line that puts it there: the end of the way before, its keys, the start of the way after |
| Move a place of its way | `move` on `intents/ID/via/N`; the last place moves the halt |
| A bend, or a place less | `set via` on the intention. A way made by a key becomes a `march` (`marsch-N`, `fade: 0`) and asks for `assume` |
| A new march | `add` a `march` to `intents`, with `assume`; what leaves from there later leaves from its end |
| Delete a march | `remove`; what left from its end leaves from where the army stayed. Not offered where nothing else puts the army on the map |
| When it leaves and arrives | `retime` with `from` and `to` (a key: `at` and `seconds`), kept between the ways before and after |
| Loose or closed | `key` on `groups/ID/orders`; choosing what held before removes the change at this second |
| The commander large, small or not shown | `key` on `groups/ID/leader/keys` |

A way over a river gets an `afloat` span with its reason, because at this scale a river is no obstacle; the sea is refused. A way is too fast when it passes `PACE.max` (`src/scene/pace.ts`), judged by the film's camera, not by the view on the page: the editor says so while you pull, and the check names it. Intentions may carry `locked` and `why`; a locked intention without a fact, `why` or `assume` is an error of the check.

## Words, deleting and locks

`src/studio/thing-ops.ts` makes the operations, one batch for one click. Pure; the page asks the questions.

| By hand | Operation |
|---|---|
| Words of a text | `set text` on `texts/N` |
| Words of a sign | `set words` on `signs/ID` and `signs/ID/lines/N`, for a `word` also `note` (empty removes it). `number` and `source` are read only |
| … and the facts do not say so | also `set why` on the text or the sign |
| A point of a letter's or a plan's way | `move` on `signs/ID/way/N`, `by` metres or `to` a place; the page has no handle for it yet |
| Delete | `remove` on what goes with it, then on the thing itself; in each list the later first, so that the numbers of the others still hold |
| Lock | `lock` on the thing; for a group also on its intentions. A text, intention or sign that would be locked without a fact, `why` or `assume` gets `why` first |
| Give back | `unlock` on every locked line of the thing: itself, its keys, its intentions; of a unit also the steps, meetings and ends it takes part in |

**No question** where only case, commas or full stops differ (a sign at a number counts as a change), and none for a `question` sign, because it states nothing.

**What hangs on what** (`hangsOn`). A group takes along: intentions in which it acts, is the target or the loser; `fights`; `volleys`; `falls`; signs on it; sounds made for it. A group in a battle, or whose boats land troops in one, cannot go before the battle does. A place cannot go while anything names it. A single unit of a battle and a scene's last camera key cannot be deleted. Something without anything on it goes at once; else the page asks, also when it was locked.

The hand locks a changed sign as a whole, not the single line.

## Adding a sign or writing

`src/studio/add-ops.ts` holds the kinds (`KINDS`) and makes one `add` to `signs` or `texts`, which locks what it adds. Pure; the page asks for the parts and draws the half-made thing over the moment, so nothing is written before the button.

| What | How it is written |
|---|---|
| When | A sign: from the start to the end of the sentence spoken at this second (`sentenceTimes`), because a sentence has one sign and it leaves with it. Writing: the whole beat |
| Where | A click on a group: `on: { "group": ID }`; on the map: `on: [x, y]`; for a number, a question, a line below and a day: `screen`, with a spot of its own until you click. `letter` and `plan`: each click one point of `way`. `race`: two clicks on troops, `between` the one behind and the one ahead |
| What it rests on | `facts` out of those the script names. `number`, `source`, `speech`, `thought`, `intro`, `letter`, `plan` and `race` need one. The others take one line of why instead: `assume` for a sign, `why` for writing. A way and a race always get `assume` |
| `number`, for `number` and `race` | One of the numbers its facts give |
| `id` of a sign | Out of its words, with a number behind it where it is taken |

The eleven signs are offered on the campaign map only.

## Takes: `content/takes/ID.json`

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

## Notes for the agent: `content/notes/`

What the owner writes at a spot, for a scene or for the campaign map: one format (`src/studio/note-format.ts`), one file each (`scenes~ID.json`, `map~campaign.json`). The scene editor and [the map over time](../campaign-map/README.md#the-map-over-time) use it.

```json
{
  "in": "map/campaign",
  "notes": [{ "id": "n1", "on": "places/capua", "when": "capua-ringed", "spot": { "stage": "campaign", "at": [855001, 60036] }, "text": "…", "state": "sent", "saved": "2026-12-28T16:00:00Z" }],
  "shows": [{ "after": "capua-falls", "show": { "capua": "large" }, "saved": "2026-12-28T16:00:00Z" }]
}
```

| Field | Says |
|---|---|
| `in` | `scenes/ID` or `map/STAGE` |
| `on` | What it is about: a target of the scene, or `places/ID`, `areas/ID`, `map` |
| `when` | The moment: a sentence and an offset in a scene, an event's id on the map (`beginn` before the first) |
| `state` | `draft` (the owner is still writing), `sent`, then the agent's `answered`, `kept` or `refused`, each with an `answer` (`text`, and `what` holds it: a batch, a pull request) |
| `shows` | Only on the map: what the viewer sees of a city from an event on, in the words of `cities` in a scene. The preview uses it; a scene does not read it yet |

The page saves after each step. Sending hands over all drafts at once, as a branch `edit/notes-…` with a pull request. The agent reads them with `npm run studio -- notes [--json]` or the tool `notes` over MCP; `inspect SCENE` names them too. It answers with `npm run studio -- answer scenes/ID NOTE --text "…" [--what "…"]` or the tool `answer_note`; a draft cannot be answered. The owner then keeps or refuses the answer on the page.

## What changed in a session (#259)

`npm run studio -- changes` lists every object changed since the session began (the last kept version) with who changed it: `owner` and `agent` from the journal, `outside` when no journal entry explains it (a plain edit). An object the owner locked that the agent or an outside edit changed is an error. `npm run studio -- reject SCENE:OBJECT…` puts those objects back as the session began, as one batch; accept is keeping the session.

## The owner's corrections teach the agent: `content/corrections/BRIEF.json` (#260)

When the owner keeps a session in the editor (#248), keep records his corrections in it and puts the files in the same commit as the scenes (`recordCorrections` in `src/studio/corrections.ts`); the editor says how many and asks for one optional sentence, `why`. `npm run studio -- corrections [--why TEXT]` does the same by hand. It adds the owner's corrections in it to the file of each brief the scene is drawn for: `{ format: 1, brief, corrections: [{ id, brief, version, scene, object, how, boxes, what, why?, at }] }`. A correction is one object and one kind: `hand` (the owner's own operations), `pick` (his picks from takes), `reject` (the agent's change he rejected) or `lock`. `boxes` are the storyboard feedback boxes it falls under (a move: `logic`; a retime: `pace`; a replace: `off-style`; the camera: `camera`; texts: `read-time`; something added or removed: `mismatch`; a lock: `keep`; an edit of the owner's also gets `keep`, because it locks what it touches, #300); `what` lists the changes. Ids come from what changed and when, so recording the same session twice adds nothing; `--dry` shows them without writing.

- `npm run storyboard -- round STORE.json` adds the corrections no version has answered yet to the Scene issue of the brief's next round, under "What the owner corrected in the studio", with their ids among the issue's `comments`.
- A version answers a correction as it answers a comment: in `changes[].replies`, by the correction's id.
- `npm run storyboard -- lessons BRIEF` prints every correction on the brief as rules, grouped by box, the unanswered first. **The scene designer reads it before each new version** of a storyboard or scene, does not undo what the owner corrected, and does the same where the same thing comes up again.
