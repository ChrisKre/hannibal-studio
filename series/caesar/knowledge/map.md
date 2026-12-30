# Caesar: the maps

**Two wide stages carry season 1, four close ones episode 1 and four more episode 2.** Built from the same measured heights as Hannibal's maps and drawn in the same block style ([map and terrain](../../../docs/features/map-and-terrain/README.md)).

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

**Four close grounds carry the near pictures of episode 2**, made the same way:

| Stage | Shows | Size, pictures | How sure the place is |
|---|---|---|---|
| `vesontio` | The loop of the Doubs at Besançon and the ground beside it: the fear in the camp, the speech | 16 by 9 km, 1.5 to 4 km | The town is known. **Where the camp lay is not.** No houses: the studio cannot draw a walled town close up yet |
| `talk-hill` | A real low hill in the plain east of Belfort: the talk on horseback | 16 by 9 km, 2 to 4 km | **Not known.** An example, and a picture has to say so. Heights 2.25 times life |
| `ariovistus-camps` | The plain near Belfort: the three camps and the battle | 19 by 11 km, 4.2 to 8.5 km | **Presumed.** The Landmark's notes prefer this area, others Alsace; the spot is the studio's reading. Heights 1.2 times life, or the edges of today's woods look like cliffs |
| `rhine` | The Rhine in the south of Alsace: the flight | 16 by 9 km, 6.5 km | **Not known.** An example; the river is today's, straightened |

`saone`, `battlefield`, `lost-hill` and the four of episode 2 carry a mark that says this on the map's stills. A film says it in the scene's words.

The two wide stages are campaign maps to the drawing (cells above 100 m). The choices, each with its reason, stand in `series/caesar/data/map/`.

## What is on them

- **Rivers** are worked out from today's heights. On `gaul-east` they show from about 1,800 km² of land above them, so the Arroux is there; on `gaul` the Rhône shows from Geneva on.
- **Lakes:** the large natural ones are water, with today's shores ([decided](../../../docs/decisions.md#ground-and-rivers)). Reservoirs are level ground.
- **Places:** Geneva, Bibracte, Vesontio, Rome, Aquileia, Massalia and Narbo, and the towns of the war such as Avaricum, Gergovia and Alesia, all by the Pleiades gazetteer. Pleiades' point for Narbo is the Roman colony.
- **The battlefield of 58 BC** is a mark on `gaul-east`, "Schlachtfeld, vermutet", about 4 km north-west of Toulon-sur-Arroux. The owner chose the area; the exact spot is the studio's.
- **The Roman province beyond the Alps** in red, for the year 58 BC. Its edge is firm (a closed row of blocks) only on the Rhône at Geneva, where Caesar names the river. Everywhere else it is a reading (a row with gaps), with the reason for each stretch in `series/caesar/data/map/borders.json`.
- **Woods are invented**, as on every map. On `battlefield` the field between the two hills is kept open, so that the hills and the lines are seen.
- **On the close grounds** only the Rhône, the Arve, the Saône, the Arroux, the Doubs and the Rhine are drawn, with today's banks; at Verbois the Rhône is wide because of today's dam. The Jura on `rhone-geneva` is raised 1.6 times life, the other close grounds three times, except the two named above.

## The map over time

![Caesar shuts Vercingetorix in at Alesia, 52 BC: most of Gaul is blue again](evidence/map-over-time.jpg)

**The same page as Hannibal's** ([what it does](../../../docs/features/campaign-map/README.md#the-map-over-time)), on `gaul`: `npm run studio -- --series caesar`, then `/?map`; as a [private page](https://claude.ai/artifact/TTA9KrbPSFMLd6kDmMeBYx).

- **It holds season 1's whole war:** 107 events from 61 to 50 BC, from Caesar's debts to the two legions he lost. An event joins the slider when research has written it with its facts and the fact-verifier has found them supported. Hardly any day is known, so most events after 58 BC carry only their year, marked as reckoned or guessed.
- **55 of them have a place,** and banners stand there. Spots come from the gazetteer where it has one; 21 are the studio's choice, with the reason in `data/map/spots.json`, and the page says "Stelle ungefähr".
- **The land of 15 groups of peoples changes hands,** each change with its fact. Blue is every people that is free or in revolt, never one realm. Plain red means that a people surrendered or gave hostages, striped red that it stood by Rome as a friend. The Lingones, Leuci and Mediomatrici stay bare: no fact says yet how they stood.
- **The borders are readings.** Caesar names only the Garonne, the Marne and Seine, the Rhône and the Loire beside the Bituriges as dividing lines; those are firm, everything else has gaps.
- **Banners are letters** where nobody has painted a face. The Germans' green is borrowed, so that Ariovistus is not taken for a Gaul.
- **Episodes 13 to 22 need a map of their own:** Greece, Egypt and Africa lie outside `gaul`.

## What is not on them

- **The other Roman land:** northern Italy, Italy and Spain stay without colour, though they were Roman too.
- **Caesar's wall on the Rhône** is no part of the map: a scene draws it as a [rampart](../../../docs/features/encounters/formats.md#a-rampart-in-a-scene). Also missing: the bridge at Geneva and brooks. No ground of its own has the surrender (view 14, place unknown): the flat west of `lost-hill`, its shot `surrender`, can serve as an example.
- **Views under 150 km** on `gaul-east` are a little soft, and the ground of the closest pictures (4 km) is smooth: gullies need finer heights ([#410](https://github.com/ChrisKre/hannibal-studio/issues/410)).

## To build them again

`npm run map -- fetch --series caesar` (13 GB), then `build gaul`, `build gaul-east` and `stills gaul` (add `--realms 58` for the province), each with `--series caesar`. The wide stage takes about 7 minutes. The close grounds need only the tiles from 45 to 48 N and 3 to 9 E; `build` and `stills` of each take one to two minutes. `scratch/close-grounds/stills.ts` puts test troops on them.
