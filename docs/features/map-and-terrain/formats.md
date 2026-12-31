# Map and terrain: the exact details

How each stage's ground is made, and what in it is measured, derived, chosen or unknown. The short version is the [front page](README.md). The numbers of a stage are in `data/map/STAGE.json` (choices) and `data/map/STAGE.build.json` (what came out).

## Commands

| Command | Does |
|---|---|
| `npm run map -- fetch [--record]` | Downloads every input listed in `data/provenance.json` into `data/cache/dem` and checks its sha256. `--record` writes the hash of a new input; a changed file is refused |
| `npm run map -- build [STAGE]` | Heights to relief, rivers and saddle in `data/cache/map/STAGE` (outside git); the record in `data/map/STAGE.build.json` and [the small map](#the-small-map) in `data/map/STAGE.ground.br` (both in git). About 40 s for the Alps stage |
| `npm run map -- route [STAGE]` | The routes chosen in `data/map/STAGE.routes.json`, each a least-cost path over the stage's heights, into `data/map/STAGE.route.ID.json` (in git). About 4 s |
| `npm run map -- upriver STAGE KM…` | The places that many kilometres up the stage's largest river, measured along the drawn line from where it reaches the sea: for reckoning a place a source gives only as a distance ([the crossing stage](#the-crossing-stage)) |
| `npm run map -- sites` | Writes `data/sites/ID.json` for each place in `data/map/sites.json` from the recorded copy of the Pleiades gazetteer's place table ([place names](#place-names)) |
| `npm run map -- stills [STAGE [SHOT…]] [--light day\|evening\|golden] [--realms YEAR]` | Draws the shots in headless Chrome (GPU off) in the block style into `renders/map/STAGE`: the Alps stage's own four, or the ones a stage names in its `shots`; `--realms 218` lays the realms of that year BC on them |

## The way through

1. **Inputs** (`src/map/provenance.ts`): GLO-30 tiles and their water body masks from the public AWS bucket, the licence PDF, the product handbook, one OpenStreetMap node. Each with URL, sha256 and licence in `data/provenance.json`.
2. **Reading** (`src/map/tiff.ts`): a small GeoTIFF reader on `node:zlib`. It gave the same bytes as the `geotiff` package (3.0.5) on three real files, and was quicker. Only what the tiles use is supported; anything else is refused by name.
3. **Projection** (`src/map/projection.ts`): transverse Mercator on WGS 84, centred on the stage. Tested against the meridian arc integrated numerically, and for conformality.
4. **Water** (`src/map/hydrology.ts`): heights resampled to a 40 m grid over the four tiles (6–8 E, 44–46 N), so each river has its whole catchment. Priority-flood fills depressions; each cell drains to its steepest lower neighbour (D8); upstream area is summed in the flood's order.
5. **Relief** (`src/map/build.ts`): heights resampled to 20 m cells over the stage, light from the north-west by Horn's slopes, stored as the old relief tiles were: light, height, flags. With `"fine": true` under `relief` the fourth byte keeps what the height's byte rounds away ([#408](https://github.com/ChrisKre/hannibal-studio/issues/408)): high up a whole byte is a step of 20 m, which shows as stripes on every slope. Only the Alps stage asks for it.
6. **Drawing** (`src/web/`): three.js draws the heights as a surface, with rivers, woods and troops, in the browser ([renderer](../renderer/README.md)).

Single-threaded, fixed order, no clock or randomness in any output. Two builds give the same hashes; two renders give the same PNG bytes (tested on invented data in `npm test`, and checked by hand on the real stage).

## The small map

`data/map/STAGE.ground.br` (`src/map/ground-pack.ts`, 40 to 220 kB) says of every cell of a stage whether it is sea, lake, river or higher than 1,500 m, with the river lines and the stage's named places. `map build` writes it, and a test compares its `from` with the sha256 of `relief.bin` in `STAGE.build.json`. With it the check of [who stands where](../scenes/formats.md#scenes-contentscenesidjson) gives the same answer on GitHub, where no stage is built. All four Hannibal stages have one.

## The map of the land

`data/map/STAGE.land.br` (`src/map/land.ts`, about 130 kB) says of every square kilometre of a series' widest map (`campaign`; Caesar's `gaul`) what land lies there, for the check of [the armies' stops](../scenes/formats.md#stops). `npm run map -- land STAGE` works it out from the built stage; a test compares its `from` with the build record. The limits are chosen, and looked at on places we know: Valence, the plain of the Po, the Vercors, the Mont Cenis.

| Land | When |
|---|---|
| `water` | Most of the square is sea or lake. Rivers are lines, not water, here |
| `high` | Most of it lies above 1,500 m |
| `steep` | The middle slope within 1.5 km is above 14 % |
| `valley` | Gentler, and within 7 km the land rises 450 m or more on two sides that face each other |
| `hills`, `plain` | Middle slope above, or up to, 2.5 % |

## What is what

| | Examples | How sure |
|---|---|---|
| **Measured** | Heights (GLO-30, a surface model: forests and buildings included), the water body mask | As good as GLO-30. Not compared with reference heights here |
| **Derived** | Rivers, the saddle, light | Follow from the heights by the rules above. Rivers are today's drainage |
| **Chosen** | Extent, projection, cell sizes, river threshold, the plain rule, light direction, lake handling | In `data/map/alps.json`, each with its reason. The owner may change any |
| **Unknown, shown as unknown** | Ground under lakes and reservoirs | Level ground at today's surface. Water only where the stage [lists the lake](#what-a-stage-may-say-of-its-own) |

## Honest ground

- **Lakes and reservoirs.** GLO-30 flattens water surfaces (handbook 5.0, p. 8), so the floor under the Lac du Mont-Cenis, a 20th-century reservoir next to Col Clapier, is unknown. Every lake of the water body mask (value 2) is level ground at its surface height unless the stage lists it as natural, and no river is drawn across it. The mask cannot tell a reservoir from a natural lake, so the stage file does: here the two lakes of Avigliana.
- **Rivers on the plain.** Where the land within 1 km varies by less than 60 m, the surface model cannot tell where water runs, and rivers there have moved since 218 BC. Only rivers with at least 250 km² above them are drawn there.
- **Rivers on the campaign map run on over gaps.** The build draws no river where the water mask holds a lake or the sea, so reservoirs and wide mouths break its lines. The picture closes a gap of at most 16 km to the nearest piece that drains more, but not through a lake that is drawn, unless the gap is under 4 km (`joinedRivers` in `src/scene/block-ground.ts`). `rivers.json` keeps the pieces.
- **The river is today's.** Close views show the real banks from the water body mask, wide views a smoothed line ([decisions](../../decisions.md), 8 Dec 2026). Both are today's Rhône, dammed and straightened; no fact in the library says how it looked in 218 BC. Ideas nobody has decided: water that moves, light on the water, sand and gravel banks.
- **No names.** No river or place is named on the map. Polybius names no river here.
- **No weather.** The map paints no snow, ice or sky. Glaciers in the heights are only height and light. Snow in a scene is a claim with its fact, painted by the scene ([content](../scenes/formats.md#scenes-contentscenesidjson)), not by the map.
- **Modern things.** The surface model holds today's buildings and forests. At the scale of the whole stage they read as texture; close to Turin they may show.
- **The pass.** The saddle is found in the heights, not taken from a list: the saddle nearest the search start (OpenStreetMap's Col Clapier) whose two sides both fall at least 50 m within 3 km. The route over it is one theory (decisions, 5 Dec 2026).

## The Rhône stage

`data/map/rhone.json`, built by `npm run map -- build rhone` (about 90 s): 371 by 209 km at 80 m a cell, from the sea and the mouths of the Rhône (about 43.2 N) to north of the Isère's mouth (about 45.1 N), and from about 2.5 E to 7.1 E, where it overlaps the Alps stage. It is the ground for the Rhône half of the Alps video ([#32](https://github.com/ChrisKre/hannibal-studio/issues/32)).

- **Why so wide.** The facts place the crossing only as "about four days' march from the sea" where the river runs in one stream, Hanno's crossing 200 stades upstream at an island, and the Island four days' march above the crossing. No fact identifies any of them with a place, so the stage holds the whole stretch and marks none. A view is sharp down to about 80 m a layout unit, a picture some 100 km wide. A close view of the crossing has a stage of its own, at a place the studio reckoned: [the crossing stage](#the-crossing-stage).
- **Thinned tiles.** The stage reads 35 tiles (2–9 E, 43–48 N). Each 3 by 3 block of GLO-30 pixels becomes its mean height (`thin` in the stage file), about 90 m: enough for 80 m cells, and the tiles need not all be held at full detail. The water value of a block is that of its middle pixel.
- **Water on the whole catchment.** Rivers are computed at 120 m over all 35 tiles, so the Rhône arrives with the Saône, Lake Geneva's outflow, the Isère and the Durance: 95,694 km² at the sea in this build. About 15 km of the Saône's head beyond 48 N is left out. Rivers are drawn from 400 km² of land above; on flat land only from 3,000 km².
- **Today's ground, not 218 BC's.** The lower Rhône is embanked and dammed today and its delta has grown seaward since antiquity; the coast, the lagoons and the harbour moles near Fos are the water body mask's, as they are now. The drawn river is where water would run over today's surface. Nothing on this stage says where the river's arms, islands or banks lay in 218 BC. Lagoons that the mask calls lakes (the Étang de Vaccarès, the Étang de Thau) are water from 1 km² on; the Étang de Berre is sea in the mask.
- **The sea** is new with this stage: the mask's sea cells, paler towards the shore. No river is drawn across it.
- **No places.** No label is on this stage. Names are on the campaign stage so far ([place names](#place-names)).

Stills: `npm run map -- stills rhone [stage|lower-rhone|to-the-alps]`.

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

Stills: `npm run map -- stills rhone-crossing [stage|crossing|hanno]`.

## The campaign stage

`data/map/campaign.json`, built by `npm run map -- build campaign` (about 7 minutes): 2,400 by 1,350 km at 500 m a cell, the western Mediterranean from Portugal's coast to Tarentum and from Carthage's country to the Alps. It is the ground for the whole march and the whole war ([#32](https://github.com/ChrisKre/hannibal-studio/issues/32)).

- **How close.** A view is sharp down to about 500 m a layout unit, a picture some 640 km wide. Closer than that the camera belongs on the Rhône stage (80 m, pictures from about 100 km) or a close stage (20 m, from about 25 km). The three share nothing but the data: a zoom from one into the next is a cut or a blend between two pictures, which a scene has to ask for.
- **Heights.** The same GLO-30 tiles as every stage, 318 of them (34 to 47 N, 12 W to 19 E), each 15 by 15 block of pixels as its mean height, about 450 m. The dataset holds no tile where there is only sea: the stage file lists those 130 one-degree squares under `sea` (each answered "not found" on 7 December 2026), and the build reads them as sea at height 0, as the dataset's own readme says to.
- **Projection.** Transverse Mercator like the other stages, so shapes are true; over 2,400 km it stretches towards the east and west edges. With a scale of 0.992 on the middle meridian (4 E) distances are 0.8 % short in the middle and about 1 % long at the edges. A distance measured on this stage is good to about 1 %.
- **Rivers** are computed at 1 km on the stage itself and drawn from 8,000 km² of land above: the great rivers only. The line is where water would run over the thinned surface of today, good to a few kilometres on flat land, and no more the river of 218 BC than on the other stages. A river that rises outside the stage is drawn with only the land on the stage above it.
- **Today's coast.** The sea is the water body mask's of today: harbours, moles, the grown deltas of the Rhône, the Ebro and the Po, and the silted bays (at Carthage and at the Tiber's mouth, for example) are as they are now. Natural lakes from about 10 km² and lagoons from about 8 km² are water, by the list in the stage file. Water that is gone today (the Fucine Lake, the lagoon of New Carthage) is not in the data: a picture that needs it has to draw it.
- **Woods are invented here too**, by the same rule as everywhere (below a height, off steep ground, by noise). At this scale they cover whole countries and read as a statement about the land, which they are not ([#145](https://github.com/ChrisKre/hannibal-studio/issues/145)).
- **Not on it:** borders, territories, roads, routes of the march, names of rivers, mountains, peoples or regions. Each needs data or facts the studio does not have yet.

Stills: `npm run map -- stills campaign [stage|march|italy]`.

## What a stage may say of its own

Fields of `data/map/STAGE.json`. Hannibal's stages use `lakes` (each with its reason in `lakesWhy`), and `campaign` also `drawn.lakes`; the others so far only [Caesar's maps](../../../series/caesar/knowledge/map.md).

| Field | What it does |
|---|---|
| `lakes`: `[{ name, lon, lat }]` | Only these lakes are water; every other lake or reservoir of the mask becomes level ground. A point that hits no lake is refused. Without the list the mask's lakes keep their flag, and a campaign map draws every one as water at the sea's height |
| `drawn.lakes` | On a campaign map the lakes lie at their own height, a little under their shore |
| `drawn.rivers` | How many times larger than they are the rivers count when a campaign map draws them. The drawing shows a river from 7,300 km² of land above it on near pictures and from 20,000 on the widest; `3` divides both by three. Where a river runs never changes |
| `drawn.heights` | How high the land is raised, as a share of what it is otherwise. On a campaign map snow stays on the same mountains. Close ground (cells up to 100 m) is raised three times life, so `0.53` is 1.6 times; it then also gets the rock and light of the high mountains |
| `drawn.woods`: `{ size, from }` | The invented woods: km from one clump to the next (80 otherwise), and how high the noise must stand for one (0.52 otherwise; more is less wood). They keep off the rivers |
| `drawn.open`: `[{ x, y, r }]` | Close ground only: open country, without the invented woods and groves, about `r` metres round each place (stage metres), with an uneven edge. For a field where the lines must be seen |

**North of 50 N** the dataset's pixels are 1.5 arc seconds wide and 1 high. A stage that reaches there needs `thin` as a multiple of three, so that a block of pixels stays square.

## Place names

A stage file may name `places`: each a site in `data/sites/` and the film's word for it, and the entity in `content/entities/` the name stands for.

- **Where a place in a film is comes from a gazetteer, never from the studio.** (The map over time also uses spots the studio chose, each with its reason and named as a guess: `data/map/spots.json`, `{ label, at: [lon, lat], why }` by the place's entity. A place with a site cannot have one, and no film draws them.) `data/map/sites.json` lists the places and their ids in the [Pleiades](https://pleiades.stoa.org) gazetteer of ancient places (CC BY 3.0); `npm run map -- sites` writes each site file from the recorded, hashed copy of Pleiades' place table (`data/provenance.json`, pinned to one commit of its published dataset). A site file carries Pleiades' own word on how precise its point is: `rough` for Rome, Tarentum and Syracuse, where the point stands for a whole city.
- **That an ancient name belongs to that spot is a claim** ([content](../facts-and-library/formats.md#entities-contententitiesidjson)). A name is `certain` only where the entity is identified with that very site as certain, by a fact with its passage. Until then it is `gazetteer`: Pleiades says so, the studio has no fact. The build works the grade out and writes it onto the stage and into the build record.
- **On the map's stills** a `certain` name has a filled dot, a `gazetteer` name a ring, with a line that says what the ring means, and the stills carry Pleiades' credit. In a film a name appears only if a scene says so.
- **Today all nine names are `gazetteer`**: New Carthage, Saguntum, Massalia, Rome, Capua, Cannae, Tarentum, Syracuse, Carthage. No entity has an identification yet; writing them is Research's ([#165](https://github.com/ChrisKre/hannibal-studio/issues/165)). When one is merged, the next build draws that name firmly; nothing in the map changes by hand.
- **32 more places for the campaign map** ([#466](https://github.com/ChrisKre/hannibal-studio/issues/466)) have a site file since 26 December 2026; all but Ilerda stand on the campaign map as [small towns](../campaign-map/README.md#small-towns) since 28 December. Which of them may be shown, and since when: [below](#roads-ports-and-towns-of-218-bc). Pleiades files a place under its best-known name, often a later one (`Col. Narbo Martius`, `Cirta/Constantina`): the film uses the entity's name, not the site's.
- **Left out on purpose:** places whose spot scholars dispute or the library has not settled (the battlefields of Zama, Baecula and Ilipa, the Trebia's field, Lake Trasimene's shore of 217 BC), and Massalia has no entity of its own yet.

## What no fact backs

The owner's rule (7 December 2026): whatever the map shows that no fact backs is written down, as a claim with its source or as a marked choice. This is the list for the map; a new choice goes here in the pull request that makes it. Choices of one stage carry their reason in its file (`why`).

| What the map shows | Kind | Where it is marked |
|---|---|---|
| The ground's heights, the coast, lakes | Measured today (GLO-30), not 218 BC | [What is what](#what-is-what), `data/provenance.json` |
| Rivers | Derived from today's heights; coarse on flat land; from a threshold of land above that the stage chooses | [Honest ground](#honest-ground), each stage file |
| Realms: the colour of an area | A claim: the facts of its beginning and of the events that change it. Ebusus has none yet | `begins` in `data/map/realms/hannibal.json`, `changes` in `content/events/` |
| Realms: the shape of an area | **A reading**: no ancient writer draws a border. Areas are outlines of shared border lines (`data/map/borders.json`): rivers, ridges and lines of our own, each with its `why`; the sea closes them and today's coast cuts them | `why` of each line and area |
| Realms: how sure an edge is | Chosen per stretch of border (`edge`): firm (a closed row of border blocks) only where a fact names the line (the Ebro treaty); a reading has gaps, a dispute wide gaps | `edge` of each piece in `data/map/realms/hannibal.json` |
| Realms: borders along rivers | Snapped to **today's** drawn river of the stage, so border and river agree; where the stage draws no river (small or dammed stretches) the line runs straight between its guide points | `follows: "river"` in `data/map/borders.json` |
| The land of a closer campaign view (`land`, a trial): the wood along rivers, where a track runs, the plan, size and tents of a camp, a village, its houses and fields | Invented | `assume` of `land` and of each track, village and wood; the sizes in `land` of `data/block-style.json` |
| Small towns: that they stood there, and who held them | The town: its row in [Roads, ports and towns](#roads-ports-and-towns-of-218-bc) or the event that names it. The holder: only where a fact says so, else plain earth. Each stands from the beginning of the story, also where the fact that names it is later | `towns` in `data/map/realms/hannibal.json` |
| Small towns: number, place and shape of the houses, the coloured soil | **Invented** | `townParts` in `src/scene/block-map.ts` |
| Realms: town lands (the Po colonies, Massalia) | **Invented** size: a round of 15 or 25 km stands for a town's land | `round` in `data/map/realms/hannibal.json` |
| The lands that went over to Hannibal after Cannae (Capua's land, Samnium with the Hirpini, Lucania, Bruttium), and the two Numidian kingdoms | **A reading**: Livy (22.61) names peoples and no borders; Hoyos says only which kingdom lay east and which west. Towns inside that stayed with Rome are not shown | `why` of each area in `data/map/realms/hannibal.json` |
| Realm borders of blocks, their number and height | Decoration of the block style | [renderer](../renderer/README.md#the-campaign-map) |
| The river's banks in close views | **Today's** river from the water body mask: dammed and straightened since antiquity; in 218 BC the lower Rhône was likely wider and braided in places, and no fact says how it looked at the crossing | [The crossing stage](#the-crossing-stage) |
| The coast and the Rhône's delta | Today's. The delta has grown since antiquity | [The Rhône stage](#the-rhône-stage) |
| Reservoirs and all lakes not listed as level ground | Unknown, shown as unknown | [Honest ground](#honest-ground) |
| Which lakes and lagoons are water, and their shores | Chosen: natural ones, with **today's** shores (Lake Trasimene's of 217 BC is disputed); those under the Jura were moved in the 19th century | `lakes` in the stage file |
| How large rivers, how high land and how dense woods are drawn on a stage of its own | Chosen by eye | `drawn` in the stage file, with its `why` |
| Extent, projection, cell size, thinning of each stage | Chosen | Each stage file |
| The pass and the route over it (Col Clapier) | One theory. The saddle is found in the heights; the route is a least-cost path | [Honest ground](#honest-ground), [routes](../../routes.md), the label on screen |
| Names of places and their spots | The spot is the Pleiades gazetteer's (CC BY 3.0). That the name belongs there is Pleiades' word until a fact identifies the place: `gazetteer` against `certain` | [Place names](#place-names), the ring on the stills, each site file |
| The campaign stage's sea where the dataset has no tile | Taken as sea at height 0, as the dataset's readme says | [The campaign stage](#the-campaign-stage), `sea` in the stage file |
| The crossing of the Rhône and Hanno's crossing | Reckoned by the studio from Polybius's distances; no source names a place | [The crossing stage](#the-crossing-stage), `marks` |
| The ground's colours (meadow, rock, the tint by height) | Chosen. They claim nothing about what grew there | [Style guide](../../style.md), `data/block-style.json` |
| Cities: hill, walls, houses, temples, harbour, the posts of a siege | **Invented.** The city stands far larger than life, so its middle may lie inland of its true spot | `data/city-plans.json`, `src/kits/cities/index.ts` |
| Fields and roads close around a city | **Invented**, scattered by each city's number. The roads are no known roads | [campaign map](../campaign-map/README.md#cities) |
| Woods and groves, and where a stage keeps them away (`drawn.open`) | **Invented**, placed by noise. Open: [#145](https://github.com/ChrisKre/hannibal-studio/issues/145) | [renderer](../renderer/README.md#what-no-fact-backs) |
| Ink edges, the grain of rock and grass, leaves, dark hollows, heights raised | Decoration; the heights are raised so that hills read ([style guide](../../style.md)) | [renderer](../renderer/README.md#what-no-fact-backs) |
| The light: day, evening, golden hour, the sun in the west | Chosen mood. No fact gives an hour, except where a scene's night rests on one. Open: [#146](https://github.com/ChrisKre/hannibal-studio/issues/146) | `light` in `data/block-style.json` |
| The sea's colour, paler towards the shore | Decoration; says nothing of depth | [The Rhône stage](#the-rhône-stage) |
| Snow, night, troops, fights, labels | Not the map's: each is a scene's claim with its fact | [content](../scenes/formats.md#scenes-contentscenesidjson) |
| Units, counters, standards, colours of the sides | Signs, chosen in the style guide. The number and the unevenness of blocks, and Hannibal's guard and face, are invented. Emblems, and how portraits are drawn, are open: [#143](https://github.com/ChrisKre/hannibal-studio/issues/143) | [style guide](../../style.md) |
| The campaign map's roads, ports, mine (block style, [#463](https://github.com/ChrisKre/hannibal-studio/issues/463), not drawn by the studio yet) | Partly backed. What is backed, open or **invented**, one by one | [Roads, ports and towns of 218 BC](#roads-ports-and-towns-of-218-bc) |
| Camps close up: plan, size, number of tents, which tents burn; the wind that carries smoke east | **Invented** in every camp; that a camp stood there needs its fact | [Style guide](../../style.md#ink-plus-depth) |
| Villages, fields, ships and camps on the campaign map | **Invented** in place and number; a fleet or camp only counts as backed where a scene names its fact | The same section |

Not on the map, because nothing backs it: names of rivers, mountains, peoples and regions, borders and territories, places whose spot is disputed, towns and walls ([#144](https://github.com/ChrisKre/hannibal-studio/issues/144)), weather.

## Roads, ports and towns of 218 BC

What Research found for the campaign map in the block style ([#466](https://github.com/ChrisKre/hannibal-studio/issues/466), 26 December 2026). It covers the roads and towns of the prototype. "Nothing found" means: not in the library's Livy, Polybius, Strabo (Greek; books 3 to 5 in English only 4.6) or in the two readable modern books. It does not mean the thing did not exist.

**Roads**

| Road | For 218 BC | Rests on |
|---|---|---|
| Via Appia, Rome to Capua | **Show it as a road** | `goldsworthy-appia-rome-to-capua` (begun 312); Livy has it in use in 217 (`livy-minucius-guards-tarracina`) |
| Via Appia, Capua to Brundisium | **Open.** Leave it out, or draw a track marked invented | `appia-beyond-capua-open`: Strabo knows it paved to Brundisium, in his own time |
| Via Flaminia, Rome to Ariminum | **Show it as a road** | `goldsworthy-flaminia-rome-to-ariminum` (Flaminius, censor of 220); Livy has Fabius on it in 217 (`livy-consul-comes-without-lictors`). Rival: `strabo-flaminia-with-lepidus` gives it to a consul Flaminius, colleague of Lepidus |
| Via Aurelia, Rome to Pisa | **Drop the name and the paving**: nothing found | An army did march from Pisa towards Rome by Telamon in 225 (`atilius-marches-from-pisa`): a plain track is a reading. The paved road through Pisa is Scaurus's in Strabo (`strabo-scaurus-road-through-pisa`) |
| New Carthage to the Ebro, Emporion and the Rhône | **Show a track, not a paved road** | `polybius-march-distances`: the stages of the march. The Romans had measured and marked it by the time Polybius wrote. The exact line is ours |
| Gades to New Carthage | **Show a track along the coast** by Malaca and Abdera, not the prototype's inland line | `hoyos-coast-road-past-malaca`. Inland by Castulo: `strabo-spanish-road-moved`, an older line of unknown date |
| Massalia to Italy along the coast | **No road** | `strabo-ligurian-coast-road-barred` |
| Tracks in Africa, Sicily, the Po valley, inner Spain, up the Rhône, to Aquitaine and to the Taurini | **Invented**: not researched one by one. Leave out, or mark | A march with its own facts draws its own trail |

**Towns and ports.** The year is the earliest one for which a fact names the place; earlier than that the map claims more than the facts do.

| Place | Rests on |
|---|---|
| Spain: Gades, Malaca (ports) | `hoyos-ports-of-punic-spain` |
| Emporion, Tarraco (218) | `gnaeus-lands-at-emporion` |
| Ebusus (217) | `livy-ebusus-town-holds-out` |
| Castulo | `livy-castulo-strong-town` |
| Toletum | `hoyos-toletum-of-the-carpetani`: one modern book |
| Ilerda | **Two names** for the chief town of the Ilergetes: Hoyos has Ilerda, Livy Atanagrum (`livy-atanagrum-of-the-ilergetes`). Show the spot without a name, or say it |
| Hermandica (220) | `livy-hermandica-and-arbocala`. Where it lay has no fact yet, so it has no site; Hoyos c7.2 takes it for Salamanca |
| Gaul: Narbo | `strabo-narbo-with-massalia`: a leading city in Polybius's day. Pleiades' point is the later Roman colony |
| Genua (218) | `livy-scipio-to-genua` |
| Mediolanum (222) | `polybius-mediolanum-taken` |
| Town of the Taurini (218) | `taurini-town-taken`; no writer names it, so no "Taurini" as a town's name |
| Placentia, Cremona | `colonies-placentia-cremona`: **not before 218** |
| Ariminum (220), Pisa (225), Arretium (217), Narnia (217), Cosa with its harbour (217) | `goldsworthy-flaminia-rome-to-ariminum`, `atilius-marches-from-pisa`, `livy-hannibal-provokes-flaminius`, `servilius-sent-to-rome`, `livy-supply-ships-taken-off-cosa` |
| Luceria, Beneventum, Venusia (217) | `daunia-laid-waste`, `livy-beneventum-and-telesia`, `romans-two-days-behind`; colonies in 209: `livy-eighteen-loyal-colonies` |
| Brundisium, port (229) | `postumius-crosses-from-brundisium` |
| Neapolis, port | `polybius-ports-near-capua` |
| Regium (about 215), Messana and Lilybaeum, ports (218), Panormus, port (about 213) | `livy-regium-tried-in-vain`, `livy-messana-and-lilybaeum-ports`, `livy-legion-lands-at-panormus` |
| Carales (215) | `livy-caralis-ships-hauled-up` |
| Utica, Hippo Acra (about 238) | `utica-and-hippo-reduced` |
| Cirta, Siga | `hoyos-towns-of-syphax`: for the last years of the war |

**Dropped or marked invented**

- **Vienna, Nemausus, Tolosa:** only Strabo names them, for later times (4.1). No fact for 218.
- **Aleria:** nothing found.
- **Hippo Regius:** the prototype's "Hippo". Livy 29.3 names it for a raid late in the war; Hippo Acra, the other Hippo, has the fact and the site.
- **Fanum, Arausio, Dianium, Dertosa** are bends in the prototype's roads, not places to show.

**The silver mine near New Carthage:** show it. `hoyos-new-carthage-silver` puts silver in the hills east of the city. The great numbers (40,000 workers) are for Roman times (`strabo-mines-of-new-carthage`), so never for Hannibal's. Its exact spot and look are invented.

## Routes

A route is a reconstruction over the measured ground, never a source. It has the grade `reconstructed` (short dashes, [evidence](../../evidence.md#grades-for-stops-and-routes)) and is labelled on screen.

- **Choices** in `data/map/STAGE.routes.json`: the start (a recorded input, e.g. an OpenStreetMap node in `data/provenance.json`), the end (the derived saddle), the box, the cost rules, the label.
- **Method** (`src/map/route.ts`): heights resampled to 20 m cells as for the stage; Dijkstra over eight neighbours; walking time by Tobler's hiking function, 6·exp(−3.5·|slope + 0.05|) km/h; lake cells impassable (the ground beneath is unknown), river surface cells five times as slow; ties broken by cell number. Smoothed and thinned like the rivers. At each point the side whose ground 400 m across is higher, summed over 1 km of line either way, is "the higher side" that scenes place marks by.
- **Result** in `data/map/STAGE.route.ID.json`: points with height and distance, the higher side, walking hours, hashes of choices, config, inputs and code.

**`col-clapier`** (the one theory of step 1): from the village node of Bramans in the Arc valley (OpenStreetMap node 41645019 v17; a modern village is only a start in the right valley) to the derived saddle. 14.7 km, from 1254 m to 2478 m, 4.3 hours of walking by Tobler. Tobler's rule is for a walker, not for a column with pack animals and elephants; `travel.rs`'s march costs come in step 2. **Unverified:** the line has not been compared with any mapped path over the col.
