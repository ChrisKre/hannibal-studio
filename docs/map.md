# The map

How a stage's ground is made, and what in it is measured, derived, chosen or unknown. The numbers of the Alps stage are in `data/map/alps.json` (choices) and `data/map/alps.build.json` (what came out).

The look the videos are designed in is the painted campaign map of the [style guide](style.md) (decided 7 December 2026, not built: the code below still paints fresco until [#69](https://github.com/ChrisKre/hannibal-studio/issues/69)). What the mock-ups showed, and the open questions about effects: [painted-look-and-effects](design/painted-look-and-effects.md).

## Commands

| Command | Does |
|---|---|
| `npm run map -- fetch [--record]` | Downloads every input listed in `data/provenance.json` into `data/cache/dem` and checks its sha256. `--record` writes the hash of a new input; a changed file is refused |
| `npm run map -- build [STAGE]` | Heights to relief, rivers and saddle in `data/cache/map/STAGE` (outside git); the record in `data/map/STAGE.build.json`. About 40 s for the Alps stage |
| `npm run map -- route [STAGE]` | The routes chosen in `data/map/STAGE.routes.json`, each a least-cost path over the stage's heights, into `data/map/STAGE.route.ID.json` (in git). About 4 s |
| `npm run map -- stills [STAGE [SHOT…]]` | Draws the shots in headless Chrome (GPU off) into `renders/map/STAGE` |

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

## Routes

A route is a reconstruction over the measured ground, never a source. It has the grade `reconstructed` (short dashes, [evidence](evidence.md#grades-for-stops-and-routes)) and is labelled on screen.

- **Choices** in `data/map/STAGE.routes.json`: the start (a recorded input, e.g. an OpenStreetMap node in `data/provenance.json`), the end (the derived saddle), the box, the cost rules, the label.
- **Method** (`src/map/route.ts`): heights resampled to 20 m cells as for the stage; Dijkstra over eight neighbours; walking time by Tobler's hiking function, 6·exp(−3.5·|slope + 0.05|) km/h; lake cells impassable (the ground beneath is unknown), river surface cells five times as slow; ties broken by cell number. Smoothed and thinned like the rivers. At each point the side whose ground 400 m across is higher, summed over 1 km of line either way, is "the higher side" that scenes place marks by.
- **Result** in `data/map/STAGE.route.ID.json`: points with height and distance, the higher side, walking hours, hashes of choices, config, inputs and code.

**`col-clapier`** (the one theory of step 1): from the village node of Bramans in the Arc valley (OpenStreetMap node 41645019 v17; a modern village is only a start in the right valley) to the derived saddle. 14.7 km, from 1254 m to 2478 m, 4.3 hours of walking by Tobler. Tobler's rule is for a walker, not for a column with pack animals and elephants; `travel.rs`'s march costs come in step 2. **Unverified:** the line has not been compared with any mapped path over the col.
