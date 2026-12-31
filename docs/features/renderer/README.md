# Renderer

**The one drawing code that turns a scene file into a picture: in the editor, in stills and in the film.**

| | |
|---|---|
| **State** | Built. Both Rhône scenes are drawn in the [block style](../../style.md#the-block-style) with its finish, ink plus depth |
| **Still open** | [proposal.md](proposal.md): the steps up to the first film. What blocks cannot draw yet: [below](#known-weak-points) |
| **Decided in** | [decisions](../../decisions.md#the-studios-code) |

The look is decided in the style guide; this page says what is built, how, and what is missing.

![The Rhône crossing from its scene file: Hanno's troops fall on the Volcae from behind while the boats land](evidence/crossing.jpg)

## What is drawn

| Where | In blocks |
|---|---|
| `npm run studio` | Both Rhône scenes: `rhone-am-fluss` (the river close up) and `rhone-feldzug` (campaign map). A scene with something blocks cannot draw does not open, and the list says why |
| Stills: `npm run scene -- stills SCENE`, "Standbild speichern" in the editor, the agent's stills, clips and takes, the thumbnails | The same scenes, without the graphics card. What blocks cannot draw is refused with the reason. `--light day\|evening\|golden` holds one light |
| Films and their cards: `npm run film` | The same ([content](../film-and-packaging/formats.md#films-npm-run-film-15-332)) |
| The preview page with the evidence lens, the storyboards on the Episode pages with their pins, the element canvases (`npm run elements -- canvas`) | The same. A pin and a placed thing are reckoned on level ground: at most 1.4 % of the picture's width beside the true spot in four pictures measured. No canvas: volleys, realm names |
| The stages' own stills: `npm run map -- stills` | The same, with `--realms YEAR` for the campaign map. The Alps stage's four were tested on invented ground only |

The scene files are unchanged. `counter.foot` is drawn as foot, as Gauls or as a legion by its side, `counter.horse` as heavy horse, `counter.column` as foot that stretches into a column along its way and closes up after the halt. `counter.hero` is a main character: the portrait square of the person its `for` names (`data/block-style.json`, `portraits`; so far Hannibal and Publius Scipio, the consul of 218) with a guard of eight round it, four on the campaign map. It always faces the camera; narrower than 60 layout units it shows the picture cut close to the face, and a group's `size` draws it larger. Scene files cannot name the other new pieces yet (Numidians, light troops, single people).

**The mark** ([27 December](../../decisions.md)): close up a block that carries the mark carries it whole, drawn lighter so that the side's colour stays the strongest thing; on a campaign map one mark lies over the whole unit. **Battles** are worked out block by block in `src/scene/battle.ts` ([content](../scenes/formats.md#battles-block-by-block)); a fallen block lies flat and dark.

**Few, large blocks close up** ([decision](../../decisions/2026-12-30-large-blocks.md)). A scene whose troops are blocks from beginning to end gets the `large` make of each kind (`pieces` in `data/block-style.json`, `src/scene/pieces.ts`): 9 blocks for foot, 6 for horse. `src/web/block-pieces.ts` draws them as cut pieces with an outline for each kind, a pale front and a sign in relief (`blocks.piece`). A battle of such a scene names 9 `blocks` and 3 `files` for a usual unit; losses count in these blocks. The campaign map, a scene with small men or a living mass in any second, and the numbers of its battles stay as they were. In the editor such a scene looked at as blocks shows its many blocks as small cut pieces.

![Large blocks in the fight at the Rhône, drawn from a copy of the scene](evidence/large-blocks.jpg)

**Tidy blocks** ([#551](https://github.com/ChrisKre/hannibal-studio/issues/551)). On the campaign map and beside small men a block has one dark edge of its own, smoothed and equally wide everywhere (`blocks.edge` in `data/block-style.json`); the ink leaves blocks alone. The campaign map keeps its light rims, so that a green army shows on green land. In a battle with a `version`, blocks make room as the squares they are, corners and all; two of a unit change places instead of passing each other; a front bends in long curves. Units keep straight rows until their line is broken.

**Which blocks carry the sign.** In close pictures the front row alone, which also shows where a unit looks; in a marching column every block; who runs away carries none. Loose units have no rows and keep it on every block. The plan says how much of its sign a block shows (`front` of a `Block`), so it comes and goes softly when blocks change rows or a column forms.

### Three looks for troops

![The same two seconds of an invented battle as blocks, as a living mass and as men](evidence/troop-looks.jpg)

Close up a scene can draw its troops in three ways ([#551](https://github.com/ChrisKre/hannibal-studio/issues/551)). The series sets which one ([`troops`](../shared-studio/README.md#settings-of-a-series): small men for Hannibal and Caesar, blocks where a series says nothing); to try another, `troops` in the [scene file](../scenes/formats.md#scenes-contentscenesidjson) names it from a second on, and in the editor the picker beside "Standbild speichern" tries one on and "◆ Ab hier im Film so" writes it down.

| Look | What stands for a block | Best from |
|---|---|---|
| `blocks` | The block | Any distance |
| `mass` | 16 small round pieces that follow the block up to half a second late, surge and tear; the front ones are light | About 4 km |
| `men` | 4 men with moving legs and arms, or one rider | 4 km and closer; farther away they turn into dark squares. On the campaign map one lighter man for 250 |

The fight is worked out once and is the same in every look: the plan says what each block's men do (`act` of a `Block`), `src/scene/figures.ts` makes the single men of it, `src/web/troops.ts` draws them. In a scene that shows one of the two living looks, fights also raise dust and tread the ground bare (`src/scene/dust.ts`). Water is never trodden, also not under boats, and no dust rises from it. In the look `men` an elephant is a small animal with its driver and a cloth in the side's colour (what the cloth looked like no source says; the owner has not judged it yet); in the other two looks elephants are blocks with tusks. A ship's sail and a portrait's guard stay blocks in every look. A campaign map shows blocks or, in the look `men`, the [small men of an army](../campaign-map/README.md#the-army-and-its-commander), never a mass.

**A steady picture.** Men and the mass are a few pixels wide and flickered while the camera moved in, because each pixel was finished at one point. In these two looks a pixel is finished at 4 or 9 points, and small pictures are drawn up to three times finer (`fineness` in `src/web/block-finish.ts`). Blocks keep one point. It costs time ([numbers](evidence/README.md#three-looks-for-troops)); the editor without a graphics card leaves it out.

**Moving without jumps** (#505 to #508). A unit's heading is what it wants over the two seconds before and after (`WHEEL` in `src/scene/blocks.ts`), so it wheels and never spins. A cut in a scene file puts the whole unit at its new place. A column forms over about six seconds, rank after rank. What comes or goes keeps its size and thins out in a fine grain (`fades` in `src/web/block-material.ts`). Where units meet, their blocks make room for each other (`makeRoom`); two units that a scene places right on top of one another still touch (#509). `npm run scene -- men SCENE` measures every single man of a scene ([what it refuses](../scenes/formats.md#scenes-contentscenesidjson)).

**Camps, fire, smoke and everything else that happens over the ground:** [effects](../effects/README.md).

There is no other look of the map in the code: the painted and the fresco drawing were deleted on 26 December ([#458](https://github.com/ChrisKre/hannibal-studio/issues/458)). `--look`, `--layer` and `--counters` are refused.

## The campaign map

![The campaign map from its scene file: realms, border blocks, cities](evidence/campaign.jpg)

A stage with cells above 100 m is a campaign map and is drawn by the [decided rules](../campaign-map/README.md) ([#463](https://github.com/ChrisKre/hannibal-studio/issues/463)). `src/scene/block-map.ts` works out what lies on it, `src/kits/cities/draw.ts` holds the city models.

| Decided | Built |
|---|---|
| Realms strongest at the border, allies striped, borders of small blocks: closed, with gaps, with wide gaps | Yes, for Carthage and Rome |
| Cities on their hill, hidden, visible, named, lit or large as the scene says. The hill is a sheet of its own in the ground's material, and the ground below is cut out; fields, roads and the holder's colour are colours of the ground. Night lights, siege, fire and change of hands too (`src/kits/cities/index.ts`, `src/kits/cities/draw.ts`) | Yes, eight |
| Small towns: a few houses on the land, the soil in the holder's colour, plain earth without a fact (`townsOf`, `townParts` in `src/scene/block-map.ts`) | Yes, 45 |
| Every block of an army 0.5 % and one for 1,000 men (`src/scene/counts.ts`), on pale trodden ground, clear of trees, so that a green army shows on green land (`campaign.trodden`) | Yes. Eight cities have a model, always the simplified one |
| Spotlight on the land the narrator speaks about | Yes; cities and units of the lit side stay lit too |
| The army stretches into a column | Yes, on the way it marches: three files, half the horse before the foot and half behind |
| A trail behind the army, a dashed plan ahead, Hannibal in front | **The dashed plan and Hannibal, yes** ([signs with a way](../campaign-map/README.md#signs-with-a-way)). **The trail, yes** (`src/kits/trail/`, `campaign.trail` in `data/block-style.json`), behind small men; not behind blocks or an army whose number nobody knows. A look back shows the way as a glowing line; in `der-aufbruch` the army alone does |
| Roads, villages, ports; ships by themselves; a mine | **No.** Ships a scene names are drawn |
| Fog of not knowing | **Yes** (`src/kits/fog/`, scene list `fog`); no film uses it yet |
| Scars of battles, a realm that gains ground | **No.** A scene file has no word for the first yet |
| Change to a close stage without a jump | **No** ([#262](https://github.com/ChrisKre/hannibal-studio/issues/262)) |

Border blocks stand at fixed places. When the camera comes nearer, a new one grows between two others while those get shorter, so a closed row stays closed and nothing slides. Trees and cities keep their size on the picture. The realms' own names (ROMA, HISPANIA PUNICA) are left out: the decided pictures have none, and they covered the cities' names.

## How it works

| Step | File | Tested |
|---|---|---|
| What happens at a second | `src/scene/model.ts`, as before | as before |
| **The ground**, from the stage's built files: heights without the steps of their one byte, metres to the water, woods. A worker does it once when a stage is opened, about 3 s; nothing has to be built again | `src/scene/block-ground.ts` | without a browser |
| **The drawing plan**: a list of every block, boat, raft and fire with its place, size, side and mark. From the scene, the second and the ground alone | `src/scene/blocks.ts` | without a browser |
| **The picture**: WebGL2 through three.js 0.170.0, one file for each part ([below](#who-draws-what)) | `src/web/blocks.ts` | in headless Chrome: the same second, the same bytes |
| **The finish**, [ink plus depth](../../style.md#ink-plus-depth): soft light, a grain on rock and grass that only turns the light, leaves on the trees; then two passes over the picture: darker hollows at half size, and thin ink with the colour mood. Numbers under `finish` in `data/block-style.json` | `src/web/block-finish.ts`; light and grain in `block-material.ts`, `block-land.ts`, `block-woods.ts` | with the picture |
| **The flat layer**: wakes, rings, lines, strikes, arrows, names, captions | `src/web/block-view.ts`, `src/kits/` | with the picture |

### Who draws what

One part of the picture, one file in `src/web/`, so that work on the land and work on the troops do not meet ([#773](https://github.com/ChrisKre/hannibal-studio/issues/773)).

| File | What it draws |
|---|---|
| `blocks.ts` | The troops: blocks, boats, portraits, banners. Also the camera, and the order in which one picture comes together |
| `troops.ts` | The looks `mass` and `men` |
| `block-pieces.ts` | Blocks close up, as cut pieces |
| `block-land.ts` | Land and water, and what is coloured on them: realms, the ground of towns, trails, trodden ground, the soil of camps |
| `block-woods.ts` | Trees, close up and on the campaign map |
| `block-effects.ts` | The pieces of camps, wagons and small towns; flames, smoke, dust |
| `block-light.ts` | Sun, sky and shadows by the hour and the weather, the shade of clouds, the lamps that fires are |
| `block-weather.ts` | Rain, snow and mist in the air |
| `block-page.ts` | The page for what is not really happening, and who stands on it |
| `block-finish.ts` | Hollows, ink and the colour mood over the finished picture |
| `block-material.ts` | What all of them draw with: noise, soft light, the ink's normals. A change here changes everything |
| `block-shapes.ts` | Shapes and marks |

The order in which `blocks.ts` makes them is part of the picture: three.js draws in the order in which materials were made.

Colours, light, the camera's angle and every size come from `data/block-style.json`. The ground lies in squares that are made when they come into view, coarser on wide pictures; trees grow out of the ground between 29 and 19 km of picture width, so that a zoom shows no jump.

The camera looks down at 60 degrees, so a place's pixel depends on its height. Whoever needs one asks `BlockView.px`, and `ground` for the way back; the editor's rings, clicks, drags, pan and zoom do.

The camera stops at the stage's edge: looking down slanted it sees far north and south, so a scene near the edge is moved inwards a little, and one that shows a whole stage comes nearer until it fits: the campaign map shows about 1,980 of its 2,400 km (`held` in `block-ground.ts`).

**Mountains** (`close.mountains` in the numbers file; a stage above 2,500 m with cells of 40 m or less): raised less than hills, or the near side of a valley hides its floor; meadows reach up steeper slopes and the rock is grey; the sky lights what lies in shadow, so that troops in a dark valley stay readable. A height looks high through the light: with `golden` the sun stands low, the valley lies in shadow and the heights in the sun ([a trial](../encounters/evidence/README.md#heights-that-look-high)).

**A picture must not depend on the one drawn before it.** A film's workers each draw other parts, so anything left over from an earlier picture changes the film with the number of workers. Three such leftovers were found on 26 December by drawing the same seconds forwards and backwards: the order of the ground's squares, the order three.js sorts the trees in, and trees kept from a view that was only nearly the same. Whatever is kept from picture to picture needs a fixed order and an exact key.

**The last passes read whole pixels.** They take a pixel's place from its whole number (`gl_FragCoord`), read with `texelFetch` and blend with their own weights. A graphics card may round what it interpolates or smooths a hair differently from one run to the next, and the film grain once magnified that ([measured](../film-and-packaging/evidence/README.md#does-the-graphics-card-give-the-same-film)).

## What no fact backs

As on every map ([map](../map-and-terrain/formats.md#what-no-fact-backs)): the woods and groves, the ground's colours, the river's course (today's). New here: heights are raised three times, on a mountain stage seen from near 1.6 times; a stream that is only a line on the stage gets a width by the land above it; the grain of rock and grass and the leaves are drawing, not measurement; the campaign map's woods, how wide and how pale an army's trail is, and every outline, hill and house of its cities; ships have a hull, a sail and a few blocks on deck that count nobody; the plan, size and tents of a camp, which of them burn, and the wind that carries smoke east. A portrait's face is one a picture tool drew, and nobody knows what Hannibal looked like; no source describes his guard. The small men on the campaign map: their bands, how many there are, who walks where and where they camp. The evidence lens says both when the portrait is clicked. In the looks `mass` and `men`: how many pieces or men a block has, the dust and the trodden ground, and **what the men wear and carry**: a helmet, a round shield and a spear for Carthage's men and riders; a helmet, a long shield and a sword for Romans; a long shield and a sword, no helmet, for Gauls. Two facts speak about it, both for Cannae. The Gauls' long sword has one (`cannae-swords-and-shields`). Against their clothes stands Polybius's "naked", which Goldsworthy reads as stripped to the waist (`goldsworthy-native-dress-doubted`), so Cannae needs its own Gauls. **A people on the move** ([more](../shared-studio/README.md#a-people-on-the-move)): how many wagons and people there are, the wagons' build, the clothes, and the shape of a ring of wagons. **A rampart** ([more](../encounters/formats.md#a-rampart-in-a-scene)): its section, its stakes and the look of its forts. **A volley** ([more](../encounters/formats.md#javelins-and-arrows)): how many fly, how far, how long and stout they are drawn, whom they strike, which shields they pin and where these fall. **Colours of peoples and the boar on Gallic poles:** no source gives the Helvetii or the Aedui a colour, or says what these leaders carried. Where a fact speaks, it wins over the guess.

## Known weak points

- **On the graphics card a single pixel may differ now and then** by one step of 255 ([measured](../film-and-packaging/evidence/README.md#does-the-graphics-card-give-the-same-film)). Without the card the same second gives the same bytes. The editor's speed with this finish is not measured on the owner's PC.
- **Without a graphics card it is slow** (about one to three seconds a picture at 1920 × 1080, 1.7 times as long as before ink plus depth, measured at 4K). The editor says so when the browser draws without one.
- **A film at 4K takes too long without the card** ([what it costs](../film-and-packaging/evidence/README.md#what-a-4k-minute-costs)).
- **The two new looks for troops are young.** A man who runs with others may overlap with them for a moment. At most 1,500 blocks fit in one picture as a mass, 1,250 as men. Trodden ground is kept for the battle that began last, within 4.6 km. Not looked at on a graphics card.
- **Walls have no courses of stone yet**: they come with the Saguntum episode ([the steps](proposal.md)).
- **No unit stands inside a camp yet**: the tents fill it. A [rampart](../encounters/formats.md#a-rampart-in-a-scene) of its own can be manned. At most eight camps fit in one picture.
- **Trees have fewer corners than in the kit**, so that wide pictures stay drawable: up to 100,000 of them stand in one.
- **A fire's light throws no shadows** and goes through walls and hills. A picture has at most six such lamps; fires close together share one.
- **The bright middle belongs to the picture, not to a place:** the sun follows the camera, slowly, as the camera goes.
- **Heights are one byte** and about 0.6 m off on average on the crossing, 9 m at most; 16 bits: [#408](https://github.com/ChrisKre/hannibal-studio/issues/408). Only the Alps stage keeps them finer so far.

## Other features

- **Needs:** the built ground ([map and terrain](../map-and-terrain/README.md)), a [scene file](../scenes/formats.md#scenes-contentscenesidjson), `data/block-style.json`.
- **Used by:** the editor, stills, [films](../film-and-packaging/README.md), the [campaign map](../campaign-map/README.md), [effects](../effects/README.md), the element pictures.
