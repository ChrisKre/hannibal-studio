# The map

How a stage's ground is made, and what in it is measured, derived, chosen or unknown. The numbers of the Alps stage are in `data/map/alps.json` (choices) and `data/map/alps.build.json` (what came out).

The look the videos are designed in is the [block style](style.md#the-block-style) (decided 26 December 2026, [decisions](decisions.md)), drawn so far for the Rhône scenes and the campaign map, in the editor, stills and films ([block-drawing](block-drawing.md)). For everything else the code draws the painted campaign map (the film's look from 7 to 26 December), and this page describes it: a scene's stills draw it with `--look painted` ([below](#the-painted-look)), and `--look fresco` draws the old look. The map's own stills (`npm run map -- stills`) stay fresco with the owner's notes unless told `--look painted`. Its rules: [painted-look](painted-look.md); the open questions about effects: [effects](design/effects.md). Open questions about the river's look and textures from the owner: [rivers-and-textures](design/rivers-and-textures.md). Finer heights: [ground-data](design/ground-data.md) (open). Realms coloured over time: [realms-over-time](design/realms-over-time.md) (open); drawn in the Gilded look on the campaign stage, which has a theme of its own (`theme.stages.campaign`, picked with `themeFor`): [painted-look](painted-look.md#realms-on-the-campaign-map).

## Commands

| Command | Does |
|---|---|
| `npm run map -- fetch [--record]` | Downloads every input listed in `data/provenance.json` into `data/cache/dem` and checks its sha256. `--record` writes the hash of a new input; a changed file is refused |
| `npm run map -- build [STAGE]` | Heights to relief, rivers and saddle in `data/cache/map/STAGE` (outside git); the record in `data/map/STAGE.build.json`. About 40 s for the Alps stage |
| `npm run map -- route [STAGE]` | The routes chosen in `data/map/STAGE.routes.json`, each a least-cost path over the stage's heights, into `data/map/STAGE.route.ID.json` (in git). About 4 s |
| `npm run map -- upriver STAGE KM…` | The places that many kilometres up the stage's largest river, measured along the drawn line from where it reaches the sea: for reckoning a place a source gives only as a distance ([the crossing stage](#the-crossing-stage)) |
| `npm run map -- sites` | Writes `data/sites/ID.json` for each place in `data/map/sites.json` from the recorded copy of the Pleiades gazetteer's place table ([place names](#place-names)) |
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
- **No places.** No label is on this stage. Names are on the campaign stage so far ([place names](#place-names)).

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

## The campaign stage

`data/map/campaign.json`, built by `npm run map -- build campaign` (about 7 minutes): 2,400 by 1,350 km at 500 m a cell, the western Mediterranean from Portugal's coast to Tarentum and from Carthage's country to the Alps. It is the ground for the whole march and the whole war ([#32](https://github.com/ChrisKre/hannibal-studio/issues/32)).

- **How close.** A view is sharp down to about 500 m a layout unit, a picture some 640 km wide. Closer than that the camera belongs on the Rhône stage (80 m, pictures from about 100 km) or a close stage (20 m, from about 25 km). The three share nothing but the data: a zoom from one into the next is a cut or a blend between two pictures, which a scene has to ask for.
- **Heights.** The same GLO-30 tiles as every stage, 318 of them (34 to 47 N, 12 W to 19 E), each 15 by 15 block of pixels as its mean height, about 450 m. The dataset holds no tile where there is only sea: the stage file lists those 130 one-degree squares under `sea` (each answered "not found" on 7 December 2026), and the build reads them as sea at height 0, as the dataset's own readme says to.
- **Projection.** Transverse Mercator like the other stages, so shapes are true; over 2,400 km it stretches towards the east and west edges. With a scale of 0.992 on the middle meridian (4 E) distances are 0.8 % short in the middle and about 1 % long at the edges. A distance measured on this stage is good to about 1 %.
- **Rivers** are computed at 1 km on the stage itself and drawn from 8,000 km² of land above: the great rivers only. The line is where water would run over the thinned surface of today, good to a few kilometres on flat land, and no more the river of 218 BC than on the other stages. A river that rises outside the stage is drawn with only the land on the stage above it.
- **Today's coast.** The sea is the water body mask's of today: harbours, moles, the grown deltas of the Rhône, the Ebro and the Po, and the silted bays (at Carthage and at the Tiber's mouth, for example) are as they are now. Lakes and lagoons are level ground, as everywhere.
- **Woods are invented here too**, by the same rule as everywhere (below a height, off steep ground, by noise). At this scale they cover whole countries and read as a statement about the land, which they are not ([#145](https://github.com/ChrisKre/hannibal-studio/issues/145)). `--layer` and the fresco look draw the stage without them.
- **Not on it:** borders, territories, roads, routes of the march, names of rivers, mountains, peoples or regions. Each needs data or facts the studio does not have yet.

Stills: `npm run map -- stills campaign [stage|march|italy] [--look painted]`.

## Place names

A stage file may name `places`: each a site in `data/sites/` and the film's word for it, and the entity in `content/entities/` the name stands for.

- **Where a place is comes from a gazetteer, never from the studio.** `data/map/sites.json` lists the places and their ids in the [Pleiades](https://pleiades.stoa.org) gazetteer of ancient places (CC BY 3.0); `npm run map -- sites` writes each site file from the recorded, hashed copy of Pleiades' place table (`data/provenance.json`, pinned to one commit of its published dataset). A site file carries Pleiades' own word on how precise its point is: `rough` for Rome, Tarentum and Syracuse, where the point stands for a whole city.
- **That an ancient name belongs to that spot is a claim** ([content](content.md#entities-contententitiesidjson)). A name is `certain` only where the entity is identified with that very site as certain, by a fact with its passage. Until then it is `gazetteer`: Pleiades says so, the studio has no fact. The build works the grade out and writes it onto the stage and into the build record.
- **On the map's stills** a `certain` name has a filled dot, a `gazetteer` name a ring, with a line that says what the ring means, and the stills carry Pleiades' credit. In a film a name appears only if a scene says so.
- **Today all nine names are `gazetteer`**: New Carthage, Saguntum, Massalia, Rome, Capua, Cannae, Tarentum, Syracuse, Carthage. No entity has an identification yet; writing them is Research's ([#165](https://github.com/ChrisKre/hannibal-studio/issues/165)). When one is merged, the next build draws that name firmly; nothing in the map changes by hand.
- **32 more places for the campaign map** ([#466](https://github.com/ChrisKre/hannibal-studio/issues/466)) have a site file since 26 December 2026; no stage names them yet. Which of them may be shown, and since when: [below](#roads-ports-and-towns-of-218-bc). Pleiades files a place under its best-known name, often a later one (`Col. Narbo Martius`, `Cirta/Constantina`): the film uses the entity's name, not the site's.
- **Left out on purpose:** places whose spot scholars dispute or the library has not settled (the battlefields of Zama, Baecula and Ilipa, the Trebia's field, Lake Trasimene's shore of 217 BC), and Massalia has no entity of its own yet.

## What no fact backs

The owner's rule (7 December 2026): whatever the map shows that no fact backs is written down, as a claim with its source or as a marked choice. This is the list for the map; a new choice goes here in the pull request that makes it. Choices of one stage carry their reason in its file (`why`).

| What the map shows | Kind | Where it is marked |
|---|---|---|
| The ground's heights, the coast, lakes | Measured today (GLO-30), not 218 BC | [What is what](#what-is-what), `data/provenance.json` |
| Rivers | Derived from today's heights; coarse on flat land; from a threshold of land above that the stage chooses | [Honest ground](#honest-ground), each stage file |
| Realms: the colour of an area | A claim: the area's facts (who held it, from when to when). Ebusus has none yet | `facts` in `data/map/realms/hannibal.json` |
| Realms: the shape of an area | **A reading**: no ancient writer draws a border. Areas are outlines of shared border lines (`data/map/borders.json`): rivers, ridges and lines of our own, each with its `why`; the sea closes them and today's coast cuts them | `why` of each line and area |
| Realms: how sure an edge is | Chosen per stretch of border (`edge`): firm (solid gold) only where a fact names the line (the Ebro treaty); a reading is dashed and fades 8 km, a dispute dotted and fades 24 km | `edge` of each piece in `data/map/realms/hannibal.json` |
| Realms: borders along rivers | Snapped to **today's** drawn river of the stage, so border and river agree; where the stage draws no river (small or dammed stretches) the line runs straight between its guide points | `follows: "river"` in `data/map/borders.json` |
| Realms: town lands (the Po colonies, Massalia) | **Invented** size: a round of 15 or 25 km stands for a town's land | `round` in `data/map/realms/hannibal.json` |
| Realms: gold names (ROMA, KARTHAGO, HISPANIA PUNICA) | Chosen labels in Latin for a realm, not a quoted name; place and angle chosen | `names` in `data/map/realms/hannibal.json` |
| Realm plates' shadow, gold rim, band; the campaign stage's dry south, crisp relief and dark coast line | Decoration of the Gilded look | [The painted look](#the-painted-look), `stages.campaign` and `realms` in `src/web/theme.ts` |
| The river's banks in close views | **Today's** river from the water body mask: dammed and straightened since antiquity; in 218 BC the lower Rhône was likely wider and braided in places, and no fact says how it looked at the crossing. Water joined to a drawn river counts, so a canal joined to it may show | [The painted look](#the-painted-look), `src/web/painted.ts` |
| The coast and the Rhône's delta | Today's. The delta has grown since antiquity | [The Rhône stage](#the-rhône-stage) |
| Lakes, reservoirs and lagoons as level ground | Unknown, shown as unknown | [Honest ground](#honest-ground) |
| Extent, projection, cell size, thinning of each stage | Chosen | Each stage file |
| The pass and the route over it (Col Clapier) | One theory. The saddle is found in the heights; the route is a least-cost path | [Honest ground](#honest-ground), [routes](routes.md), the label on screen |
| Names of places and their spots | The spot is the Pleiades gazetteer's (CC BY 3.0). That the name belongs there is Pleiades' word until a fact identifies the place: `gazetteer` against `certain` | [Place names](#place-names), the ring on the stills, each site file |
| The campaign stage's sea where the dataset has no tile | Taken as sea at height 0, as the dataset's readme says | [The campaign stage](#the-campaign-stage), `sea` in the stage file |
| The crossing of the Rhône and Hanno's crossing | Reckoned by the studio from Polybius's distances; no source names a place | [The crossing stage](#the-crossing-stage), `marks` |
| The ground's colours (meadow, rock, the tint by height) | Chosen. They claim nothing about what grew there | [The painted look](#the-painted-look), [style guide](style.md) |
| Woods | **Invented**, placed by noise. Open: [#145](https://github.com/ChrisKre/hannibal-studio/issues/145) | The `woods` layer, marked `invented` in the code |
| Hatched land: patches, hatching, mottle, tufts, dirt tracks, the woods' floor (pictures up to 100 km) | **Invented** decoration, placed by noise on level ground below about 700 m, off water and woods. It says nothing about fields, crops or roads in 218 BC ([#236](https://github.com/ChrisKre/hannibal-studio/issues/236)) | The `land` layer, marked `invented` in the code; [style](painted-look.md#hatched-land) |
| Rock strokes, paper grain, dark corners | Decoration | [The painted look](#the-painted-look) |
| The light: day, evening, golden hour, the sun in the west | Chosen mood. No fact gives an hour, except where a scene's night rests on one. Open: [#146](https://github.com/ChrisKre/hannibal-studio/issues/146) | [The painted look](#the-painted-look) |
| The sea's colour, paler towards the shore | Decoration; says nothing of depth | [The Rhône stage](#the-rhône-stage) |
| Snow, night, troops, fights, labels | Not the map's: each is a scene's claim with its fact | [content](content.md#scenes-contentscenesidjson) |
| Units, counters, standards, colours of the sides | Signs, chosen in the style guide. The number and the unevenness of blocks, and Hannibal's guard, are invented. Emblems and portraits open: [#143](https://github.com/ChrisKre/hannibal-studio/issues/143) | [style guide](style.md) |
| The campaign map's roads, ports, towns, mine (block style, [#463](https://github.com/ChrisKre/hannibal-studio/issues/463), not built) | Partly backed. What is backed, open or **invented**, one by one | [Roads, ports and towns of 218 BC](#roads-ports-and-towns-of-218-bc) |
| Camps close up: plan, size, number of tents, which tents burn | **Invented** in every camp; that a camp stood there needs its fact | [Style guide](style.md#ink-plus-depth) |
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

## The painted look

What the code draws today. The [block style](style.md#the-block-style) replaces it once its renderer exists; the measured heights, water and routes below it stay the input. What the new ground needs: heights in 16 bits, finer cells close up and trees with a height of their own ([ground-data](design/ground-data.md), [block-renderer-trial](design/block-renderer-trial.md)).

`npm run scene -- stills SCENE --look painted` and `npm run preview -- SCENE --look painted` draw a scene in the [painted look](painted-look.md); `--look fresco` draws the old look. In PowerShell the `--` before the scene's name is lost and npm keeps options such as `--look` for itself; the commands give them back, so the same line works there too. The code is `src/web/painted.ts` (the house style: layers and how each is drawn) and `src/web/theme.ts` (the Hannibal theme: colours, suns, grades).

| Layer, bottom to top | Drawn from | Measured or invented |
|---|---|---|
| `ground` | The stage's heights, lit by the rung's sun: colour by height, rock on steep ground, form light, thrown shadows, valley shadow, rock strokes down the fall line | Measured heights. The colours claim nothing about what grew there |
| `land` | Pictures up to about 100 km: patches of differing tint, each hatched in its own direction, meadow mottle, tufts, dirt tracks, the woods' dark floor, and finer woods that replace the wide ones while it is in ([style](painted-look.md#hatched-land), [#236](https://github.com/ChrisKre/hannibal-studio/issues/236)). Each pixel is a function of the stage's heights and flags (`src/web/land.ts`, `landPixel`); painted in tiles of 512 pixels at 2 to 64 m a pixel by the picture's scale, on first use, and kept; the two nearest levels crossfaded. The same land at every width up to 100 km pictures: hatching and patches keep their size on screen; the fine woods give way to the wide ones between 25 and 40 km; the land fades out by 150 km (`theme.land`, [#270](https://github.com/ChrisKre/hannibal-studio/issues/270)) | **Invented**, marked in the code |
| `rivers` | Close up (on stages of 30 m cells or finer, at 40 m a unit and closer): the river's surface from the water body mask, only where it joins a drawn river, sampled finer than the stage with round banks and a damp bank. Further out: the computed line, simplified to about half a water cell, rounded and stroked as one path per river (damp bank, shallow edge, deep middle, sheen). Between 70 and 40 m a unit the one fades into the other; small streams stay lines ([decisions](decisions.md), [#176](https://github.com/ChrisKre/hannibal-studio/issues/176)) | The banks are measured today (GLO-30's water body mask, 30 m); the line is derived from heights. Neither is the river of 218 BC |
| `path` | The scene's route as far as the moment says: a stain in the ground and a light dashed line, under the woods | The route's own grade (one theory) |
| `woods` | Crowns in clumps below about 1,950 m, off steep ground, placed by a noise of ground coordinates | **Invented.** No data says where forest stood in 218 BC ([#145](https://github.com/ChrisKre/hannibal-studio/issues/145)); the layer is marked `invented` in the code and can be left out |
| `realms` | Who held the ground in a year BC, in the Gilded look ([rules](painted-look.md#realms-on-the-campaign-map), [#211](https://github.com/ChrisKre/hannibal-studio/issues/211), [#212](https://github.com/ChrisKre/hannibal-studio/issues/212)). Areas come from one realm file per campaign (`data/map/realms/CAMPAIGN.json`) built of shared border lines (`data/map/borders.json`); `src/map/realms.ts` places them in stage metres for the year, river lines snapped to the stage's drawn river. Each area is a plate in its side's colour (`theme.realms`) on the ground's own relief, with a darker band inside its edge, a soft shadow and a gold rim on the coast; an ally is hatched, with no plate. Its land borders are drawn in gold by how sure each stretch is: solid (firm), dashed (approximate), dotted (disputed); the colour fades into the land over 0, 8 or 24 km. Gold Cinzel names lie inside. Above the woods; the sheets are painted once per stage and year. Stills: `npm run map -- stills campaign --look painted --realms 218`; a page sets the year with `setRealms(painted, stage, {file, borders, rivers}, year)` | The colour rests on the area's facts; shapes, edges and names are readings and choices ([What no fact backs](#what-no-fact-backs)) |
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
