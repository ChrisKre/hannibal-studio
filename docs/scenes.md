> **Describes the old build.** Nothing here exists now. It is a strong starting point, and becomes true again only as each part is rebuilt and this page is rewritten. Current state: [plan.md](plan.md).

# Scenes

A scene is one place, the things standing on it, what happens to them over time, and what the camera sees. It is a single JSON file in `content/scenes/`. The page draws from that file, the editor writes to it, and so does an AI assistant.

Four exist: `over-the-alps`, the first video again, told from a script; `alps-crossing`, the older version in which Hannibal's army marches along its dated route; `cannae`, the battle with unit blocks; and `farm-at-cannae`, an invented episode that shows burning and trampled scenery. The last two are staged illustrations, not simulations.

## How an assistant places things without guessing

A picture alone is a poor guide: a model can see that a house looks wrong, but not that it is 40 m too far east. So the assistant gets **numbers to work with and pictures to check with**.

| Command | What it answers |
|---|---|
| `./studio describe SCENE --at 22` | What is there, as JSON: heights, the real rivers and places, and every object with its position at that second |
| `./studio probe SCENE E,N [E,N]` | Height, water and the nearest objects at a spot, or along a line |
| `./studio claims SCENE` | What the scene says, and which facts and sources that rests on |
| `./studio check SCENE` | What is wrong: a tree in the river, units on top of each other, horses faster than a gallop, a camera that jerks, a caption too short to read, a misspelt field |
| `./studio snap SCENE --at 0,12,30` | Still pictures at those seconds, from the scene's own camera |
| `./studio snap SCENE --view stage --marks` | The whole stage from above, with a metre grid and the name of every object |
| `./studio snap SCENE --look 100,0 --width 300` | A close look at one spot |
| `./studio film SCENE --draft` | A quick video, to judge the timing |

The assistant works in a loop:

1. From the approved script, write the storyboard: shots, lengths and what each must show. [storytelling.md](storytelling.md) explains scripts. *The owner approves.*
2. Make a file with only the stage, and `describe` it to see the real ground and river.
3. Lay out the large things, `check`, then `snap --view stage --marks`, and correct positions by number. *The owner approves.*
4. Add woods, single trees, houses, movement, changes, camera and captions.
5. `check` again, `snap` the moments that matter, and correct.

An object marked `"locked": true` belongs to the owner. The editor will not move it, and an assistant must not either.

## The file

Positions are in **metres from the centre of the stage**, east first and then north. Directions are in degrees: 0 is north, 90 is east. Objects have an `id` that is unique in the scene, and may have a `name`, which is written on the map.

```json
{
  "format": 1,
  "title": "A farm",
  "map": "western-mediterranean",
  "style": "fresco",
  "seconds": 30,
  "pace": 2,
  "status": "from memory",
  "note": "An invented example.",
  "stage": { "centre": [16.1437, 41.3007], "size_m": [1600, 1100] },
  "ground": [{ "id": "track", "kind": "track", "width_m": 5, "path": [[-760, -500], [60, -95], [800, 120]] }],
  "plants": [
    { "id": "grove", "kind": "olive", "area": [[180, 40], [430, 90], [400, 300], [150, 250]], "spacing_m": 24, "keep_clear": ["track"] },
    { "id": "old-oak", "kind": "oak", "at": [45, 22], "height_m": 18 }
  ],
  "buildings": [{ "id": "farm", "name": "Farm", "kind": "farmhouse", "at": [100, 0], "basis": "invented", "locked": true }],
  "units": [{ "id": "horse", "name": "Horsemen", "side": "carthage", "kind": "cavalry", "men": 400, "at": [-330, -330], "facing": 60, "front_m": 90, "depth_m": 55 }],
  "events": [
    { "at": 2, "what": "horse", "do": "move", "path": [[-180, -190], [-20, -70]], "seconds": 26 },
    { "at": 14, "what": "farm", "do": "become", "state": "burning", "seconds": 5 }
  ],
  "camera": [
    { "at": 0, "look_at": [-60, -60], "width_m": 1150 },
    { "at": 14, "look_at": "farm", "width_m": 500 }
  ],
  "captions": [{ "at": 1, "seconds": 5, "text": "A farm by the Aufidus" }]
}
```

| Field | Meaning |
|---|---|
| `seconds` | Length of the scene |
| `pace` | Real seconds in one second of the scene. Cannae uses 60. Speeds are checked against it |
| `style` | `fresco`, `staff` or `command` |
| `map_labels` | `true` also shows the campaign map's own names |
| `sources` | Names of entries in `content/sources` |
| `armies`, `dates` | Which armies of the campaign march through the scene, and what day it is at which second. See below |
| `basis` | Where an object comes from. See [evidence.md](evidence.md#basis-of-objects-in-a-scene) |

### What can stand there

| List | Kinds | Needs |
|---|---|---|
| `ground` | `river`, `track`, `field` | `path` and `width_m`, or `area` for a field |
| `plants` | `oak`, `olive`, `pine`, `bush`, `reeds` | One of `at`, `area` or `along`. The last two also need `spacing_m`, and `along` needs `within_m` |
| `buildings` | `house`, `farmhouse`, `tower`, `camp`, `town` | `at`. `size_m` and `facing` matter for camps |
| `units` | `infantry`, `light-infantry`, `cavalry`, `light-cavalry`, `elephants` | `side`, `at`, `facing`, `front_m`, `depth_m`. `bow_m` bends the line: positive pushes the middle forward |

Things that matter to the story are placed singly. Everything else is placed **by rule**: a kind, an area and a spacing. The same rule always gives the same trees. `keep_clear` names objects to leave room around, and `except` lists spots whose nearest plant is left out. Plants never grow in a river.

From far off, trees and houses are drawn larger than life, or there would be nothing to see. Units are always true to scale.

### What can happen

| `do` | Fields | For |
|---|---|---|
| `move` | `path`, `seconds`. The unit turns into its march; `keep_facing` makes it step back or sideways instead, and `facing` sets how it ends | units |
| `turn` | `facing`, `seconds` | units |
| `form` | `front_m`, `depth_m`, `bow_m`, `seconds` | units |
| `become` | `state`, `seconds` | everything but ground |

States: plants can be `whole`, `burning`, `felled`, `trampled` or `gone`; buildings `whole`, `burning`, `ruined` or `gone`; units `ready`, `fighting`, `wavering`, `routed` or `gone`.

The picture at any second is worked out from the file alone, so you can jump to second 31 without playing up to it.

### Scripts and times

A scene can name a script in `content/scripts`:

```json
"script": "over-the-alps",
"camera": [{ "at": "top", "look_at": "armies/hannibal", "width_m": 90000 }, { "at": "top.end -1", "look_at": "armies/hannibal", "width_m": 84000 }]
```

Its times then count from the beats of the script: `"top"` is the beginning of that beat, `"top +1.5"` one and a half seconds into it, and `"top.end -1"` one second before its end. This works for the camera, dates, events, captions, notes and layers. How long something lasts stays a plain number. Leave out `seconds`, because the script says how long the scene is.

**Make a sentence longer, and everything after it moves.** If a beat becomes so short that a keyframe at its end would run into the next one, the keyframe is moved on a little, and `check` says so.

Until there is a voice, what is said appears as captions, cut into lines that can be read. `"speech": "none"` turns that off. Scenes without a script keep their plain seconds.

A script is a file of its own:

```json
{
  "title": "Over the Alps",
  "tone": "dramatic",
  "words_per_minute": 150,
  "beats": [
    { "id": "top", "text": "At the top lies snow.", "see": "Storm, then a first light", "facts": ["late-in-the-year"], "pause": 1.2 }
  ],
  "status": "from memory"
}
```

| Field of a beat | Meaning |
|---|---|
| `id` | Its name, which scenes use for their times |
| `text` | What is said. A beat can also be silent, if it has `seconds` |
| `see` | What the viewer should see or feel |
| `seconds` | Its length. Without it, the length follows from the number of spoken words; "102,000" counts as five |
| `pause` | Silence at its end, usually 0.6 seconds |
| `facts`, `without_fact`, `out_of_time`, `wrong` | What it rests on, as for [captions](#what-a-scene-rests-on) |

`./studio script NAME` prints it to be read. `./studio check` warns about beats that are too long or too fast, and about numbers that do not follow from their facts.

### Camera

Each keyframe says when, what to look at, and how many metres wide the view is. `look_at` can name an object, and then the camera follows it. Movement between keyframes is smooth, unless `ease` says otherwise:

| `ease` | The camera |
|---|---|
| `smooth` (usual) | starts and stops gently |
| `linear` | moves evenly |
| `cut` | jumps when the keyframe comes |
| `fly` | goes out, over and in again, for long distances |

A camera that follows something looks at its average place over about two seconds, so it does not stop dead when an army does.

`look_at` also takes something from the campaign, such as `armies/hannibal`, `places/roma` or an event.

The camera looks straight down and cannot turn. `check` refuses `tilt` and `facing`.

### The campaign in a scene

```json
"armies": ["hannibal"],
"dates": [{ "at": 0, "date": "12 Sep 218 BC" }, { "at": 34, "date": "19 Oct 218 BC" }]
```

The armies follow the stops and routes in `content/armies` and `content/routes`. Time runs evenly between two dates, so a crossing can be slow and a long march quick. Correct a date in the army's file, and every scene with that army follows.

### What a scene rests on

The beats of a script, captions and notes say what they rest on.

| Field | Meaning |
|---|---|
| `facts` | Names of entries in `content/facts` |
| `without_fact` | It claims nothing, because it is only a `guess`, `question`, `transition` or `label` |
| `out_of_time` | It tells of something earlier or later on purpose. Otherwise `check` warns when the order cannot be right |
| `wrong` | What is known to be wrong with it. It stays in `./studio todo` until somebody corrects it and removes this |

If an event names the scene, as the battle of Cannae does, `check` compares the men of each side with the armies that were there that day. If they differ for a reason, write it down:

```json
"men_differ": { "rome": "About 10,000 were not in the battle line" }
```

### Notes

A note is anything written or drawn over the map. It lives in the list `notes`.

| `kind` | Needs | For |
|---|---|---|
| `text` | `text` | Words on the map |
| `arrow` | `path` | An arrow that draws itself in `grow` seconds |
| `area` | `area` | A highlighted region. `dim` darkens everything outside it |
| `picture` | `file`, a name in `content/pictures` | A portrait, coin or drawing. `width` is its share of the picture's width |
| `card` | `army`, or its own `title` and `text` | Information beside the action |

Text, pictures and cards are pinned in exactly one way: `at` a spot on the ground, `on` an object or something like `armies/hannibal`, which they then follow, or `screen`, a spot in the picture from 0,0 at the top left to 1,1 at the bottom right.

`from` and `to` say when a note is seen; it fades in and out. `check` warns if a text is gone before it can be read. `colour` and `size` are optional.

A card with an `army` fills itself from the content. `show` chooses its rows: `date`, `place`, `commander`, `men`, `foot`, `horse`, `elephants`, `lost`, `days` and `distance`. Between two known strengths the numbers are interpolated, and the card says "about". Days between two stops are worked out too, so a card says "mid Oct 218 BC". `exact_days` shows the day, for the few that somebody recorded.

### Layers

From bottom to top: `ground`, `highlights`, `routes`, `scenery`, `troops`, `names`, `notes`, `captions`. The list `layers` changes them:

```json
"layers": [{ "id": "scenery", "opacity": 0.5 }, { "id": "names", "from": 5 }, { "id": "my-arrows" }]
```

A layer can be `hidden`, `locked` in the editor, faded with `opacity`, and shown only `from` and `to` a second. A layer with a new id is your own: put objects on it with `"layer": "my-arrows"`. The layers you list keep the order in which you list them.

### Looks

How troops look is content too, in `content/looks`. A look can set `colour`, `edge` and `ink`, `shape`, `soldiers`, `emblem`, `standard`, `size` and lettering. What it leaves open follows the map style.

A unit takes its own `look` first, then the look for its side and kind, then the look for its side. So one file changes every Roman army, and another only the Numidian horse.

## On the time bar

In edit mode the foot of the page shows a row for the script, camera, dates, captions and notes, and one for each unit that does something.

- The top row is the script. Click a beat to change its words. Drag its end to set its length by hand; empty the field *Lasts* to let the words decide again.
- Click a row to go to that second. Drag an item to move it in time, or its end to make it longer. With the keyboard, the arrow keys move the chosen item by a tenth of a second.
- Click an item to change it in the panel on the left.
- **Keep this view:** move the map by hand to what the camera should show, then press this button.
- **Camera move…** adds a ready-made move from the present second: hold still, push in, pull back, glide, fly or cut. The last three go to the view you have moved the map to, or to the chosen object. A move takes four seconds at first; drag its last keyframe to change that.

Moves become ordinary keyframes, so nothing about them is final. In a scene with a script, whatever you add or drag is written as a distance to the beat where it lands.

## Films

```
./studio film alps-crossing --draft             # 1280 x 720, quick
./studio film alps-crossing                     # 1920 x 1080, full quality
./studio film alps-crossing --size 3840x2160    # 4K
./studio film alps-crossing --shape tall        # 1080 x 1920, for shorts
./studio film alps-crossing --from 20 --to 26   # only this part
```

`--from` and `--to` also take places in the script, such as `--from top --to down.end`. With a script, each film gets its subtitles as an `.srt` file beside it, which YouTube and video editors read.

The file goes to `renders/`. It needs ffmpeg and Playwright. On six cores, a minute of film takes about a minute and a half as a draft; full quality takes a few times as long.

- **More pixels only make it sharper.** The picture is laid out 720 units high at every size, so a draft shows exactly where everything will be. An upright film shows a narrower strip of the map, so look at it before publishing; it may need its own camera.
- **The same scene gives the same file,** byte for byte, on the same machine with the same ffmpeg and browser.
- **Film frames are drawn more carefully than the page.** The map glides by fractions of a pixel, and names fade where the page would switch them. `./studio snap` draws them the same way.

- **The voice** is made by `npm run voice` (#116); a scene with `"timing": {"voice": true}` takes its beat lengths from it. Music, sound and the mix come with the finished film ([finished-film](design/finished-film.md)).

Before publishing, put the credits from the README into the video's description, and clear the licence of the elevation data.

## What an assistant will not be good at

- **Judging motion by eye.** It sees stills. Speed and jerks are measured instead, and a person should watch every draft.
- **Taste.** It can follow a style guide and fix what looks wrong, but approving the look stays with the owner.
- **Facts without sources.** It can stage a scene from general knowledge, but marks it as such, and never invents a quotation.
