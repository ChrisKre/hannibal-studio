# Caesar: the maps

**Two stages carry season 1.** Built from the same measured heights as Hannibal's maps and drawn in the same block style ([map and terrain](../../../docs/features/map-and-terrain/README.md)).

| Stage | Shows | Size, cell | Sharp from |
|---|---|---|---|
| `gaul` | From Rome to beyond the Thames, from Brittany to past Aquileia | 2,400 by 1,350 km, 500 m | About 640 km wide |
| `gaul-east` | From the Loire to Lake Constance, from the Isère to the Vosges: the Helvetii's land, the two ways out, the march to Bibracte | 614 by 346 km, 120 m | About 150 km wide |

Both are campaign maps to the drawing (cells above 100 m). The choices, each with its reason, stand in `series/caesar/data/map/`.

## What is on them

- **Rivers** are worked out from today's heights. On `gaul-east` they show from about 1,800 km² of land above them, so the Arroux is there; on `gaul` the Rhône shows from Geneva on.
- **Lakes:** the large natural ones are water, with today's shores ([decided](../../../docs/decisions.md#ground-and-rivers)). Reservoirs are level ground.
- **Places:** Geneva, Bibracte, Vesontio, Rome, Aquileia, Massalia and Narbo, all by the Pleiades gazetteer. Pleiades' point for Narbo is the Roman colony.
- **The battlefield of 58 BC** is a mark on `gaul-east`, "Schlachtfeld, vermutet", about 4 km north-west of Toulon-sur-Arroux. The owner chose the area; the exact spot is the studio's.
- **The Roman province beyond the Alps** in red, for the year 58 BC. Its edge is firm (a closed row of blocks) only on the Rhône at Geneva, where Caesar names the river. Everywhere else it is a reading (a row with gaps), with the reason for each stretch in `series/caesar/data/map/borders.json`.
- **Woods are invented**, as on every map.

## What is not on them

- **The lands of the peoples** (Helvetii, Sequani, Aedui and others), and the other Roman land: northern Italy, Italy and Spain stay without colour, though they were Roman too.
- **Close grounds:** the Rhône below Geneva, the bank of the Saône, the battlefield. The hill of the lost morning has no known place.
- **Views under 150 km** on `gaul-east` are a little soft.

## To build them again

`npm run map -- fetch --series caesar` (13 GB), then `build gaul`, `build gaul-east` and `stills gaul` (add `--realms 58` for the province), each with `--series caesar`. The wide stage takes about 7 minutes.
