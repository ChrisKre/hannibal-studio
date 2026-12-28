# Design topic: troops in the terrain (workshop C)

**Status: decided 28 December 2026, all as recommended ([log](../decisions/2026-12.md#28-december-2026-places-over-time-cities-in-the-land-troops-in-the-terrain)); not built yet, except the straight rows.** Workshop C of [#503](https://github.com/ChrisKre/hannibal-studio/issues/503), 27 December 2026. Decided before it: units stand on the walls of Saguntum ([sieges](../features/sieges/README.md)); tempo and fights as in [battles and units](battle-and-units.md). The pictures come from a throw-away copy of the studio, but with its real renderer and its real fights.

## The idea: a position is raised ground

A block already stands on the land's height and tilts with its slope. So a wall or a rampart does not need a new kind of unit. **It is a piece of land that the scene adds, with a top one can stand on.** Units then walk up to it, stand on it, fight from it, fall on it and leave it with the movements that exist.

This held up in the test: neither the movements nor the fights had to be changed for any of the pictures below. Only the ground under the blocks was.

![A camp's rampart: manned, then stormed](troops-in-terrain/rampart.jpg)

![A manned wall with a breach](troops-in-terrain/wall.jpg)

## How a unit takes a position

| Question | Proposal |
|---|---|
| How it stands | One file on a wall, up to two ranks on and behind a rampart; four blocks on a tower. Front to the outside |
| How it arrives | It walks up from the inside at marching pace. On a wall it needs a stair or a tower, so it starts there |
| How it leaves | The same way back; or it breaks and flees over the inside |
| How it is attacked | At a **gate or breach** as in any fight. At a **rampart** the attacker stays one step lower, at the ditch. At a **whole wall** only with ladders, a ram or a tower; without them the attacker keeps his distance |
| Who has the advantage | The picture shows it by height only. Who holds and who gives way follows from a fact or `assume`, as in every fight |
| How it stays readable | Defenders one block higher than attackers, bank and wall in earth and stone, never in a side's colour; nothing of the structure in front of the defenders |

## The kinds of position

| Position | Needed by (episodes) | How it is made |
|---|---|---|
| **Height** | Alps (4), Trasimene (7), Geronium and the narrow pass (8) | Exists: the real land |
| **Narrow way** | Alps (4), Trasimene (7), Campania (8) | Exists: the real land. The marching column must follow the valley as a line |
| **River bank** | Rhône (4), Trebia (6), Metaurus (22) | Exists, built for the Rhône |
| **Rampart** with ditch and stakes | Geronium (8), Cannae's camps (10), Capua (16, 17), Scipio's night attack (25) | One new piece: a line with a bank. The camp is that line, closed, with gates |
| **Wall** with towers, breach | Saguntum (2), Syracuse (13), Tarentum (14, 20), New Carthage (19) | The same piece in stone: higher, narrower, with towers |

So there are **two new pieces, not seven**: rampart and wall. Bulwark, palisade, camp and siege ring are the rampart with other numbers. The siege pieces of Saguntum (ram, siege tower, throwers) stay as decided.

![Heights: a unit waits above and charges down](troops-in-terrain/height.jpg)

![A narrow way: a column between two heights](troops-in-terrain/pass.jpg)

### Straight rows on uneven ground

The owner found the units on the hill cluttered (27 December). Three things bent them: a bump lifts a block up the picture, because the camera looks down slanted; every block tilted with the slope right under it; and waiting blocks drifted as much as fighting ones. Now ([#531](https://github.com/ChrisKre/hannibal-studio/issues/531)) a unit keeps its rows straight for the eye, leans only with the wide shape of the land, and stands nearly still while it waits. Each block still stands on the real ground.

![Before and after, on a hill and in a narrow way](troops-in-terrain/rows.jpg)

### Heights that look high

In the first test a hill hardly looked high from the high camera. Tried on the real Alps ground ([#525](https://github.com/ChrisKre/hannibal-studio/issues/525)):

| Tried | Result |
|---|---|
| **Low sun** (`golden`) | Works best. The valley lies in shadow, the heights stand in the sun, and the edge of the shadow shows how deep it is |
| **Raising the mountains less** (1.6 times instead of 3) | Needed. Raised three times, the near side of a valley hides its floor |
| **A lower camera** (47 instead of 60 degrees) | Dropped. The near slope covers the troops, and nothing is gained |
| **Lighter shadows, green meadows, grey rock** | Needed, or the troops are lost in the dark and the Alps look like a desert |

![A column in a valley of the Alps, attacked from the height](troops-in-terrain/alps.jpg)

A column keeps to the valley and beside the brook, and the check names blocks on steep rock.

## Wide map and close view

| | Wide campaign map | Close |
|---|---|---|
| Camp | The army stands inside a square bank | Bank, ditch, stakes, tents, troops on the bank |
| Siege | A ring of the besieger's blocks round the city (Capua, [campaign map](../features/campaign-map/proposal.md#cities-through-the-war)) | Wall, breach, engines |
| Height, bank, pass | Only by where the army stands | The real ground |
| Troops on a wall | No: too small | Yes |

![Wide map: an army in the open, two in camp](troops-in-terrain/camps-wide.jpg)

The camp on the wide map reads at once. It takes about 1.6 times the room of the army and may not stand across a coast, as the lower one does here.

## Saguntum: from the prototype to the renderer

1. Rampart and wall as pieces of land with a line, gates and towers, in the scene file and the check.
2. The siege stage of Saguntum: the hill from free height data, like the other stages.
3. A wall section that falls: the line gets a gap at a second of the scene, and rubble lies in it.
4. Ladder, ram, siege tower and throwers one by one, as scenes need them.

After step 1 every camp in the series can be drawn; Saguntum needs steps 2 and 3 as well.

## Facts to be researched

Every structure names a fact or says that it is a guess. What there is:

| Structure | What the project has | Missing |
|---|---|---|
| Camp ramparts | Roman: a square with streets, two hundred feet clear inside the palisade, each side dug by its own troops, light troops on the palisade and ten men at each entrance (`roman-camp-square`, `-empty-strip`, `-ditch-shared-out`, `-guards-on-the-palisade`); two consuls together make an oblong (`roman-camp-two-consuls`). Hannibal: ditch and palisade at Geronium, where the Romans pulled at the stakes (`hannibal-digs-in-at-geronium`, `romans-tear-at-hannibals-palisade`). The Romans attack his camp guard at Cannae (`roman-camp-assault-fails`) | How deep, how high and how many entrances (`roman-camp-measures-open`); the plan of a Carthaginian camp (`carthaginian-camp-plan-open`). Drawn, both are a guess |
| Heights | Hannibal charges down (`hannibal-charges-down`); four thousand hold the narrow way (`four-thousand-hold-the-pass`) | – |
| Saguntum's wall | – | [#472](https://github.com/ChrisKre/hannibal-studio/issues/472), Livy 21.7 to 21.14 |
| New Carthage: ladders against a high wall | Ladders break, the first men grow dizzy, beams sweep them down (`new-carthage-ladders-break`); a second wave with more ladders; five hundred men climb an empty stretch from the lagoon (`new-carthage-lagoon-party`); axes at the gate (`new-carthage-gate-hacked`). Livy: the ladders were too short (`livy-ladders-too-short`). Appian alone names engines | How high the wall was |
| Capua's siege lines | – | [#523](https://github.com/ChrisKre/hannibal-studio/issues/523) |

## Where I see it differently

- The owner's list names walls, ramparts, bulwarks and fortifications side by side. For the studio they should be **one thing with different numbers**. That is quicker to build, and all of them behave alike.
- **The Alps come before the walls.** The next film needs heights and a narrow way, no wall and no manned rampart. So I would first make the column follow a valley, and make heights look high.

## Proposed stories

| Order | Story | First needed by |
|---|---|---|
| 1 | [#525](https://github.com/ChrisKre/hannibal-studio/issues/525) A column follows its valley, and heights look high | The Alps (4) |
| 2 | [#526](https://github.com/ChrisKre/hannibal-studio/issues/526) Ramparts and walls are ground that troops can stand on | Geronium (8), or Saguntum (2) if it is made first |
| 3 | [#527](https://github.com/ChrisKre/hannibal-studio/issues/527) Facts for camps, ramparts and ladders | With story 2 |
| 4 | Sieges, as already planned ([#144](https://github.com/ChrisKre/hannibal-studio/issues/144), [#472](https://github.com/ChrisKre/hannibal-studio/issues/472)): falling wall, ram, tower, throwers | Saguntum (2) |

## Questions for the owner

1. **Treat positions as raised ground**, with two new pieces, rampart and wall? Recommended: yes. Drawback: a unit on a wall can only do what it can do on the ground; climbing a ladder needs a movement of its own.
2. **Attack on a whole wall only with ladders, ram or tower**, and only where a source names them? Recommended: yes. Drawback: fewer storms to show.
3. **A camp on the wide map as a bank round the army**? Recommended: yes. Drawback: more room.
4. **Order:** heights and the narrow way first, for the Alps; then the rampart, for Geronium and Cannae; the wall with Saguntum? Recommended: yes. Drawback: the siege of Saguntum, already accepted, waits longest, although it is episode 2.

## Not verified

- One clip and stills from one camera height; no ladder, no engine and no collapse was tried in the real renderer.
- Positions with corners were manned with one unit for each side. A unit that bends round a corner was not tried.
- Sizes are judged by eye: rampart a good block high, wall about two, towers three. Real walls were not that high compared with a man; a block has no fixed value in men.
- All places in the pictures are test places on the Rhône's ground. They show no historical fight.
