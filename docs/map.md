# The map

How a stage's ground is made, and what in it is measured, derived, chosen or unknown. The numbers of the Alps stage are in `data/map/alps.json` (choices) and `data/map/alps.build.json` (what came out).

The look the videos are designed in is the painted campaign map of the [style guide](style.md) (decided 7 December 2026). The owner saw the half minute in both and chose it for the film (7 December 2026, [decisions](decisions.md)): a scene's stills and the preview draw it ([below](#the-painted-look)), and `--look fresco` draws the old look. The map's own stills (`npm run map -- stills`) stay fresco with the owner's notes unless told `--look painted`. What the mock-ups showed, and the open questions about effects: [painted-look-and-effects](design/painted-look-and-effects.md).

## Commands

| Command | Does |
|---|---|
| `npm run map -- fetch [--record]` | Downloads every input listed in `data/provenance.json` into `data/cache/dem` and checks its sha256. `--record` writes the hash of a new input; a changed file is refused |
| `npm run map -- build [STAGE]` | Heights to relief, rivers and saddle in `data/cache/map/STAGE` (outside git); the record in `data/map/STAGE.build.json`. About 40 s for the Alps stage |
| `npm run map -- route [STAGE]` | The routes chosen in `data/map/STAGE.routes.json`, each a least-cost path over the stage's heights, into `data/map/STAGE.route.ID.json` (in git). About 4 s |
| `npm run map -- upriver STAGE KM…` | The places that many kilometres up the stage's largest river, measured along the drawn line from where it reaches the sea: for reckoning a place a source gives only as a distance ([the crossing stage](#the-crossing-stage)) |
| `npm run map -- stills [STAGE [SHOT…]] [--look painted [--light day\|evening\|golden]]` | Draws the shots in headless Chrome (GPU off) into `renders/map/STAGE`: the Alps stage's own four, or the ones a stage names in its `shots`. `--look painted` draws them in the [painted look](#the-painted-look) |

## The way through

1. **Inputs** (`src/map/provenance.ts`): GLO-30 tiles and their water body masks from the public AWS bucket, the licence PDF, the product handbook, one OpenStreetMap node. Each with URL, sha256 and licence in `data/provenance.json`.
2. **Reading** (`src/map/tiff.ts`): a small GeoTIFF reader on `node:zlib`. It gave the same bytes as the `geotiff` package (3.0.5) on three real files, and was quicker. Only what the tiles use is supported; anything else is refused by name.
3. **Projection** (`src/map/projection.ts`): transverse Mercator on WGS 84, centred on the stage. Tested against the meridian arc integrated numerically, and for conformality.
4. **Water** (`src/map/hydrology.ts`): heights resampled to a 40 m grid over the four tiles (6–8 E, 44–46 N), so each river has its whole catchment. Priority-flood fills depressions; each cell drains to its steepest lower neighbour (D8); upstream area is summed in the flood's order.
5. **Relief** (`src/map/build.ts`): heights resampled to 20 m cells over the stage, light from the north-west by Horn's slopes, stored as the old relief tiles were: light, height, flags.
6. **Painting** (`src/web/`): the fresco palette and plaster of `style.ts`, unchanged, in the browser. Rivers as lines that widen with the land above them.

Single-threaded, fixed order, no clock or randomness in any output. Two builds give the same hashes; two renders give the same PNG bytes (tested on invented data in `npm test`, and checked by hand on the real stage).

## What is what

| | Examples | How sure |
|---|---|---|
| **Measured** | Heights (GLO-30, a surface model: forests and buildings included), the water body mask | As good as GLO-30. Not compared with reference heights here |
| **Derived** | Rivers, the saddle, light | Follow from the heights by the rules above. Rivers are today's drainage |
| **Chosen** | Extent, projection, cell sizes, river threshold, the plain rule, light direction, lake handling | In `data/map/alps.json`, each with its reason. The owner may change any |
| **Unknown, shown as unknown** | Ground under lakes and reservoirs | Painted as level ground at today's surface, never as water |

## Honest ground

- **Lakes and reservoirs.** GLO-30 flattens water surfaces (handbook 5.0, p. 8), so the floor under the Lac du Mont-Cenis, a 20th-century reservoir next to Col Clapier, is unknown. Every lake of the water body mask (value 2) is painted as level ground at its surface height, and no river is drawn across it. The mask cannot tell a reservoir from a natural lake: the lakes of Avigliana are painted as ground too.
- **Rivers on the plain.** Where the land within 1 km varies by less than 60 m, the surface model cannot tell where water runs, and rivers there have moved since 218 BC. Only rivers with at least 250 km² above them are drawn there.
- **No names.** No river or place is named on the map. Polybius names no river here.
- **No weather.** The map paints no snow, ice or sky. Glaciers in the heights are only height and light. Snow in a scene is a claim with its fact, painted by the scene ([content](content.md#scenes-contentscenesidjson)), not by the map.
- **Modern things.** The surface model holds today's buildings and forests. At the scale of the whole stage they read as texture; close to Turin they may show.
- **The pass.** The saddle is found in the heights, not taken from a list: the saddle nearest the search start (OpenStreetMap's Col Clapier) whose two sides both fall at least 50 m within 3 km. The route over it is one theory (decisions, 5 Dec 2026).

## The Rhône stage

`data/map/rhone.json`, built by `npm run map -- build rhone` (about 90 s): 371 by 209 km at 80 m a cell, from the sea and the mouths of the Rhône (about 43.2 N) to north of the Isère's mouth (about 45.1 N), and from about 2.5 E to 7.1 E, where it overlaps the Alps stage. It is the ground for the Rhône half of the Alps video ([#32](https://github.com/ChrisKre/hannibal-studio/issues/32)).

- **Why so wide.** The facts place the crossing only as "about four days' march from the sea" where the river runs in one stream, Hanno's crossing 200 stades upstream at an island, and the Island four days' march above the crossing. No fact identifies any of them with a place, so the stage holds the whole stretch and marks none. A view is sharp down to about 80 m a layout unit, a picture some 100 km wide. A close view of the crossing has a stage of its own, at a place the studio reckoned: [the crossing stage](#the-crossing-stage).
- **Thinned tiles.** The stage reads 35 tiles (2–9 E, 43–48 N). Each 3 by 3 block of GLO-30 pixels becomes its mean height (`thin` in the stage file), about 90 m: enough for 80 m cells, and the tiles need not all be held at full detail. The water value of a block is that of its middle pixel.
- **Water on the whole catchment.** Rivers are computed at 120 m over all 35 tiles, so the Rhône arrives with the Saône, Lake Geneva's outflow, the Isère and the Durance: 95,694 km² at the sea in this build. About 15 km of the Saône's head beyond 48 N is left out. Rivers are drawn from 400 km² of land above; on flat land only from 3,000 km².
- **Today's ground, not 218 BC's.** The lower Rhône is embanked and dammed today and its delta has grown seaward since antiquity; the coast, the lagoons and the harbour moles near Fos are the water body mask's, as they are now. The drawn river is where water would run over today's surface. Nothing on this stage says where the river's arms, islands or banks lay in 218 BC. Lagoons that the mask calls lakes (the Étang de Vaccarès, the Étang de Thau) are painted as level ground like every lake; the Étang de Berre is sea in the mask.
- **The sea** is new with this stage: the mask's sea cells, one flat colour in fresco, paler towards the shore in the painted look. No river is drawn across it.
- **No places.** No label is on the stage: the studio has no coordinates for a place yet (`data/sites/` is empty), and a label needs a fact that identifies it.

Stills: `npm run map -- stills rhone [stage|lower-rhone|to-the-alps] [--look painted]`.

## The crossing stage

`data/map/rhone-crossing.json`, built by `npm run map -- build rhone-crossing` (about 90 s): 96 by 54 km at 20 m a cell, about 43.65 to 44.13 N on the lower Rhône, for the close views of the pilot's crossing.

**Where Hannibal crossed the Rhône is not known.** No ancient writer names the place, and no book in the owner's library does (searched 7 December 2026). The owner chose that the studio reckons a stretch from Polybius's own numbers and shows it as its own reckoning (7 December 2026). The stage sits on that stretch. Every step is written on the mark it leads to (`marks` in the stage file, each with its `why`):

| Step | Rests on | What the studio chose |
|---|---|---|
| The crossing was about four days' march from the sea, where the river ran in one stream | Fact `rhone-crossing-place` (Polybius) | Nothing |
| A day's march is 80 stades | Fact `river-not-named`: ten days and 800 stades along the river, later on the march | That the rate of that later stretch holds between the sea and the crossing |
| A stade is 185 m | Fact `polybius-march-distances`: the Romans marked the road every eight stades | That those marks stood a Roman mile apart, that the mile was 1,480 m, and that his stade is the same everywhere |
| 320 stades are 59.2 km, measured up the river from the sea | `npm run map -- upriver rhone 59.2` on the Rhône stage: 4.6400 E, 43.7747 N | Today's coast and today's river. That the march is measured along the river at all: Polybius says only "from the sea" |
| "About": half a day's march either way, 51.8 to 66.6 km | Nothing | The width of the stretch. The real uncertainty is larger and unknown |
| Hanno crossed 200 stades upstream, at an island | Fact `hanno-crosses-at-an-island` (Polybius; Livy says about 25 miles) | 37 km up the drawn river from the reckoned crossing: 96.2 km from the sea, 4.8202 E, 44.0050 N. It inherits every choice above. No island is marked |

- **What would move it.** One of the library's books says the sea reached several kilometres farther north in 218 BC than today's coast; that is not a fact in the studio yet (Research). If it becomes one, the stretch moves upstream by as much. Another length of the stade or another day's march moves it by a few kilometres either way.
- **On the delta the drawn river is not the river.** Below today's fork at Arles the ground is flat and the line is where water would run over today's surface, not a course. The reckoned crossing lies above the fork, which fits "one stream" and proves nothing.
- **Marks.** A stage file may name `marks`: places no source names, with a label, a grade (`reckoned` or `chosen`) and a `why`. The build carries them onto the stage; the map's stills draw each as a dashed ring with its label, which says that it is reckoned. A film shows a mark only if a scene says so, and then with words that say it is the studio's reckoning, as the route's label does for Col Clapier. A mark is not an identification: it is not in `content/entities`, and nothing may cite it as a source.
- **Water** is computed as on the Rhône stage, at 120 m over the 35 tiles of the catchment (the water's own `tiles` and `thin` in the stage file), so the Rhône and the Durance arrive whole; the ground is at full detail from four tiles. The river's line is therefore coarse beside the ground: within about a cell of where water would run, not the banks.
- **Not built:** banks, islands, fords or the river's width in 218 BC (no data); a place for the camp or for the Volcae on the far bank (no fact places them closer than "the far bank").

Stills: `npm run map -- stills rhone-crossing [stage|crossing|hanno] [--look painted]`.

## What no fact backs

The owner's rule (7 December 2026): whatever the map shows that no fact backs is written down, as a claim with its source or as a marked choice. This is the list for the map; a new choice goes here in the pull request that makes it. Choices of one stage carry their reason in its file (`why`).

| What the map shows | Kind | Where it is marked |
|---|---|---|
| The ground's heights, the coast, lakes | Measured today (GLO-30), not 218 BC | [What is what](#what-is-what), `data/provenance.json` |
| Rivers | Derived from today's heights; coarse on flat land; from a threshold of land above that the stage chooses | [Honest ground](#honest-ground), each stage file |
| The coast and the Rhône's delta | Today's. The delta has grown since antiquity | [The Rhône stage](#the-rhône-stage) |
| Lakes, reservoirs and lagoons as level ground | Unknown, shown as unknown | [Honest ground](#honest-ground) |
| Extent, projection, cell size, thinning of each stage | Chosen | Each stage file |
| The pass and the route over it (Col Clapier) | One theory. The saddle is found in the heights; the route is a least-cost path | [Honest ground](#honest-ground), [routes](routes.md), the label on screen |
| The crossing of the Rhône and Hanno's crossing | Reckoned by the studio from Polybius's distances; no source names a place | [The crossing stage](#the-crossing-stage), `marks` |
| The ground's colours (meadow, rock, the tint by height) | Chosen. They claim nothing about what grew there | [The painted look](#the-painted-look), [style guide](style.md) |
| Woods | **Invented**, placed by noise. Open: [#145](https://github.com/ChrisKre/hannibal-studio/issues/145) | The `woods` layer, marked `invented` in the code |
| Rock strokes, paper grain, dark corners | Decoration | [The painted look](#the-painted-look) |
| The light: day, evening, golden hour, the sun in the west | Chosen mood. No fact gives an hour, except where a scene's night rests on one. Open: [#146](https://github.com/ChrisKre/hannibal-studio/issues/146) | [The painted look](#the-painted-look) |
| The sea's colour, paler towards the shore | Decoration; says nothing of depth | [The Rhône stage](#the-rhône-stage) |
| Snow, night, troops, fights, labels | Not the map's: each is a scene's claim with its fact | [content](content.md#scenes-contentscenesidjson) |
| Counters, standards, colours of the sides | Signs, chosen in the style guide. Emblems and portraits open: [#143](https://github.com/ChrisKre/hannibal-studio/issues/143) | [style guide](style.md) |

Not on the map, because nothing backs it: names of places and rivers (no coordinates in `data/sites/` yet, and a label needs a fact that identifies the place), towns and walls ([#144](https://github.com/ChrisKre/hannibal-studio/issues/144)), weather.

## The painted look

`npm run scene -- stills SCENE` and `npm run preview -- SCENE` draw a scene on the painted campaign map of the [style guide](style.md); `--look fresco` draws the old look. In PowerShell the `--` before the scene's name is lost and npm keeps options such as `--look` for itself; the commands give them back, so the same line works there too. The code is `src/web/painted.ts` (the house style: layers and how each is drawn) and `src/web/theme.ts` (the Hannibal theme: colours, suns, grades).

| Layer, bottom to top | Drawn from | Measured or invented |
|---|---|---|
| `ground` | The stage's heights, lit by the rung's sun: colour by height, rock on steep ground, form light, thrown shadows, valley shadow, rock strokes down the fall line | Measured heights. The colours claim nothing about what grew there |
| `rivers` | The stage's rivers, in four strokes | Derived from heights, as in fresco |
| `path` | The scene's route as far as the moment says: a stain in the ground and a light dashed line, under the woods | The route's own grade (one theory) |
| `woods` | Crowns in clumps below about 1,950 m, off steep ground, placed by a noise of ground coordinates | **Invented.** No data says where forest stood in 218 BC ([#145](https://github.com/ChrisKre/hannibal-studio/issues/145)); the layer is marked `invented` in the code and can be left out |
| `snow` | The scene's snow, with its fact, as in fresco | The scene's claim |
| `light` | The rung's warm grade; night and the other moods of the scene | A picture's mood; night claims only that it was night |
| `paper` | Grain and darker corners | Decoration |

- **Each layer draws on its own**: `--layer woods` gives a still of that layer alone, so a later scene can fade, move or time it.
- **The light ladder**: `--light day|evening|golden` picks a rung; without it the theme's own (evening). Night is the scene's night mood over any rung. Each rung repaints the ground under its sun, so one page shows one rung; light that moves with the script's hour is [#146](https://github.com/ChrisKre/hannibal-studio/issues/146). The sun stands in the west on every rung: thrown shadows are swept along the rows, and a morning sun comes with #146.
- **A stage without a scene** (`npm run map -- stills STAGE --look painted`) draws ground, rivers, woods, light and paper; there is no path, no snow and no near sheet.
- **Two sheets**: the whole stage at its cell size, and the route with 4 km around it at 6 m a pixel (never finer than about a third of a cell), fading in between 40 and 25 m a layout unit. Away from the route a close camera sees the coarse sheet.
- **Same input, same picture**: all noise is a hash of ground coordinates; nothing reads a clock. A test draws the same second twice and in two runs of Chrome and compares the bytes.
- **Troops and words** lie on top (`src/web/signs.ts`): the scene's marks as painted wood counters (one diagonal for the marching column, crossed diagonals for the others), the route label in Cinzel capitals, the day counter on the date scroll, captions on a sheet. `--counters wood-worn|wood-clean` picks the counter style; the theme's own is `wood-clean`. Embers, strike rings and arrows keep their fresco shapes in the theme's colours.
- **The sign sheet**: `--signs` lays every sign over a still: both counter styles with the three signs and the hero state, the standards of rank 1 and 2, the scroll, a label, a caption. The hero state and the standards are drawn here only: a scene file cannot name them yet (Scene lane, [#70](https://github.com/ChrisKre/hannibal-studio/issues/70)). Rank 3, portraits and emblems are open ([#143](https://github.com/ChrisKre/hannibal-studio/issues/143)), so the portrait place is empty and the cloth carries no emblem.
- **Typefaces** are the studio's own files with their licences: [src/web/fonts](../src/web/fonts/README.md).

## Routes

A route is a reconstruction over the measured ground, never a source. It has the grade `reconstructed` (short dashes, [evidence](evidence.md#grades-for-stops-and-routes)) and is labelled on screen.

- **Choices** in `data/map/STAGE.routes.json`: the start (a recorded input, e.g. an OpenStreetMap node in `data/provenance.json`), the end (the derived saddle), the box, the cost rules, the label.
- **Method** (`src/map/route.ts`): heights resampled to 20 m cells as for the stage; Dijkstra over eight neighbours; walking time by Tobler's hiking function, 6·exp(−3.5·|slope + 0.05|) km/h; lake cells impassable (the ground beneath is unknown), river surface cells five times as slow; ties broken by cell number. Smoothed and thinned like the rivers. At each point the side whose ground 400 m across is higher, summed over 1 km of line either way, is "the higher side" that scenes place marks by.
- **Result** in `data/map/STAGE.route.ID.json`: points with height and distance, the higher side, walking hours, hashes of choices, config, inputs and code.

**`col-clapier`** (the one theory of step 1): from the village node of Bramans in the Arc valley (OpenStreetMap node 41645019 v17; a modern village is only a start in the right valley) to the derived saddle. 14.7 km, from 1254 m to 2478 m, 4.3 hours of walking by Tobler. Tobler's rule is for a walker, not for a column with pack animals and elephants; `travel.rs`'s march costs come in step 2. **Unverified:** the line has not been compared with any mapped path over the col.
