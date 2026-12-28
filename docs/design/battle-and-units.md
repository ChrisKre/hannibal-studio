# Design topic: battles and units (workshop A)

**Status: decided, being built.** A2 to A4 were decided as recommended here on 27 December 2026, 18:07; at 18:13 also that every block carries its unit's sign in battles. Decided by the owner on 27 December 2026 ([decisions](../decisions.md)): fights are slow and heavy at the tempo of the test clip; only deciding fights get their full length; weapons and shields appear only when the camera is close; the Rhône film's basic fights come first, shield walls and large battles are designed now and built for Cannae. Tracking issue [#503](https://github.com/ChrisKre/hannibal-studio/issues/503).

How units look: [style guide](../style.md#the-pieces). What a unit is and how it is edited: [square-formations](square-formations.md). Positions in terrain: [sieges](../features/sieges/README.md).

## A1 Tempo ([#501](https://github.com/ChrisKre/hannibal-studio/issues/501))

The test clip is one fight at the tempo proposed for the film: 84 seconds, the attack at the Rhône with the studio's voice, sound and music. The prototype is `scratch/tempo/`; the studio's own engine is `src/scene/battle.ts` (#510, [how a scene uses it](../features/scenes/formats.md#battles-block-by-block)), first used for the beat `von-hinten`.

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

All speeds stand in one small file, `data/battle-tempo.json`: walking, charging, fleeing, weight, turning, beat of the blows, falling. A change there changes every fight, and no scene is touched. Scenes say **what** happens and when lines meet, give way and break; they do not say how fast a block moves. A scene whose times leave too little room for the tempo is named by the pace check instead of being raced.

**How it is worked out:** the prototype follows every block from the first second in fixed steps of a thirtieth of a second. The same scene gives the same film, but second 60 needs the 60 seconds before it (2 seconds of computing for the whole fight, once per change). It gives the living lines of the clip. Today's formula (each second on its own) can wheel and lean, but not fill gaps or give way to a neighbour. That bends the building rule "a frame follows from the scene file and its second alone": it stays true in its result, not in its way.

## A2 How units meet, die and help each other (decided)

Clips: the owner's report links them. The prototype that drew them is in [`scratch/drills/`](../../scratch/drills/README.md); nothing of it is in the studio.

### Dying

Four ways side by side, each pair losing the same blocks at the same seconds:

![A fallen block lies, sinks after five seconds, breaks into pieces, or fades](battle-and-units/dying.jpg)

| Way | What the viewer sees | Judgement |
|---|---|---|
| **Lies** (tips over, dark and flat) | The ground between the lines fills; when a line gives way, its dead show where it stood | **Recommended.** The only way that still tells of the fight when it is over |
| Sinks after five seconds | The same at first, then clean ground | For long shots with several fights in one place |
| Breaks into pieces | A toy comes apart; the shards draw the eye away from the lines | No. It also costs six blocks for one |
| Fades (today) | The block is gone before it is noticed | No |

The drawback of lying: after a big fight the ground is full, and a viewer may count. That is why the words never say "one block is so many men" in a battle scene. Cannae with about 600 blocks on the ground has not been tried.

### A clash in five phases

| Phase | Seconds | Seen | Needs |
|---|---|---|---|
| Closing in | 4 to 10 | Marching pace, the last stretch faster, front ranks reach each other | – |
| Holding | 10 to 40 | Single blows along the front, the line shifting to and fro, gaps that are filled | Who holds: a fact, or `assume` |
| Giving way | 5 to 15 | One side goes back step by step and leaves its fallen in front of it | A fact or `assume` |
| Breaking | 3 to 6 | The rear turns first, the unit falls apart from behind | A fact |
| Pursuit, or standing still | 5 to 15 | The winner follows, or closes its ranks and stays | A fact or `assume` |

A skirmish of 15 to 20 seconds has only closing in, a short holding and breaking.

### What units do to each other

| Movement | Tried | Needed by |
|---|---|---|
| Attack from the front, giving way, breaking | Tempo clip | Rhône |
| Attack from behind while the front is busy | Tempo clip | Rhône |
| Horse strikes a flank; the outer file turns to face it | Clip `flank` | Rhône skirmish, Trebia, Cannae |
| Horse rides off, gathers and strikes again | Clip `flank` | The same |
| A fresh unit closes up behind a worn one | Clip `reinforce`. The two do not yet become one unit with one mark | Trebia, Cannae |
| The front line goes back through the gaps, the second takes its place | Clip `relief` | Trebia, Zama. The gaps are backed by Polybius 15.9, where the staggered order is the usual Roman one; the exchange itself needs a passage before a film shows it |
| Swarms of light horse that throw and turn away | Not tried | Rhône skirmish; #421 for the light troops |
| Elephants among foot | Not tried | Trebia, Zama |
| A ring that shrinks from outside | Shape only | Cannae (fact `romans-circle-shrinks`) |

![Horse strikes the flank, the outer file turns](battle-and-units/flank.jpg)

![The front line goes back through the gaps, the second takes its place](battle-and-units/relief.jpg)

**The scene names the movement, the studio works out the blocks.** The agent or the owner says "this unit reinforces that one at second 40"; the way, the pace and the places in the ranks follow. That is the wording for the verbs of #303 and #457.

### Levels of detail

| Picture | What is drawn | What moves |
|---|---|---|
| Campaign map | Blocks, one for 1,000 men; no weapons | The army as a whole; blocks leave it and it closes up |
| Battle, 2.5 to 15 km wide; a fight at least 4 km (28 December) | Units with their mark | Steps, blows, falling, gaps that are filled |
| Close, under 2.5 km: the exception | The same blocks, larger, with shield and weapon in the front rank | The same; the blow is made by the weapon |
| Very close, under 1 km | As close | True pace. Not tried |

What it costs to draw, on this machine without a graphics card, 1280 × 720: a clip with 75 to 200 blocks takes 1.0 to 1.25 seconds a picture, 1.13 with shields and weapons. The ground costs most; the number of blocks hardly counts up to there. Shards for every fallen block would be the dearest detail, so they are left out.

## A3 Changing a unit (decided)

### What a scene may set

| Setting | Values | Rule |
|---|---|---|
| Side | The people of the catalogue | Colour follows; one side, one colour |
| Troops | Foot, light, horse, Numidian horse, elephants, legion, Gauls | Shape, spacing and pace follow |
| Front | Number of files | Depth follows from the number of blocks |
| Shape | Line, column, staggered (legion), wedge, crescent, ring, loose | The blocks walk to their new places in four to six seconds; it looks untidy in between, and in the prototype the mark on top stays scrambled afterwards. The studio must give the mark by place, not by block |
| Spacing | Close, usual, loose | Three steps, no free number |
| Equipment | From a short list, by people and year | Shown only close; needs a source for that army |

![Eight shapes of one and the same unit](battle-and-units/shapes.jpg)

![One unit goes from line to column, to staggered order, to ring](battle-and-units/reshape.jpg)

**Not free:** the number of blocks in a battle scene follows from the ratio (A4), and a shape that claims something (wedge, ring, crescent) names a fact or says `assume`.

### Weapons and shields when the camera comes close

Two things happen without a jump:

1. **The blocks grow.** Today a unit keeps its size on the picture when the camera is nearer than about 6.4 km, so one can never come close. Proposal: nearer than that a block keeps its size on the ground (about 47 m), so it grows like everything around it (#416).
2. **Shield and weapon unfold** from the front of the block while its width grows from 26 to 48 layout units, which is between 2.3 and 1.25 km of picture width. Only the front rank carries them; when a man in front falls, the next one takes up his shield as he steps forward.

![On approach the front rank gets shields and weapons](battle-and-units/approach.jpg)

![Romans, Gauls, Carthaginian foot, and Libyans in Roman arms](battle-and-units/kinds.jpg)

The shields lean back a little, or the high camera would see only their edge. The three shapes (long Roman, long Gallic, round) are the prototype's drawing; each needs a source before release. The Libyans with Roman arms at Cannae have one (fact `libyans-in-roman-arms`).

### Shield wall: which army has a source

![Tight line, shields in front, shields overhead](battle-and-units/wall.jpg)

These are readings, not facts yet; the research goes through the usual steps before any film uses them.

| Army and place | What the source says | So the film may show |
|---|---|---|
| Gauls at the Rhône, 218 BC | They clash their shields over their heads and shout (fact `shouting-on-both-banks`) | Shields raised in the noise; **no wall** |
| Romans at Cannae, 216 BC | Maniples closer and deeper than usual (Polybius 3.113, fact `maniples-deeper-than-usual`) | A tight, deep block; **no wall** |
| Libyans at Cannae | Roman arms; no word on locked shields | A tight line |
| Romans at New Carthage, 209 BC | At the gate they "locked their shields above their heads" (Polybius 10.14). **Found on 28 December 2026: "above their heads" is the translator's; the Greek (συμφράξαντες) says only that they closed up together** (fact `new-carthage-gate-hacked`) | Decided: shields overhead. By the Greek: a tight group at the gate. Open until the owner decides ([#513](https://github.com/ChrisKre/hannibal-studio/issues/513)) |
| Romans at Capua, 211 BC | They stand under javelins behind their heavy shields (Polybius 9.3) | Shields in front, standing still |
| Gauls at Sentinum, 295 BC | A close front behind shields (Livy 10.29, read only in a summary, not in our library) | Nothing yet; another war |

**My view against the plan:** decision 5 designs shield walls for Cannae. I found no source for one there. I propose tight, deep lines at Cannae, and the raised shields as a piece of their own for New Carthage.

## A4 How many blocks (decided, built)

Built with [#502](https://github.com/ChrisKre/hannibal-studio/issues/502) in `src/scene/counts.ts`; how a scene says it: [content](../features/scenes/formats.md#scenes-contentscenesidjson). First used in the beats `was-noch-kommt`, `der-aufbruch` and `der-fluss`. Not built: the blocks of a rival number lying flat beside the army, and the check of the ratio in battle scenes; no scene needs either yet.

### The rule of 2 % does not hold with 1,000 men a block

If a whole army stays 2 % of the picture's width, 90 blocks are 4 pixels each in a 1080p film. They cannot be told apart, and the army with 20 blocks is as large as the one with 90: the loss is invisible.

![Left: the whole army 2 % wide. Right: every block the same size](battle-and-units/count-rule.jpg)

**Proposal: every block has the same size on the picture, 0.5 % of its width** (about 10 pixels in 1080p). The army is as large as it is strong: 90 blocks are about 5.6 % wide, 50 are 4.5 %, 38 are 4 %, 20 are 2.8 %. This changes the size decided on 26 December (a unit 2 %, a city 3.4 %).

**The drawback:** Hannibal's army at the Ebro is wider than Rome or Carthage, and covers ground that it did not cover. It must stand clear of coasts, names and cities. Two armies of 80 blocks do not fit side by side at the same place; there the film goes to the battle scene.

### The cases

| Case | Rule | Drawback |
|---|---|---|
| Horse | One longer block for 1,000 riders, on both wings; in the column in front and behind | 6 blocks of horse look like more than 6 of foot |
| Elephants | One block with tusks as a sign that there are some; the number stands in words | It is not to scale, and must never be counted along |
| Fewer than 1,000 men | One small piece with its number in words. The size says nothing: 500 Numidians and 300 Romans look alike, and the battle scene shows them as 10 against 6 | An exception the viewer has to accept |
| Rounding | To the nearest thousand; the film's text shows the source's number | Small losses are not seen |
| Sources disagree | The film follows one named source through a whole march (Polybius here). If the voice names the other number, those blocks lie flat beside it for a moment | Needs a line in the script |
| Sources are silent | A slab without single blocks | A slab must not look like a number; the voice says "how many, nobody knows" |
| On the march | Three files, horse two abreast; the length shows the size | Bends need care: in the prototype blocks overlap at a sharp one |

![Small pieces, and an army counted, unknown and disputed](battle-and-units/count-small.jpg)

![38 blocks of foot and 8 of horse on the march](battle-and-units/count-column.jpg)

**What the numbers hide:** between the Ebro and the Pyrenees Hannibal's foot goes from 90,000 to 50,000. Polybius says that 10,000 stay with Hanno and as many are sent home (fact `polybius-sent-home-by-design`). About 20,000 are missing without a word. In the clip these blocks sink into the ground, and the voice should say that the sources do not explain it.

### Battle scenes: the ratio

A unit has 25 blocks of foot or 12 of horse today, whatever its size. **Proposal: the ratio is kept by the number of units, and a unit may have fewer or more blocks where that is not enough.** The check compares both sides with the facts and complains when the ratio is off by more than a tenth.

![Cannae's ratio: 16 units of Roman foot against 8, 30 blocks of horse against 50](battle-and-units/ratio-cannae.jpg)

The picture shows Cannae's numbers after Polybius (80,000 against 40,000 foot, 6,000 against 10,000 horse; facts `roman-army-at-cannae`, `punic-army-at-cannae`) on the Rhône's ground, as a test only. How the troops split between wings and centre is my guess.

### How the viewer learns it

Once, in the first film that has the campaign map: at the Ebro the words "1 Block = 1.000 Mann" stand beside the army for a few seconds, then the blocks leave one group after the other while the voice names them. In battle scenes there is no such line, and the voice speaks of the ratio ("twice as many"). After the first film the line comes back only when a new army is counted.

## First stories, in this order

The owner said yes to 1, 2 and 3 on 27 December; all three are built.

1. [#510](https://github.com/ChrisKre/hannibal-studio/issues/510) The Rhône's fights at the decided tempo, every block followed. The film needs it first.
2. [#502](https://github.com/ChrisKre/hannibal-studio/issues/502) One block for 1,000 men on the campaign map, with the army that shrinks.
3. [#511](https://github.com/ChrisKre/hannibal-studio/issues/511) The first skirmish, 500 against 300: the first fight of horse.
4. [#416](https://github.com/ChrisKre/hannibal-studio/issues/416), then [#512](https://github.com/ChrisKre/hannibal-studio/issues/512) Units that grow when the camera comes near, then shields and weapons.
5. [#456](https://github.com/ChrisKre/hannibal-studio/issues/456) and [#457](https://github.com/ChrisKre/hannibal-studio/issues/457) Front, shape and actions in the editor, once the fields exist.

For Cannae later: the big manoeuvres ([#304](https://github.com/ChrisKre/hannibal-studio/issues/304)), light troops ([#421](https://github.com/ChrisKre/hannibal-studio/issues/421)), and the sources ([#513](https://github.com/ChrisKre/hannibal-studio/issues/513), small, may run any time). The motion measures ([#309](https://github.com/ChrisKre/hannibal-studio/issues/309)) take over the guard "every 15 seconds something new".

## Not tried or not known

- Fights of more than six units at once, and the time to work out Cannae.
- Elephants among foot, light horse that throws, the true pace very close.
- Nearly all lengths and paces are judged by eye on short clips; the owner has judged only the tempo clip.
- The clips use the prototype's ground at the Rhône for every situation, also for Cannae's.
