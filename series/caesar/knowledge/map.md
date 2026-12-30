# Caesar: the maps

**Two wide stages carry season 1, four close ones episode 1.** Built from the same measured heights as Hannibal's maps and drawn in the same block style ([map and terrain](../../../docs/features/map-and-terrain/README.md)).

| Stage | Shows | Size, cell | Sharp from |
|---|---|---|---|
| `gaul` | From Rome to beyond the Thames, from Brittany to past Aquileia | 2,400 by 1,350 km, 500 m | About 640 km wide |
| `gaul-east` | From the Loire to Lake Constance, from the Isère to the Vosges: the Helvetii's land, the two ways out, the march to Bibracte | 614 by 346 km, 120 m | About 150 km wide |

**Four close grounds carry the near pictures of episode 1**, all at 10 m a cell from heights measured every 30 m:

| Stage | Shows | Size, pictures | How sure the place is |
|---|---|---|---|
| `rhone-geneva` | The Rhône from Lake Geneva to the Jura: the envoys, the wall, the night on the river, the narrow way | 45 by 25 km, 8 to 26 km | Known: Caesar names the lake, the river and the Jura |
| `saone` | A bend of the Saône some 20 km north of Lyon | 19 by 11 km, 7 km | **Not known.** An example; no fact names the place |
| `battlefield` | Two hills about 1.6 km apart, some 3 km north-west of Toulon-sur-Arroux | 16 by 9 km, 4 to 5.6 km | **Presumed.** The owner chose the area; Goldsworthy says it cannot be located. Which hill was whose is the studio's reading |
| `lost-hill` | A hill 240 m above a wide valley: the lost morning | 16 by 9 km, 4 to 7.6 km | **Not known.** Example ground, and a picture has to say so |

`saone`, `battlefield` and `lost-hill` carry a mark that says this on the map's stills. A film says it in the scene's words.

The two wide stages are campaign maps to the drawing (cells above 100 m). The choices, each with its reason, stand in `series/caesar/data/map/`.

## What is on them

- **Rivers** are worked out from today's heights. On `gaul-east` they show from about 1,800 km² of land above them, so the Arroux is there; on `gaul` the Rhône shows from Geneva on.
- **Lakes:** the large natural ones are water, with today's shores ([decided](../../../docs/decisions.md#ground-and-rivers)). Reservoirs are level ground.
- **Places:** Geneva, Bibracte, Vesontio, Rome, Aquileia, Massalia and Narbo, all by the Pleiades gazetteer. Pleiades' point for Narbo is the Roman colony.
- **The battlefield of 58 BC** is a mark on `gaul-east`, "Schlachtfeld, vermutet", about 4 km north-west of Toulon-sur-Arroux. The owner chose the area; the exact spot is the studio's.
- **The Roman province beyond the Alps** in red, for the year 58 BC. Its edge is firm (a closed row of blocks) only on the Rhône at Geneva, where Caesar names the river. Everywhere else it is a reading (a row with gaps), with the reason for each stretch in `series/caesar/data/map/borders.json`.
- **Woods are invented**, as on every map. On `battlefield` the field between the two hills is kept open, so that the hills and the lines are seen.
- **On the close grounds** only the Rhône, the Arve, the Saône and the Arroux are drawn, with today's banks; at Verbois the Rhône is wide because of today's dam. The Jura on `rhone-geneva` is raised 1.6 times life, the other close grounds three times.

## The map over time

![Divico before Caesar at the Saône, 58 BC](evidence/map-over-time.jpg)

**The same page as Hannibal's** ([what it does](../../../docs/features/campaign-map/README.md#the-map-over-time)), on `gaul`: `npm run studio -- --series caesar`, then `/?map`; as a [private page](https://claude.ai/artifact/TTA9KrbPSFMLd6kDmMeBYx).

- **It holds episode 1:** 21 events, 61 to 58 BC. An event joins the slider when research has written it with its facts; the outline's other episodes are not on it.
- **Six events have a place,** so only there do banners stand: Geneva, the wall on the Rhône, the Saône (twice), the lost morning, the battle. Four of these spots are the studio's choice, with the reason in `data/map/spots.json`, and the page says "Stelle ungefähr".
- **No land changes hands yet,** because no event of episode 1 says so. The only coloured land is the province.
- **Episodes 13 to 22 need a map of their own:** Greece, Egypt and Africa lie outside `gaul`.

## What is not on them

- **The lands of the peoples** (Helvetii, Sequani, Aedui and others), and the other Roman land: northern Italy, Italy and Spain stay without colour, though they were Roman too.
- **Caesar's wall on the Rhône** is no part of the map: a scene draws it as a [rampart](../../../docs/features/encounters/formats.md#a-rampart-in-a-scene). Also missing: the bridge at Geneva and brooks. No ground of its own has the surrender (view 14, place unknown): the flat west of `lost-hill`, its shot `surrender`, can serve as an example.
- **Views under 150 km** on `gaul-east` are a little soft, and the ground of the closest pictures (4 km) is smooth: gullies need finer heights ([#410](https://github.com/ChrisKre/hannibal-studio/issues/410)).

## To build them again

`npm run map -- fetch --series caesar` (13 GB), then `build gaul`, `build gaul-east` and `stills gaul` (add `--realms 58` for the province), each with `--series caesar`. The wide stage takes about 7 minutes. The close grounds need only the tiles from 45 to 48 N and 3 to 9 E; `build` and `stills` of each take one to two minutes. `scratch/close-grounds/stills.ts` puts test troops on them.
