# Design topic: formations made of small squares

**Status: open.** Map and Scene lanes, December 2026. Discussion: [#442](https://github.com/ChrisKre/hannibal-studio/issues/442). It follows [formations](formations.md) and [the adventure moments](adventure-moments.md). Nothing here is decided or built.

## The owner's direction

26 December, after the men in dark 3D: keep the dark, serious tone, the more anime style and the adventure scenes. Start again with the formations: back towards the counter symbol, no men, but smaller squares, so that troops move dynamically and fight in a richer way while the picture stays simple. The terrain should be more 3D again, with the dark touch. Hannibal was far too big, but he has to stand out. And: how would he edit this?

## The units: three versions

![A counter of squares marching and fighting, a shield wall, blocks](square-formations/units.jpg)

| | What it is | For | Against |
|---|---|---|---|
| **A Counter of squares (recommended)** | Today's counter, cut into 25 squares. At rest it is one counter with its sign. On the march it dissolves into a column that bends along the ground. In a fight single squares push, fall and go dark | Keeps the signs the viewer knows; readable from far away, because it closes to a counter; the snap into line is a strong moment | The sign is scrambled while marching |
| B Shield wall | Every square is a shield that leans towards the viewer | Most warlike; no scrambled sign | Busy; the kind of troops is not visible; invented shield signs; small on wide maps |
| C Blocks | Plain cubes in the side's colour | Simplest and calmest | Looks like a board game; needs a pennant to say who it is |

A clip of 16 seconds shows version A: march out of a wood, form a line, charge, fight, rout, then the camera goes to Hannibal's square and into his close-up (`map-depth/squares/squares.mp4` in the project files, no sound). It shows technique, not a real battle.

## The commander: three versions

![Portrait square, standard, small rider](square-formations/hero.jpg)

| | For | Against |
|---|---|---|
| **1 Portrait square (recommended)** | About three squares wide, so in proportion; stands out by its face and gold frame; the same face opens the adventure moment | Every commander needs a drawn face |
| 2 Standard | No face needed; the sign stays readable | Less personal; close to the troops' pennants |
| 3 Small rider | Most alive | Brings back a man among squares |

## How editing would work

**One unit stays one thing**, as today's counter is. The squares are never placed by hand: each one's place follows from the unit's settings and the second. That also keeps the rule that a frame follows from the scene file and its second alone.

| The owner wants to | He does | Version |
|---|---|---|
| Move a unit, or change when it arrives | Drags the unit, or its bar on the timeline, as today | all |
| Turn it, make the line wider or deeper | Pulls a handle on the unit; the squares rearrange | all |
| Change the way of a march | Drags points of the path; the column follows the ground by itself | all |
| Decide what it does | Picks a verb for a time: march, form line, charge, hold, give way, break, regroup | all |
| Say how a fight goes | Sets who gives way, when, and how hard it is. The squares do the rest | all |
| Change the kind of troops | Swaps the sign | A; in B and C the pennant |
| Move the commander | Drags his square; another face is a setting | portrait |
| Move a single square | Not possible, on purpose | none |

**What exists:** dragging, retiming, the lock, undo and hand-in work for counters today, with the bugs listed in [editor usability](editor-usability.md). **What is new:** the unit's shape and verbs as scene elements, and a 3D ground in film and editor instead of Canvas 2D ([#439](https://github.com/ChrisKre/hannibal-studio/issues/439)). The versions differ little here; the 3D ground is the large part. Version A could also be drawn flat on today's map as a first step, without cliffs hiding or tilting the squares.

None of the editing has been tried. It is reasoned from how the prototype stores a unit: side, kind, place, facing, and three times (form line, clash, break).

## The terrain

Measured heights of the same Alpine valley, raised 1.55 times, with cliffs in ink, a low sun, long shadows, and mist in the gorge. Seen at 60 degrees, no tilting. Squares lie on the slope and tilt with it.

## Measured

- 5.1 s a frame and browser at 1920 × 1080 (drawn 1.2 times larger), four browsers at once on 4 cores without a graphics card. The trees and the shadows cost most; neither was optimised.
- Not measured: the owner's PC, 4K, whether two runs give the same bytes, the pace rule for the march and the charge.

## Rules this needs

- **A square is not a number of men**, and a fallen square is not a loss. As with counters, one unit is one body the sources name. The viewer may still count, so where no source tells losses, squares should be pushed and not fall.
- Who gives way and who breaks is a claim and needs a fact.
- One empire, one colour, on squares too. The green and red here are brighter than the decided ones.

## Weak points

- Units in the shade of a cliff lose their sign. Units need a little light of their own.
- Horse and foot move the same. Horse should be faster and looser.
- Wide campaign maps were not tried. There a unit should stay a closed counter.

## Questions for the owner

1. **Which unit?** Recommended: A, the counter of squares.
2. **Which commander?** Recommended: 1, the portrait square.
