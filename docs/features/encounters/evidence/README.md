# Encounters: evidence

Two kinds of proof: what the studio does today, and the trial of the workshop on one order for an encounter.

## What the studio does today

Tests run on 28 December 2026 with commit `4c455d4`, in the cloud container.

| What must hold | Shown by | Result |
|---|---|---|
| A second gives the same blocks whatever was asked before | `tests/battle.test.ts` | ✔ |
| The lines meet, the front falls and lies there, the file behind steps up, the rest runs | The same tests | ✔ |
| Nobody stands inside another, and no block is faster than the tempo allows | The same tests | ✔ |
| Horse rides faster, in open order, and more of the losers fall | The same tests | ✔ |
| A column goes the way its front went and is struck on its flank | The same tests | ✔ |
| A line takes a bend as one, one behind the other, without turning, or each for itself; turning round happens on the spot | `tests/encounter.test.ts` | ✔ |
| The first touch falls on its second, without a halt before it; as many fall as said, none before a foe has reached him | The same tests | ✔ |
| Another version bends the line elsewhere; who wins and how many fall stay | The same tests | ✔ |
| Horse comes round to flank and rear, rides off and strikes again | The same tests | ✔ |
| Without a version a battle stays block for block as it was | The same tests, against the code before versions | ✔ |
| Single men step back facing the foe, turn to the side, fall one by one, spread in flight and never jump; both sides fight | `tests/men.test.ts` | ✔ |
| A fight seen from nearer than 4 km is named | `tests/pace.test.ts` | ✔ |
| One block is 1,000 men on the campaign map; a number without a fact is refused | `tests/counts.test.ts` | ✔ |
| Rows stay straight on uneven ground | `tests/rows.test.ts` | ✔ |
| A unit walks up to a rampart without a jump, stands on it in two ranks and looks outwards; the bank grows, opens and leaves water free; one without a fact or a guess is refused | `tests/rampart.test.ts` | ✔ |
| Troops stand on walls of stone; a rampart or a wall is stormed | Pictures from a throw-away copy only | ✘ not built |
| The ratio of a battle fits the facts | No check | ✘ not built |

![Before and after, on a hill and in a narrow way](rows.jpg)

**Distance.** The same fight at 1.8 to 5.5 km; the owner chose at least 4 km:

![The same fight from four distances](distance.jpg)

### Heights that look high

In the first test a hill hardly looked high from the high camera. Tried on the real Alps ground ([#525](https://github.com/ChrisKre/hannibal-studio/issues/525)):

| Tried | Result |
|---|---|
| **Low sun** (`golden`) | Works best. The valley lies in shadow, the heights stand in the sun, and the edge of the shadow shows how deep it is |
| **Raising the mountains less** (1.6 times instead of 3) | Needed. Raised three times, the near side of a valley hides its floor |
| **A lower camera** (47 instead of 60 degrees) | Dropped. The near slope covers the troops, and nothing is gained |
| **Lighter shadows, green meadows, grey rock** | Needed, or the troops are lost in the dark and the Alps look like a desert |

### Tried in a prototype, 27 December

Code: [`scratch/drills/`](../../../../scratch/drills/README.md) and [`scratch/tempo/`](../../../../scratch/tempo/README.md).

![A fallen block lies, sinks after five seconds, breaks into pieces, or fades](dying.jpg)

![The front line goes back through the gaps, the second takes its place](relief.jpg)

![Eight shapes of one and the same unit](shapes.jpg)

- **Dying:** lying there was chosen. Breaking into pieces draws the eye away from the lines and costs six blocks for one; fading is over before it is noticed.
- **Lines changing places:** the gaps are backed by Polybius 15.9; the exchange itself needs a passage before a film shows it.
- **Changing shape** takes four to six seconds and looks untidy in between. The sign must be given by place, not by block, or it stays scrambled.
- **Cost:** 75 to 200 blocks took 1.0 to 1.25 seconds a picture at 1280 × 720 without a graphics card. The ground costs most.

**Not tried or not known**

- About 600 fallen blocks on the ground, as at Cannae, and fights of more than eight units at once.
- A ladder, an engine or a wall that falls, and a unit that bends round a corner.
- Lengths and paces are judged by eye on short clips; the owner has judged the tempo clip, the clip in the Alps and the distances. Heights of rampart and wall are judged by eye too.
- Every test picture stands on the Rhône's ground, also Cannae's; none shows a historical fight there.

**To make it again:**

```
node --test tests/battle.test.ts tests/encounter.test.ts tests/men.test.ts tests/pace.test.ts tests/counts.test.ts tests/rows.test.ts
```

Make it again when `src/scene/battle.ts`, `men.ts`, `counts.ts`, `block-rows.ts` or `data/battle-tempo.json` changes.

## The trial: one order for an encounter

**A trial of 28 December 2026 in a throw-away copy, on top of pull request 538.** Real renderer, real ground at the Rhône, invented troops: nothing in the clip is a claim about history. Nothing of it is in the studio.

| What must hold | Shown by | Result |
|---|---|---|
| One order is enough for a whole encounter | Ten encounters in one test scene; 4 to 8 units each | ✔ Each order became 10 to 29 steps |
| Attacks from the side and the rear | ![](sides.jpg) | ✔ The first try stopped short of the foe; fixed in the trial |
| Horse has a rhythm of its own | ![](foot-and-horse.jpg) | ✔ For horse against horse. Horse against the front of foot not tried |
| Versions look different | ![](three-versions.jpg) | ✔ Measured (below); the owner has not judged it yet |
| The same version gives the same fight | `vary.ts` with versions 7, 7, 7 | ✔ 0.00 apart |
| More than two, one after the other | ![](chain.jpg) | ✔ |
| Curves and the march into a fight: today and the trial | ![](curves.jpg) | ✔ |
| The same bend taken in four ways | ![](four-ways.jpg) | ✔ |
| A rampart takes part | ![](rampart.jpg) | ✔ With the prototype of workshop C |

**How far apart the versions are**, in block lengths, the front line of one against another, from 11 to 26 seconds after the order begins:

| Versions | Mean | Least |
|---|---|---|
| 1, 2, 3 | 1.58 | 0.54 |
| 4, 5, 6 | 1.22 | 0.38 |
| 7, 8, 9 | 1.44 | 0.57 |
| 10, 11, 12 | 1.00 | 0.18 |

**What failed or was not tried**

- Three blocks in ten encounters fell a moment before a foe stood beside them; the check names them. The editor workshop's versions had the same fault. Losses must begin at the real contact and be tied to the nearest foe.
- Not tried: a closed ring, light troops, elephants, woods, walls, sound.
- Working out all ten encounters took about 6 seconds on this machine, once per change. A single fight of 600 blocks, about the size of Cannae, takes 5 seconds for a minute of film.

**To make it again:** the trial code and the clip are in the project files, `battle/encounters-code/` (with a README) and `battle/encounters-trial.mp4`.

## Caesar's rampart at the Rhône

Test pictures of 30 December 2026, on the stage `rhone-geneva`. They belong to no episode: where the bank runs, its gaps, its forts and where anyone stands are guesses.

```sh
npm run map -- build rhone-geneva --series caesar
HANNIBAL_ROOT=/tmp/rampart node scratch/rampart/stills.ts OUT [NAME…]
```

| Picture | Scene in `scratch/rampart/stills.ts` | What it shows |
|---|---|---|
| [rampart-rhone.jpg](rampart-rhone.jpg) | `waechst`, seconds 13 and 30 | It grows from the lake to the Jura; then three stretches are a thin line only |
| [rampart-climb.jpg](rampart-climb.jpg) | `kommen`, seconds 9 and 13 | Units come up from behind and spread along it |
| [rampart-night.jpg](rampart-night.jpg) | `nacht`, second 12 | Boats on the river, the bank manned, fires on it; no javelins |

![The night on the river](rampart-night.jpg)

**Pictures without a rampart did not change.** Eleven stills drawn with the code before and after are the same to the byte: blocks, men and mass close up, two camps with fire and smoke at night, elephants, horse, a column, a people on the move, a ring of wagons that is fought for, and armies with banners on a map. The first five have Hannibal's settings; all stand on the storyboard's example ground, because no stage of Hannibal's was built here.

## Javelins and arrows

Test pictures of 30 December 2026, on the stages `battlefield` and `rhone-geneva`. They belong to no episode: how many units there are, where they stand and who falls are guesses.

```sh
npm run map -- build battlefield --series caesar
HANNIBAL_ROOT=/tmp/javelins node scratch/javelins/stills.ts OUT [NAME…]
```

| Picture | Scene in `scratch/javelins/stills.ts` | What it shows |
|---|---|---|
| [volley-slope.jpg](volley-slope.jpg) | `hang`, second 4.8 | The Roman volley in the air |
| [volley-three.jpg](volley-three.jpg) | `hang`, second 6; `wagen`, second 10; `rhone`, second 8 | It strikes the closed line; javelins from the wagons by night; from the rampart onto boats |
| [volley-shields.jpg](volley-shields.jpg) | `schilde`, seconds 7, 9, 12 and 18, cut out and twice as large | Shields nailed together, the first thrown away, all lying before the line, the fight over them |

**Pictures without a volley did not change.** Seventeen stills drawn with the code before and after are the same to the byte: five of Hannibal's scene `rhone-am-fluss` (seconds 20, 60, 100, 140, 170), eight of `scratch/people-and-wagons` and four of `scratch/rampart`.

**Nor did they with pinned shields** ([#823](https://github.com/ChrisKre/hannibal-studio/issues/823)). Twenty-five stills with the code before and after are the same to the byte: five of Hannibal's scene `rhone-am-fluss` (the same seconds), eighteen of `scratch/people-and-wagons`, and `hang` and `nah` above, whose volleys pin nothing.

**What it costs:** the plan of a picture with 110 javelins in a battle of 8 units takes about 22 ms instead of 13 while the camera moves (Node, this machine, without the drawing). With 130 that pin shields it takes about 30 ms, also long after they lie there.

## An army makes camp

[halt.jpg](halt.jpg) shows seconds 32, 47, 64 and 88 of the trial `scratch/halt/clip.ts` ([#898](https://github.com/ChrisKre/hannibal-studio/issues/898)): four bodies of foot and one of horse by the Rhône. Its command stands in the file; it needs the stage `rhone-crossing` built.

- **Every man was measured** four times a second over the 112 seconds (`men-check.ts`): nobody jumps, whirls, slides or stands in the water.
- **Pictures without a halt did not change.** Seconds 20, 60, 140 and 300 of Hannibal's scene `rhone-am-fluss`, drawn with the code before and after, are the same to the byte.
- **On the campaign map** [halt-map.jpg](halt-map.jpg) shows seconds 2, 21, 38 and 49 of the trial `scratch/halt/map-camp.ts`, which needs the stage `campaign` built: Hannibal's 46,000 men, 92 figures, live in a camp that stands, strike it, march 55 km and build the next. **On a wide battlefield** the trial is `WIDE=1 node scratch/halt/clip.ts`. The men check passes for both.
