# Campaign map

**The wide map of the western Mediterranean: who rules what, where the armies march, and which cities matter. It tells most of the story between the battles.**

![The campaign map from its scene file: realms, border blocks, cities](../renderer/evidence/campaign.jpg)

| | |
|---|---|
| **State** | The look is decided, partly built: ground, realms, borders, cities, counted armies and the spotlight are drawn; trails, roads, ports, fog and scars are not ([the list](../renderer/README.md#the-campaign-map), [#463](https://github.com/ChrisKre/hannibal-studio/issues/463)) |
| **Still open** | [proposal.md](proposal.md): signs for the story, the realms year by year, map moments in scripts; cities that change through the war; borders that show the relation |
| **Decided in** | [decisions](../../decisions.md#the-campaign-map) |

## Size

One order of size: capital, large city, army, town, village, tree. Each is clearly smaller than the one before.

- **Rome and Carthage are about 5 % of the picture's width,** other cities less, by their historical importance, and all are drawn half as tall again as true to scale, so that the high camera sees their walls. A city keeps its share of the picture while the camera moves, and may grow by a third for a moment when the narrator speaks about it.
- **One block of an army is 0.5 % and stands for 1,000 men** ([how it counts](../encounters/formats.md#how-many-blocks)).
- The numbers stand in `data/block-style.json`, `campaign`.

## Realms and borders

- **Colour:** an empire's colour is strongest at its border and fades inwards, so the land stays visible. An ally keeps stripes in the colour of the empire it follows.
- **The border says how sure we are:** a closed row of small blocks is firm, a row with gaps is a reading, wide gaps are disputed.
- **What is true in it:** no ancient writer draws a border. The sources say that a place or a people belonged to a side at a time. So **the colour is a claim with its facts, and the shape is a reading of ours**, marked as such.
- **Who holds what follows the year** a scene names. Today there is one state, 218 BC, with thirteen areas.

## Armies on the way

![The column, stations with numbers, arrows, chevrons](evidence/movement.jpg)

1. **The army is the arrow.** It stretches into a column with its leader in front, a trodden trail behind it and a dashed plan ahead. It gets shorter as the army shrinks.
2. **For a look back** it stands at each station, smaller each time, with the number as text.
3. **Large arrows** only for plans and overviews.

At sea the same holds: a few ships, a dashed wake behind them.

## Cities

![Eight cities](evidence/eight-cities.jpg)

Each important city is a small model with one shape that tells it apart: the round harbour of Carthage, the hills of Rome, the ridge of Saguntum, the island of Syracuse. These shapes come from general knowledge and have no source yet. The ground at its walls and the roof of the main building show who holds the city.

![A city in the land, before and after 28 December](evidence/cities-in-the-land.jpg)

A city sits in the land: walls in the land's colours, fields, farmsteads and roads around it, a small name. **The story decides what the viewer sees of it:** hidden, visible, named, lit or large ([`cities` in a scene](../scenes/formats.md#scenes-contentscenesidjson)). A scene cannot change who holds a city.

![Hidden, visible, named, lit, large](evidence/what-the-viewer-sees.jpg)

**What was true and what the viewer sees are two things.** History decides the first, storytelling the second:

| | What was true | What the viewer sees |
|---|---|---|
| Example | From 216 BC Capua is Hannibal's | In episode 11 Capua appears, large and named; in episode 12 small, without a name |
| Decided by | An **event** of the story, which names its fact | The **scene** |
| Written by | Research, judged by the fact-verifier | The scene designer |

**Not built yet:** today the code holds the sides by year, which is right for 218 BC only. They will come from the events ([#522](https://github.com/ChrisKre/hannibal-studio/issues/522)).

**Eight cities have a model of their own.** All other places will share four general pieces ([proposal](proposal.md#cities-through-the-war)).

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

## The story lights the map

![Spotlight, fog, scars, letter](evidence/story.jpg)

- **Spotlight:** the land the narrator speaks about stays lit, the rest goes dark.
- **Fog:** the map shows what one side knows; Hannibal is somewhere in the dark.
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
| A scene with realms, their growth and the spotlight | `content/scenes/` | [Scenes](../scenes/formats.md#scenes-contentscenesidjson) |
| The drawing | `src/scene/block-map.ts`, `src/web/block-cities.ts` | [renderer](../renderer/README.md#the-campaign-map) |
| One picture with realms | `npm run map -- stills campaign --realms 218` | |

## Other features

- **Needs:** [facts, events and entities](../facts-and-library/README.md), [the map's ground](../map-and-terrain/README.md).
- **Used by:** the scenes, [the film](../film-and-packaging/README.md); a siege begins here ([sieges](../sieges/README.md)).
