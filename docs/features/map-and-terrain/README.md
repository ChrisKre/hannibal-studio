# Map and terrain

**The ground every scene stands on: measured heights, coasts and rivers, and a list of everything in it that no fact backs.**

| | |
|---|---|
| **State** | Built: four stages, routes, nine place names |
| **Still open** | [proposal.md](proposal.md): finer heights for close views, terraces on high ground, credits |
| **Decided in** | [decisions](../../decisions.md#ground-and-rivers) |

## The four stages

A stage is a piece of ground at one sharpness. The closer the camera, the smaller the stage.

| Stage | Shows | Size | Good for pictures from |
|---|---|---|---|
| [`campaign`](formats.md#the-campaign-stage) | The western Mediterranean | 2,400 by 1,350 km | about 640 km wide |
| [`rhone`](formats.md#the-rhône-stage) | The lower Rhône to the Alps | 371 by 209 km | about 100 km |
| [`rhone-crossing`](formats.md#the-crossing-stage) | The stretch where Hannibal may have crossed | 96 by 54 km | about 25 km |
| `alps` | Col Clapier and its valleys | 90 by 51 km | about 15 km at the pass |

The Caesar series has two of its own, `gaul` and `gaul-east`: [its maps](../../../series/caesar/knowledge/map.md).

From one stage to the next a film cuts or blends; a zoom without a cut is not built ([#262](https://github.com/ChrisKre/hannibal-studio/issues/262)).

## How sure we are

| | Examples |
|---|---|
| **Measured** | Heights and water of today (Copernicus GLO-30) |
| **Derived** | Rivers, the pass, light: worked out from the heights by fixed rules |
| **Chosen** | Extent, sharpness, which rivers are drawn. Each stage file gives the reason |
| **Unknown, shown as unknown** | The ground under lakes and reservoirs: drawn as level ground, never as water. Caesar's maps list the natural lakes that are water |

## Rules

- **Whatever the map shows that no fact backs is written down** on [one list](formats.md#what-no-fact-backs). A new choice goes there in the pull request that makes it.
- **It is today's ground, not that of 218 BC.** Rivers, banks, deltas and coasts have moved; no fact says how they looked.
- **Where Hannibal crossed the Rhône is not known.** The stage sits on a stretch the studio reckoned from Polybius' numbers, and a film says so.
- **A name on the map needs a gazetteer or a fact.** All nine names so far rest on the Pleiades gazetteer alone ([place names](formats.md#place-names)).
- **A route is a reconstruction, never a source,** and carries its label ([routes](formats.md#routes)). No modern roads for ancient marches.
- **Roads, ports and towns** of 218 BC: [what a source backs, one by one](formats.md#roads-ports-and-towns-of-218-bc).

## How it is made

| Step | Command |
|---|---|
| Download the measured heights and check them | `npm run map -- fetch` |
| Build a stage | `npm run map -- build STAGE` |
| Reckon a route | `npm run map -- route STAGE` |
| Draw its pictures | `npm run map -- stills STAGE` |

All commands and the way through the code: [the exact details](formats.md#commands).

## Other features

- **Needs:** [places and identifications](../facts-and-library/formats.md#entities-contententitiesidjson).
- **Used by:** the [renderer](../renderer/README.md), the [campaign map](../campaign-map/README.md), every scene.
