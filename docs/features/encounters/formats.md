# Encounters: the exact rules

Decided by the owner on 26, 27 and 28 December 2026 ([decisions](../../decisions.md#battles)). How a scene file writes a battle down stands with the [scenes](../scenes/formats.md#battles-block-by-block). How the pieces look and their sizes: [style guide](../../style.md#the-pieces).

## What a unit is

- **Block = troops, round piece = one person, portrait = a main character.** A round piece carries a sign (messenger, scout, standard bearer, guide) or a letter for a named person.
- **A unit stays one thing.** Its blocks are never placed by hand: each one's place follows from the unit's settings and the second.
- **Hannibal's guard: eight small gold-rimmed blocks,** four on the campaign map. They ride before and behind him, stand in a ring when he halts, and open it for a messenger. No fact describes his guard, so it is marked as a guess.
- **Hiding:** the blocks go dark and flat, and trees or rocks cover them. A dashed line shows the viewer where they are.
- **Ground:** a block stands on the real height, sinks when it swims and leaves a trodden trail. A narrow path makes two files.
- **Losses:** where no source tells them, blocks are pushed and do not fall.
- **Front:** a scene sets the number of files; the depth follows from the number of blocks.

| Kind | Blocks | Moves | Rests on |
|---|---|---|---|
| Foot | 25, closed, the cross | Slowly, in line, pushes | [punic-line-at-cannae](../../../content/facts/punic-line-at-cannae.json) |
| Light troops | 12 small, loose, a dart | Out in front, throw, fall back | [cannae-cavalry-fight-on-foot](../../../content/facts/cannae-cavalry-fight-on-foot.json) |
| Balearic slingers | As light troops, a stone | Low, fast stones | [africa-spain-troop-exchange](../../../content/facts/africa-spain-troop-exchange.json) |
| Heavy horse | 12 long blocks, the slash | Fast, in a mass, around the flank | [hasdrubal-turns-on-the-rear](../../../content/facts/hasdrubal-turns-on-the-rear.json) |
| Numidian horse | 12 small long blocks, loose | Circle, throw, turn away, never close up | [numidians-keep-allied-horse-busy](../../../content/facts/numidians-keep-allied-horse-busy.json) |
| Elephants | 4 large blocks with tusks | Heavily, push others aside | [livy-column-order](../../../content/facts/livy-column-order.json) |
| Baggage | Small crates in a long line | Cannot fight | [column-attacked](../../../content/facts/column-attacked.json) |
| Legion | 9 groups of 4 with gaps, like a chessboard | In groups; gaps close in the fight | Cannae was deeper than usual: [maniples-deeper-than-usual](../../../content/facts/maniples-deeper-than-usual.json) |
| Gauls | As foot, heights a little uneven | As foot | The unevenness is a drawing choice |

No archers: no source in the library names them ([#421](https://github.com/ChrisKre/hannibal-studio/issues/421)). Roman horse and Roman light troops use the same shapes in red. These numbers of blocks mean nothing by themselves.

## Tempo

All speeds stand in `data/battle-tempo.json`; a change there changes every fight, and no scene is touched.

| Camera | Marching | Charging | Fleeing | Steps |
|---|---|---|---|---|
| Campaign map | At most 20 layout units a second (the check still allows 32); the march is a sign for days | – | – | None; the column slides |
| Battle (picture 4 to 15 km wide) | 0.8 lengths a second | 1.25, only for the last stretch | 1.5 | One step for every length walked; who stands, stands |

**What makes it heavy**, in the order of effect:

1. A block gathers way and comes to rest over about a second; it never starts or stops at once.
2. Blows are slow and rare: every 3 to 4.5 seconds for each block, quick forward, long back.
3. The line gives ground over 8 to 10 seconds, and the other way again.
4. A fallen block stays on the ground, and the one behind it steps up two seconds later.

A beat with a fight gets a time of its own, longer than its words, and each sentence a second at which it starts. A boat in view crosses once, in 5 to 11 seconds.

**How it is worked out:** every block is followed from the first second in fixed steps of a thirtieth of a second. So second 60 needs the 60 seconds before it, worked out once per change (2 seconds for the fight on the bank).

## Going together

Holds for every battle with a `version` (`src/scene/lead.ts`). Units on a march follow one point that always goes where it looks; the blocks behind tread where the first ones trod.

| `bends` | On screen | What the viewer sees | Good for | Limit |
|---|---|---|---|---|
| `wheel` (the usual) | Als Reihe schwenken | The whole line turns as one, the outer end walks the longest way | A wide field, coming on for a battle | The bend needs a radius of half the line and 2.5 block lengths. The check names a line that is too wide for its way |
| `file` | Hintereinander | One unit behind the other, the outer one first; at the end they form their line again | Long, narrow or winding ways | The last arrives about 15 seconds after the first |
| `front` | Front behalten | The line shifts and looks the same way all along | A short way sideways | On a long way it looks like sliding |
| `each` | Jede für sich | Every unit takes the bend for itself, their places to each other stay | Loose troops, horse | Needs gaps of about half a unit, or corners overlap |

- **Turning round** needs no word: whoever is sent to a place behind him turns about, every block on its own spot, and the last rank is the first.
- **Another way in the middle:** a second `march` step while they are still going takes them on without a halt.
- **Into the fight:** march and attack are one movement. Foot goes at a walk and faster only over the last 5 to 6 block lengths; its front comes on in a straight row. The line that is struck gives a good half length and comes back.

![The same bend taken in four ways](evidence/four-ways.jpg)

## Who meets whom

`src/scene/encounter.ts` turns `meet`, `ends` and `losses` into steps. What a battle writes down itself in `steps` wins: for a unit with its own `lose` or `give` none is made up.

| Field | Says | Unless said |
|---|---|---|
| `version` | A whole number above 0. The same number gives the same fight. **Once a film is approved, its numbers stay** | It must be there |
| `meet[].units`, `on` | Who goes at whom: the first unit at the first foe, and so on; several may go at one | They must be there |
| `meet[].from` | `left`, `right` or `rear`, seen from the foe | The front |
| `meet[].contact` | The second of the first touch, hung on a beat | It must be there |
| `meet[].why` | One sentence on why it happened so. The editor asks for it when you make an attack by hand | Nothing; the check does not ask |
| `meet[].pace` | `walk` or `charge` | Horse charges, foot walks |
| `meet[].stays` | `true`: horse stays in the fight. Needs a fact, as at Cannae | It rides off, gathers and strikes again |
| `ends[]` | Which units break `at` which second, and `how`: `flee` or `withdraw`; `ways` out; `follow`: whoever fought them goes after them a little | The fight goes on to the battle's end; they leave to where nobody presses them |
| `losses` | Blocks that fall in all, by unit | 42 in 100 of a unit that breaks, 16 in 100 of any other |

- **The story fixes the moments, never the pace.** From the touch the studio reckons back when a unit sets off, plays the fight, and moves the start until they touch within 0.3 seconds. The check names a touch that is more than 1.5 seconds off.
- **Who marches past his foe turns about and comes back.**
- **What the version decides:** which unit arrives first (up to 1.6 seconds, when they do not come as one line), where and how far the line bends and sways, where along it blocks fall and in which bouts, at which end the flight begins and which way it goes.
- **Never by the version:** who meets whom and from where, the first touch, who breaks and when, how many fall.
- **Nobody falls before a foe has reached him.** Who finds no foe any more late in the fight falls in its first bout instead, so that the number stays. If that does not work either, the check says so.
- **A neighbour does not flee** because the unit beside him does. That would be an invented event; the order may say it.
- **A unit keeps what it has lost** within a battle. From one battle to the next the number of `blocks` is still written by hand.
- **Cost:** the big fight at the Rhône takes about 9 seconds to work out instead of 2.5, once per change.

## Blocks with weight

Holds for a scene whose `troops` are `blocks` from its first second to its last (`src/scene/block-moves.ts`; the numbers of each kind stand under `heavy_blocks` in `data/battle-tempo.json`). The scene file needs no new word: the same order gives this movement there, and the old one everywhere else.

| When a unit | Its blocks |
|---|---|
| Marches | Are lifted, brought forward and set down. The next rank follows about a quarter of a stride later, so a wave runs through the unit. Moved faster than 1.8 strides a second it steps lower, or it would flicker |
| Is struck first | Jump and tilt; the blow runs on from neighbour to neighbour and grows weaker. Horse strikes hardest |
| Gives ground | Go back in shoves of about half a block, each within 0.65 seconds, instead of sliding. How far and until when comes from `give` |
| Presses, or gives way | Lean in, or tilt back; most in the front rank |
| Is pressed from three sides or more | Close up by 8 in 100 |
| Loses one | It tips over its own edge, away from the nearest foe, and lies on its side without its sign. Horse goes over sideways |
| Breaks | Run one after another, from the rear and from the end that breaks first |

| Kind | Its own way | Rests on |
|---|---|---|
| Gauls | Each steps at his own beat; they run over the last 9 lengths at 1.6 lengths a second | A drawing choice |
| Legion | Its groups step in turn; the gaps shut one after another within about 2 seconds of the first touch | That gaps close in the fight is [the rule above](#what-a-unit-is); how they shut is a drawing choice |
| Heavy horse | Rocks as it gallops | A drawing choice |
| Numidians | Ride in a ring before their foe instead of standing at him | That they circle and never close up is [the rule above](#what-a-unit-is); the ring is a drawing choice |
| Elephants | Give way to nobody. Sent through a unit (`march` to a place behind it), they push its blocks aside; the ground shakes the ones nearby | A drawing choice. Who falls says `lose` alone |

- **The usual losses are reckoned for a whole side and rounded once,** then shared out. A written number stays as it is written.
- **Units on their way are as large as in the fight,** in a scene that has a battle.
- **Nobody stands in another:** whoever is shaken into his neighbour pushes him on. `tests/block-moves.test.ts` measures it, and that nobody jumps.
- **Not tried:** steep slopes, brooks, walls, light troops that throw and fall back. Javelins of the Numidians are written as a [volley](#javelins-and-arrows).

![An invented fight on the real ground at the Rhône](evidence/weight.jpg)

How to make it again: `node scratch/blocks/moves/studio.ts DIR`, then the film command it names. It writes invented scenes for a fight, an encirclement, elephants and Numidians.

## Single men

Holds for the look `men` (`src/scene/men.ts`); how a scene names its look: [renderer](../renderer/README.md). **The fight is worked out by blocks, whatever the look.** Each man then follows the way of his own block, with a delay of his own.

**From the march into the fight** ([#800](https://github.com/ChrisKre/hannibal-studio/issues/800), `src/scene/take-over.ts`): a battle gives its units places and sizes of their own. A unit that is in the picture when its battle begins starts from where its blocks stand, and goes to its place in the fight within 1.2 to 6 seconds, the farther the longer. At the end of a battle nothing of the kind happens: the marks stand again where the scene file puts them, so a battle lasts as long as its men are seen.

**What the film shows is one list** (`src/scene/figures.ts`): where each man stands, where he looks and how his legs go, after they have made room for each other. The renderer draws it and [the check](../scenes/formats.md#scenes-contentscenesidjson) measures it. **Legs step by the metres a man has really gone,** never by the clock.

| When the block | The man | How much |
|---|---|---|
| Goes ahead | Walks | |
| Is pushed back | Steps back and keeps facing the foe | From 109 degrees off where the block looks |
| Goes sideways | Turns towards his way, in a fight only a little | Up to four fifths of the turn |
| Turns on its spot | Follows it and does not turn by himself | |
| Fights in the front row | Goes at the foe and comes back, now one man, now the next. Both sides do it, whoever struck first | About half his room |
| Has no standing foe within 6 block lengths any more | Lowers his weapon and stops striking | Full up to 3 lengths, then less |
| Falls | Falls one after the other | Within 2.2 seconds |
| Flees | Sets off when he sees the others run, and leaves his row | Up to 2.2 seconds later, up to 1.5 places aside |

- **The same second gives the same men,** whatever was drawn before.
- **Counted men say nothing.** A block of foot is four men and a block of horse one rider, so one rider stands beside four men on foot. Only the ratio of the blocks is right.
- **What each look is for:** blocks for marches and maps, living mass for large fights from 4 km, real men for short closer moments. The check refuses a fight nearer than 4 km. Such a moment needs the owner's yes: its camera key says so in `nearer`, with the date, and it counts only while the look is `men` and until the next key.
- **What the men wear and carry** is a guess where no fact speaks: [the renderer](../renderer/README.md#what-no-fact-backs).

## How many blocks

**On the campaign map, where an army is shown as blocks,** every block has the same size, 0.5 % of the picture's width, and stands for 1,000 men. The army is as large as it is strong: 90 blocks are about 5.6 % wide, 38 are 4 %, 20 are 2.8 %. It must stand clear of coasts, names and cities; two armies of 80 blocks do not fit side by side at one place.

| Case | Rule | Drawback |
|---|---|---|
| Horse | One longer block for 1,000 riders, on both wings; in the column in front and behind | 6 blocks of horse look like more than 6 of foot |
| Elephants | One block with tusks as a sign that there are some; the number stands in words | It is not to scale, and must never be counted along |
| Fewer than 1,000 men | One small piece with its number in words. The size says nothing | 500 Numidians and 300 Romans look alike; the battle scene shows them as 10 against 6 |
| Rounding | To the nearest thousand; the film's text shows the source's number | Small losses are not seen |
| Sources disagree | The film follows one named source through a whole march. If the voice names the other number, those blocks lie flat beside it for a moment (**not built**) | Needs a line in the script |
| Sources are silent | A slab without single blocks | The voice says "how many, nobody knows" |
| On the march | Three files, horse two abreast; the length shows the size | Bends need care |

![Small pieces, and an army counted, unknown and disputed](evidence/count-small.jpg)

![38 blocks of foot and 8 of horse on the march](evidence/count-column.jpg)

**What the numbers hide:** between the Ebro and the Pyrenees Hannibal's foot goes from 90,000 to 50,000. Polybius says that 10,000 stay with Hanno and as many are sent home (fact `polybius-sent-home-by-design`). About 20,000 are missing without a word; the voice should say that the sources do not explain it.

**In a battle** the ratio is kept by the number of units, and a unit may have fewer or more blocks where that is not enough. A check that compares both sides with the facts, and complains when the ratio is off by more than a tenth, is **not built**.

![Cannae's ratio: 16 units of Roman foot against 8, 30 blocks of horse against 50](evidence/ratio-cannae.jpg)

**How the viewer learns it:** once, in the first film with the campaign map. The words "1 Block = 1.000 Mann" stand beside the army for a few seconds, then the blocks leave one group after the other while the voice names them. In battle scenes there is no such line, and the voice speaks of the ratio ("twice as many").

## Shields: which army has a source

![Tight line, shields in front, shields overhead](evidence/shields.jpg)

*From the trial of 27 December. The third one, shields overhead, is dropped.*

These are readings; the research goes through the usual steps before a film uses them.

| Army and place | What the source says | So the film may show |
|---|---|---|
| Gauls at the Rhône, 218 BC | They clash their shields over their heads and shout (fact `shouting-on-both-banks`) | Shields raised in the noise; **no wall** |
| Romans at Cannae, 216 BC | Maniples closer and deeper than usual (Polybius 3.113, fact `maniples-deeper-than-usual`) | A tight, deep block; **no wall** |
| Libyans at Cannae | Roman arms (fact `libyans-in-roman-arms`); no word on locked shields | A tight line |
| Romans at New Carthage, 209 BC | At the gate they "locked their shields above their heads" (Polybius 10.14). "Above their heads" is the translator's; the Greek (συμφράξαντες) says only that they closed up together (fact `new-carthage-gate-hacked`) | **A tight group with shields in front.** Decided on 28 December ([#513](https://github.com/ChrisKre/hannibal-studio/issues/513)); shields overhead are dropped |
| Romans at Capua, 211 BC | They stand under javelins behind their heavy shields (Polybius 9.3) | Shields in front, standing still |
| Gauls at Sentinum, 295 BC | A close front behind shields (Livy 10.29, read only in a summary, not in our library) | Nothing yet; another war |

## Positions

*Decided on 28 December; heights, the narrow way and the rampart are built; the wall, and storming either, are not.* **A position is raised ground:** a piece of land that the scene adds, with a top one can stand on. Units use it with the movements that exist.

| Position | Needed by (episodes) | How it is made |
|---|---|---|
| **Height** | Alps (4), Trasimene (7), Geronium and the narrow pass (8) | The real land |
| **Narrow way** | Alps (4), Trasimene (7), Campania (8) | The real land; the column follows the valley |
| **River bank** | Rhône (4), Trebia (6), Metaurus (22) | Built for the Rhône |
| **Rampart** with ditch and stakes | Geronium (8), Cannae's camps (10), Capua (16, 17), Scipio's night attack (25) | One new piece: a line with a bank. A camp is that line, closed, with gates |
| **Wall** with towers, breach | Saguntum (2), Syracuse (13), Tarentum (14, 20), New Carthage (19) | The same piece in stone: higher, narrower, with towers |

![A manned wall with a breach: a test](evidence/manned-wall.jpg)

| Question | Rule |
|---|---|
| How a unit stands | One file on a wall, up to two ranks on and behind a rampart; four blocks on a tower. Front to the outside |
| How it arrives | It walks up from the inside at marching pace. On a wall it needs a stair or a tower, so it starts there |
| How it leaves | The same way back; or it breaks and flees over the inside |
| How it is attacked | At a **gate or breach** as in any fight. At a **rampart** the attacker stays one step lower, at the ditch. At a **whole wall** only with ladders, a ram or a tower, and only where a source names them |
| Who has the advantage | The picture shows it by height only. Who holds and who gives way follows from a fact or `assume` |
| How it stays readable | Defenders one block higher than attackers; bank and wall in earth and stone, never in a side's colour; nothing of the structure in front of the defenders |

| | Wide campaign map | Close |
|---|---|---|
| Camp | The army stands inside a square bank, about 1.6 times its room, never across a coast | Bank, ditch, stakes, tents, troops on the bank |
| Siege | A ring of the besieger's blocks round the city ([campaign map](../campaign-map/proposal.md#cities-through-the-war)) | Wall, breach, engines |
| Height, bank, pass | Only by where the army stands | The real ground |
| Troops on a wall | No: too small | Yes |

![Wide map: an army in the open, two in camp](evidence/camps-wide.jpg)

**Order of building:** rampart and wall as pieces of land, in the scene file and the check; the ground of Saguntum from free height data; a section of wall that falls at a second of the scene; ladder, ram, tower and throwers one by one.

### A rampart in a scene

Scene list `ramparts`, on close ground only ([#788](https://github.com/ChrisKre/hannibal-studio/issues/788)):

`{ side, points, from, to, grow?, gaps?, forts?, size?, facts | assume }`

| Field | What it says |
|---|---|
| `points` | Two places or more: the line of its crest, corners rounded. **The ditch lies to the right** of whoever goes along it |
| `side` | Whose it is. Only the roofs of its forts have the side's colour |
| `grow` | Seconds it takes to rise from the first place to the last; without it, it stands at once |
| `gaps` | `[{ from, to, at?, seconds?, trace? }]`, `from` and `to` as shares of the length, 0 to 1. Without `at` the stretch is open from the start (a gate); with it the bank sinks away there within `seconds` (2). `trace`: a thin dashed line stays |
| `forts` | Where small forts stand on it, as shares of the length |
| `size` | How large its section is, 1 unless said |

- **Troops need no word for it.** A unit of foot or horse whose place comes near the crest draws out along it in two ranks; it closes up again when it leaves. Put its place on the line, clear of forts and gaps: nothing checks that. A fire, a person or a train stands on it too.
- **It leaves water free:** where its line crosses a river there is no bank.
- **Its section keeps its size on the picture,** as units do, while a battle keeps its metres. So a battle on a rampart fits it only at the width where both agree; nobody has drawn one yet.
- **Refused:** a line without a fact or `assume`, fewer than two places, a gap outside 0 to 1, more time to grow than it stands, a campaign map.
- **Invented:** its section, its stakes, how forts look and, unless a fact says so, where it runs.

![Soldiers come up from behind and spread along it: a test](evidence/rampart-climb.jpg)

### Javelins and arrows

Scene list `volleys`, on close ground only ([#804](https://github.com/ChrisKre/hannibal-studio/issues/804)):

`{ at, shooters, target | on, weapon?, count?, over?, seconds?, stuck?, pins?, holds?, facts | assume }`

| Field | What it says | Unless said |
|---|---|---|
| `at` | When arms go up. The first javelin leaves 0.8 seconds later, the first arrow at once | It must be there |
| `shooters` | The group that throws: a unit, one that mans a rampart, the armed men of a `wagon-ring`, a boat. In a battle its blocks throw | It must be there |
| `target`, or `on` | The group it is meant for, or a place | One of them must be there |
| `weapon` | `javelin`, `pilum` (the Romans' with its long iron, which bends when it strikes, so that the shaft hangs down) or `arrow` | `arrow` |
| `count` | How many are drawn, at most 150. It counts nobody | 50, arrows 40 |
| `over` | Seconds over which they leave: a short one is a volley, a long one goes on and on | 1.2 |
| `seconds`, `stuck` | Seconds in the air, and stuck | 1.7 and 6 |
| `pins` | Of the shields struck, the share (0 to 1) that a javelin nails to the next man's | 0: none |
| `holds` | About how many seconds the men shake such a shield before they throw it away | 3 |

- **Who throws:** the men nearest to the foe, one after another, each at someone near before him. About six in ten strike a shield and stay in it wherever its man goes; the others stick in the ground, or are gone in the water.
- **Nobody falls by a volley.** Who falls says the battle (`losses`, or a step `lose`).
- **Pinned shields** ([#823](https://github.com/ChrisKre/hannibal-studio/issues/823)): one javelin goes through the shields of two men side by side. They hang together, the men tear at them and throw them down before their feet, the javelin still in them. There they lie to the end of the scene, wherever the men go, and the men fight on without. Nobody loses his shield twice, also not to another volley. Where nobody stands beside a man, he loses his alone.
- **For every series:** each shield has the shape and colours of its side (`men` and `colours` in [`data/series.json`](../shared-studio/README.md#settings-of-a-series)). Foot, riders and the armed men of a ring of wagons can lose theirs; who sits in a boat keeps his. In the looks `blocks` and `mass`, where no man carries a shield, they show once they are thrown away; before that the blocks hide most of them.
- **Refused:** `pins` with arrows or onto a place, neither or both of target and place, a group that throws at itself, neither facts nor `assume`, a campaign map. Nothing checks how far the bodies stand apart; good pictures had 200 to 600 m.
- **Invented:** how many there are, how far they fly, whom they strike, how many shields are pinned and where they fall. Javelins are drawn longer and stouter than in life, and pinned shields a third larger than on the arm, or nobody would see them.

![Javelins fly down the slope into the closed line: a test](evidence/volley-slope.jpg)

![Pinned, thrown away, lying before the line, fought over: a test](evidence/volley-shields.jpg)

### An army makes camp

Scene list `halts`, in the look `men` only: on close ground, near or wide, and on the campaign map ([decision](../../decisions/2026-12-31-camp-comes-alive.md)). `npm run scene -- camps SCENE` proposes entries from the script's [list of stops](../scenes/formats.md#stops): for every army that rests long enough at a stop with `doing: "camp"`, ready as a batch for `npm run studio -- op`.

`{ groups, from, to, palisade, built?, done?, sleep?, wake?, on?, wood?, gates?, reach?, scale?, patrol?, facts | assume }`

On the campaign map the first four, and facts or a guess, are enough: `{ "groups": ["heer"], "from": "marsch +20", "to": "aufbruch -3", "palisade": true, "facts": ["…"] }`.

| Field | What it says |
|---|---|
| `groups` | Whose men make the camp. Close up they have arrived before `from` and stand still until `to`. On the campaign map they come and go unit by unit; each man begins when he is there |
| `patrol` | Horse who ride to and fro before the camp meanwhile |
| `built` | `true`: the camp stands from the scene's first second and the army only lives in it. Then no `done` |
| `on`, `reach` | The camp's middle, and how far its line lies from it, in heights of a man. Close up `on` is needed and `reach` is 24; up to 14 it is a small camp with small tents and a quicker day, which suits a wide battlefield. On the campaign map both are left out: the camp lies where the army stands, as large as its number of men needs |
| `from`, `done` | The men leave their ranks; the camp stands. At least 18 seconds, 9 for a small camp or on the campaign map. Without `done`: soon after half of the men have come |
| `scale` | Campaign map only: how large the camp and the men in it are against the men on the march, 0.3 to 1, 0.6 unless said. The men grow small as they settle in and large again as they march off, or a camp for a large army would be twice as wide as a large city ([sizes compared](evidence/halt-sizes.jpg)) |
| `sleep`, `wake` | They go to their tents (3 seconds after `done` or later) and get up (3 seconds after that or later). Without both they live by day: sit by the fires, fetch wood, mend tents, visit each other. The light of the hour is the scene's own `time` |
| `to` | Everybody stands in his ranks again, at least 14 seconds after `wake`, 9 for a small camp or on the campaign map. From then on the groups march as the scene says. On the campaign map units leave for their column some 2.5 seconds before the march begins: `to` lies before that. An army that is still there at the end of the scene gets a `to` after it |
| `wood` | Places where wood is fetched. On the campaign map chosen beside the camp |
| `gates` | Compass directions of the gaps in the line. Close up a key of the groups must lead them out through one. On the campaign map they lie where the army comes from and goes to |
| `palisade` | `true`: ditch, bank and stakes. `false`: tents and fires only |

- **What each man does:** he lays down shield and weapon, then digs, sets stakes, fetches wood or raises a tent. A few keep their arms and stand guard. In the evening they sit by the fires, most sleep in the tents. In the morning they strike the tents, take up their own shields and go back to their own places.
- **They are the same men** before, during and after. The list only says who does what, where and when (`plan.ts`); how a man walks stays with the troops, so soldiers who move differently one day can do the same work.
- **What stays:** ditch, bank, stakes and ashes stay to the end of the scene, the empty camp too. On the campaign map it keeps its ground: a wider picture later shows it smaller.
- **Water:** nobody digs, pitches a tent or lights a fire on it. **Slopes** are not refused; on the campaign map the camp moves up to half its size to get off a river, a lake or the high mountains.
- **From afar** fires light less, so that the camp does not glow by day.
- **Refused:** too short a halt (men would have to run), close up no wood or gate, one of `sleep` and `wake` without the other, neither facts nor `assume`.
- **Not checked:** whether the groups march out through a gate.
- **Invented:** who does which work, how many tents and fires there are, the shape of the line. That there was a camp and a palisade is the scene's claim and needs its facts.

![Digging, evening, morning, marching out: the trial](evidence/halt.jpg)

![Campaign map: living in the camp, on the march, building, night](evidence/halt-map.jpg)

The trials are made with `scratch/halt/clip.ts` (with `WIDE=1` as a battlefield 9 km wide) and `scratch/halt/map-camp.ts` (campaign map). A body that stands ready to march needs a march in before `from`, even before the picture opens, and a place to walk through if its way out turns sharply: else its men turn on the spot.

### What the sources give for structures

Every structure names a fact or says that it is a guess.

| Structure | What the project has | Missing |
|---|---|---|
| Camp ramparts | Roman: a square with streets, two hundred feet clear inside the palisade, each side dug by its own troops, light troops on the palisade and ten men at each entrance (`roman-camp-square`, `-empty-strip`, `-ditch-shared-out`, `-guards-on-the-palisade`); two consuls together make an oblong (`roman-camp-two-consuls`). Hannibal: ditch and palisade at Geronium, where the Romans pulled at the stakes (`hannibal-digs-in-at-geronium`, `romans-tear-at-hannibals-palisade`). The Romans attack his camp guard at Cannae (`roman-camp-assault-fails`) | How deep, how high and how many entrances (`roman-camp-measures-open`); the plan of a Carthaginian camp (`carthaginian-camp-plan-open`). Drawn, both are a guess |
| Heights | Hannibal charges down (`hannibal-charges-down`); four thousand hold the narrow way (`four-thousand-hold-the-pass`) | – |
| Saguntum's wall | – | [#472](https://github.com/ChrisKre/hannibal-studio/issues/472), Livy 21.7 to 21.14 |
| New Carthage: ladders against a high wall | Ladders break, the first men grow dizzy, beams sweep them down (`new-carthage-ladders-break`); a second wave with more ladders; five hundred men climb an empty stretch from the lagoon (`new-carthage-lagoon-party`); axes at the gate (`new-carthage-gate-hacked`). Livy: the ladders were too short (`livy-ladders-too-short`). Appian alone names engines | How high the wall was |
| Capua's siege lines | – | [#523](https://github.com/ChrisKre/hannibal-studio/issues/523) |
