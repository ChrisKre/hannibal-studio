# Design topic: battles and units (workshop A)

**Status: A1 decided, A2 to A4 open.** Decided by the owner on 27 December 2026 ([decisions](../decisions.md)): fights are slow and heavy at the tempo of the test clip; only deciding fights get their full length; weapons and shields appear only when the camera is close; the Rhône film's basic fights come first, shield walls and large battles are designed now and built for Cannae. Tracking issue [#503](https://github.com/ChrisKre/hannibal-studio/issues/503).

How units look: [style guide](../style.md#the-pieces). What a unit is and how it is edited: [square-formations](square-formations.md). Positions in terrain: [sieges-and-cities](sieges-and-cities.md).

## A1 Tempo ([#501](https://github.com/ChrisKre/hannibal-studio/issues/501))

The test clip is one fight at the tempo proposed for the film: 84 seconds, the attack at the Rhône with the studio's voice, sound and music. The prototype is `scratch/tempo/`; nothing of it is in the studio.

### What was wrong

- **Speed was one number for every distance:** a unit may cross 32 layout units a second (a fortieth of the picture's width). On a picture 3 km wide that is about 75 m a second.
- **Fights were over before they were seen.** In the scene `rhone-uebergang` the two fights last 5 seconds each, and the units reach each other, crack and run within the 20 seconds of the narration.
- **Blocks hop all the time**, about once a second, also in a unit that stands. It makes them look light.

### The rule (decided)

**Speed is counted in block lengths, not in metres.** The eye judges weight by how long a thing takes to pass its own length. One rule then holds at every zoom.

| Camera | Marching | Charging | Fleeing | Steps |
|---|---|---|---|---|
| Campaign map | At most 20 layout units a second (today 32); the march is a sign for days | – | – | None; the column slides |
| Battle (picture 3 to 15 km wide) | 0.8 lengths a second | 1.25, only for the last stretch | 1.5 | One step for every length walked; who stands, stands |
| Very close (a block larger than about 60 layout units) | True walking pace, 1.3 m a second | True running pace | | True step |

The very close row is reasoned, not tried: no scene has such a shot yet.

**What makes it heavy**, in the order of effect seen in the clip:

1. A block gathers way and comes to rest over about a second; it never starts or stops at once.
2. Blows are slow and rare: every 3 to 4.5 seconds for each block, quick forward, long back. In a line of fifteen something still happens every moment.
3. The line gives ground over 8 to 10 seconds, and the other way again.
4. A fallen block stays on the ground, and the one behind it steps up two seconds later.

### What does not hold at this tempo

| Movement today | At the slow tempo | What takes its place |
|---|---|---|
| Hopping in place | Looks nervous | Steps tied to the way walked |
| The whole unit leaning to and fro | Looks like a toy on a spring | Single blows along the front rank, the line shifting slowly |
| Cracking and coming loose | Used up after five seconds | Gaps that open and are filled, so the unit visibly shrinks |
| Fading out at death | Weightless; seen for a second and gone | Falling. Which way of dying is chosen in A2 |
| Boats rowing back and forth in 2.4 seconds | Impossible | One crossing for each boat in view, 5 to 11 seconds |

### Where the seconds come from

The narration of this fight takes 17 seconds. The clip gives it 84: the sentences stand at the turning points, and picture, sound and music fill the time between them. A beat gets a time of its own, longer than its words, and each sentence a second at which it starts.

- **A guard against boredom:** at least every 15 seconds something new must be seen to happen (a line gives way, a second enemy arrives, a unit breaks). The scene's check could count it.
- **The drawback:** four such fights cost an episode of 20 to 25 minutes about five minutes with little speech. So only fights that decide something get their full length; a skirmish gets 15 to 20 seconds.

### One place for the tempo

All speeds stand in one small file (in the prototype `scratch/tempo/tempo.ts`): walking, charging, fleeing, weight, turning, beat of the blows, falling. A change there changes every fight, and no scene is touched. Scenes say **what** happens and when lines meet, give way and break; they do not say how fast a block moves. A scene whose times leave too little room for the tempo is named by the pace check instead of being raced.

**How it is worked out:** the prototype follows every block from the first second in fixed steps of a thirtieth of a second. The same scene gives the same film, but second 60 needs the 60 seconds before it (2 seconds of computing for the whole fight, once per change). It gives the living lines of the clip. Today's formula (each second on its own) can wheel and lean, but not fill gaps or give way to a neighbour. That bends the building rule "a frame follows from the scene file and its second alone": it stays true in its result, not in its way.

## A2 to A4

Follow after the owner's answer on the tempo: how units meet, die, help each other and move (A2), their front, depth, equipment and shield wall (A3), and how many blocks an army has ([#502](https://github.com/ChrisKre/hannibal-studio/issues/502), A4).
