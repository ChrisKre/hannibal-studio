# Design topic: formations made of small squares

**Status: decided by the owner on 26 December 2026, not built** ([decisions](../decisions.md)). Decided: blocks with the counter's mark (D), the portrait square for Hannibal (1), and the rules of the [third round](#third-round-the-blocks-in-the-field). Open: [how it is built](#what-it-changes-in-making-a-scene). Discussion: [#442](https://github.com/ChrisKre/hannibal-studio/issues/442). It follows [formations](formations.md) and [the adventure moments](adventure-moments.md).

## The owner's direction

26 December, after the men in dark 3D: keep the dark, serious tone, the more anime style and the adventure scenes. Start again with the formations: back towards the counter symbol, no men, but smaller squares, so that troops move dynamically and fight in a richer way while the picture stays simple. The terrain should be more 3D again, with the dark touch. Hannibal was far too big, but he has to stand out. And: how would he edit this?

## The units: three versions

![A counter of squares marching and fighting, a shield wall, blocks](square-formations/units.jpg)

| | What it is | For | Against |
|---|---|---|---|
| **A Counter of squares (recommended in the first round)** | Today's counter, cut into 25 squares. At rest it is one counter with its sign. On the march it dissolves into a column that bends along the ground. In a fight single squares push, fall and go dark | Keeps the signs the viewer knows; readable from far away, because it closes to a counter; the snap into line is a strong moment | The sign is scrambled while marching |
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

## Second round: all the options side by side

26 December, the owner: he likes the counter of squares and wants to see the other ideas too before he chooses. Each unit version now has its own way to march and fight, in the same battle and seen by the same camera; six commanders ride in and give a signal. The moving pictures are on the canvas ["Units and hero options"](https://claude.ai/artifact/QsbtXreyKcNxUaRJrKSc79) (private to the owner) and in the project files (`map-depth/squares-options/`).

![Row by row: units A, B, B2, C, D, then the commanders 1 to 6](square-formations/options.jpg)

| New | What it is | Weak spot |
|---|---|---|
| B2 Shield wall, own shapes | As B, with round shields for one side and long ones for the other | No longer squares; the shapes are invented until a source backs them |
| **D Blocks with the counter's mark** | The solid blocks of C with the sign of A across the top: depth and weight, and foot and horse stay readable | Busier than A once the ranks break |
| 4 Helmet | A bronze helmet with a light crest on a base; it turns to the enemy | No face; the helmet is invented |
| 5 Gold square with guard | One gold block among ten small guards; the ring opens into a line | Nobody knows who it is without the name; the guard is invented |
| 6 Face made of squares | 25 small squares that march with the column and close into his face | Unreadable until they close |

After this round D is recommended over A, because the owner asked for more depth and D loses nothing of the sign. The commander stays 1. Units now have a little light of their own; in the shade of the cliff they are better but still the hardest to read.

## Third round: the blocks in the field

The owner asked to see D + 1 in several scenes, a guard around Hannibal, single people, the ground, the campaign map and all kinds of troops. The moving pictures are on the canvas ["Blocks in the field"](https://claude.ai/artifact/5gr17yPhRRx2dFSqT6wPvS) (private to the owner) and in the project files (`map-depth/blocks-field/`, with the throw-away code).

![Valley, mountains, wood before and after, river, missiles, foot, horse, guard, campaign map](square-formations/field.jpg)

**The rules, approved on 26 December:**

- **Block = troops, round piece = one person, portrait = a main character.** A round piece carries a sign (messenger, scout, standard bearer, guide) or a letter for a named person.
- **Hannibal's guard: eight small gold-rimmed blocks.** They ride before and behind him, stand in a ring when he halts, and open it for a messenger. Four on the campaign map. No fact describes his guard, so it is a guess and must be marked as one.
- **Hiding:** the blocks go dark and flat, and trees or rocks cover them. A dashed line shows the viewer where they are; it is a sign for the viewer, not a thing on the ground.
- **Ground:** a block stands on the real height and tilts with it, sinks when it swims, leaves a trodden trail, and shares the one sun. A narrow path makes two files.
- **Campaign map:** a unit stays closed and small. One unit stands for the whole army on wide maps; the kinds of troops appear when the camera is near.

### The kinds of troops

![Twelve kinds of troops](square-formations/troops.jpg)

| Kind | Blocks | Moves | Rests on |
|---|---|---|---|
| Foot | 25, closed, the cross | Slowly, in line, pushes | [punic-line-at-cannae](../../content/facts/punic-line-at-cannae.json) |
| Light troops | 12 small, loose, a dart | Out in front, throw, fall back | [cannae-cavalry-fight-on-foot](../../content/facts/cannae-cavalry-fight-on-foot.json) |
| Balearic slingers | As light troops, a stone | Low, fast stones | [africa-spain-troop-exchange](../../content/facts/africa-spain-troop-exchange.json) |
| Heavy horse | 12 long blocks, the slash | Fast, in a mass, around the flank | [hasdrubal-turns-on-the-rear](../../content/facts/hasdrubal-turns-on-the-rear.json) |
| Numidian horse | 12 small long blocks, loose | Circle, throw, turn away, never close up | [numidians-keep-allied-horse-busy](../../content/facts/numidians-keep-allied-horse-busy.json) |
| Elephants | 4 large blocks with tusks | Heavily, push others aside | [livy-column-order](../../content/facts/livy-column-order.json) |
| Baggage | Small crates in a long line | Cannot fight | [column-attacked](../../content/facts/column-attacked.json) |
| Legion | 9 groups of 4 with gaps, like a chessboard | In groups; gaps close in the fight | Cannae was deeper than usual: [maniples-deeper-than-usual](../../content/facts/maniples-deeper-than-usual.json) |
| Gauls | As foot, uneven rows and heights | Less in step | The unevenness is a drawing choice |
| Archers | 12 small, a bow | High, slow arcs | **No source in the library** ([#421](https://github.com/ChrisKre/hannibal-studio/issues/421)) |

Roman horse and Roman light troops use the same shapes in red. The numbers of blocks mean nothing.

**What the scenes invent:** the place of the ambush in the mountains, which joins two attacks Polybius tells apart ([column-attacked](../../content/facts/column-attacked.json), [rocks-rolled](../../content/facts/rocks-rolled.json)), and its ledge (the ground was levelled along it), the river (drawn into the plain of Cannae), the whole fight at the wood, the order of the units on the map near Placentia, the order of march behind Hannibal, the route over the Alps (one of the disputed ones), and every number of fallen blocks. The fight of the foot follows Cannae in outline only.

## How editing would work

**One unit stays one thing**, as today's counter is. The squares are never placed by hand: each one's place follows from the unit's settings and the second. That also keeps the rule that a frame follows from the scene file and its second alone.

| The owner wants to | He does | Version |
|---|---|---|
| Move a unit, or change when it arrives | Drags the unit, or its bar on the timeline, as today | all |
| Turn it, make the line wider or deeper | Pulls a handle on the unit; the squares rearrange | all |
| Change the way of a march | Drags points of the path; the column follows the ground by itself | all |
| Decide what it does | Picks a verb for a time: march, form line, charge, hold, give way, break, regroup | all |
| Say how a fight goes | Sets who gives way, when, and how hard it is. The squares do the rest | all |
| Change the kind of troops | Picks another kind; shape, spacing and way of moving change with it | D (picked) |
| Move the commander | Drags his square; another face is a setting | portrait |
| Move a single square | Not possible, on purpose | none |

**What exists:** dragging, retiming, the lock, undo and hand-in work for counters today, with the bugs listed in [editor usability](editor-usability.md). **What is new:** the unit's shape and verbs as scene elements, and a 3D ground in film and editor instead of Canvas 2D ([#439](https://github.com/ChrisKre/hannibal-studio/issues/439)). The versions differ little here; the 3D ground is the large part. Version A could also be drawn flat on today's map as a first step, without cliffs hiding or tilting the squares.

None of the editing has been tried. It is reasoned from how the prototype stores a unit: side, kind, place, facing, and three times (form line, clash, break).

## What it changes in making a scene

Asked by the owner on 26 December. A proposal, not built. Read from today's code and scene files; the times are from the prototype.

**The making gets hardly harder, the drawing gets much harder.** One unit is one object, like a counter today, and its blocks are worked out by a formula.

| Step | Today | With blocks |
|---|---|---|
| Facts, beat sheet, script, voice, sound | | Unchanged |
| Storyboard | Names an element, a side and a place | The same, plus the kind of troops and what the ground does (hides, narrows, carries). Its stills are drawn in the new look |
| Scene file | Groups, places, times and intentions (march, cross, attack, retreat, hold, camp) | Keeps its form. A unit also gets its front width, its facing and the kind of troops. New intentions: form line, give way, break, hide, circle, throw |
| Elements | `counter.foot`, `.horse`, `.column`, `.hero`, `fight` | Block units per kind, the round piece, the portrait, the guard. `counter.column` falls away: a marching unit becomes a column by itself. `fight` moves blocks instead of cracking a counter |
| Checks | A counter's point stands on land, a ship on water, nothing moves too fast | The whole area of a unit is checked, also on slopes and the width of a path; hiding needs a wood or a gully |
| The owner's editing | Drag, retime, replace | The same, plus a handle to turn and one to widen. Single blocks cannot be moved |
| Drawing | Canvas 2D, flat | A 3D ground with shadows and trees, in the editor and in the film |

**The large part is the renderer.** Today's drawing cannot do real shadows, or trees that cover a unit. Recommended: one WebGL renderer for editor and film (option E of [editor-performance](https://github.com/ChrisKre/hannibal-studio/pull/440), trial [#438](https://github.com/ChrisKre/hannibal-studio/issues/438)), because two would mean building this look twice. That page recommended repairing Canvas 2D first; with the old look replaced, only the repairs that are not about drawing it still pay.

**What it could cost to draw**, reckoned from the prototype (5.1 s a frame and browser at 1920 × 1080, four at once, no graphics card, nothing tuned): a film of 20 minutes at 30 frames a second is 36,000 frames, so about 13 hours at 1080p, and about four times that at 4K if time grows with the pixels. Today's look at 4K takes about 12 hours in the cloud by the same reckoning (3.65 s a frame, three at once). A graphics card should make it much faster, but that is **not measured**. In the editor it has never been tried.

**The risk is the ground.** Close scenes need finer heights ([#410](https://github.com/ChrisKre/hannibal-studio/issues/410), [#408](https://github.com/ChrisKre/hannibal-studio/issues/408)) and trees placed for each stage.

**Order proposed:**

1. Trial: the close Rhône crossing (`rhone-uebergang-nah`), drawn by the new renderer from its real scene file, and timed on the owner's PC in the editor and as film. Drawn on 26 December; the PC's numbers are missing: [block-renderer-trial](block-renderer-trial.md).
2. The renderer for editor and film.
3. Block units, round pieces and the portrait in the element catalogue, with the new intentions and checks.
4. The handles in the editor.
5. The other Rhône scenes and the campaign map.

## The terrain

Measured heights of the same Alpine valley, raised 1.55 times, with cliffs in ink, a low sun, long shadows, and mist in the gorge. Seen at 60 degrees, no tilting. Squares lie on the slope and tilt with it.

## Measured

- 5.1 s a frame and browser at 1920 × 1080 (drawn 1.2 times larger), four browsers at once on 4 cores without a graphics card. The trees and the shadows cost most; neither was optimised. In the second round, with only the trees near the picture drawn, 2.5 s at 1120 × 630 (drawn 1.25 times larger), four browsers at once.
- Third round, 1120 × 630 (drawn 1.25 times larger), four browsers at once: 0.7 to 1 s a frame on open ground and the campaign map, 1.5 s in the mountains, 2.6 to 3.6 s among many trees.
- Not measured: the owner's PC, 4K, whether two runs give the same bytes, the pace rule for the march and the charge.

## Rules this needs

- **A square is not a number of men**, and a fallen square is not a loss. As with counters, one unit is one body the sources name. The viewer may still count, so where no source tells losses, squares should be pushed and not fall.
- Who gives way and who breaks is a claim and needs a fact.
- One empire, one colour, on squares too. The green and red here are brighter than the decided ones.

## Weak points

- Units in the shade of a cliff are hard to read, also with the little light of their own they got in the second round.
- On a very wide map (640 km across) the kinds of troops can hardly be told apart; the side can.
- In a dense fight the marks break up, and the two sides are then told apart by colour alone.
- Straight, even ranks can look stiff when a unit turns.

## Questions for the owner

Answered on 26 December: the unit is D, the commander is 1, all rules of the third round hold, archers wait, and a real passage of an episode comes next.

Open:

1. The gilded realms on the campaign map (8 December) have not been tried in this look. Recommended: keep their colours and borders, and redraw them in the new light.
