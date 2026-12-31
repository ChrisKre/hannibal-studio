# Campaign map

**The wide map of the western Mediterranean: who rules what, where the armies march, and which cities matter. It tells most of the story between the battles.**

![The campaign map from its scene file: realms, border blocks, cities](../renderer/evidence/campaign.jpg)

| | |
|---|---|
| **State** | The look is decided, partly built: ground, realms, borders, cities, counted armies, small men with their commander, their trail, fog and the spotlight are drawn; roads, ports and scars are not ([the list](../renderer/README.md#the-campaign-map), [#463](https://github.com/ChrisKre/hannibal-studio/issues/463)) |
| **Still open** | [proposal.md](proposal.md): how the toolkit is written, corrected and built, map moments in scripts; besieged and burnt cities; borders that show the relation |
| **Decided in** | [decisions](../../decisions.md#the-campaign-map) |

## Size

One order of size: capital, large city, army, town, village, tree. Each is clearly smaller than the one before.

- **Rome and Carthage are about 5 % of the picture's width,** other cities less, by their historical importance, and all are drawn half as tall again as true to scale, so that the high camera sees their walls. A city keeps its share of the picture while the camera moves, and may grow by a third for a moment when the narrator speaks about it.
- **A small man of an army is 0.85 % tall and stands for 500 men,** the cloth of its commander's banner 5.8 % high and twice as long, or 3.4 % beside others ([below](#the-army-and-its-commander)).
- **Shown as blocks, one block of an army is 0.5 % and stands for 1,000 men** ([how it counts](../encounters/formats.md#how-many-blocks)).
- The numbers stand in `data/block-style.json`, `campaign`.

## Realms and borders

- **Colour:** an empire's colour is strongest at its border and fades inwards, so the land stays visible. An ally keeps stripes in the colour of the empire it follows.
- **The border says how sure we are:** a closed row of small blocks is firm, a row with gaps is a reading, wide gaps are disputed.
- **What is true in it:** no ancient writer draws a border. The sources say that a place or a people belonged to a side at a time. So **the colour is a claim with its facts, and the shape is a reading of ours**, marked as such.
- **Who holds what follows the events of the story.** A place or an area says how it stood at the beginning, with its facts; from there only an [event](../facts-and-library/formats.md#what-an-event-changes) changes it. A scene names the event, or the year, it plays after. The same events colour land and cities, so the two cannot drift apart.

## Armies on the way

![The column, stations with numbers, arrows, chevrons](evidence/movement.jpg)

1. **The army is the arrow.** It stretches into a column with its leader in front, a trodden trail behind it and a dashed plan ahead. It gets shorter as the army shrinks. The trail comes by itself with every march of small men and needs nothing in the scene file: pale ground, barer with every unit that passes, which fades a little and stays until a cut shows the army somewhere else. Woods do not grow back on it.

   ![The trail from the Ebro over the Pyrenees to the last man of the column](evidence/trail.jpg)
2. **For a look back** it stands at each station, smaller each time, with the number as text.
3. **Large arrows** only for plans and overviews.

At sea the same holds: a few ships, a dashed wake behind them. The wake comes by itself too, lies still on the water and is gone after some seconds, so that it never looks like a plan.

![Two fleets part before Massalia, each with its wake](evidence/wake.jpg)

## The army and its commander

An army that halts can make a camp and live in it ([format](../encounters/formats.md#an-army-makes-camp)).

![Hannibal's army as one column on the way to the Rhône, right behind his banner; the small group in the south is Hanno's, who stays](evidence/column.jpg)

![Hannibal's army before the column: loose bands at the Ebro, on the march, and closed; below, made up: Scipio beside him, and two commanders without a face. The banners in both pictures are the ones before 30 December](evidence/army-and-commander.jpg)

**The commander is a banner on a pole**, with his portrait, his name and the number of his men. His men are small, one for 500 ([#417](https://github.com/ChrisKre/hannibal-studio/issues/417)).

- **A column is the normal way:** riders ahead, the banner, horse, foot in units with a gap between them, pack animals in the middle, foot, and horse last. Livy (21.34) has the horse in front, Polybius (3.79) at the rear; the mix is ours, and so are the numbers of units and pack animals. A larger army goes broader, so that its line is never longer than about a tenth of the picture: a march must be longer than the army. What the first unit loses while the camp breaks up, the line makes up on the way.
- **Its camp has a street** along the way it came, with the units in blocks on both sides. Between lakes, coast and hills each unit takes the nearest dry plot. The first unit sets off first and the others follow in their turn; coming in, each turns off the road where its place is.
- **On a coast the column goes on the land as a whole:** it moves over to the other side of its road, and closes up only between two waters. Who joins an army on its march comes up on the road from behind and has his place in the line.
- **Everybody walks at one calm pace,** the banner too: a quarter of the picture's width takes about 20 seconds. The check refuses a faster march.
- **Losses leave gaps** in the camp; the line closes up when it next sets off. Who leaves walks off on his own way.
- **Loose bands are for men who fetch food or scatter,** and **closed is for a moment of the story:** a pass, or a foe nearby. A scene asks for them; the change takes about four seconds. Closed, the army stands in one square, leaves it rank by rank and forms again.
- **Nobody jumps.** Every man walks the way of the army with a delay of his own, from his place in the last halt to his place in the next.
- **Nobody stands where nobody can stand:** not in the water, not in a river, not on a city, not in another army, and in high mountains only on the march. Where the place does not work the men stand on the nearest good land, at most as far as their camp is wide; the banner stays at the true place. **On a picture under 460 km wide a camp lies on one bank,** the one its place is on: across the river it would look as if the army had crossed already. On tight land they stand closer, then one man stands for more soldiers. Where even that fails, the studio draws nothing and says why ([the rule](formats.md#where-an-army-stands)).
- **When the number falls,** the lost fall behind one after another, tip over and are gone after two seconds; those who leave walk to their place.
- **An army whose number no source gives** is shown as one band of 17 men (a plain slab only where a scene draws blocks); their number says nothing. No number stands at its banner. And fewer than 1,000 men are a handful of five, whose size says nothing.
- **In the look `blocks`** an army is shown as counted blocks; which look a series has stands in [its settings](../shared-studio/README.md#settings-of-a-series). A commander can stand with those too. How to write it: [scenes](../scenes/formats.md#scenes-contentscenesidjson), `men`, `orders`, `leader`, `troops`.

**What is a guess:** the banner, its signs and the face on it: no fact describes any of them; the bands, how many there are, and the riders' ways. That an army spread out has a base: Livy lets Hannibal's cross the Ebro in three columns (`livy-three-columns`), and it lived largely by foraging, Goldsworthy argues (`goldsworthy-no-long-halts`). The evidence lens says so.

**The banner** is a long cloth flown from the side of a pole: beside the pole the commander's portrait in a gold ring, then the sign of his side in gold thread, and under the cloth a strip of parchment with the name and the number of men. **The side shows in the shape too:** Rome has an eagle on the pole and a straight end with a fringe, Carthage a disc in a crescent and three points. Gauls and Germans in Caesar's series have a boar and two points. It stands on the land at the head of the army and faces the camera. It casts no shadow, which would lie over a whole coast. Beside others it is small, with a strip larger for its cloth, so that the name can still be read.

**It moves in one wind,** from west to east as the smoke drifts, in gusts of about four seconds; storm and rain make it blow harder. The free end waves, the portrait stays calm. Going west the cloth is drawn tight, going east it slackens. When the army sets off the cloth stays back and the pole leans; when it halts both swing on and come to rest. The cloth is never stretched. At night the banner is darker. The wind is a guess too.

**Several commanders at one place** ([#773](https://github.com/ChrisKre/hannibal-studio/issues/773)): those of one side share one pole. Whoever's group the scene names first has his flag on top, the others hang below as pennants with their names, and the pole grows by them. The poles of enemies step apart and lean apart by up to 8 degrees, Rome to the left when both stand on the same spot. All of it follows from the distance, so whoever marches off takes his flag along and nothing jumps. A scene writes nothing for it. Whom the story is about (large) keeps his own pole beside one it is not about. The code: `src/kits/banner/gather.ts`. The clickable map over time still moves its banners aside one by one.

![Five commanders at one place: before, with one pole per side, and with the enemies' poles leaning apart](evidence/banners-one-pole.jpg)

![The banner by day and at night: a face, a letter, large and small, and those of Caesar's series](evidence/banner.jpg)

**Every commander has one.** Hannibal, Publius Scipio and the younger Scipio show a face; someone nobody has drawn yet shows the first letter of the name, which the studio draws itself. A new one is an entry in `data/block-style.json`, `banner.letters` (with `from`, a face) or `portraits.people`, and for a face one run of `python3 scratch/blocks/portrait.py PERSON`. The code: `src/scene/host.ts` (who is where), `src/web/troops.ts` (the men), `src/kits/banner/` (the banner: `cloth.ts` how the cloth lies, `draw.ts` the picture), `src/kits/wind.ts` (the wind).

## Cities

![Eight cities on their hills](evidence/eight-cities.jpg)

**A city stands on its hill, in the land.** The hill is made of the map's own rock and grass, the walls follow the coast, and the houses have the same size in every city, so that a greater city has more of them. Fields and roads lie around it. Who holds the city shows in the soil at its walls and on the roof of the chief building.

![Before and after 29 December](evidence/cities-in-the-land.jpg)

Each important city has a plan that tells it apart: the round harbour of Carthage, the hills of Rome, the ridge of Saguntum. **All of it is invented**: hill, walls, houses, harbour ([what no fact backs](../map-and-terrain/formats.md)). Because a city is drawn far larger than it was, one on a headland moves a little inland; Carthage's middle lies up to 45 km from its true place on a map 2,400 km wide.

**What a city can do**, each only when the story needs it:

![Appearing, night, siege, fire, change of hands](evidence/city-animations.jpg)

| | What the viewer sees | Comes from |
|---|---|---|
| Appear | The hill rises, then walls and houses, then the name | `cities` in the scene: from `hidden` to anything else |
| Night | Windows light up | The night of the scene (`moods`) |
| Siege | A ring of small posts in the besieger's colour | An event of the story with `besieged` and `by` |
| Fire | Flames and smoke over the houses | A group `fire` or `blaze` standing in the city, with its facts |
| Change of hands | Soil and roof take the new holder's colour | An event of the story |

**The story decides what the viewer sees of it:** hidden, visible, named, lit or large ([`cities` in a scene](../scenes/formats.md#scenes-contentscenesidjson)). A scene cannot change who holds a city, and no scene shows one before the event that founded it (`after` in `data/series.json`, as New Carthage has it).

![Hidden, visible, named, lit, large](evidence/what-the-viewer-sees.jpg)

**What was true and what the viewer sees are two things.** History decides the first, storytelling the second:

| | What was true | What the viewer sees |
|---|---|---|
| Example | From 216 BC Capua is Hannibal's | In episode 11 Capua appears, large and named; in episode 12 small, without a name |
| Decided by | An **event** of the story, which names its fact | The **scene** |
| Written by | Research, judged by the fact-verifier | The scene designer |

**Eight cities have a model of their own.** A town that matters to an episode may get a general piece ([proposal](proposal.md#cities-through-the-war)); all others are small towns.

### Small towns

![Small towns in 212 BC, the whole map and closer](evidence/small-towns.jpg)

47 towns stand as a few houses on the land itself. **The soil round them has the holder's colour where a fact says who held the town, and is plain earth where none does.** It changes with the same events as the land and the cities.

- **Which towns:** the list `towns` in `data/map/realms/hannibal.json`, each with its spot from the gazetteer. The houses are invented, that the town was there is not. Placentia and Cremona appear with the event that founds them.
- **Where two do not fit,** the later one in the list gives way, and all give way to the cities. Closer up they come back.
- **Names** show from closer up, and fade where they would run into another name or where a light leaves them in the dark.
- A scene cannot hide, name or light a small town by itself yet. A name the story needs from far away is a text of the scene.
- The numbers stand in `data/block-style.json`, `campaign.town`.

## The map over time

![The map in 211 BC with the slider and the panel](evidence/map-over-time.jpg)

`npm run studio`, then "Kampagnenkarte im Lauf des Krieges" (`/?map`). A slider runs over all events of the story; the map shows the state after each.

- **What moves:** land and cities take the colour of their new holder. A city appears at the first event that reaches it; Rome and Carthage are always there. "Änderung" jumps to the next event that changes something.
- **The commanders stand on it with their banners** (everyone in `COMMANDERS` of `src/scene/host.ts`; a letter where there is no face), at the place of the last event that has them there in person (the event's field `there`), large while it is that event, small afterwards. Nobody walks: between two events the way is not known, so he is gone from one place and there at the next. Who is not seen again within three years, or ever, leaves the map after his event: the fallen do not stand on.
- **His men stand beside him where a checked fact counts them**, one small man for 1,000 (for 2,000 or more where land is tight, the same for all in the picture; the panel says it), riders on the wings, the number on his banner and with its fact in the panel ("Seine Männer"). The numbers are in `data/map/armies.json`: who, from which event (`at`) to which (`until`), `foot`, `horse`, `facts`. `npm run check` refuses a number without a supported fact, for somebody who does not stand on the map then, or two at once. They stand closed, on the nearest land with room; the side says nothing of who stood where. Nine armies have a number: Hannibal at the Rhône (two), in the land of the Taurini, at the Trebia, Cannae and Tarentum, Sempronius at the Trebia, Varro at Cannae, Scipio at New Carthage.
- **A place without a known spot** (a battlefield, a pass) stands where the studio chose, with the reason, in `data/map/spots.json`; the panel says "Stelle ungefähr". A place as wide as a country, and one whose spot Research still has to judge (Zama), takes the commander off the map, and the panel says so.
- **A click** on a commander says where he was, at which events. A click on a city, a town or an area says who holds it, since which event, and what no fact says yet. Both name the facts. A ring marks where the event happens, a dashed one a siege; the film draws neither.
- **What the owner may change here:** what the viewer sees of a city from an event on (hidden, visible, named, lit, large). Who holds it changes only through an event and its fact.
- **Notes for the agent** at a city, an area, any spot, or the event itself: [one format](../scene-editor/formats.md#notes-for-the-agent-contentnotes) with the scene editor.
- **What it cannot show yet:** marches, armies whose commander has no spot (Zama, Ilipa) or whose number the sources dispute (Africa in 204 BC), people without a banner such as Laelius (the panel names them), and every change no event carries so far. The panel lists the known gaps ("Was die Karte noch nicht weiß"): among them Spain from 218 to 206 BC, and when each people and town of southern Italy came back to Rome.

![Scipio and Hannibal at Locri, 205 BC](evidence/commanders-over-time.jpg)

![Varro, Paullus and Hannibal at Cannae with their men](evidence/armies-over-time.jpg)

Without a checkout: `node scratch/world-page/export.ts DIR` writes the same page as plain files; `--series NAME` does it for another series, which names its stage and views in its [settings](../shared-studio/README.md#settings-of-a-series).

## The camera stands still

![The three views of the Rhône film's map, and the one dive](evidence/still-camera.jpg)

- **Two or three fixed views an episode.** Each is wide enough for everything that happens in it, and the same view comes back whenever the story does. The camera changes between them with a cut, at the start of a new part.
- **One movement is left: the dive,** just before a close stage such as a battle or a crossing, to show where it lies.
- **No slow push in, no flying to the place just named.** Light, a sign or a city that grows leads the eye there.
- It costs little: men, banners and cities keep their share of the picture at any width. What gets smaller is the land itself.

In the Rhône film the views are the whole west (2,400 km), Spain to the Alps (1,000 km) the Rhône with the Alps and Italy (800 km) and the lower Rhône from the crossing to the sea (300 km), one more than the rule says. Before, its camera moved in 73 of 159 seconds; now in 3.

## Everything small has a job

![Gaul, Italy, New Carthage, Italy at night](evidence/life.jpg)

| Thing | What it does in the story |
|---|---|
| Road | Armies follow it; leaving it means danger |
| Port | Fleets start and land there; a blocked port goes grey |
| Village, field | Food for the army; bare or burnt after it has passed |
| Mine | Money for the war |
| Forest, river, snow | Hides, stops, kills |
| Town lights at night | Life; one that goes dark has fallen |

What has no job stays off the map. [Which roads, ports and towns of 218 BC a source backs](../map-and-terrain/formats.md#roads-ports-and-towns-of-218-bc).

## The toolkit

![Nine of the tools, drawn for the workshop: only the banner is in the studio](evidence/toolkit.jpg)

**37 tools tell the story on this map. An episode takes the few it needs.** The owner accepted the set on 29 December 2026 "for now", to be refined. All of them play on the [workshop page](https://claude.ai/artifact/3uFeQ3dMWgZ1qsv6o8yjHt) (private). There they are sketches with code of their own; the column "Today" says what the studio can draw.

**So that it stays calm** ([decided](../../decisions.md#the-campaign-map)): each sentence brings at most one new sign, the sign leaves with its sentence, there are never more than three at once, and a sidebar comes at most twice an episode.

| Tool | Tells | Today |
|---|---|---|
| **Where and when** | | |
| Dive in and pull out | "Now it happens here", only [before a close stage](#the-camera-stands-still) | Partly: inside one map, not into a close stage |
| Small map in the corner | Where this picture lies in the whole | Yes, `inset` |
| Name of a land | What this land is called | Yes |
| Date plate | When we are, and that time jumps | Yes |
| Stones for days | How long the way takes, a stone for each day | No |
| **Who, and what he thinks** | | |
| Commander's banner | Who leads, on which side, with how many men | Yes |
| Card for a new person | Who this is, once in the series | Yes |
| Speech bubble | What someone said, as a source reports it | Yes |
| Thought cloud | What someone believes, even wrongly | Yes |
| Two commanders face each other | The balance before a battle that decides something | No |
| Small label for a word | What a strange word means | Yes |
| **Who goes where** | | |
| The army is the arrow | Who marches where, and how the army melts | Yes, with its trail |
| Arrow for a plan | What someone means to do | Yes |
| Fleet with a wake | An army on the sea | Yes |
| Race against each other | Two want the same place, one is too late | Yes |
| Letter or envoys on the way | News travels, and it takes time | Yes |
| **Who holds what** | | |
| Spotlight | "Look at this power" | Yes |
| Land changes sides | A region goes over | Partly: it fades, it does not spread from a place |
| A city wavers | Loyalty is running out | No |
| Siege ring | Who is shut in, and by whom | Yes, from the events ([cities](#cities)) |
| Bond between allies | Two powers join, or the bond breaks | No |
| **What a battle did** | | |
| Crossed swords | A battle was fought here, with name and year | No |
| Scars that stay | The map remembers | No |
| Field of losses | What a number means, a figure for 1,000 men | No |
| **How many, how high, how much** | | |
| Coins | Money changed hands | No |
| Height of the way | How steep it is | No |
| One big number | The one figure to remember | Yes |
| **How do we know** | | |
| Fog | What one side does not know | Yes ([formats](../scenes/formats.md#scenes-contentscenesidjson), `fog`) |
| Card with the source | Who says so | Yes |
| Two versions side by side | The sources disagree | No |
| Several possible ways | Nobody knows which way he took | No |
| **Larger panels** | | |
| Sidebar | A comparison of three or more things | No |
| Two places at once | "At the same hour, elsewhere" | No |
| Ribbon of the years | Where we are in the war | No |
| The question | What this chapter is about | Yes |
| **Mood** | | |
| Night | It happens in the dark | Yes |
| Snow and storm | The weather is an enemy too | No: a scene that asks for snow does not open |

### Signs made of words

![Nine moments of the Rhône film with a sign each: number, source, speech, card, thought, land, two labels, question](evidence/signs.jpg)

**Eight tools are made of words and can be used in every scene:** the name of a land, the small label, the card for a new person, the big number, the card with the source, the speech bubble, the thought cloud and the question. A scene lists them under `signs` ([format](formats.md#signs-the-list-signs)): what the sign is, its words, its place, its time and its facts.

- **A sign goes along with its army** and stands beside the commander's banner, not over it.
- **A speech bubble says only what a source reports** ([decided](../../decisions.md#the-campaign-map)), in our own lively German: the rule is about what is said, not how. Quotation marks stand only round words a source gives as direct speech, the source's name stands small below, and a reported belief is a thought cloud.
- **Every sign rests on a fact,** and a number appears only as a fact gives it. The check refuses anything else and warns when the map gets too full.
- **How they look is one named style** for all of them ([format](formats.md#the-look-signs-in-datablock-stylejson)).

| Look | What it is | Name |
|---|---|---|
| **Ribbon** | Speech on a parchment ribbon out of the speaker, a thought on a dark veil, headings in dark ink. **The default: every film uses it unless another look is kept for it** ([decided](../../decisions.md#the-campaign-map)) | `ribbon` |
| Medieval book | Parchment, red titles, a gold first letter; the default until 30 December | `book` |
| Carved stone | Grey tuff with red letters; the default for an hour on 29 December | `stone` |
| Studio | Dark plates with a bronze line, as the captions; the default until 29 December | `studio` |
| Stone and book | Facts on stone, words and sources in the book | `stone-and-book` |
| Bronze | A bronze tablet with light letters | `bronze` |
| Papyrus | Frayed reed paper, red titles | `papyrus` |
| Wax tablet | Dark wax in a wooden frame; what is said hangs on a cord with a seal | `wax` |
| Punic floor | Red concrete, large words laid in white stones | `floor` |
| Each side its own | Rome stone, Carthage bronze, everything else papyrus | `sides` |
| Dark stone | The carved stone in black lava | `lava` |
| Rich book | Ivy, gold and a speech scroll in the margins of the page | `codex` |
| Dark book | The rich book on black parchment with gold letters | `night` |

![The Rhône film's signs, before in the medieval book and now on the ribbon](evidence/ribbon.jpg)

**The ribbon** leaves the top of the pole and runs over the flag, or to the left where the scene wants it there; where the picture has no room above, it stands beside the flag. It unrolls, folds back for each further line and carries the source small on its last fold. It moves in the wind, from west to east, and is blown away when its sentence ends. It needs about a second and a half to be read out in full, so a sign of less than three seconds is too short for it. The wind and the way it folds are invented.

![Speech from the top of the pole, to the right over the flag and to the left](evidence/ribbon-pole.jpg)

**A sign of a unit without a commander points at its men** where the picture draws them, and never covers them. They stand up to 8 km beside the unit's place in the scene file; where a commander leads, that place belongs to his banner.

![Signs before, beside the men, and now, on them](evidence/signs-on-men.jpg)

**Date, place and caption** stand on a strip of the same parchment, which hardly moves: a date runs out to the right, a caption opens from its middle. Dates keep the letters of the names on the map.

![A date and a caption, before on a dark plate and now on a strip of parchment](evidence/strip.jpg)

![The eight further looks, four signs each](evidence/more-sign-styles.jpg)

**The owner decides what the finished video shows,** on the studio page (`npm run studio`), in a scene that has signs:

1. "Zeichen wie im Film" names the look the film has now. **Another choice there only tries it on;** the film stays as it is.
2. **"Im ganzen Film so" keeps it,** for all scenes of this film and no other. It can be undone like every change, and it reaches the repo when the session is handed in.

The default for all films without a choice of their own is one name, `signs.style` in `data/block-style.json`.

![Four signs of the Rhône film in three styles: carved stone, medieval book, and stone for facts with the book for words](evidence/sign-styles.jpg)

- **What is a guess in them:** the stone follows the coffin of Scipio Barbatus, but nobody carved speech bubbles. The book is more than 1,300 years younger than the story.

In the map scene of the Rhône half, ten signs use all eight.

### Signs with a way

![A sealed letter on its way down the Rhône to the Romans; a dashed way from Hannibal's banner over the Alps](evidence/letter-and-plan.jpg)

- **The letter:** a rolled papyrus with a seal in the colour of its side goes along its way and leaves dots behind it; its small label goes with it. In the Rhône film the report that Hannibal stands at the river reaches Scipio.
- **The planned march:** a dashed line grows from the army to its goal, where a label waits. **Dashes are what somebody means to do, never what happened.** A march that happens is the army itself. In the Rhône film the line leads over the Alps while the narrator tells what the messengers said.
- **Both need a fact, and must say what of their way is chosen,** because the sources rarely give the way itself. Their lines run behind the banners and look the same in every style; only the label follows the style.
- **What is a guess:** the papyrus and its seal. Nobody says that this report was written.

### The race

![Scipio at the empty camp, Hannibal far up the Rhône, a line between them: 3 Tage Vorsprung](evidence/race.jpg)

**A line stretches from the army behind to the one ahead, and a label says how far ahead it is in time.** It hangs on both armies and goes with them, however they march. The number must stand in a fact; how long the line is on the map is chosen, and the sign says so. In the Rhône film it shows why Scipio cannot follow.

### In the editor

In the [editor](../scene-editor/README.md#what-you-can-do-today) you click a sign, move it, change its time and its words, and delete it. The way of a letter or a plan cannot be pulled there yet; a note asks the agent.

## The story lights the map

![Spotlight, fog, scars, letter](evidence/story.jpg)

- **Spotlight:** the land the narrator speaks about stays lit, the rest goes dark.
- **Fog:** the map shows what one side knows; Hannibal is somewhere in the dark. It covers armies, banners and names, never the signs, and tears open from the place the news comes from. That a side did not know is a claim: the scene names its facts, or says that it is assumed.

  ![A trial: fog over the Rhône valley, which opens from the river's mouth](evidence/fog.jpg)
- **Scars stay:** each battle leaves its mark, and the map fills up over the series.

## Rules

- **No fixed structure.** Each episode decides when the map appears, how long it stays and what it uses.
- **Every sign stands for something a fact says.** What no fact backs is marked as invented, on [the one list](../map-and-terrain/formats.md#what-no-fact-backs).
- **All map explaining happens on the map,** never in an [adventure scene](../adventure-scenes/README.md).

## How it is made

| Step | Where | Format |
|---|---|---|
| The ground | `npm run map -- build campaign`, about 7 minutes | [The campaign stage](../map-and-terrain/formats.md#the-campaign-stage) |
| Realms and borders | `data/map/realms/hannibal.json` over the shared lines in `data/map/borders.json` | The `about` of each file |
| Who holds what, and when | `changes` in `content/events/`, `begins` in `content/entities/` and in the realm file; `src/map/world.ts` | [What an event changes](../facts-and-library/formats.md#what-an-event-changes) |
| The map over time | `npm run studio`, `/?map` (`src/web/world.ts`) | [Notes](../scene-editor/formats.md#notes-for-the-agent-contentnotes) |
| A scene with realms, their growth and the spotlight | `content/scenes/` | [Scenes](../scenes/formats.md#scenes-contentscenesidjson) |
| The drawing | `src/scene/block-map.ts`; cities: `data/city-plans.json` (their plans), `src/kits/cities/index.ts` (hill, walls, houses), `src/kits/cities/draw.ts` | [renderer](../renderer/README.md#the-campaign-map) |
| One picture with realms | `npm run map -- stills campaign --realms 218` | |

## Other features

- **Needs:** [facts, events and entities](../facts-and-library/README.md), [the map's ground](../map-and-terrain/README.md).
- **Used by:** the scenes, [the film](../film-and-packaging/README.md); a siege begins here ([sieges](../sieges/README.md)).
