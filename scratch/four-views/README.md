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
| `river-hand-over.mp4` | The way down to 5 km and the second in which the fight takes over from the fronts, 10 seconds |
| `river-men-to-blocks.mp4` | The way up after the fight: men turn back into blocks, 10 seconds |
| `river-03-…` to `river-11-….jpg` | Stills of the river scene, numbered by its steps |
| `river-04-island.mp4` | Hanno's men cross on rafts and swimming, from 50 to 16 km, 10 seconds |
| `river-04-island.jpg` | The same, cut out of one picture and enlarged |
| `river-10-flight.mp4` | The ring breaks and the Volcae flee, 10 seconds |
| `closer-horses.jpg` | 2 km wide, enlarged: boats of `size` 1.8 lead horses of `size` 2.2 (the 40-second trial of #975) |
| `closer-hanno-camp.jpg`, `closer-hanno-fight.jpg` | Hanno's banner behind the camp and in the fight |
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
- On the way down the fronts must close up as fast as the camera sinks. In 5.6 seconds that is up to 54 units a second over the land, in 9.5 seconds it stays under the 32 the pace check allows.
- The chain keeps to the track, so it goes through no wood. It turns into no men: at 5 km it is out of the picture.

## The river scene: from the fronts to the fight and back

`river.ts` puts the armies into the eleven-step scene of [#975](https://github.com/ChrisKre/hannibal-studio/issues/975). Camera, light, words and land are that scene's; only the way down and the way up take longer. **Every place, number and way is a guess of the studio.** The order of events is that of Livy 21.27-28 and Polybius 3.42-43.

**The hand-over.** A unit of the battle names the `group` that stood in the front and has as many figures. The existing hand-over of the battles then lets every man start where he stood. On trial the same happens the other way round when the battle ends (`until`): every man of the group starts where his fighter stood. The fallen fade in the last 1.5 seconds.

| In the fight | Was before | Figures, files | Is afterwards |
|---|---|---|---|
| `g1`, `g2`, `g3` | `v-front-nord`, `-mitte`, `-sued`, 8 blocks each | 21, 7 | fled |
| `gr` | `v-reiter`, 4 blocks | 9, 3 | fled |
| `t1`, `t2`, `t3` | `v-lager-1` to `-3`, 1 block each | 4, 2 | fled |
| `h1`, `h2`, `h3` | `hanno-1` to `-3`, 3 blocks each | 10, 5 | the same groups, behind the landed ones |
| `v1`, `v2`, `v3` | step out of the boats | 25, 5 | `vorn-1` to `-3`, 9 blocks each |

**Hannibal's 46 blocks.** At first: three units of 6 foot, behind each one row of 3 (Hanno's), 10 foot still on the march, Hannibal's own block, twice 4 horse. In the end on the far bank: 27 foot who landed, Hanno's 9, 8 horse and Hannibal; one block stays with the elephants and is not drawn.

**Words of the scene file, all on trial only:**

- `lines`: `groups` may hold lists, whose groups stand behind each other as rows of one unit. `from`: the units come into the line then. `until`: they leave it then and go by their own keys, for all or by group.
- a battle's `march` with `crowd: true`: men run without order, each for himself, and press forward where they stand. It needs a battle with a `version`.
- a group's `over`: how it crosses water. `"rafts"`: each block goes on a raft; `"swims"`: a block comes apart into its swimmers and closes up again on the far bank.
- `haste` on an end of the battle or a `flee` step, 1 to 1.6: they run faster, to be out of the picture in time. The last ones fade with the fallen.
- a leader's `stays`: from then on he stands where he stood, while his unit goes.
- `troops` with `look: "blocks"` and `seconds`: men turn back into blocks, which rise round them.
- `size` also counts for elephants, rafts, boats and swimming horses. A boat is as large as it says (elsewhere there are two sizes only), and seats six from 1.2 on. Every boat leads horses, also a large one. A horse swims a rope's length behind the stern as far as the water reaches there, and wears no cloth.
- `leader` of a group in a battle: the banner stays with the men while they fight and while they walk back to their places. It follows the way they looked over the last six seconds, so it does not swing round with every turn.

**The island** (`river-04-island.mp4`). At 50 km neither rafts nor swimmers can be recognised: the river is six units wide there. So the camera goes to 16 km for six seconds, one calm move in and one out. That is a trial Studio_Lead agreed to; Chris has not judged it.

**The flight** (`river-10-flight.mp4`). They push Hanno's units apart in the middle and pour through the gap, down towards their villages, for about 14 seconds. Livy 21.28 says that they forced a way through where it seemed most open and scattered to their villages (the fact `gauls-caught-from-behind` holds the second half). **That this place is the middle of Hanno's men, and that they run in one stream to the south, is a guess of the studio;** Livy's "scattered" speaks for several ways.

**What is weak.** After the fight the units stand crooked for about three seconds before they are in line. Between his way up the river and the island, and again until the fifth night, Hanno fades out and in.

## Make it again

`node scratch/four-views/make.ts` writes the test scenes `content/scenes/trial-*.json` and their script. **Never commit them, and delete them afterwards.** It needs the scene of [#975](https://github.com/ChrisKre/hannibal-studio/issues/975), `content/sketches/rhone-probestueck.json`; give another path as its argument while that file is not on `main`. Then, with both stages built:

- `node scratch/four-views/river.ts [SKETCH]` writes `content/scenes/trial-river.json`; it needs the script and the voice's times of #975 (`content/scripts/rhone-probestueck.json`, `content/voice/rhone-probestueck.json`).
- `npm run scene -- stills trial-blocks 1` for a picture; `make.ts` holds the names of the scenes.
- `npm run studio -- clip trial-dive 1 1.5 --fps 30 --size 1280x720` for a piece of the dive; one call stops after five minutes, so draw it in pieces and join them.
