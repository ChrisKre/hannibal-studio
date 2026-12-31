# Style guide

How the videos look, so that twenty minutes of film look like one hand and nobody has to guess. **This page is for every series whose start page names the block style**; the map explainers choose a look per film ([their start page](../series/explainer/README.md)). Here there is **one look, the block style** (owner, 26 December 2026, [decisions](decisions.md)). The studio draws every scene in it ([renderer](features/renderer/README.md)). The looks before it are deleted ([#458](https://github.com/ChrisKre/hannibal-studio/issues/458)).

Each row says where it stands:

- **Decided**: the owner chose it.
- **Proposal**: a number from the pictures that the owner has seen but not fixed. It holds until someone brings a better one.
- **Open**: not clear yet. Do not build on it.

## The target

**Decided** (owner, 30 December 2026, [decisions](decisions.md#the-look)): this is where the picture of every war series is going, one workshop after the other ([#773](https://github.com/ChrisKre/hannibal-studio/issues/773)). **The light is built and is the default** in every war series, Hannibal and Caesar alike: no scene and no series has to set anything ([Light](#light)). Still to come: ground and trees, river, smoke and fire, signs, cities and camps as in this picture.

![The target: low warm sun on the fight at the Rhône, long shadows, dark land around it, one column of smoke](style/target.jpg)

A trial of the renderer drew it from the Rhône scene, second 351; the three signs were added for the trial. The trial's code is in commit `52afba4e`, a starting point for the workshops to come.

## The block style

**One set of numbers, one drawing code.** Colours, light, camera, sizes and marks are in `data/block-style.json`. Every new picture in this look, a storyboard's too, is drawn with the film's own code ([how](features/storyboard-and-elements/README.md#how-a-cards-picture-is-drawn)). Nobody starts a map, a ground or a set of troops of their own; what is missing is added to the studio. The older kit in `scratch/blocks/` knows only blocks and is kept for [the few things the studio cannot draw yet](../scratch/blocks/README.md).

| The one | Shows | Drawn by |
|---|---|---|
| Campaign map | From the whole western Mediterranean to one coast, about 300 km | [The renderer](features/renderer/README.md#the-campaign-map); rules in [campaign map](features/campaign-map/README.md) |
| Close ground | A river crossing, a march, a battle, on measured heights | [The renderer](features/renderer/README.md) |
| Siege | A walled city on its real hill | `scratch/blocks/saguntum/`, until the studio can; [sieges](features/sieges/README.md) |
| Set of troops and people | The pieces below | [The renderer](features/renderer/README.md#three-looks-for-troops); rules in [encounters](features/encounters/formats.md#what-a-unit-is) |

![The campaign map: realms, cities and the army at the decided sizes](style/map-wide.jpg)
![The same map closer: roads, villages, ships, the army on the road](style/map-near.jpg)
![Close ground in the low sun: the fight at the Rhône, from the film's own scene file](style/crossing.jpg)
![A siege: Saguntum](style/siege.jpg)

Only the picture of the close ground and the [four lights](#light) show today's light. The others on this page are older: they hold for shapes, sizes and colours.

### Ink plus depth

**Decided** (owner, 26 December 2026: "ink + depth! That's it!"): how the surface of everything is finished. It replaces the first finish of the block style. The owner said yes to the reference pictures on this page the same evening ("Yes, this is the look"). The kit draws them; the numbers are under `finish` in `data/block-style.json`. The studio draws it too, except stones on walls ([how](features/renderer/README.md), [the steps](features/renderer/proposal.md)).

| Part | Finish |
|---|---|
| Outlines | Thin ink. No hatching |
| Light on things | Soft, in place of three hard steps. One low sun and real shadows stay |
| Ground | Rock and grass have a grain that catches the light; hollows and corners are darker. Both maps |
| Trees | Fuller, leafy crowns |
| Walls | Courses of stone |
| Fire and smoke | Soft and glowing, no lumps with an outline |
| Blocks | Close up cut pieces with bright edges and a sign in relief ([the pieces](#the-pieces)) |
| Marks, colours, camera, dark mood | Unchanged |

![Mountains: snow, rock and grass on the measured heights](style/mountains.jpg)
![Fire and smoke: Saguntum falls](style/fire.jpg)
![Camps close up, whole and burning: an uneven palisade for Carthage and the Gauls, a square with ditch and streets for Rome](style/camp.jpg)

The camps are the owner's pick of 26 December. Their plan, size and number of tents are **invented**; a scene shows a camp only where a fact names one.

### The rules

| Rule | Standing |
|---|---|
| A dark, serious 3D ground seen from high above, with ink edges, one low sun and real shadows. The camera does not tilt | Decided |
| **Block = troops, round piece = one person, portrait square = a main character** | Decided |
| A unit is one thing made of solid blocks. In close pictures the front row carries the unit's mark, in a marching column every block (28 Dec); on the campaign map the mark lies once across the whole army (27 Dec). One unit is one body the sources name | Decided |
| A film shows its troops in one way from beginning to end, as small men ([decided](decisions.md#the-look)); blocks and the living mass stay as looks of the studio ([three looks](features/renderer/README.md#three-looks-for-troops)) | Decided 29 Dec |
| **On the campaign map 1 block stands for 1,000 men** ([#502](https://github.com/ChrisKre/hannibal-studio/issues/502), `src/scene/counts.ts`). **In battle scenes a block has no fixed value:** only the ratio between the two armies is right, and a fallen block is not a counted loss. Where no source tells losses, blocks are pushed and do not fall | Decided 27 Dec |
| Fights are slow and heavy: about 30 to 90 seconds each. True walking and fighting speed only very close up ([#501](https://github.com/ChrisKre/hannibal-studio/issues/501)) | Decided 27 Dec, the numbers wait for the tempo clip |
| **Fights are seen from a distance:** the picture is at least 4 km wide. The check refuses less (`nearest_km` in `data/battle-tempo.json`); the width itself stands in the scene file, `width_km` of each camera key. A short closer moment in real men needs the owner's yes, written in the camera key as `nearer` | Decided 28 Dec |
| Blocks carry weapons and shields only when the camera is close; a formation such as a shield wall needs a source for that army | Decided 27 Dec, not built |
| A city's normal size shows its historical importance and changes only with a fact. The story hides, shows, names, highlights or enlarges it for a moment | Decided 27 Dec |
| One empire, one colour, on every element | Decided 8 Dec, unchanged |
| Hannibal is a portrait with a guard of eight gold-rimmed blocks, four on wide maps. **No fact describes his guard: mark it as a guess** | Decided |
| Hiding: the blocks go dark and flat and trees or rocks cover them; a dashed line shows the viewer where they are | Decided |
| A block stands on the real height, leans with the wide shape of the land and not with every bump, so that a unit keeps straight rows ([#531](https://github.com/ChrisKre/hannibal-studio/issues/531)); it sinks when it swims, leaves a trodden trail and shares the sun. A narrow path makes two files | Decided |
| On the campaign map a unit stays closed and small, and one unit stands for the whole army. The kinds of troops appear when the camera is near | Decided |
| **Who leads an army on the campaign map is a standard flown from the side of a pole:** his portrait on the side's colour, or the first letter of his name, over a strip of parchment with name and number; an eagle and a straight end with a fringe for Rome, a disc in a crescent and three points for Carthage; its cloth flies in a west wind; several of one side at one place share a pole; with small men round it, one for 500, marching as one column ([how](features/campaign-map/README.md#the-army-and-its-commander)). Banner, face, wind and bands are a guess | Decided 28 to 30 Dec |
| Sizes on the wide campaign map, as shares of the picture's width: Rome and Carthage about 5 %, half as tall again as true to scale; every block of an army 0.5 %, one for 1,000 men; a small man 0.85 % tall; the cloth of a commander's banner 5.8 % high and twice as long, 3.4 % beside others | Decided 27 and 28 Dec; the banner's size is ours |
| An army on the campaign map stands on pale trodden ground, clear of trees, so that it shows on land of its own colour | Built 27 Dec, waits for the owner |
| A fallen block tips over and lies dark and flat until the scene ends | Decided 27 Dec (#510) |
| Realms: the empire's colour, strongest at the border and fading inwards, behind a border of small dark blocks without a mark. How sure the border is shows in the row: closed is firm, gaps are a reading, wide gaps are disputed. An ally is striped in the colour of the empire it follows | Decided 26 Dec |
| A march is shown by the army itself: the unit stretches into a column along the road, a trail behind it, a dashed line ahead for the plan | Decided 26 Dec; the trail is built, its look waits for the owner |
| Roads and villages show on the campaign map, a spotlight falls on the land the narrator speaks about, and fog covers what the acting side does not know | Decided 26 Dec. Only the roads in [map](features/map-and-terrain/formats.md#roads-ports-and-towns-of-218-bc) are drawn: two paved ones and the coast track; **no fact backs the villages** |
| A walled city in close view: a solid wall with a visible face, battlements and towers that follows the real hill, higher and thicker than life so that blocks can stand on it. Units man the walls in a single file and stand on the towers. A breach is made of pieces that fall and leave rubble ([sieges](features/sieges/README.md)) | Decided 26 Dec, on the pictures of Saguntum. **No fact backs walls, towers or engines yet** |
| Pieces for a siege: battering ram under a shed, siege tower, stone thrower, bolt thrower, wooden screens, burning javelin | Decided 26 Dec. A scene shows one only with a fact |
| Who gives way and who breaks is a claim and needs a fact | Decided |

### The pieces

Outline, size, spacing, mark and movement tell the kinds of troops apart. **Few, large blocks: decided** (owner, 30 December 2026, [decision](decisions/2026-12-30-large-blocks.md)); the sizes are proposals. The table holds for close pictures drawn as blocks; the campaign map and films with small men keep the first, smaller numbers, which stand beside them in `data/block-style.json`. The pieces are listed in `src/scene/block-elements.ts`; those not built yet are shown on the Episode pages at the end of Visual elements, each with test pictures and room for comments.

| Piece | Blocks | Block size | Outline | Mark | Moves |
|---|---|---|---|---|---|
| Foot | 3 × 3, closed | 25 × 25, 18 high | Square | Crossed diagonals | Slowly, in line, pushes |
| Light troops | 3 × 2, loose | 17 × 17, 12 high | Narrow at the front | A dart | Out in front, throw, fall back |
| Balearic slingers | 3 × 2, loose | 17 × 17, 12 high | Eight corners | A stone | As light troops |
| Heavy horse | 3 × 2, closed | 41 × 23, 21 high | Pointed at the front | One diagonal | Fast, in a mass, round the flank |
| Numidian horse | 3 × 2, loose | 33 × 15, 16 high | A narrow leaf | One diagonal on each block | Circle, throw, turn away |
| Elephants | 2 × 2 | 46 × 35, 32 high | A rounded back | Tusks | Heavily, push others aside |
| Baggage | 2 × 7, a long line | 18 × 13, 12 high | A box | Cords | Cannot fight |
| Legion | 3 × 3 like a chessboard | 25 × 25, 18 high | Square | Crossed diagonals on every block | In groups; the gaps close in the fight |
| Gauls | 3 × 3, closed | As foot, heights vary a little | Square | Crossed diagonals | As foot (the heights are a drawing choice, not a fact) |
| Guard | 8, or 4 on wide maps | 9 × 9, 10.5 high | Square | None; gold rim | Rides round Hannibal, opens for a messenger |
| One person | 1 round piece | | Round | A sign (messenger, scout, standard bearer, guide) or a letter for a named person | Alone |
| Main character | 1 portrait square, 45 wide | | Square | The face from the character sheet, before the side's colour, in a gold frame; on the campaign map closer and lighter, so that it reads at 20 pixels (`data/portraits/`) | With his guard |

On the campaign map the number of blocks follows the number of men. Sizes count only against each other. A pale slope at the front of the front row shows which way a unit looks. Archers stay out until a video needs them and a source is found ([#421](https://github.com/ChrisKre/hannibal-studio/issues/421)). Roman horse and light troops use the same shapes in red.

![Foot, heavy horse, Numidian horse, elephants, baggage; light troops, slingers, a legion, Gauls, Hannibal with his guard](style/troops.jpg)

### Colours

One colour per empire, on troops, realms and names alike. The canvas "Blocks in the field" and everything older show a brighter green, red and blue: those are wrong.

| Side | Top | Sides of the block (proposal) | Mark (proposal) |
|---|---|---|---|
| Carthage | `#1f4a2c` | `#0f2616` | `#e6d6ac` |
| Gauls | `#2a5876` | `#132a3a` | `#d9dcc8` |
| Rome | `#8f2a22` | `#45130f` | `#ecd9b4` |
| Saguntum | `#5d3f74`, violet (decided 26 Dec 2026) | `#2c1d3a` | `#eadfc4` |
| Rebels | `#a8641c`, ochre: the mercenaries and Libyans of 241 to 238 BC (decided with the storyboard of episode 1, 30 Dec 2026) | `#4f2c0c` | `#f0dfb6` |
| Greeks | `#a89670`, limestone: the Greek cities of Sicily and southern Italy while they stand for themselves, first Syracuse in episode 13 (proposed with its storyboard, 31 Dec 2026) | `#5a4c33` | `#3a2616` |
| Macedon | `#74489a`, violet: King Philip and his men, from episode 12 on (proposed with its storyboard, 31 Dec 2026) | `#351f49` | `#eadfc4` |

Captions in the trial stand on a dark plate (`rgba(8, 8, 13, 0.78)`) with a bronze line on top (`#8a6a3a`) and light text (`#e6d6ac`): a proposal, instead of the parchment sheets.

### Still open

Not decided by the owner. The recommendations are the agent's; nothing here is a rule yet.

| Question | Recommendation |
|---|---|
| How do elephants look among small men? | As small animals with a driver, on land, on a raft and in the river: drawn so in the nine-scene Rhône film (29 December), because troops there are small men throughout. Blocks with tusks stay in films drawn with blocks |
| Do the hatched fields stay? | Drop them: they are flat paint and compete with the ink edges |
| How much do units grow when the camera comes near? | The renderer draws a unit 4 % of the picture's width up to 6 km across and 2 % from 18 km, evenly in between: a proposal (`close` in `data/block-style.json`) |
| How are the characters drawn, in the portrait square and in adventure scenes? | **Open again** (owner, 26 Dec: he wants to try more styles, "something anime looking"). Since then a picture tool draws them after a sheet he chose, "not bad as a start" ([how](features/adventure-scenes/README.md#how-a-character-is-made)); the look of each person waits for his yes. Hannibal's and the elder Scipio's pieces on the map are made from those pictures ("good for now", 27 Dec). Worked on in [#446](https://github.com/ChrisKre/hannibal-studio/issues/446) |
| How do bridges look in close view? | Not designed yet ([#407](https://github.com/ChrisKre/hannibal-studio/issues/407)) |

## House style and campaign theme

The look has two levels (decided). The **house style** is the same in every campaign and makes a video recognisably this channel. A **campaign theme** is a small set of values on top, so a new campaign (Caesar, the Huns, a medieval one) is a new theme and not new drawing code.

| House style, shared | Campaign theme, set once per campaign |
|---|---|
| Light: the low sun, the four lights, night, weather | Palette: ground, rock, woods, rivers, the sides' colours |
| Kinds of pieces and what each means | Material of blocks and captions |
| Marks on the blocks and how units move | Lettering |
| Dates, source cards, tags, time track | Ornament: portrait frame |
| Effects and camera rules | |
| Layout sizes and margins | |

## Light

**Low sun: decided** (owner, 30 December 2026: "I want this to be used from now on (Caesar and Hannibal project)"). The sun stands low in every hour, shadows are long, and the middle of the picture lies in the sun while clouds shade the land around it. So the eye lands on the story first. On the campaign map and among mountains the sun stands a little higher and the shade is weaker, or it would cover the story.

Decided: there is a **ladder of four lights**, and a scene's time track picks the rung. Evening is the default when a scene names no time. The light follows the hour the script names and moves continuously when time is fast-forwarded ([#146](https://github.com/ChrisKre/hannibal-studio/issues/146)). Each hour names its fact or is marked as an assumption; the time plate shows in the preview and is hidden in the film.

| Light | Use |
|---|---|
| Day | Warm, low sun. Plain explaining, most battles |
| Evening (default) | Lower and redder, darker land |
| Golden hour | The strongest sun. Key moments |
| Night | Moonlight: dark, but every side stays readable. Water is dark. **Fire is the only warm light** and lights the land, men and smoke round it. Where a fact gives night |
| Burning (evening with fire, sieges) | Proposal |

![Day, evening, golden hour and night on the same wood](style/lights.jpg)

**Weather** lies over any hour: a grey sky, rain, storm, snow, mist ([how](features/effects/README.md#weather)). It names its fact, like the hour.

**The sides keep their colours in every light:** men, border blocks and cities stand in whiter light than the land, because a yellow sun turns blue grey.

The numbers are in `data/block-style.json`, under `lights` and `air`, once for all series. The kit for sketches takes the sun from there too, but has no shade of clouds, no weather and no lamps.

## What is not really happening

**A plan, a fear, a memory, a doubtful or a rival story and men who are missing stand on a page:** the land turns into scorched parchment, woods and towns into ink, and the figures on it keep the colour of their side ([decided](decisions/2026-12-30-a-page-for-what-does-not-happen.md); [how](features/effects/README.md#a-page)).

![Hannibal fears a landing in Africa: a page lies round Carthage](features/effects/evidence/page.jpg)

| Sign | Says |
|---|---|
| A page on the map | This is not happening now. The real land stays visible round it |
| A dark veil with words | Somebody thinks this. It may stand beside a page: the thought in words, the fear as a picture |
| A card | The film speaks to the viewer. It fills the picture |
| A dashed line | A way somebody means to go. It needs no page |

**Rules:** one page at a time; never over a whole battle; real land on at least three sides; no frame and no heading; the voice says whose plan or memory it is.

## Lettering

| Use | Typeface | Size | Standing |
|---|---|---|---|
| Names, dates, region names | Cinzel 700, capitals | Date 19 on a strip of parchment, labels 14, region names 30 at half strength | Typeface decided; sizes proposals |
| Card headings | Cinzel 700, letter-spaced | 12 | Proposal |
| Card text | Alegreya 700 and italic | 16 | Proposal |
| Captions | Fondamento, dark ink on a strip of parchment | 23 | Follows the [ribbon](decisions/2026-12-30-speech-on-a-ribbon.md); a film with another sign style keeps the dark plate and Alegreya Sans |

Labels on the map are cream (`#fbf6e8`) with a dark soft shadow.

## Effects

The effects the owner liked are in the [catalogue](features/effects/README.md). Which a video uses, how long each may last and what a picture may show beyond its fact are open, [#145](https://github.com/ChrisKre/hannibal-studio/issues/145). Two rules stand already: every beat names something visible that happens, and an effect is a claim that needs its fact or a mark. In a fight ranks push, bend and give way. Volleys stay as an effect, but no unit of archers is drawn without a source ([#421](https://github.com/ChrisKre/hannibal-studio/issues/421)).

### Highlights (storyboard v7)

A warm gold glow (three strokes: wide and faint, middle, thin core) runs along a line in its seconds, then breathes about every two seconds; for naming a river or a road while the voice does.

### Pace (film cut 1, 9 Dec)

The owner on film cut 1: "the troops move way too fast". A mark the eye can see (in the picture, not faded out) moves over the ground at most **32 layout units a second** on screen, about one and a half counters, whatever the camera does: a counter takes at least forty seconds to cross the picture. The number is a proposal; the rule is the owner's. A march too long for its sentence is not raced: the mark sets out at the pace, fades, the camera or a cut carries the time, and it fades in where it arrives (Hanno's day march, Scipio's voyage from Pisa). `npm run scene -- pace SCENE` names every faster move; `npm run check` refuses it (the half-minute Alps film of step 1, made before the rule, only warns). The rule holds for a unit; how it reads for single blocks is not measured. An army of men on the campaign map walks at most **18 units a second** (a good one and a half times a man's height), since 29 December.

## Not in the style yet

| Element | Where |
|---|---|
| Houses as small signs, camp fires with smoke | Dropped by the owner; embers only where a beat names fires |
| Themes for other campaigns | When a campaign is planned |
