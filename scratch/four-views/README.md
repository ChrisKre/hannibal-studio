# Troops in four views: the trial of round 1

**A trial, nothing is decided** ([#977](https://github.com/ChrisKre/hannibal-studio/issues/977)). It shows how troops could look in each view of the reference piece. The film's own code draws it, behind the word `"views": "trial"` in a scene file. No finished scene has that word, so none of them changes.

| View | Width | Troops |
|---|---|---|
| Far on the campaign map | 300 to 700 km | Blocks as today; the ground round the army is dark earth instead of gold |
| Close on the campaign | 15 to 60 km | Cut blocks, one for 1,000 men, the first rank with a light rim |
| The dive | 24 to 5 km | At about 12 km each block sinks into the ground, rank by rank, and its men stand in its place |
| Battle | 4 to 12 km | Men, on the same places |

The banner of the commander is large on the far view, smaller close up, and stands behind his line in the battle.

**The second pass** (Chris said "Yes to all" to trying these points): two closed fronts across the river, a march as a chain, troops in the camp. The code is `src/scene/troop-lines.ts`.

## The pictures

| Picture | What it shows |
|---|---|
| `blocks-to-men.mp4` | The way down from 24 to 5 km: the fronts stay closed, the blocks turn into men |
| `fronts-24km-blocks.jpg`, `fronts-24km-men.jpg` | The two fronts on the finished land, twice |
| `standoff-24km-blocks.jpg` | The first pass, separate squares on the old land, for comparison |
| `fronts-5km.jpg` | The fronts closed up at 5 km, with the planted banner |
| `way-down.jpg` | Four moments of the way down |
| `chain-15km.jpg` | The last of Hannibal's men on the track, with wagons |
| `camp-9km.jpg` | Troops in the camp of the Volcae |
| `sizes-phone.jpg` | The commander at 24 km in four sizes, each as large as on a phone: today, 1.5 times, twice, 2.5 times |
| `commander-named.mp4` | He grows to twice his size when he is named |
| `named-5km-before.jpg`, `named-5km.jpg` | The same at 5 km |
| `plan-24km.jpg` | At twice his size beside the two fronts, with Hanno's planned way (#976) |
| `hanno-arrives-5km.jpg` | Hanno behind the Volcae, with his name |
| `standoff-50km-blocks.jpg`, `bank-15km.jpg`, `slope-15km.jpg` | First pass: at 50 km, at the river's edge, on the steepest ground near there |
| `far-400km-today.jpg`, `far-400km-trial.jpg` | The ground round the army on the far view, today and on trial |
| `turning-before.jpg`, `turning-after.jpg` | The finished scene `rhone-am-fluss` at 291 s, before and after the repair: its three units at the bank stand up to three degrees otherwise |

The pictures `fronts-*`, `chain-15km.jpg` and `camp-9km.jpg` and those of the commander are drawn on the land of [PR 985](https://github.com/ChrisKre/hannibal-studio/pull/985). The clip `blocks-to-men.mp4` and `way-down.jpg` are older and lack its light and wood.

## Who stands where

That Hannibal held the west bank and the Volcae the east bank is in the facts `army-at-the-rhone` and `volcae-hold-the-far-bank`. So are Hannibal's 38,000 on foot and 8,000 horse. **How they were divided, that they stood in one front and that some came late with wagons is a guess of the studio.** No source gives a number for the Volcae, so theirs carry none.

| Side | Front, from left to right as it looks | Elsewhere |
|---|---|---|
| Hannibal, 46 blocks | 4 horse, 9 foot, 9 foot with his banner, 9 foot, 4 horse | 11 foot come in along the western track, a wagon after every four |
| Volcae, no number | three units of foot, one of horse | three small bodies between the tents |

The places in metres stand in [#975](https://github.com/ChrisKre/hannibal-studio/issues/975); the entries for the scene file stand in `make.ts`.

## How a line stays closed

Blocks keep their size in the picture, so on the way down a unit covers less and less land. A line is told by its course (`front`), its `middle` and the place it `faces`. The code puts the units side by side round the middle at every width, and while the picture closes in they step together, sideways, looking ahead. Where a front bends outwards the rear ranks get more room.

## The commander, larger when he is named

He stands there small from the beginning. A key `{ "at": …, "show": "large", "seconds": 2.5 }` of his `leader` lets him grow, from a tenth of the picture's height to a fifth (`banner_large` in `data/block-style.json`). His pole is planted from the first second where the large cloth has room, so it does not wander. It stands to the left of the front and hides no unit (`banner_clear`). Hanno's planned way starts at the northern horsemen and passes between the cloth and the river. At a phone's size his face is a face from twice the size on. **The size is not decided.** Hanno has no portrait, so his cloth shows a letter; the places of his units are those of the fight in [#975](https://github.com/ChrisKre/hannibal-studio/issues/975).

## What it showed

- The fronts are recognised at a glance, and nobody comes from nowhere: every block has its men on the same spot.
- Stepping together covers up to 2 km of land in six seconds. In the picture the units hardly move, for the land grows under them.
- Beyond 26 km the blocks keep their size on the ground and grow smaller in the picture; otherwise the units would run into each other.
- At 24 km men are small dots, and a unit shows only its side and its shape. Blocks also show its kind and how many thousands it stands for.
- The chain keeps to the track, so it goes through no wood. It turns into no men: at 5 km it is out of the picture.
- In the fight the scene's own units (`battles`) still take over from the fronts. That change is not built.

## Make it again

`node scratch/four-views/make.ts` writes the test scenes `content/scenes/trial-*.json` and their script. **Never commit them, and delete them afterwards.** It needs the scene of [#975](https://github.com/ChrisKre/hannibal-studio/issues/975), `content/sketches/rhone-probestueck.json`; give another path as its argument while that file is not on `main`. Then, with both stages built:

- `npm run scene -- stills trial-blocks 1` for a picture; `make.ts` holds the names of the scenes.
- `npm run studio -- clip trial-dive 1 1.5 --fps 30 --size 1280x720` for a piece of the dive; one call stops after five minutes, so draw it in pieces and join them.
