# Encounters: how troops move, meet and stand in the ground

**Two or more things on the map meet, and the picture shows what happens between them: they fight, give way, flee, or hold a height or a rampart.**

![A column in a valley of the Alps, attacked from the height](evidence/alps.jpg)

| | |
|---|---|
| **State** | Marching, columns, fights of foot and horse, falling and fleeing are built and used for the Rhône crossing. Ramparts that troops walk up to and man are built; storming one is not tried, and walls of stone are decided, **not built**. A whole encounter can be given as one short order |
| **Still open** | [proposal.md](proposal.md): the kinds of encounter that come later |
| **Decided in** | [decisions](../../decisions.md#battles) |

## What you see

**A unit is a group of blocks with one sign.** It marches, turns and fights as one thing, and every block is followed on its own way.

**A fight has five phases:**

1. **Closing in** (4 to 10 seconds): marching pace, the last stretch faster.
2. **Holding** (10 to 40): single blows along the front, the line sways, gaps are filled from behind.
3. **Giving way** (5 to 15): one side goes back step by step and leaves its fallen in front of it.
4. **Breaking** (3 to 6): the rear turns first, and the unit falls apart from behind.
5. **Pursuit or standing still** (5 to 15).

A skirmish of 15 to 20 seconds has only closing in, a short holding and breaking.

![Horse strikes the flank, the outer file turns](evidence/flank.jpg)

**The fallen lie where they fell,** dark and flat, until the scene ends. They still tell of the fight when it is over.

**Shown as blocks from beginning to end,** troops move as heavy things: ranks step one after another, a blow runs through the unit, and each kind fights its own way ([how](formats.md#blocks-with-weight)).

**On uneven ground** the rows stay straight for the eye, and each block stands on the real height. A column follows its valley.

**A fight is ordered in a few lines:** who meets whom, from which side, when they touch, who breaks when. The studio finds the steps, and a version number makes one fight look different from the next ([how](formats.md#who-meets-whom)).

![Attack from the flank, from the rear and from both sides: the trial](evidence/sides.jpg)

**Units go together.** Side by side they turn as one line, or go one behind the other, keep their front, or each for itself. From the march they go into the fight without a halt ([how](formats.md#going-together)).

**A rampart is manned.** A unit that walks up to one draws out along it in two ranks, stands higher and looks outwards. The bank can grow along its line, and stretches of it can fade to a thin line where the sources doubt it ([how](formats.md#a-rampart-in-a-scene)).

![Caesar's rampart at the Rhône grows, then keeps only parts of it: a test](evidence/rampart-rhone.jpg)

**Javelins and arrows fly.** They leave the men who throw, from a unit, a rampart or a ring of wagons, and stay stuck in shields and ground. They can nail two shields together, which the men then throw away ([how](formats.md#javelins-and-arrows)).

![Three tests: down the slope, from the wagons by night, from the rampart onto boats](evidence/volley-three.jpg)

**Drawn as real men,** each one goes his own way within the fight: he steps back facing the foe, falls after his neighbour, and runs when he sees the others run ([how](formats.md#single-men)).

## Rules

- **Who wins, who flees and who falls on whom is a claim.** It names a fact or says `assume`. So does a shape that claims something: a wedge, a ring, a crescent.
- **No number of blocks is a number of men** in a battle; only the ratio of the two sides is right. On the campaign map one block is 1,000 men.
- **A fight is slow and heavy,** and the picture is at least 4 km wide. Every speed counts in block lengths, not in metres, so it looks the same at every zoom.
- **Only fights that decide something get their full length,** 30 to 90 seconds. Four of them cost an episode about five minutes with little speech.
- **At least every 15 seconds something new happens** in a fight: a line gives way, a second enemy arrives, a unit breaks. No check counts this yet.
- **The scene says what happens, never how fast.** Where the time is too short, the check names it.
- **The same scene file gives the same film.**

## Decided, not built yet

| What | Issue | First needed by |
|---|---|---|
| **Walls of stone as raised ground,** the same piece as the rampart, higher and narrower, with towers and a breach; **a rampart that is stormed** ([how](formats.md#positions)) | [#526](https://github.com/ChrisKre/hannibal-studio/issues/526) | Geronium (8), or Saguntum (2) if it is made first |
| A wall that falls, ladder, ram, siege tower, throwers | [#144](https://github.com/ChrisKre/hannibal-studio/issues/144), [#472](https://github.com/ChrisKre/hannibal-studio/issues/472) | Saguntum (2) |
| More shapes than the closed line and the column: staggered, wedge, crescent, ring | [#303](https://github.com/ChrisKre/hannibal-studio/issues/303), [#304](https://github.com/ChrisKre/hannibal-studio/issues/304) | Trebia (6), Cannae (10) |
| A fresh unit closes up behind a worn one; two lines change places | [#304](https://github.com/ChrisKre/hannibal-studio/issues/304), [#513](https://github.com/ChrisKre/hannibal-studio/issues/513) | Trebia, Cannae, Zama |
| Units that grow when the camera comes near, then shields and weapons in the front rank. They would show only below 2.5 km, and fights are seen from 4 km, so this rests | [#416](https://github.com/ChrisKre/hannibal-studio/issues/416), [#512](https://github.com/ChrisKre/hannibal-studio/issues/512) | No film yet |
| Losses that carry over by themselves from one battle of a film to the next | [#539](https://github.com/ChrisKre/hannibal-studio/issues/539) | The first film where a unit fights twice |
| Light troops that throw and turn away, elephants among foot, troops that hide | [#421](https://github.com/ChrisKre/hannibal-studio/issues/421), [#303](https://github.com/ChrisKre/hannibal-studio/issues/303) | Trebia, Trasimene, Zama |

![A camp's rampart, manned, then stormed: a test](evidence/camp-rampart.jpg)

## How it is made

| What | Where | Exactly |
|---|---|---|
| Every block's way in a fight | `src/scene/battle.ts` | [Battles in a scene file](../scenes/formats.md#battles-block-by-block) |
| The weight of blocks, and what each kind of troops does its own way | `src/scene/block-moves.ts` | [Blocks with weight](formats.md#blocks-with-weight) |
| How units go along a way, together or one by one | `src/scene/lead.ts` | [Going together](formats.md#going-together) |
| Ramparts: their line, their height, who mans them, their pieces | `src/kits/rampart/` | [In a scene](formats.md#a-rampart-in-a-scene) |
| Javelins and arrows: who throws, where they strike, their look | `src/kits/volley/` | [Javelins and arrows](formats.md#javelins-and-arrows) |
| How the men of a block move one by one | `src/scene/men.ts` | [Single men](formats.md#single-men) |
| From the march into the fight | `src/scene/take-over.ts` | [Single men](formats.md#single-men) |
| Every man as he is drawn and measured | `src/scene/figures.ts`, `men-check.ts` | [Single men](formats.md#single-men) |
| From a short order to the steps | `src/scene/encounter.ts` | [Who meets whom](formats.md#who-meets-whom) |
| Every speed, horse with its own | `data/battle-tempo.json` | [Tempo](formats.md#tempo) |
| An army counted on the campaign map | `src/scene/counts.ts` | [How many blocks](formats.md#how-many-blocks) |
| Straight rows on uneven ground | `src/scene/block-rows.ts` | |
| How units look | `src/web/`, `data/block-style.json` | [Style guide](../../style.md#the-pieces) |
| Too fast, too close, on steep rock, in water | `npm run check` | [Scenes](../scenes/formats.md#scenes-contentscenesidjson) |

## Other features

- **Needs:** the [scene](../scenes/README.md) that says who meets whom, [facts](../facts-and-library/README.md), the [ground](../map-and-terrain/README.md), the [renderer](../renderer/README.md).
- **Used by:** [sieges](../sieges/README.md), the [campaign map](../campaign-map/README.md) (how an army is counted), [voice and sound](../voice-and-sound/README.md) (the clash).
