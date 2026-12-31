# Troops in four views: the trial of round 1

**A trial, nothing is decided** ([#977](https://github.com/ChrisKre/hannibal-studio/issues/977)). It shows how troops could look in each view of the reference piece. The film's own code draws it, behind the word `"views": "trial"` in a scene file. No finished scene has that word, so none of them changes.

| View | Width | Troops |
|---|---|---|
| Far on the campaign map | 300 to 700 km | Blocks as today; the ground round the army is dark earth instead of gold |
| Close on the campaign | 15 to 60 km | Cut blocks, one for 1,000 men, the first rank with a light rim |
| The dive | 24 to 5 km | At about 12 km each block sinks into the ground, rank by rank, and its men stand in its place |
| Battle | 4 to 12 km | Men, on the same places |

The banner of the commander is large on the far view, smaller close up, and stands behind his line in the battle.

## The pictures

| Picture | What it shows |
|---|---|
| `standoff-24km-blocks.jpg`, `standoff-24km-men.jpg` | The same standoff, twice |
| `standoff-50km-blocks.jpg` | The same blocks at 50 km |
| `bank-15km.jpg`, `slope-15km.jpg`, `march-15km.jpg` | At the river's edge, on the steepest ground near there, marching along a way |
| `change.jpg` | Four moments of the change in the dive |
| `battle-5km.jpg` | The battle view with the planted banner |
| `far-400km-today.jpg`, `far-400km-trial.jpg` | The ground round the army, today and on trial |
| `turning-before.jpg`, `turning-after.jpg` | The finished scene `rhone-am-fluss` at 291 s, before and after the repair: its three units at the bank stand up to three degrees otherwise |

The land is that of today. The finished land comes with [#976](https://github.com/ChrisKre/hannibal-studio/issues/976).

## Where the units stand

In metres of the stage `rhone-crossing`; `face` in degrees, clockwise from north. That Hannibal held the west bank and the Volcae the east bank is in the facts `army-at-the-rhone` and `volcae-hold-the-far-bank`. So are Hannibal's 38,000 on foot and 8,000 horse. **How they were divided and where each unit stood is a guess of the studio.** No source gives a number for the Volcae, so theirs carry none.

| Unit | Place | Face | Men | Why there |
|---|---|---|---|---|
| `h-ufer-nord` | -6950, -12150 | 129 | 9,000 foot | Opposite the camp of the Volcae, at the crossing |
| `h-ufer-sued` | -7900, -13350 | 129 | 9,000 foot | Beside it, along the river |
| `h-reserve-nord` | -9000, -12600 | 129 | 9,000 foot | Second line |
| `h-reserve-sued` | -9900, -13900 | 129 | 9,000 foot | Second line |
| `h-reiter` | -10000, -15900 | 180 | 8,000 horse | Open ground, guards the south, where Scipio's army must come from |
| `h-wache-nord` | -6450, -10300 | 100 | 1,000 foot | Watches the bank upstream |
| `h-wache-sued` | -8750, -14900 | 129 | 1,000 foot | Watches the bank downstream |
| `v-ufer-mitte` | -5600, -13350 | 309 | no number | At the bank, facing the crossing |
| `v-ufer-sued` | -5800, -14750 | 309 | no number | At the bank, downstream |
| `v-reserve` | -3500, -13300 | 309 | no number | Behind, before their camp |
| `v-reiter` | -4700, -11200 | 280 | no number | Open ground on the northern wing |

Hannibal's banner stands at `-7950, -11650`.

## What it showed

- The change convinces without smoke or a cut: every block has its men on the same spot, so nothing travels.
- Beyond 26 km the blocks keep their size on the ground and grow smaller in the picture; otherwise the units would run into each other.
- At 24 km men are small dots, and a unit shows only its side and its shape. Blocks also show its kind and how many thousands it stands for.
- Units placed for 24 km look thin at 5 km. For the fight they have to close up.
- The battle view is 5 km wide and looks at `[-6500, -12500]`. At 4.5 km the southernmost of Hanno's units is cut during the fight.
- Coming down, trees appear at the river that the 24 km view does not show. The woods belong to #976.
- A marching column still goes through trees, and that is #976 as well.

## Make it again

`node scratch/four-views/make.ts` writes the test scenes `content/scenes/trial-*.json` and their script. **Never commit them, and delete them afterwards.** It needs the scene of [#975](https://github.com/ChrisKre/hannibal-studio/issues/975), `content/sketches/rhone-probestueck.json`; give another path as its argument while that file is not on `main`. Then, with both stages built:

- `npm run scene -- stills trial-blocks 1` for a picture; `make.ts` holds the names of the scenes.
- `npm run studio -- clip trial-dive 1 7.8 --fps 30 --size 1280x720` for the dive.
