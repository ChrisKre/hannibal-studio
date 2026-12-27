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

What is seen, second by second, for one script on one stage. `src/scene/model.ts` turns it into a moment: `momentOf(scene, second)` gives everything a frame needs (camera, route drawn so far, moods, marks, flashes, snow, texts, arrows), from the file and the second alone. `npm run scene -- times ID` prints the beats and their times; `npm run preview` shows it; `npm run scene -- stills ID [SECONDS…]` draws stills in headless Chrome (GPU off) into `renders/scenes/ID/`; in the block style, named `ID-blocks-…png`.

```json
{
  "format": 1, "title": "…", "script": "…", "stage": "alps",
  "timing": { "words_per_minute": 130, "pause": 0.6, "tail": 1.5, "how": "…", "voice": true },
  "route": { "id": "col-clapier", "keys": [{ "at": "sperre +0.2", "seconds": 1.6, "to": 0.4 }] },
  "camera": [{ "at": "angriff +1", "seconds": 5, "look": { "route": 0.2 }, "width_km": 10 }],
  "moods": [{ "at": "angriff +1.4", "seconds": 1.5, "mood": "danger", "strength": 1, "on": { "route": 0.2 }, "radius_km": 2.5 }],
  "groups": [{ "id": "column", "kind": "column", "count": 26, "basis": "source", "facts": ["column-attacked"], "keys": [{ "at": "angriff", "along": [0.05, 0.22], "alpha": 1 }] }],
  "falls": [{ "group": "column", "mark": 9, "at": "angriff +2.6" }],
  "flashes": [{ "at": "angriff +2.2", "on": { "route": 0.14, "across": 60 }, "facts": ["column-attacked"] }],
  "snow": { "above_m": 2750, "soft_m": 150, "around": { "route": 1 }, "radius_km": 10, "keys": [], "facts": ["snow-lying-on-summit"], "why": "…" },
  "texts": [{ "text": "Tag 9", "kind": "counter", "from": "passhoehe +3", "to": "poebene.end +1.5", "screen": [0.07, 0.1], "facts": ["nine-days-up"] }],
  "arrows": [{ "from": { "route": 1 }, "to": [20000, -3000], "at": "poebene +0.8", "grow": 2.2, "facts": ["view-of-italy"] }]
}
```

| Rule | Checked |
|---|---|
| **Times** count from the script's beats: `"angriff"` (its start), `"angriff +1.5"`, `"angriff.end -1"`, or plain seconds. A beat lasts its words at `words_per_minute` plus `pause`; the last is held `tail` more. Real speech lengths replace the count beat by beat (step 2) | Unknown beats are refused |
| **Times** stretch with their beat (#256): an offset (`"angriff +1.5"`, `"angriff.end -1"`) counts seconds at the scene's pace, so when a real voice makes a beat longer or shorter, a key two thirds into it stays two thirds into it. Beats from word counts are not stretched | |
| **Changes** (`camera`, `route.keys`, `moods`, group `keys`, `snow.keys`, `time`, `realms`) each start `at` and take `seconds` (0 or none: a cut), or last `until` a time instead (it stretches with the beats), from where the change before left off. `ease` (#258) says how: `in-out` (the default, starts and stops gently), `linear`, `in` (starts gently), `out` (stops gently), `hold` (keeps the value before until the end, then jumps). Each list must be in time order | Both `seconds` and `until`, `until` before `at`, an unknown ease |
| **Intentions** `intents` (#299, `src/scene/intents.ts`): what a group does, in words the compiler turns into motion: `[{ id, do, group, from, to?, start?, via?, at?, target?, contact?, loser?, dies?, trips?, facing?, fade?, alpha?, vanish?, days?, facts?, assume? }]`. `do` is `march`, `cross`, `attack`, `retreat`, `hold` or `camp`. A place (`start`, `at`, an entry of `via`) is a place of the scene, a `{ line: [A, B] }` the marks spread along, or `{ points }`, one per mark; one place moves a multi-mark group as it stands. `start` is a cut at `from`; a march, crossing or retreat goes through `via` and arrives at its last place at `to`, at one speed (the first leg starts gently, the last stops gently); a crossing is `afloat` throughout (boats, rafts and ships are wet anyway), goes back and forth `trips` times and turns a prop's bow; an attack marches through `via` to `contact` and fights its `target` until `to` (a `fights` entry; `loser` the target unless said, `dies` all its marks unless said); a retreat thins away over its whole length; a hold or camp stands `at` a place (a camp only for a camp sign). A group seen for the first time fades in over 0.8 s; `fade` and `alpha` fade it to a strength, `vanish` (seconds from `to`, or `{ at, seconds }`) fades it out. Props without `facing` point the way they move. Compiled keys and fights live in memory only: the file keeps the intents. Keys in the group's own `keys` are hand keys: they fold after the compiled ones and override them only where they are set (a key that sets `alpha` leaves the path alone; one that sets `points` holds until the next intent moves the group from there). `days` is the story's days for a march, retreat or attack: 50 km a day or more is named (the old march check) | An intent that names no group or target, overlaps another of its group, a march without `via` and `to`, a camp that is not a camp sign, an attack without facts or `assume`, or one that marches without `contact` |
| **Texts** fade in at `from` and out at `to` over `fade_in` and `fade_out` seconds (half a second unless said; 0 is a cut, #257) | |
| **Places** are stage metres `[east, north]`, or `{ "route": f, "across": m }`: a fraction of the route's length, and metres across it towards the higher ground (negative: the lower side) | |
| **The route** is a built reconstruction (`data/map/STAGE.route.ID.json`, [map](features/map-and-terrain/formats.md#routes)), drawn with short dashes and labelled by a `route-label` text | The file must exist |
| **Groups** are signs, not soldiers: `count` marks spread `along` a stretch of the route. A count of marks is never a number of men or animals; the one exception is `men` on the campaign map. `basis` is `source` when the facts named say it was there | |
| **An army counted** `men` on a group, campaign map only ([#502](https://github.com/ChrisKre/hannibal-studio/issues/502), `src/scene/counts.ts`): `[{ at, foot?, horse?, elephants?, few?, unknown?, seconds?, leave?, facts \| assume }]`, the army's number from a second on. One block stands for 1,000 men, to the nearest thousand, and every block is 0.5 % of the picture's width: foot in a square with one big sign, horse on both wings, `elephants` one block with tusks as a sign; on the march (`counter.column`) three files with half the horse before and half behind. Fewer than 1,000 men, or `few`, are one small piece whose number stands in words; `unknown` is a plain slab. When the number falls, `leave: [{ foot?, horse?, to, stay?, why }]` walk to a place; the rest fall behind one after another over `seconds` and sink where they stood, and the ranks close up. The numbers follow one named source through a whole march | On a map with cells above 100 m every counter of troops needs `men`, and nowhere else may it have them; no number without facts or `assume`; no more leave than the army loses |
| **Falls**: a mark goes over the edge to the lower side and is gone after 1.6 s. Use them only where a fact says animals or men were lost that way | |
| **Snow, night, dates and weather** are claims ([storytelling](storytelling.md#honest-pictures)) and name their facts. Moods (`danger`, `relief`) claim nothing | |
| **Texts**: `route-label`, `label` (a name on the ground, e.g. a reckoned place), `counter` (on screen, e.g. a day), `caption` (a short line, e.g. where the sources disagree). Each names `facts` or `without_fact` | |
| **Without a route** (since the Rhône pilot): leave out `route`. Places are then stage metres or **names**: a key of the scene's `places` (`{ "at": [east, north], "why": "…" }`, every one with its reason) or a mark or place of the stage (`data/map/STAGE.json`), written `"crossing"` or `{ "place": "crossing", "shift": [east, north] }`. A group's key takes `line: [from, to]` and spreads its marks evenly between them. `near` in older scene files listed places for the painted look; nothing reads it any more | An unknown name is refused |
| **Block style** (26 Dec 2026, drawn for the Rhône scenes and the campaign map in the editor, [renderer](features/renderer/README.md)): troops become units of blocks ([style](style.md#the-block-style)). A group stays one object with the same fields, and the trial drew `rhone-uebergang-nah` from its unchanged file. Planned, no field yet: the kind of troops, a front width, a facing for units, and the intentions form line, give way, break, hide, circle and throw ([square-formations](design/square-formations.md#what-it-changes-in-making-a-scene)). Until then the rows below hold | |
| **Counter rule** (proposal of the Rhône storyboard v2, the owner decides): one counter per body the sources name (an army, a detachment, a people's line), a line of at most three for one body, at most about eight counters on screen. Boats, ships, horses and elephants are **props**: drawn as small objects pointing by `facing` (degrees from north), sized by the group's `size`, larger than life and never a count | |
| **Who and what** (#182): a group names an `element` of the catalogue (`npm run elements`: `counter.foot`, `counter.horse`, `counter.column`, `counter.hero`, `boat`, `ship`, `raft`, `elephant`, `horse`, `camp`, `fire`, `blaze`), a `side` (`carthage`, `rome`, `gauls`, `neutral`) and, optionally, `for`: the body it stands for (an entity or a name the sources give). `counter.hero` needs `for`: the person whose portrait is drawn (`portraits` in `data/block-style.json`), on that person's side, once in a scene; its `count` is 1. The old `kind` (`column`, `carthaginians`, `hanno`, `allobroges`, `gauls`, `romans`, `boats`, `ships`, `elephants`, `horses`, `fire`) still works and is read as an element and a side (`KIND_ELEMENT` in `src/scene/model.ts`). Boat and elephant signs and Roman red are proposals of the Rhône storyboard, not yet in [style](style.md) | An element not in the catalogue, not drawn as a group, or on a side it may not have is refused; a portrait of someone without a picture, or a second one of the same person, too |
| **Time track** `time`: `{ at, seconds, light, hour, facts \| assume }`, `light` one of `day`, `evening`, `golden`, `night`. The light moves to that step over `seconds`; night is the evening rung under the night mood. Each step names the facts that give the hour or says in `assume` why it is assumed. A scene without one is in evening light, which claims nothing. The sun stays in the west for now ([#146](https://github.com/ChrisKre/hannibal-studio/issues/146)) | Steps without facts or `assume` are refused |
| **Smoke** `smoke`: `{ at, on, seconds, facts }`, a column that rises for its seconds and thins over two more | |
| `status: "draft"` marks a scene drawn for a storyboard's animatic before its brief is approved | |
| **Realms** `realms` (#213, [how blocks draw them](features/renderer/README.md#the-campaign-map)): `{ at, seconds, year, campaign }`, from this change on the realms of a year BC from `data/map/realms/CAMPAIGN.json` (`hannibal` unless said) over `data/map/borders.json`; `year: null` takes them away; a new year fades in over `seconds`. The areas claim what their own facts say; the year claims nothing more. | A realm file that does not exist |
| **A realm gains ground** `grows`: `{ area, at, seconds, event }`. The area is not drawn before `at`; in the first half of `seconds` (4 unless said) its gold edge draws itself along its border, in the second its plate fills from the edge inward. `event` names the event in `content/events/` that drives it (the realms routine, [#202](https://github.com/ChrisKre/hannibal-studio/issues/202)): never a picture alone | An event that does not exist, an area the realm file does not hold in a year the scene shows, a grow while no realms are shown |
| **On screen** `on_screen`: `[{ from, to, why }]`, when this scene is in the film if not always. A script told on two stages has a scene per stage (the Rhône pilot: `rhone-uebergang` on `rhone`, `rhone-uebergang-karte` on `campaign`); the one with `on_screen` is cut in for its spans, the other fills the rest. Both use the same `timing`, so they share the script's clock. A brief card that cuts shows a second picture: `also: { scene, still, why }` | Spans out of order or without `why` |
| **Each mark its own place** `points` on a group key: one place per mark (`count` of them) in place of a `line`; what code writes when it puts every mark on its ground, e.g. the Rhône boats on the river as drawn (8 Dec 2026) | `points` must give one place per mark |
| **Fights** `fights`: `[{ a, b, from, to, loser, dies?, facts \| assume }]`, a contact fight between two groups. Each mark fights the nearest living foe; the `loser`'s marks crack, and those in `dies` (all unless said) die one after another through the fight's last two thirds and fade; the dead stay gone | A group not in the scene, a loser that is neither side, `to` before `from`, neither facts nor assume |
| **Battles** `battles` ([#510](https://github.com/ChrisKre/hannibal-studio/issues/510), [below](#battles-block-by-block)): a fight worked out block by block at the tempo of `data/battle-tempo.json`; while it lasts, its blocks stand in for the marks of its groups. `fights` stays for a quick clash of two counters | See below |
| **Volleys** `volleys`: `[{ at, shooters, target \| on, seconds?, arrows?, facts \| assume }]`, arrows from one group onto another group's marks or a place; 1.8 s in the air and 14 arrows unless said; a count claims nothing | Both or neither of target and on, neither facts nor assume |
| **Highlights** `highlights`: `[{ points, from, to, seconds?, why }]`, a warm glow that runs along a line of places (a river as drawn) in `seconds` (3 unless said), breathes while the voice names it and fades by `to`; a gesture, it claims no more than its line (storyboard v7: the Rhône in der-fluss) | Fewer than two places, `to` before `from`, no `why` |
| **A card on another scene** `scene` on a brief beat: the card's still is drawn from that scene, not the brief's (storyboard v8: rom's river mouth on the wide stage while the rest plays on the 20 m crossing stage); `npm run place` sees the card through that scene's camera | |
| **Ships on water, troops on land** (the owner's rule, 8 Dec 2026): every mark in the picture, while the scene is on screen, is followed every 0.1 s and the ground under its centre looked up on the built stage, by the check's own measure: sea and lake cells; a river as its smoothed line, as wide as the check reckons it at that camera; the block style draws its own width, so a mark near a bank can differ (on the Rhône stage at 12–20 km about 130 m); close up on a stage with real banks (cells ≤ 30 m), the river cells. Boats, ships, rafts and swimming horses must be on water; counters, columns, camps, fire and elephants on land, unless the group says `afloat`: `[{ from, to, why }]`, the seconds it is carried or swims. `npm run scene -- ground SCENE` prints it (`src/scene/ground-check.ts`) | `npm run check`: an error per group on the wrong ground, with its seconds, beat and place; a warning "ground not checked" where the stage is not built (CI: stages are not in git) |
| **Pace** (the owner's feedback on film cut 1, 9 Dec 2026): every mark in the picture, while the scene is on screen and not faded out, is followed every 0.1 s; its move over the ground, in layout units on screen at that camera, may be at most `PACE.max` (32) a second ([style](style.md#pace-film-cut-1-9-dec)). A long march fades out and in rather than race. `npm run scene -- pace SCENE` prints it (`src/scene/pace-check.ts`) | `npm run check`: an error per group and span, with its top speed and beat (a warning for the step-1 film `alpen-30s-a`) |
| **Sound cues** `sounds` (#324): which sound plays when. Elements bring default sounds; a cue replaces, adds or silences one | [Voice and sound](features/voice-and-sound/formats.md#sound-cues-in-a-scene) |
| **Spotlight** `spotlights`: `{ on, from, to, seconds }`: the world greys and darkens and the plates of `on` (area ids or the realm file's sides) lift, their shadows falling further, while the voice names them; it falls and lifts over `seconds` (1 unless said). A mood: it claims nothing | A name that is neither an area nor a side |

`npm run scene -- stills SCENE T… --size 1280x720` draws smaller pictures, for the storyboard.

### Battles, block by block

`src/scene/battle.ts` works a battle out once from its first second, in fixed steps of 1/30 s: every block walks to its own place as a heavy body, strikes, gives way, falls and is replaced by the one behind it. The scene says **what** happens; how fast a block walks, turns, strikes and falls is in `data/battle-tempo.json` alone, counted in block lengths. The same file gives the same film.

```json
"battles": [{
  "id": "am-ufer", "from": "von-hinten", "until": "numidier",
  "at": [-6370, -12970], "ahead": 129,
  "facts": ["gauls-caught-from-behind"], "assume": "How many units, where they stand, who falls.",
  "units": [
    { "id": "g1", "group": "gallier", "blocks": 25, "files": 5, "at": [-300, 430], "facing": 180 },
    { "id": "v1", "group": "vorn", "blocks": 25, "files": 5 }
  ],
  "steps": [
    { "at": "von-hinten +4", "units": ["v1"], "do": "land", "from": ["boote-1"], "form": [[-300, 335]] },
    { "at": "von-hinten +24.5", "units": ["v1"], "do": "attack", "on": ["g1"] },
    { "at": "von-hinten +30", "units": ["g1"], "do": "lose", "blocks": 7, "until": "von-hinten +69" },
    { "at": "von-hinten +69", "units": ["g1"], "do": "flee", "ways": [[[650, 570], [950, 1500]]] }
  ]
}]
```

- **Places** inside a battle are metres `[to the right, ahead]` of its middle `at`, looking `ahead` (degrees from north towards east); a unit's `at` is the middle of its front rank and may also be `{ "place": … }`. `facing` counts from `ahead`: 180 looks back. `piece` names a kind of unit of `data/block-style.json` when it is not the usual one of its side (`block.numidians`).
- **Steps**, in time order: `march` `to` places (`pace`: `walk` or `charge`); `attack` `on` foes, the first unit at the first foe and so on; `split`: the last `ranks` turn round and are units of their own (`as`); `give` ground by `lengths` until then (below 0: gain it), whoever fights them follows; `lose` so many `blocks` until then, one here, one there; `flee` along the nearest of `ways`, each block for itself; `land` out of the marks of the groups in `from` once these lie still, and `form` up.
- **Horse** ([#511](https://github.com/ChrisKre/hannibal-studio/issues/511)) has a tempo of its own (`horse` in the tempo file): it rides faster, wheels in and out of the line instead of standing in it, strikes and falls sooner, and goes over on its side. Units with a `loose` distance keep their open order in the fight.
- **The fallen** lie where they fell, flat and dark, until the battle's `until` (the scene's end unless said). Put `until` on a cut, so that nothing vanishes before the viewer's eyes.
- **What it claims.** `facts` say that the fight took place; `assume` always says what the picture adds. No number of blocks is a number of men, and a fallen block is not a counted loss. Only the ratio between the armies is right, where the sources give one.
- **The check** names a loss before the lines have met, an attack that never arrives, and blocks standing in the water (those just landing have 6 s to get ashore). A battle that cannot be read is refused when the scene loads.
- **Sound.** The clash plays from the first contact until the foe breaks (`auto:fight-clash:ID`).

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

## Briefs: `content/briefs/ID.json`

The visual brief, the storyboard of one script ([#113](https://github.com/ChrisKre/hannibal-studio/issues/113), [production-roles](design/production-roles.md#the-storyboard)); first written for the Rhône pilot (`rhone-uebergang`). Types in `src/scene/brief.ts`.

| Field | Says |
|---|---|
| `script`, `episode`, `scene` | What it boards, which episode page shows it, and the scene its stills are drawn from |
| `version`, `fidelity`, `changes`, `approved` | Raised by every pull request that changes it; `board`, `animatic` or `film`; what each version changed, which issues it answers (`answers`) and, in `replies`, each of the owner's storyboard comments by its page id with `state` `answered`, `declined` (with `why`, required) or `open`; set only in a pull request the owner approves |
| `header` | `stages`, `theme`, `light`, `counters` (from the block style on: the units, their kinds and sides), `standards` (from the block style on: who is a portrait, who a round piece), `effects`, `needs` (what the ground lacks), `open` (looks still open in style.md) |
| `beats[]` | Per beat: `made_from` (`beatHash` of the beat's text, `see`, facts and `without_fact`: the card says when the script moved on), `stage`, `still` (the scene's second drawn for the card), `camera` (`start`, `end`, `why`), `happens`, `layers`, `cast` (below; the old free-text `units` of versions 1 and 2 still reads), `cast_approved`, `time` (`light`, `hour`, `sure`: `fact` with `facts` or `assumed` with `why`), `effects`, `words` (on screen), `sound`, and `sources`: each element with its tag, `fact`, `reckoned` (worked out from facts, said on screen), `assumed` or `invented` (for the picture only), and its facts or why; `changed_in` (the version whose drawing last changed the card) and `kept` (the owner said keep it: later versions leave it alone unless its beat changes) |

The episode page shows it as the **Storyboard** tab: the header, then a card per beat with its still, a tick and comments (`on: "board:BEAT"`, and `"board"` for the whole board). `npm run pages -- OUT` copies each card's still from `renders/scenes/SCENE/` to `OUT/stills/EPISODE/vVERSION/BEAT.png` when it has been drawn; publish with `publish_files` in patch mode so the earlier versions' stills stay, because a card with `changed_in` equal to the version shows the previous version's still beside its own. `npm run check` refuses a decline without `why` and a `changed_in` that is not a version (`replyProblems`). Not built yet: the rest of the brief's check and the size rule's treatment of `content/briefs/` as big (#113).

### Cast lists

A card's `cast` lists everything on screen in its beat, one entry per thing (#185, [scene-elements](design/scene-elements.md)). The owner approves the cast as text before any still is drawn.

| Field | Meaning |
|---|---|
| `id` | The thing's name in the beat; the same thing keeps its id across beats (`heer`, `boote`) |
| `element`, `side` | An element of the catalogue and whose it is; `side` may be left out only where the element has one side or any |
| `count` | How many are drawn, 1 by default. A counter (`count_means: one-body`) is always 1: two bodies are two entries. For props a count is never a number |
| `for` | The body it stands for: an entity (`content/entities/`) or a name the sources give |
| `params` | The element's parameters, within their ranges (`size`, `facing`, `seconds`) |
| `do` | Verbs of its element (`appear`, `move`, `cross`, `rout`…); an empty list: it stands there. At least one entry of a beat must do something |
| `where` | Where, in words, for the owner: a named place, a bank, a relation to another entry |
| `place` | The same place in words the code reads (#187, `src/scene/placement.ts`): `at` an anchor (a place of the scene or the stage, or `river:KM`, KM up the stage's main river from the sea), `side` (`east-bank`, `west-bank`, `on-water`, or `at-sea`: the nearest open sea, joined to the stage's edge so a lagoon does not count, with `inland_m` of sea all round, 1000 when left out), `up_km` (up the river, negative down), `inland_m` (from the water's edge on a bank, 300 when left out), `line` (`n`, `along`: `river` or `across`, `spacing_m`), `shift` (`m`: metres east and north, only with `why`). `npm run place -- BRIEF` resolves every placement on the built stage, step by step, and names what stands wrong: a boat, ship, raft or swimming horse on land, a counter, camp, fire or elephant in the water (unless it crosses); a point outside the card's picture (the scene's camera at the card's `still`); two entries closer than a counter's footprint (14 layout units) at that camera (smoke, flashes, fire and camps may sit on what they mark). On the Storyboard tab, "Show where each thing is placed" draws each entry's points over the still, its id at the first, its words and problems on hover, and the problems along the bottom. The designer never writes a coordinate |
| `facts`, or `tag` + `why` | What it rests on: facts, or `reckoned`, `assumed` or `invented` with the reason |

`cast_approved` is `{ hash, at }`: the designer writes it from the owner's tick "Cast is right" on the card (`on: "cast:BEAT"` in the page's store), with `castHash` of the cast then. `npm run check` (`castProblems`) refuses elements, sides, verbs and params the catalogue does not have, a counter counted as more than one body, an entry with neither facts nor a tag and a reason, an unknown fact and a beat where nothing does anything; it warns at more than eight counters in a beat (the counter rule, a proposal), at parked elements and at a cast changed since it was approved.

## Elements

`src/scene/elements.ts` is the catalogue of everything a scene or a cast list may show (#182): per element its `family` (counter, prop, sign, line, effect, word, light), what it is and stands for, what a count of it means, its sides, params and verbs, its layer and scale, the drawing function in `src/web/frame.ts`, a `status` (`proposal`, `draft`, `parked`; approval is the owner's release, below), a `version` and where its look is decided. `npm run elements` prints it; `--json` for tools.

**The block style's pieces** stand beside it in `src/scene/block-elements.ts`, with test pictures from the prototype (`docs/style/blocks/`) and what each rests on. A piece with `built_as` is drawn today as that catalogue element, which is what a scene names. The others are planned: no renderer draws them, and no scene and no cast list can name them.

**In use** means: the studio draws it today and a scene may name it ([#500](https://github.com/ChrisKre/hannibal-studio/issues/500)). The Episode pages' **Visual elements** shows those; the planned pieces, and the elements the renderer does not draw at the moment (`NO_CANVAS` in `src/scene/canvas.ts`), stand apart at its end. The painted look's elements are on a page of their own, **Old elements** (`#legacy`), from `content/elements/legacy.json`: a record for the owner, and no agent takes anything on it as a model. Their pictures exist only on the published pages, at `stills/elements/`; never remove them there or publish over them.

**Canvases** (#183): `npm run elements -- canvas [ID…]` draws each element alone with the film's own renderer (`src/scene/canvas.ts`): an ordinary scene made in a temporary folder on open ground east of the Rhône crossing (stage `rhone`, which must be built), cut three times, `far` (40 km wide), `middle` (12 km) and `close` (3 km), with the element on every side it may have, the ends of its `size` and its four facings in rows below, each cell named. Flashes, smoke and arrows are struck or grown just before the picture; `light` shows day, evening and golden, `night` evening then night. The pictures go to `renders/elements/ID/ZOOM.png` (not in git) with their hashes; `npm run pages` puts them as WebP at `stills/canvas/ID/vVERSION/ZOOM.webp` beside the page (ffmpeg needed), and the Episode pages show them on the **Visual elements** page (`#elements`, `#elements/ID`): the overview (status, version, where used, comments), then a card per element with its canvas, a tick "Looks right" and comments (`on: "element:ID"` in the store's `episodes/elements`; read by hand until the Read run reads them). The realm elements (`realm.plate`, `realm.ally`, `realm.name`, `realm.spotlight`, #214) are drawn on the `campaign` stage instead, at the 218 BC snapshot, cut at the whole western Mediterranean, Italy and a close place of their own; the spotlight's cuts lift Carthage, Rome and Roman Italy (a realm element is skipped while that stage is not built). `day-scroll`, `volley` and `realm.name` have none: nothing draws them at the moment. Props now take the colour of their side (`neutral` is plain wood, a proposal). Each run records the pictures' sha256 in `content/elements/canvases.json` (in git), with a hash of the drawing code they were drawn with (`DRAWING_CODE` in `src/scene/release.ts`). The canvases are the same bytes on the same setup, so a redraw without a change of code gives the same hashes. Not built yet: each verb as a short loop, the history of versions side by side.

**Release** (#184): the owner approves an element's look with `npm run release -- ELEMENT [NOTE]` in his own terminal (it refuses to run without one, and the guard refuses it and `content/releases/` to assistants). It shows the element's pictures and their hashes, asks for the element's name, and writes `content/releases/ELEMENT.json` (`element`, `version`, `hash` of its pictures, `at`, `note`). An element is **released** while its release names the catalogue's version and the pictures in `canvases.json`; a changed picture or a new version makes it **lapsed**, and it goes back to the owner. A tick "Looks right" on the page is a note, not a release. `npm run check` warns at a lapsed release, at canvases drawn with older drawing code or another version, and at a scene that is not a `draft` (a film) using an element not released; the last becomes an error when the first film of the Alps video is cut. The Elements page shows each element's release state and the command.

## Locked objects

Any object in `content/` with `"locked": true` belongs to the owner. The editing hook refuses to change or remove it, matching it by its `id`.
